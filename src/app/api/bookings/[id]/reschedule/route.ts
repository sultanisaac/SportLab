import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requirePlayer } from "@/lib/auth";
import { buildLockKeysForSelection } from "@/lib/availability";
import { computeBookingQuote } from "@/lib/pricing";
import { addWalletEntry, releaseBookingSlots } from "@/lib/payments";
import { calcEndTime, hoursUntilSlot, isSlotInPast } from "@/lib/time";
import { Booking, Court, PricingConfig, SiteConfig } from "@/lib/types";

const schema = z.object({
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  const booking = await db.get<Booking>(`sportlab:booking:${id}`);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  if (booking.playerId !== auth.player.id && auth.player.role === "player") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (booking.status !== "confirmed") {
    return NextResponse.json({ error: "Only confirmed bookings can be rescheduled" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reschedule slot" }, { status: 400 });
  }
  const { courtId, date, startTime } = parsed.data;
  if (isSlotInPast(date, startTime)) {
    return NextResponse.json({ error: "Target slot is in the past" }, { status: 400 });
  }

  const [courts, pricing, holidays, config] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<string[]>("sportlab:holidays"),
    db.get<SiteConfig>("sportlab:site_config"),
  ]);

  const freeHours = config?.freeCancelHours ?? 24;
  const partialHours = config?.partialCancelHours ?? 6;
  const hrsLeft = hoursUntilSlot(booking.date, booking.startTime);

  const canReschedule =
    hrsLeft >= freeHours ||
    (hrsLeft >= partialHours &&
      auth.player.membershipTier === "elite" &&
      booking.rescheduleCount < 1);

  if (!canReschedule) {
    return NextResponse.json(
      { error: "Reschedule window has passed for your membership tier" },
      { status: 403 }
    );
  }

  const targetCourt = (courts || []).find((c) => c.id === courtId && c.active);
  if (!targetCourt || !pricing) {
    return NextResponse.json({ error: "Target court not found" }, { status: 404 });
  }

  const newKeys = buildLockKeysForSelection(
    targetCourt,
    date,
    startTime,
    booking.durationMinutes,
    booking.coachId
  );
  const locked = await db.acquireSlotsLock(newKeys, `booking:${booking.id}`);
  if (!locked) {
    return NextResponse.json({ error: "Selected new slot is already taken" }, { status: 409 });
  }

  // Release old slots
  const oldDate = booking.date;
  await releaseBookingSlots(booking);
  await db.zrem(`sportlab:bookings:${oldDate}`, booking.id);

  // Price difference check
  const newQuote = computeBookingQuote({
    court: targetCourt,
    date,
    startTime,
    durationMinutes: booking.durationMinutes,
    pricing,
    holidays: holidays || [],
    membershipTier: auth.player.membershipTier,
  });

  const diff = newQuote.subtotalBeforeWallet - booking.totalValue;
  let walletCreditAdded = 0;
  if (diff < 0) {
    walletCreditAdded = Math.abs(diff);
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    await addWalletEntry(booking.playerId, {
      amount: walletCreditAdded,
      type: "refund",
      note: {
        id: `Selisih harga ubah jadwal ${booking.bookingCode}`,
        en: `Price difference credit from rescheduling ${booking.bookingCode}`,
      },
      bookingId: booking.id,
      expiresAt,
    });
  }

  booking.courtId = targetCourt.id;
  booking.courtName = targetCourt.name;
  booking.sport = targetCourt.sport;
  booking.date = date;
  booking.startTime = startTime;
  booking.endTime = calcEndTime(startTime, booking.durationMinutes);
  booking.rescheduleCount += 1;
  booking.updatedAt = new Date().toISOString();

  await db.set(`sportlab:booking:${booking.id}`, booking);
  await db.zadd(
    `sportlab:bookings:${booking.date}`,
    parseInt(booking.startTime.replace(":", ""), 10),
    booking.id
  );

  return NextResponse.json({
    ok: true,
    booking,
    priceDifference: diff,
    walletCreditAdded,
  });
}

