import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { Coach } from "@/lib/types";

const coachSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(100),
  sports: z.array(z.enum(["padel", "tennis", "basketball", "football"])).min(1),
  titleId: z.string().min(2).max(100),
  titleEn: z.string().min(2).max(100),
  bioId: z.string().min(2).max(500),
  bioEn: z.string().min(2).max(500),
  certifications: z.array(z.string()).default([]),
  languages: z.array(z.string()).default(["ID", "EN"]),
  hourlyRate: z.number().int().min(100_000),
  isHeadCoach: z.boolean().default(false),
  active: z.boolean().default(true),
});

export async function GET() {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const coaches = (await db.get<Coach[]>("sportlab:coaches")) || [];
  return NextResponse.json({ coaches });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const parsed = coachSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid coach payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const d = parsed.data;
  const coaches = (await db.get<Coach[]>("sportlab:coaches")) || [];
  const existingIdx = d.id ? coaches.findIndex((c) => c.id === d.id) : -1;

  const fullWeek = {
    0: [{ start: "07:00", end: "21:00" }],
    1: [{ start: "07:00", end: "22:00" }],
    2: [{ start: "07:00", end: "22:00" }],
    3: [{ start: "07:00", end: "22:00" }],
    4: [{ start: "07:00", end: "22:00" }],
    5: [{ start: "07:00", end: "22:00" }],
    6: [{ start: "07:00", end: "21:00" }],
  };

  const coach: Coach = {
    id: d.id || `coach_${crypto.randomBytes(4).toString("hex")}`,
    name: d.name.trim(),
    sports: d.sports,
    title: { id: d.titleId, en: d.titleEn },
    bio: { id: d.bioId, en: d.bioEn },
    certifications: d.certifications,
    languages: d.languages,
    hourlyRate: d.hourlyRate,
    rating: existingIdx >= 0 ? coaches[existingIdx].rating : 4.9,
    sessionsCount: existingIdx >= 0 ? coaches[existingIdx].sessionsCount : 0,
    isHeadCoach: d.isHeadCoach,
    photo: existingIdx >= 0 ? coaches[existingIdx].photo : "/images/coach-academy.jpg",
    weeklyAvailability:
      existingIdx >= 0 ? coaches[existingIdx].weeklyAvailability : fullWeek,
    active: d.active,
  };

  if (existingIdx >= 0) coaches[existingIdx] = coach;
  else coaches.push(coach);

  await Promise.all([
    db.set("sportlab:coaches", coaches),
    db.set(`sportlab:coach:${coach.id}`, coach),
  ]);
  return NextResponse.json({ ok: true, coach });
}

