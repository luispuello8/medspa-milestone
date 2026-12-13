# Monthly and Profits visual direction — December 13

Founder approved the direction after 12 concept screens. Illustrative prices and totals in those concepts are not data or defaults.

Monthly: keep header, tabs, filters, donut and source-linked ledger. Use compact illustrated expandable chapter cards with subtotals, missing counts, and existing edits. Separate variable supplies from recurring bills.

Profits: show the selected calendar month's outcome and revenue/supplies/overhead before existing controls; keep day/week/month, working days, treatment images and existing edits. Break-even uses the selected mix. Recovery requires complete opening and monthly costs, supply figures, and positive profit. Keep unpriced treatments visible. No new schema or navigation. Use rose for primary actions, sage for positive outcomes, amber for missing figures.

Scope: To open and brand-specific skincare reconciliation are separate. This candidate is not a deployment. Before integration: check full suite, browser at 320/375px and desktop, filters and edits, reload, scenarios, and guided tour/demo selectors.

## Visual acceptance: compare the actual application with the approved concept storyboard

The founder said to ensure the GUI looks like the mockups. Treat that as a release gate, not just inspiration. The reference is the December 13 twelve-screen Money storyboard, especially frame 6 (Monthly overhead) and frames 7–12 (Profits summary, treatment volume, live result, break-even, payback, next steps). The separate compact illustrated To open reference is also approved in direction, but its brand reconciliation and layout are not implemented by this PR.

| Screen/state | Must visibly match the design direction |
| --- | --- |
| Monthly overview | Existing Money title, Receipts, three tabs and bottom navigation; large monthly amount and compact donut; warm cream paper; one small illustration at the left of each applicable chapter, clear title and amount, no large decorative hero; multiple categories visible before scrolling. |
| Monthly expanded | Same header and card style, selected chapter expands in place; actual bill names and amounts, one visible edit action, remaining categories still reachable; source link inside the expanded group. |
| Edit a bill | Existing editable amount, correct billing basis, rose primary action, confirmation and original category retained; no second copy of the expense. |
| Variable supplies | A separate per-visit section, not another fixed bill; missing amounts stay visible. |
| Profits overview | One prominent projected monthly figure, short explanatory label, revenue minus supplies minus overhead in aligned rows; no redundant hero or extra navigation. |
| Treatment volume | Real treatment thumbnails from Services/My Menu, compact title, live slider and +/- controls, per-visit contribution; day/week/month and working days remain accessible. |
| Live result | Moving a slider visibly changes the same headline, expense breakdown, break-even and recovery, without a second save step for exploring. |
| Edit a treatment | Existing price/time/supply editor; rose controls, visible focus and saving/undo behavior; no new treatment or separate calculator. |
| Break-even | Simple target block with actual required visits at the selected mix; no fictitious goals, success badge or invented percentage. |
| Recovery | Compact opening-investment card and readable estimated recovery only when complete; missing inputs or losses show a meaningful next action instead. |
| Incomplete or loss | Amber missing-cost state or rose loss state, clear counted/uncounted treatment and bill labels; no invented zero or green success message. |
| Continue | Existing Money review and Today/My Road route, not another obligatory confirmation or new navigation layer. |

### Density, assets and fidelity

- Preserve the canonical app logo, actual five-tab navigation, typography, and the existing rose primary / sage confirmation / champagne progress colors. The storyboards' phone frames, scene backgrounds, model-specific mock product photos, example amounts and sometimes inconsistent sample arithmetic must never be copied into live application data.
- Use existing, labeled category art and actual treatment illustrations. Keep images local and small; do not substitute blank placeholders or decorative full-width banners for functional cards.
- On a 375 x 812 viewport, aim for the first four applicable Monthly category headers without scrolling when folded, and the first Profits volume control reachable in the initial viewport for a normal complete projection. At 320px, let long labels wrap safely and keep controls readable rather than shrink text or overlap the fixed nav.
- Test actual phone layouts at 320 x 667, 375 x 812 and 390 x 844 and desktop at 1280 x 800. Check image loading, tap targets, no horizontal overflow or clipped numbers, category filters and folds, the keyboard, and navigation return. A screenshot-only mock or a passing engine test does not establish visual fidelity.

### Required visual evidence

Run `tests/browser/money-visual-acceptance.cjs` with `MM_SHOT_DIR` on the candidate checkout, then again against the integrated test address. Capture Monthly folded/expanded/edit/variable states, Profits overview, volume, updated projection, treatment edit, payback/blocked recovery and missing-cost states. Also walk the existing `money-polish.cjs`, `money-mixed-profits.cjs`, `profits-mix.cjs` and Ember/demo checks. Compare the saved screenshots side by side with the approved storyboard before declaring the visual work accepted. Record the tested commit/build, viewports, screenshots and any differences in the handoff. Do not mark the candidate ready or promote it to the app just because markup or engine checks pass.

## Founder review of Build 247 (December 13)

The founder's actual screenshot shows the Profits summary taking over the screen before treatment sliders. All three tabs must follow the approved premium visual direction.

- To open and Monthly: matching compact illustrated expandable cards, existing costs, sources, filters and actions. When Claude integrates brand-level orders, show real selected brands and their linked purchases with matching skincare/equipment art. No extra or inferred costs.
- Profits: one prominent result, a three-column revenue/supplies/overhead strip, visible warnings and compact break-even. Do not repeat the same result as a fourth row. Make the first treatment slider reachable in the opening viewport at normal phone sizes.
- Slider: rose progress that follows the thumb, visit count, accessible +/- controls, live projection, pictured treatment, contribution per visit, existing price/time/supplies editor.
- Compare real screen captures with the original approved artwork. Claude's Build 247 review reported that the storyboard was not available in the checkout; visual fidelity is not certified until compared.

Presentation-only follow-up branch: `chatgpt/money-visual-unification`. Merge with brand-order work in coordination with Claude, use the next available build number and rerun the existing visual acceptance checks. No business logic or new fields.
