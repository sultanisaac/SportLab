import React from "react";
import type { Metadata } from "next";
import { LegalPageClient } from "@/components/legal/LegalContent";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan / Terms & Conditions · SportLab Arena Jakarta",
  description:
    "SportLab Arena court reservation rules, QRIS payments, cancellation & outdoor rain policies, and arena house rules.",
};

export default function TermsPage() {
  return <LegalPageClient doc="terms" />;
}

