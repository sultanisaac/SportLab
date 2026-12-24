import type { Metadata, Viewport } from "next";
import { Sora, Unbounded } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/context";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { AppShell } from "@/components/layout/AppShell";
import { Lang } from "@/lib/types";

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-sora",
  display: "swap",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-unbounded",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SportLab · Padel, Tennis, Basketball & Football Club Jakarta",
  description:
    "Book. Play. Level Up. Jakarta's nocturnal multi sport club with live court availability and instant QRIS payment.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B0B0B",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const rawLang = cookieStore.get("sportlab_lang")?.value;
  const initialLang: Lang = rawLang === "en" ? "en" : "id";

  return (
    <html
      lang={initialLang}
      className={`${sora.variable} ${unbounded.variable} dark`}
    >
      <body className="min-h-screen bg-[#0B0B0B] text-white antialiased selection:bg-[#ED187A] selection:text-white">
        <LanguageProvider initialLang={initialLang}>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

