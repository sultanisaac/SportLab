import { SportId } from "./types";

export const SPORT_META: Record<
  SportId,
  {
    id: SportId;
    color: string;
    bgSoft: string;
    borderSoft: string;
    textOnColor: string;
    image: string;
    name: { id: string; en: string };
    shortTag: { id: string; en: string };
    courtCount: number;
    fromPrice: number;
    highlights: { id: string[]; en: string[] };
    description: { id: string; en: string };
  }
> = {
  padel: {
    id: "padel",
    color: "#ED187A",
    bgSoft: "rgba(237, 24, 122, 0.14)",
    borderSoft: "rgba(237, 24, 122, 0.4)",
    textOnColor: "#FFFFFF",
    image: "/Homepage/sport-padel.jpg",
    name: { id: "Padel", en: "Padel" },
    shortTag: { id: "6 Lapangan · Kaca Panoramik", en: "6 Courts · Panoramic Glass" },
    courtCount: 6,
    fromPrice: 300_000,
    highlights: {
      id: [
        "4 Indoor Panoramic AC + 2 Semi Outdoor beratap",
        "Kaca tempered 12mm & rumput monofilamen WPT",
        "Sewa raket & Open Play Americano tiap minggu",
      ],
      en: [
        "4 Climate Controlled Indoor Panoramic + 2 Semi Outdoor",
        "12mm tempered glass & WPT texturized monofilament turf",
        "Racket rentals & weekly Americano Open Play mixers",
      ],
    },
    description: {
      id: "Rasakan energi padel malam hari di 6 lapangan berstandar turnamen dengan kaca panoramik 12mm, rumput biru monofilamen WPT, dan pencahayaan LED 500 lux anti silau.",
      en: "Experience nocturnal padel energy across 6 tournament spec courts featuring 12mm panoramic glass, WPT blue monofilament turf, and 500 lux anti glare LED floodlights.",
    },
  },
  tennis: {
    id: "tennis",
    color: "#DEE355",
    bgSoft: "rgba(222, 227, 85, 0.14)",
    borderSoft: "rgba(222, 227, 85, 0.4)",
    textOnColor: "#0B0B0B",
    image: "/Homepage/sport-tennis.jpg",
    name: { id: "Tenis", en: "Tennis" },
    shortTag: { id: "3 Lapangan · Hard Court ITF", en: "3 Courts · ITF Hard Court" },
    courtCount: 3,
    fromPrice: 200_000,
    highlights: {
      id: [
        "2 Outdoor Championship + 1 Covered All Weather",
        "Permukaan akrilik berbantalan ramah lutut",
        "Akademi Junior & pelatih bersertifikat ITF",
      ],
      en: [
        "2 Outdoor Championship + 1 Covered All Weather court",
        "ITF classified knee friendly cushioned acrylic",
        "Junior Academy & ITF certified private coaching",
      ],
    },
    description: {
      id: "Tiga lapangan hard court akrilik berbantalan dengan lampu stadion malam, termasuk lapangan T3 beratap agar latihan tetap jalan meski Jakarta hujan.",
      en: "Three ITF classified cushioned acrylic hard courts lit for night rallies, including our covered all weather T3 court for uninterrupted Jakarta play.",
    },
  },
  basketball: {
    id: "basketball",
    color: "#FD8122",
    bgSoft: "rgba(253, 129, 34, 0.14)",
    borderSoft: "rgba(253, 129, 34, 0.4)",
    textOnColor: "#0B0B0B",
    image: "/Homepage/sport-basketball.jpg",
    name: { id: "Basket", en: "Basketball" },
    shortTag: { id: "FIBA Maple · Full, Half & 3x3", en: "FIBA Maple · Full, Half & 3x3" },
    courtCount: 2,
    fromPrice: 175_000,
    highlights: {
      id: [
        "Kayu maple standar FIBA dengan papan kaca",
        "Bisa sewa Full Court 5v5 atau Half Court A / B",
        "Papan skor elektronik, shot clock & lapangan 3x3",
      ],
      en: [
        "FIBA maple hardwood with tempered glass backboards",
        "Bookable as Full Court 5v5 or Half Court A / B",
        "Electronic scoreboard, 24s shot clock & outdoor 3x3",
      ],
    },
    description: {
      id: "Arena basket indoor berpendingin udara dengan lantai maple FIBA, shot clock elektronik, serta opsi sewa Half Court dan lapangan 3x3 outdoor.",
      en: "Air conditioned indoor FIBA maple hardwood arena with electronic shot clocks, flexible Half Court A / B booking, plus a floodlit outdoor 3x3 court.",
    },
  },
  football: {
    id: "football",
    color: "#22C55E",
    bgSoft: "rgba(34, 197, 94, 0.14)",
    borderSoft: "rgba(34, 197, 94, 0.4)",
    textOnColor: "#0B0B0B",
    image: "/Homepage/sport-football.jpg",
    name: { id: "Sepak Bola", en: "Football" },
    shortTag: { id: "Mini Soccer 7v7 & 2 Futsal", en: "7v7 Mini Soccer & 2 Futsal" },
    courtCount: 3,
    fromPrice: 300_000,
    highlights: {
      id: [
        "1 Mini Soccer 7v7 FIFA Quality Pro (55m x 35m)",
        "2 Futsal Indoor lantai vinil FIFA (40m x 20m)",
        "Tersedia sewa rompi, wasit & rekaman video",
      ],
      en: [
        "1 FIFA Quality Pro Mini Soccer 7v7 pitch (55m x 35m)",
        "2 Indoor Futsal courts with FIFA vinyl flooring",
        "Optional bibs, certified referee & match video",
      ],
    },
    description: {
      id: "Lapangan Mini Soccer 7v7 berumput sintetis FIFA Quality Pro dengan shock pad dan 2 lapangan Futsal Indoor untuk pertandingan komunitas maupun liga kantor.",
      en: "FIFA Quality Pro synthetic turf Mini Soccer 7v7 pitch with shock pad plus 2 indoor FIFA spec Futsal courts built for weekly squads and corporate leagues.",
    },
  },
};

export const SPORT_LIST: SportId[] = ["padel", "tennis", "basketball", "football"];

