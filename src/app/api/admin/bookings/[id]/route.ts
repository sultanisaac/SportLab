import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireStaff } from "@/lib/auth";
import { buildLockKeysForSelection } from "@/lib/availability";
import { computeBookingQuote } from "@/lib/pricing";
import { createXenditQris } from "@/lib/xendit";
import {
  addWalletEntry,
  logActivity,
  nextInvoiceNumber,
  releaseBookingSlots,
} from "@/lib/payments";
import { formatIDR } from "@/lib/currency";
import { Booking, Court, PaymentRecord, PricingConfig } from "@/lib/types";

const patchSchema = z.object({
  action: z.enum(["checkin", "no_show", "completed", "cancel_refund", "extend_30", "coach_note"]),
  coachNote: z.string().max(500).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  const booking = await db.get<Booking>(`sportlab:booking:${id}`);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const nowIso = new Date().toISOString();
  const { action, coachNote } = parsed.data;

  if (action === "coach_note") {
    booking.coachNote = coachNote?.trim() || "";
    booking.updatedAt = nowIso;
    await db.set(`sportlab:booking:${booking.id}`, booking);
    return NextResponse.json({ ok: true, booking });
  }

  if (action === "checkin") {
    booking.status = "checked_in";
    booking.updatedAt = nowIso;
    await db.set(`sportlab:booking:${booking.id}`, booking);
    await logActivity({
      type: "checkin",
      title: { id: "Check In Front Desk", en: "Front Desk Check In" },
      detail: {
        id: `${booking.playerName} (${booking.bookingCode}) check in di ${booking.courtName.id}`,
        en: `${booking.playerName} (${booking.bookingCode}) checked in at ${booking.courtName.en}`,
      },
    });
    return NextResponse.json({ ok: true, booking });
  }

  if (action === "no_show" || action === "completed") {
    booking.status = action;
    booking.updatedAt = nowIso;
    await db.set(`sportlab:booking:${booking.id}`, booking);
    return NextResponse.json({ ok: true, booking });
  }

  if (action === "cancel_refund") {
    booking.status = "cancelled";
    booking.updatedAt = nowIso;
    await db.set(`sportlab:booking:${booking.id}`, booking);
    await releaseBookingSlots(booking);

    const refundAmount = booking.amountPaid + booking.walletUsed;
    if (refundAmount > 0 && booking.playerId !== "walkin_guest") {
      const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
      await addWalletEntry(booking.playerId, {
        amount: refundAmount,
        type: "refund",
        note: {
          id: `Pengembalian penuh oleh Front Desk untuk ${booking.bookingCode}`,
          en: `Full Front Desk cancellation refund for ${booking.bookingCode}`,
        },
        bookingId: booking.id,
        expiresAt,
      });
    }
    await logActivity({
      type: "booking_cancelled",
      title: { id: "Pembatalan & Refund Front Desk", en: "Front Desk Cancel & Wallet Refund" },
      detail: {
        id: `${auth.player.name} membatalkan ${booking.bookingCode} · Refund ${formatIDR(refundAmount)}`,
        en: `${auth.player.name} cancelled ${booking.bookingCode} · Refund ${formatIDR(refundAmount)}`,
      },
    });
    return NextResponse.json({ ok: true, booking, refundAmount });
  }

  if (action === "extend_30") {
    const [courts, pricing, holidays] = await Promise.all([
      db.get<Court[]>("sportlab:courts"),
      db.get<PricingConfig>("sportlab:pricing"),
      db.get<string[]>("sportlab:holidays"),
    ]);
    const court = (courts || []).find((c) => c.id === booking.courtId);
    if (!court || !pricing) {
      return NextResponse.json({ error: "Court not found" }, { status: 404 });
    }
    const nextStart = booking.endTime;
    if (nextStart >= "24:00") {
      return NextResponse.json({ error: "Club closes at 24:00" }, { status: 400 });
    }
    const holdId = `hold_ext_${crypto.randomBytes(5).toString("hex")}`;
    const lockKeys = buildLockKeysForSelection(court, booking.date, nextStart, 30, booking.coachId);
    const acquired = await db.acquireSlotsLock(lockKeys, `hold:${holdId}`, 600);
    if (!acquired) {
      return NextResponse.json({ error: "Next 30 minute slot is not available" }, { status: 409 });
    }

    const quote = computeBookingQuote({
      court,
      date: booking.date,
      startTime: nextStart,
      durationMinutes: 30,
      pricing,
      holidays: holidays || [],
      membershipTier: "free",
    });

    const paymentId = `pay_${crypto.randomBytes(6).toString("hex")}`;
    const invoiceNumber = await nextInvoiceNumber();
    const expiresAtIso = new Date(Date.now() + 600 * 1000).toISOString();
    const qrRes = await createXenditQris({
      referenceId: paymentId,
      amount: quote.totalDue,
      expiresAtIso,
    });

    const payment: PaymentRecord = {
      id: paymentId,
      invoiceNumber,
      holdId,
      bookingId: booking.id,
      playerId: booking.playerId,
      playerName: booking.playerName,
      playerEmail: booking.playerEmail,
      kind: "extend",
      amount: quote.totalDue,
      walletUsed: 0,
      totalOrderAmount: quote.totalDue,
      promoDiscount: 0,
      method: "qris",
      channelLabel: "Extend 30 min · QRIS",
      status: "PENDING",
      xenditQrId: qrRes.qrId,
      xenditQrString: qrRes.qrString,
      sandboxMode: qrRes.sandboxMode,
      expiresAt: qrRes.expiresAt,
      metadata: { extendBookingId: booking.id },
      createdAt: nowIso,
    };

    await Promise.all([
      db.set(`sportlab:payment:${payment.id}`, payment),
      db.set(`sportlab:payment:qr:${qrRes.qrId}`, payment.id),
      db.lpush("sportlab:payments:all", payment.id),
    ]);

    return NextResponse.json({
      ok: true,
      extendPayment: payment,
      qrString: qrRes.qrString,
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

