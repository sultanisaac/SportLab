"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { WhatsAppFab } from "./WhatsAppFab";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPortalOrAdmin =
    pathname === "/player" ||
    (pathname.startsWith("/player/") && pathname !== "/player/login") ||
    pathname === "/admin" ||
    (pathname.startsWith("/admin/") && pathname !== "/admin/login");

  if (isPortalOrAdmin) {
    return <main className="min-h-screen w-full min-w-0">{children}</main>;
  }

  return (
    <div className="min-h-screen flex flex-col w-full min-w-0">
      <Navbar />
      <main className="flex-1 w-full min-w-0">{children}</main>
      <Footer />
      <WhatsAppFab />
    </div>
  );
}

