# The engine's parts: what each one gives, and how to add one

**December 7, 2026 · engine 1.8.36 · plan format 15.** This page is the working reference for whoever builds a screen on the connected engine (ChatGPT) and for whoever adds to the engine next. The agreement behind it is [connected-engine.md](connected-engine.md); the plan of work is [../connected-launch-execution.md](../connected-launch-execution.md). Where this page and the code disagree, the code and its tests are right, and this page gets fixed: `tests/engine-parts.test.mjs` fails when a part, a field it gives or a write is missing from this page.

## 1. The idea in five lines

1. There is still **one engine** (`MMGuide`, `public/launch-guide.js`), one plan and one `G.build`.
2. Everything the connected screens need was added as **parts**: small files in `engine/parts/`, one job each.
3. A part reads the guide the engine already built and **adds its own fields**. It never changes a field another part gave.
4. A part may **keep a little of her data**, in its own slice of the plan (`plan.ext.<part>`), and offers the **writes** that change it.
5. Nothing that existed before changed: every earlier field is as it was (the 1.7.4 baseline test still passes), and Services and My Menu read nothing new.

```
answers + plan + knowledge + date
        │
        ▼
   G.build  ──►  the guide as before (areas, shop, money, vision, comply ...)
        │
        ▼   parts, in this order, each adding its own fields
   ledger ► visit ► roadmap ► desk ► safety ► foundation ► candles ► blueprint ► calendar
        │
        ▼
   one guide  ──►  every screen reads it; no screen does arithmetic
```

## 2. Using it from a screen

Nothing new to learn. A screen reads the guide and writes through the engine, exactly as Services and My Menu do.

```js
const g = host.guide();                       // G.build(...) with every part's fields on it
g.desk.steps                                  // read
host.change(G.pinStep(plan, K, 'step:sup-list', today));   // write: returns a new plan, then the guide is rebuilt
```

Rules a screen keeps:

- **Read, never work out.** Every total, count, percentage, date and sentence on these screens is a field below. If a number is missing, ask for a field.
- **Write only through `G`.** Each write returns a new plan. A write with a bad value returns the plan unchanged: it never throws and never half-saves.
- **Opening a screen writes nothing.** A commitment is saved on her tap, never on a visit, a preview or an animation.
- **`null` is "unknown", `0` is "nothing".** They are never the same. An unknown amount reads "Amount needed".
- **One id everywhere.** A step, a requirement, an expense: each has one id on every screen it appears on. Tick it once and it is ticked everywhere.
- `g.parts.errors` is empty when all is well. If a part fails it is left out and named there, and the rest of the guide is still there. (Tests pass `strict: true` to `G.build`, which makes a failing part throw.)

Files a page loads, in this order (already in `companion.html`, `build.html` and `assessment.html`): `launch-guide.js`, then `launch-guide-parts.js`, then `launch-guide-knowledge.js`.

## 3. The parts

Each part's own file starts with the same information in more detail. `saves` is what the part keeps in her plan.

| Part | File | Gives (fields on the guide) | Saves | Needs |
| --- | --- | --- | --- | --- |
| `ledger` | `engine/parts/ledger.js` | `money.setup`, `money.monthly`, `money.expenses` | `plan.ext.ledger` | none |
| `visit` | `engine/parts/visit.js` | `money.visit`, `money.review`, `money.planning`, `money.neededFor`, `money.sourced`, `money.supplyBasis` | `plan.ext.visit` | ledger |

