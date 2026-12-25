# Architecture

One Next.js app serves both the public shop and the admin dashboard. Data lives in PostgreSQL via Prisma. External services: Paystack (payments), Cloudinary (images), Arkesel/Hubtel (SMS), WhatsApp click-to-chat links.

```
Customer phone ──► Next.js (Vercel) ──► PostgreSQL (Supabase/Neon)
Owner phone   ──►   │  ├─► Paystack API  ◄── webhook ──┐
                    │  ├─► Cloudinary                   │
                    │  └─► SMS provider                 │
                    └──── /api/webhooks/paystack ◄──────┘
```

## Folder structure

```
prisma/
  schema.prisma
  seed.ts
src/
  app/
    (home)/
      page.tsx                    # home: a shelf per category, newest 4 products
      layout.tsx                  # home's own header, footer and fonts
    (shop)/
      shop/page.tsx               # all products + filters
      c/[slug]/page.tsx           # category listing + filters
      p/[slug]/page.tsx           # product page
      search/page.tsx
      cart/page.tsx
      checkout/page.tsx
      order/[orderNumber]/page.tsx  # confirmation + status (requires phone match)
      order/[orderNumber]/confirm/page.tsx  # back from Paystack: waits for the webhook
      track/page.tsx              # order number + phone lookup form
      about/page.tsx              # about, contact, opening hours
      privacy/page.tsx            # privacy notice (Act 843)
      layout.tsx
    admin/
      login/page.tsx
      (protected)/
        layout.tsx                # session check, admin nav
        page.tsx                  # dashboard: today's sales, pending orders, low stock
        products/...              # list, new, [id]/edit
        orders/...                # list, [id]
        customers/...               # list, [id]
        zones/page.tsx
        promos/page.tsx
        reports/page.tsx
        settings/page.tsx
        account/page.tsx            # the admin's own name, email, password
        more/page.tsx               # links that don't fit in the bottom menu, log out
    api/
      auth/[...nextauth]/route.ts
      webhooks/paystack/route.ts
    global-error.tsx              # when the whole site fails; inline styles only
    manifest.ts                   # name and icons for "Add to Home Screen"
    sitemap.ts
    robots.ts
  components/
    ui/                           # buttons, inputs, badges, etc.
    shop/                         # ProductCard, VariantPicker, CartDrawer...
    admin/
  lib/
    db.ts                         # Prisma client singleton
    auth.ts                       # Auth.js config, requireAdmin()
    admin-users.ts                # check logins, create and change admins
    admin-orders.ts               # list, moveOrder, recordCash, cancelOrder, recordRefund
    admin-products.ts             # list, save, delete products; adjustStock
    admin-dashboard.ts            # getSales, getDashboard
    admin-customers.ts            # listCustomers, getCustomer
    admin-reports.ts              # getReports: revenue, best sellers, slow movers
    admin-zones.ts                # list, save, delete delivery areas
    promos.ts                     # list, save, delete promo codes; countPromoUse
    shop-settings.ts              # read and save the owner's settings
    order-rules.ts                # allowed status changes (no database)
    rate-limit.ts                 # allowAttempt, clearAttempts
    money.ts                      # pesewas helpers, formatGHS()
    phone.ts                      # normalise to E.164 (+233)
    share-image.ts                # link preview pictures (Cloudinary text on photo)
    pricing.ts                    # cart → subtotal, discount, delivery fee, total (server)
    orders.ts                     # createOrder (transaction), reading a customer's order
    order-access.ts               # signed cookie that opens one order
    stock.ts                      # takeStock, returnStock, status
    paystack.ts                   # initialize, verify, verifyWebhookSignature
    payments.ts                   # startPayment, getPaymentProgress, confirmPayment (webhook)
    sms.ts                        # sendSms() behind a provider interface
    notifications.ts              # orderSms() templates, notifyOrder() (never throws)
    whatsapp.ts                   # buildWhatsAppLink()
    cloudinary.ts                 # image URLs
    cloudinary-upload.ts          # sign uploads from the phone, delete photos
    validation/                   # Zod schemas
  server/actions/                 # server actions (shop + admin)
tests/
  unit/
  e2e/
```

## Data model (Prisma)

All money fields are `Int` in pesewas. Starting point — adjust if needed and note changes in `PLAN.md`.

