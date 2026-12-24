import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { createSession, hashPassword, setSessionCookie } from "@/lib/auth";
import { logActivity } from "@/lib/payments";
import { Player, SportId } from "@/lib/types";

const schema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(6).max(30),
  password: z.string().min(6).max(100),
  preferredSport: z.enum(["padel", "tennis", "basketball", "football"]).optional(),
  level: z.number().min(1).max(7).optional(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!(await checkRateLimit(ip, "register", 15, 60))) {
    return NextResponse.json({ error: "Too many registrations, please wait" }, { status: 429 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check all fields", details: parsed.error.flatten() }, { status: 400 });
  }

  const emailLower = parsed.data.email.trim().toLowerCase();
  const existing = await db.get<string>(`sportlab:player:email:${emailLower}`);
  if (existing) {
    return NextResponse.json({ error: "Email is already registered" }, { status: 409 });
  }

  const sport: SportId = parsed.data.preferredSport || "padel";
  const lvl = parsed.data.level ?? 2.5;
  const player: Player = {
    id: `plr_${crypto.randomBytes(6).toString("hex")}`,
    email: emailLower,
    passwordHash: hashPassword(parsed.data.password),
    role: "player",
    name: parsed.data.name.trim(),
    phone: parsed.data.phone.trim(),
    preferredSports: [sport],
    levels: {
      padel: sport === "padel" ? lvl : 2.0,
      tennis: sport === "tennis" ? lvl : 2.0,
      basketball: sport === "basketball" ? lvl : 2.0,
      football: sport === "football" ? lvl : 2.0,
    },
    membershipTier: "free",
    membershipDiscountSaved: 0,
    membershipFreeHoursUsed: 0,
    membershipFreeOpenPlayUsed: 0,
    language: "id",
    notificationsEnabled: true,
    coachingPacks: [],
    createdAt: new Date().toISOString(),
  };

  await Promise.all([
    db.set(`sportlab:player:${player.id}`, player),
    db.set(`sportlab:player:email:${emailLower}`, player.id),
    db.sadd("sportlab:players", player.id),
  ]);

  const token = await createSession(player);
  await setSessionCookie(token);

  await logActivity({
    type: "player_signup",
    title: { id: "Pemain Baru Mendaftar", en: "New Player Registered" },
    detail: {
      id: `${player.name} (${player.email}) membuat akun SportLab`,
      en: `${player.name} (${player.email}) created a SportLab account`,
    },
  });

  const { passwordHash: _, ...safeUser } = player;
  void _;
  return NextResponse.json({ ok: true, user: safeUser }, { status: 201 });
}

