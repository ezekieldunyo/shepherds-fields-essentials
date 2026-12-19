# Requirements

IDs are referenced from `PLAN.md`. Priority: **M** = must have for launch, **S** = should have, **C** = could have (later).

## Customer — functional

| ID   | Requirement                                                                                                                                  | Priority |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| C-01 | Browse products by category: Perfumes, Body Splash, Shower Gels, Ladies' Bags, Sneakers (Unisex).                                            | M        |
| C-02 | Search products by name or brand.                                                                                                            | M        |
| C-03 | Filter by price range, availability and (for sneakers) gender/size. Sort by newest and by price.                                             | S        |
| C-04 | View a product page: photos, price in GHS, description, variants (size, ml, colour).                                                         | M        |
| C-05 | See stock status per variant (in stock / low stock / out of stock). Out-of-stock variants can't be added to the cart.                        | M        |
| C-06 | Add to cart, change quantity, remove items. Cart persists on the device.                                                                     | M        |
| C-07 | Check out as a guest with name, phone number and (for delivery) area and address/landmark.                                                   | M        |
| C-08 | Choose pickup at CP Top Hill (free) or delivery, with the fee set by delivery zone.                                                          | M        |
| C-09 | Pay with Mobile Money or card via Paystack, or choose pay on delivery/pickup.                                                                | M        |
| C-10 | Apply a promo code at checkout.                                                                                                              | S        |
| C-11 | Receive an order confirmation by SMS with an order number.                                                                                   | M        |
| C-12 | Track an order with order number + phone number (Pending, Confirmed, Out for delivery / Ready for pickup, Delivered / Picked up, Cancelled). | M        |
| C-13 | "Ask on WhatsApp" button on every product page that opens WhatsApp with the product name, variant and link prefilled.                        | M        |
| C-14 | View past orders by verifying the phone number with an SMS one-time code.                                                                    | C        |
| C-15 | Rate and review products from a delivered order.                                                                                             | C        |

## Owner (admin) — functional

| ID   | Requirement                                                                                                                    | Priority |
| ---- | ------------------------------------------------------------------------------------------------------------------------------ | -------- |
| A-01 | Log in securely to the admin dashboard; log out.                                                                               | M        |
| A-02 | Create, edit, hide and delete products with photos, description, category, brand and tags (New, On sale).                      | M        |
| A-03 | Manage variants per product: label, price, SKU, stock quantity.                                                                | M        |
| A-04 | Adjust stock (restock, correction) with a reason; see low-stock alerts on the dashboard.                                       | M        |
| A-05 | View orders, newest first, filterable by status and date; open an order to see its items, customer, payment and delivery info. | M        |
| A-06 | Update order status; customer gets an SMS on key changes.                                                                      | M        |
| A-07 | Record cash payment for pay-on-delivery/pickup orders.                                                                         | M        |
| A-08 | Cancel an order (restocks items) and record a refund note.                                                                     | M        |
| A-09 | Manage delivery zones and their fees; enable/disable zones.                                                                    | M        |
| A-10 | View customers with order count, total spent and last order date.                                                              | S        |
| A-11 | Create promo codes: percentage or fixed amount, minimum spend, expiry, usage limit.                                            | S        |
| A-12 | Sales reports: revenue for today / this week / this month, order count, best sellers, slow movers.                             | S        |
| A-13 | Send an SMS broadcast to customers who opted in to promotions.                                                                 | C        |
| A-14 | Edit shop settings: contact numbers, WhatsApp number, pickup address, low-stock threshold.                                     | S        |

## Non-functional

| ID    | Requirement                                                                                                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NF-01 | **Performance:** key pages reach Largest Contentful Paint < 3 s on a throttled 4G mobile profile. Images served as WebP/AVIF, resized per screen.                                                                                                       |
| NF-02 | **Mobile first:** fully usable at 360 px width on both shop and admin. Tap targets ≥ 44 px.                                                                                                                                                             |
| NF-03 | **Usability:** the owner can add a product with photos in under 2 minutes without help. Plain-English labels and error messages.                                                                                                                        |
| NF-04 | **Availability:** target 99% uptime (managed hosting).                                                                                                                                                                                                  |
| NF-05 | **Security:** HTTPS everywhere; admin passwords hashed (bcrypt/argon2); server-side session checks on all admin routes and actions; rate-limit login and order-tracking lookups; Zod validation on all inputs; Paystack webhook signature verification. |
| NF-06 | **Privacy:** comply with Ghana's Data Protection Act, 2012 (Act 843). Collect only what orders need. Promotions are opt-in at checkout. Short privacy notice in the footer.                                                                             |
| NF-07 | **Data integrity:** money stored as integer pesewas; stock never negative; orders and payments never duplicated (idempotent webhooks, unique payment references).                                                                                       |
| NF-08 | **Backups:** daily automated database backups (provider feature), restore tested once before launch.                                                                                                                                                    |
| NF-09 | **Scalability:** handles at least 1,000 products and 100 orders/day without redesign.                                                                                                                                                                   |
| NF-10 | **Compatibility:** works on current Chrome (Android), Safari (iOS), and older Android phones with Chrome.                                                                                                                                               |
| NF-11 | **Localisation:** prices in GHS (₵), Ghana phone formats, Africa/Accra time zone for dates and reports.                                                                                                                                                 |
| NF-12 | **SEO:** server-rendered product and category pages with titles, meta descriptions, Open Graph images, sitemap.xml and robots.txt.                                                                                                                      |
| NF-13 | **Accessibility:** semantic HTML, alt text on product images, sufficient colour contrast (WCAG AA).                                                                                                                                                     |
| NF-14 | **Maintainability:** TypeScript strict, linted, unit tests for money/pricing/stock logic, an e2e test for checkout.                                                                                                                                     |
| NF-15 | **Cost:** runs on free or low-cost tiers at launch; only per-transaction (Paystack) and SMS costs scale with sales.                                                                                                                                     |
