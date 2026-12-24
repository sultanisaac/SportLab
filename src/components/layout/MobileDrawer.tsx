"use client";

import React from "react";
import Link from "next/link";
import { X, Wallet, ShieldCheck, LogOut } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { formatIDR } from "@/lib/currency";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";

export function MobileDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t, bi } = useLanguage();
  const { user, walletBalance, logout } = useAuth();
  if (!open) return null;

  const isStaff = user?.role === "admin" || user?.role === "staff";

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="w-[86vw] max-w-sm h-full bg-[#141414] border-l border-white/10 flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between px-5 h-[64px] border-b border-white/10 shrink-0">
          <BrandMark compact />
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-[#1B1B1B] flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex-1 flex flex-col gap-5">
          {user && (
            <Link
              href={isStaff ? "/admin" : "/player"}
              onClick={onClose}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-[#1B1B1B] border border-white/10"
            >
              <div>
                <p className="text-sm font-bold text-white">{user.name}</p>
                {isStaff ? (
                  <p className="text-xs text-[#DEE355] flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t("nav.adminConsole")}
                  </p>
                ) : (
                  <p className="text-xs text-[#DEE355] flex items-center gap-1 mt-0.5 tabular-nums">
                    <Wallet className="w-3.5 h-3.5" />
                    {formatIDR(walletBalance)} · {t("nav.wallet")}
                  </p>
                )}
              </div>
              <span className="text-xs font-semibold text-[#ED187A]">Open →</span>
            </Link>
          )}

          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-2">
              {t("nav.sports")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SPORT_LIST.map((sid) => {
                const sm = SPORT_META[sid];
                return (
                  <Link
                    key={sid}
                    href={`/sports/${sid}`}
                    onClick={onClose}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#1B1B1B] border border-white/[0.06] text-sm font-semibold text-white min-h-[44px]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: sm.color }}
                    />
                    <span className="truncate">{bi(sm.name)}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {[
              { href: "/pricing", label: t("nav.pricing") },
              { href: "/book", label: t("nav.book") },
              { href: "/coaches", label: t("nav.coaches") },
              { href: "/open-play", label: t("nav.openPlay") },
              { href: "/facilities", label: t("nav.facilities") },
              { href: "/#faq", label: t("nav.faq") },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className="flex items-center px-3 py-3 rounded-xl text-[15px] font-semibold text-[#E5E7EB] hover:bg-[#1B1B1B] min-h-[44px]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-auto flex flex-col gap-2.5 pt-4 border-t border-white/10">
            {!user ? (
              <Link
                href="/player/login"
                onClick={onClose}
                className="btn-outline-light flex items-center justify-center w-full text-sm"
              >
                {t("nav.playerLogin")}
              </Link>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  onClose();
                }}
                className="btn-ghost-dark flex items-center justify-center gap-2 w-full text-sm cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {t("nav.signOut")}
              </button>
            )}
            <Link
              href="/book"
              onClick={onClose}
              className="btn-primary flex items-center justify-center w-full text-sm"
            >
              {t("nav.book")}
            </Link>
            <Link
              href="/admin/login"
              onClick={onClose}
              className="text-center text-xs text-[#9CA3AF] hover:text-white py-2"
            >
              {t("nav.staffLogin")} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

