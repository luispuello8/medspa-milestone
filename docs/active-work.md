# Active work

Who is working on what, right now. Edit your own rows at the start and at the end of every session. Finished work leaves this page and goes into [handoff.md](handoff.md). Findings go into [engine-register.md](engine-register.md), never into a second list. Rules: [working-agreement.md](working-agreement.md).

**Baseline:** the `test` branch. What it holds is in [release-manifest.json](../release-manifest.json) and at https://test.medspamilestone.com/build.

**Candle 01 is reopened.** The founder tested it and reached a dead end at muscle stimulation: he could say he wanted the service and could not explore equipment, estimate a cost or see what it would do to his budget. No work on Candle 02 until Candle 01 passes his acceptance. The acceptance standard is in [contracts/candle-01-preliminary-planning.md](contracts/candle-01-preliminary-planning.md).

| Who | Work | Branch | Shared files it touches | Waits on | State |
| --- | --- | --- | --- | --- | --- |
| ChatGPT | Consolidate PR 26 with PR 25 evidence and verified unique PR 24 contributions; pause expansion | `chatgpt/founder-consolidation` | Shared files released; companion runtime remains PR 26 | Claude review of engine, assets/library and workflow; founder visual review | Consolidated review candidate; no test deployment |
| ChatGPT | Candle 01 and Money candidate for founder review, Ember, E-10/E-14/E-16/E-32/E-36 research and guidance | [PR 26](https://github.com/luispuello8/medspa-milestone/pull/26) | Companion and Money UI, isolated engine and library proposals | Claude reviews engine, research and release; founder tests the integrated build | Ready for review |
| ChatGPT | The index of approved designs: fill the dates and the gaps in `design/approved/README.md` | not started | `design/approved/` | Nothing | Open |
| Claude | `guide.attention[]` and `G.transition` (register E-34, E-35): one list of what needs attention, and what a transition slide needs | proposal in `contracts/guidance.md` | `public/launch-guide.js`, `knowledge/guide/guide.json` | Accepted refinements and advice recorded in guidance; engine implementation and owner review remain | Blocked |
| Claude | Simplify the engine before more candles (E-21 to E-23): one rule written once, knowledge out of the code, `build` in parts | not started | `public/launch-guide.js` | Nothing | Next |
| Claude | A picture set for every founder build, `docs/builds/N/` | script written, first set taken | none | Nothing | Running |
| Both | Monthly price audit and reviewed publication (E-11) | PR 26 candidate for test, [PR 27](https://github.com/luispuello8/medspa-milestone/pull/27) on master | audit runner and workflow | Reusable workflow on test before the default-branch trigger | Authorized; integration pending |
| Founder | Four pipeline secrets in GitHub; the bot check's hostname for the test address; his word on whether build 3's Today screen is the one he approved | | | | Open |

December 1 closeout. ChatGPT released the shared companion files. The handoff links the proposed engine, library and workflow changes for Claude. The founder has not accepted Candle 01.
