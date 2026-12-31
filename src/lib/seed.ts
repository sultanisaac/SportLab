import { BatchOp, db } from "./redis";
import { hashPassword } from "./auth";
import { buildLockKeysForSelection } from "./availability";
import { calcEndTime, getJakartaDateStr } from "./time";
import {
  ActivityEvent,
  BlockItem,
  Booking,
  Coach,
  CorporateInquiry,
  Court,
  OpenPlaySession,
  PaymentRecord,
  Player,
  PricingConfig,
  PromoCode,
  SiteConfig,
  WalletEntry,
} from "./types";

const SEED_VERSION = "v1";

export function buildDefaultCourts(): Court[] {
  return [
    // Padel Indoor Panoramic P1 to P4
    ...[1, 2, 3, 4].map(
      (n): Court => ({
        id: `padel_p${n}`,
        code: `P${n}`,
        sport: "padel",
        courtType: "padel_indoor",
        name: { id: `Padel ${n} · Indoor Panoramic`, en: `Padel ${n} · Indoor Panoramic` },
        surface: {
          id: "Rumput monofilamen bertekstur WPT dengan pasir silika",
          en: "WPT grade texturized monofilament turf with silica sand",
        },
        environment: "indoor",
        dimensions: "10m x 20m",
        specs: [
          { id: "Kaca panoramik tempered 12mm", en: "12mm tempered panoramic glass" },
          { id: "Lampu LED anti silau 500 lux", en: "500 lux anti glare LED floodlights" },
          { id: "Langit langit tinggi 11 meter berpendingin udara", en: "11m high ceiling with climate control" },
        ],
        allowedDurations: [60, 90, 120],
        splitPlayers: 4,
        mapCoords: { x: 24 + (n - 1) * 108, y: 28, w: 96, h: 120 },
        active: true,
      })
    ),
    // Padel Semi Outdoor P5 to P6
    ...[5, 6].map(
      (n): Court => ({
        id: `padel_p${n}`,
        code: `P${n}`,
        sport: "padel",
        courtType: "padel_semi_outdoor",
        name: { id: `Padel ${n} · Semi Outdoor Atap`, en: `Padel ${n} · Semi Outdoor Covered` },
        surface: {
          id: "Rumput padel biru bertekstur dengan sirkulasi udara alami",
          en: "Blue texturized padel turf with natural cross ventilation",
        },
        environment: "semi_outdoor",
        dimensions: "10m x 20m",
        specs: [
          { id: "Kanopi baja tahan hujan penuh", en: "Full weatherproof architectural steel canopy" },
          { id: "Kaca panoramik tempered 12mm", en: "12mm tempered panoramic glass" },
          { id: "Lampu LED pertandingan malam 500 lux", en: "500 lux night match LED lighting" },
        ],
        allowedDurations: [60, 90, 120],
        splitPlayers: 4,
        mapCoords: { x: 456 + (n - 5) * 108, y: 28, w: 96, h: 120 },
        active: true,
      })
    ),
    // Tennis T1 to T2 Outdoor Hard Court
    ...[1, 2].map(
      (n): Court => ({
        id: `tennis_t${n}`,
        code: `T${n}`,
        sport: "tennis",
        courtType: "tennis_outdoor",
        name: { id: `Tenis ${n} · Outdoor Championship`, en: `Tennis ${n} · Outdoor Championship` },
        surface: {
          id: "Hard court akrilik berbantalan standar ITF",
          en: "ITF classified cushioned acrylic hard court",
        },
        environment: "outdoor",
        dimensions: "23.77m x 10.97m",
        specs: [
          { id: "Lapisan akrilik kecepatan sedang standar turnamen", en: "Medium pace championship acrylic surface" },
          { id: "Lampu sorot LED malam anti silau", en: "Anti glare night stadium floodlights" },
          { id: "Bangku pemain teduh dan kipas kabut", en: "Shaded player benches with mist cooling" },
        ],
        allowedDurations: [60, 120],
        splitPlayers: 4,
        mapCoords: { x: 24 + (n - 1) * 150, y: 176, w: 136, h: 112 },
        active: true,
      })
    ),
    // Tennis T3 Covered All Weather
    {
      id: "tennis_t3",
      code: "T3",
      sport: "tennis",
      courtType: "tennis_covered",
      name: { id: "Tenis 3 · Atap Segala Cuaca", en: "Tennis 3 · Covered All Weather" },
      surface: {
        id: "Hard court akrilik berbantalan penuh di bawah kanopi tinggi",
        en: "Cushioned championship acrylic under high acoustic canopy",
      },
      environment: "semi_outdoor",
      dimensions: "23.77m x 10.97m",
      specs: [
        { id: "Bermain lancar saat hujan maupun terik", en: "All weather canopy for rain or shine play" },
        { id: "Standar bantalan ramah lutut", en: "Knee friendly multi layer cushion" },
        { id: "Pencahayaan merata 600 lux", en: "Uniform 600 lux competition lighting" },
      ],
      allowedDurations: [60, 120],
      splitPlayers: 4,
      mapCoords: { x: 324, y: 176, w: 136, h: 112 },
      active: true,
    },
    // Basketball B1 Full Court (linked to Half A & Half B)
    {
      id: "basketball_b1_full",
      code: "B1",
      sport: "basketball",
      courtType: "basketball_full",
      name: { id: "Basket B1 · Full Court FIBA", en: "Basketball B1 · FIBA Full Court" },
      surface: {
        id: "Kayu maple keras standar FIBA dengan peredam kejut",
        en: "FIBA standard maple hardwood with shock absorption subfloor",
      },
      environment: "indoor",
      dimensions: "28m x 15m",
      specs: [
        { id: "Papan pantul kaca tempered standar arena", en: "Arena grade tempered glass backboards" },
        { id: "Papan skor elektronik dan shot clock 24 detik", en: "Electronic scoreboard and 24s shot clock" },
        { id: "Wajib sepatu basket dalam ruangan tanpa bekas", en: "Non marking indoor basketball shoes required" },
      ],
      allowedDurations: [60, 120],
      splitPlayers: 10,
      linkedCourts: ["basketball_b1_half_a", "basketball_b1_half_b"],
      mapCoords: { x: 484, y: 176, w: 184, h: 112 },
      active: true,
    },
    {
      id: "basketball_b1_half_a",
      code: "B1-A",
      sport: "basketball",
      courtType: "basketball_half",
      name: { id: "Basket B1 · Half Court A", en: "Basketball B1 · Half Court A" },
      surface: {
        id: "Setengah lapangan kayu maple keras sisi utara",
        en: "North half FIBA maple hardwood court",
      },
      environment: "indoor",
      dimensions: "14m x 15m",
      specs: [
        { id: "Ideal untuk latihan tembak dan 3x3 atau 4v4", en: "Ideal for shooting drills, 3x3, or 4v4 runs" },
        { id: "Ring breakaway standar FIBA", en: "FIBA breakaway rim and glass backboard" },
        { id: "AC arena penuh", en: "Full arena air conditioning" },
      ],
      allowedDurations: [60, 120],
      splitPlayers: 6,
      parentCourt: "basketball_b1_full",
      mapCoords: { x: 484, y: 176, w: 88, h: 112 },
      active: true,
    },
    {
      id: "basketball_b1_half_b",
      code: "B1-B",
      sport: "basketball",
      courtType: "basketball_half",
      name: { id: "Basket B1 · Half Court B", en: "Basketball B1 · Half Court B" },
      surface: {
        id: "Setengah lapangan kayu maple keras sisi selatan",
        en: "South half FIBA maple hardwood court",
      },
      environment: "indoor",
      dimensions: "14m x 15m",
      specs: [
        { id: "Ideal untuk latihan tembak dan 3x3 atau 4v4", en: "Ideal for shooting drills, 3x3, or 4v4 runs" },
        { id: "Ring breakaway standar FIBA", en: "FIBA breakaway rim and glass backboard" },
        { id: "AC arena penuh", en: "Full arena air conditioning" },
      ],
      allowedDurations: [60, 120],
      splitPlayers: 6,
      parentCourt: "basketball_b1_full",
      mapCoords: { x: 580, y: 176, w: 88, h: 112 },
      active: true,
    },
    {
      id: "basketball_b2",
      code: "B2",
      sport: "basketball",
      courtType: "basketball_3x3",
      name: { id: "Basket B2 · Outdoor 3x3", en: "Basketball B2 · Outdoor 3x3" },
      surface: {
        id: "Ubin poliuretan interlock cengkeram tinggi",
        en: "High grip FIBA 3x3 interlocking sport tiles",
      },
      environment: "outdoor",
      dimensions: "15m x 11m",
      specs: [
        { id: "Dirancang khusus untuk pertandingan 3x3 cepat", en: "Purpose built for fast 3x3 street runs" },
        { id: "Lampu sorot LED malam", en: "Night LED floodlights" },
        { id: "Shot clock 12 detik portabel tersedia", en: "Portable 12s shot clock available" },
      ],
      allowedDurations: [60, 120],
      splitPlayers: 6,
      mapCoords: { x: 682, y: 176, w: 94, h: 112 },
      active: true,
    },
    // Football Mini Soccer 7v7 F1
    {
      id: "football_f1",
      code: "F1",
      sport: "football",
      courtType: "football_minisoccer",
      name: { id: "Mini Soccer 7v7 · Pitch F1", en: "Mini Soccer 7v7 · Pitch F1" },
      surface: {
        id: "Rumput sintetis FIFA Quality Pro dengan shock pad",
        en: "FIFA Quality Pro synthetic turf with shock pad",
      },
      environment: "outdoor",
      dimensions: "55m x 35m",
      specs: [
        { id: "Jaring pengaman tinggi penuh di sekeliling lapangan", en: "Full perimeter high ball catch netting" },
        { id: "Lampu stadion LED 4 tiang terang merata", en: "4 mast stadium LED floodlights" },
        { id: "Khusus sepatu turf (TF), dilarang pul besi", en: "Turf shoes (TF) only, no metal studs" },
      ],
      allowedDurations: [60, 90, 120],
      splitPlayers: 14,
      mapCoords: { x: 24, y: 316, w: 380, h: 148 },
      active: true,
    },
    // Indoor Futsal F2 & F3
    ...[2, 3].map(
      (n): Court => ({
        id: `football_f${n}`,
        code: `F${n}`,
        sport: "football",
        courtType: "football_futsal",
        name: { id: `Futsal Indoor · Court F${n}`, en: `Indoor Futsal · Court F${n}` },
        surface: {
          id: "Lantai vinil olahraga cengkeram tinggi standar FIFA",
          en: "High grip FIFA spec indoor vinyl sport flooring",
        },
        environment: "indoor",
        dimensions: "40m x 20m",
        specs: [
          { id: "Gawang futsal standar resmi FIFA", en: "Official FIFA specification futsal goals" },
          { id: "Sirkulasi udara sejuk dan bebas hujan", en: "Climate ventilated indoor arena" },
          { id: "Sepatu futsal sol rata tanpa bekas", en: "Flat non marking indoor futsal shoes" },
        ],
        allowedDurations: [60, 120],
        splitPlayers: 10,
        mapCoords: { x: 424 + (n - 2) * 180, y: 316, w: 168, h: 148 },
        active: true,
      })
    ),
  ];
}

