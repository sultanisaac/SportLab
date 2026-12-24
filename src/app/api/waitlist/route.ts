import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requirePlayer } from "@/lib/auth";
import { Court, WaitlistEntry } from "@/lib/types";

const schema = z.object({
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: "Please sign in to join the waitlist" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid waitlist slot" }, { status: 400 });
  }

  const courts = (await db.get<Court[]>("sportlab:courts")) || [];
  const court = courts.find((c) => c.id === parsed.data.courtId);
  if (!court) {
    return NextResponse.json({ error: "Court not found" }, { status: 404 });
  }

  const key = `sportlab:waitlist:${court.id}:${parsed.data.date}:${parsed.data.startTime.replace(":", "")}`;
  const current = await db.lrange<WaitlistEntry>(key, 0, -1);
  if (current.some((e) => e.playerId === auth.player.id)) {
    return NextResponse.json({ ok: true, alreadyJoined: true });
  }

  const entry: WaitlistEntry = {
    id: `wl_${crypto.randomBytes(5).toString("hex")}`,
    playerId: auth.player.id,
    playerName: auth.player.name,
    playerPhone: auth.player.phone,
    courtId: court.id,
    sport: court.sport,
    date: parsed.data.date,
    startTime: parsed.data.startTime,
    createdAt: new Date().toISOString(),
  };

  await db.rpush(key, entry);
  return NextResponse.json({ ok: true, entry }, { status: 201 });
}

