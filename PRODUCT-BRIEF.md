# Medspa Milestone: product brief

## Marketing homepage (December 28, 2026)

The main website opens the founder’s free 15-minute consultation page at /luis. Keep /start for the self-guided app and preserve returning customers’ app links. The post-call offer is a 16-page PDF to keep and three days of app access. Launch Sprint is 90 days of coaching for $1,200 or three payments of $400. Hands-on setup belongs to Launch Partner. Before publication confirm the trial, workbook delivery and curriculum are ready.

## First visit through Money (December 14)

Today introduces the current task, then My Road. Foundation asks about primary role, state, space, opening goal and budget. Keep prefilled answers editable. The first candle lights on My Road. Next comes Services, with a safe swipe preview, timing choices, removal with Undo and local display order. Carry the chosen treatment through My Menu to Money. Preserve earlier plans and all spending records.

## One task at a time (December 14)

A founder picks a step on My Road, sees one focus on Today and can give it a date in My Calendar. Moving the date updates the same task. Replacing the focus leaves its original deadline intact. Removing a date keeps the step in the plan. Finishing the step clears its active event. Today’s pick stays on the device and the due date belongs to the plan. Google Calendar integration is deferred.

## Illustrated Money and professional opening orders (December 13)

Money is a compact illustrated opening-cost overview with the existing donut, filters, receipts and expandable categories. Discover by product, budget by brand opening order, calculate profit by consumption, track inventory by actual purchase. Each chosen opening skincare brand has one canonical opening-order expense and a view of its selected products. An estimate is not a quote, order, payment or owned inventory. Keep missing costs explicit and prevent overlapping coverage from counting products twice. All amounts and group totals come from the shared engine. The [approved interaction and acceptance](design/approved/illustrated-money-opening-orders.md) is the implementation baseline. Approval is for design and implementation, not deployment.

## Editable Services and My Menu (December 8)

Founders can add, update, and remove services and menu items whenever they like. Saving an eligible opening treatment updates Money, Today and Service Safety immediately. The client preview stays read-only. The first Vision save still leads into My Menu. This decision supersedes earlier lock and unlock guidance.

## MVP launch standard

The founder should be able to go from “I want to offer this treatment” to “I know what to do next” without keeping her whole opening plan in her head. The premium experience is that each answer makes the next decision easier. She can act on something that needs her attention and return to what she was doing.

**Founder walkthrough.** Give a first-time founder one prompt and let her drive: “Pick a treatment you want to open with, find out what one visit leaves after supplies, and choose one thing to work on next.” Keep the screen names out of the prompt. Watch for three things:

- **Her choices carry forward.** The facial she chose in Vision is ready to price in My Menu. After she locks her menu, Money asks for the missing supply cost. She can tell what one visit leaves toward overhead without entering the treatment or price again.
- **The next move makes sense to her.** She can explain in her own words why My Milestone suggested a step for her opening and add it to Today.
- **She can pick up where she left off.** For example, she is waiting for a treatment bed quote. From Today she can record a Friday follow-up and return to her week. When she comes back on Friday, she can find the outstanding quote and log the reply without reconstructing what happened.

**Reevaluate after the walk.** Record the exact step where she needed a hint, repeated an answer, or lost her place. Pick the interruption that cost her the most effort, fix it, and repeat the same walk. The MVP is ready when she can finish unaided, leave knowing her next move, and return to find it waiting. “That was easier than I expected” is the experience we want to hear in her own words.

## One focus, one action, one next step

Use Services as the model for how a founder works through a milestone. A recognizable thumbnail and a short label help her choose what to work on. Once she chooses, give the screen to that task. Show the one question she can answer now, carry forward what she already told us, and give her one primary action. After she acts, say what changed and offer one next step. She can stop there and resume later.

For example, if sharps pickup applies to her opening menu and she chooses it in Service Safety, open directly to “Who handles your sharps pickup?” Show her saved answer when she has one. Saving an answer confirms that specific detail. If she still needs to ask someone, let her set a follow-up. Other safety topics, notes and supporting details stay available when she asks for them. The same principle applies on Today: several tasks can be available while only the selected task has her attention.

