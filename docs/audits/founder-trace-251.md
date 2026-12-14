# Founder traceability audit — Build 251

Audit by ChatGPT, December 13, 2026. Baseline: test commit `e8581c12e21741a44589b1acc41cd5d736e87637`, engine 1.8.54, plan format 17, guide 51, library 20. No application, production, customer plan or schema changes.

## Decision

**Hold MVP acceptance for the connected purchasing/receiving journey.** The redesigned Money screens and their individual financial calculations are substantially implemented. A founder following My Road after using the new per-brand Money sheet can still duplicate an expense through the old generic purchasing action.

The actual published engine and knowledge and the actual Binder model were loaded in an isolated JavaScript runtime. One synthetic founder was carried from a fresh plan through Services, an unpriced menu, a priced menu, opening budgets, quote, deposit, monthly overhead, Profits, a saved price/time edit, purchasing, receiving, Inventory and the Binder. The plan was serialized and rebuilt; additional edge cases used copies of that plan. The equivalent repeatable script is `node scripts/audit-founder-trace-251.mjs`. **18 positive assertions passed and 8 discrepancy assertions failed** (six engine/connection findings, two split into paired assertions). These are additional to Claude's reported 1,036 tests, not a rerun of that full suite.

**Limits:** the environment could not reach GitHub from its local browser runner (DNS unavailable) and the connected browser could not attach to the user's browser. No integrated browser click walk, phone measurements, screen capture or PDF byte-render review was performed here. The existing browser tests and previous reported results were read. The actual current start-card screenshot was not available to inspect; the sizing diagnosis below is source-based. Do not certify visual fidelity from this audit.

## Continuous trace (synthetic founder inputs, not library prices)

| Action | Observed result | Status |
| --- | --- | --- |
| Begin; select Face Reality cleanser and mask plus Christina peel; save Services | Two distinct brand orders, three product inventory records, no receipt or possession | Pass |
| Create an unpriced Signature facial | Excluded from Profits; no revenue counted | Pass |
| Set price $125, duration 60 minutes, supply cost $18 | Same price/time/supply in Profits; $107 contribution per visit | Pass |
| Enter $800 Face Reality opening budget | To open increases $800 once, from $1,343.98 to $2,143.98 | Pass |
| Add Skin Script manually, budget $400 | To open becomes $2,543.98; no additional product inventory row | Money pass; vendor path fails |
| Enter Face Reality quote $920 | To open becomes $2,663.98, increase $120 only | Pass |
| Record $200 deposit | Order stays $920, remaining $720, one receipt, total unchanged | Pass |
| Enter $950 rent and $1,200 annual insurance | Known planning overhead $1,076.95 including existing $26.95 estimate; three bills missing | Pass |
| Set 40 visits per month | Sales $5,000; consumables $720; $3,203.05 after known overhead, recovery withheld | Pass |
| Edit from Profits to $150, 75 minutes | Projected result $4,203.05; opening total unchanged; saved menu and Binder both show $150 / 75 min | Pass |
| Open Binder | Opening headline $2,663.98 and paid $200 agree; monthly amount, order detail and vendor list do not fully agree | Mixed |
| Follow My Road, Place your first order, enter the same quoted $920 | New generic $920 expense created; To open becomes $3,583.98; original brand order still counts $920; unrelated Christina order hidden under generic coverage | **Fail** |
| Receive that listed order | Generic parcel marked received; receiving step done; actual selected cleanser and mask remain Still need; brand order not placed | **Fail** |
| Serialize and rebuild | Budget, quote, deposit and menu preserved | Pass (engine serialization only, not browser reload) |

## Defects to resolve (existing MVP behavior, not feature expansion)

### E-82 · Critical: My Road creates a second skincare expense
`engine/parts/sheet.js` and `engine/parts/ledger.js`: the new brand order is `inv:vision:brand:brand:face-reality`, but the Place your first order sheet still instructs the founder to enter Order total on `need:skincare`. It uses the generic paid-order writer. Reproduction: the continuous trace above. The total increased $920 and Christina became `coveredBy: 'line'` without any evidence that this delivery includes Christina. Do not remove historical payments. Route the task to an existing brand order, scope its amount, date, order reference and receipt to that identity, and keep older generic records explicitly separate. A generic legacy order must not automatically cover a brand selected later. Test new and returning plans.

### E-83 · Critical: a deposit can make an unknown total appear complete
Partial $300 payment without a quote or budget: the raw expense is part-paid, amount null, remaining null; board amount becomes $300, evidence paid, missing count falls from 8 to 7. Partial payment of $800 against an $800 planning allowance (not a supplier quote), without settlement, becomes paid. Keep actual spend in the lower bound, but the unknown total and remaining balance must stay unresolved until confirmed or explicitly settled. Do not mark a budget as a final invoice. Payback and Binder must use the same completeness rule.

