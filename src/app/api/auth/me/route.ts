import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentPlayer } from "@/lib/auth";
import { getPlayerWalletSummary } from "@/lib/payments";

export async function GET() {
  await ensureSeeded();
  const player = await getCurrentPlayer();
  if (!player) {
    return NextResponse.json({ authenticated: false, user: null, walletBalance: 0 });
  }
  const wallet = await getPlayerWalletSummary(player.id);
  const { passwordHash: _, ...safeUser } = player;
  void _;
  return NextResponse.json({
    authenticated: true,
    user: safeUser,
    walletBalance: wallet.balance,
    expiringSoonAmount: wallet.expiringSoonAmount,
    expiringSoonDays: wallet.expiringSoonDays,
  });
}

