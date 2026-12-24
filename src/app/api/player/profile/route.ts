import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { hashPassword, requirePlayer, verifyPassword } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().min(6).max(30).optional(),
  preferredSports: z.array(z.enum(["padel", "tennis", "basketball", "football"])).optional(),
  preferredCourt: z.string().optional(),
  dominantHand: z.enum(["right", "left"]).optional(),
  levels: z
    .object({
      padel: z.number().min(1).max(7),
      tennis: z.number().min(1).max(7),
      basketball: z.number().min(1).max(7),
      football: z.number().min(1).max(7),
    })
    .optional(),
  language: z.enum(["id", "en"]).optional(),
  notificationsEnabled: z.boolean().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).max(100).optional(),
});

export async function PATCH(req: NextRequest) {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile data", details: parsed.error.flatten() }, { status: 400 });
  }

  const player = { ...auth.player };
  const d = parsed.data;

  if (d.newPassword) {
    if (!d.currentPassword || !verifyPassword(d.currentPassword, player.passwordHash)) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    player.passwordHash = hashPassword(d.newPassword);
  }

  if (d.name !== undefined) player.name = d.name.trim();
  if (d.phone !== undefined) player.phone = d.phone.trim();
  if (d.preferredSports !== undefined) player.preferredSports = d.preferredSports;
  if (d.preferredCourt !== undefined) player.preferredCourt = d.preferredCourt;
  if (d.dominantHand !== undefined) player.dominantHand = d.dominantHand;
  if (d.levels !== undefined) player.levels = d.levels;
  if (d.language !== undefined) player.language = d.language;
  if (d.notificationsEnabled !== undefined) player.notificationsEnabled = d.notificationsEnabled;

  await db.set(`sportlab:player:${player.id}`, player);
  const { passwordHash: _, ...safe } = player;
  void _;
  return NextResponse.json({ ok: true, player: safe });
}

