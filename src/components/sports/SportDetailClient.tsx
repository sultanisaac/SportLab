"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, Radio, Shield, Star } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { SPORT_META } from "@/lib/sports";
import { formatIDR } from "@/lib/currency";
import { Coach, Court, FaqItem, PricingConfig, SportId } from "@/lib/types";

export function SportDetailClient({
  sport,
  courts,
  coaches,
  pricing,
  faqs,
  openSlots,
}: {
  sport: SportId;
  courts: Court[];
  coaches: Coach[];
  pricing: PricingConfig;
  faqs: FaqItem[];
  openSlots: {
    courtId: string;
    courtCode: string;
    date: string;
    startTime: string;
    hourlyRate: number;
  }[];
}) {
  const { bi, lang, t } = useLanguage();
  const sm = SPORT_META[sport];
  const sportRates = Object.values(pricing.rates).filter((r) => r.sport === sport);

  return (
    <div className="w-full min-w-0">
      {/* Hero */}
      <section className="hero-plum-glow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span
                className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold"
                style={{ backgroundColor: sm.color, color: sm.textOnColor }}
              >
                {bi(sm.shortTag)}
              </span>
              <h1 className="font-display font-black text-3xl sm:text-5xl text-white">
                SportLab {bi(sm.name)}
              </h1>
              <p className="text-sm sm:text-base text-[#E5E7EB] leading-relaxed max-w-2xl">
                {bi(sm.description)}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href={`/book?sport=${sport}`}
                  className="btn-primary px-6 inline-flex items-center gap-2 text-sm"
                >
                  <span>
                    {t("home.bookNow")} {bi(sm.name)}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={`/book?sport=${sport}&coach=1`}
                  className="btn-outline-light px-5 inline-flex items-center gap-2 text-sm"
                >
                  {t("home.bookACoach")}
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden border border-white/10">
                <img
                  src={sm.image}
                  alt={bi(sm.name)}
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-12">
        {/* Live Open Slots */}
        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#DEE355] animate-pulse" />
              {lang === "id" ? `Slot Kosong Terdekat · ${bi(sm.name)}` : `Next Open Slots · ${bi(sm.name)}`}
            </h2>
            <Link href={`/book?sport=${sport}`} className="text-xs font-bold text-[#ED187A]">
              {lang === "id" ? "Lihat semua jadwal →" : "View full schedule →"}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {openSlots.map((s) => (
              <Link
                key={`${s.courtId}-${s.date}-${s.startTime}`}
                href={`/book?sport=${sport}&courtId=${s.courtId}&date=${s.date}&time=${s.startTime}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#1B1B1B] hover:bg-[#272727] border border-[#DEE355]/35 px-4 min-h-[44px] text-xs font-bold text-white tabular-nums"
              >
                <span className="w-2 h-2 rounded-full bg-[#DEE355]" />
                <span>
                  {s.startTime} · {s.courtCode}
                </span>
                <span className="text-[#DEE355]">{formatIDR(s.hourlyRate)}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Courts List */}
        <section>
          <h2 className="font-display font-bold text-2xl text-white mb-4">
            {lang === "id" ? "Daftar Lapangan & Spesifikasi" : "Courts & Technical Specs"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courts.map((c) => (
              <div key={c.id} className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-base text-white">{bi(c.name)}</h3>
                  <span className="rounded-full bg-[#1B1B1B] px-2.5 py-1 text-xs font-bold text-[#DEE355]">
                    {c.dimensions}
                  </span>
                </div>
                <p className="text-xs text-[#9CA3AF]">{bi(c.surface)}</p>
                <ul className="space-y-1.5">
                  {c.specs.map((sp, i) => (
                    <li key={i} className="text-xs text-[#E5E7EB] flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: sm.color }} />
                      <span>{bi(sp)}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/book?sport=${sport}&courtId=${c.id}`}
                  className="btn-ghost-dark w-full inline-flex items-center justify-center text-xs mt-2"
                >
                  {lang === "id" ? `Pesan ${c.code} →` : `Book ${c.code} →`}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Rate Table */}
        <section>
          <h2 className="font-display font-bold text-2xl text-white mb-4">
            {lang === "id" ? "Tabel Tarif per Jam (IDR)" : "Hourly Rate Table (IDR)"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sportRates.map((rate) => (
              <div key={rate.courtType} className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white">{bi(rate.name)}</h3>
                  <span className="text-xs text-[#9CA3AF]">{rate.courtsLabel}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#1B1B1B] p-3">
                    <p className="text-[11px] text-[#86EFAC]">{t("pricing.offPeak")}</p>
                    <p className="text-sm font-bold text-white tabular-nums mt-1">
                      {formatIDR(rate.off_peak)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#1B1B1B] p-3">
                    <p className="text-[11px] text-[#FD8122]">{t("pricing.peak")}</p>
                    <p className="text-sm font-bold text-white tabular-nums mt-1">
                      {formatIDR(rate.peak)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#1B1B1B] p-3">
                    <p className="text-[11px] text-[#ED187A]">{t("pricing.weekend")}</p>
                    <p className="text-sm font-bold text-white tabular-nums mt-1">
                      {formatIDR(rate.weekend)}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#DEE355] tabular-nums">
                  {t("pricing.splitEstimate")} (÷ {rate.splitPlayers}):{" "}
                  {formatIDR(Math.round(rate.peak / rate.splitPlayers))} {t("pricing.perPlayer")} (Peak)
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Coaches for this sport */}
        {coaches.length > 0 && (
          <section>
            <h2 className="font-display font-bold text-2xl text-white mb-4">
              {lang === "id" ? `Pelatih ${bi(sm.name)}` : `${bi(sm.name)} Coaches`}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {coaches.map((coach) => (
                <div key={coach.id} className="surface-card p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-white">{coach.name}</h3>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#DEE355]">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {coach.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#ED187A]">{bi(coach.title)}</p>
                    <p className="text-xs text-[#E5E7EB] leading-relaxed">{bi(coach.bio)}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {coach.certifications.map((cert) => (
                        <span
                          key={cert}
                          className="rounded-full bg-[#1B1B1B] px-2.5 py-0.5 text-[11px] text-[#9CA3AF]"
                        >
                          {cert}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                    <span className="text-sm font-bold text-white tabular-nums">
                      {formatIDR(coach.hourlyRate)} / hr
                    </span>
                    <Link
                      href={`/book?sport=${sport}&coach=${coach.id}`}
                      className="btn-primary px-4 text-xs inline-flex items-center"
                    >
                      {t("home.bookACoach")} →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Sport FAQ */}
        <section>
          <h2 className="font-display font-bold text-2xl text-white mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#ED187A]" />
            FAQ
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {faqs.map((f) => (
              <div key={f.id} className="surface-card p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-white">{bi(f.question)}</h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">{bi(f.answer)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

