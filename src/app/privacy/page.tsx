import React from "react";
import type { Metadata } from "next";
import { LegalPageClient } from "@/components/legal/LegalContent";

export const metadata: Metadata = {
  title: "Kebijakan Privasi & Privacy Policy · SportLab Arena Jakarta",
  description:
    "How SportLab Arena protects your personal data, QRIS payment privacy, and UU PDP rights in Indonesia.",
};

export default function PrivacyPolicyPage() {
  return <LegalPageClient doc="privacy" />;
}

