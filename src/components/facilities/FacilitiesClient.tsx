"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, Coffee, Car, ShieldAlert, Sparkles, Wifi, HeartPulse } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";

export function FacilitiesClient() {
  const { lang } = useLanguage();

  const amenities = [
    {
      icon: Sparkles,
      title: lang === "id" ? "Pro Shop & Restringing 24 Jam" : "Pro Shop & 24 Hour Restringing",
      desc:
        lang === "id"
          ? "Demo raket padel dan tenis terbaru, penggantian grip instan, bola resmi turnamen, dan layanan pasang senar selesai dalam 24 jam."
          : "Try demo padel and tennis rackets, instant overgrips, official balls, and precision stringing turnaround within 24 hours.",
    },
    {
      icon: Coffee,
      title: lang === "id" ? "Courtside Café & Recovery Bar" : "Courtside Café & Recovery Bar",
      desc:
        lang === "id"
          ? "Menghadap langsung ke lapangan padel indoor. Kopi spesialti, minuman elektrolit dingin, protein smoothie, dan makanan sehat."
          : "Overlooking our indoor panoramic padel courts. Specialty espresso, chilled electrolytes, protein smoothies, and fresh recovery bowls.",
    },
    {
      icon: HeartPulse,
      title: lang === "id" ? "Ruang Ganti Mewah & Sudut Ice Bath" : "Luxury Lockers & Ice Bath Recovery",
      desc:
        lang === "id"
          ? "Shower hujan air hangat, loker digital, handuk bersih, pengering rambut, dan bak rendam dingin untuk pemulihan otot."
          : "Rainfall heated showers, digital lockers, fresh bath towels, grooming stations, and cold plunge tubs for rapid muscle recovery.",
    },
    {
      icon: Wifi,
      title: lang === "id" ? "Viewing Deck, Kids Corner & Musholla" : "Viewing Deck, Kids Corner & Musholla",
      desc:
        lang === "id"
          ? "Area menonton berpendingin udara dengan Wi Fi berkecepatan tinggi, sudut bermain anak yang aman, dan ruang ibadah Musholla yang tenang."
          : "Climate controlled spectator deck with high speed Wi Fi, family friendly kids corner, and a peaceful air conditioned prayer room (Musholla).",
    },
    {
      icon: Car,
      title: lang === "id" ? "150 Slot Parkir & Pengisian EV" : "150 Parking Bays & EV Charging",
      desc:
        lang === "id"
          ? "Parkir luas untuk mobil dan motor dengan penjagaan 24 jam serta 4 titik pengisian kendaraan listrik."
          : "Spacious car and motorcycle parking with 24/7 security plus 4 dedicated electric vehicle charging stations.",
    },
  ];

  const rules = lang === "id"
    ? [
        "Wajib mengenakan sepatu olahraga sol tanpa bekas (non marking) di Padel, Tenis, Basket Indoor B1, dan Futsal.",
        "Di Mini Soccer Pitch F1 hanya diperbolehkan sepatu turf (TF). Pul besi (SG) dilarang keras demi keamanan dan kualitas rumput.",
        "Hadir 15 menit sebelum jadwal dan tunjukkan QR Pass Check In di meja Front Desk.",
        "Makanan dan minuman berwarna dilarang masuk ke area lapangan; gunakan botol air tertutup.",
        "Pembatalan minimal 24 jam sebelumnya mendapat pengembalian 100% ke Dompet SportLab; 6 sampai 24 jam mendapat 50%.",
        "Lapangan outdoor yang terhenti hujan deras otomatis mendapat kredit dompet 100% setelah dikonfirmasi Front Desk.",
      ]
    : [
        "Clean non marking court shoes are mandatory on all Padel, Tennis, Indoor Basketball B1, and Futsal courts.",
        "Mini Soccer Pitch F1 permits turf shoes (TF) only. Metal studs are strictly prohibited to protect players and FIFA turf.",
        "Arrive 15 minutes before your slot and scan your Check In QR Pass at the Front Desk.",
        "Food and colored beverages stay outside the playing surface; sealed water bottles are welcome.",
        "Cancel 24 hours or more ahead for 100% instant SportLab Wallet credit; 6 to 24 hours returns 50%.",
        "Outdoor slots halted by heavy rain automatically receive 100% wallet credit once confirmed by Front Desk.",
      ];

  return (
    <div className="w-full min-w-0">
      <section className="hero-plum-glow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <h1 className="font-display font-black text-3xl sm:text-5xl text-white">
            {lang === "id" ? "Fasilitas Klub & Aturan Bermain" : "Club Facilities & House Rules"}
          </h1>
          <p className="text-sm sm:text-base text-[#E5E7EB] mt-2 max-w-2xl">
            {lang === "id"
              ? "Dirancang sebagai rumah kedua bagi komunitas olahraga Jakarta Selatan, buka 06:00 to 24:00 setiap hari."
              : "Designed as a nocturnal second home for Jakarta Selatan athletes, open 06:00 to 24:00 daily."}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <img
            src="/images/club-lounge.jpg"
            alt="SportLab Club Lounge"
            className="w-full h-72 object-cover rounded-2xl border border-white/10"
          />
          <img
            src="/images/locker-recovery.jpg"
            alt="SportLab Locker and Recovery Suite"
            className="w-full h-72 object-cover rounded-2xl border border-white/10"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {amenities.map((a) => {
            const Icon = a.icon;
            return (
              <div key={a.title} className="surface-card p-5 space-y-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#1B1B1B] flex items-center justify-center text-[#ED187A]">
                  <Icon className="w-5 h-5" />
                </span>
                <h2 className="font-bold text-base text-white">{a.title}</h2>
                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">{a.desc}</p>
              </div>
            );
          })}
        </div>

        <section className="surface-card p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-bold text-2xl text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#DEE355]" />
            {lang === "id" ? "Aturan Klub SportLab" : "SportLab House Rules"}
          </h2>
          <ul className="space-y-3">
            {rules.map((r, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-[#E5E7EB]">
                <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
          <div className="pt-3">
            <Link href="/book" className="btn-primary px-6 inline-flex items-center text-sm">
              {lang === "id" ? "Pesan Lapangan Sekarang →" : "Book a Court Now →"}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

