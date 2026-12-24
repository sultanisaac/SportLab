"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, Sparkles, UserCog } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/components/providers/AuthProvider";
import { LangToggle } from "@/components/layout/LangToggle";

export default function AdminLoginPage() {
  const router = useRouter();
  const { t, lang } = useLanguage();
  const { refresh } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid staff credentials");
      } else if (data.user?.role !== "admin" && data.user?.role !== "staff") {
        setError(
          lang === "id"
            ? "Akun ini bukan staf klub. Gunakan Login Pemain."
            : "This account is not a staff account. Please use Player Login."
        );
      } else {
        await refresh();
        router.push("/admin");
      }
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  };

  const handleDemoStaff = async (demoEmail: string) => {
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
        router.push("/admin");
      } else {
        setError("Demo staff sign in failed");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="hero-plum-glow py-12 px-4 sm:px-6 min-h-[82vh] flex items-center justify-center">
      <div className="w-full max-w-md surface-card p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3 py-1 text-[11px] font-bold text-[#DEE355] mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              SportLab Back Office
            </span>
            <h1 className="font-display font-black text-2xl text-white">
              {t("admin.loginTitle")}
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-1">{t("admin.loginSub")}</p>
          </div>
          <LangToggle compact />
        </div>

        {error && (
          <div className="rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5] text-xs px-3 py-2.5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block">
            <span className="text-xs text-[#9CA3AF]">Staff Email</span>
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
            <span>{busy ? t("common.loading") : t("player.tabLogin")}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Visible Staff Demo Box */}
        <div className="rounded-2xl bg-[#1B1B1B] border border-[#DEE355]/30 p-4 space-y-2.5">
          <p className="text-xs font-bold text-[#DEE355] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {t("admin.demoTitle")}
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleDemoStaff("admin@sportlab.id")}
            className="w-full text-left rounded-xl bg-[#141414] hover:bg-[#272727] border border-white/10 p-3 flex items-center justify-between gap-2 cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-white">Bima Santoso · Club GM (Admin)</p>
              <p className="text-[11px] text-[#9CA3AF] truncate">
                admin@sportlab.id / admin2026
              </p>
            </div>
            <UserCog className="w-4 h-4 text-[#ED187A] shrink-0" />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleDemoStaff("desk@sportlab.id")}
            className="w-full text-left rounded-xl bg-[#141414] hover:bg-[#272727] border border-white/10 p-3 flex items-center justify-between gap-2 cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-white">Putri Lestari · Front Desk (Staff)</p>
              <p className="text-[11px] text-[#9CA3AF] truncate">
                desk@sportlab.id / desk2026
              </p>
            </div>
            <ShieldCheck className="w-4 h-4 text-[#DEE355] shrink-0" />
          </button>
        </div>

        <div className="pt-2 border-t border-white/[0.06] text-center">
          <Link href="/player/login" className="text-xs text-[#9CA3AF] hover:text-white">
            ← {t("nav.playerLogin")}
          </Link>
        </div>
      </div>
    </div>
  );
}

