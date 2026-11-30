# Candle 01 editorial V3 — incremental UI handoff

Prototype: `design/prototypes/medspa-candle-01-editorial-v3.html`
Asset manifest: `design/prototypes/candle-01-editorial-assets.json`
Branch: `chatgpt/candle-01-relational-research`

Continue existing MMGuide and knowledge-library work. This is a separate standalone prototype, not production runtime code.

## Changes
- Live collapsible "Your vision so far" preview while personalizing and pricing.
- Brand cards separate concept imagery, brand identity, account information and official links.
- Saved package cards and treatment-level logo display.
- Editorial menu cover and opening/considering/future sections, with proposed prices, brand marks, chosen packages, custom ideas and ownership notes.
- Pricing remains optional. Reviewed public examples unchanged. No new research claims or purchasing calculations.
- Existing staircase and other candles retained. Local demo storage key isolated from V2.

## Assets
Four original generated representative 768×512 WebP assets are supplied separately in `medspa-candle-01-editorial-assets.zip`. Extract the `design/prototypes/assets/candle-01/` folder at repository root; validate SHA-256 against the manifest. No manufacturer likeness or actual product photo is claimed. The prototype's inline SVG fallback remains if a local asset fails to load. Brand marks are references for prototype use; production requires the agreed source and usage review.

The connector could not transfer the generated local binary files into GitHub; do not report the images as committed. The HTML and manifest are committed.

## Validation
JavaScript syntax passed. Twelve extracted-function and markup checks passed: menu cover, entered and unset prices, distinct intention sections, selected packages, escaped custom text, readable brand names, ownership note, image fallback, no fake exact microneedling image, live collection summary and no automatic price default. These are not browser interaction tests. Test 375 px and desktop, broken logo and image states, keyboard/focus/reduced motion, pause/resume, editing and save/candle transition before integration. No merge or deploy.
