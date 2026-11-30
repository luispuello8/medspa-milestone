# Engine V2: decision intelligence — Claude review handoff

**Date:** November 30, 2026  
**Branch:** `chatgpt/engine-v2-decision-intelligence`  
**Base:** `0d1258524f7a5a22562eecec06659f7d5a5a854c` (`chatgpt/plan-review-followup`)  
**Status:** Working first engine slice for independent review. No merge, deployment, public pricing change or Companion UI change.

## Founder direction

Preserve the approved companion experience at /companion: staircase and elegant candles, one decision at a time, practical next actions, real product imagery and understandable motion. The approved staging screen is not present in the accessible Git history for this pass; do not overwrite it with older launch-app layouts. Locate its exact source and reconcile with the review branch first.

The engine should take unnecessary thinking and research off the founder's shoulders. Major decisions deserve contextual comparisons; ordinary items such as linens belong in a flexible room collection, not a five-screen questionnaire. Let the owner bring her own product link or amount without creating a duplicate purchase. Do not confuse shopping progress with legal or clinical readiness. The founder wants thorough review of every interaction, not a rush to finish.

Commercial discussion, not a checkout implementation: proposed founding 50 at $200/year or $35/month; planned regular annual price $500. Renewal protection and regular monthly price still need confirmation. Do not publish pricing or change payment settings in this engine branch.

## Architectural decisions

- Keep `MMEngine.buildPlan`, `MMEngine.summarizeCosts`, `MMEngineAdapter.buildSnapshot`, the versioned knowledge library and shared PDF as the canonical sources. No second cost calculator or recommendation engine.
- `public/launch-decision-intelligence.js` exposes `MMDecision` as an opt-in pure module (CommonJS and browser). It consumes canonical plans and calls the existing cost summarizer and adapter. It performs no I/O, fetching, payment, storage writes or ambient-clock decisions. Callers supply `asOf`.
- Existing plans without custom metadata retain their existing format. The adapter and Worker accept the optional private custom-product list. No automatic customer submissions become published knowledge.
- `knowledge/drafts/decision-options-v2.json` is an explicitly review-only supplementary catalog, NOT part of the immutable 83-record knowledge release and not referenced by the manifest or loaded on existing customer pages. The catalog is a starting example, not a production product list. Review and incorporate it into an approved versioned schema/release before shipping. Do not edit generated `launch-knowledge.js` manually.
- No affiliate field participates in ranking. A recommendation means fit to modeled business criteria, not professional suitability or authorization.

## Files changed

| File | Purpose |
| --- | --- |
| public/launch-decision-intelligence.js | Compare, price evidence, purchasing priority, private products, canonical preview of financial impact |
| knowledge/drafts/decision-options-v2.json | Dated website/booking and treatment-bed comparison examples; not published |
| public/launch-engine-adapter.js | Preserve optional custom product metadata in progress/export; unlink a removed expense without deleting the product |
| server/plan-worker.mjs | Validate bounded private product records, retain them in authenticated plan format, omit them from unverified report snapshots |
| tests/decision-intelligence.test.mjs | 21 regression cases using the canonical engine, adapter, catalog and saved-plan validator |

## API contract and integration

Load the existing model, personalization, knowledge, engine, adapter and the new decision module on the approved Companion route. Browser components should use `MMDecision` with `MMEngine` and `MMEngineAdapter`. Use the trusted catalog delivered by a reviewed release, never an arbitrary client-supplied catalog. The draft file is not a public asset or a claim that it is ready to publish.

### 1. Compare & Decide

```js
const result = MMDecision.compareCatalog(MMEngine, reviewedCatalog, {
  decisionId: 'treatment-bed', goal: 'workflow', asOf: '2026-11-30',
  profile: MMEngineAdapter.profile(snapshot.answers, snapshot.work),
  // Optional additional required capabilities and private comparisons:
  privateCostOverrides: [
    {optionId: 'skinact-elegance', key: 'delivered-bed',
     amount: 650, basis: 'quote', date: '2026-11-30'}
  ]
});
```

The example amount is fictional. A catalog decision supplies required capabilities, allowed goal keys, a comparable cost scope and candidates. For each option the result returns modeled fit, covered/missing/unknown requirements, preferred matches, overlapping confirmed capabilities, source-dated tradeoffs, questions, and a cost scenario. Render the source, scope and verification date and distinguish reference, quote, estimate, missing and expired values.

