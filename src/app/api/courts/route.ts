import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { Court } from "@/lib/types";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const sport = new URL(req.url).searchParams.get("sport");
  const courts = (await db.get<Court[]>("sportlab:courts")) || [];
  const filtered = sport ? courts.filter((c) => c.sport === sport && c.active) : courts.filter((c) => c.active);
  return NextResponse.json({ courts: filtered });
}

