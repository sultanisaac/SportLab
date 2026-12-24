import React from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getTodayOpenSlotsSummary } from "@/lib/availability";
import { Coach, Court, PricingConfig, SiteConfig, SportId } from "@/lib/types";
import { SportDetailClient } from "@/components/sports/SportDetailClient";

export const dynamic = "force-dynamic";

const VALID: SportId[] = ["padel", "tennis", "basketball", "football"];

export default async function SportPage({
  params,
}: {
  params: Promise<{ sport: string }>;
}) {
  const { sport } = await params;
  if (!VALID.includes(sport as SportId)) notFound();
  const sid = sport as SportId;

  await ensureSeeded();
  const [courts, coaches, pricing, config, summary] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<Coach[]>("sportlab:coaches"),
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<SiteConfig>("sportlab:site_config"),
    getTodayOpenSlotsSummary(),
  ]);

  const sportCourts = (courts || []).filter((c) => c.sport === sid && c.active);
  const sportCoaches = (coaches || []).filter((c) => c.active && c.sports.includes(sid));
  const faqs = (config?.faqs || []).filter((f) => f.sport === sid || f.sport === "general").slice(0, 6);

  return (
    <SportDetailClient
      sport={sid}
      courts={sportCourts}
      coaches={sportCoaches}
      pricing={pricing!}
      faqs={faqs}
      openSlots={summary[sid] || []}
    />
  );
}

