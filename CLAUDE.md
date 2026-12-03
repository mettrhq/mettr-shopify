# CLAUDE.md

mettr's Shopify app (mettr is always lower case). Part of the mettr project
folder (`~/Projects/mettr`): the app's backend is `../www` (`App\Shopify`,
`ShopifyAppController`, `ShopifyConnectController`,
`Api\ShopifyWebhookController`; read its CLAUDE.md and `docs/spec.md`,
section 6, Shopify). This repo holds only `shopify.app.toml` and the web
pixel, deployed with `shopify app deploy` by the user.

- Public, MIT. Repo `mettrhq/mettr-shopify`.
- No access token is kept anywhere: www exchanges the admin's ID token each
  time the app's page opens (expiring offline token, as Shopify requires of
  apps made since December 2026), uses it for the store's details and the
  pixel, and drops it. Anything that would need a token outside that
  moment needs a decision first.
- The pixel (`extensions/mettr-pixel/src`): `events.ts` maps Shopify's
  standard events to mettr's (public types only: pageview, event) and
  sends as the browser script does (text/plain, keepalive); `pixel.ts`
  reads its settings (`key`, `endpoint`, set by www through
  `webPixelCreate`). Revenue never comes from the pixel: paid orders come
  by webhook, which a visitor cannot forge.
- Webhook topics and `include_fields` here must match what
  `App\Shopify\ShopifyWebhooks` reads. Plans: App Pricing handles `pro` and
  `business` = `App\Enums\Plan` values.
- Gates: `npm run typecheck`, `npm test` (Vitest, 100% coverage).

## Working with the user

Same rules as the app: reply in Russian; code, docs and commits in English;
never `git push`, publish or deploy; commit on `main` after each logical
block, Conventional Commits, no Claude attribution; Edit tool for edits.
