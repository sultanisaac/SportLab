"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, Users, Trophy } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import { formatIDR } from "@/lib/currency";
import { formatDisplayDate } from "@/lib/time";
import { OpenPlaySession, SportId } from "@/lib/types";

export function OpenPlayClient({
  sessions,
  initialSport,
}: {
  sessions: OpenPlaySession[];
  initialSport?: string;
}) {
  const router = useRouter();
  const { bi, lang, t } = useLanguage();
  const [filter, setFilter] = useState<SportId | "all">(
    SPORT_LIST.includes(initialSport as SportId) ? (initialSport as SportId) : "all"
  );
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const filtered =
    filter === "all" ? sessions : sessions.filter((s) => s.sport === filter);

  const handleJoin = async (sessionId: string) => {
    setJoiningId(sessionId);
    setError("");
    try {
      const res = await fetch(`/api/open-play/${sessionId}/join`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to join session");
      } else {
        router.push(`/checkout?holdId=${data.holdId}`);
      }
    } catch {
      setError("Network error");
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="w-full min-w-0">
      <section className="hero-plum-glow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3.5 py-1.5 text-xs font-bold text-[#DEE355] mb-3">
            <Trophy className="w-3.5 h-3.5" />
            <span>Americano · Mexicano · Social Mixers · Leagues</span>
          </div>
          <h1 className="font-display font-black text-3xl sm:text-5xl text-white">
            {t("home.openPlayTitle")}
          </h1>
          <p className="text-sm sm:text-base text-[#E5E7EB] mt-2 max-w-2xl">
            {t("home.openPlaySub")}
          </p>

          <div className="flex flex-wrap gap-2 mt-6">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold cursor-pointer ${
                filter === "all"
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#1B1B1B] text-[#E5E7EB]"
              }`}
            >
              {t("common.all")}
            </button>
            {SPORT_LIST.map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setFilter(sid)}
                className={`rounded-full px-4 min-h-[44px] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer ${
                  filter === sid
                    ? "bg-white text-[#0B0B0B]"
                    : "bg-[#1B1B1B] text-[#E5E7EB]"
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

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-5">
        {error && (
          <div className="rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5] text-sm px-4 py-3">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((op) => {
            const sm = SPORT_META[op.sport];
            const spotsLeft = Math.max(0, op.maxPlayers - op.participants.length);
            const pct = Math.min(100, Math.round((op.participants.length / op.maxPlayers) * 100));
            return (
              <div key={op.id} className="surface-card p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-xs font-bold"
                      style={{ backgroundColor: sm.bgSoft, color: sm.color }}
                    >
                      {bi(sm.name)} · {op.format}
                    </span>
                    <span className="rounded-full bg-[#1B1B1B] px-3 py-1 text-xs font-bold text-[#DEE355] tabular-nums">
                      Level {op.levelMin} to {op.levelMax}
                    </span>
                  </div>

                  <h2 className="font-bold text-xl text-white">{bi(op.title)}</h2>
                  <p className="text-xs sm:text-sm text-[#E5E7EB] leading-relaxed">
                    {bi(op.description)}
                  </p>

                  <div className="flex flex-wrap gap-4 text-xs text-[#9CA3AF]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#ED187A]" />
                      {formatDisplayDate(op.date, lang)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#DEE355]" />
                      {op.startTime} to {op.endTime} · {bi(op.courtName)}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#E5E7EB] font-semibold inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-[#22C55E]" />
                        {op.participants.length} / {op.maxPlayers} {lang === "id" ? "pemain" : "players"}
                      </span>
                      <span className="text-[#DEE355] font-bold">
                        {spotsLeft} {t("home.spotsLeft")}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#1B1B1B] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: sm.color }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {op.participants.map((p) => (
                        <span
                          key={p.playerId}
                          className="rounded-full bg-[#1B1B1B] px-2.5 py-0.5 text-[11px] text-[#9CA3AF]"
                        >
                          {p.name} ({p.level})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {lang === "id" ? "Biaya per Pemain" : "Per Player Fee"}
                    </p>
                    <p className="font-display font-bold text-lg text-[#DEE355] tabular-nums">
                      {formatIDR(op.pricePerPlayer)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={spotsLeft === 0 || joiningId === op.id}
                    onClick={() => handleJoin(op.id)}
                    className="btn-primary px-6 text-xs sm:text-sm cursor-pointer disabled:opacity-40"
                  >
                    {joiningId === op.id
                      ? t("common.loading")
                      : spotsLeft === 0
                      ? lang === "id"
                        ? "Penuh"
                        : "Full"
                      : `${t("home.joinSession")} via QRIS →`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

