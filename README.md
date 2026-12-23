This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Admin

The admin is at `/admin`. Log in with the email and password in `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` (the seed creates that admin if there are none). Change them later under **More → Account**.

`AUTH_SECRET` must be set, in `.env` and in Vercel (use a different one for each). `npx auth secret` makes one. Changing it logs everyone out, and customers have to enter their phone number again to see an order. Checkout doesn't work without it.

To add another admin, or to get back in after a forgotten password:

```powershell
npm run admin:create
```

It asks for a name, email and password, and refuses an email that's already in use. It can also read `--name`, `--email` and `--password`, or `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Passwords typed as flags stay in the terminal's history, so prefer the questions. It uses the database in `.env`.

After 8 wrong logins in 15 minutes, that internet connection has to wait until the 15 minutes are over.

## Product photos

The easiest way is **Products** in the admin. The script below is for adding many at once.

Products without a photo show a drawing for their category. To use real photos:

1. Make a folder named after the product's slug (the last part of its page address, `/p/<slug>`) and put the photos in it. They show in file-name order, and the first is the main photo:

   ```
   product-photos/
     mini-crossbody-bag/
       1.jpg
       2.jpg
   ```

2. Run `npm run photos:sync`. It uploads the photos to Cloudinary and links them to the product.

The shop shows the new photos within about a minute (reload twice if needed). Running it again replaces a product's photos with what's in its folder; products without a folder aren't touched. JPG, PNG, WebP and HEIC work. The photos in `product-photos` are not committed to git.

Set `NEXT_PUBLIC_SITE_URL` before deploying: WhatsApp links, the sitemap and share previews use it.

## Demo shop

Made-up products, delivery areas and orders for showing the shop to the owner. They go into the demo database, never the one in `.env`.

1. Paste the pooled address of the Neon demo branch into `DATABASE_URL` in `.env.demo`. The commands stop if it's empty or is the same database as in `.env`.
2. Run these in order:

   ```powershell
   npm run demo:catalog
   npm run demo:photos
   npm run demo:orders
   ```

`demo:catalog` removes the sample products and areas from the normal seed. `demo:orders` makes 4 orders dated today and yesterday; run it again on the day of the demo so "Sales today" isn't empty. All three are safe to run again.

The products are in `scripts/demo-catalog.ts`. Photo sources and licences are in `product-photos/CREDITS.md`.

## Testing Paystack payments

Use Paystack **test** keys in `.env` (`sk_test_…`, `pk_test_…`). No real money moves.

An order is only marked paid when Paystack calls our webhook, `POST /api/webhooks/paystack`, and Paystack can't reach `localhost`. There are two ways to test.

### With a tunnel (the real thing)

A tunnel gives your laptop a temporary public address.

1. Install Cloudflare's tunnel tool once, then open a new terminal:

   ```powershell
   winget install Cloudflare.cloudflared
   ```

2. Start the shop with `npm run dev`. Make sure it's on port 3000 and that `NEXT_PUBLIC_SITE_URL` is `http://localhost:3000`.

3. In a second terminal, start the tunnel. No account is needed:

   ```powershell
   cloudflared tunnel --url http://localhost:3000
   ```

   It prints an address like `https://some-words.trycloudflare.com`.

4. In the Paystack dashboard, switch to **Test Mode**, open **Settings → API Keys & Webhooks**, set **Test Webhook URL** to that address plus `/api/webhooks/paystack`, and save.

5. Order something at `http://localhost:3000` and choose **Pay now**. Paystack's test page fills in a test MoMo number (055 123 4987) and has a "Success" test card.

The address changes every time the tunnel starts, so repeat step 4 each time. While it runs, anyone with the address can open your local shop, so stop it (Ctrl+C) when you finish.

### Without a tunnel

Pay on Paystack's test page as above. Back in the shop, copy the `reference` from the address bar while it says "Confirming your payment…" (or find it in the Paystack dashboard), then send the webhook yourself:

```powershell
npm run paystack:webhook -- SFE-XXXXXX-xxxxxxxxxx
```

Add `--times 2` to send it twice at once, or `--forged` to sign it with the wrong key. The server still asks Paystack to verify the payment, so this can't mark an unpaid order as paid.

| Answer                  | Meaning                                                             |
| ----------------------- | ------------------------------------------------------------------- |
| `200 confirmed`         | Order paid and confirmed, stock taken                               |
| `200 already`           | Handled before, nothing changed                                     |
| `200 out-of-stock`      | Paid, but stock ran out, so the owner must look                     |
| `200 flagged`           | Payment recorded, but the owner must look (`Order.attentionNote`)   |
| `200 unknown`           | Not a payment this shop started                                     |
| `503 not-successful`    | Paystack says this payment didn't succeed                           |
| `401 Invalid signature` | Forged, or `PAYSTACK_SECRET_KEY` doesn't match the Paystack account |

## SMS

Customers get a text when a cash order is placed, when a payment is confirmed, and when the owner changes an order's status. The texts are in `src/lib/notifications.ts`. If an SMS fails, the order still goes through and the error is logged as `SMS not sent`.

With `SMS_PROVIDER=console`, nothing is sent: the text is printed in the terminal running the shop.

To see any text for an existing order, without changing the order:

```powershell
npm run sms:test -- SFE-XXXXXX ready
```

The events are `received`, `paid`, `on-hold` (paid but out of stock), `delivery`, `ready`, `completed` and `cancelled`. `paid` prints nothing for an order that isn't paid.

### Switching on Arkesel

1. Create an account at [arkesel.com](https://arkesel.com), buy SMS credit, and copy the main API key from **SMS API**.
2. Register the sender name (for example `SHEPHERDS`, 11 characters at most) and wait for approval.
3. Set these in `.env`, and in Vercel for the live site:

   ```
   SMS_PROVIDER=arkesel
   SMS_API_KEY=<your key>
   SMS_SENDER_ID=SHEPHERDS
   ```

4. Check that `NEXT_PUBLIC_SITE_URL` is the live address, because it's used in the links.
5. Restart the shop, place a cash order with your own number, and check that the text arrives. With Arkesel on, `npm run sms:test` sends a real SMS to that order's customer, so only use it on your own orders.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
