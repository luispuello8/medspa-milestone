# Medspa Milestone — service library expansion handoff

As of 2026-11-30. Branch: `chatgpt/knowledge-operations`. This is an internal review package, not a published catalog release.

## Delivered
- Four expansion passes: `knowledge-expansion-pass-1.json` through `knowledge-expansion-pass-4.json`.
- `knowledge-coverage-index.json`: 38 subject rows (six existing categories, one proposed category, eight existing treatments and 23 proposed treatments). All rows explicitly distinguish published partial evidence, draft identity/pricing evidence, draft contextual evidence or safety hold.
- 98 source entries (not necessarily distinct pages), 64 held identity candidates (including family indexes and existing-ledger aliases), 27 draft and two held service-price observations.
- Six safety flags, two excluded regenerative evidence records, and jurisdiction review groups for MA, RI, FL and federal occupational exposure.
- `knowledge/research/monitoring.json`: 30 text-presence watches, seven discovery roots and six structured-product monitor configurations. No live browser baseline for the added monitors has been run.
- `scripts/validate-expansion.mjs`: read-only cross-file validation. Equivalent function executed against fetched committed data: passed with zero errors across 38 subjects, 98 sources, 64 candidates, 29 menus, six safety flags and two evidence exclusions. Node CLI, full npm suite and browser verification still need to run in the repo environment.

## Publication gates
1. Reconcile current integration branch and existing catalog/ledger IDs; do not create duplicate SkinAct diamond microdermabrasion (MMV-016) or Sciton mJOULE (MMV-025). Family records are indexes, not extra devices.
2. Independently read exact evidence; distinguish 510(k)/PMA or label identity from current market availability, exact model, intended use and professional authorization. No prescription procurement links, dose guidance or automatic medical recommendations.
3. Confirm applicable state, role, training, delegation, entity/facility and insurance requirements. MA/RI/FL source references are a start, not nationwide coverage or definitive legal rules.
4. Validate exact configuration, compatibility, pack quantity, service/maintenance, commercial basis, dated quote or account-only status and asset rights. Do not turn unknown into zero or marketing price into regular/wholesale price. Keep professional quotes separate from public retail offers.
5. Validate service-price rows against the source row, duration, area and modality. Per-unit/syringe/area billing needs an explicit contract; keep held until then. Do not calculate comparable market defaults across incompatible services.
6. Preserve model-specific FDA warning letter hold for CrystalFrax Pro, Abigon Pro and Bionexis Lite Pro. It does not apply automatically to other Zemits models. No matching exact legacy ledger records found in snapshot. Review official response/closeout and current regulatory status; page absence does not remove a hold. RF microneedling, peels, microneedling combinations, exosomes and counterfeit neurotoxin concerns require separate review. PRP/PRF evidence tied to bone-graft handling does not substantiate aesthetic procurement.
7. Use existing library schema, publication workflow, compiler and regression tests. Promote only independently verified claims; keep new treatment IDs disabled until scope and downstream decision logic are reviewed. Preserve user decisions and historical purchases.
8. Run from repository root: `node scripts/validate-expansion.mjs`, `npm test`, `npm run guide:check`, then existing `npm run research:audit`. Calibrate new monitor scopes and baseline; compare a second run. Existing monthly workflow is not confirmed active until merged to default branch and Actions enabled. Add promoted sources to existing verifier. Audit queues are evidence and change candidates, not permission to publish.

## Coverage limits
All planned service families have an explicit evidence or hold row. This is not a complete validated national product catalog. The four passes do not change library.4 (17 published brands, 28 published product records, 46 published menu observations, 81 ledger rows). Exact quotes, model-specific consumables, facilities and state-by-state scope, full comparable menu-price coverage, approved brand/product assets and independent verification remain outstanding. Prioritize safe useful facial/peel candidates and capital protection, then verified advanced devices and medical identities subject to review. No second runtime catalog and no UI, production or deployment changes.
