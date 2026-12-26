"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Tag,
  Trash2,
  Wallet,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { FunnelStepper } from "@/components/layout/FunnelStepper";
import { ReceiptModal } from "./ReceiptModal";
import { formatIDR } from "@/lib/currency";
import { formatDisplayDate } from "@/lib/time";
import { SPORT_META } from "@/lib/sports";
import { QRIS_MAX_AMOUNT } from "@/lib/pricing";
import {
  Booking,
  Court,
  MembershipTier,
  OpenPlaySession,
  PaymentRecord,
  PricingConfig,
  SlotHold,
  SportId,
} from "@/lib/types";

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CheckoutClient({
  initialHold,
  membershipSlug,
  courts,
  pricing,
  openPlay,
}: {
  initialHold: SlotHold | null;
  membershipSlug: MembershipTier | null;
  courts: Court[];
  pricing: PricingConfig;
  openPlay: OpenPlaySession | null;
}) {
  const { t, bi, lang } = useLanguage();
  const { user, walletBalance, refresh: refreshAuth } = useAuth();

  const [hold, setHold] = useState<SlotHold | null>(initialHold);
  const [holdRemainingMs, setHoldRemainingMs] = useState<number>(() =>
    initialHold ? Math.max(0, new Date(initialHold.expiresAt).getTime() - Date.now()) : 0
  );

  // Guest details (when not logged in)
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("+62 ");
  const [guestPassword, setGuestPassword] = useState("");
  const [guestSport, setGuestSport] = useState<SportId>(initialHold?.sport || "padel");
  const [guestLevel, setGuestLevel] = useState<number>(2.5);

  const [isCompany, setIsCompany] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number } | null>(null);
  const [promoMsg, setPromoMsg] = useState("");
  const [useWallet, setUseWallet] = useState(false);
  const [policyAgreed, setPolicyAgreed] = useState(true);

  // Payment / QRIS state
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrRemainingMs, setQrRemainingMs] = useState<number>(0);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [passQrUrl, setPassQrUrl] = useState<string>("");
  const [showReceipt, setShowReceipt] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [error, setError] = useState("");

  const court = hold?.courtId ? courts.find((c) => c.id === hold.courtId) : null;
  const plan = membershipSlug ? pricing.memberships[membershipSlug] : null;

  // Countdown tick for hold & active QR
  useEffect(() => {
    const timer = setInterval(() => {
      if (hold?.expiresAt) {
        setHoldRemainingMs(Math.max(0, new Date(hold.expiresAt).getTime() - Date.now()));
      }
      if (payment?.expiresAt && payment.status === "PENDING") {
        setQrRemainingMs(Math.max(0, new Date(payment.expiresAt).getTime() - Date.now()));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [hold?.expiresAt, payment?.expiresAt, payment?.status]);

  // Render QRIS string to data URL
  useEffect(() => {
    if (!payment?.xenditQrString) return;
    QRCode.toDataURL(payment.xenditQrString, {
      width: 320,
      margin: 2,
      color: { dark: "#0B0B0B", light: "#FFFFFF" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [payment?.xenditQrString]);

  // Render Check In QR Pass when booking confirmed
  useEffect(() => {
    if (!confirmedBooking?.bookingCode) return;
    QRCode.toDataURL(confirmedBooking.bookingCode, {
      width: 240,
      margin: 2,
      color: { dark: "#0B0B0B", light: "#FFFFFF" },
    })
      .then(setPassQrUrl)
      .catch(() => {});
  }, [confirmedBooking?.bookingCode]);

  // Poll payment status every 3s while pending
  const pollStatus = useCallback(async (payId: string) => {
    try {
      const res = await fetch(`/api/payments/${payId}/status`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.payment) setPayment(data.payment);
      if (data.status === "PAID") {
        if (data.booking) setConfirmedBooking(data.booking);
        await refreshAuth();
      }
    } catch {
      // Ignore transient poll error
    }
  }, [refreshAuth]);

  useEffect(() => {
    if (!payment || payment.status !== "PENDING") return;
    const interval = setInterval(() => pollStatus(payment.id), 3000);
    return () => clearInterval(interval);
  }, [payment, pollStatus]);

  // Editable rentals & coach removal on court hold
  const updateHoldRentals = async (itemId: string, delta: number) => {
    if (!hold || hold.kind !== "court") return;
    const map = new Map<string, number>();
    for (const r of hold.rentals || []) map.set(r.itemId, r.qty);
    const item = pricing.rentals.find((r) => r.id === itemId);
    const nextQty = Math.min(item?.maxQty || 4, Math.max(0, (map.get(itemId) || 0) + delta));
    map.set(itemId, nextQty);
    const nextArr = Array.from(map.entries())
      .filter(([, q]) => q > 0)
      .map(([id, qty]) => ({ itemId: id, qty }));

    const res = await fetch("/api/holds", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ holdId: hold.id, rentals: nextArr }),
    });
    if (res.ok) {
      const data = await res.json();
      setHold(data.hold);
    }
  };

  const removeHoldCoach = async () => {
    if (!hold || !hold.coachId) return;
    const res = await fetch("/api/holds", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ holdId: hold.id, removeCoach: true }),
    });
    if (res.ok) {
      const data = await res.json();
      setHold(data.hold);
    }
  };

  // Promo validation
  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoMsg("");
    const res = await fetch("/api/promo/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: promoInput.trim(),
        holdId: hold?.id,
        isGuestNewUser: !user,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.valid) {
      setAppliedPromo(null);
      setPromoMsg(data.error || "Invalid promo code");
    } else {
      setAppliedPromo({ code: data.promo.code, discount: data.discount || 0 });
      setPromoMsg(bi(data.promo.description));
    }
  };

  // Compute display totals (server always recomputes on submit)
  const baseOrderTotal = plan
    ? plan.price
    : hold?.kind === "open_play"
    ? openPlay?.pricePerPlayer || hold.amount
    : hold?.quote?.subtotalBeforeWallet ?? hold?.amount ?? 0;

  const promoDiscount = appliedPromo?.discount || 0;
  const afterPromo = Math.max(0, baseOrderTotal - promoDiscount);
  const walletApplied = useWallet && user ? Math.min(afterPromo, walletBalance) : 0;
  const totalDue = Math.max(0, afterPromo - walletApplied);
  const requiresInvoice = totalDue > QRIS_MAX_AMOUNT;

  const handleGeneratePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyAgreed) {
      setError(
        lang === "id"
          ? "Harap setujui aturan klub terlebih dahulu."
          : "Please agree to the SportLab club rules first."
      );
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      if (requiresInvoice && membershipSlug) {
        const res = await fetch("/api/payments/invoice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            membershipSlug,
            companyName: isCompany ? companyName : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to create invoice");
        } else {
          setPayment(data.payment);
        }
        return;
      }

      const res = await fetch("/api/payments/qris", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holdId: hold?.id,
          membershipSlug: membershipSlug || undefined,
          promoCode: appliedPromo?.code,
          useWallet,
          companyName: isCompany ? companyName : undefined,
          guest: !user
            ? {
                name: guestName,
                email: guestEmail,
                phone: guestPhone,
                password: guestPassword,
                preferredSport: guestSport,
                level: guestLevel,
              }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to generate QRIS");
        return;
      }

      await refreshAuth();
      setPayment(data.payment);
      if (data.instantConfirmed) {
        setConfirmedBooking(data.booking || null);
      } else if (data.expiresAt) {
        setQrRemainingMs(Math.max(0, new Date(data.expiresAt).getTime() - Date.now()));
      }
    } catch {
      setError("Network error while creating payment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatePayment = async () => {
    if (!payment) return;
    setSimulating(true);
    setError("");
    try {
      const res = await fetch(`/api/payments/${payment.id}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "GoPay (Sandbox)" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Simulation failed");
      } else {
        setPayment(data.payment);
        if (data.booking) setConfirmedBooking(data.booking);
        await refreshAuth();
      }
    } catch {
      setError("Network error");
    } finally {
      setSimulating(false);
    }
  };

  const handleSaveQrPng = () => {
    if (!qrDataUrl || !payment) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `sportlab-qris-${payment.invoiceNumber}.png`;
    a.click();
  };

  // Empty state (no hold and no membership plan)
  if (!hold && !plan && !payment) {
    return (
      <div className="w-full min-w-0">
        <FunnelStepper activeStep={3} />
        <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
          <QrCode className="w-14 h-14 text-[#ED187A] mx-auto" />
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {lang === "id" ? "Belum Ada Slot yang Dikunci" : "No Active Reservation Hold"}
          </h1>
          <p className="text-sm text-[#9CA3AF]">
            {lang === "id"
              ? "Pilih lapangan dan jam terlebih dahulu di halaman Reservasi Langsung, atau pilih paket Keanggotaan."
              : "Pick your court and time slot on Live Reservation first, or choose a Membership plan."}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/book" className="btn-primary px-6 inline-flex items-center text-sm">
              {t("nav.book")} →
            </Link>
            <Link href="/pricing?tab=memberships" className="btn-outline-light px-6 inline-flex items-center text-sm">
              {t("pricing.tabMemberships")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // POST-PAYMENT CONFIRMED STATE
  if (payment?.status === "PAID") {
    const sportColor = confirmedBooking
      ? SPORT_META[confirmedBooking.sport].color
      : "#ED187A";
    const shareText = confirmedBooking
      ? encodeURIComponent(
          `Game on at SportLab Arena! ${bi(confirmedBooking.courtName)} · ${confirmedBooking.date} ${confirmedBooking.startTime} to ${confirmedBooking.endTime} · Code: ${confirmedBooking.bookingCode}`
        )
      : "";

    return (
      <div className="w-full min-w-0">
        <FunnelStepper activeStep={3} />
        <div className="hero-plum-glow py-10 px-4 sm:px-6">
          <div className="mx-auto max-w-3xl surface-card p-6 sm:p-8 space-y-6 border-[#22C55E]/40">
            {/* Confetti dots banner */}
            <div className="flex flex-col items-center text-center space-y-2">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mb-1"
                style={{ backgroundColor: `${sportColor}26`, color: sportColor }}
              >
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 text-[#86EFAC] px-3 py-1 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                {payment.channelLabel} · {formatIDR(payment.totalOrderAmount)}
              </span>
              <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
                {t("checkout.confirmedTitle")}
              </h1>
              <p className="text-sm text-[#E5E7EB]">{t("checkout.confirmedSub")}</p>
            </div>

            {confirmedBooking ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-[#1B1B1B] rounded-2xl p-5">
                <div className="md:col-span-7 space-y-2.5 text-sm">
                  <p className="text-xs uppercase tracking-wider text-[#9CA3AF]">
                    {t("checkout.bookingCode")}
                  </p>
                  <p className="font-display font-black text-2xl text-[#DEE355] tracking-wider tabular-nums">
                    {confirmedBooking.bookingCode}
                  </p>
                  <p className="font-bold text-white text-base">
                    {bi(confirmedBooking.courtName)}
                  </p>
                  <p className="text-xs sm:text-sm text-[#E5E7EB]">
                    {formatDisplayDate(confirmedBooking.date, lang, true)} ·{" "}
                    {confirmedBooking.startTime} to {confirmedBooking.endTime} (
                    {confirmedBooking.durationMinutes} {t("pricing.min")})
                  </p>
                  {confirmedBooking.coachName && (
                    <p className="text-xs text-[#DEE355]">
                      Coach: {confirmedBooking.coachName}
                    </p>
                  )}
                  <p className="text-xs text-[#9CA3AF]">
                    Invoice: {payment.invoiceNumber} · {t("checkout.ppnIncluded")}
                  </p>
                </div>

                <div className="md:col-span-5 flex flex-col items-center">
                  <div className="bg-white p-3 rounded-2xl">
                    {passQrUrl && (
                      <img
                        src={passQrUrl}
                        alt={confirmedBooking.bookingCode}
                        className="w-40 h-40"
                      />
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-[#9CA3AF] mt-2">
                    {t("checkout.checkinPass")}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#1B1B1B] p-5 text-center space-y-1">
                <p className="font-bold text-white">
                  {plan ? bi(plan.name) : openPlay ? bi(openPlay.title) : payment.invoiceNumber}
                </p>
                <p className="text-xs text-[#86EFAC]">
                  {lang === "id"
                    ? "Aktif secara instan di akun pemain Anda."
                    : "Active immediately in your player portal."}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {confirmedBooking && (
                <>
                  <a
                    href={`/api/bookings/${confirmedBooking.id}/ics?lang=${lang}`}
                    className="btn-ghost-dark px-4 inline-flex items-center justify-center gap-1.5 text-xs"
                  >
                    <Calendar className="w-4 h-4 text-[#DEE355]" />
                    {t("checkout.downloadIcs")}
                  </a>
                  <a
                    href={`https://wa.me/?text=${shareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost-dark px-4 inline-flex items-center justify-center gap-1.5 text-xs"
                  >
                    <MessageCircle className="w-4 h-4 text-[#25D366]" />
                    {t("checkout.shareWhatsapp")}
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowReceipt(true)}
                className="btn-outline-light px-4 inline-flex items-center justify-center gap-1.5 text-xs cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                {t("checkout.viewReceipt")}
              </button>
              <Link
                href="/player/bookings"
                className="btn-primary px-4 inline-flex items-center justify-center text-xs"
              >
                {t("checkout.goToBookings")} →
              </Link>
            </div>
          </div>
        </div>

        <ReceiptModal
          open={showReceipt}
          onClose={() => setShowReceipt(false)}
          payment={payment}
          booking={confirmedBooking}
        />
      </div>
    );
  }

  const holdExpired = Boolean(hold && holdRemainingMs <= 0 && !payment);

  return (
    <div className="w-full min-w-0">
      <FunnelStepper activeStep={3} />

      {/* Hold Banner */}
      {hold && (
        <div
          className={`w-full border-b px-4 py-2.5 text-center text-xs sm:text-sm font-bold ${
            holdExpired
              ? "bg-[#EF4444]/20 border-[#EF4444]/40 text-[#FCA5A5]"
              : "bg-[#3A1A2B] border-[#ED187A]/40 text-white"
          }`}
        >
          {holdExpired ? (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span>{t("checkout.holdExpired")}</span>
              <Link href="/book" className="underline text-[#DEE355]">
                {t("checkout.findAnotherSlot")} →
              </Link>
            </div>
          ) : (
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Clock className="w-4 h-4 text-[#DEE355]" />
              {t("checkout.holdActive")}{" "}
              {court ? court.code : openPlay ? bi(openPlay.title) : "Slot"} ·{" "}
              {hold.date ? formatDisplayDate(hold.date, lang) : ""} · {hold.startTime} to{" "}
              {hold.endTime} · {t("checkout.expiresIn")}{" "}
              <span className="text-[#DEE355]">{formatCountdown(holdRemainingMs)}</span>
            </span>
          )}
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <h1 className="font-display font-black text-2xl sm:text-4xl text-white mb-6">
          {t("checkout.title")}
        </h1>

        {error && (
          <div className="mb-5 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5] text-sm px-4 py-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ACTIVE QRIS OR XENDIT INVOICE VIEW */}
        {payment && payment.status === "PENDING" ? (
          <div className="mx-auto max-w-xl">
            {payment.method === "invoice" ? (
              <div className="surface-card p-6 space-y-4 text-center">
                <h2 className="font-display font-bold text-xl text-white">
                  Xendit Invoice · {formatIDR(payment.amount)}
                </h2>
                <p className="text-sm text-[#9CA3AF]">{t("checkout.invoiceLimitNotice")}</p>
                {payment.sandboxMode && (
                  <div className="rounded-xl bg-[#DEE355]/15 border border-[#DEE355]/40 text-[#DEE355] text-xs font-bold px-3 py-2">
                    {t("checkout.sandboxBanner")}
                  </div>
                )}
                <div className="flex flex-col gap-2.5 pt-2">
                  {payment.sandboxMode ? (
                    <button
                      type="button"
                      disabled={simulating}
                      onClick={handleSimulatePayment}
                      className="btn-lime w-full text-sm cursor-pointer"
                    >
                      {simulating ? t("checkout.simulating") : "Simulate Xendit Invoice Payment"}
                    </button>
                  ) : (
                    <a
                      href={payment.xenditInvoiceUrl}
                      className="btn-primary w-full inline-flex items-center justify-center gap-2 text-sm"
                    >
                      <span>{t("checkout.payWithInvoice")}</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl p-[2px] bg-gradient-to-b from-[#ED187A] via-[#9C1B6D] to-[#3D0C24] magenta-glow">
                <div className="rounded-[22px] bg-[#141414] p-5 sm:p-7 space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#DEE355]">
                        {t("checkout.qrisTitle")}
                      </p>
                      <p className="text-base font-bold text-white">
                        {t("checkout.merchantName")}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="text-[11px] text-[#9CA3AF]">{t("checkout.expiresIn")}</p>
                      <p className="font-display font-extrabold text-lg text-[#DEE355]">
                        {formatCountdown(qrRemainingMs)}
                      </p>
                    </div>
                  </div>

                  {payment.sandboxMode && (
                    <div className="rounded-xl bg-[#DEE355]/15 border border-[#DEE355]/40 text-[#DEE355] text-xs font-bold px-3.5 py-2 flex items-center justify-between gap-2">
                      <span>{t("checkout.sandboxBanner")}</span>
                      <span>Test / Demo</span>
                    </div>
                  )}

                  {/* White QR Card with Quiet Zone */}
                  <div className="bg-white rounded-2xl p-4 sm:p-5 flex flex-col items-center text-[#0B0B0B]">
                    <div className="w-full flex items-center justify-between border-b border-gray-200 pb-2 mb-3">
                      <span className="font-display font-black text-base tracking-tight">
                        QRIS
                      </span>
                      <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-gray-100 text-gray-800">
                        GPN · Standard Nasional
                      </span>
                    </div>

                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="SportLab Xendit Dynamic QRIS"
                        style={{ width: "min(78vw, 300px)", height: "min(78vw, 300px)" }}
                        className="object-contain"
                      />
                    ) : (
                      <div className="w-60 h-60 flex items-center justify-center text-xs text-gray-500">
                        Generating QR...
                      </div>
                    )}

                    <div className="mt-3 text-center">
                      <p className="font-display font-black text-2xl tabular-nums text-[#0B0B0B]">
                        {formatIDR(payment.amount)}
                      </p>
                      <p className="text-[11px] text-gray-600 mt-0.5">
                        Ref: {payment.invoiceNumber}
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-center text-[#9CA3AF] leading-relaxed">
                    {t("checkout.supportedApps")}
                  </p>

                  <div className="rounded-xl bg-[#1B1B1B] border border-white/[0.06] p-3 text-xs text-[#E5E7EB]">
                    {t("checkout.mobilePayHint")}
                  </div>

                  {/* Sandbox Simulator Button */}
                  {payment.sandboxMode && (
                    <button
                      type="button"
                      disabled={simulating}
                      onClick={handleSimulatePayment}
                      className="btn-lime w-full flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {simulating ? t("checkout.simulating") : t("checkout.simulateBtn")}
                      </span>
                    </button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleSaveQrPng}
                      className="btn-outline-light px-4 inline-flex items-center justify-center gap-2 text-xs cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      {t("checkout.saveQr")}
                    </button>
                    <button
                      type="button"
                      disabled={checkingStatus}
                      onClick={async () => {
                        setCheckingStatus(true);
                        await pollStatus(payment.id);
                        setCheckingStatus(false);
                      }}
                      className="btn-ghost-dark px-4 inline-flex items-center justify-center gap-2 text-xs cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${checkingStatus ? "animate-spin" : ""}`} />
                      {t("checkout.checkStatus")}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    {qrRemainingMs <= 0 && !holdExpired && (
                      <button
                        type="button"
                        onClick={() => setPayment(null)}
                        className="text-[#DEE355] font-bold underline cursor-pointer"
                      >
                        {t("checkout.regenerateQr")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPayment(null)}
                      className="text-[#9CA3AF] hover:text-white ml-auto cursor-pointer"
                    >
                      {t("checkout.cancelPayment")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* PRE-PAYMENT FORM */
          <form onSubmit={handleGeneratePayment} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5 min-w-0">
              {/* 1. Booking Review */}
              <div className="surface-card p-5 space-y-4">
                <h2 className="font-bold text-base text-white">{t("checkout.reviewTitle")}</h2>

                {plan ? (
                  <div className="rounded-2xl bg-[#1B1B1B] p-4 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-white">{bi(plan.name)}</p>
                      <p className="text-xs text-[#9CA3AF]">
                        {lang === "id" ? "Keanggotaan Bulanan SportLab" : "SportLab Monthly Membership"}
                      </p>
                    </div>
                    <p className="font-display font-bold text-lg text-[#DEE355] tabular-nums">
                      {formatIDR(plan.price)}
                    </p>
                  </div>
                ) : hold?.kind === "open_play" && openPlay ? (
                  <div className="rounded-2xl bg-[#1B1B1B] p-4 space-y-1">
                    <p className="font-bold text-white">{bi(openPlay.title)}</p>
                    <p className="text-xs text-[#9CA3AF]">
                      {formatDisplayDate(openPlay.date, lang)} · {openPlay.startTime} to{" "}
                      {openPlay.endTime} · {bi(openPlay.courtName)}
                    </p>
                  </div>
                ) : (
                  court &&
                  hold && (
                    <div className="space-y-3">
                      <div className="rounded-2xl bg-[#1B1B1B] p-4 space-y-1">
                        <p className="font-bold text-white">{bi(court.name)}</p>
                        <p className="text-xs text-[#E5E7EB]">
                          {formatDisplayDate(hold.date!, lang, true)} · {hold.startTime} to{" "}
                          {hold.endTime} ({hold.durationMinutes} {t("pricing.min")})
                        </p>
                        {hold.coachId && (
                          <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between text-xs">
                            <span className="text-[#DEE355] font-semibold">
                              Coach Included ({formatIDR(hold.quote?.coachFee || 0)})
                            </span>
                            <button
                              type="button"
                              onClick={removeHoldCoach}
                              className="text-[#FCA5A5] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {t("checkout.remove")}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Quick Editable Rentals */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {pricing.rentals
                          .filter((r) => r.sport === court.sport || r.sport === "all")
                          .slice(0, 6)
                          .map((item) => {
                            const qty =
                              hold.rentals?.find((r) => r.itemId === item.id)?.qty || 0;
                            return (
                              <div
                                key={item.id}
                                className="rounded-xl bg-[#1B1B1B] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-white truncate">
                                    {bi(item.name)}
                                  </p>
                                  <p className="text-[11px] text-[#9CA3AF] tabular-nums">
                                    {formatIDR(item.price)}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => updateHoldRentals(item.id, -1)}
                                    className="w-7 h-7 rounded-full bg-[#141414] flex items-center justify-center text-white cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-4 text-center font-bold tabular-nums">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateHoldRentals(item.id, 1)}
                                    className="w-7 h-7 rounded-full bg-[#ED187A] flex items-center justify-center text-white cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )
                )}
              </div>

              {/* 2. Player Details */}
              <div className="surface-card p-5 space-y-4">
                <h2 className="font-bold text-base text-white">
                  {t("checkout.playerDetailsTitle")}
                </h2>

                {user ? (
                  <div className="rounded-2xl bg-[#1B1B1B] p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#9CA3AF]">{t("checkout.loggedInAs")}</p>
                      <p className="text-sm font-bold text-white">{user.name}</p>
                      <p className="text-xs text-[#9CA3AF]">
                        {user.email} · {user.phone}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#ED187A]/20 text-[#ED187A] px-3 py-1 text-xs font-bold uppercase">
                      {user.membershipTier}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                      <span>{t("checkout.guestAccountNote")}</span>
                      <Link href="/player/login" className="text-[#ED187A] font-bold shrink-0 ml-2">
                        {t("nav.playerLogin")} →
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs text-[#9CA3AF]">{t("checkout.fullName")}</span>
                        <input
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#9CA3AF]">{t("checkout.email")}</span>
                        <input
                          required
                          type="email"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#9CA3AF]">{t("checkout.whatsapp")}</span>
                        <input
                          required
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#9CA3AF]">{t("checkout.password")}</span>
                        <input
                          required
                          type="password"
                          minLength={6}
                          value={guestPassword}
                          onChange={(e) => setGuestPassword(e.target.value)}
                          className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#9CA3AF]">
                          {t("checkout.preferredSport")}
                        </span>
                        <select
                          value={guestSport}
                          onChange={(e) => setGuestSport(e.target.value as SportId)}
                          className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                        >
                          <option value="padel">Padel</option>
                          <option value="tennis">Tennis</option>
                          <option value="basketball">Basketball</option>
                          <option value="football">Football</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#9CA3AF]">{t("checkout.skillLevel")}</span>
                        <select
                          value={guestLevel}
                          onChange={(e) => setGuestLevel(Number(e.target.value))}
                          className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                        >
                          {[1.0, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.5, 7.0].map((v) => (
                            <option key={v} value={v}>
                              Level {v.toFixed(1)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                )}

                {/* Company receipt toggle */}
                <div className="pt-2 border-t border-white/[0.06] space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[#E5E7EB] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isCompany}
                      onChange={(e) => setIsCompany(e.target.checked)}
                      className="w-4 h-4 accent-[#ED187A]"
                    />
                    <Building2 className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                    <span>{t("checkout.companyToggle")}</span>
                  </label>
                  {isCompany && (
                    <input
                      placeholder={t("checkout.companyName")}
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                    />
                  )}
                </div>
              </div>

              {/* 3. Promo Code & 4. Wallet */}
              <div className="surface-card p-5 space-y-4">
                {hold?.kind === "court" && (
                  <div className="space-y-2">
                    <p className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Tag className="w-4 h-4 text-[#DEE355]" />
                      {t("checkout.promoTitle")}
                    </p>
                    <div className="flex gap-2">
                      <input
                        placeholder={t("checkout.promoPlaceholder")}
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="btn-outline-light px-5 text-xs shrink-0 cursor-pointer"
                      >
                        {t("checkout.apply")}
                      </button>
                    </div>
                    {promoMsg && (
                      <p
                        className={`text-xs ${
                          appliedPromo ? "text-[#86EFAC]" : "text-[#FCA5A5]"
                        }`}
                      >
                        {promoMsg}
                      </p>
                    )}
                  </div>
                )}

                {user && walletBalance > 0 && (
                  <div className="pt-3 border-t border-white/[0.06] space-y-2">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="flex items-center gap-2 text-sm font-bold text-white">
                        <Wallet className="w-4 h-4 text-[#DEE355]" />
                        {t("checkout.useWallet")} ({formatIDR(walletBalance)})
                      </span>
                      <input
                        type="checkbox"
                        checked={useWallet}
                        onChange={(e) => setUseWallet(e.target.checked)}
                        className="w-5 h-5 accent-[#ED187A]"
                      />
                    </label>
                    {useWallet && totalDue === 0 && (
                      <p className="text-xs text-[#86EFAC]">{t("checkout.walletCoversAll")}</p>
                    )}
                  </div>
                )}

                <label className="pt-3 border-t border-white/[0.06] flex items-start gap-2.5 text-xs text-[#E5E7EB] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={policyAgreed}
                    onChange={(e) => setPolicyAgreed(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#ED187A]"
                  />
                  <span>
                    {t("checkout.policyAgree")}{" "}
                    <Link
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#DEE355] underline hover:text-white"
                    >
                      {t("legal.termsTitle")}
                    </Link>{" "}
                    ·{" "}
                    <Link
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#DEE355] underline hover:text-white"
                    >
                      {t("legal.privacyTitle")}
                    </Link>
                  </span>
                </label>
              </div>
            </div>

            {/* Right: Itemized IDR Summary & Pay CTA */}
            <aside className="lg:col-span-5 sticky top-24">
              <div className="surface-card p-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-white">
                  {t("booking.summaryTitle")}
                </h2>

                <div className="space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#9CA3AF]">Subtotal</span>
                    <span className="font-semibold text-white">{formatIDR(baseOrderTotal)}</span>
                  </div>
                  {promoDiscount > 0 && (
                    <div className="flex justify-between text-[#86EFAC]">
                      <span>Promo ({appliedPromo?.code})</span>
                      <span>{formatIDR(-promoDiscount)}</span>
                    </div>
                  )}
                  {walletApplied > 0 && (
                    <div className="flex justify-between text-[#DEE355]">
                      <span>SportLab Wallet</span>
                      <span>{formatIDR(-walletApplied)}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-white/10 flex justify-between items-baseline">
                    <span className="font-bold text-white">
                      {lang === "id" ? "Total Bayar" : "Total Due"}
                    </span>
                    <span className="font-display font-black text-2xl text-[#DEE355]">
                      {formatIDR(totalDue)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9CA3AF]">{t("checkout.ppnIncluded")}</p>
                </div>

                {requiresInvoice && (
                  <div className="rounded-xl bg-[#0EABC6]/15 border border-[#0EABC6]/40 text-[#E5E7EB] text-xs p-3">
                    {t("checkout.invoiceLimitNotice")}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || holdExpired}
                  className="btn-primary w-full flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer disabled:opacity-40 tabular-nums"
                >
                  <QrCode className="w-4 h-4" />
                  <span>
                    {submitting
                      ? t("common.loading")
                      : totalDue === 0
                      ? t("checkout.confirmWithWallet")
                      : requiresInvoice
                      ? `${t("checkout.payWithInvoice")} · ${formatIDR(totalDue)}`
                      : `${t("checkout.generateQris")} · ${formatIDR(totalDue)}`}
                  </span>
                </button>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}

