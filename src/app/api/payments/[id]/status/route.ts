import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { fetchXenditQrPayments } from "@/lib/xendit";
import { confirmPayment } from "@/lib/payments";
import { Booking, PaymentRecord } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const { id } = await context.params;
  let payment = await db.get<PaymentRecord>(`sportlab:payment:${id}`);
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  let booking: Booking | null = null;

  if (payment.status === "PENDING") {
    // Check expiry
    if (payment.expiresAt && new Date(payment.expiresAt).getTime() <= Date.now()) {
      payment.status = "EXPIRED";
      await db.set(`sportlab:payment:${payment.id}`, payment);
    } else if (payment.xenditQrId && !payment.xenditQrId.startsWith("qr_sandbox_")) {
      // Poll Xendit directly as webhook fallback
      const liveStatus = await fetchXenditQrPayments(payment.xenditQrId);
      if (liveStatus.succeeded) {
        const res = await confirmPayment(payment.id, liveStatus.channelLabel || "QRIS");
        if (res.payment) payment = res.payment;
        booking = res.booking ?? null;
      }
    }
  }

  if (!booking && payment.bookingId) {
    booking = await db.get<Booking>(`sportlab:booking:${payment.bookingId}`);
  }

  return NextResponse.json({
    payment,
    booking,
    status: payment.status,
  });
}

