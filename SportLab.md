# SportLab: Complete Full Stack Padel, Tennis, Basketball & Football Club Website, Live Court Reservation & QRIS Payment Build Prompt

> **How to use this prompt:** Copy and paste this entire document into a new Google Antigravity AI chat to build **SportLab** from scratch using **Next.js (App Router, latest stable 15+)**, **Vercel**, **Upstash Redis**, and **Xendit Direct QRIS (IDR)**. Every visual token, club content section, bilingual `ID | EN` translation rule, mobile viewport safeguard, pricing engine rule, API route, Redis data model, and end to end booking flow is specified below. Build everything; do not leave placeholder pages, lorem ipsum, or "coming soon" sections.

## 1. Project Overview, Club Identity & Business Goal

Build a complete, production grade full stack website, live court reservation engine, Direct QRIS payment checkout, player account portal, and Club Admin & Front Desk console named **SportLab** for a premium **multi sport club** in Indonesia (flagship Jakarta Selatan) offering **Padel, Tennis, Basketball, and Football (Mini Soccer 7v7 & Futsal 5v5)**.

### Brand Positioning & Club Identity
* **Brand Name:** **SportLab**
* **Tagline (EN):** `Book. Play. Level Up.` *(sub label: `Padel · Tennis · Basketball · Football`)*
* **Tagline (ID):** `Pesan. Main. Naik Level.` *(sub label: `Padel · Tenis · Basket · Sepak Bola`)*
* **Audience:** Urban professionals, weekend squads, office communities, students, families with junior players, competitive league players, and corporate teams who want premium courts, certified coaches, and a booking experience that takes under 60 seconds from choosing a slot to paying with QRIS.
* **Currency Standard:** **100% Indonesian Rupiah (`IDR` / `Rp`)** across the entire application, including court rates, coach fees, rental add ons, promo discounts, Xendit QRIS amounts (`currency: "IDR"`), receipts, wallet credits, and Admin revenue dashboards. Format every amount with Indonesian dot thousand separators (for example: `Rp 350.000`, `Rp 1.200.000`, `Rp 12.500.000`). Never show `$` or decimals.
* **Language Standard (Persistent Global `ID | EN` Toggle):** Support complete **Bahasa Indonesia (`ID`)** and **English (`EN`)** switching across **every single page** (Public Website, Pricing, Booking, Checkout, Player Portal, and Admin Console). The selected language MUST persist across all route navigations and full page reloads.
* **Strict UI Copywriting & Punctuation Rule:** **NEVER use em dashes, en dashes, or unnecessary `-` symbols anywhere in rendered website copy, headings, labels, buttons, tooltips, or notifications (in both EN and ID).** Use periods, commas, colons, slashes (`/`), pipes (`|`), middots (`·`), or the word `to` instead (for example: `06:00 to 24:00`, `Mini Soccer 7v7`, `Off Peak`, `Check In`, `Open Play`, `Walk In`, `Top Up`, `Add On`).

### Mandatory End to End Club Funnel (All 4 Stages Connected Live)
Every stage must be genuinely interactive, state connected, bilingual (`ID | EN`), and persisted in **Upstash Redis** (never static marketing mockups):

```text
Stage 1: Court & Coach Pricing (/ and /pricing)
   ↓  (Selected sport, court type, duration, coach package or membership carried forward in IDR)
Stage 2: Live Court Reservation (/book)
   ↓  (Live hour by hour court availability grid per sport, visual club court map,
       optional coach + gear rental pairing, atomic 10 minute Redis slot hold)
Stage 3: Direct QRIS Payment (/checkout)
   ↓  (Itemized IDR summary, promo code, wallet credit, on screen Xendit dynamic QRIS code
       with live countdown, webhook + polling confirmation, Sandbox simulator fallback,
       instant receipt and check in QR pass)
Stage 4: Player Account & Booking History (/player/login and /player)
   ↕  (Upcoming bookings with check in QR pass, reschedule and cancellation engine,
       full booking + payment history, coach sessions, wallet credits, levels, receipts)
Back Office Operations: Club Admin & Front Desk Console (/admin/login and /admin)
       (2 way real time sync via Upstash Redis: live court grid, check in by booking code,
        walk in bookings, maintenance blocks, pricing rules, coaches, QRIS ledger, bilingual CMS)
```

## 2. Visual Branding & Design System (Inspired by `https://courtside.id/`)

