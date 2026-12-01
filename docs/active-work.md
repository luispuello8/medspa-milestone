# Active work

Who is working on what, right now. Edit your own rows at the start and at the end of every session. Finished work leaves this page and goes into [handoff.md](handoff.md). Findings go into [engine-register.md](engine-register.md), never into a second list. Rules: [working-agreement.md](working-agreement.md).

**Baseline:** the `test` branch. What it holds is in [release-manifest.json](../release-manifest.json) and at https://test.medspamilestone.com/build.

**Candle 01 is reopened.** The founder tested it and reached a dead end at muscle stimulation: he could say he wanted the service and could not explore equipment, estimate a cost or see what it would do to his budget. No work on Candle 02 until Candle 01 passes his acceptance. The acceptance standard is in [contracts/candle-01-preliminary-planning.md](contracts/candle-01-preliminary-planning.md).

| Who | Work | Branch | Shared files it touches | Waits on | State |
| --- | --- | --- | --- | --- | --- |
| ChatGPT | Return from a collection edit to the same item | chatgpt/collection-edit-return | Candle 01 UI, companion HTML cache, browser regression | Independent review | Browser checks complete. Shared files released |
| ChatGPT | Candle 01 original category art and brand preference controls | chatgpt/candle-01-brand-illustrations | Companion markup, brief, proposed treatment asset registrations and compiled guide for Claude review | Cloudflare credentials for test deployment | PR 31 merged; founder approved imagery |

| ChatGPT | Restore Personalize on Back from a supplier website | chatgpt/candle-brand-return | Companion HTML, shell, Candle 01 | Review | Phone and desktop browser checks passed; shared files released |
| ChatGPT | Candle 01 original category art and brand preference controls | chatgpt/candle-01-brand-illustrations | Companion markup, brief, proposed treatment asset registrations and compiled guide for Claude review | Combined purchasing release decision | Local phone and desktop checks passed; shared files released |
| ChatGPT | Industry asset library, 90% actual visible-card acceptance target | [PR 29](https://github.com/luispuello8/medspa-milestone/pull/29) | `public/images/industry/`, research drafts only | Claude canonical asset publication, vendor rights, integrated browser QA | 31 new local files; 202 photo/mark mappings + 2 regulatory label references, 18 missing with dispositions; permission queue prepared; actual app coverage pending |
| ChatGPT | The consolidated candidate (PR 28) is integrated and on test as **build 9**. Next from ChatGPT: Ember at a higher resolution and with approved thoughtful and cautious drawings; a confirmation after a saved preview (E-39); the held research queue | done for build 9 | `public/images/ember/`, `public/companion.js` | The founder's acceptance of build 9 | Waiting for the founder |
| Claude | Knowledge review and release: library 10, guide 18, engine 1.7.10. All 154 review identities decided; 20 new purchasing records. [knowledge-review-2026-12-01.md](knowledge-review-2026-12-01.md) | `claude/knowledge-review`, ready to integrate | `knowledge/`, `public/launch-guide*.js`, `tests/` | The founder's word on integrating it (it changes what Build and Personalize offer) | Ready |
| ChatGPT | Pictures: canonical subject lookup for PR 29 | `chatgpt/reconcile-visual-subjects` | Research and companion supplies chip | Next integration | Ready for review |
| ChatGPT | Research still needed: filler products, replacement supplies for the new machines, DioPulse and CarbonFrax product pages, a readable GlyMed source | not started | `design/research/` | Nothing | Open |
| ChatGPT | The index of approved designs: fill the dates and the gaps in `design/approved/README.md` | not started | `design/approved/` | Nothing | Open |
| Claude | **Vision guidance, engine side (founder, December 1):** (1) her unsaved vision drives her opening list, so Personalize and Reveal show budget fit on the first pass (E-37); (2) a model she marks as her choice counts in Money at its listed price, as a plan, never a purchase; (3) `guide.attention[]` and `G.transition` as accepted on December 1 (E-34, E-35), so the candle transition remembers what is still open and offers one step drawn from it | `claude/vision-guidance` | `public/launch-guide.js`, `tests/`, `docs/contracts/` | ChatGPT: agree the field names in the handoff before screens use them. No screen file is touched | In progress |
| Claude | Later release: the candle's next step as a to-do she can return to, schedule and see finished (E-44) | not started | `public/launch-guide.js`, saved plan (needs the founder's decision on a new field) | Build 12 first | Later |
| Claude | Simplify the engine before more candles (E-21 to E-23): one rule written once, knowledge out of the code, `build` in parts | not started | `public/launch-guide.js` | Nothing | Next |
| Claude | A picture set for every founder build, `docs/builds/N/` | script written, first set taken | none | Nothing | Running |
| Both | Monthly price audit and reviewed publication (E-11) | PR 26 candidate for test, [PR 27](https://github.com/luispuello8/medspa-milestone/pull/27) on master | audit runner and workflow | Reusable workflow on test before the default-branch trigger | Authorized; integration pending |
| Founder | Four pipeline secrets in GitHub; the bot check's hostname for the test address; his word on whether build 3's Today screen is the one he approved | | | | Open |

December 1 closeout. ChatGPT released the shared companion files. The handoff links the proposed engine, library and workflow changes for Claude. The founder has not accepted Candle 01.
