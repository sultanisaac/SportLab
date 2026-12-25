"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Clock, Sparkles, Timer } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import { SiteConfig, SportId } from "@/lib/types";
import { getJakartaDateStr } from "@/lib/time";

interface NetworkInformationLike extends EventTarget {
  saveData?: boolean;
  effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  downlink?: number;
  rtt?: number;
}

const HERO_MEDIA: Record<SportId, { image: string; video: string }> = {
  padel: {
    image: "/Homepage/sport-padel.jpg",
    video: "/Homepage/Padel_player_executing_overhead_hero_section.mp4",
  },
  tennis: {
    image: "/Homepage/sport-tennis.jpg",
    video: "/Homepage/Tennis_player_serving_hero_section.mp4",
  },
  basketball: {
    image: "/Homepage/sport-basketball.jpg",
    video: "/Homepage/Basketball_player_makes_layup_hero_section.mp4",
  },
  football: {
    image: "/Homepage/sport-football.jpg",
    video: "/Homepage/Soccer_player_dribbling_hero_section.mp4",
  },
};

function evaluateConnectionQuality(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
  if (!conn) return true;
  if (conn.saveData) return false;
  if (
    conn.effectiveType &&
    (conn.effectiveType === "slow-2g" ||
      conn.effectiveType === "2g" ||
      conn.effectiveType === "3g")
  ) {
    return false;
  }
  if (typeof conn.downlink === "number" && conn.downlink > 0 && conn.downlink < 1.0) {
    return false;
  }
  if (typeof conn.rtt === "number" && conn.rtt > 600) {
    return false;
  }
  return true;
}

