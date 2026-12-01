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
