import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { createSession, setSessionCookie } from "@/lib/auth";
import { Player } from "@/lib/types";

const DEMO_MAP: Record<string, string> = {
  "player@sportlab.id": "player_rizky",
  "dinda@sportlab.id": "player_dinda",
  "admin@sportlab.id": "staff_bima",
  "desk@sportlab.id": "staff_putri",
};

const schema = z.object({
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid demo account" }, { status: 400 });
  }
  const emailLower = parsed.data.email.trim().toLowerCase();
  const demoId = DEMO_MAP[emailLower];
  if (!demoId) {
    return NextResponse.json({ error: "Not an allowed demo account" }, { status: 403 });
  }

  const player = await db.get<Player>(`sportlab:player:${demoId}`);
  if (!player) {
    return NextResponse.json({ error: "Demo account not seeded" }, { status: 404 });
  }

  const token = await createSession(player);
  await setSessionCookie(token);

  const { passwordHash: _, ...safeUser } = player;
  void _;
  return NextResponse.json({ ok: true, user: safeUser });
}

