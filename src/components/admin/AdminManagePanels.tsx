"use client";

import React, { useEffect, useState } from "react";
import {
  Copy,
  Download,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { formatIDR } from "@/lib/currency";
import { getJakartaDateStr } from "@/lib/time";
import {
  Booking,
  Coach,
  CorporateInquiry,
  Court,
  CourtTypeId,
  MembershipTier,
  OpenPlaySession,
  PaymentRecord,
  Player,
  PricingConfig,
  PromoCode,
  SiteConfig,
  SportId,
  WalletEntry,
} from "@/lib/types";

export function PricingPromosPanel({ onNotify }: { onNotify: (msg: string) => void }) {
  const { bi } = useLanguage();
  const [pricing, setPricing] = useState<PricingConfig | null>(null);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [newPromo, setNewPromo] = useState({
    code: "",
    type: "percent" as "percent" | "fixed",
    value: 15,
    minSpend: 0,
    offPeakOnly: false,
    newUsersOnly: false,
    validFrom: "2026-01-01",
    validUntil: "2027-12-31",
    maxUses: 200,
    descriptionId: "Promo spesial SportLab",
    descriptionEn: "SportLab special promo",
  });

  const load = async () => {
    const [pr, pm] = await Promise.all([
      fetch("/api/admin/pricing", { cache: "no-store" }),
      fetch("/api/admin/promos", { cache: "no-store" }),
    ]);
    if (pr.ok) {
      const d = await pr.json();
      setPricing(d.pricing);
      setHolidays(d.holidays || []);
    }
    if (pm.ok) {
      const d = await pm.json();
      setPromos(d.promos || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!pricing) return <div className="p-8 text-sm text-[#9CA3AF]">Loading pricing...</div>;

  const updateRate = (ct: CourtTypeId, band: "off_peak" | "peak" | "weekend", val: number) => {
    setPricing({
      ...pricing,
      rates: {
        ...pricing.rates,
        [ct]: { ...pricing.rates[ct], [band]: Math.max(0, Math.round(val)) },
      },
    });
  };

  const savePricing = async () => {
    const res = await fetch("/api/admin/pricing", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pricing, holidays }),
    });
    if (res.ok) onNotify("Pricing rules saved! Live across /pricing, /book, and /checkout.");
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/promos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newPromo, active: true }),
    });
    if (res.ok) {
      onNotify(`Promo ${newPromo.code.toUpperCase()} saved`);
      setNewPromo({ ...newPromo, code: "" });
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-lg text-white">Court Hourly Rates (IDR)</h2>
          <button
            type="button"
            onClick={savePricing}
            className="btn-primary px-5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Pricing Rules
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-white/10">
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Early Bird Discount (%)</span>
            <input
              type="number"
              value={pricing.earlyBirdDiscountPct}
              onChange={(e) =>
                setPricing({ ...pricing, earlyBirdDiscountPct: Number(e.target.value) })
              }
              className="mt-1 w-full min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Peak Start Hour (WIB)</span>
            <input
              type="number"
              value={pricing.peakStartHour}
              onChange={(e) => setPricing({ ...pricing, peakStartHour: Number(e.target.value) })}
              className="mt-1 w-full min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Holiday Count</span>
            <div className="mt-1 min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 flex items-center text-sm text-[#DEE355] font-bold">
              {holidays.length} Indonesian Public Holidays
            </div>
          </label>
        </div>

        <div className="space-y-2.5">
          {Object.values(pricing.rates).map((r) => (
            <div
              key={r.courtType}
              className="rounded-xl bg-[#1B1B1B] p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
            >
              <div className="md:col-span-3">
                <p className="text-xs font-bold text-white">{bi(r.name)}</p>
                <p className="text-[11px] text-[#9CA3AF]">{r.courtsLabel}</p>
              </div>
              <label className="md:col-span-3 block">
                <span className="text-[10px] text-[#86EFAC]">Off Peak (IDR)</span>
                <input
                  type="number"
                  step={5000}
                  value={r.off_peak}
                  onChange={(e) => updateRate(r.courtType, "off_peak", Number(e.target.value))}
                  className="w-full min-h-[38px] rounded-lg bg-[#141414] border border-white/10 px-2.5 text-xs text-white tabular-nums"
                />
              </label>
              <label className="md:col-span-3 block">
                <span className="text-[10px] text-[#FD8122]">Peak (IDR)</span>
                <input
                  type="number"
                  step={5000}
                  value={r.peak}
                  onChange={(e) => updateRate(r.courtType, "peak", Number(e.target.value))}
                  className="w-full min-h-[38px] rounded-lg bg-[#141414] border border-white/10 px-2.5 text-xs text-white tabular-nums"
                />
              </label>
              <label className="md:col-span-3 block">
                <span className="text-[10px] text-[#ED187A]">Weekend (IDR)</span>
                <input
                  type="number"
                  step={5000}
                  value={r.weekend}
                  onChange={(e) => updateRate(r.courtType, "weekend", Number(e.target.value))}
                  className="w-full min-h-[38px] rounded-lg bg-[#141414] border border-white/10 px-2.5 text-xs text-white tabular-nums"
                />
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Promo Codes */}
      <div className="surface-card p-5 space-y-4">
        <h2 className="font-display font-bold text-lg text-white">Promo Codes</h2>
        <div className="space-y-2">
          {promos.map((p) => (
            <div
              key={p.code}
              className="rounded-xl bg-[#1B1B1B] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-bold text-[#DEE355]">{p.code}</p>
                <p className="text-[#9CA3AF]">
                  {p.type === "percent" ? `${p.value}% off` : formatIDR(p.value)} · Used{" "}
                  {p.usedCount}/{p.maxUses} · {bi(p.description)}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/promos?code=${p.code}`, { method: "DELETE" });
                  onNotify(`Deleted promo ${p.code}`);
                  load();
                }}
                className="w-9 h-9 rounded-full bg-[#141414] text-[#FCA5A5] flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreatePromo} className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            required
            placeholder="CODE (e.g. NIGHT15)"
            value={newPromo.code}
            onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
            className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white uppercase"
          />
          <select
            value={newPromo.type}
            onChange={(e) =>
              setNewPromo({ ...newPromo, type: e.target.value as "percent" | "fixed" })
            }
            className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed IDR</option>
          </select>
          <input
            type="number"
            value={newPromo.value}
            onChange={(e) => setNewPromo({ ...newPromo, value: Number(e.target.value) })}
            className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
          />
          <button type="submit" className="btn-lime text-xs cursor-pointer">
            <Plus className="w-3.5 h-3.5 inline mr-1" />
            Add Promo
          </button>
        </form>
      </div>
    </div>
  );
}

export function CoachesAdminPanel({
  isAdmin,
  onNotify,
}: {
  isAdmin: boolean;
  onNotify: (msg: string) => void;
}) {
  const { bi } = useLanguage();
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [name, setName] = useState("");
  const [sport, setSport] = useState<SportId>("padel");
  const [rate, setRate] = useState(450_000);
  const [titleEn, setTitleEn] = useState("Certified Coach");
  const [titleId, setTitleId] = useState("Pelatih Bersertifikat");

  const load = async () => {
    const res = await fetch("/api/admin/coaches", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setCoaches(d.coaches || []);
    }
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {coaches.map((c) => (
          <div key={c.id} className="surface-card p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">{c.name}</p>
              <p className="text-xs text-[#9CA3AF]">
                {bi(c.title)} · {c.sports.join(", ")}
              </p>
              <p className="text-xs font-bold text-[#DEE355] tabular-nums mt-1">
                {formatIDR(c.hourlyRate)} / hr
              </p>
            </div>
            <span className="rounded-full bg-[#22C55E]/15 text-[#86EFAC] px-2.5 py-1 text-[10px] font-bold">
              {c.active ? "ACTIVE" : "INACTIVE"}
            </span>
          </div>
        ))}
      </div>

      {isAdmin && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/admin/coaches", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name,
                sports: [sport],
                titleId,
                titleEn,
                bioId: `Pelatih profesional ${sport} di SportLab Arena Jakarta.`,
                bioEn: `Professional ${sport} coach at SportLab Arena Jakarta.`,
                hourlyRate: rate,
                certifications: ["SportLab Certified"],
                languages: ["ID", "EN"],
              }),
            });
            if (res.ok) {
              onNotify(`Coach ${name} added`);
              setName("");
              load();
            }
          }}
          className="surface-card p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <input
            required
            placeholder="Coach Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
          />
          <select
            value={sport}
            onChange={(e) => setSport(e.target.value as SportId)}
            className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
          >
            <option value="padel">Padel</option>
            <option value="tennis">Tennis</option>
            <option value="basketball">Basketball</option>
            <option value="football">Football</option>
          </select>
          <input
            type="number"
            step={25000}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
          />
          <input
            value={titleEn}
            onChange={(e) => {
              setTitleEn(e.target.value);
              setTitleId(e.target.value);
            }}
            placeholder="Title"
            className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
          />
          <button type="submit" className="btn-primary text-xs cursor-pointer">
            Add Coach
          </button>
        </form>
      )}
    </div>
  );
}

type EnrichedPlayer = Omit<Player, "passwordHash"> & {
  walletBalance: number;
  walletLedger: WalletEntry[];
  bookingsCount: number;
  recentBookings: Booking[];
  recentPayments: PaymentRecord[];
};

export function PlayersAdminPanel({
  isAdmin,
  onNotify,
  onRefreshOverview,
}: {
  isAdmin: boolean;
  onNotify: (msg: string) => void;
  onRefreshOverview: () => void;
}) {
  const [query, setQuery] = useState("");
  const [players, setPlayers] = useState<EnrichedPlayer[]>([]);
  const [selected, setSelected] = useState<EnrichedPlayer | null>(null);
  const [walletAmt, setWalletAmt] = useState(100_000);
  const [walletNote, setWalletNote] = useState("Loyalty bonus credit");

  const load = async (q = "") => {
    const res = await fetch(`/api/admin/players?q=${encodeURIComponent(q)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = await res.json();
      setPlayers(d.players || []);
      if (selected) {
        const updated = (d.players || []).find((p: EnrichedPlayer) => p.id === selected.id);
        if (updated) setSelected(updated);
      }
    }
  };

  useEffect(() => {
    load(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          placeholder="Search players by name, email, phone..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full min-h-[44px] rounded-full bg-[#141414] border border-white/10 pl-10 pr-4 text-sm text-white"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6 space-y-2">
          {players.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p)}
              className={`w-full text-left surface-card p-4 flex items-center justify-between gap-3 cursor-pointer ${
                selected?.id === p.id ? "border-[#ED187A]" : ""
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{p.name}</p>
                <p className="text-xs text-[#9CA3AF] truncate">{p.email}</p>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <p className="text-xs font-bold text-[#DEE355]">{formatIDR(p.walletBalance)}</p>
                <span className="text-[10px] uppercase font-bold text-[#ED187A]">
                  {p.membershipTier} · {p.bookingsCount} bkgs
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-6 surface-card p-5 space-y-4">
          {!selected ? (
            <p className="text-xs text-[#9CA3AF] py-8 text-center">
              Select a player to inspect bookings, wallet ledger, and membership tier.
            </p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-lg text-white">{selected.name}</h3>
                  <p className="text-xs text-[#9CA3AF]">
                    {selected.email} · {selected.phone}
                  </p>
                </div>
                <span className="rounded-full bg-[#DEE355] text-[#0B0B0B] px-3 py-1 text-xs font-extrabold tabular-nums">
                  {formatIDR(selected.walletBalance)}
                </span>
              </div>

              {isAdmin && (
                <>
                  {/* Manual Wallet Adjustment */}
                  <div className="rounded-2xl bg-[#1B1B1B] p-4 space-y-2.5">
                    <p className="text-xs font-bold text-[#DEE355] flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5" />
                      Manual Wallet Adjustment (IDR)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="number"
                        step={25000}
                        value={walletAmt}
                        onChange={(e) => setWalletAmt(Number(e.target.value))}
                        className="min-h-[40px] rounded-xl bg-[#141414] border border-white/10 px-3 text-xs text-white tabular-nums"
                      />
                      <input
                        value={walletNote}
                        onChange={(e) => setWalletNote(e.target.value)}
                        placeholder="Audit note..."
                        className="min-h-[40px] rounded-xl bg-[#141414] border border-white/10 px-3 text-xs text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(`/api/admin/players/${selected.id}/wallet`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ amount: walletAmt, note: walletNote }),
                        });
                        if (res.ok) {
                          onNotify(
                            `Wallet adjusted by ${formatIDR(walletAmt)} for ${selected.name}`
                          );
                          load(query);
                          onRefreshOverview();
                        }
                      }}
                      className="btn-lime w-full text-xs cursor-pointer"
                    >
                      Apply Wallet Adjustment
                    </button>
                  </div>

                  {/* Change Membership Tier */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#9CA3AF]">Membership Tier</span>
                    <select
                      value={selected.membershipTier}
                      onChange={async (e) => {
                        const tier = e.target.value as MembershipTier;
                        const res = await fetch("/api/admin/players", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ playerId: selected.id, membershipTier: tier }),
                        });
                        if (res.ok) {
                          onNotify(`Updated ${selected.name} to ${tier.toUpperCase()}`);
                          load(query);
                        }
                      }}
                      className="min-h-[38px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
                    >
                      <option value="free">Free</option>
                      <option value="club">Club Member</option>
                      <option value="elite">Elite Member</option>
                      <option value="corporate">Corporate Club</option>
                    </select>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#9CA3AF]">Recent Bookings</p>
                {selected.recentBookings.slice(0, 4).map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl bg-[#1B1B1B] px-3 py-2 text-xs flex justify-between"
                  >
                    <span>
                      {b.bookingCode} · {b.date} {b.startTime}
                    </span>
                    <span className="text-[#DEE355]">{formatIDR(b.totalValue)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function PaymentsLedgerPanel({
  isAdmin,
  onNotify,
}: {
  isAdmin: boolean;
  onNotify: (msg: string) => void;
}) {
  const { t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [xenditMode, setXenditMode] = useState("sandbox_fallback");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [settlements, setSettlements] = useState<{ date: string; count: number; totalIdr: number }[]>([]);

  const load = async (st = statusFilter) => {
    const res = await fetch(`/api/admin/payments?status=${st}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setXenditMode(d.xenditMode);
      setWebhookUrl(d.webhookUrl);
      setPayments(d.payments || []);
      setSettlements(d.settlements || []);
    }
  };

  useEffect(() => {
    load(statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const exportCsv = () => {
    const rows = [
      ["Invoice", "PaymentId", "Player", "Channel", "AmountIDR", "Status", "CreatedAt"],
      ...payments.map((p) => [
        p.invoiceNumber,
        p.id,
        p.playerName,
        p.channelLabel,
        String(p.amount),
        p.status,
        p.createdAt,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sportlab-qris-ledger-${getJakartaDateStr(0)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Xendit Status Card */}
      <div className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="rounded-full bg-[#DEE355]/20 text-[#DEE355] px-3 py-1 text-[11px] font-bold uppercase">
            Xendit Mode: {xenditMode.replace("_", " ")}
          </span>
          <p className="text-xs text-[#9CA3AF] break-all pt-1">
            Webhook URL: <span className="text-white font-semibold">{webhookUrl}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(webhookUrl);
              onNotify("Webhook URL copied");
            }}
            className="btn-ghost-dark px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Webhook
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="btn-outline-light px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t("admin.exportCsv")}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {["ALL", "PAID", "PENDING", "EXPIRED", "REFUNDED_TO_WALLET"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3.5 min-h-[38px] text-xs font-bold cursor-pointer ${
              statusFilter === st ? "bg-white text-[#0B0B0B]" : "bg-[#141414] text-[#9CA3AF]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Payments Cards */}
      <div className="space-y-2.5">
        {payments.slice(0, 30).map((p) => (
          <div
            key={p.id}
            className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          >
            <div>
              <p className="font-bold text-white">
                {p.invoiceNumber} · {p.playerName}
              </p>
              <p className="text-[#9CA3AF]">
                {p.channelLabel} · {p.xenditQrId || p.method} · {p.createdAt.slice(0, 16).replace("T", " ")}
              </p>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="text-right tabular-nums">
                <p className="font-bold text-[#DEE355]">{formatIDR(p.amount)}</p>
                <p className="text-[10px] font-bold uppercase text-[#86EFAC]">{p.status}</p>
              </div>
              {isAdmin && p.status === "PENDING" && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch(`/api/admin/payments/${p.id}/sync`, {
                      method: "POST",
                    });
                    if (res.ok) {
                      onNotify("Synced payment status from Xendit");
                      load();
                    }
                  }}
                  className="btn-ghost-dark px-3 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  {t("admin.syncXendit")}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Daily Settlement Summary */}
      <div className="surface-card p-5 space-y-2">
        <h3 className="font-bold text-sm text-white">Daily Settlement Summary</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {settlements.slice(0, 6).map((s) => (
            <div key={s.date} className="rounded-xl bg-[#1B1B1B] p-3 text-xs tabular-nums">
              <p className="text-[#9CA3AF]">{s.date}</p>
              <p className="font-display font-bold text-base text-[#DEE355] mt-0.5">
                {formatIDR(s.totalIdr)}
              </p>
              <p className="text-[11px] text-[#E5E7EB]">{s.count} paid transactions</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OpenPlayInquiriesPanel({
  courts,
  isAdmin,
  onNotify,
}: {
  courts: Court[];
  isAdmin: boolean;
  onNotify: (msg: string) => void;
}) {
  const { bi } = useLanguage();
  const [sessions, setSessions] = useState<OpenPlaySession[]>([]);
  const [inquiries, setInquiries] = useState<CorporateInquiry[]>([]);
  const [titleEn, setTitleEn] = useState("");
  const [sport, setSport] = useState<SportId>("padel");
  const [courtId, setCourtId] = useState("padel_p2");
  const [date, setDate] = useState(getJakartaDateStr(3));
  const [price] = useState(125_000);

  const load = async () => {
    const [opRes, inqRes] = await Promise.all([
      fetch("/api/admin/open-play", { cache: "no-store" }),
      fetch("/api/admin/inquiries", { cache: "no-store" }),
    ]);
    if (opRes.ok) setSessions((await opRes.json()).sessions || []);
    if (inqRes.ok) setInquiries((await inqRes.json()).inquiries || []);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="surface-card p-5 space-y-4">
        <h2 className="font-display font-bold text-lg text-white">Open Play &amp; Americano</h2>
        <div className="space-y-2">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="rounded-xl bg-[#1B1B1B] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-bold text-white">{bi(s.title)}</p>
                <p className="text-[#9CA3AF]">
                  {s.date} · {s.startTime} to {s.endTime} · {s.participants.length}/{s.maxPlayers}{" "}
                  players · {formatIDR(s.pricePerPlayer)}
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/open-play?id=${s.id}`, { method: "DELETE" });
                    onNotify("Session removed");
                    load();
                  }}
                  className="w-9 h-9 rounded-full bg-[#141414] text-[#FCA5A5] flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {isAdmin && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/admin/open-play", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  sport,
                  courtId,
                  titleId: titleEn,
                  titleEn,
                  descriptionId: "Sesi Open Play resmi SportLab Arena.",
                  descriptionEn: "Official SportLab Arena Open Play mixer.",
                  format: "Social Mixer · 8 Players",
                  date,
                  startTime: "19:00",
                  endTime: "21:00",
                  levelMin: 2.0,
                  levelMax: 4.0,
                  maxPlayers: 8,
                  pricePerPlayer: price,
                }),
              });
              if (res.ok) {
                onNotify("Open Play session created");
                setTitleEn("");
                load();
              }
            }}
            className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-5 gap-2.5"
          >
            <input
              required
              placeholder="Session Title"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="sm:col-span-2 min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
            />
            <select
              value={courtId}
              onChange={(e) => {
                const c = courts.find((x) => x.id === e.target.value);
                setCourtId(e.target.value);
                if (c) setSport(c.sport);
              }}
              className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
            >
              {courts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.sport}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-xs text-white"
            />
            <button type="submit" className="btn-primary text-xs cursor-pointer">
              Add Session
            </button>
          </form>
        )}
      </div>

      {/* Corporate Inquiries */}
      <div className="surface-card p-5 space-y-3">
        <h2 className="font-display font-bold text-lg text-white">Corporate &amp; Event Inquiries</h2>
        {inquiries.map((inq) => (
          <div
            key={inq.id}
            className="rounded-xl bg-[#1B1B1B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          >
            <div className="space-y-0.5">
              <p className="font-bold text-white">
                {inq.company} · {inq.name} ({inq.headcount} guests)
              </p>
              <p className="text-[#9CA3AF]">
                {inq.eventType} · {inq.preferredDate} · {inq.email} · {inq.phone}
              </p>
              <p className="text-[#E5E7EB]">{inq.notes}</p>
            </div>
            <select
              disabled={!isAdmin}
              value={inq.status}
              onChange={async (e) => {
                await fetch("/api/admin/inquiries", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ id: inq.id, status: e.target.value }),
                });
                onNotify("Inquiry status updated");
                load();
              }}
              className="min-h-[38px] rounded-xl bg-[#141414] border border-white/10 px-3 text-xs text-[#DEE355] font-bold uppercase"
            >
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CmsSettingsPanel({
  onNotify,
  onRefreshOverview,
}: {
  onNotify: (msg: string) => void;
  onRefreshOverview: () => void;
}) {
  const { t } = useLanguage();
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    fetch("/api/admin/site-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.config) setConfig(d.config);
      });
  }, []);

  if (!config) return <div className="p-8 text-sm text-[#9CA3AF]">Loading CMS...</div>;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/site-config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config }),
    });
    if (res.ok) onNotify("Bilingual CMS & Settings saved! Live on public site.");
  };

  const handleSeedReset = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/admin/seed-reset", { method: "POST" });
      if (res.ok) {
        onNotify("Demo dataset reset & re seeded cleanly!");
        onRefreshOverview();
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-lg text-white">
            Bilingual CMS (EN &amp; ID Side by Side)
          </h2>
          <button
            type="submit"
            className="btn-primary px-5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save CMS
          </button>
        </div>

        {/* Announcement Bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-[#DEE355] font-bold">Announcement Bar (EN)</span>
            <input
              value={config.announcement.en}
              onChange={(e) =>
                setConfig({
                  ...config,
                  announcement: { ...config.announcement, en: e.target.value },
                })
              }
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#DEE355] font-bold">Announcement Bar (ID)</span>
            <input
              value={config.announcement.id}
              onChange={(e) =>
                setConfig({
                  ...config,
                  announcement: { ...config.announcement, id: e.target.value },
                })
              }
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
        </div>

        {/* Hero Title */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Hero Headline (EN)</span>
            <input
              value={config.heroTitle.en}
              onChange={(e) =>
                setConfig({ ...config, heroTitle: { ...config.heroTitle, en: e.target.value } })
              }
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Hero Headline (ID)</span>
            <input
              value={config.heroTitle.id}
              onChange={(e) =>
                setConfig({ ...config, heroTitle: { ...config.heroTitle, id: e.target.value } })
              }
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
        </div>

        {/* Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10">
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Free Cancel Window (hrs)</span>
            <input
              type="number"
              value={config.freeCancelHours}
              onChange={(e) => setConfig({ ...config, freeCancelHours: Number(e.target.value) })}
              className="mt-1 w-full min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Partial Cancel (hrs)</span>
            <input
              type="number"
              value={config.partialCancelHours}
              onChange={(e) =>
                setConfig({ ...config, partialCancelHours: Number(e.target.value) })
              }
              className="mt-1 w-full min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Hold TTL (min)</span>
            <input
              type="number"
              value={config.holdTtlMinutes}
              onChange={(e) => setConfig({ ...config, holdTtlMinutes: Number(e.target.value) })}
              className="mt-1 w-full min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">WhatsApp Number</span>
            <input
              value={config.whatsapp}
              onChange={(e) => setConfig({ ...config, whatsapp: e.target.value })}
              className="mt-1 w-full min-h-[42px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
            />
          </label>
        </div>
      </div>

      {/* Seed Reset */}
      <div className="surface-card p-5 border-[#EF4444]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-sm text-white">{t("admin.seedReset")}</h3>
          <p className="text-xs text-[#9CA3AF]">
            Flushes all Redis keys under sportlab:* and restores the fresh 14 day demo dataset.
          </p>
        </div>
        <button
          type="button"
          disabled={resetting}
          onClick={handleSeedReset}
          className="rounded-full bg-[#EF4444]/20 hover:bg-[#EF4444]/30 border border-[#EF4444]/40 text-[#FCA5A5] px-5 min-h-[44px] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          {resetting ? "Resetting..." : t("admin.seedReset")}
        </button>
      </div>
    </form>
  );
}