## My Milestone questions

Each multi-question task keeps the founder's answers separately. She can leave a question open, mark it for confirmation, or choose a follow-up date and answer it from Today. The December 7 test release may store these answers privately on her device. Saving an answer leaves task completion under her control.

## Money visual refinement (December 13)

Monthly shows recurring bills in compact illustrated expandable categories. Treatment supplies remain separate per-visit costs. Profits shows revenue, supplies, overhead and the projected result for the selected calendar scenario before the visit controls. Break-even and opening-investment recovery use the same scenario. Incomplete figures stay explicit. Price, time and supply edits use the existing plan; exploring visit rates is temporary until the founder records an expected mix. No new saved fields.

## Money on first use

A locked opening menu generates a provisional budget. Show the opening and monthly planning subtotals on the locked menu and in Money. Name the comparable item, source, date and missing costs. Keep personal quotes, receipts, explicit zero supplies and review status authoritative. Ember is the colored unlock target on a gray menu. Hide the companion cloud-save invitation during testing.

In Profits, Day, Week and Month are views of one visit scenario. Keep the selected calendar month’s estimate visible and scale treatment visits using her working days. Show sales, supplies and entered monthly bills separately. Profit is before taxes and owner pay.

## First visit to Money

After a founder locks her menu, Money leads with what each visit leaves. She can enter a missing supply cost in its treatment row. One priced opening treatment with a known supply cost, including an explicit zero, enables Mark numbers reviewed before she enters rent or a budget. Tapping that action lights Money. Open My Milestone follows the treatment results. Fixed overhead and visit mix belong under Weekly break-even.

**Reset on November 29, 2026.** This is the single source of truth for what the product is, what is live, and what gets built next. It replaces the long layered brief, which is kept unchanged in [docs/history/](docs/history/product-brief-through-2026-11-29.md) for reference only. If anything in `docs/history/` disagrees with this page, this page wins. The founder's newest instruction wins over this page; when that happens, update this page in the same change.

## Product experience direction and Ember (the founder, with ChatGPT, November 30, 2026)

Each of the six Services categories has its own pictured choices and supports a named menu offering. She can open a selected service from her saved vision, record her own product for that service, and see the same service or treatment picture in its menu preview. Where a manufacturer picture is unavailable, a labeled treatment illustration provides context.

In the saved Services menu, treatment cards use a compact photo on the left with the name, duration and client price beside it. Tapping the card opens the saved treatment. Enhancements and packages use short text rows.

Build My Vision shows her selected services, products and equipment. She can swipe left or use the small × to remove a choice, or tap “Add a service” to return to the picker. Completing her vision lights Candle 01. My Menu then takes Build’s place in the bottom navigation. There she can turn her saved picks into named treatments, enhancements and packages. On return, her own menu appears first. Services keeps her vision available to edit.

**December 1 consolidation direction:** pause expansion and assemble the existing work for founder acceptance. PR 26 is the primary Build 9 candidate; PR 25 contributes held research, and PR 24 contributes the [approved Ember direction](design/approved/ember-candle-01-direction.md), original artwork and research history. Do not merge the Build 6 UI over the candidate. No Candle 02, production or marketing changes. The approved Ember has a luminous four-point star on her chest; PR 26's six new expressions are proposals and do not replace that approval. E-34/E-35 refinements and editorial advice are accepted as implementation inputs, not implemented selectors. Integration waits for the owner/release gates and real-browser verification required by the working agreement.

This changes how and when the product's intelligence is shown. It removes none of it. What the engine gives for each part is in [docs/contracts/guidance.md](docs/contracts/guidance.md).

**Candle 01 is three experiences.**

1. **Imagine.** She chooses the services she dreams of offering. Simple, visual, enjoyable, with treatment photography. Her assessment choices are kept. No detailed money questions, purchasing requirements or interruptions.
2. **Personalize.** Where the product and the knowledge library earn their place: which microneedling pen, which skincare brands, which hydrodermabrasion machine, which injectable preferences. She swipes visual product cards, explores, selects, records what she owns, adds her own, or decides later. The engine evaluates quietly. A small indicator on each card: green, fits your known budget; amber, may stretch your budget; neutral, price to confirm. The indicators come from the engine. She is never stopped from choosing something past her budget.
3. **Reveal.** The founder asks for the overview with “Reveal my vision.” Personalize presents one decision at a time and opens related options on request. She sees her practice, menu, products and brands together. After saving Vision, she can open “My services & pricing” from Today and price one service at a time.

