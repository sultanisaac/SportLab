"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Calendar,
  MapPin,
  MessageCircle,
  QrCode,
  Receipt,
  RefreshCw,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { usePlayerPortal } from "./PlayerPortalContext";
import { formatIDR } from "@/lib/currency";
import { formatDisplayDate, getJakartaDateStr } from "@/lib/time";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import { Booking, MembershipTier, SportId } from "@/lib/types";

function statusPill(status: Booking["status"]) {
  const map: Record<Booking["status"], string> = {
    confirmed: "bg-[#22C55E]/15 text-[#86EFAC]",
    checked_in: "bg-[#0EABC6]/20 text-[#0EABC6]",
    completed: "bg-white/10 text-[#E5E7EB]",
    no_show: "bg-[#EF4444]/15 text-[#FCA5A5]",
    cancelled: "bg-[#EF4444]/15 text-[#FCA5A5]",
    rained_out: "bg-[#0EABC6]/20 text-[#DEE355]",
  };
  return `rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${map[status]}`;
}

export function PlayerDashboardView() {
  const { t, bi, lang } = useLanguage();
  const { data, openQrPass } = usePlayerPortal();

  const today = getJakartaDateStr(0);
  const nextBooking = useMemo(
    () =>
      data.bookings
        .filter((b) => (b.status === "confirmed" || b.status === "checked_in") && b.date >= today)
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))[0] ||
      null,
    [data.bookings, today]
  );

  const currentPlan = data.memberships[data.player.membershipTier];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/player/wallet" className="surface-card hover:bg-[#1B1B1B] transition-colors p-5 space-y-1">
          <p className="text-xs text-[#9CA3AF]">{t("player.walletBalance")}</p>
          <p className="font-display font-black text-2xl text-[#DEE355] tabular-nums">
            {formatIDR(data.wallet.balance)}
          </p>
          {data.wallet.expiringSoonAmount > 0 && (
            <p className="text-[11px] text-[#FD8122] font-bold">
              {formatIDR(data.wallet.expiringSoonAmount)} · {data.wallet.expiringSoonDays}{" "}
              {t("player.daysLeft")}
            </p>
          )}
        </Link>

        <div className="surface-card p-5 space-y-1">
          <p className="text-xs text-[#9CA3AF]">{t("player.tabMembership")}</p>
          <p className="font-display font-bold text-xl text-white">{bi(currentPlan?.name)}</p>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-[#86EFAC]">
              {data.player.membershipRenewsAt
                ? `${lang === "id" ? "Perpanjang" : "Renews"} ${data.player.membershipRenewsAt.slice(0, 10)}`
                : lang === "id"
                ? "Akun Gratis"
                : "Free Tier"}
            </span>
            <Link
              href={`/checkout?plan=${data.player.membershipTier === "free" ? "club" : data.player.membershipTier}`}
              className="text-xs font-bold text-[#ED187A]"
            >
              {data.player.membershipTier === "free"
                ? t("player.upgradeTier")
                : t("player.renewWithQris")}{" "}
              →
            </Link>
          </div>
        </div>

        <div className="surface-card p-5 space-y-1">
          <p className="text-xs text-[#9CA3AF]">
            {t("player.hoursPlayed")} &amp; {t("player.currentStreak")}
          </p>
          <p className="font-display font-black text-2xl text-white tabular-nums">
            {data.activity.totalHoursPlayed}h ·{" "}
            <span className="text-[#ED187A]">{data.activity.streakWeeks}w</span>
          </p>
          <p className="text-[11px] text-[#9CA3AF]">
            {t("player.discountSaved")}: {formatIDR(data.player.membershipDiscountSaved)}
          </p>
        </div>
      </div>

      <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-[#3D0C24] to-[#141414] border border-[#ED187A]/40">
        <p className="text-xs font-bold uppercase tracking-wider text-[#DEE355] mb-3">
          {t("player.nextBooking")}
        </p>
        {nextBooking ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-extrabold text-xl text-white">
                  {bi(nextBooking.courtName)}
                </span>
                <span className="rounded-full bg-[#141414] px-3 py-0.5 text-xs font-bold text-[#DEE355] tabular-nums">
                  {nextBooking.bookingCode}
                </span>
              </div>
              <p className="text-sm text-[#E5E7EB]">
                {formatDisplayDate(nextBooking.date, lang, true)} · {nextBooking.startTime} to{" "}
                {nextBooking.endTime} ({nextBooking.durationMinutes} {t("pricing.min")})
              </p>
              {nextBooking.coachName && (
                <p className="text-xs text-[#DEE355]">Coach: {nextBooking.coachName}</p>
              )}
              <p className="text-xs text-[#9CA3AF] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#ED187A]" />
                SportLab Arena, Jl. Wijaya I, Kebayoran Baru
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openQrPass(nextBooking)}
                className="btn-lime px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                {t("player.showQrPass")}
              </button>
              <a
                href={`/api/bookings/${nextBooking.id}/ics?lang=${lang}`}
                className="btn-outline-light px-4 text-xs inline-flex items-center gap-1.5"
              >
                <Calendar className="w-4 h-4" />
                .ics
              </a>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-[#E5E7EB]">{t("player.noUpcoming")}</p>
            <Link href="/book" className="btn-lime px-5 text-xs inline-flex items-center">
              {t("nav.book")} →
            </Link>
          </div>
        )}
      </div>

      <div className="surface-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base text-white">{t("player.activityTitle")}</h2>
          <div className="flex flex-wrap gap-3 text-[11px]">
            {SPORT_LIST.map((sid) => (
              <span key={sid} className="inline-flex items-center gap-1 text-[#9CA3AF]">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: SPORT_META[sid].color }}
                />
                {bi(SPORT_META[sid].name)}
              </span>
            ))}
          </div>
        </div>
        <div className="w-full h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.activity.weeks}>
              <XAxis dataKey="label" stroke="#9CA3AF" fontSize={11} />
              <YAxis stroke="#9CA3AF" fontSize={11} unit="h" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#141414",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="padel" stackId="a" fill="#ED187A" />
              <Bar dataKey="tennis" stackId="a" fill="#DEE355" />
              <Bar dataKey="basketball" stackId="a" fill="#FD8122" />
              <Bar dataKey="football" stackId="a" fill="#22C55E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="surface-card p-5 space-y-3">
        <h2 className="font-bold text-base text-white">{t("player.quickRebook")}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {data.bookings.slice(0, 3).map((b) => (
            <div
              key={b.id}
              className="rounded-xl bg-[#1B1B1B] border border-white/[0.06] p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div>
                <p className="text-xs font-bold text-white">{bi(b.courtName)}</p>
                <p className="text-[11px] text-[#9CA3AF]">
                  {b.startTime} to {b.endTime} · {b.durationMinutes} min
                </p>
              </div>
              <Link
                href={`/book?sport=${b.sport}&courtId=${b.courtId}&time=${b.startTime}&duration=${b.durationMinutes}`}
                className="btn-ghost-dark text-xs inline-flex items-center justify-center"
              >
                {t("player.bookAgain")} →
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PlayerBookingsView() {
  const { t, bi, lang } = useLanguage();
  const { data, openQrPass, openReschedule, openCancel, openReceipt } = usePlayerPortal();
  const [filter, setFilter] = useState<"upcoming" | "past" | "cancelled">("upcoming");

  const today = getJakartaDateStr(0);
  const upcoming = data.bookings
    .filter((b) => (b.status === "confirmed" || b.status === "checked_in") && b.date >= today)
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  const past = data.bookings.filter(
    (b) =>
      b.status === "completed" ||
      b.status === "no_show" ||
      ((b.status === "confirmed" || b.status === "checked_in") && b.date < today)
  );
  const cancelled = data.bookings.filter(
    (b) => b.status === "cancelled" || b.status === "rained_out"
  );

  const list = filter === "upcoming" ? upcoming : filter === "past" ? past : cancelled;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display font-bold text-2xl text-white">{t("player.tabBookings")}</h1>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "upcoming", label: `${t("player.upcoming")} (${upcoming.length})` },
              { id: "past", label: `${t("player.past")} (${past.length})` },
              { id: "cancelled", label: `${t("player.cancelled")} (${cancelled.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-4 min-h-[42px] text-xs font-bold cursor-pointer ${
                filter === f.id
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#141414] border border-white/10 text-[#E5E7EB]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {list.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm text-[#9CA3AF]">
            {t("player.noUpcoming")}
          </div>
        ) : (
          list.map((b) => {
            const sm = SPORT_META[b.sport];
            const pay = data.payments.find((p) => p.id === b.paymentId);
            const shareUrl = `https://wa.me/?text=${encodeURIComponent(
              `Join my SportLab match! ${bi(b.courtName)} · ${b.date} ${b.startTime} to ${b.endTime} · Code ${b.bookingCode}`
            )}`;
            return (
              <div key={b.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{ backgroundColor: sm.bgSoft, color: sm.color }}
                      >
                        {bi(sm.name)}
                      </span>
                      <span className={statusPill(b.status)}>{b.status.replace("_", " ")}</span>
                      <span className="text-xs font-bold text-[#DEE355] tabular-nums">
                        {b.bookingCode}
                      </span>
                    </div>
                    <h2 className="font-bold text-base text-white">{bi(b.courtName)}</h2>
                    <p className="text-xs text-[#E5E7EB]">
                      {formatDisplayDate(b.date, lang, true)} · {b.startTime} to {b.endTime} (
                      {b.durationMinutes} {t("pricing.min")})
                    </p>
                    {b.coachName && (
                      <p className="text-xs text-[#DEE355]">Coach: {b.coachName}</p>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-display font-bold text-base text-white">
                      {formatIDR(b.totalValue)}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">{b.paymentMethodLabel}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex flex-wrap gap-2">
                  {filter === "upcoming" && (
                    <>
                      <button
                        type="button"
                        onClick={() => openQrPass(b)}
                        className="btn-lime px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        {t("player.showQrPass")}
                      </button>
                      <a
                        href={`/api/bookings/${b.id}/ics?lang=${lang}`}
                        className="btn-ghost-dark px-3.5 text-xs inline-flex items-center gap-1.5"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        .ics
                      </a>
                      <button
                        type="button"
                        onClick={() => openReschedule(b)}
                        className="btn-ghost-dark px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {t("player.reschedule")}
                      </button>
                      <button
                        type="button"
                        onClick={() => openCancel(b)}
                        className="rounded-full bg-[#EF4444]/15 hover:bg-[#EF4444]/25 text-[#FCA5A5] px-3.5 min-h-[40px] text-xs font-bold cursor-pointer"
                      >
                        {t("player.cancelBooking")}
                      </button>
                      <a
                        href={shareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-ghost-dark px-3.5 text-xs inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                        {t("player.inviteFriends")}
                      </a>
                    </>
                  )}
                  {pay && (
                    <button
                      type="button"
                      onClick={() => openReceipt(pay, b)}
                      className="btn-outline-light px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      {t("player.viewReceipt")}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function PlayerPaymentsView() {
  const { t } = useLanguage();
  const { data, openReceipt } = usePlayerPortal();

  return (
    <div className="space-y-4">
      <h1 className="font-display font-bold text-2xl text-white">{t("player.tabPayments")}</h1>
      <div className="space-y-3">
        {data.payments.map((pay) => (
          <div
            key={pay.id}
            className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-white">{pay.invoiceNumber}</p>
              <p className="text-xs text-[#9CA3AF]">
                {(pay.paidAt || pay.createdAt).slice(0, 10)} · {pay.channelLabel}
              </p>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="text-right tabular-nums">
                <p className="text-sm font-bold text-[#DEE355]">
                  {formatIDR(pay.totalOrderAmount)}
                </p>
                <span className="text-[10px] font-bold uppercase text-[#86EFAC]">{pay.status}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  openReceipt(
                    pay,
                    data.bookings.find((b) => b.id === pay.bookingId)
                  )
                }
                className="btn-outline-light px-3.5 text-xs cursor-pointer"
              >
                {t("player.viewReceipt")}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlayerWalletView() {
  const { t, bi, lang } = useLanguage();
  const { data } = usePlayerPortal();

  return (
    <div className="space-y-4">
      <h1 className="font-display font-bold text-2xl text-white">{t("player.tabWallet")}</h1>
      <div className="rounded-3xl p-6 bg-gradient-to-br from-[#3D0C24] to-[#141414] border border-[#ED187A]/40">
        <p className="text-xs text-[#E5E7EB]">{t("player.walletBalance")}</p>
        <p className="font-display font-black text-3xl sm:text-4xl text-[#DEE355] tabular-nums mt-1">
          {formatIDR(data.wallet.balance)}
        </p>
        <p className="text-xs text-[#9CA3AF] mt-2">
          {lang === "id"
            ? "Kredit dompet berlaku 90 hari sejak diterbitkan dan dapat dipakai langsung saat checkout."
            : "Wallet credits are valid for 90 days and apply automatically at checkout."}
        </p>
      </div>

      <div className="space-y-2.5">
        {data.wallet.ledger.map((item) => {
          const daysLeft = item.expiresAt
            ? Math.ceil((new Date(item.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            : null;
          return (
            <div
              key={item.id}
              className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-bold text-white">{bi(item.note)}</p>
                <p className="text-xs text-[#9CA3AF]">
                  {item.createdAt.slice(0, 10)}
                  {daysLeft !== null && daysLeft > 0 && item.amount > 0 && (
                    <span
                      className={`ml-2 font-bold ${
                        daysLeft <= 7 ? "text-[#FD8122]" : "text-[#9CA3AF]"
                      }`}
                    >
                      · {daysLeft <= 7 ? t("player.expiringWarning") : "Expires"} ({daysLeft}{" "}
                      {t("player.daysLeft")})
                    </span>
                  )}
                </p>
              </div>
              <span
                className={`font-display font-bold text-base tabular-nums ${
                  item.amount >= 0 ? "text-[#86EFAC]" : "text-[#FCA5A5]"
                }`}
              >
                {item.amount >= 0 ? "+" : ""}
                {formatIDR(item.amount)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PlayerCoachingView() {
  const { t, bi, lang } = useLanguage();
  const { data } = usePlayerPortal();
  const coachingBookings = data.bookings.filter((b) => Boolean(b.coachId));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display font-bold text-2xl text-white">{t("player.tabCoaching")}</h1>
        <Link href="/book?coach=1" className="btn-primary px-4 text-xs inline-flex items-center">
          {t("home.bookACoach")} →
        </Link>
      </div>

      {data.player.coachingPacks.length > 0 && (
        <div className="surface-card p-5 space-y-3">
          <h2 className="font-bold text-base text-white">
            {lang === "id" ? "Paket Pelatihan Aktif" : "Active Coaching Packs"}
          </h2>
          {data.player.coachingPacks.map((pk) => (
            <div
              key={pk.id}
              className="rounded-xl bg-[#1B1B1B] p-4 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-white">{bi(pk.name)}</p>
                <p className="text-xs text-[#9CA3AF]">
                  {lang === "id" ? "Berlaku hingga" : "Valid until"} {pk.expiresAt.slice(0, 10)}
                </p>
              </div>
              <span className="rounded-full bg-[#DEE355] text-[#0B0B0B] px-3 py-1 text-xs font-extrabold tabular-nums">
                {pk.remainingSessions} / {pk.totalSessions} {lang === "id" ? "sesi tersisa" : "left"}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-3">
        {coachingBookings.map((b) => (
          <div key={b.id} className="surface-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-white">
                Coach {b.coachName} · {bi(b.courtName)}
              </p>
              <span className={statusPill(b.status)}>{b.status}</span>
            </div>
            <p className="text-xs text-[#9CA3AF]">
              {formatDisplayDate(b.date, lang, true)} · {b.startTime} to {b.endTime}
            </p>
            {b.coachNote && (
              <div className="rounded-xl bg-[#1B1B1B] border border-[#DEE355]/25 p-3 text-xs text-[#E5E7EB]">
                <p className="font-bold text-[#DEE355] mb-0.5">
                  {lang === "id" ? "Catatan Pelatih:" : "Coach Notes:"}
                </p>
                {b.coachNote}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlayerMatchesView() {
  const { t, bi, lang } = useLanguage();
  const { data, openScore } = usePlayerPortal();
  const today = getJakartaDateStr(0);
  const pastBookings = data.bookings.filter(
    (b) =>
      b.status === "completed" ||
      b.status === "no_show" ||
      ((b.status === "confirmed" || b.status === "checked_in") && b.date < today)
  );
  const wins = data.bookings.filter((b) => b.matchResult === "win").length;
  const losses = data.bookings.filter((b) => b.matchResult === "loss").length;

  return (
    <div className="space-y-5">
      <h1 className="font-display font-bold text-2xl text-white">{t("player.tabMatches")}</h1>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {SPORT_LIST.map((sid) => (
          <div key={sid} className="surface-card p-4 space-y-1">
            <p className="text-xs text-[#9CA3AF]">{bi(SPORT_META[sid].name)}</p>
            <p
              className="font-display font-black text-2xl tabular-nums"
              style={{ color: SPORT_META[sid].color }}
            >
              {data.player.levels[sid].toFixed(1)}
            </p>
            <p className="text-[11px] text-[#9CA3AF]">SportLab Level</p>
          </div>
        ))}
      </div>

      <div className="surface-card p-4 flex items-center justify-between text-sm">
        <span className="font-bold text-white">
          {lang === "id" ? "Rekor Pertandingan" : "Match Record"}
        </span>
        <span className="tabular-nums font-bold">
          <span className="text-[#86EFAC]">{wins}W</span> ·{" "}
          <span className="text-[#FCA5A5]">{losses}L</span>
        </span>
      </div>

      <div className="space-y-2.5">
        {pastBookings.map((b) => (
          <div
            key={b.id}
            className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-sm font-bold text-white">
                {bi(b.courtName)} · {b.date}
              </p>
              <p className="text-xs text-[#9CA3AF]">
                {b.matchScore
                  ? `Score: ${b.matchScore} (${b.matchResult?.toUpperCase()})`
                  : lang === "id"
                  ? "Belum ada skor tercatat"
                  : "No score logged yet"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openScore(b)}
              className="btn-ghost-dark px-4 text-xs cursor-pointer"
            >
              {t("player.logScore")}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlayerMembershipView() {
  const { t, bi, lang } = useLanguage();
  const { data } = usePlayerPortal();
  const currentPlan = data.memberships[data.player.membershipTier];

  return (
    <div className="space-y-5">
      <h1 className="font-display font-bold text-2xl text-white">{t("player.tabMembership")}</h1>
      <div className="rounded-3xl p-6 bg-gradient-to-br from-[#4F1031] to-[#141414] border border-[#ED187A]/40 space-y-2">
        <p className="text-xs font-bold uppercase text-[#DEE355]">
          {lang === "id" ? "Paket Saat Ini" : "Current Membership"}
        </p>
        <h2 className="font-display font-black text-3xl text-white">{bi(currentPlan?.name)}</h2>
        <p className="text-sm text-[#E5E7EB]">
          {t("player.discountSaved")}:{" "}
          <strong className="text-[#DEE355]">
            {formatIDR(data.player.membershipDiscountSaved)}
          </strong>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(["club", "elite", "corporate"] as MembershipTier[]).map((slug) => {
          const p = data.memberships[slug];
          if (!p) return null;
          return (
            <div key={slug} className="surface-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="font-display font-bold text-lg text-white">{bi(p.name)}</h3>
                <p className="font-display font-black text-xl text-[#DEE355] tabular-nums">
                  {formatIDR(p.price)} / mo
                </p>
                <ul className="space-y-1 text-xs text-[#E5E7EB]">
                  {p.benefits.map((bf, i) => (
                    <li key={i}>· {bi(bf)}</li>
                  ))}
                </ul>
              </div>
              <Link
                href={`/checkout?plan=${slug}`}
                className="btn-primary w-full inline-flex items-center justify-center text-xs"
              >
                {data.player.membershipTier === slug
                  ? t("player.renewWithQris")
                  : t("player.upgradeTier")}{" "}
                →
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PlayerProfileView() {
  const { t, bi, lang, setLang } = useLanguage();
  const { refresh: refreshAuth } = useAuth();
  const { data, reload, notify } = usePlayerPortal();

  const [profName, setProfName] = useState(data.player.name);
  const [profPhone, setProfPhone] = useState(data.player.phone);
  const [profHand, setProfHand] = useState<"right" | "left">(data.player.dominantHand || "right");
  const [profLevels, setProfLevels] = useState<Record<SportId, number>>(data.player.levels);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/player/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profName,
          phone: profPhone,
          dominantHand: profHand,
          levels: profLevels,
          language: lang,
          ...(newPw ? { currentPassword: curPw, newPassword: newPw } : {}),
        }),
      });
      const d = await res.json();
      if (res.ok) {
        notify(lang === "id" ? "Profil berhasil diperbarui." : "Profile updated.");
        setCurPw("");
        setNewPw("");
        await reload();
        await refreshAuth();
      } else {
        notify(d.error || "Failed to update profile");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="surface-card p-5 sm:p-6 space-y-4">
      <h1 className="font-display font-bold text-2xl text-white">{t("player.tabProfile")}</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block">
          <span className="text-xs text-[#9CA3AF]">{t("checkout.fullName")}</span>
          <input
            required
            value={profName}
            onChange={(e) => setProfName(e.target.value)}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
          />
        </label>
        <label className="block">
          <span className="text-xs text-[#9CA3AF]">{t("checkout.whatsapp")}</span>
          <input
            required
            value={profPhone}
            onChange={(e) => setProfPhone(e.target.value)}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
          />
        </label>
        <label className="block">
          <span className="text-xs text-[#9CA3AF]">
            {lang === "id" ? "Tangan Dominan" : "Dominant Hand"}
          </span>
          <select
            value={profHand}
            onChange={(e) => setProfHand(e.target.value as "right" | "left")}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
          >
            <option value="right">{lang === "id" ? "Kanan" : "Right"}</option>
            <option value="left">{lang === "id" ? "Kiri" : "Left"}</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs text-[#9CA3AF]">
            {lang === "id" ? "Bahasa Pilihan" : "Preferred Language"}
          </span>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as "id" | "en")}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
          >
            <option value="id">Bahasa Indonesia (ID)</option>
            <option value="en">English (EN)</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
        {SPORT_LIST.map((sid) => (
          <label key={sid} className="block">
            <span className="text-xs text-[#9CA3AF]">{bi(SPORT_META[sid].name)} Level</span>
            <input
              type="number"
              step="0.5"
              min={1}
              max={7}
              value={profLevels[sid]}
              onChange={(e) => setProfLevels({ ...profLevels, [sid]: Number(e.target.value) })}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white tabular-nums"
            />
          </label>
        ))}
      </div>

      <div className="pt-3 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs text-[#9CA3AF]">
            {lang === "id" ? "Kata Sandi Saat Ini (opsional)" : "Current Password (optional)"}
          </span>
          <input
            type="password"
            value={curPw}
            onChange={(e) => setCurPw(e.target.value)}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
          />
        </label>
        <label className="block">
          <span className="text-xs text-[#9CA3AF]">
            {lang === "id" ? "Kata Sandi Baru" : "New Password"}
          </span>
          <input
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
          />
        </label>
      </div>

      <button type="submit" disabled={saving} className="btn-primary px-6 text-sm cursor-pointer">
        {saving ? t("common.loading") : t("player.saveProfile")}
      </button>
    </form>
  );
}

