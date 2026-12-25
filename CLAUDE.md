# CLAUDE.md — Shepherd's Fields Essentials

Online shop + admin dashboard for **Shepherd's Fields Essentials**, a small retailer in Kasoa, Ghana selling perfumes, body splash, shower gels, ladies' bags and unisex sneakers. Today the owner takes orders by WhatsApp and phone; this system gives customers a catalog, cart and Mobile Money checkout, and gives the owner one place to manage products, stock and orders.

## Users

- **Customer** — browses on a phone (often on mobile data), orders as a guest with a phone number, pays by MoMo/card or on delivery.
- **Owner (admin)** — non-technical, runs the shop from her phone. Everything in the admin must be simple, mobile-friendly and hard to break.

## How to work in this repo

1. Read `docs/REQUIREMENTS.md` and `docs/ARCHITECTURE.md` before starting.
2. Follow `docs/PLAN.md` **one phase at a time, in order**. Don't start a phase until the previous one's "Done when" checks pass.
3. Tick the checkboxes in `docs/PLAN.md` as tasks finish, and add a one-line note under the phase if you deviate from the plan.
4. Before marking any task done, run: `npm run lint`, `npm run typecheck`, `npm test`.
5. If a requirement is unclear or the plan conflicts with the requirements, stop and ask instead of guessing.
6. Keep changes small and focused. Don't refactor unrelated code.

## Stack

- Next.js (App Router) + TypeScript (strict)
- Tailwind CSS
- PostgreSQL (Supabase or Neon) + Prisma ORM
- Auth.js (NextAuth) credentials provider — admin only
- Cloudinary — product images
- Paystack — Mobile Money (MTN, Telecel, AirtelTigo) + cards, currency GHS
- Arkesel (or Hubtel) — SMS
- WhatsApp click-to-chat links (`https://wa.me/<number>?text=...`)
- Zod — validation; Vitest — unit tests; Playwright — end-to-end tests
- Deploy: Vercel

Use the current stable versions and check each library's docs for API changes rather than relying on memory.

## Commands

```bash
npm run dev          # local dev server
npm run build        # production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest unit tests
npm run test:e2e     # Playwright
npx prisma migrate dev --name <name>
npx prisma db seed
npx prisma studio
```

Add any missing scripts to `package.json` during Phase 0.

## Non-negotiable rules

- **Money is integers in pesewas** (₵1 = 100 pesewas). Never use floats for money. Format with `formatGHS()` from `src/lib/money.ts`.
- **Prices and totals are calculated on the server.** Never trust prices, delivery fees or totals sent from the client.
- **A payment is confirmed only by a verified Paystack webhook** (HMAC SHA-512 signature check) **plus** a server-side verify call. Never mark an order paid from the redirect/callback alone. Webhook handling must be idempotent.
- **Stock changes happen inside a database transaction** and must never go below zero.
- **Never store card or MoMo details.** Paystack handles them.
- **Secrets live in `.env` only**; keep `.env.example` up to date and never commit `.env`.
- All admin routes and admin server actions check the session server-side.
- Validate every form and API input with Zod.
- Phone numbers are stored in E.164 format (`+233XXXXXXXXX`). Accept local input like `024 014 6205` and normalise it.
- Mobile first: design for a ~360px-wide screen first. Keep pages light (compressed images, no heavy client libraries without a reason).
- Use the shop's own product photos. Don't use designer brands' logos as site branding.
- Don't add a new dependency without a clear reason; prefer what's already in the stack.

## Brand

- Name: **Shepherd's Fields Essentials**
- Tagline: "Quality goods at affordable prices"
- Colours (from the flyer): deep purple primary (~`#5B21B6`), soft pink background (~`#FCE7F3`), orange call-to-action (~`#F97316`), white cards. Define these as Tailwind theme colours `brand`, `blush`, `cta` and refine against the logo.
- Tone: friendly, simple English.

## Shop details (seed data / footer)

- Location: CP Top Hill, Kasoa, Ghana
- WhatsApp (orders): +233 53 552 2126
- Call/WhatsApp: +233 20 655 8271, +233 24 014 6205

## Demo

- Live demo: https://shepherds-fields-essentials.vercel.app/
- After any change to the demo (products, photos, orders or pages), check the live site too, not only localhost. Catalog pages are cached for a few minutes, so reload if the old version still shows.
- How to load the demo data: `README.md` → "Demo shop".

## Docs

- `docs/REQUIREMENTS.md` — functional and non-functional requirements with IDs (C-xx, A-xx, NF-xx)
- `docs/ARCHITECTURE.md` — folder structure, data model, routes, integrations, env vars
- `docs/PLAN.md` — phased build plan with checkboxes
