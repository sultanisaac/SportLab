"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Wallet, ShieldCheck } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { LangToggle } from "./LangToggle";
import { MobileDrawer } from "./MobileDrawer";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { formatIDR } from "@/lib/currency";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";

export function Navbar() {
  const pathname = usePathname();
  const { t, bi } = useLanguage();
  const { user, walletBalance } = useAuth();
  const [sportsOpen, setSportsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isStaff = user?.role === "admin" || user?.role === "staff";

  const navLinkClass = (href: string) => {
    const active = pathname === href || (href !== "/" && pathname.startsWith(href));
    return `text-[14px] font-semibold pb-1 border-b-2 transition-colors whitespace-nowrap ${
      active
        ? "text-white border-[#ED187A]"
        : "text-[#E5E7EB] border-transparent hover:text-white hover:border-white/40"
    }`;
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#141414]/85 backdrop-blur-md border-b border-white/[0.08] no-print">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-[64px] xl:h-[72px] flex items-center justify-between gap-6">
          {/* Left: Logo */}
          <Link href="/" className="shrink-0 flex items-center">
            <span className="xl:hidden">
              <BrandMark compact />
            </span>
            <span className="hidden xl:inline-flex">
              <BrandMark />
            </span>
          </Link>

          {/* Center: Desktop Nav (1280px+, strictly single-line, zero overlap) */}
          <nav className="hidden xl:flex items-center gap-6 2xl:gap-7 min-w-0">
            <div
              className="relative"
              onMouseEnter={() => setSportsOpen(true)}
              onMouseLeave={() => setSportsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setSportsOpen((v) => !v)}
                className={`inline-flex items-center gap-1 text-[14px] font-semibold pb-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  pathname.startsWith("/sports")
                    ? "text-white border-[#ED187A]"
                    : "text-[#E5E7EB] border-transparent hover:text-white hover:border-white/40"
                }`}
              >
                <span>{t("nav.sports")}</span>
                <ChevronDown className="w-4 h-4 shrink-0" />
              </button>
              {sportsOpen && (
                <div className="absolute left-0 top-full pt-2 w-60 z-50">
                  <div className="bg-[#141414] border border-white/10 rounded-2xl p-2 shadow-2xl">
                    {SPORT_LIST.map((sid) => {
                      const sm = SPORT_META[sid];
                      return (
                        <Link
                          key={sid}
                          href={`/sports/${sid}`}
                          onClick={() => setSportsOpen(false)}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#1B1B1B] transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: sm.color }}
                            />
                            <span className="text-sm font-semibold text-white">
                              {bi(sm.name)}
                            </span>
                          </span>
                          <span className="text-xs text-[#9CA3AF]">
                            {sm.courtCount} cts
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link href="/pricing" className={navLinkClass("/pricing")}>
              {t("nav.pricing")}
            </Link>
            <Link href="/coaches" className={navLinkClass("/coaches")}>
              {t("nav.coaches")}
            </Link>
            <Link href="/open-play" className={navLinkClass("/open-play")}>
              {t("nav.openPlay")}
            </Link>
            <Link href="/facilities" className={navLinkClass("/facilities")}>
              {t("nav.facilities")}
            </Link>
            <Link href="/#faq" className={navLinkClass("/#faq")}>
              {t("nav.faq")}
            </Link>
          </nav>

          {/* Right Desktop Actions (clearly separated from nav links) */}
          <div className="hidden xl:flex items-center gap-3 shrink-0 pl-4 border-l border-white/10">
            <LangToggle />
            {user ? (
              <Link
                href={isStaff ? "/admin" : "/player"}
                title={isStaff ? t("nav.adminConsole") : `${user.name} · ${t("nav.wallet")}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#1B1B1B] border border-white/15 px-3.5 min-h-[44px] text-xs font-semibold text-white hover:bg-[#272727] transition-colors whitespace-nowrap"
              >
                {isStaff ? (
                  <>
                    <ShieldCheck className="w-4 h-4 text-[#DEE355] shrink-0" />
                    <span>{t("nav.adminConsole")}</span>
                  </>
                ) : (
                  <>
                    <span className="w-6 h-6 rounded-full bg-[#ED187A] flex items-center justify-center text-[11px] font-bold shrink-0">
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums text-[#DEE355]">
                      <Wallet className="w-3.5 h-3.5 shrink-0" />
                      {formatIDR(walletBalance)}
                    </span>
                  </>
                )}
              </Link>
            ) : (
              <Link
                href="/player/login"
                className="btn-outline-light inline-flex items-center justify-center px-4 text-[13px] whitespace-nowrap"
              >
                {t("nav.playerLogin")}
              </Link>
            )}
            <Link
              href="/book"
              className="btn-primary inline-flex items-center justify-center px-5 text-[13px] whitespace-nowrap"
            >
              {t("nav.book")}
            </Link>
          </div>

          {/* Compact / Mobile Header (< 1280px): 3 elements total (Logo + Compact ID|EN + Hamburger) */}
          <div className="flex xl:hidden items-center gap-2">
            <LangToggle compact />
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="w-11 h-11 rounded-full bg-[#1B1B1B] border border-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
