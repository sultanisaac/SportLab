import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { requireStaff } from "@/lib/auth";
import { addWalletEntry, logActivity, markSlotKeysForBlock } from "@/lib/payments";
import { buildLockKeysForSelection } from "@/lib/availability";
import { addDaysStr } from "@/lib/time";
import { BlockItem, Booking, Court } from "@/lib/types";

const createSchema = z.object({
  courtIds: z.array(z.string().min(1)).min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  reason: z.enum(["maintenance", "tournament", "academy", "private_event", "rained_out"]),
  labelId: z.string().min(2).max(120),
  labelEn: z.string().min(2).max(120),
  repeatWeeks: z.number().int().min(1).max(8).optional().default(1),
});

export async function GET() {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const blocks = (await db.get<BlockItem[]>("sportlab:blocks")) || [];
  return NextResponse.json({ blocks });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid block payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const d = parsed.data;
  const [courts, existingBlocks] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<BlockItem[]>("sportlab:blocks"),
  ]);
  const courtMap = new Map((courts || []).map((c) => [c.id, c]));
  const blocks = existingBlocks || [];
  const createdBlocks: BlockItem[] = [];
  const rainedOutBookings: Booking[] = [];

  for (let w = 0; w < d.repeatWeeks; w++) {
    const targetDate = addDaysStr(d.date, w * 7);
    for (const cid of d.courtIds) {
      const court = courtMap.get(cid);
      if (!court) continue;
      const block: BlockItem = {
        id: `blk_${crypto.randomBytes(5).toString("hex")}`,
        courtId: court.id,
        date: targetDate,
        startTime: d.startTime,
        endTime: d.endTime,
        reason: d.reason,
        label: { id: d.labelId, en: d.labelEn },
        createdBy: auth.player.name,
        createdAt: new Date().toISOString(),
      };
      const affectedIds = await markSlotKeysForBlock(
        court,
        targetDate,
        d.startTime,
        d.endTime,
        block.id
      );

      // If Rained Out, automatically refund 100% of affected bookings to wallet!
      if (d.reason === "rained_out" && affectedIds.length > 0) {
        for (const bId of affectedIds) {
          const b = await db.get<Booking>(`sportlab:booking:${bId}`);
          if (!b || b.status === "cancelled" || b.status === "rained_out") continue;
          b.status = "rained_out";
          b.updatedAt = new Date().toISOString();
          await db.set(`sportlab:booking:${b.id}`, b);
          rainedOutBookings.push(b);

          const refundAmount = b.amountPaid + b.walletUsed;
          if (refundAmount > 0 && b.playerId !== "walkin_guest") {
            const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
            await addWalletEntry(b.playerId, {
              amount: refundAmount,
              type: "refund",
              note: {
                id: `Pengembalian 100% kebijakan hujan untuk ${b.courtName.id} (${b.bookingCode})`,
                en: `100% Rain Policy credit for ${b.courtName.en} (${b.bookingCode})`,
              },
              bookingId: b.id,
              expiresAt,
            });
          }
        }
      }

      blocks.unshift(block);
      createdBlocks.push(block);
    }
  }

  await db.set("sportlab:blocks", blocks);

  await logActivity({
    type: d.reason === "rained_out" ? "rain_out" : "booking_created",
    title:
      d.reason === "rained_out"
        ? { id: "Kebijakan Hujan Diterapkan", en: "Outdoor Rain Out Applied" }
        : { id: "Blokir Lapangan Dibuat", en: "Court Block Created" },
    detail: {
      id: `${d.labelId} (${d.courtIds.length} lapangan, ${d.date} ${d.startTime} to ${d.endTime})${rainedOutBookings.length > 0 ? ` · ${rainedOutBookings.length} pesanan dikembalikan ke dompet` : ""}`,
      en: `${d.labelEn} (${d.courtIds.length} court(s), ${d.date} ${d.startTime} to ${d.endTime})${rainedOutBookings.length > 0 ? ` · ${rainedOutBookings.length} booking(s) credited to wallet` : ""}`,
    },
  });

  return NextResponse.json(
    { ok: true, createdBlocks, rainedOutCount: rainedOutBookings.length },
    { status: 201 }
  );
}

export async function DELETE(req: NextRequest) {
  await ensureSeeded();
  const auth = await requireStaff();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const blockId = new URL(req.url).searchParams.get("id");
  if (!blockId) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const [blocks, courts] = await Promise.all([
    db.get<BlockItem[]>("sportlab:blocks"),
    db.get<Court[]>("sportlab:courts"),
  ]);
  const list = blocks || [];
  const target = list.find((b) => b.id === blockId);
  if (!target) {
    return NextResponse.json({ error: "Block not found" }, { status: 404 });
  }

  const court = (courts || []).find((c) => c.id === target.courtId);
  if (court) {
    const [sh, sm] = target.startTime.split(":").map(Number);
    const [eh, em] = target.endTime.split(":").map(Number);
    const dur = eh * 60 + em - (sh * 60 + sm);
    const keys = buildLockKeysForSelection(court, target.date, target.startTime, dur);
    await db.releaseSlotsIfOwned(keys, `block:${target.id}`);
  }

  await db.set(
    "sportlab:blocks",
    list.filter((b) => b.id !== blockId)
  );
  return NextResponse.json({ ok: true });
}

