import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireStaff } from "@/lib/auth";
import { getXenditMode } from "@/lib/xendit";
import { PaymentRecord } from "@/lib/types";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get("status") || "ALL";
  const dateFilter = searchParams.get("date") || "";

  const ids = await db.lrange<string>("sportlab:payments:all", 0, 499);
  const all = ids.length
    ? (
        await db.mget<PaymentRecord>(ids.map((id) => `sportlab:payment:${id}`))
      ).filter((p): p is PaymentRecord => Boolean(p))
    : [];

  const filtered = all.filter((p) => {
    if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
    if (dateFilter && !(p.paidAt || p.createdAt).startsWith(dateFilter)) return false;
    return true;
  });

  // Daily settlement summary
  const settlementMap = new Map<string, { date: string; count: number; totalIdr: number }>();
  for (const p of all) {
    if (p.status !== "PAID") continue;
    const d = (p.paidAt || p.createdAt).slice(0, 10);
    const cur = settlementMap.get(d) || { date: d, count: 0, totalIdr: 0 };
    cur.count++;
    cur.totalIdr += p.amount;
    settlementMap.set(d, cur);
  }

  const origin =
    process.env.APP_BASE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : req.nextUrl.origin);

  return NextResponse.json({
    xenditMode: getXenditMode(),
    webhookUrl: `${origin}/api/webhooks/xendit`,
    payments: filtered,
    settlements: Array.from(settlementMap.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    ),
  });
}

