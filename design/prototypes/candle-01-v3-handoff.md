# Candle 01 V3: integration checkpoint

Date: 2026-11-30. ChatGPT design/research branch only. No merge, deployment, or change to the six other milestones.

## Start here

- `design/prototypes/medspa-candle-01-vision-v3.html` (commit ba963bb27c4932c7e40ffa38afbe3f283469ad17): current standalone UI reference, supersedes Personalize V2. Three stages, progressive package discovery, photography-style representative images, service-menu reveal and candle ceremony.
- `design/research/candle-01-relational-expansion.json` (302f611430e397c5df78741abb94588a3a888a8e): earlier expanded research candidates, not published.
- `design/research/candle-01-evidence-pass3.json` (c01c2aeb91ac7fbdead0421814a8fb236377bdc7): new evidence-format reconciliation. 17 sources with shows arrays, five product candidates already represented in the expansion, seven amendments, 13 asset references, ten visually inspected and three failed retrieval. All draft/held. No observed wholesale amounts were promoted. Regenerate the audit index from canonical files rather than treating its prior snapshot as current.
- `design/research/README.md`: monthly review and evidence lifecycle.
- Baseline reviewed library: `2026-11-30.library.1`, branch claude/candle-01-relational, seven published brands, eleven products, ten published menus. Please reconcile newer candidates against that library and review the proposed contract changes below.

## Contract gaps discovered by inspecting the actual prototype

| Prototype | Authoritative engine mapping / requested extension |
| --- | --- |
| facials | skin |
| signature, hydrating, acne, hydro, derma, led | trt:signature, trt:hydrating, trt:acne, trt:hydro, trt:dermaplaning, trt:led |
| microneedling | micro |
| peels-general, laser-general, body-general | peels, devices, body |
| neurotoxin and filler | Currently only inject service exists; save as vision-only ideas if supported, otherwise show the category until canonical subtypes are defined. Do not create clinical or budget implications. |
| services[item] = open, consider, later | Map consider to considering. Current contract has intent at service level only. Request optional treatment-level intent overrides. Example: signature facial opens, hydrodermabrasion later; the hydro machine stays off the opening list. Category intent is a shared default, not an override of explicitly chosen treatments. |
| prefs[item].brands, offers, other | Optional treatment-level preference overrides with service-level defaults. Resolve canonical library IDs; never persist prototype aliases. Copy a previous facial's brand preferences only on explicit action. |
| preferred system and owned flag | Separate exact system identity from ownership; require a selected model or explicit custom device before marking owned. Preserve distinct Precision/Elite. Hydro and LED system preferences wait for engine consolidation. |
| prices[item] | Map to G.setPrice with canonical treatment or service ID. Blank remains null, not zero; no automatic starting price. Optional duration can be introduced through the existing minutes field. |
| draft stage, carousel nudge | host.keep/host.recall for UI progress only. Do not port prototype localStorage plan state. |
| Save vision | host.change + G.saveVision. Candle lights on saved vision, not clinical/financial readiness. |

Proposed contract semantics: a missing treatment override inherits the service default; an explicit empty selection is distinguishable from inheritance; removing a treatment removes it from the active vision and needs without erasing actual purchases. Keep optional custom free text on-device per existing privacy contract. Please confirm canonical read/write field names before UI integration. Do not add financial arithmetic in the screens.

## Asset contract

A selected item and its visual asset must share a canonical subject ID. Never use a generic unbranded photo as evidence of an exact product. Retain the V3 original representative photos as fallback concept art; company wordmark is a separate UI element. Asset types: brand_mark, product_thumbnail, exact_model_thumbnail, vendor_bundle_art, representative_service. Suggested record: stable assetId, subjectId, type, sourceUrl, referenceUrl, attemptedOn, lastVerifiedAt, rights, publicationStatus, localPath, checksum, fallbackKey. Expose reviewed local src, alt, kind, label, fallback through the host, not raw third-party URLs. Product photos and marks stay held until rights and asset identity are checked; no third-party hotlinking in production. A failed load switches to original category art or text brand name. No fake logos. Do not use vendor before/after claims or ROI figures.

Pass 3 has particularly useful exact image references for Skin Script Discovery/Fundamentals/Power Pack, Circadia Sample/Dream/Glass Skin and SkinPen Precision Elite. IMAGE logo and two Circadia bundle art references failed retrieval; keep named fallbacks. The indexed Circadia price text conflicts with the earlier real-browser review: leave pricing account-only. Original Precision GUDID kit and case identifiers are evidence of package identity, not current stock or professional price. Celluma page identifies PRO Series 2; verify existing MMV-020 model identity before assigning exact model artwork.

## Integration acceptance checks

1. Use reviewed knowledge only, via MMGuide. No prototype hardcoded catalog, price arrays, or competing persistence.
2. Signature opens / hydro later; equipment implications exclude the later hydro system. Considering service can keep a preference without creating a purchase.
3. Circadia for signature and Face Reality for acne remain independent after reload. Reuse brands only when explicitly chosen. Removing a brand drops its selected exploration offers from active preference display.
4. Precision/Elite model supply information differs. Ownership is not inferred from exploring a model. Unknown supplies and quote-only prices stay unknown.
5. Market groups do not mix durations, areas, promotions or memberships. Never prepopulate proposed prices from observed ranges.
6. Every brand, product and treatment card has a working visual fallback. Asset errors do not affect saved selection; approved marks and exact photos reference canonical IDs.
7. Reveal shows only relevant selected items and proposed prices, with future services separated. Save and reopen My Vision; revise without relighting the candle or losing actual purchase history.
8. Test 320/375/390px and desktop; keyboard focus, touch carousel, reduced motion, storage/persistence, no overflow, no JS errors. Full engine tests and guide:check before review.
9. Existing assessment, PDF, live site and other candles stay unchanged. Do not deploy without founder approval.

## Ownership and status

Claude owns schema, research promotion/verification, MMGuide, server persistence and tests. ChatGPT owns visual assets, UI and interaction design, research drafts and review. Ask for the contract extension rather than rewriting either side's files. V3 was tested previously as an isolated standalone browser prototype; engine integration and production asset licensing have not been completed. No new browser integration test was run in this checkpoint. No new live monitoring has been scheduled.
