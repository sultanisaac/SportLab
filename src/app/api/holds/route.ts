import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentPlayer } from "@/lib/auth";
import { computeBookingQuote } from "@/lib/pricing";
import {
  buildLockKeysForSelection,
  findNearestFreeSlots,
  isCoachWorkingAt,
} from "@/lib/availability";
import { calcEndTime, daysBetween, getJakartaDateStr, isSlotInPast } from "@/lib/time";
import { Coach, Court, PricingConfig, SiteConfig, SlotHold } from "@/lib/types";

const createHoldSchema = z.object({
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationMinutes: z.number().int().min(30).max(240),
  coachId: z.string().optional(),
  rentals: z
    .array(z.object({ itemId: z.string(), qty: z.number().int().min(0).max(10) }))
    .optional(),
});

const patchHoldSchema = z.object({
  holdId: z.string().min(1),
  rentals: z
    .array(z.object({ itemId: z.string(), qty: z.number().int().min(0).max(10) }))
    .optional(),
  removeCoach: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const holdId = new URL(req.url).searchParams.get("holdId");
  if (!holdId) {
    return NextResponse.json({ error: "holdId required" }, { status: 400 });
  }
  const hold = await db.get<SlotHold>(`sportlab:hold:${holdId}`);
  if (!hold) {
    return NextResponse.json({ error: "Hold not found or expired", expired: true }, { status: 404 });
  }
  if (new Date(hold.expiresAt).getTime() <= Date.now()) {
    return NextResponse.json({ error: "Hold expired", expired: true }, { status: 410 });
  }
  return NextResponse.json({ hold });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!(await checkRateLimit(ip, "holds", 40, 60))) {
    return NextResponse.json({ error: "Too many hold requests, please wait a moment" }, { status: 429 });
  }

  const body = await req.json();
  const parsed = createHoldSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reservation request", details: parsed.error.flatten() }, { status: 400 });
  }

  const { courtId, date, startTime, durationMinutes, coachId, rentals = [] } = parsed.data;
  if (isSlotInPast(date, startTime)) {
    return NextResponse.json({ error: "Cannot reserve a slot in the past" }, { status: 400 });
  }

  const [courts, pricing, holidays, coaches, siteConfig, player] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<string[]>("sportlab:holidays"),
    db.get<Coach[]>("sportlab:coaches"),
    db.get<SiteConfig>("sportlab:site_config"),
    getCurrentPlayer(),
  ]);

  const court = (courts || []).find((c) => c.id === courtId && c.active);
  if (!court || !pricing) {
    return NextResponse.json({ error: "Court not found" }, { status: 404 });
  }

  // Enforce booking window by membership tier
  const tier = player?.membershipTier || "free";
  const maxDays = pricing.memberships[tier]?.bookingWindowDays || 7;
  const diffDays = daysBetween(getJakartaDateStr(0), date);
  if (diffDays < 0 || diffDays > maxDays) {
    return NextResponse.json(
      {
        error: `Your current plan allows booking up to ${maxDays} days ahead`,
        code: "WINDOW_EXCEEDED",
      },
      { status: 403 }
    );
  }

  let coach: Coach | null = null;
  if (coachId) {
    coach = (coaches || []).find((c) => c.id === coachId && c.active) || null;
    if (!coach || !coach.sports.includes(court.sport)) {
      return NextResponse.json({ error: "Selected coach is not available for this sport" }, { status: 400 });
    }
    if (!isCoachWorkingAt(coach, date, startTime, durationMinutes)) {
      return NextResponse.json({ error: "Selected coach is not scheduled during this time" }, { status: 409 });
    }
  }

  const ttlSeconds = (siteConfig?.holdTtlMinutes || 10) * 60;
  const holdId = `hold_${crypto.randomBytes(6).toString("hex")}`;
  const lockKeys = buildLockKeysForSelection(court, date, startTime, durationMinutes, coach?.id);

  const acquired = await db.acquireSlotsLock(lockKeys, `hold:${holdId}`, ttlSeconds);
  if (!acquired) {
    const alternatives = await findNearestFreeSlots(
      court.sport,
      date,
      startTime,
      durationMinutes,
      3
    );
    return NextResponse.json(
      {
        error: "Slot is no longer available",
        code: "SLOT_TAKEN",
        alternatives,
      },
      { status: 409 }
    );
  }

  const quote = computeBookingQuote({
    court,
    date,
    startTime,
    durationMinutes,
    pricing,
    holidays: holidays || [],
    membershipTier: tier,
    coach,
    rentals,
  });

  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  const hold: SlotHold = {
    id: holdId,
    kind: "court",
    courtId: court.id,
    sport: court.sport,
    date,
    startTime,
    endTime: calcEndTime(startTime, durationMinutes),
    durationMinutes,
    coachId: coach?.id,
    rentals,
    playerId: player?.id,
    quote,
    amount: quote.totalDue,
    expiresAt,
    createdAt: new Date().toISOString(),
  };

  await db.set(`sportlab:hold:${holdId}`, hold, { ex: ttlSeconds });

  return NextResponse.json({ holdId, hold }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const parsed = patchHoldSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }
  const { holdId, rentals, removeCoach } = parsed.data;
  const hold = await db.get<SlotHold>(`sportlab:hold:${holdId}`);
  if (!hold || hold.kind !== "court") {
    return NextResponse.json({ error: "Hold not found" }, { status: 404 });
  }

  const [courts, pricing, holidays, coaches, player] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<string[]>("sportlab:holidays"),
    db.get<Coach[]>("sportlab:coaches"),
    getCurrentPlayer(),
  ]);

  const court = (courts || []).find((c) => c.id === hold.courtId);
  if (!court || !pricing) {
    return NextResponse.json({ error: "Court not found" }, { status: 404 });
  }

  // If removing coach, release coach slot locks
  if (removeCoach && hold.coachId && hold.date && hold.startTime && hold.durationMinutes) {
    const allWithCoach = buildLockKeysForSelection(
      court,
      hold.date,
      hold.startTime,
      hold.durationMinutes,
      hold.coachId
    );
    const coachKeys = allWithCoach.filter((k) => k.startsWith("sportlab:coachslot:"));
    await db.releaseSlotsIfOwned(coachKeys, `hold:${hold.id}`);
    hold.coachId = undefined;
  }

  if (rentals !== undefined) {
    hold.rentals = rentals;
  }

  const coach = hold.coachId ? (coaches || []).find((c) => c.id === hold.coachId) ?? null : null;
  hold.quote = computeBookingQuote({
    court,
    date: hold.date!,
    startTime: hold.startTime!,
    durationMinutes: hold.durationMinutes!,
    pricing,
    holidays: holidays || [],
    membershipTier: player?.membershipTier || "free",
    coach,
    rentals: hold.rentals || [],
  });
  hold.amount = hold.quote.totalDue;

  const remainingSec = Math.max(
    30,
    Math.floor((new Date(hold.expiresAt).getTime() - Date.now()) / 1000)
  );
  await db.set(`sportlab:hold:${hold.id}`, hold, { ex: remainingSec });
  return NextResponse.json({ hold });
}

export async function DELETE(req: NextRequest) {
  await ensureSeeded();
  const holdId = new URL(req.url).searchParams.get("holdId");
  if (!holdId) {
    return NextResponse.json({ error: "holdId required" }, { status: 400 });
  }
  const hold = await db.get<SlotHold>(`sportlab:hold:${holdId}`);
  if (hold && hold.kind === "court" && hold.courtId && hold.date && hold.startTime && hold.durationMinutes) {
    const courts = (await db.get<Court[]>("sportlab:courts")) || [];
    const court = courts.find((c) => c.id === hold.courtId);
    if (court) {
      const keys = buildLockKeysForSelection(
        court,
        hold.date,
        hold.startTime,
        hold.durationMinutes,
        hold.coachId
      );
      await db.releaseSlotsIfOwned(keys, `hold:${hold.id}`);
    }
  }
  await db.del(`sportlab:hold:${holdId}`);
  return NextResponse.json({ ok: true });
}

