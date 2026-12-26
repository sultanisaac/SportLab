"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, FileText, Mail, MapPin, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { BilingualText } from "@/lib/types";

interface LegalSection {
  id: string;
  title: BilingualText;
  paragraphs: BilingualText[];
  bullets?: BilingualText[];
}

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: {
      id: "1. Ruang Lingkup & Komitmen Privasi",
      en: "1. Scope & Privacy Commitment",
    },
    paragraphs: [
      {
        id: "SportLab Arena Jakarta berkomitmen melindungi data pribadi setiap pemain, anggota klub, peserta Open Play, dan pengunjung situs web kami sesuai dengan Undang Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) Republik Indonesia.",
        en: "SportLab Arena Jakarta is committed to protecting the personal data of every player, club member, Open Play participant, and website visitor in compliance with Indonesian Law No. 27 of 2022 on Personal Data Protection (UU PDP).",
      },
      {
        id: "Kebijakan Privasi ini menjelaskan data apa yang kami kumpulkan, bagaimana kami menggunakannya, dengan pihak mana data dibagikan secara aman, serta hak penuh Anda atas data pribadi tersebut.",
        en: "This Privacy Policy explains what information we collect, how we use it, which trusted processors handle it securely, and the rights you hold over your personal data.",
      },
    ],
  },
  {
    id: "data-collected",
    title: {
      id: "2. Data yang Kami Kumpulkan",
      en: "2. Personal Data We Collect",
    },
    paragraphs: [
      {
        id: "Kami hanya mengumpulkan informasi yang diperlukan untuk memproses reservasi lapangan, menerbitkan QR Pass Check In, mengelola keanggotaan, serta mengirimkan resi resmi IDR.",
        en: "We only collect information necessary to process court reservations, issue Check In QR Passes, manage club memberships, and deliver official IDR receipts.",
      },
    ],
    bullets: [
      {
        id: "Data Akun & Identitas: nama lengkap, alamat email, nomor WhatsApp, kata sandi terenkripsi (scrypt), olahraga favorit, tangan dominan, dan penilaian level bermain (1.0 to 7.0).",
        en: "Account & Identity Data: full name, email address, WhatsApp number, encrypted password hash (scrypt), preferred sports, dominant hand, and self assessed skill levels (1.0 to 7.0).",
      },
      {
        id: "Data Reservasi & Aktivitas: lapangan, tanggal, jam bermain, pelatih pilihan, sewa perlengkapan, catatan sesi pelatih, daftar tunggu, partisipasi Open Play, serta skor pertandingan opsional.",
        en: "Reservation & Activity Data: courts, dates, time slots, selected coaches, gear rentals, coach session notes, waitlist entries, Open Play attendance, and optional logged match scores.",
      },
      {
        id: "Data Transaksi & Perusahaan: nomor faktur IDR, metode dan saluran pembayaran (misalnya QRIS · GoPay atau Xendit Invoice), mutasi Dompet SportLab, serta nama perusahaan opsional untuk keperluan reimburse.",
        en: "Transaction & Company Data: IDR invoice numbers, payment channel labels (such as QRIS · GoPay or Xendit Invoice), SportLab Wallet ledger entries, and optional company names for reimbursement receipts.",
      },
      {
        id: "Data Pertanyaan Korporat: nama PIC, nama perusahaan, jumlah peserta, dan catatan acara saat Anda mengirim permintaan penawaran acara.",
        en: "Corporate Inquiry Data: contact name, company name, expected guest count, and event notes submitted through our corporate proposal form.",
      },
    ],
  },
  {
    id: "payments-security",
    title: {
      id: "3. Pembayaran QRIS & Keamanan Data",
      en: "3. QRIS Payments & Data Security",
    },
    paragraphs: [
      {
        id: "Seluruh pembayaran QRIS langsung dan Xendit Invoice diproses oleh mitra gerbang pembayaran berlisensi kami, Xendit. SportLab tidak pernah melihat, mengumpulkan, atau menyimpan PIN dompet digital, kredensial mobile banking, maupun nomor kartu kredit Anda.",
        en: "All Direct QRIS and Xendit Invoice transactions are processed by our licensed payment gateway partner, Xendit. SportLab never sees, collects, or stores your e wallet PIN, mobile banking credentials, or credit card details.",
      },
      {
        id: "Kata sandi akun disimpan menggunakan algoritma kriptografi scrypt dengan salt unik, sesi login dilindungi cookie HTTP only yang aman, dan seluruh komunikasi situs terenkripsi melalui HTTPS.",
        en: "Account passwords are stored using salted scrypt cryptography, login sessions use secure HTTP only cookies, and all site traffic is encrypted over HTTPS.",
      },
    ],
  },
  {
    id: "usage",
    title: {
      id: "4. Tujuan Penggunaan Data",
      en: "4. How We Use Your Information",
    },
    paragraphs: [
      {
        id: "Data pribadi Anda digunakan secara langsung untuk operasional klub dan peningkatan kualitas layanan:",
        en: "Your personal information is used strictly for club operations and improving your playing experience:",
      },
    ],
    bullets: [
      {
        id: "Mengunci slot lapangan dan pelatih secara atomik selama 10 menit saat proses pembayaran berlangsung.",
        en: "Atomically locking your chosen court and coach slots for 10 minutes during checkout.",
      },
      {
        id: "Mengonfirmasi pesanan, menerbitkan QR Pass Check In, mengunduh undangan kalender (.ics), dan membuat resi IDR resmi.",
        en: "Confirming reservations, generating Check In QR Passes, exporting calendar invites (.ics), and issuing official IDR receipts.",
      },
      {
        id: "Memproses pengembalian dana otomatis ke Dompet SportLab untuk pembatalan, kebijakan hujan outdoor, maupun pembayaran QRIS terlambat.",
        en: "Processing automated SportLab Wallet credits for cancellations, outdoor rain outs, or late QRIS payments.",
      },
      {
        id: "Menghubungi pemain saat slot daftar tunggu terbuka atau memberikan pembaruan operasional arena.",
        en: "Notifying players when a waitlisted slot opens or sharing essential club operational updates.",
      },
    ],
  },
  {
    id: "cookies",
    title: {
      id: "5. Cookie & Penyimpanan Lokal",
      en: "5. Cookies & Local Storage",
    },
    paragraphs: [
      {
        id: "Kami hanya menggunakan cookie fungsional dan penyimpanan browser esensial tanpa pelacak iklan pihak ketiga:",
        en: "We only use essential functional cookies and browser storage with zero third party advertising trackers:",
      },
    ],
    bullets: [
      {
        id: "sportlab_session (Cookie HTTP only): menjaga sesi masuk akun pemain atau staf klub hingga 7 hari.",
        en: "sportlab_session (HTTP only cookie): maintains your authenticated player or staff session for up to 7 days.",
      },
      {
        id: "sportlab_lang (Cookie & localStorage): menyimpan pilihan bahasa ID atau EN Anda di seluruh halaman dan pemuatan ulang.",
        en: "sportlab_lang (Cookie & localStorage): persists your chosen ID or EN language across routes and reloads.",
      },
      {
        id: "sportlab_player_sidebar & sportlab_admin_sidebar (localStorage): mengingat status bilah samping terbuka atau ikon ringkas pada tampilan desktop.",
        en: "sportlab_player_sidebar & sportlab_admin_sidebar (localStorage): remembers your desktop sidebar expanded or icon rail preference.",
      },
    ],
  },
  {
    id: "processors",
    title: {
      id: "6. Mitra Pemroses Data Terpercaya",
      en: "6. Trusted Infrastructure & Processors",
    },
    paragraphs: [
      {
        id: "SportLab tidak menjual atau menyewakan data pribadi Anda kepada pihak mana pun. Data hanya diproses oleh penyedia infrastruktur inti yang diperlukan agar platform berjalan andal: Vercel (hosting aplikasi), Upstash Redis (basis data reservasi & sesi), dan Xendit (pemrosesan pembayaran QRIS & Invoice). Jika Anda memilih tombol WhatsApp Concierge atau Bagikan ke WhatsApp, interaksi tersebut tunduk pada kebijakan privasi WhatsApp.",
        en: "SportLab never sells or rents your personal data to anyone. Data is processed exclusively by core infrastructure providers required to operate the platform reliably: Vercel (application hosting), Upstash Redis (reservation and session database), and Xendit (QRIS and Invoice payment processing). When you tap WhatsApp Concierge or Share to WhatsApp, that interaction is governed by WhatsApp's privacy policy.",
      },
    ],
  },
  {
    id: "rights",
    title: {
      id: "7. Retensi Data & Hak Anda (UU PDP)",
      en: "7. Data Retention & Your Rights (UU PDP)",
    },
    paragraphs: [
      {
        id: "Kami menyimpan data akun selama akun Anda aktif, serta catatan transaksi pembayaran sesuai kewajiban perpajakan dan akuntansi di Indonesia. Berdasarkan UU PDP, Anda berhak untuk:",
        en: "We retain your account profile while active and keep payment invoices as required by Indonesian tax and accounting regulations. Under UU PDP, you have the right to:",
      },
    ],
    bullets: [
      {
        id: "Mengakses, memperbarui, atau memperbaiki data profil dan level bermain langsung melalui halaman Profil di Portal Pemain.",
        en: "Access, update, or correct your profile details and skill levels anytime inside the Player Portal Profile page.",
      },
      {
        id: "Meminta salinan data pribadi atau penghapusan akun Anda dengan menghubungi tim kami melalui email resmi.",
        en: "Request a copy of your personal data or deletion of your account by contacting our team via official email.",
      },
      {
        id: "Menarik persetujuan notifikasi operasional kapan saja melalui pengaturan akun.",
        en: "Withdraw consent for optional notifications at any time through your account settings.",
      },
    ],
  },
];

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: "acceptance",
    title: {
      id: "1. Penerimaan Syarat & Ketentuan",
      en: "1. Acceptance of Terms",
    },
    paragraphs: [
      {
        id: "Dengan mengakses situs web SportLab, membuat akun pemain, memesan lapangan, mengikuti Open Play, atau menggunakan fasilitas di SportLab Arena Jakarta Selatan, Anda menyetujui Syarat & Ketentuan berikut beserta Kebijakan Privasi kami.",
        en: "By accessing the SportLab website, creating a player account, reserving a court, joining Open Play, or using facilities at SportLab Arena Jakarta Selatan, you agree to these Terms & Conditions together with our Privacy Policy.",
      },
      {
        id: "Jam operasional standar SportLab Arena adalah 06:00 to 24:00 WIB setiap hari, kecuali ditentukan lain untuk pemeliharaan lapangan atau acara khusus.",
        en: "Standard operating hours at SportLab Arena are 06:00 to 24:00 WIB daily, unless adjusted for scheduled maintenance or special tournaments.",
      },
    ],
  },
  {
    id: "bookings",
    title: {
      id: "2. Reservasi Lapangan & Kunci Slot 10 Menit",
      en: "2. Court Reservations & 10 Minute Slot Holds",
    },
    paragraphs: [
      {
        id: "Saat Anda menekan tombol Kunci Slot & Bayar QRIS, sistem kami mengunci lapangan pilihan Anda (termasuk pelatih jika dipilih, serta aturan keterkaitan Full Court dan Half Court Basket B1) secara eksklusif selama 10 menit.",
        en: "When you tap Reserve & Pay with QRIS, our system atomically locks your chosen court (plus any selected coach, and Basketball B1 Full Court / Half Court dependencies) exclusively for 10 minutes.",
      },
    ],
    bullets: [
      {
        id: "Jendela pemesanan ke depan mengikuti paket keanggotaan Anda: Player Gratis (7 hari), Club Member (14 hari), Elite Member (21 hari), dan Corporate Club (30 hari).",
        en: "Advance booking windows follow your membership tier: Free Player (7 days), Club Member (14 days), Elite Member (21 days), and Corporate Club (30 days).",
      },
      {
        id: "Pemesanan dianggap sah dan terkonfirmasi hanya setelah pembayaran diterima secara penuh oleh sistem kami atau dikonfirmasi menggunakan saldo Dompet SportLab.",
        en: "A booking is only confirmed once full payment settles through our payment gateway or is confirmed using SportLab Wallet balance.",
      },
      {
        id: "Jika pembayaran QRIS terlambat masuk setelah masa kunci 10 menit habis dan slot telah diambil pemain lain, 100% dana yang diterima akan otomatis dikreditkan ke Dompet SportLab Anda.",
        en: "If a late QRIS payment settles after your 10 minute hold expired and another player took the slot, 100% of the paid amount is automatically credited to your SportLab Wallet.",
      },
    ],
  },
  {
    id: "pricing-payment",
    title: {
      id: "3. Tarif IDR, Pembayaran QRIS & Pajak",
      en: "3. IDR Pricing, QRIS Payments & Tax",
    },
    paragraphs: [
      {
        id: "Seluruh harga ditampilkan dan ditagihkan dalam mata uang Rupiah Indonesia (IDR) dan sudah termasuk PPN 11%. Tarif dihitung secara akurat per blok 30 menit berdasarkan kategori waktu:",
        en: "All prices are quoted and settled strictly in Indonesian Rupiah (IDR) and include 11% PPN. Rates are calculated accurately per 30 minute block based on time bands:",
      },
    ],
    bullets: [
      {
        id: "Off Peak: Senin to Jumat pukul 06:00 to 16:00 WIB (Early Bird pukul 06:00 to 08:00 hari kerja mendapat diskon 20%).",
        en: "Off Peak: Monday to Friday 06:00 to 16:00 WIB (Weekday Early Bird 06:00 to 08:00 receives 20% off).",
      },
      {
        id: "Peak: Senin to Jumat pukul 16:00 to 24:00 WIB.",
        en: "Peak: Monday to Friday 16:00 to 24:00 WIB.",
      },
      {
        id: "Akhir Pekan & Hari Libur Nasional: Sabtu, Minggu, dan tanggal merah resmi Indonesia pukul 06:00 to 24:00 WIB.",
        en: "Weekend & Public Holidays: Saturday, Sunday, and official Indonesian public holidays 06:00 to 24:00 WIB.",
      },
      {
        id: "Transaksi hingga Rp 10.000.000 menggunakan Xendit Direct QRIS. Transaksi di atas Rp 10.000.000 (seperti Corporate Club) otomatis dialihkan ke Xendit Invoice sesuai batas QRIS Bank Indonesia.",
        en: "Orders up to Rp 10.000.000 are paid via Xendit Direct QRIS. Orders above Rp 10.000.000 (such as Corporate Club) automatically use Xendit Invoice in accordance with Bank Indonesia QRIS limits.",
      },
    ],
  },
  {
    id: "cancellation-rain",
    title: {
      id: "4. Kebijakan Pembatalan, Ubah Jadwal & Hujan",
      en: "4. Cancellation, Reschedule & Rain Policy",
    },
    paragraphs: [
      {
        id: "Pengembalian dana untuk pembatalan yang memenuhi syarat dikreditkan secara instan ke Dompet SportLab dan berlaku selama 90 hari sejak tanggal penerbitan (tidak dapat diuangkan kembali ke rekening bank).",
        en: "Eligible cancellation refunds are credited instantly to your SportLab Wallet and remain valid for 90 days from issue (wallet credits are non redeemable for cash).",
      },
    ],
    bullets: [
      {
        id: "24 jam atau lebih sebelum jadwal mulai: pembatalan gratis dengan pengembalian 100% ke Dompet SportLab, atau ubah jadwal gratis ke slot tersedia (selisih harga lebih rendah masuk dompet).",
        en: "24 hours or more before start time: free cancellation with 100% instant SportLab Wallet credit, or free reschedule to any available slot (lower price differences are credited to your wallet).",
      },
      {
        id: "Antara 6 sampai 24 jam sebelum mulai: pengembalian 50% ke Dompet SportLab; Elite Member berhak atas 1 kali ubah jadwal.",
        en: "Between 6 and 24 hours before start time: 50% refund to your SportLab Wallet; Elite Members are allowed 1 reschedule.",
      },
      {
        id: "Kurang dari 6 jam sebelum mulai atau tidak hadir (No Show): tidak ada pengembalian dana maupun ubah jadwal.",
        en: "Less than 6 hours before start time or No Show: non refundable and non reschedulable.",
      },
      {
        id: "Kebijakan Hujan (Lapangan Outdoor): jika hujan deras menghentikan permainan di Tenis T1, Tenis T2, Basket B2, atau Mini Soccer F1 dan dikonfirmasi oleh Front Desk sebagai Hujan, 100% nilai sesi dikembalikan otomatis ke Dompet SportLab.",
        en: "Outdoor Rain Policy: if heavy rain prevents play on Tennis T1, Tennis T2, Basketball B2, or Mini Soccer F1 and Front Desk marks the slot Rained Out, 100% of the booking value is automatically credited to your SportLab Wallet.",
      },
    ],
  },
  {
    id: "memberships-openplay",
    title: {
      id: "5. Keanggotaan, Pelatihan & Open Play",
      en: "5. Memberships, Coaching & Open Play",
    },
    paragraphs: [
      {
        id: "Paket Club Member, Elite Member, dan Corporate Club berlaku selama 30 hari kalender per siklus dan diperpanjang secara manual melalui pengingat serta pembayaran QRIS atau Invoice. Keuntungan bulanan (diskon lapangan, sewa raket gratis, kredit jam Off Peak, dan jatah Open Play) bersifat pribadi dan tidak dapat dipindahtangankan.",
        en: "Club Member, Elite Member, and Corporate Club plans run for 30 calendar days per cycle and renew via reminder with QRIS or Invoice payment. Monthly perks (court discounts, complimentary racket rentals, free Off Peak credits, and monthly Open Play entries) are personal and non transferable.",
      },
      {
        id: "Peserta Open Play diharapkan mendaftar sesuai rentang level bermain yang tercantum demi menjaga kenyamanan dan kualitas pertandingan semua pemain.",
        en: "Open Play participants should register within the posted skill level range to ensure fair, enjoyable matches for everyone on court.",
      },
    ],
  },
  {
    id: "house-rules",
    title: {
      id: "6. Aturan Arena, Sepatu & Keselamatan",
      en: "6. Arena House Rules, Footwear & Safety",
    },
    paragraphs: [
      {
        id: "Demi keamanan pemain dan menjaga kualitas permukaan kelas turnamen di SportLab Arena, setiap pengunjung wajib mematuhi aturan berikut:",
        en: "To protect players and preserve tournament grade playing surfaces at SportLab Arena, every visitor must follow these rules:",
      },
    ],
    bullets: [
      {
        id: "Tiba minimal 15 menit sebelum jadwal mulai dan tunjukkan QR Pass Check In atau kode pemesanan di meja Front Desk.",
        en: "Arrive at least 15 minutes before your slot and present your Check In QR Pass or booking code at the Front Desk.",
      },
      {
        id: "Wajib menggunakan sepatu olahraga bersih bersol tanpa bekas (non marking) di semua lapangan Padel, Tenis, Basket Indoor B1, dan Futsal Indoor F2 serta F3.",
        en: "Clean non marking court shoes are mandatory on all Padel, Tennis, Indoor Basketball B1, and Indoor Futsal F2 and F3 courts.",
      },
      {
        id: "Di Mini Soccer Pitch F1 hanya diperbolehkan sepatu turf (TF). Sepatu pul besi (SG) dilarang keras.",
        en: "Only turf shoes (TF) are permitted on Mini Soccer Pitch F1. Metal studs (SG) are strictly prohibited.",
      },
      {
        id: "Dilarang merokok, membawa makanan atau minuman berwarna ke permukaan lapangan, atau merusak kaca panoramik dan perlengkapan sewa. Kerusakan akibat kelalaian menjadi tanggung jawab penyewa.",
        en: "No smoking, food, or colored drinks on playing surfaces. Players are responsible for any damage to panoramic glass, nets, or rental gear caused by misuse.",
      },
    ],
  },
  {
    id: "liability-law",
    title: {
      id: "7. Batasan Tanggung Jawab & Hukum yang Berlaku",
      en: "7. Liability & Governing Law",
    },
    paragraphs: [
      {
        id: "Olahraga melibatkan aktivitas fisik dengan risiko cedera alami. Setiap pemain bertanggung jawab memastikan kondisi kesehatan diri sendiri sebelum bermain serta menjaga barang bawaan pribadi di dalam loker yang disediakan.",
        en: "Sports involve physical activity carrying inherent risk of injury. Each player is responsible for ensuring personal medical fitness before playing and securing personal belongings inside the lockers provided.",
      },
      {
        id: "Syarat & Ketentuan ini diatur dan ditafsirkan berdasarkan hukum Negara Kesatuan Republik Indonesia. Segala pertanyaan atau penyelesaian sengketa dapat diajukan terlebih dahulu melalui layanan pelanggan kami di hello@sportlab.id.",
        en: "These Terms & Conditions are governed by and construed under the laws of the Republic of Indonesia. Any questions or disputes should first be directed to our support team at hello@sportlab.id.",
      },
    ],
  },
];

