# Candle 01 founder review

**Build 9 is a local release candidate on [PR 26](https://github.com/luispuello8/medspa-milestone/pull/26).** The test address still serves Build 8 at `416824b`. Production and the marketing site received no deployment. Candle 01 remains open for founder acceptance.

![Build 8 Imagine, candidate Imagine and candidate Reveal on a phone](comparison.jpg)

## What the founder can do

| Area | Working in the candidate |
| --- | --- |
| Imagine | Start from the questionnaire's services, browse six representative editorial scenes, and decide what to explore, open with or save for later. Review licensing questions where relevant. |
| Personalize | Browse by manufacturer, select treatment-specific products, switch between a swipe rail and list, open product and equipment details, record ownership and custom items, or defer a decision. Budget indicators use MMGuide. An amber model remains selectable. |
| Reveal | See the working name, opening treatments, preferences, prices supplied and future services together. Edit earlier choices, save with prices undecided and light the first candle. Completion records the vision and leaves professional requirements open. |
| Money | Separate receipts, supplier quotes, verified listed prices, founder estimates, future lease payments and items awaiting prices. Orders valued at list and provisional listed amounts have their own explanations. See the remaining investment after known costs and after estimates. |
| Changes | Preview an estimate, supplier quote, capital change, catalog substitution, service deferral or research match. Existing ownership, bids and orders constrain replacements. Recorded lease payments stay visible if the originating service moves off the menu. |
| Ember | Six original transparent expressions, quiet budget indicators, dismissible optional advice, persistent warnings and a reusable transition component. The design board includes the logo lockup, an app icon, a landing concept and eight transition examples. |

The candidate retains MMGuide, guide 17 and saved-plan format 2. The manifest proposes engine 1.7.8 and library 9. The library addition covers service imagery. Purchasing and suitability drafts await independent publication.

## Evidence

| Scenario | Local verification |
| --- | --- |
| NP choosing injectables and an esthetician choosing facials | Completed the eight-screen assessment through its UI. Role and service selections reached Imagine. Repeated the plan-format protection against a second browser tab and compared the stored bytes. |
| Facials and microneedling with no opening budget | Sample starts with both services and an undecided investment. Confirmed assessment carry-forward, optional pricing and completion. |
| Muscle stimulation on a limited budget | Started with $5,000. Named a machine, previewed a $6,000 estimate, canceled, then recorded it for opening. Checked the $1,000 shortfall. |
| Supplier quotes and expiry | Recorded an expired $5,500 quote, renewed it and verified that it took precedence over the estimate. Reopened the plan and removed and re-added the service. |
| Owned, expensive and quote-only equipment | Checked existing ownership. Selected an amber model and a lease. Entered a $750 estimate for a supplier-quote-only product and confirmed that known costs did not increase. |
| Returning after closing the application | Quit Chromium and relaunched it against the same local profile at both widths. The saved vision and $7,250 opening investment survived. |
| Future lease payments and later changes | Previewed a $2,999 initial payment plus 24 monthly payments of $999. Changed the preferred model after saving the vision. The existing $23,976 schedule survived. A separate engine regression removed a service with an ordered lease. |
| Research reconciliation | Injected newly researched equipment into the browser test fixture, then matched an existing financial entry from Money. The quote counted once. |
| Desktop, phone and accessibility | Chromium at 375 and 1280 px with reduced motion. Real navigation, catalog details, list view, preview, confirmation, persistence, candle ceremony and generated PDF checked. Axe WCAG 2/2.1 A and AA scans covered Imagine, Personalize, Money and the financial preview at both widths. No violations in those scans. |
| Automated validation | 397 tests passed. Knowledge, guide, release and whitespace checks passed. Historical fingerprints retained for older plans. |

There was no authenticated email, online recovery, billing or live-deployment exercise. Tests used an isolated local preview and simulated new catalog evidence for reconciliation. iOS Safari, VoiceOver and a screen reader walkthrough remain unverified.

### Reproduce

Run `npm test`, `npm run knowledge:check`, `npm run guide:check` and `npm run release:check`. Start `npm run dev`, then run these with Python Playwright and Chromium installed. Set `PREVIEW_URL` to the local origin printed by the server. Optional variables are `BROWSER_BIN` for a custom Chromium executable, `REVIEW_SHOTS` for screenshots and `AXE_PATH` for a local axe-core JavaScript file. Provide `AXE_PATH` to reproduce the accessibility scans.

```sh
python tests/browser/assessment-vision.py
python tests/browser/candle-01-money.py
python tests/browser/catalog-money.py
python tests/browser/returning-founder.py
```

Screenshots include [Imagine before](before-phone-imagine.jpg), [Imagine after](after-phone-imagine.jpg), [Personalize](phone-personalize.jpg), [the financial preview](phone-preview.jpg), [Reveal](phone-reveal.jpg), [Money before](before-phone-money.jpg), [Money after](after-phone-money.jpg), [desktop Imagine before](before-desktop-imagine.jpg), [desktop Imagine after](after-desktop-imagine.jpg), [desktop Money before](before-desktop-money.jpg) and [desktop Money after](after-desktop-money.jpg).

## Research and assets

There are 23 product, module, package or lease records across 22 official sources covering injectables, lasers and energy, peels, body equipment and microdermabrasion. Eleven entries record advertised amounts and two others have complete advertised minimum lease examples. Historic WAC, restricted professional pricing, sales, down payments and unconfirmed commercial terms remain separately identified. Direct HTML/PDF retrieval reproduced the expected evidence for 17 of the 22 sources. The remaining five need manual rechecking. Nine suitability hypotheses link products to practice characteristics for review.

The monthly audit checked 270 observations over 153 canonical URLs and fetched 20 further monitoring URLs. It matched 200 observations and returned four changes, two redirects, ten blocked and 54 unchecked. The six flags on published records have proposed dispositions in the handoff. Zero live prices were automatically updated. Merge PR 26 onto test before enabling the default-branch schedule from [PR 27](https://github.com/luispuello8/medspa-milestone/pull/27). The first hosted run and prior-artifact retrieval still need verification.

New imagery includes six original, generated service scenes and six original representative furniture and supplies images. They are labeled as examples, and exact product photography and manufacturer marks require documented usage rights. No new vendor licensing was inferred. Equipment can still be browsed using the existing local fallback imagery.

[Purchasing draft](../../research/purchasing-december-candle-01.json) · [Source recheck](../../research/purchasing-source-recheck.json) · [Audit flags](../../research/december-audit-review.json) · [Review handoff](../../research/december-review-handoff.md) · [Ember identity board](../ember/identity-board.jpg) · [Interactive Ember concepts](../ember/concepts.html)

## Integration and what remains

| Reviewer | Next decision |
| --- | --- |
| Claude | Review financial projections, cash-paid versus ordered-at-list accounting, the two lease floors, retained commitments, alternate-product fit and saved-plan compatibility. Review the library asset release and the workflow change. |
| Claude | Validate purchasing drafts and suitability relations against the canonical library, including exact model, pack, usage restrictions, full commercial terms and product image rights. Review E-34 and E-35 against the attached copy and templates. |
| Release owner | Reconcile with the newest test tip, run all checks, publish the integrated candidate through the shared-test pipeline, verify its reported commit and smoke-test the deployed site. Review the test hostname and pipeline secrets in the existing register. |
| Founder | On the integrated build, start at Body treatments → Muscle stimulation. Enter an equipment name and estimate, compare “later” with “open”, cancel once, save, then reopen Money. Change a preferred item in the saved vision and confirm the quoted or ordered equipment remains where expected. |

The experience uses neutral comparisons when product suitability is unresolved. Date changes need an engine-supported forecast. Lease figures describe recorded advertised terms. An entered supplier quote with different financing terms needs independent contract verification. The transition templates await the engine's fact selection. Later candles received no new journey functionality.

## December 1 consolidation for founder review

This review branch assembles the complete PR 26 candidate with the research-only PR 25 branch. Both handoff histories are preserved, together with PR 24's unique handoff, approved direction, original Ember crops and first purchasing draft. No Build 6 runtime was merged. Test and the two source branch tips were rechecked before the consolidation commit; they still match the source revisions in the founder's assignment. The linked Work session is this same consolidation session, not a competing worker.

### Research check

The original four JSON packets remain unchanged. The existing coverage index links them, and the existing owner review interface now accepts [one consolidation audit input](../../../knowledge/research/audits/2026-12-01-consolidation.json): 159 draft observations in 154 proposed identity groups. Five repeated identities are grouped: the two existing Geneo ledger records, Quidion Lite Pro, Quidion NG and EMSCULPT NEO. No price is selected by that grouping. Exact SKU, variant, US market and subject still require owner confirmation wherever incomplete. BOTOX 50 and 100 Unit SKUs, base platforms/modules, software billing variants/payment channels and government fee triggers stay separate. Broader historical candidate families are not asserted to equal an exact configuration.

Run `node scripts/knowledge-center.mjs --audit knowledge/research/audits/2026-12-01-consolidation.json --as-of 2026-12-01` to use the existing review report and `knowledge/research/reviews/decisions.json` decision history. This is offline draft reconciliation, not a successful source audit; it refreshes no verification date. Original regular/promotional/financing prices, historical WAC and source history remain in their packets. Sharps price conflict, GlossGenius rate change, blocked MA/FL sources, RI scope distinctions, conditional fees, explicit-free representation and suitability hypotheses all remain pending. No new clinical, legal, pricing or suitability facts are published. No runtime schema change.

### PR 24 preservation check

| Contribution | Disposition |
| --- | --- |
| Imagine/Personalize/Reveal, saved name, quote/ownership protection, lease display | Primary implementation is PR 26; independently walked, no older UI replacement |
| Approved warm Ember with star on chest | Original `guide.svg` and `celebrate.svg` recovered byte-for-byte; direction indexed in `design/approved/`. PR 26's six expressions are different proposals, not accepted replacements |
| Optional curated palette controls and menu coloring | Unique PR 24 presentation is preserved in branch history and its approved direction; absent from PR 26's Reveal. Fidelity decision remains open, not silently declared preserved in runtime |
| Actual-next-area introduction and purpose/outcome/advice copy | Original presentation module preserved as `design/review/ember/pr24/ember.js`, never loaded by customer pages. Dynamic engine selector remains pending E-34/E-35 |
| First specialty purchasing slice and lease qualifiers | Original draft retained unchanged; reconcile through Claude before publication |
| Older shared-file and brief edits | Unique approved direction carried into current brief/index; original handoff retained. Old shell, controller, views and CSS not merged |

PR 24 is **not marked wholly superseded**: the artwork fidelity, palette presentation and next-area implementation are not fully preserved in the active candidate. This avoids closing it on a false equivalence. No Candle 02 work was added. No marketing/production change.

### Engine accounting check

Reviewed actual PR 26 changes against test: additive receipt/order-at-list/verified-listing outputs, held ordered/paid lease commitments, preview categories and conservative fit reasons. Existing estimate precedence, quote-expiry behavior, reconciliation and saved-plan level protections remain. The browser fixture demonstrates explicit research matching, not actual new research coverage. Newer-format bytes survive both an open vision and an open financial preview when another tab writes them. FORMAT remains 2; engines already shipped without that safeguard still require engine-before-screens promotion. Claude has not yet reviewed the candidate engine/library changes; this is an outstanding release gate.

### Automated checks

Fresh run in this consolidation session: `npm test` **397 passed, 0 failed, 0 skipped**. `knowledge:check`, `guide:check`, `release:check` pass. Manifest identifies candidate Build 9, engine 1.7.8, guide 17, library 9; saved-plan format 2. No new build number is assigned because no later test release exists.

### Real-browser checks

Real installed Chrome, local read-only preview at port 4188. `candle-01-money.py`: passes at 375/1280 (muscle stimulation, considering/open, estimate preview cancel/save, expired/current quote, Reveal, ceremony, reopen/removal and research reconciliation fixture). `catalog-money.py`: passes at 375/1280 (cards/list, catalog, ownership, $23,976 future/$26,975 total advertised lease, amber selection, investment preview, retained financed choice, quote-only estimate, tabs and generated PDF). `returning-founder.py`: passes at 375/1280 across separate browser launches. `assessment-vision.py`: passes real NP and esthetician questionnaires and cross-tab format protection; initial Windows output-encoding failure was rerun with UTF-8 and passed.

`consolidation.py`: passes at 375, 768 and 1280; screenshots, no sideways scrolling, all seven existing area sheets, open-preview cross-tab newer-plan save refusal byte-for-byte. No page JavaScript errors in these checks. Network authentication/email/payment services are not emulated or verified by this local preview. Axe was not rerun in this session; the earlier report's axe results remain prior-session evidence.

Fresh [phone Imagine](../consolidation/375-imagine.png), [phone Money](../consolidation/375-money.png), [desktop Imagine](../consolidation/1280-imagine.png), [desktop Money](../consolidation/1280-money.png), [phone preview](../consolidation/phone-preview.jpg), [phone Reveal](../consolidation/phone-reveal.jpg), [phone Personalize](../consolidation/phone-personalize.jpg). Images were visually inspected for the primary phone/desktop surfaces. Lazy imagery may briefly show its existing vector fallback.

### Deployment and monthly audit check

Read-only live check: `https://test.medspamilestone.com/build.json` reports **Build 8**, engine 1.7.7, guide 17, library 8, commit `416824bf3e994b72c4cabc0d17524ebd93079930`. `/assessment`, `/companion` and `/build` return HTTP 200. No Build 9 deployment was attempted because the engine/library owner review and approved-design fidelity gates remain open. Credentials were not probed or assumed absent. Build 9 live-browser verification and `docs/builds/9/` deployed pictures remain release steps, not completed evidence.

PR 27 remains untouched: its master wrapper calls the reusable workflow on test. The candidate reusable workflow is read-only, checks out test without persisted credentials, uploads public-source review artifacts and never deploys or publishes knowledge. It is not yet on test and its first hosted run/prior-artifact retrieval have not been verified. Do not enable the schedule or change master before those prerequisites pass.

### Founder testing after the gated test release

Confirm `/build` says Build 9 and matches the eventual integrated commit. On your phone select Body treatments → Muscle stimulation → Equipment and costs. Name equipment, enter an estimate, cancel once, then preview and save opening with it. In Money compare known costs with estimates and unknowns; reopen after closing the browser. Explore a facial device lease and confirm down payment, monthly payments and future total stay distinct. Change a preference without replacing an order, and try a choice past your budget. Review Ember against the recovered original art and the outstanding palette/next-area presentation decisions. Candle 01 stays open until your acceptance.
