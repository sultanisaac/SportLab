"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  Clock,
  Grid3X3,
  Lock,
  Map as MapIcon,
  Minus,
  Plus,
  UserCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { FunnelStepper } from "@/components/layout/FunnelStepper";
import { CourtMapSvg } from "./CourtMapSvg";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import { formatIDR } from "@/lib/currency";
import {
  addDaysStr,
  calcEndTime,
  formatDisplayDate,
  formatShortDay,
  getJakartaDateStr,
} from "@/lib/time";
import {
  Coach,
  Court,
  PricingConfig,
  PricingQuote,
  RentalSelection,
  SportId,
} from "@/lib/types";
import type { CourtAvailabilityColumn } from "@/lib/availability";

interface AvailResponse {
  date: string;
  sport: SportId;
  slots: string[];
  columns: CourtAvailabilityColumn[];
  coaches?: (Coach & { availableForSlot: boolean })[];
}

export function BookingClient({
  allCourts,
  pricing,
  initialParams,
}: {
  allCourts: Court[];
  pricing: PricingConfig;
  initialParams: {
    sport?: string;
    courtId?: string;
    courtType?: string;
    date?: string;
    time?: string;
    duration?: string;
    coach?: string;
  };
}) {
  const router = useRouter();
  const { t, bi, lang } = useLanguage();
  const { user } = useAuth();

  const initialSport: SportId = SPORT_LIST.includes(initialParams.sport as SportId)
    ? (initialParams.sport as SportId)
    : "padel";

  const [sport, setSport] = useState<SportId>(initialSport);
  const [date, setDate] = useState<string>(
    initialParams.date && /^\d{4}-\d{2}-\d{2}$/.test(initialParams.date)
      ? initialParams.date
      : getJakartaDateStr(1)
  );
  const [duration, setDuration] = useState<number>(() => {
    const parsed = Number(initialParams.duration);
    return [60, 90, 120].includes(parsed) ? parsed : initialSport === "padel" ? 90 : 60;
  });
  const [courtTypeFilter, setCourtTypeFilter] = useState<string>(
    initialParams.courtType || "all"
  );
  const [indoorOnly, setIndoorOnly] = useState<boolean>(false);
  const [addCoach, setAddCoach] = useState<boolean>(Boolean(initialParams.coach));
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");

  const [avail, setAvail] = useState<AvailResponse | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(true);

  const [selectedCourtId, setSelectedCourtId] = useState<string | null>(
    initialParams.courtId || null
  );
  const [selectedStartTime, setSelectedStartTime] = useState<string | null>(
    initialParams.time || null
  );
  const [mobileCourtId, setMobileCourtId] = useState<string | null>(
    initialParams.courtId || null
  );

  const [coaches, setCoaches] = useState<(Coach & { availableForSlot: boolean })[]>([]);
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(
    initialParams.coach && initialParams.coach !== "1" ? initialParams.coach : null
  );

  const [rentals, setRentals] = useState<Record<string, number>>({});
  const [quote, setQuote] = useState<PricingQuote | null>(null);
  const [reserving, setReserving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [alternatives, setAlternatives] = useState<
    { courtId: string; courtName: { id: string; en: string }; date: string; startTime: string; endTime: string }[]
  >([]);
  const [waitlistToast, setWaitlistToast] = useState("");

  // Booking window by membership tier
  const memberTier = user?.membershipTier || "free";
  const maxBookingDays = pricing.memberships[memberTier]?.bookingWindowDays || 7;
  const todayStr = getJakartaDateStr(0);

  const dateStrip = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        dateStr: addDaysStr(todayStr, i),
        offset: i,
        locked: i > maxBookingDays,
      })),
    [todayStr, maxBookingDays]
  );

  const fetchAvailability = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ sport, date });
      if (selectedStartTime) {
        qs.set("startTime", selectedStartTime);
        qs.set("duration", String(duration));
      }
      const res = await fetch(`/api/availability?${qs.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as AvailResponse;
        setAvail(data);
        if (data.coaches) setCoaches(data.coaches);
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoadingAvail(false);
    }
  }, [sport, date, selectedStartTime, duration]);

  useEffect(() => {
    setLoadingAvail(true);
    fetchAvailability();
    const interval = setInterval(fetchAvailability, 15_000);
    const onFocus = () => fetchAvailability();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchAvailability]);

  // Fetch coaches when Add Coach enabled
  useEffect(() => {
    if (!addCoach) return;
    const qs = new URLSearchParams({ sport });
    if (selectedStartTime) {
      qs.set("date", date);
      qs.set("startTime", selectedStartTime);
      qs.set("duration", String(duration));
    }
    fetch(`/api/coaches?${qs.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.coaches)) {
          setCoaches(
            d.coaches.map((c: Coach & { availableForSlot?: boolean }) => ({
              ...c,
              availableForSlot: c.availableForSlot ?? true,
            }))
          );
        }
      })
      .catch(() => {});
  }, [addCoach, sport, date, selectedStartTime, duration]);

  // Filtered columns
  const visibleColumns = useMemo(() => {
    if (!avail) return [];
    return avail.columns.filter((col) => {
      if (courtTypeFilter !== "all" && col.court.courtType !== courtTypeFilter) return false;
      if (indoorOnly && col.court.environment !== "indoor") return false;
      return true;
    });
  }, [avail, courtTypeFilter, indoorOnly]);

  // Keep mobile active court valid
  useEffect(() => {
    if (visibleColumns.length === 0) return;
    if (!mobileCourtId || !visibleColumns.some((c) => c.court.id === mobileCourtId)) {
      setMobileCourtId(visibleColumns[0].court.id);
    }
  }, [visibleColumns, mobileCourtId]);

  const selectedCourt = useMemo(
    () => allCourts.find((c) => c.id === selectedCourtId) || null,
    [allCourts, selectedCourtId]
  );

  // Compute quote from server whenever selection changes
  useEffect(() => {
    if (!selectedCourtId || !selectedStartTime) {
      setQuote(null);
      return;
    }
    const rentalArr: RentalSelection[] = Object.entries(rentals)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => ({ itemId, qty }));

    fetch("/api/pricing/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courtId: selectedCourtId,
        date,
        startTime: selectedStartTime,
        durationMinutes: duration,
        coachId: addCoach && selectedCoachId ? selectedCoachId : undefined,
        rentals: rentalArr,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.quote) setQuote(d.quote);
      })
      .catch(() => {});
  }, [selectedCourtId, selectedStartTime, date, duration, addCoach, selectedCoachId, rentals]);

  const blocksNeeded = Math.round(duration / 30);

  const canSelectSlot = (col: CourtAvailabilityColumn, slotIdx: number): boolean => {
    if (slotIdx + blocksNeeded > col.cells.length) return false;
    for (let i = 0; i < blocksNeeded; i++) {
      if (col.cells[slotIdx + i].status !== "available") return false;
    }
    return true;
  };

  const isCellSelected = (courtId: string, time: string): boolean => {
    if (selectedCourtId !== courtId || !selectedStartTime) return false;
    const end = calcEndTime(selectedStartTime, duration);
    return time >= selectedStartTime && time < end;
  };

  const handleSelectCell = (col: CourtAvailabilityColumn, slotIdx: number) => {
    setErrorMsg("");
    setAlternatives([]);
    if (!canSelectSlot(col, slotIdx)) return;
    setSelectedCourtId(col.court.id);
    setSelectedStartTime(col.cells[slotIdx].time);
  };

  const handleJoinWaitlist = async (courtId: string, time: string) => {
    setWaitlistToast("");
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courtId, date, startTime: time }),
    });
    if (res.status === 401) {
      router.push("/player/login?redirect=/book");
      return;
    }
    if (res.ok) {
      setWaitlistToast(t("booking.waitlistJoined"));
    }
  };

  const handleReserve = async () => {
    if (!selectedCourtId || !selectedStartTime) return;
    setReserving(true);
    setErrorMsg("");
    setAlternatives([]);
    try {
      const rentalArr: RentalSelection[] = Object.entries(rentals)
        .filter(([, qty]) => qty > 0)
        .map(([itemId, qty]) => ({ itemId, qty }));

      const res = await fetch("/api/holds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtId: selectedCourtId,
          date,
          startTime: selectedStartTime,
          durationMinutes: duration,
          coachId: addCoach && selectedCoachId ? selectedCoachId : undefined,
          rentals: rentalArr,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to reserve slot");
        if (Array.isArray(data.alternatives)) {
          setAlternatives(data.alternatives);
        }
        fetchAvailability();
        return;
      }
      router.push(`/checkout?holdId=${data.holdId}`);
    } catch {
      setErrorMsg("Network error, please try again");
    } finally {
      setReserving(false);
    }
  };

  const sportRentals = useMemo(
    () => pricing.rentals.filter((r) => r.sport === sport || r.sport === "all"),
    [pricing.rentals, sport]
  );

  const sportCourtTypes = useMemo(
    () => Object.values(pricing.rates).filter((r) => r.sport === sport),
    [pricing.rates, sport]
  );

  const durationsForSport =
    sport === "padel" || sport === "football" ? [60, 90, 120] : [60, 120];

  const activeMobileCol = visibleColumns.find((c) => c.court.id === mobileCourtId) || visibleColumns[0];

  // Availability status map for SVG map view
  const mapAvailability = useMemo(() => {
    const out: Record<string, "available" | "booked" | "held" | "blocked" | "past"> = {};
    const targetTime = selectedStartTime || "19:00";
    if (avail) {
      for (const col of avail.columns) {
        const cell = col.cells.find((c) => c.time === targetTime);
        out[col.court.id] = cell ? cell.status : "available";
      }
    }
    return out;
  }, [avail, selectedStartTime]);

  return (
    <div className="w-full min-w-0 pb-28 lg:pb-12">
      <FunnelStepper activeStep={2} />

      <section className="hero-plum-glow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 pb-6">
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
            {t("booking.title")}
          </h1>
          <p className="text-xs sm:text-sm text-[#E5E7EB] mt-1">{t("booking.subtitle")}</p>

          {/* Sport Tabs */}
          <div className="mt-5 flex flex-wrap gap-2">
            {SPORT_LIST.map((sid) => {
              const sm = SPORT_META[sid];
              const active = sport === sid;
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => {
                    setSport(sid);
                    setCourtTypeFilter("all");
                    setSelectedCourtId(null);
                    setSelectedStartTime(null);
                    setSelectedCoachId(null);
                    if (sid === "tennis" || sid === "basketball") setDuration(60);
                  }}
                  className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer ${
                    active
                      ? "bg-white text-[#0B0B0B]"
                      : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: sm.color }}
                  />
                  {bi(sm.name)}
                </button>
              );
            })}
          </div>

          {/* 14 Day Date Strip */}
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {dateStrip.map((d) => {
              const parts = formatShortDay(d.dateStr, lang);
              const active = date === d.dateStr;
              return (
                <button
                  key={d.dateStr}
                  type="button"
                  disabled={d.locked}
                  title={d.locked ? t("booking.lockedDayTip") : d.dateStr}
                  onClick={() => {
                    setDate(d.dateStr);
                    setSelectedStartTime(null);
                  }}
                  className={`shrink-0 w-[64px] rounded-2xl py-2.5 px-2 flex flex-col items-center justify-center border transition-colors ${
                    d.locked
                      ? "bg-[#141414] border-white/[0.04] text-[#4B5563] cursor-not-allowed"
                      : active
                      ? "bg-white text-[#0B0B0B] border-white font-extrabold cursor-pointer"
                      : "bg-[#141414] border-white/10 text-white hover:bg-[#1B1B1B] cursor-pointer"
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold opacity-80">
                    {parts.weekday}
                  </span>
                  <span className="text-base font-extrabold tabular-nums">{parts.dayNum}</span>
                  {d.locked ? (
                    <Lock className="w-3 h-3 mt-0.5 text-[#9CA3AF]" />
                  ) : (
                    <span className="text-[10px] opacity-75">{parts.month}</span>
                  )}
                </button>
              );
            })}
          </div>
          {memberTier === "free" && (
            <p className="text-[11px] text-[#9CA3AF] mt-1 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-[#DEE355]" />
              {t("booking.lockedDayTip")}
            </p>
          )}

          {/* Controls Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {/* Duration Pills */}
            <div className="inline-flex items-center rounded-full bg-[#141414] border border-white/10 p-1">
              {durationsForSport.map((dur) => (
                <button
                  key={dur}
                  type="button"
                  onClick={() => setDuration(dur)}
                  className={`rounded-full px-3.5 min-h-[36px] text-xs font-bold tabular-nums cursor-pointer ${
                    duration === dur ? "bg-[#ED187A] text-white" : "text-[#9CA3AF] hover:text-white"
                  }`}
                >
                  {dur} {t("pricing.min")}
                </button>
              ))}
            </div>

            {/* Court Type Filter */}
            <select
              value={courtTypeFilter}
              onChange={(e) => setCourtTypeFilter(e.target.value)}
              className="min-h-[44px] rounded-full bg-[#141414] border border-white/10 px-4 text-xs font-semibold text-white"
            >
              <option value="all">{t("booking.allTypes")}</option>
              {sportCourtTypes.map((r) => (
                <option key={r.courtType} value={r.courtType}>
                  {bi(r.name)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setIndoorOnly((v) => !v)}
              className={`rounded-full px-4 min-h-[44px] text-xs font-bold border cursor-pointer ${
                indoorOnly
                  ? "bg-[#DEE355] text-[#0B0B0B] border-[#DEE355]"
                  : "bg-[#141414] text-[#E5E7EB] border-white/10"
              }`}
            >
              {t("booking.indoorOnly")}
            </button>

            <button
              type="button"
              onClick={() => {
                setAddCoach((v) => {
                  if (v) setSelectedCoachId(null);
                  return !v;
                });
              }}
              className={`rounded-full px-4 min-h-[44px] text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
                addCoach
                  ? "bg-[#ED187A] text-white border-[#ED187A]"
                  : "bg-[#141414] text-[#E5E7EB] border-white/10"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              {t("booking.addCoach")}
            </button>

            <div className="ml-auto inline-flex items-center rounded-full bg-[#141414] border border-white/10 p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-full px-3 min-h-[36px] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "grid" ? "bg-white text-[#0B0B0B]" : "text-[#9CA3AF]"
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                {t("booking.viewGrid")}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`rounded-full px-3 min-h-[36px] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "map" ? "bg-white text-[#0B0B0B]" : "text-[#9CA3AF]"
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                {t("booking.viewMap")}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6">
        {waitlistToast && (
          <div className="mb-4 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#86EFAC] text-xs sm:text-sm px-4 py-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{waitlistToast}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5] text-xs sm:text-sm p-4 space-y-2.5">
            <p className="font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {alternatives.length > 0 ? t("booking.slotTakenTitle") : errorMsg}
            </p>
            {alternatives.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {alternatives.map((alt) => (
                  <button
                    key={`${alt.courtId}-${alt.startTime}`}
                    type="button"
                    onClick={() => {
                      setSelectedCourtId(alt.courtId);
                      setSelectedStartTime(alt.startTime);
                      setErrorMsg("");
                      setAlternatives([]);
                    }}
                    className="rounded-full bg-[#141414] border border-[#DEE355]/50 text-[#DEE355] px-3.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {bi(alt.courtName)} · {alt.startTime} to {alt.endTime}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Grid / Map + Coach Picker + Rentals */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DEE355]" />
                {t("booking.available")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ED187A]" />
                {t("booking.selected")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#4B5563]" />
                {t("booking.booked")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#9C1B6D]" />
                {t("booking.held")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" />
                Off Peak
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FD8122]" />
                Peak
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#ED187A]" />
                Weekend
              </span>
            </div>

            {viewMode === "map" ? (
              <CourtMapSvg
                courts={allCourts}
                availabilityByCourt={mapAvailability}
                selectedCourtId={selectedCourtId}
                onSelectCourt={(c) => {
                  setSport(c.sport);
                  setSelectedCourtId(c.id);
                  setMobileCourtId(c.id);
                  if (!selectedStartTime) setSelectedStartTime("19:00");
                  setViewMode("grid");
                }}
              />
            ) : loadingAvail ? (
              <div className="surface-card p-10 text-center text-sm text-[#9CA3AF]">
                {t("common.loading")}
              </div>
            ) : (
              <>
                {/* DESKTOP AVAILABILITY GRID (>= 768px) */}
                <div className="hidden md:block surface-card overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="sticky left-0 z-10 bg-[#141414] px-3 py-3 text-xs font-bold text-[#9CA3AF] w-20">
                          WIB
                        </th>
                        {visibleColumns.map((col) => (
                          <th key={col.court.id} className="px-2 py-3 min-w-[120px]">
                            <p className="text-xs font-extrabold text-white">{col.court.code}</p>
                            <p className="text-[11px] text-[#9CA3AF] truncate max-w-[130px]">
                              {bi(col.court.name).replace(/^.*?·\s*/, "")}
                            </p>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(avail?.slots || []).map((time, si) => (
                        <tr key={time} className="border-b border-white/[0.05]">
                          <td className="sticky left-0 z-10 bg-[#141414] px-3 py-1.5 text-xs font-bold text-[#E5E7EB] tabular-nums">
                            {time}
                          </td>
                          {visibleColumns.map((col) => {
                            const cell = col.cells[si];
                            const selected = isCellSelected(col.court.id, time);
                            const selectable = cell.status === "available" && canSelectSlot(col, si);
                            const bandColor =
                              cell.band === "off_peak"
                                ? "#22C55E"
                                : cell.band === "peak"
                                ? "#FD8122"
                                : "#ED187A";

                            if (cell.status === "past") {
                              return (
                                <td key={col.court.id} className="p-1">
                                  <div className="h-9 rounded-lg bg-[#0B0B0B]/60 opacity-30" />
                                </td>
                              );
                            }

                            if (cell.status === "booked") {
                              return (
                                <td key={col.court.id} className="p-1">
                                  <button
                                    type="button"
                                    onClick={() => handleJoinWaitlist(col.court.id, time)}
                                    title={t("booking.notifyWaitlist")}
                                    className="w-full h-9 rounded-lg slot-striped border border-white/[0.05] text-[10px] font-semibold text-[#9CA3AF] hover:text-[#DEE355] flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <span>{t("booking.booked")}</span>
                                    <Bell className="w-3 h-3" />
                                  </button>
                                </td>
                              );
                            }

                            if (cell.status === "held") {
                              return (
                                <td key={col.court.id} className="p-1">
                                  <div className="h-9 rounded-lg bg-[#3A1A2B] border border-[#ED187A]/30 text-[10px] font-bold text-[#FCA5A5] flex items-center justify-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {t("booking.held")}
                                  </div>
                                </td>
                              );
                            }

                            if (cell.status === "blocked") {
                              return (
                                <td key={col.court.id} className="p-1">
                                  <div
                                    title={bi(cell.blockLabel)}
                                    className="h-9 rounded-lg bg-[#272727] text-[10px] font-semibold text-[#9CA3AF] px-1.5 flex items-center justify-center truncate"
                                  >
                                    {bi(cell.blockLabel) || t("booking.blocked")}
                                  </div>
                                </td>
                              );
                            }

                            return (
                              <td key={col.court.id} className="p-1">
                                <button
                                  type="button"
                                  disabled={!selectable && !selected}
                                  onClick={() => handleSelectCell(col, si)}
                                  className={`relative w-full h-9 rounded-lg text-[11px] font-bold tabular-nums transition-all flex items-center justify-center gap-1.5 overflow-hidden ${
                                    selected
                                      ? "bg-[#ED187A] text-white magenta-glow cursor-pointer"
                                      : selectable
                                      ? "bg-[#141414] hover:bg-[#272727] border border-white/[0.08] text-white cursor-pointer"
                                      : "bg-[#141414] border border-white/[0.04] text-[#4B5563] cursor-not-allowed"
                                  }`}
                                >
                                  <span
                                    className="absolute left-0 top-0 bottom-0 w-1"
                                    style={{ backgroundColor: selected ? "#DEE355" : bandColor }}
                                  />
                                  {!selected && selectable && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#DEE355]" />
                                  )}
                                  <span>{formatIDR(cell.hourlyRate).replace("Rp ", "")}</span>
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE ONE-COURT-AT-A-TIME SLOT LIST (< 768px) */}
                <div className="md:hidden space-y-4">
                  <div>
                    <p className="text-xs font-bold text-[#9CA3AF] mb-2">
                      {t("booking.mobileSelectCourt")}
                    </p>
                    <div className="flex gap-2 overflow-x-auto snap-x pb-1 no-scrollbar">
                      {visibleColumns.map((col) => {
                        const active = activeMobileCol?.court.id === col.court.id;
                        return (
                          <button
                            key={col.court.id}
                            type="button"
                            onClick={() => setMobileCourtId(col.court.id)}
                            className={`snap-start shrink-0 rounded-full px-4 min-h-[44px] text-xs font-bold cursor-pointer ${
                              active
                                ? "bg-white text-[#0B0B0B]"
                                : "bg-[#141414] border border-white/10 text-[#E5E7EB]"
                            }`}
                          >
                            {col.court.code} · {bi(col.court.name).split("·")[0].trim()}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeMobileCol && (
                    <div className="surface-card p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-white">
                          {bi(activeMobileCol.court.name)}
                        </p>
                        <span className="text-xs text-[#9CA3AF]">
                          {activeMobileCol.court.dimensions}
                        </span>
                      </div>
                      <p className="text-xs text-[#9CA3AF]">{t("booking.mobileSelectTime")}</p>
                      <div className="grid grid-cols-3 gap-2">
                        {activeMobileCol.cells.map((cell, si) => {
                          if (cell.status === "past") return null;
                          const selected = isCellSelected(activeMobileCol.court.id, cell.time);
                          const selectable =
                            cell.status === "available" && canSelectSlot(activeMobileCol, si);

                          if (cell.status === "booked") {
                            return (
                              <button
                                key={cell.time}
                                type="button"
                                onClick={() => handleJoinWaitlist(activeMobileCol.court.id, cell.time)}
                                className="min-h-[52px] rounded-xl slot-striped border border-white/[0.06] flex flex-col items-center justify-center text-[11px] text-[#9CA3AF]"
                              >
                                <span className="font-bold tabular-nums">{cell.time}</span>
                                <span className="text-[10px] flex items-center gap-0.5 text-[#DEE355]">
                                  <Bell className="w-2.5 h-2.5" /> Waitlist
                                </span>
                              </button>
                            );
                          }

                          if (cell.status !== "available") {
                            return (
                              <div
                                key={cell.time}
                                className="min-h-[52px] rounded-xl bg-[#1B1B1B] opacity-55 flex flex-col items-center justify-center text-[11px] text-[#9CA3AF]"
                              >
                                <span className="font-bold tabular-nums">{cell.time}</span>
                                <span className="text-[10px]">
                                  {cell.status === "held" ? t("booking.held") : t("booking.blocked")}
                                </span>
                              </div>
                            );
                          }

                          return (
                            <button
                              key={cell.time}
                              type="button"
                              disabled={!selectable && !selected}
                              onClick={() => handleSelectCell(activeMobileCol, si)}
                              className={`min-h-[52px] rounded-xl border flex flex-col items-center justify-center tabular-nums transition-all ${
                                selected
                                  ? "bg-[#ED187A] border-[#ED187A] text-white magenta-glow"
                                  : selectable
                                  ? "bg-[#1B1B1B] border-white/10 text-white active:scale-95"
                                  : "bg-[#141414] border-white/[0.04] text-[#4B5563]"
                              }`}
                            >
                              <span className="text-xs font-extrabold">{cell.time}</span>
                              <span className="text-[10px] opacity-85">
                                {formatIDR(cell.hourlyRate).replace("Rp ", "")}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Coach Picker */}
            {addCoach && (
              <div className="surface-card p-5 space-y-3">
                <h2 className="font-bold text-base text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#ED187A]" />
                  {t("booking.selectCoach")}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {coaches.map((c) => {
                    const active = selectedCoachId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={!c.availableForSlot}
                        onClick={() => setSelectedCoachId(active ? null : c.id)}
                        className={`text-left rounded-2xl p-3.5 border transition-all flex items-center justify-between gap-3 ${
                          !c.availableForSlot
                            ? "bg-[#1B1B1B] border-white/[0.04] opacity-50 cursor-not-allowed"
                            : active
                            ? "bg-[#3D0C24] border-[#ED187A] magenta-glow cursor-pointer"
                            : "bg-[#1B1B1B] border-white/10 hover:bg-[#272727] cursor-pointer"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{c.name}</p>
                          <p className="text-xs text-[#9CA3AF] truncate">{bi(c.title)}</p>
                          <p className="text-xs font-bold text-[#DEE355] tabular-nums mt-1">
                            +{formatIDR(c.hourlyRate)} / hr
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            c.availableForSlot
                              ? "bg-[#22C55E]/15 text-[#86EFAC]"
                              : "bg-[#EF4444]/15 text-[#FCA5A5]"
                          }`}
                        >
                          {c.availableForSlot ? t("booking.coachAvailable") : t("booking.coachBusy")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Gear Rentals */}
            <div className="surface-card p-5 space-y-3">
              <h2 className="font-bold text-base text-white">{t("booking.rentalsTitle")}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sportRentals.map((item) => {
                  const qty = rentals[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#1B1B1B] border border-white/[0.06] px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{bi(item.name)}</p>
                        <p className="text-[11px] text-[#DEE355] tabular-nums">
                          {formatIDR(item.price)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          aria-label={`Decrease ${item.id}`}
                          onClick={() =>
                            setRentals((prev) => ({
                              ...prev,
                              [item.id]: Math.max(0, (prev[item.id] || 0) - 1),
                            }))
                          }
                          className="w-8 h-8 rounded-full bg-[#141414] border border-white/10 flex items-center justify-center text-white cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${item.id}`}
                          onClick={() =>
                            setRentals((prev) => ({
                              ...prev,
                              [item.id]: Math.min(item.maxQty, (prev[item.id] || 0) + 1),
                            }))
                          }
                          className="w-8 h-8 rounded-full bg-[#ED187A] flex items-center justify-center text-white cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Sticky Desktop Booking Summary */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24">
            <div className="surface-card p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">
                {t("booking.summaryTitle")}
              </h2>

              {!selectedCourt || !selectedStartTime || !quote ? (
                <p className="text-sm text-[#9CA3AF] py-6">{t("booking.selectSlotPrompt")}</p>
              ) : (
                <>
                  <div className="rounded-2xl bg-[#1B1B1B] p-4 space-y-1.5 text-sm">
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: SPORT_META[selectedCourt.sport].bgSoft,
                        color: SPORT_META[selectedCourt.sport].color,
                      }}
                    >
                      {bi(SPORT_META[selectedCourt.sport].name)}
                    </span>
                    <p className="font-bold text-white">{bi(selectedCourt.name)}</p>
                    <p className="text-xs text-[#E5E7EB]">
                      {formatDisplayDate(date, lang)} · {selectedStartTime} to{" "}
                      {calcEndTime(selectedStartTime, duration)} ({duration} {t("pricing.min")})
                    </p>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#9CA3AF]">{t("booking.courtFee")}</span>
                      <span className="font-semibold text-white">
                        {formatIDR(quote.courtBaseSubtotal)}
                      </span>
                    </div>
                    {quote.earlyBirdDiscount > 0 && (
                      <div className="flex justify-between text-[#DEE355]">
                        <span>{t("booking.earlyBird")}</span>
                        <span>{formatIDR(-quote.earlyBirdDiscount)}</span>
                      </div>
                    )}
                    {quote.memberDiscount > 0 && (
                      <div className="flex justify-between text-[#86EFAC]">
                        <span>
                          {t("booking.memberDiscount")} ({quote.memberDiscountPct}%)
                        </span>
                        <span>{formatIDR(-quote.memberDiscount)}</span>
                      </div>
                    )}
                    {quote.coachFee > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#9CA3AF]">{t("booking.coachFee")}</span>
                        <span className="font-semibold text-white">
                          {formatIDR(quote.coachFee)}
                        </span>
                      </div>
                    )}
                    {quote.rentalsSubtotal > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#9CA3AF]">{t("booking.rentalsFee")}</span>
                        <span className="font-semibold text-white">
                          {formatIDR(quote.rentalsSubtotal)}
                        </span>
                      </div>
                    )}
                    <div className="pt-3 border-t border-white/10 flex justify-between items-baseline">
                      <span className="font-bold text-white">{t("booking.totalIdr")}</span>
                      <span className="font-display font-extrabold text-xl text-[#DEE355]">
                        {formatIDR(quote.subtotalBeforeWallet)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {t("booking.estSplit")} (÷ {quote.splitPlayers}):{" "}
                      {formatIDR(quote.perPersonEstimate)} {t("pricing.perPlayer")}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={reserving}
                    onClick={handleReserve}
                    className="btn-primary w-full flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50"
                  >
                    <span>{reserving ? t("booking.reserving") : t("booking.reserveCta")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* MOBILE STICKY SAFE-AREA BOTTOM SUMMARY BAR */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#141414]/95 backdrop-blur-md border-t border-white/15 px-4 pt-3"
        style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            {selectedCourt && selectedStartTime && quote ? (
              <>
                <p className="text-xs font-bold text-white truncate">
                  {selectedCourt.code} · {selectedStartTime} to{" "}
                  {calcEndTime(selectedStartTime, duration)}
                </p>
                <p className="font-display font-extrabold text-base text-[#DEE355] tabular-nums">
                  {formatIDR(quote.subtotalBeforeWallet)}
                </p>
              </>
            ) : (
              <p className="text-xs text-[#9CA3AF]">{t("booking.selectSlotPrompt")}</p>
            )}
          </div>
          <button
            type="button"
            disabled={!selectedCourt || !selectedStartTime || reserving}
            onClick={handleReserve}
            className="btn-primary px-5 text-xs sm:text-sm shrink-0 cursor-pointer disabled:opacity-40"
          >
            {reserving ? t("booking.reserving") : `${t("home.bookNow")} →`}
          </button>
        </div>
      </div>
    </div>
  );
}

