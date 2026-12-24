"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  AlertTriangle,
  Award,
  Calendar,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  QrCode,
  Receipt,
  RefreshCw,
  Settings,
  Trophy,
  UserCheck,
  Wallet,
  X,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { BrandMark } from "@/components/layout/BrandMark";
import { LangToggle } from "@/components/layout/LangToggle";
import { FunnelStepper } from "@/components/layout/FunnelStepper";
import { ReceiptModal } from "@/components/checkout/ReceiptModal";
import { formatIDR } from "@/lib/currency";
import { formatDisplayDate, getJakartaDateStr, hoursUntilSlot } from "@/lib/time";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";
import {
  Booking,
  Court,
  MembershipPlan,
  MembershipTier,
  OpenPlaySession,
  PaymentRecord,
  Player,
  SportId,
  WaitlistEntry,
  WalletEntry,
} from "@/lib/types";

type PortalTab =
  | "dashboard"
  | "bookings"
  | "payments"
  | "wallet"
  | "coaching"
  | "matches"
  | "membership"
  | "profile";

interface OverviewData {
  player: Omit<Player, "passwordHash">;
  bookings: Booking[];
  payments: PaymentRecord[];
  wallet: {
    balance: number;
    expiringSoonAmount: number;
    expiringSoonDays: number | null;
    ledger: WalletEntry[];
  };
  openPlays: OpenPlaySession[];
  waitlistPriority: WaitlistEntry | null;
  activity: {
    weeks: {
      label: string;
      padel: number;
      tennis: number;
      basketball: number;
      football: number;
      total: number;
    }[];
    totalHoursPlayed: number;
    streakWeeks: number;
  };
  memberships: Record<MembershipTier, MembershipPlan>;
}

