# Knowledge expansion: completed public-source review and release candidate

> Historical handoff before independent review. Superseded for current counts, publication and held reasons by [release reconciliation](knowledge-release-reconciliation-handoff.md). Release 6 applied five treatments and 19 menus; release 7 added three brand identities. Celluma prices confirmed, but both devices remain held for suitability/contextual comparison. VEE LUXE remains held.

As of November 30, 2026. This is an internal research handoff, not a published catalog release.

## Completed

- All 98 original expansion source entries rechecked. Six additional source entries reviewed.
- 104 source observations: 95 readable public observations and nine inaccessible or insufficient-evidence observations retained as held. No unattempted original source entries remain. Source entries are not necessarily distinct URLs.
- Exact product identities and public regular versus promotional prices distinguished. Cape Cod MediSpa full-face ablative resurfacing corrected from $750 to $800, retaining the original observation in the expansion pass.
- Corrected the moved FDA peel safety monitor URL without erasing its previous address.
- Prepared `design/research/knowledge-release-candidate.json` against Claude's `2026-11-30.library.5`. It contains two LED device records with provisional IDs MMV-082/083, two linked products, five exploration treatment records, and 20 single-visit public menu observations.
- Ran the actual release-5 library validator and MMGuide 1.7.0 knowledge validator in an isolated JS harness. Sixteen preview checks passed, including selectable treatment IDs, preserved existing ledger/menu records and unchanged opening money when additions are unselected. Candidate totals: 83 ledger records, 30 published product records, 66 published menu observations, 13 treatment IDs. These are hypothetical totals after applying the candidate, not live counts.

## Files

- `design/research/knowledge-expansion-source-review.json` contains the complete public-source recheck, with exact observed evidence or failed-attempt reason.
- `design/research/knowledge-release-candidate.json` contains additive canonical-schema records, not a second runtime library.
- `scripts/preview-knowledge-release.mjs` reproduces the read-only candidate preview against the exact Claude base. Run from a checkout with release 5 and its generated bundle; supply an absolute patch path and optional base checkout path. The script refuses an incompatible base or conflicting IDs.

## Publication gate

Claude remains the canonical library/engine publisher. Reconcile with the current branch first; do not merge this older research branch over the newer engine. Review the candidate with the existing browser/source verifier, run the actual Node preview, compiler, full npm tests and guide:check, inspect real companion UI and mobile behavior, then promote only appropriate entries to the canonical files. No production or staging deployment has been performed here.

The original 64 candidate identities are retained, not automatically published. Advanced devices, medication identities, treatment-specific compatibility, quotes, state/profession scope, approved assets and clinical suitability remain separate evidence gates. PRP/PRF holds remain explicit. Do not turn a vendor identity, FDA listing, professional account, commercial menu or training certificate into a finding of suitability or legal permission. Do not auto-add purchases from an exploration treatment. Confirm treatment-specific UI handling of the five new choices and the single-session comparison groups before publication. The two LED prices are public regular prices, not verified professional quotes. The included-stool chair and starting-price Earthlite records remain held for duplicate-cost and price-basis review.

Monthly workflow and monitor definitions exist; CI execution is not confirmed active and no full Playwright audit was run during this public-text recheck. The complete verified national clinical and procurement library is not finished; the bounded source-review pass is finished and the tested additive release candidate is ready for review.
