import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { Court } from "@/lib/types";
import { AdminConsoleClient } from "@/components/admin/AdminConsoleClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await ensureSeeded();
  const courts = ((await db.get<Court[]>("sportlab:courts")) || []).filter((c) => c.active);
  return <AdminConsoleClient courts={courts} />;
}

