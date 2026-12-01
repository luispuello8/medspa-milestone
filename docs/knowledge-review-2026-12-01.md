# Knowledge review and release, December 1, 2026

Written by Claude for the founder and ChatGPT. **Library 10, guide 18, engine 1.7.10**, on the branch `claude/knowledge-review`. Not on the test address: it is ready to integrate as the next build.

Every source behind a published record was opened on December 1 and checked for the words or amount it is cited for (`scripts/verify-research.mjs`). Where that reader cannot see a price (collapsed sections, price tables, store feeds), the page was read again in a full browser or through the store's public product feed, and that is said below. Nothing was published because a draft said so.

## In numbers

| | |
| --- | --- |
| Observations reviewed | 159, in 154 identities (all of the queue from PR #28) |
| Sources re-checked | 88 in the four research packets, 141 in the library, 6 replacement pages for the audit |
| New purchasing records | 20 (`MMV-082` to `MMV-101`) |
| New needs | 9, and one new group, "Professional stock and supplies" |
| New brands | 8, with 14 links that put them in Personalize |
| New requirements to confirm | 2 (`comp:scope-peels`, `comp:scope-body`) |
| Records corrected or re-filed | 10 |
| Menu prices held | 1 |

Each observation's decision is in `knowledge/research/reviews/decisions.json` (the existing review interface) and, with the founder's categories and the record it now maps to, in `design/research/december-review-dispositions.json`. `scripts/record-december-review.mjs` writes both.

| Category | Published | Not published | Total |
| --- | --- | --- | --- |
| Verified and ready for publication | 24 | 35 | 59 |
| Duplicate of an existing record | 21 | 0 | 21 |
| Quote-only or professional-account pricing | 8 | 6 | 14 |
| Conflicting information (resolved) | 1 | 0 | 1 |
| Requires additional evidence | 0 | 16 | 16 |
| Held for qualified regulatory review | 0 | 27 | 27 |
| Held for a founder decision | 0 | 21 | 21 |

"Verified, not published" is mostly the 34 payment processing rates: correct on their pages, but the knowledge has nowhere to put a rate yet (register E-40). The founder-decision category is not one of the six asked for: it holds proposed rules (which business jobs apply to every practice) that are decisions, not facts to verify.

## Purchasing coverage by service

| Service | Before | Now |
| --- | --- | --- |
| Facials | Researched | Plus a microdermabrasion machine need: three machines, one listed price each or a quote |
| Microneedling | Researched | Plus sharps disposal: two mail-back products |
| Chemical peels | None | Professional peels: six products from three makers, four with listed prices |
| Injectables | None | Neurotoxin stock (one account-priced record) and filler stock (no product yet; she adds hers), plus sharps disposal |
| Laser and energy | None | Three needs, one per treatment: hair removal (four machines), IPL (three), resurfacing (one) |
| Body treatments | None | Muscle stimulation device: two, by quote |

All six services are now marked researched. That does not make a budget complete: account and quote prices stay unknown, and Money still says so.

**One thing to know (register E-41):** a treatment's purchase comes forward when she opens that treatment. If she opens "Injectables" without naming neurotoxin or filler, the stock waits under "When you're ready to grow".

## How the records relate

- **One need per treatment for lasers,** so a hair removal laser is never offered as an IPL and the other way round.
- **A machine that does two things is listed under both.** The DuoCratus Pro (hair removal and IPL) and the Sciton mJOULE (IPL and resurfacing) appear under each treatment they serve. The SkinAct diamond unit appears under facial equipment and microdermabrasion.
- **Counted once.** New in engine 1.7.10: once she chooses a product for one need, any other need that offers the same product is marked "covered by" it for her to confirm, and is not asked for again in Money. Tested on the DuoCratus: $29,900 counted once.
- **No includes relation for the Dermaesthetics packages.** The draft says Elite includes Wholesale; the page did not say so in words we could read.
- **The crystal (`MMV-063`) is not attached to any machine.** No page connects it to one.

## Records promoted

| Id | What | Price | Need |
| --- | --- | --- | --- |
| MMV-082 | Zemits JoliPeel | $1,290 regular | Microdermabrasion machine |
| MMV-083 | DiamondTome DT2 | Quote | Microdermabrasion machine |
| MMV-084 | Zemits Quidion Lite Pro | $22,990 regular | Hair removal laser |
| MMV-085 | Zemits Quidion NG | $28,800 regular | Hair removal laser |
| MMV-086 | Candela GentleMax Pro Plus | Quote | Hair removal laser |
| MMV-087 | BTL EMSCULPT NEO | Quote | Muscle stimulation device |
| MMV-088 | Cutera truFlex | Quote | Muscle stimulation device |
| MMV-089 | BOTOX Cosmetic, Allergan account | Account | Neurotoxin stock |
| MMV-090 | Skin Therapeutic Mandelic Acid 30%, 4 oz | $75.99 | Professional peels |
| MMV-091 | Skin Therapeutic Glycolic Acid 30%, 4 oz | $42.99 | Professional peels |
| MMV-092 | Dermaesthetics Discovery Treatment Kit | $250 | Professional peels |
| MMV-093 | Dermaesthetics Wholesale Opening Package | $1,275 | Professional peels |
| MMV-094 | Dermaesthetics Elite Opening Package | $3,600 | Professional peels |
| MMV-095 | VI Peel Precision Plus | Account | Professional peels |
| MMV-096 | Sharps 1-Gallon Mailback System | $82.50 | Sharps disposal |
| MMV-097 | Sharps 2-Gallon Recovery System, case of 12 | $1,157.75 | Sharps disposal |
| MMV-098 | Wave Starter | $0 a month | Bookkeeping |
| MMV-099 | Wave Pro | $19 a month | Bookkeeping |
| MMV-100 | Zoho Books Free | $0 a month, with limits | Bookkeeping |
| MMV-101 | Zoho Books Standard | $20 a month | Bookkeeping |

Where a page showed a sale price without an end date, only the regular price is recorded. Re-filed by treatment: `MMV-016`, `MMV-023`, `MMV-024`, `MMV-025`. Their old internal notes ("Do not recommend until…") were reworded for a customer.

## Pricing discrepancies

| Record | Finding | Resolution |
| --- | --- | --- |
| MMV-049 GlossGenius Standard | Ledger $24, draft $28 | The page shows $28 a month, or $24 a month billed annually. Corrected to $28 |
| MMV-060 QuickBooks Simple Start | Draft's discount wording no longer on the page | $38 confirmed; the current 3-month discount is noted, not used |
| MMV-028 Versa bed | The collection page dropped the price | The product page and its feed show $749 for every colour. Source moved |
| MMV-029 Cosmo table | Old address redirects | New product page shows $899. Source moved |
| MMV-059 Cloudflare Registrar | Old address redirects | Source moved to the domains page |
| price:medbeauty-acne | Menu now shows "$355+" | A starting price is never published. **Held** |
| price:miami-blue-led | Audit said changed | $170 is still on the menu. Re-dated |
| price:castle | Library check could not see $150 | Walk-in price for the 60-minute Signature Facial is still $150 in its price table. Re-dated |
| price:allura-hydro, price:lets-face-it-neck | Library check could not see them | Label and amount are in the page, inside collapsed sections. Kept; not re-dated |

## The December 1 audit's 17 flags

- **5 changed:** the SkinPen and Crown provider page now says "Become a SkinPen Provider", and the source wording was updated. Celluma's page still says "professional pricing"; the dropped phrase was removed from the source. Miami Blue and the Versa bed are covered above.
- **2 moved:** `MMV-029` and `MMV-059`, above.
- **10 blocked:** nine IMAGE Skincare product pages and Skinbetter (`MMV-039`). Prior observations kept; **dates not refreshed**.

The hosted monthly schedule still depends on PR #27 reaching `master` (no GitHub access from here).

## Held, and why

- **Requires additional evidence (16):**
  - Filler (Versa+, only a PDF).
  - GlyMed 5-Berry (source now 404).
  - Zemits DioPulse and CarbonFrax (no price visible).
  - Microdermabrasion replacement supplies, muscle stimulation applicators, laser room safety (OSHA blocked), peel training cost.
  - The crystal's compatibility.
  - Gusto (blocked).
  - Massachusetts and Florida LLC fees (blocked).
- **Held for qualified regulatory review (27):** every state scope, facility and permit item, the state fees tied to them, staff exposure controls, storage of injectables, and oversight exams. Nothing here turns into an eligibility answer.
- **Quote or account only, not published (6):** the GentleMax replacement handpiece, an insurance program, four oversight services priced "from" or by range.
- **Founder decision (21):** payroll, reception and phone plans, a membership insurance plan, entity fees and the twelve proposed rules for when a business job applies (register E-14, E-17).
- **Sisley 2.0:** price verified, but it is a compression device, and the guide has no compression treatment. Adding one is a product decision.

## Suitability (register E-36)

The nine hypotheses (lean, balanced, premium) were reviewed. Each is a seller's positioning or the draft's reasoning, not evidence of fit, and the draft itself marks every one "neutral comparison only". **None is published.** Comparisons stay neutral. Where a seller describes who a package is for, the record says it is the seller's description.

## Pictures (PR #29)

PR #29's inventory keys several rows to draft ids (`candidate:…`). Those ids are not records. `design/research/december-review-dispositions.json` gives each draft id its canonical record. Use the `MMV-` id for an exact product picture and the `brand:` id for a mark. Examples:

| Draft id | Canonical |
| --- | --- |
| candidate:zemits-jolipeel | MMV-082 |
| candidate:diamondtome-dt2 | MMV-083 |
| candidate:zemits-quidion-lite-pro | MMV-084 |
| candidate:gentlemax-pro-plus | MMV-086 |
| candidate:emsculpt-neo | MMV-087 |
| candidate:cutera-truflex | MMV-088 |
| candidate:botox-cosmetic-50, -100 | MMV-089 (one record) |
| candidate:sciton-mjoule-new | MMV-025 |
| candidate:dbh-discovery, -wholesale, -elite | MMV-092, MMV-093, MMV-094 |

Draft ids that are not published (DioPulse, CarbonFrax, Versa+, GlyMed, Sisley) have no canonical record, and no picture should be attached to them yet. No manufacturer image was added in this release.

## Remaining gaps

- Filler products; replacement supplies and consumables for every new machine; injectables menu prices.
- A record type for processing rates and government fees (E-40).
- Which business jobs apply to every practice (E-14), staff questions (E-17).
- A treatment chosen through its category only (E-41).
- Suitability evidence (E-36).
- The hosted audit schedule (PR #27).

## Tests

- **Suite:** `npm test`: 400 tests, all pass once the build entry is added. Also `guide:check`, `knowledge:check`, `release:check` and `git diff --check`.
- **Mechanism tests on a fixture:** the tests for planning lines, estimates and reconciliation now run on a frozen copy of the knowledge before this review (`tests/fixtures/knowledge-before-research.mjs`), because no service is unresearched any more.
- **Reconciliation with real records:** a plan made before this release, with her own device and an $8,000 estimate on the muscle stimulation planning line, opened on library 10.
  - The BTL and Cutera devices are there.
  - The planning line stops counting, and her entry waits for her.
  - Nothing is counted twice.
  - Once she places it, her device and estimate move to the researched need.
- **Engine 1.7.4 baseline:** regenerated on the new knowledge, as its script says. Ten saved plans build the same, apart from new fields.
- **Real browser at 390 px, on the branch:**
  - Personalize offers real cards for hair removal, IPL, muscle stimulation and microdermabrasion.
  - Build shows the new supplies group, and Money says "not final".
  - No page errors, no sideways scroll.
