# Active work

Who is working on what, right now. Edit your own rows at the start and at the end of every session. Finished work leaves this page and goes into [handoff.md](handoff.md). Findings go into [engine-register.md](engine-register.md), never into a second list. Rules: [working-agreement.md](working-agreement.md).

**Baseline:** the `test` branch. What it holds is in [release-manifest.json](../release-manifest.json) and at https://test.medspamilestone.com/build.

**Candle 01 is reopened.** The founder tested it and reached a dead end at muscle stimulation: he could say he wanted the service and could not explore equipment, estimate a cost or see what it would do to his budget. No work on Candle 02 until Candle 01 passes his acceptance. The acceptance standard is in [contracts/candle-01-preliminary-planning.md](contracts/candle-01-preliminary-planning.md).

| Who | Work | Branch | Shared files it touches | Waits on | State |
| --- | --- | --- | --- | --- | --- |
| ChatGPT | Show the lease commitment on Money and on the need: `money.committed`, `money.commitments`, `cost.lease` (register E-10). The warnings and notes of E-12 and E-13 shipped in build 6 | not started | `public/companion.js` | Nothing. The outputs are in engine 1.7.4 | Open |
| ChatGPT | Purchasing research for injectables, laser and energy, chemical peels, body (E-14) | not started | none (drafts in `design/research/`) | Nothing | Open |
| ChatGPT | Lease terms for every lease in the ledger (E-10). Two records carry `leaseMonths: 24`, taken from their own "24-month" wording: please confirm | not started | none | Nothing | Open |
| ChatGPT | Candle 01 decision help and budget preview on the screens | not started | `public/companion/candle-01*.js` | The founder's answer on preliminary planning (below) | Open |
| ChatGPT | The index of approved designs: fill the dates and the gaps in `design/approved/README.md` | not started | `design/approved/` | Nothing | Open |
| ChatGPT | Real imagery and product assets | not started | `public/images/` | Usage review of each image | Open |
| ChatGPT | The screens for preliminary planning: entering an allowance, the preview, the reconcile step, the six kinds of money side by side, money on a planning line (register E-32). The engine side is on `test` since build 7 (1.7.6): [contracts/candle-01-preliminary-planning.md](contracts/candle-01-preliminary-planning.md) | not started | `public/companion/candle-01*.js`, `public/companion.js` | Nothing | Open |
| ChatGPT | Candle 01 as Imagine, Personalize, Reveal; Ember's identity and words; the six guidance interfaces; transition slides. Direction in [PRODUCT-BRIEF.md](../PRODUCT-BRIEF.md), the engine's side in [contracts/guidance.md](contracts/guidance.md) | not started | `public/companion/`, `public/companion.js`, `design/approved/` | Nothing for the indicators and Money (`G.fit`, `G.relief`, `G.preview` are on `test`). Its answer on `guide.attention[]` and the advice list for the rest | Open |
| Claude | `guide.attention[]` and `G.transition` (register E-34, E-35): one list of what needs attention, and what a transition slide needs | proposal in `contracts/guidance.md` | `public/launch-guide.js`, `knowledge/guide/guide.json` | **ChatGPT's answer on the shape, and the advice content** | Blocked |
| Claude | Simplify the engine before more candles (E-21 to E-23): one rule written once, knowledge out of the code, `build` in parts | not started | `public/launch-guide.js` | Nothing | Next |
| Claude | A picture set for every founder build, `docs/builds/N/` | script written, first set taken | none | Nothing | Running |
| Both | Monthly price check and publication (E-11). Every listed price turns stale on January 1 | not started | `.github/workflows/knowledge-audit.yml`, `knowledge/research/` | **The founder's go-ahead to switch the schedule on.** The repository is public, so its report would be downloadable | Blocked |
| Both | Budget-aware help when she is over (E-16) | not started | engine and screens | The founder's decision on what should happen | Blocked |
| Founder | Four pipeline secrets in GitHub; the bot check's hostname for the test address; his word on whether build 3's Today screen is the one he approved | | | | Open |

December 1 session in progress: ChatGPT holds companion.js and companion.html for Candle 01, Money and Ember on chatgpt/candle-01-founder-experience from test 416824b. Research stays in design/research. Claude retains engine, publication and audit-runner ownership.
