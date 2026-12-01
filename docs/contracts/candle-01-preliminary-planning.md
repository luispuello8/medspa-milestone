# Candle 01: planning for what we have not researched

**In force. The founder approved the saved-plan addition on November 30, 2026, including planning entries for a service as well as a treatment. On `test` since build 7 (engine 1.7.5).**

Engine 1.7.5, on top of test build 6 (engine 1.7.4, guide 17, library 8). Engine only: no screen was changed. Written by Claude. ChatGPT accepted the direction and asked for seven refinements, which are built in and listed below. Register entry: [E-29](../engine-register.md).

## Why

The founder chose muscle stimulation and reached a dead end. He could say he wanted to offer it. He could not explore equipment, estimate what it costs, or see what it would do to his budget. The same was true for every treatment under injectables, laser and energy, chemical peels and body treatments: four of our six services.

## The acceptance standard (ChatGPT with the founder)

A founder can discover services, understand their requirements, explore suitable products, record equipment she already owns, add her own products, enter a clearly labelled preliminary allowance when a price is not available, understand the financial impact before committing, and save her decisions and see them throughout her workspace.

A service we have not researched must not produce invented recommendations. It must still allow preliminary planning, with what is unresolved named plainly.

## What the engine does now

| Standard | Engine 1.7.5 |
| --- | --- |
| Record equipment she already owns | On a planning line: `setBuy(plan id, { status: 'owned' })` |
| Add her own product | On a planning line: `setBuy(plan id, { product: 'other', name })`. A catalog product is refused there |
| A supplier's quote, an order, a payment | The same calls as for any purchase |
| Her own allowance | `setBuy(id, { estimate })`, on a planning line or on researched equipment that has no price |
| The impact before she commits | `preview` and `previewOpening`. Nothing is saved |
| Saved and seen everywhere | One saved plan. The line, its cost and her money all come from `build` |

## The seven refinements, and how each is met

| # | ChatGPT asked | Built |
| --- | --- | --- |
| 1 | Preview the impact while she is only considering a treatment | `previewOpening(input, key, allowance)` answers "what if I opened this, with this much set aside". It works for a treatment she is considering and for one she has not ticked. `preview(input, change)` does the same for any change |
| 2 | Allowances for researched equipment with no available price, not only unresearched treatments | An allowance stands in for any purchase whose cost would otherwise be unknown: a quote-only product, her own product with no quote, nothing chosen yet. Where a checked listed price exists for what she chose, that price counts and the allowance does not |
| 3 | Allowances for considering or later services stay outside the opening budget | They are reported in `money.estimatedOutside` and `money.estimatesOutside`, and are in no total of her opening budget. The day she opens with the service they move inside. The same holds for a purchase she set aside |
| 4 | Remaining funds after known costs, apart from remaining funds after her allowances | `money.left` is unchanged: capital less spent, quoted and listed. `money.leftAfterEstimates` takes her allowances off as well. Two numbers, never one |
| 5 | When research arrives: keep her entries, reconcile explicitly, never double-count, never replace her decisions | See "When research arrives" below |
| 6 | Tests for backward compatibility, saving and reopening, service removal, shared equipment, real commitments | `tests/preliminary-planning.test.mjs`, 12 tests. All 12 fail on engine 1.7.4. Ten plans saved by 1.7.4 build to the same output on 1.7.5 apart from the new fields |
| 7 | Unresolved scope, safety and purchasing requirements stay visible whatever she enters | `money.notResearched` still names the service. The line stays `researched: false` and suggests nothing. Her requirements are identical with and without an allowance. Her money is never complete while an allowance stands in for a price |

## Six kinds of money, never mixed

| Kind | Meaning | Where |
| --- | --- | --- |
| Spent | What she actually paid | `money.spent` |
| Quoted | What a supplier confirmed to her | `money.quoted` |
| Listed | An advertised price we checked | `money.planned` (the name is older than this contract) |
| Estimated | Her own preliminary allowance | `money.estimated` |
| Committed | Payments she signs for beyond today (a lease) | `money.committed` |
| Unknown | Still needs research or a price | `money.unknown`, a list. Never a number, never a zero |

`money.kinds` gives all six in one object, for a screen that wants them side by side: `{ spent, quoted, listed, estimated, committed, unknown }`, where `unknown` is how many lines have no number.

`money.known` is spent plus quoted plus listed, as before. Her allowance is never added to it.

One purchase counts in exactly one kind. The strongest number wins: money paid, then a quote that still stands, then the listed price kept with an order, then a listed price, then her allowance, then unknown. A quote that has run out is unknown again; her allowance does not quietly take its place. Whatever counts, her allowance stays in her saved plan.

