# mettr for Shopify

mettr's Shopify app: a store's live traffic, products viewed, carts and
checkouts from its storefront, and every paid order and refund, on a
[mettr](https://mettr.app) dashboard. Merchants install it from the Shopify
App Store and pay through Shopify.

This repository holds the app's configuration (`shopify.app.toml`) and its
web pixel (`extensions/mettr-pixel`). The app's backend is mettr itself:

- `https://mettr.app/shopify`: the page in the store's admin. It checks the
  ID token the admin gives, exchanges it for an access token, makes the web
  pixel with the linked site's public key, and drops the token. No access
  token is ever kept.
- `https://mettr.app/shopify/connect/{store}`: where someone of a mettr team
  links the store to one of the team's sites, or a new one (a signed link
  from the page above).
- `https://mettr.app/shopify/webhooks`: orders and refunds (as revenue),
  App Pricing's subscription (the team's plan), uninstall, and the privacy
  webhooks; each checked by its HMAC first.

## What it sends

- From the web pixel, for each standard event with the visitor's consent to
  analytics where the store asks for it: `pageview`, and the events
  `product_viewed`, `collection_viewed`, `search_submitted` (never the
  words), `cart_viewed`, `add_to_cart`, `remove_from_cart`,
  `checkout_started` and `checkout_completed`, with the product's title and
  quantity. Nothing of the customer.
- From the webhooks: each paid order as revenue (its subtotal after
  discounts, before tax and shipping), each refund as revenue below zero.

## Setting it up (once)

1. In the Dev Dashboard, create the app; put its client id in
   `shopify.app.toml` and its client id and secret in mettr's
   `SHOPIFY_CLIENT_ID` and `SHOPIFY_CLIENT_SECRET`.
2. `npm install`, then `npx shopify app deploy` sends the configuration and
   the pixel.
3. In the Partner Dashboard, Shopify App Pricing: a free plan, and plans
   with the handles `pro` and `business` (mettr reads the handle).
4. Protected customer data: request access to orders at level 1 (mettr
   reads amounts only; its order webhooks ask for no customer field).

## Development

```bash
npm install
npm run typecheck
npm test          # 100% coverage
```

## License

MIT.
