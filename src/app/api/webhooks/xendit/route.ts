import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { verifyXenditWebhookToken } from "@/lib/xendit";
import { confirmPayment } from "@/lib/payments";
import { PaymentRecord } from "@/lib/types";

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const callbackToken = req.headers.get("x-callback-token");
  if (!verifyXenditWebhookToken(callbackToken)) {
    return NextResponse.json({ error: "Invalid callback token" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Handle qr.payment event
  if (payload.event === "qr.payment" && payload.data && typeof payload.data === "object") {
    const data = payload.data as {
      qr_id?: string;
      reference_id?: string;
      status?: string;
      amount?: number;
      payment_detail?: { source?: string; name?: string };
    };

    if (data.status !== "SUCCEEDED") {
      return NextResponse.json({ received: true, ignored: true });
    }

    let paymentId = data.reference_id;
    if (!paymentId && data.qr_id) {
      paymentId = (await db.get<string>(`sportlab:payment:qr:${data.qr_id}`)) || undefined;
    }
    if (!paymentId) {
      return NextResponse.json({ received: true, found: false });
    }

    const payment = await db.get<PaymentRecord>(`sportlab:payment:${paymentId}`);
    if (!payment) {
      return NextResponse.json({ received: true, found: false });
    }

    if (typeof data.amount === "number" && Math.round(data.amount) !== Math.round(payment.amount)) {
      return NextResponse.json(
        { error: "Amount mismatch", expected: payment.amount, received: data.amount },
        { status: 400 }
      );
    }

    const source = data.payment_detail?.source || data.payment_detail?.name || "QRIS";
    const res = await confirmPayment(payment.id, `QRIS · ${source}`);
    return NextResponse.json({
      received: true,
      confirmed: true,
      alreadyConfirmed: res.alreadyConfirmed,
      bookingId: res.booking?.id || null,
    });
  }

  // Handle Xendit Invoice callback
  if (payload.external_id && payload.status === "PAID") {
    const paymentId = String(payload.external_id);
    const payment = await db.get<PaymentRecord>(`sportlab:payment:${paymentId}`);
    if (!payment) {
      return NextResponse.json({ received: true, found: false });
    }
    const paidAmount = Number(payload.paid_amount ?? payload.amount ?? payment.amount);
    if (Math.round(paidAmount) !== Math.round(payment.amount)) {
      return NextResponse.json({ error: "Invoice amount mismatch" }, { status: 400 });
    }
    const channel = String(payload.payment_channel || payload.payment_method || "Invoice");
    const res = await confirmPayment(payment.id, `Xendit Invoice · ${channel}`);
    return NextResponse.json({
      received: true,
      confirmed: true,
      alreadyConfirmed: res.alreadyConfirmed,
    });
  }

  return NextResponse.json({ received: true });
}