**Money is where the financial conversation happens.** If her vision goes past her budget she is offered: keep her vision and explore funding; adjust what she can invest; explore suitable, more affordable alternatives; introduce some services later; review whether her opening date should move. Changes are previewed before they are made. Never: silently replace her selections, raise her budget for her, or recommend lesser equipment because it is cheaper.

**Ember.** A small flame-inspired companion, the face of the intelligence behind Medspa Milestone: a knowledgeable companion walking beside her, not a computer issuing warnings. Ember belongs with the seven candles and the promise "from uncertainty to clarity". ChatGPT owns Ember's identity, look, motion and words. Claude owns the engine facts Ember speaks from. **Not a chatbot at this stage.**

**Six ways the product speaks:** quiet indicators on cards; gentle nudges when a decision deserves attention; transition slides between candles; guided decisions in the right workspace; celebrations; important warnings. Unresolved licensing, safety and money risks are never hidden to reduce friction. The engine decides what needs attention; the experience decides how and when. The same message is not repeated without need.

**Between candles:** recognise what she accomplished, say what comes next, give one relevant piece of advice from her own practice and circumstances, prepare her for the next decision. No generic motivation.

**The permanent philosophy.** Discovery: inspire, don't overwhelm. Personalization: educate, don't interrupt. Financial planning: protect, don't dictate. Transitions: encourage and prepare. Execution: guide with steps she can act on. Setbacks: help her adapt. **A companion, not a gatekeeper. The founder remains in control of her business.**

**Candle 01 is reopened** and stays open until the founder accepts it. No Candle 02 work before that.

## Founder direction, November 30, 2026

"We have found our product." The V2 companion is the target experience: no further redesign, only depth. It is built into the real application on the guide engine and her saved plan, on branch `claude/v2-companion`, staging only. V1 is tag `companion-v1`. The earlier workspace stays until V2 is developed and tested enough to replace it. Status, limits and release requirements: [docs/companion-v2.md](docs/companion-v2.md). In the application, rose is the primary action colour and sage means done (see [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md)); the line "sage is action" below now applies to the landing page, assessment, PDF and email only. Pricing and the public offer are unchanged.

## The product in one paragraph

Medspa Milestone is a guided launch companion for a practitioner opening her first medspa. She is good at her clinical work and new to everything else: business setup, IT, domains, software, insurance, suppliers. Her problem, in the founder's words, is **"I don't know what I'm doing. How can I launch?"** The app answers that by taking her through opening one decision at a time, recommending a good choice at each one, and giving her dates so that she is open on time.

## Who it is for

Nurse practitioners, physicians (MD and DO), physician assistants, registered nurses and estheticians who are close enough to opening that they are choosing a space, suppliers, equipment and tools. They do not know IT or how to set up a business. Our job is to make that part of their life easier.

## What the app must do

The app that is live today describes her situation and tells her what to confirm. That is not enough. The app must **guide**. These six behaviours define it:

1. **Start from what she already told us.** The free assessment is the baseline. Her first screen shows what is already in place and what is still blank, and invites her to fill in the blanks. Nothing she answered is asked twice.
2. **Turn every step into a decision she can make.** Each decision shows two recommended options and an "Other" choice, with one line on who each option suits. One option is marked as our pick for her situation. Example: for business email, Google Workspace or Microsoft 365, or something else. We recommend; she decides. We never tell her what she must do.
3. **Turn every decision into small steps with dates.** Her choice becomes a short list of tasks, each with a due date, how long it takes and a "show me how" link. Dates are worked back from her opening date.
4. **Unlock what comes next.** Finishing one area opens the next. Example: the digital foundation unlocks branding, which walks her through logo and colors.
5. **Keep an action plan and calendar.** Tasks, dates to keep and a short weekly check-in routine live in one calendar view.
6. **Help her stay compliant, by role.** She sees a checklist that fits her license and services: an NP offering microneedling sees a different list than an esthetician. Each item can be checked off, backed by an uploaded document, and given a renewal date, with reminders before it lapses. For things like insurance we show well-reviewed providers. See the wording rules below.

