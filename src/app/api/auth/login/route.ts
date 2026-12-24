import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { createSession, setSessionCookie, verifyPassword } from "@/lib/auth";
import { Player } from "@/lib/types";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!(await checkRateLimit(ip, "login", 25, 60))) {
    return NextResponse.json({ error: "Too many login attempts, please wait" }, { status: 429 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
  }

  const emailLower = parsed.data.email.trim().toLowerCase();
  const userId = await db.get<string>(`sportlab:player:email:${emailLower}`);
  if (!userId) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const player = await db.get<Player>(`sportlab:player:${userId}`);
  if (!player || !verifyPassword(parsed.data.password, player.passwordHash)) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const token = await createSession(player);
  await setSessionCookie(token);

  const { passwordHash: _, ...safeUser } = player;
  void _;
  return NextResponse.json({ ok: true, user: safeUser });
}

