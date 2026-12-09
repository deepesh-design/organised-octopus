# Organised Octopus Shopify storefront

This is the Shopify Online Store theme and email templates for the custom Organised Octopus storefront. Shopify will manage the product catalogue, inventory, checkout, orders, customer accounts, fulfilment and tracking. Razorpay and email apps connect from the Shopify admin.

The live `organisedoctopus.com` site remains on GitHub Pages during setup. This theme is a draft until it is previewed and the store owner chooses to publish it and move the domain.

**India launch, app stack, email/promo automations and stock workflows: see [INDIA-AUTOMATIONS.md](INDIA-AUTOMATIONS.md).**

## Included

- `theme/` — Shopify Online Store 2.0 theme with product variants, live inventory states, cart, Shopify checkout, customer accounts/order history, newsletter form and 3D product viewer support.
- `email-templates/` — branded order, shipping, customer account, password reset and abandoned checkout templates.

`data/products-india-import.csv` imports all 15 products as drafts with zero stock and no price. A previous draft contained placeholder prices, weights and stock counts; do not use those values. Add the real product prices and details in Shopify. Keep every product as draft or set its inventory to zero until the owner is ready to sell.

## Connect and preview

From the repository root, after Shopify CLI is installed and authenticated:

```sh
shopify theme push --unpublished --path shopify/theme --store YOUR-STORE.myshopify.com
```

Use the preview link from Shopify to review the theme. Do not publish the theme or move the domain during the preview step.

## Razorpay payments

In Shopify admin, open **Settings → Payments**, add the official Razorpay payment provider/app, and complete its account connection as the Razorpay account owner. Start in test mode and make a test purchase through Shopify checkout. Switch to live processing only after Razorpay has approved the account and the store owner has reviewed the final checkout. Keep payment credentials in the provider's secure Shopify setup; never commit keys or secrets to this repository.

The theme submits orders to Shopify checkout. Razorpay's Shopify integration processes the payment there, so the storefront never handles the Razorpay secret itself.

## Order tracking

Use Shopify's order status page and shipping confirmation notification as the default tracking experience. Add the carrier and tracking number when an order is fulfilled; a fulfillment/shipping app can sync these details automatically if the store uses one. Test that the order page and shipping email show the carrier link before launch.

## Email and automations

1. Set the store's sender email and authenticate the sending domain in Shopify.
2. Add the branded templates in `email-templates/` to the matching Shopify customer notification templates.
3. Use Shopify Messaging for customer email campaigns and built-in marketing automations. Start with welcome and abandoned checkout flows; keep marketing sends limited to customers who opted in.
4. If a third-party email platform is preferred, install it from the Shopify App Store (for example, Klaviyo), connect its Shopify app, and choose which events/lists it owns. Use Shopify Flow for workflows that need to trigger actions in connected apps. Avoid enabling duplicate abandoned-checkout or order emails in both Shopify and the third-party app.
5. Run test orders and newsletter signups to confirm each email is sent once and links resolve to the correct store domain.

## Keep products unavailable until launch

The Shopify product page reads real Shopify inventory and disables add-to-cart when a variant is unavailable. Before previewing with real products, keep them unpublished or set tracked inventory to zero with the inventory policy set to deny additional sales. The current GitHub Pages site also remains marked out of stock until the owner chooses to reopen sales.

## Launch checklist

- Confirm products, variants, prices, weights, taxes, shipping rates and stock in Shopify.
- Confirm Razorpay test checkout, refund path and live account approval.
- Confirm fulfilment/tracking updates and customer notifications.
- Confirm email sender authentication, opt-in handling and automation ownership.
- Review the unpublished theme and approve publishing.
- Only after approval, publish the theme and point `organisedoctopus.com` to Shopify. GitHub Pages can remain available until the domain move is complete.
