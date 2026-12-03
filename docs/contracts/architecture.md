# Architecture: one library, one plan, one engine

**Agreed November 30, 2026**, from the founder's addendum "Modular Architecture and Dynamic Business State". This page says how the app is put together, what is tested, and what is still duplicated or hardcoded. It is the reference for both assistants. It does not widen the scope: Candle 01 is the only candle open for work.

**Research once. Reference everywhere. Change once. Reflect everywhere.**

## The three things there is one of

| One | Where | Rule |
| --- | --- | --- |
| Knowledge library | `knowledge/research/` (vendor ledger, `library.json`) and `knowledge/guide/guide.json`, compiled into `public/launch-guide-knowledge.js` | Records are linked by stable id. No candle keeps its own catalog. A research change reaches every screen through `npm run guide:compile` |
| Founder business plan | `work.guide` inside her saved plan (`mm-launch-preview-v2` on her device, `practice_plans.snapshot` online) | Written only through MMGuide functions. Each returns a new plan. A screen never edits it directly |
| Decision engine | `public/launch-guide.js` (MMGuide) and its parts in `engine/parts/` | `MMGuide.build({ answers, progress, knowledge, asOf })` is a pure function. Everything a screen shows is read from its result |

## Modules

These are boundaries in the code, not separate services. Each has one home.

| Responsibility | Home | Reads | Writes |
| --- | --- | --- | --- |
| Knowledge and research | `knowledge/`, `scripts/library.mjs`, `scripts/compile-guide.mjs`, `scripts/verify-research.mjs`, `scripts/audit.mjs` | Source pages | The compiled knowledge file |
| Founder state and persistence | `MMGuide.normalize`, `shareable`, the write functions; `public/companion.js` `save()`; `server/plan-worker.mjs` `cleanSnapshot` | Her saved plan | Her saved plan |
| Decision engine | `MMGuide.build` | Answers, plan, knowledge, the date | Nothing |
| Dependency and requirement resolution | Inside `build`: services to needs, steps and paperwork | The same | Nothing |
| Purchasing and inventory | `buildShop`, `buildQueue`, `setBuy`, `setCandidate`; `public/launch-inventory.js` | The same | `buy`, `compare`; the inventory list |
| Financial calculations | `buildMoney`, `simulate` | `shop` | Nothing |
| Milestone progression | `areas[]` in `build`, `markLit`, `openArea`, `saveVision` | The same | `lit`, `opened`, `vision` |
| The connected engine (engine 1.8.0): money in two pipes, what her menu means, the roadmap and her week, Service Safety, Foundation, the four workspace candles, the Launch Blueprint, the calendar | One part each in `engine/parts/`, installed with `G.extend`; compiled into `public/launch-guide-parts.js` | The guide `build` made, and the fields of the parts before it | Its own slice of her plan, `ext.<part>`, through its own writes |
| Visual assets | Library `assets` and `art`, compiled into `images` and `art` | Knowledge | Nothing |
| Shared UI components | `public/companion/components.js` (ChatGPT) | Records from the engine, actions from the caller | Nothing |
| Candle screens | `public/companion/candle-NN.js`, `public/companion.js` | `host.guide()` | Through `host.change` only |
| PDF | `public/launch-guide-report.js`, `public/launch-pdf.js` | The same guide | Nothing |

## How a change travels

A screen calls one write function and saves the plan it gets back. The next `build` recomputes everything from that plan. No screen tells another screen what changed, and no relationship lives in a screen.

| She changes | What follows, with no further action | Test in `tests/cross-module.test.mjs` |
| --- | --- | --- |
| A service to later | Its needs wait, leave her money, her queue, her journey steps and her paperwork. Shared equipment stays if another service uses it | "moving a service to later defers what was not committed" |
| A treatment to open | A machine it needs comes forward, once | "equipment two services share is one need" |
| A brand | Packages of the brand she dropped go. My Vision and the exploring list follow | "a package goes when its brand goes" |
| A model | The supplies and parts shown are that model's, in My Vision and in purchasing | "what goes with a model follows the model" |
| "I already have it" | The need is owned everywhere and is not bought again | "equipment she chose and then says she owns" |
| A price she will charge | My Vision shows it. Her money is untouched | "a price she plans to charge follows her" |
| Nothing, but research changed | What she has not bought follows the new price. What she ordered, paid or was quoted does not | "new research changes what is still open" |

