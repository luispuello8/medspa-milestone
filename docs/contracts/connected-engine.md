# The connected engine: one plan behind Today, Services, My Menu, Money and My Milestone

Claude, December 3, 2026, for the founder and ChatGPT. **Proposal, not built, and on hold until the founder says go.** This page consolidates the seven briefs and sixteen pictures the founder sent on December 3 into one place, and checks each idea against what the engine does today (engine 1.7.32, test Build 76). The field names in section 6 are proposals for ChatGPT to agree or change before either of us builds against them.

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
- The $100 strategy call, shown quietly.
- The Launch Blueprint card, once it unlocks.

**My Milestone** (pictures 09, 07, 08, 10)
- A two-part switch: `Launch Milestones | Service Safety (3)`. No row of pills that scrolls sideways (pictures 02 and 04 are replaced).
- A fixed 2x2 grid: **Business & Insurance**, **Space & Room**, **Digital & POS**, **Vendors & Supplies**. Each shows progress and turns sage when complete. Tap a tile to see only its steps; `Back to Recommended` returns.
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
- **Weekly Client Simulator**: a slider of visits per week, the average visit from her locked menu, break-even visits and monthly take-home.
- Checking off a step that costs money opens **Confirm actual setup cost**; the line in Money becomes Paid.

**Launch Blueprint** (picture 06)
- A card on Today once Services, My Menu and Money have something in them.
- Five sections: studio concept and what she owns; clinical vision and suppliers; menu and package pricing; startup budget and break-even; tech and launch roadmap.
- Download or email the PDF, then `Book a 1-on-1 Plan Review ($100)`.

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
10. **Service Safety has no data.** No readiness items per service exist in the library. Each one needs a source before it is shown.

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

Names are proposals. All are read from `G.build` unless marked as a write. Opening a screen writes nothing.

**Steps**

| Field | Meaning |
| --- | --- |
| `step.tile` | `business`, `space`, `digital` or `vendors` |
| `step.group` | Inside Space & Room: `location` or `room` |
| `step.rank` | Position in the recommended order, counted back from her opening date |
| `step.why` | One line: why it comes first. Empty when there is nothing true to say |
| `step.waitsOn[]` | `{ stepId, title, done }`. Never blocks; drives the heads up |
| `step.quick` | True for a short step with nothing open before it |
| `step.week` | The Monday of the week she put it on her desk, or empty |
| `step.cost` | `{ kind: 'once' or 'monthly', amount, source, checkedOn, hers }`. `amount` is null when nothing is sourced and she has not entered one |

**Writes:** `G.pinStep(plan, K, stepId, weekOf)` (empty `weekOf` removes it) and `G.confirmStepCost(plan, K, stepId, amount)`.

**Plan level**

| Field | Meaning |
| --- | --- |
| `guide.tiles[]` | `{ id, name, done, total, complete, quickWins }` for the 2x2 grid |
| `guide.recommended[]` | Open steps in rank order; the first is Recommended next |
| `guide.desk` | `{ weekOf, steps[], suggested }`. `suggested` is the one step shown when `steps` is empty |
| `guide.pace` | `{ status: 'on-track', 'behind' or 'none', weeksBehind, text }` |
| `guide.candles[]` | `{ id: 'services', 'menu', 'money' or 'milestone', state: 'unlit', 'ember' or 'lit' }` |
| `guide.credited[]` | Completed and credited steps, with where the credit came from |
| `guide.safety[]` | `{ serviceId, name, items[] }`; an item has `{ id, title, done, stepId, sharedWith[], source }` |
| `guide.money.setup` | `{ total, groups[] }`; a group has `{ from: 'milestone', 'services' or 'foundation', lines[] }`; a line has `{ label, amount, state: 'paid', 'planned', 'credited' or 'unknown' }` |
| `guide.money.monthly` | `{ total, groups[] }` in the three ring groups, each line with its origin |
| `guide.money.visit` | `{ average, rule, count }` from `lockedRates`; null until the menu is locked |
| `guide.blueprint` | `{ ready, sections[] }`: the five sections as plain data for the PDF |

**How the seven areas map to four tiles (proposal):** Business → Business & Insurance, with the insurance items from the compliance list. Space and Room → Space & Room, as its two groups. Digital and Branding → Digital & POS. Suppliers → Vendors & Supplies. Opening is not a tile: its steps close the recommended list as "Opening week".

## 7. Decisions for the founder

1. **The go.** Everything here waits for it.
2. **Defaults or her own numbers.** See section 5, first row.
3. **Branding and Opening.** Agree the mapping above, or say where they belong.
4. **Remove the two area locks.** The design says so; confirm it.
5. **What lights Candle 03, Money.** Proposal: ember when any setup or monthly line exists; full flame when she has entered her starting capital and no setup line is unknown.
6. **What lights Candle 04, Milestone.** Proposal: ember when a step is on her desk or done; full flame when all four tiles are complete.
7. **The average visit.** Proposal: the plain average of her locked single-visit prices, with a series counted at its per-visit price, labelled as an average. A mix she expects to sell can come later.
8. **The PDF: free or paid.** And who takes the $100 call.
9. **Live Google Calendar.** It is the largest piece and needs Google's approval for the sign-in. Proposal: ship with the calendar file first.

## 8. Order of work (proposal)

| Step | What | Engine (Claude) | Screens (ChatGPT) |
| --- | --- | --- | --- |
| 1 | My Menu → Money | `money.setup`, `money.monthly`, `money.visit` from what the plan already holds | Money: setup drawer, ring, simulator |
| 2 | My Milestone | tiles, backwards dates, rank, why, waitsOn, no locks, `pinStep` | Grid, recommended order, Add to Week, credited drawer |
| 3 | Today | `desk`, `pace`, `candles` | Launch clock, weekly card, Customize This Week |
| 4 | Milestone → Money | `step.cost`, `confirmStepCost` | Confirm actual setup cost sheet |
| 5 | Service Safety | `safety[]`, sourced items | Safety view |
| 6 | Launch Blueprint | `blueprint` | Preview sheet and PDF |
| 7 | Live calendar | sign-in and sync | Calendar controls |

Each step is its own build on test. Step 1 changes nothing in Services or My Menu; it only reads the locked menu.

## 9. Her date: planning mode, dates that cannot work, and waiting times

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

In the order of work (section 8), this belongs to step 2: the backwards scheduler cannot be built without the waits.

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
