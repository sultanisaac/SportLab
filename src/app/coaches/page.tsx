import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { Coach } from "@/lib/types";
import { CoachesClient } from "@/components/coaches/CoachesClient";

export const dynamic = "force-dynamic";

export default async function CoachesPage() {
  await ensureSeeded();
  const coaches = ((await db.get<Coach[]>("sportlab:coaches")) || []).filter(
    (c) => c.active
  );
  return <CoachesClient coaches={coaches} />;
}

