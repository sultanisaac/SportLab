import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getAvailabilityForSportDate, getAvailableCoachesForSlot } from "@/lib/availability";
import { getJakartaDateStr } from "@/lib/time";
import { SportId } from "@/lib/types";

const VALID_SPORTS: SportId[] = ["padel", "tennis", "basketball", "football"];

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const sportParam = (searchParams.get("sport") || "padel") as SportId;
  const sport: SportId = VALID_SPORTS.includes(sportParam) ? sportParam : "padel";
  const date = searchParams.get("date") || getJakartaDateStr(0);
  const startTime = searchParams.get("startTime");
  const duration = Number(searchParams.get("duration") || 60);

  const data = await getAvailabilityForSportDate(sport, date);
  const coaches = startTime
    ? await getAvailableCoachesForSlot(sport, date, startTime, duration)
    : undefined;

  return NextResponse.json({ ...data, coaches });
}