## Any order, any door

The candles are a recommended path. Nothing in the engine depends on which screens she opened first.

- `build` is a function of her answers, her plan, the knowledge and the date. The same choices made in three different orders give the same result ("every part of the app reads the same plan").
- A locked milestone is a suggestion on the road. Every write function works whatever is locked, and `openArea` lets her in.
- Doing something twice is doing it once ("doing the same thing twice"). Seventeen actions are checked, history included.

## What is never rewritten

| Kept | How |
| --- | --- |
| Money she paid | Counted as spent in every state: waiting, set aside, dropped, owned, and when our knowledge no longer lists the need |
| An order she placed | Stands while its service waits or is removed. Still counted. A preference, a journey choice or "I already have it" never changes it |
| The price an order was placed at | When she orders without writing an amount, the listed price that day is saved with the order (`buy.listed`). Later research does not move it |
| A quote she was given | When she says she already has the item, the quote becomes an option she weighed. It comes back if she changes her mind |
| What she said she owns | `buy.status: 'owned'`, kept apart from her assessment answers, which are never rewritten |
| Her assessment answers | Read, never written, by every function |
| What she confirmed about a service | Taking a service off her menu keeps her three checks. Adding it back does not ask again. Paperwork she put on file stays on file |
| Her history | `log` records each change of service, purchase and decision |

### When a new choice disagrees with a commitment

The engine raises it and changes nothing. `guide.conflicts[]`, also on `shop.needs[].conflicts` and `vision.preferences[].conflicts`:

| `kind` | When |
| --- | --- |
| `service-later` | She ordered something for a service she has since moved to later or removed |
| `prefers-another` | She ordered one model and her vision now names another |
| `said-owned` | She says she already has one and an order also stands |
| `decision-differs` | Her choice in the journey now says something else than what she ordered |

Each is `{ kind, need, title, status, text }`. `text` is a plain sentence ready to show. The need moves to `review` in `shop.queue`. Going back to a choice that matches the order clears it.

### Completed, and needing another look

These are two facts and both are kept. `areas[].litOn` is the day she lit the candle and is never erased. `areas[].review` is true when that candle has open work again because something else changed. Her vision is the same: `vision.savedOn` stays, `vision.revisedOn` records the later change.

## Engine 1.7.0: what is new to read

| Field | Meaning |
| --- | --- |
| `guide.conflicts[]`, `need.conflicts[]`, `preferences[].conflicts[]` | See above |
| `preferences[].committed` | `{ status, name, product }` when an order stands for that group, else `null` |
| `need.committed`, `need.held` | An order stands. `held`: it stands for a service that now waits |
| `need.retired` | Money she spent on a need this knowledge no longer lists. History only |
| `need.product.supplies[]` | What goes with the exact model she chose. The same list as `preferences[].brands[].systems[].supplies` |
| `need.buy.listed` | The listed price on the day she ordered, when she wrote no amount |

Nothing was removed or renamed. No screen has to change.

## A third addition, approved by the founder on November 30, 2026

Planning entries for a treatment or service we have not researched, and her own estimate with its date on any purchase entry. The contract is [candle-01-preliminary-planning.md](candle-01-preliminary-planning.md). It is the first level-2 data.

## Two additions to her saved plan (approved by the founder on November 30, 2026)

Both are additive. A plan saved before them reads exactly as before (test: "a plan saved by the published app reads the same in today's engine", which loads a plan written by the published engine 1.2.0).

1. `buy[need].listed`: a number, written once, when she places an order without an amount.
2. A removed service keeps `scope`, `ready` and `afford` beside `removed: true`.

## The plan's format level (the founder's safeguard, November 30, 2026)

The founder's rule: newer saved-plan information is never silently removed by an older version.

