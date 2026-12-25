"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Trophy,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { BrandMark } from "@/components/layout/BrandMark";
import { LangToggle } from "@/components/layout/LangToggle";
import { ReceiptModal } from "@/components/checkout/ReceiptModal";
import { formatIDR } from "@/lib/currency";
import { getJakartaDateStr, hoursUntilSlot } from "@/lib/time";
import {
  Booking,
  Court,
  MembershipPlan,
  MembershipTier,
  OpenPlaySession,
  PaymentRecord,
  Player,
  WaitlistEntry,
  WalletEntry,
} from "@/lib/types";

export interface PlayerOverviewData {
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

interface PlayerPortalContextValue {
  data: PlayerOverviewData;
  courts: Court[];
  reload: () => Promise<void>;
  notify: (msg: string) => void;
  openQrPass: (booking: Booking) => void;
  openReceipt: (payment: PaymentRecord, booking?: Booking | null) => void;
  openCancel: (booking: Booking) => void;
  openReschedule: (booking: Booking) => void;
  openScore: (booking: Booking) => void;
}

const PlayerPortalContext = createContext<PlayerPortalContextValue | null>(null);

export function usePlayerPortal(): PlayerPortalContextValue {
  const ctx = useContext(PlayerPortalContext);
  if (!ctx) throw new Error("usePlayerPortal must be used inside PlayerPortalShell");
  return ctx;
}

export function PlayerPortalShell({
  courts,
  children,
}: {
  courts: Court[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, bi, lang } = useLanguage();
  const { logout, refresh: refreshAuth } = useAuth();

  const [data, setData] = useState<PlayerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  // Shared modals
  const [qrModalBooking, setQrModalBooking] = useState<Booking | null>(null);
  const [qrImg, setQrImg] = useState("");
  const [receiptTarget, setReceiptTarget] = useState<{
    payment: PaymentRecord;
    booking?: Booking | null;
  } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [reschedCourtId, setReschedCourtId] = useState("");
  const [reschedDate, setReschedDate] = useState(getJakartaDateStr(2));
  const [reschedTime, setReschedTime] = useState("19:00");
  const [scoreTarget, setScoreTarget] = useState<Booking | null>(null);
  const [scoreVal, setScoreVal] = useState("");
  const [scoreRes, setScoreRes] = useState<"win" | "loss" | "draw">("win");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sportlab_player_sidebar");
      if (saved === "collapsed") setCollapsed(true);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          "sportlab_player_sidebar",
          next ? "collapsed" : "expanded"
        );
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/player/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/player/login");
        return;
      }
      if (res.ok) {
        setData((await res.json()) as PlayerOverviewData);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    reload();
  }, [reload]);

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

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/bookings/${cancelTarget.id}`, { method: "DELETE" });
      const d = await res.json();
      if (res.ok) {
        notify(
          lang === "id"
            ? `Pemesanan dibatalkan. Pengembalian ${d.refundPct}% (${formatIDR(d.refundAmount)}) masuk ke Dompet SportLab.`
            : `Booking cancelled. ${d.refundPct}% refund (${formatIDR(d.refundAmount)}) credited to your SportLab Wallet.`
        );
        setCancelTarget(null);
        await reload();
        await refreshAuth();
      } else {
        notify(d.error || "Cancel failed");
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
        notify(lang === "id" ? "Jadwal berhasil diubah!" : "Booking rescheduled successfully!");
        setRescheduleTarget(null);
        await reload();
        await refreshAuth();
      } else {
        notify(d.error || "Reschedule failed");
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
        notify(lang === "id" ? "Skor pertandingan disimpan." : "Match score saved.");
        setScoreTarget(null);
        await reload();
      }
    } finally {
      setActionBusy(false);
    }
  };

  const navItems = [
    { href: "/player", label: t("player.tabDashboard"), icon: LayoutDashboard },
    { href: "/player/bookings", label: t("player.tabBookings"), icon: Calendar },
    { href: "/player/payments", label: t("player.tabPayments"), icon: CreditCard },
    { href: "/player/wallet", label: t("player.tabWallet"), icon: Wallet },
    { href: "/player/coaching", label: t("player.tabCoaching"), icon: UserCheck },
    { href: "/player/matches", label: t("player.tabMatches"), icon: Trophy },
    { href: "/player/membership", label: t("player.tabMembership"), icon: Award },
    { href: "/player/profile", label: t("player.tabProfile"), icon: Settings },
  ];

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center text-sm text-[#9CA3AF]">
        {t("common.loading")}
      </div>
    );
  }

  return (
    <PlayerPortalContext.Provider
      value={{
        data,
        courts,
        reload,
        notify,
        openQrPass: (b) => setQrModalBooking(b),
        openReceipt: (payment, booking) => setReceiptTarget({ payment, booking }),
        openCancel: (b) => setCancelTarget(b),
        openReschedule: (b) => {
          setRescheduleTarget(b);
          setReschedCourtId(b.courtId);
          setReschedDate(b.date);
          setReschedTime(b.startTime);
        },
        openScore: (b) => {
          setScoreTarget(b);
          setScoreVal(b.matchScore || "");
          setScoreRes(b.matchResult || "win");
        },
      }}
    >
      <div className="min-h-screen bg-[#0B0B0B] text-white pb-24 lg:pb-10">
        {/* Top Full-Width Portal Header (No Booking Funnel Bar!) */}
        <header className="sticky top-0 z-40 w-full bg-[#141414]/95 backdrop-blur-md border-b border-white/10 no-print">
          <div className="w-full px-4 sm:px-5 h-[64px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="hidden lg:inline-flex w-10 h-10 rounded-full bg-[#1B1B1B] hover:bg-[#272727] border border-white/10 items-center justify-center text-[#E5E7EB] hover:text-white cursor-pointer shrink-0"
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
              <Link href="/" className="shrink-0">
                <BrandMark compact />
              </Link>
              <span className="hidden sm:inline-block rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3 py-1 text-[11px] font-bold text-[#DEE355] uppercase">
                {data.player.membershipTier}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <LangToggle compact />
              <Link href="/book" className="btn-primary px-4 text-xs inline-flex items-center">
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

        {/* Full-Width Edge-to-Edge Shell: Docked Left Sidebar + Fluid Content */}
        <div className="flex w-full min-h-[calc(100vh-64px)]">
          <aside
            className={`hidden lg:flex flex-col shrink-0 sticky top-[64px] h-[calc(100vh-64px)] bg-[#141414] border-r border-white/10 transition-[width] duration-200 ${
              collapsed ? "w-[68px] p-2 items-center" : "w-[244px] p-3"
            }`}
          >
            {!collapsed ? (
              <div className="px-3 py-2.5 mb-2 border-b border-white/[0.06] w-full">
                <p className="text-sm font-bold text-white truncate">{data.player.name}</p>
                <p className="text-xs text-[#9CA3AF] truncate">{data.player.email}</p>
              </div>
            ) : (
              <div
                title={`${data.player.name} · ${data.player.email}`}
                className="w-10 h-10 rounded-full bg-[#ED187A] flex items-center justify-center text-sm font-extrabold text-white mb-3 mt-1"
              >
                {data.player.name.slice(0, 1).toUpperCase()}
              </div>
            )}

            <nav className="flex flex-col gap-1 w-full">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={`group relative flex items-center rounded-xl text-sm font-semibold transition-colors min-h-[44px] ${
                      collapsed ? "justify-center px-0 w-12 mx-auto" : "gap-3 px-3.5 w-full"
                    } ${
                      active
                        ? "bg-[#ED187A] text-white"
                        : "text-[#E5E7EB] hover:bg-[#1B1B1B]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {collapsed && (
                      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-3 z-50 whitespace-nowrap rounded-lg bg-[#1B1B1B] border border-white/15 px-2.5 py-1.5 text-xs font-bold text-white shadow-xl">
                        {item.label}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </aside>

          <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
            {toast && (
              <div className="rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#86EFAC] text-xs sm:text-sm px-4 py-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {toast}
                </span>
                <button type="button" onClick={() => setToast("")} className="cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {data.wallet.expiringSoonAmount > 0 && data.wallet.expiringSoonDays !== null && (
              <div className="rounded-2xl bg-[#FD8122]/15 border border-[#FD8122]/45 text-[#FD8122] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {t("player.expiringWarning")}: {formatIDR(data.wallet.expiringSoonAmount)} (
                  {data.wallet.expiringSoonDays} {t("player.daysLeft")})
                </span>
                <Link href="/book" className="underline font-bold text-white">
                  {lang === "id" ? "Gunakan Sekarang →" : "Use Credit Now →"}
                </Link>
              </div>
            )}

            {data.waitlistPriority && (
              <div className="rounded-2xl bg-[#ED187A]/20 border border-[#ED187A] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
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

            {children}
          </div>
        </div>

        {/* MOBILE BOTTOM NAVIGATION BAR (Preserved) */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#141414]/95 backdrop-blur-md border-t border-white/10 px-2 pt-1.5 overflow-x-auto no-scrollbar no-print"
          style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between gap-1 min-w-max">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-xl min-w-[64px] ${
                    active ? "text-[#ED187A]" : "text-[#9CA3AF]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-bold mt-0.5 truncate max-w-[68px]">
                    {item.label}
                  </span>
                </Link>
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
    </PlayerPortalContext.Provider>
  );
}

