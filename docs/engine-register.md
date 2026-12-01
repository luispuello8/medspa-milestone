# Engine register

A running list of what is wrong, weak or missing in the engine (`public/launch-guide.js`, MMGuide) and in what feeds it and reads it. Kept by Claude, who owns the engine. Newest audit first.

**How to read it.** Every row was either reproduced by running the real engine, or read in the code. The Evidence column says which. A test name means the test is in `tests/engine-scenarios.test.mjs` unless another file is named. Anything not checked is marked *unverified*.

**Severity:** critical · wrong customer outcome · architecture · missing knowledge · integration gap · performance · future.

**Owner:** Claude (engine, knowledge shape, tests) · ChatGPT (screens, research) · Founder (a product decision).

---

## Audit of December 1, 2026

Asked for by ChatGPT's "Engine Ownership & Continuous Quality Review". Started from `test` at `7e29e5b` (build 1: engine 1.7.2, `2026-11-30.guide.15`, library 8). Branch: `claude/engine-audit`.

**Result: engine 1.7.3 and knowledge `2026-12-01.guide.16`.** Eight defects fixed, each with a test. Nothing in her saved plan changed shape. No screen file was touched.

Six founders were taken through the real engine from their assessment answers and then changed after the fact: a solo esthetician on a small budget, a nurse practitioner opening an injectable practice, an established practitioner going independent, a founder who already owns equipment and software, a multiservice medspa with staff, and a founder reaching for services that should wait. 29 tests. Ten of them fail on engine 1.7.2 and pass on 1.7.3.

### Fixed in 1.7.3

| Id | Severity | What happened | Evidence | What it meant for her | The fix |
| --- | --- | --- | --- | --- | --- |
| E-01 | Wrong customer outcome | A founder whose only services are ones we have not researched (injectables, laser, peels, body) was told her money was complete: nothing to choose, nothing unpriced, $0 known | Reproduced. Test "injector: her requirements are a nurse practitioner's…" | Today said "Every item has a price" to a nurse practitioner with $20,000 and no list. Our core customer | `money.complete` is false when a service she opens with is unresearched, when her list is empty, or when she has no service on her menu. `money.notResearched` names the services |
| E-02 | Critical | Her journey asked her to buy things that were not on her list. Without facials, Suppliers still had three purchase steps for a skincare line. Those steps only finish when that purchase is recorded | Reproduced. Test "…her list, her money and her journey agree" fails for the injector on 1.7.2 | The Suppliers candle could not be lit honestly by anyone without facials | A purchase step is in her journey only when its need is on her list |
| E-03 | Wrong customer outcome | A bed she chose in her journey never reached her list or her money, if she had neither facials nor microneedling | Reproduced. Test "injector: a choice she makes in her journey…" | She decides, and Build and Money stay empty: $0 planned | A choice she made in her journey keeps its need on her list, counted, and not shown as waiting |
| E-04 | Wrong customer outcome | What she told the assessment she already has was offered again: her microneedling device, her booking software, her business email, and clinical records when she uses Aesthetic Record. The tools table also showed email, payments and her booking page as gaps | Reproduced. Test "owner: nothing she already has is offered to her again" | She is asked to choose and budget for things she owns | A need can name the assessment answer that means she has it (`ownedWhen`). Four needs do. The tools table reads her answers for every job |
| E-05 | Wrong customer outcome | A founder who answered "Not sure yet" about her license was asked for less than an esthetician: no scope checks, no liability insurance, no supervision rules. "Other / planning with a provider" got no supervision item | Reproduced. Test "a founder who is not sure of her own license…" | The least certain founder got the shortest list of things to confirm | In guide 16 the three scope items, liability insurance and supervision rules also apply to "Not sure yet", and supervision to "Other". **ChatGPT, please check the notes still read right for those two** |
| E-06 | Wrong customer outcome | Taking every service off her menu brought the assessment's services back everywhere: list, money, requirements and steps. Known for requirements; it was wider | Reproduced. Test "taking every service off her menu brings nothing back…" | She removes microneedling and facials and still sees a device to buy and sharps paperwork | `menu.cleared`. Nothing returns from the assessment. What she ordered or paid for stays, with its question |
| E-07 | Wrong customer outcome | A number that was only part of a cost was treated as the whole price. Face Reality's $800 is a training fee and its page says products are extra: choosing it made her money read complete, while Circadia (no public price) read incomplete. A lease was counted at its first payment | Reproduced. Test "a number that is only part of the cost…" | The option with a hidden cost looked like the finished budget | `cost.partial` (`'part'` or `'lease'`) and `money.partial`. Her money is never complete while one is in her plan. The ledger record carries `partial: true`. See E-10 for what is still open on leases |
| E-08 | Wrong customer outcome | A tool chosen for booking that also keeps clinical records (Aesthetic Record) left "Clinical records" on her list as a separate purchase | Reproduced. Test "a tool chosen for one job is not offered again…" | An invitation to buy the same platform twice | `need.coveredBy` names the tool. The need moves to "already have" on her list and out of the amounts still to choose |

