"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/context";

export function LangToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language Switch"
      className="inline-flex items-center rounded-full bg-[#1B1B1B] border border-white/10 p-0.5 shrink-0"
    >
      <button
        type="button"
        onClick={() => setLang("id")}
        className={`rounded-full font-bold transition-colors cursor-pointer ${
          compact ? "px-2.5 py-1.5 text-xs min-h-[34px]" : "px-3 py-1.5 text-xs min-h-[36px]"
        } ${
          lang === "id"
            ? "bg-[#ED187A] text-white"
            : "text-[#9CA3AF] hover:text-white"
        }`}
      >
        ID
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-full font-bold transition-colors cursor-pointer ${
          compact ? "px-2.5 py-1.5 text-xs min-h-[34px]" : "px-3 py-1.5 text-xs min-h-[36px]"
        } ${
          lang === "en"
            ? "bg-[#ED187A] text-white"
            : "text-[#9CA3AF] hover:text-white"
        }`}
      >
        EN
      </button>
    </div>
  );
}

