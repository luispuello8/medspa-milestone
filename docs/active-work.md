# Active work

Who is working on what, right now. Edit your own rows at the start and at the end of every session. Finished work leaves this page and goes into [handoff.md](handoff.md). Findings go into [engine-register.md](engine-register.md), never into a second list. Rules: [working-agreement.md](working-agreement.md).

**Baseline:** the `test` branch. What it holds is in [release-manifest.json](../release-manifest.json) and at https://test.medspamilestone.com/build.

**Candle 01 is reopened.** The founder tested it and reached a dead end at muscle stimulation: he could say he wanted the service and could not explore equipment, estimate a cost or see what it would do to his budget. No work on Candle 02 until Candle 01 passes his acceptance. The acceptance standard is in [contracts/candle-01-preliminary-planning.md](contracts/candle-01-preliminary-planning.md).

| Who | Work | Branch | Shared files it touches | Waits on | State |
| --- | --- | --- | --- | --- | --- |
| ChatGPT | E-10 lease presentation on Money and need; financial guidance entry points | `chatgpt/ember-vision-experience` | `public/companion.js`, `public/companion.html` | Build 6 outputs available; new allowance outputs wait for Claude's contract | Candidate in PR #24; integration pending |
| ChatGPT | Purchasing research for injectables, laser and energy, chemical peels, body (E-14/E-15) | `chatgpt/ember-vision-experience` | none (drafts in `design/research/`) | Claude review, applicability mapping, expanded verified sources | First research slice in PR #24; not published |
| ChatGPT | Lease terms for both current Glo2Facial ledger records (E-10) | `chatgpt/ember-vision-experience` | none | Claude preserve starting-rate qualifier and confirm contract schedule | Official 24-month terms checked; draft in PR #24 |
| ChatGPT | Candle 01 Imagine / Personalize / Reveal, simple brand identity, Ember and transition component | `chatgpt/ember-vision-experience` | `public/companion/candle-01*.js`, `public/companion.html`, `PRODUCT-BRIEF.md` | New budget signals and estimate preview wait for Claude's approved contract; existing engine is sufficient for the flow | Candidate in PR #24; integration pending |
| ChatGPT | Index the approved Ember and revised Candle 01 direction; keep earlier references | `chatgpt/ember-vision-experience` | `design/approved/` | Exact historical dates still unrecorded | Candidate indexed in PR #24 |
| ChatGPT | Ember artwork and real imagery / product assets | `chatgpt/ember-vision-experience` | `public/images/` | Vendor image usage review and exact model validation | Two approved Ember crops added; product photography open |
| Claude | Preliminary planning for services we have not researched: a planning line per treatment, her own product, her own allowance | proposal written | `public/launch-guide.js`, `docs/contracts/` | **The founder's approval of one addition to the saved plan** | Blocked |
| Claude | Simplify the engine before more candles (E-21 to E-23): one rule written once, knowledge out of the code, `build` in parts | not started | `public/launch-guide.js` | Nothing | Next |
| Claude | A picture set for every founder build, `docs/builds/N/` | script written, first set taken | none | Nothing | Running |
| Both | Monthly price check and publication (E-11). Every listed price turns stale on January 1 | not started | `.github/workflows/knowledge-audit.yml`, `knowledge/research/` | **The founder's go-ahead to switch the schedule on.** The repository is public, so its report would be downloadable | Blocked |
| Both | Budget-aware help when she is over (E-16) | not started | engine and screens | The founder's decision on what should happen | Blocked |
| Founder | Four pipeline secrets in GitHub; the bot check's hostname for the test address; his word on whether build 3's Today screen is the one he approved | | | | Open |
