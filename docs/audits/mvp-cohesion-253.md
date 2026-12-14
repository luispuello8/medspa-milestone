# MVP cohesion: one consolidated handoff after Build 253

**Decision:** hold launch acceptance until the confirmed financial, purchasing, receiving and privacy defects are resolved. Preserve the approved app, its five tabs and current scope. No new product features, no production deployment and no new saved fields without founder approval.

## Build 254 integration review | PR #120

**Hold launch.** The master table below has 38 entries, including verification work. Seven discrepancies reproduce, six P0 and one P1. The test branch at 78bcab8 supplies the integrated buttons and Money CSS. This candidate uses provisional 255 asset stamps only. No release reserved or deployed.

**Claude's first pass**

1. E-88. Remove the reversible brand slug from every shared reference. Verify that a returning plan can still resolve its private order and that the shared copy contains neither the name nor the slug.
2. E-82 and E-83a/b. Reuse the existing order across My Road and Money. Keep the full price unknown after a deposit and require settlement evidence. Rerun with a legacy order, a second brand and a reload.
3. E-86. Distinguish a parcel arriving from individual products received. Check partial quantities and location before closing the task.
4. E-84a/b. Read the same monthly basis and order coverage in Money, the Binder and its PDF. Rerun the trace and compare the rendered export.

**Local evidence** from a reconstructed working copy using Build 235 plus the changed sources, fixtures and required assets through 254 and this PR. No live deployment or real founder data.

- npm test passed 1,053/1,053. Guide, parts and release checks passed against the 254 manifest. The Inventory test now checks the single summary snapshot used by the durable list.
- Chrome at 375 x 812 passed 26/26 in tests/browser/mvp-acceptance.cjs after updating obsolete routes. The original run passed 19/26. Today opens Inventory, Supplies and Vendors. My Suite opens the Safety chapter. Quantity persisted through reload and the Decision Log PDF contained the reply. That PDF check does not verify the full Binder export.
- tests/browser/services-card-heights.cjs measured six 108 px cards at 320, 375 and 390, and six 219 px cards at 1280. No horizontal overflow. This covers the sample Services screen.
- node scripts/audit-founder-cohesion.mjs passed 20/27. The seven failures below remain open. The generic delivery walkthrough passes while brand-specific product reconciliation fails.
- Remaining verification includes the other 31 historically failing browser walks, physical iPhone, full Binder export and deployed build identity. Repeat on a clean checkout before release.

## Earlier Build 253 evidence

- Integrated test branch at audit start: Build 253, engine 1.8.54, plan format 17, guide 51, library 20. Builds 252–253 already introduced the shared start card across Today, My Menu, Money and My Suite, aligned the Money row buttons and made the start-card layout container-aware. Preserve those changes.
- On the published engine source, generated parts, actual knowledge and existing fixtures, 206 existing test cases from connected-roadmap, connected-today, connected-sheet-own/choose/confirm-file, connected-brand, connected-search, connected-visit, connected-ledger and monthly-profits-refinement passed in an isolated JavaScript runner. This is not the full Node npm suite or a live browser test. The runner substitutes test/assert and imports; it executes the real test callbacks and engine.
- 18 plan-build smoke checks (six actual service IDs: skin, micro, peels, inject, devices, body; three roles: esthetician, rn, np) completed with no part errors. This verifies the data model only, not role/scope legality or UI suitability.
- The previous Build 251 connected-founder trace was replayed after the candidate screen fixes: 20 pass, 6 of its original 26 assertions fail. Adding the custom-ID privacy case gives 20 pass, 7 fail in the extended trace.
- Eight focused screen/engine checks passed while developing the candidate, including fresh, selected, unpriced, draft, deferred, mixed draft warning, manual vendor visibility and pending vendor-account state. Four regression tests are included and passed in the isolated runner. Do not sum these as independent full-suite tests: there is overlap.
- Actual screenshot of Services shows the two Ember-advice tiles shorter than adjacent cards. Source confirms mixed wrapped/unwrapped grid children plus desktop equal-height outer rows. Candidate now uses the same wrapper for every card and separate card/advice row tracks. Desktop CSS changed; actual page measurement still required.
- Blocker: GitHub is not reachable by the local browser environment; the connected browser could not attach earlier, and opening the live test build JSON through public browsing was unavailable. No live click walk, PDF render, exact mockup comparison or full repository command was executed here. Claude's browser evidence is reported separately, not claimed as this audit's own.

