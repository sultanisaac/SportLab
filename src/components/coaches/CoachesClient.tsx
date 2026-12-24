"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, Globe, Star } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import { formatIDR } from "@/lib/currency";
import { Coach, SportId } from "@/lib/types";

export function CoachesClient({ coaches }: { coaches: Coach[] }) {
  const { bi, lang, t } = useLanguage();
  const [filter, setFilter] = useState<SportId | "all">("all");

  const filtered =
    filter === "all" ? coaches : coaches.filter((c) => c.sports.includes(filter));

  return (
    <div className="w-full min-w-0">
      <section className="hero-plum-glow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <h1 className="font-display font-black text-3xl sm:text-5xl text-white">
            {t("home.coachesTitle")}
          </h1>
          <p className="text-sm sm:text-base text-[#E5E7EB] mt-2 max-w-2xl">
            {t("home.coachesSub")}
          </p>

          <div className="flex flex-wrap gap-2 mt-6">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold cursor-pointer ${
                filter === "all"
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
              }`}
            >
              {t("common.all")} ({coaches.length})
            </button>
            {SPORT_LIST.map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setFilter(sid)}
                className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer ${
                  filter === sid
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
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((coach) => (
            <div key={coach.id} className="surface-card overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative h-52">
                  <img
                    src={coach.photo}
                    alt={coach.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#141414]/90 px-3 py-1 text-xs font-bold text-[#DEE355]">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {coach.rating.toFixed(1)} · {coach.sessionsCount}
                  </span>
                </div>
                <div className="p-5 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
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
                  <div>
                    <h2 className="font-bold text-lg text-white">{coach.name}</h2>
                    <p className="text-xs font-semibold text-[#DEE355]">{bi(coach.title)}</p>
                  </div>
                  <p className="text-xs sm:text-sm text-[#E5E7EB] leading-relaxed">
                    {bi(coach.bio)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                    <span className="inline-flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5" />
                      {coach.languages.join(" · ")}
                    </span>
                    {coach.certifications.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1 rounded-full bg-[#1B1B1B] px-2.5 py-0.5 text-[11px]"
                      >
                        <Award className="w-3 h-3 text-[#ED187A]" />
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-5 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] text-[#9CA3AF]">
                    {lang === "id" ? "Tarif Pelatih" : "Coach Rate"}
                  </p>
                  <p className="text-sm font-bold text-white tabular-nums">
                    {formatIDR(coach.hourlyRate)} / hr
                  </p>
                </div>
                <Link
                  href={`/book?sport=${coach.sports[0]}&coach=${coach.id}`}
                  className="btn-primary px-4 inline-flex items-center gap-1.5 text-xs"
                >
                  <span>{lang === "id" ? "Lihat Jadwal" : "See Availability"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

