import { Lang } from "./types";

const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getJakartaNow(): Date {
  const now = new Date();
  return new Date(now.getTime() + JAKARTA_OFFSET_MS);
}

export function getJakartaDateStr(offsetDays = 0): string {
  const d = getJakartaNow();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getJakartaTimeStr(): string {
  const d = getJakartaNow();
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function addDaysStr(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yyyy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function get30MinBlocks(startTime: string, durationMinutes: number): string[] {
  const start = timeToMinutes(startTime);
  const count = Math.round(durationMinutes / 30);
  const blocks: string[] = [];
  for (let i = 0; i < count; i++) {
    blocks.push(minutesToTime(start + i * 30));
  }
  return blocks;
}

export function timeToSlotKey(time: string): string {
  return time.replace(":", "");
}

export function calcEndTime(startTime: string, durationMinutes: number): string {
  return minutesToTime(timeToMinutes(startTime) + durationMinutes);
}

export function slotToJakartaTimestamp(dateStr: string, timeStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  return Date.UTC(y, m - 1, d, hh, mm) - JAKARTA_OFFSET_MS;
}

export function hoursUntilSlot(dateStr: string, startTime: string): number {
  const target = slotToJakartaTimestamp(dateStr, startTime);
  return (target - Date.now()) / (1000 * 60 * 60);
}

export function isSlotInPast(dateStr: string, startTime: string): boolean {
  return slotToJakartaTimestamp(dateStr, startTime) <= Date.now();
}

export function formatDisplayDate(dateStr: string, lang: Lang, includeYear = false): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "Asia/Jakarta",
  }).format(dt);
}

export function formatShortDay(dateStr: string, lang: Lang): {
  weekday: string;
  dayNum: string;
  month: string;
} {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const locale = lang === "id" ? "id-ID" : "en-US";
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "Asia/Jakarta",
  }).format(dt);
  const month = new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "Asia/Jakarta",
  }).format(dt);
  return {
    weekday,
    dayNum: String(d),
    month,
  };
}

export function daysBetween(dateStrA: string, dateStrB: string): number {
  const [y1, m1, d1] = dateStrA.split("-").map(Number);
  const [y2, m2, d2] = dateStrB.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function getAllHalfHourSlots(openHour = 6, closeHour = 24): string[] {
  const slots: string[] = [];
  for (let h = openHour; h < closeHour; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  return slots;
}