### Fixed in 1.7.4 (build 5)

- **E-10, the engine's part.** A lease whose term is on record now has a total. `price` gives `months`, `payments` and `total`; a need gives `cost.lease`; money gives `money.committed` and `money.commitments`, apart from her cash. `money.left` is unchanged, and the payment stays in her monthly bills. Reproduced before and after: Geneo X Lease2Own with $10,000 to invest reads $7,001 left and $23,976 committed. Test "a number that is only part of the cost…". Two ledger records carry `leaseMonths: 24`, taken from their own "24-month lease-to-own" wording. **Still open:** ChatGPT confirms the terms and adds any other lease; the Money screen shows the commitment. A lease with no term on record stays partial, as in 1.7.3.
- **E-05, the wording.** ChatGPT read guide 16 and asked for a microneedling note that fits a founder who has not named a license. Guide 17: estheticians keep `comp:scope-micro`; "Not sure yet" and "Other" see `comp:scope-micro-license`, "Confirm whether your license permits microneedling in your state before offering it." Each sees one microneedling question.

### Raised after the audit

| Id | Severity | What happens | Evidence | Customer impact | Proposed fix | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E-29 | Wrong customer outcome | A treatment with no purchasing research is a dead end. She can open it and cannot explore equipment, record what she owns for it, add her own product, enter an allowance or see what it does to her money | The founder's hands-on test of build 3, November 30: muscle stimulation. Confirmed in the engine: no need exists for it, and `setBuy` refuses an id that is not a researched need | Four of six services. Candle 01 is reopened because of it | [contracts/candle-01-preliminary-planning.md](contracts/candle-01-preliminary-planning.md): a planning line per treatment, her own product and allowance, a preview. One addition to the saved plan | Founder (approval), Claude (engine), ChatGPT (screens, research) | **Engine built, 1.7.5, on `claude/preliminary-planning`. Not merged.** Waits for the founder's approval of the saved-plan addition, then for ChatGPT's screens. 12 tests in `tests/preliminary-planning.test.mjs`, all failing on 1.7.4 |
| E-30 | Missing knowledge | A treatment that needs a machine of its own inside a researched service gets no planning line. Microdermabrasion is under facials, which is researched, so `planId` gives nothing for it and her list shows only what facials need | Reproduced on 1.7.5: `G.planId(K, 'trt:microdermabrasion')` is `''`. Its own note says "Confirm license scope, training, equipment and facility requirements" | She opens microdermabrasion and nothing says it needs a machine or lets her plan one | Mark such a treatment in the knowledge as needing its own purchasing research. The engine then gives it a planning line by the same rule. No engine change is needed beyond reading the mark | ChatGPT (which treatments), Claude (the mark and the rule) | Open |
| E-31 | Architecture | An older engine drops what it does not know when it saves. A plan with an allowance, saved again by engine 1.7.4, loses `estimate` and `estimatedOn`. Her planning entry, her own product and her quote survive; a payment on a planning line is still counted, shown as "An earlier purchase"; a quote on a planning line is not counted by the older engine | Reproduced: a 1.7.5 plan read and saved by the engine at tag `test-build-6` | Only if a customer's plan moves from a newer build to an older one. Her allowance would vanish without a word | Promote the engine to the app before or together with any screen that takes an allowance. Longer term, keep unknown fields on a purchase entry instead of dropping them | Claude, and the founder for the order of promotion | **Fixed forward in 1.7.6 (build 7).** A plan carries its format level; an engine above 1.7.5 changes nothing in a plan newer than itself, and the companion will not write over one. Engines already shipped cannot be reached, so the engine goes to an address before any screen that writes level 2. Rule and limits: [contracts/architecture.md](contracts/architecture.md). Tests: `tests/plan-format.test.mjs` |
| E-32 | Integration gap | Money on a planning line is counted in her totals and has no row on today's Money screen. With $5,100 paid on the muscle stimulation line, Money reads "$5,100 spent" and "Your purchases" lists no line for it | Real browser, build 6 screens on engine 1.7.5, the entry made through the engine. No error is raised | Not reachable by a customer yet: no screen creates a planning entry. It will be the day one does | The Money and Build screens read `shop.planning`, and `money.lines` and `money.history` entries with `plan: true` | ChatGPT | Open |

