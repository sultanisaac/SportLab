import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getTodayOpenSlotsSummary } from "@/lib/availability";

export async function GET() {
  await ensureSeeded();
  const summary = await getTodayOpenSlotsSummary();
  return NextResponse.json({ summary, updatedAt: new Date().toISOString() });
}