Where an option is something we can set up for her (email, domain, booking tools), the app offers "We can set this up" in context. That is the optional paid IT setup service.

## My Vision and My Menu

My Vision holds the founder’s service families, products and equipment. My Menu is where she creates and edits bookable treatments and add-ons. Each saved menu item appears in My Vision with its price, visit time and linked products. “Edit in My Menu” opens that item. Several treatments can be selected and priced together. A price suggested by the guide stays editable.

On the first Vision save, Ember lights Candle 01 above the founder’s own picks. Price my first treatment opens her first opening family in the menu drawer. Saving that first priced treatment locks the opening menu. Its ready banner opens Profits. From a synced Profits view, the founder can start her first eligible Business step on Today. The button says when it also records a Money review. Revisions to Services show “Vision updated”.

## Rules that do not change

- **We guide; we do not decide and we do not certify.** We are not responsible for her compliance, and we know which compliance topics exist. The app never says she is "compliant", "approved" or "cleared". Checklist items read "On file", "Renews May 2028", "Check with your board". Legal, clinical, tax, scope-of-practice and licensing decisions are confirmed by her board, attorney or adviser, and the app says so in one plain line, not in a wall of warnings.
- **Recommendations follow her needs.** A commission never decides a pick. Any affiliate relationship is disclosed next to the recommendation. No affiliate links on the landing page.
- **No invented facts.** No made-up prices, vendor claims, testimonials or savings. An unknown cost is shown as unknown, never as zero. Vendor and regulatory facts carry a source and a review date.
- **No patient data.** Bookings, charts, consents, photos and patient payments stay in her practice systems.
- **Simple screens.** Every screen has one job, one main action and very little text. Detail sits behind a tap. Follow [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md): sage is action, gold is progress.
- **Phone first, computer equally good.**

## What is live today

Production is `medspamilestone.com`, last published November 29, 2026 (tag `published-2026-11-29-launch-engine`).

| Piece | State |
| --- | --- |
| Landing page | Live. Hero story, "made for" banner, tool logos, assessment popup. The founder considers it good for now. |
| Free assessment | Live. Eight screens: blocker, stage, role and state, services, foundation and location, owned items, suppliers, digital tools. Asks before resuming a saved plan. |
| Plan engine | Live. Same answers always produce the same plan. 83 knowledge records, 12 milestones. |
| Workspace | Live, saved in her browser only. Sections: results, today, journey, work, purchases, digital, costs, documents. |
| PDF plan | Live. Eight pages, downloaded in the browser. |
| Email a plan, saved plans across devices | Built, running on staging only. Production has no server or database. |
| Payment | Not live. A Stripe test path exists in code and is switched off. |

What the live app cannot do yet: recommend a choice, break a step into tasks, set a date, unlock an area, show a calendar, vary by role, or store an uploaded document. The gap and the plan to close it are in [docs/guided-app-plan.md](docs/guided-app-plan.md).

## Built and waiting for the founder's "publish"

The guided app is built on the branch `claude/project-reset` and is not on production yet.