export function buildDefaultPricing(): PricingConfig {
  return {
    offPeakStartHour: 6,
    offPeakEndHour: 16,
    peakStartHour: 16,
    peakEndHour: 24,
    earlyBirdStartHour: 6,
    earlyBirdEndHour: 8,
    earlyBirdDiscountPct: 20,
    rates: {
      padel_indoor: {
        courtType: "padel_indoor",
        sport: "padel",
        name: { id: "Padel Indoor Panoramic", en: "Indoor Panoramic Padel" },
        off_peak: 350_000,
        peak: 500_000,
        weekend: 550_000,
        durations: [60, 90, 120],
        splitPlayers: 4,
        courtsLabel: "P1 to P4",
      },
      padel_semi_outdoor: {
        courtType: "padel_semi_outdoor",
        sport: "padel",
        name: { id: "Padel Semi Outdoor Atap", en: "Semi Outdoor Covered Padel" },
        off_peak: 300_000,
        peak: 425_000,
        weekend: 475_000,
        durations: [60, 90, 120],
        splitPlayers: 4,
        courtsLabel: "P5 to P6",
      },
      tennis_outdoor: {
        courtType: "tennis_outdoor",
        sport: "tennis",
        name: { id: "Tenis Outdoor Championship Hard Court", en: "Outdoor Championship Hard Court" },
        off_peak: 200_000,
        peak: 300_000,
        weekend: 325_000,
        durations: [60, 120],
        splitPlayers: 4,
        courtsLabel: "T1 to T2",
      },
      tennis_covered: {
        courtType: "tennis_covered",
        sport: "tennis",
        name: { id: "Tenis Atap Segala Cuaca", en: "Covered All Weather Tennis" },
        off_peak: 275_000,
        peak: 375_000,
        weekend: 400_000,
        durations: [60, 120],
        splitPlayers: 4,
        courtsLabel: "T3",
      },
      basketball_full: {
        courtType: "basketball_full",
        sport: "basketball",
        name: { id: "Basket Indoor FIBA Full Court", en: "Indoor FIBA Full Court" },
        off_peak: 600_000,
        peak: 850_000,
        weekend: 900_000,
        durations: [60, 120],
        splitPlayers: 10,
        courtsLabel: "B1",
      },
      basketball_half: {
        courtType: "basketball_half",
        sport: "basketball",
        name: { id: "Basket Indoor Half Court A atau B", en: "Indoor Half Court A or B" },
        off_peak: 325_000,
        peak: 450_000,
        weekend: 475_000,
        durations: [60, 120],
        splitPlayers: 6,
        courtsLabel: "B1 Split",
      },
      basketball_3x3: {
        courtType: "basketball_3x3",
        sport: "basketball",
        name: { id: "Basket Outdoor 3x3", en: "Outdoor 3x3 Court" },
        off_peak: 175_000,
        peak: 250_000,
        weekend: 275_000,
        durations: [60, 120],
        splitPlayers: 6,
        courtsLabel: "B2",
      },
      football_minisoccer: {
        courtType: "football_minisoccer",
        sport: "football",
        name: { id: "Mini Soccer 7v7", en: "Mini Soccer 7v7" },
        off_peak: 1_200_000,
        peak: 1_800_000,
        weekend: 2_000_000,
        durations: [60, 90, 120],
        splitPlayers: 14,
        courtsLabel: "F1",
      },
      football_futsal: {
        courtType: "football_futsal",
        sport: "football",
        name: { id: "Futsal Indoor", en: "Indoor Futsal" },
        off_peak: 300_000,
        peak: 450_000,
        weekend: 500_000,
        durations: [60, 120],
        splitPlayers: 10,
        courtsLabel: "F2 to F3",
      },
    },
    rentals: [
      { id: "padel_racket", sport: "padel", name: { id: "Sewa Raket Padel", en: "Padel Racket Rental" }, price: 50_000, unit: "per_booking", maxQty: 4 },
      { id: "padel_balls", sport: "padel", name: { id: "Bola Padel Tabung Baru (Beli)", en: "Padel Balls New Tube (Buy)" }, price: 120_000, unit: "buy", maxQty: 4 },
      { id: "tennis_racket", sport: "tennis", name: { id: "Sewa Raket Tenis", en: "Tennis Racket Rental" }, price: 50_000, unit: "per_booking", maxQty: 4 },
      { id: "tennis_balls", sport: "tennis", name: { id: "Bola Tenis Tabung Isi 4", en: "Tennis Balls Tube of 4" }, price: 110_000, unit: "buy", maxQty: 4 },
      { id: "basketball_ball", sport: "basketball", name: { id: "Sewa Bola Basket", en: "Basketball Rental" }, price: 30_000, unit: "per_booking", maxQty: 2 },
      { id: "football_ball", sport: "football", name: { id: "Sewa Bola Sepak / Futsal", en: "Football / Futsal Ball Rental" }, price: 40_000, unit: "per_booking", maxQty: 2 },
      { id: "bib_set", sport: "football", name: { id: "Set Rompi Tim (14 pcs)", en: "Bib Set (14 pcs)" }, price: 50_000, unit: "per_booking", maxQty: 2 },
      { id: "referee", sport: "football", name: { id: "Wasit Mini Soccer (per jam)", en: "Mini Soccer Referee (per hour)" }, price: 250_000, unit: "per_hour", maxQty: 1 },
      { id: "match_video", sport: "all", name: { id: "Rekaman Video Pertandingan (per jam)", en: "Match Video Recording (per hour)" }, price: 150_000, unit: "per_hour", maxQty: 1 },
      { id: "towel", sport: "all", name: { id: "Handuk Mandi", en: "Bath Towel" }, price: 25_000, unit: "per_booking", maxQty: 6 },
      { id: "locker_pass", sport: "all", name: { id: "Akses Loker Harian", en: "Locker Day Pass" }, price: 20_000, unit: "per_booking", maxQty: 6 },
    ],
    coachingPrograms: [
      {
        id: "padel_private_cert",
        sport: "padel",
        name: { id: "Padel Privat 1:1 (Pelatih Bersertifikat)", en: "Padel Private 1:1 (Certified Coach)" },
        format: { id: "60 menit, biaya lapangan terpisah", en: "60 min, court fee added separately" },
        price: 450_000,
        unitLabel: { id: "/ sesi", en: "/ session" },
        courtIncluded: false,
      },
      {
        id: "padel_private_head",
        sport: "padel",
        name: { id: "Padel Privat 1:1 (Kepala Pelatih)", en: "Padel Private 1:1 (Head Coach)" },
        format: { id: "60 menit bersama Coach Arga, biaya lapangan terpisah", en: "60 min with Head Coach, court fee added separately" },
        price: 650_000,
        unitLabel: { id: "/ sesi", en: "/ session" },
        courtIncluded: false,
      },
      {
        id: "padel_duo",
        sport: "padel",
        name: { id: "Padel Duo Lesson", en: "Padel Duo Lesson" },
        format: { id: "60 menit, 2 pemain, biaya lapangan terpisah", en: "60 min, 2 players, court fee added separately" },
        price: 600_000,
        unitLabel: { id: "/ sesi", en: "/ session" },
        courtIncluded: false,
      },
      {
        id: "padel_clinic",
        sport: "padel",
        name: { id: "Klinik Grup Padel", en: "Padel Group Clinic" },
        format: { id: "90 menit, 4 pemain, sudah termasuk lapangan", en: "90 min, 4 players, court included" },
        price: 200_000,
        unitLabel: { id: "/ pemain", en: "/ player" },
        courtIncluded: true,
      },
      {
        id: "tennis_private",
        sport: "tennis",
        name: { id: "Tenis Privat 1:1", en: "Tennis Private 1:1" },
        format: { id: "60 menit, biaya lapangan terpisah", en: "60 min, court fee added separately" },
        price: 400_000,
        unitLabel: { id: "/ sesi", en: "/ session" },
        courtIncluded: false,
      },
      {
        id: "tennis_junior",
        sport: "tennis",
        name: { id: "Akademi Junior Tenis", en: "Tennis Junior Academy" },
        format: { id: "8 sesi / bulan, usia 6 sampai 15 tahun, termasuk lapangan", en: "8 sessions / month, ages 6 to 15, court included" },
        price: 1_600_000,
        unitLabel: { id: "/ bulan", en: "/ month" },
        courtIncluded: true,
      },
      {
        id: "basketball_skills",
        sport: "basketball",
        name: { id: "Latihan Skill Basket", en: "Basketball Skills Training" },
        format: { id: "60 menit, 1 sampai 3 pemain, biaya lapangan terpisah", en: "60 min, 1 to 3 players, court fee added separately" },
        price: 350_000,
        unitLabel: { id: "/ sesi", en: "/ session" },
        courtIncluded: false,
      },
      {
        id: "football_team",
        sport: "football",
        name: { id: "Latihan Tim Sepak Bola / Futsal", en: "Football / Futsal Team Training" },
        format: { id: "90 menit, hingga 14 pemain, sudah termasuk lapangan", en: "90 min, up to 14 players, court included" },
        price: 1_500_000,
        unitLabel: { id: "/ sesi", en: "/ session" },
        courtIncluded: true,
      },
      {
        id: "goalkeeper_spec",
        sport: "football",
        name: { id: "Sesi Spesialis Kiper", en: "Goalkeeper Specialist Session" },
        format: { id: "60 menit bersama Coach Yudha, biaya lapangan terpisah", en: "60 min with Specialist Coach, court fee added separately" },
        price: 300_000,
        unitLabel: { id: "/ sesi", en: "/ session" },
        courtIncluded: false,
      },
      {
        id: "private_5_pack",
        sport: "all",
        name: { id: "Paket 5 Sesi Privat (Semua Cabang)", en: "5 Session Private Pack (Any Sport)" },
        format: { id: "Berlaku 60 hari, hemat 10% dari tarif reguler", en: "Valid 60 days, 10% off standard session rate" },
        price: 2_025_000,
        unitLabel: { id: "/ 5 sesi", en: "/ 5 sessions" },
        courtIncluded: false,
        isPack: true,
        packSessions: 5,
      },
    ],
    memberships: {
      free: {
        slug: "free",
        name: { id: "Player (Gratis)", en: "Player (Free Account)" },
        price: 0,
        bookingWindowDays: 7,
        courtDiscountPct: 0,
        coachingDiscountPct: 0,
        freeOffPeakHours: 0,
        freeOpenPlayPerMonth: 0,
        freeRacketRental: false,
        benefits: [
          { id: "Jendela pemesanan 7 hari ke depan", en: "7 day advance booking window" },
          { id: "Riwayat pemesanan dan resi IDR instan", en: "Full booking history and instant IDR receipts" },
          { id: "Dompet SportLab dan akses Open Play", en: "SportLab Wallet and Open Play access" },
        ],
      },
      club: {
        slug: "club",
        name: { id: "Club Member", en: "Club Member" },
        price: 750_000,
        bookingWindowDays: 14,
        courtDiscountPct: 10,
        coachingDiscountPct: 0,
        freeOffPeakHours: 0,
        freeOpenPlayPerMonth: 1,
        freeRacketRental: true,
        popular: true,
        benefits: [
          { id: "Diskon 10% semua pemesanan lapangan", en: "10% off all court bookings" },
          { id: "Jendela pemesanan 14 hari ke depan", en: "14 day advance booking window" },
          { id: "Gratis sewa raket padel atau tenis", en: "Free padel or tennis racket rental" },
          { id: "1x Open Play gratis setiap bulan", en: "1 free Open Play session every month" },
          { id: "Undangan acara sosial khusus member", en: "Access to member only social events" },
        ],
      },
      elite: {
        slug: "elite",
        name: { id: "Elite Member", en: "Elite Member" },
        price: 1_950_000,
        bookingWindowDays: 21,
        courtDiscountPct: 20,
        coachingDiscountPct: 15,
        freeOffPeakHours: 2,
        freeOpenPlayPerMonth: 2,
        freeRacketRental: true,
        benefits: [
          { id: "Diskon 20% semua lapangan dan 15% pelatihan", en: "20% off all courts and 15% off coaching" },
          { id: "Jendela pemesanan prioritas 21 hari", en: "21 day priority booking window" },
          { id: "2 jam Off Peak gratis / bulan (kredit dompet)", en: "2 free Off Peak court hours / month (wallet credit)" },
          { id: "Daftar tunggu prioritas, gratis loker dan handuk", en: "Priority waitlist, free locker and towel" },
          { id: "2x guest pass bulanan", en: "2 monthly guest passes" },
        ],
      },
      corporate: {
        slug: "corporate",
        name: { id: "Corporate Club", en: "Corporate Club" },
        price: 12_500_000,
        bookingWindowDays: 30,
        courtDiscountPct: 20,
        coachingDiscountPct: 15,
        freeOffPeakHours: 40,
        freeOpenPlayPerMonth: 10,
        freeRacketRental: true,
        requiresInvoice: true,
        benefits: [
          { id: "40 jam lapangan / bulan untuk semua cabang", en: "40 court hours / month across any sport" },
          { id: "Jendela pemesanan 30 hari hingga 50 akun karyawan", en: "30 day booking window for up to 50 employees" },
          { id: "Tagihan bulanan resmi via Xendit Invoice", en: "Monthly corporate invoice via Xendit Invoice" },
          { id: "1 hari turnamen kantor per kuartal", en: "1 branded corporate tournament day per quarter" },
        ],
      },
    },
  };
}