export function HeroAndQuickBook({ config }: { config: SiteConfig }) {
  const router = useRouter();
  const { t, bi, lang } = useLanguage();

  const [sport, setSport] = useState<SportId>("padel");
  const [date, setDate] = useState<string>(() => getJakartaDateStr(1));
  const [time, setTime] = useState<string>("19:00");
  const [duration, setDuration] = useState<number>(90);

  const [goodConnection, setGoodConnection] = useState<boolean>(false);
  const [videoReady, setVideoReady] = useState<boolean>(false);
  const [videoFailed, setVideoFailed] = useState<boolean>(false);

  // Detect connection quality on mount and adapt live if network changes
  useEffect(() => {
    const update = () => setGoodConnection(evaluateConnectionQuality());
    update();

    const nav = navigator as Navigator & {
      connection?: NetworkInformationLike;
      mozConnection?: NetworkInformationLike;
      webkitConnection?: NetworkInformationLike;
    };
    const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
    conn?.addEventListener?.("change", update);
    return () => {
      conn?.removeEventListener?.("change", update);
    };
  }, []);

  // Reset video load state on sport switch + 4s slow-buffer timeout safeguard
  useEffect(() => {
    setVideoReady(false);
    setVideoFailed(false);
  }, [sport, goodConnection]);

  useEffect(() => {
    if (!goodConnection || videoReady || videoFailed) return;
    const timeout = window.setTimeout(() => {
      setVideoFailed(true);
    }, 4000);
    return () => window.clearTimeout(timeout);
  }, [goodConnection, videoReady, videoFailed, sport]);

  const activeMedia = HERO_MEDIA[sport];
  const activeSportMeta = SPORT_META[sport];

  const timeOptions = [
    "06:00", "07:00", "08:00", "09:00", "10:00", "11:00",
    "12:00", "13:00", "14:00", "15:00", "16:00", "17:00",
    "18:00", "19:00", "20:00", "21:00", "22:00",
  ];

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/book?sport=${sport}&date=${date}&time=${time}&duration=${duration}`);
  };

  const dockItems = [
    { num: "01", label: t("funnel.dock1"), href: "/pricing", accent: "#ED187A" },
    { num: "02", label: t("funnel.dock2"), href: "/book", accent: "#DEE355" },
    { num: "03", label: t("funnel.dock3"), href: "/checkout", accent: "#FD8122" },
    { num: "04", label: t("funnel.dock4"), href: "/player/login", accent: "#22C55E" },
  ];

  return (
    <>
      {/* Band 1: CMS Editable Announcement Bar */}
      <Link
        href="/book?sport=padel&time=07:00"
        className="block w-full bg-[#ED187A] hover:bg-[#E91E8C] transition-colors text-white text-center px-4 py-2.5 text-xs sm:text-sm font-bold"
      >
        {bi(config.announcement)}
      </Link>

      {/* Band 2: Hero with Plum Glow */}
      <section className="relative hero-plum-glow overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[640px] h-[340px] rounded-full blur-3xl opacity-45"
          style={{
            background: "radial-gradient(circle, rgba(237,24,122,0.45) 0%, transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-8 sm:pt-12 pb-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5 min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3.5 py-1.5 text-[11px] sm:text-xs font-bold tracking-wider text-[#DEE355]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{bi(config.heroEyebrow)}</span>
              </div>

              <h1 className="font-display font-black text-[32px] sm:text-[46px] lg:text-[54px] leading-[1.08] tracking-tight text-white">
                {bi(config.heroTitle)}
              </h1>

              <p className="text-sm sm:text-base text-[#E5E7EB] leading-relaxed max-w-2xl">
                {bi(config.heroSubtitle)}
              </p>

              {/* Quick Booking Widget */}
              <form
                onSubmit={handleQuickSearch}
                className="bg-[#141414] border border-white/10 rounded-3xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap gap-2">
                  {SPORT_LIST.map((sid) => {
                    const sm = SPORT_META[sid];
                    const active = sport === sid;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => {
                          setSport(sid);
                          if (sid === "tennis" || sid === "basketball") setDuration(60);
                        }}
                        className={`inline-flex items-center gap-2 rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold transition-all cursor-pointer ${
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block min-w-0">
                    <span className="text-[11px] uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1.5 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-[#ED187A]" />
                      {t("home.dateLabel")}
                    </span>
                    <input
                      type="date"
                      value={date}
                      min={getJakartaDateStr(0)}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white focus:outline-none focus:border-[#ED187A]"
                    />
                  </label>

                  <label className="block min-w-0">
                    <span className="text-[11px] uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1.5 mb-1">
                      <Clock className="w-3.5 h-3.5 text-[#DEE355]" />
                      {t("home.timeLabel")}
                    </span>
                    <select
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white focus:outline-none focus:border-[#ED187A] tabular-nums"
                    >
                      {timeOptions.map((tm) => (
                        <option key={tm} value={tm}>
                          {tm} WIB
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block min-w-0">
                    <span className="text-[11px] uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1.5 mb-1">
                      <Timer className="w-3.5 h-3.5 text-[#FD8122]" />
                      {t("home.durationLabel")}
                    </span>
                    <select
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white focus:outline-none focus:border-[#ED187A] tabular-nums"
                    >
                      <option value={60}>60 {lang === "id" ? "menit" : "min"}</option>
                      {(sport === "padel" || sport === "football") && (
                        <option value={90}>90 {lang === "id" ? "menit" : "min"}</option>
                      )}
                      <option value={120}>120 {lang === "id" ? "menit" : "min"}</option>
                    </select>
                  </label>
                </div>

                <button
                  type="submit"
                  className="btn-primary w-full flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer"
                >
                  <span>{t("home.checkAvailability")}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Dynamic Adaptive Hero Media (Video on good connection, Image fallback on slow connection) */}
            <div className="lg:col-span-5 min-w-0">
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#141414] aspect-[16/10] lg:aspect-[4/4.3]">
                {/* Always-ready crisp still image layer underneath (zero black flash) */}
                <img
                  key={activeMedia.image}
                  src={activeMedia.image}
                  alt={`SportLab ${bi(activeSportMeta.name)}`}
                  className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
                />

                {/* Adaptive looping video layer on good connection */}
                {goodConnection && !videoFailed && (
                  <video
                    key={activeMedia.video}
                    src={activeMedia.video}
                    poster={activeMedia.image}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    onCanPlay={() => setVideoReady(true)}
                    onPlaying={() => setVideoReady(true)}
                    onError={() => setVideoFailed(true)}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                      videoReady ? "opacity-100" : "opacity-0"
                    }`}
                  />
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/85 via-transparent to-transparent" />

                {/* Active Sport Tag Pill */}
                <span
                  className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow-lg"
                  style={{
                    backgroundColor: activeSportMeta.color,
                    color: activeSportMeta.textOnColor,
                  }}
                >
                  {bi(activeSportMeta.name)}
                </span>

                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 bg-[#141414]/90 backdrop-blur-md border border-white/10 rounded-2xl p-3">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-[#DEE355] font-bold">
                      {lang === "id" ? "Pembayaran Instan" : "Instant Confirmation"}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-white truncate">
                      Xendit Direct QRIS · GoPay · OVO · BCA · Mandiri
                    </p>
                  </div>
                  <span className="shrink-0 w-3 h-3 rounded-full bg-[#22C55E] animate-pulse" />
                </div>
              </div>
            </div>
          </div>

          {/* Stat Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { val: t("home.statCourts"), sub: t("home.statCourtsSub") },
              { val: t("home.statSports"), sub: t("home.statSportsSub") },
              { val: t("home.statHours"), sub: t("home.statHoursSub") },
              { val: t("home.statCoaches"), sub: t("home.statCoachesSub") },
            ].map((st) => (
              <div
                key={st.val}
                className="surface-card p-4 sm:p-5 flex flex-col justify-between"
              >
                <p className="font-display font-extrabold text-xl sm:text-2xl text-[#DEE355] tabular-nums">
                  {st.val}
                </p>
                <p className="text-xs text-[#9CA3AF] mt-1">{st.sub}</p>
              </div>
            ))}
          </div>

          {/* 4 Stage Flow Dock */}
          <div className="mt-6 bg-[#141414] border border-white/10 rounded-3xl p-3 sm:p-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {dockItems.map((item) => (
                <Link
                  key={item.num}
                  href={item.href}
                  className="group flex items-center justify-between gap-2 rounded-2xl bg-[#1B1B1B] hover:bg-[#272727] border border-white/[0.06] px-3.5 py-3 transition-colors min-h-[54px]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.accent }}
                    />
                    <span className="text-xs sm:text-sm font-bold text-white truncate">
                      {item.label}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-white shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
