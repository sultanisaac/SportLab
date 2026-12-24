import { NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requirePlayer } from "@/lib/auth";
import { Booking } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const ids = await db.lrange<string>(`sportlab:player:${auth.player.id}:bookings`, 0, -1);
  const bookings = ids.length
    ? (await db.mget<Booking>(ids.map((id) => `sportlab:booking:${id}`))).filter(
        (b): b is Booking => Boolean(b)
      )
    : [];

  return NextResponse.json({ bookings });
}

