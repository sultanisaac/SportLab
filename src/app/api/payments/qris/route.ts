import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, db } from "@/lib/redis";
import { ensureSeeded } from "@/lib/seed";
import { createSession, getCurrentPlayer, hashPassword, setSessionCookie } from "@/lib/auth";
import { computeBookingQuote, QRIS_MAX_AMOUNT } from "@/lib/pricing";
import { buildLockKeysForSelection } from "@/lib/availability";
import { createXenditQris } from "@/lib/xendit";
import {
  confirmPayment,
  getPlayerWalletSummary,
  logActivity,
  nextInvoiceNumber,
} from "@/lib/payments";
import {
  Coach,
  Court,
  MembershipTier,
  OpenPlaySession,
  PaymentRecord,
  Player,
  PricingConfig,
  PromoCode,
  SlotHold,
  SportId,
} from "@/lib/types";

const schema = z.object({
  holdId: z.string().optional(),
  membershipSlug: z.enum(["club", "elite", "corporate"]).optional(),
  promoCode: z.string().optional(),
  useWallet: z.boolean().optional(),
  companyName: z.string().max(120).optional(),
  guest: z
    .object({
      name: z.string().min(2).max(100),
      email: z.string().email(),
      phone: z.string().min(6).max(30),
      password: z.string().min(6).max(100),
      preferredSport: z.enum(["padel", "tennis", "basketball", "football"]).optional(),
      level: z.number().min(1).max(7).optional(),
    })
    .optional(),
});

