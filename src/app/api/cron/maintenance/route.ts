import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getBookingsForDate } from "@/lib/availability";
import { getJakartaDateStr, isSlotInPast } from "@/lib/time";
import { logActivity } from "@/lib/payments";
import { PaymentRecord, Player } from "@/lib/types";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  await ensureSeeded();
  const now = Date.now();
  let expiredPayments = 0;
  let completedBookings = 0;
  let renewalReminders = 0;

  // 1. Expire stale pending payments
  const paymentIds = await db.lrange<string>("sportlab:payments:all", 0, 199);
  const payments = paymentIds.length
    ? (
        await db.mget<PaymentRecord>(paymentIds.map((pid) => `sportlab:payment:${pid}`))
      ).filter((pay): pay is PaymentRecord => Boolean(pay))
    : [];
  const expiredUpdates: Promise<unknown>[] = [];
  for (const pay of payments) {
    if (pay.status === "PENDING" && pay.expiresAt && new Date(pay.expiresAt).getTime() <= now) {
      pay.status = "EXPIRED";
      expiredUpdates.push(db.set(`sportlab:payment:${pay.id}`, pay));
      expiredPayments++;
    }
  }
  if (expiredUpdates.length > 0) await Promise.all(expiredUpdates);

  // 2. Mark ended bookings from today & yesterday as completed
  for (const offset of [-1, 0]) {
    const dStr = getJakartaDateStr(offset);
    const bookings = await getBookingsForDate(dStr);
    for (const b of bookings) {
      if ((b.status === "confirmed" || b.status === "checked_in") && isSlotInPast(b.date, b.endTime)) {
        b.status = "completed";
        b.updatedAt = new Date().toISOString();
        await db.set(`sportlab:booking:${b.id}`, b);
        completedBookings++;
      }
    }
  }

  // 3. Check upcoming membership renewals (within 3 days)
  const playerIds = await db.smembers("sportlab:players");
  const players = playerIds.length
    ? (
        await db.mget<Player>(playerIds.map((pid) => `sportlab:player:${pid}`))
      ).filter((p): p is Player => Boolean(p))
    : [];
  for (const p of players) {
    if (p.membershipTier !== "free" && p.membershipRenewsAt) {
      const daysLeft = Math.ceil(
        (new Date(p.membershipRenewsAt).getTime() - now) / (1000 * 60 * 60 * 24)
      );
      if (daysLeft > 0 && daysLeft <= 3) {
        renewalReminders++;
        await logActivity({
          type: "membership_upgraded",
          title: { id: "Pengingat Perpanjangan Member", en: "Membership Renewal Reminder" },
          detail: {
            id: `${p.name} (${p.membershipTier.toUpperCase()}) akan diperpanjang dalam ${daysLeft} hari`,
            en: `${p.name} (${p.membershipTier.toUpperCase()}) renews in ${daysLeft} day(s)`,
          },
        });
      }
    }
  }

  return NextResponse.json({
    ok: true,
    expiredPayments,
    completedBookings,
    renewalReminders,
    ranAt: new Date().toISOString(),
  });
}