### Open, by priority

| Id | Severity | What happens | Evidence | What it means for her | Proposed fix | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E-10 | Wrong customer outcome | A lease has no total. Glo2Facial Geneo X counts as $2,999 planned and $999 a month. With $10,000 to invest she is told $7,001 is left. Twenty-four payments of $999 ($23,976) appear nowhere | Reproduced by running the engine: hydro facial opened, `MMV-014` chosen, capital 10,000 | She can sign a $27,000 commitment while the app says she has money left | Record the term in months on each lease in the ledger. The engine then reports the committed total apart from cash. Until then 1.7.3 at least refuses to call her money complete | ChatGPT (term per record), Claude (engine), ChatGPT (screen) | Open. Partly mitigated by E-07 |
| E-11 | Critical | Every listed price turns "check again" on January 1, 2027, for every customer at once. Prices are trusted for 31 days and all were read on November 30. The monthly audit is not switched on | Reproduced: the same plan built as of 2026-12-31 has no stale price, as of 2027-01-01 it has three | Either every price is flagged on New Year's Day, or (see E-12) none is and old prices pass as fresh | Run the monthly audit before December 31 and publish a library release with fresh dates | Founder (switch it on), Claude (run it) | Open. Has a date |
| E-12 | Integration gap | The companion does not read several warnings the engine raises. A search of `public/companion.js` finds no use of `shop.queue`, `money.toCheck`, `money.stale`, `cost.stale` or `quoteExpired`. Conflicts are shown in My Vision only | Read in the code (search), not run in a browser | A price read too long ago, a quote that ran out, and the order her list deserves are worked out and not shown on Build or Money | Build and Money read `shop.queue` and `money.toCheck` | ChatGPT | Open |
| E-13 | Integration gap | 1.7.3 adds four things no screen reads yet: `money.notResearched`, `money.partial`, `need.coveredBy`, `menu.cleared` | Read in the code | She sees "Not complete yet" and is not told why | Say why: "We have not researched what injectables need", "This is a fee, products are extra", "Aesthetic Record already lists this" | ChatGPT | Open |
| E-14 | Missing knowledge | Four of six services have no purchasing research: injectables, laser and energy, chemical peels, body. By contract they bring nothing. Email, booking and bookkeeping are attached to facials and microneedling only | Reproduced. Test "injector: her requirements…" (her list is empty) | A nurse practitioner opening an injectable practice has an empty Build tab until she makes a choice in Digital or Room | Research what each service needs. Decide whether email, booking and bookkeeping belong to every practice whatever it offers | ChatGPT (research), Founder (the decision) | Open |
| E-15 | Missing knowledge | No scope item exists for chemical peels or body treatments, for any role | Read in `knowledge/guide/guide.json` | An esthetician adding peels is not asked to confirm she may | Research and add, with sources | ChatGPT | Open |
| E-16 | Integration gap | What she can invest changes one number, "left". Nothing else responds, even when she is over | Reproduced. Test "esthetician: less money changes what is left and never hides what she needs" | $599 over and the plan reads the same | A product decision first. The founder approved lower-priced checked alternatives in context, and said never to push the cheapest. The engine can list them once suitability is recorded | Founder, then Claude | Open |
| E-17 | Integration gap | Staff do not reach the engine. The eight assessment screens do not ask who will work there. The engine reads `team` only to suggest a suite or a lease. Team in the companion is names for sharing steps | Read in `launch-personalization.js` (screen list). Reproduced: with `team` set, only the space suggestion changes | A medspa with employees gets a solo founder's requirements | A product decision: ask it, and research what staff add (payroll, workers' compensation, delegation rules) | Founder, ChatGPT | Open |
| E-18 | Integration gap | "Already operating" and "Preparing to open" are ignored. Only "Exploring" changes anything (purchases wait) | Read in the engine. Reproduced: an operating practice is told to build its launch menu | A practice that is open gets a road to opening | A product decision on what an operating practice should see | Founder | Open |
| E-19 | Wrong customer outcome | The three checks on a service (license, ready, afford) produce a suggestion and a reason. Opening anyway raises nothing: purchases proceed and no conflict is listed | Reproduced. Test "reaching: the engine says which services to hold…" pins the suggestions | She says a service is outside her license and can still be walked into buying for it | Raise it with her other conflicts. It needs a conflict that is not tied to a purchase, so the screens must agree first | ChatGPT and Claude | Open |
| E-20 | Integration gap | The three checks are only set from the older menu sheet (`G.setMenu`, `companion.js` lines 886 and 892). Whether a customer can still reach that sheet is *unverified* | Read in the code | If she cannot, E-19's suggestions never appear for anyone | Decide where the checks live now that Build Your Vision replaced that sheet | Founder, ChatGPT | Open |
| E-21 | Architecture | Two rules are written twice inside the engine: where a service stands (`standingOf`, and again inside `build`), and which group a preference belongs to (`prefGroup`/`prefAt`, and `groupOf`/`prefNeedOf` inside `build`) | Read in the code | None today. Each new candle is a chance for the copies to drift | One function for each, used in both places | Claude | Open |
| E-22 | Architecture | Knowledge lives in code: what each vendor's tool does, which roles answer to which board, which services count as medical, fourteen days per open area (also written as "about two weeks each" in `companion.js` line 187), a lease detected by the word "lease" in free text, and a product matched to a choice by the first word of its label | Read in the code | A new vendor or service means an engine release, and a wording change in research can change arithmetic | Move each into the knowledge files with a check, starting with leases (E-10) and vendor capabilities | Claude | Open |
| E-23 | Architecture | `build` is one function of about 400 lines that produces everything on every call | Read in the code | None today | Before Candle 02 is designed: split it into named parts (menu, journey, list, money, vision) with the same output and the same tests | Claude | Open |
| E-24 | Wrong customer outcome | Reopening a choice keeps the purchase it set. Reopen "I own a bed": the decision is open again and her list still says it is hers | Reproduced by running the engine | Her journey and her list disagree until she chooses again | Reopening clears a purchase that choice set, unless money is committed. It changes what "Change" does, so it needs agreement | Claude, with ChatGPT | Open |
| E-25 | Wrong customer outcome | Opening can read as done while earlier candles are open, if its four steps are ticked | Reproduced through the engine's functions. Whether a screen lets her tick them is *unverified* | A lit opening candle with the business not registered | An area is done only when the areas it follows are done | Claude | Open |
| E-26 | Wrong customer outcome | "Arrives after you open" compares a delivery with the date saved in the companion, never with a date given only in the assessment | Reproduced. `launch-app.js` line 361 copies the assessment date on landing (read), so it rarely applies | A late delivery not flagged | Compare with the opening date the engine already works out | Claude | Open |
| E-27 | Missing knowledge | Official state pages exist for three states: Massachusetts, Rhode Island, Florida. Every other state gets a national directory | Reproduced. Test "her state changes where we send her…" | Correct, and thin | More states, each with a source and a date | ChatGPT | Open |
| E-28 | Performance | None found. One full build takes 0.8 ms and one change 0.02 ms on a laptop, with five services and four treatments. The output is 363 KB as text | Measured | None | Nothing now. Measure again when a candle adds a large list | Claude | Watching |

