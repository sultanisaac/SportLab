import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { Court, MembershipTier, OpenPlaySession, PricingConfig, SlotHold } from "@/lib/types";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ holdId?: string; plan?: string }>;
}) {
  await ensureSeeded();
  const sp = await searchParams;
  const [courts, pricing, hold] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<PricingConfig>("sportlab:pricing"),
    sp.holdId ? db.get<SlotHold>(`sportlab:hold:${sp.holdId}`) : Promise.resolve(null),
  ]);

  const openPlay =
    hold?.kind === "open_play" && hold.openPlayId
      ? await db.get<OpenPlaySession>(`sportlab:openplay:${hold.openPlayId}`)
      : null;

  const validPlans: MembershipTier[] = ["club", "elite", "corporate"];
  const membershipSlug = validPlans.includes(sp.plan as MembershipTier)
    ? (sp.plan as MembershipTier)
    : null;

  return (
    <CheckoutClient
      initialHold={hold}
      membershipSlug={membershipSlug}
      courts={(courts || []).filter((c) => c.active)}
      pricing={pricing!}
      openPlay={openPlay}
    />
  );
}

