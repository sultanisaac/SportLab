import { NextResponse } from "next/server";
import { isUpstashConfigured } from "@/lib/redis";
import { getXenditMode } from "@/lib/xendit";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  return NextResponse.json({
    ok: true,
    storage: isUpstashConfigured() ? "upstash_redis" : "memory_fallback",
    xenditMode: getXenditMode(),
    webhookTokenConfigured: Boolean(process.env.XENDIT_WEBHOOK_TOKEN),
    cronSecretConfigured: Boolean(process.env.CRON_SECRET),
    timestamp: new Date().toISOString(),
  });
}