export function LegalPageClient({ doc }: { doc: "privacy" | "terms" }) {
  const { bi, lang, t } = useLanguage();
  const isPrivacy = doc === "privacy";
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  const title = isPrivacy ? t("legal.privacyTitle") : t("legal.termsTitle");
  const subtitle = isPrivacy ? t("legal.privacySub") : t("legal.termsSub");

  return (
    <div className="w-full min-w-0">
      {/* Hero */}
      <section className="hero-plum-glow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#3A1A2B] border border-[#ED187A]/40 px-3.5 py-1.5 text-xs font-bold text-[#DEE355] mb-3">
            {isPrivacy ? <ShieldCheck className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
            <span>{t("legal.badge")} · 2026</span>
          </div>

          <h1 className="font-display font-black text-3xl sm:text-5xl text-white">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-[#E5E7EB] mt-2 max-w-2xl leading-relaxed">
            {subtitle}
          </p>

          {/* Switch between Privacy & Terms */}
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/privacy"
              className={`rounded-full px-5 min-h-[44px] inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors ${
                isPrivacy
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {t("legal.privacyTitle")}
            </Link>
            <Link
              href="/terms"
              className={`rounded-full px-5 min-h-[44px] inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors ${
                !isPrivacy
                  ? "bg-white text-[#0B0B0B]"
                  : "bg-[#1B1B1B] text-[#E5E7EB] hover:bg-[#272727]"
              }`}
            >
              <FileText className="w-4 h-4" />
              {t("legal.termsTitle")}
            </Link>
          </div>
        </div>
      </section>

      {/* Body */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sticky Table of Contents */}
          <aside className="hidden lg:block lg:col-span-3 surface-card p-4 sticky top-24 space-y-1.5">
            <p className="text-[11px] uppercase tracking-wider font-bold text-[#9CA3AF] px-2 pb-1">
              {lang === "id" ? "Daftar Isi" : "Contents"}
            </p>
            {sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-[#E5E7EB] hover:bg-[#1B1B1B] hover:text-[#DEE355] transition-colors"
              >
                {bi(sec.title)}
              </a>
            ))}
          </aside>

          {/* Sections */}
          <div className="lg:col-span-9 space-y-4 min-w-0">
            {sections.map((sec) => (
              <article
                key={sec.id}
                id={sec.id}
                className="surface-card p-5 sm:p-7 space-y-3.5 scroll-mt-24"
              >
                <h2 className="font-display font-bold text-lg sm:text-xl text-white">
                  {bi(sec.title)}
                </h2>
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm text-[#E5E7EB] leading-relaxed">
                    {bi(p)}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="space-y-2 pt-1">
                    {sec.bullets.map((b, idx) => (
                      <li
                        key={idx}
                        className="text-sm text-[#E5E7EB] leading-relaxed flex items-start gap-2.5"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ED187A] shrink-0 mt-2" />
                        <span>{bi(b)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}

            {/* Contact & Action Card */}
            <div className="rounded-3xl p-6 bg-gradient-to-br from-[#3D0C24] to-[#141414] border border-[#ED187A]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#DEE355]">
                  {lang === "id" ? "Butuh Bantuan atau Pertanyaan Hukum?" : "Questions About These Policies?"}
                </p>
                <p className="text-sm text-[#E5E7EB] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#ED187A] shrink-0" />
                  <span>hello@sportlab.id · +62 21 720 8890</span>
                </p>
                <p className="text-xs text-[#9CA3AF] flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#DEE355] shrink-0" />
                  <span>SportLab Arena, Jl. Wijaya I, Kebayoran Baru, Jakarta Selatan</span>
                </p>
              </div>
              <Link
                href="/book"
                className="btn-lime px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm shrink-0"
              >
                <span>{t("nav.book")}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

