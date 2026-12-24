import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getAvailableCoachesForSlot } from "@/lib/availability";
import { Coach, SportId } from "@/lib/types";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const sport = searchParams.get("sport") as SportId | null;
  const date = searchParams.get("date");
  const startTime = searchParams.get("startTime");
  const duration = Number(searchParams.get("duration") || 60);

  if (sport && date && startTime) {
    const coaches = await getAvailableCoachesForSlot(sport, date, startTime, duration);
    return NextResponse.json({ coaches });
  }

  const coaches = (await db.get<Coach[]>("sportlab:coaches")) || [];
  const filtered = sport
    ? coaches.filter((c) => c.active && c.sports.includes(sport))
    : coaches.filter((c) => c.active);
  return NextResponse.json({ coaches: filtered });
}

