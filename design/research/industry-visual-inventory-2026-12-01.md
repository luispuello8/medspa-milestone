# Industry visual inventory — founder acceptance gate

Date: 2026-12-01. Research-only branch from the integrated test baseline. The consolidated Build 9 candidate remains unchanged. Company branding and Ember are explicitly out of scope.

The founder's requirement is **90% meaningful image coverage in the actual customer-facing industry cards**, not 90% of a research spreadsheet. This is a release quality gate, not a current readiness claim.

## Inventory snapshot

| Category | Subjects | Candidate local* | Held model reference | Held quality / variant | Held mark | Missing |
|---|---:|---:|---:|---:|---:|---:|
| service | 6 | 6 | 0 | 0 | 0 | 0 |
| treatment | 13 | 0 | 0 | 0 | 0 | 13 |
| room category | 6 | 6 | 0 | 0 | 0 | 0 |
| skincare product | 30 | 0 | 2 | 4 | 0 | 24 |
| professional program | 2 | 0 | 0 | 0 | 0 | 2 |
| consumable | 22 | 0 | 2 | 1 | 0 | 19 |
| device | 40 | 0 | 21 | 6 | 0 | 13 |
| device accessory | 1 | 0 | 0 | 0 | 0 | 1 |
| furniture | 18 | 0 | 0 | 1 | 0 | 17 |
| skincare account | 5 | 0 | 0 | 0 | 0 | 5 |
| digital or business | 20 | 0 | 0 | 0 | 0 | 20 |
| brand mark | 38 | 0 | 0 | 0 | 29 | 9 |
| restricted product identity | 3 | 0 | 0 | 0 | 0 | 3 |
| generic supply or room | 18 | 0 | 0 | 0 | 0 | 18 |
| Total | 222 | 12 | 25 | 12 | 29 | 144 |

*12 local assets are reported in PR28: six service and six room-category scenes. They were not deployed or re-tested in this research pass. All 37 newly inspected manufacturer image references remain held. 25 are usable-looking candidates pending identity and rights review; 12 also require image quality or exact variant correction. The 29 historical mark references are not validated product photos. Actual runtime coverage: **not measured**.

The physical/service subset has 157 inventory subjects, of which 12 are existing local candidates and 37 have newly inspected references. This denominator includes draft identities and future acquisition tasks; it is not the release UI denominator.

## Required quality checks

- Confirm actual US product, model/SKU, package quantity and variant. Do not substitute another brand or generate a lookalike for named products.
- Prefer a clean manufacturer media asset with documented permitted use; record exact source page, image, date, rights evidence and local path. Do not hotlink.
- Use original, clearly labelled representative editorial images for unbranded services and generic supply categories. Avoid before/after claims or patient-identifiable content.
- Separate marks and program/software identity from physical product photography.
- The nine Glownar products that shared a generic collection image now have separate inspected references. Other legacy reused images remain unverified. Model-specific references require review even if their filenames appear plausible.
- Resolve Hydrafacial Syndeo versus Elite and Sciton configuration distinctions. Verify Celluma Series 2 controller/variant. Do not conflate Quidion Lite with Quidion Lite Pro or DioPulse. Some skincare packshots are too small for polished cards; acquire higher-resolution originals.
- Restricted injectable product identities are included only as identification tasks, not purchasing links, offers, pricing or clinical guidance.

## 90% test protocol

1. Enumerate all selectable industry card identities and rendered appearances across the founder's six service families and actual supply/product/device paths. Include solo and multi-service plans, existing equipment, device comparison, product selection, and Money details as applicable.
2. Run actual integrated mobile and desktop sessions. Inspect whether each image resolves locally, matches the item, is appropriately labelled and has correct crop/aspect, legible detail and useful alt text.
3. Count a card as covered only if its visible image is meaningful and reviewed. Named product and equipment cards require the correct product image. Category cards can use truthful original representative imagery. Blank, generic placeholders for named models, wrong variant, unapproved media and remote images do not count.
4. Require at least 90% unique identity coverage and 90% appearance coverage overall, with at least 90% within each selectable service family. List every uncovered card.
5. Keep research and deployment separate. Do not alter PR28 while its integration review is underway. After integration, reconcile this inventory with the canonical library, clear rights and exact identity, acquire local files, wire the existing asset system, and run the visual acceptance test.

## Deliverables

- [Machine-readable inventory](industry-visual-inventory-2026-12-01.json)
- [37 inspected manufacturer references](industry-image-reference-review-2026-12-01.json)

No changes to the application, Ember, engine, saved-plan format, pricing or canonical research publication. No claim of 90% actual image coverage. No commercial-use permission inferred from public availability of a photograph.
