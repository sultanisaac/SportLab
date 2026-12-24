"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import { formatIDR } from "@/lib/currency";
import { PricingConfig, SportId } from "@/lib/types";

const QUICK_START: Record<
  SportId,
  { title: { id: string; en: string }; body: { id: string; en: string } }[]
> = {
  padel: [
    {
      title: { id: "Format Ganda & Servis Bawah Pinggang", en: "Doubles Only & Underhand Serve" },
      body: {
        id: "Padel dimainkan 4 pemain (2 lawan 2). Servis dilakukan dengan memantulkan bola sekali lalu memukul dari bawah pinggang secara diagonal ke kotak servis lawan.",
        en: "Padel is played 2 vs 2 (4 players). Drop the ball once behind the service line and strike underhand below waist height diagonally into the receiver box.",
      },
    },
    {
      title: { id: "Pantulan Dinding Kaca & Skor", en: "Glass Wall Rebounds & Scoring" },
      body: {
        id: "Setelah memantul sekali di lapangan, bola boleh memantul kaca sebelum dikembalikan. Skor sama seperti tenis (15 / 30 / 40 / Game) dengan opsi Golden Point saat deuce.",
        en: "After bouncing once on your turf, the ball may rebound off the panoramic glass walls before you return it. Scoring matches tennis (15 / 30 / 40 / Game) with optional Golden Point.",
      },
    },
    {
      title: { id: "Sepatu & Sewa Raket", en: "Shoes & Racket Rental" },
      body: {
        id: "Gunakan sepatu olahraga sol tanpa bekas. Raket padel tersedia untuk disewa seharga Rp 50.000 di Pro Shop atau gratis untuk Club dan Elite Member.",
        en: "Wear clean non marking court shoes. Rackets rent for Rp 50.000 at checkout or the Pro Shop, and are complimentary for Club and Elite Members.",
      },
    },
  ],
  tennis: [
    {
      title: { id: "Tunggal atau Ganda & Sistem Tie Break", en: "Singles or Doubles & Tie Break" },
      body: {
        id: "Lapangan T1 sampai T3 mendukung permainan tunggal (2 pemain) maupun ganda (4 pemain). Skor menggunakan 15 / 30 / 40 / Game dan tie break 7 poin pada kedudukan 6 sama.",
        en: "Courts T1 to T3 support both singles (2 players) and doubles (4 players). Standard scoring uses 15 / 30 / 40 / Game with a 7 point tie break at 6 all.",
      },
    },
    {
      title: { id: "Etika Lapangan & Bola", en: "Court Etiquette & Balls" },
      body: {
        id: "Selalu tunggu poin selesai sebelum berjalan melewati belakang lapangan lain. Bola tenis tabung isi 4 tersedia di Pro Shop seharga Rp 110.000.",
        en: "Wait until a rally ends before walking behind an adjacent court. Fresh tubes of 4 championship balls are available at checkout for Rp 110.000.",
      },
    },
  ],
  basketball: [
    {
      title: { id: "Full Court 5v5 vs Half Court 3x3", en: "Full Court 5v5 vs Half Court 3x3" },
      body: {
        id: "Sewa B1 Full Court untuk pertandingan 5v5 lengkap dengan shot clock 24 detik, atau pilih Half Court A / B maupun Outdoor B2 untuk 3x3 cepat (21 poin atau 10 menit FIBA).",
        en: "Book B1 Full Court for 5v5 runs with our 24s shot clock, or pick Half Court A / B or Outdoor B2 for fast FIBA 3x3 games (21 points or 10 minutes).",
      },
    },
    {
      title: { id: "Aturan Sepatu Kayu Maple", en: "Maple Hardwood Shoe Rule" },
      body: {
        id: "Khusus lapangan indoor kayu maple B1, wajib mengganti ke sepatu basket dalam ruangan yang bersih dengan sol tanpa bekas sebelum masuk lapangan.",
        en: "On Indoor FIBA maple hardwood court B1, players must change into clean non marking indoor basketball shoes before stepping onto the floor.",
      },
    },
  ],
  football: [
    {
      title: { id: "Mini Soccer 7v7 vs Futsal 5v5", en: "Mini Soccer 7v7 vs Futsal 5v5" },
      body: {
        id: "Mini Soccer 7v7 (14 pemain, pergantian bebas, umumnya 2 x 25 menit) digelar di Pitch F1 berumput sintetis FIFA. Futsal 5v5 menggunakan bola pantulan rendah, tanpa tekel meluncur, dan kick in.",
        en: "Mini Soccer 7v7 (14 players, rolling subs, typically 2 x 25 minutes) runs on FIFA turf Pitch F1. Futsal 5v5 uses a low bounce ball, no slide tackles, and kick ins.",
      },
    },
    {
      title: { id: "Aturan Sepatu Turf (TF) & Sol Rata", en: "Turf Shoes (TF) & Indoor Flats" },
      body: {
        id: "Di Mini Soccer F1 hanya diperbolehkan sepatu turf (TF) dan dilarang keras pul besi. Di Futsal Indoor F2 dan F3 wajib sepatu futsal sol karet rata tanpa bekas.",
        en: "Mini Soccer Pitch F1 allows turf shoes (TF) only with strictly no metal studs. Indoor Futsal courts F2 and F3 require flat non marking gum soles.",
      },
    },
  ],
};

