import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentPlayer } from "@/lib/auth";
import { computeBookingQuote, validatePromoForOrder } from "@/lib/pricing";
import { Coach, Court, PricingConfig, PromoCode, SlotHold } from "@/lib/types";

const schema = z.object({
  code: z.string().min(2).max(40),
  holdId: z.string().optional(),
  isGuestNewUser: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ valid: false, error: "Invalid promo code" }, { status: 400 });
  }

  const code = parsed.data.code.trim().toUpperCase();
  const promo = await db.get<PromoCode>(`sportlab:promo:${code}`);
  if (!promo) {
    return NextResponse.json({ valid: false, error: "Promo code not found" }, { status: 404 });
  }

  const player = await getCurrentPlayer();
  let isNewUser = parsed.data.isGuestNewUser ?? true;
  if (player) {
    const prior = await db.lrange<string>(`sportlab:player:${player.id}:bookings`, 0, 1);
    isNewUser = prior.length === 0;
  }

  if (!parsed.data.holdId) {
    return NextResponse.json({ valid: true, promo });
  }

  const hold = await db.get<SlotHold>(`sportlab:hold:${parsed.data.holdId}`);
  if (!hold || hold.kind !== "court" || !hold.courtId) {
    return NextResponse.json({ valid: false, error: "Hold not eligible for court promo" }, { status: 400 });
  }

  const [courts, pricing, holidays, coaches] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<string[]>("sportlab:holidays"),
    db.get<Coach[]>("sportlab:coaches"),
  ]);
  const court = (courts || []).find((c) => c.id === hold.courtId);
  if (!court || !pricing) {
    return NextResponse.json({ valid: false, error: "Court not found" }, { status: 404 });
  }

  const coach = hold.coachId ? (coaches || []).find((c) => c.id === hold.coachId) ?? null : null;
  const baseQuote = computeBookingQuote({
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

  const allOffPeak = baseQuote.blocks.every((b) => b.band === "off_peak");
  const check = validatePromoForOrder(promo, {
    date: hold.date!,
    courtSubtotal: baseQuote.courtAfterEarlyBird,
    allOffPeak,
    isNewUser,
  });

  if (!check.valid) {
    const reasons: Record<string, string> = {
      inactive: "Promo code is currently inactive",
      expired: "Promo code is outside its valid date window",
      limit: "Promo code has reached its usage limit",
      min_spend: `Minimum court spend of Rp ${promo.minSpend.toLocaleString("id-ID")} required`,
      off_peak_only: "Promo code is valid for Off Peak weekday slots only",
      new_users_only: "Promo code is valid for first bookings on new accounts only",
    };
    return NextResponse.json(
      { valid: false, error: reasons[check.reason || "inactive"] || "Promo not eligible" },
      { status: 400 }
    );
  }

  const withPromo = computeBookingQuote({
    court,
    date: hold.date!,
    startTime: hold.startTime!,
    durationMinutes: hold.durationMinutes!,
    pricing,
    holidays: holidays || [],
    membershipTier: player?.membershipTier || "free",
    coach,
    rentals: hold.rentals || [],
    promo,
    isNewUser,
  });

  return NextResponse.json({
    valid: true,
    promo,
    discount: withPromo.promoDiscount,
    quote: withPromo,
  });
}

