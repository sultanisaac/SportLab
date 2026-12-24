import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { fetchXenditQrPayments } from "@/lib/xendit";
import { confirmPayment } from "@/lib/payments";
import { PaymentRecord } from "@/lib/types";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  const payment = await db.get<PaymentRecord>(`sportlab:payment:${id}`);
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  if (payment.status === "PAID") {
    return NextResponse.json({ ok: true, synced: false, payment });
  }

  if (payment.xenditQrId && !payment.xenditQrId.startsWith("qr_sandbox_")) {
    const live = await fetchXenditQrPayments(payment.xenditQrId);
    if (live.succeeded) {
      const res = await confirmPayment(payment.id, live.channelLabel || "QRIS");
      return NextResponse.json({ ok: true, synced: true, payment: res.payment });
    }
  }

  return NextResponse.json({ ok: true, synced: false, payment });
}