Replicate the bold, nocturnal, high energy sports app DNA of **Courtside** (Indonesia's largest padel ecosystem): near black canvas, glowing magenta plum hero gradient, electric hot pink primary actions, acid lime highlights, fully rounded pills, `16px` rounded cards, and clean geometric typography. **Take inspiration only; never copy the Courtside logo, name, or copy.**

### Brand Vibe & Non Negotiable Aesthetic Rules
* **Vibe:** **Night Match Energy / Premium Dark Sports App** (floodlit courts at night, neon accents, confident and modern).
* **Dark First Canvas:** The entire public site, booking, checkout, player portal, and admin console run on the near black canvas (`#0B0B0B`) with `#141414` card surfaces. **Do NOT build a white SaaS template or a generic light gym theme.**
* **Signature Hero Glow:** Top of every main page uses the Courtside style vertical glow `linear-gradient(180deg, #9C1B6D 0%, #0B0B0B 280px)` fading into the black canvas, optionally layered with soft radial magenta blobs (`rgba(237, 24, 122, 0.25)`) at low opacity.
* **Geometry:** Buttons, chips, filter tabs, sport tags and the language toggle use full pills (`rounded-full`). Cards and court tiles use `rounded-2xl` (`16px`). Large feature panels, the hero flow dock and modals use `rounded-3xl` (`24px`).
* **Depth Through Tone, Not Shadows:** Separate layers by surface tone (`#0B0B0B` → `#141414` → `#1B1B1B` → `#272727`) and hairline borders (`rgba(255, 255, 255, 0.08)`). Use glow (`box-shadow: 0 0 0 1px rgba(237,24,122,0.4), 0 8px 32px rgba(237,24,122,0.25)`) only on the primary CTA hover, selected slots, and the active QRIS card.
* **Horizontal Snap Carousels with Edge Fade:** Featured courts, coaches, and reviews use `snap-x` carousels with the Courtside style edge mask `mask-image: linear-gradient(to right, transparent, #000 35%)` on desktop.

### Exact Color Palette (Design Tokens)
Define these exact tokens as CSS variables in `app/globals.css` and in the Tailwind theme:

| Role | Hex / CSS Value | Usage |
| :--- | :--- | :--- |
| **Canvas (Deep Black)** | `#0B0B0B` | Main page background everywhere |
| **Surface (Card Black)** | `#141414` | Cards, court tiles, pricing cards, sticky header (with `backdrop-blur` at 85% opacity) |
| **Surface Raised** | `#1B1B1B` / `#121010` | Inputs, nested panels, table rows, modal bodies |
| **Borders & Dividers** | `#272727`, `#3A3A3A`, `rgba(255,255,255,0.08)` | Card edges, grid lines in the availability grid, footer rules |
| **Primary Brand (Electric Magenta)** | `#ED187A` (hover `#E91E8C`) | Primary CTA pills, selected slots, active tabs, focus rings, links, Padel sport accent |
| **Plum Gradient Family** | `#9C1B6D`, `#4F1031`, `#3D0C24`, `#3A1A2B`, `#1F0814` | Hero glow, featured card backgrounds, membership highlight card, QRIS panel frame |
| **Acid Lime Highlight** | `#DEE355` | Stat numbers, "Most Popular" badges, live availability dots, Tennis sport accent, secondary CTA on dark plum |
| **Energy Orange** | `#FD8122` | Peak hour badges, "Few slots left", Basketball sport accent |
| **Pitch Green** | `#22C55E` (soft `#86EFAC`) | Available status, paid status, success toasts, Football sport accent |
| **Info Cyan** | `#0EABC6` | Info notices, weather updates for outdoor courts |
| **Text Primary** | `#FFFFFF` | Headings and body on dark |
| **Text Secondary / Muted** | `#E5E7EB` / `#9CA3AF` / `#4B5563` | Sub labels, metadata, disabled text |
| **Danger** | `#EF4444` (soft `#FCA5A5`) | Booked / unavailable slots, failed or expired payments, late cancel warnings |
| **WhatsApp Concierge FAB** | `#25D366` | Floating bottom right WhatsApp pill |

**Sport Color Coding (used consistently in tags, grid headers, charts, and court map):**
`Padel = #ED187A` · `Tennis = #DEE355` · `Basketball = #FD8122` · `Football = #22C55E`.

### Typography System
Courtside pairs **Sora** (body) with the licensed display face **Menda** (headings). Use:

| Element | Font Family | Desktop | Mobile | Weight |
| :--- | :--- | :--- | :--- | :--- |
| **Display / Hero `H1`** | `Unbounded` (Google substitute for Menda; if licensed Menda files are provided, load them from `public/fonts` via `next/font/local`) | `48px` to `64px` | `32px` to `38px` | `700` to `900` |
| **Section `H2`** | `Unbounded` | `32px` to `40px` | `24px` to `28px` | `700` |
| **Card `H3`** | `Sora` | `18px` to `22px` | `16px` to `18px` | `700` |
| **Body & Nav** | `Sora` | `15px` to `16px` | `14px` to `15px` | `400` / `600` |
| **Buttons, Badges, Prices, Times** | `Sora` (`font-variant-numeric: tabular-nums` for prices and times) | `13px` to `15px` | `13px` to `14px` | `600` to `800` |

Load both via `next/font/google` with `display: swap`.

### Signature UI Component Grammar
* **Brand Mark:** Geometric monogram (a rounded square with a court line "S" cut through it) in `#ED187A` + `SportLab` wordmark in `Unbounded` 800 white. Provide an inline SVG component.
* **Navigation Links:** White `14px` text with Courtside style `border-bottom: 2px solid transparent`, hover `rgba(255,255,255,0.4)`, active `#ED187A`.
* **5 Pill Button Variants (min tap height `44px`, `rounded-full`):**
  1. *Primary:* `#ED187A` fill, white text, hover `#E91E8C` + magenta glow.
  2. *Lime Highlight:* `#DEE355` fill, `#0B0B0B` text (used for "Book Now" on plum panels and "Most Popular").
  3. *Outline Light:* transparent, `1px solid rgba(255,255,255,0.4)`, white text, hover fills `#FFFFFF` with `#0B0B0B` text.
  4. *Ghost Dark:* `#1B1B1B` fill, `#E5E7EB` text, hover `#272727`.
  5. *Selected / Active:* `#FFFFFF` fill with `#0B0B0B` text (active date pill, active sport tab).
* **Stat Strip:** Big `Unbounded` lime numbers with small muted labels (Courtside style "300.000+ Padel Players").
* **Court Tile:** `#141414` `rounded-2xl` card with photo top, sport color tag pill, court name, surface spec, indoor/outdoor icon, "from Rp X / hour", live "Next free: 19:00" lime dot.

### Bespoke Local Club Photography (Generate inside `public/images/`, Zero Broken URLs)
Generate 8 cohesive, cinematic, night floodlit editorial photographs (no text, no logos, no watermarks; magenta and lime color accents in lighting; Indonesian players):
1. `hero-padel-night.jpg` (16:9): Panoramic glass padel court at night under bright LED floodlights, blue turf, players mid rally, magenta ambient light on the steel frame.
2. `sport-padel.jpg` (4:3): Close action shot of a padel smash against the glass wall.
3. `sport-tennis.jpg` (4:3): Floodlit championship hard court tennis, player serving, crisp court lines.
4. `sport-basketball.jpg` (4:3): Indoor FIBA standard maple wood basketball court with glass backboards and dramatic arena lighting.
5. `sport-football.jpg` (4:3): Mini soccer 7v7 synthetic turf pitch at night with nets and floodlights, players in bibs.
6. `club-lounge.jpg` (16:9): Premium club lounge and café overlooking courts, specialty coffee bar, pro shop racket wall.
7. `coach-academy.jpg` (4:3): Certified coach giving a padel lesson to two players, focused and friendly.
8. `locker-recovery.jpg` (4:3): Luxury dark locker room with rainfall showers, towels, ice bath recovery corner.

### Strict Mobile Viewport & Zero Clipping Standard (`320px` to `430px`)
* **Zero Horizontal Overflow:** `overflow-x: clip` on `html` and `body`, `min-w-0` on flex/grid children, no fixed widths wider than `100%`.
* **Mobile Header (`64px`):** Only 3 elements: compact logo, compact `ID | EN` pill toggle, hamburger opening a full height `#141414` drawer with all links, `Player Login`, and a full width magenta `Book a Court` pill.
* **Touch & Forms:** All interactive elements at least `44px` tall; all inputs `font-size: 16px` on mobile to prevent iOS zoom.
* **Availability Grid on Mobile:** Never squeeze a wide desktop time grid. Below `768px`, switch to **one court at a time**: a horizontal snap court selector (`Padel 1`, `Padel 2`, ...) above a vertical list of time slot chips in a 3 column grid (`06:00`, `07:00`, ...), each at least `48px` tall, with a sticky safe area bottom summary bar (`padding-bottom: max(16px, env(safe-area-inset-bottom))`).
* **QRIS on Mobile:** The QR code renders at `min(78vw, 300px)` with a white quiet zone, plus a **`Save QR to Gallery`** button (downloads PNG) and a hint explaining how to pay from the same phone (screenshot then open in e wallet / m banking "Scan from gallery").
* **Tables & Modals:** In `/player` and `/admin`, convert wide tables into stacked cards on `< 768px`. Every modal/drawer uses `max-h-[90dvh] overflow-y-auto` and `w-[calc(100vw-24px)] max-w-lg`.
* **Portal & Admin Navigation:** Sticky bottom tab bar or slide over drawer on mobile.

## 3. Comprehensive Multi Sport Club Website Content & Section Map

The public website must be genuinely informative: explain **what** each sport offers, **which court** to pick, **how much** it costs and **why**, what beginners should expect, and why SportLab is worth coming back to every week.

### Global Sticky Header (`#141414` at 85% with `backdrop-blur`, `72px` desktop / `64px` mobile)
* **Left:** SportLab mark + wordmark → `/`.
* **Center (Desktop):** `Sports` (dropdown: Padel, Tennis, Basketball, Football), `Pricing`, `Book a Court`, `Coaches & Academy`, `Open Play`, `Facilities`, `FAQ`.
* **Right:** `ID | EN` pill toggle + Outline pill (`Player Login` / `Masuk Pemain` → `/player/login`) + Primary pill (`Book a Court` / `Pesan Lapangan` → `/book`). When logged in, show avatar + live **Wallet pill** (for example `Rp 150.000 · Wallet`) → `/player`.

### Homepage (`/`): 15 Bands
1. **Top Announcement Bar** (`#ED187A` bg, white text, CMS editable). EN: `Weekday Morning Deal: Padel from Rp 250.000 / hour before 10:00 · Book Now →`. ID: `Promo Pagi Hari Kerja: Padel mulai Rp 250.000 / jam sebelum 10:00 · Pesan Sekarang →`.
2. **Hero with Plum Glow + `hero-padel-night.jpg`:**
   * Eyebrow pill: `JAKARTA'S PREMIUM MULTI SPORT CLUB`.
   * `H1`: *"Your Court. Your Game. Booked in 60 Seconds."* (natural Indonesian counterpart).
   * Subcopy: 6 padel courts, 3 tennis courts, FIBA basketball and FIFA Quality mini soccer & futsal under one roof, with live availability and instant QRIS payment.
   * **Quick Booking Widget** (`#141414` `rounded-3xl`): Sport select (4 sport chips with color dots) + Date + Time + Duration + `Check Availability` → `/book?sport=&date=&time=&duration=`.
   * **Stat Strip:** `15 Courts` · `4 Sports` · `06:00 to 24:00 Daily` · `12+ Certified Coaches`.
   * **4 Stage Flow Dock** (clickable, 2x2 on mobile): `1. Court & Coach Pricing` (`/pricing`) → `2. Live Reservation` (`/book`) → `3. Pay with QRIS` (`/checkout`) → `4. My Bookings` (`/player/login`).
3. **Choose Your Sport (4 large sport cards):** Each with photo, sport color tag, number of courts, "from Rp X / hour", 3 key highlights, `Explore Padel →` (`/sports/padel`) and `Book →` (`/book?sport=padel`).
4. **Live Open Slots Today** (pulled from `GET /api/availability/summary`): Per sport, show the next 3 free slots today as tappable lime chips (`19:00 · Padel 3`) that deep link into `/book` with the slot preselected. Auto refresh every 30 seconds.
5. **Court Architecture & Pro Specs** (spec cards with icons):
   * *Padel:* 4 Indoor Panoramic courts (`10m x 20m`, 12mm tempered panoramic glass, WPT grade texturized monofilament turf with silica sand, 500 lux anti glare LED) + 2 Semi Outdoor covered courts.
   * *Tennis:* 2 Outdoor floodlit Championship Hard Courts (ITF classified cushioned acrylic) + 1 Covered All Weather Court.
   * *Basketball:* 1 Indoor FIBA standard maple hardwood full court (bookable as Full Court or Half Court A / B, glass backboards, electronic scoreboard & shot clock) + 1 Outdoor 3x3 court.
   * *Football:* 1 Mini Soccer 7v7 pitch (`55m x 35m`, FIFA Quality Pro synthetic turf, shock pad, LED floodlights) + 2 Indoor Futsal courts (`40m x 20m`, vinyl sport flooring, FIFA futsal goals).
6. **Stage 1 Preview: Court Pricing Snapshot** with tabs per sport and a `See Full Pricing →` CTA (`/pricing`). Clearly explains **Off Peak / Peak / Weekend & Holiday** time bands.
7. **New to the Game? Quick Start Guides** (tabs per sport, accordion content):
   * *Padel:* Doubles only (4 players), underhand serve below waist, ball may bounce off glass walls after hitting the ground, scoring like tennis (golden point optional), bring non marking shoes; rackets for rent.
   * *Tennis:* Singles or doubles, scoring 15/30/40/game, tie break at 6 to 6, court etiquette (wait for point to end before crossing behind a court).
   * *Basketball:* Full court 5v5 vs Half court 3v3, 3x3 FIBA quick rules (21 points or 10 minutes), indoor shoes required on hardwood.
   * *Football:* Mini Soccer 7v7 (14 players, rolling subs, 2 x 25 minutes typical) vs Futsal 5v5 (low bounce ball, no slide tackles, kick ins), turf shoes (TF) only, no metal studs.
8. **Coaches & Academy Preview:** 4 coach cards (carousel), level system explainer, `Book a Coach →` (`/book?coach=1`).
9. **SportLab Player Level System (1.0 to 7.0):** Visual scale per sport (1.0 Beginner, 2.5 Improver, 3.5 Intermediate, 4.5 Advanced, 5.5 Competitive, 7.0 Pro) with a short description per band; levels are shown on player profiles and used for Open Play matching.
10. **Interactive "Find Your Court & Coach" Matcher** (`#141414` card, 3 questions):
    * Q1 Sport (4 options) · Q2 Group size (`Solo`, `2`, `4`, `6 to 10`, `10+`) · Q3 Goal (`Learn the basics`, `Improve technique`, `Casual game with friends`, `Competitive match`, `Team / office event`).
    * Output: recommended court type, duration, coach package or Open Play session, estimated IDR price (computed by the shared pricing engine), and CTA carrying selections to `/book`.
11. **Open Play, Americano & Leagues:** Explain Open Play (join a public match alone, matched by level, pay per person), Padel Americano & Mexicano social mixers, Tennis ladder, 3x3 Basketball Friday Night Run, and Futsal Weekend League. Show the next 4 upcoming Open Play sessions live with `Join · Rp 125.000 / player` (`/open-play`).
12. **Premium Club Facilities** (photo grid using `club-lounge.jpg` and `locker-recovery.jpg`): Pro Shop (racket demo, restringing in 24 hours, grips, balls), Courtside Café & Recovery Bar (specialty coffee, electrolytes, protein smoothies), Luxury Lockers with rainfall showers & towels, Ice Bath & Stretching Zone, Viewing Deck, Kids Corner, Prayer Room (Musholla), free Wi Fi, 150 car & motorcycle parking, EV charging.
13. **Corporate, Tournament & Private Events:** Court buyouts, company sports days, birthday packages, tournament hosting with referee and live scoring. Inquiry modal persisted to Redis (`POST /api/inquiries`) + WhatsApp option.
14. **Player Reviews Carousel:** 6 bilingual reviews (mentions of quick QRIS payment, glass court quality, coach Arga's clinic, mini soccer turf, night lighting).
15. **FAQ Accordion + Location & Footer:**
    * 12 bilingual FAQs: how to book, QRIS payment apps supported (GoPay, OVO, DANA, ShopeePay, LinkAja, all m banking), what happens if QR expires, cancellation & reschedule policy, rain policy for outdoor courts, rentals, minimum players, shoes rules, coach booking, membership benefits, parking, invoice for company reimbursement.
    * Footer (`#0B0B0B` with `#272727` top rule): address (*SportLab Arena, Jl. Wijaya I, Kebayoran Baru, Jakarta Selatan*), hours (`06:00 to 24:00 daily`), contact, Instagram, quick links (including `/player/login` and `/admin/login`), language toggle reminder, copyright, floating WhatsApp pill.

### Dedicated Pages
* **`/sports/[sport]`** (padel, tennis, basketball, football): hero with sport photo and color, court list with specs, full rate table, coach list for that sport, quick start guide, sport specific FAQ, live open slots, `Book [Sport] →`.
* **`/pricing`** (Stage 1, see Section 4).
* **`/coaches`**: All coaches filterable by sport, bios, certifications, languages, rate, rating, `See Availability →` (`/book?coach=<id>`).
* **`/open-play`**: List of upcoming Open Play / Americano / league sessions with level range, spots left (`5 / 8`), price per player, `Join` → checkout via QRIS.
* **`/facilities`**: Facility details and house rules.

## 4. Interactive 4 Stage Funnel, Player Portal & Club Admin Specifications

All funnel routes (`/pricing`, `/book`, `/checkout`, `/player`) display a top **4 Step Progress Bar** (`1. Pricing` → `2. Reserve` → `3. Pay QRIS` → `4. My Bookings`), compact numbered pills on mobile, translated live.

### Stage 1: Court & Coach Pricing (`/pricing`)
Sport tabs: **`Padel`** | **`Tennis`** | **`Basketball`** | **`Football`** | **`Coaching`** | **`Memberships`** | **`Rentals`**. All prices come from the Redis `pricing` config (editable in Admin) and are computed by one shared pricing engine (`lib/pricing.ts`) used by the UI, the booking API, and the checkout API so totals always match.

**Time Bands:** `Off Peak` = Mon to Fri `06:00 to 16:00` · `Peak` = Mon to Fri `16:00 to 24:00` · `Weekend & Holiday` = Sat, Sun & Indonesian public holidays `06:00 to 24:00` (seed a 2026/2027 Indonesian public holiday list). A booking that spans two bands is priced per 30 minute block.

**Court Rates (per hour):**

| Sport | Court Type | Off Peak | Peak | Weekend & Holiday | Durations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Padel** | Indoor Panoramic (P1 to P4) | `Rp 350.000` | `Rp 500.000` | `Rp 550.000` | 60 / 90 / 120 min |
| **Padel** | Semi Outdoor Covered (P5 to P6) | `Rp 300.000` | `Rp 425.000` | `Rp 475.000` | 60 / 90 / 120 min |
| **Tennis** | Outdoor Championship Hard Court (T1 to T2) | `Rp 200.000` | `Rp 300.000` | `Rp 325.000` | 60 / 120 min |
| **Tennis** | Covered All Weather Court (T3) | `Rp 275.000` | `Rp 375.000` | `Rp 400.000` | 60 / 120 min |
| **Basketball** | Indoor FIBA Full Court (B1) | `Rp 600.000` | `Rp 850.000` | `Rp 900.000` | 60 / 120 min |
| **Basketball** | Indoor Half Court A or B (B1 split) | `Rp 325.000` | `Rp 450.000` | `Rp 475.000` | 60 / 120 min |
| **Basketball** | Outdoor 3x3 Court (B2) | `Rp 175.000` | `Rp 250.000` | `Rp 275.000` | 60 / 120 min |
| **Football** | Mini Soccer 7v7 (F1) | `Rp 1.200.000` | `Rp 1.800.000` | `Rp 2.000.000` | 60 / 90 / 120 min |
| **Football** | Indoor Futsal (F2 to F3) | `Rp 300.000` | `Rp 450.000` | `Rp 500.000` | 60 / 120 min |

Show a helpful **"Split the Bill" per person estimate** under each rate (Padel ÷ 4, Tennis ÷ 2 or 4, Basketball Full ÷ 10, Mini Soccer ÷ 14, Futsal ÷ 10). Show an **Early Bird badge** for `06:00 to 08:00` weekday slots (`20% off`).

**Coaching (coach fee, court fee added separately unless stated):**

| Program | Format | Price |
| :--- | :--- | :--- |
| Padel Private 1:1 | 60 min, Certified Coach | `Rp 450.000` |
| Padel Private 1:1 | 60 min, Head Coach | `Rp 650.000` |
| Padel Duo Lesson | 60 min, 2 players | `Rp 600.000` |
| Padel Group Clinic | 90 min, 4 players, **court included** | `Rp 200.000 / player` |
| Tennis Private 1:1 | 60 min | `Rp 400.000` |
| Tennis Junior Academy | 8 sessions / month, ages 6 to 15, court included | `Rp 1.600.000 / month` |
| Basketball Skills Training | 60 min, 1 to 3 players | `Rp 350.000` |
| Football / Futsal Team Training | 90 min, up to 14 players, court included | `Rp 1.500.000` |
| Goalkeeper Specialist Session | 60 min | `Rp 300.000` |
| 5 Session Private Pack (any sport) | Valid 60 days, 10% off | `5x rate less 10%` |

**Memberships (monthly, recurring via renewal reminder + QRIS):**

| Tier | Price | Benefits |
| :--- | :--- | :--- |
| **Player** (Free account) | `Rp 0` | 7 day booking window, booking history, wallet, Open Play access |
| **Club Member** *(Most Popular)* | `Rp 750.000 / month` | 10% off all court bookings, 14 day booking window, free racket rental, 1 free Open Play / month, member only events |
| **Elite Member** | `Rp 1.950.000 / month` | 20% off courts, 21 day booking window, 2 free Off Peak court hours / month (wallet credit), 15% off coaching, priority waitlist, free locker & towel, guest pass x2 |
| **Corporate Club** | `Rp 12.500.000 / month` | 40 court hours / month any sport, 30 day booking window, up to 50 employee accounts, monthly invoice, branded tournament day per quarter (paid via Xendit Invoice since it exceeds QRIS limit) |

**Rentals & Add Ons:** Padel racket `Rp 50.000` · Padel balls (new tube, buy) `Rp 120.000` · Tennis racket `Rp 50.000` · Tennis balls (tube of 4) `Rp 110.000` · Basketball `Rp 30.000` · Football / futsal ball `Rp 40.000` · Bib set (14 pcs) `Rp 50.000` · Referee (Mini Soccer, per hour) `Rp 250.000` · Match video recording (per hour, download link) `Rp 150.000` · Towel `Rp 25.000` · Locker day pass `Rp 20.000`.

Every pricing card has **dual action pills**: Primary `Book This Court →` (`/book?sport=<s>&courtType=<t>`) and secondary `Add a Coach` (`/book?sport=<s>&coach=1`). Membership cards: `Join with QRIS →` (`/checkout?plan=<slug>`).

### Stage 2: Live Court Reservation (`/book`)
* **Top Controls:** Sport tabs with color dots, 14 day date strip (window depends on membership tier; locked days show a lock icon with `Members book up to 21 days ahead`), duration selector, court type filter, `Indoor only` toggle, and `Add Coach` toggle.
* **Live Availability Grid (Desktop):** Columns = courts of the selected sport, rows = 30 minute time blocks `06:00 to 24:00`. Cell states:
  * Available: `#141414` with lime dot, hover `#272727`, shows price band color strip (Off Peak green, Peak orange, Weekend magenta).
  * Selected range: `#ED187A` fill with glow, white text.
  * Booked: `#1B1B1B` striped, `Booked`, disabled.
  * Held by someone else: `#3A1A2B` with timer icon `Held`.
  * Maintenance / Tournament block: `#272727` with label from admin.
  * Past: hidden or 30% opacity.
  * Polls `GET /api/availability?sport=&date=` every 15 seconds and also refetches on window focus so the grid stays live.
* **Visual Club Court Map:** A toggle `Grid | Map` shows an SVG top down map of the club (Padel P1 to P6, Tennis T1 to T3, Basketball B1 with Half A / Half B, B2, Mini Soccer F1, Futsal F2 to F3) colored by availability for the selected time. Clicking a court selects it.
* **Basketball Half Court Logic:** Booking `Full Court` blocks Half A and Half B; booking a half blocks Full Court for that time but leaves the other half available.
* **Coach Pairing:** When `Add Coach` is on, show coaches for that sport with their own availability for the selected time; selecting a coach requires that coach to be free (coach availability also locked atomically).
* **Rentals:** Quick add steppers for rental items relevant to the sport.
* **Sticky Booking Summary (right panel desktop / bottom bar mobile):** Sport, court, date, start to end time, duration, price breakdown per band, coach fee, rentals, member discount, total in IDR, and **`Reserve & Pay with QRIS →`**.
* **Slot Hold:** Clicking reserve calls `POST /api/holds` which atomically locks every 30 minute block for that court (and coach) using Redis `SET NX` with a **10 minute TTL** (Lua script so either all blocks lock or none). Returns `holdId` and routes to `/checkout?holdId=<id>`. If any block was taken, show a friendly toast `This slot was just taken. Here are the nearest free slots:` with 3 alternatives.
* **Guests can browse and hold**; account creation or login happens in checkout.

### Stage 3: Direct QRIS Payment (`/checkout`)
* **Hold Banner:** `Holding Padel 3 · Thu, 24 Dec · 19:00 to 20:30 · Expires in 09:42` live countdown. When it expires, release and offer `Find Another Slot`.
* **Layout (2 columns desktop, single column mobile with collapsible summary):**
  1. **Booking Review** (editable rentals, can remove coach).
  2. **Player Details:** If logged in, auto filled. If guest: Full Name, Email, WhatsApp (`+62`), Password (creates a real player account), Preferred Sport & Level. Toggle `I'm booking for a company (show company name on receipt)`.
  3. **Promo Code:** Live validation via `POST /api/promo/validate`. Seed: `PLAYNOW10` (10% off court fee), `MORNING50` (`Rp 50.000` off Off Peak bookings above `Rp 300.000`), `FIRSTSERVE` (20% off first booking, new accounts only).
  4. **Wallet Credit:** If the player has wallet credit, toggle `Use Rp 150.000 wallet credit`. If wallet fully covers the total, skip QRIS and confirm instantly.
  5. **Policy Consent:** checkbox for club rules (non marking shoes, cancellation policy, outdoor rain policy).
  6. **Pay with QRIS:** Button **`Generate QRIS · Rp 525.000`** calls `POST /api/payments/qris`:
     * Server recomputes the total from the hold using `lib/pricing.ts` (never trust client totals), creates a pending `payment` record, and creates a **Xendit dynamic QR code** (see Section 5).
     * Renders the returned `qr_string` as a QR image client side with the `qrcode` package inside a white card framed by a plum gradient border, with the QRIS and GPN marks area, merchant name `SportLab Arena`, amount, reference, and a countdown matching the QR expiry (aligned to the hold, max 10 minutes; extend the hold TTL to cover the QR lifetime).
     * Shows supported apps row: `GoPay · OVO · DANA · ShopeePay · LinkAja · BCA · Mandiri · BRI · BNI · and all QRIS apps`.
     * Status confirmation: the page polls `GET /api/payments/[id]/status` every 3 seconds; the server marks the payment `PAID` when the Xendit webhook arrives (and the status endpoint also queries Xendit directly as a fallback).
     * Buttons: `Save QR to Gallery`, `I Have Paid, Check Status`, `Regenerate QR` (if expired and hold still valid), `Cancel`.
     * **Sandbox Fallback Mode (no `XENDIT_SECRET_KEY`):** Generate a mock QR string, show a clearly labeled banner `Sandbox Mode · No real money` and a **`Simulate QRIS Payment`** button (`POST /api/payments/[id]/simulate`) that runs the exact same server side confirmation as the webhook. In Xendit test mode with real keys, the simulate button calls Xendit's QR payment simulation endpoint instead.
     * **QRIS Transaction Limit:** QRIS supports up to `Rp 10.000.000` per transaction. For totals above that (for example the Corporate Club), automatically switch to **Xendit Invoice** (hosted checkout with VA / cards) and explain why.
* **Post Payment Success State:** Confetti in sport color, **Booking Confirmed** card with booking code (for example `SL-PDL-7K2Q`), **Check In QR Pass** (QR encoding the booking code), court, time, coach, rentals, `.ics` download, `Share to WhatsApp` (prefilled message with court and time for friends), printable **IDR Receipt** (`INV-SL-2026-000123`, with company name if provided, PPN line shown as included), and **`Go to My Bookings →`** (already authenticated into `/player`).
* **Idempotency:** Payment confirmation must be idempotent (webhook + polling + simulate can all arrive). Use `SET NX` on `sportlab:payment:<id>:confirmed` so the booking is created exactly once. If a payment arrives after the hold expired and the slot was taken, auto credit the full amount to the player's wallet and notify the admin activity feed.

### Stage 4: Player Account & Booking History (`/player/login` & `/player`)
* **Login Page:** Dark card with `ID | EN` toggle, email + password, `Create Account` tab, and a visible **"Test Accounts (Demo Access)"** box with 1 click fill / instant login:
  * `player@sportlab.id` / `sportlab2026` (*Rizky Ananda · Elite Member · Padel 3.5*)
  * `dinda@sportlab.id` / `sportlab2026` (*Dinda Maharani · Free Player · Tennis 2.5 · wallet credit expiring in 4 days*)
  * Footer link: `Club Staff? Open Admin Login →` (`/admin/login`).
* **Player Portal Shell:** Top bar with logo, toggle, greeting, tier pill, `Book a Court` button, sign out. Sidebar on desktop, bottom tab bar on mobile.
  1. **Dashboard:** Next booking hero card (countdown, court, check in QR pass, directions), wallet balance, membership status with renewal date & `Renew with QRIS`, quick rebook of the last 3 bookings (`Book Again · Same court, same time next week`), and a **6 week activity chart** (`recharts`, stacked bars colored by sport) with hours played and current streak.
  2. **My Bookings:** Tabs `Upcoming`, `Past`, `Cancelled`. Each card: sport tag, court, date, time, duration, coach, rentals, amount paid, payment method (`QRIS · GoPay`), booking code, status pill (`Confirmed`, `Checked In`, `Completed`, `No Show`, `Cancelled`, `Rained Out`), and actions `Show QR Pass`, `Download .ics`, `Reschedule`, `Cancel`, `Invite Friends` (share link), `View Receipt`.
     * **Cancellation & Reschedule Engine (`DELETE /api/bookings/[id]`, `POST /api/bookings/[id]/reschedule`):**
       * `≥ 24 hours` before start: free cancel, **100% refunded to SportLab Wallet** (instant), or free reschedule to any available slot of equal or higher price (pay the difference by QRIS; lower price difference goes to wallet).
       * `6 to 24 hours`: 50% wallet credit; 1 reschedule allowed for Elite members.
       * `< 6 hours`: no refund (clear red warning dialog before confirming).
       * **Rain Policy (outdoor courts):** when Admin marks a slot `Rained Out`, affected bookings get 100% wallet credit automatically.
       * Every cancellation releases the slot back to the live grid immediately and notifies the waitlist.
  3. **Payment History:** All Xendit transactions with reference, date, channel, amount, status (`PAID`, `PENDING`, `EXPIRED`, `REFUNDED_TO_WALLET`), and printable receipt modal.
  4. **Wallet:** Balance, ledger (`+ refund`, `− used at checkout`, `+ admin bonus`, `+ membership free hours`), expiry dates (wallet credits expire after 90 days, amber badge within 7 days).
  5. **Coaching:** Upcoming and past coach sessions, remaining sessions in packs, coach notes after each session (written by coach in Admin).
  6. **Match Log & Levels:** Per sport level badge (1.0 to 7.0), optional score entry for completed bookings, win/loss stats, and Open Play history.
  7. **Membership:** Current tier, benefits used this month (free hours left, discount saved total in IDR), upgrade / renew with QRIS.
  8. **Profile:** Name, phone, preferred sports, preferred court, dominant hand, level self assessment, language preference, notification preference, change password.
* **Waitlist:** On booked slots, players can tap `Notify me if free`. When a slot frees up, the first person on the waitlist gets a 15 minute priority hold shown in their dashboard (and in the activity feed for admin to WhatsApp them).

### Back Office: Club Admin & Front Desk Console (`/admin/login` & `/admin`)
Synced live via Upstash Redis with every public page, availability grid, player account, and payment.

* **Admin Login:** Dark card with visible demo credentials and 1 click buttons:
  * `admin@sportlab.id` / `admin2026` (*Bima Santoso · Club General Manager · role `admin`, full access*)
  * `desk@sportlab.id` / `desk2026` (*Putri Lestari · Front Desk · role `staff`, limited to Front Desk, Bookings, Walk In*)
  * Secured with Redis TTL sessions and `requireAdmin` / `requireStaff` helpers on all `/api/admin/**` routes.
* **10 Admin Modules (all mobile responsive, zero clipping):**
  1. **Overview & Analytics:** KPIs from Redis: Today's Revenue (IDR), Month to Date Revenue, Court Utilization % (today and 7 day, per sport), Bookings Today, Active Members, Wallet Liability (total unused credit). Charts: revenue by sport (7 days), **utilization heatmap** (day × hour), top courts, peak vs off peak split. Live **Activity Feed** (new QRIS payments, bookings, cancellations, signups, late payments credited to wallet).
  2. **Live Court Grid & Front Desk:** Today's full club grid (all sports). Click a booking to see player, phone, payment status, rentals, notes. Actions: **`Check In`**, **`Mark No Show`**, **`Extend 30 min`** (if next block free, generates QRIS for the extra), **`Cancel & Refund to Wallet`**. **Check In by Booking Code:** input field (and optional camera scan using the browser `BarcodeDetector` API when supported) that finds the booking and checks it in.
  3. **Walk In & Phone Booking:** Create bookings for walk in customers; payment by on screen QRIS (shown on admin device to customer), `Cash` (records cash), or `Complimentary` (reason required).
  4. **Court Blocks & Maintenance:** Block a court or a range of courts for maintenance, tournaments, academy, or private events (recurring blocks supported). Mark outdoor courts `Rained Out` for a time range (auto credits affected bookings).
  5. **Pricing & Promo Rules:** Edit rates per court type per time band, time band hours, Early Bird discount, holiday list, membership discounts, and promo codes (type, value, min spend, valid dates, usage limit, new users only). Changes reflect instantly in `/pricing`, `/book`, and checkout.
  6. **Coaches & Academy:** Add/edit coaches (bilingual bios, sports, certifications, rates, weekly availability), view coach schedules, write session notes visible to players, manage Junior Academy rosters.
  7. **Players & Memberships:** Searchable player list (seeded + signups), player drawer with bookings, payments, wallet, levels; **manual wallet adjustment** (`POST /api/admin/players/[id]/wallet` with audit note shown in the player's ledger), change membership tier, reset password.
  8. **Payments Ledger (Xendit QRIS):** Xendit status card (`Live`, `Test Mode`, or `Sandbox Fallback`, never exposing secrets), copyable webhook URL (`/api/webhooks/xendit`), full list of payments (reference, QR id, player, amount, channel, status, created / paid time), **`Sync from Xendit`**, filter by status and date, **CSV export**, and daily settlement summary.
  9. **Open Play, Events & Inquiries:** Create Open Play / Americano sessions (sport, court, time, level range, max players, price per player), manage participants, and manage corporate/event inquiries with status (`New`, `Contacted`, `Won`, `Lost`).
  10. **Bilingual CMS & Settings:** Edit announcement bar, hero copy, sport descriptions, facilities, testimonials, FAQs (EN & ID side by side), club hours, cancellation windows (default `24h` / `6h`), hold TTL (default 10 min), WhatsApp number, and a 1 click **`Reset & Re Seed Demo Data`** (`POST /api/admin/seed-reset`, admin role only).

## 5. Full Stack Architecture, Upstash Redis, Xendit QRIS & Persistent i18n

### Production Stack (Vercel + Next.js + Upstash Redis + Xendit)
* **Framework:** **Next.js (latest stable, 15 or newer) App Router** + **TypeScript (strict)** + **Tailwind CSS** + `lucide-react` + `recharts` + `qrcode` + `zod` (validate every API input) + `date-fns` / `date-fns-tz` (all club times in `Asia/Jakarta`).
* **Deployment Target:** **Vercel**, 100% serverless safe. **ZERO local disk writes** (no `db.json`, no filesystem uploads).
* **Database:** **Upstash Redis** via `@upstash/redis` using `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (also accept Vercel Marketplace names `KV_REST_API_URL` / `KV_REST_API_TOKEN`). Include an **in memory fallback adapter** only when no env vars are present (local preview), clearly reported in `/api/health`.
* **Payments:** **Xendit** using `XENDIT_SECRET_KEY`, `XENDIT_WEBHOOK_TOKEN`, and `APP_BASE_URL` (derived from request headers or `VERCEL_URL` when omitted).
* **Optional Scheduled Jobs:** `vercel.json` cron hitting `/api/cron/maintenance` (protected by `CRON_SECRET`) every 15 minutes to expire stale payments, mark completed bookings, expire wallet credits, and send renewal reminders to the activity feed.

### Xendit Direct QRIS Integration (`lib/xendit.ts`)
Verify the current request/response shapes against the official Xendit QR Codes API docs before coding; the expected contract is:
* **Create Dynamic QR:** `POST https://api.xendit.co/qr_codes` with headers `Authorization: Basic base64(XENDIT_SECRET_KEY + ":")`, `api-version: 2022-07-31`, `Content-Type: application/json`, body `{ reference_id: "<paymentId>", type: "DYNAMIC", currency: "IDR", amount: <integer>, expires_at: "<ISO time>" }` (add `channel_code` only if the account requires it). Store the returned `id` (`qr_...`) and `qr_string`.
* **Webhook:** `POST /api/webhooks/xendit` verifies the `x-callback-token` header equals `XENDIT_WEBHOOK_TOKEN` (constant time compare), handles the `qr.payment` event (`data.qr_id`, `data.reference_id`, `data.status === "SUCCEEDED"`, `data.amount`, payment channel details), checks the amount matches, then runs the idempotent `confirmPayment()`. Always return `200` quickly. Also handle `invoice` callbacks for the Invoice fallback.
* **Status Fallback:** `GET https://api.xendit.co/qr_codes/{qr_id}/payments` (same headers) used by the status endpoint and Admin `Sync from Xendit`.
* **Test Mode Simulation:** `POST https://api.xendit.co/qr_codes/{qr_id}/payments/simulate` with `{ amount }` when using a test key.
* **Invoice Fallback (> Rp 10.000.000):** `POST https://api.xendit.co/v2/invoices` with `currency: "IDR"`, `success_redirect_url` and `failure_redirect_url` back to `/checkout?status=...&ref=...`.
* Never expose the secret key to the client; all Xendit calls happen in route handlers.

### Project Structure
```text
src/
  app/
    layout.tsx                    (Sora + Unbounded fonts, LanguageProvider with cookie initial lang, Header/Footer shell)
    globals.css                   (Courtside inspired dark tokens, sport colors, overflow-x: clip)
    page.tsx                      (15 band homepage)
    pricing/page.tsx              (Stage 1)
    book/page.tsx                 (Stage 2: live grid, court map, coach & rentals, hold)
    checkout/page.tsx             (Stage 3: QRIS checkout & success state)
    player/login/page.tsx         (Stage 4A: login, register, demo accounts)
    player/page.tsx               (Stage 4B: player portal)
    sports/[sport]/page.tsx
    coaches/page.tsx
    open-play/page.tsx
    facilities/page.tsx
    admin/login/page.tsx
    admin/page.tsx                (10 module console)
    api/
      health/route.ts
      public/site-config/route.ts
      pricing/route.ts
      pricing/quote/route.ts           (POST: returns server computed quote for any selection)
      availability/route.ts
      availability/summary/route.ts
      courts/route.ts
      coaches/route.ts
      holds/route.ts                   (POST create, DELETE release)
      promo/validate/route.ts
      payments/qris/route.ts
      payments/invoice/route.ts
      payments/[id]/status/route.ts
      payments/[id]/simulate/route.ts
      webhooks/xendit/route.ts
      bookings/route.ts
      bookings/[id]/route.ts
      bookings/[id]/reschedule/route.ts
      bookings/[id]/ics/route.ts
      waitlist/route.ts
      open-play/route.ts
      open-play/[id]/join/route.ts
      inquiries/route.ts
      auth/login/route.ts
      auth/register/route.ts
      auth/demo/route.ts
      auth/logout/route.ts
      auth/me/route.ts
      player/overview/route.ts
      player/profile/route.ts
      player/wallet/route.ts
      player/matches/route.ts
      admin/overview/route.ts
      admin/grid/route.ts
      admin/bookings/route.ts
      admin/bookings/[id]/route.ts
      admin/checkin/route.ts
      admin/blocks/route.ts
      admin/pricing/route.ts
      admin/promos/route.ts
      admin/coaches/route.ts
      admin/players/route.ts
      admin/players/[id]/wallet/route.ts
      admin/payments/route.ts
      admin/payments/[id]/sync/route.ts
      admin/open-play/route.ts
      admin/inquiries/route.ts
      admin/site-config/route.ts
      admin/seed-reset/route.ts
      cron/maintenance/route.ts
  components/
    layout/      (Navbar, LangToggle, MobileDrawer, Footer, WhatsAppFab, FunnelStepper, BrandMark)
    home/        (Hero, QuickBookingWidget, SportCards, LiveOpenSlots, CourtSpecs, PricingSnapshot, QuickStartGuides, LevelSystem, Matcher, OpenPlayPreview, Facilities, Corporate, Reviews, FAQ)
    pricing/     (SportRateTable, CoachingTable, MembershipCards, RentalsList, TimeBandLegend)
    booking/     (SportTabs, DateStrip, AvailabilityGrid, MobileSlotList, CourtMapSvg, CoachPicker, RentalStepper, BookingSummary)
    checkout/    (HoldBanner, PlayerDetailsForm, PromoInput, WalletToggle, QrisPanel, SandboxSimulator, SuccessPass, ReceiptModal)
    player/      (Dashboard, BookingsList, PaymentHistory, WalletLedger, CoachingList, MatchLog, MembershipPanel, ProfileForm, ActivityChart)
    admin/       (Overview, LiveGrid, CheckInBox, WalkInForm, BlocksManager, PricingEditor, PromoManager, CoachManager, PlayerManager, PaymentsLedger, OpenPlayManager, CmsEditor, Settings)
  lib/
    redis.ts      (Upstash client + memory fallback, Lua scripts for atomic multi block holds)
    pricing.ts    (single source of truth: time bands, holidays, per 30 min block pricing, discounts, promos)
    availability.ts (slot generation, half court logic, blocks, coach availability)
    xendit.ts     (QR create, status, simulate, invoice, webhook verification)
    payments.ts   (confirmPayment idempotent flow, wallet refunds)
    auth.ts       (crypto.scrypt password hashing, HTTP only cookie sessions in Redis, requirePlayer / requireStaff / requireAdmin)
    currency.ts   (formatIDR → "Rp 1.200.000", integer math only)
    ics.ts        (calendar invite generator)
    seed.ts       (club, courts, coaches, pricing, holidays, demo accounts, 14 day bookings)
    i18n/
      context.tsx (LanguageProvider synced to localStorage + cookie + SSR initial prop)
      en.ts       (complete English dictionary, zero em dashes)
      id.ts       (complete natural Bahasa Indonesia dictionary, zero em dashes)
```

### Persistent Bilingual `ID | EN` Implementation
1. **Cookie + `localStorage` Dual Sync:** In `app/layout.tsx` read `cookies().get("sportlab_lang")` (default `"id"`), pass `initialLang` into `<LanguageProvider>`. On toggle, update state and write both `localStorage.setItem("sportlab_lang", lang)` and `document.cookie = "sportlab_lang=" + lang + "; path=/; max-age=31536000; SameSite=Lax"`, and set `<html lang>`. Reconcile on mount so client navigations and hard reloads never reset the language.
2. **Full Coverage:** Every UI string uses `t("section.key")`. Dynamic Redis content (sport descriptions, court specs, coach bios, CMS copy, FAQs, membership benefits) stores `{ en, id }` and renders `item[lang]`. Dates and times use `id-ID` or `en-US` in `Asia/Jakarta` (for example `Kamis, 24 Des · 19:00` vs `Thu, Dec 24 · 7:00 PM`; use 24 hour time in both if simpler).

### Upstash Redis Key Schema & Atomic Concurrency
Use clean namespaced keys (never one giant JSON blob):
* `sportlab:seeded` (seed flag; seed automatically on first request)
* `sportlab:site_config` (bilingual CMS, settings, cancellation windows, hold TTL)
* `sportlab:pricing` (rates per court type per band, bands, early bird, membership discounts) and `sportlab:holidays`
* `sportlab:promos` & `sportlab:promo:<code>` (with usage counters via `INCR`)
* `sportlab:courts` (court definitions: id, sport, type, indoor/outdoor, specs `{en,id}`, linked courts for half court logic)
* `sportlab:coaches` & `sportlab:coach:<id>` (profile, rates, weekly availability)
* `sportlab:slot:<courtId>:<YYYY-MM-DD>:<HHmm>` (value `booking:<id>` | `hold:<id>` | `block:<id>`; holds use `SET NX EX 600`; created through a Lua script locking all blocks or none, including linked half/full courts and the coach key `sportlab:coachslot:<coachId>:<date>:<HHmm>`)
* `sportlab:hold:<holdId>` (selection, computed quote, player id if known; TTL 10 min, extended while a QR is active)
* `sportlab:bookings:<YYYY-MM-DD>` (sorted set of booking ids per day for fast grid reads) & `sportlab:booking:<id>` & `sportlab:booking:code:<code>`
* `sportlab:payment:<id>`, `sportlab:payment:qr:<qrId>`, `sportlab:payment:<id>:confirmed` (idempotency lock)
* `sportlab:players` (index), `sportlab:player:<id>`, `sportlab:player:email:<email>`, `sportlab:player:<id>:bookings`, `sportlab:player:<id>:payments`, `sportlab:player:<id>:wallet` (ledger list)
* `sportlab:waitlist:<courtId>:<date>:<HHmm>` (FIFO list)
* `sportlab:openplay:<id>` & `sportlab:openplays`
* `sportlab:blocks` (maintenance / tournament / rain blocks)
* `sportlab:inquiries`, `sportlab:activity` (capped list, `LTRIM` to 200)
* `sportlab:session:<token>` (7 day TTL HTTP only session `{ userId, role, email }`)
* `sportlab:ratelimit:<ip>:<route>` (simple rate limiting on login, holds, and payment creation)

### Security Requirements
* Server recomputes every price; client totals are display only.
* HTTP only, `Secure`, `SameSite=Lax` session cookies; scrypt password hashes; zod validation on all inputs.
* Role checks on every admin route; staff cannot access pricing, CMS, or seed reset.
* Webhook token verification and amount verification; idempotent confirmation.
* No secrets in client bundles; `/api/health` reports configuration status without values.

### Pre Seeded Demo Dataset (auto seed + `/api/admin/seed-reset`)
1. **Club:** SportLab Arena, Jakarta Selatan, hours `06:00 to 24:00`, 15 bookable courts as defined in Stage 1 (Padel P1 to P6, Tennis T1 to T3, Basketball B1 Full / Half A / Half B + B2, Mini Soccer F1, Futsal F2 to F3).
2. **Coaches (6, bilingual):**
   * *Arga Wibowo* · Head Padel Coach · ex national padel team · Padel 1:1 & Clinics
   * *Sofia Hartono* · Padel & Tennis Coach · PTR certified
   * *Kevin Siregar* · Tennis Head Coach · ITF Level 2 · Junior Academy
   * *Michael Tanoto* · Basketball Skills Coach · ex IBL player
   * *Rendy Saputra* · Football & Futsal Coach · AFC C License
   * *Yudha Prakoso* · Goalkeeper Specialist
3. **Player 1:** *Rizky Ananda*, `player@sportlab.id` / `sportlab2026`, Elite Member (renews in 18 days), Padel 3.5, Basketball 3.0, wallet `Rp 350.000` (includes 2 free Off Peak hours credit), 3 upcoming bookings (Padel 3 tomorrow 19:00 to 20:30 with Coach Arga, Futsal F2 Saturday 20:00 to 22:00, Basketball Half A Sunday 08:00), 10 past bookings across sports with match scores, 8 paid QRIS payments (GoPay, OVO, BCA mobile, DANA), 1 waitlist entry.
4. **Player 2:** *Dinda Maharani*, `dinda@sportlab.id` / `sportlab2026`, Free Player, Tennis 2.5, wallet `Rp 175.000` with `Rp 100.000` expiring in 4 days (shows amber warning), 1 upcoming Tennis T1 booking, 1 cancelled booking refunded to wallet, 1 tennis 5 session coaching pack with 3 sessions left.
5. **Staff:** `admin@sportlab.id` / `admin2026` (Bima Santoso, admin) and `desk@sportlab.id` / `desk2026` (Putri Lestari, staff).
6. **Rolling 14 Day Schedule:** Generated relative to today in `Asia/Jakarta`: 60%+ peak utilization and 30% off peak utilization across all sports with realistic group names, at least one fully booked evening on Padel to test waitlist, one maintenance block (Padel 6 tomorrow 06:00 to 10:00), one tournament block (Futsal F3 Sunday), and 4 upcoming Open Play sessions (Padel Americano Level 2.5 to 3.5, Tennis Doubles Social, 3x3 Friday Night Run, Futsal Weekend League match).

## 6. Build Execution & Verification Checklist

Before declaring completion, execute and verify every check below:

1. **Build Integrity:** `npm run typecheck` (`tsc --noEmit`) and `npm run build` pass with zero errors; `npm run lint` clean.
2. **Copy Audit:** Zero em dashes, en dashes, or unnecessary hyphens in user visible text across `i18n/en.ts`, `i18n/id.ts`, `seed.ts`, and components. 100% of amounts display in `Rp` with dot separators; zero `$`.
3. **Brand Fidelity (live browser):** `#0B0B0B` canvas, `#141414` cards, plum hero glow `#9C1B6D → #0B0B0B`, magenta `#ED187A` primary CTAs, lime `#DEE355` highlights, consistent sport colors, Sora + Unbounded typography, pill buttons and `16px` cards. All 8 local photos render with zero broken images.
4. **Bilingual Persistence:** Switch to `EN` on `/`, navigate `/pricing` → `/book` → `/checkout` → `/player/login` → `/player` → `/admin/login` → `/admin`, then hard reload. Everything stays `EN`. Switch back to `ID` and confirm instant change everywhere.
5. **Mobile Zero Clipping (`375px`, `390px`, `768px`, `1440px`):** `document.documentElement.scrollWidth <= window.innerWidth` on every route. Verify mobile header toggle + drawer, quick booking widget, mobile slot list with sticky summary, court map, QRIS panel sizing and `Save QR`, player portal cards, and admin live grid.
6. **Pricing Engine:** Unit test `lib/pricing.ts` for: off peak, peak, weekend, holiday, a booking spanning 15:30 to 17:00 (mixed bands), early bird, member discount, promo stacking rules, and half court vs full court.
7. **Concurrency:** Simulate two simultaneous holds on the same Padel slot (parallel requests); exactly one succeeds. Verify Full Court and Half Court A cannot both be held for overlapping times, and a coach cannot be double booked.
8. **End to End Funnel:**
   * **Stage 1:** Use the Matcher (Padel, 4 players, casual game) and open the recommended rate in `/pricing`.
   * **Stage 2:** In `/book`, pick Padel, tomorrow 19:00, 90 minutes, add Coach Sofia and 2 rackets; verify price breakdown; reserve.
   * **Stage 3:** In `/checkout`, create a new account, apply `PLAYNOW10`, generate QRIS, confirm the QR renders and countdown runs, click `Simulate QRIS Payment`, see the success pass with booking code, receipt, and `.ics`.
   * **Stage 4:** Land in `/player`, see the new booking in Upcoming and payment in Payment History. Cancel a booking more than 24 hours ahead and verify 100% wallet refund and the slot reappearing in `/book`. Log in as both demo players and verify Dinda's expiry warning.
   * **Admin Sync:** Log in as `admin@sportlab.id`. Confirm the new player, payment, and booking appear. Test: check in by booking code, walk in booking with QRIS, block Padel 2 for maintenance (verify it disappears from `/book`), mark Tennis T1 `Rained Out` (verify wallet credits), change Padel peak price (verify `/pricing` and `/book` update), add `+Rp 100.000` wallet credit to Rizky (verify his ledger), and edit the announcement bar (verify `/`). Log in as `desk@sportlab.id` and confirm pricing and CMS are not accessible.
9. **Webhook Test:** Send a sample `qr.payment` payload to `/api/webhooks/xendit` with the correct token (confirms once even if sent twice) and with a wrong token (rejected with `401`).
10. **Handoff Summary:** Provide local run commands (`npm install`, `npm run dev`), Vercel environment variables (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `XENDIT_SECRET_KEY`, `XENDIT_WEBHOOK_TOKEN`, `APP_BASE_URL`, `CRON_SECRET`), Xendit dashboard setup steps (activate QRIS, set the QR payment callback URL to `https://<domain>/api/webhooks/xendit`, copy the verification token), and all demo credentials.

