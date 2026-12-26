"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Sparkles, UserCheck } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { LangToggle } from "@/components/layout/LangToggle";

function PlayerLoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, lang } = useLanguage();
  const { refresh } = useAuth();

  const [mode, setMode] = useState<"login" | "register">(
    searchParams.get("mode") === "register" ? "register" : "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+62 ");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const redirectTo = searchParams.get("redirect") || "/player";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, phone, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
      } else {
        await refresh();
        router.push(redirectTo);
      }
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail }),
      });
      if (res.ok) {
        await refresh();
        router.push("/player");
      } else {
        setError("Demo login failed");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full min-w-0">
      <div className="hero-plum-glow py-10 sm:py-14 px-4 sm:px-6 min-h-[82vh] flex items-center justify-center">
        <div className="mx-auto max-w-md surface-card p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="font-display font-black text-2xl text-white">
                {t("player.loginTitle")}
              </h1>
              <p className="text-xs text-[#9CA3AF] mt-1">{t("player.loginSub")}</p>
            </div>
            <LangToggle compact />
          </div>

          <div className="grid grid-cols-2 rounded-full bg-[#1B1B1B] p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`rounded-full min-h-[40px] text-xs font-bold cursor-pointer ${
                mode === "login" ? "bg-[#ED187A] text-white" : "text-[#9CA3AF]"
              }`}
            >
              {t("player.tabLogin")}
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`rounded-full min-h-[40px] text-xs font-bold cursor-pointer ${
                mode === "register" ? "bg-[#ED187A] text-white" : "text-[#9CA3AF]"
              }`}
            >
              {t("player.tabRegister")}
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5] text-xs px-3 py-2.5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <label className="block">
                  <span className="text-xs text-[#9CA3AF]">{t("checkout.fullName")}</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#9CA3AF]">{t("checkout.whatsapp")}</span>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                  />
                </label>
              </>
            )}
            <label className="block">
              <span className="text-xs text-[#9CA3AF]">{t("checkout.email")}</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#9CA3AF]">
                {lang === "id" ? "Kata Sandi" : "Password"}
              </span>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50"
            >
              <span>
                {busy
                  ? t("common.loading")
                  : mode === "login"
                  ? t("player.tabLogin")
                  : t("player.tabRegister")}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-[11px] text-center text-[#9CA3AF] leading-relaxed">
            {lang === "id" ? "Dengan melanjutkan, Anda menyetujui " : "By continuing, you agree to our "}
            <Link href="/terms" className="text-[#DEE355] hover:underline">
              {t("legal.termsTitle")}
            </Link>
            {lang === "id" ? " & " : " & "}
            <Link href="/privacy" className="text-[#DEE355] hover:underline">
              {t("legal.privacyTitle")}
            </Link>
            .
          </p>

          {/* Visible Test Accounts Box */}
          <div className="rounded-2xl bg-[#1B1B1B] border border-[#DEE355]/30 p-4 space-y-2.5">
            <p className="text-xs font-bold text-[#DEE355] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {t("player.demoTitle")}
            </p>
            <p className="text-[11px] text-[#9CA3AF]">{t("player.demoHint")}</p>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin("player@sportlab.id")}
              className="w-full text-left rounded-xl bg-[#141414] hover:bg-[#272727] border border-white/10 p-3 flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Rizky Ananda · Elite Member</p>
                <p className="text-[11px] text-[#9CA3AF] truncate">
                  player@sportlab.id / sportlab2026
                </p>
              </div>
              <UserCheck className="w-4 h-4 text-[#ED187A] shrink-0" />
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin("dinda@sportlab.id")}
              className="w-full text-left rounded-xl bg-[#141414] hover:bg-[#272727] border border-white/10 p-3 flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Dinda Maharani · Free Player</p>
                <p className="text-[11px] text-[#9CA3AF] truncate">
                  dinda@sportlab.id / sportlab2026
                </p>
              </div>
              <UserCheck className="w-4 h-4 text-[#DEE355] shrink-0" />
            </button>
          </div>

          <div className="pt-2 border-t border-white/[0.06] text-center">
            <Link
              href="/admin/login"
              className="text-xs font-semibold text-[#9CA3AF] hover:text-[#DEE355]"
            >
              {t("player.staffPrompt")} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlayerLoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-[#9CA3AF]">Loading...</div>}>
      <PlayerLoginInner />
    </Suspense>
  );
}