### Known before this audit, not fixed here

These are in [contracts/adaptive-journey-review.md](contracts/adaptive-journey-review.md) and belong to the journey work the founder approved. They were reproduced there. They are listed so nobody reports them twice.

| Id | What happens |
| --- | --- |
| K-1 | Due dates count days from when an area starts. Registration is due the same day whether she opens in a month, a year, or has no date |
| K-2 | "Your date looks reachable" is fourteen days for each open area against the days left |
| K-3 | "I've discussed my setup with qualified professionals" marks every business step done |
| K-4 | "I've started" marks the name step done with no name saved |
| K-5 | With no opening date, area targets are still set, across twelve assumed weeks |

### What held

- **One plan, kept apart by kind.** Spent, quoted and listed amounts never mixed in any of the six founders. An unknown price was never a number. A quote-only device stayed unpriced until she entered a quote.
- **Changing equipment moves one amount.** A second bed replaced the first. Moving from a promotional price to a quote-only machine removed the number.
- **Adding and removing a service.** Microneedling brought its device, its per-visit supplies, clinical records and four requirements. Removing it took all of them, kept the bed that facials share, and kept her answers, her requirement status and her quote for when she adds it back.
- **Shared requirements stay while any service needs them.** Sharps pickup stayed while microneedling needed it after injectables moved to later.
- **Nothing twice.** No need, step or requirement appeared twice for any founder, and every need sat in exactly one group of her list.
- **Every candle can be lit** by doing what the journey asks, for all six founders.

