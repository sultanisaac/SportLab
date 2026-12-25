"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Grid,
  Lock,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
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
import type { AdminOverviewData } from "./AdminOpsPanels";
import { Court } from "@/lib/types";

interface AdminConsoleContextValue {
  overview: AdminOverviewData;
  courts: Court[];
  isAdmin: boolean;
  notify: (msg: string) => void;
  reloadOverview: () => Promise<void>;
}

const AdminConsoleContext = createContext<AdminConsoleContextValue | null>(null);

export function useAdminConsole(): AdminConsoleContextValue {
  const ctx = useContext(AdminConsoleContext);
  if (!ctx) throw new Error("useAdminConsole must be used inside AdminConsoleShell");
  return ctx;
}

export function AdminConsoleShell({
  courts,
  children,
}: {
  courts: Court[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const { user, logout } = useAuth();

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sportlab_admin_sidebar");
      if (saved === "collapsed") setCollapsed(true);
    } catch {
      // Ignore
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          "sportlab_admin_sidebar",
          next ? "collapsed" : "expanded"
        );
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const reloadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.replace("/admin/login");
        return;
      }
      if (res.ok) {
        setOverview((await res.json()) as AdminOverviewData);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    reloadOverview();
  }, [reloadOverview]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  if (loading || !overview) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center text-sm text-[#9CA3AF]">
        {t("common.loading")}
      </div>
    );
  }

  const isAdmin = overview.role === "admin";

  const navItems = [
    { href: "/admin", label: t("admin.tabOverview"), icon: BarChart3, adminOnly: false },
    { href: "/admin/grid", label: t("admin.tabGrid"), icon: Grid, adminOnly: false },
    { href: "/admin/walk-in", label: t("admin.tabWalkIn"), icon: PlusCircle, adminOnly: false },
    { href: "/admin/blocks", label: t("admin.tabBlocks"), icon: ShieldAlert, adminOnly: false },
    { href: "/admin/pricing", label: t("admin.tabPricing"), icon: CalendarClock, adminOnly: true },
    { href: "/admin/coaches", label: t("admin.tabCoaches"), icon: UserCheck, adminOnly: false },
    { href: "/admin/players", label: t("admin.tabPlayers"), icon: Users, adminOnly: false },
    { href: "/admin/payments", label: t("admin.tabPayments"), icon: CreditCard, adminOnly: false },
    { href: "/admin/open-play", label: t("admin.tabOpenPlay"), icon: Trophy, adminOnly: false },
    { href: "/admin/cms", label: t("admin.tabCms"), icon: Settings, adminOnly: true },
  ];

  return (
    <AdminConsoleContext.Provider
      value={{ overview, courts, isAdmin, notify, reloadOverview }}
    >
      <div className="min-h-screen bg-[#0B0B0B] text-white pb-24 lg:pb-12">
        {/* Sticky Full-Width Top Header */}
        <header className="sticky top-0 z-40 w-full bg-[#141414]/95 backdrop-blur-md border-b border-white/10">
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
              <span className="rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3 py-1 text-[11px] font-bold text-[#DEE355] uppercase truncate">
                {isAdmin ? "GM Admin" : "Front Desk"}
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
        </header>

        {/* Full-Width Edge-to-Edge Shell: Docked Left Sidebar + Fluid Main Content */}
        <div className="flex w-full min-h-[calc(100vh-64px)]">
          <aside
            className={`hidden lg:flex flex-col shrink-0 sticky top-[64px] h-[calc(100vh-64px)] bg-[#141414] border-r border-white/10 transition-[width] duration-200 ${
              collapsed ? "w-[68px] p-2 items-center" : "w-[244px] p-3"
            }`}
          >
            <nav className="flex flex-col gap-1 w-full">
              {navItems.map((item) => {
                const Icon = item.icon;
                const locked = item.adminOnly && !isAdmin;
                const active = pathname === item.href;

                if (locked) {
                  return (
                    <button
                      key={item.href}
                      type="button"
                      title={`${item.label} (Admin only)`}
                      onClick={() => notify(t("admin.staffRestricted"))}
                      className={`group relative flex items-center rounded-xl text-sm font-semibold min-h-[44px] text-[#4B5563] cursor-not-allowed ${
                        collapsed ? "justify-center w-12 mx-auto" : "justify-between px-3.5 w-full"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!collapsed && <Lock className="w-3.5 h-3.5 shrink-0" />}
                      {collapsed && (
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-3 z-50 whitespace-nowrap rounded-lg bg-[#1B1B1B] border border-white/15 px-2.5 py-1.5 text-xs font-bold text-[#9CA3AF] shadow-xl">
                          {item.label} (Admin only)
                        </span>
                      )}
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={`group relative flex items-center rounded-xl text-sm font-semibold transition-colors min-h-[44px] ${
                      collapsed ? "justify-center w-12 mx-auto" : "gap-2.5 px-3.5 w-full"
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

          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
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
            {children}
          </main>
        </div>

        {/* MOBILE STICKY BOTTOM NAVIGATION BAR (Matching Player Portal) */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#141414]/95 backdrop-blur-md border-t border-white/10 px-2 pt-1.5 overflow-x-auto no-scrollbar no-print"
          style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between gap-1 min-w-max">
            {navItems.map((item) => {
              const Icon = item.icon;
              const locked = item.adminOnly && !isAdmin;
              const active = pathname === item.href;

              if (locked) {
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => notify(t("admin.staffRestricted"))}
                    className="flex flex-col items-center justify-center px-3 py-1.5 rounded-xl min-w-[64px] text-[#4B5563] cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4" />
                    <span className="text-[10px] font-bold mt-0.5 truncate max-w-[68px]">
                      {item.label}
                    </span>
                  </button>
                );
              }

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
      </div>
    </AdminConsoleContext.Provider>
  );
}

