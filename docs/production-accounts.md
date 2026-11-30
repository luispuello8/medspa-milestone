# Turning on sign-in and saved plans on production

**Status on November 29, 2026: steps 1 to 3 are done on the branch `claude/project-reset`. Nothing is deployed.** Production is still a static site until the founder says "publish". Staging already runs everything described here.

## What changes for a visitor

Today on `medspamilestone.com` her plan lives only in her browser. After this, she can save it with her email, reopen it on another device with a private link, get her plan and opening guide by email, and send a setup request. Document upload and renewal reminders by email are built on top of this and are not built yet.

## Steps, in order

Each step is a separate command. Production deploys happen only when the founder says "publish".

1. **Done.** The production database `medspa-milestone-plan` exists.
2. **Done.** Migrations 0001 to 0004 are applied to it. It is empty.
3. **Done on the branch, not deployed.** `wrangler.jsonc` now has the same shape as `wrangler.plan-staging.jsonc`, with an empty `TURNSTILE_SITE_KEY`. A dry run builds cleanly:
   - `"main": "./server/plan-worker.mjs"`
   - `"assets"`: add `"binding": "ASSETS"` and `"run_worker_first": ["/api/*", "/assessment.html", "/assessment"]`, keep `"not_found_handling": "404-page"`
   - `"d1_databases"`: binding `DB`, the new database, `migrations_dir: server/migrations`
   - `"vars"`: `PLAN_ORIGIN` = `https://medspamilestone.com`, `PLAN_FROM_EMAIL` = the sender already verified for staging, `TURNSTILE_SITE_KEY` = the production key from step 4, and the three switches (`PLAN_EXECUTION_GATE`, `STRIPE_CHECKOUT_MODE`, `PLAN_FOLLOWUP_MODE`) all `off`
   - keep both custom-domain routes
4. **Founder, in the Cloudflare dashboard:** Turnstile, add a widget for the hostname `medspamilestone.com` (Managed mode). The site key is public and goes into the config. The secret goes into step 6.
5. **Publish** (founder says "publish"): fast-forward `master`, deploy, verify both domains, tag.
6. **Secrets on the production Worker**, typed by the founder with `wrangler secret put NAME`: `TURNSTILE_SECRET`, `RESEND_API_KEY` (a sending-only key), `SETUP_REQUEST_EMAIL` (the inbox for "Ask us to set it up"). `RATE_PEPPER` is random and can be generated on the founder's machine without being shown.
7. **Check on the live site:** request a plan link with a real inbox, open it, change something, reopen on a second device, download the report, send one setup request.

Until steps 4 and 6 are complete, `/api/plan/status` reports the service as unavailable and the site behaves exactly as the static site does today. Nothing half-works.

## Things to know

- `www.medspamilestone.com` serves the same pages, but saved plans work on `medspamilestone.com` only, because the sign-in cookie and the origin check are tied to one address. Redirecting `www` to the main address avoids confusion.
- The server keeps: her email, her answers, her progress, and hashed one-time links. It does not keep her notes, practice name or the names of other providers; those stay in her browser.
- Before real customers save plans, the privacy notice needs to say this plainly. The brief lists a lawyer's review as open.
- Rolling back is one deploy of the previous `wrangler.jsonc`. The database can stay; nothing reads it without the Worker.

## Not part of this step

- **Document upload** needs a private file bucket, a size and type limit, deletion on request, and one new table. Sensitive documents (licenses, insurance) raise the bar on the privacy notice.
- **Renewal reminders by email** need her opt-in, an unsubscribe link, a postal address in each email, a daily schedule, and one new table to avoid sending twice.