export function buildDefaultHolidays(): string[] {
  return [
    "2026-01-01",
    "2026-01-16",
    "2026-02-17",
    "2026-03-19",
    "2026-03-20",
    "2026-03-21",
    "2026-04-03",
    "2026-05-01",
    "2026-05-14",
    "2026-05-27",
    "2026-05-31",
    "2026-06-01",
    "2026-06-16",
    "2026-08-17",
    "2026-08-25",
    "2026-12-25",
    "2027-01-01",
    "2027-02-06",
    "2027-03-09",
    "2027-03-10",
    "2027-03-26",
    "2027-05-01",
    "2027-05-06",
    "2027-05-17",
    "2027-06-01",
    "2027-08-17",
    "2027-12-25",
  ];
}

export function buildDefaultCoaches(): Coach[] {
  const fullWeek = {
    0: [{ start: "07:00", end: "21:00" }],
    1: [{ start: "07:00", end: "22:00" }],
    2: [{ start: "07:00", end: "22:00" }],
    3: [{ start: "07:00", end: "22:00" }],
    4: [{ start: "07:00", end: "22:00" }],
    5: [{ start: "07:00", end: "22:00" }],
    6: [{ start: "07:00", end: "21:00" }],
  };
  return [
    {
      id: "coach_arga",
      name: "Arga Wibowo",
      sports: ["padel"],
      title: { id: "Kepala Pelatih Padel", en: "Head Padel Coach" },
      bio: {
        id: "Mantan pemain tim nasional padel Indonesia dengan pengalaman melatih lebih dari 1.500 sesi privat dan klinik taktik dinding kaca.",
        en: "Former Indonesian national padel squad player with over 1,500 private lessons and glass wall tactical clinics.",
      },
      certifications: ["FIP Level 2", "Ex National Padel Team"],
      languages: ["ID", "EN"],
      hourlyRate: 650_000,
      rating: 4.9,
      sessionsCount: 428,
      isHeadCoach: true,
      photo: "/images/coach-academy.jpg",
      weeklyAvailability: fullWeek,
      active: true,
    },
    {
      id: "coach_sofia",
      name: "Sofia Hartono",
      sports: ["padel", "tennis"],
      title: { id: "Pelatih Padel & Tenis Bersertifikat", en: "Certified Padel & Tennis Coach" },
      bio: {
        id: "Pelatih bersertifikat PTR yang fokus membangun fondasi footwork, kontrol voli, dan transisi cepat dari tenis ke padel.",
        en: "PTR certified coach focused on footwork fundamentals, crisp net volleys, and smooth transitions from tennis to padel.",
      },
      certifications: ["PTR Certified", "Padel MBA"],
      languages: ["ID", "EN"],
      hourlyRate: 450_000,
      rating: 4.9,
      sessionsCount: 312,
      isHeadCoach: false,
      photo: "/Homepage/sport-padel.jpg",
      weeklyAvailability: fullWeek,
      active: true,
    },
    {
      id: "coach_kevin",
      name: "Kevin Siregar",
      sports: ["tennis"],
      title: { id: "Kepala Pelatih Tenis & Akademi Junior", en: "Head Tennis & Junior Academy Coach" },
      bio: {
        id: "Pelatih ITF Level 2 yang memimpin program Akademi Junior SportLab dan sesi pembenahan servis untuk pemain kompetitif.",
        en: "ITF Level 2 coach leading the SportLab Junior Academy and serve biomechanics sessions for competitive players.",
      },
      certifications: ["ITF Level 2", "Junior Development Specialist"],
      languages: ["ID", "EN"],
      hourlyRate: 400_000,
      rating: 4.8,
      sessionsCount: 289,
      isHeadCoach: true,
      photo: "/Homepage/sport-tennis.jpg",
      weeklyAvailability: fullWeek,
      active: true,
    },
    {
      id: "coach_michael",
      name: "Michael Tanoto",
      sports: ["basketball"],
      title: { id: "Pelatih Skill Basket", en: "Basketball Skills Coach" },
      bio: {
        id: "Mantan pemain liga profesional IBL yang melatih mekanika tembakan, ball handling, dan pengambilan keputusan pick and roll.",
        en: "Former IBL pro guard specializing in shooting mechanics, ball handling, and pick and roll decision making.",
      },
      certifications: ["Ex IBL Player", "PERBASI License B"],
      languages: ["ID", "EN"],
      hourlyRate: 350_000,
      rating: 4.9,
      sessionsCount: 196,
      isHeadCoach: true,
      photo: "/Homepage/sport-basketball.jpg",
      weeklyAvailability: fullWeek,
      active: true,
    },
    {
      id: "coach_rendy",
      name: "Rendy Saputra",
      sports: ["football"],
      title: { id: "Pelatih Sepak Bola & Futsal", en: "Football & Futsal Coach" },
      bio: {
        id: "Pemegang lisensi AFC C untuk pembinaan tim Mini Soccer 7v7, pola pressing futsal 5v5, dan persiapan liga korporat.",
        en: "AFC C licensed coach specializing in 7v7 Mini Soccer shape, 5v5 futsal pressing patterns, and corporate league prep.",
      },
      certifications: ["AFC C License", "FIFA Futsal Level 1"],
      languages: ["ID", "EN"],
      hourlyRate: 400_000,
      rating: 4.8,
      sessionsCount: 241,
      isHeadCoach: true,
      photo: "/Homepage/sport-football.jpg",
      weeklyAvailability: fullWeek,
      active: true,
    },
    {
      id: "coach_yudha",
      name: "Yudha Prakoso",
      sports: ["football"],
      title: { id: "Pelatih Spesialis Kiper", en: "Goalkeeper Specialist Coach" },
      bio: {
        id: "Melatih refleks jarak dekat, penempatan posisi gawang Mini Soccer dan Futsal, serta distribusi bola cepat.",
        en: "Focused on close range reflexes, Mini Soccer and Futsal angle positioning, and rapid ball distribution.",
      },
      certifications: ["AFC Goalkeeping Level 1"],
      languages: ["ID"],
      hourlyRate: 300_000,
      rating: 4.9,
      sessionsCount: 148,
      isHeadCoach: false,
      photo: "/Homepage/sport-football.jpg",
      weeklyAvailability: fullWeek,
      active: true,
    },
  ];
}

