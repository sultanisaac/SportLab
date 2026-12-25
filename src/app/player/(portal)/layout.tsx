import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { Court } from "@/lib/types";
import { PlayerPortalShell } from "@/components/player/PlayerPortalContext";

export const dynamic = "force-dynamic";

export default async function PlayerPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureSeeded();
  const courts = ((await db.get<Court[]>("sportlab:courts")) || []).filter((c) => c.active);
  return <PlayerPortalShell courts={courts}>{children}</PlayerPortalShell>;
}

