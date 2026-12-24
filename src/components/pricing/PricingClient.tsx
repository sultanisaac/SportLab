"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Sparkles, Tag, Users } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { FunnelStepper } from "@/components/layout/FunnelStepper";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import { formatIDR } from "@/lib/currency";
import { MembershipTier, PricingConfig, SportId } from "@/lib/types";

type PricingTab = SportId | "coaching" | "memberships" | "rentals";

export function PricingClient({
  pricing,
  initialTab,
}: {
  pricing: PricingConfig;
  initialTab?: string;
}) {
  const { t, bi, lang } = useLanguage();
  const validTabs: PricingTab[] = [
    "padel",
    "tennis",
    "basketball",
    "football",
    "coaching",
    "memberships",
    "rentals",
  ];
  const [tab, setTab] = useState<PricingTab>(
    validTabs.includes(initialTab as PricingTab) ? (initialTab as PricingTab) : "padel"
  );

  const isSportTab = SPORT_LIST.includes(tab as SportId);
  const sportRates = isSportTab
    ? Object.values(pricing.rates).filter((r) => r.sport === tab)
    : [];
  const tierOrder: MembershipTier[] = ["free", "club", "elite", "corporate"];

  return (
    <div className="w-full min-w-0">
      <FunnelStepper activeStep={1} />

      <section className="hero-plum-glow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#3A1A2B] border border-[#DEE355]/40 px-3.5 py-1.5 text-xs font-bold text-[#DEE355] mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t("pricing.earlyBirdBadge")}</span>
          </div>
          <h1 className="font-display font-black text-3xl sm:text-5xl text-white">
            {t("pricing.title")}
          </h1>
          <p className="text-sm sm:text-base text-[#E5E7EB] mt-2 max-w-2xl">
            {t("pricing.subtitle")}
          </p>

          {/* Time Band Legend */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="surface-card px-4 py-3 flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-[#22C55E] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#86EFAC]">{t("pricing.offPeak")}</p>
                <p className="text-xs text-[#9CA3AF]">{t("pricing.offPeakDesc")}</p>
              </div>
            </div>
            <div className="surface-card px-4 py-3 flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-[#FD8122] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#FD8122]">{t("pricing.peak")}</p>
                <p className="text-xs text-[#9CA3AF]">{t("pricing.peakDesc")}</p>
              </div>
            </div>
            <div className="surface-card px-4 py-3 flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-[#ED187A] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#ED187A]">{t("pricing.weekend")}</p>
                <p className="text-xs text-[#9CA3AF]">{t("pricing.weekendDesc")}</p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {SPORT_LIST.map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setTab(sid)}
                className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer ${
                  tab === sid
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
            <button
              type="button"
              onClick={() => setTab("coaching")}
              className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold cursor-pointer ${
                tab === "coaching"
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
              }`}
            >
              {t("pricing.tabCoaching")}
            </button>
            <button
              type="button"
              onClick={() => setTab("memberships")}
              className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold cursor-pointer ${
                tab === "memberships"
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
              }`}
            >
              {t("pricing.tabMemberships")}
            </button>
            <button
              type="button"
              onClick={() => setTab("rentals")}
              className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold cursor-pointer ${
                tab === "rentals"
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
              }`}
            >
              {t("pricing.tabRentals")}
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        {/* Sport Rate Cards */}
        {isSportTab && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {sportRates.map((rate) => {
              const sm = SPORT_META[rate.sport];
              const earlyBirdPrice = Math.round(
                rate.off_peak * (1 - pricing.earlyBirdDiscountPct / 100)
              );
              return (
                <div
                  key={rate.courtType}
                  className="surface-card p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold mb-1.5"
                          style={{ backgroundColor: sm.bgSoft, color: sm.color }}
                        >
                          {rate.courtsLabel}
                        </span>
                        <h2 className="font-bold text-lg text-white">{bi(rate.name)}</h2>
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-2xl bg-[#1B1B1B] p-4 tabular-nums">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[#86EFAC] font-semibold">
                          {t("pricing.offPeak")}
                        </span>
                        <span className="font-bold text-white">
                          {formatIDR(rate.off_peak)} / hr
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[#FD8122] font-semibold">
                          {t("pricing.peak")}
                        </span>
                        <span className="font-bold text-white">
                          {formatIDR(rate.peak)} / hr
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[#ED187A] font-semibold">
                          {t("pricing.weekend")}
                        </span>
                        <span className="font-bold text-white">
                          {formatIDR(rate.weekend)} / hr
                        </span>
                      </div>
                      <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs">
                        <span className="text-[#DEE355] font-semibold">
                          Early Bird (06:00 to 08:00)
                        </span>
                        <span className="font-bold text-[#DEE355]">
                          {formatIDR(earlyBirdPrice)} / hr
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#9CA3AF] tabular-nums">
                      <span className="inline-flex items-center gap-1.5 text-[#E5E7EB]">
                        <Users className="w-3.5 h-3.5 text-[#DEE355]" />
                        {t("pricing.splitEstimate")} (÷ {rate.splitPlayers}):{" "}
                        <strong className="text-white">
                          {formatIDR(Math.round(rate.peak / rate.splitPlayers))}
                        </strong>{" "}
                        {t("pricing.perPlayer")}
                      </span>
                    </div>

                    <p className="text-xs text-[#9CA3AF]">
                      {t("pricing.durations")}: {rate.durations.join(" / ")} {t("pricing.min")}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <Link
                      href={`/book?sport=${rate.sport}&courtType=${rate.courtType}`}
                      className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 px-4 text-xs sm:text-sm"
                    >
                      <span>{t("pricing.bookThisCourt")}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href={`/book?sport=${rate.sport}&courtType=${rate.courtType}&coach=1`}
                      className="btn-outline-light inline-flex items-center justify-center px-4 text-xs"
                    >
                      {t("pricing.addACoach")}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Coaching Tab */}
        {tab === "coaching" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pricing.coachingPrograms.map((prog) => {
              const sm = prog.sport !== "all" ? SPORT_META[prog.sport] : null;
              return (
                <div
                  key={prog.id}
                  className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {sm ? (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={{ backgroundColor: sm.bgSoft, color: sm.color }}
                        >
                          {bi(sm.name)}
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#DEE355]/20 text-[#DEE355] px-2.5 py-0.5 text-[11px] font-bold">
                          {lang === "id" ? "Semua Cabang" : "All Sports"}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          prog.courtIncluded
                            ? "bg-[#22C55E]/15 text-[#86EFAC]"
                            : "bg-[#1B1B1B] text-[#9CA3AF]"
                        }`}
                      >
                        {prog.courtIncluded
                          ? t("pricing.courtIncluded")
                          : t("pricing.courtSeparate")}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-white">{bi(prog.name)}</h3>
                    <p className="text-xs text-[#9CA3AF]">{bi(prog.format)}</p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <div className="text-right tabular-nums">
                      <p className="font-display font-bold text-lg text-[#DEE355]">
                        {formatIDR(prog.price)}
                      </p>
                      <p className="text-[11px] text-[#9CA3AF]">{bi(prog.unitLabel)}</p>
                    </div>
                    <Link
                      href={`/book?sport=${prog.sport === "all" ? "padel" : prog.sport}&coach=1`}
                      className="btn-primary px-4 text-xs inline-flex items-center"
                    >
                      {t("home.bookACoach")} →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Memberships Tab */}
        {tab === "memberships" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {tierOrder.map((slug) => {
              const plan = pricing.memberships[slug];
              const isPop = Boolean(plan.popular);
              return (
                <div
                  key={slug}
                  className={`rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 ${
                    isPop
                      ? "bg-gradient-to-b from-[#4F1031] to-[#1F0814] border-2 border-[#ED187A] magenta-glow"
                      : "surface-card"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-lg text-white">
                        {bi(plan.name)}
                      </h3>
                      {isPop && (
                        <span className="rounded-full bg-[#DEE355] text-[#0B0B0B] px-2.5 py-0.5 text-[11px] font-extrabold">
                          {t("pricing.mostPopular")}
                        </span>
                      )}
                    </div>

                    <div className="tabular-nums">
                      <p className="font-display font-black text-2xl sm:text-3xl text-[#DEE355]">
                        {formatIDR(plan.price)}
                      </p>
                      <p className="text-xs text-[#9CA3AF]">
                        {plan.price === 0
                          ? lang === "id"
                            ? "Selamanya gratis"
                            : "Free forever"
                          : lang === "id"
                          ? "/ bulan"
                          : "/ month"}
                      </p>
                    </div>

                    <ul className="space-y-2">
                      {plan.benefits.map((b, i) => (
                        <li
                          key={i}
                          className="text-xs sm:text-sm text-[#E5E7EB] flex items-start gap-2"
                        >
                          <Check className="w-4 h-4 text-[#DEE355] shrink-0 mt-0.5" />
                          <span>{bi(b)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {slug === "free" ? (
                    <Link
                      href="/player/login?mode=register"
                      className="btn-outline-light w-full inline-flex items-center justify-center text-xs sm:text-sm"
                    >
                      {t("pricing.freeAccount")}
                    </Link>
                  ) : (
                    <Link
                      href={`/checkout?plan=${slug}`}
                      className={`${
                        isPop ? "btn-lime" : "btn-primary"
                      } w-full inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm`}
                    >
                      <span>
                        {plan.requiresInvoice
                          ? t("pricing.joinWithInvoice")
                          : t("pricing.joinWithQris")}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Rentals Tab */}
        {tab === "rentals" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pricing.rentals.map((item) => {
              const sm = item.sport !== "all" ? SPORT_META[item.sport] : null;
              return (
                <div
                  key={item.id}
                  className="surface-card p-4 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                      style={
                        sm
                          ? { backgroundColor: sm.bgSoft, color: sm.color }
                          : { backgroundColor: "rgba(255,255,255,0.08)", color: "#E5E7EB" }
                      }
                    >
                      <Tag className="w-3 h-3" />
                      {sm ? bi(sm.name) : lang === "id" ? "Semua Cabang" : "All Sports"}
                    </span>
                    <h3 className="text-sm font-bold text-white">{bi(item.name)}</h3>
                  </div>
                  <span className="font-display font-bold text-sm text-[#DEE355] tabular-nums shrink-0">
                    {formatIDR(item.price)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

