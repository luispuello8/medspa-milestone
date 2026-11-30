# Knowledge operations v1: research, audit, discovery and review

**Branch:** `chatgpt/knowledge-operations`, based on `claude/engine-consolidation` (b8f68aa). Internal development only. No merge, deployment, canonical research promotion or customer state changes.

## What exists

- Existing `scripts/verify-research.mjs` is still the single browser runner.
- `scripts/audit.mjs`: record-specific verification dates, no false unchanged result from missing observations, typed observation keys, conservative named menu price and duration evidence.
- `scripts/knowledge-operations.mjs`: per-treatment research coverage indicators, review queue, append-only reviewer decisions, scoped evidence comparison, catalog discovery and JSON-LD product observation deltas.
- `knowledge/research/monitoring.json`: 18 field-specific watches, five discovery roots, six product-page structured metadata configurations. The combined index is 150 distinct URLs on library.4. The first live browser run must establish discovery and structured baselines.
- `scripts/knowledge-report.mjs` and `scripts/knowledge-center.mjs`: self-contained, filterable internal HTML/JSON reports, never served from public/.
- `knowledge/research/reviews/decisions.json`: review history. Review does not automatically update the library.
- `.github/workflows/knowledge-audit.yml`: read-only monthly CI audit, first day of month at 12:17 UTC, manual dispatch, attempts to retrieve most recent successful artifact for same branch. Retention 90 days. Scheduled execution activates only after workflow is reviewed and on default branch, and Actions is enabled. No CI run has been observed.
- `design/research/knowledge-expansion-pass-1.json`: 40 public-source entries, 20 identity/product candidates, 10 draft menu observations, 11 proposed treatment IDs. Not a canonical library release. No medication purchase links, treatment protocols or dose computations.

## Operating cycle

1. Run existing browser verifier. It reads canonical library and vendor ledger, merges monitor targets by URL, and writes a new timestamped audit report. Previous successful discovery/metadata baselines survive interrupted runs without pretending to be current.
2. Generate the internal Knowledge Center. Read recorded events, distinct source counts, field-level coverage, newly observed/missing links and merchant metadata changes. A missing link is not discontinuation. JSON-LD price is not automatically a regular, professional or delivered price.
3. Review changed, moved, blocked and stale records. A known quote-only or account-only record without a numeric price is not an automatic failure. Inspect unverified structured candidates, official advisories and supplier policies.
4. Record reviewer name, date, disposition and reason. Confirmation needs exact evidence plus source. Corrections/holds/retirements are still pending canonical change. Keep history append-only; use a single writer and review PR.
5. Review proposed record edits using existing library/ledger IDs and compiler/validator. Do not change old customer purchases, historical costs, quoted terms or assessment answers.
6. Release reviewed changes only, after tests and independent review. Archive the audit and its review decisions under the existing research audits/reviews paths; do this before CI artifact expiry. Human-reviewed publication remains Claude's responsibility. Do not auto-publish.
7. Repeat monthly. Search beyond the watched pages for new relevant options; add scoped sources and reviewed records rather than grow a second catalog. Safety notices need prompt review, not a wait until the next monthly cycle.

## Running locally

Install Playwright Core and a supported browser in the existing local environment. Set `PW` to the node_modules directory and `PW_CHANNEL` to the browser channel (existing Windows configuration uses msedge, workflow uses chromium).

```sh
npm test
npm run guide:check
npm run research:audit
npm run research:report -- --audit research-output/audit.json
# After a previous run, pass its complete report as the comparison baseline:
npm run research:audit -- --previous prior-audit.json
```

Open `research-output/knowledge-center.html` locally. The companion website does not expose it.

To record a review, create a JSON document containing eventId, disposition (confirm / correction-needed / hold / retire / unresolved), reviewedBy, reviewedOn (YYYY-MM-DD), reason, and evidence (array of objects with url and shows for confirmation). Then:

```sh
node scripts/knowledge-center.mjs --audit research-output/audit.json --review review-input.json
```

The command appends a decision to the review history. Re-running the report reflects it; a canonical data change still requires its own reviewed commit. Prior runs and old review entries are not overwritten.

## Quality rules

- Every subject must have a canonical identity and explicit relationships. No ranking affordability from marketing, no automatic substitutes, no forced tier.
- Preserve regular vs promotional vs retail vs wholesale vs financing vs quote-only, exact SKU/model, market, unit and dates. Unknown is not zero. Professional account terms are not legal authorization.
- Clinical/regulatory sources are separate from commercial evidence. Validate state, role, treatment, facility and date; no national blanket authorization. No clinical protocols or prescription procurement guidance.
- Menu price observations must keep duration, treatment identity, area, product brand and billing basis distinct. Existing engine handles single-visit prices only; per-unit / per-syringe / minimum quantities need explicit future contract before promotion. Do not convert botulinum toxin units across brands.
- Every added record is a draft until independent source verification and review. Local approved imagery only; no invented branded photos.
- Catalog snapshots observe only configured public same-origin links; pagination/lazy loading or blocked pages can leave a source incomplete. Do not infer all new products or full inventory.
- Body-scope contains watches are presence checks. The exact-mode comparator exists but production field selectors must be calibrated in a real browser. Merchant metadata changes in descriptions/offers/identities are candidates, not a semantic determination of contents, compatibility or current normal price.
- Coverage flags describe explicit evidence, not completion/readiness. Equipment may not be applicable; do not treat a missing equipment link as a mandate to purchase.
- A moved or blocked source does not advance a verification date. The existing monthly audit historical baseline remains intact.

## Review evidence

Ran the committed old research-audit tests and new knowledge-operations tests against the actual library.4, ledger, guide, baseline audit, and monitoring configuration in an isolated JavaScript assertion harness. 16 cases, 244 assertions, zero failures. The two CLI scripts passed syntax checks in the same harness. Generated the internal HTML from the actual November baseline; it contains four published events needing review (MMV-029, 054, 055, 059), not a newly executed audit. No full npm run, actual browser crawl, GitHub Actions job, browser dashboard layout check or scheduled CI execution has occurred in this environment.

## Claude handoff / remaining gates

- Review new audit code and test using Node and an actual browser. Expect additional review findings because named menu matching is intentionally stricter. Do not auto-clear discrepancies.
- Calibrate catalog scopes and product metadata on first successful live run, then compare a second run. Add sources and field scopes incrementally.
- Review expansion pass 1 and prior lean verification file `design/research/candle-01-lean-verification.json` on `chatgpt/candle-01-relational-research`. Promote only supported facts through the existing schema.
- Recheck the legacy guide.supplies mappings for Glownar model-specific consumables against reviewed exact model documentation; broad mappings must not become exact compatibility claims.
- Remaining industry coverage: exact US injectable variants and official regulatory IDs, independent peel supplier research and quotes, dermaplaning requirements, additional facial methods, RF/laser/body/regenerative device categories, professional and state requirements, comparable prices, authorized asset usage. These are not complete today.
- Continue Candle 01 integration on its separate branch. No customer screens, engine schema or runtime catalog changed here.
- Review/merge the workflow through normal release control; verify Actions configuration. A schedule committed on this branch is not an active repository schedule. Archive reports monthly.
