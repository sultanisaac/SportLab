import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireStaff } from "@/lib/auth";
import { logActivity } from "@/lib/payments";
import { Booking } from "@/lib/types";

const schema = z.object({
  bookingCode: z.string().min(4).max(30),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid booking code" }, { status: 400 });
  }

  const code = parsed.data.bookingCode.trim().toUpperCase();
  const bookingId = await db.get<string>(`sportlab:booking:code:${code}`);
  if (!bookingId) {
    return NextResponse.json({ error: `Booking code ${code} not found` }, { status: 404 });
  }

  const booking = await db.get<Booking>(`sportlab:booking:${bookingId}`);
  if (!booking) {
    return NextResponse.json({ error: "Booking record missing" }, { status: 404 });
  }

  if (booking.status === "cancelled" || booking.status === "rained_out") {
    return NextResponse.json({ error: `Booking ${code} is ${booking.status}` }, { status: 400 });
  }

  booking.status = "checked_in";
  booking.updatedAt = new Date().toISOString();
  await db.set(`sportlab:booking:${booking.id}`, booking);

  await logActivity({
    type: "checkin",
    title: { id: "Check In Kode Berhasil", en: "Booking Code Check In" },
    detail: {
      id: `${booking.playerName} (${booking.bookingCode}) check in di ${booking.courtName.id} oleh ${auth.player.name}`,
      en: `${booking.playerName} (${booking.bookingCode}) checked in at ${booking.courtName.en} by ${auth.player.name}`,
    },
  });

  return NextResponse.json({ ok: true, booking });
}

