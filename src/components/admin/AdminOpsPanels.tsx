"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Calendar,
  CheckCircle2,
  CloudRain,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { formatIDR, formatIDRCompact } from "@/lib/currency";
import { SPORT_META } from "@/lib/sports";
import { getJakartaDateStr } from "@/lib/time";
import { ActivityEvent, BlockItem, Booking, Court, PaymentRecord, SportId } from "@/lib/types";

export interface AdminOverviewData {
  role: "admin" | "staff";
  kpis: {
    todayRevenue: number;
    mtdRevenue: number;
    utilizationTodayPct: number;
    utilization7DayPct: number;
    bookingsTodayCount: number;
    activeMembers: number;
    totalPlayers: number;
    walletLiability: number;
  };
  charts: {
    revenueBySport: { sport: SportId; revenue: number }[];
    peakVsOffPeak: { peakHours: number; offPeakHours: number };
    topCourts: { name: string; sport: SportId; hours: number; revenue: number }[];
    heatmap: { day: string; hours: Record<number, number> }[];
  };
  activity: ActivityEvent[];
}

export function OverviewPanel({ data }: { data: AdminOverviewData }) {
  const { t, bi, lang } = useLanguage();
  const hoursCols = [6, 8, 10, 12, 14, 16, 17, 18, 19, 20, 21, 22];

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: t("admin.todayRevenue"), val: formatIDR(data.kpis.todayRevenue), color: "#DEE355" },
          { label: t("admin.mtdRevenue"), val: formatIDR(data.kpis.mtdRevenue), color: "#FFFFFF" },
          {
            label: t("admin.utilizationToday"),
            val: `${data.kpis.utilizationTodayPct}% (7d: ${data.kpis.utilization7DayPct}%)`,
            color: "#ED187A",
          },
          { label: t("admin.bookingsToday"), val: String(data.kpis.bookingsTodayCount), color: "#22C55E" },
          {
            label: t("admin.activeMembers"),
            val: `${data.kpis.activeMembers} / ${data.kpis.totalPlayers}`,
            color: "#0EABC6",
          },
          { label: t("admin.walletLiability"), val: formatIDR(data.kpis.walletLiability), color: "#FD8122" },
        ].map((k) => (
          <div key={k.label} className="surface-card p-4 sm:p-5">
            <p className="text-xs text-[#9CA3AF]">{k.label}</p>
            <p
              className="font-display font-extrabold text-lg sm:text-2xl mt-1 tabular-nums truncate"
              style={{ color: k.color }}
            >
              {k.val}
            </p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 surface-card p-5 space-y-3">
          <h3 className="font-bold text-sm sm:text-base text-white">
            {lang === "id" ? "Pendapatan per Cabang (7 Hari)" : "Revenue by Sport (7 Days)"}
          </h3>
          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.revenueBySport}>
                <XAxis dataKey="sport" stroke="#9CA3AF" fontSize={11} />
                <YAxis
                  stroke="#9CA3AF"
                  fontSize={11}
                  tickFormatter={(v) => formatIDRCompact(Number(v))}
                />
                <Tooltip
                  formatter={(v) => formatIDR(Number(v))}
                  contentStyle={{
                    backgroundColor: "#141414",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                  }}
                />
                <Bar dataKey="revenue" radius={[8, 8, 0, 0]}>
                  {data.charts.revenueBySport.map((entry) => (
                    <Cell key={entry.sport} fill={SPORT_META[entry.sport].color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 surface-card p-5 space-y-4">
          <h3 className="font-bold text-sm sm:text-base text-white">
            {lang === "id" ? "Peak vs Off Peak & Lapangan Terlaris" : "Peak vs Off Peak & Top Courts"}
          </h3>
          <div className="grid grid-cols-2 gap-2.5 text-center tabular-nums">
            <div className="rounded-xl bg-[#1B1B1B] p-3">
              <p className="text-[11px] text-[#FD8122] font-bold">Peak Hours</p>
              <p className="font-display font-extrabold text-xl text-white">
                {data.charts.peakVsOffPeak.peakHours}h
              </p>
            </div>
            <div className="rounded-xl bg-[#1B1B1B] p-3">
              <p className="text-[11px] text-[#86EFAC] font-bold">Off Peak Hours</p>
              <p className="font-display font-extrabold text-xl text-white">
                {data.charts.peakVsOffPeak.offPeakHours}h
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {data.charts.topCourts.map((tc) => (
              <div
                key={tc.name}
                className="flex items-center justify-between text-xs bg-[#1B1B1B] rounded-xl px-3 py-2"
              >
                <span className="font-semibold text-white truncate max-w-[180px]">{tc.name}</span>
                <span className="text-[#DEE355] font-bold tabular-nums">
                  {formatIDR(tc.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Utilization Heatmap */}
      <div className="surface-card p-5 space-y-3 overflow-x-auto">
        <h3 className="font-bold text-sm sm:text-base text-white">
          {lang === "id" ? "Peta Panas Okupansi (Hari x Jam)" : "Utilization Heatmap (Day x Hour)"}
        </h3>
        <div className="min-w-[540px]">
          <div className="grid grid-cols-[90px_repeat(12,1fr)] gap-1 text-[10px] text-[#9CA3AF] mb-1">
            <span>Date</span>
            {hoursCols.map((h) => (
              <span key={h} className="text-center tabular-nums">
                {String(h).padStart(2, "0")}
              </span>
            ))}
          </div>
          {data.charts.heatmap.map((row) => (
            <div key={row.day} className="grid grid-cols-[90px_repeat(12,1fr)] gap-1 mb-1">
              <span className="text-[11px] text-[#E5E7EB] tabular-nums">{row.day.slice(5)}</span>
              {hoursCols.map((h) => {
                const count = row.hours[h] || 0;
                const bg =
                  count === 0
                    ? "#1B1B1B"
                    : count <= 2
                    ? "#3A1A2B"
                    : count <= 4
                    ? "#9C1B6D"
                    : "#ED187A";
                return (
                  <div
                    key={h}
                    title={`${row.day} ${h}:00 · ${count} courts`}
                    className="h-6 rounded flex items-center justify-center text-[10px] font-bold tabular-nums"
                    style={{ backgroundColor: bg }}
                  >
                    {count > 0 ? count : ""}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Live Activity Feed */}
      <div className="surface-card p-5 space-y-3">
        <h3 className="font-bold text-sm sm:text-base text-white">{t("admin.activityFeed")}</h3>
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {data.activity.map((ev) => (
            <div
              key={ev.id}
              className="rounded-xl bg-[#1B1B1B] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
            >
              <div>
                <p className="font-bold text-white">{bi(ev.title)}</p>
                <p className="text-[#9CA3AF]">{bi(ev.detail)}</p>
              </div>
              <span className="text-[10px] text-[#9CA3AF] shrink-0 tabular-nums">
                {ev.createdAt.slice(0, 16).replace("T", " ")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LiveGridPanel({
  onNotify,
  onRefreshOverview,
}: {
  onNotify: (msg: string) => void;
  onRefreshOverview: () => void;
}) {
  const { t, bi, lang } = useLanguage();
  const [date, setDate] = useState(getJakartaDateStr(0));
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blocks, setBlocks] = useState<BlockItem[]>([]);
  const [codeInput, setCodeInput] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [coachNoteInput, setCoachNoteInput] = useState("");
  const [extendQr, setExtendQr] = useState<{ payment: PaymentRecord; qrImg: string } | null>(null);

  const loadGrid = async (targetDate: string) => {
    const res = await fetch(`/api/admin/grid?date=${targetDate}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setBookings(d.bookings || []);
      setBlocks(d.blocks || []);
    }
  };

  useEffect(() => {
    loadGrid(date);
  }, [date]);

  const handleCheckInCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    const res = await fetch("/api/admin/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingCode: codeInput.trim() }),
    });
    const d = await res.json();
    if (res.ok) {
      onNotify(
        `Checked in ${d.booking.playerName} (${d.booking.bookingCode}) at ${bi(d.booking.courtName)}`
      );
      setCodeInput("");
      loadGrid(date);
      onRefreshOverview();
    } else {
      onNotify(d.error || "Code not found");
    }
  };

  const handleBookingAction = async (
    bookingId: string,
    action: "checkin" | "no_show" | "cancel_refund" | "extend_30" | "coach_note"
  ) => {
    const res = await fetch(`/api/admin/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, coachNote: coachNoteInput }),
    });
    const d = await res.json();
    if (!res.ok) {
      onNotify(d.error || "Action failed");
      return;
    }
    if (action === "extend_30" && d.extendPayment && d.qrString) {
      const qrImg = await QRCode.toDataURL(d.qrString, { width: 220, margin: 2 });
      setExtendQr({ payment: d.extendPayment, qrImg });
      onNotify("Extend 30 min QRIS generated");
    } else {
      onNotify(`Booking updated (${action})`);
      setSelectedBooking(d.booking || null);
      loadGrid(date);
      onRefreshOverview();
    }
  };

  return (
    <div className="space-y-5">
      {/* Check In by Booking Code Box */}
      <form
        onSubmit={handleCheckInCode}
        className="surface-card p-4 sm:p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
      >
        <label className="flex-1 block">
          <span className="text-xs font-bold text-[#DEE355] flex items-center gap-1.5">
            <QrCode className="w-3.5 h-3.5" />
            {t("admin.checkinByCode")}
          </span>
          <input
            placeholder="SL-PDL-7K2Q"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white uppercase"
          />
        </label>
        <button type="submit" className="btn-lime px-6 text-sm cursor-pointer">
          {t("admin.checkinBtn")}
        </button>
        <label className="block sm:w-44">
          <span className="text-xs text-[#9CA3AF] flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {t("home.dateLabel")}
          </span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
          />
        </label>
      </form>

      {/* Active Blocks for Day */}
      {blocks.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {blocks.map((blk) => (
            <span
              key={blk.id}
              className="rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3 py-1 text-xs font-bold text-[#FCA5A5]"
            >
              {blk.courtId} · {blk.startTime} to {blk.endTime} · {bi(blk.label)}
            </span>
          ))}
        </div>
      )}

      {/* Bookings List / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {bookings.length === 0 ? (
          <div className="md:col-span-2 surface-card p-8 text-center text-sm text-[#9CA3AF]">
            {lang === "id" ? "Belum ada pemesanan pada tanggal ini." : "No bookings on this date."}
          </div>
        ) : (
          bookings.map((b) => {
            const sm = SPORT_META[b.sport];
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBooking(b);
                  setCoachNoteInput(b.coachNote || "");
                  setExtendQr(null);
                }}
                className="text-left surface-card hover:bg-[#1B1B1B] p-4 space-y-2 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: sm.bgSoft, color: sm.color }}
                  >
                    {bi(b.courtName)}
                  </span>
                  <span className="text-xs font-bold text-[#DEE355] tabular-nums">
                    {b.bookingCode}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-white">{b.playerName}</p>
                  <span className="text-xs uppercase font-bold text-[#86EFAC]">
                    {b.status.replace("_", " ")}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#9CA3AF] tabular-nums">
                  <span>
                    {b.startTime} to {b.endTime} ({b.durationMinutes} min)
                  </span>
                  <span className="text-white font-semibold">{formatIDR(b.totalValue)}</span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
          <div className="w-[calc(100vw-24px)] max-w-lg max-h-[90dvh] overflow-y-auto bg-[#141414] border border-white/15 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">
                {selectedBooking.bookingCode} · {bi(selectedBooking.courtName)}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="w-9 h-9 rounded-full bg-[#1B1B1B] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#1B1B1B] p-4 text-xs sm:text-sm space-y-1">
              <p className="font-bold text-white">{selectedBooking.playerName}</p>
              <p className="text-[#9CA3AF]">
                {selectedBooking.playerEmail} · {selectedBooking.playerPhone}
              </p>
              <p className="text-[#E5E7EB]">
                {selectedBooking.date} · {selectedBooking.startTime} to {selectedBooking.endTime}
              </p>
              <p className="text-[#DEE355] font-bold">
                {formatIDR(selectedBooking.totalValue)} · {selectedBooking.paymentMethodLabel}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleBookingAction(selectedBooking.id, "checkin")}
                className="btn-lime text-xs cursor-pointer"
              >
                {t("admin.checkinBtn")}
              </button>
              <button
                type="button"
                onClick={() => handleBookingAction(selectedBooking.id, "no_show")}
                className="btn-ghost-dark text-xs cursor-pointer"
              >
                {t("admin.markNoShow")}
              </button>
              <button
                type="button"
                onClick={() => handleBookingAction(selectedBooking.id, "extend_30")}
                className="btn-outline-light text-xs cursor-pointer"
              >
                {t("admin.extend30")}
              </button>
              <button
                type="button"
                onClick={() => handleBookingAction(selectedBooking.id, "cancel_refund")}
                className="rounded-full bg-[#EF4444]/20 text-[#FCA5A5] min-h-[44px] text-xs font-bold cursor-pointer"
              >
                {t("admin.cancelRefund")}
              </button>
            </div>

            {extendQr && (
              <div className="rounded-2xl bg-white text-[#0B0B0B] p-4 text-center space-y-2">
                <p className="text-xs font-extrabold">
                  Extend 30 min QRIS · {formatIDR(extendQr.payment.amount)}
                </p>
                <img src={extendQr.qrImg} alt="Extend QRIS" className="w-44 h-44 mx-auto" />
                {extendQr.payment.sandboxMode && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/payments/${extendQr.payment.id}/simulate`, {
                        method: "POST",
                      });
                      setExtendQr(null);
                      onNotify("30 min extension paid and confirmed!");
                      loadGrid(date);
                    }}
                    className="btn-primary px-4 text-xs cursor-pointer"
                  >
                    Simulate QRIS Paid
                  </button>
                )}
              </div>
            )}

            {/* Coach Session Notes */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <label className="block">
                <span className="text-xs text-[#9CA3AF]">
                  {lang === "id" ? "Catatan Sesi Pelatih (tampil di portal pemain)" : "Coach Session Note (visible to player)"}
                </span>
                <textarea
                  rows={2}
                  value={coachNoteInput}
                  onChange={(e) => setCoachNoteInput(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-[#1B1B1B] border border-white/10 p-2.5 text-xs text-white"
                />
              </label>
              <button
                type="button"
                onClick={() => handleBookingAction(selectedBooking.id, "coach_note")}
                className="btn-ghost-dark px-4 text-xs cursor-pointer"
              >
                {t("common.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function WalkInPanel({
  courts,
  onNotify,
  onRefreshOverview,
}: {
  courts: Court[];
  onNotify: (msg: string) => void;
  onRefreshOverview: () => void;
}) {
  const { bi, lang } = useLanguage();
  const [courtId, setCourtId] = useState(courts[0]?.id || "padel_p1");
  const [date, setDate] = useState(getJakartaDateStr(0));
  const [startTime, setStartTime] = useState("15:00");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("+62 ");
  const [paymentMethod, setPaymentMethod] = useState<"qris" | "cash" | "complimentary">("qris");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [walkinQr, setWalkinQr] = useState<{ payment: PaymentRecord; qrImg: string } | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setWalkinQr(null);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtId,
          date,
          startTime,
          durationMinutes,
          customerName,
          customerPhone,
          paymentMethod,
          notes,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        onNotify(d.error || "Walk in creation failed");
        return;
      }
      if (d.requiresQris && d.qrString) {
        const qrImg = await QRCode.toDataURL(d.qrString, { width: 260, margin: 2 });
        setWalkinQr({ payment: d.payment, qrImg });
        onNotify("Walk in QRIS generated. Show QR to customer.");
      } else {
        onNotify(`Walk in confirmed! Code: ${d.booking.bookingCode}`);
        setCustomerName("");
        setNotes("");
        onRefreshOverview();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form onSubmit={handleCreate} className="lg:col-span-7 surface-card p-5 space-y-4">
        <h2 className="font-display font-bold text-lg text-white">
          {lang === "id" ? "Buat Pemesanan Walk In / Telepon" : "Create Walk In / Phone Booking"}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Court</span>
            <select
              value={courtId}
              onChange={(e) => setCourtId(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            >
              {courts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {bi(c.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Start Time</span>
            <select
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            >
              {[
                "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00",
                "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00",
              ].map((tm) => (
                <option key={tm} value={tm}>
                  {tm}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Duration</span>
            <select
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            >
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
              <option value={120}>120 min</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Customer Name</span>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">WhatsApp / Phone</span>
            <input
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["qris", "cash", "complimentary"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPaymentMethod(m)}
              className={`rounded-full px-4 min-h-[42px] text-xs font-bold uppercase cursor-pointer ${
                paymentMethod === m
                  ? "bg-[#ED187A] text-white"
                  : "bg-[#1B1B1B] text-[#E5E7EB]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <label className="block">
          <span className="text-xs text-[#9CA3AF]">
            {paymentMethod === "complimentary" ? "Complimentary Reason (Required)" : "Notes (Optional)"}
          </span>
          <input
            required={paymentMethod === "complimentary"}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
          />
        </label>

        <button
          type="submit"
          disabled={busy}
          className="btn-primary w-full text-sm cursor-pointer"
        >
          {busy ? "Processing..." : "Create Walk In Booking"}
        </button>
      </form>

      <div className="lg:col-span-5 surface-card p-5 text-center space-y-3">
        <h3 className="font-bold text-base text-white">Front Desk Customer QRIS</h3>
        {walkinQr ? (
          <>
            <div className="bg-white rounded-2xl p-4 inline-block text-[#0B0B0B]">
              <img src={walkinQr.qrImg} alt="Walk In QRIS" className="w-56 h-56 mx-auto" />
              <p className="font-display font-black text-xl mt-2">
                {formatIDR(walkinQr.payment.amount)}
              </p>
            </div>
            {walkinQr.payment.sandboxMode && (
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch(`/api/payments/${walkinQr.payment.id}/simulate`, {
                    method: "POST",
                  });
                  const d = await res.json();
                  if (res.ok) {
                    onNotify(`Walk in QRIS paid! Booking code: ${d.booking?.bookingCode || "Confirmed"}`);
                    setWalkinQr(null);
                    setCustomerName("");
                    onRefreshOverview();
                  }
                }}
                className="btn-lime w-full text-xs cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 inline mr-1.5" />
                Simulate Walk In QRIS Payment
              </button>
            )}
          </>
        ) : (
          <p className="text-xs text-[#9CA3AF] py-10">
            Select QRIS payment on the left to display a live scannable QR code on the Front Desk tablet.
          </p>
        )}
      </div>
    </div>
  );
}

export function BlocksPanel({
  courts,
  onNotify,
  onRefreshOverview,
}: {
  courts: Court[];
  onNotify: (msg: string) => void;
  onRefreshOverview: () => void;
}) {
  const { bi, t } = useLanguage();
  const [blocks, setBlocks] = useState<BlockItem[]>([]);
  const [selectedCourts, setSelectedCourts] = useState<string[]>(["padel_p2"]);
  const [date, setDate] = useState(getJakartaDateStr(1));
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("12:00");
  const [reason, setReason] = useState<BlockItem["reason"]>("maintenance");
  const [labelEn, setLabelEn] = useState("Scheduled Court Maintenance");
  const [labelId, setLabelId] = useState("Perawatan Lapangan Terjadwal");
  const [repeatWeeks, setRepeatWeeks] = useState(1);

  const loadBlocks = async () => {
    const res = await fetch("/api/admin/blocks", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setBlocks(d.blocks || []);
    }
  };

  useEffect(() => {
    loadBlocks();
  }, []);

  const toggleCourt = (id: string) => {
    setSelectedCourts((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCourts.length === 0) return;
    const res = await fetch("/api/admin/blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courtIds: selectedCourts,
        date,
        startTime,
        endTime,
        reason,
        labelId,
        labelEn,
        repeatWeeks,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      onNotify(
        reason === "rained_out"
          ? `Outdoor Rained Out applied · ${d.rainedOutCount} booking(s) refunded 100% to wallet`
          : `Created ${d.createdBlocks.length} court block(s)`
      );
      loadBlocks();
      onRefreshOverview();
    } else {
      onNotify(d.error || "Failed to create block");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/blocks?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      onNotify("Block removed and slots released");
      loadBlocks();
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-lg text-white">
            Court Blocks, Maintenance &amp; Rain Policy
          </h2>
          <button
            type="button"
            onClick={() => {
              setReason("rained_out");
              setSelectedCourts(["tennis_t1"]);
              setStartTime("17:00");
              setEndTime("18:00");
              setLabelEn("Rained Out · Outdoor Court");
              setLabelId("Hujan Deras · Lapangan Outdoor");
            }}
            className="rounded-full bg-[#0EABC6]/20 border border-[#0EABC6]/50 text-[#0EABC6] px-4 min-h-[38px] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CloudRain className="w-4 h-4" />
            {t("admin.rainOutBtn")}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {courts.map((c) => {
            const active = selectedCourts.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCourt(c.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  active ? "bg-[#ED187A] text-white" : "bg-[#1B1B1B] text-[#9CA3AF]"
                }`}
              >
                {c.code}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Start</span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">End</span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Reason</span>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as BlockItem["reason"])}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            >
              <option value="maintenance">Maintenance</option>
              <option value="tournament">Tournament</option>
              <option value="academy">Academy</option>
              <option value="private_event">Private Event</option>
              <option value="rained_out">Rained Out (Auto Refund)</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Label (EN)</span>
            <input
              required
              value={labelEn}
              onChange={(e) => setLabelEn(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Label (ID)</span>
            <input
              required
              value={labelId}
              onChange={(e) => setLabelId(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Repeat Weeks</span>
            <input
              type="number"
              min={1}
              max={8}
              value={repeatWeeks}
              onChange={(e) => setRepeatWeeks(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
        </div>

        <button type="submit" className="btn-primary px-6 text-sm inline-flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-4 h-4" />
          Apply Block
        </button>
      </form>

      <div className="space-y-2">
        {blocks.map((blk) => (
          <div
            key={blk.id}
            className="surface-card p-4 flex items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <div>
              <p className="font-bold text-white">
                {blk.courtId} · {bi(blk.label)}
              </p>
              <p className="text-xs text-[#9CA3AF]">
                {blk.date} · {blk.startTime} to {blk.endTime} · {blk.reason.toUpperCase()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(blk.id)}
              className="w-10 h-10 rounded-full bg-[#1B1B1B] hover:bg-[#EF4444]/20 text-[#FCA5A5] flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// Keep unused Search icon lint clean
void Search;