## The planning line

For each treatment she selected that our research does not cover, the engine makes one line. When she selected an unresearched service and ticked no treatment under it, the line is for the service.

- **Id:** `plan:` and the id of the treatment or service, for example `plan:trt:muscle-stimulation` or `plan:peels`.
- **Which subjects:** a treatment with no researched need whose service is not researched, or a service that is not researched. `planId(knowledge, key)` gives the id, or `''` when our research already covers it. The same id is on each service and treatment in `vision.services` as `planId`.
- **What it says:** "Equipment and supplies for muscle stimulation", and "We have not researched what this needs or what it costs. Nothing here is a recommendation." No product. No amount.
- **Where it is:** `shop.planning`, beside `shop.needs`. It is not in `shop.needs`, `shop.groups` or `shop.queue`, so every existing screen keeps working until it is taught about planning lines.
- **Open, considering, later:** opening with it puts the line in her opening budget. Considering or later makes it wait, outside that budget.
- **Its shape** is a need's shape, so a screen can draw it with what it already has, plus: `plan: true`, `researched: false`, `subject: { kind, id, name, service }`, `intent`, `reconcile`, and `outside`.

## The one addition to the saved plan

**This is what the founder is asked to agree to.** Nothing existing changes shape.

1. A purchase entry in `buy` may be saved under a planning line's id: `plan:` followed by the id of a treatment or service in the knowledge.
2. Any purchase entry may carry `estimate` (her own amount, zero or more) and `estimatedOn` (the day she entered or changed it).

An entry looks like this: `{ "status": "researching", "product": "other", "name": "EMS Pro", "estimate": 6000, "estimatedOn": "2026-12-01" }`.

What the engine guarantees about it:

- A plan saved by 1.7.4 reads back unchanged and builds the same output, apart from the new fields (tested on ten plans).
- Saving and reopening keeps every entry. The copy that may leave her browser keeps her numbers and drops her words, as for any purchase.
- A malformed allowance is dropped, never trusted. `setBuy` refuses a planning id for a treatment or service the knowledge does not have, or that our research covers.

**One limit to know first.** An older engine does not know `estimate`. Run on engine 1.7.4, a plan saved by 1.7.5 keeps her planning entry, her own product and her quote, and loses her allowance the moment that older build saves anything. A payment on a planning line is still counted by the older engine, shown as "An earlier purchase". This only matters if a customer's plan moves from a newer build to an older one: promote the engine to the app before or together with any screen that lets her enter an allowance. Reproduced; register E-31.

## What the engine gives a screen

Nothing was removed or renamed.

| Where | New | Meaning |
| --- | --- | --- |
| `shop.planning[]` | list | Her planning lines. Each has a need's shape, with `plan`, `researched: false`, `subject`, `intent`, `reconcile`, `outside` |
| `shop.reconcile[]` | list | Her own entries on a subject our research now covers, waiting for her to place them. `{ id, subject, entry, stands, options[] }`; an option is `{ need, title, closest, occupied }` |
| `need.outside`, `line.outside` | `{ kind: 'estimate', value, estimatedOn }` or `null` | Her allowance on something that waits or that she set aside: outside her opening budget |
| `need.cost.kind` | `'estimate'` | Her allowance is the number that counts. `cost.value` and `cost.estimatedOn` go with it |
| `need.buy.estimate`, `need.buy.estimatedOn` | amount or `null`, date or `''` | What she entered, whether or not it is the number that counts |
| `money.estimated`, `money.estimates[]` | amount, lines | Her allowances inside her opening budget |
| `money.estimatedOutside`, `money.estimatesOutside[]` | amount, lines | Her allowances on what she is considering, keeping for later, or set aside |
| `money.leftAfterEstimates` | amount or `null` | Capital less known costs less her allowances. `null` when she has not said what she can invest |
| `money.unplanned[]` | lines | Planning lines in her opening budget with nothing entered yet |
| `money.unknown[]` | `{ id, title, plan, reason }` | Everything in her opening budget with no number. Reasons: `needs-a-price`, `quote-expired`, `not-chosen`, `no-checked-price`, `not-researched` |
| `money.kinds` | object | The six kinds in one place |
| `vision.services[].planId`, `...treatments[].planId` | id or `''` | Where this subject is planned, when our research does not cover it |

Money on a planning line is real money. A payment, an order or a quote on it is counted in `money.spent` or `money.quoted` and appears in `money.lines` or `money.history` with `plan: true`.

## Actions