## Candidate fixes already written (screen-only)

Update: Build 254 has since standardized the primary plum/gold and secondary cream button family. Preserve `public/styles/buttons.css`, its last-load position, all of its existing changes and the latest manifest when reconciling this candidate. The extra fixes below are staged on the same PR, not deployed.

| ID | Change | Evidence / remaining check |
| --- | --- | --- |
| UI-254 | Services uses one wrapper for every category; Ember guidance is a separate row track on desktop. Identical images/CTA alignment intended, no hardcoded data changes. | JS parses; source test passes. Check actual selected and unselected cards in Chromium/WebKit, 320/375/390/900/1280; avoid unnecessary height and horizontal overflow. |
| E-87 | Empty Profits/Binder prompts are derived from the engine's actual exclusion reasons; no longer send deferred priced services to Set price and time. | Prior failing trace now passes and new regression cases pass. Check mixed-family button targets and linked-product repair through visible controls. |
| E-89 | While My Menu is being edited, warning list now reads the same verified draft projection as Profits. | Mixed priced + unpriced fixture confirms the unpriced treatment is visible to the warning logic. Check actual headline and recovery suppression in browser. |
| E-85 (screen portion) | Vendor list reads Money-only opening orders, including known/custom names, via the same reader used by Binder; account uses existing writer. | Skin Script and custom line appear in vendor reader; existing pending-account writer persists. Original Binder trace passes. Claude must still confirm roadmap/Today vendor targets and persistence/privacy across reload. |
| MVP-A01 | Inventory and Supplies show one manual Add action in writable scoped views; new manual entries become visible in the appropriate list; read-only views do not offer the action. | Existing save path retained; verify filtered add, cancel and reload in browser. |
| MVP-A02 (screen portion) | Expired records stay on file but no longer count as current in Binder summary/PDF checkbox and My Suite completion; Safety lists the renewal among unresolved records. | Engine's historical on-file flag remains untouched. Claude review other safety totals and reminder routes. |
| UI-255 | Directed Start a service from Profits selects an actual opening family, not a deferred default. | Same My Menu action; browser click and focus/return checks required. |

## Master fix list (one backlog)

Priority **P0** = launch blocker; **P1** = MVP functional or comprehension requirement; **P2** = cohesive visual/accessibility polish; **V** = acceptance verification, not a claimed defect. Do not create unrelated new capabilities. The named E findings are reproducible; the other items are explicit visual evidence, existing reported limitations, or a test obligation.

