import { NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { SiteConfig } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const config = await db.get<SiteConfig>("sportlab:site_config");
  return NextResponse.json({ config });
}