- **A saved plan carries a level in `v`:** the lowest format that can read all of it. Level 1 is everything up to engine 1.7.4. Level 2 adds planning entries (`plan:` ids) and her own estimates. A plan with nothing new in it stays at level 1, so an older engine still reads it fully.
- **The engine knows its own level:** `G.FORMAT`, 2 today.
- **An engine that meets a plan above its level changes nothing in it.** Every action returns the plan exactly as it was, unknown fields included. `G.build` still shows what it understands and sets `newerPlan: true`. `G.newer(plan)` answers the question directly.
- **The companion checks the plan on the device before it writes.** If a newer version saved it, in another tab or after an update, it writes nothing and asks her to reload.
- **Every new saved field raises `FORMAT`.** That is the whole rule for whoever adds one. A field added without raising it is unprotected.
- **What this cannot do:** reach engines that shipped before it. Engine 1.7.4 and earlier drop what they do not know when they save. So the order is fixed: **an engine reaches an address before, or together with, any screen that writes its level.** The app address runs engine 1.2.0 until the founder accepts a build.

Tests: `tests/plan-format.test.mjs`.

## Engine 1.8.0: parts, and plan format 8 (the founder, December 3, 2026)

The founder asked for the connected engine as modules that plug in, so a later idea is added without reopening what works. It is still one engine, one plan and one `G.build`. The reference is [engine-parts.md](engine-parts.md); the agreement is [connected-engine.md](connected-engine.md).

- **A part is one file in `engine/parts/` with one job.** It is installed with `G.extend({ id, needs, gives, clean, share, validate, answers, read, commands, questions, functions })`. `read` adds the part's own fields to the guide `build` already made. It may not change a field another part gave, and two parts may not give the same field.
- **A part keeps her data only in its own slice, `plan.ext.<id>`.** `clean` is the only way in: whatever it does not return is dropped. `share` says what may leave her device, so her own words stay on it. A part's writes are engine functions like every other write: `G.name(plan, K, ...)` returns a new plan, a bad value returns the plan unchanged.
- **Plan format 8.** A plan is at level 8 only while a part keeps something for her. A plan with nothing in `ext` stays at its earlier level, so an older engine still reads it fully. A slice for a part this engine does not have is kept exactly as it is and never rewritten.
- **A part that fails is left out and named** in `guide.parts.errors`; the rest of the guide is still there. Tests pass `strict: true`, which makes it throw.
- **A page and the server load the parts as one generated file**, `public/launch-guide-parts.js`, right after the engine. `npm run parts:compile` writes it; `npm run parts:check` and a test fail when it is stale. Never edit it by hand.
- **Nothing earlier changed.** The recorded 1.7.4 baseline passes on 1.8.0 with only the new fields set aside (`tests/fixtures/engine-baseline-lib.mjs` names them).
- **Settings and customer words are knowledge**: `costs`, `safety` and `connect.*` in `knowledge/guide/guide.json`, checked by each part's `validate` when the guide is compiled.

Tests: `tests/engine-parts.test.mjs` (the plug itself), `tests/connected-*.test.mjs` (each part), `tests/engine-preview.test.mjs` (the test bench at `/engine-preview.html`).

## Older plans

- `tests/fixtures/saved-plan-published-app-2026-11-30.json` is a plan written by the engine that is live today, with what that engine said about it. Today's engine must say the same. Add a fixture for each published engine with `scripts/build-saved-plan-fixture.mjs`. Never regenerate an old one.
- A plan that names a treatment, brand, product, decision or need we no longer list is read without error. What she paid stays counted. A product we no longer list is unknown, never zero. Her saved words for it are kept in the plan.
- One limit: an order placed at the listed price before `buy.listed` existed still follows today's listed price. There is no record of what it was.

## Found in review: still duplicated, hardcoded or tightly coupled

None of this was changed. Most of it lives in frozen screens or in the earlier workspace. Each item says what it would take.

### The same fact kept in more than one place