| Piece | State |
| --- | --- |
| Five destinations | Today, My plan, My stack, Costs, Practice. Calendar and paperwork sit inside My plan; meetings, inventory and the older sections sit inside Practice. |
| Today | Opening readiness as a percentage of what she needs to open, an honest "On track" or "At risk" read of her date, what she has priced so far, her one next step, and this week. |
| My stack | Every choice in one list, marked chosen, already have, decision needed or later, plus what she told us she owns. |
| Costs | A simulator that uses only her numbers: monthly and yearly overhead, and how many treatments a month cover it. |
| Team | She adds a partner or friend, gives them steps, and sends them their list by message. Helpers cannot open her plan until sign-in is on. |
| Essentials first | Each area separates what she needs to open from what can wait until after. Steps that can wait never hold an area back. |
| Her own dates | She can set her own date on any step. |
| Her space | Steps ask what the rent includes (deposit, utilities, laundry) and whether the address allows her services (zoning, inspection). |
| From the source | Where we have checked them, links go to her own state's official pages (Massachusetts, Rhode Island and Florida so far). Other states get the national directories. |
| Inventory | A slim list of what she has: name, type, how many, where it is, and a photo. Plus and minus buttons, and a "running low" flag at her own number. Saved in her browser; photos stay on her device. It is not clinical inventory: no lot numbers, expiry dates or client records. |
| Launch menu | The first decision. For each service she is considering she answers three checks (does her license cover it, is she ready, can she fund it), sees our suggestion, and places it: open with it, or add it later. Her steps, paperwork, picks and the PDF follow the services she opens with. The app never rules on scope; it says her board decides. |
| Pictures | Every choice shows a logo or a picture: brand marks for Google, Microsoft, Aesthetic Record, GlossGenius and Square, and simple drawings for services and the other options. |
| Today | Her baseline as nine candles, one next decision or step, the blanks to fill, and this week's steps. |
| Checked vendor facts | Email and booking options show the advertised price with the date it was checked. Two more decisions come from the vendor research: which skincare line to start with (Circadia, Skin Script, Face Reality) and which treatment bed (manual or electric, with an example, its advertised price and its listed weight rating). Every figure shown was read on the vendor's own page on November 29, 2026. The full research ledger is in `knowledge/research/`. |
| Decisions | Nine: who helps set up the business, type of space, business email, booking tool, brand feel, logo, how to furnish the room, skincare line, treatment bed. Each shows two or three options and "Other". A pick appears only when her answers justify it, with the reason. |
| Steps and dates | 38 small steps with minutes, a due date and a link or shortcut. Dates work back from her opening date. Late steps can be moved a week. |
| Unlocks | Branding opens after Digital. Opening opens after everything else. She can open a locked area early. Finishing an area shows a short moment and what it unlocked. |
| Plan | A month calendar (a list on phones) with her steps, dates to keep, a Monday check-in and her opening date. |
| Stay compliant | A list by role and services, with "On file", renewal dates, a note for where she keeps the document, and "Check your scope" flags. |
| My practice | Her decisions, her look (palette, simple logo download), dates, and the older sections: purchases, digital tools, to-dos, full written plan. |
| Role | Physician assistant is now an answer in the assessment. |
| Opening guide PDF | Ten designed pages built from her plan: where she stands, her next four weeks, her decisions with our pick, her current steps, her paperwork, a cost worksheet, two messages she can send, and an opening-day check. Downloaded in the app and attached to the plan email. The older eight-page written report is still available. |
| Reminders | "Add to my calendar" gives her a calendar file with her steps, dates and renewals (renewals warn 30 days ahead). |
| Insurance | Places to ask for a quote, matched to her profession. Each line restates what the company says on its own site, with the date it was checked. No ratings, no ranking, no commission. |
| Setup requests | On a plan saved by email, "Ask us to set it up" sends one email to the founder with her verified address as the reply-to. It needs the `SETUP_REQUEST_EMAIL` secret; without it, or on production, it only records her interest in her browser. |

Not built yet: document upload and renewal reminders by email (both need accounts and storage on production), and a price and scope for the setup service.

A clickable mockup of the direction also exists as a private design canvas held by the founder.

## What gets built next

In this order:

1. The founder tries the guided app on staging and on a phone, and says "publish" or sends changes.
2. Set the `SETUP_REQUEST_EMAIL` secret on staging and decide what the setup service costs.
3. A person checks the six insurer pages before publishing; the automated check read them on November 29, 2026.
4. Accounts in production, then document upload and renewal reminders. See the plan.
5. Deepen the content from the core research file: waxing, lash and brow as services; a domain decision (registration and renewal prices); phone, website and bookkeeping choices; machine decisions only when the menu calls for them; payment fees by channel; official links for more states.
6. Research claims still to settle before use: Face Reality's order threshold (two figures published), Pabau and DioPulse prices (conflicting), SkinAct regular prices (only sale prices shown), and every quote-only clinical product. Vendor research arrives as a list of candidates; nothing from it reaches a customer until its price and source are checked on the vendor's own page.

