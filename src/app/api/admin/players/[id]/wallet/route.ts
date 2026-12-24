import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { addWalletEntry, getPlayerWalletSummary, logActivity } from "@/lib/payments";
import { formatIDR } from "@/lib/currency";
import { Player } from "@/lib/types";

const schema = z.object({
  amount: z.number().int().refine((n) => n !== 0, "Amount cannot be zero"),
  note: z.string().min(3).max(200),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  const player = await db.get<Player>(`sportlab:player:${id}`);
  if (!player) {
    return NextResponse.json({ error: "Player not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid wallet adjustment" }, { status: 400 });
  }

  const expiresAt =
    parsed.data.amount > 0
      ? new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()
      : undefined;

  const entry = await addWalletEntry(player.id, {
    amount: parsed.data.amount,
    type: "admin_bonus",
    note: {
      id: `Penyesuaian Admin (${auth.player.name}): ${parsed.data.note}`,
      en: `Admin Adjustment (${auth.player.name}): ${parsed.data.note}`,
    },
    expiresAt,
  });

  await logActivity({
    type: "wallet_adjusted",
    title: { id: "Penyesuaian Dompet Pemain", en: "Player Wallet Adjusted" },
    detail: {
      id: `${auth.player.name} mengubah dompet ${player.name} sebesar ${parsed.data.amount > 0 ? "+" : ""}${formatIDR(parsed.data.amount)} (${parsed.data.note})`,
      en: `${auth.player.name} adjusted ${player.name}'s wallet by ${parsed.data.amount > 0 ? "+" : ""}${formatIDR(parsed.data.amount)} (${parsed.data.note})`,
    },
  });

  const summary = await getPlayerWalletSummary(player.id);
  return NextResponse.json({ ok: true, entry, balance: summary.balance });
}

