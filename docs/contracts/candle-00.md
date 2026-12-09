# Contract: Candle 00, My Foundation

**Build:** 175. **Engine:** MMGuide 1.8.48. **Knowledge:** `2026-12-09.guide.49`. **Plan format:** 15 (unchanged). **Founder decision:** December 9, 2026 (option A: two new Foundation answers, one number for what she can invest, no reserve saved). **Engine side:** [engine-parts.md, Build 175](engine-parts.md#build-175-candle-00-my-foundation) and section 3.6a `direction`. **Tests:** `tests/candle-00.test.mjs` (engine), `tests/candle-00-ui.test.mjs` (words, no dropdowns, Services order), `tests/browser/candle-00-flow.cjs` and `tests/browser/candle-00-profile.cjs` (screens).

Candle 00 is the foundation under the four workspace candles. It asks eight things once, in one calm flow, and every later screen reads the answers. It is not a second recommendation engine: it only gives the existing engine (fit, `money.left`, Opening / Considering / For later, attention) the two answers it did not have.

## The rules behind it

1. **Answer once.** A question she already answered (in the assessment, My Profile or anywhere in her plan) is carried forward: shown as done, skipped by Continue, editable with one tap.
2. **Still deciding is an answer.** "Still deciding", "Not sure yet", "Still exploring" and "Help me decide" let her move on. They never write a made-up value.
3. **Unknown stays unknown.** Not sure about money leaves `capital` empty, never $0.
4. **Nothing is blocked.** Her strategy changes the order things are shown in and Ember's one line. No treatment is hidden, locked or removed.
5. **Changing an answer never deletes a decision.** Every write is the same engine call My Profile uses; the plan re-reads, nothing she picked elsewhere is cleared.

## The eight questions and where each answer goes

| # | Question | Choices | Engine write | Answered when |
| --- | --- | --- | --- | --- |
| 01 | Your name | text | `host` first-name writer, top-level `firstName` (unchanged place) | a name is saved |
| 02 | Your practice name | text, Still deciding | `G.setBlank(plan, K, 'practice_name', text)` (on her device only, as today) | a name is saved, or passed |
| 03 | Your role | `G.profileOptions.role`; students pick Other background | `G.setPlanningProfile(plan, role, team)` | role is set and not `unsure`, or passed |
| 04 | Your state | one-tap list of the 51 in `MMModel.STATES`, Still deciding | `G.setFoundation(plan, K, 'region', name)` | region is set, or passed |
| 05 | How you will practice | `dec:space-type` options (suite, sublease, lease), Already open, Still exploring | `G.choose(plan, K, 'dec:space-type', option, asOf)`; Already open is `G.setFoundation(plan, K, 'stage', 'operating')` | the space decision is made, she is open, or passed |
| 06 | How you want to start | lean, strategic, elevated, Help me decide | `G.setFoundation(plan, K, 'strategy', id)` | any choice |
| 07 | What you can put into opening, and what matters most | $5,000 to $50,000 chips, custom amount, Not sure yet; then the `priority` choices | `G.setCapital(plan, amount or null)`; `G.setFoundation(plan, K, 'priority', id)` | both asked |
| 08 | When you hope to open | 30 / 60 / 90 days, 6 months (each shows its real date), pick a date, Still exploring | `G.setBlank(plan, K, 'opening_date', date or '')` | a date is set, or passed |

The words for strategy and priority come from the field's `choices` in `connect.foundation.fields` (read them from `guide().foundation.fields`). A screen never keeps its own copy.

Question 07 says "After the cash you keep aside." The reserve itself is not asked or saved; what she can invest is Money's one number.

### What is kept on her device only

`host.keep('foundation:00', { passed: [sceneIds], litOn, met })`:

- `passed`: the questions she moved past with Still deciding, Not sure or Still exploring.
- `litOn`: the day she completed Candle 00, so the ceremony plays once.

Neither is part of her plan. On another device the questions she passed (and her practice name, which stays on the device it was typed on) show as open again, and Candle 00 reads as not yet set there until she completes it on that device. This is the price of not adding saved fields. The example founder (`?sample=1`) always reads as set.

One count is used everywhere: `ui.foundation00Progress(guide)` returns `{ done, answered, total: 8 }`. `done` means Candle 00 is lit on this device; `answered` includes the questions she passed. Today's card, My Road's badge and My Profile all read it, so they never disagree.

## Where Candle 00 shows

| Place | Before it is complete | After |
| --- | --- | --- |
| Today | On her first day only (where Start your Vision would show), the one card: "Build my foundation", "Continue my foundation" or "Review my foundation", with N of 8. Her own picks and anything dated today come first. A plan past its first step keeps its own card | Gone; Today's usual next step (Start your Vision) |
| My Road | A slim "00 Foundation · N of 8" line at the top of the candle dial (the dial stays at or under 200 px); tap opens the flow | "00 Foundation · Set"; tap opens My Profile |
| My Profile (avatar menu) | "My Foundation · 00 · N of 8" at the top of the sheet; opens the first open question (`resume`) | "My Foundation · 00 · Set"; opens the summary (`reveal`) |
| Services | Services keep their usual order | When she has a strategy or a priority, the service cards and each service's treatment filters follow `direction.order`. Each service card carries at most one Ember line: the first line about that service not already said higher on the list. When a service has several machines, the "over" line names the machine it is about. The "over" line shows with no strategy too, because it is about her money |

## The reveal and the ceremony

- **Reveal:** "Here is the practice you are building, {name}." One Ember card with `direction.lead.text`, a summary row per question (tap to edit), and one filled button, "Complete my foundation".
- **Ceremony:** the shared `MMCandleCeremony` ([candle-ceremony.md](candle-ceremony.md)) with Candle 00 words: "Your foundation is set." Then Home, My Road, and the lit candle travels to the 00 badge. No travel when she prefers reduced motion. Never replays after a reload or an edit.
- **Leaving:** "Save & exit" at the top of every question (in place of the close button) keeps what she answered; it is hidden during the ceremony.

## Build 176 additions (Lu, December 9)

- **Ember's loading screen.** Ember holds a tablet while a small plan fills in (four lines tick in, the 00 candle lights), with "Ember is getting your plan ready." It comes first the first time she opens Candle 00 on a device (`met` in the device record) and at the start of every walk-through. It moves on by itself after about three seconds (sooner with reduced motion); a tap skips it. Drawn in code around `/images/ember/thoughtful.webp`; no new picture.
- **Walk through onboarding.** A line in My Profile under My Foundation (`data-c00="walk"`, `ui.actions.foundation00('walk')`): the loading screen, all eight questions in order (answered ones too), the summary, and the ceremony again on purpose. Her answers change only if she changes them.
- **One question from another screen.** `ui.actions.foundation00('0'` to `'7')` opens that question alone: the button says Save and brings her back where she was; no Back. My Menu's practice name uses it (`data-id="1"`).
- **Her practice name on My Menu** is print from `g.practiceName`, never a typing field there. Empty, it reads "Add your practice name"; a tap opens question 02.

## Screen modules

| File | What it owns |
| --- | --- |
| `public/companion/foundation-00.js`, `.css` | The flow, the reveal, the ceremony call, the Today card (`ui.foundation00Card`) and the My Road badge (`ui.foundation00Badge`). Opens with `ui.actions.foundation00(id)` (`data-cx="foundation00"`): `''` the summary once set, otherwise the first open question; `resume` the first open question; `reveal` the summary; `0` to `7` one question |
| `public/companion.js` | `host.setFirstName(name)`: her name, in the same single plan write as before (top-level `firstName`, unchanged place) |
| `public/companion/connected-records.js` | My Profile: the 14 Foundation fields, edited with a one-tap list (no dropdowns), the link to Candle 00. Every field shows its words: `stage` now carries `options` and `choices` in guide.json, like `strategy` and `priority` |
| Services screens | Order and Ember's line from `g.direction`; nothing else on the cards changes |

## What the screens never do

- Compute a fit, a total or what is left. All of it comes from `guide()`.
- Save a field that is not in the table above.
- Use "must", "required", or say she is approved, compliant or licensed.
- Use a native dropdown.
- Show more than one filled button in a view.