| Action | What it does |
| --- | --- |
| `setBuy(progress, knowledge, id, patch, asOf)` | As before, and now also for a planning id. `patch.estimate` sets her allowance; `null` or an empty value takes it away, and an entry that held nothing else goes with it. An allowance never sets a quoted status or a quoted day |
| `planId(knowledge, key)` | The planning line's id for a treatment or service, or `''` |
| `planSubject(knowledge, id)` | What a planning id is about: `{ kind, id, name, service, need, researched }`, or `null` |
| `preview(input, change)` | `input` is what `build` takes. `change` receives a copy of her progress and returns it as it would be, using the same calls a screen makes on save. Returns `{ before, after, change, unresolved, resolved, progress }`. Nothing is saved; `progress` is the plan it would become, for the screen to save if she confirms |
| `previewOpening(input, key, allowance)` | The ready case: open this treatment or service, with this allowance on its planning line. Adds `planId` to the answer. For a subject our research covers there is no planning line: the allowance is ignored and the research speaks |
| `reconcile(progress, knowledge, id, how, asOf)` | See below |

`before` and `after` each hold: `spent`, `quoted`, `listed`, `estimated`, `committed`, `unknown[]`, `monthly`, `known`, `left`, `leftAfterEstimates`, `estimatedOutside`, `notResearched[]`, `requirements[]`, `complete`. `change` holds the difference for each amount. `unresolved` names what the change would add that has no answer yet: unknown lines, services not researched, requirements. `resolved` names what it would settle.

## When research arrives

One day the knowledge gains a researched need for a treatment she planned on her own. From that moment, with no action from her:

1. Her entry stays in her saved plan, untouched.
2. Its planning line stops being counted on its own, so her allowance and the new researched need are never both in her money.
3. The researched need appears in her list as any other, undecided.
4. `shop.reconcile` lists her entry with the researched needs it could move to, the closest first, and whether she has already decided something there.

Then she chooses:

- `reconcile(progress, knowledge, id, { to: needId }, asOf)` moves her own product, quote, allowance, payment or "already own" to the need she picks, exactly as she entered it. It is refused when she has already decided something on that need, and for a need that does not serve the same service. Nothing is ever replaced for her.
- `reconcile(progress, knowledge, id, { aside: true }, asOf)` keeps her entry in her saved plan, counts it nowhere, and stops asking.

**An order or a payment always stands.** If her planning entry is ordered or paid when research arrives, its line stays (marked `reconcile: true`), its money stays counted once, and it cannot be set aside: only placed. Placing it moves the money with it, still counted once.

## Removing a service or a treatment

The planning line goes with it. Her entry stays in her saved plan and returns as she left it if she adds the subject back. An order or a payment stays in her money whatever her vision says, once, and raises a conflict that asks her to look and changes nothing.

Equipment shared by two services keeps her allowance while either service needs it, counted once.

## What I chose where the proposal left room

- **A service-level line.** The proposal spoke of treatments. Chemical peels has no treatments in the knowledge, and a nurse practitioner who names injectables without ticking a treatment would still have had an empty list. So a service that is not researched gets a line of its own when no treatment is ticked under it. This widens the saved addition by one word: the id after `plan:` may be a service's as well as a treatment's.
- **Planning lines live beside her list, not in it.** Putting them in `shop.needs` would have changed what every existing screen and test reads for plans saved today.
- **A quote that ran out is not replaced by her allowance.** It needs her attention, as it does on any purchase.
- **Where a checked listed price exists for the product she chose, her allowance does not count.** Her number is for when we have none.

## Not built, and why

- **No suggested amounts, ranges or products** for an unresearched subject. That is research, and it is ChatGPT's.
- **A treatment that needs its own machine inside a researched service** (microdermabrasion under facials) gets no planning line: nothing in the knowledge says it needs equipment of its own. Register E-30.
- **Being over budget** changes nothing but the numbers (register E-16). That waits for the founder.
- **No screen.** Entering an allowance, the preview, the reconcile step and the six kinds side by side are ChatGPT's to design. Until then no customer can create a planning entry.

## Tested

`npm test`: 384 tests, 383 pass. The one failure is the release manifest check, expected until the build is numbered. `npm run guide:check` passes.

`tests/preliminary-planning.test.mjs`: 12 tests. Run against engine 1.7.4, all 12 fail.

One existing test was changed on purpose: `tests/candle-01.test.mjs`, "a service we have not researched…". It compared her whole money with and without an unresearched service; that service is now named as an unknown line, so the test compares every amount and asserts the line carries none.

Real browser, the existing screens on engine 1.7.5: with a planning line, with an allowance on it, and with a payment on it (entered through the engine, since no screen offers it). No errors. The assessment to the PDF, Build Your Vision and candles 02 to 07 pass.
