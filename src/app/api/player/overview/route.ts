import { NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requirePlayer } from "@/lib/auth";
import { getPlayerWalletSummary } from "@/lib/payments";
import { getJakartaDateStr, daysBetween } from "@/lib/time";
import {
  Booking,
  OpenPlaySession,
  PaymentRecord,
  PricingConfig,
  WaitlistEntry,
} from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const player = auth.player;

  const [bookingIds, paymentIds, wallet, pricing, openPlayIds, waitlistPriority] =
    await Promise.all([
      db.lrange<string>(`sportlab:player:${player.id}:bookings`, 0, -1),
      db.lrange<string>(`sportlab:player:${player.id}:payments`, 0, -1),
      getPlayerWalletSummary(player.id),
      db.get<PricingConfig>("sportlab:pricing"),
      db.get<string[]>("sportlab:openplays"),
      db.get<WaitlistEntry>(`sportlab:player:${player.id}:waitlist_priority`),
    ]);

  const bookings = bookingIds.length
    ? (await db.mget<Booking>(bookingIds.map((id) => `sportlab:booking:${id}`))).filter(
        (b): b is Booking => Boolean(b)
      )
    : [];

  const payments = paymentIds.length
    ? (
        await db.mget<PaymentRecord>(paymentIds.map((id) => `sportlab:payment:${id}`))
      ).filter((p): p is PaymentRecord => Boolean(p))
    : [];

  const allOpenPlays = openPlayIds?.length
    ? (
        await db.mget<OpenPlaySession>(
          openPlayIds.map((id) => `sportlab:openplay:${id}`)
        )
      ).filter((o): o is OpenPlaySession => Boolean(o))
    : [];

  const myOpenPlays = allOpenPlays.filter((o) =>
    o.participants.some((p) => p.playerId === player.id)
  );

  // Build 6-week activity chart (hours by sport per week)
  const today = getJakartaDateStr(0);
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const wkIndex = 5 - i;
    return {
      label: wkIndex === 0 ? "This Wk" : `W-${wkIndex}`,
      padel: 0,
      tennis: 0,
      basketball: 0,
      football: 0,
      total: 0,
    };
  });

  let totalHoursPlayed = 0;
  for (const b of bookings) {
    if (b.status === "cancelled" || b.status === "no_show") continue;
    const diff = daysBetween(b.date, today);
    const hrs = b.durationMinutes / 60;
    if (diff >= 0) totalHoursPlayed += hrs;
    if (diff >= 0 && diff < 42) {
      const bucket = 5 - Math.floor(diff / 7);
      if (weeks[bucket]) {
        weeks[bucket][b.sport] = Number((weeks[bucket][b.sport] + hrs).toFixed(1));
        weeks[bucket].total = Number((weeks[bucket].total + hrs).toFixed(1));
      }
    }
  }

  let streakWeeks = 0;
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (weeks[i].total > 0) streakWeeks++;
    else if (i < weeks.length - 1) break;
  }

  const { passwordHash: _, ...safePlayer } = player;
  void _;

  return NextResponse.json({
    player: safePlayer,
    bookings,
    payments,
    wallet,
    openPlays: myOpenPlays,
    waitlistPriority,
    activity: {
      weeks,
      totalHoursPlayed: Number(totalHoursPlayed.toFixed(1)),
      streakWeeks,
    },
    memberships: pricing?.memberships || {},
  });
}

