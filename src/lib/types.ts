export type Lang = "id" | "en";

export interface BilingualText {
  id: string;
  en: string;
}

export type SportId = "padel" | "tennis" | "basketball" | "football";

export type CourtTypeId =
  | "padel_indoor"
  | "padel_semi_outdoor"
  | "tennis_outdoor"
  | "tennis_covered"
  | "basketball_full"
  | "basketball_half"
  | "basketball_3x3"
  | "football_minisoccer"
  | "football_futsal";

export type TimeBand = "off_peak" | "peak" | "weekend";

export type MembershipTier = "free" | "club" | "elite" | "corporate";

export type UserRole = "player" | "staff" | "admin";

export interface Court {
  id: string;
  code: string;
  sport: SportId;
  courtType: CourtTypeId;
  name: BilingualText;
  surface: BilingualText;
  environment: "indoor" | "semi_outdoor" | "outdoor";
  dimensions: string;
  specs: BilingualText[];
  allowedDurations: number[];
  splitPlayers: number;
  linkedCourts?: string[];
  parentCourt?: string;
  mapCoords: { x: number; y: number; w: number; h: number };
  active: boolean;
}

export interface Coach {
  id: string;
  name: string;
  sports: SportId[];
  title: BilingualText;
  bio: BilingualText;
  certifications: string[];
  languages: string[];
  hourlyRate: number;
  rating: number;
  sessionsCount: number;
  isHeadCoach: boolean;
  photo: string;
  weeklyAvailability: Record<number, { start: string; end: string }[]>;
  active: boolean;
}

export interface RentalItem {
  id: string;
  sport: SportId | "all";
  name: BilingualText;
  price: number;
  unit: "per_booking" | "per_hour" | "buy";
  maxQty: number;
}

export interface CoachingProgram {
  id: string;
  sport: SportId | "all";
  name: BilingualText;
  format: BilingualText;
  price: number;
  unitLabel: BilingualText;
  courtIncluded: boolean;
  isPack?: boolean;
  packSessions?: number;
}

export interface MembershipPlan {
  slug: MembershipTier;
  name: BilingualText;
  price: number;
  bookingWindowDays: number;
  courtDiscountPct: number;
  coachingDiscountPct: number;
  freeOffPeakHours: number;
  freeOpenPlayPerMonth: number;
  freeRacketRental: boolean;
  popular?: boolean;
  requiresInvoice?: boolean;
  benefits: BilingualText[];
}

export interface CourtTypeRate {
  courtType: CourtTypeId;
  sport: SportId;
  name: BilingualText;
  off_peak: number;
  peak: number;
  weekend: number;
  durations: number[];
  splitPlayers: number;
  courtsLabel: string;
}

export interface PricingConfig {
  offPeakStartHour: number;
  offPeakEndHour: number;
  peakStartHour: number;
  peakEndHour: number;
  earlyBirdStartHour: number;
  earlyBirdEndHour: number;
  earlyBirdDiscountPct: number;
  rates: Record<CourtTypeId, CourtTypeRate>;
  rentals: RentalItem[];
  coachingPrograms: CoachingProgram[];
  memberships: Record<MembershipTier, MembershipPlan>;
}

export interface PromoCode {
  code: string;
  type: "percent" | "fixed";
  value: number;
  minSpend: number;
  offPeakOnly: boolean;
  newUsersOnly: boolean;
  validFrom: string;
  validUntil: string;
  maxUses: number;
  usedCount: number;
  active: boolean;
  description: BilingualText;
}

export interface BlockItem {
  id: string;
  courtId: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: "maintenance" | "tournament" | "academy" | "private_event" | "rained_out";
  label: BilingualText;
  createdBy: string;
  createdAt: string;
}

export interface RentalSelection {
  itemId: string;
  qty: number;
}

export interface QuoteBreakdownBlock {
  time: string;
  band: TimeBand;
  isEarlyBird: boolean;
  baseHalfHourRate: number;
  discountedHalfHourRate: number;
}

export interface PricingQuote {
  courtId: string;
  courtType: CourtTypeId;
  sport: SportId;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  blocks: QuoteBreakdownBlock[];
  courtBaseSubtotal: number;
  earlyBirdDiscount: number;
  courtAfterEarlyBird: number;
  memberDiscountPct: number;
  memberDiscount: number;
  coachId?: string;
  coachFee: number;
  coachMemberDiscount: number;
  rentals: {
    itemId: string;
    name: BilingualText;
    qty: number;
    unitPrice: number;
    subtotal: number;
  }[];
  rentalsSubtotal: number;
  promoCode?: string;
  promoDiscount: number;
  subtotalBeforeWallet: number;
  walletApplied: number;
  totalDue: number;
  ppnIncluded: number;
  perPersonEstimate: number;
  splitPlayers: number;
  requiresInvoice: boolean;
}

export interface SlotHold {
  id: string;
  kind: "court" | "membership" | "open_play" | "extend";
  courtId?: string;
  sport?: SportId;
  date?: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  coachId?: string;
  rentals?: RentalSelection[];
  membershipSlug?: MembershipTier;
  openPlayId?: string;
  extendBookingId?: string;
  playerId?: string;
  quote?: PricingQuote;
  amount: number;
  expiresAt: string;
  createdAt: string;
}

