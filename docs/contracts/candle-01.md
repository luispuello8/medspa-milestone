# Contract: Candle 01, Your Opening Services

**Engine:** MMGuide 1.3.0 in `public/launch-guide.js`. **Knowledge:** `2026-11-30.guide.11`. **Tests:** `tests/candle-01.test.mjs` (14). **Approved journey:** [design/approved/candle-01.md](../../design/approved/candle-01.md).

This is what the engine gives the Candle 01 screens and what the screens may save. Build against this page, not against engine internals. If the screens need something that is not here, ask in the handoff log and it gets added here first.

## How a screen plugs in

Write the screens in `public/companion/candle-01.js`, loaded after `companion.js`. Register one function:

```js
window.MMCompanionFlows = window.MMCompanionFlows || {};
window.MMCompanionFlows.candle01 = function (host) { /* open your flow */ };
```

The companion calls it whenever she opens the first candle (from Today, from the staircase, from anywhere). Until that function exists, the current menu screen runs, so nothing breaks while you build.

`host` is `window.MMCompanionHost`:

| Member | What it is |
| --- | --- |
| `host.guide()` | The whole engine output for her plan today. Read `guide().vision` and `guide().menu` |
| `host.change(fn, quiet)` | The only way to save. `fn` receives her current progress and returns new progress from an engine call. It saves to her real plan and returns the fresh `guide()`. `quiet` hides the "Saved" chip |
| `host.G`, `host.knowledge` | The engine and its knowledge, for the write calls below |
| `host.today()` | Today as `YYYY-MM-DD`. Pass it as `asOf` |
| `host.openFlow(label, tag)`, `host.openSheet(label, html, tall)` | Open a full-screen flow or a bottom sheet. Both return the layer element. The phone's back gesture closes them |
| `host.swap(body, html, back)`, `host.close()`, `host.closeThen(layer, fn)` | Slide to another page inside a flow, close, close then do something |
| `host.toast(text, action, fn)`, `host.buzz(ms)`, `host.after(ms, fn)`, `host.reduceMotion` | Feedback. `after` runs at once when she prefers reduced motion |
| `host.startDecision(id, layer)`, `host.startSteps(areaId, stepId, layer)`, `host.openArea(id)`, `host.showTab(name)` | Hand off to the rest of the app when she is done |
| `host.nextCta(guide().next)` | The plain-words label for whatever comes next on her road |
| `host.remember(text)` | Adds a line to "what you did" on the pause screen |
| `host.esc`, `host.fmt`, `host.candle`, `host.art`, `host.icon`, `host.thumb`, `host.vmark` | Escaping, dates, and the existing drawings and marks |
| `host.isSample()`, `host.firstName()`, `host.answers()` | Whether this is the made-up example, her first name, a copy of her assessment answers (read only) |

Example of a write:

```js
var g = host.change(function (p) { return host.G.setIntent(p, host.knowledge, 'micro', 'considering', host.today()); });
```

## What you read: `guide().vision`

| Field | Meaning |
| --- | --- |
| `saved`, `savedOn`, `revisedOn` | Whether she has saved a starting vision, and when. `revisedOn` appears after she changes a saved vision |
| `canSave` | False when nothing is in her vision. Disable the save action |
| `path` | `'know'` or `'discover'`: which way in she took last. Empty until saved |
| `kit` | The id of the last inspiration kit she applied, or empty |
| `services[]` | Every service category we can show, in menu order. See below |
| `kits[]` | The inspiration kits. See below |
| `implications` | What follows from her vision. See below |

### `vision.services[]`

One entry for each of: Facials (`skin`), Microneedling (`micro`), Chemical peels (`peels`), Injectables (`inject`), Laser and energy treatments (`devices`), Body treatments (`body`).

| Field | Meaning |
| --- | --- |
| `id`, `name`, `icon`, `needs` | Identity and one plain line about what it involves |
| `researched` | True for facials and microneedling only. False means we have no equipment, cost or step research for it |
| `inVision` | Whether it is on her menu at all |
| `intent` | `'open'` (opening with), `'considering'`, `'later'`. Empty when not in her vision |
| `chosen` | False when the intent is only a default from her assessment and she has not touched it. Show it as a suggestion, not a decision |
| `fromAssessment` | True when she picked it in the assessment. Do not ask her again |
| `confirmation` | `'reported'` (she told us her license covers it), `'needed'`, `'outside'` (she told us it does not), `'unresearched'`. Independent of `intent` |
| `scope`, `ready`, `afford`, `suggest`, `reason` | The three optional checks and the engine's suggestion from them. Use as context. Never require them |
| `treatments[]` | `{ id, name, note, selected, bringsNeed }`. Only facials have treatments today. `bringsNeed` names a machine that joins her opening list when she opens with that treatment |
| `system` | Null, or `{ need, title, value, name, options[], owned }` for a service with a system to prefer (microneedling). `value` is `''`, `'own'`, `'later'`, `'other'` or a product id. `options[]` are checked records with `price.kind` (`'quote'` means the company lists no price) |

### `vision.kits[]`

`{ id, name, blurb, note, services, treatments, explore, applied, unresearched }`. `services` maps a service id to an intent. `explore` lists treatments to suggest, not tick. `unresearched` names the services in the kit we have not researched: show it. Kits are illustrations. They are never eligibility.

