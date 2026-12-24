import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getTodayOpenSlotsSummary } from "@/lib/availability";
import { Coach, Court, OpenPlaySession, PricingConfig, SiteConfig } from "@/lib/types";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureSeeded();

  const [config, pricing, courts, coaches, openPlayIds, initialSummary] =
    await Promise.all([
      db.get<SiteConfig>("sportlab:site_config"),
      db.get<PricingConfig>("sportlab:pricing"),
      db.get<Court[]>("sportlab:courts"),
      db.get<Coach[]>("sportlab:coaches"),
      db.get<string[]>("sportlab:openplays"),
      getTodayOpenSlotsSummary(),
    ]);

  const openPlays = openPlayIds?.length
    ? (
        await db.mget<OpenPlaySession>(
          openPlayIds.map((id) => `sportlab:openplay:${id}`)
        )
      ).filter((o): o is OpenPlaySession => Boolean(o && o.active))
    : [];

  return (
    <HomeClient
      config={config!}
      pricing={pricing!}
      courts={(courts || []).filter((c) => c.active)}
      coaches={(coaches || []).filter((c) => c.active)}
      openPlays={openPlays}
      initialSummary={initialSummary}
    />
  );
}