export type BookingStatus =
  | "confirmed"
  | "checked_in"
  | "completed"
  | "no_show"
  | "cancelled"
  | "rained_out";

export interface Booking {
  id: string;
  bookingCode: string;
  playerId: string;
  playerName: string;
  playerEmail: string;
  playerPhone: string;
  companyName?: string;
  sport: SportId;
  courtId: string;
  courtName: BilingualText;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  coachId?: string;
  coachName?: string;
  coachNote?: string;
  rentals: {
    itemId: string;
    name: BilingualText;
    qty: number;
    subtotal: number;
  }[];
  amountPaid: number;
  walletUsed: number;
  totalValue: number;
  promoCode?: string;
  promoDiscount?: number;
  paymentId?: string;
  paymentMethodLabel: string;
  status: BookingStatus;
  source: "online" | "walk_in" | "phone" | "complimentary";
  notes?: string;
  rescheduleCount: number;
  matchScore?: string;
  matchResult?: "win" | "loss" | "draw";
  createdAt: string;
  updatedAt: string;
}

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "EXPIRED"
  | "FAILED"
  | "REFUNDED_TO_WALLET";

export interface PaymentRecord {
  id: string;
  invoiceNumber: string;
  holdId?: string;
  bookingId?: string;
  playerId: string;
  playerName: string;
  playerEmail: string;
  companyName?: string;
  kind: "court" | "membership" | "open_play" | "extend" | "walk_in";
  amount: number;
  walletUsed: number;
  totalOrderAmount: number;
  promoCode?: string;
  promoDiscount: number;
  method: "qris" | "invoice" | "wallet" | "cash" | "complimentary";
  channelLabel: string;
  status: PaymentStatus;
  xenditQrId?: string;
  xenditQrString?: string;
  xenditInvoiceId?: string;
  xenditInvoiceUrl?: string;
  sandboxMode: boolean;
  expiresAt?: string;
  paidAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface WalletEntry {
  id: string;
  amount: number;
  type: "refund" | "checkout_use" | "admin_bonus" | "membership_credit" | "late_payment_credit" | "expired";
  note: BilingualText;
  bookingId?: string;
  paymentId?: string;
  expiresAt?: string;
  remaining?: number;
  createdAt: string;
}

export interface CoachingPack {
  id: string;
  sport: SportId;
  name: BilingualText;
  totalSessions: number;
  remainingSessions: number;
  expiresAt: string;
}

export interface Player {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  name: string;
  phone: string;
  preferredSports: SportId[];
  preferredCourt?: string;
  dominantHand?: "right" | "left";
  levels: Record<SportId, number>;
  membershipTier: MembershipTier;
  membershipRenewsAt?: string;
  membershipDiscountSaved: number;
  membershipFreeHoursUsed: number;
  membershipFreeOpenPlayUsed: number;
  language: Lang;
  notificationsEnabled: boolean;
  coachingPacks: CoachingPack[];
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  playerId: string;
  playerName: string;
  playerPhone: string;
  courtId: string;
  sport: SportId;
  date: string;
  startTime: string;
  notifiedAt?: string;
  priorityExpiresAt?: string;
  createdAt: string;
}

export interface OpenPlaySession {
  id: string;
  sport: SportId;
  courtId: string;
  courtName: BilingualText;
  title: BilingualText;
  description: BilingualText;
  format: string;
  date: string;
  startTime: string;
  endTime: string;
  levelMin: number;
  levelMax: number;
  maxPlayers: number;
  pricePerPlayer: number;
  participants: {
    playerId: string;
    name: string;
    level: number;
    joinedAt: string;
  }[];
  active: boolean;
}

export interface CorporateInquiry {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  eventType: string;
  preferredDate: string;
  headcount: number;
  notes: string;
  status: "new" | "contacted" | "won" | "lost";
  createdAt: string;
}

export interface ActivityEvent {
  id: string;
  type:
    | "payment_paid"
    | "booking_created"
    | "booking_cancelled"
    | "player_signup"
    | "late_payment_wallet"
    | "checkin"
    | "rain_out"
    | "wallet_adjusted"
    | "waitlist_notified"
    | "membership_upgraded"
    | "inquiry";
  title: BilingualText;
  detail: BilingualText;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  author: string;
  role: BilingualText;
  sport: SportId;
  rating: number;
  text: BilingualText;
}

export interface FaqItem {
  id: string;
  sport?: SportId | "general";
  question: BilingualText;
  answer: BilingualText;
}

export interface SiteConfig {
  clubName: string;
  address: BilingualText;
  openHour: number;
  closeHour: number;
  hoursLabel: BilingualText;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  announcement: BilingualText;
  heroEyebrow: BilingualText;
  heroTitle: BilingualText;
  heroSubtitle: BilingualText;
  freeCancelHours: number;
  partialCancelHours: number;
  holdTtlMinutes: number;
  reviews: ReviewItem[];
  faqs: FaqItem[];
}

export interface SessionData {
  userId: string;
  role: UserRole;
  email: string;
  name: string;
}

