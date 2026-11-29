# Personalized assessment → own practice workspace (preview v2)

## Founder direction
The assessment is both recommendation and onboarding. Every answer should improve the free guidance or configure the same workspace. We sell clarity and execution, not a generic demo. Read the latest outcome-first alignment in PRODUCT-BRIEF.md before expanding this work.

## Review this version
Open /assessment.html on a local static preview of this branch. Do not replace the approved homepage CTA until the production personalized path is ready. The existing homepage and sample demo are unchanged. The implementation reuses the previous browser-local launch workspace and adds the personalization layer.

### Implemented
- One question at a time, warm light cards, adaptive follow-ups, progress indicator, service multi-select (Still deciding is exclusive). Profile includes stage, intended state, role, team, existing room items, supplier progress, tools, named existing practice platform, budget and opening goal.
- All answers populate the same workspace. On completion, the first view is the personalized plan inside the application, not a standalone generic report.
- Service-specific purchasing and review tasks, existing equipment recognition, existing software review, basic team tasks and relevant cost categories.
- Costs include startup, monthly overhead, and service-related recurring items. User-entered estimates, quotes, or actual amounts; blank amounts remain unknown. Microneedling device ownership changes the upfront line; pack price × the owner's estimated monthly pack purchases produces a monthly planning amount. No clinical usage instructions, prices or treatment quantities supplied.
- Purchase records feed the opening-cost summary; owned/skipped items are excluded from prospective costs. Avoid duplicate expense entries. Monthly equivalents are not a dated cash forecast.
- Edit answers with prefilled values; affected completed tasks reopen for review, unaffected work remains. Cancel restores previous answers. Inactive service cost records are excluded from totals but retained locally.
- Consolidated free web result and downloadable PDF snapshot, including the current cost summary. This is a browser-local preview with no login or payment. The new storage key is mm-launch-preview-v2; older preview data is separate and not migrated.
- Lightweight fade/slide styling with reduced-motion support.

### Checks completed
JavaScript source compilation, eight initial model assertions (profile variants, exclusive choice, existing software, costs, owned device, removed service and reconciliation), and simulated DOM/event tests (assessment completion, cost entry, same totals on results, saved task, reload, service removal and unchanged task progress). Simulated tests are not real browser layout/accessibility testing.

### Remaining
Real browser testing at mobile/tablet/desktop widths, keyboard and reduced-motion tests, PDF rendering/printing, reviewed vendor/product catalogues, model-specific equipment and software capability guidance, state-specific reviewed rules, finer cost and quote provenance, inventory and payment timing, email design/delivery, secure cross-device access, account and paid entitlements. No production readiness, complete cost estimate, professional approval or legal compliance claim. Do not collect patient data.

### Acceptance test for the next review
1. Open assessment, choose facials and microneedling, a prospective device, and an existing practice platform.
2. Complete the questions; verify the personalized workspace and that the platform is retained.
3. In Costs enter a fictional pack quote of $120 and three packs/month; verify $360/month in both Costs and My plan (test inputs only).
4. Mark an unrelated task complete, reload, confirm progress remains.
5. Edit the assessment to remove microneedling, confirm its active cost/task rows disappear while the unrelated completion remains. Restore the service, check prior records and review outstanding quotes.
6. Test both device ownership alternatives, empty vs explicit zero, cancel edits, existing purchases, and no horizontal overflow. Verify the PDF and existing homepage demo remain usable.

No deployment performed.

## Founder refinement — compact assessment and operating costs
The owner wants a sleek, short visual experience, not a full-page questionnaire or a long wall of results. Use the branded ascending stairs to make assessment progress visible. Each completed step illuminates more of the gold staircase; the destination star lights at 100%. Adaptive question counts are reflected in the visible progress. Respect reduced motion. The website itself remains unchanged.

Implemented in the same PR: a compact light assessment frame (max 640px), two-column choices when space permits, animated progress with accessible values, a smaller results screen with one next action and direct links to purchases, digital foundation, roadmap and review questions. All recommendations remain available in a single expandable section and the downloadable PDF. Cost editing uses expandable rows rather than a long wall of forms.

Monthly overhead rows now support monthly, quarterly and annual bill frequencies, with a separately recorded optional payment date. The summary normalizes recurring commitments to monthly equivalents. The Costs and Today screens list the next recorded payment dates and actual bill amounts (or an estimated monthly purchase amount for pack-based entries). Blank remains unknown; explicit zero is allowed. No automatic recurrence, payment processing, reminders or cash-flow forecast is implemented.

Additional checks: four model conditions (annual bill normalization, full bill amount and due date, explicit zero, owned device exclusion) and 13 simulated UI assertions passed on the revised version, covering assessment staircase progress, exclusive choices, result tiles, shared cost totals, annual billing, Today payment visibility, persistence and service removal. These are simulated event/markup checks, not visual browser tests. Browser layout, keyboard, PDF rendering and reduced-motion visual checks are still required before release. Secure cross-device accounts, email, verified recommendation catalogue and paid access remain outstanding.

For the next development phase: connect secure plan persistence, transactional results email and opt-in segmented follow-ups, then paid entitlements; build out reviewed supplier/device/software catalogue and state-specific question pathways. Keep the recommendation output free and transparent. Do not describe the current preview as the completed paid product.

## Integrated preview / staging build — latest status

