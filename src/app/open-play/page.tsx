import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { OpenPlaySession } from "@/lib/types";
import { OpenPlayClient } from "@/components/openplay/OpenPlayClient";

export const dynamic = "force-dynamic";

export default async function OpenPlayPage({
  searchParams,
}: {
  searchParams: Promise<{ sport?: string }>;
}) {
  await ensureSeeded();
  const sp = await searchParams;
  const ids = (await db.get<string[]>("sportlab:openplays")) || [];
  const items = ids.length
    ? (
        await db.mget<OpenPlaySession>(ids.map((id) => `sportlab:openplay:${id}`))
      ).filter((o): o is OpenPlaySession => Boolean(o && o.active))
    : [];

  return <OpenPlayClient sessions={items} initialSport={sp.sport} />;
}

