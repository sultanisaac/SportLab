import { NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { PricingConfig } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const [pricing, holidays] = await Promise.all([
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<string[]>("sportlab:holidays"),
  ]);
  return NextResponse.json({ pricing, holidays: holidays || [] });
}

