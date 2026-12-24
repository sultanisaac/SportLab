import {
  Coach,
  Court,
  MembershipTier,
  PricingConfig,
  PricingQuote,
  PromoCode,
  QuoteBreakdownBlock,
  RentalSelection,
  TimeBand,
} from "./types";
import { calcEndTime, get30MinBlocks, getDayOfWeek, timeToMinutes } from "./time";

export const QRIS_MAX_AMOUNT = 10_000_000;

export function getBlockTimeBand(
  dateStr: string,
  blockTime: string,
  holidays: string[],
  pricing: PricingConfig
): { band: TimeBand; isEarlyBird: boolean } {
  const dow = getDayOfWeek(dateStr);
  const isWeekendOrHoliday = dow === 0 || dow === 6 || holidays.includes(dateStr);
  if (isWeekendOrHoliday) {
    return { band: "weekend", isEarlyBird: false };
  }
  const mins = timeToMinutes(blockTime);
  const peakStartMins = pricing.peakStartHour * 60;
  const earlyStartMins = pricing.earlyBirdStartHour * 60;
  const earlyEndMins = pricing.earlyBirdEndHour * 60;

  if (mins < peakStartMins) {
    const isEarlyBird = mins >= earlyStartMins && mins < earlyEndMins;
    return { band: "off_peak", isEarlyBird };
  }
  return { band: "peak", isEarlyBird: false };
}

export interface QuoteInput {
  court: Court;
  date: string;
  startTime: string;
  durationMinutes: number;
  pricing: PricingConfig;
  holidays: string[];
  membershipTier: MembershipTier;
  coach?: Coach | null;
  rentals?: RentalSelection[];
  promo?: PromoCode | null;
  isNewUser?: boolean;
  walletBalanceAvailable?: number;
  applyWallet?: boolean;
}

export function validatePromoForOrder(
  promo: PromoCode,
  params: {
    date: string;
    courtSubtotal: number;
    allOffPeak: boolean;
    isNewUser: boolean;
  }
): { valid: boolean; reason?: "inactive" | "expired" | "limit" | "min_spend" | "off_peak_only" | "new_users_only" } {
  if (!promo.active) return { valid: false, reason: "inactive" };
  if (params.date < promo.validFrom || params.date > promo.validUntil) {
    return { valid: false, reason: "expired" };
  }
  if (promo.maxUses > 0 && promo.usedCount >= promo.maxUses) {
    return { valid: false, reason: "limit" };
  }
  if (promo.newUsersOnly && !params.isNewUser) {
    return { valid: false, reason: "new_users_only" };
  }
  if (promo.offPeakOnly && !params.allOffPeak) {
    return { valid: false, reason: "off_peak_only" };
  }
  if (promo.minSpend > 0 && params.courtSubtotal < promo.minSpend) {
    return { valid: false, reason: "min_spend" };
  }
  return { valid: true };
}

