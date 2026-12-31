import { NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireStaff } from "@/lib/auth";
import { getBookingsForDate } from "@/lib/availability";
import { getPlayerWalletSummary } from "@/lib/payments";
import { getJakartaDateStr } from "@/lib/time";
import { ActivityEvent, Court, PaymentRecord, Player, SportId } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const today = getJakartaDateStr(0);
  const monthPrefix = today.slice(0, 7);

  const [courts, playerIds, paymentIds, activity] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.smembers("sportlab:players"),
    db.lrange<string>("sportlab:payments:all", 0, 499),
    db.lrange<ActivityEvent>("sportlab:activity", 0, 40),
  ]);

  const activeCourts = (courts || []).filter((c) => c.active && !c.parentCourt);
  const players = playerIds.length
    ? (await db.mget<Player>(playerIds.map((id) => `sportlab:player:${id}`))).filter(
        (p): p is Player => Boolean(p)
      )
    : [];

  const payments = paymentIds.length
    ? (
        await db.mget<PaymentRecord>(paymentIds.map((id) => `sportlab:payment:${id}`))
      ).filter((p): p is PaymentRecord => Boolean(p))
    : [];

  // Wallet liability across all players (fetched in parallel)
  const playerAccounts = players.filter((p) => p.role === "player");
  const walletSummaries = await Promise.all(
    playerAccounts.map((p) => getPlayerWalletSummary(p.id))
  );
  const walletLiability = walletSummaries.reduce((sum, ws) => sum + ws.balance, 0);

  const activeMembers = players.filter(
    (p) => p.role === "player" && p.membershipTier !== "free"
  ).length;

  // Revenue KPIs
  let todayRevenue = 0;
  let mtdRevenue = 0;
  for (const pay of payments) {
    if (pay.status !== "PAID") continue;
    const paidDate = (pay.paidAt || pay.createdAt).slice(0, 10);
    if (paidDate === today) todayRevenue += pay.amount;
    if (paidDate.startsWith(monthPrefix)) mtdRevenue += pay.amount;
  }

  // Last 7 days bookings for utilization, revenue by sport, heatmap, peak/off-peak
  const sports: SportId[] = ["padel", "tennis", "basketball", "football"];
  const revenueBySport: Record<SportId, number> = {
    padel: 0,
    tennis: 0,
    basketball: 0,
    football: 0,
  };
  const courtHoursMap = new Map<string, { name: string; sport: SportId; hours: number; revenue: number }>();
  let peakHours = 0;
  let offPeakHours = 0;
  let todayBookedHalfHours = 0;
  let bookingsTodayCount = 0;
  let sevenDayBookedHalfHours = 0;

  const heatmap: { day: string; hours: Record<number, number> }[] = [];
  const offsets = [-5, -4, -3, -2, -1, 0, 1];
  const dayDates = offsets.map((offset) => getJakartaDateStr(offset));
  const sevenDaysBookings = await Promise.all(
    dayDates.map((dStr) => getBookingsForDate(dStr))
  );

  for (let i = 0; i < dayDates.length; i++) {
    const dStr = dayDates[i];
    const dayBookings = sevenDaysBookings[i];
    const hourCounts: Record<number, number> = {};

    for (const b of dayBookings) {
      if (b.status === "cancelled" || b.status === "rained_out") continue;
      const halfHours = Math.round(b.durationMinutes / 30);
      const hrs = b.durationMinutes / 60;
      const startHr = parseInt(b.startTime.slice(0, 2), 10);

      if (dStr === today) {
        todayBookedHalfHours += halfHours;
        bookingsTodayCount++;
      }
      sevenDayBookedHalfHours += halfHours;
      revenueBySport[b.sport] += b.totalValue;

      if (startHr >= 16) peakHours += hrs;
      else offPeakHours += hrs;

      const cur = courtHoursMap.get(b.courtId) || {
        name: b.courtName.en,
        sport: b.sport,
        hours: 0,
        revenue: 0,
      };
      cur.hours += hrs;
      cur.revenue += b.totalValue;
      courtHoursMap.set(b.courtId, cur);

      const durHrs = Math.ceil(hrs);
      for (let h = startHr; h < Math.min(24, startHr + durHrs); h++) {
        hourCounts[h] = (hourCounts[h] || 0) + 1;
      }
    }
    heatmap.push({ day: dStr, hours: hourCounts });
  }

  const totalHalfHoursPerDay = activeCourts.length * 36;
  const utilizationTodayPct = Math.min(
    100,
    Math.round((todayBookedHalfHours / Math.max(1, totalHalfHoursPerDay)) * 100)
  );
  const utilization7DayPct = Math.min(
    100,
    Math.round((sevenDayBookedHalfHours / Math.max(1, totalHalfHoursPerDay * 7)) * 100)
  );

  const topCourts = Array.from(courtHoursMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return NextResponse.json({
    role: auth.player.role,
    kpis: {
      todayRevenue,
      mtdRevenue,
      utilizationTodayPct,
      utilization7DayPct,
      bookingsTodayCount,
      activeMembers,
      totalPlayers: players.filter((p) => p.role === "player").length,
      walletLiability,
    },
    charts: {
      revenueBySport: sports.map((s) => ({ sport: s, revenue: revenueBySport[s] })),
      peakVsOffPeak: {
        peakHours: Number(peakHours.toFixed(1)),
        offPeakHours: Number(offPeakHours.toFixed(1)),
      },
      topCourts,
      heatmap,
    },
    activity,
  });
}

