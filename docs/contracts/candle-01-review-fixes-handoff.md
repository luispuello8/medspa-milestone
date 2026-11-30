# Candle 01 review fixes — handoff to Claude

Base: claude/review-candle-01-integrated at 1f1de79026bb0256cba15c4707dd9060c9ebc16f (MMGuide 1.7.0). No merge, deployment or canonical library changes.

## Implemented

1. Replaced all ten native confirm() sites in Candle 01 with a reusable host.confirmSheet using the existing companion sheet, history and focus path. Only an explicit affirmative action writes. Cancel, scrim, Escape, Back and dismissal do not write; guarded controller is busy while the sheet is pending. Duplicate confirmation taps are ignored. Restored input selection/value before confirmation and preserved focus after redraw.
2. Constrained concept artwork to the available width, removed intrinsic aspect-ratio/min-height expansion, set a shrinkable grid column.
3. Updated Today and Journey copy, first stair label Vision, and calendar empty state. Preserved internal menu identifiers and fallback menu flow.
4. My Vision cover illustration and title now have separate layout regions; text is on a solid espresso panel, with responsive wrapping.
5. Dates use host.fmt, short month/day, with year for a prior/future year; ISO date remains on the time element.
6. Existing orders and conflicts use engine fields committed and conflicts[].text. Stale packages, brands, supplies and models retain choices and show dated review notices.
7. Kit artwork reads k.art with a generic fallback. Please add and pass kits[].art from knowledge/engine; no index-dependent artwork remains in the screen. Added test for canonical art names against local sprite.
8. Applied scoped shrinkable Practice grid/header/swatches rules for the previously reported mobile overflow. Browser measurement required.
9. Versioned modified assets in companion.html. No changes to the engine, knowledge compiler, assessment, PDF or remaining candle logic.

## Verification

Ran the updated tests/candle-01-ui.test.mjs cases against the fetched MMGuide 1.7.0 and compiled knowledge with an isolated JavaScript assertion harness. 16 cases, 275 assertions, zero failures. Tests include modal cancellation, one-shot explicit acceptance, saved choice preservation, date formatting, stale and conflict fields, treatment-specific brand preferences, existing fixtures, and canonical art names. The changed JS parsed successfully. This is NOT a full Node/npm suite, actual browser geometry measurement, real phone or screen-reader audit.

Rerun npm test, npm run guide:check and the full real-browser walks at 320, 375 and 1280px and 375px reduced motion. Explicitly test every guarded action, modal Back/Escape/scrim/swipe, cancellation, repeated taps, keyboard focus, saved state after reload and real artwork bounding boxes. Test long practice names, actual contrast and Practice header width. Confirm other six candles and PDF unaffected. No staging or production deployment authorized by this handoff.

## Decisions for Claude

- Treatment-specific brands are intentional. Reuse is an explicit opt-in for brand choices, never silent package copying. Three readiness checks remain outside Candle 01; Requirements to confirm stays visible.
- Additive historical order-price snapshots and retained checks are recommended for founder approval. An inferred listed price snapshot must not be misrepresented as a verified invoice/payment or an expired quote. Founder has not explicitly approved release here.
- SkinAct $199 basic chair: optional contextual comparison only after fit/accessibility and included stool deduplication are checked. Do not introduce a universal Room “from $199” price. Hold pending appropriate engine and founder review.
- iD Skin, Christina, Simple Body and Aesthetic Back Bar can be reviewed for neutral professional Explore choices. No mandatory tiers, rankings or auto-purchases. Preserve unknown professional prices and held logo/photo references. Aesthetic Back Bar kit identities only: conflicting regular/sale comparison values and Must Haves Balance Serum size remain held.
- Celluma FACE/LITE public retrieved pages show $795/$1,195 and separate promotions; Claude's browser disagrees. Both prices are held. Do not publish either disputed number or allocate the provisional ledger IDs until exact US market/model/variant/regular-vs-promo evidence is reconciled. This supersedes earlier release candidate pricing.
- Knowledge operations branch contains design/research/candle-01-review-recheck.json (source and decision evidence). The release candidate has been revised to remove the disputed device rows while preserving the previous proposal in withheldDevicePatch. It still contains five exploration treatment additions and 20 menu observations. Rechecked with the actual library/engine validator in an isolated harness: 16 checks passed, projected ledger 81, products 28, menu observations 66, treatment IDs 13. Do not treat these projected counts as production. Canonical publication still requires Claude's independent verifier and review.

## Branches
UI fixes: chatgpt/candle-01-review-fixes.
Research: chatgpt/knowledge-operations (candidate revision 099bd45ba22799169fcffa608ace0d8be8dbc344; recheck adc810b8eb86555a66e40dc34b9340a14669763a).