- Current preference logic is transparent: among alternatives with confirmed modeled requirements, choose a strict preference match advantage only if preferences are known; for cost, require complete comparable modeled costs and a strict lower amount. If evidence is missing, tie, stale, or no valid option, return no recommendation. No arbitrary scores or fabricated pros/cons.
- `compareOptions` is a lower-level trusted-input API. Do not let end users inject vendor facts as research. `compareCatalog` normalizes custom options as customer-reported and derives existing confirmed capabilities from the canonical profile. Add relevant additional requirements when the decision needs them.
- The website comparison is explicitly for website/booking, not an EMR selection. The catalog does not assert clinical suitability. A known existing booking platform can reduce capability gaps, but do not assume its exact plan covers a feature without owner confirmation.
- Private amount overrides must be attached to an explicit option and cost component. They do not alter the shared catalog. An expired quote does not silently become a market price. Zero is permitted only when explicitly entered or when the source supports the stated included component.
- Cost scenarios use canonical monthly equivalents over the chosen horizon. They are not actual billing schedules or complete forecasts. Compare like-for-like scopes and never claim full business savings from partial totals.

### 2. Purchasing priority

```js
const canonical = MMEngineAdapter.buildSnapshot(snapshot, {asOf});
const queue = MMDecision.purchasingQueue(canonical, MMKnowledge,
  MMEngineAdapter.profile(snapshot.answers, snapshot.work));
```

Groups: alreadyHave, review, compare, planned, buyWhenConvenient, later. The policy distinguishes existing assets, ordered items, unresolved review, upgrades, dreamer stage, major devices and simple room supplies. It does not change the canonical item status or waive required confirmations. Each row retains unresolved confirmation and dependency keys. Linens are a flexible collection. Add towel warmers, towels, racks, linens, headbands, blankets and other supplies through the reviewed service/equipment knowledge records; don't generate a universal inventory independent of services.

### 3. Add My Own

```js
const product = {id:'custom:bed-1', decisionId:'treatment-bed',
  title:'My chosen treatment bed', url:'https://vendor.com/product', amount:580};
const draft = MMDecision.addCustomProduct(snapshot, product);
// This is a proposed snapshot; persist only through the real saved-plan flow.
```

Saving metadata alone changes neither canonical budget nor milestone progress. Price is a customer estimate, not actual spending or a shared reference. For a user-selected replacement with a financial consequence, use `previewCustomProductChoice`, supplying the current plan hash, existing included base line ID and a unique expense ID. No metadata field grants regulatory suitability.

The adapter preserves optional `work.engine.customProducts` (max 30). The Worker validates IDs, plain-text names, USD amounts, sanitized HTTPS URLs and linked cost-line IDs. It does not fetch them. Product URLs are stripped of query/fragment, intentionally protecting secrets; the user can record model/variant in the name. Render customer text with escaping/textContent, never HTML injection. If an expense is removed, export retains the product while unlinking it. Old plans remain compatible. Treat the product list as private authenticated-plan data; do not emit it in analytics, logs, email attachments or public reports.

### 4. Canonical financial impact

```js
const before = MMEngineAdapter.buildSnapshot(snapshot, {asOf});
const preview = MMDecision.previewCostChoice(MMEngineAdapter, snapshot, {
  expectedPlanHash: before.hash, baseLineId:'legacy:purchase-chair',
  id:'expense:bed-quote-1', label:'Treatment bed quote',
  amount:625, basis:'quote', date:asOf
}, asOf);
```

This fictional amount is for testing. The returned proposedSnapshot, before/after hashes, selected cost and known/unknown deltas are a preview, not a save. On confirmation, persist the whole proposal using the existing authenticated revision-conflict flow, rebuild the same canonical plan, and show success only after persistence succeeds. Recheck current hash/revision immediately before commit. Reject stale revisions and handle save failures. Use `previewCustomProductChoice` to link private product metadata to the new cost line in the same proposal. Do not add separate duplicate cost rows to make the UI work.

The helper uses existing cost comparison groups when replacing an existing line; a generated unknown cost placeholder is replaced by matching slot/item context. It retains prior quotes and refuses to replace actual purchases or accepted commitments. It requires explicit software coverage and per-use volume where applicable. Quantity-based expenses require review in the existing editor. It rejects proposals if the canonical result cannot include the new selected cost and exclude the replaced line. Record purchases/commitments and receipts through the proper purchase flow; a selected quote never marks a milestone done or says equipment has been received.

### 5. Research learning boundary

`researchSubmission(product,{sharePublicLink:true,confirmPublicPage:true})` constructs a minimal candidate containing only the cleaned public URL, a controlled pilot category and pending-review status. No private price, title, user ID, private quote, notes or URL query/fragment. This is only payload preparation. There is no implemented submission queue, crawler, extraction, deduplication or automatic publishing. A future server endpoint must authenticate/rate-limit, enforce a strict SSRF policy (DNS and redirect checks, block local/private/metadata hosts, size/time/content limits, no credentials), preserve consent, verify exact variants and terms, and require research review. Never fetch arbitrary URLs from the browser with secrets or trust page instructions.

