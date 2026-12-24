import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { PricingConfig } from "@/lib/types";
import { PricingClient } from "@/components/pricing/PricingClient";

export const dynamic = "force-dynamic";

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await ensureSeeded();
  const sp = await searchParams;
  const pricing = await db.get<PricingConfig>("sportlab:pricing");
  return <PricingClient pricing={pricing!} initialTab={sp.tab} />;
}

