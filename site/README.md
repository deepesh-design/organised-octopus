# Organised Octopus shop

The Organised Octopus shop as a full app: the storefront, customer accounts
(sign in, profile, order history), order requests, and admin pages for stock
and orders. Next.js, deployed on Vercel, with Supabase for sign-in and data.

organisedoctopus.com is a static copy of this shop (without accounts or
ordering), served by GitHub Pages from the root of this repo until you point
the domain at Vercel. The site before this design is on the branch
`backup/site-before-v2-2026-12-11`.

## Pages

| Path | What |
| --- | --- |
| `/` | Shop: the pieces that are switched on in Stock |
| `/pieces/<slug>` | A piece: photos, availability, size, Ask for a price / Add to cart |
| `/account` | Sign in (Google or emailed link), then profile and order history |
| `/admin/stock` | Admins: which pieces are in the shop, availability, lead time, size, wording |
| `/admin/orders` | Admins: order requests; set status (Requested → Confirmed → In the making → Shipped → Delivered) and tracking |

## Set up (once)

1. **Supabase.** Create a project at supabase.com, or reuse an existing one.
   - In the SQL editor, run `supabase/migrations/0001_store_pieces.sql`, then `0002_store_orders.sql`.
   - Authentication → URL Configuration: set the Site URL to your shop address, and add
     `https://<your-shop-address>/auth/callback` to Redirect URLs.
   - Email sign-in links work out of the box. For "Continue with Google", enable the Google
     provider (Authentication → Providers) with a Google OAuth client.
2. **Vercel.** New Project → import `deepesh-design/organised-octopus` → set **Root Directory**
   to `site` → add the environment variables from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API)
   - `ADMIN_EMAILS`: your email, so you can open `/admin/stock` (sign in at `/account` first)
   - `NEXT_PUBLIC_APP_URL`: the shop's address (the `*.vercel.app` one at first)
3. **Your domain** (when ready). Vercel → Project → Settings → Domains → add `organisedoctopus.com`
   and follow the DNS instructions. This moves the domain off GitHub Pages. Then update
   `NEXT_PUBLIC_APP_URL` and the Supabase Site URL and Redirect URL to match.

Without Supabase the shop still runs: it shows the defaults in `lib/store/products.ts`, and
ordering and accounts say they aren't set up yet.

## Everyday

- **Pieces in the shop:** `/admin/stock`. A piece needs photos and default details in
  `lib/store/products.ts` before it appears there.
- **Orders:** customers place a request from their cart; you agree the price and timing with
  them (email/WhatsApp) and update the status at `/admin/orders`. They see it at `/account`.
- **Delivery countries:** India and the United States (`lib/store/countries.ts`).
- **Two catalogues:** India and the US are separate stores. Each piece lists the stores it's
  sold in (`stores: ["IN"]`, `["US"]` or both in `lib/store/products.ts`); visitors see only
  their own store's pieces (home grid, piece pages, cart, intro). Every current piece is
  India-only, so the US store shows "Nothing here yet" until a piece gets `"US"`.
- **Photos:** `KIE_API_KEY=… npm run photos -- <slug> | <slug>:<shot>` generates gallery and
  detail shots with Kie AI from the prompts in `scripts/photo-prompts.json` (1K by default,
  set `"resolution": "2K"` on a shot for more detail). Originals go to `.scenes-raw/` (not
  committed); the shop uses the WebP copies in `public/oo/scenes/`.
- **Compress photos:** `npm run optimize:images` after adding photos: it writes the AVIF
  copies the site serves first (and shrinks the WebP fallbacks). Every photo needs one.
- **Publish organisedoctopus.com:** `NODE_USE_ENV_PROXY=1 node scripts/publish-root.mjs`
  (or plain `node` outside a proxy), then commit the repo root. It only replaces files it
  published before, and writes redirects for the old site's pages and the old /v2 links.

## Customer accounts (sign in, profile, order history)

Accounts run in the visitor's browser against Supabase, so they work on the
static site too (`/account/`). Row-level security keeps every customer to
their own profile and orders. They stay hidden until step 5 is done.

