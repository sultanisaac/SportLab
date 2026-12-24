"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Grid,
  Lock,
  LogOut,
  PlusCircle,
  Settings,
  ShieldAlert,
  Trophy,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { BrandMark } from "@/components/layout/BrandMark";
import { LangToggle } from "@/components/layout/LangToggle";
import {
  AdminOverviewData,
  BlocksPanel,
  LiveGridPanel,
  OverviewPanel,
  WalkInPanel,
} from "./AdminOpsPanels";
import {
  CmsSettingsPanel,
  CoachesAdminPanel,
  OpenPlayInquiriesPanel,
  PaymentsLedgerPanel,
  PlayersAdminPanel,
  PricingPromosPanel,
} from "./AdminManagePanels";
import { Court } from "@/lib/types";

type AdminTab =
  | "overview"
  | "grid"
  | "walkin"
  | "blocks"
  | "pricing"
  | "coaches"
  | "players"
  | "payments"
  | "openplay"
  | "cms";

export function AdminConsoleClient({ courts }: { courts: Court[] }) {
  const router = useRouter();
  const { t } = useLanguage();
  const { user, logout } = useAuth();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.replace("/admin/login");
        return;
      }
      if (res.ok) {
        setOverview(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading || !overview) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center text-sm text-[#9CA3AF]">
        {t("common.loading")}
      </div>
    );
  }

  const isAdmin = overview.role === "admin";

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
  }[] = [
    { id: "overview", label: t("admin.tabOverview"), icon: BarChart3 },
    { id: "grid", label: t("admin.tabGrid"), icon: Grid },
    { id: "walkin", label: t("admin.tabWalkIn"), icon: PlusCircle },
    { id: "blocks", label: t("admin.tabBlocks"), icon: ShieldAlert },
    { id: "pricing", label: t("admin.tabPricing"), icon: CalendarClock, adminOnly: true },
    { id: "coaches", label: t("admin.tabCoaches"), icon: UserCheck },
    { id: "players", label: t("admin.tabPlayers"), icon: Users },
    { id: "payments", label: t("admin.tabPayments"), icon: CreditCard },
    { id: "openplay", label: t("admin.tabOpenPlay"), icon: Trophy },
    { id: "cms", label: t("admin.tabCms"), icon: Settings, adminOnly: true },
  ];

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 5000);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white pb-16">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#141414]/90 backdrop-blur-md border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-[64px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="shrink-0">
              <BrandMark compact />
            </Link>
            <span className="rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3 py-1 text-[11px] font-bold text-[#DEE355] uppercase truncate">
              {overview.role === "admin" ? "GM Admin" : "Front Desk Staff"}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LangToggle compact />
            <span className="hidden md:inline text-xs text-[#9CA3AF]">{user?.name}</span>
            <button
              type="button"
              aria-label="Sign out"
              onClick={async () => {
                await logout();
                router.push("/admin/login");
              }}
              className="w-10 h-10 rounded-full bg-[#1B1B1B] hover:bg-[#272727] flex items-center justify-center text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Horizontal Tab Strip */}
        <div className="lg:hidden border-t border-white/[0.06] px-4 py-2 flex gap-1.5 overflow-x-auto no-scrollbar">
          {tabs.map((tb) => {
            const locked = tb.adminOnly && !isAdmin;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => {
                  if (locked) {
                    notify(t("admin.staffRestricted"));
                    return;
                  }
                  setTab(tb.id);
                }}
                className={`shrink-0 rounded-full px-3.5 min-h-[38px] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  tab === tb.id
                    ? "bg-[#ED187A] text-white"
                    : locked
                    ? "bg-[#1B1B1B] text-[#4B5563]"
                    : "bg-[#1B1B1B] text-[#E5E7EB]"
                }`}
              >
                {locked && <Lock className="w-3 h-3" />}
                {tb.label}
              </button>
            );
          })}
        </div>
      </header>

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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 surface-card p-3 space-y-1 sticky top-24">
            {tabs.map((tb) => {
              const Icon = tb.icon;
              const locked = tb.adminOnly && !isAdmin;
              const active = tab === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => {
                    if (locked) {
                      notify(t("admin.staffRestricted"));
                      return;
                    }
                    setTab(tb.id);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#ED187A] text-white"
                      : locked
                      ? "text-[#4B5563] cursor-not-allowed"
                      : "text-[#E5E7EB] hover:bg-[#1B1B1B]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tb.label}</span>
                  </span>
                  {locked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </aside>

          {/* Main Admin Content */}
          <main className="lg:col-span-9 min-w-0">
            {tab === "overview" && <OverviewPanel data={overview} />}
            {tab === "grid" && (
              <LiveGridPanel onNotify={notify} onRefreshOverview={loadOverview} />
            )}
            {tab === "walkin" && (
              <WalkInPanel courts={courts} onNotify={notify} onRefreshOverview={loadOverview} />
            )}
            {tab === "blocks" && (
              <BlocksPanel courts={courts} onNotify={notify} onRefreshOverview={loadOverview} />
            )}
            {tab === "pricing" && isAdmin && <PricingPromosPanel onNotify={notify} />}
            {tab === "coaches" && (
              <CoachesAdminPanel isAdmin={isAdmin} onNotify={notify} />
            )}
            {tab === "players" && (
              <PlayersAdminPanel
                isAdmin={isAdmin}
                onNotify={notify}
                onRefreshOverview={loadOverview}
              />
            )}
            {tab === "payments" && (
              <PaymentsLedgerPanel isAdmin={isAdmin} onNotify={notify} />
            )}
            {tab === "openplay" && (
              <OpenPlayInquiriesPanel courts={courts} isAdmin={isAdmin} onNotify={notify} />
            )}
            {tab === "cms" && isAdmin && (
              <CmsSettingsPanel onNotify={notify} onRefreshOverview={loadOverview} />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

