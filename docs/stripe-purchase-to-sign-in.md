# Buy on the sales page, then sign in by email

Status: Stripe side set up on December 9, 2026. App side not built yet. Founder asked for a full test of the loop on the test site before anything goes live.

## The loop she experiences

1. She taps "Build my opening plan · $89" on `/start`.
2. Stripe checkout (Payment Link). She pays with Apple Pay, Google Pay or a card and enters her email.
3. Stripe sends her to `https://test.medspamilestone.com/welcome?session_id={CHECKOUT_SESSION_ID}`.
4. `/welcome` says "You're in. Check your email for your sign-in link." (no password).
5. Our worker hears `checkout.session.completed` from Stripe, gives that email 12 months of access, and sends the sign-in email.
6. She taps the link and lands in the app, signed in. Her email is her login.

No assessment is needed first. That is the difference from the existing `server/test-checkout.mjs` path, which starts from an assessment plan.

## What exists in Stripe

| | Test (sandbox) | Live |
| --- | --- | --- |
| Account | `acct_1UkmGC7b6O4DkM3L` ("MedSpa Milestone" sandbox) | `acct_1ROf0JGE6qh52vJp` |
| Product | `prod_VmKxbpcA3IGp9Y` | `prod_VmJpEYLXBnNQsS` |
| Price ($89 one-time) | `price_1UkmHt7b6O4DkM3LdDXbvO8y` | `price_1UklBrGE6qh52vJp0vkUTk6p` |
| Payment Link | `plink_1UkmHw7b6O4DkM3LHzAtk6UR` | `plink_1Ukla7GE6qh52vJpaCtW7KcP` |
| Link URL | `https://buy.stripe.com/test_cNi7sEcMw9A0a0XeFb83C00` | `https://buy.stripe.com/bJebJ12PH7BDa765II1Nu00` |
| After paying | Redirect to `test.medspamilestone.com/welcome?session_id=...` | Stripe's own confirmation page ("check your email"). Switch to a redirect to `medspamilestone.com/welcome` when the live loop is ready. |

Both links create a Stripe Customer, allow promotion codes, collect email, and use the brand colors. No tax yet (founder is getting a free Rhode Island permit; then turn on Stripe Tax for RI).

## What to build (test environment first)

1. **Webhook endpoint** in the worker for `checkout.session.completed` (and `charge.refunded`). Verify the Stripe signature. Accept only test-mode events on the test environment, the way `server/test-checkout.mjs` already refuses live keys and events. Ignore sessions whose line item is not the price above.
2. **Grant access** idempotently by `session.id`: store the email (lowercased), Stripe customer id, session id, paid date and an access end date 365 days later. A repeated event changes nothing.
3. **Send the sign-in email** with the existing Resend setup. One-time, short-lived link. Reuse the existing email and link patterns where they fit.
4. **`/welcome` page**: reads `session_id`, asks the worker if that session is paid (server-side lookup, never trust the URL alone), then shows "You're in. Check your email." with a resend button and the support address info@medspamilestone.com. Same look as the sales page; 5th-grade copy; no em dashes.
5. **Refunds**: on `charge.refunded` for a full refund, end that access. (The page promises a 14-day money-back guarantee.)
6. **Sales page**: on the test site only, point `STRIPE_LINK` in `public/start.html` at the test link above. Keep the live page on its current fallback until the live loop passes.

## Secrets (never in the repo or chat)

Set as Cloudflare secrets on the test environment, from the sandbox Dashboard:

- `STRIPE_TEST_SECRET`: the sandbox secret key (`sk_test_...`).
- `STRIPE_TEST_WEBHOOK_SECRET`: from the webhook endpoint you add in the sandbox (`whsec_...`).
- Non-secret config: `STRIPE_TEST_PRICE_ID=price_1UkmHt7b6O4DkM3LdDXbvO8y`, `STRIPE_TEST_AMOUNT_CENTS=8900`, `STRIPE_TEST_ACCESS_DAYS=365`.

## Done means

Founder, on his phone, on the test site: opens `/start`, taps buy, pays with test card `4242 4242 4242 4242` (any future date, any CVC), lands on `/welcome`, gets the email, taps the link, and is inside the app with 12 months of access. Then a test refund in the sandbox ends that access. Record it in `docs/deploys.md` and `docs/handoff.md`.

## Before live

Same build with live keys on production, live link switched to redirect to `/welcome`, one real purchase and refund by the founder. Stripe is reviewing the website (business URL pending verification, due December 23, 2026), so production needs the sales page, refund policy, contact, terms of service and privacy policy pages live before then.
