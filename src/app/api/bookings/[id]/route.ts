import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requirePlayer } from "@/lib/auth";
import { addWalletEntry, logActivity, releaseBookingSlots } from "@/lib/payments";
import { hoursUntilSlot } from "@/lib/time";
import { formatIDR } from "@/lib/currency";
import { Booking, SiteConfig } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  const booking = await db.get<Booking>(`sportlab:booking:${id}`);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  if (booking.playerId !== auth.player.id && auth.player.role === "player") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ booking });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const auth = await requirePlayer();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  const booking = await db.get<Booking>(`sportlab:booking:${id}`);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  if (booking.playerId !== auth.player.id && auth.player.role === "player") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (booking.status === "cancelled" || booking.status === "completed") {
    return NextResponse.json({ error: "Booking cannot be cancelled" }, { status: 400 });
  }

  const config = await db.get<SiteConfig>("sportlab:site_config");
  const freeHours = config?.freeCancelHours ?? 24;
  const partialHours = config?.partialCancelHours ?? 6;
  const hrsLeft = hoursUntilSlot(booking.date, booking.startTime);

  let refundPct = 0;
  if (hrsLeft >= freeHours) refundPct = 100;
  else if (hrsLeft >= partialHours) refundPct = 50;
  else refundPct = 0;

  const refundBase = booking.amountPaid + booking.walletUsed;
  const refundAmount = Math.round((refundBase * refundPct) / 100);

  booking.status = "cancelled";
  booking.updatedAt = new Date().toISOString();
  await db.set(`sportlab:booking:${booking.id}`, booking);
  await releaseBookingSlots(booking);

  if (refundAmount > 0) {
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    await addWalletEntry(booking.playerId, {
      amount: refundAmount,
      type: "refund",
      note: {
        id: `Pengembalian ${refundPct}% pembatalan ${booking.courtName.id} (${booking.bookingCode})`,
        en: `${refundPct}% cancellation refund for ${booking.courtName.en} (${booking.bookingCode})`,
      },
      bookingId: booking.id,
      expiresAt,
    });
  }

  await logActivity({
    type: "booking_cancelled",
    title: { id: "Pemesanan Dibatalkan", en: "Booking Cancelled" },
    detail: {
      id: `${booking.playerName} membatalkan ${booking.courtName.id} (${booking.date} ${booking.startTime}) · Refund ${formatIDR(refundAmount)}`,
      en: `${booking.playerName} cancelled ${booking.courtName.en} (${booking.date} ${booking.startTime}) · Refund ${formatIDR(refundAmount)}`,
    },
  });

  return NextResponse.json({
    ok: true,
    booking,
    refundPct,
    refundAmount,
  });
}