export function buildDefaultPromos(): PromoCode[] {
  return [
    {
      code: "PLAYNOW10",
      type: "percent",
      value: 10,
      minSpend: 0,
      offPeakOnly: false,
      newUsersOnly: false,
      validFrom: "2026-01-01",
      validUntil: "2027-12-31",
      maxUses: 1000,
      usedCount: 42,
      active: true,
      description: {
        id: "Diskon 10% biaya lapangan untuk semua cabang olahraga",
        en: "10% off court fee across all sports",
      },
    },
    {
      code: "MORNING50",
      type: "fixed",
      value: 50_000,
      minSpend: 300_000,
      offPeakOnly: true,
      newUsersOnly: false,
      validFrom: "2026-01-01",
      validUntil: "2027-12-31",
      maxUses: 500,
      usedCount: 18,
      active: true,
      description: {
        id: "Potongan Rp 50.000 untuk jadwal Off Peak di atas Rp 300.000",
        en: "Rp 50.000 off Off Peak bookings above Rp 300.000",
      },
    },
    {
      code: "FIRSTSERVE",
      type: "percent",
      value: 20,
      minSpend: 0,
      offPeakOnly: false,
      newUsersOnly: true,
      validFrom: "2026-01-01",
      validUntil: "2027-12-31",
      maxUses: 500,
      usedCount: 25,
      active: true,
      description: {
        id: "Diskon 20% pemesanan pertama khusus akun pemain baru",
        en: "20% off first booking for new player accounts",
      },
    },
  ];
}

export function buildDefaultSiteConfig(): SiteConfig {
  return {
    clubName: "SportLab",
    address: {
      id: "SportLab Arena, Jl. Wijaya I, Kebayoran Baru, Jakarta Selatan",
      en: "SportLab Arena, Jl. Wijaya I, Kebayoran Baru, Jakarta Selatan",
    },
    openHour: 6,
    closeHour: 24,
    hoursLabel: {
      id: "06:00 to 24:00 Setiap Hari",
      en: "06:00 to 24:00 Daily",
    },
    phone: "+62 21 720 8890",
    whatsapp: "6281288904410",
    email: "hello@sportlab.id",
    instagram: "@sportlab.jkt",
    announcement: {
      id: "Promo Pagi Hari Kerja: Padel mulai Rp 250.000 / jam sebelum 10:00 · Pesan Sekarang →",
      en: "Weekday Morning Deal: Padel from Rp 250.000 / hour before 10:00 · Book Now →",
    },
    heroEyebrow: {
      id: "KLUB MULTI OLAHRAGA PREMIUM JAKARTA",
      en: "JAKARTA'S PREMIUM MULTI SPORT CLUB",
    },
    heroTitle: {
      id: "Lapanganmu. Permainanmu. Dipesan dalam 60 Detik.",
      en: "Your Court. Your Game. Booked in 60 Seconds.",
    },
    heroSubtitle: {
      id: "6 lapangan padel, 3 lapangan tenis, basket standar FIBA, serta mini soccer dan futsal FIFA Quality di satu arena dengan jadwal langsung dan pembayaran QRIS instan.",
      en: "6 padel courts, 3 tennis courts, FIBA basketball, and FIFA Quality mini soccer and futsal under one roof, with live availability and instant QRIS payment.",
    },
    freeCancelHours: 24,
    partialCancelHours: 6,
    holdTtlMinutes: 10,
    reviews: [
      {
        id: "rev_1",
        author: "Raka Pratama",
        role: { id: "Pemain Padel Level 3.5", en: "Padel Player Level 3.5" },
        sport: "padel",
        rating: 5,
        text: {
          id: "Kaca panoramik Padel 1 sampai 4 benar benar jernih dan lampunya tidak menyilaukan. Pesan jam 7 malam langsung bayar QRIS lewat GoPay, beres kurang dari semenit.",
          en: "Panoramic glass on Padel 1 to 4 is crystal clear with zero glare under night lights. Booked 19:00 and paid via QRIS in under a minute.",
        },
      },
      {
        id: "rev_2",
        author: "Nadia Kusuma",
        role: { id: "Peserta Klinik Coach Arga", en: "Coach Arga Clinic Player" },
        sport: "padel",
        rating: 5,
        text: {
          id: "Klinik bersama Coach Arga bikin permainan bandeja dan pantulan kaca saya naik drastis dalam sebulan. Kafenya juga enak buat ngopi setelah main.",
          en: "Coach Arga's clinic leveled up my bandeja and glass wall timing within a month. The lounge espresso bar after a match is unmatched.",
        },
      },
      {
        id: "rev_3",
        author: "Bagas Mahendra",
        role: { id: "Kapten Komunitas Mini Soccer", en: "Mini Soccer Squad Captain" },
        sport: "football",
        rating: 5,
        text: {
          id: "Rumput Mini Soccer 7v7 di Pitch F1 empuk di lutut dan aliran bolanya cepat. Fitur estimasi patungan per orang sangat membantu kumpul tim kantor tiap Kamis.",
          en: "The 7v7 turf on Pitch F1 feels cushioned on the knees with true ball roll. The split the bill estimate makes organizing our Thursday office squad effortless.",
        },
      },
      {
        id: "rev_4",
        author: "Clara Wijaya",
        role: { id: "Club Member · Tenis 3.0", en: "Club Member · Tennis 3.0" },
        sport: "tennis",
        rating: 5,
        text: {
          id: "Lapangan Tenis T3 beratap menyelamatkan jadwal latihan kami waktu Jakarta hujan deras. Resi QRIS langsung masuk akun dan rapi buat arsip.",
          en: "Covered Tennis Court T3 saved our match during a Jakarta downpour. The QRIS receipt lands directly in my portal right away.",
        },
      },
      {
        id: "rev_5",
        author: "Dimas Haryanto",
        role: { id: "Pemain Basket 3x3 & Full Court", en: "Basketball 3x3 & Full Court Player" },
        sport: "basketball",
        rating: 5,
        text: {
          id: "Lantai maple Basket B1 kesat dan shot clock elektronik bikin main serasa liga pro. Suka banget bisa sewa Half Court buat latihan tembak pagi.",
          en: "The maple hardwood on Basketball B1 has great grip and the electronic shot clock feels pro. Booking a Half Court for morning shooting runs is super convenient.",
        },
      },
      {
        id: "rev_6",
        author: "Tari Gunawan",
        role: { id: "Orang Tua Akademi Junior", en: "Junior Academy Parent" },
        sport: "tennis",
        rating: 5,
        text: {
          id: "Coach Kevin sabar banget melatih anak saya di Akademi Junior. Area tunggu berpendingin udara, ruang bilas bersih, dan parkir luas.",
          en: "Coach Kevin is so patient with my son in Junior Academy. Air conditioned viewing deck, spotless rainfall showers, and plenty of parking.",
        },
      },
    ],
    faqs: [
      {
        id: "faq_1",
        sport: "general",
        question: { id: "Bagaimana cara memesan lapangan di SportLab?", en: "How do I book a court at SportLab?" },
        answer: {
          id: "Pilih cabang olahraga, tanggal, dan jam di halaman Pesan Lapangan. Sistem mengunci slot selama 10 menit agar tidak diambil orang lain saat Anda menyelesaikan pembayaran QRIS.",
          en: "Pick your sport, date, and time on the Book a Court page. Your slot is atomically held for 10 minutes while you complete QRIS payment.",
        },
      },
      {
        id: "faq_2",
        sport: "general",
        question: { id: "Aplikasi pembayaran QRIS apa saja yang didukung?", en: "Which payment apps work with SportLab QRIS?" },
        answer: {
          id: "Semua dompet digital dan mobile banking Indonesia yang mendukung QRIS: GoPay, OVO, DANA, ShopeePay, LinkAja, BCA mobile, myBCA, Livin by Mandiri, BRImo, BNI Mobile, dan lainnya.",
          en: "Every Indonesian e wallet and mobile banking app supporting QRIS: GoPay, OVO, DANA, ShopeePay, LinkAja, BCA mobile, myBCA, Livin by Mandiri, BRImo, BNI Mobile, and more.",
        },
      },
      {
        id: "faq_3",
        sport: "general",
        question: { id: "Apa yang terjadi jika kode QRIS kedaluwarsa?", en: "What happens if my QRIS code expires?" },
        answer: {
          id: "Jika waktu QRIS habis dan kunci slot masih aktif, tekan Buat Ulang QR. Jika pembayaran terlambat masuk setelah slot diambil pemain lain, dana penuh otomatis masuk ke Dompet SportLab Anda.",
          en: "If the QR expires while your hold is still active, tap Regenerate QR. If a late payment arrives after the slot was taken by someone else, 100% of the amount is automatically credited to your SportLab Wallet.",
        },
      },
      {
        id: "faq_4",
        sport: "general",
        question: { id: "Bagaimana kebijakan pembatalan dan ubah jadwal?", en: "What is the cancellation and reschedule policy?" },
        answer: {
          id: "Pembatalan minimal 24 jam sebelum mulai mendapat pengembalian 100% ke Dompet SportLab atau ubah jadwal gratis. Antara 6 sampai 24 jam mendapat kredit dompet 50%. Kurang dari 6 jam tidak ada pengembalian dana.",
          en: "Cancelling 24 hours or more before start gives a 100% instant refund to your SportLab Wallet or a free reschedule. Between 6 and 24 hours gives 50% wallet credit. Under 6 hours is non refundable.",
        },
      },
      {
        id: "faq_5",
        sport: "general",
        question: { id: "Bagaimana kebijakan hujan untuk lapangan outdoor?", en: "What is the rain policy for outdoor courts?" },
        answer: {
          id: "Jika hujan deras menghentikan permainan di lapangan outdoor (Tenis T1, T2, Basket B2, atau Mini Soccer F1), tim Front Desk menandai sesi sebagai Hujan dan 100% dana otomatis kembali ke Dompet SportLab.",
          en: "If heavy rain stops play on outdoor courts (Tennis T1, T2, Basketball B2, or Mini Soccer F1), our Front Desk marks the slot Rained Out and 100% is automatically refunded to your SportLab Wallet.",
        },
      },
      {
        id: "faq_6",
        sport: "padel",
        question: { id: "Apakah raket dan bola tersedia untuk disewa?", en: "Are rackets and balls available to rent?" },
        answer: {
          id: "Ya. Sewa raket padel atau tenis Rp 50.000 per sesi (gratis untuk Club dan Elite Member). Bola padel dan tenis tabung baru tersedia di Pro Shop atau langsung ditambah saat pemesanan.",
          en: "Yes. Padel and tennis rackets rent for Rp 50.000 per booking (free for Club and Elite Members). Fresh ball tubes are available at checkout or the Pro Shop.",
        },
      },
      {
        id: "faq_7",
        sport: "general",
        question: { id: "Apakah ada jumlah minimum pemain?", en: "Is there a minimum number of players?" },
        answer: {
          id: "Tidak ada minimum saat menyewa lapangan penuh. Untuk Padel umumnya dimainkan 4 orang, namun pemula boleh latihan 2 orang atau bergabung di sesi Open Play seorang diri.",
          en: "No minimum is required when booking a private court. Padel is typically played with 4 players, while solo players can join Open Play sessions matched by level.",
        },
      },
      {
        id: "faq_8",
        sport: "basketball",
        question: { id: "Sepatu jenis apa yang diperbolehkan di setiap lapangan?", en: "What shoes are required on each surface?" },
        answer: {
          id: "Sepatu olahraga sol tanpa bekas wajib di Padel, Tenis, Basket Indoor B1, dan Futsal. Khusus Mini Soccer F1 hanya diperbolehkan sepatu turf (TF) dan dilarang keras menggunakan pul besi.",
          en: "Clean non marking court shoes are required for Padel, Tennis, Indoor Basketball B1, and Futsal. On Mini Soccer Pitch F1, turf shoes (TF) only and strictly no metal studs.",
        },
      },
      {
        id: "faq_9",
        sport: "padel",
        question: { id: "Bagaimana cara memesan sesi bersama pelatih?", en: "How do I book a session with a coach?" },
        answer: {
          id: "Aktifkan opsi Tambah Pelatih di halaman Pesan Lapangan. Sistem hanya menampilkan pelatih yang sedang kosong pada jam pilihan Anda dan mengunci lapangan beserta pelatih secara bersamaan.",
          en: "Toggle Add Coach on the Book a Court page. Only coaches free at your selected time are shown, and both court and coach are locked together atomically.",
        },
      },
      {
        id: "faq_10",
        sport: "general",
        question: { id: "Apa keuntungan menjadi Club atau Elite Member?", en: "What are the benefits of Club and Elite memberships?" },
        answer: {
          id: "Member mendapatkan diskon lapangan 10% hingga 20%, jendela pemesanan lebih awal 14 hingga 21 hari, gratis sewa raket, sesi Open Play gratis, serta kredit jam Off Peak untuk Elite Member.",
          en: "Members enjoy 10% to 20% off courts, 14 to 21 day booking windows, complimentary racket rentals, free monthly Open Play, and 2 free Off Peak hours for Elite Members.",
        },
      },
      {
        id: "faq_11",
        sport: "general",
        question: { id: "Apakah tersedia parkir dan fasilitas bilas?", en: "Is parking and shower access available?" },
        answer: {
          id: "Tersedia 150 slot parkir mobil dan motor dengan pengisian EV, ruang ganti mewah lengkap dengan shower air hangat, loker, sudut ice bath, musholla, dan kafe.",
          en: "We offer 150 car and motorcycle bays with EV charging, luxury locker rooms with rainfall showers, ice bath recovery, prayer room (Musholla), and café.",
        },
      },
      {
        id: "faq_12",
        sport: "general",
        question: { id: "Bisakah saya mendapatkan resi atas nama perusahaan?", en: "Can I get a receipt with my company name for reimbursement?" },
        answer: {
          id: "Bisa. Aktifkan opsi pemesanan perusahaan di halaman checkout dan isi nama perusahaan. Resi IDR resmi dengan nomor faktur dan rincian PPN langsung siap dicetak dari portal akun Anda.",
          en: "Yes. Toggle the company booking option at checkout and enter your company name. An official IDR receipt with invoice number and included PPN line is ready to print immediately.",
        },
      },
    ],
  };
}

