"use client";

import React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

export function FunnelStepper({ activeStep }: { activeStep: 1 | 2 | 3 | 4 }) {
  const { t } = useLanguage();
  const steps = [
    { num: 1, label: t("funnel.step1"), href: "/pricing" },
    { num: 2, label: t("funnel.step2"), href: "/book" },
    { num: 3, label: t("funnel.step3"), href: "/checkout" },
    { num: 4, label: t("funnel.step4"), href: "/player" },
  ] as const;

  return (
    <div className="w-full bg-[#141414] border-b border-white/[0.08] no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3">
        <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
          {steps.map((s) => {
            const isActive = s.num === activeStep;
            const isDone = s.num < activeStep;
            return (
              <Link
                key={s.num}
                href={s.href}
                className={`flex items-center justify-center gap-1.5 rounded-full px-2 sm:px-4 py-2 text-[11px] sm:text-xs font-bold transition-colors min-h-[38px] ${
                  isActive
                    ? "bg-[#ED187A] text-white magenta-glow"
                    : isDone
                    ? "bg-[#1B1B1B] text-[#DEE355] border border-[#DEE355]/30"
                    : "bg-[#1B1B1B] text-[#9CA3AF] hover:text-white border border-white/[0.06]"
                }`}
              >
                {isDone && <Check className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />}
                <span className="truncate">{s.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

