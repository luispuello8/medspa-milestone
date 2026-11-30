# Companion V2

**Branch `claude/v2-companion`, started November 30, 2026.** V2 is the target product experience. It is on staging only. V1 is kept as tag `companion-v1` (on the remote) and is the recovery point.

**The app has its own address: https://app.medspamilestone.com** (first deployed November 30, 2026, tag `published-app-2026-11-30`). The public website at medspamilestone.com is unchanged and does not serve the companion. Staging remains the place to try changes first.

Open it at `/companion`. With a saved plan from the assessment it works on that plan. With no plan it shows Emma, a made-up example (`/companion?sample=1` always shows her).

## What changed from V1

V1 kept its own copy of progress and had its own purchasing module. V2 has neither.

- **One plan.** The companion reads and writes the plan the assessment saves (`mm-launch-preview-v2`). It changes only `work.guide`, `work.sim` and `work.inventory`, and reads the latest copy before every write. Her answers are never rewritten.
- **One engine.** Purchases, quotes, orders, deliveries, startup capital, history, comparisons, spaces and prepared help live in the guide engine (`public/launch-guide.js`, version 1.2.0). The server already validates saved plans through that engine's `shareable`, so the new data is validated the same way.
- **One knowledge bundle.** Needs, the checked vendor catalog and the prepared help for every step are compiled into `public/launch-guide-knowledge.js` by `scripts/compile-guide.mjs`.

## Engine additions (1.1.0 and 1.2.0)