```prisma
enum Role { OWNER STAFF }
enum OrderStatus { PENDING CONFIRMED READY_FOR_PICKUP OUT_FOR_DELIVERY COMPLETED CANCELLED }
enum PaymentStatus { UNPAID PAID REFUNDED FAILED }
enum PaymentMethod { PAYSTACK CASH_ON_DELIVERY }
enum Fulfillment { PICKUP DELIVERY }
enum DiscountType { PERCENT FIXED }
enum StockReason { RESTOCK SALE CANCEL CORRECTION }

model AdminUser {
  id           String   @id @default(cuid())
  name         String
  email        String   @unique
  passwordHash String
  sessionVersion Int   @default(0) // goes up when the password changes
  role         Role     @default(OWNER)
  createdAt    DateTime @default(now())
}

model Category {
  id        String    @id @default(cuid())
  name      String
  slug      String    @unique
  sortOrder Int       @default(0)
  products  Product[]
}

model Product {
  id          String           @id @default(cuid())
  name        String
  slug        String           @unique
  brand       String?
  description String           @default("")
  categoryId  String
  category    Category         @relation(fields: [categoryId], references: [id])
  gender      String?          // "Men" | "Women" | "Unisex" — sneakers/perfumes
  isNew       Boolean          @default(false)
  onSale      Boolean          @default(false)
  isActive    Boolean          @default(true)  // hidden when false
  images      ProductImage[]
  variants    ProductVariant[]
  reviews     Review[]
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt
  @@index([categoryId, isActive])
}

model ProductImage {
  id        String  @id @default(cuid())
  productId String
  product   Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  publicId  String  // Cloudinary public_id
  alt       String  @default("")
  sortOrder Int     @default(0)
}

model ProductVariant {
  id            String          @id @default(cuid())
  productId     String
  product       Product         @relation(fields: [productId], references: [id], onDelete: Cascade)
  label         String          // "100ml", "EU 42", "Black"
  sku           String?         @unique
  price         Int             // pesewas
  compareAt     Int?            // pesewas, original price when on sale
  stock         Int             @default(0)
  isActive      Boolean         @default(true)
  orderItems    OrderItem[]
  stockMoves    StockMovement[]
}

model StockMovement {
  id        String         @id @default(cuid())
  variantId String
  variant   ProductVariant @relation(fields: [variantId], references: [id])
  change    Int            // +restock, -sale
  reason    StockReason
  note      String?
  orderId   String?
  createdAt DateTime       @default(now())
}

model Customer {
  id            String   @id @default(cuid())
  name          String
  phone         String   @unique // E.164
  email         String?
  marketingOptIn Boolean @default(false)
  orders        Order[]
  createdAt     DateTime @default(now())
}

model DeliveryZone {
  id       String  @id @default(cuid())
  name     String  // "Kasoa Central", "Accra"
  fee      Int     // pesewas
  isActive Boolean @default(true)
  orders   Order[]
}

model PromoCode {
  id         String       @id @default(cuid())
  code       String       @unique // stored uppercase
  type       DiscountType
  value      Int          // percent (1-100) or pesewas
  minSpend   Int          @default(0)
  maxUses    Int?
  usedCount  Int          @default(0)
  expiresAt  DateTime?
  isActive   Boolean      @default(true)
  orders     Order[]
}

model Order {
  id             String        @id @default(cuid())
  orderNumber    String        @unique // e.g. "SFE-24A7K9" — short, readable
  customerId     String
  customer       Customer      @relation(fields: [customerId], references: [id])
  status         OrderStatus   @default(PENDING)
  paymentStatus  PaymentStatus @default(UNPAID)
  paymentMethod  PaymentMethod
  fulfillment    Fulfillment
  deliveryZoneId String?
  deliveryZone   DeliveryZone? @relation(fields: [deliveryZoneId], references: [id])
  address        String?       // address or landmark
  notes          String?
  cancelNote     String? // for the owner only: why it was cancelled, how it was refunded
  attentionNote  String?       // for the owner only: why this order needs a look
  promoCodeId    String?
  promoCode      PromoCode?    @relation(fields: [promoCodeId], references: [id])
  subtotal       Int
  discount       Int           @default(0)
  deliveryFee    Int           @default(0)
  total          Int
  items          OrderItem[]
  payments       Payment[]
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
  @@index([status, createdAt])
}

model OrderItem {
  id           String         @id @default(cuid())
  orderId      String
  order        Order          @relation(fields: [orderId], references: [id], onDelete: Cascade)
  variantId    String
  variant      ProductVariant @relation(fields: [variantId], references: [id])
  productName  String         // snapshot at time of order
  variantLabel String         // snapshot
  unitPrice    Int            // snapshot, pesewas
  quantity     Int
}

model Payment {
  id        String        @id @default(cuid())
  orderId   String
  order     Order         @relation(fields: [orderId], references: [id])
  method    PaymentMethod
  reference String        @unique // Paystack reference or "CASH-<orderNumber>"
  amount    Int
  status    PaymentStatus
  channel   String?       // "mobile_money", "card"
  raw       Json?         // provider payload for audit
  createdAt DateTime      @default(now())
}

model Review {
  id        String   @id @default(cuid())
  productId String
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  orderId   String
  rating    Int      // 1-5
  comment   String?
  isVisible Boolean  @default(true)
  createdAt DateTime @default(now())
  @@unique([productId, orderId])
}

model Setting {
  key   String @id
  value String
}

model RateLimit {
  key     String   @id // e.g. "login:ip:…"
  count   Int
  resetAt DateTime

  @@index([resetAt])
}
```

