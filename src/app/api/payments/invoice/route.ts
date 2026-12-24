import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentPlayer } from "@/lib/auth";
import { createXenditInvoice } from "@/lib/xendit";
import { nextInvoiceNumber } from "@/lib/payments";
import { MembershipTier, PaymentRecord, PricingConfig } from "@/lib/types";

const schema = z.object({
  membershipSlug: z.enum(["club", "elite", "corporate"]),
  companyName: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const player = await getCurrentPlayer();
  if (!player) {
    return NextResponse.json({ error: "Please sign in first to create a Xendit Invoice" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invoice request" }, { status: 400 });
  }

  const pricing = await db.get<PricingConfig>("sportlab:pricing");
  const plan = pricing?.memberships[parsed.data.membershipSlug as MembershipTier];
  if (!plan || plan.price <= 0) {
    return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  }

  const paymentId = `pay_${crypto.randomBytes(6).toString("hex")}`;
  const invoiceNumber = await nextInvoiceNumber();
  const origin =
    process.env.APP_BASE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : req.nextUrl.origin);

  const invRes = await createXenditInvoice({
    externalId: paymentId,
    amount: plan.price,
    payerEmail: player.email,
    description: `SportLab ${plan.name.en} Membership (${invoiceNumber})`,
    successRedirectUrl: `${origin}/checkout?status=success&ref=${paymentId}`,
    failureRedirectUrl: `${origin}/checkout?status=failed&ref=${paymentId}`,
  });

  const payment: PaymentRecord = {
    id: paymentId,
    invoiceNumber,
    playerId: player.id,
    playerName: player.name,
    playerEmail: player.email,
    companyName: parsed.data.companyName?.trim() || undefined,
    kind: "membership",
    amount: plan.price,
    walletUsed: 0,
    totalOrderAmount: plan.price,
    promoDiscount: 0,
    method: "invoice",
    channelLabel: "Xendit Invoice (VA / Card)",
    status: "PENDING",
    xenditInvoiceId: invRes.invoiceId,
    xenditInvoiceUrl: invRes.invoiceUrl,
    sandboxMode: invRes.sandboxMode,
    metadata: { membershipSlug: parsed.data.membershipSlug },
    createdAt: new Date().toISOString(),
  };

  await Promise.all([
    db.set(`sportlab:payment:${payment.id}`, payment),
    db.lpush(`sportlab:player:${player.id}:payments`, payment.id),
    db.lpush("sportlab:payments:all", payment.id),
  ]);

  return NextResponse.json({
    payment,
    invoiceUrl: invRes.invoiceUrl,
    sandboxMode: invRes.sandboxMode,
  });
}

