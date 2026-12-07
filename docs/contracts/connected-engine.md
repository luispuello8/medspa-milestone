# The connected engine: one plan behind Today, Services, My Menu, Money and My Milestone

Claude, December 3, 2026, for the founder and ChatGPT. **The founder said go on December 3. The engine side is built (engine 1.8.0): see [section 14](#14-as-built-engine-180-claude-december-3) and the working reference, [engine-parts.md](engine-parts.md). The screens are not built.** Sections 1 to 13 are the proposal as it was agreed, kept as written. This page consolidates the seven briefs and sixteen pictures the founder sent on December 3 into one place, and checks each idea against what the engine does today (engine 1.7.32, test Build 76). ChatGPT’s implementation review revises sections 6 and 8 for joint agreement before runtime work. The [execution report](../connected-launch-execution.md) includes measured behavior, acceptance fixtures and proposed decisions.

- The pictures: [design/reference/connected-engine/](../../design/reference/connected-engine/README.md)
- The briefs, word for word: [briefs.md](../../design/reference/connected-engine/briefs.md)

Services and My Menu are final at Build 76. Nothing here changes them except to connect them to another tab.

## 1. The idea

She makes each choice once. Every choice writes a task, a number or a section of her plan somewhere else, and she never types the same thing twice.

Four workspaces are four candles: 01 Services, 02 My Menu, 03 Money, 04 Milestone. The questionnaire becomes **Foundation**, a pill in the header she can reopen. **Today** shows only this week. The payoff is a business plan she never had to write: the **Launch Blueprint**.

The diagram ([picture 16](../../design/reference/connected-engine/16-connected-engine-diagram.jpg)) names the parts:

| Four inputs | Three engine rules | Three outputs |
| --- | --- | --- |
| Foundation, Services, My Menu, My Milestone | 1. Schedule backwards from her opening date. 2. Skip what she already has; add safety items for what she chose. 3. Keep one-time setup costs apart from monthly costs, and work out break-even | Today, Money, the Launch Blueprint PDF |

## 2. What is settled, screen by screen

Where the briefs differ, the later one wins. The picture numbers point at the current version.

**Tab bar:** Today, Services, My Menu, Money, My Milestone. My Milestone takes My Practice's place.

**Header:** her name and role on the left; `Foundation 7/12 ✓` on the right, which reopens the questionnaire. Nothing she answered there is asked again.

**Today** (pictures 03, 12)
- A compact dark card: `Target launch: March 11 · 14 weeks out`, four candles, "Tap any candle to jump to that workspace".
- A pace pill on that card: sage `On track`, or sand `Pace: 1 wk behind` with "adjust my launch date". Never red.
- One weekly card with two states. **My desk this week**: the two or three steps she put there, each with a date and calendar control. **Suggested next · nothing assigned yet**: the one recommended step, its reason, and `Assign to My Desk`.
- `Pull any task from My Milestone` opens the Customize This Week sheet (picture 05): filter by tile, `Add to Week`, `Save My Week (2 tasks)`.
- Paid-help placements in these reference pictures are deferred by the founder (§10).
- The Launch Blueprint card, once it unlocks.

**My Milestone** (pictures 09, 07, 08, 10)
- A two-part switch: `Launch Milestones | Service Safety (3)`. No row of pills that scrolls sideways (pictures 02 and 04 are replaced).
- A fixed 2x2 grid: **Business & Insurance**, **Space & Room**, **Vendors & Backbar**, **Booking & Opening** (Build 121 names and order; before that, Digital & POS then Vendors & Supplies, with the same tile ids `digital` and `vendors`). Each shows progress and turns sage when complete. Tap a tile to see only its steps; `Back to Recommended` returns.
- Below it, **Recommended order**: the first card is `Recommended next` with a "Why first" line. Every other step has `Add to Week`. A step whose prerequisite is open shows a one-line "Heads up", and she can still add it.
- Space & Room opens in two groups: Location & suite setup, Treatment room gear.
- `Completed & Credited Steps (8)` is a drawer at the bottom. Steps credited from Foundation say so.

**Service Safety** (picture 11)
- One card per service she chose, each with its readiness items. An item two services share (sharps) is checked once and shown as shared.
- A banner: general readiness, not legal advice, confirm with her state board.
- An item that is also a milestone step (waste hauler) is one item in both places.

**Money** (pictures 13, 14, 15)
- **Day-1 startup setup**: one total. Opened, its lines are grouped by where they came from (From My Milestone, From Services, Credited from Foundation), each Paid or Planned, with `Add custom quote or receipt`.
- **Monthly overhead**: one total and a three-part ring (Space & Insurance, Software & POS, Skincare & Waste).
- **Weekly Client Simulator**: a slider of visits per week, the modeled average visit from her locked menu, break-even visits and estimated monthly operating profit.
- Checking off a cost-bearing step offers **Confirm actual setup cost**. A confirmed payment updates the linked expense. Keeping the estimate leaves its evidence unchanged.

**Launch Blueprint** (picture 06)
- A card on Today once Services, My Menu and Money have something in them.
- Five sections: studio concept and what she owns; clinical vision and suppliers; menu and package pricing; startup budget and break-even; tech and launch roadmap.
- Download or explicitly email the PDF. The pictured review offer is deferred (§10).

**Candles**
- Three states: unlit, ember (something started or assigned), full flame (complete).
- When she finishes a step it slides to Completed and the next one moves into Recommended next.

## 3. What the engine already has

Checked on engine 1.7.32 with the sample founder.

| Need | Where it is today |
| --- | --- |
| Steps with a date, minutes, done, moved, overdue, a link and a note | `guide.areas[].steps[]`; `G.setStep`, `G.moveStep`, `G.noteStep` |
| Steps credited from her questionnaire | `step.fromAssessment` |
| Her opening date and weeks left | `guide.openingDate`, `guide.weeksToOpening`, `guide.openingAssumed` |
| A pace sentence | `guide.timing { status, text }` |
| What is due this week | `guide.thisWeek[]`, `guide.events[]` |
| A calendar file she can add to her phone | `G.ics` (a file, made once; not a live link) |
| Candle 01 and Candle 02 complete | `G.completeServiceVision`, `G.completeMenu`, and their unlock functions |
| Locked menu prices | `guide.vision.lockedRates` |
| What she owns, taken out of what she must buy | her answers and `guide.shop` |
| A purchasing ledger | `guide.money`: `spent`, `quoted`, `planned`, `subscriptions`, `monthlyPlan`, `estimates`, `capital`, `left` |
| Overhead and break-even from her own numbers | `G.simulate` |
| Revenue by number of visits; product refills by sales | `G.scenario`, `G.refillForecast` |
| Licence, insurance and similar items by role and state | `guide.comply[]`, `G.setComply` |
| A PDF report | `public/launch-pdf.js`, `public/launch-report.js`, `public/launch-guide-report.js` |

## 4. What is missing, by engine rule

**Rule 1, the backwards scheduler**

1. **Steps are dated forwards, not backwards.** Each step's date is her start date plus a fixed number of days, capped at her opening. In the sample, "Tell people you are open" falls on December 13 for a March 11 opening. The design needs dates counted back from the opening date using lead times.
2. **No recommended order.** There is no rank across areas, no "why first" text, and no record of which step another step waits for.
3. **Areas lock.** Branding is locked until Digital is done; Opening is locked until five areas are done. The design says warn and never block.
4. **No "this week" she chose.** `assignStep` records who does a step, not when. Nothing holds her desk.
5. **Pace is a sentence.** There is no count of weeks behind.
6. **Seven areas, four tiles.** Business, Space, Digital, Branding, Suppliers, Room, Opening have to map onto the four tiles. Branding and Opening have no tile in the pictures.
7. **Four workspace candles do not exist.** Today's candles are the seven areas. Services and My Menu have a complete state; Money and Milestone do not, and nothing has an ember state.
8. **No live calendar.** "Synced to Cal" and "Calendar Sync ON" need a Google sign-in and a two-way link. Only the file exists.

**Rule 2, smart skip and safety**

9. **Skips are partial.** Owned items and questionnaire answers already credit steps. "Booking software with its own site skips the website step" and "a medical service raises the software requirement" are not rules today.
10. **Service Safety needs its detailed item mapping.** Existing service-aware rows already respond to opening intent: in a Build 76 fixture, opening Injectables added scope and waste records, and moving it to Considering or For later removed those active rows. Reuse that behavior and issue #30 research. Add reviewed mappings for the detailed tasks and shared actions promised by picture 11.

**Rule 3, the two-pipe ledger**

11. **Steps carry no cost.** No filing fee, deposit or software price is attached to any step, one-time or monthly.
12. **No view by source.** The ledger is not grouped as From My Milestone, From Services, Credited from Foundation, and it does not total one-time apart from monthly in that shape.
13. **No value for what she owns.** The app knows she owns a bed. It does not know the bed is worth anything, so "$3,400 saved" has no number behind it.
14. **No average visit.** Locked prices exist per treatment. One average needs a rule.
15. **The Launch Blueprint.** The existing PDF is a different report. The five sections need to be assembled from the plan.

## 5. Where the briefs meet rules already in force

These need the founder's word, because the pictures and the current rules pull in different directions.

| In the briefs | Rule in force | What I recommend |
| --- | --- | --- |
| Default estimates pre-filled: $125 filing fee, $48 a month software, $1,200 deposit | Verified only; the simulator is "her own numbers in, nothing assumed" | Show a default only where the library has a source and the date it was checked, and show both. Everywhere else, a blank she fills. A filing fee differs by state; a deposit is hers alone |
| "$3,400 saved from Foundation" | Never invent a number | Show what was credited as a count ("5 items you already own"). Show dollars only for items the library has a sourced price for, or that she priced herself |
| Sample tasks and vendors: GlossGenius, Wix, SkinPen, Circadia | No vendor is recommended without a library record | Treat them as illustrations. Real steps come from the library |
| Service Safety lists | Not legal advice; sourced only | Keep the banner. Publish an item only with a source. Start with the services that already have library records |
| No hard locks | Guide, never block (same direction) | Remove the two area locks; replace with the one-line heads up |
| $100 strategy call and plan review | A price and a service the founder has to set up | Founder's decision: who takes the call, how it is booked and paid |
| The Blueprint as "lender-ready" | The app does not give financial advice | Call it her launch plan; state on it that the figures are hers and unaudited |

## 6. Proposed engine additions

Claude’s proposed read names are retained where they fit the existing engine. The following revisions are proposed for joint review. The [execution report and worked examples](../connected-launch-execution.md) show which results have been observed on Build 76 and which require new work.

| Read from the shared guide | Proposed semantics for the screen |
| --- | --- |
| `step.tile`, `step.group`, `step.rank`, `step.why`, `step.waitsOn[]`, `step.quick` | One stable step ID and one owning tile. Groups can include Location, Room and Opening week as a time phase. Rank and suggested date use known dependencies, controllable work and the waiting states in §11. A suggested prerequisite can never reject a pin. |
| `step.week`, `step.due`, `step.suggestedDue`, `step.completionSource` | Keep the user's pin week and explicit date separate from a recalculated suggestion. Use the existing completion date when known. Distinguish manual completion, a Foundation credit and a purchase-stage fact. Purchase-stage steps retain their existing completion authority. |
| `step.costRefs[]` | Each entry references an expense ID. A task can have multiple costs and multiple tasks can reference the same bill. IDs map to existing purchase needs where possible. A single `step.cost` or amount-only confirmation would lose identity, cadence and payment status. |
| `guide.tiles[]`, `guide.recommended[]`, `guide.desk`, `guide.completedSteps[]` | Tile counts use unique applicable task IDs. A tile with zero applicable steps has its own empty state. Desk holds committed pins and order for the week. When empty, it may supply one suggestion. The completed drawer distinguishes confirmed work from credited steps; the credited count is the corresponding subset. |
| `guide.pace`, `guide.feasibility` | Use §11’s planning/dated mode, waiting list and unstarted count. Show a calculated date only for an actual target with sufficient founder-entered wait times. Suppress a numeric pace or gap without support. |
| `guide.candles[]` | Workspace IDs `services`, `menu`, `money`, `milestone`. Derive state from the approved completion/edit signals and applicable progress. Proposed Money completion is an explicit review of a particular budget revision. A later material change marks the review stale. A milestone flame includes applicable opening-week tasks. |
| `guide.safety[]` | Service ID, thumbnail key, readiness item ID, linked task ID where appropriate, shared service IDs, state, scope and source/date. Reuse canonical evidence from #30. The readiness count describes applicable services. Shared actions update one record. |
| `guide.money.setup`, `guide.money.monthly` | Expose known total and unknown count. Setup additionally exposes actually paid and remaining to fund. Every line has a stable ID, origin, evidence kind/date, cadence, applicable service/task links and payment/active status. Include user-added costs. A projection never promotes a quote/estimate to paid. Show the existing lease and retained-commitment distinctions. |
| `guide.money.visit` | For a locked eligible menu, provide amount, mix basis, coverage and visit denominator. Use offerings to distinguish sales, visits, series, bundles and extras. Expose contribution, volume, costs and assumptions from the same engine projection. Rate-dependent reads identify editing, missing and incomplete states. |
| `guide.blueprint` | Readiness, calculation date, input revision and five content sections. Use the same projection in the Today preview, export and approved email flow. Retain estimate labels. An already downloaded plan represents that moment. |

**Proposed writes.** Retain `G.pinStep(plan, K, stepId, weekOf)` for an individual pin, using an empty week to unpin. “Save My Week” commits the complete edit atomically, including swap and removals. Keep the existing date and completion writes where their semantics match. For Money prefer an ID-based operation, e.g. `G.confirmStepCost(plan, K, expenseId, {stepId, action, amount, asOf})`, with explicit quote, payment or activation. Choosing Keep estimate records no payment. Replace the amount for a correction, identify each distinct payment for a partial settlement, and use a stable operation identity for retries. Opening or dismissing a screen writes nothing. Scope naming, precise value types and the version guard are Claude’s first fixture deliverable.

**Mapping.** Business → Business & Insurance. Space and Room → Space & Room. Digital and Branding → Digital & POS. Suppliers → Vendors & Supplies. Opening is a cross-cutting phase and each applicable opening step gets a single owning tile. This prevents a “four tiles complete” message with outstanding opening work. Keep the original IDs and historical statuses.

## 7. Decisions for the founder

1. **The go.** Everything here waits for it.
2. **Defaults or her own numbers.** See section 5, first row.
3. **Branding and Opening.** Agree the mapping above, or say where they belong.
4. **Remove the two area locks.** The design says so; confirm it.
5. **What lights Candle 03, Money.** Original option: a capital entry and no unknown setup costs. UI recommendation: a deliberate review of known amounts and gaps, followed by “Review updated numbers” when relevant inputs change. Founder decision.
6. **What lights Candle 04, Milestone.** Proposal: ember when a step is on her desk or done; full flame when all four tiles are complete.
7. **The average visit.** UI recommendation: use her expected mix and delivered visits when available. A simple equal mix of eligible core treatment prices is a labeled illustration. An enhancement adds no appointment. See the tested series example.
8. **The PDF: free or paid.** And who takes the $100 call.
9. **Live Google Calendar.** It is the largest piece and needs Google's approval for the sign-in. Proposal: ship with the calendar file first.

## 8. Order of work (proposal)

Start with Menu → Money as Claude proposed. Bring the expense-identity and replacement tests forward into the contract gate, so the later My Milestone connection uses the same plan.

| Gate | Claude | ChatGPT | First integrated proof |
| --- | --- | --- | --- |
| A · Agree on an executable fixture | Effective Vision/offer scope, three-visit sale, expenses, date modes and saved-format implications | Map each field to the existing menu and the pictured UI states | Two single visits + one three-visit series + one enhancement = five visits, $450 on the supplied fixture. See [acceptance calculations](../connected-launch-execution.md#4-financial-and-scheduling-rules-the-ui-can-rely-on). |
| B · Services and My Menu → Money | Setup/monthly/visit projections, old-plan compatibility, known and missing inputs | Day-1 and monthly details, simulator, editing/relock states | Relock after a price change, see it once in Money, keep purchases intact. |
| C · Foundation, roadmap and Today | Four-tile map, credits, planning/dated modes, named external waits (§11), pins, pace and workspace candles | Foundation entry, milestone grid, two weekly desk states, pace and three-stage candles | Pin from either surface, refresh, complete, and move the launch date without losing an assigned day. |
| D · Task costs and Service Safety | ID-based expense transactions and reviewed service-to-step mappings | Confirm amount sheet, Safety switch, shared checkoffs, accessible scope deep link | Update the sample deposit and check one shared safety task. All applicable views agree. |
| E · Blueprint and calendar | Shared export model and explicit send, calendar export and optional provider-backed sync | Preview/download, email outcome and distinct calendar states. Paid help stays deferred (§10) | Preview/PDF match the reconciled amount. Confirm calendar events and sends from the actual provider. |

Each founder-visible slice goes to integrated `test` when it has passed its checks. Gate A is contract work. The [execution report](../connected-launch-execution.md#5-order-of-delivery-and-proof) gives ownership by surface, QA cases, and the exit conditions.

## 9. Her date: planning mode, dates that cannot work, and waiting times

**Decision history.** Sections 10 and 11 supersede the paid-help and predicted-wait proposals below. Gate C implements the later decisions.

Added December 3 from the founder, after the briefs. The briefs assume every founder has a date and that the date is possible. Three kinds of founder arrive, and the engine has to tell them apart on the first day, before she is disappointed:

| She arrives with | What she gets |
| --- | --- |
| **No date.** She is planning | **Planning mode.** No countdown and no pace pill. The recommended order still works. Today shows "From today, the earliest you could open is about [date]" and invites her to pick a date when she is ready |
| **A date that cannot work.** Opening in 30 or 45 days with nothing in place | The truth, at once and kindly: what she is still waiting on, how long each takes, and the earliest date that can work. One tap moves her date. Nothing is hidden and nothing is blocked |
| **A date that can work** | The countdown, the pace pill and the weekly desk as in the briefs |

**Why this matters.** A founder who expects to open in 30 days and cannot will blame the app. Saying so on day one, with the reasons, is what protects her and the product.

**The missing piece: waiting time.** A step has two lengths: the minutes she spends, and the days she then waits for someone else. The engine has the first only. Examples from the founder:

| Step | Her effort | The wait |
| --- | --- | --- |
| Tax ID (EIN) | Minutes | Short |
| Business bank account | Short | Short |
| State approval to operate, and a possible inspection | Short | Can be long, and differs by state |
| A device or a supplier's first order | Short | Shipping and account approval; differs by maker |

These waits are what most founders do not know about, so they are what the app must show first.

**What the engine does today.** `guide.timing` calls a date `tight` when the days left are fewer than the number of open areas times a fixed number of days. It knows nothing about waits, shipping or approvals, and it cannot name an earliest date. With no date, it sets `openingAssumed` and still schedules as if there were one.

**Proposed additions**

| Field | Meaning |
| --- | --- |
| `step.wait` | `{ kind: 'approval', 'shipping' or 'inspection', minDays, maxDays, source, checkedOn, hers }`. Empty when nothing is sourced and she has not entered what she was told |
| `guide.feasibility.mode` | `'planning'` (no date) or `'dated'` |
| `guide.feasibility.earliest` | The earliest opening date from today: her open steps in order, each with its wait, along the longest chain |
| `guide.feasibility.status` | `'reachable'`, `'tight'` or `'not-reachable'`; empty in planning mode |
| `guide.feasibility.gapDays` | How far her date is before `earliest`, when it is |
| `guide.feasibility.longest[]` | The few steps that decide the date, with their waits, so the screen can say why |
| `guide.feasibility.unknownWaits[]` | Steps whose wait nobody has told us yet; the date is "at least" until she fills them |

`guide.pace` (section 6) is only given when the date is reachable or tight. A date that is not reachable gets the honest date instead of "X weeks behind".

**Rules that apply**
- **Verified only.** A wait is shown as a number only with a source and the date it was checked, or when she typed what the state or the maker told her. Otherwise the step says "ask how long this takes" and the earliest date is given as "at least".
- **Never block.** She may keep a date the engine thinks cannot work. The app keeps saying what stands in the way.
- **Recommended order follows the waits.** A step with a long wait comes early even if it takes ten minutes, which is the real reason behind "why first".

**Who is offered the $100 call and the plan review.** The founder's direction: offer help to people who are invested, never as a cure for an impossible date. Proposal: the offer appears once she has lit Candle 01 and completed at least one step herself (not one credited from Foundation). When her date is not reachable, the first answer is always the honest date, and the call is not shown on that message.

**Decisions for the founder, added to section 7**

10. **What counts as invested** for the call and the review. The proposal is above.
11. **Where the waits come from.** State approval and inspection times differ by state and are rarely published as a number. Proposal: research them state by state, starting with the states our first founders are in, and until then ask her to enter what her state told her.
12. **The earliest date when waits are unknown.** Proposal: show "at least [date]" and list what is still unknown, never a firm date built on a guess.

In the order of work (section 8), Gate C implements the waiting-state behavior in section 11.

## 10. Paid help is deferred

Founder, December 3: leave the $100 strategy call and the $100 plan review out for now. They come later. What matters when they do is that the offer sits **inside the workflow**, at the moment it is useful, and is never a separate sales screen.

Until then: build no call card, no review card and no price. Decisions 8 (who takes the call) and 10 (what counts as invested) wait with it; the free-or-paid question for the PDF still stands. The places the briefs put the offer are kept as a list for that later build:

- Today, under the weekly card ("Unsure on legal order or software?")
- The Launch Blueprint sheet, under Download ("Want an expert eye before signing a lease?")
- A step she has left open for a long time, or a gray area the library cannot answer

Screens should leave those spots able to take a card later without a redesign.

## 11. Waiting times: we name them, we do not predict them

Founder, December 3. This replaces the parts of section 9 that compute a date from waiting times. Every state moves at its own speed and every vendor ships its own way, so the app will not truly know how long a wait is. What it can do, and what most founders are missing, is tell her **which steps have a wait she does not control, and that this is normal**.

**What changes from section 9**

- **No researched number of days per state or vendor.** Decision 11 is closed: we do not research waits. `step.wait` keeps only `{ kind: 'approval', 'shipping' or 'inspection', note, toldDays }`. `kind` and `note` come from the library ("your state reviews this, then may inspect; ask them how long when you apply"). `toldDays` exists only when she types what the state or the vendor told her.
- **No earliest date built on guesses.** `feasibility.earliest` and `gapDays` are given only from waits she entered herself. Otherwise the engine does not name a date. Decision 12 is closed the same way.
- **The honest read is about what has not started.** `guide.feasibility` becomes: `mode` (`planning` or `dated`), `waiting[]` (open steps that have a wait, started or not), `notStarted` (how many of those she has not begun), and `status`. A date is `tight` or `not-reachable` because of how many waiting steps are still unstarted against the days left, never because of a predicted finish.

**What she sees**

- A step with a wait carries a quiet tag: "Has a wait you don't control", with the note saying who she waits on and to ask them how long.
- These steps come first in the recommended order, and "why first" says so plainly: start it now, because the clock on this one is not yours.
- When she starts one, the step moves to **Waiting on [the state / the vendor]** instead of sitting open, so her desk does not look stalled while she is doing everything right. She can add what they told her.
- For a founder with a date 30 or 45 days out and waiting steps unstarted, the message is: "Three of your steps depend on other people's timing, and none has started. Delays here are normal and outside your control. Most founders move their date once these are under way." With one tap to move the date or switch to planning mode.
- In planning mode there is no date at all: just the order, and which steps to start first because they wait.

**Tone.** Delays are a natural part of opening, not her failure and not the app's. The app says so before they happen.

Still in force from section 9: the three kinds of founder, planning mode, never block.

## 12. Claude's review of ChatGPT's revision (PR 52)

December 3. I read the [execution report](../connected-launch-execution.md) and the changes to sections 2, 4, 6, 7 and 8, and checked the engine findings against the code. I did not open the illustrated PDF. **I agree with the revision and have merged it.** Still a proposal; runtime work waits for the founder's go.

**Confirmed in the code (engine 1.7.32)**

| Finding | Where | Agreed fix |
| --- | --- | --- |
| A service moved to Considering still counts in locked rates and in the sales scenario | `vision.lockedRates` and `G.scenario` leave out only `later` | One eligibility rule for the opening scenario, delivered as the new `guide.money.visit` read. The existing fields stay as they are, so Services and My Menu do not change |
| With the menu unlocked, the scenario still totals draft offers | `G.scenario` filters only when locked | The Money projection is given only for a locked menu; otherwise it says the menu is being edited |
| A date she chose after her opening date is returned as the opening date | `cap()` in the step dates | Keep her date and label the conflict |

**Accepted over my first proposal**

- **Expense IDs** (`step.costRefs[]`) instead of one `step.cost`: one bill can serve several steps, and a retry cannot create a second expense.
- **The modeled visit** (revenue divided by delivered visits) instead of a plain average of prices. $450 over five visits is $90; the plain average said $85 and answers a different question.
- **Every opening step has an owning tile**, with "Opening week" as a time grouping. Four complete tiles then really means nothing is left.
- **Candle 03 lights on her explicit review** of her numbers, and asks again when they change.

**Three points to settle**

1. **Who researches.** The report gives research to Claude. Our standing agreement is that ChatGPT researches and Claude checks and publishes into the library. Gate D's safety mappings follow that agreement unless the founder changes it.
2. **Fixture amounts are test data.** $125, $1,200, $695, $450 and $15 a visit are for the tests. None appears on a screen as a default. Section 5, first row, still waits for the founder.
3. **The equal-mix illustration is an assumption.** The rule in force is "her own numbers in, nothing assumed". Alternative that assumes nothing: until she gives a mix, show break-even as a range, from "if every visit were your highest-priced treatment" to "if every visit were your lowest-priced". Founder's choice between the labeled equal mix and the range.

**My first deliverable when the founder says go (Gate A):** the synthetic saved plan and the exact shapes of `guide.money.setup`, `guide.money.monthly` and `guide.money.visit`, with the expected values for locked, editing, Considering and For later.

## 13. The three points, as ChatGPT answered them, and the first proof

December 3. ChatGPT's answers to section 12. Claude agrees with all three. **They take effect on the founder's word**; until then nothing is built.

1. **A break-even range until she gives a visit mix.** The range runs over what each treatment *leaves* after its per-visit supplies, not over its price: a higher-priced treatment can leave less toward rent than a lower-priced one. When she enters the visits she expects to deliver, Money shows one estimate. When a supply cost is missing, Money names the number that would sharpen the result. This replaces the equal-mix illustration and the price-only range in section 12.
2. **Sourced estimates may pre-fill planned costs.** Only where the library has a recent, applicable professional price for something she selected. Shown with the amount, the source, the date and the word Estimate. Her own quote or receipt always takes precedence. What only she can know (her suite deposit) reads **Amount needed** until she has a figure. The mockup's dollar amounts stay in tests. This closes section 5, first row, and decision 2.
3. **Ownership is unchanged.** ChatGPT researches and builds the screens. Claude verifies and publishes the research, owns the engine, and supplies the test plan and the exact Money fields.

**The first proof (Gate B's first slice), small enough to judge in one minute**

| She does | She sees |
| --- | --- |
| Opens Money with a finished menu | Her eligible treatments and the break-even range |
| Moves a service to Considering | Its treatments leave the opening projection |
| Unlocks her menu | "Finish editing My Menu to update your numbers." Paid and planned costs stay visible |
| Locks it again after a price change | The revised result, once |
| Throughout | Every paid expense is unchanged |

**The read for that proof: `guide.money.visit`** (new; existing fields are untouched, so Services and My Menu do not change)

| Field | Meaning |
| --- | --- |
| `state` | `'ready'`, `'editing'` (menu unlocked), `'none'` (no finished menu yet) or `'incomplete'` (locked, but no eligible treatment has a price) |
| `message` | The one sentence for `editing`, `none` and `incomplete`; empty when ready |
| `treatments[]` | Eligible treatments only: `{ id, name, serviceId, amount, visits, perVisit, supplies, leaves, missing[] }`. `visits` is 1, or the count for a series; `perVisit` is `amount / visits`. `supplies` is her per-visit supply cost when every product in it has a known professional price and yield, else `null`; `leaves` is `perVisit - supplies`, or `null`. `missing[]` names what is unknown |
| `excluded[]` | `{ id, name, reason }` with reason `'considering'`, `'later'`, `'unpriced'` or `'missing-product'`, so the screen can say why something is not counted |
| `fixedMonthly` | Her monthly fixed costs from her own entries and accepted estimates, or `null` when none are known |
| `range` | `{ low, high }`, each `{ treatmentId, leaves, visitsPerMonth, visitsPerWeek }`: break-even if every visit were the treatment that leaves the least, and the most. `null` when `fixedMonthly` or every `leaves` is unknown. A treatment that leaves nothing or less has no break-even and is reported in `sharpen[]` |
| `mix` | `null` until she enters expected visits; then `{ visits, perVisit, leaves, breakEvenPerMonth, breakEvenPerWeek }` |
| `sharpen[]` | The inputs that would narrow the result, most useful first: `{ kind: 'supply-cost', 'fixed-cost' or 'mix', ref, label }` |

**Eligibility, one rule:** the menu is locked; the offer is a ready treatment with a price and a length; its service is in her vision with intent Opening. Enhancements add revenue only inside a mix and never add a visit.

**Tests Claude writes first:** the five-visit fixture ($80 single twice, a $270 three-visit series, a $20 enhancement: $450, five visits, $90 a visit); the same plan with the service at Considering (nothing eligible, `excluded` says why); unlocked (`editing`, no range); relocked after a price change (new values); and `money.actualPaid` identical in all four.

## 14. As built: engine 1.8.0 (Claude, December 3)

The founder said go on December 3 and approved the decisions in section 7 as proposed. The engine side of sections 6, 8, 9, 11 and 13 is built, tested and on `test` as an engine-only build. **No screen changed.** Sections 1 to 13 are kept as written, as the record of what was agreed. For field names and calls, read [engine-parts.md](engine-parts.md): it is the working reference, and a test fails when it falls behind the code.

**How it was built.** Not inside the one engine file. Each piece is a part in `engine/parts/`, one job each, plugged into the engine with `G.extend`. A part adds its own fields to the guide, keeps its own slice of her plan (`plan.ext.<part>`, plan format 8) and offers its own writes. Every earlier field is untouched: the recorded 1.7.4 baseline still passes, and Services and My Menu read nothing new. A new idea is a new part, not a change to the engine.

**The decisions in section 7, as taken**

| # | Decision | Taken as |
| --- | --- | --- |
| 1 | The go | Given, December 3 |
| 2 | Defaults or her own numbers | Her own numbers. A sourced estimate only where the library has a recent professional price for something she selected (section 13, point 2). No estimate exists in the knowledge yet, so today every amount is hers or reads "Amount needed" |
| 3 | Branding and Opening | Branding sits in Digital & POS. Opening week is a time, not a fifth tile: each of its steps keeps one tile, and the tiles are not complete while opening-week work is open |
| 4 | The two area locks | The roadmap never locks. A prerequisite is a heads up (`headsUp`), and anything can be put on her desk. The earlier journey keeps its locks for the screens that still use it |
| 5 | Candle 03, Money | Lit by a deliberate review of her numbers as they stand (`G.reviewMoney`). It goes back to ember when a number changes. Opening the tab never lights it |
| 6 | Candle 04, Milestone | Ember on her own action (a step on her desk, one she completed, a wait she started). Lit when every step she needs is resolved, opening week included. A Foundation credit does not start it |
| 7 | The average visit | A break-even range until she gives her mix, then one estimate (section 13, point 1) |
| 8 | PDF free or paid, the call | Deferred (section 10). The Blueprint's model and plain text exist. No PDF, no price, no call card |
| 9 | Live Google Calendar | The calendar file first. No live sync |

**Where the build differs from section 6**

| Section 6 said | Built as |
| --- | --- |
| `step.tile`, `step.rank`, ... on the existing steps | A new list, `guide.roadmap.items[]`, holding steps, decisions and the requirements that are also work, each with those fields. The existing `areas[].steps` are untouched |
| `guide.safety[]` | `guide.safety` is an object: `services[]` (one card per service), `general`, the banner and the counts |
| One `guide.money.visit` | The same, plus `G.visitProjection(input, { perWeek })` for the slider and `guide.money.review` for the candle |
| "Version guard" | Plan format 8. A plan with nothing kept by a part stays at its earlier level, so an older app still opens it. A plan from a newer engine is never rewritten |

**Added beyond section 6, each because a brief or a rule needed it**

- **Her own monthly price for software on her list**: `G.setCost(plan, K, 'need:<id>:monthly', ...)`. Without it her monthly costs could never be complete, and no break-even could be shown.
- **A deposit is cash, not an expense**: a refundable cost is in her total and is named (`refundable`, `setup.refundable`), so a screen can say "includes a deposit of ...".
- **Getting her opening costs back** (`G.visitProjection(...).recovery`): months of operating profit, only when her mix, her monthly costs and a profit above zero are all known. It names what it leaves out (her own pay, taxes, loan payments).
- **Two things that do the same job** (`money.monthly.overlaps`): two tools she chose, a tool for something she said she already has, or a bill for something a chosen tool already covers. It informs and never removes a line.
- **Changing a questionnaire answer inside the app** (`G.setFoundation`): her change is kept in her plan and stands over the saved answer. The saved answers are never edited, because the app uses them to tell her plan from someone else's.
- **A week on her calendar spans the week**, so "this week" does not vanish from the file on Tuesday.

**The gates in section 8**

| Gate | Engine side | Still to do |
| --- | --- | --- |
| A · Fixture | Done: `tests/fixtures/connected-lib.mjs` is the synthetic founder and the five-visit plan ($450, five visits, $90 a visit) | Nothing |
| B · Menu to Money | Done: `ledger`, `visit` | The Money screens (ChatGPT) |
| C · Foundation, roadmap, Today | Done: `roadmap`, `desk`, `foundation`, `candles` | The Today and My Milestone screens (ChatGPT) |
| D · Task costs and Service Safety | Done: `G.confirmStepCost`, `safety` | The confirm sheet and the Safety screen (ChatGPT). Researched Safety items: none published yet |
| E · Blueprint and calendar | Model, plain text and calendar file done | The preview and PDF layout (ChatGPT). Email send and live Google Calendar are not built |

**Judgment values and wording to review.** These are settings in `knowledge/guide/guide.json`, not code, so changing one is an edit and a recompile.

- `connect.roadmap.feasibility`: a date is **tight** under 90 days and **not reachable** under 45 days while a wait has not started. Both numbers are Claude's judgment, for the founder to set.
- `connect.roadmap.copy` and `connect.desk.copy`: every sentence about her date, her waits and her pace.
- On each step: `why` (what it makes possible), `after` (what usually comes first) and `wait` (who she waits on, and the note that says to ask them). Claude wrote these from the steps as they are. ChatGPT, please read them as customer copy.
- `connect.foundation.fields`: the twelve questions of the Foundation pill and their labels.
- `connect.ledger.overlap`: the three sentences for two things doing the same job.
- The Money messages for an unlocked or unpriced menu are constants in `engine/parts/visit.js`.

**Try it without a screen:** `/engine-preview.html` on test shows every field for sample plans and wires every write to a button. It is a test bench, not a design, and it saves nothing.

## 15. Follow-ups, replies and suite terms (Build 116, engine 1.8.23, plan format 9)

The founder, December 6, reviewing PR 76: answer once; My Milestone owns the task; Today brings it back when action is due; Money reflects her confirmed financial choices; My Decision Log remembers what she learned and when.

1. **One follow-up is one task and one party.** Key `<task id>` or `<task id>@<target>`. Suite A and Suite B are two follow-ups with two calendar events. A target is an id (`s1`, `ins:cmf`, `brand:circadia`, `need:hydro`), never her words.
2. **Four records, never merged.** A week on her desk, a follow-up, a reply, completion. A reply closes its own follow-up and never completes the task.
3. **Only the chosen suite reaches Money.** Unknown is never zero. Her own quote, payment or "not for me" wins and the difference is shown (`conflict`). Every number a suite supplies names the suite (`fromSpace`). Choosing a suite is previewed first (`G.spacePickPreview`).
4. **Private by default.** Subjects, replies, terms summaries, suite names and notes stay on her device. The server copy has follow-up keys and dates. My Decision Log and its PDF are made on her device; the Blueprint she shares does not include them.
5. **Saved data.** Plan format 9. Staging only until the founder approves it for the app.

Fields, writes and wording: docs/contracts/engine-parts.md, section 3.11. Proof: tests/callback-log.test.mjs and tests/browser/callback-log.cjs.