export function computeBookingQuote(input: QuoteInput): PricingQuote {
  const {
    court,
    date,
    startTime,
    durationMinutes,
    pricing,
    holidays,
    membershipTier,
    coach,
    rentals = [],
    promo,
    isNewUser = false,
    walletBalanceAvailable = 0,
    applyWallet = false,
  } = input;

  const rateConfig = pricing.rates[court.courtType];
  const membership = pricing.memberships[membershipTier] ?? pricing.memberships.free;
  const blockTimes = get30MinBlocks(startTime, durationMinutes);
  const endTime = calcEndTime(startTime, durationMinutes);

  const blocks: QuoteBreakdownBlock[] = [];
  let courtBaseSubtotal = 0;
  let earlyBirdDiscount = 0;
  let allOffPeak = true;

  for (const t of blockTimes) {
    const { band, isEarlyBird } = getBlockTimeBand(date, t, holidays, pricing);
    if (band !== "off_peak") allOffPeak = false;
    const hourly = rateConfig[band];
    const baseHalfHourRate = Math.round(hourly / 2);
    const ebCut = isEarlyBird
      ? Math.round((baseHalfHourRate * pricing.earlyBirdDiscountPct) / 100)
      : 0;
    const discountedHalfHourRate = baseHalfHourRate - ebCut;

    courtBaseSubtotal += baseHalfHourRate;
    earlyBirdDiscount += ebCut;
    blocks.push({
      time: t,
      band,
      isEarlyBird,
      baseHalfHourRate,
      discountedHalfHourRate,
    });
  }

  const courtAfterEarlyBird = courtBaseSubtotal - earlyBirdDiscount;
  const memberDiscountPct = membership.courtDiscountPct;
  const memberDiscount = Math.round((courtAfterEarlyBird * memberDiscountPct) / 100);
  const courtAfterMember = courtAfterEarlyBird - memberDiscount;

  // Coach fee
  const hours = durationMinutes / 60;
  const rawCoachFee = coach ? Math.round(coach.hourlyRate * hours) : 0;
  const coachMemberDiscount =
    coach && membership.coachingDiscountPct > 0
      ? Math.round((rawCoachFee * membership.coachingDiscountPct) / 100)
      : 0;
  const coachFee = rawCoachFee - coachMemberDiscount;

  // Rentals
  const rentalLines: PricingQuote["rentals"] = [];
  let rentalsSubtotal = 0;
  for (const sel of rentals) {
    if (sel.qty <= 0) continue;
    const item = pricing.rentals.find((r) => r.id === sel.itemId);
    if (!item) continue;
    const qty = Math.min(sel.qty, item.maxQty);
    let unitPrice = item.price;
    if (
      membership.freeRacketRental &&
      (item.id === "padel_racket" || item.id === "tennis_racket")
    ) {
      unitPrice = 0;
    }
    if (
      membershipTier === "elite" &&
      (item.id === "towel" || item.id === "locker_pass")
    ) {
      unitPrice = 0;
    }
    const subtotal =
      item.unit === "per_hour"
        ? Math.round(unitPrice * hours * qty)
        : Math.round(unitPrice * qty);
    rentalsSubtotal += subtotal;
    rentalLines.push({
      itemId: item.id,
      name: item.name,
      qty,
      unitPrice,
      subtotal,
    });
  }

  // Promo discount applies to court fee after early bird & member discount
  let promoDiscount = 0;
  let appliedPromoCode: string | undefined;
  if (promo) {
    const check = validatePromoForOrder(promo, {
      date,
      courtSubtotal: courtAfterEarlyBird,
      allOffPeak,
      isNewUser,
    });
    if (check.valid) {
      appliedPromoCode = promo.code;
      if (promo.type === "percent") {
        promoDiscount = Math.round((courtAfterMember * promo.value) / 100);
      } else {
        promoDiscount = Math.min(courtAfterMember, Math.round(promo.value));
      }
    }
  }

  const subtotalBeforeWallet = Math.max(
    0,
    courtAfterMember - promoDiscount + coachFee + rentalsSubtotal
  );

  const walletApplied = applyWallet
    ? Math.min(subtotalBeforeWallet, Math.max(0, Math.round(walletBalanceAvailable)))
    : 0;

  const totalDue = Math.max(0, subtotalBeforeWallet - walletApplied);
  const ppnIncluded = Math.round((subtotalBeforeWallet * 11) / 111);
  const splitPlayers = court.splitPlayers || rateConfig.splitPlayers || 4;
  const perPersonEstimate = Math.round(subtotalBeforeWallet / splitPlayers);

  return {
    courtId: court.id,
    courtType: court.courtType,
    sport: court.sport,
    date,
    startTime,
    endTime,
    durationMinutes,
    blocks,
    courtBaseSubtotal,
    earlyBirdDiscount,
    courtAfterEarlyBird,
    memberDiscountPct,
    memberDiscount,
    coachId: coach?.id,
    coachFee,
    coachMemberDiscount,
    rentals: rentalLines,
    rentalsSubtotal,
    promoCode: appliedPromoCode,
    promoDiscount,
    subtotalBeforeWallet,
    walletApplied,
    totalDue,
    ppnIncluded,
    perPersonEstimate,
    splitPlayers,
    requiresInvoice: totalDue > QRIS_MAX_AMOUNT,
  };
}