export function PlayerPortalClient({ courts }: { courts: Court[] }) {
  const router = useRouter();
  const { t, bi, lang, setLang } = useLanguage();
  const { logout, refresh: refreshAuth } = useAuth();

  const [tab, setTab] = useState<PortalTab>("dashboard");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookingFilter, setBookingFilter] = useState<"upcoming" | "past" | "cancelled">("upcoming");

  // Modals & action states
  const [qrModalBooking, setQrModalBooking] = useState<Booking | null>(null);
  const [qrImg, setQrImg] = useState("");
  const [receiptTarget, setReceiptTarget] = useState<{ payment: PaymentRecord; booking?: Booking | null } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [reschedCourtId, setReschedCourtId] = useState("");
  const [reschedDate, setReschedDate] = useState(getJakartaDateStr(2));
  const [reschedTime, setReschedTime] = useState("19:00");
  const [scoreTarget, setScoreTarget] = useState<Booking | null>(null);
  const [scoreVal, setScoreVal] = useState("");
  const [scoreRes, setScoreRes] = useState<"win" | "loss" | "draw">("win");
  const [toast, setToast] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  // Profile form state
  const [profName, setProfName] = useState("");
  const [profPhone, setProfPhone] = useState("");
  const [profHand, setProfHand] = useState<"right" | "left">("right");
  const [profLevels, setProfLevels] = useState<Record<SportId, number>>({
    padel: 2.5,
    tennis: 2.5,
    basketball: 2.5,
    football: 2.5,
  });
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/player/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/player/login");
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as OverviewData;
      setData(json);
      setProfName(json.player.name);
      setProfPhone(json.player.phone);
      setProfHand(json.player.dominantHand || "right");
      setProfLevels(json.player.levels);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!qrModalBooking) return;
    QRCode.toDataURL(qrModalBooking.bookingCode, {
      width: 260,
      margin: 2,
      color: { dark: "#0B0B0B", light: "#FFFFFF" },
    })
      .then(setQrImg)
      .catch(() => {});
  }, [qrModalBooking]);

  const upcomingBookings = useMemo(() => {
    if (!data) return [];
    const today = getJakartaDateStr(0);
    return data.bookings
      .filter(
        (b) =>
          (b.status === "confirmed" || b.status === "checked_in") &&
          b.date >= today
      )
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [data]);

  const pastBookings = useMemo(() => {
    if (!data) return [];
    const today = getJakartaDateStr(0);
    return data.bookings.filter(
      (b) =>
        b.status === "completed" ||
        b.status === "no_show" ||
        ((b.status === "confirmed" || b.status === "checked_in") && b.date < today)
    );
  }, [data]);

  const cancelledBookings = useMemo(() => {
    if (!data) return [];
    return data.bookings.filter(
      (b) => b.status === "cancelled" || b.status === "rained_out"
    );
  }, [data]);

  const displayedBookings =
    bookingFilter === "upcoming"
      ? upcomingBookings
      : bookingFilter === "past"
      ? pastBookings
      : cancelledBookings;

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/bookings/${cancelTarget.id}`, { method: "DELETE" });
      const d = await res.json();
      if (res.ok) {
        setToast(
          lang === "id"
            ? `Pemesanan dibatalkan. Pengembalian ${d.refundPct}% (${formatIDR(d.refundAmount)}) masuk ke Dompet SportLab.`
            : `Booking cancelled. ${d.refundPct}% refund (${formatIDR(d.refundAmount)}) credited to your SportLab Wallet.`
        );
        setCancelTarget(null);
        await loadOverview();
        await refreshAuth();
      } else {
        setToast(d.error || "Cancel failed");
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/bookings/${rescheduleTarget.id}/reschedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtId: reschedCourtId,
          date: reschedDate,
          startTime: reschedTime,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setToast(
          lang === "id"
            ? "Jadwal berhasil diubah!"
            : "Booking rescheduled successfully!"
        );
        setRescheduleTarget(null);
        await loadOverview();
        await refreshAuth();
      } else {
        setToast(d.error || "Reschedule failed");
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoreTarget) return;
    setActionBusy(true);
    try {
      const res = await fetch("/api/player/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: scoreTarget.id,
          matchScore: scoreVal,
          matchResult: scoreRes,
        }),
      });
      if (res.ok) {
        setToast(lang === "id" ? "Skor pertandingan disimpan." : "Match score saved.");
        setScoreTarget(null);
        await loadOverview();
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBusy(true);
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
        setToast(lang === "id" ? "Profil berhasil diperbarui." : "Profile updated.");
        setCurPw("");
        setNewPw("");
        await loadOverview();
        await refreshAuth();
      } else {
        setToast(d.error || "Failed to update profile");
      }
    } finally {
      setActionBusy(false);
    }
  };

  const navTabs: { id: PortalTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "dashboard", label: t("player.tabDashboard"), icon: LayoutDashboard },
    { id: "bookings", label: t("player.tabBookings"), icon: Calendar },
    { id: "payments", label: t("player.tabPayments"), icon: CreditCard },
    { id: "wallet", label: t("player.tabWallet"), icon: Wallet },
    { id: "coaching", label: t("player.tabCoaching"), icon: UserCheck },
    { id: "matches", label: t("player.tabMatches"), icon: Trophy },
    { id: "membership", label: t("player.tabMembership"), icon: Award },
    { id: "profile", label: t("player.tabProfile"), icon: Settings },
  ];

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center text-sm text-[#9CA3AF]">
        {t("common.loading")}
      </div>
    );
  }

  const nextBooking = upcomingBookings[0] || null;
  const coachingBookings = data.bookings.filter((b) => Boolean(b.coachId));
  const wins = data.bookings.filter((b) => b.matchResult === "win").length;
  const losses = data.bookings.filter((b) => b.matchResult === "loss").length;
  const currentPlan = data.memberships[data.player.membershipTier];

  const statusPill = (status: Booking["status"]) => {
    const map: Record<Booking["status"], string> = {
      confirmed: "bg-[#22C55E]/15 text-[#86EFAC]",
      checked_in: "bg-[#0EABC6]/20 text-[#0EABC6]",
      completed: "bg-white/10 text-[#E5E7EB]",
      no_show: "bg-[#EF4444]/15 text-[#FCA5A5]",
      cancelled: "bg-[#EF4444]/15 text-[#FCA5A5]",
      rained_out: "bg-[#0EABC6]/20 text-[#DEE355]",
    };
    return `rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${map[status]}`;
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white pb-24 lg:pb-10">
      {/* Top Portal Header */}
      <header className="sticky top-0 z-40 bg-[#141414]/90 backdrop-blur-md border-b border-white/10 no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-[64px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="shrink-0">
              <BrandMark compact />
            </Link>
            <span className="hidden sm:inline-block rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3 py-1 text-[11px] font-bold text-[#DEE355] uppercase">
              {data.player.membershipTier}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LangToggle compact />
            <Link
              href="/book"
              className="btn-primary px-4 text-xs inline-flex items-center"
            >
              {t("nav.book")}
            </Link>
            <button
              type="button"
              aria-label="Sign out"
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="w-10 h-10 rounded-full bg-[#1B1B1B] hover:bg-[#272727] flex items-center justify-center text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <FunnelStepper activeStep={4} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6">
        {toast && (
          <div className="mb-4 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#86EFAC] text-xs sm:text-sm px-4 py-3 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast("")} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Expiring Wallet Banner */}
        {data.wallet.expiringSoonAmount > 0 && data.wallet.expiringSoonDays !== null && (
          <div className="mb-5 rounded-2xl bg-[#FD8122]/15 border border-[#FD8122]/45 text-[#FD8122] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {t("player.expiringWarning")}: {formatIDR(data.wallet.expiringSoonAmount)} ({data.wallet.expiringSoonDays} {t("player.daysLeft")})
            </span>
            <Link href="/book" className="underline font-bold text-white">
              {lang === "id" ? "Gunakan Sekarang →" : "Use Credit Now →"}
            </Link>
          </div>
        )}

        {/* Waitlist Priority Hold Alert */}
        {data.waitlistPriority && (
          <div className="mb-5 rounded-2xl bg-[#ED187A]/20 border border-[#ED187A] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-bold text-white">
              {lang === "id"
                ? `Prioritas Daftar Tunggu 15 Menit! ${data.waitlistPriority.courtId} pada ${data.waitlistPriority.date} ${data.waitlistPriority.startTime} kini kosong.`
                : `15 Min Priority Hold! ${data.waitlistPriority.courtId} on ${data.waitlistPriority.date} at ${data.waitlistPriority.startTime} just opened.`}
            </span>
            <Link
              href={`/book?sport=${data.waitlistPriority.sport}&courtId=${data.waitlistPriority.courtId}&date=${data.waitlistPriority.date}&time=${data.waitlistPriority.startTime}`}
              className="btn-lime px-4 text-xs inline-flex items-center"
            >
              {t("home.bookNow")} →
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 surface-card p-3 space-y-1 sticky top-24">
            <div className="px-3 py-3 mb-2 border-b border-white/[0.06]">
              <p className="text-sm font-bold text-white truncate">{data.player.name}</p>
              <p className="text-xs text-[#9CA3AF] truncate">{data.player.email}</p>
            </div>
            {navTabs.map((nt) => {
              const Icon = nt.icon;
              const active = tab === nt.id;
              return (
                <button
                  key={nt.id}
                  type="button"
                  onClick={() => setTab(nt.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#ED187A] text-white"
                      : "text-[#E5E7EB] hover:bg-[#1B1B1B]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{nt.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9 space-y-6 min-w-0">
            {/* TAB 1: DASHBOARD */}
            {tab === "dashboard" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="surface-card p-5 space-y-1">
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
                  </div>

                  <div className="surface-card p-5 space-y-1">
                    <p className="text-xs text-[#9CA3AF]">{t("player.tabMembership")}</p>
                    <p className="font-display font-bold text-xl text-white">
                      {bi(currentPlan?.name)}
                    </p>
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

                {/* Next Booking Hero Card */}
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
                          {formatDisplayDate(nextBooking.date, lang, true)} · {nextBooking.startTime}{" "}
                          to {nextBooking.endTime} ({nextBooking.durationMinutes} {t("pricing.min")})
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
                          onClick={() => setQrModalBooking(nextBooking)}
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

                {/* 6 Week Activity Chart */}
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
                        <Bar dataKey="padel" stackId="a" fill="#ED187A" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="tennis" stackId="a" fill="#DEE355" />
                        <Bar dataKey="basketball" stackId="a" fill="#FD8122" />
                        <Bar dataKey="football" stackId="a" fill="#22C55E" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Quick Rebook Last 3 */}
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
              </>
            )}

            {/* TAB 2: MY BOOKINGS */}
            {tab === "bookings" && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "upcoming", label: `${t("player.upcoming")} (${upcomingBookings.length})` },
                      { id: "past", label: `${t("player.past")} (${pastBookings.length})` },
                      { id: "cancelled", label: `${t("player.cancelled")} (${cancelledBookings.length})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBookingFilter(f.id)}
                      className={`rounded-full px-4 min-h-[42px] text-xs font-bold cursor-pointer ${
                        bookingFilter === f.id
                          ? "bg-white text-[#0B0B0B]"
                          : "bg-[#141414] border border-white/10 text-[#E5E7EB]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {displayedBookings.length === 0 ? (
                    <div className="surface-card p-8 text-center text-sm text-[#9CA3AF]">
                      {t("player.noUpcoming")}
                    </div>
                  ) : (
                    displayedBookings.map((b) => {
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
                                <span className={statusPill(b.status)}>
                                  {b.status.replace("_", " ")}
                                </span>
                                <span className="text-xs font-bold text-[#DEE355] tabular-nums">
                                  {b.bookingCode}
                                </span>
                              </div>
                              <h3 className="font-bold text-base text-white">{bi(b.courtName)}</h3>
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
                            {bookingFilter === "upcoming" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setQrModalBooking(b)}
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
                                  onClick={() => {
                                    setRescheduleTarget(b);
                                    setReschedCourtId(b.courtId);
                                    setReschedDate(b.date);
                                    setReschedTime(b.startTime);
                                  }}
                                  className="btn-ghost-dark px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  {t("player.reschedule")}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCancelTarget(b)}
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
                                onClick={() => setReceiptTarget({ payment: pay, booking: b })}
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
            )}

            {/* TAB 3: PAYMENT HISTORY */}
            {tab === "payments" && (
              <div className="space-y-3">
                <h2 className="font-display font-bold text-xl text-white">
                  {t("player.tabPayments")}
                </h2>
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
                        <span className="text-[10px] font-bold uppercase text-[#86EFAC]">
                          {pay.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setReceiptTarget({
                            payment: pay,
                            booking: data.bookings.find((b) => b.id === pay.bookingId),
                          })
                        }
                        className="btn-outline-light px-3.5 text-xs cursor-pointer"
                      >
                        {t("player.viewReceipt")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: WALLET */}
            {tab === "wallet" && (
              <div className="space-y-4">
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
                      ? Math.ceil(
                          (new Date(item.expiresAt).getTime() - Date.now()) /
                            (1000 * 60 * 60 * 24)
                        )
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
            )}

            {/* TAB 5: COACHING */}
            {tab === "coaching" && (
              <div className="space-y-5">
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
                          {pk.remainingSessions} / {pk.totalSessions}{" "}
                          {lang === "id" ? "sesi tersisa" : "left"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-xl text-white">
                      {t("player.tabCoaching")}
                    </h2>
                    <Link href="/book?coach=1" className="btn-primary px-4 text-xs inline-flex items-center">
                      {t("home.bookACoach")} →
                    </Link>
                  </div>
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
            )}

            {/* TAB 6: MATCH LOG & LEVELS */}
            {tab === "matches" && (
              <div className="space-y-5">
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
                        onClick={() => {
                          setScoreTarget(b);
                          setScoreVal(b.matchScore || "");
                          setScoreRes(b.matchResult || "win");
                        }}
                        className="btn-ghost-dark px-4 text-xs cursor-pointer"
                      >
                        {t("player.logScore")}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 7: MEMBERSHIP */}
            {tab === "membership" && (
              <div className="space-y-5">
                <div className="rounded-3xl p-6 bg-gradient-to-br from-[#4F1031] to-[#141414] border border-[#ED187A]/40 space-y-2">
                  <p className="text-xs font-bold uppercase text-[#DEE355]">
                    {lang === "id" ? "Paket Saat Ini" : "Current Membership"}
                  </p>
                  <h2 className="font-display font-black text-3xl text-white">
                    {bi(currentPlan?.name)}
                  </h2>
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
                          <h3 className="font-display font-bold text-lg text-white">
                            {bi(p.name)}
                          </h3>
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
            )}

            {/* TAB 8: PROFILE */}
            {tab === "profile" && (
              <form onSubmit={handleSaveProfile} className="surface-card p-5 sm:p-6 space-y-4">
                <h2 className="font-display font-bold text-xl text-white">
                  {t("player.tabProfile")}
                </h2>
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
                      <span className="text-xs text-[#9CA3AF]">
                        {bi(SPORT_META[sid].name)} Level
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min={1}
                        max={7}
                        value={profLevels[sid]}
                        onChange={(e) =>
                          setProfLevels({ ...profLevels, [sid]: Number(e.target.value) })
                        }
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

                <button
                  type="submit"
                  disabled={actionBusy}
                  className="btn-primary px-6 text-sm cursor-pointer"
                >
                  {actionBusy ? t("common.loading") : t("player.saveProfile")}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE BOTTOM TAB BAR */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#141414]/95 backdrop-blur-md border-t border-white/10 px-2 pt-1.5 overflow-x-auto no-scrollbar no-print"
        style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center justify-between gap-1 min-w-max">
          {navTabs.map((nt) => {
            const Icon = nt.icon;
            const active = tab === nt.id;
            return (
              <button
                key={nt.id}
                type="button"
                onClick={() => setTab(nt.id)}
                className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-xl min-w-[64px] cursor-pointer ${
                  active ? "text-[#ED187A]" : "text-[#9CA3AF]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-bold mt-0.5 truncate max-w-[68px]">
                  {nt.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* QR PASS MODAL */}
      {qrModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
          <div className="w-[calc(100vw-24px)] max-w-sm bg-[#141414] border border-white/15 rounded-3xl p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-white">
                {t("checkout.checkinPass")}
              </h3>
              <button
                type="button"
                onClick={() => setQrModalBooking(null)}
                className="w-9 h-9 rounded-full bg-[#1B1B1B] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-white rounded-2xl p-4 inline-block">
              {qrImg && <img src={qrImg} alt={qrModalBooking.bookingCode} className="w-52 h-52" />}
            </div>
            <p className="font-display font-black text-2xl text-[#DEE355] tracking-wider">
              {qrModalBooking.bookingCode}
            </p>
            <p className="text-xs text-[#E5E7EB]">
              {bi(qrModalBooking.courtName)} · {qrModalBooking.date} {qrModalBooking.startTime}
            </p>
          </div>
        </div>
      )}

      {/* CANCEL MODAL */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
          <div className="w-[calc(100vw-24px)] max-w-md bg-[#141414] border border-white/15 rounded-3xl p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-white">
              {t("player.cancelBooking")} · {cancelTarget.bookingCode}
            </h3>
            {(() => {
              const hrs = hoursUntilSlot(cancelTarget.date, cancelTarget.startTime);
              const pct = hrs >= 24 ? 100 : hrs >= 6 ? 50 : 0;
              return (
                <div
                  className={`rounded-2xl p-4 text-xs sm:text-sm ${
                    pct === 0
                      ? "bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5]"
                      : "bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#86EFAC]"
                  }`}
                >
                  {pct === 100
                    ? lang === "id"
                      ? `Lebih dari 24 jam sebelum main: 100% (${formatIDR(cancelTarget.totalValue)}) dikembalikan instan ke Dompet SportLab.`
                      : `24+ hours before start: 100% (${formatIDR(cancelTarget.totalValue)}) refunded instantly to your SportLab Wallet.`
                    : pct === 50
                    ? lang === "id"
                      ? `Antara 6 sampai 24 jam: 50% (${formatIDR(Math.round(cancelTarget.totalValue / 2))}) dikembalikan ke Dompet SportLab.`
                      : `6 to 24 hours before start: 50% (${formatIDR(Math.round(cancelTarget.totalValue / 2))}) refunded to your SportLab Wallet.`
                    : lang === "id"
                    ? "Peringatan: Kurang dari 6 jam sebelum mulai tidak mendapat pengembalian dana."
                    : "Warning: Less than 6 hours before start is non refundable."}
                </div>
              );
            })()}
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleConfirmCancel}
                className="flex-1 rounded-full bg-[#EF4444] text-white font-bold min-h-[44px] text-sm cursor-pointer"
              >
                {actionBusy ? t("common.loading") : t("common.confirm")}
              </button>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="btn-ghost-dark px-5 text-sm cursor-pointer"
              >
                {t("common.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESCHEDULE MODAL */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
          <form
            onSubmit={handleConfirmReschedule}
            className="w-[calc(100vw-24px)] max-w-md bg-[#141414] border border-white/15 rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">
                {t("player.reschedule")} · {rescheduleTarget.bookingCode}
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="w-9 h-9 rounded-full bg-[#1B1B1B] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block">
              <span className="text-xs text-[#9CA3AF]">Court</span>
              <select
                value={reschedCourtId}
                onChange={(e) => setReschedCourtId(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
              >
                {courts
                  .filter((c) => c.sport === rescheduleTarget.sport)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {bi(c.name)}
                    </option>
                  ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-[#9CA3AF]">{t("home.dateLabel")}</span>
                <input
                  type="date"
                  min={getJakartaDateStr(0)}
                  value={reschedDate}
                  onChange={(e) => setReschedDate(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#9CA3AF]">{t("home.timeLabel")}</span>
                <select
                  value={reschedTime}
                  onChange={(e) => setReschedTime(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                >
                  {[
                    "07:00", "08:00", "09:00", "10:00", "11:00", "13:00",
                    "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00",
                  ].map((tm) => (
                    <option key={tm} value={tm}>
                      {tm}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="submit"
              disabled={actionBusy}
              className="btn-primary w-full text-sm cursor-pointer"
            >
              {actionBusy ? t("common.loading") : t("common.confirm")}
            </button>
          </form>
        </div>
      )}

      {/* LOG SCORE MODAL */}
      {scoreTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
          <form
            onSubmit={handleSaveScore}
            className="w-[calc(100vw-24px)] max-w-sm bg-[#141414] border border-white/15 rounded-3xl p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg text-white">
              {t("player.logScore")}
            </h3>
            <label className="block">
              <span className="text-xs text-[#9CA3AF]">Score (e.g. 6 to 4, 6 to 2)</span>
              <input
                required
                value={scoreVal}
                onChange={(e) => setScoreVal(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#9CA3AF]">Result</span>
              <select
                value={scoreRes}
                onChange={(e) => setScoreRes(e.target.value as "win" | "loss" | "draw")}
                className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
              >
                <option value="win">Win</option>
                <option value="loss">Loss</option>
                <option value="draw">Draw</option>
              </select>
            </label>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1 text-sm cursor-pointer">
                {t("common.save")}
              </button>
              <button
                type="button"
                onClick={() => setScoreTarget(null)}
                className="btn-ghost-dark px-4 text-sm cursor-pointer"
              >
                {t("common.cancel")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RECEIPT MODAL */}
      {receiptTarget && (
        <ReceiptModal
          open={Boolean(receiptTarget)}
          onClose={() => setReceiptTarget(null)}
          payment={receiptTarget.payment}
          booking={receiptTarget.booking}
        />
      )}
    </div>
  );
}
