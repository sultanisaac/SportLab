import { db } from "./redis";
import {
  BlockItem,
  Booking,
  Coach,
  Court,
  PricingConfig,
  SportId,
  TimeBand,
} from "./types";
import {
  calcEndTime,
  get30MinBlocks,
  getAllHalfHourSlots,
  getDayOfWeek,
  getJakartaDateStr,
  isSlotInPast,
  timeToMinutes,
  timeToSlotKey,
} from "./time";
import { getBlockTimeBand } from "./pricing";

export function slotKey(courtId: string, date: string, time: string): string {
  return `sportlab:slot:${courtId}:${date}:${timeToSlotKey(time)}`;
}

export function coachSlotKey(coachId: string, date: string, time: string): string {
  return `sportlab:coachslot:${coachId}:${date}:${timeToSlotKey(time)}`;
}

/**
 * Returns all Redis keys that must be locked/checked for a given court + time range + optional coach.
 * Handles Basketball B1 Full Court <-> Half A / Half B coupling:
 * - Booking Full Court locks Full + Half A + Half B.
 * - Booking Half A locks Half A + Full (leaving Half B free!).
 * - Wait: if Half A locks Full, then Half B trying to lock Full would collide!
 *   So instead:
 *   - Full Court locks [Full, Half A, Half B].
 *   - Half A locks [Half A] only, AND when checking/locking Full Court we check [Full, Half A, Half B],
 *     AND when checking/locking Half A we check [Half A, Full] while only locking [Half A], WAIT:
 *     If Half A only locks [Half A] and checks [Full], two concurrent requests (Half A + Full) could race unless
 *     both touch a shared key or Lua checks extra keys!
 *   Let's solve this cleanly and atomically:
 *   - Half A locks `slot:B1_half_a:...` AND checks `slot:B1_full:...` -> Wait: if Full locks `slot:B1_full`, `slot:B1_half_a`, `slot:B1_half_b`,
 *     then Full and Half A both lock `slot:B1_half_a`!
 *     AND Half A and Half B do NOT share any key (`slot:B1_half_a` vs `slot:B1_half_b`)!
 *     Let's verify:
 *     1) Full vs Half A simultaneously: both try to lock `slot:B1_half_a` -> atomic SET NX guarantees ONLY ONE succeeds!
 *     2) Full vs Half B simultaneously: both try to lock `slot:B1_half_b` -> atomic SET NX guarantees ONLY ONE succeeds!
 *     3) Half A vs Half B simultaneously: Half A locks `slot:B1_half_a`, Half B locks `slot:B1_half_b` -> BOTH succeed!
 *     4) Half A already booked, then Full arrives: Full tries to lock `[B1_full, B1_half_a, B1_half_b]` -> fails because `B1_half_a` exists!
 *     5) Full already booked, then Half A arrives: Half A tries to lock `[B1_half_a]` -> fails because `B1_half_a` exists (set by Full)!
 *   THAT IS MATHEMATICALLY PERFECT!
 */
export function buildLockKeysForSelection(
  court: Court,
  date: string,
  startTime: string,
  durationMinutes: number,
  coachId?: string
): string[] {
  const blocks = get30MinBlocks(startTime, durationMinutes);
  const keys: string[] = [];

  for (const t of blocks) {
    keys.push(slotKey(court.id, date, t));
    if (court.linkedCourts && court.linkedCourts.length > 0) {
      for (const linkedId of court.linkedCourts) {
        keys.push(slotKey(linkedId, date, t));
      }
    }
    if (coachId) {
      keys.push(coachSlotKey(coachId, date, t));
    }
  }
  return keys;
}

export function isCoachWorkingAt(
  coach: Coach,
  date: string,
  startTime: string,
  durationMinutes: number
): boolean {
  if (!coach.active) return false;
  const dow = getDayOfWeek(date);
  const windows = coach.weeklyAvailability[dow] || [];
  const startMin = timeToMinutes(startTime);
  const endMin = startMin + durationMinutes;
  return windows.some(
    (w) => startMin >= timeToMinutes(w.start) && endMin <= timeToMinutes(w.end)
  );
}

export interface GridCell {
  time: string;
  status: "available" | "booked" | "held" | "blocked" | "past";
  band: TimeBand;
  isEarlyBird: boolean;
  halfHourRate: number;
  hourlyRate: number;
  refId?: string;
  blockLabel?: { id: string; en: string };
}