| Addition | Rule it keeps |
| --- | --- |
| `progress.buy[need]` with status, product, quote, paid, dates | A quote, an order and a delivery are stages of one purchase. An amount is counted once. |
| `G.setBuy` | A delivery is never dated in the future. A committed order is not silently replaced. Clearing a field removes it. |
| Purchase steps (`assist.stage`) | Done only when the purchase reached that stage. A tick alone cannot complete them. |
| `g.shop` | Her list follows her services and what she owns. A service moved to later takes its needs with it. |
| `g.money` | Spent, quoted, planned and unknown are separate. Unknown is never zero. Money already spent stays spent when the plan changes. |
| `progress.log` | Decision and purchase changes are kept as history. |
| `progress.lit`, `area.review` | A candle she lit that has new work on it asks for another look. |
| `step.assist` | Every step carries prepared help: who to ask, a message in her own details, what to confirm, what to record. |
| `progress.compare`, `G.setCandidate` | Up to three options per need, each with the quote she was given. Comparing is not buying: the budget does not move until she chooses. |
| `progress.spaces`, `G.setSpace` | Up to four spaces, scored on her own needs. Only one can be picked. |
| `g.stack` | What her tools cover, job by job, from features recorded on each company's own page. Two tools on one job is a question. None is a gap. |
| `assist.sources`, `assist.view` | Steps someone else must confirm point to checked official pages, or say we have not checked her state. Plans of one company can be compared. |
| `shareable` | Her own words (notes, order references, space names, another product's name) stay on her device. |

Tests: `tests/guide-purchasing.test.mjs` (20), `tests/companion-online.test.mjs` (5). Full suite: 218.

## Pictures and company marks

**Founder decision, November 30, 2026:** no manufacturer photos. We make our own picture of each *kind* of item, and every option links to the real product. A picture shows the kind of thing, never a claim about one exact model, and is labelled "Illustration".

- Until those pictures exist, equipment shows a drawn silhouette. Nothing is ever an empty box.
- To add a picture: put the file in `public/images/items/` and list it in `PICTURES` at the top of `public/companion.js`.
- Pictures needed (square, 1200 by 1200, warm cream background, soft daylight, no logos or text): `bed-manual`, `bed-electric`, `task-light`, `stool`, `trolley`, `storage`, `linens`, `skincare`, `microneedling-device`, `hydro-machine`, `facial-machine`, `led-panel`.
- Software and suppliers show the company's own mark, to identify the company only. 61 of the first 63 records have one (`scripts/harvest-assets.mjs`, `knowledge/assets/assets.json`). Before release: keep our own copies instead of loading them from each company's site, and say we are not affiliated.

## Menu by menu

Status words: **Done** means built, connected and walked in a browser. **Partly** means it works but is thin. **Not yet** means untouched in V2.

| Journey | Status | What is there | What is missing |
| --- | --- | --- | --- |
| Launch menu | Done | Three checks per service, a recommendation with its reason, a summary that names her opening list, what left her budget and how many requirements apply | Training and consumable costs per service are not priced |
| Room and equipment | Done | Bed decision, own or other, confirmation read from the plan, supplier inquiry, quote, order, delivery, inventory, owned items, "what is still open". Lighting, stool, trolley, closed storage and linens now have checked options | Those five come from one supplier so far. More suppliers would make the comparison fairer |
| Suppliers | Done | Skincare decision with company marks. Shortlist up to three suppliers, record what each one quotes, see the lowest, choose one. Account message with her role, state and services. Opening order quote, order and delivery, then into her practice | Recurring consumables are not tracked |
| Digital foundation | Done | Email and booking decisions with marks and checked prices. A decision already in place says so. The plans of the company she chose, side by side. "What your tools cover" in Practice: each job covered, doubled or missing. Monthly cost in Money | Domain, website and phone are steps only |
| Business foundation | Done | Prepared message to an attorney or accountant, questions for the bank. Steps that someone else must confirm show her state's official pages where we checked them, and say so plainly where we have not. A record of who confirmed it and when, kept on her device | Official pages are checked for MA, RI and FL only |
| Treatment space | Done | Up to four spaces side by side on her own needs, monthly total and written permission for her services. The one she picks sets her rent in monthly costs. Landlord questions, zoning message with official sources, lease review message | No photos per space |
| Branding | Done | Palette decision with live preview. Brand kit in Practice: name, colour codes to copy, a simple logo to download, and what can wait until after opening. Designer brief message | No domain or name availability check |
| Opening and requirements | Done | Requirements sheet: her list by license and services, On file / To confirm / Not for me, renewal dates, her board's link, insurers that say they cover her profession, a private note. Counted on Today and Practice | Uploading a document. Reminders before a renewal |
| Today | Done | Prepared path, insights computed from the plan, what is behind her | Notifications and reminders |
| Journey | Done | Staircase, milestones with dates, decisions by area, candle that needs another look | |
| Build | Done | Opening list, purchase stages, product pages, set aside and not needed | Search. Reorders |
| Money | Done | Capital, spent, quoted, planned, unknown named, monthly, break-even | Per-treatment consumables, reserves, receipts |
| Practice | Done | My stack with coverage, brand kit, equipment and supplies, suppliers, calendar, requirements, team, opening guide PDF, saved plan status, recent changes | Warranties, maintenance, receipts |
| Calendar | Done | Every date in one list: steps, decisions, milestones, renewals, expected deliveries and opening day, grouped by week and month. A calendar file for her phone | It is a snapshot. It does not update itself in her phone |
| Team | Done | Add people, give a step to someone from the step itself, send them their list by share or copy. Names stay on her device | No reminders to the helper |
| Opening guide PDF | Done | Built in the companion by the same code the assessment uses | It does not show purchases or the new money view yet |
| Online saving | Done, see limits | Once her emailed link has been opened on this browser, every change is saved online by itself. A new device takes the online copy. Two devices that differ ask her which to keep | Not exercised against a real signed-in session, only a simulated server and the server's own validation |
| Pause and finish | Done | Pause shows what she did, where she picks up and the next date. A candle lights only when a milestone is complete | |

## Interaction rules

- **Buttons say what happens.** `stepCta` and `decideCta` name the action ("Prepare my supplier inquiry", "Compare my software options"). A test fails if a generic label returns.
- **Decision cards.** The next card is partly visible. Dots, a count and a swipe hint sit above the cards. The first visit nudges the cards once. Arrow buttons replace the hint where there is a mouse. Arrow keys, dots and taps all work. The button always names the selected option.
- **Confirmations.** Every line is read from the plan before and after the choice: what entered her purchasing plan, what her budget did, what is still unconfirmed and why, and the steps added, by name.
- **Resume.** Each milestone keeps its own place. Returning to a milestone offers the step she paused on first. The bar and the step number count every step of that milestone, so they agree with saved state however she arrived.
- **A flow replaces the sheet it started from**, so "Back to my road" is the road.
- Motion respects reduced-motion everywhere.

## Design references (Mobbin)

Headspace Today (prepared path). Target and Walmart registry checklists. Lemonade (line illustrations). Monarch (budget summary). Airbnb listing (price bar). Duolingo lesson flow (one moment, one action). Revolut (subscriptions). Tinder plan picker (selected card, peeking card, selection in the button). Lloyds account chooser (dots with arrow buttons). CVS and UNIQLO order tracking (four stage tracker).

## Tested

Automated: 218 tests. Browser, in real Edge at 390 px and 1280 px, with console errors and sideways overflow checked on every screen:

1. Sample founder: menu, bed decision, swipe guidance, confirmation, supplier inquiry, pause, leave to Menu and return, refresh, quote, own toggles, order, delivery, refusal to change an ordered bed, all five places.
2. A real saved plan for a different founder (esthetician, Florida, owns a bed and stool, facials only, uses Square, $300 capital, opening in five weeks).
3. Suppliers, Space, Digital, Business and Branding on that real plan: comparing two supplier quotes, two spaces, three plans, official sources, coverage, brand kit and logo download.
4. The real path: take the assessment, open the workspace, follow the link to the companion, make a choice, return to the workspace. Her answers were unchanged and the companion's progress survived.

Not tested: screen readers with real assistive technology, real iPhone and Android hardware, slow networks.

## Known limits

- **Online saving** was tested against a simulated server in the browser and against the server's own validation in tests. It has not been run with a real signed-in session, because signing in needs the emailed link. To check it: on staging, use "Email me a link to my plan", open the link on the same browser, then work in the companion and reload on another device.
- Online saving keeps choices, amounts and dates. Her notes, names, order references and monthly bills stay on the device, as before.
- A plan on the free saved tier is not updated online after it is sent. That rule is the server's and is unchanged.
- After the assessment she lands in the companion. The earlier workspace opens only with `/assessment?classic=1` and is still where she emails herself a link or edits her answers.
- Lighting, stool, trolley, closed storage and linens are examples from one supplier (SkinAct / Spa & Equipment), checked on November 30, 2026.
- Messages are copied or opened in her own email. Edits to a message are not saved.
- The PDF does not yet show purchases or the new money view.
- Prices are the regular listed price on the checked date. Nothing rechecks them.
- Not tested: screen readers with real assistive technology, real iPhone and Android hardware, slow networks.

## Before customer release

1. Founder review of this staging build.
2. One real signed-in run of online saving, on two devices.
3. Our own pictures of each kind of item, and our own copies of company marks.
4. Email-a-link and edit-my-answers inside the companion, then retire the earlier workspace.
5. More than one supplier for the room items.
6. A lawyer's look at the requirements wording.
7. A pass on real phones and with a screen reader.