let seedPromise: Promise<void> | null = null;
let seededVerified = false;

export async function ensureSeeded(): Promise<void> {
  if (seededVerified) return;
  const already = await db.get<string>("sportlab:seeded");
  if (already === SEED_VERSION) {
    seededVerified = true;
    return;
  }
  if (!seedPromise) {
    seedPromise = runSeed()
      .then(() => {
        seededVerified = true;
      })
      .finally(() => {
        seedPromise = null;
      });
  }
  await seedPromise;
}

export async function resetAndSeed(): Promise<void> {
  seededVerified = false;
  await db.flushSportlabKeys();
  await runSeed();
  seededVerified = true;
}

async function runSeed(): Promise<void> {
  const courts = buildDefaultCourts();
  const pricing = buildDefaultPricing();
  const holidays = buildDefaultHolidays();
  const coaches = buildDefaultCoaches();
  const promos = buildDefaultPromos();
  const siteConfig = buildDefaultSiteConfig();

  const ops: BatchOp[] = [];
  const claimedSlots = new Set<string>();

  function claimSlots(keys: string[], value: string): boolean {
    const uniqueKeys = Array.from(new Set(keys));
    for (const k of uniqueKeys) {
      if (claimedSlots.has(k)) return false;
    }
    for (const k of uniqueKeys) {
      claimedSlots.add(k);
      ops.push({ op: "set", key: k, value });
    }
    return true;
  }

  ops.push(
    { op: "set", key: "sportlab:courts", value: courts },
    { op: "set", key: "sportlab:pricing", value: pricing },
    { op: "set", key: "sportlab:holidays", value: holidays },
    { op: "set", key: "sportlab:coaches", value: coaches },
    { op: "set", key: "sportlab:site_config", value: siteConfig },
    { op: "set", key: "sportlab:promos", value: promos.map((p) => p.code) },
    ...promos.map((p): BatchOp => ({ op: "set", key: `sportlab:promo:${p.code}`, value: p })),
    ...coaches.map((c): BatchOp => ({ op: "set", key: `sportlab:coach:${c.id}`, value: c }))
  );

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // Seed Players & Staff
  const rizky: Player = {
    id: "player_rizky",
    email: "player@sportlab.id",
    passwordHash: hashPassword("sportlab2026"),
    role: "player",
    name: "Rizky Ananda",
    phone: "+62 812 9001 2233",
    preferredSports: ["padel", "basketball", "football"],
    preferredCourt: "padel_p3",
    dominantHand: "right",
    levels: { padel: 3.5, tennis: 2.5, basketball: 3.0, football: 3.5 },
    membershipTier: "elite",
    membershipRenewsAt: new Date(now + 18 * dayMs).toISOString(),
    membershipDiscountSaved: 1_420_000,
    membershipFreeHoursUsed: 1,
    membershipFreeOpenPlayUsed: 1,
    language: "id",
    notificationsEnabled: true,
    coachingPacks: [],
    createdAt: new Date(now - 90 * dayMs).toISOString(),
  };

  const dinda: Player = {
    id: "player_dinda",
    email: "dinda@sportlab.id",
    passwordHash: hashPassword("sportlab2026"),
    role: "player",
    name: "Dinda Maharani",
    phone: "+62 813 7788 4411",
    preferredSports: ["tennis", "padel"],
    preferredCourt: "tennis_t1",
    dominantHand: "right",
    levels: { padel: 2.0, tennis: 2.5, basketball: 1.5, football: 1.5 },
    membershipTier: "free",
    membershipDiscountSaved: 0,
    membershipFreeHoursUsed: 0,
    membershipFreeOpenPlayUsed: 0,
    language: "id",
    notificationsEnabled: true,
    coachingPacks: [
      {
        id: "pack_dinda_1",
        sport: "tennis",
        name: { id: "Paket 5 Sesi Privat Tenis", en: "Tennis 5 Session Coaching Pack" },
        totalSessions: 5,
        remainingSessions: 3,
        expiresAt: new Date(now + 38 * dayMs).toISOString(),
      },
    ],
    createdAt: new Date(now - 45 * dayMs).toISOString(),
  };

  const adminUser: Player = {
    id: "staff_bima",
    email: "admin@sportlab.id",
    passwordHash: hashPassword("admin2026"),
    role: "admin",
    name: "Bima Santoso",
    phone: "+62 811 2233 9900",
    preferredSports: ["padel", "football"],
    levels: { padel: 4.0, tennis: 3.0, basketball: 3.0, football: 4.0 },
    membershipTier: "elite",
    membershipDiscountSaved: 0,
    membershipFreeHoursUsed: 0,
    membershipFreeOpenPlayUsed: 0,
    language: "id",
    notificationsEnabled: true,
    coachingPacks: [],
    createdAt: new Date(now - 180 * dayMs).toISOString(),
  };

  const deskUser: Player = {
    id: "staff_putri",
    email: "desk@sportlab.id",
    passwordHash: hashPassword("desk2026"),
    role: "staff",
    name: "Putri Lestari",
    phone: "+62 812 4455 6677",
    preferredSports: ["padel", "tennis"],
    levels: { padel: 2.5, tennis: 2.5, basketball: 2.0, football: 2.0 },
    membershipTier: "club",
    membershipDiscountSaved: 0,
    membershipFreeHoursUsed: 0,
    membershipFreeOpenPlayUsed: 0,
    language: "id",
    notificationsEnabled: true,
    coachingPacks: [],
    createdAt: new Date(now - 120 * dayMs).toISOString(),
  };

  const squadPlayer: Player = {
    id: "player_squad",
    email: "squad@sportlab.id",
    passwordHash: hashPassword("sportlab2026"),
    role: "player",
    name: "Senopati Padel Club",
    phone: "+62 815 9988 1122",
    preferredSports: ["padel", "football", "basketball", "tennis"],
    levels: { padel: 3.5, tennis: 3.0, basketball: 3.5, football: 3.5 },
    membershipTier: "club",
    membershipDiscountSaved: 450_000,
    membershipFreeHoursUsed: 0,
    membershipFreeOpenPlayUsed: 0,
    language: "id",
    notificationsEnabled: true,
    coachingPacks: [],
    createdAt: new Date(now - 60 * dayMs).toISOString(),
  };

  const users = [rizky, dinda, adminUser, deskUser, squadPlayer];
  ops.push({ op: "sadd", key: "sportlab:players", members: users.map((u) => u.id) });
  for (const u of users) {
    ops.push(
      { op: "set", key: `sportlab:player:${u.id}`, value: u },
      { op: "set", key: `sportlab:player:email:${u.email.toLowerCase()}`, value: u.id }
    );
  }

  // Seed Rizky Wallet (Rp 350.000 including 2 free Off Peak hours credit)
  const rizkyWallet: WalletEntry[] = [
    {
      id: "wal_r1",
      amount: 350_000,
      type: "membership_credit",
      note: {
        id: "Kredit 2 jam Off Peak Elite Member",
        en: "Elite Member 2 free Off Peak hours credit",
      },
      expiresAt: new Date(now + 62 * dayMs).toISOString(),
      createdAt: new Date(now - 12 * dayMs).toISOString(),
    },
  ];
  for (const w of rizkyWallet) {
    ops.push({ op: "rpush", key: `sportlab:player:${rizky.id}:wallet`, value: w });
  }

  // Seed Dinda Wallet (Rp 175.000 total, with Rp 100.000 expiring in 4 days!)
  const dindaWallet: WalletEntry[] = [
    {
      id: "wal_d2",
      amount: 75_000,
      type: "refund",
      note: {
        id: "Pengembalian sebagian pembatalan Tenis T1",
        en: "Partial cancellation refund for Tennis T1",
      },
      expiresAt: new Date(now + 75 * dayMs).toISOString(),
      createdAt: new Date(now - 5 * dayMs).toISOString(),
    },
    {
      id: "wal_d1",
      amount: 100_000,
      type: "refund",
      note: {
        id: "Kredit pembatalan lapangan Tenis T2 (segera kedaluwarsa)",
        en: "Tennis T2 cancellation credit (expiring soon)",
      },
      expiresAt: new Date(now + 4 * dayMs).toISOString(),
      createdAt: new Date(now - 86 * dayMs).toISOString(),
    },
  ];
  for (const w of dindaWallet) {
    ops.push({ op: "rpush", key: `sportlab:player:${dinda.id}:wallet`, value: w });
  }

  // Helper to create seeded bookings & payments cleanly
  const courtMap = new Map(courts.map((c) => [c.id, c]));
  const allPaymentIds: string[] = [];
  let invCounter = 1;

  function seedBooking(params: {
    id: string;
    code: string;
    player: Player;
    courtId: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    amount: number;
    status: Booking["status"];
    channelLabel: string;
    coachId?: string;
    coachName?: string;
    coachNote?: string;
    matchScore?: string;
    matchResult?: Booking["matchResult"];
    lockSlot: boolean;
    createdDaysAgo?: number;
  }) {
    const court = courtMap.get(params.courtId)!;
    const payId = `pay_seed_${invCounter}`;
    const invNo = `INV-SL-2026-${String(invCounter).padStart(6, "0")}`;
    invCounter++;
    const createdIso = new Date(now - (params.createdDaysAgo ?? 2) * dayMs).toISOString();

    const booking: Booking = {
      id: params.id,
      bookingCode: params.code,
      playerId: params.player.id,
      playerName: params.player.name,
      playerEmail: params.player.email,
      playerPhone: params.player.phone,
      sport: court.sport,
      courtId: court.id,
      courtName: court.name,
      date: params.date,
      startTime: params.startTime,
      endTime: calcEndTime(params.startTime, params.durationMinutes),
      durationMinutes: params.durationMinutes,
      coachId: params.coachId,
      coachName: params.coachName,
      coachNote: params.coachNote,
      rentals: [],
      amountPaid: params.amount,
      walletUsed: 0,
      totalValue: params.amount,
      promoDiscount: 0,
      paymentId: payId,
      paymentMethodLabel: params.channelLabel,
      status: params.status,
      source: "online",
      rescheduleCount: 0,
      matchScore: params.matchScore,
      matchResult: params.matchResult,
      createdAt: createdIso,
      updatedAt: createdIso,
    };

    const payment: PaymentRecord = {
      id: payId,
      invoiceNumber: invNo,
      bookingId: booking.id,
      playerId: params.player.id,
      playerName: params.player.name,
      playerEmail: params.player.email,
      kind: "court",
      amount: params.amount,
      walletUsed: 0,
      totalOrderAmount: params.amount,
      promoDiscount: 0,
      method: "qris",
      channelLabel: params.channelLabel,
      status: params.status === "cancelled" ? "REFUNDED_TO_WALLET" : "PAID",
      xenditQrId: `qr_seed_${invCounter}`,
      sandboxMode: true,
      paidAt: createdIso,
      createdAt: createdIso,
    };

    allPaymentIds.push(payId);
    ops.push(
      { op: "set", key: `sportlab:booking:${booking.id}`, value: booking },
      { op: "set", key: `sportlab:booking:code:${booking.bookingCode}`, value: booking.id },
      {
        op: "zadd",
        key: `sportlab:bookings:${booking.date}`,
        score: parseInt(booking.startTime.replace(":", ""), 10),
        member: booking.id,
      },
      { op: "lpush", key: `sportlab:player:${params.player.id}:bookings`, value: booking.id },
      { op: "set", key: `sportlab:payment:${payment.id}`, value: payment },
      { op: "lpush", key: `sportlab:player:${params.player.id}:payments`, value: payment.id }
    );

    if (params.lockSlot) {
      const keys = buildLockKeysForSelection(
        court,
        booking.date,
        booking.startTime,
        booking.durationMinutes,
        booking.coachId
      );
      claimSlots(keys, `booking:${booking.id}`);
    }
  }

  // Relative dates in Asia/Jakarta
  const today = getJakartaDateStr(0);
  const tomorrow = getJakartaDateStr(1);
  const day2 = getJakartaDateStr(2);
  const day3 = getJakartaDateStr(3);

  // Find next Saturday & Sunday within 7 days
  let nextSat = day2;
  let nextSun = day3;
  for (let offset = 1; offset <= 7; offset++) {
    const dStr = getJakartaDateStr(offset);
    const [y, m, dd] = dStr.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, dd)).getUTCDay();
    if (dow === 6) nextSat = dStr;
    if (dow === 0) nextSun = dStr;
  }

  // Rizky's 3 upcoming bookings:
  // 1) Padel 3 tomorrow 19:00 to 20:30 with Coach Arga
  seedBooking({
    id: "bkg_rizky_up1",
    code: "SL-PDL-7K2Q",
    player: rizky,
    courtId: "padel_p3",
    date: tomorrow,
    startTime: "19:00",
    durationMinutes: 90,
    amount: 1_428_750,
    status: "confirmed",
    channelLabel: "QRIS · GoPay",
    coachId: "coach_arga",
    coachName: "Arga Wibowo",
    lockSlot: true,
    createdDaysAgo: 1,
  });
  // 2) Futsal F2 Saturday 20:00 to 22:00
  seedBooking({
    id: "bkg_rizky_up2",
    code: "SL-FTB-4M9P",
    player: rizky,
    courtId: "football_f2",
    date: nextSat,
    startTime: "20:00",
    durationMinutes: 120,
    amount: 800_000,
    status: "confirmed",
    channelLabel: "QRIS · BCA mobile",
    lockSlot: true,
    createdDaysAgo: 2,
  });
  // 3) Basketball Half A Sunday 08:00
  seedBooking({
    id: "bkg_rizky_up3",
    code: "SL-BSK-8N3R",
    player: rizky,
    courtId: "basketball_b1_half_a",
    date: nextSun,
    startTime: "08:00",
    durationMinutes: 60,
    amount: 380_000,
    status: "confirmed",
    channelLabel: "QRIS · OVO",
    lockSlot: true,
    createdDaysAgo: 1,
  });

  // Rizky's 10 past bookings across 6 weeks with match scores & coach notes
  const pastSpecs: {
    daysAgo: number;
    courtId: string;
    startTime: string;
    duration: number;
    amount: number;
    channel: string;
    score: string;
    res: "win" | "loss";
    coachId?: string;
    coachName?: string;
    coachNote?: string;
  }[] = [
    { daysAgo: 2, courtId: "padel_p1", startTime: "19:00", duration: 90, amount: 600_000, channel: "QRIS · GoPay", score: "6 to 4, 6 to 3", res: "win", coachId: "coach_arga", coachName: "Arga Wibowo", coachNote: "Great bandeja depth today. Keep elbows higher during glass wall returns." },
    { daysAgo: 5, courtId: "football_f1", startTime: "20:00", duration: 60, amount: 1_440_000, channel: "QRIS · BCA mobile", score: "4 to 2", res: "win" },
    { daysAgo: 8, courtId: "padel_p2", startTime: "18:00", duration: 60, amount: 400_000, channel: "QRIS · OVO", score: "4 to 6, 5 to 7", res: "loss" },
    { daysAgo: 11, courtId: "basketball_b1_half_a", startTime: "09:00", duration: 60, amount: 260_000, channel: "QRIS · DANA", score: "21 to 17", res: "win" },
    { daysAgo: 15, courtId: "padel_p4", startTime: "20:00", duration: 90, amount: 600_000, channel: "QRIS · GoPay", score: "6 to 2, 6 to 4", res: "win" },
    { daysAgo: 19, courtId: "tennis_t3", startTime: "17:00", duration: 60, amount: 300_000, channel: "QRIS · BCA mobile", score: "6 to 3", res: "win", coachId: "coach_sofia", coachName: "Sofia Hartono", coachNote: "Cleaner topspin on forehand crosscourt. Next session focus on second serve kick." },
    { daysAgo: 24, courtId: "football_f2", startTime: "19:00", duration: 120, amount: 720_000, channel: "QRIS · OVO", score: "5 to 5", res: "win" },
    { daysAgo: 29, courtId: "padel_p1", startTime: "07:00", duration: 60, amount: 224_000, channel: "QRIS · DANA", score: "6 to 4, 3 to 6", res: "loss" },
    { daysAgo: 34, courtId: "basketball_b2", startTime: "19:00", duration: 60, amount: 200_000, channel: "QRIS · GoPay", score: "21 to 14", res: "win" },
    { daysAgo: 39, courtId: "padel_p3", startTime: "18:00", duration: 90, amount: 600_000, channel: "QRIS · BCA mobile", score: "7 to 5, 6 to 4", res: "win" },
  ];

  for (let i = 0; i < pastSpecs.length; i++) {
    const ps = pastSpecs[i];
    seedBooking({
      id: `bkg_rizky_past_${i + 1}`,
      code: `SL-PST-${String(1010 + i * 73).slice(0, 4)}`,
      player: rizky,
      courtId: ps.courtId,
      date: getJakartaDateStr(-ps.daysAgo),
      startTime: ps.startTime,
      durationMinutes: ps.duration,
      amount: ps.amount,
      status: "completed",
      channelLabel: ps.channel,
      coachId: ps.coachId,
      coachName: ps.coachName,
      coachNote: ps.coachNote,
      matchScore: ps.score,
      matchResult: ps.res,
      lockSlot: false,
      createdDaysAgo: ps.daysAgo + 2,
    });
  }

  // Rizky Waitlist entry (for fully booked Padel 1 tomorrow at 19:00)
  ops.push({
    op: "rpush",
    key: `sportlab:waitlist:padel_p1:${tomorrow}:1900`,
    value: {
      id: "wl_rizky_1",
      playerId: rizky.id,
      playerName: rizky.name,
      playerPhone: rizky.phone,
      courtId: "padel_p1",
      sport: "padel",
      date: tomorrow,
      startTime: "19:00",
      createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
    },
  });

  // Dinda's upcoming Tennis T1 booking + 1 cancelled booking refunded to wallet
  seedBooking({
    id: "bkg_dinda_up1",
    code: "SL-TNS-6D4W",
    player: dinda,
    courtId: "tennis_t1",
    date: tomorrow,
    startTime: "17:00",
    durationMinutes: 60,
    amount: 300_000,
    status: "confirmed",
    channelLabel: "QRIS · ShopeePay",
    coachId: "coach_kevin",
    coachName: "Kevin Siregar",
    lockSlot: true,
    createdDaysAgo: 1,
  });

  seedBooking({
    id: "bkg_dinda_can1",
    code: "SL-TNS-2C8H",
    player: dinda,
    courtId: "tennis_t2",
    date: getJakartaDateStr(-4),
    startTime: "08:00",
    durationMinutes: 60,
    amount: 160_000,
    status: "cancelled",
    channelLabel: "QRIS · GoPay",
    lockSlot: false,
    createdDaysAgo: 6,
  });

  // Maintenance Block: Padel 6 tomorrow 06:00 to 10:00
  // Tournament Block: Futsal F3 Sunday 09:00 to 16:00
  const blocks: BlockItem[] = [
    {
      id: "blk_padel6_maint",
      courtId: "padel_p6",
      date: tomorrow,
      startTime: "06:00",
      endTime: "10:00",
      reason: "maintenance",
      label: { id: "Perawatan Kaca & Pasir Silika", en: "Glass & Silica Turf Maintenance" },
      createdBy: adminUser.name,
      createdAt: new Date(now - dayMs).toISOString(),
    },
    {
      id: "blk_f3_tourn",
      courtId: "football_f3",
      date: nextSun,
      startTime: "09:00",
      endTime: "16:00",
      reason: "tournament",
      label: { id: "Liga Futsal Akhir Pekan SportLab", en: "SportLab Weekend Futsal Cup" },
      createdBy: adminUser.name,
      createdAt: new Date(now - dayMs).toISOString(),
    },
  ];
  ops.push({ op: "set", key: "sportlab:blocks", value: blocks });
  for (const b of blocks) {
    const court = courtMap.get(b.courtId)!;
    const [sh, sm] = b.startTime.split(":").map(Number);
    const [eh, em] = b.endTime.split(":").map(Number);
    const dur = eh * 60 + em - (sh * 60 + sm);
    const keys = buildLockKeysForSelection(court, b.date, b.startTime, dur);
    claimSlots(keys, `block:${b.id}`);
  }

  // Rolling 14-day schedule (realistic 60%+ peak and 30% off-peak utilization + one fully booked Padel evening on day +2 at 18:00-21:00)
  const squadNames = [
    "Kebayoran Smashers",
    "SCBD Hoopers",
    "Kemang Padel Crew",
    "Wijaya FC 7v7",
    "Senopati Volley Club",
    "Sudirman Strikers",
    "Menteng Tennis Collective",
    "Pondok Indah Ballers",
  ];
  const channels = ["QRIS · GoPay", "QRIS · OVO", "QRIS · BCA mobile", "QRIS · DANA", "QRIS · Livin Mandiri"];

  let seq = 1;
  for (let offset = 0; offset < 14; offset++) {
    const dStr = getJakartaDateStr(offset);

    // Ensure day +2 has a fully booked Padel evening (18:00 to 21:00 across P1 to P6) to test Waitlist!
    if (offset === 2) {
      for (const pid of ["padel_p1", "padel_p2", "padel_p3", "padel_p4", "padel_p5", "padel_p6"]) {
        for (const st of ["18:00", "19:30"]) {
          const c = courtMap.get(pid)!;
          const keys = buildLockKeysForSelection(c, dStr, st, 90);
          const locked = claimSlots(keys, `booking:bkg_full_${seq}`);
          if (locked) {
            const bId = `bkg_full_${seq}`;
            const code = `SL-PDL-F${String(100 + seq).slice(-3)}`;
            const b: Booking = {
              id: bId,
              bookingCode: code,
              playerId: squadPlayer.id,
              playerName: squadNames[seq % squadNames.length],
              playerEmail: squadPlayer.email,
              playerPhone: squadPlayer.phone,
              sport: "padel",
              courtId: c.id,
              courtName: c.name,
              date: dStr,
              startTime: st,
              endTime: calcEndTime(st, 90),
              durationMinutes: 90,
              rentals: [],
              amountPaid: 750_000,
              walletUsed: 0,
              totalValue: 750_000,
              promoDiscount: 0,
              paymentMethodLabel: channels[seq % channels.length],
              status: "confirmed",
              source: "online",
              rescheduleCount: 0,
              createdAt: new Date(now - dayMs).toISOString(),
              updatedAt: new Date(now - dayMs).toISOString(),
            };
            ops.push(
              { op: "set", key: `sportlab:booking:${b.id}`, value: b },
              { op: "set", key: `sportlab:booking:code:${b.bookingCode}`, value: b.id },
              { op: "zadd", key: `sportlab:bookings:${dStr}`, score: parseInt(st.replace(":", ""), 10), member: b.id }
            );
            seq++;
          }
        }
      }
    }

    // Also make Padel P1 tomorrow 19:00 booked so Rizky's waitlist makes sense, while leaving P2, P4, P5, P6 open at 19:00!
    if (offset === 1) {
      const p1 = courtMap.get("padel_p1")!;
      const keys = buildLockKeysForSelection(p1, dStr, "19:00", 90);
      if (claimSlots(keys, "booking:bkg_p1_tom19")) {
        const b: Booking = {
          id: "bkg_p1_tom19",
          bookingCode: "SL-PDL-9X1K",
          playerId: squadPlayer.id,
          playerName: "Kemang Padel Crew",
          playerEmail: squadPlayer.email,
          playerPhone: squadPlayer.phone,
          sport: "padel",
          courtId: p1.id,
          courtName: p1.name,
          date: dStr,
          startTime: "19:00",
          endTime: "20:30",
          durationMinutes: 90,
          rentals: [],
          amountPaid: 750_000,
          walletUsed: 0,
          totalValue: 750_000,
          promoDiscount: 0,
          paymentMethodLabel: "QRIS · GoPay",
          status: "confirmed",
          source: "online",
          rescheduleCount: 0,
          createdAt: new Date(now - dayMs).toISOString(),
          updatedAt: new Date(now - dayMs).toISOString(),
        };
        ops.push(
          { op: "set", key: `sportlab:booking:${b.id}`, value: b },
          { op: "set", key: `sportlab:booking:code:${b.bookingCode}`, value: b.id },
          { op: "zadd", key: `sportlab:bookings:${dStr}`, score: 1900, member: b.id }
        );
      }
    }

    // Populate realistic utilization across courts on each day (leaving plenty of open slots including tomorrow 19:00 on P2/P4/P5/P6)
    const scheduleTemplates: { courtId: string; startTime: string; dur: number; amt: number }[] = [
      { courtId: "padel_p1", startTime: "08:00", dur: 60, amt: 350_000 },
      { courtId: "padel_p2", startTime: "10:00", dur: 90, amt: 525_000 },
      { courtId: "padel_p4", startTime: "17:00", dur: 90, amt: 750_000 },
      { courtId: "padel_p5", startTime: "20:30", dur: 90, amt: 637_500 },
      { courtId: "tennis_t1", startTime: "07:00", dur: 60, amt: 160_000 },
      { courtId: "tennis_t2", startTime: "18:00", dur: 60, amt: 300_000 },
      { courtId: "tennis_t3", startTime: "19:00", dur: 120, amt: 750_000 },
      { courtId: "basketball_b1_full", startTime: "18:00", dur: 120, amt: 1_700_000 },
      { courtId: "basketball_b2", startTime: "17:00", dur: 60, amt: 250_000 },
      { courtId: "football_f1", startTime: "19:00", dur: 90, amt: 2_700_000 },
      { courtId: "football_f2", startTime: "18:00", dur: 60, amt: 450_000 },
      { courtId: "football_f3", startTime: "20:00", dur: 60, amt: 450_000 },
    ];

    for (let ti = 0; ti < scheduleTemplates.length; ti++) {
      // Deterministic sparse variation so grid looks lively and organic
      if ((offset + ti) % 4 === 3) continue;
      const tpl = scheduleTemplates[ti];
      const c = courtMap.get(tpl.courtId)!;
      const bId = `bkg_sched_${offset}_${ti}`;
      const keys = buildLockKeysForSelection(c, dStr, tpl.startTime, tpl.dur);
      const ok = claimSlots(keys, `booking:${bId}`);
      if (!ok) continue;

      const code = `SL-${c.sport.slice(0, 3).toUpperCase()}-${String(2000 + offset * 37 + ti * 13).slice(-4)}`;
      const b: Booking = {
        id: bId,
        bookingCode: code,
        playerId: squadPlayer.id,
        playerName: squadNames[(offset + ti) % squadNames.length],
        playerEmail: squadPlayer.email,
        playerPhone: squadPlayer.phone,
        sport: c.sport,
        courtId: c.id,
        courtName: c.name,
        date: dStr,
        startTime: tpl.startTime,
        endTime: calcEndTime(tpl.startTime, tpl.dur),
        durationMinutes: tpl.dur,
        rentals: [],
        amountPaid: tpl.amt,
        walletUsed: 0,
        totalValue: tpl.amt,
        promoDiscount: 0,
        paymentMethodLabel: channels[(offset + ti) % channels.length],
        status: offset === 0 && tpl.startTime < "12:00" ? "checked_in" : "confirmed",
        source: "online",
        rescheduleCount: 0,
        createdAt: new Date(now - dayMs).toISOString(),
        updatedAt: new Date(now - dayMs).toISOString(),
      };
      ops.push(
        { op: "set", key: `sportlab:booking:${b.id}`, value: b },
        { op: "set", key: `sportlab:booking:code:${b.bookingCode}`, value: b.id },
        {
          op: "zadd",
          key: `sportlab:bookings:${dStr}`,
          score: parseInt(tpl.startTime.replace(":", ""), 10),
          member: b.id,
        }
      );

      if (offset <= 1) {
        // Also record today's & tomorrow's payments in the ledger for rich admin overview KPIs
        const pId = `pay_sched_${offset}_${ti}`;
        const pay: PaymentRecord = {
          id: pId,
          invoiceNumber: `INV-SL-2026-${String(invCounter++).padStart(6, "0")}`,
          bookingId: b.id,
          playerId: squadPlayer.id,
          playerName: b.playerName,
          playerEmail: b.playerEmail,
          kind: "court",
          amount: tpl.amt,
          walletUsed: 0,
          totalOrderAmount: tpl.amt,
          promoDiscount: 0,
          method: "qris",
          channelLabel: b.paymentMethodLabel,
          status: "PAID",
          xenditQrId: `qr_sched_${offset}_${ti}`,
          sandboxMode: true,
          paidAt: offset === 0 ? new Date(now - 2 * 60 * 60 * 1000).toISOString() : new Date(now - dayMs).toISOString(),
          createdAt: offset === 0 ? new Date(now - 2 * 60 * 60 * 1000).toISOString() : new Date(now - dayMs).toISOString(),
        };
        allPaymentIds.push(pId);
        ops.push({ op: "set", key: `sportlab:payment:${pId}`, value: pay });
      }
    }
  }

  // Save global payments index
  for (const pid of allPaymentIds) {
    ops.push({ op: "lpush", key: "sportlab:payments:all", value: pid });
  }

  // Seed 4 Upcoming Open Play sessions
  const openPlays: OpenPlaySession[] = [
    {
      id: "op_padel_americano",
      sport: "padel",
      courtId: "padel_p2",
      courtName: courtMap.get("padel_p2")!.name,
      title: { id: "Padel Americano Malam · Level 2.5 to 3.5", en: "Night Padel Americano · Level 2.5 to 3.5" },
      description: {
        id: "Format rotasi pasangan otomatis 16 poin setiap ronde, cocok untuk main sosial dan cari teman baru selevel.",
        en: "Automatic partner rotation 16 point rounds, great for social play and meeting players at your exact level.",
      },
      format: "Americano · 8 Players",
      date: tomorrow,
      startTime: "20:00",
      endTime: "22:00",
      levelMin: 2.5,
      levelMax: 3.5,
      maxPlayers: 8,
      pricePerPlayer: 125_000,
      participants: [
        { playerId: "player_rizky", name: "Rizky Ananda", level: 3.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_p2", name: "Nadia Kusuma", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_p3", name: "Raka Pratama", level: 3.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_p4", name: "Kevin Utama", level: 2.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_p5", name: "Sinta Dewi", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
      ],
      active: true,
    },
    {
      id: "op_tennis_social",
      sport: "tennis",
      courtId: "tennis_t3",
      courtName: courtMap.get("tennis_t3")!.name,
      title: { id: "Tenis Ganda Sosial · Level 2.0 to 3.5", en: "Tennis Doubles Social · Level 2.0 to 3.5" },
      description: {
        id: "Bermain ganda santai di lapangan beratap T3 lengkap dengan bola baru dan minuman elektrolit.",
        en: "Friendly rotating doubles under our covered T3 canopy with fresh championship balls included.",
      },
      format: "Doubles Mixer · 8 Players",
      date: day2,
      startTime: "18:00",
      endTime: "20:00",
      levelMin: 2.0,
      levelMax: 3.5,
      maxPlayers: 8,
      pricePerPlayer: 110_000,
      participants: [
        { playerId: "player_dinda", name: "Dinda Maharani", level: 2.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_t2", name: "Clara Wijaya", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_t3", name: "Andri Setiawan", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
      ],
      active: true,
    },
    {
      id: "op_basketball_3x3",
      sport: "basketball",
      courtId: "basketball_b2",
      courtName: courtMap.get("basketball_b2")!.name,
      title: { id: "Basket 3x3 Friday Night Run", en: "3x3 Basketball Friday Night Run" },
      description: {
        id: "Permainan 3x3 cepat sistem king of the court 10 menit atau 21 poin dengan musik malam.",
        en: "Fast king of the court 3x3 runs to 21 points or 10 minutes under floodlights.",
      },
      format: "3x3 Run · 12 Players",
      date: nextSat,
      startTime: "19:00",
      endTime: "21:00",
      levelMin: 2.5,
      levelMax: 5.0,
      maxPlayers: 12,
      pricePerPlayer: 85_000,
      participants: [
        { playerId: "seed_b1", name: "Dimas Haryanto", level: 3.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_b2", name: "Fajar Nugroho", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_b3", name: "Yoga Saputra", level: 4.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_b4", name: "Arief Hidayat", level: 3.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_b5", name: "Gerry Santoso", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_b6", name: "Rizky Ananda", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
      ],
      active: true,
    },
    {
      id: "op_futsal_weekend",
      sport: "football",
      courtId: "football_f2",
      courtName: courtMap.get("football_f2")!.name,
      title: { id: "Futsal Weekend League Match", en: "Futsal Weekend League Match" },
      description: {
        id: "Gabung sebagai pemain individu atau berdua, dibagi 3 tim rotasi setiap 10 menit, rompi dan bola tersedia.",
        en: "Join solo or with a friend, split into 3 balanced squads rotating every 10 minutes with bibs and balls provided.",
      },
      format: "5v5 Rotation · 15 Players",
      date: nextSun,
      startTime: "16:00",
      endTime: "18:00",
      levelMin: 2.0,
      levelMax: 4.5,
      maxPlayers: 15,
      pricePerPlayer: 95_000,
      participants: [
        { playerId: "seed_f1", name: "Bagas Mahendra", level: 3.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_f2", name: "Reza Kurniawan", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_f3", name: "Ilham Pratama", level: 3.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_f4", name: "Bayu Ramadhan", level: 2.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_f5", name: "Hendra Wijaya", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_f6", name: "Taufik Akbar", level: 4.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_f7", name: "Eko Susanto", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_f8", name: "Deni Firmansyah", level: 3.5, joinedAt: new Date(now - dayMs).toISOString() },
        { playerId: "seed_f9", name: "Galih Pramono", level: 3.0, joinedAt: new Date(now - dayMs).toISOString() },
      ],
      active: true,
    },
  ];
  ops.push(
    { op: "set", key: "sportlab:openplays", value: openPlays.map((o) => o.id) },
    ...openPlays.map((o): BatchOp => ({ op: "set", key: `sportlab:openplay:${o.id}`, value: o }))
  );

  // Seed 2 Corporate Inquiries
  const inquiries: CorporateInquiry[] = [
    {
      id: "inq_1",
      name: "Hendrawan Putra",
      company: "PT Nusantara Fintech",
      email: "hendrawan@nusantarafin.co.id",
      phone: "+62 811 8899 3311",
      eventType: "Corporate Sports Day",
      preferredDate: getJakartaDateStr(14),
      headcount: 48,
      notes: "Need 4 Padel courts and Mini Soccer F1 for afternoon tournament with café catering.",
      status: "contacted",
      createdAt: new Date(now - 2 * dayMs).toISOString(),
    },
    {
      id: "inq_2",
      name: "Stephanie Halim",
      company: "Karya Creative Agency",
      email: "stephanie@karyacreative.id",
      phone: "+62 812 3344 7788",
      eventType: "Private Padel Mixer",
      preferredDate: getJakartaDateStr(9),
      headcount: 24,
      notes: "Looking for 3 Indoor Padel courts with 2 coaches for beginner clinic.",
      status: "new",
      createdAt: new Date(now - 6 * 60 * 60 * 1000).toISOString(),
    },
  ];
  ops.push({ op: "set", key: "sportlab:inquiries", value: inquiries });

  // Seed initial activity feed
  const activities: ActivityEvent[] = [
    {
      id: "act_seed_1",
      type: "payment_paid",
      title: { id: "Pembayaran QRIS · GoPay Diterima", en: "QRIS · GoPay Payment Received" },
      detail: {
        id: `Rizky Ananda memesan Padel 3 (${tomorrow} 19:00 to 20:30) bersama Coach Arga · Rp 1.428.750`,
        en: `Rizky Ananda booked Padel 3 (${tomorrow} 19:00 to 20:30) with Coach Arga · Rp 1.428.750`,
      },
      createdAt: new Date(now - 45 * 60 * 1000).toISOString(),
    },
    {
      id: "act_seed_2",
      type: "inquiry",
      title: { id: "Permintaan Acara Korporat Baru", en: "New Corporate Event Inquiry" },
      detail: {
        id: "Stephanie Halim dari Karya Creative Agency (24 peserta · Private Padel Mixer)",
        en: "Stephanie Halim from Karya Creative Agency (24 guests · Private Padel Mixer)",
      },
      createdAt: new Date(now - 6 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "act_seed_3",
      type: "payment_paid",
      title: { id: "Pembayaran QRIS · ShopeePay Diterima", en: "QRIS · ShopeePay Payment Received" },
      detail: {
        id: `Dinda Maharani memesan Tenis 1 (${tomorrow} 17:00 to 18:00) · Rp 300.000`,
        en: `Dinda Maharani booked Tennis 1 (${tomorrow} 17:00 to 18:00) · Rp 300.000`,
      },
      createdAt: new Date(now - 9 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "act_seed_4",
      type: "checkin",
      title: { id: "Check In Berhasil di Front Desk", en: "Front Desk Check In Completed" },
      detail: {
        id: `Kebayoran Smashers check in di Padel 1 (${today} 08:00)`,
        en: `Kebayoran Smashers checked in at Padel 1 (${today} 08:00)`,
      },
      createdAt: new Date(now - 12 * 60 * 60 * 1000).toISOString(),
    },
  ];
  for (const a of activities) {
    ops.push({ op: "rpush", key: "sportlab:activity", value: a });
  }

  await db.execBatch(ops);
  await db.set("sportlab:seeded", SEED_VERSION);
}