| ID / priority | Area | What to fix or prove | Owner / status |
| --- | --- | --- | --- |
| E-82 / P0 | My Road -> purchasing -> Money | Same quoted $920 brand order entered in the existing first-order task creates a second generic $920 expense. Total $2,663.98 -> $3,583.98. The unrelated Christina brand becomes covered by the generic line. Use stable existing order identity and explicit brand/coverage; preserve genuine historical payments and legacy records. | Claude; reproduced, open |
| E-83a / P0 | Money / deposits | Partial $300 payment on a completely unknown order changes missing count 8 -> 7, though raw amount and balance remain unknown. Preserve paid lower bound and unresolved total. | Claude; reproduced, open |
| E-83b / P0 | Money / settlement | A partial payment of $800 against an $800 planning budget reads paid without explicit settlement. A planning allowance is not an invoice. Distinguish confirmed quote, partial payment, settlement, overpayment/refund and unknown outstanding; no misleading recovery. | Claude; reproduced, open |
| E-84a / P0 | Money -> Binder/PDF | Monthly planning overhead $1,076.95 vs Binder $1,050; break-even 9 vs 8 in earlier same-plan trace. Use same planning basis or explicitly identify verified-only basis and saved/temporary scenario. | Claude; reproduced, open |
| E-84b / P1 | Financial detail / Binder | Covered Face Reality cleanser and mask read Amount needed; canonical brand order is omitted in financial detail. Include one brand expense, identify covered products, match totals/missing statuses and screen/PDF. | Claude; reproduced, open |
| E-86 / P0 | Delivery / Inventory | Generic parcel arrival completes receiving while selected cleanser and mask remain Still need; brand order unplaced. Reconcile explicit item/quantity receipt, partial shipments, damaged goods and undo. First-delivery milestone may complete only with honest remaining items visible. | Claude; reproduced, open |
| E-88 / P0 | Saved-plan privacy | G.shareable redacts a custom brand display name but retains name-derived record ID and sourceRefId (synthetic slug audit-private-name). Shared payload still exposes reversible words. Verify actual Worker boundary; use opaque stable IDs or privacy-safe mapping with migration and linked receipt/account continuity. Do not publish real customer data. | Claude; reproduced payload, not observed network exposure |
| E-85 / P1 | Vendors / supplier accounts | Money-only Skin Script/custom brand must appear in Vendors, Binder, task targets and follow-ups with one identity. Screen read fixed; engine target and saved identity tests remain. | Both; candidate screen pass, integration pending |
| E-87 / P1 | Shared empty states | Already-priced later treatment must not be asked for a price; price-only/time-only/draft/missing-product prompts lead to exact repair. | ChatGPT; candidate pass, browser pending |
| E-89 / P1 | Profits draft | Mixed priced/unpriced draft warning must match what is counted and withhold unsupported payback. | ChatGPT; candidate reader pass, browser pending |
| UI-254 / P1 | Services layout | All six cards have common dimensions, image treatment and aligned add buttons; Ember advice outside the card track. No extra vertical whitespace, no text clipping. | ChatGPT; Chrome heights and overflow verified, device review pending |
| V-01 / V | Assessment and Foundation | Fresh, partially filled, skip/back, edit role/region/budget/opening date; preserve answers and show accurate downstream role, safety and financial changes. No reset, no false approval. | Both; browser/role-policy verification |
| V-02 / V | Services discovery | Each six-family path; opening/considering/later, niche filters, brands, search, add own product, product replacement/cancel, equipment and linked picks. Preserve intent and shared product IDs, do not silently drop paid commitments. | Both; existing regression plus live journey |
| V-03 / V | My Menu | Add first service from Today/Profits/Binder and correct opening family even when other families are later; unpriced/time-only, add-ons, shared products, series/package, edit/remove/undo, read-only client preview. No empty or duplicate Add a service row; existing menu choices retained. | Both; browser pending |
| V-04 / V | To open | Brand sheet, manual line, estimate/quote/receipt, equipment, owned/provided, optional and later items; visible unknown amounts and distinct statuses. Confirm source links and return focus. | Both; purchasing defects above must resolve |
| V-05 / V | Monthly | Annual-to-monthly conversion, rent from selected suite, recurring software/insurance, included charges, shared jobs, per-visit supplies not double-counted. Missing versus zero, source/edit/undo/reload. | Both; isolated pass, browser pending |
| V-06 / V | Profits | Sliders +/- keyboard/touch and Day/Week/Month, workday calendar, exact price/time/supply edit sync, 0 visits/loss/unknown/partial/saved mix versus temporary scenario, break-even and recovery. First slider visible at 375/390; 320 may scroll naturally without hidden primary action. | Both; browser pending |
| V-07 / V | Today / My Road | One active task, next step agrees with road, reordering/swapping/adding/removing, completion/undo, skip, waiting/callback and planned date persist. Do not mark steps done just because price is entered. | Both; 37 Today tests passed, continuous UI walk pending |
| V-08 / V | Task sheets | Same task/answer from every door; next unanswered question, note/schedule later, wait/return, linked Money expense, confirmation and return position. Check that tasks with no cost do not create charges. | Both; 61 own/choose/confirm-file callbacks passed in isolated runner, actual UI pending |
| MVP-A01 / P1 | Manual inventory | Add my own item and supply remain available under filters, no read-only writes, correct group and visibility after saving. | Candidate screen fix; browser pending |
| V-09 / V | Suite / Inventory | Compare two suites, only chosen terms affect costs; suite-provided bed $0, owned separate, private location, add manual product, stock quantity/expiry, edit/remove, ordered/arrived status and reload; receiving and order ledger agree. | Both; older tests opening-inventory and suite-provides-spot reported failing; resolve or prove obsolete |
| V-10 / V | Service Safety | All opening services and roles/states, scoped evidence, no unsupported regulatory approvals or made-up protocols, shared records once, credentials, license/insurance renewal, required versus optional, changes propagate to Binder. | Claude; evidence review and UI required |
| MVP-A02 / P1 | Records / renewals | Verify expired records read renewal needed in Binder, Safety, Today, roadmap and PDF; preserve actual on-file evidence, never infer current approval. | Candidate display fix; Claude engine/count and browser acceptance |
| MVP-A03 / P1 review | SDS and device records | Link applicable reviewed exact-product SDS and exact-model instructions to existing supplier/device/record identities; no blanket SDS requirement or compliance claim. The earlier audit found draft material, not published guidance. | Professional review / Claude; recheck publication and applicability, no invented clinical content |
| MVP-A04 / P1 review | Service-specific preparation | Review manufacturer instructions, applicable training/scope, clinician-reviewed procedure/consent/aftercare references and escalation guidance for opening treatments. Use existing Safety/records/Binder, no invented protocol or new saved fields. | Professional review / Claude; content gap, not a runtime defect |
| MVP-A05 / V | Readiness sequence | Rehearsal prerequisites and open records: distinguish harmless test appointment from readiness for live clients; no false clearance. | Claude semantic review |
| MVP-A07 / V | Digital / branding | Existing business email for roles requiring privacy review, provider-independent applicability; brand-feel reachable in owning screen and reflected in Field Kit. | Claude guide/UX review |
| MVP-A08 / V | Exact device documentation | Check selected body equipment and other device-specific training/record applicability using reviewed sources, not generic category assumptions. | Professional review / Claude |
| V-11 / V | Opening Binder | Nine existing chapters, correct names/counts, no stale financial facts, same model screen/PDF, chapter open/close, links land in original owning screen, no duplicate workflow. Export and Share actual PDF; private Decision Log stays out. | Both; model inspected, PDF/browser pending |
| V-12 / V | Save / returning founder | Fresh and returning synthetic plans; reload and reopen from a second entry point; old plan formats and new format 17; no lost receipts, no duplicated order, no private ID/name leak, no cross-practice access. Verify actual server boundary in test environment with permitted sample accounts only. | Claude; persistence/security gate |
| V-13 / V | Demo / Ember | Test guided tour and skip; no overlay trapping focus or hidden CTA; /start demo same actual product, demo locks and end state correct, no real-plan writes. | Both; actual full demo walk pending |
| V-14 / V | Browser regressions | Build 254 handoff reports 32 named browser walks failing on both 253 and 254. Treat as an unresolved acceptance matrix: distinguish stale selectors from real customer failures, repair and rerun without weakening business assertions. | Claude; outstanding; see list below |
| UI-01 / P2 | Design tokens | Preserve Build 254 button family (plum gradient primary, cream secondary). Harmonize heading hierarchy and fonts (Playfair/Inter vs Cormorant/Plus Jakarta Sans) using founder-approved tokens, not a global reset. | Claude button work integrated; heading/visual verification remains |
| UI-02 / P2 | Cards / empty screens | Shared component already improved in 252–253; match perceived width, image ratio, gutter, padding, hierarchy and CTA height in each container. Cards must grow for long copy and accessibility text size. | ChatGPT; verify, no claim of current defect beyond Services |
| UI-03 / P2 | Buttons and filters | One primary action per screen, consistent secondary/text actions, amount/edit alignment, ≥44px touch area where possible, category filter pattern, focus/pressed/disabled states, no duplicate plus rows. | ChatGPT; verify |
| UI-04 / P2 | Navigation and sheets | Same back/close affordance, bottom sheet spacing and gestures, scroll restoration, safe-area/keyboard, no stacked empty sheets, no modal dead ends. | Both; verify |
| UI-05 / P2 | Illustrations and copy | Small consistent high-quality art; unbranded category art, correct branded product art, no clipping, source/status labels and clear next actions. Avoid unnecessary white space and overly long copy. | ChatGPT; visual verification |
| V-15 / V | Deployment and acceptance | Full npm test, guide/parts/release checks; inspect newest test branch and resolve conflicts; actual test build number/commit must agree. Real browser at 320/375/390/1280 and actual iPhone review. Preserve marketing and production. | Both; pending |

