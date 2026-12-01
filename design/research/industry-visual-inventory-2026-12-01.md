# Industry visual inventory — Build 10 asset candidate

Updated December 1, 2026. PR #29 is based on the Build 10 test baseline. This is asset-only work: no engine, canonical knowledge, layout, Ember, marketing, production or later-candle changes.

## Actual results

- **31 original representative WebP files committed and hash-verified:** 13 treatment scenes and 18 supply/room-category images, including the previous 16-image pack plus 15 newly generated supplies. 358,964 bytes total, native 309–310px square.
- **43 actual local image files confirmed in the branch:** the 31 new files plus 12 existing service/room assets.
- 87 distinct active source photo references, including 7 newly inspected missing subjects and 6 corrected retail/backbar reference replacements with history. 5 direct image requests failed; not counted.
- 183/222 (82.4%) inventory subjects have local files or held/mapped reference evidence. Excluding 24 shared provider mappings, 159/222 (71.6%). Physical/service subjects: 130/157 (82.8%). 39 subjects remain missing; 17 more mapped subjects would reach 90% *discovery*.
- **Actual integrated app visual coverage: not measured. 90% customer-facing target is not reached or verified.** Local assets are not necessarily rendered, and held references are not images ready for customers.

| Category | Inventory subjects | Local file present | Held reference/mapping | Missing |
|---|---:|---:|---:|---:|
| service | 6 | 6 | 0 | 0 |
| treatment | 13 | 13 | 0 | 0 |
| room category | 6 | 6 | 0 | 0 |
| skincare product | 30 | 0 | 21 | 9 |
| professional program | 2 | 0 | 2 | 0 |
| consumable | 22 | 0 | 12 | 10 |
| device | 40 | 0 | 38 | 2 |
| device accessory | 1 | 0 | 1 | 0 |
| furniture | 18 | 0 | 15 | 3 |
| skincare account | 5 | 0 | 4 | 1 |
| digital or business | 20 | 0 | 18 | 2 |
| brand mark | 38 | 0 | 29 | 9 |
| restricted product identity | 3 | 0 | 0 | 3 |
| generic supply or room | 18 | 18 | 0 | 0 |
| Total | 222 | 43 | 140 | 39 |

## Local asset QA

Real Chromium standalone gallery at 390x844 and 1280x800 using exact file bytes: 31/31 decoded at each width, 31/31 nonempty alt, all square and contain-fit, no oversized images, no horizontal overflow, no page JS errors. This is not app acceptance or a full accessibility audit. Browser local file navigation was blocked, so the test used embedded copies of the same bytes.

[Phone screenshot](../review/industry-assets-build10/gallery-390.jpg) · [Desktop screenshot](../review/industry-assets-build10/gallery-1280.jpg) · [QA evidence](../review/industry-assets-build10/qa-results.json)

## Canonical integration handoff

- [31 exact file records](industry-representative-asset-pack-build10.json): file paths, hashes, sizes, alt, original-generated provenance. This supersedes the earlier external-pack manifest as installation evidence.
- [13 existing treatment-ID asset candidates and 18 held category mappings](industry-asset-promotion-handoff-build10.json). Claude owns publication. Generic supply subjects are not new required purchases or a second runtime map.
- [Manufacturer permissions triage](industry-asset-rights-review-build10.json) and [photo reference queue](industry-image-reference-review-2026-12-01.json).
- [Machine-readable inventory](industry-visual-inventory-2026-12-01.json).

Do not substitute representative illustrations for exact branded product photos. All manufacturer and reseller photos remain held until permitted use and exact model/SKU/market/pack are established. Manufacturer media portals for provider marketing do not grant an independent platform automatic permission. No external photos were copied to the branch. The remaining 39 missing identities and all held records are retained in the inventory.

## Actual 90% acceptance gate

After canonical asset publication and integrated release, enumerate unique visible selectable industry IDs and all appearances across the six service families on phone and desktop. Verify local load, appropriate semantics, exact product identity where named, approved use, crop and alt. Count only eligible meaningful rendered images, exclude generic placeholders for named models and held references; report overall and per family against 90%. The current guide/renderer may not expose every draft inventory subject as a card, so the 222-item inventory is not the app denominator. No full app checkout or live browser session was available in this chat. Full regression, integrated browser validation, and deployment remain required before founder acceptance.
