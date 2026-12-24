"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Player } from "@/lib/types";

type SafePlayer = Omit<Player, "passwordHash">;

interface AuthContextValue {
  user: SafePlayer | null;
  walletBalance: number;
  expiringSoonAmount: number;
  expiringSoonDays: number | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafePlayer | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [expiringSoonAmount, setExpiringSoonAmount] = useState(0);
  const [expiringSoonDays, setExpiringSoonDays] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        setWalletBalance(0);
        return;
      }
      const data = await res.json();
      if (data.authenticated && data.user) {
        setUser(data.user);
        setWalletBalance(data.walletBalance || 0);
        setExpiringSoonAmount(data.expiringSoonAmount || 0);
        setExpiringSoonDays(data.expiringSoonDays ?? null);
      } else {
        setUser(null);
        setWalletBalance(0);
        setExpiringSoonAmount(0);
        setExpiringSoonDays(null);
      }
    } catch {
      // Ignore network hiccup
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setWalletBalance(0);
    setExpiringSoonAmount(0);
    setExpiringSoonDays(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        walletBalance,
        expiringSoonAmount,
        expiringSoonDays,
        loading,
        refresh,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

