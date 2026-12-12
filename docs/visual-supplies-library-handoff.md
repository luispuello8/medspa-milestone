# Visual supplies library · ChatGPT · December 12, 2026

Base: Build 235 / 1ef6ea23302dcfa4f9919f83645fedfa2aac85d5. Isolated branch, no build number reserved. Intake only. 44 visual mappings, 12 new original unbranded SVGs, and reused existing room/content/supply art. No deployed UI, engine, plan format, release manifest, compiled knowledge or price edits.

## Integration

- Read `design/research/visual-supplies-library-2026-12-12.json`. This is design/research intake, not a runtime catalog. Review `docs/mockups/visual-supplies-library-235.html` in a local checkout. It uses relative links to actual assets and transient example checkmarks.
- Preserve `preset:gear_*` and `vision:*` identities, existing itemThumb resolver, existing ownership and Money reconciliation. Room and content art is already mapped by inventory.js. Do not seed it twice.
- New generic supplies are optional suggestions until their shared opening-item identity and dismissal behavior are reviewed with the engine. Match existing needs/records (especially linens, sanitation and supplies) before seeding. A visual key is not a saved ID. Do not create one vendor per generic item.
- Use existing Services art for selected backbar, with a clearly generic fallback. The selected-backbar entry is only a resolver hint, not a separate purchase or checklist row.
- Named device consumables and blade/kit examples use existing reviewed product IDs and source references. Use only if the selected item or a verified relation in the current library makes them relevant. Respect fits/includes/pack-of; never infer model compatibility, count packs and units twice, or turn all examples into opening requirements. No new source verification or branded photo rights clearance in this pass.
- No customer-facing regulatory claims. Generic cleaning art is illustrative and does not imply a particular disinfectant is suitable. Use manufacturer instructions and verified guide intake for service safety.
- No new saved fields, prices or default quantities are proposed. Unknown prices stay unknown. Do not connect this to Money until the existing shared-record contract is reviewed. Keep production untouched.

## Review checks

The new Node test checks the intake's unique visual keys, paths, source IDs, canonical product references and existing presets. Run `node --test tests/visual-supplies-library.test.mjs`, then the normal suite on an integrated checkout. Browser and full regression tests have not been run by ChatGPT. Source pages cited from Build 235 are existing research evidence, not fresh web checks. Generic suggestions require founder/reviewer relevance review.
