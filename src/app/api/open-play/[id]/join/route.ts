import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentPlayer } from "@/lib/auth";
import { OpenPlaySession, SlotHold } from "@/lib/types";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const { id } = await context.params;
  const session = await db.get<OpenPlaySession>(`sportlab:openplay:${id}`);
  if (!session || !session.active) {
    return NextResponse.json({ error: "Open Play session not found" }, { status: 404 });
  }
  if (session.participants.length >= session.maxPlayers) {
    return NextResponse.json({ error: "This Open Play session is already full" }, { status: 409 });
  }

  const player = await getCurrentPlayer();
  if (player && session.participants.some((p) => p.playerId === player.id)) {
    return NextResponse.json({ error: "You have already joined this session" }, { status: 409 });
  }

  const holdId = `hold_op_${crypto.randomBytes(6).toString("hex")}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const hold: SlotHold = {
    id: holdId,
    kind: "open_play",
    openPlayId: session.id,
    sport: session.sport,
    courtId: session.courtId,
    date: session.date,
    startTime: session.startTime,
    endTime: session.endTime,
    playerId: player?.id,
    amount: session.pricePerPlayer,
    expiresAt,
    createdAt: new Date().toISOString(),
  };

  await db.set(`sportlab:hold:${holdId}`, hold, { ex: 600 });
  return NextResponse.json({ holdId, hold });
}