## Sourced draft references

Retrieved November 30, 2026, scheduled review December 30, 2026. This is public vendor documentation retrieval, not live checkout or a written supplier quote; recheck before publication.

- Bluehost: https://www.bluehost.com/help/article/renewal-price-faq and https://www.bluehost.com/pricing/web-hosting — Starter shared hosting listed monthly-term renewal $15.99/month; not an introductory or prepaid rate. Domain/booking/other fees unknown. Different term and current account rates may differ.
- GlossGenius: https://glossgenius.com/free-trial and https://webflow.glossgenius.com/pricing — Standard monthly $28, distinct from annual pricing and advanced medspa tiers. Included booking website; clinical plan suitability not established.
- SkinAct: https://skinact.com/products/elegance-spa-massage-facial-bed-table and https://skinact.com/products/cleo-electric-spa-treatment-table-facial-massage-bed — manual vs powered adjustments as described by vendor. $479 and $1,499 are labeled sale prices, product-only, NOT regular/delivered prices. Both delivered and recurring price scopes remain unknown until supplied. No model suitability or accessibility claim.

## Verification performed

21 focused regression cases passed in an isolated JavaScript harness loading the actual branch's model, personalization, knowledge, engine, decision module and adapter. The pure saved-plan sanitizer from the actual Worker source was exercised with real proposal snapshots. Tests are committed under the normal Node test glob. The original 11 preliminary logic checks used a stub summarizer; the later 21 used the actual engine. These are NOT a full Node suite run or a deployed browser/Worker test.

Cases include regular vs sale prices, expiry/stale evidence, preference logic, private quote totals, capability overlap, medical requirements left unresolved, affiliate neutrality, private links/consent, existing assets/linens/dreamer/ordered states, duplicate expense protection, switching quotes, actual and stale-plan guards, generated-cost replacement, custom metadata round-trip, unpriced custom products and removed expense unlinking.

Local network cloning was blocked. Full repository npm test, knowledge check, Node module import/Worker environment testing, cross-device account persistence, security review and visual QA have not been executed for this branch. Previous base reports 141 passing tests, not a result for this new branch.

## Claude's review order and release gates

1. Fetch this exact branch and read this handoff, design system, existing contract and integrated follow-up notes. Verify base diff; locate current Companion source. Preserve founder-approved hero/assessment/PDF.
2. Run `npm test`, `npm run knowledge:check`, `node --check public/launch-decision-intelligence.js`, `node --check public/launch-engine-adapter.js`, `node --check server/plan-worker.mjs`. Check Node import behavior and compare baseline plans with and without optional product data. Review all changed files and errors.
3. Challenge pricing completeness, mixed terms, per-use and renewal costs, missing data, untrusted catalog inputs, stale evidence, multiple asset instances, grouped actual commitments, selected software coverage, repeat selection and undo. Add failing regressions before fixes. Re-review the custom product privacy boundary, account authorization, report redaction and client escaping. The current 30-product/120-expense limits and 32 KB request cap need UI feedback.
4. Reconcile draft decision catalog with the canonical knowledge compiler/release and primary vendor pages. Add verified plan/tier and full-cost records, more equipment and supplier options, source dates and clear unknowns. Extend the controlled capability/category identifiers only with reviewed schema. Do not expose this draft catalog to customers.
5. Integrate one complete Companion flow first: treatment bed comparison (real manufacturer images with appropriate permission/fallback), Add My Own, decision saved, supplier message/quote, accept/order, receipt, inventory, and meaningful candle completion. Tie every transition to actual engine state and use approved sage/ivory/gold/blush tokens. Preserve one clear next action, back/pause/resume and reduced motion. Then reuse the component across other menu areas. No fake success or automatic milestone completion.
6. Expand stage-based guidance, structured service-specific purchasing collections, research coverage and actual duration/critical-path scheduling with ranges and unknown blockers. No state legal determinations or dates are fabricated. Break-even/cashflow simulator, inventory lifecycle/expiration/reorder, actual renewal forecasting, public research ingestion, verified image acquisition, automated source updates and subscription/App Store entitlements are still future work. Do not claim this slice implements all seven envisioned capabilities.
7. Test actual mobile, tablet and desktop rendered experiences, complete alternative paths, saved/reopened plan and report consistency. Use an isolated V2 staging preview; no production deployment until the founder reviews and explicitly approves.

## Success standard

The founder gets an informed decision, knows the trade-offs, can choose something else, understands exactly what it changes, and does not have to repeat her work. The engine produces real preparation guidance from verified evidence, while honestly exposing uncertainty. Do not solve missing research with generated claims or UI placeholders. Keep the customer's interests ahead of affiliate revenue.
