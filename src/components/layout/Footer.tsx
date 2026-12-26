"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Clock, Phone, Instagram, Mail } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { LangToggle } from "./LangToggle";
import { useLanguage } from "@/lib/i18n/context";
import { SPORT_LIST, SPORT_META } from "@/lib/sports";

export function Footer() {
  const { t, bi, lang } = useLanguage();

  return (
    <footer className="bg-[#0B0B0B] border-t border-[#272727] mt-16 no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <BrandMark />
            <p className="text-sm font-semibold text-[#DEE355]">{t("brand.tagline")}</p>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              {t("brand.sublabel")}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-[#9CA3AF]">
                {lang === "id" ? "Bahasa:" : "Language:"}
              </span>
              <LangToggle compact />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              {t("nav.sports")}
            </h3>
            <ul className="space-y-2 text-sm text-[#9CA3AF]">
              {SPORT_LIST.map((sid) => (
                <li key={sid}>
                  <Link
                    href={`/sports/${sid}`}
                    className="hover:text-white transition-colors inline-flex items-center gap-2"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: SPORT_META[sid].color }}
                    />
                    {bi(SPORT_META[sid].name)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              {lang === "id" ? "Tautan Cepat" : "Quick Links"}
            </h3>
            <ul className="space-y-2 text-sm text-[#9CA3AF]">
              <li>
                <Link href="/pricing" className="hover:text-white transition-colors">
                  {t("nav.pricing")}
                </Link>
              </li>
              <li>
                <Link href="/book" className="hover:text-white transition-colors">
                  {t("nav.book")}
                </Link>
              </li>
              <li>
                <Link href="/coaches" className="hover:text-white transition-colors">
                  {t("nav.coaches")}
                </Link>
              </li>
              <li>
                <Link href="/open-play" className="hover:text-white transition-colors">
                  {t("nav.openPlay")}
                </Link>
              </li>
              <li>
                <Link href="/facilities" className="hover:text-white transition-colors">
                  {t("nav.facilities")}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">
                  {t("legal.privacyTitle")}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  {t("legal.termsTitle")}
                </Link>
              </li>
              <li>
                <Link href="/player/login" className="hover:text-white transition-colors">
                  {t("nav.playerLogin")}
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-[#DEE355] transition-colors">
                  {t("nav.adminConsole")} / {t("nav.staffLogin")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              {t("home.locationTitle")}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#9CA3AF]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#ED187A] shrink-0 mt-0.5" />
                <span>SportLab Arena, Jl. Wijaya I, Kebayoran Baru, Jakarta Selatan</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#DEE355] shrink-0" />
                <span>{lang === "id" ? "06:00 to 24:00 Setiap Hari" : "06:00 to 24:00 Daily"}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>+62 21 720 8890</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#0EABC6] shrink-0" />
                <span>hello@sportlab.id</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Instagram className="w-4 h-4 text-[#ED187A] shrink-0" />
                <span>@sportlab.jkt</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9CA3AF]">
          <p>© 2026 SportLab Arena Jakarta. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/privacy" className="hover:text-white transition-colors">
              {t("legal.privacyTitle")}
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              {t("legal.termsTitle")}
            </Link>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">100% IDR · Xendit QRIS</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