const LEVEL_BANDS = [
  { num: "1.0", name: { id: "Pemula", en: "Beginner" }, desc: { id: "Baru mengenal aturan dasar, grip, dan reli pelan.", en: "Learning basic rules, grip fundamentals, and steady rallies." }, color: "#9CA3AF" },
  { num: "2.5", name: { id: "Berkembang", en: "Improver" }, desc: { id: "Mampu menjaga reli konsisten dan mulai memakai taktik posisi.", en: "Sustains rallies cleanly and starts using court positioning." }, color: "#0EABC6" },
  { num: "3.5", name: { id: "Menengah", en: "Intermediate" }, desc: { id: "Kontrol arah bola baik, nyaman di net, siap Open Play Americano.", en: "Directional control, comfortable at the net, ready for Americano." }, color: "#22C55E" },
  { num: "4.5", name: { id: "Mahir", en: "Advanced" }, desc: { id: "Tempo tinggi, variasi spin, smash terarah, dan rotasi solid.", en: "High tempo play, spin variety, decisive volleys, and sharp rotation." }, color: "#DEE355" },
  { num: "5.5", name: { id: "Kompetitif", en: "Competitive" }, desc: { id: "Pemain liga rutin dengan eksekusi taktis di bawah tekanan.", en: "Regular league competitor executing tactics under match pressure." }, color: "#FD8122" },
  { num: "7.0", name: { id: "Pro", en: "Pro" }, desc: { id: "Atlet turnamen nasional / profesional dan pelatih kepala.", en: "National tournament athlete, pro circuit player, or head coach." }, color: "#ED187A" },
];

type GroupSize = "solo" | "2" | "4" | "6_10" | "10_plus";
type GoalType = "basics" | "technique" | "casual" | "competitive" | "team_event";

