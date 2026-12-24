import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { computeBookingQuote } from "@/lib/pricing";
import { getCurrentPlayer } from "@/lib/auth";
import { getPlayerWalletSummary } from "@/lib/payments";
import { Coach, Court, PricingConfig, PromoCode } from "@/lib/types";

const quoteSchema = z.object({
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationMinutes: z.number().int().min(30).max(240),
  coachId: z.string().optional(),
  rentals: z
    .array(z.object({ itemId: z.string(), qty: z.number().int().min(0).max(10) }))
    .optional(),
  promoCode: z.string().optional(),
  applyWallet: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const parsed = quoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid quote payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { courtId, date, startTime, durationMinutes, coachId, rentals, promoCode, applyWallet } =
      parsed.data;

    const [courts, pricing, holidays, coaches, player] = await Promise.all([
      db.get<Court[]>("sportlab:courts"),
      db.get<PricingConfig>("sportlab:pricing"),
      db.get<string[]>("sportlab:holidays"),
      db.get<Coach[]>("sportlab:coaches"),
      getCurrentPlayer(),
    ]);

    const court = (courts || []).find((c) => c.id === courtId);
    if (!court || !pricing) {
      return NextResponse.json({ error: "Court not found" }, { status: 404 });
    }

    const coach = coachId ? (coaches || []).find((c) => c.id === coachId) ?? null : null;
    const promo = promoCode
      ? await db.get<PromoCode>(`sportlab:promo:${promoCode.trim().toUpperCase()}`)
      : null;

    let walletBalanceAvailable = 0;
    let isNewUser = true;
    if (player) {
      const [wallet, priorBookings] = await Promise.all([
        getPlayerWalletSummary(player.id),
        db.lrange<string>(`sportlab:player:${player.id}:bookings`, 0, 1),
      ]);
      walletBalanceAvailable = wallet.balance;
      isNewUser = priorBookings.length === 0;
    }

    const quote = computeBookingQuote({
      court,
      date,
      startTime,
      durationMinutes,
      pricing,
      holidays: holidays || [],
      membershipTier: player?.membershipTier || "free",
      coach,
      rentals,
      promo,
      isNewUser,
      walletBalanceAvailable,
      applyWallet: Boolean(applyWallet),
    });

    return NextResponse.json({ quote });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to compute quote" },
      { status: 500 }
    );
  }
}

