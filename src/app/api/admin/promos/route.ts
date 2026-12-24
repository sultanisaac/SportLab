import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { PromoCode } from "@/lib/types";

const promoSchema = z.object({
  code: z.string().min(2).max(30),
  type: z.enum(["percent", "fixed"]),
  value: z.number().min(1),
  minSpend: z.number().min(0).default(0),
  offPeakOnly: z.boolean().default(false),
  newUsersOnly: z.boolean().default(false),
  validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  maxUses: z.number().int().min(0).default(500),
  active: z.boolean().default(true),
  descriptionId: z.string().min(2).max(160),
  descriptionEn: z.string().min(2).max(160),
});

export async function GET() {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const codes = (await db.get<string[]>("sportlab:promos")) || [];
  const promos = codes.length
    ? (await db.mget<PromoCode>(codes.map((c) => `sportlab:promo:${c}`))).filter(
        (p): p is PromoCode => Boolean(p)
      )
    : [];
  return NextResponse.json({ promos });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const parsed = promoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid promo data", details: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;
  const code = d.code.trim().toUpperCase();
  const existing = await db.get<PromoCode>(`sportlab:promo:${code}`);
  const promo: PromoCode = {
    code,
    type: d.type,
    value: Math.round(d.value),
    minSpend: Math.round(d.minSpend),
    offPeakOnly: d.offPeakOnly,
    newUsersOnly: d.newUsersOnly,
    validFrom: d.validFrom,
    validUntil: d.validUntil,
    maxUses: d.maxUses,
    usedCount: existing?.usedCount || 0,
    active: d.active,
    description: { id: d.descriptionId, en: d.descriptionEn },
  };

  const codes = new Set((await db.get<string[]>("sportlab:promos")) || []);
  codes.add(code);
  await Promise.all([
    db.set(`sportlab:promo:${code}`, promo),
    db.set("sportlab:promos", Array.from(codes)),
  ]);
  return NextResponse.json({ ok: true, promo });
}

export async function DELETE(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const code = new URL(req.url).searchParams.get("code")?.toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "code required" }, { status: 400 });
  }
  const codes = ((await db.get<string[]>("sportlab:promos")) || []).filter((c) => c !== code);
  await Promise.all([
    db.set("sportlab:promos", codes),
    db.del(`sportlab:promo:${code}`),
  ]);
  return NextResponse.json({ ok: true });
}

