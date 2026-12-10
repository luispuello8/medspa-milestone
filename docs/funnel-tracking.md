# Funnel tracking (/start sales page)

Build 199. Owner: Claude (conversion role). Target: 6% of /start visitors buy at $89. That is a goal to test, not a result. Quote it only next to real numbers.

## The steps

| # | Step | Where it is counted | Event or record |
|---|------|---------------------|-----------------|
| 1 | Visit /start | Umami | page view (with `src`, `device`) |
| 2 | Uses the calculator | Umami | `demo-use` (`what`: slider or practice), once per visit |
| 3a | Asks for the free Mini Plan | Umami | `cta-click` button `mini-plan-open` |
| 3b | Mini Plan sent | Umami + D1 | `mini-plan-sent` (`practice`, `tips`); a row in `mini_plan_leads` |
| 4 | Starts checkout | Umami | `checkout-start` (`button` = which buy button) |
| 5 | Pays | D1 (the truth) + Umami | a row in `purchases` from the signed Stripe webhook; `purchase` on /welcome |
| 6 | Starts onboarding | Umami | `onboarding-start` on /welcome |
| 7 | Plan saved to her account | D1 + Umami | `purchases.plan_id`; `plan-saved` in the app |

Every Umami event carries `src` (from `?src=` or `?utm_source=`, kept for the visit) and `device` (phone under 640 px wide, tablet under 1024 px, else desktop).
Money numbers come from D1, never from Umami: ad blockers hide some browser events, and a webhook cannot be blocked.

## Where `src` comes from

- Links in posts and ads: `https://medspamilestone.com/start?src=reel01` (lowercase letters, numbers, `-`, `_`, up to 40).
- The Mini Plan email's button: `?src=mini-plan-email`.
- The Starter Opening Plan PDF (footer link, page 7 button and QR): `?src=starter-pdf`.
- Each Decision Library guide's buttons: `?src=guide-<name>` from the guide's `cta.src` (Build 207). Guide events: docs/marketing/analytics.md.
- The buy button sends `src__practice_visits_device` to Stripe as `client_reference_id`, so each purchase row keeps the source, the sample practice, the visits she set and her device.
- Email-assisted purchase: the purchase email asked for a Mini Plan before paying. The funnel script counts these.

## Reading it

- Browser steps (1 to 4, 6): Umami, website `0af066f7-8ec1-4a0a-946f-abbe90c6469d`, filter by hostname (`test.medspamilestone.com` or the website) and by the `src` or `device` property.
- Money steps (3b, 5, 7): `env -u CF_API_TOKEN npm run -s funnel` (last 30 days) or `npm run -s funnel -- 7`. Read-only. Today it reads the test database and test-mode payments only.

## Conversion

Purchase conversion = purchases (D1, not refunded) / unique /start visitors (Umami), same dates, same `src`.
Change one major thing on the page at a time and note the build number and date here, so a change in the rate can be traced to it.

| Date | Build | What changed on /start |
|------|-------|------------------------|
| 2026-12-10 | 196 | First phone screen says what it is |
| 2026-12-10 | 197 | Buy buttons open Stripe (test only) |
| 2026-12-10 | 199 | Free Mini Plan link under the calculator (test only) |
| 2026-12-10 | 201 | Founder story (test only), refund answer, policy links, repeats removed |
| 2026-12-10 | 202 | Mini Plan steps follow her picks (test only) |
| 2026-12-10 | 203 | Free plan becomes a 7-page Starter Opening Plan PDF (test only) |