## Earlier task audit and regression reconciliation

PR #115's Build 243 audit evaluated 74 synthetic scenarios, 2,961 task/record instances, and 72 of 73 guide definitions; the remaining brand-feel decision is intentionally not a roadmap task. Those counts are historical, not a new Build 254 rerun. MVP-A01 through A08 are now represented in the master list above: A06 is covered by E-85/V-04/V-09; A02, A03, A04, A05, A07 and A08 are explicitly retained. PR #115 and PR #119 are historical evidence, not competing implementation queues.

Build 254 handoff reports these failing browser walks on both 253 and 254: `add-a-service`, `audit-fixes`, `build-179`, `build-182`, `callback-log`, `candle-00-profile`, `connected-home`, `filter-standard`, `guides`, `home-stairs`, `milestone-answers`, `milestone-foundation`, `money-first-estimate`, `mvp-acceptance`, `opening-inventory`, `opening-money`, `room-connected`, `room-guidance`, `search`, `services-way-back`, `start-page`, `suite-172`, `suite-provides-spot`, `suite-record`, `suppliers-178`, `task-fold`, `task-safety-money`, `today-final`, `today-records`, `today-swap`, `unified-launch`, `week-desk`. (32 named walks in the handoff; count the names rather than relying on an aggregate.) Record each failure's reason, whether stale or functional, and new passing evidence. Do not remove a test solely because a layout changed.