1. Create a Supabase project (free plan is fine; region Mumbai, `ap-south-1`).
2. SQL editor: run `supabase/migrations/0001_store_pieces.sql`, `0002_store_orders.sql`,
   then `0003_customer_accounts.sql`.
3. Authentication → URL Configuration: Site URL `https://organisedoctopus.com`, and add
   `https://organisedoctopus.com/account/` to Redirect URLs.
4. Authentication → Emails → SMTP: set up your own sender (e.g. contact@organisedoctopus.com
   through Zoho, Resend or similar). Supabase's built-in sender only allows a few emails an hour.
5. Project Settings → API: put the Project URL and the `anon` public key in
   `site/store.public.env` (never the `service_role` key), then republish
   (`node scripts/publish-root.mjs` and commit).
6. Optional: Google sign-in. Authentication → Providers → Google (needs an OAuth client from
   Google Cloud), then set `NEXT_PUBLIC_GOOGLE_SIGNIN=1` in `site/store.public.env` and republish.

Order requests then arrive in the `store_orders` table. Until the admin pages are hosted
(they need this app on a server), change an order's `status` (requested → confirmed →
in_the_making → shipped → delivered) and `tracking` in Supabase's Table editor; customers
see both in their order history.

## Payments (Razorpay)

Customers pay after you confirm the price: set an order's `price` (rupees) and
`status` = `confirmed` in Supabase's Table Editor (`store_orders`), and their
order history shows "Pay ₹…". Razorpay's checkout opens; two Supabase Edge
Functions hold the secret key: `pay-order` starts the payment for the signed-in
customer's own confirmed order, `confirm-payment` checks Razorpay's signature
and marks the order paid (`payment_status`, `razorpay_payment_id`, `paid_at`).

Setup is done by the **Supabase** GitHub Action (`.github/workflows/supabase.yml`):
it runs new SQL migrations, sets the Razorpay keys and deploys both functions
(Verify JWT off: they check the customer's session themselves).

1. GitHub → Settings → Secrets and variables → Actions → New repository secret:
   - `SUPABASE_ACCESS_TOKEN`: Supabase → Account → Access Tokens → Generate.
   - `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`: Razorpay → Account & Settings →
     API Keys (test keys first: `rzp_test_…`).
2. Actions → Supabase → Run workflow. It runs again by itself whenever
   `supabase/migrations` or `supabase/functions` change on main.
3. Test with Razorpay's test cards/UPI, then switch both key secrets to live
   keys once Razorpay has activated the account and run the workflow again.

To do it by hand instead: run the migration in the SQL Editor, deploy each
function from the dashboard editor with Verify JWT off, and add the two keys
under Edge Functions → Secrets.

## Shipping (Shiprocket)

Paid orders ship from the **Studio** page, `organisedoctopus.com/studio/`
(only for the emails in the `ADMIN_EMAILS` secret). For each order, enter the packed weight
and box size, then **Create shipment**. The `shipping` Edge Function creates
the order in Shiprocket, assigns a courier and tracking number (AWB), books
the pickup and makes the label PDF (**Print label**). The customer sees the
courier, tracking number and a tracking link in their order.

Tracking updates arrive at the `parcel-updates` function (Shiprocket's
webhook): the order becomes **Shipped** once the courier has it and
**Delivered** when it arrives.

Setup:
1. Shiprocket → Settings → API → **Add New API User** (a different email from
   your login). Copy its password.
2. Shiprocket → Settings → Pickup Addresses: note the pickup location's name.
3. Supabase → Edge Functions → Secrets: `SHIPROCKET_EMAIL` (the API user's
   email), `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP` (the pickup location's
   name) and `SHIPPING_WEBHOOK_TOKEN` (a long random string you make up).
4. Shiprocket → Settings → API → **Webhooks**: URL
   `https://pzqxbqxdpdfcfeggxowk.supabase.co/functions/v1/parcel-updates`,
   security token = the same `SHIPPING_WEBHOOK_TOKEN`, toggle on.
