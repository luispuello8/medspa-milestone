# Finish everyday Supplies (MVP) — Build 238

Luis explicitly asked to finish the everyday Supplies checklist before moving to the final My Suite/Binder direction. I interpret that as approval of the previously proposed minimal Supplies slice only. It is not approval of Field Kit detail persistence, extra features, financial changes or production deployment.

## Deliverable

This PR supplies a functional integration candidate, not another proposed layout. `design/supplies/everyday-supplies.js` is a pure tested model plus an engine extension installer. `everyday-supplies-view.js` renders the four approved filters, thumbnail rows, one-tap checks, Set aside/Restore, and Add my own supply. `everyday-supplies.css` provides compact styles. `docs/mockups/everyday-supplies-238.html` is a working fictional browser review candidate with isolated demo storage. No app files held by Claude were modified.

## Frozen scope

- All / Essentials / Treatment / Cleaning, 8 everyday essentials and 6 cleaning suggestions from PR #100. Suggestions are removable, not mandatory safety or compliance requirements. No more categories or stock management.
- Treatment uses only current existing inventory product records. No generic device cartridge, sharps, PPE or compatible consumable seeded by guess. Existing 11 selected treatment thumbnail mappings can be used when the matching canonical ID is already present.
- Existing product edits/ticks keep their current commands and protected purchase rules. No duplicate selected rows. Suppress a generic suggestion when an existing product has an exact recognized equivalent name; don't merge distinct catalog SKUs or infer that washable linens are disposable covers. Set aside / restore is explicit.
- Generic/custom ticks do not change inventory, Money, vendors, roadmap completion, safety checks, costs, quantities, order dates, or readiness. Custom supply names and their IDs/ticks stay device-only. Generic fixed IDs may sync; no extra personal fields.

## Integration checklist for Claude

1. Adopt the tested candidate's extension `install(G)` as an engine part, using the existing `G.extend` conventions. Preserve the canonical ID mapping and `clean/share/change/project` behavior. Register with `engine/parts/index.js` after inventory/ledger and before any consumer, compile parts, update version/format and migration/compatibility guards. The candidate is deliberately not registered in the current app. Build 238 format is 15; a nonempty new slice needs the next format level and downgrade guards per existing contract. Confirm server/share and local restore behavior in full integration. Empty slice must be omitted.
2. Render `guide.suppliesChecklist` in the existing `todaySupplies` sheet, replacing its current products-only body, and use `counts` in `suiteCounts` / workspace. Keep the existing data host, capability guard, navigation and scroll/focus restore. Show count as checklist items in hand, not as permission to open. No parallel inventory.
3. Wire `suppliesHave/Hide/Restore/Add/Remove` through the host's plan change to `G.updateEverydaySupplies`. Explicit boolean commands, not inverse operations on stale state. For add use a random device-safe ID `sup:custom-<uuid>`, a short name field and duplicate name check against the projected rows; for remove confirm or undo. Use an existing sheet/form, not a second modal. Use `ui.itemThumb` for selected products with no mapped image. The original selected product's `supplyTick` and `openingItem` actions remain authoritative. Keep UI disabled in read-only mode. The candidate preview's sample storage and mock selected rows are never used in runtime.
4. Verify exact saved schema `plan.ext.supplies = { have: [id], hidden: [id], own: [{id,name}] }`. No new costs/qty/dates. Share strips all custom rows/ticks. Reconcile live selected products on every read. Hidden generic rows don't count; restore preserves their previous check. If an existing equivalent appears, its record wins and a generic check stays latent. Never use generic tick to undo a paid, received, provided, or ordered item.
5. Acceptance: fresh plan, returning plan, add/check/uncheck/set aside/restore/custom remove, category changes, reload, same counts Today and sheet, selected product removed/added, protected orders, suite-provided item, no money changes, sample vs real isolation, shared plan privacy, older/newer formats, all widths 320/375/390/430/1280. Run full app tests and live sample browser checks before marking Supplies finished. Do not modify production.

## Tests

27 pure JavaScript assertions passed against the exact factory used to generate the candidate modules in this PR. The included Node test file is provided for rerun in the repository; the full app suite and visual browser walkthrough were not run by ChatGPT. Runtime registration, data-version changes, and deploy are Claude-owned. No new state is currently live. The next workstream after integration and verification is the nine-chapter Opening Binder, not a new Supplies feature.
