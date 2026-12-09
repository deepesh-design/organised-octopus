# Organised Octopus: India store setup and automations

This covers the India store only. The US store comes later as a second Shopify store or a Shopify Market (see the end).

Everything below is free on top of the Shopify plan, unless it is marked as paid. App free tiers change often, so check each App Store listing before you install.

---

## 1. Where things stand (9 Dec 2026)

| Item | Status |
|---|---|
| Live site `organisedoctopus.com` | Static site on GitHub Pages. Every product marked out of stock (`main`, 8f6b87c). |
| Shopify theme | On branch `codex/shopify-integrations`. Never pushed to a store. |
| Shopify store | None connected yet. No store domain is in the repo. |
| Email templates | Six branded notification templates written. Not pasted into Shopify yet. |
| Product import | `data/products-india-import.csv` (new). 15 products, all **draft, 0 stock, no price**. |
| `codex/custom-commerce` branch | A separate Razorpay + Cloudflare checkout that does **not** use Shopify. It overlaps with this setup. Pick one (see section 8). |

---

## 2. The free app stack for India

| Job | Use | Cost | Notes |
|---|---|---|---|
| Payments | **Razorpay** (Settings → Payments) | 2% + GST per prepaid order. New accounts may get a 90-day 0% offer. | Shopify Payments isn't available in India. Shopify also takes 2% per order on Basic. COD orders pay neither fee. |
| COD | Shopify's built-in **Cash on Delivery** manual payment | Free | Turn it on in Settings → Payments → Manual payment methods. |
| COD fake-order check | **Releasit COD Form** free plan | Free up to about 60 COD orders a month | WhatsApp/OTP check before the order is placed. Only add it if fake COD orders become a problem. |
| Shipping and tracking | **Shiprocket** free plan | Pay per shipment only | Pincode check, courier rates, automatic tracking numbers back into Shopify, COD remittance. |
| Emails and promos | **Shopify Messaging** (formerly Shopify Email) | 10,000 emails a month free. Abandoned-checkout emails don't count. | Covers welcome, abandoned cart, post-purchase and win-back. No Klaviyo needed at this size. |
| Workflows and stock | **Shopify Flow** | Free on Basic and up | Low-stock alerts, restock alerts, tagging. |
| GST invoices | **GST Point** or **Ledgify** free plan | Free up to about 50 orders a month | Auto-emails a GST invoice with HSN and GSTIN. |
| Reviews | **Judge.me** free plan | Free | Adds a review block to the product page. The theme now accepts app blocks. |
| Back in stock | Built into the theme (new **Notify me** block) | Free | See section 5. If you want automatic restock emails later, use **Stok** or **Back in Stock Hero** (both have free plans). |
| WhatsApp | Skip for now | WhatsApp messages are paid per message on every app | Add one once order volume justifies it. |

Shopify Basic in India is about ₹1,994 a month (₹1,499 a month on yearly billing), plus 18% GST.

---

## 3. Product page template (built)

`theme/sections/main-product.liquid` is now built from blocks. You can reorder or switch off any block in **Online Store → Customize → Products → Default product**. The default order follows the brand voice guide: human moment first, specs last.

1. **Title and price**: category, name, tagline, price, and "Inclusive of GST"
2. **Story**: the product description
3. **Why you'll like it**: 2–4 short points from a metafield
4. **Options and add to cart**: variants, quantity, live stock ("Only 2 left"), express checkout, 3D viewer
5. **Notify me**: only shows while the piece is sold out
6. **Delivery, COD and GST**: ships-in days, transit time, free-shipping threshold, COD, GST invoice
7. **Details**: size, material, weight, care
8. **Shipping and returns**: one shared text, set in theme settings
9. **Custom order link**
10. Any app block (Judge.me reviews, Shiprocket pincode check, and so on)

### Metafields to create first

In **Settings → Custom data → Products**, add these definitions, with namespace and key exactly as shown:

| Name | Namespace.key | Type |
|---|---|---|
| Tagline | `custom.tagline` | Single line text |
| Why you'll like it | `custom.why` | Multi-line text |
| Dimensions | `custom.dimensions` | Single line text |
| Material | `custom.material` | Single line text |
| Care | `custom.care` | Multi-line text |
| Dispatch days | `custom.dispatch_days` | Integer |
| 3D model | `custom.model_3d` | File |