## Acceptance sequence (no coaching)

1. Start a clean test-only plan from assessment; choose an opening facial and a second service for later; select two brands, actual products and optional equipment.
2. Build one treatment from the opening family, price/time/supply, add a second treatment with an unresolved field, return through Profits and repair it.
3. Budget $800 and a separate $400 brand; replace $800 with $920 quote, record $200 deposit. Exact delta +$120 and remaining $720; neither selection nor deposit owns or receives product.
4. Enter monthly rent and annual insurance. Compare Monthly and Profits calculations; switch calendar views, set saved mix, test temporary sliders and reload.
5. From Today/My Road place the same quoted order without re-entering its price or duplicating the expense; schedule vendor follow-up; receive only part and confirm quantity/location/remaining. Inspect Inventory, supplier account and task status.
6. Open all nine Binder chapters, compare same plan, export/share PDF, check old and updated costs and private notes. Repeat with a returning legacy generic order, a provided bed and existing payment.
7. At each tap the founder can answer: **What happened? Where did it go? What is missing? What can I do next? Can I undo or return?** If a step needs a hint, a re-entered fact, or an inconsistent number, record it and repeat that path after correction.

## Reproduce

`node scripts/audit-founder-cohesion.mjs` (reports the remaining failures, exits 1 until corrected); `node --test tests/mvp-cohesion-screen.test.mjs` (candidate screen regressions). Use `npm test`, `npm run guide:check`, `npm run parts:check` if available, and `npm run release:check` on the latest integrated candidate. Reconcile provisional cache stamps with the actual next build number. Do not merge or deploy merely because isolated checks pass.

**Scope:** audit and screen-fix candidate only. Engine/data issues belong to Claude's review. No production, test deployment, real customer data or saved format changed.