export interface CourtAvailabilityColumn {
  court: Court;
  cells: GridCell[];
}

export async function getAvailabilityForSportDate(
  sport: SportId,
  date: string
): Promise<{
  date: string;
  sport: SportId;
  slots: string[];
  columns: CourtAvailabilityColumn[];
}> {
  const [courts, pricing, holidays, blocks] = await Promise.all([
    db.get<Court[]>("sportlab:courts"),
    db.get<PricingConfig>("sportlab:pricing"),
    db.get<string[]>("sportlab:holidays"),
    db.get<BlockItem[]>("sportlab:blocks"),
  ]);

  const sportCourts = (courts || []).filter((c) => c.sport === sport && c.active);
  const slots = getAllHalfHourSlots(6, 24);
  const holidayList = holidays || [];
  const blockMap = new Map<string, BlockItem>();
  for (const b of blocks || []) {
    if (b.date === date) blockMap.set(b.id, b);
  }

  // Collect all slot keys to mget in one roundtrip
  const keyCoords: { courtIdx: number; slotIdx: number; key: string }[] = [];
  const allKeys: string[] = [];

  sportCourts.forEach((court, ci) => {
    slots.forEach((time, si) => {
      const k = slotKey(court.id, date, time);
      keyCoords.push({ courtIdx: ci, slotIdx: si, key: k });
      allKeys.push(k);
    });
  });

  // Also check linked courts for Full Court visibility
  const linkedExtraKeys: string[] = [];
  const linkedMap = new Map<string, string[]>();
  sportCourts.forEach((court) => {
    if (court.linkedCourts && court.linkedCourts.length > 0) {
      slots.forEach((time) => {
        const extra = court.linkedCourts!.map((lc) => slotKey(lc, date, time));
        linkedMap.set(`${court.id}:${time}`, extra);
        linkedExtraKeys.push(...extra);
      });
    }
  });

  const combinedKeys = [...allKeys, ...linkedExtraKeys];
  const values = combinedKeys.length > 0 ? await db.mget<string>(combinedKeys) : [];
  const valMap = new Map<string, string | null>();
  combinedKeys.forEach((k, idx) => valMap.set(k, values[idx]));

  const columns: CourtAvailabilityColumn[] = sportCourts.map((court) => {
    const rateConfig = pricing!.rates[court.courtType];
    const cells: GridCell[] = slots.map((time) => {
      const { band, isEarlyBird } = getBlockTimeBand(date, time, holidayList, pricing!);
      const hourlyRate = rateConfig[band];
      const halfHourRate = Math.round(hourlyRate / 2);

      if (isSlotInPast(date, time)) {
        return {
          time,
          status: "past",
          band,
          isEarlyBird,
          halfHourRate,
          hourlyRate,
        };
      }

      let rawVal = valMap.get(slotKey(court.id, date, time)) ?? null;
      if (!rawVal && court.linkedCourts && court.linkedCourts.length > 0) {
        const extras = linkedMap.get(`${court.id}:${time}`) || [];
        for (const ek of extras) {
          const ev = valMap.get(ek);
          if (ev) {
            rawVal = ev;
            break;
          }
        }
      }

      if (!rawVal) {
        return {
          time,
          status: "available",
          band,
          isEarlyBird,
          halfHourRate,
          hourlyRate,
        };
      }

      if (rawVal.startsWith("booking:")) {
        return {
          time,
          status: "booked",
          band,
          isEarlyBird,
          halfHourRate,
          hourlyRate,
          refId: rawVal.slice("booking:".length),
        };
      }
      if (rawVal.startsWith("hold:")) {
        return {
          time,
          status: "held",
          band,
          isEarlyBird,
          halfHourRate,
          hourlyRate,
          refId: rawVal.slice("hold:".length),
        };
      }
      if (rawVal.startsWith("block:")) {
        const blockId = rawVal.slice("block:".length);
        const block = blockMap.get(blockId);
        return {
          time,
          status: "blocked",
          band,
          isEarlyBird,
          halfHourRate,
          hourlyRate,
          refId: blockId,
          blockLabel: block?.label ?? { id: "Diblokir", en: "Blocked" },
        };
      }

      return {
        time,
        status: "booked",
        band,
        isEarlyBird,
        halfHourRate,
        hourlyRate,
      };
    });

    return { court, cells };
  });

  return { date, sport, slots, columns };
}

