# Staging environment (Claude, November 28, 2026)

> **Since November 30, 2026 this environment is "test", at https://test.medspamilestone.com.** Its home address opens the application, and it is deployed by pushing to the `test` branch. Rules: [working-agreement.md](working-agreement.md). The rest of this page is the record of how it was set up. One step is owed for the new address: add the hostname `test.medspamilestone.com` to the Turnstile widget, or "send me a link" fails its bot check there.

Separate from production. `wrangler.jsonc` and medspamilestone.com are untouched.

| Piece | Status |
|---|---|
| Staging Worker | `medspa-milestone-plan-staging`, live at https://medspa-milestone-plan-staging.luispuello8.workers.dev |
| Config | `wrangler.plan-staging.jsonc` (real IDs, no secrets). Deploy with `wrangler deploy -c wrangler.plan-staging.jsonc` |
| D1 database | `medspa-milestone-plan-staging` (`bc72d440-d784-400f-ac49-82b5d00b2b22`), migrations 0001–0004 applied remotely |
| Secrets set | `RATE_PEPPER` (random, generated on Lu's machine, never printed) |
| Configured | Turnstile and Resend (November 29, 2026) |
| Still open | The founder's real-inbox email test; Stripe test account; `SETUP_REQUEST_EMAIL` secret (the inbox that receives "Ask us to set it up" requests). Set it with `wrangler secret put SETUP_REQUEST_EMAIL -c wrangler.plan-staging.jsonc` |
| Switches | `PLAN_EXECUTION_GATE`, `STRIPE_CHECKOUT_MODE`, `PLAN_FOLLOWUP_MODE` are all `off` until each service is configured and tested |

## Fix made during setup
Assets serve `/assessment.html` as a redirect to `/assessment`, so the real page was missing the Worker's security headers (`X-Frame-Options: DENY`, `no-referrer`, `no-store`). The Worker now applies them to both paths, and `run_worker_first` includes `/assessment` (also in the example config).

## Browser check on staging
Real Chrome at 390, 820 and 1440 px. ChatGPT's acceptance path: facials + microneedling (device considered), Rhode Island, NP, Aesthetic Record. 16 adaptive questions completed, the workspace opened on the personalized plan, a $120 pack × 3/month showed $360 in Costs, the value survived reload, no console errors and no sideways scrolling. `node --test tests/personalized-workspace.test.mjs`: 5 of 5 pass.

## Manual steps that need Lu's accounts
Secrets are typed by Lu into `wrangler secret put NAME -c wrangler.plan-staging.jsonc` from this folder. They are never pasted into chat or committed.

1. **Turnstile**: Cloudflare dashboard → Turnstile → Add widget for hostname `medspa-milestone-plan-staging.luispuello8.workers.dev`, Managed mode. Site key goes into the config var (public). Secret goes into `TURNSTILE_SECRET`.
2. **Resend**: free account. Add the sending subdomain `send.medspamilestone.com` (keeps the root domain's mail untouched) and add its DNS records in Cloudflare. Create a sending-only API key into `RESEND_API_KEY`. The sender address goes into `PLAN_FROM_EMAIL`. Lu's test recipient and postal address go in as secrets `PLAN_FOLLOWUP_TEST_EMAIL` and `PLAN_FOLLOWUP_ADDRESS`, because the repo is public.
3. **Stripe (test mode only)**: product "Medspa Milestone launch workspace (test)" at $200 one-time. Price ID goes into the config var. The standard `sk_test_` secret key goes into `STRIPE_TEST_SECRET`. Webhook `…/api/plan/test-webhook` listens for `checkout.session.completed`, `charge.refunded` and `charge.dispute.created`; its `whsec_` secret goes into `STRIPE_TEST_WEBHOOK_SECRET`.

After each step: Claude turns on that service's switch, redeploys staging, and runs the matching tests (email link, restore, follow-up opt-in/unsubscribe/suppression; checkout success, cancel, duplicate and refund events).
