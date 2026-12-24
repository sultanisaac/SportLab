import { Booking, Lang } from "./types";

function formatIcsDateJakarta(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d, hh - 7, mm, 0));
  const yyyy = utc.getUTCFullYear();
  const mon = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const day = String(utc.getUTCDate()).padStart(2, "0");
  const hr = String(utc.getUTCHours()).padStart(2, "0");
  const min = String(utc.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}${mon}${day}T${hr}${min}00Z`;
}

export function generateBookingIcs(booking: Booking, lang: Lang = "en"): string {
  const dtStart = formatIcsDateJakarta(booking.date, booking.startTime);
  const dtEnd = formatIcsDateJakarta(booking.date, booking.endTime);
  const dtStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
  const courtLabel = booking.courtName[lang] || booking.courtName.en;
  const summary = `SportLab: ${courtLabel} (${booking.bookingCode})`;
  const description = [
    `Booking Code: ${booking.bookingCode}`,
    `Court: ${courtLabel}`,
    booking.coachName ? `Coach: ${booking.coachName}` : "",
    "Address: SportLab Arena, Jl. Wijaya I, Kebayoran Baru, Jakarta Selatan",
    "Arrive 15 minutes early and show your Check In QR Pass at the front desk.",
  ]
    .filter(Boolean)
    .join("\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SportLab Arena//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${booking.id}@sportlab.id`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    "LOCATION:SportLab Arena, Jl. Wijaya I, Kebayoran Baru, Jakarta Selatan",
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

