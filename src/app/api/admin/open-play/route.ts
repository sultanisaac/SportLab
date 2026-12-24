import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { Court, OpenPlaySession } from "@/lib/types";

const createSchema = z.object({
  sport: z.enum(["padel", "tennis", "basketball", "football"]),
  courtId: z.string().min(1),
  titleId: z.string().min(3).max(120),
  titleEn: z.string().min(3).max(120),
  descriptionId: z.string().min(3).max(300),
  descriptionEn: z.string().min(3).max(300),
  format: z.string().min(2).max(60),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  levelMin: z.number().min(1).max(7),
  levelMax: z.number().min(1).max(7),
  maxPlayers: z.number().int().min(4).max(30),
  pricePerPlayer: z.number().int().min(25_000),
});

export async function GET() {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const ids = (await db.get<string[]>("sportlab:openplays")) || [];
  const list = ids.length
    ? (
        await db.mget<OpenPlaySession>(ids.map((id) => `sportlab:openplay:${id}`))
      ).filter((o): o is OpenPlaySession => Boolean(o))
    : [];
  return NextResponse.json({ sessions: list });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Open Play session", details: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;
  const courts = (await db.get<Court[]>("sportlab:courts")) || [];
  const court = courts.find((c) => c.id === d.courtId);
  if (!court) {
    return NextResponse.json({ error: "Court not found" }, { status: 404 });
  }

  const session: OpenPlaySession = {
    id: `op_${crypto.randomBytes(5).toString("hex")}`,
    sport: d.sport,
    courtId: court.id,
    courtName: court.name,
    title: { id: d.titleId, en: d.titleEn },
    description: { id: d.descriptionId, en: d.descriptionEn },
    format: d.format,
    date: d.date,
    startTime: d.startTime,
    endTime: d.endTime,
    levelMin: d.levelMin,
    levelMax: d.levelMax,
    maxPlayers: d.maxPlayers,
    pricePerPlayer: d.pricePerPlayer,
    participants: [],
    active: true,
  };

  const ids = (await db.get<string[]>("sportlab:openplays")) || [];
  ids.unshift(session.id);
  await Promise.all([
    db.set(`sportlab:openplay:${session.id}`, session),
    db.set("sportlab:openplays", ids),
  ]);
  return NextResponse.json({ ok: true, session }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const ids = ((await db.get<string[]>("sportlab:openplays")) || []).filter((x) => x !== id);
  await Promise.all([
    db.set("sportlab:openplays", ids),
    db.del(`sportlab:openplay:${id}`),
  ]);
  return NextResponse.json({ ok: true });
}