Write **Why you'll like it** one point per line, as `Heading: sentence`. For example:

```
A place to land: Keys, wallet and watch stay together instead of scattered across the house.
Small enough to disappear: Sits neatly on a console, bedside table or desk.
Nice enough to leave out: Because organisation shouldn't need to be hidden.
```

### Theme settings to fill

In **Customize → Theme settings → Delivery (India)**, set the dispatch days, transit note and free-shipping amount, and switch on COD. Make them match your real Shipping settings. Then **Settings → Taxes and duties**: turn on "Include tax in prices" so ₹ prices on the site already include GST.

---

## 4. Email and promo automations (Shopify Messaging)

Set these up in **Marketing → Automations**. Each one starts from a Shopify template. Replace the copy with the copy below. Send only to customers who opted in to marketing. Shopify does this by default.

### 4.1 Welcome series. Trigger: customer subscribes.

**Email 1, sent right away**
- Subject: Welcome. Here's 10% off your first piece.
- Preview: Code ORGANISED10, for anything in the collection.
- Body:
  > **Give everything a place.**
  > We make useful things for interesting spaces: side tables, lamps and wall pieces with a bit of character.
  > Here's 10% off your first order: **ORGANISED10**
  > [Explore the collection]

**Email 2, after 3 days, only if they haven't ordered**
- Subject: How a piece gets made
- Body:
  > Most things start with one question: "Wouldn't it be better if…?"
  > We design each piece digitally, then make, sand, paint and finish it in the studio. Then we test it in a real room.
  > Your 10% is still waiting: **ORGANISED10**
  > [See how it's made]

**Discount to create:** Discounts → Amount off order → code `ORGANISED10`, 10%, one use per customer, eligible to customers with no previous orders. (The welcome email template in `email-templates/offer-welcome-code.html` already uses this code.)

### 4.2 Abandoned checkout. Free, doesn't count toward the 10,000.

Turn on **Settings → Notifications → Abandoned checkout** (paste `email-templates/abandoned-checkout.html`). Set it to send after 1 hour. Also turn on the Messaging automation **Abandoned checkout, second reminder** at 24 hours:
- Subject: Still thinking about it?
- Body: > It's still in your cart. Pieces are made in small batches, so we can't promise it'll stay. [Return to checkout]

Don't add a discount to the first reminder. People learn to abandon carts to get one.

### 4.3 Post-purchase. Trigger: order fulfilled.

**After 7 days (roughly when it has been delivered):**
- Subject: Has it found its place?
- Body:
  > Your {{ product }} should be home by now. We'd love to see where it ended up. Tag **@organised_octopus** or reply with a photo.
  > If anything isn't right, reply to this email and we'll sort it.

Judge.me sends its own review request. Set it for 10 days after fulfilment so it doesn't overlap.

### 4.4 Win-back. Trigger: customer hasn't ordered in 120 days.

- Subject: Something new for the corner you didn't know was empty
- Body: > Here's what's come out of the studio since your last piece. [See what's new]
- No discount by default. If you add one, use a single-use code, not ORGANISED10.

### 4.5 Back in stock (manual, free)

See section 5. When a piece is restocked: Marketing → Create campaign → segment `customer_tags CONTAINS 'notify-<product-handle>'`.
- Subject: It's back: {{ product }}
- Body: > You asked us to tell you. It's back, in small numbers. [Give it a place]

### Promo calendar for India (one a month at most)

| When | Idea | Mechanic |
|---|---|---|
| Late Dec | Gifting: "For the person who has everything except a place for it" | Free shipping weekend, no % off |
| 26 Jan | Republic Day | 10% site-wide, 3 days, automatic discount |
| Feb | Valentine's: pieces for two (chess trios) | Bundle: a second piece at 10% off |
| Mar | Holi / spring refresh | New-piece launch email, no discount |
| Aug 15 | Independence Day | 10% site-wide, 3 days |
| Oct–Nov | Diwali / gifting season | Early access for subscribers 48 h before public |

Use **automatic discounts** for sitewide sales, so there's no code to forget. Keep `ORGANISED10` for first orders only. The theme's **Offer bar** (Theme settings → Offer bar) can show any active code, and its link applies the code automatically.

**COD vs prepaid:** COD orders are often returned undelivered. Indian sources put the rate around 25–35%, against 2–5% for prepaid. Once you see real COD numbers, the cheapest fix is a minimum order value for COD (Releasit free plan) or a flat COD fee. Don't offer a "prepaid discount" until you know you need it.

---

## 5. Keeping stock right

### Rules
- Every variant: **Track quantity** on, **Continue selling when out of stock** off. The import CSV sets both.
- Stock lives only in Shopify. Shiprocket reads it. Don't edit stock in two places.
- Sold-out pieces stay **visible**, with the Notify me box, instead of being hidden. That builds the waitlist and keeps the page in Google.

### Shopify Flow workflows (Apps → Flow → Create workflow)

If the trigger in your Flow doesn't offer the prior quantity, drop that part of the condition. The alert will just repeat on every change below the threshold.

**1. Low-stock alert**
- Trigger: *Product variant inventory quantity changed*
- Condition: `productVariant.inventoryQuantity` ≤ 2 **and** `inventoryQuantityPrior` > 2
- Action: *Send internal email* to the studio: "{{ productVariant.product.title }} is down to {{ productVariant.inventoryQuantity }}."

**2. Sold out → tag**
- Same trigger. Condition: quantity ≤ 0 and prior > 0
- Actions: *Add product tags* `sold-out`, and *Send internal email*: "Sold out. Waitlist segment: notify-{{ productVariant.product.handle }}"

**3. Restocked → remind me to email the waitlist**
- Same trigger. Condition: quantity > 0 and prior ≤ 0
- Actions: *Remove product tags* `sold-out`, and *Send internal email*: "Back in stock. Send the restock campaign to `customer_tags CONTAINS 'notify-{{ productVariant.product.handle }}'`."

**4. Tag COD orders** (for RTO tracking)
- Trigger: *Order created*. Condition: payment gateway names include "Cash on Delivery".
- Action: *Add order tags* `cod`. Later, compare `cod` orders against "returned" in Shiprocket.

Flow's own templates include "Hide and republish products based on inventory level". Don't turn it on, because it removes sold-out pages and the waitlist with them.

### Low-stock display
Theme settings → Product page → **Low stock at or below** (default 5). The product page now uses this number everywhere. Before, the JavaScript hard-coded 5.

---

## 6. Launch order (India)

1. Create the Shopify store (Basic, India, INR). Don't connect the domain yet.
2. Settings → General: store currency INR, timezone IST. Settings → Taxes: include GST in prices, add the GSTIN.
3. Create the metafield definitions (section 3).
4. Import `data/products-india-import.csv` (Products → Import). Then set real prices, weights and descriptions. Leave quantity at 0.
5. Push the theme **unpublished**: `shopify theme push --unpublished --path shopify/theme --store YOUR-STORE.myshopify.com`
6. Payments: Razorpay in **test mode**, plus Cash on Delivery.
7. Shipping: install Shiprocket, then set rates and the free-shipping threshold to match the theme setting.
8. Notifications: paste the six templates from `email-templates/`.
9. Messaging automations (section 4), Flow workflows (section 5), discount `ORGANISED10`.
10. Apps: GST invoice and Judge.me. Add the Judge.me block to the product template.
11. Test: a prepaid test order, a COD order, a Notify me signup, a welcome email and an abandoned cart.
12. Then set stock, switch Razorpay to live, publish the theme and point the domain.

---

## 7. Later: the US store

Two options. Decide before launching India, because it changes how the store is set up:

- **One store + Shopify Markets (India + US).** One catalogue and inventory, prices per market. Simplest. But checkout payments are tied to the store, and Razorpay doesn't take USD card payments the way a US gateway does.
- **Two stores (India store + US store).** Each has its own payment provider (Razorpay in India, Shopify Payments or Stripe in the US), its own tax setup and its own shipping. The same theme works on both. Stock is separate unless you sync it.

US-specific work for later: USD pricing, Shopify Payments, US shipping (or making locally), sales tax, and the theme's "Delivery" block text with GST lines switched off.

---

## 8. Decision needed: custom commerce vs Shopify

Branch `codex/custom-commerce` (7 Dec) builds a separate checkout: Razorpay + Cloudflare Worker + SQLite + Resend email. It also adds "buy" buttons to the static site. It duplicates what Shopify does here: stock, orders, emails and tracking. Running both would split stock and orders across two systems.

Recommendation: go with Shopify for India and the US, and leave `codex/custom-commerce` unmerged.
