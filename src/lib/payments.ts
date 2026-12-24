import crypto from "crypto";
import { db } from "./redis";
import {
  ActivityEvent,
  Booking,
  Coach,
  Court,
  MembershipTier,
  OpenPlaySession,
  PaymentRecord,
  Player,
  PromoCode,
  SlotHold,
  SportId,
  WaitlistEntry,
  WalletEntry,
} from "./types";
import { buildLockKeysForSelection, slotKey } from "./availability";
import { calcEndTime, get30MinBlocks } from "./time";
import { formatIDR } from "./currency";

export async function logActivity(event: Omit<ActivityEvent, "id" | "createdAt">): Promise<void> {
  const entry: ActivityEvent = {
    id: `act_${crypto.randomBytes(5).toString("hex")}`,
    ...event,
    createdAt: new Date().toISOString(),
  };
  await db.lpush("sportlab:activity", entry);
  await db.ltrim("sportlab:activity", 0, 199);
}

export async function getPlayerWalletLedger(playerId: string): Promise<WalletEntry[]> {
  return await db.lrange<WalletEntry>(`sportlab:player:${playerId}:wallet`, 0, -1);
}

export async function getPlayerWalletSummary(playerId: string): Promise<{
  balance: number;
  expiringSoonAmount: number;
  expiringSoonDays: number | null;
  ledger: WalletEntry[];
}> {
  const ledger = await getPlayerWalletLedger(playerId);
  const now = Date.now();
  let balance = 0;
  let expiringSoonAmount = 0;
  let minDays: number | null = null;

  for (const item of ledger) {
    if (item.amount > 0 && item.expiresAt && new Date(item.expiresAt).getTime() <= now) {
      continue;
    }
    balance += item.amount;
    if (item.amount > 0 && item.expiresAt) {
      const diffMs = new Date(item.expiresAt).getTime() - now;
      const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      if (days > 0 && days <= 7) {
        expiringSoonAmount += item.amount;
        if (minDays === null || days < minDays) minDays = days;
      }
    }
  }

  return {
    balance: Math.max(0, balance),
    expiringSoonAmount: Math.min(Math.max(0, balance), expiringSoonAmount),
    expiringSoonDays: expiringSoonAmount > 0 ? minDays : null,
    ledger,
  };
}

export async function addWalletEntry(
  playerId: string,
  entry: Omit<WalletEntry, "id" | "createdAt">
): Promise<WalletEntry> {
  const full: WalletEntry = {
    id: `wal_${crypto.randomBytes(5).toString("hex")}`,
    ...entry,
    createdAt: new Date().toISOString(),
  };
  await db.lpush(`sportlab:player:${playerId}:wallet`, full);
  return full;
}

const SPORT_PREFIX: Record<SportId, string> = {
  padel: "PDL",
  tennis: "TNS",
  basketball: "BSK",
  football: "FTB",
};

export function generateBookingCode(sport: SportId): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const bytes = crypto.randomBytes(4);
  for (let i = 0; i < 4; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return `SL-${SPORT_PREFIX[sport]}-${code}`;
}

export async function nextInvoiceNumber(): Promise<string> {
  const seq = await db.incr("sportlab:invoice_seq");
  const padded = String(seq + 100).padStart(6, "0");
  return `INV-SL-2026-${padded}`;
}

export async function notifyNextWaitlist(
  courtId: string,
  date: string,
  startTime: string
): Promise<void> {
  const key = `sportlab:waitlist:${courtId}:${date}:${startTime.replace(":", "")}`;
  const entry = await db.lpop<WaitlistEntry>(key);
  if (!entry) return;
  const now = new Date();
  const expires = new Date(now.getTime() + 15 * 60 * 1000);
  entry.notifiedAt = now.toISOString();
  entry.priorityExpiresAt = expires.toISOString();
  await db.set(`sportlab:player:${entry.playerId}:waitlist_priority`, entry, { ex: 900 });
  await logActivity({
    type: "waitlist_notified",
    title: {
      id: "Notifikasi Daftar Tunggu Aktif",
      en: "Waitlist Priority Hold Active",
    },
    detail: {
      id: `${entry.playerName} (${entry.playerPhone}) mendapat prioritas 15 menit untuk ${courtId} pada ${date} ${startTime}`,
      en: `${entry.playerName} (${entry.playerPhone}) has a 15 minute priority hold for ${courtId} on ${date} at ${startTime}`,
    },
  });
}

