"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

export function WhatsAppFab() {
  const { lang } = useLanguage();
  const msg = encodeURIComponent(
    lang === "id"
      ? "Halo SportLab Arena, saya ingin bertanya tentang pemesanan lapangan."
      : "Hi SportLab Arena, I have a question about booking a court."
  );

  return (
    <a
      href={`https://wa.me/6281288904410?text=${msg}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Concierge"
      className="fixed bottom-5 right-4 sm:right-6 z-30 inline-flex items-center gap-2 rounded-full bg-[#25D366] text-[#0B0B0B] font-bold px-4 min-h-[46px] shadow-xl hover:brightness-105 transition-transform active:scale-95 no-print"
    >
      <MessageCircle className="w-5 h-5 fill-current" />
      <span className="hidden sm:inline text-sm">
        {lang === "id" ? "Concierge WA" : "WhatsApp"}
      </span>
    </a>
  );
}

