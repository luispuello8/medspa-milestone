# Industry visual inventory: founder acceptance gate

Updated December 1, 2026. Research-only PR #29. Build 9 integration and Ember/company branding remain outside this work.

**Goal: 90% actual meaningful visual coverage on selectable industry cards in the integrated founder test.** The inventory is an acquisition/review queue, not an app coverage measurement.

## Current measured inventory

- 222 distinct inventory subjects (unchanged denominator).
- 161/222 (72.5%) have a candidate image or mapped held reference, including 24 provider identity mark reuses.
- 137/222 (61.7%) excluding those provider mark mappings.
- 108/157 (68.8%) physical/service subjects have candidate imagery or held photo references.
- 61 inventory subjects remain missing. 39 additional mapped subjects would reach the 200/222 discovery threshold.
- 12 existing PR28 local candidate images; 16 original images produced as external pack, pending repository ingest.
- 80 unique source photo URLs: 46 straightforward card candidates held for rights/model review; 34 also held for variant, source, configuration, promotional art or resolution review.
- 29 legacy held manufacturer marks and 24 explicit reuse mappings for nonphysical cards. These are not 53 distinct newly acquired marks.
- Actual deployed visual coverage: **not measured. No claim of 90% completion.**

| Category | Subjects | PR28 local* | External pack | Held card reference | Held quality/variant | Held mark | Mapped existing mark | Missing |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| service | 6 | 6 | 0 | 0 | 0 | 0 | 0 | 0 |
| treatment | 13 | 0 | 13 | 0 | 0 | 0 | 0 | 0 |
| room category | 6 | 6 | 0 | 0 | 0 | 0 | 0 | 0 |
| skincare product | 30 | 0 | 0 | 3 | 13 | 0 | 0 | 14 |
| professional program | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 |
| consumable | 22 | 0 | 0 | 7 | 3 | 0 | 0 | 12 |
| device | 40 | 0 | 0 | 24 | 14 | 0 | 0 | 2 |
| device accessory | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| furniture | 18 | 0 | 0 | 12 | 3 | 0 | 0 | 3 |
| skincare account | 5 | 0 | 0 | 0 | 0 | 0 | 4 | 1 |
| digital or business | 20 | 0 | 0 | 0 | 0 | 0 | 18 | 2 |
| brand mark | 38 | 0 | 0 | 0 | 0 | 29 | 0 | 9 |
| restricted product identity | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 3 |
| generic supply or room | 18 | 0 | 3 | 0 | 0 | 0 | 0 | 15 |
| Total | 222 | 12 | 16 | 46 | 34 | 29 | 24 | 61 |

*12 local candidates are from PR28 metadata, not re-tested in this pass. The 16 new WebP category assets are real files produced in the conversation, with native dimensions 309–310 px, alt text and SHA-256 recorded in the pack manifest. The binary ZIP is delivered separately; proposed repo paths do not exist merely because the manifest names them. Two generated infographic mockups displayed invented 90% totals; neither is part of the asset inventory or proof of coverage.

## Work this pass

- 43 additional distinct source image references, including exact equipment, furniture, skincare and consumables. Source images opened or visually inspected in image search as documented per record. A retail image is not proof of a backbar package; foreign and third-party product images are identity leads only.
- 13 treatment and three generic supply photo candidates cropped and packaged. Native small-card resolution only; verify semantic fit. No named model or actual patient claim. Remaining 15 generic supplies still missing.
- Explicitly map 24 existing provider marks to nonphysical digital/account/program cards, without falsely claiming new unique marks. Microsoft 365 and Google Workspace remain missing pending exact identity references.
- No new clinical, price, purchase, regulatory, suitability or brand-use claims.
- Validate unique subject IDs, unique photo URLs, one-to-one reference and pack mapping, held rights, and provider mark identity links. No browser or integrated acceptance test run.

## 90% release test

1. Enumerate unique selectable industry card subjects and rendered appearances across all six service families and representative founder scenarios at phone and desktop widths.
2. For each image, verify actual local file, reviewed rights, correct exact model/SKU/pack or clearly labeled original representative category image, semantic fit, crop and alt text.
3. Exclude blank, unrelated, wrong model, unapproved, remote and generic placeholders for named products. Separate meaningful category images and exact branded product images in results.
4. Require at least 90% unique subject and appearance coverage, and at least 90% within each service family. List remaining uncovered cards.
5. Obtain permitted manufacturer media and professional packaging images, ingest the original category pack, produce or acquire the missing supply images, reconcile through Claude's canonical asset publication process, then test the integrated app. Do not alter PR28 while it is being reviewed.

## Files

- [Machine-readable inventory](industry-visual-inventory-2026-12-01.json)
- [Source-photo reference queue](industry-image-reference-review-2026-12-01.json)
- [Representative category asset manifest](industry-representative-asset-pack-2026-12-01.json)

No changes to engine, runtime, canonical research, saved plans, company branding or deployment. All external photos remain held. No manufacturer authorization inferred from public availability.