## Business

- **Offer:** the free assessment and plan give away the direction; the paid app sells the follow-through.
- **Free and paid (founder decision, November 29, 2026):** the quiz, her written plan and her PDF stay free. The launch pass unlocks the guided app: decisions with our pick, dated steps, unlocks, the calendar and reminders, paperwork tracking, and saved progress. The free result is never taken away or held back to force a sale. Not built yet: today everything is open to everyone, because there is no checkout.
- **Price (founder decision, November 29, 2026):** one payment of **$400 for 12 months**, sold as a launch pass, not a subscription. The **first 10 buyers pay a founding price of $200** in exchange for feedback and a quote we may publish. After those 10, the price is $400. A $40 monthly option is held back and added only if buyers say the up-front payment is what stops them. None of this is published or validated yet: there is no checkout, and the only price signal so far is one interview.
- **Optional service:** fixed-scope IT setup (email, domain, tools), priced separately. Not a helpdesk.
- **Later:** disclosed affiliate referrals. Not a subscription, and no coaching sessions, unless the founder decides otherwise.

## Decisions still open

- How much of the guided app a visitor can try before buying the pass. Earlier figures ($99 a year, $200 one-time as the standing price) are superseded by the price above.
- What happens after 12 months, and the refund terms.
- Price and scope of the IT setup service.
- Turning on accounts and email in production (needs a server and database there).
- Where uploaded documents are stored, and the privacy terms that go with it.
- A lawyer's review of the claims, terms and privacy notice before charging.
- Which states get researched first.

## How work happens

- Claude leads product, design and engineering under the founder's direction (founder decision, November 29, 2026). Anyone else contributing starts from this page.
- Work happens on a branch. Nothing reaches production until the founder says "publish" for that specific change.
- Read [PROJECT.md](PROJECT.md) for the code map, checks and the deploy routine.

Candle 01 can use original, unbranded category illustrations labeled “Illustration only.” Brand cards explain that Medspa Milestone is independent and does not resell products. Selecting a brand saves a planning preference. A separate link opens its website.

### Guided candle interaction

Imagine, Personalize, Collect, Review and Complete are the shared interaction standard. Each decision starts with what the founder wants to do. She opens the evidence when it helps her choose. In Vision she selects services, explores products and equipment, reviews her opening menu and sets or defers her service prices before lighting the candle. Her collection stays available while she works.

Every service in the opening vision, including one for later, contributes once to Ember’s progress after a product or device is saved. The founder’s role informs the requirements reminder in the vision review. She can change her current professional role and practice setup on Today. Completing My Menu reveals the printed menu from the top. Ember’s Unlock to edit reopens it for changes.

The locked service vision is one framed summary of the practitioner’s actual selections. My Menu builds single visits or series from those selections in a drawer. The finished menu groups shared enhancements and hands individual product demand and treatment rates to Money.

### Today, Sprint 1

Today shows seven launch chapters through two four-pillar views. Business connects both views. The weekly card holds assigned tasks and the Blueprint celebrates a completed launch plan. See [the shared Sprint 1 plan](docs/today-sprint-1.md).

In My Milestone, opening a Space & Room task shows guidance for the opening menu. The weekly action stays on the row. Today reopens the same task and its local answers.

Today puts due external follow-ups first with Ember and a compact calendar. My Milestone keeps stable task identities. Profile collects saved terms, open callbacks and a dated decision log with a local PDF download.

Opening essentials is the first-day checklist for Treatment Room Gear and Facial Products. A founder records what she already has, how many, and whether they are at home or in the suite. Services and the chosen suite supply the starting list. Costs and bed price choices belong in Money. A product can keep an expiration month for Service Safety. Both Service Safety entry points open the same guide.

Opening Inventory defaults to adding the founder’s own product by name. Show a shared unbranded thumbnail in the form and saved row. Room gear remains an alternate list in the same form.
