# SportLab

**Book. Play. Level Up.** (`Pesan. Main. Naik Level.`)

A full-stack multi-sport club platform for **Padel, Tennis, Basketball, and Football (Mini Soccer 7v7 & Futsal 5v5)** built for Jakarta Selatan, featuring live court reservations, atomic Upstash Redis slot holds, Xendit Direct QRIS payments in IDR, persistent bilingual `ID | EN` switching, a separated Player Portal, and a role-gated Club Admin & Front Desk console.

![Next.js 15](https://img.shields.io/badge/Next.js-15%20App%20Router-000000?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Upstash Redis](https://img.shields.io/badge/Upstash-Redis-00E9A3?style=flat-square&logo=redis&logoColor=0B0B0B)
![Xendit QRIS](https://img.shields.io/badge/Xendit-Direct%20QRIS%20(IDR)-ED187A?style=flat-square)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel)

---

## Key Features

### Public Multi-Sport Club Website
- **15-Band Nocturnal Homepage (`/`):** Announcement bar, plum-glow hero with **connection-aware adaptive media** (plays looping muted sport videos on fast connections and falls back seamlessly to crisp still images on slow/data-saver networks), Quick Booking Widget, live open slots auto-refreshing every 30s, Court Specs, Pricing Snapshot, Quick Start Guides, Player Level System (`1.0` to `7.0`), interactive **Find Your Court & Coach Matcher**, Open Play preview, Facilities, Corporate Inquiry modal, Reviews, and 12 bilingual FAQs.
- **Dedicated Showcase & Legal Pages:** `/sports/[sport]` (`padel`, `tennis`, `basketball`, `football`), `/coaches`, `/open-play`, `/facilities`, `/privacy` (UU PDP aligned), and `/terms`.

### 3-Step Booking & Direct QRIS Checkout Funnel
1. **Transparent IDR Pricing (`/pricing`):** Off Peak, Peak, Weekend & Indonesian Public Holiday rates, Weekday Early Bird (`06:00 to 08:00`, 20% off), Split-the-Bill per-person estimates, Coaching programs, Memberships (`Free`, `Club`, `Elite`, `Corporate`), and Gear Rentals.
2. **Live Court Reservation (`/book`):** Desktop court-by-time grid (`06:00 to 24:00` WIB), mobile one-court-at-a-time slot picker with sticky summary bar, interactive SVG Club Court Map, Basketball B1 Full Court ↔ Half Court A/B mutual exclusion, coach availability pairing, gear rental steppers, waitlist enrollment, and **atomic 10-minute Redis slot holds**.
3. **Direct QRIS Checkout (`/checkout`):** Live hold countdown, guest instant account registration, promo code validation, SportLab Wallet credit redemption, dynamic Xendit QRIS code with `Save QR to Gallery` PNG export, automatic Xendit Invoice fallback for orders above `Rp 10.000.000`, Sandbox Payment Simulator, post-payment Check In QR Pass, `.ics` calendar download, WhatsApp share, and printable IDR receipt (with 11% PPN line and optional company name).

### Separated Player Portal (`/player/*`)
Dedicated account workspace with a flush collapsible left sidebar on desktop (`244px` expanded ↔ `68px` icon rail with tooltips) and a sticky bottom navigation bar on mobile:
- `/player` — Dashboard (next booking QR pass, wallet balance, membership status, 6-week Recharts activity chart by sport, quick rebook)
- `/player/bookings` — Upcoming, Past, and Cancelled bookings with 24h / 6h cancellation wallet refund engine and reschedule modal
- `/player/payments` — Payment history and printable IDR receipts
- `/player/wallet` — SportLab Wallet balance, expiry warning alerts, and full transaction ledger
- `/player/coaching` — Upcoming/past coaching sessions, active session packs, and coach notes
- `/player/matches` — Sport levels (`1.0` to `7.0`), win/loss record, and match score logger
- `/player/membership` — Active benefits, total member savings, and QRIS renewal/upgrade
- `/player/profile` — Profile details, dominant hand, skill levels, language preference, and password change

### Separated Club Admin & Front Desk Console (`/admin/*`)
Real-time back office synced with the public site via Upstash Redis, featuring a flush collapsible desktop sidebar (`244px ↔ 68px`), mobile bottom navigation bar, and strict `admin` vs `staff` role enforcement:
- `/admin` — Revenue KPIs (IDR), court utilization, Recharts revenue by sport, day × hour utilization heatmap, and live activity feed
- `/admin/grid` — Live day schedule, Check In by Booking Code, Mark No Show, Extend 30 min (QRIS), Cancel & Refund to Wallet, and coach session notes
- `/admin/walk-in` — Front Desk walk-in & phone bookings with on-screen QRIS, Cash, or Complimentary options
- `/admin/blocks` — Maintenance, tournament, academy, private event, and **Outdoor Rained Out** blocks (auto-refunds affected bookings 100% to players' wallets)
- `/admin/pricing` — Live rate editor, Early Bird / band settings, holiday list, and promo code manager *(Admin only)*
- `/admin/coaches` — Coach roster and hourly rates
- `/admin/players` — Searchable player directory, membership management, and **manual wallet adjustments** with audit notes
- `/admin/payments` — Xendit QRIS ledger, status filters, `Sync from Xendit`, copyable webhook URL, daily settlement summary, and CSV export
- `/admin/open-play` — Open Play / Americano session manager and corporate inquiry tracker
- `/admin/cms` — Side-by-side EN & ID CMS editor, cancellation/hold settings, and 1-click Demo Data Seed Reset *(Admin only)*

### Bilingual `ID | EN` & 100% IDR Standard
- Full Bahasa Indonesia (`ID`) and English (`EN`) coverage synchronized across SSR cookies (`sportlab_lang`), `localStorage`, and `<html lang>` so language persists across every route and full reload.
- Every rate, fee, discount, receipt, and chart formats strictly in Indonesian Rupiah (`Rp` with dot thousand separators, integer math only).

---

## Architecture & Project Structure

```text
public/
  Homepage/              # 4 adaptive hero videos (.mp4) + 4 matching sport photos (.jpg)
  images/                # Club hero, lounge, coach academy, and locker recovery photos
src/
  app/
    page.tsx             # 15-band homepage (SSR)
    pricing/             # Stage 1: Rates, coaching, memberships, rentals
    book/                # Stage 2: Live availability grid, SVG map & slot holds
    checkout/            # Stage 3: Direct QRIS & Xendit Invoice checkout
    sports/[sport]/      # Dedicated sport detail pages
    coaches/             # Filterable coach directory
    open-play/           # Public Open Play & Americano sessions
    facilities/          # Club amenities & arena house rules
    privacy/             # Bilingual Kebijakan Privasi / Privacy Policy
    terms/               # Bilingual Syarat & Ketentuan / Terms & Conditions
    player/
      login/             # Player sign in, registration & 1-click demo access
      (portal)/          # Shared collapsible shell + 8 dedicated player routes
    admin/
      login/             # Staff sign in & 1-click demo access
      (console)/         # Shared collapsible shell + 10 dedicated admin routes
    api/                 # 50 REST route handlers (public, booking, Xendit, webhooks, player, admin, cron)
  components/            # Modular UI components grouped by feature domain
  lib/
    redis.ts             # Upstash Redis client + in-memory fallback + atomic Lua lock scripts
    pricing.ts           # Single source of truth pricing engine (per 30-min block math)
    availability.ts      # Live grid, half/full court coupling, coach availability, waitlist
    xendit.ts            # Xendit QR Codes (2022-07-31), status fallback, simulate, Invoice, webhook auth
    payments.ts          # Idempotent confirmation, wallet ledger, refunds & activity logging
    auth.ts              # scrypt password hashing, HTTP-only Redis sessions, role guards
    seed.ts              # Auto-seeder for courts, coaches, pricing, holidays, demo accounts & 14-day schedule
    i18n/                # LanguageProvider + EN & ID dictionaries
```

### Redis Concurrency & Key Highlights
- **Atomic Multi-Block Holds:** `POST /api/holds` runs a Redis Lua script checking and locking all 30-minute slot keys (`sportlab:slot:<courtId>:<date>:<HHmm>`), linked Basketball Full/Half court keys, and coach keys (`sportlab:coachslot:<coachId>:<date>:<HHmm>`) all-or-nothing with a 10-minute TTL.
- **Idempotent Payment Confirmation:** Uses `SET NX` on `sportlab:payment:<id>:confirmed` so concurrent Xendit webhooks, polling checks, and sandbox simulations confirm each booking exactly once. Late payments after hold expiration automatically credit the player's wallet.

---

## Local Setup & Scripts

### Prerequisites
- **Node.js 20+** and **npm**

### Quick Start
```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Zero-config local preview:** When no environment variables are set, SportLab automatically runs with an **in-memory Redis fallback** (auto-seeded on first request) and **Xendit Sandbox Mode** (with an on-screen `Simulate QRIS Payment` button).

### Available Scripts
```bash
npm run dev          # Start Next.js development server
npm run build        # Create optimized production build
npm run start        # Run production server locally
npm run typecheck    # Strict TypeScript check (tsc --noEmit)
npm run lint         # Run ESLint across src/
npm run test:pricing # Run pricing engine unit tests (9 test cases)
```

---

## Environment Variables & Vercel Deployment

Copy `.env.example` to `.env.local` for local production testing, or configure these in your **Vercel Project Settings > Environment Variables**:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `UPSTASH_REDIS_REST_URL` | Production | Upstash Redis REST endpoint (also accepts Vercel Marketplace `KV_REST_API_URL`) |
| `UPSTASH_REDIS_REST_TOKEN` | Production | Upstash Redis REST token (also accepts Vercel Marketplace `KV_REST_API_TOKEN`) |
| `XENDIT_SECRET_KEY` | Optional | Xendit Secret API key (`xnd_development_...` for Test Mode, `xnd_production_...` for Live Mode). Omit for Sandbox Fallback Mode |
| `XENDIT_WEBHOOK_TOKEN` | Production | Callback Verification Token from Xendit Dashboard to authenticate `/api/webhooks/xendit` |
| `APP_BASE_URL` | Optional | Canonical app URL (e.g. `https://sportlab.yourdomain.com`). Auto-detected from `VERCEL_URL` / headers if omitted |
| `CRON_SECRET` | Optional | Bearer secret protecting `/api/cron/maintenance` |

### Deploying to Vercel
1. Push the repository to GitHub and import it into **Vercel** (Next.js framework is detected automatically).
2. Attach **Upstash Redis** via **Vercel Storage > Marketplace > Upstash Redis** to automatically populate the Redis environment variables.
3. Add your Xendit variables when ready to move beyond Sandbox Mode.
4. **Cron Note:** Vercel Hobby only allows daily crons, so `/api/cron/maintenance` is triggered every 15 minutes via the included GitHub Actions workflow (`.github/workflows/cron-maintenance.yml`) instead of `vercel.json`. After deploying, add `APP_URL` and `CRON_SECRET` in your GitHub repo's **Settings > Secrets and variables > Actions** (and set the same `CRON_SECRET` in Vercel). You can also use a free external scheduler like `cron-job.org` to call `GET https://<your-domain>/api/cron/maintenance` with `Authorization: Bearer <CRON_SECRET>`.

### Xendit QRIS Dashboard Setup
1. Sign in to the **Xendit Dashboard** and enable **QRIS** (and **Invoices** for orders exceeding `Rp 10.000.000`).
2. Create a Secret API Key and set it as `XENDIT_SECRET_KEY`.
3. Under **Settings > Callbacks > QR code paid & refunded** (and **Invoices paid**), set the Callback URL to:
   ```text
   https://<your-domain>/api/webhooks/xendit
   ```
4. Copy the **Callback Verification Token** and save it as `XENDIT_WEBHOOK_TOKEN`.

---

## Demo Accounts & Promo Codes

All demo accounts are auto-seeded and also available via **1-click demo login buttons** on `/player/login` and `/admin/login`.

| Role | Name | Email | Password | Highlights |
| :--- | :--- | :--- | :--- | :--- |
| **Elite Player** | Rizky Ananda | `player@sportlab.id` | `sportlab2026` | Elite Member, `Rp 350.000` wallet, 3 upcoming bookings, 10 past matches |
| **Free Player** | Dinda Maharani | `dinda@sportlab.id` | `sportlab2026` | Free tier, `Rp 175.000` wallet (`Rp 100.000` expiring in 4 days), coaching pack |
| **Club GM (Admin)** | Bima Santoso | `admin@sportlab.id` | `admin2026` | Full access to all 10 Admin modules including Pricing, CMS & Seed Reset |
| **Front Desk (Staff)** | Putri Lestari | `desk@sportlab.id` | `desk2026` | Access to Front Desk, Live Grid, Check In, Walk In & Blocks (Pricing/CMS restricted) |

### Seeded Promo Codes
- `PLAYNOW10` — 10% off court fee across all sports
- `MORNING50` — `Rp 50.000` off weekday Off Peak bookings above `Rp 300.000`
- `FIRSTSERVE` — 20% off first court booking for newly registered accounts