### What I ran and what I only read

- **Ran:** the whole suite, `npm test`, after merging `test` at build 3 (`0db5ab5`): 372 tests, 371 pass. The one failure is expected: `release-manifest.json` still says engine 1.7.2 and guide 15, and build numbering belongs to the session that deploys. `npm run guide:check` passes. The 29 scenario tests were also run against engine 1.7.2 to confirm they catch what they claim: ten fail there.
- **Read only:** the companion's use of engine output (E-12, E-13, E-20), by searching the files. No browser was run in this audit. No screen file was changed.
- **Not checked:** the older workspace (`launch-guide-view.js`) beyond its tests, and the PDF beyond its tests.

### For ChatGPT: what 1.7.5 adds for a screen (branch `claude/preliminary-planning`, not merged)

The whole list, with every action, is in [contracts/candle-01-preliminary-planning.md](contracts/candle-01-preliminary-planning.md). In short: `shop.planning`, `shop.reconcile`, `need.outside`, cost kind `estimate`, `money.estimated`, `money.estimatedOutside`, `money.leftAfterEstimates`, `money.unknown`, `money.kinds`, `planId` on each service and treatment, and the actions `preview`, `previewOpening`, `reconcile` and `setBuy` with `estimate`. Nothing was removed or renamed.

### For ChatGPT: what changed in what the engine gives a screen

Nothing was removed or renamed. Added:

| Where | New | Meaning |
| --- | --- | --- |
| `money.notResearched` | list of service names | Services she opens with that we have not researched. Non-empty means `money.complete` is false |
| `money.partial` | list of needs | A counted amount that is only part of the cost. Each has `cost.partial`: `'lease'` or `'part'` |
| `need.coveredBy` | a tool's name, or `''` | A tool she chose for another job already lists this one |
| `need.fromAnswers` | now also true for booking, email, clinical records and the microneedling device | She told the assessment she has it. Not `ownable`, so it is not in the "What do you already have?" switches |
| `menu.cleared` | true or false | She took every service off her menu |
| `stack[].status` | `'today'` for more jobs | She told the assessment she already runs it |

What she will notice with no screen change: "Every item has a price" appears less often and never for an unresearched or empty plan. Booking, email and a device she said she owns show as "Already yours". Suppliers no longer lists skincare purchase steps for a practice without facials.

### Recommended before more candles

1. **Switch on the monthly audit and run it before December 31** (E-11).
2. **Lease terms in the ledger** (E-10). It is the largest money risk left.
3. **Show the engine's warnings on Build and Money** (E-12, E-13).
4. **Decide what every practice needs whatever it offers, and research injectables** (E-14). The nurse practitioner is the customer we talk about most and the one the app knows least.
5. **The first slice of the adaptive journey: timing** (K-1, K-2, K-5). No date means no due dates.
6. **Split `build` into named parts** (E-23) before a second candle's rules are added to it.


### Customer-side acceptance, November 30, 2026 (ChatGPT)

Founder screenshots: Body treatments > Muscle stimulation > Opening with; the screen displays an unresearched-service notice and only returns to the collection. The founder cannot see an estimated opening investment or its impact. This is direct founder-reported UI evidence, not an independent browser reproduction. Reopens Candle 01 acceptance. Track under E-14/E-16/E-19/E-20, not a second register.

E-12/E-13 UI candidate: `chatgpt/candle-01-reopen-decision-assistance` consumes existing warnings and queue, adds current known budget context and links into existing item/quote flow. Review required; not closed until merged, tested and deployed. The current engine's `setBuy` requires an existing need and treats supplied quote values as actual quotes. Do not use it for hypothetical estimates or unresearched service placeholders. Claude: propose a separate allowance contract with owner review, explicit unknowns, no readiness claims, no saved-plan shape change without founder approval. E-05: scope note for microneedling should cover unsure and other roles as well as estheticians; proposed wording: "Confirm whether your license permits microneedling in your state before offering it."
