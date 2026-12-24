import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireStaff } from "@/lib/auth";
import { getBookingsForDate } from "@/lib/availability";
import { getJakartaDateStr } from "@/lib/time";
import { BlockItem, Court } from "@/lib/types";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const date = new URL(req.url).searchParams.get("date") || getJakartaDateStr(0);
  const [courts, bookings, allBlocks] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    getBookingsForDate(date),
    db.get<BlockItem[]>("sportlab:blocks"),
  ]);

  const blocks = (allBlocks || []).filter((b) => b.date === date);
  return NextResponse.json({
    date,
    courts: (courts || []).filter((c) => c.active),
    bookings,
    blocks,
  });
}

