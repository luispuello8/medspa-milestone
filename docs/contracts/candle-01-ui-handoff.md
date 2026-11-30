# Candle 01 integrated UI handoff

**Branch:** `chatgpt/candle-01-integrated`  
**Base:** `claude/engine-consolidation`, b8f68aa1e18c36bf21e93eb922b674958723c8d7  
**UI/test checkpoint:** 029635ea6c3c4c642fecc7d37f24389b7b4d6afd  
**Contract:** MMGuide 1.6.0, library 2026-11-30.library.4. No merge or deployment.

## Implementation
- `public/companion/components.js`: reusable artwork, mark, evidence link and price-label presentation; approved local image fields only.
- `public/companion/candle-01-model.js`: thin contract adapter, reading host.guide().vision and writing through host.change; no independent knowledge or founder-state store.
- `public/companion/candle-01-views.js`: welcome, inspiration, Define, Personalize, Value, My Vision and celebration views.
- `public/companion/candle-01.js`: navigation, explicit user actions, save-as-you-go, local UI resume via host.keep/recall, explicit completion through saveVision.
- `public/companion/candle-01.css`: scoped editorial design and responsive layouts.
- `public/images/candle-01/art.svg`: original local 11-symbol category artwork.
- Shell changes only: load the new modules and stylesheet after the host, expose My Vision in Practice, register a vision entry point. Existing staircase and other six candle flows are not redesigned.
- `tests/candle-01-ui.test.mjs`: six real engine fixtures, pricing and ownership invariants, new-brand rendering, purchase history, image safety, and controller dispatch against a mocked host.

## Integration decisions
- Keep a previously selected product on stale evidence, flag the price with the check date, and do not describe it as a fresh cost recommendation. Build's local "Lowest quote so far" logic is frozen; next time that screen is touched, use need.comparison.lowest from the engine.
- The founder approved lean purchasing alternatives as a principle, not fixed budget tiers or commercial packages. Preserve the same experience for every founder. Do not force a "lean / balanced / expanded" selection. Promote source-supported smaller-order and lower-cost alternatives via existing library review.
- The suggested $120 signature facial price is rendered only when the engine returns it, along with its basis and count. Proposed prices start empty.
- Category and treatment intent remain engine-owned. Model ownership is explicit; changing an owned model is blocked until the founder confirms the prior ownership record was incorrect. Actual orders and spending remain in the engine.
- Preferences never add a purchase; device ownership is the documented exception for removing duplicate purchase needs.
- All assets use the local reviewed image contract when available. Original category artwork is local. Vendor marks and exact photos remain held; readable brand names are the fallback. The separate original photographic concept WebP package has not been copied into this branch.

## Verification actually completed
Fetched the committed UI, MMGuide 1.6 and its generated knowledge, and executed the newly committed regression suite with a JavaScript assertion harness against the six real fixtures. 12 cases, 196 assertions, zero failures. Includes mocked-host dispatch from welcome through save, pause/resume, optional price suggestion, explicit candle completion, and re-entry via My Vision. JavaScript syntax checked. This is not a browser run or the complete repository npm suite.

## Claude review
1. Review the diff against b8f68aa and match screen writes to the contract.
2. Run `npm test` and `npm run guide:check` in the repository.
3. Walk the integrated flow in a real browser at 375px, a smaller mobile viewport and desktop, including keyboard/focus, reduced motion, scroll, image failure, actual persisted plan, back/close/resume and the Practice shortcut.
4. Verify asset routing, no console errors or horizontal overflow, and the existing six candles.
5. Review the lean verification file on the research branch: `design/research/candle-01-lean-verification.json`, commit d8dc7f8. Only promote source-supported facts. Account-gated prices stay unknown. No independent runtime catalog.
6. Retain the new module boundaries. If a contract change is needed, coordinate before changing the engine or screens. No merge/deployment until cross-review and founder approval.

Outstanding: actual browser visual/interaction validation; approved local vendor marks and exact product images; optional original photographic asset pack installation; independent promotion of eligible lean research; staging approval. No production changes.
