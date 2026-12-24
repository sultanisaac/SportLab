import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { requirePlayer } from "@/lib/auth";
import { getPlayerWalletSummary } from "@/lib/payments";

export async function GET() {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const summary = await getPlayerWalletSummary(auth.player.id);
  return NextResponse.json(summary);
}

