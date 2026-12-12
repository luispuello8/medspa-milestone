# Linen Field Kit V2 - integration review

Baseline: Build 236, 56549883d97ea424f59f1748cc349cb55c791c5b. Isolated design work. This is not a deployed screen. PR #100 and #101 are independent prior deliverables.

## Delivered

15 visual designs (7 refreshed and 8 added) plus appointment reminder and client follow-up. Luis has the actual PDF and PNG exports, original seven samples, the reusable Python generator, and test results in the downloadable Linen V2 archive. This branch contains the browser-friendly pure projection and layout spec, a static HTML design preview, and tests. The Python exports and JS preview have matching intended visual language, not pixel-identical layouts. Archive filename: Medspa_Milestone_Linen_V2_Complete.zip (56 files). It is delivered to Luis in ChatGPT, not attached to GitHub by this connector. Ask Luis for the archive if you need the original export generator.

## Files

- `design/field-kit/linen-layouts.js`: pure `project(guide,manual,options)`, `build(id,data,options)`, `message(id,practice)`, `preview(spec)`. No state writes.
- `design/field-kit/linen-preview.html`: fictional sample gallery; QR blocks are placeholders in this browser preview only. Actual three QR images are in local exports.
- `design/field-kit/linen-contract.json`: template inventory and field contract.
- `tests/field-kit-linen-v2.test.cjs`: Node assertions for projection and gating; run explicitly with node --test tests/field-kit-linen-v2.test.cjs. No whole-app regression claimed.

## Data contract from the existing files

- Practice: `guide.practiceName`. Do not infer a name.
- Brand: `guide.brand.colors` (engine/parts/brand.js); contrast-safe accents. Logo file remains device-local, available via `MMDeviceLogo.read()` (public/companion/device-logo.js). It must never be put into shared state or sent to a server. This projection only has the Boolean availability, not the file.
- Offer rows: `guide.vision.offerings`, ready and not missing, exact `seriesAmount ?? amount` and `minutes`, `seriesVisits`; labels from selected service groups. Existing client menu is the reference for eligibility, blueprint for confirmed numbers. Confirm the choice about partially priced menu export; adapter flags omitted rows and requires explicit confirmation.
- Opening date: `guide.feasibility.openingDate` only when mode is dated. An opening date is not automatically an invitation date.
- Contact, URL, hours, gift value/reference/terms, policy terms, event details, provider name/intro: not established as existing collected fields in this audit. Pass temporary per-document inputs; no new persistence requested. Never generate an address, social identity, credential or booking URL.
- QR: local vetted encoder only; validate encoded URL, require real HTTPS, decode round trip in tests. No remote QR service. The JS preview deliberately does not claim a functional QR. For actual export use your coordinated local encoder and renderer.

## Export guardrails

Use three families: printable professional document (US Letter), client card (5 x 7 in or 7 x 5 in), marketing card (1080 x 1080 PNG). PDF/PNG locally; actual export buttons must verify input and render success. Never export sample values into a real founder document. Preserve missing fields and block final export when required inputs are missing. Gift certificate and cancellation terms must be reviewed; do not choose legal defaults. An appointment reminder/follow-up is communication only, not clinical guidance. No automatic sending. Do not add clinical forms or aftercare protocols. Keep professional public documents separate from private notes.

## Checks performed

11 pure JS assertions run against the exact factory used to write this module. Local Python generator now passes six tests covering all 15 documents, social dimensions, missing input gates, 40-row pagination, QR decode, local logo/color and real-mode footer. The local gallery was rendered in Chromium at 320, 375, 390, 430 and 1280 px using embedded thumbnail bytes (file URL navigation blocked by browser policy): all 15 images loaded, 30 links present, no horizontal overflow. Link targets checked for existence, not clicked. Archive CRC verified and combined PDF contains 15 pages. Full integration and staging mobile tests are not run. Review brand logo rendering and the engine contract before wiring.