export async function confirmPayment(
  paymentId: string,
  channelLabel?: string
): Promise<{
  alreadyConfirmed: boolean;
  payment: PaymentRecord | null;
  booking?: Booking | null;
  lateCreditedToWallet?: boolean;
}> {
  const payment = await db.get<PaymentRecord>(`sportlab:payment:${paymentId}`);
  if (!payment) {
    return { alreadyConfirmed: false, payment: null };
  }

  // Idempotency lock
  const lockAcquired = await db.set(`sportlab:payment:${paymentId}:confirmed`, "1", {
    nx: true,
    ex: 60 * 60 * 24 * 30,
  });
  if (!lockAcquired) {
    const existingBooking = payment.bookingId
      ? await db.get<Booking>(`sportlab:booking:${payment.bookingId}`)
      : null;
    return { alreadyConfirmed: true, payment, booking: existingBooking };
  }

  const nowIso = new Date().toISOString();
  payment.status = "PAID";
  payment.paidAt = nowIso;
  if (channelLabel) {
    payment.channelLabel = channelLabel;
  }

  // Deduct wallet if used
  if (payment.walletUsed > 0) {
    await addWalletEntry(payment.playerId, {
      amount: -Math.round(payment.walletUsed),
      type: "checkout_use",
      note: {
        id: `Digunakan saat pembayaran ${payment.invoiceNumber}`,
        en: `Used at checkout for ${payment.invoiceNumber}`,
      },
      paymentId: payment.id,
    });
  }

  // Increment promo usage if promoCode used
  if (payment.promoCode) {
    const promo = await db.get<PromoCode>(`sportlab:promo:${payment.promoCode}`);
    if (promo) {
      promo.usedCount = (promo.usedCount || 0) + 1;
      await db.set(`sportlab:promo:${promo.code}`, promo);
    }
  }

  const player = await db.get<Player>(`sportlab:player:${payment.playerId}`);

  // Handle membership upgrade
  if (payment.kind === "membership") {
    const tier = (payment.metadata?.membershipSlug as MembershipTier) || "club";
    if (player) {
      const renews = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      player.membershipTier = tier;
      player.membershipRenewsAt = renews;
      player.membershipFreeHoursUsed = 0;
      player.membershipFreeOpenPlayUsed = 0;
      await db.set(`sportlab:player:${player.id}`, player);

      if (tier === "elite") {
        const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
        await addWalletEntry(player.id, {
          amount: 700_000,
          type: "membership_credit",
          note: {
            id: "Bonus 2 jam Off Peak Elite Member",
            en: "Elite Member 2 free Off Peak hours credit",
          },
          paymentId: payment.id,
          expiresAt,
        });
      }
    }
    await db.set(`sportlab:payment:${payment.id}`, payment);
    await logActivity({
      type: "membership_upgraded",
      title: { id: "Keanggotaan Aktif", en: "Membership Activated" },
      detail: {
        id: `${payment.playerName} mengaktifkan paket ${String(payment.metadata?.membershipSlug || "club").toUpperCase()} (${formatIDR(payment.amount)})`,
        en: `${payment.playerName} activated ${String(payment.metadata?.membershipSlug || "club").toUpperCase()} membership (${formatIDR(payment.amount)})`,
      },
    });
    return { alreadyConfirmed: false, payment };
  }

  // Handle open play join
  if (payment.kind === "open_play") {
    const openPlayId = String(payment.metadata?.openPlayId || "");
    const session = await db.get<OpenPlaySession>(`sportlab:openplay:${openPlayId}`);
    if (session && player) {
      const alreadyIn = session.participants.some((p) => p.playerId === player.id);
      if (!alreadyIn && session.participants.length < session.maxPlayers) {
        session.participants.push({
          playerId: player.id,
          name: player.name,
          level: player.levels[session.sport] ?? 2.5,
          joinedAt: nowIso,
        });
        await db.set(`sportlab:openplay:${session.id}`, session);
      } else if (session.participants.length >= session.maxPlayers && !alreadyIn) {
        // Session filled while paying: refund to wallet
        const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
        await addWalletEntry(player.id, {
          amount: payment.totalOrderAmount,
          type: "late_payment_credit",
          note: {
            id: "Sesi Open Play penuh saat pembayaran masuk, dana dikembalikan ke dompet",
            en: "Open Play filled before payment completed, full amount credited to wallet",
          },
          paymentId: payment.id,
          expiresAt,
        });
      }
    }
    await db.set(`sportlab:payment:${payment.id}`, payment);
    await logActivity({
      type: "payment_paid",
      title: { id: "Pembayaran Open Play Berhasil", en: "Open Play Payment Paid" },
      detail: {
        id: `${payment.playerName} bergabung di ${session?.title.id || openPlayId} (${formatIDR(payment.amount)})`,
        en: `${payment.playerName} joined ${session?.title.en || openPlayId} (${formatIDR(payment.amount)})`,
      },
    });
    return { alreadyConfirmed: false, payment };
  }

  // Handle extend 30 min booking
  if (payment.kind === "extend") {
    const targetBookingId = String(payment.metadata?.extendBookingId || "");
    const existing = await db.get<Booking>(`sportlab:booking:${targetBookingId}`);
    const courts = (await db.get<Court[]>("sportlab:courts")) || [];
    if (existing) {
      const court = courts.find((c) => c.id === existing.courtId);
      const nextBlock = existing.endTime;
      if (court) {
        const keys = buildLockKeysForSelection(court, existing.date, nextBlock, 30, existing.coachId);
        await db.convertHoldToBooking(
          keys,
          `hold:${payment.holdId || ""}`,
          `booking:${existing.id}`
        );
      }
      existing.durationMinutes += 30;
      existing.endTime = calcEndTime(existing.startTime, existing.durationMinutes);
      existing.amountPaid += payment.amount;
      existing.totalValue += payment.totalOrderAmount;
      existing.updatedAt = nowIso;
      await db.set(`sportlab:booking:${existing.id}`, existing);
      payment.bookingId = existing.id;
    }
    await db.set(`sportlab:payment:${payment.id}`, payment);
    return { alreadyConfirmed: false, payment, booking: existing };
  }

  // Standard Court Booking (from Hold)
  const hold = payment.holdId
    ? await db.get<SlotHold>(`sportlab:hold:${payment.holdId}`)
    : null;
  const meta = (payment.metadata || {}) as {
    courtId?: string;
    sport?: SportId;
    date?: string;
    startTime?: string;
    durationMinutes?: number;
    coachId?: string;
    rentals?: { itemId: string; name: { id: string; en: string }; qty: number; subtotal: number }[];
    source?: Booking["source"];
    notes?: string;
    memberDiscount?: number;
  };

  const courtId = hold?.courtId || meta.courtId || "";
  const date = hold?.date || meta.date || "";
  const startTime = hold?.startTime || meta.startTime || "18:00";
  const durationMinutes = hold?.durationMinutes || meta.durationMinutes || 60;
  const coachId = hold?.coachId || meta.coachId;

  const courts = (await db.get<Court[]>("sportlab:courts")) || [];
  const coaches = (await db.get<Coach[]>("sportlab:coaches")) || [];
  const court = courts.find((c) => c.id === courtId);
  const coach = coachId ? coaches.find((c) => c.id === coachId) : undefined;

  if (!court) {
    await db.set(`sportlab:payment:${payment.id}`, payment);
    return { alreadyConfirmed: false, payment };
  }

  const bookingId = `bkg_${crypto.randomBytes(6).toString("hex")}`;
  const bookingCode = generateBookingCode(court.sport);
  const lockKeys = buildLockKeysForSelection(court, date, startTime, durationMinutes, coachId);
  const holdToken = `hold:${payment.holdId || "direct"}`;
  const bookingToken = `booking:${bookingId}`;

  const converted = await db.convertHoldToBooking(lockKeys, holdToken, bookingToken);

  if (!converted) {
    // Late payment after hold expired and slot was taken by someone else!
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    const creditTotal = payment.amount + payment.walletUsed;
    payment.status = "REFUNDED_TO_WALLET";
    await db.set(`sportlab:payment:${payment.id}`, payment);
    await addWalletEntry(payment.playerId, {
      amount: creditTotal,
      type: "late_payment_credit",
      note: {
        id: `Pembayaran terlambat setelah slot ${court.name.id} (${date} ${startTime}) diambil pemain lain. Dana penuh dikembalikan ke dompet`,
        en: `Late payment received after ${court.name.en} (${date} ${startTime}) was taken. Full amount credited to wallet`,
      },
      paymentId: payment.id,
      expiresAt,
    });
    await logActivity({
      type: "late_payment_wallet",
      title: {
        id: "Pembayaran Terlambat Masuk ke Dompet",
        en: "Late Payment Auto Credited to Wallet",
      },
      detail: {
        id: `${payment.playerName}: ${formatIDR(creditTotal)} dikembalikan ke dompet karena slot ${court.code} (${date} ${startTime}) sudah terisi`,
        en: `${payment.playerName}: ${formatIDR(creditTotal)} credited to wallet because ${court.code} (${date} ${startTime}) was already booked`,
      },
    });
    return { alreadyConfirmed: false, payment, lateCreditedToWallet: true };
  }

  const booking: Booking = {
    id: bookingId,
    bookingCode,
    playerId: payment.playerId,
    playerName: payment.playerName,
    playerEmail: payment.playerEmail,
    playerPhone: player?.phone || "",
    companyName: payment.companyName,
    sport: court.sport,
    courtId: court.id,
    courtName: court.name,
    date,
    startTime,
    endTime: calcEndTime(startTime, durationMinutes),
    durationMinutes,
    coachId: coach?.id,
    coachName: coach?.name,
    rentals: hold?.quote?.rentals.map((r) => ({
      itemId: r.itemId,
      name: r.name,
      qty: r.qty,
      subtotal: r.subtotal,
    })) || meta.rentals || [],
    amountPaid: payment.amount,
    walletUsed: payment.walletUsed,
    totalValue: payment.totalOrderAmount,
    promoCode: payment.promoCode,
    promoDiscount: payment.promoDiscount,
    paymentId: payment.id,
    paymentMethodLabel: payment.channelLabel,
    status: "confirmed",
    source: meta.source || "online",
    notes: meta.notes,
    rescheduleCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  payment.bookingId = booking.id;

  await Promise.all([
    db.set(`sportlab:booking:${booking.id}`, booking),
    db.set(`sportlab:booking:code:${booking.bookingCode}`, booking.id),
    db.zadd(
      `sportlab:bookings:${booking.date}`,
      parseInt(booking.startTime.replace(":", ""), 10),
      booking.id
    ),
    db.lpush(`sportlab:player:${booking.playerId}:bookings`, booking.id),
    db.set(`sportlab:payment:${payment.id}`, payment),
    payment.holdId ? db.del(`sportlab:hold:${payment.holdId}`) : Promise.resolve(0),
  ]);

  if (player && meta.memberDiscount && meta.memberDiscount > 0) {
    player.membershipDiscountSaved = (player.membershipDiscountSaved || 0) + meta.memberDiscount;
    await db.set(`sportlab:player:${player.id}`, player);
  }

  await logActivity({
    type: "payment_paid",
    title: {
      id: `Pembayaran ${payment.channelLabel} Diterima`,
      en: `${payment.channelLabel} Payment Received`,
    },
    detail: {
      id: `${booking.playerName} memesan ${court.name.id} (${date} ${startTime} to ${booking.endTime}) · ${formatIDR(payment.amount)} · Kode ${booking.bookingCode}`,
      en: `${booking.playerName} booked ${court.name.en} (${date} ${startTime} to ${booking.endTime}) · ${formatIDR(payment.amount)} · Code ${booking.bookingCode}`,
    },
  });

  return { alreadyConfirmed: false, payment, booking };
}

export async function releaseBookingSlots(booking: Booking): Promise<void> {
  const courts = (await db.get<Court[]>("sportlab:courts")) || [];
  const court = courts.find((c) => c.id === booking.courtId);
  if (!court) return;
  const keys = buildLockKeysForSelection(
    court,
    booking.date,
    booking.startTime,
    booking.durationMinutes,
    booking.coachId
  );
  await db.releaseSlotsIfOwned(keys, `booking:${booking.id}`);

  // Notify waitlist for the starting block
  const blocks = get30MinBlocks(booking.startTime, booking.durationMinutes);
  for (const b of blocks) {
    await notifyNextWaitlist(court.id, booking.date, b);
  }
}

export async function markSlotKeysForBlock(
  court: Court,
  date: string,
  startTime: string,
  endTime: string,
  blockId: string
): Promise<string[]> {
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  const duration = eh * 60 + em - (sh * 60 + sm);
  const blocks = get30MinBlocks(startTime, duration);
  const affectedBookingIds = new Set<string>();

  for (const t of blocks) {
    const keys = [slotKey(court.id, date, t)];
    if (court.linkedCourts) {
      for (const lc of court.linkedCourts) {
        keys.push(slotKey(lc, date, t));
      }
    }
    for (const k of keys) {
      const existing = await db.get<string>(k);
      if (existing && existing.startsWith("booking:")) {
        affectedBookingIds.add(existing.slice("booking:".length));
      }
      await db.set(k, `block:${blockId}`);
    }
  }
  return Array.from(affectedBookingIds);
}

