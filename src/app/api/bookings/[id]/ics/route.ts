import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { generateBookingIcs } from "@/lib/ics";
import { Booking, Lang } from "@/lib/types";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const { id } = await context.params;
  const booking = await db.get<Booking>(`sportlab:booking:${id}`);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  const lang = (new URL(req.url).searchParams.get("lang") === "id" ? "id" : "en") as Lang;
  const ics = generateBookingIcs(booking, lang);

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="sportlab-${booking.bookingCode}.ics"`,
    },
  });
}

