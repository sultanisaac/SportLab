"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { BilingualText, Lang } from "../types";
import { Dictionary, enDict } from "./en";
import { idDict } from "./id";

interface LanguageContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
  t: (path: string) => string;
  bi: (text: BilingualText | undefined | null) => string;
  dict: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function resolvePath(obj: unknown, path: string): string {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof cur === "string" ? cur : path;
}

export function LanguageProvider({
  initialLang = "id",
  children,
}: {
  initialLang?: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  // Reconcile with cookie / localStorage on mount so client navigations and reloads stay synced
  useEffect(() => {
    try {
      const cookieMatch = document.cookie
        .split("; ")
        .find((c) => c.startsWith("sportlab_lang="));
      const cookieVal = cookieMatch ? cookieMatch.split("=")[1] : null;
      const lsVal = window.localStorage.getItem("sportlab_lang");
      const preferred: Lang | null =
        cookieVal === "en" || cookieVal === "id"
          ? cookieVal
          : lsVal === "en" || lsVal === "id"
          ? lsVal
          : null;

      if (preferred && preferred !== lang) {
        setLangState(preferred);
      }
      const active = preferred || lang;
      window.localStorage.setItem("sportlab_lang", active);
      document.cookie = `sportlab_lang=${active}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = active;
    } catch {
      // Ignore storage restrictions
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem("sportlab_lang", next);
      document.cookie = `sportlab_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = next;
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "id" ? "en" : "id");
  }, [lang, setLang]);

  const dict = lang === "en" ? enDict : idDict;

  const t = useCallback(
    (path: string) => resolvePath(dict, path),
    [dict]
  );

  const bi = useCallback(
    (text: BilingualText | undefined | null) => {
      if (!text) return "";
      return text[lang] || text.en || text.id || "";
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, bi, dict }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}

