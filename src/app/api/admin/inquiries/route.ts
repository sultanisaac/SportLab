import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { CorporateInquiry } from "@/lib/types";

export async function GET() {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const inquiries = (await db.get<CorporateInquiry[]>("sportlab:inquiries")) || [];
  return NextResponse.json({ inquiries });
}

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["new", "contacted", "won", "lost"]),
});

export async function PATCH(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid inquiry update" }, { status: 400 });
  }
  const inquiries = (await db.get<CorporateInquiry[]>("sportlab:inquiries")) || [];
  const target = inquiries.find((i) => i.id === parsed.data.id);
  if (!target) {
    return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
  }
  target.status = parsed.data.status;
  await db.set("sportlab:inquiries", inquiries);
  return NextResponse.json({ ok: true, inquiry: target });
}