export async function findNearestFreeSlots(
  sport: SportId,
  date: string,
  preferredStartTime: string,
  durationMinutes: number,
  limit = 3
): Promise<{ courtId: string; courtName: { id: string; en: string }; date: string; startTime: string; endTime: string }[]> {
  const avail = await getAvailabilityForSportDate(sport, date);
  const blocksNeeded = Math.round(durationMinutes / 30);
  const prefMins = timeToMinutes(preferredStartTime);
  const candidates: {
    courtId: string;
    courtName: { id: string; en: string };
    date: string;
    startTime: string;
    endTime: string;
    distance: number;
  }[] = [];

  for (const col of avail.columns) {
    for (let i = 0; i <= col.cells.length - blocksNeeded; i++) {
      const slice = col.cells.slice(i, i + blocksNeeded);
      if (slice.every((c) => c.status === "available")) {
        const st = slice[0].time;
        candidates.push({
          courtId: col.court.id,
          courtName: col.court.name,
          date,
          startTime: st,
          endTime: calcEndTime(st, durationMinutes),
          distance: Math.abs(timeToMinutes(st) - prefMins),
        });
      }
    }
  }

  candidates.sort((a, b) => a.distance - b.distance);
  return candidates.slice(0, limit).map(({ courtId, courtName, date: d, startTime, endTime }) => ({
    courtId,
    courtName,
    date: d,
    startTime,
    endTime,
  }));
}

export async function getTodayOpenSlotsSummary(): Promise<
  Record<
    SportId,
    {
      courtId: string;
      courtCode: string;
      courtName: { id: string; en: string };
      date: string;
      startTime: string;
      hourlyRate: number;
    }[]
  >
> {
  const today = getJakartaDateStr(0);
  const tomorrow = getJakartaDateStr(1);
  const sports: SportId[] = ["padel", "tennis", "basketball", "football"];
  const result = {} as Record<
    SportId,
    {
      courtId: string;
      courtCode: string;
      courtName: { id: string; en: string };
      date: string;
      startTime: string;
      hourlyRate: number;
    }[]
  >;

  await Promise.all(
    sports.map(async (sport) => {
      const picks: {
        courtId: string;
        courtCode: string;
        courtName: { id: string; en: string };
        date: string;
        startTime: string;
        hourlyRate: number;
      }[] = [];

      for (const d of [today, tomorrow]) {
        if (picks.length >= 3) break;
        const avail = await getAvailabilityForSportDate(sport, d);
        for (let si = 0; si < avail.slots.length - 1; si += 2) {
          if (picks.length >= 3) break;
          for (const col of avail.columns) {
            if (picks.length >= 3) break;
            const c1 = col.cells[si];
            const c2 = col.cells[si + 1];
            if (c1 && c2 && c1.status === "available" && c2.status === "available") {
              if (!picks.some((p) => p.startTime === c1.time && p.date === d)) {
                picks.push({
                  courtId: col.court.id,
                  courtCode: col.court.code,
                  courtName: col.court.name,
                  date: d,
                  startTime: c1.time,
                  hourlyRate: c1.hourlyRate,
                });
              }
            }
          }
        }
      }
      result[sport] = picks;
    })
  );

  return result;
}

export async function getAvailableCoachesForSlot(
  sport: SportId,
  date: string,
  startTime: string,
  durationMinutes: number
): Promise<(Coach & { availableForSlot: boolean })[]> {
  const coaches = (await db.get<Coach[]>("sportlab:coaches")) || [];
  const matching = coaches.filter((c) => c.active && c.sports.includes(sport));
  const blocks = get30MinBlocks(startTime, durationMinutes);

  const out: (Coach & { availableForSlot: boolean })[] = [];
  for (const coach of matching) {
    if (!isCoachWorkingAt(coach, date, startTime, durationMinutes)) {
      out.push({ ...coach, availableForSlot: false });
      continue;
    }
    const keys = blocks.map((t) => coachSlotKey(coach.id, date, t));
    const vals = await db.mget<string>(keys);
    const free = vals.every((v) => v === null);
    out.push({ ...coach, availableForSlot: free });
  }
  return out;
}

export async function getBookingsForDate(date: string): Promise<Booking[]> {
  const ids = await db.zrange(`sportlab:bookings:${date}`, 0, -1);
  if (ids.length === 0) return [];
  const bookings = await db.mget<Booking>(ids.map((id) => `sportlab:booking:${id}`));
  return bookings.filter((b): b is Booking => Boolean(b));
}
