import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { PricingConfig } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const [pricing, holidays] = await Promise.all([
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<string[]>("sportlab:holidays"),
  ]);
  return NextResponse.json({ pricing, holidays: holidays || [] });
}

export async function PUT(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = (await req.json()) as { pricing?: PricingConfig; holidays?: string[] };
  if (body.pricing) {
    await db.set("sportlab:pricing", body.pricing);
  }
  if (Array.isArray(body.holidays)) {
    await db.set("sportlab:holidays", body.holidays);
  }
  return NextResponse.json({ ok: true });
}

