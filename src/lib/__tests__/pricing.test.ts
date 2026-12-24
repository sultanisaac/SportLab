import test from "node:test";
import assert from "node:assert/strict";
import { computeBookingQuote } from "../pricing";
import { buildDefaultCoaches, buildDefaultCourts, buildDefaultHolidays, buildDefaultPricing, buildDefaultPromos } from "../seed";

const courts = buildDefaultCourts();
const pricing = buildDefaultPricing();
const holidays = buildDefaultHolidays();
const coaches = buildDefaultCoaches();
const promos = buildDefaultPromos();

const padelIndoor = courts.find((c) => c.id === "padel_p1")!;
const bballFull = courts.find((c) => c.id === "basketball_b1_full")!;
const bballHalf = courts.find((c) => c.id === "basketball_b1_half_a")!;
const coachSofia = coaches.find((c) => c.id === "coach_sofia")!;
const promoPlaynow = promos.find((p) => p.code === "PLAYNOW10")!;
const promoMorning = promos.find((p) => p.code === "MORNING50")!;
const promoFirst = promos.find((p) => p.code === "FIRSTSERVE")!;

test("Off Peak weekday rate (Mon 2026-12-28 10:00 60 min Padel Indoor)", () => {
  const q = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-28",
    startTime: "10:00",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
  });
  assert.equal(q.courtBaseSubtotal, 350_000);
  assert.equal(q.earlyBirdDiscount, 0);
  assert.equal(q.totalDue, 350_000);
  assert.equal(q.blocks.every((b) => b.band === "off_peak"), true);
});

test("Peak weekday rate (Mon 2026-12-28 19:00 90 min Padel Indoor)", () => {
  const q = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-28",
    startTime: "19:00",
    durationMinutes: 90,
    pricing,
    holidays,
    membershipTier: "free",
  });
  assert.equal(q.courtBaseSubtotal, 750_000);
  assert.equal(q.totalDue, 750_000);
  assert.equal(q.blocks.every((b) => b.band === "peak"), true);
});

test("Weekend rate (Sat 2026-12-26 10:00 60 min Padel Indoor)", () => {
  const q = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-26",
    startTime: "10:00",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
  });
  assert.equal(q.courtBaseSubtotal, 550_000);
  assert.equal(q.totalDue, 550_000);
  assert.equal(q.blocks.every((b) => b.band === "weekend"), true);
});

test("Indonesian Holiday rate (Fri 2026-12-25 Christmas 10:00 60 min)", () => {
  const q = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-25",
    startTime: "10:00",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
  });
  assert.equal(q.courtBaseSubtotal, 550_000);
  assert.equal(q.blocks.every((b) => b.band === "weekend"), true);
});

test("Mixed band spanning 15:30 to 17:00 (1 off peak + 2 peak 30 min blocks)", () => {
  const q = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-28",
    startTime: "15:30",
    durationMinutes: 90,
    pricing,
    holidays,
    membershipTier: "free",
  });
  // 15:30 = 175.000 (off peak), 16:00 = 250.000 (peak), 16:30 = 250.000 (peak)
  assert.equal(q.blocks.length, 3);
  assert.equal(q.blocks[0].band, "off_peak");
  assert.equal(q.blocks[1].band, "peak");
  assert.equal(q.blocks[2].band, "peak");
  assert.equal(q.courtBaseSubtotal, 675_000);
  assert.equal(q.totalDue, 675_000);
});

test("Early Bird weekday 06:00 to 08:00 gets 20% off", () => {
  const q = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-28",
    startTime: "06:30",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
  });
  assert.equal(q.courtBaseSubtotal, 350_000);
  assert.equal(q.earlyBirdDiscount, 70_000);
  assert.equal(q.totalDue, 280_000);
});

test("Elite member discount + coach discount + free racket rental + promo stacking", () => {
  const q = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-28",
    startTime: "19:00",
    durationMinutes: 90,
    pricing,
    holidays,
    membershipTier: "elite",
    coach: coachSofia,
    rentals: [{ itemId: "padel_racket", qty: 2 }],
    promo: promoPlaynow,
  });
  // Court base: 750.000, Elite 20% off => 600.000, PLAYNOW10 10% off 600.000 => 60.000 promo => 540.000
  // Coach Sofia 450.000 * 1.5 = 675.000, Elite 15% coaching off => 101.250 => 573.750
  // Racket rental free for Elite => 0
  assert.equal(q.memberDiscount, 150_000);
  assert.equal(q.promoDiscount, 60_000);
  assert.equal(q.coachFee, 573_750);
  assert.equal(q.rentalsSubtotal, 0);
  assert.equal(q.totalDue, 1_113_750);
});

test("Promo rules: MORNING50 rejected on Peak, FIRSTSERVE rejected for returning user", () => {
  const qPeak = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-28",
    startTime: "19:00",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
    promo: promoMorning,
  });
  assert.equal(qPeak.promoDiscount, 0);

  const qOffPeak = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-28",
    startTime: "10:00",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
    promo: promoMorning,
  });
  assert.equal(qOffPeak.promoDiscount, 50_000);

  const qReturning = computeBookingQuote({
    court: padelIndoor,
    date: "2026-12-28",
    startTime: "10:00",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
    promo: promoFirst,
    isNewUser: false,
  });
  assert.equal(qReturning.promoDiscount, 0);
});

test("Basketball Full Court vs Half Court pricing", () => {
  const qFull = computeBookingQuote({
    court: bballFull,
    date: "2026-12-28",
    startTime: "18:00",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
  });
  const qHalf = computeBookingQuote({
    court: bballHalf,
    date: "2026-12-28",
    startTime: "18:00",
    durationMinutes: 60,
    pricing,
    holidays,
    membershipTier: "free",
  });
  assert.equal(qFull.totalDue, 850_000);
  assert.equal(qHalf.totalDue, 450_000);
});

