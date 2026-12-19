# Build Plan

Work through the phases in order. Tick tasks as they finish. Each phase ends with "Done when" checks — all must pass before moving on. Requirement IDs refer to `REQUIREMENTS.md`.

Every phase also requires: `npm run lint`, `npm run typecheck` and `npm test` passing.

---

## Phase 0 — Project setup

- [x] Create Next.js app (App Router, TypeScript strict, ESLint, Tailwind, `src/` dir)
- [x] Add Prettier; add scripts `typecheck`, `test`, `test:e2e` to `package.json`
- [x] Install Prisma, Zod, Vitest, Playwright
- [x] Add Tailwind theme colours `brand`, `blush`, `cta` (see CLAUDE.md → Brand) and a base font
- [x] Create `.env.example` with every variable in ARCHITECTURE.md; add `.env` to `.gitignore`
- [x] Create folder structure from ARCHITECTURE.md (empty placeholders are fine)
- [x] Base layout: header (logo text, search icon, cart icon with count), footer (location, phone numbers, WhatsApp link)

**Done when:** `npm run dev` shows a branded empty home page that looks right at 360 px; lint/typecheck/test pass.

_Notes: Tailwind v4 has no `tailwind.config` — theme colours are CSS `@theme` tokens in `src/app/globals.css` (plus `brand-dark`, `brand-light`, `cta-dark` shades). Shop contact details live in `src/lib/site.ts` until the Settings page (Phase 7)._

---

## Phase 1 — Data layer and seed

- [ ] Write `prisma/schema.prisma` from ARCHITECTURE.md; run first migration
- [ ] `src/lib/db.ts` Prisma singleton
- [ ] `src/lib/money.ts`: `formatGHS(pesewas)`, `toPesewas(cedisString)` + unit tests
- [ ] `src/lib/phone.ts`: normalise Ghana numbers to E.164 + unit tests (`0240146205`, `024 014 6205`, `+233240146205`, `233240146205`)
- [ ] `prisma/seed.ts`: 5 categories, ~15 sample products with variants and stock, 4 delivery zones, admin user from env vars, default settings (shop phones, WhatsApp, pickup address, low-stock threshold = 3)

**Done when:** `npx prisma migrate reset` + seed works; money and phone tests pass.

---

## Phase 2 — Catalog (C-01, C-02, C-03, C-04, C-05, C-13, NF-01, NF-12)

- [ ] Home page: category tiles, "New arrivals", "On sale"
- [ ] Category page `/c/[slug]` with product grid, sort (newest, price), filters (price range, in stock, gender) via URL search params
- [ ] Search page `/search?q=` (name + brand, case-insensitive)
- [ ] Product page `/p/[slug]`: image gallery, variant picker, price (with compare-at when on sale), stock badge, description
- [ ] Out-of-stock variants disabled; hidden products return 404
- [ ] `buildWhatsAppLink()` in `lib/whatsapp.ts` + "Ask on WhatsApp" button with product name, variant and URL prefilled + unit test
- [ ] Cloudinary image helper with responsive sizes and WebP/AVIF via `next/image`
- [ ] Metadata per page (title, description, Open Graph image); `sitemap.ts`, `robots.ts`
- [ ] Loading and empty states

**Done when:** a customer can find any seeded product by browsing or search and open its page; Lighthouse mobile performance ≥ 85 on home and product pages.

---

## Phase 3 — Cart and checkout, cash orders (C-06, C-07, C-08, C-10, NF-07)

- [ ] Client cart store persisted to `localStorage` (lines: `variantId`, `quantity` only)
- [ ] Cart page: lines with current server prices, quantity stepper, remove, subtotal; warn if an item went out of stock
- [ ] `lib/pricing.ts` (server): validate lines, compute subtotal, promo discount, delivery fee, total + unit tests (including promo min spend, expiry, usage limit, fixed > subtotal)
- [ ] Checkout form (Zod): name, phone, pickup/delivery, zone, address/landmark, notes, promo code, marketing opt-in checkbox (unticked)
- [ ] Order summary recalculated on the server as the customer changes zone or promo
- [ ] `lib/orders.ts createOrder()` — customer upsert by phone, order + item snapshots, readable `orderNumber`, one transaction
- [ ] Payment choice: "Pay on delivery/pickup" works end to end in this phase (Paystack added in Phase 4)
- [ ] Confirmation page `/order/[orderNumber]` showing items, totals, status and what happens next

**Done when:** a guest can place a cash order; tampering with prices in the request has no effect; pricing tests pass.

---

## Phase 4 — Paystack payments (C-09, NF-05, NF-07)