## Key flows

### Checkout

1. Client sends cart lines `{ variantId, quantity }`, customer details, fulfillment, zone, promo code. **No prices.**
2. Server (`pricing.ts`) loads variants, checks active + stock, computes subtotal, discount, delivery fee, total.
3. `orders.createOrder()` upserts the `Customer` by phone and creates the `Order` + `OrderItem` snapshots in one transaction, status `PENDING`, payment `UNPAID`.
4. **Paystack:** server calls `transaction/initialize` (amount in pesewas, currency `GHS`, reference = new unique ref, `metadata.orderId`), redirects customer to the returned `authorization_url`. Callback page shows "confirming payment…" and polls order status.
5. **Cash on delivery/pickup:** order stays `UNPAID`, status `PENDING`; owner confirms by phone/WhatsApp.

### Payment confirmation (webhook)

1. `POST /api/webhooks/paystack` reads the raw body, verifies `x-paystack-signature` = HMAC-SHA512(rawBody, PAYSTACK_SECRET_KEY). Reject otherwise.
2. On `charge.success`: call `transaction/verify/:reference`, check amount and currency match the order total.
3. In one transaction: lock the order; if the `Payment` with that reference is already `PAID` → return 200 (idempotent). Else set it to `PAID` (it was saved as `UNPAID` when the customer went to Paystack), set order `paymentStatus=PAID`, `status=CONFIRMED`, decrement stock with `StockMovement(SALE)`.
4. If stock ran out between checkout and payment, still record the payment, flag the order for the owner (note + dashboard alert) — don't silently drop it.
5. Send confirmation SMS (outside the DB transaction; failures logged, not fatal).

### Stock rules

- Paystack orders: decrement on payment confirmation.
- Cash orders: decrement when the owner moves the order to `CONFIRMED`.
- Cancel: restock with `StockMovement(CANCEL)` if stock had been decremented.
- Use conditional updates (`WHERE stock >= qty`) inside transactions so stock never goes negative.

### Promo code uses

- `usedCount` goes up when an order with the code is confirmed (by the owner or the webhook), and down when a confirmed order is cancelled, in the same transaction as the stock change.

### Admin login

- Auth.js checks the email and password (bcrypt) and keeps only the admin's id and `sessionVersion` in an encrypted cookie for 30 days.
- `requireAdmin()` runs first in every admin page and action. It looks the admin up again, so a deleted admin or an old password stops working at once.
- Wrong logins are limited per IP address (8 in 15 minutes) and per email (40 in 15 minutes).

### Order tracking

- `/track` takes order number + phone; both must match, and every mismatch gets the same answer. Limited per IP address (20 in 15 minutes) and per order number (60 in 15 minutes).
- Checkout and `/track` set a cookie signed with `AUTH_SECRET` that opens that one order for 30 days (`order-access.ts`). Without it, the order page shows the tracking form, whether or not the order exists.

## Environment variables

```
DATABASE_URL=
DIRECT_URL=                 # if the DB provider needs it for migrations
AUTH_SECRET=
NEXT_PUBLIC_SITE_URL=
PAYSTACK_SECRET_KEY=
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
SMS_PROVIDER=arkesel        # arkesel | console
SMS_API_KEY=
SMS_SENDER_ID=SHEPHERDS     # must be registered with the provider
SHOP_WHATSAPP_NUMBER=+233535522126
ADMIN_SEED_EMAIL=
ADMIN_SEED_PASSWORD=
```

Use Paystack **test keys** in development. `SMS_PROVIDER=console` logs messages instead of sending.