export function MatcherAndGuides({ pricing }: { pricing: PricingConfig }) {
  const { t, bi, lang } = useLanguage();
  const [guideSport, setGuideSport] = useState<SportId>("padel");
  const [openGuideIdx, setOpenGuideIdx] = useState<number>(0);

  // Matcher state
  const [mSport, setMSport] = useState<SportId>("padel");
  const [mGroup, setMGroup] = useState<GroupSize>("4");
  const [mGoal, setMGoal] = useState<GoalType>("casual");

  const recommendation = useMemo(() => {
    const useCoach = mGoal === "basics" || mGoal === "technique";
    const useOpenPlay = mGroup === "solo" && (mGoal === "casual" || mGoal === "competitive");

    let courtType: keyof PricingConfig["rates"] = "padel_indoor";
    let duration = 90;
    let coachFee = 0;

    if (mSport === "padel") {
      courtType = mGoal === "competitive" ? "padel_indoor" : "padel_indoor";
      duration = mGoal === "casual" || mGoal === "competitive" ? 90 : 60;
      coachFee = useCoach ? 450_000 : 0;
    } else if (mSport === "tennis") {
      courtType = mGoal === "competitive" ? "tennis_covered" : "tennis_outdoor";
      duration = 60;
      coachFee = useCoach ? 400_000 : 0;
    } else if (mSport === "basketball") {
      courtType =
        mGroup === "10_plus" || mGoal === "team_event"
          ? "basketball_full"
          : mGroup === "6_10"
          ? "basketball_half"
          : "basketball_3x3";
      duration = mGroup === "10_plus" ? 120 : 60;
      coachFee = useCoach ? 350_000 : 0;
    } else {
      courtType =
        mGroup === "10_plus" || mGoal === "team_event"
          ? "football_minisoccer"
          : "football_futsal";
      duration = courtType === "football_minisoccer" ? 90 : 60;
      coachFee = useCoach ? 400_000 : 0;
    }

    const rate = pricing.rates[courtType];
    const courtEstimate = Math.round((rate.peak * duration) / 60);
    const totalEstimate = useOpenPlay ? 125_000 : courtEstimate + Math.round((coachFee * duration) / 60);

    return {
      useOpenPlay,
      useCoach,
      courtType,
      rateName: rate.name,
      duration,
      totalEstimate,
      bookHref: useOpenPlay
        ? `/open-play?sport=${mSport}`
        : `/book?sport=${mSport}&courtType=${courtType}&duration=${duration}${useCoach ? "&coach=1" : ""}`,
      pricingHref: `/pricing?tab=${mSport}`,
    };
  }, [mSport, mGroup, mGoal, pricing]);

  return (
    <>
      {/* Band 7: Quick Start Guides */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="mb-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {t("home.quickStartTitle")}
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">{t("home.quickStartSub")}</p>
        </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {SPORT_LIST.map((sid) => {
            const active = guideSport === sid;
            return (
              <button
                key={sid}
                type="button"
                onClick={() => {
                  setGuideSport(sid);
                  setOpenGuideIdx(0);
                }}
                className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  active ? "bg-white text-[#0B0B0B]" : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: SPORT_META[sid].color }}
                />
                {bi(SPORT_META[sid].name)}
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {QUICK_START[guideSport].map((item, idx) => {
            const isOpen = openGuideIdx === idx;
            return (
              <div key={idx} className="surface-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenGuideIdx(isOpen ? -1 : idx)}
                  className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left min-h-[56px] cursor-pointer"
                >
                  <span className="font-bold text-sm sm:text-base text-white">
                    {bi(item.title)}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#9CA3AF] shrink-0 transition-transform ${
                      isOpen ? "rotate-180 text-[#ED187A]" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm text-[#E5E7EB] leading-relaxed border-t border-white/[0.06] pt-3">
                    {bi(item.body)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Band 9: Player Level System (1.0 to 7.0) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="mb-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {t("home.levelsTitle")}
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">{t("home.levelsSub")}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {LEVEL_BANDS.map((band) => (
            <div key={band.num} className="surface-card p-5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span
                  className="font-display font-extrabold text-2xl tabular-nums"
                  style={{ color: band.color }}
                >
                  {band.num}
                </span>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold"
                  style={{
                    backgroundColor: `${band.color}22`,
                    color: band.color,
                  }}
                >
                  {bi(band.name)}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#E5E7EB] leading-relaxed">
                {bi(band.desc)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Band 10: Interactive "Find Your Court & Coach" Matcher */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="bg-[#141414] border border-white/10 rounded-3xl p-5 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#DEE355] mb-2">
            <Sparkles className="w-4 h-4" />
            <span>{lang === "id" ? "Rekomendasi Instan" : "Instant Session Matcher"}</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {t("home.matcherTitle")}
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1 mb-6">{t("home.matcherSub")}</p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              {/* Q1 */}
              <div>
                <p className="text-sm font-bold text-white mb-2.5">{t("home.matcherQ1")}</p>
                <div className="flex flex-wrap gap-2">
                  {SPORT_LIST.map((sid) => (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setMSport(sid)}
                      className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer ${
                        mSport === sid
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

              {/* Q2 */}
              <div>
                <p className="text-sm font-bold text-white mb-2.5">{t("home.matcherQ2")}</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "solo", label: lang === "id" ? "Sendiri (Solo)" : "Solo" },
                      { id: "2", label: "2" },
                      { id: "4", label: "4" },
                      { id: "6_10", label: "6 to 10" },
                      { id: "10_plus", label: "10+" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMGroup(opt.id)}
                      className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold cursor-pointer ${
                        mGroup === opt.id
                          ? "bg-[#ED187A] text-white"
                          : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q3 */}
              <div>
                <p className="text-sm font-bold text-white mb-2.5">{t("home.matcherQ3")}</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "basics", label: lang === "id" ? "Belajar dasar" : "Learn the basics" },
                      { id: "technique", label: lang === "id" ? "Tingkatkan teknik" : "Improve technique" },
                      { id: "casual", label: lang === "id" ? "Main santai bersama teman" : "Casual game with friends" },
                      { id: "competitive", label: lang === "id" ? "Pertandingan kompetitif" : "Competitive match" },
                      { id: "team_event", label: lang === "id" ? "Acara tim / kantor" : "Team / office event" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMGoal(opt.id)}
                      className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold cursor-pointer ${
                        mGoal === opt.id
                          ? "bg-[#DEE355] text-[#0B0B0B]"
                          : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Output Card */}
            <div className="lg:col-span-5 rounded-2xl p-5 sm:p-6 bg-gradient-to-br from-[#3D0C24] to-[#1F0814] border border-[#ED187A]/40 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#DEE355]">
                {t("home.matcherResultTitle")}
              </p>
              <div>
                <h3 className="font-display font-bold text-xl text-white">
                  {recommendation.useOpenPlay
                    ? lang === "id"
                      ? `Open Play ${bi(SPORT_META[mSport].name)}`
                      : `${bi(SPORT_META[mSport].name)} Open Play`
                    : bi(recommendation.rateName)}
                </h3>
                <p className="text-xs sm:text-sm text-[#E5E7EB] mt-1">
                  {recommendation.useOpenPlay
                    ? lang === "id"
                      ? "Cocok untuk bermain sendiri, dipasangkan sesuai level"
                      : "Ideal for solo players, matched by player level"
                    : `${recommendation.duration} ${lang === "id" ? "menit" : "min"}${
                        recommendation.useCoach
                          ? lang === "id"
                            ? " · Termasuk Pelatih Bersertifikat"
                            : " · Includes Certified Coach"
                          : ""
                      }`}
                </p>
              </div>

              <div className="pt-2 border-t border-white/10">
                <p className="text-xs text-[#E5E7EB]">{t("home.matcherEstPrice")}</p>
                <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#DEE355] tabular-nums mt-0.5">
                  {formatIDR(recommendation.totalEstimate)}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <Link
                  href={recommendation.bookHref}
                  className="btn-lime flex-1 inline-flex items-center justify-center gap-2 px-4 text-xs sm:text-sm"
                >
                  <span>{t("home.matcherCta")}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={recommendation.pricingHref}
                  className="btn-outline-light inline-flex items-center justify-center px-4 text-xs sm:text-sm"
                >
                  {t("home.matcherPricingCta")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