**Live draft (1.8.11, the founder's decision, December 4).** While her menu is open, `money.visit.state` (and `money.verified.visit.state`) is `editing` and `.draft` is the full projection read as if her menu were locked now. Money shows the draft under a "Live draft" line; `money.planning` reads the draft too, so To open and Monthly do not jump when she unlocks. Her review still waits for the lock: `money.review.paused`, `canReview: false`, and the E-56 rules are unchanged. `money.neededFor` maps an expense id to the names of the treatments in her menu (locked or draft) whose service needs it.

**Estimates: `money.sourced` (1.8.11, the founder's decision, December 4: "Sourced, then shown", and "these are all ESTIMATE").** `{ lines: { <line id>: estimate }, perVisit: { <offering id>: estimate } }`. A line with no figure of hers may carry her own planning allowance (`mine: true`), a listed library price for one of her needs, or a researched example from `moneyExamples` in the guide. An example with a `region` (rent) applies only when her state is that region. Each carries `label`, `amount`, `note`, `sourceUrl` and `checkedOn`. Estimates go inside the totals and a screen always labels them "est."; her own quote or receipt replaces them. This replaces E-64's comparisons. `money.planning` (for a ready menu) adds them to its `setup` and `monthly` totals (`lines`, `estimated`, `missing`) and gives `treatments`, the per-visit estimate for a treatment with no supply cost. Nothing here is recorded as a quote or reviewed.

A scoped fee or bill published through a cost definition's native `estimate` uses that definition's billing unit and applicability. The planning board uses her own allowance or quote, including zero, ahead of the published price. A receipt still takes precedence. A native fee or bill default alone never qualifies the founder's numbers for review.

**Money's three tabs: `money.board` (1.8.11, the founder's mockups, December 4).** `setup` (To open) and `monthly` (Monthly) each give `groups[]` `{ key, label, total, estimated, missing, lines[] }` in milestone order (`business`, `space`, `digital`, `vendors`, then `services` "From Services", `mine` "Added by you", `other`), with labels such as "From Business milestone", and `total`, `estimated`, `mine`, `missing`, `owned`. A line is `{ id, label, amount, billed, status, evidence, note, source, cadence, per, neededFor[], addable }` (`evidence` as on the ledger line, so a screen can say Paid or Your quote); `status` is `mine`, `estimate` (show "est." and its source), `owned` (amount 0, note "You already own") or `missing` (ask for her amount). A purchase from Services has the note "First time purchase". A line's group is the tile of its first milestone task (a compliance item that is not a roadmap step, such as supervision, is Business), else its need's group. A kind of cost that applies to her and belongs to one of her milestones is listed before she adds it (`addable`): a figure for it is `G.setCost` with that id, the same line her milestone writes, so nothing is entered twice. `monthly.consumables[]` `{ id, name, amount, status, source }` is each treatment's supplies per visit. For a yearly bill, `amount` is its rounded monthly equivalent and `billed` preserves the original annual amount for editing, including zero.

**Search (1.8.12, the founder's mockup, December 4).** `guide.search` is `{ hints[], copy, actions }` from `connect.search`, the words a screen needs before she types. `G.search(guide or input, { query, limit })` saves nothing and gives `{ query, results[], hints[] }`, at most `limit` (6) results with at most two from one chapter first. A result is `{ id, kind, chapter, badge, path[2], title, preview, image, scope, inPlan, action, quick, score }`: `kind` is service, treatment, menu, money, step, safety or place; `chapter` is services (M1), menu (M2), money (M3), business, space, digital, vendors (M4 to M7 from the roadmap's chapter numbers) or safety; `action` `{ kind, label, id, tab, pane }` is what the row opens (open-service, view-cost, open-step, check-rules, open-menu, open-tab); `quick` is the one-tap button beside it (add-service for a service not in her plan, this-week for a live step, `on` when it is on her week), or null. It finds only what applies to her: a cost or a rule her license and services do not bring is not in her plan, so it is not found. A service she has not chosen still carries the scope note her license brings (`comp:scope-*`), so an esthetician who searches for an injectable sees why it needs oversight. A need carries the names of the brands, systems, vendors and decision options the library lists for it. Aliases (`connect.search.aliases`: `terms` she might type, `means` the words the plan uses) count less than her own words. Matching ignores case, accents, punctuation and spaces, and allows one or two wrong letters in longer words.

**Profits.** `G.profits(guide or input, { perWeek, perTreatment, edits })` is the sandbox and saves nothing. **Patients per treatment (1.8.19, Build 110):** every treatment carries `perWeek` (whole patients a week), `revenueMonth`, `leavesMonth` (null while its supplies are unknown and it is booked) and `hoursPerWeek`. With `perTreatment` (`{ '<offering id>': 0 to 40 }`) the counts are hers, `mixed` is true and `perWeek` is their sum; without it `perWeek` is shared out by the mix in whole patients (largest remainder), so the parts always add up. Revenue, supplies, hours and profit are the sum of the treatments; break-even follows her own split when she has one. `edits` is `{ '<offering id>': { amount, minutes } }` (a new price only for a one-visit treatment). It gives `{ state, treatments[], fixedMonthly, fixedEstimated, fixedMissing, perWeek, defaultPerWeek, perMonth, hoursPerWeek, revenue, supplies, profit, leavesPerVisit, breakEvenPerWeek, suppliesEstimated, even, changes[], split[] }`. `state` is `ready`, `incomplete` (no treatment with known supplies) or `none` (no menu). Each treatment: `{ id, name, price, minutes, priceEditable, supplies, suppliesStatus, source, leaves, changed }`. The mix is her own expected mix when she gave one (`even: false`), else an even mix. Break-even is whole patients a week, rounded up, at 52/12 weeks a month. `profit` is before her own pay and taxes. `split` is supplies, bills and profit of the month's revenue; the screen draws bills and profit (Build 98). `defaultPerWeek` is 1 to 40, inside the screen's 0 to 40 slider: her own expected mix when she gave one, else 5 a week, the pace `G.menuPayback` starts on (1.8.47, Build 174; it was break-even + 2, else 10, so it jumped while a supply cost was missing and moved with every bill). On the Money board, what she owns is its own group, `owned` ("You already own"), and a line carries `need` and `ownable` (a room or device purchase she has not ordered or paid for, which "I own this" marks owned with `G.setBuy(plan, K, need, { status: 'owned' }, asOf)`). An owned line carries `ownedFrom`: `answers` (her Foundation answers; changed there), `services` (she said so in Services; changed there) or `you` (marked in Money; `G.unownNeed(plan, K, need, asOf)` puts it back on her list with her quote, product or allowance as they were) (1.8.14). `G.saveProfits(plan, K, changes, asOf)` writes `changes` to My Menu with `G.setOffering`; a finished menu is reopened and finished again in the same step.

**The device rule and what a line is (1.8.15, Build 103, the founder, December 4).** A machine she picked in Services is a wish and is counted nowhere. Once a finished treatment on her menu (status `ready`) uses it, it is on her opening list at its listed price, an estimate with its source and day: the catalog machine the treatment names in its uses, else, for a treatment whose kind needs a machine (Hydrodermabrasion needs `hydro`), the one machine she picked for that need or treatment. Two picks and none named is still a choice to make, and nothing is counted. A quote, an order or "I own this" takes over at once. The need says so with `viaMenu: true`, `menuOffering` (the treatment) and `menuProduct` (`{ id, record, price }`), present only then; `product` stays her planner choice. Every board line carries `item` `{ product, maker, kind, art, category, pick, promo, buy }`: the product she chose or the machine her menu uses (`pick` is `chosen`, `menu` or empty), its maker, the kind of purchase (the need's title), the picture kind (the need's `art` and the record's `category`, for the app's own type pictures, never a maker's photo), a listed promotional price below the counted one (`promo`), and `buy`: `one-time`, `first-order` (skincare and supplies) or empty (a fee or filing, a monthly bill, or something owned). A machine one treatment brings is `neededFor` that treatment only. Each group carries `chapter` `{ number, label }` (`01` Services, then the milestone chapters `04` to `07`) or null, and To open's `services` group carries `parts[]` `{ key, label, kind, total, estimated, lines[] }`: one per treatment that brings a machine of its own (`kind: 'treatment'`, key the offering id), then one per service for what its treatments share (`kind: 'service'`, key `service:<id>`), each added up by the engine.
| `roadmap` | `engine/parts/roadmap.js` | `roadmap`, `tiles`, `recommended`, `completedSteps`, `feasibility` | `plan.ext.roadmap` | ledger |
| `facts` | `engine/parts/facts.js` | `taskFacts` | `plan.ext.facts`: what she told a task, as named answers (Build 281) | ledger, roadmap |
| `profits` | `engine/parts/profits.js` | `money.board` | nothing | ledger, visit, roadmap |
| `desk` | `engine/parts/desk.js` | `desk`, `pace` | nothing | roadmap |
| `safety` | `engine/parts/safety.js` | `safety` | `plan.ext.safety` | roadmap |
| `foundation` | `engine/parts/foundation.js` | `foundation` | `plan.ext.foundation` | roadmap |
| `candles` | `engine/parts/candles.js` | `candles`, `candleFocus`, `homeJourney`, `practiceOpening` | `openedOn`, the day she opened (Build 136) | visit, roadmap, desk |
| `blueprint` | `engine/parts/blueprint.js` | `blueprint` | nothing | visit, roadmap, foundation, candles |
| `calendar` | `engine/parts/calendar.js` | `calendar` | nothing | roadmap |
| `search` | `engine/parts/search.js` | `search` | nothing | roadmap, profits, safety, desk | Its revenue and hours use all positive-weight treatments in the requested mix, including those awaiting supplies. At positive volume such a mix returns `state: "incomplete"` with known revenue and hours and null supplies, contribution and profit. A treatment with zero booked weight does not make the mix incomplete. At zero volume, revenue, hours and supply spend are zero and the projected result is the negative of known monthly bills.
| `room` | `engine/parts/room.js` | `room` | nothing | ledger, roadmap |
| `today` | `engine/parts/today.js` | `today` | nothing | roadmap, desk, room, safety, candles, calendar |
| `brand` | `engine/parts/brand.js` | `brand` | `plan.ext.brand`: her colour codes (Build 140) | none |
| `sheet` | `engine/parts/sheet.js` | `sheet` | nothing (Builds 144 and 145) | roadmap, ledger, room |
| `supplies` | `engine/parts/supplies.js` | `supplyList` | `plan.ext.supplies`: the ids of the everyday suggestions she ticked and the ones she set aside (Build 240) | inventory |
| `program` | `engine/parts/program.js` | `program` | `plan.ext.program`: her place in the 90-day program (Build 304). Her taps, days and marks are part of her online copy; what she typed stays on her device | none |

### 3.1 `ledger`: her money in two pipes

**Reads:** `g.money.setup` (what she pays once to open), `g.money.monthly` (what she pays every month), `g.money.expenses[id]` (any line of either, by id).

| Field | Meaning |
| --- | --- |
| `setup.total`, `known`, `allowances` | `total` is what she is planning for: `known` (paid, quoted, listed) plus `allowances` (her own estimates) |
| `setup.paid`, `remaining` | Receipts only, and what is still to fund |
| `setup.unknown` | How many lines have no number. While it is above zero the total is "at least" |
| `setup.refundable` | How much of the total is a deposit that may come back. Cash she needs, not money spent |
| `setup.credited` | How many lines cost her nothing (she owns it, or it does not apply) |
| `setup.groups[]` | `{ from, label, lines[], ...the same sums }`. `from` is `milestone`, `services`, `foundation` or `you` |
| `setup.more[]`, `monthly.more[]` | Kinds of cost she has not added yet: `{ id, label, cadence, ring, tasks[], coveredBy[] }`. Offer them; never show them as owed. `coveredBy` names a tool she chose that already does this job |
| `monthly.total`, `known`, `allowances`, `unknown`, `fixed` | The same sums for recurring costs. `fixed` is the total that does not change with her volume |
| `monthly.groups[]` | `{ ring, label, lines[], total, known, allowances, unknown }`. The rings are `space`, `software`, `supplies`, and `other` only when something is in it |
| `monthly.overlaps[]` | Two things doing the same job: `{ kind, job, label, by[], line, message }`, kind `two-tools`, `already-have` or `covered-cost`. For her to decide; nothing is ever removed for her |

**One line** (in a group, and in `expenses`):

| Field | Meaning |
| --- | --- |
| `id` | `need:<id>` something on her opening list · `need:<id>:monthly` its subscription · `cost:<id>` a kind of cost every practice meets · `mine:<n>` one she added |
| `label`, `from`, `cadence` | Its name, where it came from, `once` or `monthly` |
| `amount` | The number, or `null` when there is none |
| `evidence` | How sure the number is: `paid`, `quote`, `listed` (a sourced estimate), `allowance` (her own estimate), `needed`, `owned`, `skipped` |
| `state` | `needed`, `planned`, `ordered`, `part-paid`, `paid`, `active` (a bill that has started), `credited` |
| `paid`, `remaining`, `payments[]` | What she has paid toward it, what is outstanding, and each payment `{ id, amount, on }` |
| `source`, `sourceUrl`, `checkedOn`, `stale` | For a `listed` amount: where it was read and when. Show these with the word "Estimate" |
| `tasks[]`, `services[]` | The roadmap items and services this expense belongs to |
| `refundable`, `job`, `note` | A deposit; the software job it does; a short reason code (`not-chosen`, `quote-expired`, `your-number`, ...) |
| `ring`, `per`, `billed`, `active`, `activeOn` | Monthly lines only. An annual bill has `per: 'year'`, `billed` its yearly amount and `amount` one twelfth |

**Writes**

| Call | What it does |
| --- | --- |
| `G.setCost(plan, K, id, { amount, kind }, asOf)` | Her number for a cost. `kind` is `'quote'` or `'allowance'`. An empty amount takes it away. Also takes `need:<id>:monthly`, for software at a price the library does not have |
| `G.skipCost(plan, K, id, true)` | "This does not apply to me". `false` brings it back |
| `G.payCost(plan, K, id, { id, amount, on, settles })` | A payment. `id` names it, so a retry or a second tap is one payment. `settles: true` means the receipt is the whole bill |
| `G.unpayCost(plan, K, id, paymentId)` | Takes one payment back |
| `G.startCost(plan, K, id, asOf)` | A recurring bill has started. An empty date undoes it |
| `G.addCost(plan, K, { label, cadence, ring, amount, kind }, asOf)` | A cost of her own. Its label is her words and stays on her device |
| `G.removeCost(plan, K, 'mine:1')` | Removes one she added, unless she has paid toward it |
| `G.confirmStepCost(plan, K, expenseId, { stepId, action, amount, asOf })` | The one write behind "Confirm actual setup cost". `action`: `keep` (writes nothing), `quote`, `paid`, `part`, `active`. Named after the step, so ticking, un-ticking and ticking again is one payment |

Something on her opening list (`need:<id>`) is still bought, quoted and paid with `G.setBuy`, as before. The ledger reads that record and never copies an amount.

### 3.2 `visit`: what her finished menu means for her money

**Reads:** `g.money.visit`, `g.money.review`, `G.visitProjection(input, { perWeek })` for the slider, and `G.visitPreview(input, { service, amount, minutes, offering })` for the Add a service sheet.

**What qualifies for Money review (1.8.7).** An eligible treatment on a locked menu with a known per-visit contribution enables explicit review, including a zero or negative contribution. A recorded budget or an eligible opening or monthly cost also qualifies.

**Her review while a finished menu is open (1.8.6).** `g.money.review` is `{ rev, reviewedOn, current, stale, canReview, paused, message }`. Unlocking a menu she had completed pauses the projection (`visit.state` is `editing`) and keeps her review: `rev` names her numbers as they would stand with the menu locked again, so `current` stays true and Money stays lit until a price, a supply cost or a counted treatment really changes. `paused` is true while that menu is open; `canReview` is false then, and `message` is the sentence for the review card ("Finish editing My Menu, then review your numbers."). Locking the menu with the same numbers needs no second review; with changed numbers she reviews once. A menu she is building for the first time is not paused.

| Field | Meaning |
| --- | --- |
| `visit.state` | `ready` · `editing` (menu unlocked) · `none` (no finished menu) · `incomplete` (locked, nothing eligible) |
| `visit.message` | The sentence to show when it is not `ready` |
| `visit.treatments[]` | Eligible treatments: `{ id, name, serviceId, amount, visits, perVisit, minutes, supplies, suppliesFrom, leaves, missing[] }` |
| `visit.excluded[]` | `{ id, name, kind, reason }`, reason `not-in-vision`, `considering`, `later`, `draft`, `missing-product` or `unpriced` |
| `visit.fixedMonthly`, `fixedComplete` | Her monthly fixed costs, and whether every monthly line has a number |
| `visit.range` | `{ low, high }`, each `{ treatmentId, name, leaves, visitsPerMonth, visitsPerWeek }`. Break-even if every visit were the treatment that leaves least, and most. `null` until supplies and fixed costs are known |
| `visit.mix` | `null` until she gives expected sales; then `{ from, sales[], revenue, visits, perVisit, supplies, leaves, breakEvenPerMonth, breakEvenPerWeek, missing[] }` |
| `visit.sharpen[]` | What would narrow the answer, most useful first: `{ kind, ref, label }`, kind `fixed-cost`, `supply-cost`, `no-margin` or `mix` |
| `review` | `{ rev, reviewedOn, current, reviewed, changed, over, acknowledged, stale, settled, canReview, paused, message }`. `rev` names her numbers as they stand. Since Build 284 one review is enough: see the sections "Build 284" and "Build 286" |

**One visit she is still pricing: `G.visitPreview` (1.8.16, Build 105, the founder's Add a service mockups, December 4).** `G.visitPreview(input, { service: 'skin', amount: 95, minutes: 60, offering })` gives `{ state, perVisit, supplies, leaves, perHour }`. `amount` is her price for one visit, typed by her (a price is never suggested); `offering` is given when she edits a saved treatment. `state` is `no-price`, `no-supplies` (no figure of hers and no researched example: no number) or `ready`. `supplies` is `{ amount, from }`, `from` `yours` (her figure for that treatment), `earlier-entry` (the per-visit figure she gave the earlier simulator) or `estimate` (a researched example from `moneyExamples`, with `label`, `note`, `sourceUrl` and `checkedOn`; a screen writes est. and names the source). `leaves` is `perVisit` minus supplies; `perHour` is `leaves` over her minutes, null without minutes. It reads `money.supplyBasis` `{ earlier, own, byService }` (today `byService` has only `skin`). Nothing is saved.

`G.visitProjection(input, { perWeek: 5 })` gives `{ perWeek, perMonth, basis, estimate, low, high, partial, recovery }`. `basis` is `mix` (one `estimate`: `{ toward, fixed, profit, covers, revenue, supplies }`), `range` (`low` and `high`) or `none`. `profit` is before her own pay and taxes: call it estimated operating profit. `recovery` is how long her opening costs take to come back: `{ state, basis, atLeast, refundable, months, excludes[] }`, state `ready`, `incomplete` or `no-surplus`; there is a number of months only when it is `ready`.

**Writes**

| Call | What it does |
| --- | --- |
| `G.setVisitMix(plan, K, { 'off:1': 8, 'off:2': 2 })` | The sales she expects in a month. The whole mix is replaced at once. `{}` goes back to the range |
| `G.setSupplyCost(plan, K, offeringId, dollars)` | What one visit of a treatment uses up. Zero is an answer; empty takes it away |
| `G.reviewMoney(plan, K, g.money.review.rev, asOf, g.money.review.over)` | "I have reviewed my opening numbers". Pass back the `rev` and the dollars over budget she was shown |
| `G.settleReview(input)` | Run on every save: once she is back within her budget, forgets the amount she acknowledged. Returns the same plan when there is nothing to do. It uses `G.forgetReviewOver(plan, K)`; a screen never calls that one itself |

### 3.3 `roadmap`: everything she has to do

**Reads:** `g.roadmap`, `g.tiles`, `g.recommended`, `g.completedSteps`, `g.feasibility`.

| Field | Meaning |
| --- | --- |
| `roadmap.items[]` | Every step, decision and requirement that is also work, as one list. The same objects are in `recommended`, `completedSteps` and `desk.steps` |
| `roadmap.counts` | `{ total, done, open, waiting, credited, optional }` over what she needs |
| `roadmap.complete`, `empty` | Everything she needs is resolved · there are no steps yet. Never both |
| `roadmap.phases[]` | Time groupings across tiles (today: `opening-week`), each with `items[]` and the same counts |
| `roadmap.waiting[]` | Ids of items she is waiting on someone for |
| `tiles[]` | The 2x2 grid: `{ id, label, state, percent, items[], groups[], total, done, open, waiting, credited, optional }`. `state` is `empty`, `open`, `started` or `complete`. `items` are ids in display order (open first, then waiting, then done). `groups` split a tile (Space & Room into Location and Room gear) |
| `recommended[]` | Her open items in recommended order. The first is "Recommended next". An item she is waiting on is not here (it is not something to start): show those from `roadmap.waiting` |
| `completedSteps[]` | The drawer: what is done, most recent first |
| `feasibility` | Her date against the waits she does not control: `{ mode, openingDate, daysLeft, weeksLeft, status, reason, message, waiting[], notStarted, unknownWaits[], earliest, gapDays }` |

**One item**

| Field | Meaning |
| --- | --- |
| `id`, `kind` | `step:...`, `dec:...` or `comp:...`; kind `step`, `decision` or `paperwork` |
| `title`, `how`, `minutes`, `link`, `linkLabel`, `who` | As before |
| `tile`, `tileLabel`, `group`, `phase`, `areaId` | Where it is shown. A phase is a time, not a place: the item still has one tile |
| `required` | `false` for what can wait. Optional items are listed and never hold a tile back |
| `state`, `done` | `open`, `waiting` (she did her part; someone else has it now), `done`, `skipped` (not for her) |
| `completionSource`, `completedOn` | `you`, `foundation` (credited from an answer), `purchase`, `choice`, `record`, `inventory` (her opening list shows it happened), `menu` (her menu already answers it) |
| `answeredBy` | Only with `completionSource: 'menu'`: one line for a screen, such as "On your menu: Face Reality, Christina" |
| `why`, `whyFirst` | What it makes possible · why it stands where it does in the order |
| `waitsOn[]`, `headsUp` | Open items that usually come first, and one sentence saying so. **A warning, never a lock** |
| `wait` | `null`, or `{ kind, party, note, tag, state, startedOn, toldDays, expectedBy, label }`. `kind` is `approval`, `shipping` or `inspection`. `toldDays` exists only when she typed what they told her |
| `quick` | A short step with nothing in its way |
| `rank` | Its place in the recommended order, from 1. `0` when it is not something to start. An open item is never ranked behind work that usually follows it, even when she finished a step in between out of order |
| `week`, `deskOrder`, `carried` | The Monday of the week she put it on, its place there, and whether it came over from an earlier week |
| `due`, `afterOpening`, `overdue` | A date **she** chose, kept as she gave it; whether it falls after her opening day; whether it has passed |
| `suggestedDue` | The engine's suggestion. Never hers, never a deadline, recalculated when her date moves. Empty in planning mode |
| `costRefs[]` | The expenses this item pays for: `{ id, label, cadence, amount, evidence, state }`, by the id Money uses |

**Her date (`feasibility`)**: `mode` is `planning` (no date: no countdown, no pace, no suggested dates) or `dated`. `status` is `reachable`, `tight` or `not-reachable`; `reason` is `waits`, `told` or `past`; `message` is the sentence. `earliest` and `gapDays` exist only when every open wait has the days she was told. The engine never predicts a wait.

**Writes**

| Call | What it does |
| --- | --- |
| `G.pinStep(plan, K, itemId, weekOf)` | Puts one item on a week of her desk. `weekOf` is any day of that week; empty takes it off |
| `G.saveWeek(plan, K, weekOf, [itemIds])` | "Save My Week": the whole week replaced at once, in her order |
| `G.startWait(plan, K, itemId, asOf)` | She did her part and now waits on someone else. An empty date takes it back |
| `G.setWaitDays(plan, K, itemId, days)` | What they told her. The only place a number of days comes from |
| `G.dateStep(plan, K, itemId, date)` | A date she chose. Kept as given, also after her opening day |

Completing an item uses the writes that already exist: `G.setStep` for a step, `G.choose` for a decision, `G.setComply` for a requirement.

### 3.4 `desk`: this week on Today, and the pace pill

**Reads:** `g.desk`, `g.pace`. No writes of its own: her weeks are kept by `G.pinStep` and `G.saveWeek`.

| Field | Meaning |
| --- | --- |
| `desk.state` | `assigned` (show `steps`) · `cleared` (all done: show them ticked, and `suggested`) · `suggested` (nothing assigned: show `suggested` and its `whyFirst`) · `complete` · `empty` |
| `desk.steps[]` | Roadmap items on this week, in her order, with unfinished ones carried over |
| `desk.openCount`, `doneCount`, `size` | Counts, and how many to show on Home |
| `desk.suggested` | The next roadmap item to offer, or `null` |
| `desk.later[]` | Weeks she planned ahead: `{ weekOf, steps[] }` |
| `desk.weekOf`, `weekEnd` | Monday and Sunday of this week |
| `desk.workspaceFirst` | `'services'` until her vision is built: send her there first |
| `pace.status` | `none` (planning mode, or a date that cannot work) · `on-track` · `tight` · `behind` |
| `pace.weeksBehind`, `overdue[]`, `text`, `action` | Whole weeks from the oldest commitment she missed, which items, the pill's words, and the link's words |

### 3.5 `safety`: Service Safety

**Reads:** `g.safety`.

| Field | Meaning |
| --- | --- |
| `safety.banner` | The line that says to confirm with her state board. Always shown |
| `safety.count`, `total`, `open`, `done` | How many of her services have items; and the items, each counted once |
| `safety.services[]` | One card per service she opens with: `{ id, name, art, image, items[], note, total, open, done }`. A card with no items has a `note` and must never read as "nothing needed" |
| `safety.general` | `{ label, items[], total, open, done }`: what every practice needs |
| `safety.services[].habits[]` | (1.8.2) Part one of the screen: `{ id, label, items[] }` for `before`, `during`, `after`, in that order, only where a line is published. A habit is a researched item with a `phase`. `habitNote` is the line for a card with none |
| `safety.services[].checks[]` | (1.8.2) The card's items that are not habits |
| `safety.credentials` | (1.8.2) Part two: `{ label, general, services }`. `general` is the same card as `safety.general`. `services` is `{ label, items[], total, open, done }`: what her services bring, each item once however many services share it |
| `safety.state`, `pick` | (1.8.2) `none` and the line that points to Services until she opens with one, else `ready` and `''`. Never a lock: `general` is given either way |
| `safety.kicker`, `role`, `habitsLabel`, `habitStatus` | (1.8.2) Words for the screen: "For your services", her license in words (`''` when she named none), the part-one heading, and `{ todo, done }` for a habit |

**One item:** `{ id, from, title, note, kind, status, done, skipped, confirm, services[], shared, sharedWith[], taskId, tile, week, source, link, linkLabel, renews, expired, dueSoon }`. `from` is `requirement` or `research`. Since 1.8.2 an item also has `phase` (`''` unless it is a habit) and `serviceNames[]`. `status` is `todo`, `onfile` or `na`. `confirm: true` means it is hers to confirm with her board. `shared` items are one record under several services. `taskId` is the roadmap item when the two are the same thing. `source` is `{ label, url, checkedOn }` for a researched item.

**Writes:** a requirement uses `G.setComply`, as before. A researched item uses `G.checkSafety(plan, K, 'safe:...', true, asOf)`.

### 3.6 `foundation`: the questionnaire as a pill, and edits inside the app

**Reads:** `g.foundation`.

| Field | Meaning |
| --- | --- |
| `foundation.answered`, `total`, `complete` | The pill: "Foundation 7/12" |
| `foundation.fields[]` | `{ id, label, answered, value, from, edit, multi, choices? }`. `from` is `app`, `assessment` or empty. `edit` says which write changes it. `choices` (`[[id, words], ...]`) when the knowledge names the options: show these words, keep no copy |
| `foundation.answers` | Her answers as they stand now. Read her state and her license here, never from the saved questionnaire |
| `foundation.credited[]`, `creditedCount` | Steps done because of an answer. Say "Credited from Foundation", never "you completed" |
| `foundation.owned[]`, `ownedCount` | What she said she already has |
| `foundation.ownedValue` | Always `null`. Show the count, never dollars |

**Writes:** by the field's `edit`. `answer`: `G.setFoundation(plan, K, fieldId, value)`, a value or a list for `multi`; empty takes her change away. `profile`: `G.setPlanningProfile(plan, role, team)`. `services`: her Services tab. `date`: `G.setBlank(plan, K, 'opening_date', date)`. `G.foundationAnswers(answers, plan, K)` gives her current answers without building a guide.

Her saved questionnaire answers are never edited: the app uses them to tell her plan from someone else's.

Since Build 175 (Candle 00) the list has 14 fields: `strategy` (How you want to start: lean, strategic, elevated, undecided) and `priority` (What matters most: startup, monthly, balanced, tech, premium, undecided) were added, both `edit: 'answer'`, both with `choices`. "Help me decide" (`undecided`) is not counted as answered. Contract: `docs/contracts/candle-00.md`.

### 3.6a `direction`: her treatments in the order her strategy gives them (Build 175)

**Reads:** `g.direction` (`engine/parts/direction.js`). Nothing is hidden or blocked, nothing is saved, no product is recommended.

| Field | Meaning |
| --- | --- |
| `direction.strategy`, `priority` | Her two Candle 00 answers, or `''` |
| `direction.capital`, `left`, `knownOnly` | What she can put into opening (Money's number) and what is left after the costs already in her plan (`money.left`); `knownOnly` while other costs are unknown |
| `direction.lead` | `{ reason, text }`: Ember's opening direction for the Foundation reveal and Today |
| `direction.treatments[]` | Every treatment in order: `{ id, name, service, kind, need, from, monthly, fit, over, rank, reason, text, say }`. `kind` hands-on, device or stock. `from` the lowest price on our list for its machine. `fit` hands-on, in-plan, fits, stretches, confirm or no-budget. `text` is Ember's line; show it where `say` is true (each reason once) |
| `direction.order`, `services` | The treatment ids in order, and the service ids in the order their first treatment appears |

**Writes:** none of its own. Her answers: `G.setFoundation(plan, K, 'strategy' | 'priority', id)`. What she can invest: `G.setCapital(plan, amount)`. The words and the order per strategy are in `connect.direction` (guide.json).

### 3.7 `candles`: the four workspace candles

**The candle she is on (1.8.4):** each candle also has `current` (true on the first that is not lit) and `status` ("Complete", "Started", "Not started"). `g.candleFocus` is `{ lit, total, candle, state, action, kicker, title, text, cta, hint, tap }`: the count for the staircase line, the id of the candle she is on (`''` when all four are lit), and the words for Today's next card. `action` is `start`, `complete`, `review`, `changed` or `continue`. `hint` is "Start here" or "Continue" for the marker over her candle; `tap` is the line under the staircase. Nothing here is a lock: a candle that opens again becomes the one she is on again.

**Reads:** `g.candles`: `[{ id, n, label, state, note, action }]`, ids `services`, `menu`, `money`, `milestone`. `state` is `unlit`, `ember` or `lit`. `note` says why in one word (`started`, `editing`, `changed`, `reviewed`, `complete`, `empty`); `action` names the next thing to do there (`start`, `complete`, `review`, `continue`).

Money lights only on `G.reviewMoney`. Until Build 284 it went back to ember (`note: 'changed'`) when her numbers changed; since Build 284 it stays lit, with `note` `updated` or `over` (section "Build 284"). Milestone starts on her own action, never on a Foundation credit.

**Services follows her vision as it stands (1.8.50, Build 227).** Lit means she saved her vision and `vision.buildProgress.ready` is still true: every service in it has a real choice. A saved vision she emptied, or added an empty service to, is an ember again (`action: 'complete'`), it is `homeJourney.suggested`, and it lights by itself when each service has a pick. Nothing is saved twice.

### 3.8 `blueprint`: the Launch Blueprint

**Reads:** `g.blueprint`: `{ ready, missing[], title, asOf, asOfLabel, rev, disclaimer, sections[], openCount }`. Five sections, ids `studio`, `vision`, `menu`, `money`, `roadmap`, each `{ id, title, lines[], open[] }`. A line is `{ label, value, amount? }`; `open` names what she has not given yet. `G.blueprintText(input)` is the same plan as plain text.

The card, the preview, the PDF and an email all read this one model, so they cannot disagree. It is her plan and says so in `disclaimer`. Never "lender-ready".

### 3.9 `calendar`: her commitments as events

**Reads:** `g.calendar`: `{ events[], count }`, each event `{ uid, ref, kind, date, end, title, note }`, kind `task`, `week`, `wait`, `renewal`, `opening`, `delivery` (a purchase she ordered, on its expected date, until it is received; Build 120) or `callback` (one per follow-up: task and party, uid `<task id>.<target>-callback`, or `<task id>-callback` for a follow-up kept before parties existed). `G.calendarFile(input)` is an `.ics` file of what is still ahead.

Only what she committed to and facts with a date. A suggestion is never an event. One event per task for good: moving a date moves the same event. The file is a snapshot she adds herself: a screen may say "Calendar file saved", and may say "In Google Calendar" only after Google confirms an event, which is not built.

### 3.10 `room`: what to ask in each Space & Room task

**Reads:** `g.room`: `{ tasks: { <step id>: task } }`, one task for each of the six Space & Room steps (`step:space-needs`, `step:space-tour`, `step:space-included`, `step:space-landlord`, `step:space-zoning`, `step:space-review`). A task is `{ heading, picks[], questions[], next, related[], note, noteLabel }`. `G.roomTaskGuide(guide, stepId)` returns that task, or null for any other step (1.8.22, Build 115; first built in the core by ChatGPT in PR 75, 1.8.21).

It saves nothing and reads only the guide. `picks` are her opening treatments (her menu offerings, else the treatments she picked, else the service); a service or treatment marked Considering or For later is left out, and her saved notes stay. The questions follow her menu: a service that uses towels and linens (facials, peels, microneedling, body) asks once about the washer and dryer ("Can I use the washer and dryer for client towels? Is laundry included, billed per load, or billed monthly?"); a hydro facial on her menu asks about a sink and water, and only about water when her picked space already has a sink. A topic is asked in the earliest task that answers it: once `step:space-included` is done or carries her note, the landlord follow-up asks what still needs written confirmation instead of what the rent includes, and the lease review asks whether the lease records it (laundry and water included). The laundry question also stops once Money has her answer for `cost:laundry` (a quote, a payment, or not for her); a sourced estimate or her own allowance does not stop it. The tour lists, for each space she is comparing, the checks it does not meet yet and its monthly total when it has no rent. `related` carries her earlier notes forward (rent answer into the landlord follow-up and lease review). `next` is the first question, or empty.

**Built in Build 116 (plan format 9, staging only until the founder approves the saved-data change):** each suite keeps its laundry answer (`included`, `monthly`, `load`, `offsite`), its quoted rate, her expected loads a month, who covers the sink and the day she saved its terms. See section 3.11.

**Built in Sprint 2 (engine 1.8.24, plan format 10, staging only):** "Ask what the rent includes" keeps an answer and a status per question and suite. Laundry may also be `confirm`, who covers the sink may be `confirm`, and a suite keeps `utilities` (`included`, `extra` with `utilitiesRate`, `confirm`) and `license` (`covered`, `own`, `confirm`). A follow-up and a reply can name one question: key `<task>#<question>@<suite>`, reply `question`.

**Built in Build 123 (engine 1.8.27, plan format 11, staging only until the founder approves the saved-data change): the suite record and the treatment room.**

- **Saved per suite (format 11):** `address` and `contact` (her words: they stay on her device and are dropped from the shareable copy, like the suite name and note), `provides[]` (ids of room needs the suite comes with: only `group: 'room'` needs are kept), `sinkAt` (`room`, `shared`, `none`, `confirm`) and `sinkAccess` (`confirmed`, `confirm`). A plan without any of these stays at format 10 or lower.
- **`g.room.suites[]`**, one record per suite she is weighing, and `G.suiteRecord(guide, suiteId)` for one: `{ id, label, state, passedOn, termsOn, address, directions, contact, costs[], sink, provides[], questions[], answered, followUps[], history[], verify[] }`. `state` is `chosen`, `passed` or `comparing`. `directions` is a maps link built from her address (empty without one); nothing is sent anywhere until she taps it. `costs[]` is rent, deposit, utilities and laundry as `{ id, label, text, known, to, cost }` (`to` is `monthly` or `setup`, `cost` the Money line it feeds). `sink` is `{ at, atLabel, access, accessLabel, pays, paysLabel }`. `provides[]` is every room item as `{ id, title, art, on, mine }` (`on`: the suite comes with it; `mine`: she owns or ordered one). `questions[]` are the rent questions that apply to her menu with their answer and status; `followUps[]` are open callbacks for this suite; `history[]` is every dated answer, reply and saved term for this suite, newest first, never rewritten; `verify[]` lists in plain words what is still unconfirmed.
- **`g.room.equipment`**: `{ suite, own[], provided[], need[] }`, the treatment room in three groups. An item is `{ id, title, art, status, date, name, amount }`. `own` is what she said she has, marked owned or received; `provided` is what the chosen suite comes with; `need` is the rest (`ordered`, `quoted`, `choosing`, `open`).
- **Provided by the suite is read, never written.** A room need on the chosen suite's `provides[]` reads `state: 'owned'` with `providedBy: { id, label }` on `g.shop.needs[]`; its Money line is `amount 0`, `evidence 'owned'`, `note 'provided-by-suite'`, `fromSpace`; `ownedFrom` on Money's board is `'suite'`. Nothing is saved on the purchase, so switching suites returns the item to her list with any quote she had. What she owns, ordered or received always stands over the suite: an order on an item the suite also provides stays and raises the conflict `suite-provides`.
- **A sink she pays to install** (`sinkCost: 'founder'` on the chosen suite) puts `cost:buildout` in To open as an amount to add (`note 'sink-install-needed'`), never zero, until her own quote replaces it.
- **Writes:** `G.saveSuiteRecord(plan, K, suiteId, values, on)` saves `{ name, address, contact, provides[], sinkAt, sinkAccess, sinkCost }`: only what is given and changed. A change to what the room provides or to the sink is dated in the suite's history. `G.chooseSuite(plan, K, suiteId, on)` is "Choose this suite": it marks the suite chosen, marks any other chosen suite passed (its terms and history stay), and dates the choice with the terms as they stood ("Chose Suite B for opening · $1,300 a month · $500 deposit · Utilities extra · Provides: Treatment bed"). Money and Inventory follow on the next read. Choosing the same suite again writes nothing new.
- **`G.spacePickPreview(input, suiteId)`** also covers `cost:utilities` and `cost:laundry`, gives each row a `cadence`, and adds `list: { provided[], back[], kept[] }`: room items the suite would take off her list, items that return to it when she leaves the suite that provided them, and items she already has or ordered that stay hers.

### 3.12 `today`: the cards on Today (Build 120), its three rows, its calendar strip and the Candle Journey (Build 121)

**Reads:** `g.today`: `{ queue, choices, deliveries, size, shortcuts, dated, flexible }`. `queue` is every card Ember would show, in order: a timing risk, follow-ups due (one per party and question), purchases she ordered whose expected date has come, this week's work, then Ember's recommended order (only work that waits on nothing). `choices` is what the swap sheet offers: what is due, the rent task once per suite she is comparing, then every ready milestone. `deliveries` is `{ expected, ordered, received }` (need ids) and, from Build 123, `coming`: every purchase she ordered as a card, soonest first and undated last, with `status` `ordered`, `expected`, `expected-today` or `expected-late`. A card is `{ ref, kind, id, key, target, targetLabel, who, title, chapter, chapterLabel, status, date, need, service, art }` (`who` is the contact name of the suite she asked, when it has one); `ref` is `risk:<id>`, `callback:<follow-up key>`, `delivery:<need id>`, `task:<id>` or `task:<id>@<suite id>`; `status` is `timing`, `follow-up`, `overdue`, `expected-today`, `expected-late`, `this-week`, `waiting` or `recommended`.

**Functions:** `G.todayCards(guide, saved)` returns `{ cards, next, saved }`: the cards Today shows, `g.today.size` of them (one since Build 142; it was three), each with `slot` and `pick`, the next card Ember would show, and her preference cleaned of anything that no longer resolves. `saved` is `{ on, picks: [ref], aside: [ref] }` (one pick per card, so one since Build 142; a longer list kept by an older build is read for its first entry only), kept on her device by the screen (`today:cards`), never in her plan: a pick holds its slot until she finishes it or swaps it; `aside` keeps a card she swapped away off Today until the next day. `G.todayCard(guide, ref)` finds one card.

**The three rows (Build 121).** `g.today.shortcuts` is `{ inventory, suppliers, safety }`, each with the facts for its one line and `text`, the line itself (`''` when the screen should use its own default). `inventory`: `{ ordered, due, received, room, text }`; `room` is `{ own, provided, need }` (counts from `g.room.equipment`), and when nothing is on its way but something is in place `text` reads "Treatment room · 2 in place, 4 to get" (with nothing in place it stays `''`). `suppliers`: `{ brands[], task, taskTitle, text }`; a brand is `{ need, name, line, product, link, checkedOn, status, eta }`, `link` is the supplier's own page the record was read on, and `task` is the Vendors & Backbar milestone that is open now. `safety`: `{ state, total, done, services[], text }` with `state` `none` (no service yet), `draft` (her menu is not locked) or `locked`.

**The calendar strip (Build 121, the founder's addendum of December 7).** `g.today.dated` is every card with a date of its own (every open follow-up, every order with an expected date, every step with a due date, and calendar events such as opening day as kind `event`), whether or not Today is showing it. `g.today.flexible` is the steps on this week with no date. `G.todayAgenda(guide, from, to)` returns `{ from, to, days[], flexible[], count }`: one `{ date, today, items[] }` per day, what is late sitting on today, and `flexible` only when the range holds today. A row is a card, so it opens what the card opens: a follow-up logs its reply, an order is marked received, a step opens. Swapping a card off Today never takes it off its day.

**Ember's sentence (Build 121).** `G.todayEmber(guide, card)` returns `{ text, date }`: one sentence about the card she is looking at. `text` may hold `{date}`, which the screen writes out from `date`.

**The Candle Journey (Build 121).** `G.journeyChapter(guide, id)` is what a candle shows when she taps it: `{ id, n, label, title, state, kind, done, total, decisions[], open[], next }`. `kind` is `plan` (01 to 03) or `launch` (04 to 07). `decisions` is what she saved in that chapter, newest first (`{ on, label, text, id }`: steps she finished, choices she made, replies and terms she logged, the suite she chose). `open` is what is unresolved and touches her opening (`{ kind, id, key, label, text, date }`, kind `timing`, `callback`, `waiting`, `overdue` or `todo`; `text` may hold `{date}`). `next` is the milestone to open next (`{ id, title }`). It reads the same records My Milestone and My Decision Log read.

**Chapters 06 and 07 (Build 121).** The guide now lists the launch tiles as `business` (04), `space` (05), `vendors` (06, "Vendors & Backbar") and `digital` (07, "Booking & Opening"). The tile ids are the identity and did not change, so every saved answer, follow-up, Money link and step keeps its place; only the number, the words and the order moved. `g.tiles`, `g.homeJourney.chapters`, search badges (`M6`, `M7`) and Money's milestone groups all follow the guide's order.

It saves nothing. Swapping changes only which card she sees: the task, its follow-ups, the purchase and its expected date (now a `delivery` calendar event, uid `buy-<need>-delivery`), Money and readiness are untouched. Marking a delivery received is the existing purchase write (`G.setBuy` with `status: 'received'`), which takes it off Today and off the calendar.

## 4. Screen by screen: what to read and what to call

| Screen (picture) | Read | Write |
| --- | --- | --- |
| Today: Foundation pill (01) | `foundation.answered`, `total`, `fields` | By each field's `edit` |
| Today: four candles (01, 12) | `candles` | none |
| Today: weekly card (03, 05) | `desk`, and each step's `title`, `how`, `wait`, `headsUp`, `whyFirst`, `quick` | `G.setStep` / `G.choose` / `G.setComply` to complete; `G.pinStep`, `G.saveWeek`; `G.startWait` |
| Today: countdown and pace | `feasibility` (`mode`, `weeksLeft`, `status`, `message`), `pace` | `G.setBlank(plan, K, 'opening_date', date)`; empty for planning mode |
| My Milestone: grid (07 to 10) | `tiles`, `roadmap.items` by id, `roadmap.phases`, `recommended[0]`, `completedSteps` | The same as the weekly card, plus `G.dateStep`, `G.setWaitDays` |
| Service Safety (11) | `safety` | `G.setComply`, `G.checkSafety` |
| Money: Day-1 (13) | `money.setup`, `money.capital` | `G.setCost`, `G.payCost`, `G.skipCost`, `G.addCost`, `G.setCapital` |
| Money: monthly ring (14) | `money.monthly`, `monthly.overlaps` | `G.setCost`, `G.startCost`, `G.addCost` |
| Money: visits slider (14) | `money.visit`, `G.visitProjection` | `G.setVisitMix`, `G.setSupplyCost` |
| Money: review | `money.review`, candle `money` | `G.reviewMoney` |
| Confirm a step's cost (15) | the step's `costRefs`, `money.expenses[id]` | `G.confirmStepCost` |
| Launch Blueprint (06, 16) | `blueprint`, `G.blueprintText` | none |
| Calendar | `calendar`, `G.calendarFile` | none |

A page that shows all of this for sample plans, with every write wired, is at `/engine-preview.html` on test. It is a test bench, not a design, and it saves nothing: eight sample plans, plus a copy of the plan on the device when there is one. Change "Today is" and "Opening day" at the top to see her date go from reachable to tight to not reachable. Its last section prints any field as the engine gives it, which is the quickest way to see the exact shape a screen will read.

The sample plans, each made with the engine's own writes:

| Sample | What it is for |
| --- | --- |
| New plan, with a date | The start: a workable date, nothing done |
| New plan, no date | Planning mode: no countdown, no suggested dates |
| New plan, date too close | Six weeks out with no wait started: `feasibility.status` is `not-reachable`. `pace` stays `none`: her date and her week are two different readings |
| Finished menu | Services and My Menu complete, Money empty |
| Menu, costs and a visit mix | Money with amounts, one payment, a break-even and a Blueprint that is ready |
| Nurse: injectables and microneedling | A different questionnaire: two Service Safety cards with items, an item shared by both, sharps disposal in Money, waste pickup on the roadmap |
| Head start: business, bed and booking | Foundation credits (`foundation.credited`), and no dollar value on what she owns |
| In motion: desk, steps done, a wait | An assigned desk, four kinds of calendar event, "Waiting on ...", the completed drawer, paid beside still to fund |

A sample that needs a different founder names only the answers that differ (`answers` on the sample); a new sample is one entry in `SAMPLES` in `public/engine-preview.js` and one line in `tests/engine-preview.test.mjs`.

## 5. Writing a new part

A part is one file. Copy this, fill it in, add one line to `engine/parts/index.js`, run `npm run parts:compile`.

```js
/* Part: example. One sentence on what it is for.
   WHAT IT GIVES / WHAT IT SAVES / To extend: ... */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';
  G.extend({
    id: 'example',                 // lower-case; also the name of her slice, plan.ext.example
    needs: ['roadmap'],            // parts that must be installed first
    gives: ['example'],            // the fields it adds to the guide. Two parts can never give the same field
    clean(raw, t) { return null; },                 // her slice, checked on the way in. Return null to keep nothing
    share(slice, t) { return slice; },              // what may leave her device. Strip her own words here
    validate(knowledge, check, t) {},               // push to check.errors when the knowledge is wrong
    answers(answers, slice, knowledge, t) {},       // rare: return her answers as they stand now
    read(c, guide, t) { guide.example = {}; },      // add the fields. Never change a field another part gave
    commands: { setExample(ctx, value) { ctx.slice.value = value; } },   // becomes G.setExample(plan, K, value)
    questions: { exampleText(guide, options, t) { return ''; } },        // becomes G.exampleText(input, options)
    functions: {}                                                         // added to G as they are
  });
});
```

What the engine does for a part, so the part does not have to:

- **Writes are safe.** A command gets `{ plan, slice, knowledge, tools }`, changes its slice, and the engine cleans the slice with `clean` before the plan is returned. An empty slice leaves the plan. A plan saved by a newer version comes back untouched.
- **Old plans are untouched.** A plan with no slices reads exactly as before and keeps its format level. A plan holding a slice is level 8. A plan holding a slice for a part this engine does not have is treated as newer and is not changed.
- **Failures are contained.** A part that throws is left out and named in `guide.parts.errors`.
- **Tools.** `t` (also `G.tools`) has `arr`, `obj`, `own`, `safeKey`, `isDate`, `addDays`, `daysBetween`, `weekday`, `monday`, `longDate`, `amount`, `cents`, `minutes`, `words`, `evaluate`, `freshDays`. A part never reads a clock and never keeps a helper of its own that is already here.
- **`c`** is what the engine worked out on the way: `input`, `k` (knowledge), `asOf`, `progress` (her plan), `answers`, `facts`, `ext` (every part's slice), and the engine's own pieces.

The rules a part keeps:

1. **One job.** If it needs a second paragraph to describe, it is two parts.
2. **Nothing invented.** No default amounts, no predicted days, no guessed values. Unknown is `null`.
3. **Words and numbers that could change are knowledge**, in `knowledge/guide/guide.json` under `connect.<part>`, checked by the part's `validate`.
4. **Her own words stay on her device.** If the slice holds any, `share` strips them.
5. **No claims.** Never compliant, approved, certified or cleared. No em dashes in anything she reads.
6. **A test file** `tests/connected-<part>.test.mjs`, using `tests/fixtures/connected-lib.mjs`, and a section on this page.

## 6. Where things are

| What | Where |
| --- | --- |
| The parts | `engine/parts/*.js`; the list and order in `engine/parts/index.js` |
| The file a page and the server load | `public/launch-guide-parts.js`, generated. Never edit: `npm run parts:compile`; `npm run parts:check` fails when it is stale |
| Settings and words | `knowledge/guide/guide.json`: `costs`, `safety`, `connect.*`, and on each step `why`, `after`, `wait`, `tile`, `group`, `phase` |
| Tests | `tests/engine-parts.test.mjs` (the mechanism), `tests/connected-ledger.test.mjs`, `connected-visit`, `connected-roadmap`, `connected-today` (safety, foundation, candles, blueprint, calendar), `tests/engine-preview.test.mjs` (the test bench: every field read, every write pressed) |
| The synthetic founder used by every test | `tests/fixtures/connected-lib.mjs` |
| The test bench | `public/engine-preview.html` and `public/engine-preview.js`, at `/engine-preview.html` |

## 7. What is not built

- **No screens.** Today, My Milestone, Service Safety, the Money redesign and the Blueprint preview are ChatGPT's to build on these fields.
- **No sourced cost estimates and no researched Safety items yet.** Both lists are empty and both are checked: an estimate needs an amount, a source and a date; a Safety item needs the page it was read on and the day. Research is ChatGPT's; publishing is Claude's.
- **No live Google Calendar.** The calendar file only.
- **No Blueprint PDF or email.** The model and the plain text are here; the PDF layout and the send are not.
- **No paid help.** Deferred by the founder.
- **The earlier journey still has its two area locks**, for the screens that still use it. The roadmap here never locks.

The ledger supplies `money.verified` for evidence-only setup and monthly lines and their receipt history. Its visit projection uses the same eligibility, margin and rounding rules with verified overhead. Calendar confirmation is saved in `plan.ext.calendar`. G.confirmCalendar(plan, knowledge, itemId, start, end) records the dates the founder confirmed in her calendar. G.calendarFile(input, {uid}) exports one event. Rescheduling makes the old confirmation stale.

Today reads `homeJourney` from the candles part. It exposes seven chapters, the number lit, the first unfinished chapter, planning completion and upstream review IDs. Each launch chapter groups the applicable roadmap rows for its tile. UI focus and browsing are navigation preferences.

**The rules, settled in 1.8.6.** A launch chapter is `lit` when its tile is complete and an `ember` when she has work scheduled in it for any week on her calendar, a step carried over, a wait started or a step she finished; steps credited from Foundation light nothing. `begun` is true only for a started wait or a finished step, so scheduling alone never moves `suggested`. `review` lists what she finished and opened again: `services` while her vision is being edited, `menu` while a finished menu is unlocked (the unlock flag, or `money.review.paused`). A first menu is never a review. While a finished menu is open, Money keeps its light, so unlocking alone takes one candle out, not two. The proof is `tests/home-journey.test.mjs`.

The four roadmap tile records supply the displayed chapter number and short label for Today and the Vision ceremony.

`G.calendarProfits(guide, {month, workdays, rates, edits})` (1.8.20, Build 111) projects one scenario onto a YYYY-MM calendar. Workdays use UTC weekday indices (Sunday is 0). An offering rate contains an integer count and a day, week or month period. The result includes exact working dates counted, projected whole visits per treatment, average day and week counts, sales, supplies, fixed bills and profit before taxes and owner pay. Missing costs remain explicit. Period selection only changes presentation. The existing Profits sandbox supplies starting counts and unit economics. Since 1.8.53 (Build 247) it also gives break-even and recovery from the same visits; see "Build 247" below.

### 3.11 Follow-ups, replies and suite terms (Build 116)

One follow-up is one answer she is owed by one party. Its key is the task id, or `<task id>@<target>` when the task has more than one party: `step:space-landlord@s1` and `step:space-landlord@s2` are Suite A's and Suite B's callbacks and never touch each other. A target is a suite (`s1`), an insurer or broker (`ins:cmf`), a skincare brand she picked (`brand:circadia`) or a device on her menu (`need:hydro`). The roadmap part saves them in `plan.ext.roadmap` (`callbacks`, `replyLog`).

| Field | Meaning |
| --- | --- |
| `item.canFollowUp` | Someone else owes her an answer on this task: a wait in knowledge, or a Space & Room, supplier-terms or device-terms task |
| `item.targets[]` | Who she can ask, `{ id, label, picked? }`: her suites; the insurers and brokers for her role and that cover; the skincare brands she picked; the devices on her menu she does not own |
| `item.credited[]` | What she already has, so it is not asked about |
| `item.followUps[]` | `{ key, target, targetLabel, date, subject, overdue }`, soonest first. `item.followUp` is the first. Any follow-up makes the item `waiting` |
| `roadmap.callbacks[]` | Every open follow-up, one row per party, soonest first, with `id`, `title`, `tile`, `tileLabel`, `due`, `week`. Today shows the first one that is due or overdue |
| `room.tasks['step:space-included'].suites[]` | Sprint 2. Each suite she is weighing with the rent questions that apply to her menu (`rent`, `utilities`, `laundry` for linens, `sink` for a hydro machine, `license` for a room in someone else's clinic): `{ id, key, label, text, subject, choices, choice, answer, state, followUp }`, `state` answered, waiting, confirm or open. `key` is `<task>#<question>@<suite>`, the key its follow-up uses |
| `roadmap.replyLog[]` | What she heard back, newest first: `{ id, target, question, targetLabel, on, answer, kind, title }`. `kind` is `reply` or `terms`. Never rewritten: a correction is a newer entry |

| Write | What it does |
| --- | --- |
| `G.scheduleCallback(plan, K, taskId, date, subject, target, service, question)` | Sets or moves the follow-up for that task and party. Another target is another follow-up. It does not put the task on a week and does not complete it |
| `G.clearCallback(plan, K, taskId, target)` | Takes one follow-up off without a reply. The others stay |
| `G.nudgeCallback(plan, K, key, on, nextDate)` | She tried and heard nothing: counts the try once that day and moves that follow-up to the next date. Other parties are untouched |
| `G.deferOpeningService(plan, K, catalogId, on)` | Moves a service or treatment to For later and closes the follow-ups that were only about it |
| `G.logCallbackReply(plan, K, taskId, on, answer, target, question)` | Keeps what the person said and closes that one follow-up. The task stays open until she ticks it. A second tap with the same words is one reply |
| `G.setSupplierAccount(plan, K, target, state, on, name)` | Her account with one supplier, from My Suite › Suppliers: `state` 'yes', 'pending' (a check-back a week later), 'no', or '' (Undo). Saved as the answer to question `account` of `step:sup-apply` for that supplier (Build 178) |
| `G.answerSuiteQuestions(plan, K, taskId, suiteId, answers, on)` | Sprint 2. Answers to the questions of "Ask what the rent includes" for one suite: `{ rent: { rent, deposit }, utilities: { choice, rate }, laundry: { choice, unit, rate, loads }, sink: { choice }, license: { choice } }`, any with `followUp: date` when the choice is `confirm`. Questions she did not answer stay as they were. Each answer is dated in her log once (as the reply that closed its follow-up when there was one). Never completes the task |
| `G.recordSuiteTerms(plan, K, suiteId, values, on, summary, question)` | Saves a suite's terms (`G.setSpace`) and a dated `terms` entry in her log. Nothing changes if the terms are the same |
| `G.spacePickPreview(input, suiteId)` | What choosing that suite would change in Money, before she chooses: `{ space, rows[{ id, label, before, after, conflict }], monthlyBefore, monthlyAfter, changes }`. Saves nothing |
| `G.decisionLogPages(guide)` | My Decision Log, in this order: current terms, still waiting to hear, decisions and replies by date (newest first, changes of mind included), task notes. Build 170: dates read December 6, 2026 |
| `G.logText(entry)` | Build 170. One line of her log from a `replyLog` entry: `Terms: ...`, `Reply: ...`, or `Asked, waiting to hear back: ...` for a question she marked Need to confirm (it was read as a reply). What is saved does not change |
| `G.menuPayback(guide, { perWeek })` | ChatGPT, Build 116: how long the opening cost takes to come back at 3, 5 or 8 visits a week, from the Profits split and the Money ledger. A preview; nothing is saved. Build 170: `contribution` is divided by the exact visits a month (it read $99.98 beside Profits' $100), and `estimated` says a supply cost in it is a sourced estimate, so the screen shows "est." |

**Money from a suite (ledger).** Only the suite she chose for opening reaches Money; a suite she is comparing changes nothing. Rent and laundry from that suite carry `fromSpace: { id, label, termsOn, rate?, loads? }`. Laundry: included is $0 quoted; a monthly fee is quoted; per load with her loads a month is rate × loads (her estimate, counted, with "est."); per load without loads, a monthly fee without a rate, and no laundry on site are unknown (`amount: null`, notes `loads-needed`, `laundry-rate-needed`, `offsite-laundry`), never zero. Her own quote, payment or "not for me" wins and is kept; when it differs from the suite the line carries `conflict: { space, spaceAmount, spaceNote, yours, yourEvidence, paid }` and the Money row says "Yours is kept. Suite B says $40". Money rows (profits) carry `fromSpace` (the suite id) and `conflict` (true or false), and their note names the suite.

**Private.** `share` sends follow-up dates and keys only (a key holds ids, never a suite's name). Subjects, replies, terms summaries, suite names and notes stay on her device. My Decision Log is made on her device; its PDF is saved there; the emailed blueprint never includes it.

G.milestoneTaskGuide(guide, id) returns the questions and applicable opening-menu picks for a step, decision or compliance record, using its stable ID. The six Space & Room steps retain their saved context.

G.lockedTaskContext(guide) reads confirmed opening-menu and Vision picks. G.taskConfirmation(guide, id) returns saved answers for an explicitly confirmable step. Confirmation writes through the existing step and note APIs.

G.saveSupplierPortal(plan, K, brandId, url) records a supplier’s HTTPS sign-in page in `plan.ext.today`. Shared-plan exports omit these links. Today reads daily checks from `guide.safety.binder` for the sealed menu.

## Milestone question answers

Build 124 uses engine 1.8.28 and plan format 12. G.hasMilestoneQuestions(id) identifies the standard multi-question editor. G.milestoneAnswers(guide, id, target) returns each question's stable key, display text, saved answer, state and dated follow-up. The rent task keeps its suite-specific controls and financial fields.

G.saveMilestoneAnswer(plan, K, id, question, target, values, on) accepts the question label, an answered or confirm state, the founder's text and an optional follow-up date. A reply clears only its own callback. The current answer lives in `plan.ext.roadmap.questionAnswers` independently of the bounded Decision Log. Question records and log text are omitted from shareable plans. Earlier plans and task notes remain readable.

G.milestoneItem(guide, id) also resolves applicable practice records outside the four chapter counts. Those records appear under Find a task and may carry question follow-ups on Today and the calendar.

## Opening inventory

Build 124 uses engine 1.8.28 and plan format 12. The `inventory` part in engine/parts/inventory.js gives `openingInventory` and saves `plan.ext.inventory`. G.reconcileInventory(state) reconciles the eight room essentials and Opening products and devices. G.syncOpeningInventory(input) calls G.syncInventoryRecords(plan,K,state). G.editOpeningItem(plan,K,id,patch,on) changes a physical location, order or price. G.selectInventorySummary(guide) reads the same ledger rows as Money, including missing amounts. The milestone, Today and Blueprint screens use those records.

G.updateOpeningInventory(input,id,patch) applies the location or delivery and its linked purchase once. Receipt actions log the result and close matching callbacks. Migration 0006 projects these records into practice-scoped D1 inventory rows using the existing revision guard.

Build 125 uses `hasItem` for physical possession and `onHand` for the confirmed count in Opening essentials. An older item held without a count keeps a null count until the founder confirms how many. Money reads the financial details for the same items. The printed plan shows price details under Money and physical items under Opening essentials.

Build 126 uses engine 1.8.30 and plan format 12. Nothing new is saved. It joins the two lists of the room into one.

- **Ten gear rows.** Task lighting (`preset:gear_light`, need `light`) and closed storage (`preset:gear_storage`, need `storage`) are on her opening list, so every room need has a row and Money keeps its estimate when the list is first made. An item kept as `delivery:light` or `delivery:storage` before moves onto its row.
- **G.openingPresets()** returns the gear on her list: `[{ id, key, name, need }]`. `need` joins a row to the engine's room need. Four rows have none (towel warmer, facial steamer, speaker, covered trash can): a suite's `provides` holds their `key` (`gear_warmer`, `gear_steamer`, `gear_speaker`, `gear_trash`) beside the need ids it already held.
- **The suite record offers the same list.** `guide.room.suites[].provides` lists the six room needs and then the gear with no need of its own, less any row she took off her list. `guide.room.items` is the same list for a suite she has not saved yet. G.saveSuiteRecord keeps only ids on that list.
- **Provided by her suite.** A row whose need the suite provides, or a row with no need whose key the suite provides, reads `status: 'in_suite'`, `provided: { id, label }` in G.selectInventorySummary(guide), and its Money line is $0 with the note "Provided by <suite>". This is read from the suite she chose and never saved on the item: another suite puts it back on her list. An item she has, ordered or paid for is hers and is not changed. An estimate or a bed type she picked before choosing the suite is kept on the record and steps aside while the suite provides the item. G.spacePickPreview(input, spaceId) names these rows in `list.provided` and `list.back`.
- **One order for her skincare line.** When her plan holds an order for the whole line (`delivery:skincare`), Money has that one row. A product from her vision gets a row of its own only when she gave it a price herself. In G.selectInventorySummary(guide) such a product has `covered: true` and is not counted in `missing`.
- **Service Safety while she edits.** `guide.safety.binder` is `{ locked, editing, rules, checked }`. `locked` is true only for a menu that was never sealed. A sealed menu she reopened has `editing: true` and keeps its rules and today's checks, read from her menu as it stands; sealing reads it again.

Build 128 uses engine 1.8.31 and plan format 12. Nothing new is saved. It closes the seams Build 126 left open.

- **Estimates come from the research library.** No amount for her opening list is written in engine code. A row with no need of its own takes the lowest listed price of its kind in `knowledge/research/vendor-ledger.json` (categories `Towel warmers`, `Facial steamers`, `Covered trash cans`, `Speakers`), and only from a record whose price was read on its own page (`onPage`) within `freshDays`. Its Money row then has `status: 'estimate'` and `source: { label, url, checkedOn, note }`. A row of a kind with no such record (the speaker today) has `amount: null` and `status: 'missing'`: adding a checked record of that kind gives it an estimate with no engine change.
- **Bed types.** A bed type on `preset:gear_bed` (`variant: 'hydraulic'` or `'mechanical'`) takes its estimate from the library example of that type (MMV-028, MMV-029). G.selectInventorySummary(guide) returns `bedTypes: [{ id, amount, source, sourceUrl, checkedOn, note }]` so a screen shows each type's amount from the engine. `note` is a sentence from the library ("This example is listed with a matching stool.") and is also the `source.note` of the bed's Money row. An amount saved on the bed record by an earlier build is ignored.
- **What still has no amount.** G.selectInventorySummary(guide) returns `unpriced: [{ id, name, group }]`: every row with no amount that is not covered by a line order. An optional content creation row (Build 153) is never in it. `missing` is its length. When every entry has `group: 'products'`, what would complete her estimate is her skincare prices.
- **One name.** A row joined to a need is named as the need is titled in `knowledge/guide/guide.json`: Treatment bed, Practitioner stool, Treatment trolley, Task lighting, Closed storage, Linens and covers. The suite record, her opening list and Money read the same name. `tests/opening-estimates.test.mjs` holds the two together.
- **Her menu answers the skincare question.** When a treatment on her menu (`guide.vision.offerings`) uses a skincare product, the roadmap items `dec:skincare` and `step:sup-list` read `done: true`, `completionSource: 'menu'` and `answeredBy`. They leave Today's queue, count in their chapter, and do not light its ember (the candles treat `menu` as they treat `foundation`). G.journeyChapter(guide, 'vendors') lists both with `answeredBy` as their text. It is read from her menu each time and never saved: products in her vision alone do not answer it, taking them off her menu brings both back, and her own answer (G.choose, G.setStep) stands above it. The decision itself stays open in `guide.areas`, so she can still record a line and get the steps that follow from it.

Build 132 uses engine 1.8.32 and plan format 13. One field is new in a saved plan: `spot` on an opening inventory record. "Suite provides" saves nothing new.

- **Suite provides, said on her list.** G.updateOpeningInventory(input, id, { suiteProvides: true }) writes the row into `provides` on the suite she chose for opening (the list G.saveSuiteRecord has kept since Build 123), and `{ suiteProvides: false }` takes it out. Her list, the suite record and Money read that one list, so they agree: the row has `provided: { id, label }`, `status: 'in_suite'` and `place: 'In Suite B'`; G.suiteRecord(guide, suiteId).provides has the row `on: true`; the Money row is `amount: 0` with `note: 'Provided by Suite B'`. Each change is dated in her log with the suite's terms ("Provides: Treatment bed"). A bed type she picked steps aside and returns when she takes the choice back.
- **What a row allows.** G.selectInventorySummary(guide) returns `suite: { id, label } | null` (the suite chosen for opening) and `suiteOption` on every item:

  | `suiteOption` | Meaning | A save with `suiteProvides: true` |
  | --- | --- | --- |
  | `null` | Not room gear: a product, a machine from her vision, an item she added. | Changes nothing. |
  | `{ state: 'off' }` | She can choose Suite provides. An item she only marked as hers is included: the mark is replaced. | The row becomes the suite's. |
  | `{ state: 'on' }` | The suite she chose provides it. | Changes nothing. |
  | `{ state: 'no-suite' }` | She has not chosen a suite for opening. | Changes nothing. Open her suites first. |
  | `{ state: 'yours', why }` | Hers stands. `why` is `paid`, `ordered`, `received` or `answers` (her Foundation answers say she has it). | Changes nothing. |

  The room gear is the ten rows of G.openingPresets(). A refused save returns her plan as it was; the rest of the same patch is still saved.
- **One save for the whole sheet.** With `suiteProvides: true`, the keys `owned`, `whereStatus`, `suiteId` and `eta` in the same patch are set aside once the row is the suite's; `quantity`, `spot` and the others are saved. With `suiteProvides: false`, the rest of the patch is saved after the row is back on her list, so `{ suiteProvides: false, owned: true, whereStatus: 'at_home' }` moves it from the suite to her in one save. `owned: true` on a provided row without `suiteProvides: false` makes it hers and leaves the suite's record as it is (the suite record then shows `on: true, mine: 'owned'`).
- **Where it is, in her words.** `spot` on an inventory record: up to 60 characters, cleaned like every other text she types, `''` clears it. G.updateOpeningInventory(input, id, { spot: 'Backbar cabinet' }) saves it beside `whereStatus` (`at_home` or `in_suite`), which stays the choice it was. The summary item carries `spot` while she has the item or her suite provides it, and `''` otherwise; `place` is unchanged. A save that moves the item out of `at_home` / `in_suite` without giving a `spot` drops it, and so does taking Suite provides back.
- **Her words stay on her device.** G.shareable(plan) removes `spot` from every record, as it removes a suite's address and contact, and `server/practice-store.mjs` has no column for it. A reload reads the plan on her device, so the words are there again.
- **Plan format 13.** A plan is level 13 only once a record holds a `spot`; clearing the last one returns it to 12, and the copy that leaves her device is level 12. An engine at format 12 that meets a level 13 plan changes nothing in it. Staging only until the founder approves it. No database migration.
- **The certification step follows her menu.** When a treatment she opens with uses a catalog product of a line whose `dec:skincare` option has steps (Face Reality: `step:fr-cert`, "Confirm your Face Reality certification"), that step is on her plan once, in `guide.areas` and in the roadmap, whether or not she recorded the line. A tick she gave it earlier stands (G.setStep). `step:sup-apply` comes after it. The line is read from the catalog brand of each product: a product of her own names no line, and one she took out of her collection no longer counts.
- **`opening` on an offering.** `guide.vision.offerings[].opening` is true when the offering's service is one she opens with and its treatment is not set to Considering or For later. Only an opening treatment brings the step above or answers `dec:skincare` and `step:sup-list` (Build 128).
- **The page check says when a page was not read.** `scripts/verify-research.mjs` on a draft printed "ok" for a page the site refused (HTTP 403), because nothing on it was reported missing. It now prints CHECK with "page not read".

Build 135 uses engine 1.8.33 and plan format 13. Nothing new is saved. Three readings are new, all for one purpose: every screen that says what comes next says the same thing (the founder, December 7: "the main page is her guide").

- **The one next step.** `g.homeJourney.next` is `{ chapter, n, label, kind, state, kicker, title, text, cta, step }`. `kind` is `'plan'` while Services, My Menu or Money is not lit (the words are the candle card's own, from `connect.candleFocus.next` in the guide), `'launch'` after that (`step` is the roadmap item to open, `title` its title, `text` why it comes first, `cta` "Open this step"), and `'done'` when all seven are lit (`chapter` is `''`, the words are `connect.candleFocus.journey.done`). The chapter is `homeJourney.suggested`, as before. Open a plan chapter with the action the screen already has for a candle (`homeChapter`); open a launch step with its task sheet.
- **Each chapter says what to do in it now.** Every entry of `g.homeJourney.chapters` has `now`: `{ title, text, cta, step }`, or `null` when the chapter is lit. A launch chapter picks a ready step first (open, waiting on nothing), then one she is waiting on, then one that needs an earlier step. `G.journeyChapter(guide, id).now` is the same object.
- **A chapter's steps in four groups.** `G.journeyChapter(guide, id).steps` is `{ ready, waiting, later, done }` for a launch chapter and `null` for Services, My Menu and Money. A row is `{ id, title, why, minutes, required, after }`; `after` names the step a later one waits for. Every roadmap item of the chapter is in exactly one group. This is what a one-step-at-a-time screen draws: `now` large, the groups behind a fold.
- **Today's three rows.** `g.today.rows` is `{ quiet, note }`. `quiet` is true while nothing is ordered, received, owned, provided or in her suite, no supplier brand is in her plan and her menu is not sealed. The screen then shows `note` in place of the three rows. While her menu is open, `g.today.shortcuts.safety.text` reads "Opens when you seal My Menu".

`tests/one-next-step.test.mjs` proves each of these on the real engine.

Build 136 uses engine 1.8.34 and plan format 14. One field is new in a saved plan: `openedOn`, kept by the candles part (`plan.ext.candles`). A plan is level 14 only once she has marked her practice open, and returns to its earlier level if she takes the day back.

- **Her actual opening day.** `G.markPracticeOpen(plan, knowledge, day)` saves the day she says she opened and returns the new plan. A value that is not a date changes nothing; `''` takes the day back. It never changes `plan.openingDate`, the date she is planning for.
- **Reading it.** `g.practiceOpening` is `{ openedOn, target, ready }`: the saved day (`''` until she marks it), the planned date, and whether every step on her roadmap is resolved. The Finish Line offers "Mark my practice open" while `ready` is true.
- **What leaves her device.** The date only. `tests/practice-opening.test.mjs` proves each line here.

Build 140 uses engine 1.8.35 and plan format 15. One field is new in a saved plan: `colors`, kept by the new `brand` part (`plan.ext.brand`). A plan is level 15 only once she has picked a colour, and returns to its earlier level when she clears them. The founder approved it for the test site on December 7.

- **Her brand colours.** `G.setBrandColors(plan, knowledge, ['#562B40', '#AFB59B'])` replaces her colours and returns the new plan. Each is a six-digit colour code; they are kept in capitals, in her order, without repeats, at most six. An empty list takes them away. Anything that is not a list of colour codes changes nothing.
- **Reading it.** `g.brand` is `{ colors, max, palettes, feel, logo }`. `palettes` are the looks the guide already offers in "How should your practice feel?" as `{ id, label, colors[4], chosen }`, for swatches she can tap. `feel` is the look she picked there, or `''`.
- **Her logo.** `g.brand.logo` is `{ step, choice, label, decided, keeps }`, read from the roadmap decision `dec:logo`. When she uploads her own logo the screen saves the decision with `G.choose(plan, K, 'dec:logo', 'other', day, '', note)`: the step is then done, and her note is the decision's `detail`, which already stays on her device. `keeps` is always `'device'`.
- **The logo file.** It is never in her plan. `public/companion/device-logo.js` keeps it on her device: `MMDeviceLogo.save(file)` resolves to `{ ok, url }` or `{ ok: false, reason, message }`, `MMDeviceLogo.read()` to a URL for an `<img>` or `''`, `MMDeviceLogo.remove()` forgets it, and `MMDeviceLogo.accept` is the value for the file input. PNG, JPG or WebP up to 8 MB, redrawn no larger than 512 px.
- **A later date.** Use what is there: `G.dateStep(plan, K, 'dec:logo', date)` puts her own date on the step.
- **What leaves her device.** Colour codes only. `tests/connected-brand.test.mjs` proves each engine line here, and `tests/browser/device-logo.cjs` proves that the file stays on the device in both browser engines.

## Build 142: Today shows one card

Build 142 uses engine 1.8.36 and plan format 15. Nothing new is saved. The founder, December 7, looking at the three-card deck: "power of one we are still showing 3 things here".

- **One card.** `g.today.size` is 1 (it was 3). `G.todayCards(guide, saved)` gives the one card: her pick if it still resolves, otherwise the first card in `g.today.queue` she has not set aside today. `next` is the card that would follow it.
- **Her pick.** `saved.picks` holds one ref. A three-entry list kept on a device by an earlier build is read for its first entry; the other two are dropped the first time Today is drawn.
- **Set aside.** A card she swaps away goes to `saved.aside` for that day, so Ember does not put it straight back when the pick is finished. It returns the next day. It stays on its calendar day, in View week and in My Milestone the whole time.
- **Everything else is as it was.** `queue`, `choices`, `deliveries`, `shortcuts`, `dated` and `flexible` are unchanged, so the three rows under the card, the week strip and the day sheet read as before.
- **A screen reads `g.today.size`, never a number of its own.** `public/companion/today.js` draws the count, the dots and the slot tabs only when size is more than 1, and `ui.todayLabel(g, slot)` says "In Today" for one card.

## Build 144: one sheet per task

Build 144 uses engine 1.8.37, guide 40 and plan format 15. Nothing new is saved: the `sheet` part has no slice in her plan, and its one write is made of writes the engine already had. The founder approved the picture on December 7 (`docs/mockups/task-sheets/index.html`): every task opens as one sheet, with one focus, one action and one next step.

**Read.** `g.sheet.kinds` is the five kinds in the order to list them, `[{ id, label, tasks, count }]`: `wait` Ask and wait, `choose` Choose, `confirm` Do and confirm, `own` Have or need, `file` Keep on file. Every decision is Choose and every record is Keep on file. A step is Do and confirm unless guide.json `connect.sheet.kinds` lists it under Ask and wait or Have or need. `g.sheet.tasks[id]` is the sheet of one task. Every item and record on her roadmap has one.

**Every sheet** carries `kind`, `kindLabel`, `chapter` `{ id, number, label, title }`, `meta` ("About 30 min"), `title`, `ember` (the one line under the title), `state`, `source`, `before[]` (what usually comes first, each with `done`), `opens[]` (what is free to start once this task is done), `money[]` (the Money lines it feeds, each with the sentence `to`: "Goes to Money › To open as Professional skincare line."), `link` and `said` `{ done, next, counts }`. `full` is true when the kind's own content is there too. In this build that is the eight Ask and wait tasks. The other four kinds have the shared facts only, and get their own content in their rounds.

**"X is open now" is read from the real order of steps.** `said.done` names the first task that waits on this one and on nothing else. It reads the same before and after she finishes, so the sentence shown is the one that came true. When nothing opens, it is "Step complete." `said.next` is the next step in the same milestone, or "Space & Room moves forward one step."

**An Ask and wait sheet** adds `standEyebrow`, `stand` (the three pills, ids `none`, `wait`, `done`, with this task's words), `plan` (the card of what her plan already knows), `suites`, `target` and `views`.

- `plan` is `{ eyebrow, who, chipsLabel, chips, tagsLabel, tags, listLabel, list, text, link }`. `who` is her supplier from My Menu (`{ name, tag, from, more }`) or the adviser she chose, and null until her plan knows one. `chips` is the `before` list: draw a check only where `done` is true. `link.href` opens a page. `link.copy` is text for her clipboard (the questions, or the message we wrote).
- `suites` is her spaces, `[{ id, label, picked, line }]`, for the four tasks asked per suite, else `[]`. `line` is "Rent in your plan: $1,450 a month." `target` is the suite to open on.
- `views[target]` holds everything that differs per suite (`views['']` when the task has none): `stand` (the pill that is pressed), `complete`, `ticked`, `canUndo`, `check` `{ eyebrow, date, overdue, choice, options }` (In 3 days, Next week and Pick date, each with its date), `followUps`, `waiting` `{ title, counts, fields, keep }`, `done` `{ fields }`, `said` `{ none, wait, done, next }` and `after`.
- A field is `{ id, type, label, value, keep }`. `pills` carry `options` `[{ id, label }]`. A `note` carries `placeholder` and `small` ("Your words stay on your device."). An `amount` carries `to`. `closed` means it stays folded until she wants it. `value` is what her plan holds now, so a sheet she reopens shows what she tapped.
- `said[view.stand]` is the one line to show where she tapped. `after` is what Today shows once she closes the sheet, `{ label, title, line, moved }`, or null.

**Write.** `G.sheetSave(plan, knowledge, guide, taskId, change, asOf)` returns the new plan. `guide` is the guide built from `plan`. Build the guide again from the returned plan and read the same sheet: its `stand`, values and `said` are the confirmation.

| She taps | `change` |
| --- | --- |
| The second pill (Applied · Waiting) | `{ stand: 'wait' }` |
| In 3 days, Next week, or a day she picks | `{ stand: 'wait', date }` |
| Leaves the waiting note | `{ fields: { asked: 'her words' } }` |
| The third pill (Approved) | `{ stand: 'done' }` |
| A pill in the tray | `{ fields: { <field id>: <option id> } }` |
| Leaves a note or an amount | `{ fields: { <field id>: value } }` |
| Undo | `{ stand: 'none' }` |

Add `target` when the task has suites. Several things can go in one change. A change that makes no sense (an unknown task, a pill that is not offered, an amount that is not a number) changes nothing.

**Waiting is not done.** A waiting task is under Waiting and off Today, and its follow-up is on her calendar on the day she picked. Only `stand: 'done'` completes the step, and it closes that suite's follow-ups. Two tasks have a wait the guide names (`sheet.waits` is true: the supplier account and the business registration): there the second pill alone moves the task to Waiting, and the day can follow. For the other six, the task is waiting once she picks the day. Until then nothing is saved: keep the pill pressed and show `said.wait`, which reads "Pick a date to check back."

**One task completes differently.** Ask about the first order and returns is a purchase step: the core completes it when the opening order total is recorded, never by a tap alone. Her tap on Answered is kept as her tick (`views[''].stand` is `done`, `complete` is false) and `said.done` reads "Add the opening order total to complete this step." The total field arrives with `closed: false`. Once the total is in, `complete` is true and `said.done` is the usual sentence.

**A step she did not tick.** When her menu, her questionnaire or a purchase completed the step, `canUndo` is false. Hide Undo there.

**Where each field is kept.** `keep.with` is `answer` (the answers the task already keeps in `plan.ext.roadmap.questionAnswers`, per suite; the two typed questions of a task are answered by her taps wherever one matches), `money` (through `G.confirmStepCost`) or `suite` (the suite's own record, through `G.answerSuiteQuestions`). A screen never needs `keep` to save: `G.sheetSave` reads it.

| Task | Pills | Waiting note | In the Answered tray |
| --- | --- | --- | --- |
| `step:sup-apply` | Not started, Applied · Waiting, Approved | What the rep asked for | nothing |
| `step:sup-terms` | To ask, Asked · Waiting, Answered | Who you asked | Opening minimum, Returns and damaged shipments, the opening order total (completes the step), a note |
| `step:biz-register` | Not filed, Filed · Waiting, Registered | What you filed | what you paid |
| `step:space-included` | To ask, Asked · Waiting, Answered | none | Utilities, Laundry, Sink (only when her menu has a machine that needs one), the deposit |
| `step:space-landlord` | To ask, Sent · Waiting, Answered | Who you sent them to | the landlord's answer |
| `step:space-zoning` | To ask, Asked · Waiting, Answered | Who you asked | The landlord in writing, Your city or county, Inspection or permit, who confirmed it |
| `step:space-review` | Not sent, Sent · Waiting, Reviewed | Who is reviewing it | what the review cost, what to change before you sign |
| `step:open-test` | Not planned, Friend invited, Done | Who is coming | How long the whole visit took, what to change |

**Also in 1.8.37.** `G.clearMilestoneAnswer(plan, K, taskId, question, target)` takes away one answer she erased, with its follow-up; her log keeps what it already said. A note changing under "Need to confirm" no longer adds a second identical line to her log.

**Not in this build.** No supplier sign-up link: the plan has no checked professional sign-up page per line yet, so the sheet offers none (it comes with the brand access research). "How long they said" (`G.setWaitDays`) is not asked: the day she checks back is the one thing the sheet keeps.

## Build 145: the Choose sheets

Build 145 uses engine 1.8.38, guide 41 and plan format 15. Nothing new is saved. Every decision on her roadmap is now a full sheet in the `sheet` part (`full: true`), made from the decision itself. This is the engine side of Round 2 of the one-sheet design (`docs/mockups/task-sheets/index.html`, the Choose sheets).

**Read.** `g.sheet.tasks[id]` for a decision carries the shared facts of every sheet (Build 144) and adds:

- `meta` is "A decision". `pickEyebrow` is "Pick one".
- `options` is `[{ id, label, line, price, suggested, why, chosen, other }]`: the options the core shows her, in its order. Her role and her menu decide which ones (a medical menu is shown Aesthetic Record, a skincare studio is not). `line` is who it suits and the first thing to know. `price` is the published price in full, when there is one ("Essentials: $15 per user a month, plus a $399 setup fee."). Show `line`, and `price` under it when it is not empty.
- `suggested` is true on the one option the guide suggests, with the reason in `why`. Show `suggestedLabel` ("Suggested for you") on it. There is never more than one, and often none.
- The last option has `other: true`. It is a choice of her own, in that decision's own words: "I use something else", "I already have one", "The room is already furnished". Every decision has one.
- `foot` is the line under the options: "Prices as each company publishes them, checked November 29, 2026." It is empty when the decision shows no prices. The day is the oldest of the options' dates.
- `choice` is `{ option, label, date, other, note, link }`, or null until she chooses. `label` is the option's name, or her own name for her choice. `link` is `{ href, label }` for the chosen option when it has a site ("See GlossGenius"), else null.
- `settled` is not empty when the task is done without a choice of hers: her menu already names it ("On your menu: Circadia"), or her answers say it is in place ("Your answers say this is already in place. Keep what works."). Show it as the quiet line above the options. She can still choose, and from then on her own answer stands.
- `adds` is `[{ id, title, free }]`: the steps her choice put on her plan that are still ahead of her. The ones she can start now come first.
- `fields` is `[]` until she chooses. After a choice it holds, in this order: the one open line that names a choice of her own (`id: 'other'`, only for a decision where a name helps), the amount (`id: 'amount'`, folded), her note (`id: 'note'`, folded). A note carries `max`, the most characters it keeps.
- `said.done` is "Saved in your plan and in My Decision Log." `said.next` names the first added step she can start: "Next in Booking & Opening: Start a trial or book a demo." When her choice adds no step it is the milestone sentence.
- `canUndo` is true once she has a choice to take back. `after` is what Today shows once she closes the sheet.

**Write.** The same `G.sheetSave(plan, knowledge, guide, taskId, change, asOf)`. Tapping an option is the save.

| She taps | `change` |
| --- | --- |
| An option | `{ pick: '<option id>' }` |
| Her own choice | `{ pick: 'other' }` |
| Leaves the line that names her own choice | `{ fields: { other: 'her words' } }` |
| Leaves the amount | `{ fields: { amount: 24 } }` |
| Leaves or erases her note | `{ fields: { note: 'her words' } }` |
| Another option, later | `{ pick: '<option id>' }` |
| Undo | `{ pick: '' }` |

Build the guide again from the returned plan and read the same sheet: the option with `chosen`, `choice`, `adds`, `fields` and `said` are the confirmation.

**What a choice does, all of it existing behaviour of `G.choose`.** The decision is done with `source: 'choice'`. The steps of that option come onto her plan and the other option's steps leave. A decision about something she buys (the bed, the booking tool, the email, the skincare line) points her purchase at that option, so Money and her opening list follow. A change of mind is written in her log ("Changed from Make a simple one to Hire a designer") and shows in My Decision Log. Undo (`G.reopenDecision`) opens the decision again.

**Her words.** Her name for her own choice (80 characters) and her note (120) are kept by the decision itself, as they always were. `G.shareable` leaves both out, so they stay on her device. Saving or erasing them keeps the day she chose. Her note stays when she changes her mind: it is hers until she erases it.

**The amount.** It is the number she was quoted, on the Money line of the thing the decision buys, saved through `G.confirmStepCost` with `action: 'quote'`. Three decisions have one: the bed (To open, Treatment bed), the email and the booking tool (Monthly). A bed she already owns has no amount. The skincare line has none, because the opening order total is asked once, on Ask about the first order and returns. Renaming a choice of her own keeps the number she was quoted.

**An amount box shows her number only (this also changes Build 144's fields).** On every sheet an amount field now carries `value`, `est`, `hint` and `evidence`. `value` is what she was quoted or paid. For a box that asks what she paid it is only what she paid. When her plan holds another number for that line (a listed price, an estimate, or a quote in a paid box), `value` is null, `est` is that number and `hint` is the text to show beside the box: "$479 est. in your plan", "$500 quoted". Please never put `est` inside the box as if she had typed it.

| Decision | Line under the options | Her own choice asks | Amount | Note |
| --- | --- | --- | --- | --- |
| `dec:biz-help` | none | nothing | none | Note what you want help with |
| `dec:space-type` | none | What kind of space? | none | Note who controls access and shared areas |
| `dec:room-buy` | none | nothing | none | none |
| `dec:bed` | Example prices checked (date). | Which bed? | Add the delivered price | none |
| `dec:skincare` | What each company says, checked (date). | Which line? | none | none |
| `dec:cancellation` | none | What is your arrangement? | none | Note your fee and where clients see it |
| `dec:email` | Published prices, checked (date). | Which one? | Add what the plan costs a month | Note who manages the account |
| `dec:booking` | Prices as each company publishes them, checked (date). | Which one? | Add what the plan costs a month | Add why you chose it |
| `dec:logo` | none | nothing | none | none |
| `dec:medical-oversight` | none | What is your arrangement? | none | Note who confirmed it |

**Where the engine differs from the picture.**

1. Every decision keeps a choice of her own, in its own words. The picture hid it on three sheets. "I already have one" is a real answer for the logo.
2. The option lines are the guide's own words (who it suits, then the first point), not the picture's hand-written ones.
3. The logo sheet has no "Do you have the file?" pills. Her own choice already says she has one, and the step that follows asks for the file.
4. The adviser's fee is not asked on the decision. It belongs to the step the choice adds, Book a first call, which comes with Do and confirm.
5. The booking sheet offers the monthly amount as well as the note, because her plan has that Money line waiting.
6. The line after a choice is the one next step she can start, not a count of what was added.

**Not in this build.** The questions a decision page asks before suggesting (what she uses for email today) are not on the sheet. The suggestion uses what her plan already knows. "Match to my menu and budget" on the booking page is not carried over: the sheet shows each published price and does not compare.

## Build 148: the Do and confirm and Keep on file sheets

Build 148 uses engine 1.8.39, guide 42 and plan format 15. Nothing new is saved. Every step that is in no other kind is now a full Do and confirm sheet, and every record is a full Keep on file sheet (`full: true`). Only Have or need is still to come. This is the engine side of Rounds 3 and 4 of the one-sheet design (`docs/mockups/task-sheets/index.html`). The build number is added here when it is published, after Round 1.

**Read, Do and confirm.** `g.sheet.tasks[id]` for a step of kind `confirm` carries the shared facts of every sheet (Build 144) and adds:

| Field | What it is |
| --- | --- |
| `ask`, `answers`, `answer` | The one question, its two pills (`no` "Not yet", `yes` "Yes"), and which is pressed (`'yes'` or `''`) |
| `plan` | The card of what her plan knows, the same shape as on an Ask and wait sheet. `null` when there is nothing to show |
| `fields` | What the sheet asks after Yes. All of it is hers to add or leave. Types: `pills`, `note`, `text` (one open line), `amount`, `day`, `small` (a line of plain text, nothing to save) |
| `complete`, `ticked` | The step counts as done; her own tick is saved |
| `needs` | On a purchase step, the sentence that says what completes it ("Add the order total to complete this step."). Her Yes is kept as her tick and the step completes when that amount is in |
| `canUndo` | Not yet takes her own tick back. `false` when her questionnaire, her menu or a purchase completed it |
| `auto` | `true` on the one step that checks her records (`step:open-comply`). It has no question. `plan.rows` lists her records `[{ id, title, state, label }]` with state `todo`, `waiting`, `onfile`, `expired` or `skipped`. A tap on a row opens that record's sheet. The step completes itself when every record is on file (and not past its renewal) or set aside |
| `said`, `after` | The true sentence where she tapped, and what Today shows after. `after.line` is the first thing she answered, never her private note |

A `day` field carries `options` (`target`: "March 11, as planned" with its date, and `pick`: "Another day"), `value` (a date) and `choice`. A `text` or `note` field carries `max`, `placeholder` and `small` ("Your words stay on your device."). `closed: true` means the field stays folded until she wants it.

A step with no entry in `connect.sheet.confirm` still gets a whole sheet: "Is this done?", how to do it in the step's own words, the steps before it as chips, one note, and on a purchase step the amount that completes it. So a step added by a choice (the booking steps, the bed steps) opens as a sheet with no extra work.

**Read, Keep on file.** `g.sheet.tasks[id]` for a record adds:

| Field | What it is |
| --- | --- |
| `standEyebrow`, `stand` | "Where does this stand?" and its three pills: To confirm, Asked · Waiting, On file |
| `plan` | The card: `eyebrow`, `tags` (what is on her menu, to ask about), `text`, `link`, `askers` and `fields` |
| `plan.askers` | `[{ id, label, href, picked }]`: the people she can ask (the insurers for her profession). `[]` when the record names nobody |
| `plan.fields` | Pills the card itself asks (the establishment record: "Who covers the room?") |
| `target` | Who to show first: the one she is waiting on, else one she has a note for, else the first. `''` when the record names nobody |
| `views[<asker id or ''>]` | Everything that differs per person: `stand`, `asking`, `check` (the day to check back), `followUps`, `waiting` (her note while she waits, id `asked`), `renew`, `done.fields`, `link` ("Open CM&F Group's site"), `said`, `after` |
| `views[..].renew` | `{ eyebrow, date, expired, dueSoon, choice, options }` with options `year` ("In 1 year") and `pick`. `null` when the record does not renew. Show it once the record is on file |
| `views[..].done.fields` | The amount, when the record has a Money line, and the record's own note (120 characters) |
| `record` | `{ status, renews, note, expired, dueSoon }`: the same record Service Safety shows |
| `skipped`, `canSkip`, `skipLabel` | "Not part of my setup": the record is set aside and stops counting |
| `said` | `{ done, aside, next, counts }`. `done` names the renewal month when there is one ("On file in your practice records, renewal Dec 2027.") |

"On file" is the record's own status, so every view reads `done` once it is on file. "Asked · Waiting" is kept per person, with or without a day to check back.

**Write.** The same `G.sheetSave(plan, K, guide, taskId, change, today)`.

For a Do and confirm sheet, `change = { answer, fields }`:

- `answer: 'yes'` is the save. `answer: 'no'` is Not yet, or Undo.
- `fields: { <field id>: value }`. A pill takes its option id, a note or an open line her words, an amount a number, a day a date (`''` takes the day away).

For a Keep on file sheet, `change = { target, stand, date, renew, skip, fields }`:

- `target`: who she is asking. Leave it out to use `sheet.target`.
- `stand: 'wait'` with or without `date`; `stand: 'done'` puts it on file and closes every follow-up on the record; `stand: 'none'` is Undo for that person.
- `renew`: the renewal date, once it is on file (`''` takes it away).
- `skip: true` sets the record aside; `skip: false` brings it back.
- `fields`: `asked` (her note while she waits), `note` (the record's own note), `amount`, and the pills on the card by their id.

Every part is a write the engine already had: `G.setStep`, `G.setBlank` (the practice name), `G.noteStep` (a step's own note), `G.setComply`, `G.saveMilestoneAnswer`, `G.clearMilestoneAnswer`, `G.clearCallback`, `G.startWait` and `G.confirmStepCost`. Her words stay on her device: `G.shareable` leaves out the practice name, step notes, record notes and her answers.

**Added to the earlier kinds, nothing removed.**

- `before[]` (and so `plan.chips[]`) carries `short`, a name that fits a chip ("Registration", "EIN", "Order terms"). It is `''` when a task has none: show `title` then.
- An amount box carries `per` (`once`, `month` or `year`), `shared` and `small`. Insurance is billed by the year, so its box asks for the year and Money shows it per month. `shared: true` means Money keeps one number for a line that other tasks feed too; `small` is the sentence to show under the box.
- A box that asks what she paid toward a cost shows what this task paid. What another task paid into the same line is `est` with the hint "$75 paid so far".
- `step:booking-pay` (Connect payments) is a ninth Ask and wait sheet, with the same shape as the other eight. It is on her roadmap once she has chosen a booking tool.
- The certification step's text no longer says "Tick this off".

**What a screen builds.** One sheet component for `confirm` (question, two pills, the card, the fields after Yes, one confirmation line) and one for `file` (the stand pills, the askers as a row of choices, the check-back days, the renewal days, the fields, "Not part of my setup" as a quiet text link). Read every word from the sheet. The records step draws `plan.rows` as a list going down, one tap per row.

**Not in this build.** Have or need (six tasks in the sample plan, eight with the bed steps) is still `full: false`. A bank fee is kept as her answer and her note: there is no Money line for it. The booking page asks for no amount. On an Ask and wait task with no outside wait, a tap on "Asked · Waiting" with no day is still not kept (Build 144 behaviour); a record keeps it.

## Build 149: the Have or need sheets

Build 149 uses engine 1.8.40, guide 43 and plan format 15. Nothing new is saved. Have or need was the last kind, so every task on her roadmap is now a full sheet (`full: true`). This is the engine side of Round 5 of the one-sheet design (`docs/mockups/task-sheets/index.html`): a list going down, one tap per row.

**The tasks.** Each one says which list it shows in `g.sheet.tasks[id].list`:

| Task | `list` | The rows | The pill |
| --- | --- | --- | --- |
| `step:space-needs` Her room list for the tour | `checks` | The room checks that fit her menu | None: nothing to tap |
| `step:space-tour` Visit two spaces | `tour` | The same checks, for each space | To check / Has it ✓ |
| `step:room-own` Mark what you already own | `have` | Her room list, without the bed | Still need / Have it ✓ |
| `step:room-order` Order what is missing | `order` | What she does not have yet | To order / Ordered ✓ |
| `step:sup-list` List the products you will use first | `have` | The products her menu uses | To order / On my shelf ✓ |
| `step:sup-receive` Receive and check your first order | `receive` | What is on order | Not yet / Arrived ✓ |
| `step:bed-own` Check the bed you already own | `have` | Her bed | Still need / Have it ✓ |
| `step:bed-receive` Receive and check your bed | `receive` | Her bed, once it is on order | Not yet / Arrived ✓ |

The last three kinds of list read her opening list, the one her inventory and Money read. The bed has steps of its own, so it is never on the room list.

**Read.** `g.sheet.tasks[id]` for a task of kind `own` carries the shared facts of every sheet (Build 144) and adds:

| Field | What it is |
| --- | --- |
| `list` | `checks`, `tour`, `have`, `order` or `receive` |
| `pill` | `{ off, on }`: the two labels of the pill on every row. `null` on a list of checks |
| `eyebrow`, `suites`, `target` | On the tour: "Which space are you in?", her spaces `[{ id, label, picked, line, blank }]`, and the one to show first (the suite she chose, else the first). `blank: true` is room for one more space. Elsewhere `suites` is `[]` and `target` is `''` |
| `views` | `{ <space id or ''>: view }`. Show `views[target]` |
| `view.count`, `view.on`, `view.of` | The line over the list ("Room essentials · 3 of 9 yours") and its two numbers |
| `view.rows` | `[{ id, name, sub, on, tap, locked, tray }]`, in the order to show them |
| `view.empty` | The line to show when there are no rows ("You own everything on the list. Nothing to order."). `''` otherwise |
| `view.fields` | What is asked under the list. On the tour: who else shares the space (a note, `max` 200) |
| `view.line` | What Today shows under the title once the step is done ("3 yours, 6 still to buy") |
| `primary` | `{ label, does }`: the one filled button. `does: 'done'` completes the step with her tap ("That is everything I own"). `does: 'close'` only closes the sheet: the step is done already, or it completes itself |
| `needs` | What completes a step her tap cannot ("This step is complete when your order has arrived."). `''` otherwise |
| `complete`, `ticked`, `canUndo`, `said`, `after` | As on a Do and confirm sheet |

**A row.**

| Field | What it is |
| --- | --- |
| `sub` | The one line under the name: "At home", "$139 est.", "Arriving this week", "On order", "Damaged or short". `''` when there is nothing true to say |
| `on` | Which label the pill shows |
| `tap` | `false` when the pill cannot change here. `locked` then says why, in words to show: "On order", "Arrived December 3", "$210 paid", "From your answers" |
| `tray` | `null`, or `{ fields, said }`: what the row asks once she has said yes. Open it when she taps the row's name |

What a tray asks, by list:

- `have`: `place` (pills: At home, In suite, and Suite provides only where the suite she chose can provide it) and `spot` (a note, `max` 60). Not on the product list: a product has no tray.
- `order`: `arrive` (pills: This week, Next week, Not sure yet; each option carries the `date` it stands for, and the field carries `date`, her day) and `paid` (an amount, folded, with `est` and `hint` when her plan holds an estimate).
- `receive`: `how` (pills: As ordered, Damaged or short) and `note` (show it `when` `how` is `problem`).

`tray.said` is the sentence for that row after her tap ("$139 est. came off Money › To open.", "Ordered. Today shows it the day it arrives.", "Checked in. It is in your practice now.").

**Write.** One call, the same as every other sheet: `G.sheetSave(plan, knowledge, guide, taskId, change, asOf)`.

| `change` | What it does |
| --- | --- |
| `{ row, on: true or false }` | The pill on that row. On the tour add `target`, the space |
| `{ row, fields: { place } }`, `{ row, fields: { spot } }` | Where a thing she has is |
| `{ row, fields: { arrive } }` | When an order arrives: an option id (`week`, `next`, `unsure`) or a date |
| `{ row, fields: { paid } }` | What she paid for an order: a number. It goes to Money |
| `{ row, fields: { how } }`, `{ row, fields: { note } }` | How an order arrived, and what was wrong |
| `{ target, fields: { share } }` | The note under the tour's list |
| `{ done: true }` | The filled button, when `primary.does` is `done`. `{ done: false }` is Undo, when `canUndo` |

Pass the guide `G.build` returned, not a copy of it. A change to her opening list builds her guide again (her first answers decide what she already has), and the engine remembers what each guide was built from. With a copy, a row tap changes nothing.

**What follows from a tap, with nothing more to build.**

- Have it: the thing leaves her list to buy, and its estimate leaves Money › To open.
- Suite provides: written to the suite's own record, so her list, the suite record and Money agree.
- Ordered: Money and her inventory show it on order. With a day, Today shows it the day it arrives.
- What she paid: replaces the estimate in Money. An order she has paid for is not taken back with a tap (`tap: false`).
- Arrived: the receipt is dated in her log, and the step that receives it completes.
- A tap taken back (Still need, To order, Not yet) returns her plan to where it stood. An order goes back to its quote when it had one.

**Added to the earlier kinds, nothing removed.**

- The sheet for `step:sup-order` (Place your first order) keeps its Order total box once her opening list is started. Before this the box was gone in that state and the step could not be finished from its sheet.
- A Keep on file sheet for an insurance record: once the record is on file or set aside, `plan.askers` is `[]`, `target` is `''` and `views` has the one key `''`. She is no longer asking anyone, and her plan does not keep who it was. Before this the sheet came back asking "Who are you asking?" with the first insurer lit. Build 148's screen needs no change: it already falls back to `target`.
- `guide.room.checks`: `[{ id, label, for }]`, the room checks that fit her menu. Laundry is a check only when her services use towels and linens. `for` is `hydro`, `linens` or `''`.
- G.previewInventorySummary(guide, knowledge): her opening list in the shape of G.selectInventorySummary(guide), before the list is started as well. Read only. A sheet shows her rows with it before anything is saved; her first tap starts the list.

**What a screen builds.** A list. For each row: its name, `sub` under it, and one pill showing `pill.on` or `pill.off`. A tap on the pill sends `{ row, on }`. A tap on the name of a row that has a `tray` opens it under the row: its fields and `said`. Over the list, `count`. Under it, `view.fields`. One filled button, `primary.label`: when `primary.does` is `done` it sends `{ done: true }`, otherwise it only closes. On the tour, her spaces as pills over the list; tapping one shows `views[<its id>]`.

**Not in this build.**

- Taking a check off the room list (`step:space-needs`). That would be something new to save, and it waits for the founder's decision. The list shows the checks with nothing to tap.
- A row for each product in an order. Her plan keeps an order as one line ("Professional skincare line"), so the arrival is one row. Her products say "In your order" on the product list.
- Naming a new space on the tour. A space she has not recorded is "Space 1" or "Space 2"; its name is set where her spaces are kept.

**Worked examples.** Read from the engine itself, for the sample plan: two facials on her menu, Suite A saved, linens owned in her first answers, her opening list started. The first line under each title is the head of the sheet (`list`, `pill`, `primary`, `needs`, and the view's `count`, `of`, `on`, `empty`). `row` is one entry of `view.rows`. `send` is the `change` passed to `G.sheetSave`, and the row under it is what the same sheet reads next. `keep` on a row or a field says where the engine keeps it; a screen does not need it.

```text

### Room checks  `step:space-needs`
{"list":"checks","pill":null,"primary":{"label":"That is my list","does":"done"},"needs":"","count":"On your room tour · 5 to look for","of":5,"on":5,"empty":""}
row  {"id":"sink","name":"A sink in or near the room","on":true,"tap":false,"locked":"","keep":{"with":"none"},"sub":"For your hydro facial machine","tray":null}
row  {"id":"door","name":"A door that closes","on":true,"tap":false,"locked":"","keep":{"with":"none"},"sub":"","tray":null}

### The tour  `step:space-tour`
{"list":"tour","pill":{"off":"To check","on":"Has it ✓"},"primary":{"label":"Done","does":"done"},"needs":"","count":"Suite A · 0 of 5","of":5,"on":0,"empty":""}
row  {"id":"sink","name":"A sink in or near the room","on":false,"tap":true,"locked":"","keep":{"with":"space"},"sub":"For your hydro facial machine","tray":null}
row  {"id":"door","name":"A door that closes","on":false,"tap":true,"locked":"","keep":{"with":"space"},"sub":"","tray":null}
suites [{"id":"s1","label":"Suite A","picked":false,"line":"Rent in your plan: $1,450 a month.","blank":false},{"id":"s2","label":"Space 2","picked":false,"line":"","blank":true}]  fields [{"id":"share","type":"note","label":"Note who else shares the space, and when","placeholder":"A lash artist, Tuesdays and Thursdays","small":"Your words stay on your device.","closed":true,"max":200,"value":"","keep":{"with":"space"}}]

### What she owns  `step:room-own`
{"list":"have","pill":{"off":"Still need","on":"Have it ✓"},"primary":{"label":"That is everything I own","does":"done"},"needs":"","count":"Room essentials · 1 of 9 yours","of":9,"on":1,"empty":""}
row  {"id":"preset:gear_chair","name":"Practitioner stool","group":"gear","on":false,"tap":true,"locked":"","keep":{"with":"list","need":"stool"},"sub":"$79 est.","tray":null}
row  {"id":"preset:gear_trolley","name":"Treatment trolley","group":"gear","on":false,"tap":true,"locked":"","keep":{"with":"list","need":"trolley"},"sub":"$79 est.","tray":null}
send {row:"preset:gear_chair", on:true}  ->
row  {"id":"preset:gear_chair","name":"Practitioner stool","group":"gear","on":true,"tap":true,"locked":"","keep":{"with":"list","need":"stool"},"sub":"At home","tray":{"fields":[{"id":"place","type":"pills","label":"Where is it?","options":[{"id":"home","label":"At home"},{"id":"suite","label":"In suite"}],"value":"home","keep":{"with":"list","part":"place"}},{"id":"spot","type":"note","label":"Note where exactly","placeholder":"Hall closet, top shelf","small":"Your words stay on your device.","closed":true,"max":60,"value":"","keep":{"with":"list","part":"spot"}}],"said":"Off your list to buy."}}

### What she owns, a row that cannot change here  `step:room-own`
{"list":"have","pill":{"off":"Still need","on":"Have it ✓"},"primary":{"label":"That is everything I own","does":"done"},"needs":"","count":"Room essentials · 2 of 9 yours","of":9,"on":2,"empty":""}
row  {"id":"preset:gear_linens","name":"Linens and covers","group":"gear","on":true,"tap":false,"locked":"From your answers","keep":{"with":"list","need":"linens"},"sub":"At home","tray":{"fields":[{"id":"place","type":"pills","label":"Where is it?","options":[{"id":"home","label":"At home"},{"id":"suite","label":"In suite"}],"value":"home","keep":{"with":"list","part":"place"}},{"id":"spot","type":"note","label":"Note where exactly","placeholder":"Hall closet, top shelf","small":"Your words stay on your device.","closed":true,"max":60,"value":"","keep":{"with":"list","part":"spot"}}],"said":"Off your list to buy."}}

### What is left to order  `step:room-order`
{"list":"order","pill":{"off":"To order","on":"Ordered ✓"},"primary":{"label":"Done","does":"done"},"needs":"","count":"Still to buy · 0 of 7 ordered","of":7,"on":0,"empty":""}
row  {"id":"preset:gear_trolley","name":"Treatment trolley","group":"gear","on":false,"tap":true,"locked":"","keep":{"with":"list","need":"trolley"},"sub":"$79 est.","tray":null}
row  {"id":"preset:gear_light","name":"Task lighting","group":"gear","on":false,"tap":true,"locked":"","keep":{"with":"list","need":"light"},"sub":"$99 est.","tray":null}
send {row:"preset:gear_trolley", on:true} then {row, fields:{arrive:"week"}}  ->
row  {"id":"preset:gear_trolley","name":"Treatment trolley","group":"gear","on":true,"tap":true,"locked":"","keep":{"with":"list","need":"trolley"},"sub":"Arriving this week","tray":{"fields":[{"id":"arrive","type":"pills","label":"Arriving","value":"week","date":"2026-12-04","keep":{"with":"list","part":"eta"},"options":[{"id":"week","label":"This week","date":"2026-12-04"},{"id":"next","label":"Next week","date":"2026-12-11"},{"id":"unsure","label":"Not sure yet","date":""},{"id":"pick","label":"Pick date","date":""}]},{"id":"paid","type":"amount","label":"Add what you paid","to":"Replaces the estimate in Money › To open.","closed":true,"value":null,"est":79,"evidence":"estimate","per":"once","hint":"$79 est. in your plan","shared":false,"small":"","keep":{"with":"list","part":"paid"}}],"said":"Ordered. Today shows it the day it arrives."}}
send {row, fields:{paid:120}}  ->
row  {"id":"preset:gear_trolley","name":"Treatment trolley","group":"gear","on":true,"tap":false,"locked":"$120 paid","keep":{"with":"list","need":"trolley"},"sub":"Arriving this week","tray":{"fields":[{"id":"arrive","type":"pills","label":"Arriving","value":"week","date":"2026-12-04","keep":{"with":"list","part":"eta"},"options":[{"id":"week","label":"This week","date":"2026-12-04"},{"id":"next","label":"Next week","date":"2026-12-11"},{"id":"unsure","label":"Not sure yet","date":""},{"id":"pick","label":"Pick date","date":""}]},{"id":"paid","type":"amount","label":"Add what you paid","to":"Goes to Money › To open as Treatment trolley.","closed":true,"value":120,"est":null,"evidence":"mine","per":"once","hint":"","shared":false,"small":"","keep":{"with":"list","part":"paid"}}],"said":"Ordered. Today shows it the day it arrives."}}

### Her products  `step:sup-list`
{"list":"have","pill":{"off":"To order","on":"On my shelf ✓"},"primary":{"label":"That is my list","does":"done"},"needs":"","count":"For your opening services · 0 of 3 on your shelf","of":3,"on":0,"empty":""}
row  {"id":"vision:prod:face-reality-ultra-gentle-cleanser","name":"Ultra Gentle Gel Cleanser","group":"products","on":false,"tap":true,"locked":"","keep":{"with":"list","need":""},"sub":"","tray":null}
row  {"id":"vision:prod:face-reality-hydracalm-mask","name":"HydraCalm Mask","group":"products","on":false,"tap":true,"locked":"","keep":{"with":"list","need":""},"sub":"","tray":null}

### Her first order, before anything is ordered  `step:sup-receive`
{"list":"receive","pill":{"off":"Not yet","on":"Arrived ✓"},"primary":{"label":"Done","does":"close"},"needs":"This step is complete when your order has arrived.","count":"Your first order · 0 of 0 arrived","of":0,"on":0,"empty":"Nothing is on order yet."}

### Her first order, on its way  `step:sup-receive`
{"list":"receive","pill":{"off":"Not yet","on":"Arrived ✓"},"primary":{"label":"Done","does":"close"},"needs":"This step is complete when your order has arrived.","count":"Your first order · 0 of 1 arrived","of":1,"on":0,"empty":""}
row  {"id":"delivery:skincare","name":"Circadia Professional account","group":"products","on":false,"tap":true,"locked":"","keep":{"with":"list","need":"skincare"},"sub":"Arriving December 7","tray":null}
send {row, on:true}, {row, fields:{how:"problem"}}, {row, fields:{note:"One cleanser missing"}}  ->
{"complete":true,"needs":"","primary":{"label":"Done","does":"close"}}
row  {"id":"delivery:skincare","name":"Circadia Professional account","group":"products","on":true,"tap":true,"locked":"","keep":{"with":"list","need":"skincare"},"sub":"Damaged or short","tray":{"fields":[{"id":"how","type":"pills","label":"How did it arrive?","options":[{"id":"ok","label":"As ordered"},{"id":"problem","label":"Damaged or short"}],"value":"problem","keep":{"with":"answer","question":"how-n83y9t8","subject":"How Circadia Professional account arrived"}},{"id":"note","type":"note","label":"Note what was wrong","placeholder":"Cap cracked, one bottle short","small":"Your words stay on your device.","closed":false,"max":200,"value":"One cleanser missing","keep":{"with":"answer","question":"how-n83y9t8","subject":"How Circadia Professional account arrived"},"when":{"field":"how","is":"problem"}}],"said":"Noted. Tell the seller while there is still time to put it right."}}

### A bed she already owns  `step:bed-own`
{"list":"have","pill":{"off":"Still need","on":"Have it ✓"},"primary":{"label":"My bed is ready","does":"done"},"needs":"","count":"Your treatment bed","of":1,"on":1,"empty":""}
row  {"id":"preset:gear_bed","name":"Treatment bed","group":"gear","on":true,"tap":true,"locked":"","keep":{"with":"list","need":"chair"},"sub":"At home","tray":{"fields":[{"id":"place","type":"pills","label":"Where is it?","options":[{"id":"home","label":"At home"},{"id":"suite","label":"In suite"}],"value":"home","keep":{"with":"list","part":"place"}},{"id":"spot","type":"note","label":"Note where exactly","placeholder":"Hall closet, top shelf","small":"Your words stay on your device.","closed":true,"max":60,"value":"","keep":{"with":"list","part":"spot"}}],"said":"Off your list to buy."}}

### A bed she is buying, not ordered yet  `step:bed-receive`
{"list":"receive","pill":{"off":"Not yet","on":"Arrived ✓"},"primary":{"label":"Done","does":"close"},"needs":"This step is complete when your bed has arrived.","count":"Your treatment bed","of":0,"on":0,"empty":"Your bed is not on order yet."}
```

## Build 151: the task sheets look like the approved picture

Build 151 uses engine 1.8.41, guide 43 and plan format 15. Nothing new is saved. On December 8 the founder asked for the task sheets to be brought to the picture she approved (`docs/mockups/task-sheets/index.html`). The screen rules are now a page of their own, `docs/contracts/task-sheet-standard.md`. This section is the engine side.

**Two rows that told the truth badly.**

- On `step:sup-list`, a product in her line's order read "In your order" under its name, beside a "To order" pill she could tap. The row is now locked: `tap: false`, `locked: "In your order"`, and `sub` says the same. The screen shows the words once, where the pill would be.
- On `step:room-order`, the `arrive` pills had no way to say a day of her own, so the screen kept a date box of its own under them. The pills now end with **Pick date**: `{ id: 'pick', label: 'Pick date', date: '' }`. The field's `value` is `'pick'` when her day is neither Friday. A tap on Pick date saves nothing: the screen opens a date box, and the day she types is sent as before, `fields: { arrive: '<date>' }`. Sending `arrive: 'pick'` leaves her plan as it was.

**A row's group.** Every row of a `have`, `order` or `receive` list now carries `group`, `'gear'` or `'products'`, from her opening list. The screen uses it to choose the row's picture, the same picture her inventory shows. Rows on the checks and the tour have none.

The worked examples under Build 149 are read again from engine 1.8.41, so they show `group` and Pick date.

## Build 153: a Content creation group on her opening list

Build 153 uses engine 1.8.42, guide 44 and plan format 15. Nothing new is saved. On December 8 the founder asked for a Content creation group (camera, tripod) as one of the first groups of Opening inventory. ChatGPT researched the items (`design/research/opening-content-creation-2026-12-08.json`).

**Five optional rows.** `preset:gear_camera` Filming phone or camera, `preset:gear_tripod` Phone tripod, `preset:gear_video_light` Video light, `preset:gear_phone_mic` Phone microphone, `preset:gear_overhead` Overhead phone stand. Each is optional: browsing the group adds nothing to her plan and nothing to Money.

- G.selectInventorySummary(guide) has a third group, `content`, after `gear` and `products`, so a screen that reads the groups by place still finds the room first and her products second. The screen chooses the order it shows them in (Room essentials, Content creation, Opening products).
- A row she has not put on her list is in the content group's `items` and in `optional[]`, never in `items` (her list). It reads `optional: true`, `status: 'optional'`, `place: 'Optional'`, `amount: null`, `hasItem: false`, `suiteOption: null`. It is not counted in `missing`, `unpriced` or `total`, and it has no line in Money.
- Every content row carries `use`: one sentence on what it is for, shown on its sheet. The filming row says the phone she has counts.

**One tap puts a row on her list.** G.updateOpeningInventory(input, id, patch) with `whereStatus: 'still_need'` ("I'll get it") or `whereStatus: 'at_home', owned: true` ("I own this") makes the record. G.editOpeningItem accepts a content id with no record yet. From then on the row is a record like the room's:

- Saved as `{ id, sourceRefId, name, group: 'gear', whereStatus, owned, confirmedPrice, estPrice }` plus the fields a room row can have. The id keeps the `preset:gear_` form. The group `content` is read from the engine, never saved, so an older engine reads the record as room gear.
- Money: "I own this" is $0 in You already own. "I'll get it" is a line in Booking & Opening (`tasks: ['step:open-announce']`) with no amount until a library record of its kind was read on its page (categories `Filming cameras`, `Phone tripods`, `Video lights`, `Phone microphones`, `Overhead phone stands`) or she gives her own. Unknown is not zero.
- Today: an order she is waiting on is a card in `digital`, Booking & Opening.
- `remove: true` deletes the record and the row is optional again. It is never added to `dismissed_preset_ids`.
- A suite never provides these: they are not in G.openingPresets(), `suiteOption` is null and `suiteProvides` changes nothing. The Have or need sheets list only `gear` and `products` rows.

**Prices.** The video light has a checked estimate: Ulanzi VL49, $22.95, read on Ulanzi's own page (MMV-108, category `Video lights`, guide 44). The other four are held. ChatGPT's first sources (B&H 403, NEEWER 429) and its second (procam.com and ulanzi.com 429 to two reads a minute apart, sweetwater.com 403) refused the page check on December 8. Those rows have no estimate until a page that can be checked shows the price, as with the speaker in Build 128.

## Build 154: nothing is locked

Build 154 uses engine 1.8.43, guide 44 and plan format 15. Nothing new is saved. On December 8 the founder said the lock and unlock on Services and My Menu were unnecessary: she adds and removes whenever she wants.

**Her vision.** `guide.vision.completionMode` is `'draft'` until she saves her vision once, then `'saved'`. It is never `'locked'` or `'editing'` again.

- G.completeServiceVision(input) saves her vision the first time and returns the plan unchanged after that. It no longer writes `vision_mode`.
- G.unlockServiceVision(plan) changes nothing. A `vision_mode` saved by an earlier engine is kept and not read.
- Candle 01 is lit while `completionMode === 'saved'`.

**Her menu.** `guide.vision.myMenu.counts` is true as soon as her vision is saved and one treatment is ready, has no missing item, has a price and a visit time longer than zero. `completed` and `locked` give the same value for older readers. `canComplete` is always false.

- G.setOffering, G.removeOffering and G.useInOffering work at any time; nothing refuses an edit because a menu was finished.
- G.completeMenu(plan) and G.unlockMenu(plan) change nothing. A `menuDoneOn` or `blanks.menu_reopened` saved by an earlier engine is kept; `completedOn` still reads `menuDoneOn`.
- Candle 02 is lit while `counts` is true. The review steps for Services and My Menu are gone from the candle card.
- Money: `money.review.paused` is always false. While nothing counts yet the projection is `'editing'` with its live `draft`, as before.
- Service Safety: `binder.locked` is `!counts`, and `binder.editing` is always false.
- G.saveProfits(plan, knowledge, changes) writes the prices and times and no longer unlocks or relocks the menu.

**Screens (ChatGPT's, changed by Claude for this build).** Services shows her saved vision with Adjust, the pencil on each pick and "+ Add or edit services"; its main button goes to My Menu. My Menu is always the working menu; the payback slip and "Candle 02 · Menu ready" show once it counts; a treatment still missing a price or time is named once with the way to it. The lock seal, "Unlock to edit", "Complete and lock my menu", "Build my menu" and the unlock animation are removed, and every "lock" or "seal" in the copy now says what to do instead.

## Build 156: the pace weighs the work

Build 156 uses engine 1.8.44, guide 45 and plan format 15. Nothing new is saved. On December 8 the founder saw "On track · 1 week to go" three days before her launch with 0 of 7 candles lit, and asked that the engine weigh all the tasks, with best-guess estimates, and be more conservative than eager.

**guide.pace** is `{ status, text, weeksBehind, weeksShort, overdue, neededDays, daysLeft, slackDays, estimated, action }`.

- `status` is `'none'` (no date), `'behind'`, `'on-track'` or `'ahead'`. `'tight'` is no longer a pace status; `guide.feasibility` still says when her date is tight.
- `neededDays` is the weight of every required task still open: hands-on minutes at `connect.roadmap.pace.minutesPerDay` (a task is at least one day; a task without minutes counts `paperworkMinutes`), plus its outside wait (the days she was told less the days gone, or `waitDays` for its kind when nothing was told, and then `estimated` is true). Tasks that wait on others are chained, the longest chain counts, and all her hands-on days back to back must also fit. The larger of the two, plus `bufferShare`.
- Behind: something she committed to is past (`weeksBehind`), her date has passed or her told days put it out of reach, or `neededDays` is more than `daysLeft` (`weeksShort`). Ahead: `slackDays` is at least `aheadDays` and at least `aheadShare` of `neededDays`, or everything is done with days left. Otherwise On track.
- The numbers are planning guesses, in guide.json `connect.roadmap.pace` with a note saying so: 45 minutes a day, approvals 21 days, shipping 14, inspections 45, a quarter more for real life, Ahead at 28 days and three quarters of the work.

**Screens.** The Today Timing tile shows `pace.text` (never a fallback "On track") with `data-tone` for green Ahead and clay Behind, and the countdown in days under two weeks ("3 days to go"). The road's pace pill does the same. Profits names each treatment on her opening menu that is not counted yet (unpriced, unfinished or missing a product) under the counted cards, with its picture and one button that opens it in My Menu.

## Build 157: Add a service tiles, and six fixes from the full browser check

Build 157 uses engine 1.8.45, guide 46 and plan format 15. Nothing new is saved.

- **Ledger.** With an opening inventory, only room and skincare lines without a paid, quoted or ordered figure are placeholders. A `devices` line (a machine she picked, or one her menu uses: the Build 103 rule) keeps its row until an inventory record holds the same need.
- **Ask and wait sheet.** A reply she logged (`G.saveMilestoneAnswer` state `answered` on the waiting question) with no open follow-up keeps `stand` on `'wait'`; the waiting field is labelled `connect.sheet.copy.replyLabel` ("Their reply") and shown open, and `said.wait` is `copy.replied`. A reply never completes the task. `sheetSave` with `stand: 'none'` clears that answered entry (back to the start); My Decision Log keeps it.
- **Purchase total.** The Ask and wait sheet's done amount that completes a staged purchase step falls back to the purchase itself (`orderLine`, as `fieldOf` since 1.8.40) when Money lists her products one by one.
- **File sheets.** `connect.sheet.file['comp:waste']` gives the sharps arrangement its monthly cost box (`cost:waste`, action `quote`).

**Screens.** Add a service (ChatGPT's `menu-quick-add.js`, adapted by Claude): From Services picture tiles replace the linked-items checklist, add-ons open inline in the same card, saved items tap off through one confirm (`G.removeOffering`). `menu-drawer.js` and `follow-up.js` no longer check `myMenu.locked`. `undo-toast.js` compares against the plan as saved (the save step returns a synced copy). The profile menu has My Practice. All 39 browser walks are current and pass.

## Build 170: the audit fixes

Build 170 uses engine 1.8.46, guide 48 and plan format 15. Nothing new is saved.

- **My Decision Log.** `G.logText(entry)` reads a question she marked Need to confirm as "Asked, waiting to hear back", not a reply; the dates in "Decisions and replies, by date" read December 6, 2026.
- **Payback.** `G.menuPayback` divides by the exact visits a month and gives `estimated`.

## Build 174: My Menu and Profits

Build 174 uses engine 1.8.47, guide 48 and plan format 15. Nothing new is saved.

- **Profits default.** `G.profits(...).defaultPerWeek` is her own expected mix, else 5 visits a week, the same pace `G.menuPayback` starts on. It no longer depends on break-even, so a missing supply cost or a new bill does not move it. The Money screen no longer freezes the first default it saw: until she picks a pace, Profits follows the engine.
- **My Profits from My Menu.** The payback slip's "My Profits →" carries the pace she picked there (3, 5 or 8 a week). Profits opens on a typical week at that pace; her unsaved price and time edits stay.
- **One editor per treatment.** Every way into a treatment on My Menu (the pencil, Set price, Set time, Money's Set price) opens `menu-drawer.js`, which gains "Remove from My Menu" (one confirm, `G.removeOffering`). `facial-draft.js` stays for add-ons, packages and bundles.
- **Add a service.** The family names are the services' own names, as in Services and My Menu. When the visit time is missing, the button first reads "Set time for …" and takes her to the time box; a second tap adds it with "time later".

## Build 175: Candle 00, My Foundation

Build 175 uses engine 1.8.48, guide 49 and plan format 15. On December 9 the founder approved Candle 00 and chose to save two new answers with her other Foundation answers; what she can put into opening stays one number (Money's), after the cash she keeps aside.

- **Two new Foundation answers.** `strategy` and `priority` in `connect.foundation.fields`, both `edit: 'answer'`, written with `G.setFoundation(plan, K, id, value)` and kept as choice ids in `plan.ext.foundation`. Each field gives its words as `choices`. My Profile now counts 14.
- **The direction part** (section 3.6a): `g.direction`, her treatments in her strategy's order with one reason each for Ember. It reads `money.left`; it computes nothing new about money.
- The screens, the 8 questions and the ceremony are in `docs/contracts/candle-00.md`.

## Build 178: her account with each supplier

Build 178 uses engine 1.8.49, guide 49 and plan format 15. Nothing new is saved. On December 9 the founder asked for "an option yes no pending" on each supplier in My Suite › Suppliers.

- **The write.** `G.setSupplierAccount(plan, K, target, state, on, name)`. `target` is the supplier: its brand id (`brand:circadia`), or `vendor:<name>` for a supplier that is not in the brand list. `state` is `'yes'`, `'pending'`, `'no'` or `''` (Undo, no answer). It is the answer to the question `account` of `step:sup-apply` for that supplier, kept where every task's answers are (`plan.ext.roadmap.questionAnswers`, key `step:sup-apply#account@<target>`, label "Account open?", answer "Yes" or "No", or state `confirm` for Pending). Like those answers it stays on her device and is left out of the shareable plan.
- **Pending** schedules a check-back on the day the Ask and wait sheet calls "In a week" (`connect.sheet.check.weekDays`). It is a follow-up on `step:sup-apply` for that supplier, so Today shows it when it is due, and the step reads Applied · Waiting (the Ask and wait sheet, when it is not asked per suite, now counts every party's follow-up).
- **Yes** completes "Apply for your first supplier account", read from her answers each time: `completionSource: 'suppliers'`, `answeredBy: 'Account open: Circadia, …'`. Marking every supplier No or Undo opens the step again; her own tick still stands. The Vendors candle counts it like any finished step.
- **Unknown is not No.** A supplier she has not answered has no pill pressed and is not counted.

## Build 257: a line she picked shows in Money

Build 279 uses engine 1.8.57, guide 52, library 20 and plan format 17. Nothing new is saved. Claude wrote it after the workspace audit (December 14, 2026): the two domain steps existed only after a Google or Microsoft email choice.

- **Early steps.** An area in the guide may carry `early`: a list of step ids she may start before the decision that normally brings them. Digital lists `step:domain-pick` and `step:domain-buy`. The core places an early step after the area's own items, so a step a decision already placed keeps that place, its dates and its `decisionId`. Placed early, the step has `canWait: true`, no `decisionId`, and a date counted from today (never late unless she set her own date). On the road it is `required: false`: it holds no area, tile or candle back, and it is not on her calendar.
- **When her choice arrives.** Choosing Google or Microsoft turns the same two steps into required steps of that decision, with what she already did (done, answers, dates, the quote) kept. Choosing "something else" leaves them as early steps. A founder who had already chosen Google or Microsoft gets a guide that is identical to the one before this build (`tests/domain-early-279.test.mjs`).
- **Money.** A step that can wait brings its cost to `money.board` once she has done it (`brings` in the profits part). Before that the kind of cost stays in `money.monthly.more`, so nothing new is counted as missing and no forecast changes for a task she has not touched. A quote she enters shows at once, as any cost does. She sets a domain she will never buy aside with `G.skipCost`.
- **The domain sheet** (`public/companion/domain.js`, ChatGPT's) reads the yearly cadence from `money.monthly.more` while there is no line yet, and shows the price as unknown.

Build 257 uses engine 1.8.56, guide 51, library 20 and plan format 17. Nothing new is saved. Claude wrote it, by the founder's request (December 13, 2026).

A skincare product she picked in Services for a service she opens with, and has not put on her menu yet (state `interested`), now makes its brand's line appear in `openingOrders`, so Money, To open shows that brand's opening order with no figure. Before, the line appeared only once a product was `planned`, `owned` or `committed`, so a line she had just picked was missing from Money. The picked product is not in the order's `products` and adds no listed price: only planned, owned or committed products are counted, as before. Totals do not change; the count of amounts to add goes up by one for each such line.

## Build 255: the audit fixes (one order, counted once)

Build 255 uses engine 1.8.55, guide 51, library 20 and plan format 17. Nothing new is saved. Claude wrote the engine side after ChatGPT's audit (PR #120, `docs/audits/mvp-cohesion-253.md`); `scripts/audit-founder-cohesion.mjs` is the trace, and `tests/mvp-p0-255.test.mjs` runs it.

- **A sheet's total goes to the brand order.** On "Place your first order" and "First order terms" an amount field has `keep: { with: 'order', order: <opening order id>, settled }` and `order: { id, name }` whenever her plan has brand orders that are not inside an older whole-line order. The save writes the order itself with `G.updateOpeningInventory(`…`)`: the total is the order's `confirmedPrice`, and her Yes on "Place your first order" sets `whereStatus: 'ordered'`. Nothing is written to `need:skincare`, so Money shows one line. The order step has one box per brand order (`total`, `total-2`, …, labelled with the brand when there is more than one). Each box belongs to its order for good, so a corrected total lands on the order it names, and Yes places every order that has a figure and is not placed yet. The step completes when every order is placed. The terms step has one box, for the supplier she is asking. The terms step completes (`completionSource: 'inventory'`) when a brand order has a quote, a payment in full or is placed. An order she paid in full is shown and never rewritten from a sheet (`settled`).
- **An older whole-line order is unchanged.** When her brand orders are `coveredBy: 'line'`, both steps still write to `need:skincare`, and receiving is one `delivery:skincare` row.
- **Receiving.** The rows of "Receive and check your first order" are the products of the brand orders she placed, one row each (`inOrder: true` until it arrives). Arrived writes `ordered` then `at_home` on that product, so the day is kept; taking it back leaves it `ordered`.
- **The ledger.** For an opening order, part payments that reach her budget or a listed sum do not make the line paid: it reads `part-paid` with `note: 'whole-amount-needed'` until a quote or a payment marked as the whole order says so. In `profits`, a deposit on an order with no figure keeps the row `missing`, and `remaining` is null.
- **The Blueprint.** "Monthly costs" and "Break-even" use Money's own figure (`money.board.monthly.total`, with "est." when an estimate is in it), so the Binder and Money agree. The item-by-item money lines carry `detail: true`; after them comes one line per brand order with the amount Money counts ("budget" when it is her budget). A product inside an order reads "In the <brand> opening order" instead of "Amount needed".
- **Privacy: `ownIds`.** A part may declare `ownIds: { prefix, rest }` for ids it builds from her words. `G.shareable(`…`)` rewrites each such id to `<prefix>n--<number>` everywhere in `ext`, so her words cannot be read back from an id in the online copy. The plan on her device is not changed. The `inventory` part declares it for `custom:line-`, and the shared name of such an order is "Your brand opening order".

## Build 250: one opening order per skincare brand

Build 250 uses engine 1.8.54, guide 51, library 20 and plan format 17. The founder approved the saved opening budget on December 13, 2026, for the test site only. Claude wrote it.

The `inventory` part also gives `openingOrders`: her opening orders, one per skincare brand, read every time from her vision, her opening list and her ledger. Nothing in it is saved.

- **Which orders.** Every skincare line of her opening vision has one: a skincare brand she picked for a service she opens with, the brand of a product she plans to use or owns for one, or, for products of her own, the brand words she typed (`custom:line-<her words>`). An order she added in Money (`manual`) and an order with something of hers on record (a quote, a payment, an order placed or received) stay when her vision changes. A budget alone for a brand she took out waits, unseen, until she picks the brand again.
- **Each order.** `id` (its record id, `vision:brand:<brand id>` or `custom:line-...`), `line` (its Money line, `inv:<id>`), `brand`, `name`, `label`, `service`, `inVision`, `manual`, `budget`, `quote`, `paidInFull`, `status`, `receivedOn`, `placed`, `products[{ id, name, owned, separate, estPrice }]`, `listed` (the sum of the listed prices of the products in it, only when every one has a price that can be checked, with `source`, `sourceUrl` and the oldest `checkedOn`; otherwise `null`), `coveredBy` (`'line'` when an order for her whole skincare line, placed, quoted or paid before Build 250, already counts it and it has nothing of its own) and `terms` (the brand's account, ordering hint, source and the day it was read).

**What is saved (plan format 17).** On an order's record in `plan.ext.inventory`: `budget`, her opening budget (more than $0), and `manual`, true for an order she added in Money. In `plan.ext.ledger`: payments toward an order, under its Money line `inv:<record id>` (payments and settled only). A plan is level 17 only once it holds one of these.

**Writes.**

- `G.updateOpeningInventory(input, id, { budget })` sets her budget, and `{ budget: null }` clears it. `{ confirmedPrice }` is the supplier's quote, as before.
- `G.updateOpeningInventory(input, id, { manual: true, budget, name })` adds an order: `id` is `vision:brand:<a skincare brand id>`, or `custom:line-<her words, lower case with dashes>` with `name`. `{ remove: true }` takes an order she added off again, unless she paid toward it or placed it.
- `G.payCost(plan, K, 'inv:<id>', { id, amount, on, settles })` records a payment toward an order and `G.unpayCost` takes one back. `G.setCost`, `G.skipCost` and `G.startCost` refuse an order's line: its budget and quote are on the order.

**Money.**

- One line per order, with `openingOrder` on the line and on its row. The figure is the quote, else her budget, else `listed`, else unknown (status `missing`), never $0. A row keeps the order's figure when she has paid part of it; `openingOrder.paid` and `openingOrder.remaining` say what she paid and what is left.
- A product in an order has no line of its own. One she owns, or quoted or paid for apart from the order (`separate`), keeps its line, so a starter bundle or a single product bought apart is counted once.
- A budget marks nothing ordered, received or owned.
- To open splits what Services brings into `skincare` (Professional skincare: each order, and skincare outside one), `equipment` (Treatment equipment: machines and tools, with `parts` per treatment) and `services` (For your services: supplies). All three are chapter 01 Services.
- The opening-list summary (`selectInventorySummary`) keeps orders off her list: `items` and `groups` are bottles and gear (Opening inventory, My Suite, the binder), and the new `orders` list carries each shown order's row, with `order` and its amount. `total`, `missing` and `unpriced` still count an order once. A product inside an order has `covered` (no amount is asked for it) and `orderPlaced` (its order is placed, so the shelf sheet locks the row). The shelf sheet (`step:sup-list`) leaves orders out. An order whose products are all on her shelf, with no budget, quote or order of hers, does not hold "Place your first order" open.

`tests/brand-opening-orders-250.test.mjs` holds each case.

## Build 247: break-even and recovery in the calendar forecast

Build 247 uses engine 1.8.53, guide 51, library 20 and plan format 16. Nothing new is saved. ChatGPT wrote it (PR #117); Claude reviewed it.

`G.calendarProfits(guide, options)` gives six more fields, all from the visits of the month it projects, so they agree with its `profit`:

- **`breakEvenVisits`**: visits a month that cover the known monthly bills at this month's mix, rounded up. `0` when the known bills are $0. `null` while a projected treatment has no supply cost, there are no known bills, or the month has no visits or no money left per visit. With bills still to add it covers the known ones only (`fixedMissing` says how many are missing).
- **`openingTotal`**: the To open total (`guide.money.board.setup.total`; owned items count $0), or `null` when no opening line has an amount. **`openingMissing`**: opening lines with no amount. **`openingEstimated`**: true when the opening total includes an estimate.
- **`paybackStatus`**: the first thing that stops a recovery estimate, in this order: `visit-cost` (a projected treatment has no supply cost), `monthly-bills` (no known bills, or one is missing), `opening-costs` (no opening amount, or one is missing), `no-investment` (opening total $0), `shortfall` (profit $0 or less), else `ready`.
- **`paybackMonths`**: `openingTotal / profit`, in months, only when `ready`; otherwise `null`. An unknown cost is never counted as $0.
- **`estimated`** now follows only the treatments with visits in that month (before, the weekly mix).

The Money screen reads these in `money-ledger.js` (`monthResult`, `paybackCard`). `tests/monthly-profits-refinement.test.mjs` holds each case.

## Build 240: suggested everyday supplies

Build 240 uses engine 1.8.52, guide 51, library 20 and plan format 16. One slice is new in a saved plan: `plan.ext.supplies`, kept by the new `supplies` part. A plan is level 16 only while she has ticked or set aside a suggestion, and returns to its earlier level when she clears them. The founder approved it for the test site on December 12 ("for now"). The whole contract is [supplies.md](supplies.md).

- **What it is.** Fourteen generic things a treatment room uses up (cotton rounds, gloves, hand soap), as suggestions. Not inventory records: no price, no quantity, no vendor, no date, no line in Money, and no part of her roadmap or her readiness.
- **Reading it.** `g.supplyList` is `{ rows, hidden, covered, total, have }`. A row is `{ id, name, group, art, have }`: `group` is `essentials` or `cleaning`, `art` is a picture path under `/images/`. `hidden` are the ones she set aside, each with the tick it comes back with. `covered` are ids left out because a product of her own has the same name: her record is the one row.
- **Writing it.** `G.setSupplyHave(plan, K, id, true)` ticks a suggestion and `false` unticks it. `G.setSupplyHidden(plan, K, id, true)` sets one aside and `false` brings it back. An unknown id, or a value that is not true or false, changes nothing. A suggestion that is set aside cannot be ticked.
- **What is saved.** `have` and `hidden`, two lists of fixed ids (`sup:cotton-rounds`). None of her words. An empty slice is not kept.
- **What leaves her device.** The same two lists. `tests/supplies-240.test.mjs` proves each line here.

## Build 233: a product's skin focus, plain line and usage role

Build 233 uses engine 1.8.51, guide 51, library 20 and plan format 15. Nothing new is saved and no number changes.

- **`focus` on a product** is one or two of `general`, `acne`, `hydration`, `aging`, `brightening`, `barrier`, the leading one first; `general` stands alone. The screens call `aging` "Wrinkles" and `barrier` "Barrier Restore". A product in her collection (`vision.collection.byService[].items[]`) now carries `focus` too.
- **`summary`** is one plain line of ours for the product's card, `''` until the library has one. The maker's own line stays in `purpose`. The card shows `summary`, else the first sentence of `purpose`.
- **`usageRole`** is `backbar`, `retail` or `both`; `backbar` when the library does not say. Nothing reads it yet: it is there for a later Retail shelf.
- **Price.** Unchanged, and this is the rule the screens rely on: `price.kind` is `retail` (a number, `reference: true`, never her cost), `wholesale` or `regular` (a number), or `account`, `quote`, `unknown` (no `amount` at all, never 0). `tests/library-20.test.mjs` holds the last one.

## Build 227: Quick add names, and a Services candle that follows her vision

Build 227 uses engine 1.8.50, guide 50, library 19 and plan format 15. Nothing new is saved.

- **`quick` on a treatment.** A treatment in the guide may say `quick: false`. `vision.services[].treatments[].quick` is then false, and her menu's Quick add row leaves that name out unless she already chose it. The treatment stays in the library with its needs, prices and add-on ideas. Today `trt:led` (an add-on) and `trt:microdermabrasion` (exploration only) say it. A value that is not true or false fails `G.validateKnowledge`.
- **Names.** `trt:acne` is "Acne facial", `trt:hydro` is "Hydro facial", `trt:dermaplaning` is "Dermaplane facial". `trt:anti-aging` ("Anti-aging facial") is new: we have not researched what it needs, so it carries no needs and no prices, and its picture is the Facials scene until one of our own is reviewed.
- **The Services candle** (section 3.7): lit only while her saved vision is still complete. On December 11 the founder removed every product from a lit vision and My Road still said Completed: "all these cards need to be attached to real outcomes".

## Build 281: saved task answers, renewals and searchable answers

Build 281 uses engine 1.8.58, guide 53 and plan format 18. The founder approved the saved data for the test site on December 14, 2026. A plan is level 18 only once she has saved a task answer in the new slice or a renewal; every older plan keeps its level and reads as it did.

**Why.** Each workspace sheet had begun to keep its own answers in its own way. From here a task's answers are named in the guide and saved through one door, so Insurance, Suite rental, Vendors and the rest of the 73 tasks save, read, finish and search the same way.

### The `facts` part: `guide.taskFacts`

A task (a step, a decision or a record on file) may list **fields** in `knowledge/guide/guide.json` under `connect.facts.tasks`. A field has an id, a label, one of five kinds (`pick`, `words`, `money`, `date`, `yesno`) and **one home**. An answer is never copied to a second place.

| Home in the guide | Where the answer is kept | Written with |
| --- | --- | --- |
| none | `plan.ext.facts` | the part's own write |
| `{ "answer": "<question id>" }` | the answer the task's sheet already saves (`roadmap.questionAnswers`) | `G.saveMilestoneAnswer` |
| `{ "cost": "cost:<id>", "as": "quote" }` | her number on that Money line | `G.setCost` |
| `{ "cost": "cost:<id>", "as": "payment" }` | one payment toward it, named after the task | `G.payCost` |
| `{ "cost": "cost:<id>", "as": "renewal" }` / `"renewalOn"` | what renews under the line, named after the task | `G.setRenewal` |
| `{ "comply": "comp:<id>", "as": "renews" }` | the renewal date of that record on file | `G.setComply` |
| `{ "step": true }` | the step itself: yes marks it done | `G.setStep` |

**Reading.** `guide.taskFacts` is `{ tasks: { '<task id>': view }, list[], answered }`, with only the tasks in her plan. `G.taskFacts(guide, taskId)` gives one view, or null:

- `fields[]`: `{ id, kind, label, hint, value, text, state, home, options[], other, next }`. `value` is the answer as saved (null when open). `text` is the answer in words a screen or search can show: the option's label, `$24`, the day as saved, `Yes` or `No`. `state` is `answered` or `open`. `home` is `facts`, `answer`, `money`, `record` or `step`. `next` is true on the first open field.
- `options[]` (a pick): `{ id, label, link, source, checkedOn }` from the guide. An option with a link says where it was read and on which day. An option never carries a price, and the validator refuses one that does. `other: true` lets her name something that is not on the list, in her own words.
- `records`: null, or `{ label, max, canAdd, chosen, needsChoice, items[{ id, chosen, fields[], answered }] }` when the task keeps the same few fields more than once (two quotes, two suites).
- `done[]`, `missing[]`, `complete`: the guide says which fields finish the task (`done`, with `choice` when a record has to be chosen). `complete` is true when none is missing. **It never ticks the task.** Finishing stays her tap, through the write the sheet already uses.

**Writing.** Each returns a new plan. A value that does not fit its kind, an unknown task or an unknown field changes nothing.

- `G.saveTaskFact(plan, K, taskId, fieldId, value, asOf, recordId)` sends one answer to its home. `''` or `null` forgets it. A pick that allows `other` takes `{ option: 'other', words: '...' }`. With `recordId` it saves a field of that record and makes the record when it is not there yet.
- `G.addTaskRecord(plan, K, taskId, recordId)`, `G.removeTaskRecord(plan, K, taskId, recordId)`, `G.chooseTaskRecord(plan, K, taskId, recordId, asOf)`. When the guide names a cost for the choice (`records.choose`), the chosen record's amount goes to Money: as her quote, or as what renews under the line.
- The part's own writes are `G.setFact(plan, K, taskId, fieldId, value, recordId)`, `G.addFactRecord(plan, K, taskId, recordId)`, `G.removeFactRecord(plan, K, taskId, recordId)` and `G.chooseFactRecord(plan, K, taskId, recordId)`. A screen uses the four above; these keep only what has its home in the slice.

**The four safeguards.**

1. **More than one record per task.** `records` in the guide, up to `max` (8 at most). Each has an id she or the screen gives (`r1`, `suite-a`).
2. **Explicit completion.** `done` in the guide. Nothing is inferred from a payment or a note.
3. **No double saves.** A field has one home, so saving it twice is one answer. A record id that is already there adds nothing. A payment is named after its task, so a second tap, a retry or a correction is the same payment.
4. **Old plans and past payments stay.** Nothing is migrated or rewritten. A payment made before this build keeps its id and its place in `money.verified.receipts`.

**What leaves her device.** `words` (her own words, and what she typed for "other") never do. Option ids, numbers, days and yes or no may. An answer whose home is somewhere else follows that home's rule: a milestone answer stays on her device, a Money amount is shareable.

**The first definitions** are the two web address tasks (`step:domain-pick`, `step:domain-buy`) and the three insurance records (`comp:pro-liability`, `comp:malpractice`, `comp:business-liability`). "Where you bought it" is a pick with no options yet and `other` on: the list of registrars and their sources is ChatGPT's to research. The labels are plain first drafts and are ChatGPT's to refine with each workspace.

### Renewals in Money (the `ledger` part)

A recurring cost may keep what renews under it: `plan.ext.ledger.costs[id].renewals = [{ id, amount, on }]`. `id` names the bill (the task that recorded it, or `main`), so one line can hold several: two insurance policies are one Insurance line.

- `G.setRenewal(plan, K, costId, { amount, on }, renewalId)` saves or changes one. A field left out is kept, `''` or `null` forgets it, and a renewal left with neither is removed. A cost paid once, a monthly line from her list and an opening order have no renewal.
- A Money line carries `renewals[]` (`{ id, amount, on }`, soonest first, `amount` null and `on` '' when unknown) and `renewalDue` (the next one with a date, or null).
- **The Money rule.** On a line billed by the year, the renewal amounts are what she plans for: their sum is the yearly figure (`billed`), `amount` is that divided by twelve, `evidence` is `quote` and `note` is `renewal-price`. What she paid so far stays a receipt in `money.verified.receipts`. Before this build a first payment took the place of the yearly price: $12 paid toward a $24 domain planned $1 a month, and changing the quote changed nothing. A line with no renewal amount reads exactly as before, on `money.monthly`, `money.verified` and `money.board`.

### One event per renewal (the `calendar` part)

A renewal with a date is one `renewal` event. Its `uid` is made from the Money line and the renewal's id, so a new date moves the same event. `ref` is the Money line (`cost:domain`). A line she set aside has none. Records on file keep the renewal events they had.

### Search finds her answers (the `search` part)

`G.search` gives a new kind of result, `answer`: one row per answered field and per answer a task sheet saved. `title` is the question, `preview` her answer, and `action` is `open-step` for the task it belongs to. Her own words are only in the plan on her device, so only her device finds them. Nothing new is saved for search.

## Build 282: the order of a few tasks, and one reading of an expired record

Build 282 uses engine 1.8.59, guide 54 and plan format 18. Nothing new is saved: the same plan is read a new way. The `roadmap` part does all of it.

### A choice may name what usually comes first

A step could already say `after: [ids]`. A choice (`decisions[]`) can now say it too, with the same meaning and the same check (`npm run guide:check` refuses an id that does not exist, and an order that goes round in a circle). It fills `waitsOn[]` and `headsUp` on the choice. It is a heads up, **never a lock**: `G.choose` still takes the choice at any time. Today offers a task only when nothing it usually follows is open, so the choice shows once those are done.

Three lines of the guide use it in this build:

| Task | Now usually comes after | Why |
| --- | --- | --- |
| `dec:room-buy` (How will you furnish the room?) | `step:space-included` | What the rent includes decides what she buys |
| `step:room-measure` | `step:space-tour` | She measures a room she has seen |
| `step:booking-pay` | `step:bank` and `step:booking-start` | Payments are connected inside the booking tool |

### An expired record is open again

A record on file (`plan.comply[id].status === 'onfile'`) whose renewal date has passed was already read as needing attention by `guide.comply[].expired`, `guide.complySummary`, Service Safety and the sheet. On My Road it still read as done. Now its roadmap item reads:

| Field | Value |
| --- | --- |
| `done`, `state` | `false`, `'open'` |
| `expired` | `true` (a new field on every roadmap item; `false` for everything else) |
| `how`, `whyFirst` | `connect.roadmap.copy.expired` |
| `wait.state` | `'over'`: the wait of her first application is not asked again |
| `waitsOn` | `[]`: what came before it happened long ago |
| `rank` | First. It leads `guide.recommended`, so Today offers it first |

A new renewal date (`G.setComply(plan, K, id, 'onfile', date)`, the write the sheet already uses) closes it again. A record with no date stays on file. The step that checks her records (`recordsStep`) already opened again for an expired record; that has not changed.

## Build 284: Money asks once

Build 284 uses engine 1.8.60, guide 55 and plan format 18. Nothing new is saved: her review is still `plan.ext.visit.review = { on, rev }`, read a new way. The founder's decision, December 14, 2026: review once and the candle stays lit; numbers update on their own with a quiet "Updated since your review" note; Money comes back to Today only when she goes over her budget; missing costs stay visible and never interrupt her.

### `g.money.review`

| Field | Meaning |
| --- | --- |
| `rev`, `reviewedOn`, `canReview`, `paused`, `message` | As before |
| `current` | Nothing has moved since her review (as before) |
| `reviewed` | She has reviewed once, and there is still something in Money. This is what lights Candle 03 |
| `changed` | Her numbers moved after her review. A quiet note in Money, never a task |
| `over` | Dollars her To open total is past her opening budget; `0` when she is within it or has given no budget. The total is the one the To open tab shows (`money.board.setup.total`: her amounts and the sourced estimates), else the ledger's known costs |
| `stale` | **New meaning.** `changed` and `over > 0`: the one case where Money asks for her again. Reviewing again settles it |

The `visit` part gives the record; the `profits` part finishes `over` and `stale`, because it is the part that knows the To open total.

### The candle and Today

- `g.candles` Money: `lit` once `reviewed`, and it stays lit. `note` is `reviewed` (nothing moved), `updated` (numbers moved) or `over` (they moved and the plan is over her budget). It is `ember` only before her first review.
- `g.homeJourney.attention`: `null`, or a card in the shape of `homeJourney.next` for a lit chapter that needs her once more. The only case today is Money when `review.stale`. Its words are `connect.candleFocus.next.money.over`. Today shows it ahead of `next`; `next`, `suggested`, `lit` and `planningComplete` do not change, so My Road keeps its own "Up next".
- The card "Your numbers changed. / Review updated numbers" (`candleFocus.next.money.changed`) is gone.

### Screens that read it (three small edits in this build)

| Screen | Reads | Shows |
| --- | --- | --- |
| Today (`public/companion/today.js`) | `homeJourney.attention` | The Money card, after a due item and before the road's next step |
| Money, To open and Monthly (`money-ledger.js`) | `review.reviewed`, `.changed`, `.stale` | A small line above the bottom card: "Updated since your review on {date}." with a text button "Mark reviewed", or the over-budget sentence. The big "Mark numbers reviewed" button shows before her first review and when `stale` |
| Money, Profits (`connected-milestone.js`, `ui.review`) | the same | The same sentences in the "Review my numbers" box |

### Known limit

Nothing remembers how far over her budget she was when she reviewed, so while she stays over, a later change asks once more. Remembering that amount would be one new saved number (plan format 19) and is the founder's decision.

## Build 285: the medical oversight question first

Build 285 uses engine 1.8.61, guide 56 and plan format 18. Nothing new is saved. The founder's decision, December 14, 2026: prioritize oversight for the providers and treatments it applies to; recalculate when her role or services change; leave other founders' journeys as they are; let her keep working on other tasks while she waits for an answer.

### Three lines of the guide

`dec:medical-oversight` ("Who confirmed your medical oversight plan?") is on a plan only when her opening treatments include microneedling, injectables or a device (its own `appliesWhen`, unchanged). These now usually come after it:

| Task | `after` now |
| --- | --- |
| `step:biz-register` | `dec:medical-oversight`, `dec:biz-help`, `step:biz-name` |
| `comp:malpractice` | `dec:medical-oversight`, `step:biz-register` |
| `comp:pro-liability` | `dec:medical-oversight`, `step:biz-register` |

An `after` that names an item she does not have is ignored, so a founder with facials only has exactly the order she had (tested against the guide without the three lines). For a nurse with injectables the question moves from 25th of 41 to 3rd. The order is worked out from her answers and her menu on every build of the guide, so adding or removing a treatment moves it at once.

It is a heads up, **never a lock**: she can register or insure first, and the row says "Usually done after ...".

### The question can wait for an answer

`dec:medical-oversight` is in the roadmap part's `FOLLOW_UP` list, so `item.canFollowUp` is true and `G.scheduleCallback(plan, K, 'dec:medical-oversight', date, subject)` is accepted. With a follow-up date the item is `waiting`: Today moves on to the next task that waits on nothing, and brings the question back the day the follow-up is due. The three tasks above keep their "usually after" line until she answers.

### Wording

The question and its two answers are unchanged. The app does not decide who may oversee what: the task points her to her state board, her insurer and her adviser.

## Build 286: Money remembers how far over she was

Build 286 uses engine 1.8.62, guide 56 and plan format 19. The founder's decision, December 15, 2026, for the test site.

| Her plan | What Money does |
| --- | --- |
| Goes over her opening budget for the first time since her review | The Money card is on Today (`stale`) |
| She marks her numbers reviewed | The dollars over are saved as `ext.visit.review.over`. Today lets go |
| Still over, and by less than another 5% of her opening budget | The quiet note in Money. Nothing on Today |
| Over by at least another 5% since that review | Today asks once more. That review becomes the new mark |
| Within her budget again, or no budget | `settled`. `G.settleReview` forgets the amount, so the next time counts as the first |

The candle is lit in every row. The 5% is `ASK_AGAIN` in `engine/parts/profits.js`, taken from `plan.capital` as it stands. Her budget at the time of the review is not saved, so a budget she edits moves the 5% with it.

**Saved data.** One number, only when she was over at her review. A plan is level 19 only while that number is kept; every other plan keeps its level. A review saved by Build 284 or 285 has no amount: her next change while over asks once, and that review keeps it.

A guide is read without writing, so the app clears the amount: `save()` in `public/companion.js` calls `G.settleReview(engineInput())` on every save. A new way to save her plan must call it too.

## Build 304: her 90-day program in her plan

Build 304 uses engine 1.8.63, guide 56 and plan format 20. The founder approved saving her program in her plan on December 28, 2026, for the test site only. Claude wrote it.

Build 303 kept her place in "Before you're ready" in a note beside her plan, on one phone. The new `program` part (`engine/parts/program.js`) keeps it in her plan, so it follows her.

**The part does not hold the curriculum.** The 47 modules, their questions and every word she reads stay in `public/companion/program-data.js`. The part keeps only her side. A new module needs no engine release.

### `guide.program`

| Field | What it is |
| --- | --- |
| `started`, `startedOn` | Whether she has begun, and the day she began (`''` until then) |
| `day` | The day of her 90 she is on, counted from `startedOn` to `asOf`: 1 on the first day, 0 before she begins. It keeps counting past 90 |
| `picks` | `{ <key>: n }`. The option she tapped for a question, as its **position** in that question's list in `program-data.js` (`PICKS`, or `QUESTIONS` for a key that starts with `q.`) |
| `done` | The module ids she finished, in the order she finished them |
| `chal` | `{ <module id>: { state: 'done', mode, on } }` or `{ state: 'later' }`. `mode` is `video`, `voice` or `photo` |
| `use` | `{ <product type>: { mode: 'both' or 'one', ml } }`. Module 23: how she uses the bottles she kept for one step, and the millilitres one facial uses |
| `checkins` | `[{ day: 30, 60 or 90, on, picks }]`, one for each day, the last one she gave |
| `posts` | `{ <module id>: { tone, aud, lines[], cap } }`. `tone` and `aud` are positions. `lines` and `cap` are her words |
| `words` | `{ <key>: text }`. What she typed: a detail for her story, the email to her board |
| `vals` | `{ <product id>: { p, z, u } }`. A price or a size she typed for a product in a lesson. 0 means she cleared it, so it is unknown |

### One write

`G.setProgram(plan, K, next)` replaces her program with `next`. The part checks it field by field and keeps only what fits: keys of lower-case letters, whole numbers, real dates, the few known words, and text cut to a limit with `<`, `>` and control characters taken out. A value that is not an object changes nothing. An empty object takes her program out of her plan.

The screens call it through the host, quietly: `host.change(plan => G.setProgram(plan, knowledge, next), true)`. A tap saves at once. Typing saves 400 ms after she stops, and when the page is hidden.

### What leaves her device

| Part of her online copy (`G.shareable`) | Stays on her device |
| --- | --- |
| `startedOn`, `picks`, `done`, `chal`, `use`, `checkins`, a post's `tone` and `aud` | `words`, `vals`, a post's `lines` and `cap` |

A tapped answer is saved as a position, never as its words, so nothing she typed can ride along in it. On another device a post is written again from her taps; the words she changed are on the device where she changed them.

**Because answers are positions, the lists in `program-data.js` only grow at the end.** Never reorder or remove an option in `PICKS` or `QUESTIONS`: a saved position would then mean a different answer.

### Saved data and level

One slice, `plan.ext.program`, each field only when it holds something. A plan is level 20 only while it holds her program; every other plan keeps its level. Nothing in it reaches her money, her menu, her road or her opening date: with and without a program the rest of the guide is the same (`tests/connected-program.test.mjs`).

Build 303's device notes (`mm-program-v1`, `mm-program-sample-v1`) are read once, moved into her plan with the first save, and then removed.

### To extend

A new answer that is a tap: a new key in `picks`, no change to the part. A new thing she types: a new key in `words`. Only a new shape needs a field in the part, a line in `clean`, a decision in `share`, and the founder's word, because it is saved data.