- The compact assessment builds the user's personalized workspace. Purchases, Digital foundation, and Costs now include linked research, eight initial source-backed vendor entries, recorded quote/status fields, monthly-equivalent costs, due dates, a microneedling what-if comparison, and a software comparison. Catalogue entries are starting points, not endorsements or guarantees; unpriced amounts remain unknown. PDF output includes relevant research sources. The public landing page is unchanged.
- An optional Worker/D1 service can persist only allowlisted assessment answers and structured task, purchase, vendor and cost records. Free text, clinical data, custom tasks and notes are intentionally excluded from cloud snapshots; they are local only. One-time emailed links, hashed session tokens, anti-abuse checks and optimistic revision/plan-ID binding are implemented in source. Service requires real staging bindings, sender, Turnstile and secrets. It has not been deployed or exercised against those services.
- Free recommendations are readable without payment. A test-mode-only server-owned entitlement can restrict ongoing online execution saves. Stripe sandbox source requires explicit test-mode configuration and a test price, validates signed payment webhooks and order identity, and includes refund/dispute revocation logic. Checkout is off by default, rejects live keys/events, and has not been exercised with Stripe. One test order per plan; expired checkout recovery, repeat purchases, multi-plan recovery, lifecycle and production financial terms remain to be designed/tested. The test access duration is configurable and is not the final commercial offer.
- Stage-specific day 2/4/7 follow-up copy and opt-in/upgrade/unsubscribe suppression policy are present; no marketing subscription, scheduled sends or deep-link dispatch are connected. Do not send until consent capture, unsubscribe, suppression, sender compliance and actual delivery integration are verified.

### Verification and release checklist

Completed in this session: JavaScript syntax checks on nine application/server scripts; 15 combined model/simulated UI assertions for assessment, vendor relevance/status, costs and restored records; four catalogue checks, server snapshot allowlist checks, five entitlement checks and eight checkout configuration/fulfillment guard checks. A reproducible Node test file is at `tests/personalized-workspace.test.mjs`; run `node --test tests/personalized-workspace.test.mjs` in the checked-out repository. The committed Node suite was syntax-checked, not executed in Node here. Previous simulated assertions are not a real browser or integration test.

Before any release:
1. Review the app in an actual browser at mobile/tablet/desktop sizes, keyboard, reduced motion, PDF printing, and complete flows with real prospective owners. Validate recommendations and supplier choices; expand reviewed jurisdiction-specific and vendor/quote catalogue with source dates and professional input.
2. Create a separate staging Worker/D1 database using the example config (replace placeholders, apply all migrations, set secrets outside the repository). Verify email delivery, Turnstile, one-time links, cross-account and stale revision protections, expiry, data deletion/retention and backup/recovery. No patient information.
3. Only after step 2, enable test entitlement and Stripe test configuration. Test successful, failed, canceled, expired, duplicate, out-of-order and refunded/disputed payments and verify that free results stay readable. No live Stripe credentials. Final access duration, terms/refund/privacy, pricing and paid execution scope require approval before production. Add reliable multi-plan recovery and operational safeguards.
4. Finish consent-driven email delivery and paid-workspace data coverage. Verify real provider behavior and complete end-to-end acceptance. Do not change the public CTA or deploy until the personalized path is ready.

Status: working local preview plus unconfigured staging implementation. Not a finished production release; no deployment or live charges.

## Financial protection and follow-up staging update
- Founder supplied Google AI industry observations and explicitly requested no change to direction. Captured them, unverified numeric claims, and unselected business models in [industry knowledge](industry-knowledge-cost-protection.md), linked from PRODUCT-BRIEF. Existing offer and landing page remain unchanged.
- Existing Digital foundation now supports aggregate software overhead OR an itemized tool ledger (one entry per category in this preview), fixed/per-seat/combined billing, monthly/quarterly/annual cadence, actual next bill date, and proposed seat count. The ledger replaces the aggregate line, not adds to it. Overlap warnings are based on capabilities the owner marked as confirmed. Quotes are user inputs, not invented industry benchmarks. Mode and valid structured records persist in supported saved-plan snapshots.
- Transactional plan email includes selected services and one relevant action. Stage/location-specific follow-up content, separate verified-session opt-in/opt-out, one-click opt-out token, bounded due windows, at-most-once attempt records, payment suppression, and one-time email links to allowlisted workspace views are implemented in staging source. Migration 0004 is required. Only one explicit allowlisted test address is supported, with PLAN_FOLLOWUP_MODE=test and configured PLAN_FOLLOWUP_TEST_EMAIL and PLAN_FOLLOWUP_ADDRESS. Default is off; example config deliberately has no cron. No messages have been sent, and no live customer marketing is enabled. An ambiguous send is not retried automatically; operator reconciliation is necessary.
- Optional cron can be configured on the separate staging Worker after tests (see https://developers.cloudflare.com/workers/configuration/cron-triggers/ and https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/). Resend email idempotency is documented at https://resend.com/blog/engineering-idempotency-keys. Verify custom unsubscribe headers, disabled click/open tracking for bearer links, verified sender, postal address, email delivery and real provider behavior; confirm that unsubscribes and purchase suppress later sends. An already in-flight email cannot be recalled. Before production, design durable consent versioning, provider suppression/bounce processing, retention/deletion, full multi-plan/account recovery and data coverage. Do not enable live payments or production marketing yet.

Checks performed in this session: 10 subscription-model conditions, 13 simulated UI assertions, structured snapshot validation, 11 follow-up guards, personalized email copy, JavaScript syntax and Worker export/disabled scheduler shape. Extended committed Node test suite; not executed in a real Node/Worker runtime here. Staging and mobile/desktop browser tests, PDF rendering, email delivery, D1 migration execution, authenticated cross-device restores and Stripe test checkout remain release blockers. No production deployment.
