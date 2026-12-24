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
  confirmPayment,
  generateBookingCode,
  logActivity,
  nextInvoiceNumber,
} from "@/lib/payments";
import { calcEndTime } from "@/lib/time";
import { Booking, Court, PaymentRecord, PricingConfig, SlotHold } from "@/lib/types";

const walkInSchema = z.object({
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationMinutes: z.number().int().min(30).max(240),
  customerName: z.string().min(2).max(100),
  customerPhone: z.string().min(6).max(30),
  customerEmail: z.string().email().optional().or(z.literal("")),
  paymentMethod: z.enum(["qris", "cash", "complimentary"]),
  notes: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const parsed = walkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid walk in booking payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const d = parsed.data;
  if (d.paymentMethod === "complimentary" && (!d.notes || d.notes.trim().length < 3)) {
    return NextResponse.json({ error: "Reason note is required for complimentary bookings" }, { status: 400 });
  }

  const [courts, pricing, holidays] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<string[]>("sportlab:holidays"),
  ]);

  const court = (courts || []).find((c) => c.id === d.courtId && c.active);
  if (!court || !pricing) {
    return NextResponse.json({ error: "Court not found" }, { status: 404 });
  }

  const quote = computeBookingQuote({
    court,
    date: d.date,
    startTime: d.startTime,
    durationMinutes: d.durationMinutes,
    pricing,
    holidays: holidays || [],
    membershipTier: "free",
  });

  const lockKeys = buildLockKeysForSelection(court, d.date, d.startTime, d.durationMinutes);
  const nowIso = new Date().toISOString();
  const invoiceNumber = await nextInvoiceNumber();

  // If QRIS walk in: create hold + Xendit QRIS shown on Front Desk screen
  if (d.paymentMethod === "qris") {
    const holdId = `hold_walkin_${crypto.randomBytes(5).toString("hex")}`;
    const locked = await db.acquireSlotsLock(lockKeys, `hold:${holdId}`, 600);
    if (!locked) {
      return NextResponse.json({ error: "Slot is already booked or held" }, { status: 409 });
    }
    const expiresAtIso = new Date(Date.now() + 600 * 1000).toISOString();
    const hold: SlotHold = {
      id: holdId,
      kind: "court",
      courtId: court.id,
      sport: court.sport,
      date: d.date,
      startTime: d.startTime,
      endTime: calcEndTime(d.startTime, d.durationMinutes),
      durationMinutes: d.durationMinutes,
      quote,
      amount: quote.totalDue,
      expiresAt: expiresAtIso,
      createdAt: nowIso,
    };
    await db.set(`sportlab:hold:${holdId}`, hold, { ex: 630 });

    const paymentId = `pay_${crypto.randomBytes(6).toString("hex")}`;
    const qrRes = await createXenditQris({
      referenceId: paymentId,
      amount: quote.totalDue,
      expiresAtIso,
    });

    const payment: PaymentRecord = {
      id: paymentId,
      invoiceNumber,
      holdId,
      playerId: "walkin_guest",
      playerName: d.customerName.trim(),
      playerEmail: d.customerEmail || "walkin@sportlab.id",
      kind: "walk_in",
      amount: quote.totalDue,
      walletUsed: 0,
      totalOrderAmount: quote.totalDue,
      promoDiscount: 0,
      method: "qris",
      channelLabel: "Walk In · QRIS",
      status: "PENDING",
      xenditQrId: qrRes.qrId,
      xenditQrString: qrRes.qrString,
      sandboxMode: qrRes.sandboxMode,
      expiresAt: qrRes.expiresAt,
      metadata: {
        courtId: court.id,
        sport: court.sport,
        date: d.date,
        startTime: d.startTime,
        durationMinutes: d.durationMinutes,
        source: "walk_in",
        notes: d.notes,
      },
      createdAt: nowIso,
    };

    await Promise.all([
      db.set(`sportlab:payment:${payment.id}`, payment),
      db.set(`sportlab:payment:qr:${qrRes.qrId}`, payment.id),
      db.lpush("sportlab:payments:all", payment.id),
    ]);

    return NextResponse.json({
      requiresQris: true,
      payment,
      qrString: qrRes.qrString,
      expiresAt: qrRes.expiresAt,
      sandboxMode: qrRes.sandboxMode,
    });
  }

  // Cash or Complimentary: confirm immediately
  const bookingId = `bkg_${crypto.randomBytes(6).toString("hex")}`;
  const locked = await db.acquireSlotsLock(lockKeys, `booking:${bookingId}`);
  if (!locked) {
    return NextResponse.json({ error: "Slot is already booked or held" }, { status: 409 });
  }

  const isComp = d.paymentMethod === "complimentary";
  const amount = isComp ? 0 : quote.totalDue;
  const bookingCode = generateBookingCode(court.sport);
  const paymentId = `pay_${crypto.randomBytes(6).toString("hex")}`;

  const booking: Booking = {
    id: bookingId,
    bookingCode,
    playerId: "walkin_guest",
    playerName: d.customerName.trim(),
    playerEmail: d.customerEmail || "walkin@sportlab.id",
    playerPhone: d.customerPhone.trim(),
    sport: court.sport,
    courtId: court.id,
    courtName: court.name,
    date: d.date,
    startTime: d.startTime,
    endTime: calcEndTime(d.startTime, d.durationMinutes),
    durationMinutes: d.durationMinutes,
    rentals: [],
    amountPaid: amount,
    walletUsed: 0,
    totalValue: amount,
    promoDiscount: 0,
    paymentId,
    paymentMethodLabel: isComp ? "Complimentary" : "Cash (Front Desk)",
    status: "confirmed",
    source: isComp ? "complimentary" : "walk_in",
    notes: d.notes,
    rescheduleCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const payment: PaymentRecord = {
    id: paymentId,
    invoiceNumber,
    bookingId: booking.id,
    playerId: "walkin_guest",
    playerName: booking.playerName,
    playerEmail: booking.playerEmail,
    kind: "walk_in",
    amount,
    walletUsed: 0,
    totalOrderAmount: amount,
    promoDiscount: 0,
    method: isComp ? "complimentary" : "cash",
    channelLabel: isComp ? "Complimentary" : "Cash (Front Desk)",
    status: "PAID",
    sandboxMode: false,
    paidAt: nowIso,
    createdAt: nowIso,
  };

  await Promise.all([
    db.set(`sportlab:booking:${booking.id}`, booking),
    db.set(`sportlab:booking:code:${booking.bookingCode}`, booking.id),
    db.zadd(
      `sportlab:bookings:${booking.date}`,
      parseInt(booking.startTime.replace(":", ""), 10),
      booking.id
    ),
    db.set(`sportlab:payment:${payment.id}`, payment),
    db.lpush("sportlab:payments:all", payment.id),
  ]);

  await logActivity({
    type: "booking_created",
    title: { id: "Pemesanan Walk In Dibuat", en: "Walk In Booking Created" },
    detail: {
      id: `${auth.player.name} membuat pesanan ${court.name.id} untuk ${booking.playerName} (${booking.paymentMethodLabel})`,
      en: `${auth.player.name} booked ${court.name.en} for ${booking.playerName} (${booking.paymentMethodLabel})`,
    },
  });

  // Ensure confirmPayment unused import warning never occurs
  void confirmPayment;
  return NextResponse.json({ ok: true, booking, payment }, { status: 201 });
}