| Kit | Sets |
| --- | --- |
| Essential Facial Studio | Facials: open. Signature and hydrating ticked. Acne-focused to explore |
| Advanced Skin Studio | Facials: open. Microneedling: considering. Hydrodermabrasion to explore |
| Medical Aesthetics Practice | Injectables, microneedling, peels: considering |
| Boutique Medspa | Facials: open. Microneedling, injectables, body: later |

### `vision.implications`

Only things the engine has researched. Nothing here is a price estimate, a readiness statement or a clinical claim.

| Field | Meaning |
| --- | --- |
| `opening`, `considering`, `later` | Service names by intent |
| `equipment`, `skincare`, `software` | What her opening services put on her list, by name. Items she owns are left out |
| `alreadyHave` | What she owns, so she sees it was recognised |
| `waiting` | What stays off her list and budget until she opens with a service she is considering or keeping for later |
| `broughtForward` | Machines that joined her opening list because of a treatment she ticked |
| `space` | What her room should have |
| `requirements`, `requirementsToConfirm` | How many requirements apply, and how many are not on file yet |
| `needsConfirmation` | Services in her opening or considering list whose scope is not confirmed |
| `unresearched` | Services in her vision we have no research for. Say so plainly |
| `money` | `{ counted, monthly, notYetPriced, complete }`. `counted` is what her plan counts so far. `notYetPriced` is how many items have no number yet. Never show `counted` as a total cost of opening |

There is no consumables output yet. Do not show one.

## What you write

Every call takes her progress and returns new progress. Wrap each in `host.change`. Invalid input returns the progress unchanged, so a bad call can never corrupt her plan.

| Call | Effect |
| --- | --- |
| `G.setIntent(p, K, serviceId, intent, asOf)` | `intent` is `'open'`, `'considering'`, `'later'` or `'remove'`. Adds a service the assessment did not have, or takes one off her menu. Her assessment answers are never rewritten |
| `G.setTreatments(p, K, serviceId, ids, asOf)` | Replaces the ticked treatments for that service |
| `G.setSystem(p, K, serviceId, value, name, asOf)` | `value` is `''`, `'own'`, `'later'`, `'other'` or an option id. `name` is her own words for `'own'` and `'other'`. `'own'` marks the system as hers so it is not bought again. Nothing else here is a purchase |
| `G.applyKit(p, K, kitId, asOf)` | Sets the kit's intentions and ticks its treatments. Never removes what she already has. Everything it sets can be changed |
| `G.setMenu(p, K, serviceId, 'scope' \| 'ready' \| 'afford', value)` | The optional checks. `scope`: `yes`, `unsure`, `no`. `ready`: `yes`, `training`, `no`. `afford`: `yes`, `tight`, `no` |
| `G.saveVision(p, K, asOf, path)` | Saves her starting vision and lights the first candle. `path` is `'know'` or `'discover'`. Calling it again on a saved vision records a revision |

## What happens downstream

- **Opening with a service** puts its equipment, skincare, software, steps and requirements on her plan.
- **Considering or later** keeps all of that off her list and her budget. It comes back the moment she opens with it.
- **Shared equipment** appears once, however many services use it.
- **What she owns** is recognised, from the assessment or from `setSystem(..., 'own')`.
- **Money already spent stays counted**, even if she later moves or removes the service.
- **Unknown costs stay unknown.** A system priced by quote adds no number.
- **Unresearched services** are saved in her vision and produce nothing else.
- **Every change is kept as history** in `guide().log` (`kind: 'menu'`).

## Candle completion

- The first candle lights when `saveVision` is called. `guide().menu.done` becomes true and the road moves to the next milestone.
- It records a starting plan. It is not readiness, permission or confirmation. `implications.requirementsToConfirm` is unchanged by it. Say so on the celebration screen.
- She can come back and change anything. The candle stays lit and `revisedOn` updates.
- A plan saved before this change still reads correctly: a service placed "now" reads as `open`, "later" as `later`.

## Persistence and errors

- `host.change` saves to her real plan in the browser straight away, and online by itself when she has opened her emailed link on that browser.
- Her own words (`system.name`) stay on her device and are never sent.
- If storage is unavailable the companion shows "Not saved on this device". You do not need to handle it.
- There are no network calls to make and no loading states to design for Candle 01. Everything is immediate.

## Fixtures

[docs/contracts/fixtures/candle-01.json](fixtures/candle-01.json) holds five founders, each with `answers`, `progress` and the `expect` summary of what the engine returns. They are generated by `scripts/build-candle-01-fixtures.mjs` with the real engine, and a test fails if they go stale.

| Id | Who |
| --- | --- |
| `knows` | Knows her services, picked two facials, prefers SkinPen, saved |
| `undecided` | Nothing chosen. Cannot save yet. The kits are her way in |
| `from-assessment` | Assessment selections only, untouched. Owns a bed |
| `unresearched` | Opening with facials and injectables, considering peels |
| `revising` | Saved ten days ago, device ordered, now moves microneedling to later and adds hydrodermabrasion |

To see one in the browser, paste its `progress` into a plan's `work.guide`, or load `MMGuide.build({ answers, progress, knowledge: MMGuideKnowledge, asOf })` in the console.

## Limits, said plainly

- Research exists for facials and microneedling only.
- Treatments exist for facials only. Of the six, hydrodermabrasion and LED-enhanced facial bring a machine. The other four bring nothing: we have not researched what they need.
- Microneedling has one checked system (SkinPen), priced by quote.
- The kit wording is taken from the approved direction. The founder has not reviewed these exact words.
- Imagery is not part of this contract. Add it under `public/images/`.
