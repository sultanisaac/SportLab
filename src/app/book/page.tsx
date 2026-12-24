import React from "react";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { Court, PricingConfig } from "@/lib/types";
import { BookingClient } from "@/components/booking/BookingClient";

export const dynamic = "force-dynamic";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{
    sport?: string;
    courtId?: string;
    courtType?: string;
    date?: string;
    time?: string;
    duration?: string;
    coach?: string;
  }>;
}) {
  await ensureSeeded();
  const sp = await searchParams;
  const [courts, pricing] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<PricingConfig>("sportlab:pricing"),
  ]);

  return (
    <BookingClient
      allCourts={(courts || []).filter((c) => c.active)}
      pricing={pricing!}
      initialParams={sp}
    />
  );
}

