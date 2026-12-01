# Industry visual inventory — Build 10 asset candidate

For the integrated catalog, use the [image lookup by permanent product and brand ID](industry-image-subjects-library-11.json). The original acquisition rows below preserve evidence and rights decisions.


Updated December 1, 2026. PR #29 is based on the Build 10 test baseline. This is asset-only work: no engine, canonical knowledge, layout, Ember, marketing, production or later-candle changes.

## Actual results (previous comparable discovery checkpoint)

- **43 actual local files remain on the branch:** 12 previously existing service/room files plus 31 original representative WebPs from the prior session. No new binary was added in this pass.
- **202/222 (91.0%) mapped inventory subjects**, including 25 shared-provider mark mappings; 177/222 (79.7%) excluding those reuses. Physical/service discovery: 139/157 (88.5%). 20 subjects remain missing.
- 105 distinct active image-reference URLs: 96 physical-photo references and 9 newly recorded brand/provider mark references. This pass adds 9 physical references, 9 identity-mark references and 1 provider mapping. All new references are held. Four direct original images opened; the remaining 14 were observed in image-search previews, not downloaded.
- 20 missing subjects retained; 4 new blocked source leads not counted. Earlier blocked links remain historical even when an alternate lead is found.
- **90% discovery reached under the mapped-subject metric. Actual customer-facing image coverage remains unmeasured and not accepted.** No held or mismatched image is a completed local asset.

| Category | Inventory subjects | Local file present | Held reference/mapping | Missing |
|---|---:|---:|---:|---:|
| service | 6 | 6 | 0 | 0 |
| treatment | 13 | 13 | 0 | 0 |
| room category | 6 | 6 | 0 | 0 |
| skincare product | 30 | 0 | 24 | 6 |
| professional program | 2 | 0 | 2 | 0 |
| consumable | 22 | 0 | 16 | 6 |
| device | 40 | 0 | 38 | 2 |
| device accessory | 1 | 0 | 1 | 0 |
| furniture | 18 | 0 | 17 | 1 |
| skincare account | 5 | 0 | 5 | 0 |
| digital or business | 20 | 0 | 20 | 0 |
| brand mark | 38 | 0 | 36 | 2 |
| restricted product identity | 3 | 0 | 0 | 3 |
| generic supply or room | 18 | 18 | 0 | 0 |
| Total | 222 | 43 | 159 | 20 |

### Follow-on findings

Earthlite Ellora and Everest Spa each have distinct configuration evidence. VI Peel Precision Plus is the 10-unit box reference, not an assumed selected package. GlyMed Basic Student Kit has an exact visible reference; its three seasonal holiday kits have confirmed official identifiers but inaccessible image bytes. SkinPen Elite treatment-kit, Exceed cartridge, ISO Tips and Sharps case references remain configuration/third-party holds. Brand leads are not product photos. Keep the disputed SkinAct tray identity and newer Sciton/Geneo packages unresolved rather than duplicating base-device imagery.

## Local asset QA

Real Chromium standalone gallery at 390x844 and 1280x800 using exact file bytes: 31/31 decoded at each width, 31/31 nonempty alt, all square and contain-fit, no oversized images, no horizontal overflow, no page JS errors. This is not app acceptance or a full accessibility audit. Browser local file navigation was blocked, so the test used embedded copies of the same bytes.

[Phone screenshot](../review/industry-assets-build10/gallery-390.jpg) · [Desktop screenshot](../review/industry-assets-build10/gallery-1280.jpg) · [QA evidence](../review/industry-assets-build10/qa-results.json)

## Canonical integration handoff

- [31 exact file records](industry-representative-asset-pack-build10.json): file paths, hashes, sizes, alt, original-generated provenance. This supersedes the earlier external-pack manifest as installation evidence.
- [13 existing treatment-ID asset candidates and 18 held category mappings](industry-asset-promotion-handoff-build10.json). Claude owns publication. Generic supply subjects are not new required purchases or a second runtime map.
- [Manufacturer permissions triage](industry-asset-rights-review-build10.json) and [photo reference queue](industry-image-reference-review-2026-12-01.json).
- [Machine-readable inventory](industry-visual-inventory-2026-12-01.json).

Do not substitute representative illustrations for exact branded product photos. All manufacturer and reseller photos remain held until permitted use and exact model/SKU/market/pack are established. Manufacturer media portals for provider marketing do not grant an independent platform automatic permission. No external photos were copied to the branch. The remaining 18 missing identities and all held records are retained in the inventory.

## Actual 90% acceptance gate

After canonical asset publication and integrated release, enumerate unique visible selectable industry IDs and all appearances across the six service families on phone and desktop. Verify local load, appropriate semantics, exact product identity where named, approved use, crop and alt. Count only eligible meaningful rendered images, exclude generic placeholders for named models and held references; report overall and per family against 90%. The current guide/renderer may not expose every draft inventory subject as a card, so the 222-item inventory is not the app denominator. No full app checkout or live browser session was available in this chat. Full regression, integrated browser validation, and deployment remain required before founder acceptance.

## Acquisition closeout update

- 31 original representative WebPs committed in the preceding work, with exact hash/size verification. Total local files: 43 including 12 previously existing service/room images.
- Photo/mark inventory mapping remains 202/222 (91.0%) under the previous comparable metric. Two newly inspected regulatory carton-label artworks add identification-only references: 204/222 (91.9%) when included, not 204 product photographs. Excluding shared mark mappings: 179/222 (80.6%) including label-only records.
- 107 active distinct URLs: 96 physical photo references, 9 identity-mark references, 2 regulatory label images. All external references remain held. 18 missing subjects now each have an explicit blocker and next action.
- 48 consolidated rights-holder/identity groups across all 179 nonlocal subjects; 19 official public contact routes checked; **0 outreach sent and 0 permissions granted**. Shared mark mappings are not additional distinct photo requests.
- Current Build 10 source-level preflight: 67 canonical service/treatment/brand/product identities, 6 published reviewed local asset subjects, 13 treatment candidates pending publication. Static source records are not an actual UI denominator. No new binaries, full app test, or deploy in this pass.

See [acquisition closeout](industry-asset-acquisition-closeout-build10.md) for all remaining dispositions and permission handoff. The earlier table above is the previous comparable photo/mark snapshot before two regulatory-only references.