| # | What | Where | Risk | Proposal |
| --- | --- | --- | --- | --- |
| D1 | What she owns | `answers.owned`, `buy[need].status`, `prefer[need].owned`, and the inventory list (`work.inventory`, written by `companion.js` when a delivery is recorded) | The engine reconciles the first three. The inventory list can disagree with her purchases | Have the engine produce the inventory view from `buy`, and keep the list only for things she adds by hand |
| D2 | Her rent | `guide.spaces[].rent` and `work.sim.rent`. `companion.js` copies one into the other when she picks a space | Changing the space later leaves the old rent in her monthly costs | Monthly costs read the picked space from the engine |
| D3 | Her opening date | `answers.target` and `guide.openingDate`. Copied once at start | Low. The plan's date wins after that | Leave |
| D4 | Purchases and costs | MMGuide `buy`, and the earlier workspace's own `work.costs` and `work.purchases` (MMEngine) | Two cost records. The opening guide reads MMGuide when she has purchases there, else the earlier lines | Retire the earlier workspace's cost editor when the founder is ready to drop `?classic=1` |
| D5 | Five software prices | Written as a sentence on `dec:email` and `dec:booking` options in `guide.json`, and as numbers in the ledger records those options point to | A ledger update does not update the sentence | Build the sentence from the ledger record at compile time |
| D6 | What goes with a product | `guide.json` `supplies` (eight beds and machines to their linens and tips) and the library's `relations` | Two ways to say "this goes with that" | Move the eight into library relations |
| D7 | Vendor prices, a third time | `public/launch-vendors.js`, written by hand on November 28, used by the earlier workspace | Goes stale silently. The audit does not read it | Generate it from the ledger, or retire it with D4 |
| D8 | Knowledge bundles | `launch-knowledge.js` (earlier engine) and `launch-guide-knowledge.js` | Two compile paths | Leave until D4 |

### Lists written into code

| # | What | Where | Proposal |
| --- | --- | --- | --- |
| H1 | Company marks by vendor name (`LOGOS`, `LOCAL_MARK`) | `companion.js` | Read `image` from the engine, which takes it from the library's assets |
| H2 | A picture per ledger category name (`CAT_PIC`, `ART_PIC`, `picKey`) | `companion.js` | The library's `art` already says which drawing each subject uses |
| H3 | Button wording per decision id (`DECIDE`) | `companion.js` | A `cta` field on the decision in `guide.json` |
| H4 | What each tool does, by vendor name (`VENDOR_CAPS`, `WEB_PAGE`, `JOBS`) | `launch-guide.js` | A `covers` list on the ledger record |
| H5 | Which services count as medical (`inject`, `micro`, `devices`), and `skin` for salon links | `launch-guide.js` | A flag on the service in `guide.json` |
| H6 | A device's display name (`/^SkinPen/`) | `launch-guide.js` | A display name on the ledger record |
| H7 | Needs find their products by category name, and screens test category names | `guide.json` `needs[].cats`, `companion.js` | Works, and renaming a category breaks it silently. Add a compile check that every `cats` entry matches a ledger category |

A new facial, brand, package, model or supply needs none of these: it is added to the library, linked, checked and compiled, and Candle 01 shows it. A new software tool, a new medical service or a new device family still touches H1, H4, H5 or H6.

### Screens that do the engine's work

| # | What | Where | Proposal |
| --- | --- | --- | --- |
| C1 | Picking an option in Build is three engine calls in a row: settle the journey decision, set the product, carry the quote | `companion.js`, two places | One engine function that does all three |
| C2 | "Lowest quote so far" | `companion.js` | Read `need.comparison.lowest`. Agreed: when Build is next opened |
| C3 | "From $", the change in her total after a swap, what is left to pay, monthly total with her bills, cheapest space | `companion.js` | The engine gives each number |
| C4 | Adding to her inventory on delivery | `companion.js` | With D1 |
| C5 | The companion loads the PDF code by reading the script tags of the assessment page | `companion.js` | A small shared list of script addresses |
| C6 | Six candles in one 1,475-line file | `companion.js` | One file per candle, as each is opened for work. Candle 01 already is |
| C7 | Swapping the chosen product drops the old product's quote, and "not ordered after all" clears the record | `MMGuide.setBuy`, as the Build screen uses it | Keep the old quote as a weighed option, as "I already have it" now does. It changes what Build shows, so it waits for the founder |

## Decisions recorded

- **A pick on stale evidence stays** (ChatGPT, November 30). The product she chose is kept. Its price is shown with the day it was checked and a prompt to check again. A stale price is never presented as fresh.
- **Build stays frozen.** C2 waits until it is opened.
- **Lean options are a principle, not tiers.** Founders are not asked to choose lean, balanced or expanded.
