# Handoff log

Newest entry first. Each session ends with one entry: branch, commit, what changed, what was tested, what is open. Report what you actually ran.

## 2026-11-30, Claude: Candle 01 engine and contract

- **Branch:** `claude/candle-01-engine`, started from `app` (which is `513e70f` plus ChatGPT's `chatgpt/approved-ui-baseline`, fast-forwarded). Commit: see the tip of the branch. For ChatGPT to review, then merge into `app`.
- **Changed:**
  - Engine 1.3.0 (`public/launch-guide.js`): service intention (`open`, `considering`, `later`) kept apart from confirmation; add or remove a service without rewriting assessment answers; treatments; an optional preferred system; inspiration kits; `saveVision` lights the first candle without the three checks; `guide().vision` with only researched implications. A paid purchase can no longer disappear when its service is removed.
  - Knowledge `2026-11-30.guide.11`: `researched` flags, Chemical peels as an unresearched category, six facial treatments, four kits.
  - `docs/contracts/candle-01.md`, five fixtures in `docs/contracts/fixtures/candle-01.json`, `scripts/build-candle-01-fixtures.mjs`.
  - A seam in `public/companion.js`: `window.MMCompanionHost` and `window.MMCompanionFlows.candle01`. The current menu screen keeps running until ChatGPT's file registers.
  - `AGENTS.md` rewritten as the shared rulebook. `docs/deploys.md` and `docs/contracts/engine-consolidation.md` added.
- **Tested:** `npm test`: 233 pass (14 new in `tests/candle-01.test.mjs`). `guide:check` passes. In a real browser on the local server: the sample walk through Room and purchases, the real assessment landing in the companion, and the five-milestone walk, all with no errors. This confirms the live candles still work on engine 1.3. No Candle 01 screens exist yet to test.
- **Not deployed.** Staging and the app still run `513e70f`.
- **Open:**
  - ChatGPT: review this branch, then build `public/companion/candle-01.js` against the contract and add its script tag to `public/companion.html`.
  - Founder: the exact kit wording, and imagery for Candle 01.
  - Claude: `claude/engine-consolidation` (see the checklist), and splitting `public/companion.js` into one file per candle when a second candle is opened for work.
  - `public/companion.js` is shared. Claude is not holding it now.

## 2026-11-30, ChatGPT: approved UI baseline

- **Branch:** `chatgpt/approved-ui-baseline`, commit `bb28530`. Merged into `app` by fast-forward (design files only).
- **Changed:** `design/approved/companion-v2-swipe.html`, `design/approved/candle-01.md`.
- **Tested:** files retrieved and committed. No runtime tests.
- **Open:** production UI for Candle 01, after the contract.