### E-84 · High: Binder financial detail is on a different basis from Money
In the same plan: Money overhead $1,076.95; Binder says At least $1,050 a month without stating that it excludes the $26.95 planning estimate. Binder break-even is eight visits on the verified-cost basis while Profits says nine on its planning basis. A saved mix and a temporary Profits scenario are legitimately different; name their basis, period and assumptions instead of implying identical forecasts. The Binder's Cost of each item says Amount needed for the Face Reality cleanser and mask already covered by a $920 brand order, while omitting that brand order itself. It may also count costs needing a verified figure differently from costs with no planning amount. Show one authoritative planning view and distinctly labeled quote/verification gaps, not conflicting totals. List the brand expense once and identify covered products without pricing them again. Apply to the screen and the exported model.

### E-85 · High: manually added brand is stranded in Money
Add Skin Script from Money with $400. The new order persists, but `ui.supplierNames` returns only Face Reality and Christina, so My Vendors and the Binder's Products & Suppliers omit Skin Script. The same happens for a custom line. Derive vendor identities from applicable opening orders as well as selected product/need records; preserve the existing per-brand account and follow-up mechanism. Do not create duplicate vendor records or infer an account.

### E-86 · High: receiving a generic parcel does not reconcile brand and products
After E-82, Receive and check your first order shows `delivery:skincare`. Marking it arrived completes the task and shows a parcel At home, but the selected cleanser and mask remain Still need and the Face Reality order remains unplaced. Separately ordering bottles in Inventory and receiving only one completes the first receiving step while another bottle remains ordered. A first-order milestone can legitimately complete after the first actual delivery, but each brand delivery's remaining products must stay visible/actionable and a generic parcel must never imply the associated brand or quantities arrived. Use actual per-product receiving/quantity confirmation and preserve arrival dates and problem notes. No second expense. Never automatically mark every bottle received.

### E-87 · High: empty Profits can recommend the wrong action
Take an already priced opening service and move it to Later. Engine correctly excludes it from projections; the empty-card logic selects the first treatment regardless of eligibility and says Finish your first service / Set price and time, although both fields are already set. Route according to the engine's exclusion reason: no opening service -> Services / choose an opening service; missing price or time -> exact eligible treatment; missing linked product -> repair it in My Menu or Services; only deferred treatments -> explain that they are for later and link to choosing opening services. Never send her to complete something already complete.

### UI-251 · Card sizing and consistency
Source-inspected. My Menu wraps the shared `.mm-start` card in `.cx-page` (max width 1050px); Profits wraps it in `.ml-money.pc-wallet` (max width 680px, 14px horizontal padding). The card's own max width is 760px and its desktop layout switches at viewport width 700px. Thus at a wide desktop viewport the available card widths can be 760px versus 652px even with identical card markup; at phone widths different page gutters, font inheritance, copy and image crops may still change the perceived size. Actual screenshot not verified. Standardize the start-card container width, horizontal alignment, spacing, art crop, typography and CTA height across both tabs, and size the layout from the available container. Do not use fixed height to clip longer text. Check the same card at 320/375/390/1280 in the actual browser and compare both states side by side, including accessibility text scaling. Keep the one shared component and branded plum/gold design.

## Required release acceptance

1. Use a fresh test-only synthetic plan, then a returning plan with legacy generic skincare order, existing receipt, and a provided suite bed.
2. Walk visible controls without engine injection for decisions: Services, My Menu, To open, Monthly, Profits, My Road order and delivery, Inventory, Binder. Check that each tap saves to the same identity and the screen explains what happens next. Read the engine only for assertions.
3. Verify no duplicate cost, no silent coverage, actual deposit and remaining amount, correct quote status, confirmed inventory quantities, vendor follow-up, same saved menu and financial basis in Binder/PDF. Refresh and return; no reset or re-entering facts.
4. Test empty, missing, later, paid, partial, zero and returning states. Check all three Money tabs and shared start cards on 320, 375, 390 and 1280; keyboard, image quality, no overflow, first slider access, return position and modal navigation.
5. Resolve or prove obsolete the two reported older browser failures (`opening-inventory.cjs`, `suite-provides-spot.cjs`), rather than silently skipping their business assertions. Run the complete npm/guide/parts/release checks and compare actual screen captures with the approved storyboard.
6. Only after E-82/E-83 and the remaining connection/UI issues are resolved, run the uninterrupted founder acceptance journey with no coaching and freeze Money. Production remains untouched.

## Evidence paths

- `engine/parts/inventory.js`: openingOrders, selectInventorySummary.
- `engine/parts/ledger.js`: entryLine, verifiedLine, generic and brand opening rows.
- `engine/parts/profits.js`: board row, calendarProfits.
- `engine/parts/sheet.js`: Place your first order and receiving writes.
- `engine/parts/roadmap.js`: inventory-derived completion.
- `engine/parts/blueprint.js` and `public/binder.js`: financial and inventory projection.
- `public/companion/today-drawers.js`: supplierNames.
- `public/companion/money-ledger.js`: empty Profits route.
- `public/companion/start-card.css`, `connected.css`, `money-ledger.css`: shared card and containing layouts.

This is an audit, not an implementation or deployment.
