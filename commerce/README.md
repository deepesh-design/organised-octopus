# Organised Octopus commerce

The website stays on GitHub Pages. Run this separate Node 24 service behind HTTPS with a persistent disk for SQLite. Use one service instance, back up the database, and configure rate limits on public order creation at the proxy before opening checkout. Do not collect or log payment card details. The delivery form currently serves India and the server charges in INR. Set a flat delivery fee in paise and set catalogue prices inclusive of any applicable taxes. The service does not calculate tax or shipping rates.

## Connect providers

1. Deploy the Dockerfile with this folder as the build context, a writable persistent disk at /data, and environment variables from .env.example. For a local run, set COMMERCE_DB to a writable path and run `node --env-file=.env server.mjs` from this folder.
2. In Razorpay Test Mode, configure checkout keys and a separate webhook secret. Enable automatic capture and subscribe the HTTPS endpoint /razorpay/webhook to payment.captured. Set the three Razorpay variables in the host's secret settings. The storefront sees the public Key ID only.
3. Verify your sending domain in Resend and set RESEND_API_KEY and ORDER_EMAIL_FROM on the host. The outbox retries delivery for 23 hours using provider idempotency keys. Inspect older unsent entries before retrying them.
4. On a preview copy of the website, set the API URL at the top of assets/commerce.js to the service's HTTPS origin and allow the preview origin with STOREFRONT_ORIGIN. Set one product's test price and test stock. Verify checkout, webhook confirmation, fulfillment and both emails. Test-mode stock belongs in a separate database from live stock.
5. Set the production API URL only after the service is ready. Prices and in-stock quantities are enabled per product. All 15 products start at zero stock with no price configured.

## Store operations

Run the commands against the same database as the service. Set the same STOREFRONT_ORIGIN when marking orders shipped. The first origin in that setting is used in tracking emails.

```sh
node admin.mjs catalog
node admin.mjs set-product PRODUCT_SLUG PRICE_PAISE AVAILABLE_UNITS
node admin.mjs orders
node admin.mjs order ORDER_ID
node admin.mjs ship ORDER_ID https://carrier.example/tracking/123
node admin.mjs email-queue
```

Checkout reserves available units before it creates the Razorpay order. Reconcile pending orders with the Razorpay dashboard before raising stock, including orders where a gateway call timed out. Pending orders are deliberately not automatically restocked because a customer could still complete the payment. Capture and shipping each queue one email with a private order link. Only the merchant can mark an order shipped, using the tracking URL provided by the carrier.

The next operations to add are a browser admin, carrier integration, refunds with inventory adjustment, and marketing automations with opt-in. Transactional emails are implemented here independently of marketing. No customer subscriptions or marketing emails are sent by this service.

## Cloudflare staging

The Cloudflare deployment uses a SQLite-backed Durable Object so stock reservations, payments and the email outbox can keep their existing transactions. Wrangler creates the storage through the migration in wrangler.jsonc. A two-minute Cron Trigger processes the mail queue.

From commerce/, authenticate Wrangler and deploy:

```sh
npx wrangler deploy
```

Set the staging secrets with `npx wrangler secret put NAME`. Use Razorpay **Test Mode** keys, a separate webhook secret, and a randomly generated COMMERCE_ADMIN_TOKEN. Configure SHIPPING_PAISE and the preview origin in wrangler.jsonc. Set Resend secrets when using a verified sender. Test email delivery with an address you control. This Worker accepts Test Mode keys only and uses an independent staging database.

The staging merchant endpoint is POST /admin with JSON and an Authorization bearer token. Actions are `orders`, `order` with `id`, `set-product` with `slug`, `price` in paise and `stock`, and `ship` with `id` and `tracking`. Keep the merchant token in a secure credential store. For local storefront preview, serve the site at http://127.0.0.1:8000 and set the API URL in assets/commerce.js in the preview copy.
