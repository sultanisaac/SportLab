"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Radio, Shield, Star, Users } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import { formatIDR } from "@/lib/currency";
import { formatDisplayDate } from "@/lib/time";
import {
  Coach,
  Court,
  OpenPlaySession,
  PricingConfig,
  SiteConfig,
  SportId,
} from "@/lib/types";
import { HeroAndQuickBook } from "./HeroAndQuickBook";
import { MatcherAndGuides } from "./MatcherAndGuides";
import { EventsAndFaq } from "./EventsAndFaq";

type OpenSlotSummary = Record<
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

export function HomeClient({
  config,
  pricing,
  courts,
  coaches,
  openPlays,
  initialSummary,
}: {
  config: SiteConfig;
  pricing: PricingConfig;
  courts: Court[];
  coaches: Coach[];
  openPlays: OpenPlaySession[];
  initialSummary: OpenSlotSummary;
}) {
  const { t, bi, lang } = useLanguage();
  const [summary, setSummary] = useState<OpenSlotSummary>(initialSummary);
  const [snapSport, setSnapSport] = useState<SportId>("padel");

  // Auto-refresh live open slots every 30s
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/availability/summary", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.summary) setSummary(data.summary);
        }
      } catch {
        // Ignore poll failure
      }
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  const snapRates = Object.values(pricing.rates).filter((r) => r.sport === snapSport);

  return (
    <div className="w-full min-w-0">
      {/* Bands 1 & 2 */}
      <HeroAndQuickBook config={config} />

      {/* Band 3: Choose Your Sport */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="mb-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {t("home.chooseSportTitle")}
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1 max-w-2xl">
            {t("home.chooseSportSub")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {SPORT_LIST.map((sid) => {
            const sm = SPORT_META[sid];
            const sportRates = Object.values(pricing.rates).filter((r) => r.sport === sid);
            const minPrice = Math.min(...sportRates.map((r) => r.off_peak));
            return (
              <div
                key={sid}
                className="surface-card overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={sm.image}
                      alt={bi(sm.name)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
                    <span
                      className="absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold"
                      style={{ backgroundColor: sm.color, color: sm.textOnColor }}
                    >
                      {bi(sm.shortTag)}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-bold text-white">{bi(sm.name)}</h3>
                      <span className="text-xs font-bold text-[#DEE355] tabular-nums">
                        {t("home.fromPerHour")} {formatIDR(minPrice)}
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {sm.highlights[lang].map((hl, idx) => (
                        <li
                          key={idx}
                          className="text-xs text-[#E5E7EB] flex items-start gap-2"
                        >
                          <Check
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            style={{ color: sm.color }}
                          />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-4 pt-2 flex items-center gap-2">
                  <Link
                    href={`/sports/${sid}`}
                    className="btn-ghost-dark flex-1 inline-flex items-center justify-center text-xs px-3"
                  >
                    {t("home.explore")} {bi(sm.name)}
                  </Link>
                  <Link
                    href={`/book?sport=${sid}`}
                    className="btn-primary inline-flex items-center justify-center text-xs px-4"
                  >
                    {t("home.bookNow")} →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Band 4: Live Open Slots Today */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="bg-[#141414] border border-white/10 rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#DEE355] mb-1">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>{t("home.liveBadge")}</span>
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
                {t("home.liveSlotsTitle")}
              </h2>
              <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">
                {t("home.liveSlotsSub")}
              </p>
            </div>
            <Link
              href="/book"
              className="btn-outline-light inline-flex items-center justify-center px-5 text-xs sm:text-sm shrink-0"
            >
              {lang === "id" ? "Buka Grid Penuh →" : "Open Full Grid →"}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SPORT_LIST.map((sid) => {
              const sm = SPORT_META[sid];
              const picks = summary[sid] || [];
              return (
                <div
                  key={sid}
                  className="rounded-2xl bg-[#1B1B1B] border border-white/[0.06] p-4 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: sm.color }}
                    />
                    <h3 className="text-sm font-bold text-white">{bi(sm.name)}</h3>
                  </div>

                  {picks.length === 0 ? (
                    <p className="text-xs text-[#9CA3AF]">{t("home.noSlotsSoon")}</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {picks.map((slot) => (
                        <Link
                          key={`${slot.courtId}-${slot.date}-${slot.startTime}`}
                          href={`/book?sport=${sid}&courtId=${slot.courtId}&date=${slot.date}&time=${slot.startTime}`}
                          className="flex items-center justify-between rounded-full bg-[#141414] hover:bg-[#272727] border border-[#DEE355]/30 px-3.5 min-h-[42px] text-xs font-bold transition-colors"
                        >
                          <span className="flex items-center gap-2 text-white tabular-nums">
                            <span className="w-2 h-2 rounded-full bg-[#DEE355]" />
                            {slot.startTime} · {slot.courtCode}
                          </span>
                          <span className="text-[#DEE355] tabular-nums">
                            {formatIDR(slot.hourlyRate)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 5: Court Architecture & Pro Specs */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="mb-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {t("home.specsTitle")}
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">{t("home.specsSub")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SPORT_LIST.map((sid) => {
            const sm = SPORT_META[sid];
            const sportCourts = courts.filter((c) => c.sport === sid && !c.parentCourt);
            return (
              <div key={sid} className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: sm.color }}
                    />
                    <h3 className="text-lg font-bold text-white">{bi(sm.name)}</h3>
                  </div>
                  <span className="text-xs font-bold text-[#9CA3AF]">
                    {sportCourts.length} {lang === "id" ? "Lapangan" : "Courts"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#E5E7EB] leading-relaxed">
                  {bi(sm.description)}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {sportCourts.slice(0, 2).map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl bg-[#1B1B1B] border border-white/[0.06] p-3 text-xs space-y-1"
                    >
                      <p className="font-bold text-white flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" style={{ color: sm.color }} />
                        {c.code} · {c.dimensions}
                      </p>
                      <p className="text-[#9CA3AF]">{bi(c.surface)}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Band 6: Stage 1 Pricing Snapshot */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              {t("home.pricingSnapTitle")}
            </h2>
            <p className="text-sm text-[#9CA3AF] mt-1">{t("home.pricingSnapSub")}</p>
          </div>
          <Link
            href="/pricing"
            className="btn-primary inline-flex items-center justify-center gap-2 px-5 text-xs sm:text-sm shrink-0"
          >
            <span>{t("home.seeFullPricing")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {SPORT_LIST.map((sid) => (
            <button
              key={sid}
              type="button"
              onClick={() => setSnapSport(sid)}
              className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer ${
                snapSport === sid
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: SPORT_META[sid].color }}
              />
              {bi(SPORT_META[sid].name)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {snapRates.map((rate) => (
            <div
              key={rate.courtType}
              className="surface-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-white">{bi(rate.name)}</h3>
                  <span className="rounded-full bg-[#1B1B1B] px-2.5 py-1 text-[11px] font-bold text-[#9CA3AF]">
                    {rate.courtsLabel}
                  </span>
                </div>
                <div className="space-y-2 text-sm tabular-nums">
                  <div className="flex items-center justify-between">
                    <span className="text-[#86EFAC] text-xs font-semibold">
                      {t("pricing.offPeak")}
                    </span>
                    <span className="font-bold text-white">{formatIDR(rate.off_peak)} / hr</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#FD8122] text-xs font-semibold">
                      {t("pricing.peak")}
                    </span>
                    <span className="font-bold text-white">{formatIDR(rate.peak)} / hr</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#ED187A] text-xs font-semibold">
                      {t("pricing.weekend")}
                    </span>
                    <span className="font-bold text-white">{formatIDR(rate.weekend)} / hr</span>
                  </div>
                </div>
                <p className="text-xs text-[#DEE355] tabular-nums">
                  {t("pricing.splitEstimate")} (÷ {rate.splitPlayers}):{" "}
                  {formatIDR(Math.round(rate.off_peak / rate.splitPlayers))} {t("pricing.perPlayer")}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/book?sport=${rate.sport}&courtType=${rate.courtType}`}
                  className="btn-primary flex-1 inline-flex items-center justify-center text-xs px-3"
                >
                  {t("pricing.bookThisCourt")} →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Band 8: Coaches & Academy Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              {t("home.coachesTitle")}
            </h2>
            <p className="text-sm text-[#9CA3AF] mt-1">{t("home.coachesSub")}</p>
          </div>
          <Link
            href="/coaches"
            className="btn-outline-light inline-flex items-center justify-center gap-2 px-5 text-xs sm:text-sm shrink-0"
          >
            <span>{t("home.allCoaches")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 no-scrollbar carousel-edge-mask">
          {coaches.slice(0, 4).map((coach) => (
            <div
              key={coach.id}
              className="snap-start shrink-0 w-[82vw] sm:w-[300px] surface-card overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44">
                  <img
                    src={coach.photo}
                    alt={coach.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#141414]/90 px-2.5 py-1 text-xs font-bold text-[#DEE355]">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {coach.rating.toFixed(1)}
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {coach.sports.map((sid) => (
                      <span
                        key={sid}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: SPORT_META[sid].bgSoft,
                          color: SPORT_META[sid].color,
                        }}
                      >
                        {bi(SPORT_META[sid].name)}
                      </span>
                    ))}
                  </div>
                  <h3 className="text-base font-bold text-white">{coach.name}</h3>
                  <p className="text-xs font-semibold text-[#DEE355]">{bi(coach.title)}</p>
                  <p className="text-xs text-[#9CA3AF] line-clamp-2">{bi(coach.bio)}</p>
                </div>
              </div>
              <div className="p-4 pt-2 flex items-center justify-between gap-2 border-t border-white/[0.06]">
                <span className="text-xs font-bold text-white tabular-nums">
                  {formatIDR(coach.hourlyRate)} / hr
                </span>
                <Link
                  href={`/book?sport=${coach.sports[0]}&coach=${coach.id}`}
                  className="btn-primary px-4 text-xs inline-flex items-center justify-center"
                >
                  {t("home.bookACoach")}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bands 7, 9, 10: Quick Start Guides, Level System & Interactive Matcher */}
      <MatcherAndGuides pricing={pricing} />

      {/* Band 11: Open Play, Americano & Leagues */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              {t("home.openPlayTitle")}
            </h2>
            <p className="text-sm text-[#9CA3AF] mt-1 max-w-2xl">{t("home.openPlaySub")}</p>
          </div>
          <Link
            href="/open-play"
            className="btn-outline-light inline-flex items-center justify-center gap-2 px-5 text-xs sm:text-sm shrink-0"
          >
            <span>{t("home.viewAllOpenPlay")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {openPlays.slice(0, 4).map((op) => {
            const sm = SPORT_META[op.sport];
            const spotsLeft = Math.max(0, op.maxPlayers - op.participants.length);
            return (
              <div key={op.id} className="surface-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: sm.bgSoft, color: sm.color }}
                    >
                      {bi(sm.name)} · {op.format}
                    </span>
                    <span className="text-[11px] font-bold text-[#DEE355] tabular-nums">
                      Lvl {op.levelMin} to {op.levelMax}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">{bi(op.title)}</h3>
                  <p className="text-xs text-[#9CA3AF]">
                    {formatDisplayDate(op.date, lang)} · {op.startTime} to {op.endTime}
                  </p>
                  <p className="text-xs text-[#E5E7EB] flex items-center gap-1.5 tabular-nums">
                    <Users className="w-3.5 h-3.5 text-[#22C55E]" />
                    {op.participants.length} / {op.maxPlayers} · {spotsLeft} {t("home.spotsLeft")}
                  </p>
                </div>
                <Link
                  href={`/open-play?join=${op.id}`}
                  className="btn-primary w-full inline-flex items-center justify-center text-xs tabular-nums"
                >
                  {t("home.joinSession")} · {formatIDR(op.pricePerPlayer)} / {lang === "id" ? "pemain" : "player"}
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bands 12, 13, 14, 15 */}
      <EventsAndFaq config={config} />
    </div>
  );
}