async function resolveOrCreatePlayer(guest?: z.infer<typeof schema>["guest"]): Promise<{
  player: Player | null;
  isNewUser: boolean;
  error?: string;
  status?: number;
}> {
  const existing = await getCurrentPlayer();
  if (existing) {
    const prior = await db.lrange<string>(`sportlab:player:${existing.id}:bookings`, 0, 1);
    return { player: existing, isNewUser: prior.length === 0 };
  }

  if (!guest) {
    return { player: null, isNewUser: false, error: "Please sign in or enter player details", status: 401 };
  }

  const emailLower = guest.email.trim().toLowerCase();
  const existingId = await db.get<string>(`sportlab:player:email:${emailLower}`);
  if (existingId) {
    return {
      player: null,
      isNewUser: false,
      error: "An account with this email already exists. Please sign in first.",
      status: 409,
    };
  }

  const sport: SportId = guest.preferredSport || "padel";
  const lvl = guest.level ?? 2.5;
  const newPlayer: Player = {
    id: `plr_${crypto.randomBytes(6).toString("hex")}`,
    email: emailLower,
    passwordHash: hashPassword(guest.password),
    role: "player",
    name: guest.name.trim(),
    phone: guest.phone.trim(),
    preferredSports: [sport],
    levels: {
      padel: sport === "padel" ? lvl : 2.0,
      tennis: sport === "tennis" ? lvl : 2.0,
      basketball: sport === "basketball" ? lvl : 2.0,
      football: sport === "football" ? lvl : 2.0,
    },
    membershipTier: "free",
    membershipDiscountSaved: 0,
    membershipFreeHoursUsed: 0,
    membershipFreeOpenPlayUsed: 0,
    language: "id",
    notificationsEnabled: true,
    coachingPacks: [],
    createdAt: new Date().toISOString(),
  };

  await Promise.all([
    db.set(`sportlab:player:${newPlayer.id}`, newPlayer),
    db.set(`sportlab:player:email:${emailLower}`, newPlayer.id),
    db.sadd("sportlab:players", newPlayer.id),
  ]);

  const token = await createSession(newPlayer);
  await setSessionCookie(token);

  await logActivity({
    type: "player_signup",
    title: { id: "Pemain Baru Bergabung", en: "New Player Account Created" },
    detail: {
      id: `${newPlayer.name} (${newPlayer.email}) mendaftar saat checkout`,
      en: `${newPlayer.name} (${newPlayer.email}) registered at checkout`,
    },
  });

  return { player: newPlayer, isNewUser: true };
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const ip = req.headers.get("x-forwarded-for") || "local";
    if (!(await checkRateLimit(ip, "payments_qris", 30, 60))) {
      return NextResponse.json({ error: "Too many payment requests" }, { status: 429 });
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment payload", details: parsed.error.flatten() }, { status: 400 });
    }

    const { holdId, membershipSlug, promoCode, useWallet, companyName, guest } = parsed.data;
    const { player, isNewUser, error, status } = await resolveOrCreatePlayer(guest);
    if (!player) {
      return NextResponse.json({ error }, { status: status || 400 });
    }

    const [courts, pricing, holidays, coaches, walletSummary] = await Promise.all([
      db.get<Court[]>("sportlab:courts"),
      db.get<PricingConfig>("sportlab:pricing"),
      db.get<string[]>("sportlab:holidays"),
      db.get<Coach[]>("sportlab:coaches"),
      getPlayerWalletSummary(player.id),
    ]);

    if (!pricing) {
      return NextResponse.json({ error: "Pricing not available" }, { status: 500 });
    }

    let kind: PaymentRecord["kind"] = "court";
    let totalOrderAmount = 0;
    let walletUsed = 0;
    let amountDue = 0;
    let promoDiscount = 0;
    let appliedPromo: string | undefined;
    let metadata: Record<string, unknown> = {};
    let hold: SlotHold | null = null;

    if (membershipSlug) {
      kind = "membership";
      const plan = pricing.memberships[membershipSlug as MembershipTier];
      if (!plan || plan.price <= 0) {
        return NextResponse.json({ error: "Invalid membership plan" }, { status: 400 });
      }
      totalOrderAmount = plan.price;
      walletUsed = useWallet ? Math.min(totalOrderAmount, walletSummary.balance) : 0;
      amountDue = Math.max(0, totalOrderAmount - walletUsed);
      metadata = { membershipSlug };
    } else if (holdId) {
      hold = await db.get<SlotHold>(`sportlab:hold:${holdId}`);
      if (!hold || new Date(hold.expiresAt).getTime() <= Date.now()) {
        return NextResponse.json({ error: "Slot hold expired, please select a new slot", expired: true }, { status: 410 });
      }

      if (hold.kind === "open_play" && hold.openPlayId) {
        kind = "open_play";
        const session = await db.get<OpenPlaySession>(`sportlab:openplay:${hold.openPlayId}`);
        if (!session) {
          return NextResponse.json({ error: "Open Play session not found" }, { status: 404 });
        }
        totalOrderAmount = session.pricePerPlayer;
        walletUsed = useWallet ? Math.min(totalOrderAmount, walletSummary.balance) : 0;
        amountDue = Math.max(0, totalOrderAmount - walletUsed);
        metadata = { openPlayId: session.id };
      } else if (hold.kind === "court" && hold.courtId) {
        kind = "court";
        const court = (courts || []).find((c) => c.id === hold!.courtId);
        if (!court) {
          return NextResponse.json({ error: "Court not found" }, { status: 404 });
        }
        const coach = hold.coachId
          ? (coaches || []).find((c) => c.id === hold!.coachId) ?? null
          : null;
        const promo = promoCode
          ? await db.get<PromoCode>(`sportlab:promo:${promoCode.trim().toUpperCase()}`)
          : null;

        const quote = computeBookingQuote({
          court,
          date: hold.date!,
          startTime: hold.startTime!,
          durationMinutes: hold.durationMinutes!,
          pricing,
          holidays: holidays || [],
          membershipTier: player.membershipTier,
          coach,
          rentals: hold.rentals || [],
          promo,
          isNewUser,
          walletBalanceAvailable: walletSummary.balance,
          applyWallet: Boolean(useWallet),
        });

        totalOrderAmount = quote.subtotalBeforeWallet;
        walletUsed = quote.walletApplied;
        amountDue = quote.totalDue;
        promoDiscount = quote.promoDiscount;
        appliedPromo = quote.promoCode;
        metadata = {
          courtId: court.id,
          sport: court.sport,
          date: hold.date,
          startTime: hold.startTime,
          durationMinutes: hold.durationMinutes,
          coachId: coach?.id,
          rentals: quote.rentals.map((r) => ({
            itemId: r.itemId,
            name: r.name,
            qty: r.qty,
            subtotal: r.subtotal,
          })),
          memberDiscount: quote.memberDiscount,
        };
      }
    } else {
      return NextResponse.json({ error: "holdId or membershipSlug required" }, { status: 400 });
    }

    if (amountDue > QRIS_MAX_AMOUNT) {
      return NextResponse.json(
        {
          error: "Amount exceeds Rp 10.000.000 QRIS limit. Use Xendit Invoice endpoint.",
          requiresInvoice: true,
        },
        { status: 400 }
      );
    }

    const paymentId = `pay_${crypto.randomBytes(6).toString("hex")}`;
    const invoiceNumber = await nextInvoiceNumber();
    const nowIso = new Date().toISOString();

    // If wallet covers 100% of total, confirm instantly!
    if (amountDue === 0) {
      const payment: PaymentRecord = {
        id: paymentId,
        invoiceNumber,
        holdId: hold?.id,
        playerId: player.id,
        playerName: player.name,
        playerEmail: player.email,
        companyName: companyName?.trim() || undefined,
        kind,
        amount: 0,
        walletUsed,
        totalOrderAmount,
        promoCode: appliedPromo,
        promoDiscount,
        method: "wallet",
        channelLabel: "SportLab Wallet",
        status: "PENDING",
        sandboxMode: false,
        metadata,
        createdAt: nowIso,
      };
      await db.set(`sportlab:payment:${payment.id}`, payment);
      await db.lpush(`sportlab:player:${player.id}:payments`, payment.id);
      await db.lpush("sportlab:payments:all", payment.id);

      const confirmed = await confirmPayment(payment.id, "SportLab Wallet");
      return NextResponse.json({
        instantConfirmed: true,
        payment: confirmed.payment,
        booking: confirmed.booking,
      });
    }

    // Create Dynamic QRIS (valid up to 10 min; extend hold TTL to cover QR lifetime)
    const qrTtlSeconds = 600;
    const expiresAtIso = new Date(Date.now() + qrTtlSeconds * 1000).toISOString();

    if (hold && hold.kind === "court" && hold.courtId) {
      const court = (courts || []).find((c) => c.id === hold!.courtId);
      if (court) {
        const lockKeys = buildLockKeysForSelection(
          court,
          hold.date!,
          hold.startTime!,
          hold.durationMinutes!,
          hold.coachId
        );
        await db.extendSlotsIfOwned(lockKeys, `hold:${hold.id}`, qrTtlSeconds + 30);
      }
      hold.expiresAt = expiresAtIso;
      hold.playerId = player.id;
      await db.set(`sportlab:hold:${hold.id}`, hold, { ex: qrTtlSeconds + 30 });
    }

    const qrRes = await createXenditQris({
      referenceId: paymentId,
      amount: amountDue,
      expiresAtIso,
    });

    const payment: PaymentRecord = {
      id: paymentId,
      invoiceNumber,
      holdId: hold?.id,
      playerId: player.id,
      playerName: player.name,
      playerEmail: player.email,
      companyName: companyName?.trim() || undefined,
      kind,
      amount: amountDue,
      walletUsed,
      totalOrderAmount,
      promoCode: appliedPromo,
      promoDiscount,
      method: "qris",
      channelLabel: "QRIS",
      status: "PENDING",
      xenditQrId: qrRes.qrId,
      xenditQrString: qrRes.qrString,
      sandboxMode: qrRes.sandboxMode,
      expiresAt: qrRes.expiresAt,
      metadata,
      createdAt: nowIso,
    };

    await Promise.all([
      db.set(`sportlab:payment:${payment.id}`, payment),
      db.set(`sportlab:payment:qr:${qrRes.qrId}`, payment.id),
      db.lpush(`sportlab:player:${player.id}:payments`, payment.id),
      db.lpush("sportlab:payments:all", payment.id),
    ]);

    return NextResponse.json({
      instantConfirmed: false,
      payment,
      qrString: qrRes.qrString,
      expiresAt: qrRes.expiresAt,
      sandboxMode: qrRes.sandboxMode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate QRIS" },
      { status: 500 }
    );
  }
}

