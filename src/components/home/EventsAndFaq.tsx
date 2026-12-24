"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Coffee,
  Car,
  Dumbbell,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Wifi,
  X,
  CheckCircle2,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { SPORT_META } from "@/lib/sports";
import { SiteConfig } from "@/lib/types";
import { getJakartaDateStr } from "@/lib/time";

export function EventsAndFaq({ config }: { config: SiteConfig }) {
  const { t, bi, lang } = useLanguage();
  const [openFaq, setOpenFaq] = useState<string>(config.faqs[0]?.id || "");
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    company: "",
    email: "",
    phone: "+62 ",
    eventType: "Corporate Sports Day",
    preferredDate: getJakartaDateStr(10),
    headcount: 32,
    notes: "",
  });

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to send inquiry");
      } else {
        setSubmitted(true);
      }
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const facilityItems = [
    { icon: Sparkles, label: lang === "id" ? "Pro Shop & Restring 24 Jam" : "Pro Shop & 24h Restringing" },
    { icon: Coffee, label: lang === "id" ? "Courtside Café & Recovery Bar" : "Courtside Café & Recovery Bar" },
    { icon: ShieldCheck, label: lang === "id" ? "Loker Mewah & Shower Hangat" : "Luxury Lockers & Rainfall Showers" },
    { icon: Dumbbell, label: lang === "id" ? "Ice Bath & Zona Peregangan" : "Ice Bath & Stretching Zone" },
    { icon: Wifi, label: lang === "id" ? "Viewing Deck, Musholla & Wi Fi" : "Viewing Deck, Musholla & Free Wi Fi" },
    { icon: Car, label: lang === "id" ? "150 Parkir & Stasiun EV" : "150 Parking Bays & EV Charging" },
  ];

  return (
    <>
      {/* Band 12: Premium Club Facilities */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              {t("home.facilitiesTitle")}
            </h2>
            <p className="text-sm text-[#9CA3AF] mt-1">{t("home.facilitiesSub")}</p>
          </div>
          <Link
            href="/facilities"
            className="btn-outline-light inline-flex items-center justify-center gap-2 px-5 text-xs sm:text-sm shrink-0"
          >
            <span>{t("home.viewFacilities")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/10 bg-[#141414]">
            <img
              src="/images/club-lounge.jpg"
              alt="SportLab Club Lounge and Pro Shop"
              className="w-full h-64 sm:h-80 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/90 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#DEE355]">
                Lounge · Café · Pro Shop
              </p>
              <p className="text-base sm:text-lg font-bold text-white">
                {lang === "id"
                  ? "Kopi spesialti, elektrolit, demo raket & area tonton lapangan"
                  : "Specialty espresso bar, electrolytes, racket demos & court views"}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/10 bg-[#141414]">
            <img
              src="/images/locker-recovery.jpg"
              alt="SportLab Luxury Lockers and Ice Bath Recovery"
              className="w-full h-64 sm:h-80 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/90 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0EABC6]">
                Locker · Rainfall Shower · Ice Bath
              </p>
              <p className="text-base sm:text-lg font-bold text-white">
                {lang === "id"
                  ? "Ruang bilas hotel butik & pemulihan dingin setelah tanding"
                  : "Boutique rainfall showers & cold plunge recovery suite"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {facilityItems.map((fi) => {
            const Icon = fi.icon;
            return (
              <div key={fi.label} className="surface-card px-4 py-3.5 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#1B1B1B] flex items-center justify-center text-[#ED187A] shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold text-[#E5E7EB]">{fi.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Band 13: Corporate, Tournament & Private Events */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="rounded-3xl p-6 sm:p-10 bg-gradient-to-br from-[#4F1031] via-[#3D0C24] to-[#141414] border border-[#ED187A]/35 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-block rounded-full bg-[#DEE355]/15 text-[#DEE355] px-3 py-1 text-xs font-bold">
              {lang === "id" ? "Korporat & Turnamen" : "Corporate & Tournaments"}
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              {t("home.corporateTitle")}
            </h2>
            <p className="text-sm sm:text-base text-[#E5E7EB] leading-relaxed">
              {t("home.corporateSub")}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setModalOpen(true);
              }}
              className="btn-lime px-6 inline-flex items-center justify-center gap-2 text-sm cursor-pointer"
            >
              <span>{t("home.requestProposal")}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(
                "Halo SportLab, saya tertarik menyelenggarakan acara korporat / turnamen."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-light px-5 inline-flex items-center justify-center gap-2 text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t("home.chatWhatsapp")}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Band 14: Player Reviews Carousel */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="mb-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {t("home.reviewsTitle")}
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">{t("home.reviewsSub")}</p>
        </div>

        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 no-scrollbar carousel-edge-mask">
          {config.reviews.map((rev) => {
            const sm = SPORT_META[rev.sport];
            return (
              <div
                key={rev.id}
                className="snap-start shrink-0 w-[85vw] sm:w-[340px] surface-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[#DEE355]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: sm.bgSoft, color: sm.color }}
                    >
                      {bi(sm.name)}
                    </span>
                  </div>
                  <p className="text-sm text-[#E5E7EB] leading-relaxed">
                    &ldquo;{bi(rev.text)}&rdquo;
                  </p>
                </div>
                <div className="pt-3 border-t border-white/[0.06]">
                  <p className="text-sm font-bold text-white">{rev.author}</p>
                  <p className="text-xs text-[#9CA3AF]">{bi(rev.role)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Band 15: FAQ Accordion */}
      <section id="faq" className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="mb-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            {t("home.faqTitle")}
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">{t("home.faqSub")}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {config.faqs.map((f) => {
            const isOpen = openFaq === f.id;
            return (
              <div key={f.id} className="surface-card overflow-hidden self-start">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? "" : f.id)}
                  className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left min-h-[56px] cursor-pointer"
                >
                  <span className="font-bold text-sm text-white">{bi(f.question)}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#9CA3AF] shrink-0 transition-transform ${
                      isOpen ? "rotate-180 text-[#ED187A]" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-[#E5E7EB] leading-relaxed border-t border-white/[0.06] pt-3">
                    {bi(f.answer)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Corporate Inquiry Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3">
          <div className="w-[calc(100vw-24px)] max-w-lg max-h-[90dvh] overflow-y-auto bg-[#141414] border border-white/15 rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg text-white">
                {t("home.requestProposal")}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-10 h-10 rounded-full bg-[#1B1B1B] flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-[#22C55E] mx-auto" />
                <p className="font-display font-bold text-lg text-white">
                  {lang === "id" ? "Permintaan Terkirim!" : "Proposal Request Sent!"}
                </p>
                <p className="text-sm text-[#9CA3AF]">
                  {lang === "id"
                    ? "Tim acara SportLab akan menghubungi Anda dalam 2 jam kerja."
                    : "Our SportLab events team will reach out within 2 business hours."}
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-primary px-6 text-sm cursor-pointer"
                >
                  {t("common.close")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-3.5">
                {error && (
                  <div className="rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5] text-xs px-3 py-2">
                    {error}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs text-[#9CA3AF]">
                      {lang === "id" ? "Nama PIC" : "Contact Name"}
                    </span>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#9CA3AF]">
                      {lang === "id" ? "Perusahaan / Komunitas" : "Company / Group"}
                    </span>
                    <input
                      required
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs text-[#9CA3AF]">Email</span>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#9CA3AF]">WhatsApp</span>
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block sm:col-span-1">
                    <span className="text-xs text-[#9CA3AF]">
                      {lang === "id" ? "Jenis Acara" : "Event Type"}
                    </span>
                    <select
                      value={form.eventType}
                      onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                    >
                      <option value="Corporate Sports Day">Corporate Sports Day</option>
                      <option value="Private Padel Mixer">Private Padel Mixer</option>
                      <option value="Tournament Hosting">Tournament Hosting</option>
                      <option value="Birthday / Private Buyout">Birthday / Buyout</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#9CA3AF]">
                      {lang === "id" ? "Tanggal" : "Date"}
                    </span>
                    <input
                      type="date"
                      value={form.preferredDate}
                      onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#9CA3AF]">
                      {lang === "id" ? "Peserta" : "Headcount"}
                    </span>
                    <input
                      type="number"
                      min={4}
                      max={500}
                      value={form.headcount}
                      onChange={(e) => setForm({ ...form, headcount: Number(e.target.value) })}
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-[#1B1B1B] border border-white/10 px-3 text-sm text-white"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-xs text-[#9CA3AF]">
                    {lang === "id" ? "Catatan Kebutuhan" : "Event Notes"}
                  </span>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="mt-1 w-full rounded-xl bg-[#1B1B1B] border border-white/10 p-3 text-sm text-white"
                  />
                </label>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full text-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? t("common.loading") : t("home.requestProposal")}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

