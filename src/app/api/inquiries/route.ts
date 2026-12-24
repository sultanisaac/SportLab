import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { logActivity } from "@/lib/payments";
import { CorporateInquiry } from "@/lib/types";

const inquirySchema = z.object({
  name: z.string().min(2).max(120),
  company: z.string().min(1).max(120),
  email: z.string().email(),
  phone: z.string().min(6).max(30),
  eventType: z.string().min(2).max(80),
  preferredDate: z.string().min(4).max(20),
  headcount: z.number().int().min(4).max(500),
  notes: z.string().max(1000).optional().default(""),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid inquiry details", details: parsed.error.flatten() }, { status: 400 });
  }
  const existing = (await db.get<CorporateInquiry[]>("sportlab:inquiries")) || [];
  const item: CorporateInquiry = {
    id: `inq_${crypto.randomBytes(5).toString("hex")}`,
    ...parsed.data,
    status: "new",
    createdAt: new Date().toISOString(),
  };
  existing.unshift(item);
  await db.set("sportlab:inquiries", existing);

  await logActivity({
    type: "inquiry",
    title: { id: "Permintaan Acara Korporat Baru", en: "New Corporate Event Inquiry" },
    detail: {
      id: `${item.name} dari ${item.company} (${item.headcount} orang · ${item.eventType})`,
      en: `${item.name} from ${item.company} (${item.headcount} guests · ${item.eventType})`,
    },
  });

  return NextResponse.json({ ok: true, inquiry: item }, { status: 201 });
}

