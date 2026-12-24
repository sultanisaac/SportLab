import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getXenditMode, simulateXenditQrPayment } from "@/lib/xendit";
import { confirmPayment } from "@/lib/payments";
import { PaymentRecord } from "@/lib/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const { id } = await context.params;
  const payment = await db.get<PaymentRecord>(`sportlab:payment:${id}`);
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  const mode = getXenditMode();
  if (mode === "live") {
    return NextResponse.json({ error: "Simulation disabled in live mode" }, { status: 403 });
  }

  let channel = "QRIS · GoPay (Sandbox)";
  try {
    const body = await req.json();
    if (body?.channel) channel = `QRIS · ${String(body.channel)}`;
  } catch {
    // Optional body
  }

  if (mode === "test" && payment.xenditQrId && !payment.xenditQrId.startsWith("qr_sandbox_")) {
    await simulateXenditQrPayment(payment.xenditQrId, payment.amount);
  }

  const result = await confirmPayment(payment.id, channel);
  return NextResponse.json({
    ok: true,
    alreadyConfirmed: result.alreadyConfirmed,
    payment: result.payment,
    booking: result.booking,
    lateCreditedToWallet: result.lateCreditedToWallet,
  });
}

