import crypto from "crypto";

export type XenditMode = "live" | "test" | "sandbox_fallback";

export function getXenditMode(): XenditMode {
  const key = process.env.XENDIT_SECRET_KEY;
  if (!key) return "sandbox_fallback";
  if (key.startsWith("xnd_production_")) return "live";
  return "test";
}

function getAuthHeader(): string {
  const key = process.env.XENDIT_SECRET_KEY || "";
  return `Basic ${Buffer.from(`${key}:`).toString("base64")}`;
}

export interface CreateQrisParams {
  referenceId: string;
  amount: number;
  expiresAtIso: string;
}

export interface CreateQrisResult {
  qrId: string;
  qrString: string;
  expiresAt: string;
  sandboxMode: boolean;
}

function buildSandboxQrString(referenceId: string, amount: number): string {
  const amt = String(Math.round(amount));
  const crc = crypto
    .createHash("sha256")
    .update(`${referenceId}:${amt}`)
    .digest("hex")
    .slice(0, 4)
    .toUpperCase();
  return `00020101021226620014ID.CO.XENDIT.WWW01189360050300000898240211${referenceId.slice(0, 11).padEnd(11, "0")}0303UMI51440014ID.CO.QRIS.WWW0215ID10260000001230303UMI52047997530336054${String(amt.length).padStart(2, "0")}${amt}5802ID5914SportLab Arena6015Jakarta Selatan6105121706304${crc}`;
}

export async function createXenditQris(
  params: CreateQrisParams
): Promise<CreateQrisResult> {
  const mode = getXenditMode();
  if (mode === "sandbox_fallback") {
    const qrId = `qr_sandbox_${crypto.randomBytes(6).toString("hex")}`;
    return {
      qrId,
      qrString: buildSandboxQrString(params.referenceId, params.amount),
      expiresAt: params.expiresAtIso,
      sandboxMode: true,
    };
  }

  const res = await fetch("https://api.xendit.co/qr_codes", {
    method: "POST",
    headers: {
      Authorization: getAuthHeader(),
      "api-version": "2022-07-31",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reference_id: params.referenceId,
      type: "DYNAMIC",
      currency: "IDR",
      amount: Math.round(params.amount),
      expires_at: params.expiresAtIso,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Xendit QR create failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    id: string;
    qr_string: string;
    expires_at?: string;
  };

  return {
    qrId: data.id,
    qrString: data.qr_string,
    expiresAt: data.expires_at || params.expiresAtIso,
    sandboxMode: mode === "test",
  };
}

export async function fetchXenditQrPayments(qrId: string): Promise<{
  succeeded: boolean;
  amount?: number;
  channelLabel?: string;
}> {
  const mode = getXenditMode();
  if (mode === "sandbox_fallback") {
    return { succeeded: false };
  }
  const res = await fetch(
    `https://api.xendit.co/qr_codes/${encodeURIComponent(qrId)}/payments`,
    {
      method: "GET",
      headers: {
        Authorization: getAuthHeader(),
        "api-version": "2022-07-31",
      },
    }
  );
  if (!res.ok) return { succeeded: false };
  const payload = (await res.json()) as {
    data?: {
      status?: string;
      amount?: number;
      payment_detail?: { source?: string; name?: string };
    }[];
  };
  const paid = payload.data?.find((p) => p.status === "SUCCEEDED");
  if (!paid) return { succeeded: false };
  const source = paid.payment_detail?.source || paid.payment_detail?.name || "QRIS";
  return {
    succeeded: true,
    amount: paid.amount,
    channelLabel: `QRIS · ${source}`,
  };
}

export async function simulateXenditQrPayment(
  qrId: string,
  amount: number
): Promise<boolean> {
  const mode = getXenditMode();
  if (mode === "sandbox_fallback") {
    return true;
  }
  if (mode === "live") {
    throw new Error("Cannot simulate payments in live mode");
  }
  const res = await fetch(
    `https://api.xendit.co/qr_codes/${encodeURIComponent(qrId)}/payments/simulate`,
    {
      method: "POST",
      headers: {
        Authorization: getAuthHeader(),
        "api-version": "2022-07-31",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: Math.round(amount) }),
    }
  );
  return res.ok;
}

export interface CreateInvoiceParams {
  externalId: string;
  amount: number;
  payerEmail: string;
  description: string;
  successRedirectUrl: string;
  failureRedirectUrl: string;
}

export interface CreateInvoiceResult {
  invoiceId: string;
  invoiceUrl: string;
  sandboxMode: boolean;
}

export async function createXenditInvoice(
  params: CreateInvoiceParams
): Promise<CreateInvoiceResult> {
  const mode = getXenditMode();
  if (mode === "sandbox_fallback") {
    const invoiceId = `inv_sandbox_${crypto.randomBytes(6).toString("hex")}`;
    return {
      invoiceId,
      invoiceUrl: params.successRedirectUrl,
      sandboxMode: true,
    };
  }

  const res = await fetch("https://api.xendit.co/v2/invoices", {
    method: "POST",
    headers: {
      Authorization: getAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      external_id: params.externalId,
      amount: Math.round(params.amount),
      payer_email: params.payerEmail,
      description: params.description,
      currency: "IDR",
      success_redirect_url: params.successRedirectUrl,
      failure_redirect_url: params.failureRedirectUrl,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Xendit Invoice create failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { id: string; invoice_url: string };
  return {
    invoiceId: data.id,
    invoiceUrl: data.invoice_url,
    sandboxMode: mode === "test",
  };
}

export function verifyXenditWebhookToken(receivedToken: string | null): boolean {
  const expected = process.env.XENDIT_WEBHOOK_TOKEN || "sportlab_sandbox_webhook_token";
  if (!receivedToken) return false;
  const a = Buffer.from(receivedToken);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

