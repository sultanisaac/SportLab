import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { OpenPlaySession } from "@/lib/types";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const sport = new URL(req.url).searchParams.get("sport");
  const ids = (await db.get<string[]>("sportlab:openplays")) || [];
  const items = await db.mget<OpenPlaySession>(ids.map((id) => `sportlab:openplay:${id}`));
  const sessions = items
    .filter((s): s is OpenPlaySession => Boolean(s && s.active))
    .filter((s) => (!sport ? true : s.sport === sport))
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  return NextResponse.json({ sessions });
}

