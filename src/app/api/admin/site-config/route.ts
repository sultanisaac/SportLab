import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { SiteConfig } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const config = await db.get<SiteConfig>("sportlab:site_config");
  return NextResponse.json({ config });
}

export async function PUT(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = (await req.json()) as { config?: SiteConfig };
  if (!body.config) {
    return NextResponse.json({ error: "config required" }, { status: 400 });
  }
  await db.set("sportlab:site_config", body.config);
  return NextResponse.json({ ok: true, config: body.config });
}

