import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { Court } from "@/lib/types";
import { PlayerPortalClient } from "@/components/player/PlayerPortalClient";

export const dynamic = "force-dynamic";

export default async function PlayerPortalPage() {
  await ensureSeeded();
  const courts = ((await db.get<Court[]>("sportlab:courts")) || []).filter((c) => c.active);
  return <PlayerPortalClient courts={courts} />;
}

