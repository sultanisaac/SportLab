import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requirePlayer } from "@/lib/auth";
import { Booking } from "@/lib/types";

const schema = z.object({
  bookingId: z.string().min(1),
  matchScore: z.string().min(1).max(60),
  matchResult: z.enum(["win", "loss", "draw"]),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid match log payload" }, { status: 400 });
  }
  const booking = await db.get<Booking>(`sportlab:booking:${parsed.data.bookingId}`);
  if (!booking || booking.playerId !== auth.player.id) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  booking.matchScore = parsed.data.matchScore.trim();
  booking.matchResult = parsed.data.matchResult;
  booking.updatedAt = new Date().toISOString();
  await db.set(`sportlab:booking:${booking.id}`, booking);
  return NextResponse.json({ ok: true, booking });
}