- [ ] `lib/paystack.ts`: `initializeTransaction`, `verifyTransaction`, `verifyWebhookSignature` + unit test for the signature check
- [ ] Checkout "Pay now (MoMo / card)" → create order → initialize → redirect to Paystack
- [ ] Callback page: "Confirming your payment…", polls order status, then shows confirmation or a retry option
- [ ] `POST /api/webhooks/paystack`: raw body, signature check, verify call, amount/currency check, idempotent `Payment` creation, mark paid + confirmed, decrement stock in a transaction
- [ ] Handle stock shortfall after payment (flag order, don't drop it)
- [ ] "Retry payment" for unpaid Paystack orders
- [ ] Document local webhook testing (e.g. a tunnel) in `README.md`

**Done when:** in Paystack test mode a MoMo test payment and a card test payment both mark the order paid exactly once, even if the webhook is sent twice; a forged webhook is rejected.

---

## Phase 5 — Notifications (C-11, A-06)

- [ ] `lib/sms.ts` with a provider interface: `console` (dev) and `arkesel` (or `hubtel`) implementations
- [ ] SMS templates: order received (cash), payment confirmed, out for delivery / ready for pickup, completed, cancelled
- [ ] Send SMS after order creation, payment confirmation and admin status changes; failures logged, never block the order

**Done when:** each order event logs (dev) or sends (staging) the right SMS text with the order number and a tracking link.

---

## Phase 6 — Admin: auth, products, stock, orders (A-01 to A-08, NF-02, NF-03, NF-05)

- [ ] Auth.js credentials login for `AdminUser` (bcrypt), session check in `admin/(protected)/layout.tsx` and in every admin server action
- [ ] Login rate limiting
- [ ] Admin layout: mobile bottom nav (Dashboard, Orders, Products, More)
- [ ] Dashboard: today's sales, pending orders count, low-stock list, flagged orders
- [ ] Products: list with search, create/edit form (name, category, brand, description, gender, tags, active), Cloudinary image upload with reorder and delete
- [ ] Variants editor inside the product form: label, price (entered in cedis, stored in pesewas), compare-at, SKU, stock
- [ ] Stock adjust dialog with reason → `StockMovement`
- [ ] Orders list: filter by status and date, newest first, payment badge
- [ ] Order detail: items, customer (tap to call / WhatsApp), delivery info, payment info, status buttons with allowed transitions only
- [ ] Record cash payment; confirming a cash order decrements stock
- [ ] Cancel order (restock if needed) with refund note

**Done when:** the owner can log in on a phone, add a product with photos and variants in under 2 minutes, and take an order from Pending to Completed; non-admins can't reach any admin page or action.

---

## Phase 7 — Admin: zones, promos, customers, reports, settings (A-09 to A-12, A-14)

- [ ] Delivery zones CRUD (name, fee, active)
- [ ] Promo codes CRUD (type, value, min spend, max uses, expiry, active) — `usedCount` increments when an order using it is confirmed
- [ ] Customers list: name, phone, orders, total spent, last order; tap to see their orders
- [ ] Reports: today / this week / this month revenue and order count (Africa/Accra time), best sellers, slow movers (no sales in 30 days)
- [ ] Settings page: contact numbers, WhatsApp number, pickup address, low-stock threshold

**Done when:** every setting changed in the admin shows up correctly in the shop; report figures match a manual count on seeded data.

---

## Phase 8 — Order tracking (C-12)

- [ ] `/track` form: order number + phone → order status page
- [ ] Status timeline on the order page
- [ ] Rate-limit lookups; generic error message on mismatch

**Done when:** a customer can track an order with correct details and learns nothing with wrong ones.

---

## Phase 9 — Hardening and launch (NF-01 to NF-15)

- [ ] Playwright e2e: browse → add to cart → cash checkout → admin confirms → status visible on tracking page
- [ ] Playwright e2e: Paystack checkout up to redirect (mock the provider)
- [ ] Security headers (CSP, etc.), check all admin actions have session checks, check no secrets reach the client bundle
- [ ] Accessibility pass: alt text, labels, contrast, keyboard focus
- [ ] Performance pass on throttled 4G; image sizes; remove unused JS
- [ ] Privacy notice page and footer link (Act 843); promo opt-in respected in broadcasts
- [ ] Error pages (404, 500) in brand style; error logging
- [ ] Configure daily DB backups and test a restore
- [ ] Deploy to Vercel with production env vars; switch Paystack to live keys; set the webhook URL in the Paystack dashboard
- [ ] Connect domain; submit sitemap to Google Search Console
- [ ] Write `README.md` (setup, env vars, scripts, deploy) and a one-page `docs/OWNER-GUIDE.md` in plain English for the owner

**Done when:** all e2e tests pass against the production build, a real ₵1–₵5 live payment succeeds and is refunded, and the owner has completed a test order on her own phone.

---

## Later (not in v1)

- [ ] C-14 Customer order history via SMS one-time code
- [ ] C-15 Product reviews
- [ ] A-13 SMS promo broadcasts to opted-in customers
- [ ] WhatsApp Business API notifications
- [ ] Staff accounts with limited permissions
- [ ] Loyalty points

## Deviation log

_Add a dated one-line note here whenever the build departs from this plan._

- 2026-12-19 — Phase 0: scaffolded on Next.js 16.5 / React 19.3 / Tailwind 4.3 (Cache Components on by default); Prisma CLI pinned to 7.x to match `@prisma/client` (npm `latest` resolved to an 8.0 RC).
- 2026-12-19 — Phase 0: `npm run typecheck` runs `next typegen` before `tsc` so route types (`LayoutProps`, `PageProps`) exist on a fresh clone.
- 2026-12-19 — Phase 0: white text on `cta` orange fails WCAG AA (~2.8:1); CTA buttons use dark text, or `bg-cta-dark` when white text is needed.
