import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { hashPassword, requireAdmin, requireStaff } from "@/lib/auth";
import { getPlayerWalletSummary } from "@/lib/payments";
import { Booking, PaymentRecord, Player } from "@/lib/types";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const q = (new URL(req.url).searchParams.get("q") || "").trim().toLowerCase();
  const ids = await db.smembers("sportlab:players");
  const allPlayers = ids.length
    ? (await db.mget<Player>(ids.map((id) => `sportlab:player:${id}`))).filter(
        (p): p is Player => Boolean(p)
      )
    : [];

  const filtered = allPlayers
    .filter((p) => p.role === "player")
    .filter((p) =>
      !q
        ? true
        : p.name.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.phone.toLowerCase().includes(q)
    );

  const enriched = await Promise.all(
    filtered.map(async (p) => {
      const [wallet, bIds, payIds] = await Promise.all([
        getPlayerWalletSummary(p.id),
        db.lrange<string>(`sportlab:player:${p.id}:bookings`, 0, 19),
        db.lrange<string>(`sportlab:player:${p.id}:payments`, 0, 19),
      ]);
      const bookings = bIds.length
        ? (await db.mget<Booking>(bIds.map((id) => `sportlab:booking:${id}`))).filter(
            (b): b is Booking => Boolean(b)
          )
        : [];
      const payments = payIds.length
        ? (
            await db.mget<PaymentRecord>(payIds.map((id) => `sportlab:payment:${id}`))
          ).filter((pay): pay is PaymentRecord => Boolean(pay))
        : [];
      const { passwordHash: _, ...safe } = p;
      void _;
      return {
        ...safe,
        walletBalance: wallet.balance,
        walletLedger: wallet.ledger,
        bookingsCount: bIds.length,
        recentBookings: bookings,
        recentPayments: payments,
      };
    })
  );

  return NextResponse.json({ players: enriched });
}

const updatePlayerSchema = z.object({
  playerId: z.string().min(1),
  membershipTier: z.enum(["free", "club", "elite", "corporate"]).optional(),
  resetPassword: z.string().min(6).max(100).optional(),
});

export async function PATCH(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const parsed = updatePlayerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }
  const player = await db.get<Player>(`sportlab:player:${parsed.data.playerId}`);
  if (!player) {
    return NextResponse.json({ error: "Player not found" }, { status: 404 });
  }
  if (parsed.data.membershipTier) {
    player.membershipTier = parsed.data.membershipTier;
    if (parsed.data.membershipTier !== "free") {
      player.membershipRenewsAt = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ).toISOString();
    }
  }
  if (parsed.data.resetPassword) {
    player.passwordHash = hashPassword(parsed.data.resetPassword);
  }
  await db.set(`sportlab:player:${player.id}`, player);
  return NextResponse.json({ ok: true });
}

