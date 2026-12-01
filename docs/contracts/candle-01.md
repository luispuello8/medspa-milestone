# Contract: Candle 01, Build Your Vision

**Engine:** MMGuide 1.7.11 in `public/launch-guide.js` ([what 1.7.11 adds: her vision counts before the first save, `G.attention`, `G.transition`](guidance.md#implemented-in-engine-1711)) ([what 1.7.5 adds: planning for what we have not researched](candle-01-preliminary-planning.md); [what 1.7.3 added for screens](../engine-register.md#for-chatgpt-what-changed-in-what-the-engine-gives-a-screen)). **Knowledge:** `2026-12-01.guide.17` with library `2026-11-30.library.8` ([what releases 6 and 7 added](knowledge-operations-review.md)). Each kit in `vision.kits` now carries `art`, the name of its drawing. **Tests:** `tests/candle-01.test.mjs` (14) and `tests/candle-01-relational.test.mjs` (21). **Approved journey:** [design/approved/candle-01.md](../../design/approved/candle-01.md). **Where brands and prices come from:** [knowledge-library.md](knowledge-library.md). **How the prototype maps to this page:** [candle-01-prototype-review.md](candle-01-prototype-review.md). **How the whole app fits together, and what is never rewritten:** [architecture.md](architecture.md).

This is what the engine gives the Candle 01 screens and what the screens may save. Build against this page, not against engine internals. If the screens need something that is not here, ask in the handoff log and it gets added here first.

**Status:** on `claude/candle-01-relational`, not merged. Written against the prototypes in `design/prototypes/` up to V3 (`ba963bb`) and the integration notes in `design/prototypes/candle-01-v3-handoff.md` (`0cef815`). The field names below are confirmed: build against them.

## The three rules behind everything here

1. **A vision is not a purchase.** Nothing she picks in Candle 01 buys anything, adds a number to her money, or makes a supplier decision. The one exception is said below: a device she tells us she already owns is recognised, so it is not bought again.
2. **Unknown stays unknown.** A missing price is `null`, never 0. A service we have not researched says so. No number is ever put into a field for her.
3. **No arithmetic on a screen.** Ranges, counts, suggestions and what is "set" all come from the engine.

## How a screen plugs in

Write the screens in `public/companion/candle-01.js`, loaded after `companion.js`. Register one function:

```js
window.MMCompanionFlows = window.MMCompanionFlows || {};
window.MMCompanionFlows.candle01 = function (host) { /* open your flow */ };
```

The companion calls it whenever she opens the first candle. Until that function exists, the current menu screen runs, so nothing breaks while you build.

`host` is `window.MMCompanionHost`:

| Member | What it is |
| --- | --- |
| `host.guide()` | The whole engine output for her plan today. Read `guide().vision` |
| `host.change(fn, quiet)` | The only way to save. `fn` receives her current progress and returns new progress from an engine call. It saves to her real plan and returns the fresh `guide()`. `quiet` hides the "Saved" chip |
| `host.G`, `host.knowledge` | The engine and its knowledge, for the write calls below |
| `host.today()` | Today as `YYYY-MM-DD`. Pass it as `asOf` |
| `host.keep(key, value)`, `host.recall(key)` | A small memory on this device for your flow: the stage she paused on, which hints she has seen. Not part of her plan, never sent. `keep(key)` with no value forgets it |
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
var g = host.change(function (p) { return host.G.setTreatmentIntent(p, host.knowledge, 'trt:acne', 'considering', host.today()); });
```

**Saving, agreed on November 30, 2026.** Every change saves at once. There is no draft and no discard. Tell her that progress saves as she goes, confirm before removing a choice she already made, and keep saving apart from completing: only her explicit "complete my vision" calls `saveVision`, and only that lights the candle. Revising a saved vision never puts the candle out.

## What you read: `guide().vision`

| Field | Meaning |
| --- | --- |
| `saved`, `savedOn`, `revisedOn` | Whether she has saved a starting vision, and when. `revisedOn` appears after she changes a saved vision |
| `canSave` | False when nothing is in her vision. Disable the save action |
| `path` | `'know'` or `'discover'`: which way in she took last. Empty until saved |
| `kit` | The id of the last inspiration kit she applied, or empty |
| `services[]` | Every service category, in menu order, with its treatments. **Stage 1, Define** |
| `preferences[]` | Brands, offers and systems, grouped by what they answer. **Stage 2, Personalize** |
| `pricing` | What she plans to charge for what she opens with. **Stage 3, Value** |
| `kits[]` | The inspiration kits |
| `implications` | What follows from her vision |

My Vision reads all of them. Nothing else is needed for it.

### Stage 1: `vision.services[]`

One entry for each of: Facials (`skin`), Microneedling (`micro`), Chemical peels (`peels`), Injectables (`inject`), Laser and energy treatments (`devices`), Body treatments (`body`).

| Field | Meaning |
| --- | --- |
| `id`, `name`, `icon`, `art`, `image`, `needs` | Identity, a drawing key and an approved picture if one exists (see Pictures), and one plain line about what it involves |
| `researched` | True for facials and microneedling only |
| `research` | `{ plan, brands, system, prices, treatments }`, each true or false: whether we have researched equipment and steps, brands, a device to prefer, menu prices, and specific treatments. Use it to say "we have not researched this yet" outright |
| `inVision` | Whether it is on her menu at all |
| `intent` | Where the service stands: `'open'` (opening with), `'considering'`, `'later'`. Empty when not in her vision. With treatments ticked, it is where the furthest ahead of them stands |
| `defaultIntent` | What she set for the category as a whole. Treatments with no intent of their own follow it |
| `chosen` | False when the intent is only a default from her assessment and she has not touched it. Show it as a suggestion |
| `fromAssessment` | True when she picked it in the assessment. Do not ask her again |
| `confirmation` | `'reported'` (she told us her license covers it), `'needed'`, `'outside'`, `'unresearched'`. Independent of `intent` |
| `scope`, `ready`, `afford`, `suggest`, `reason` | The three optional checks and the engine's suggestion from them. Context only. Never require them |
| `treatments[]` | See below. Facials have six, injectables have two (ideas only). The other services have none: the service is the thing she pictures |
| `group` | The key of the preference group this service's own choice lives in (`'skincare'` for facials, `'micro-device'` for microneedling), or empty |
| `prefers`, `picks` | What to show beside it in My Vision: names, and the same as records. See "What to show beside a treatment" |
| `price`, `examples` | Her price for the service as a whole, and what practices publish. See Stage 3 |
| `idea` | `{ other, later }` for a service with no preference group: an idea in her own words, and "help me with this later". This is the prototype's "Other services" card |
| `system` | The device choice in its earlier single-choice form. Same data as the service's preference group. Prefer `preferences[]` |

**`treatments[]`:** `{ id, name, note, art, image, selected, intent, ownIntent, bringsNeed, group, prefers, picks, price, examples }`

- `selected` and `intent`: each treatment she ticks has its own intent. The prototype's "Opening with / Considering / For later" per treatment is this.
- **The category is a shared default, not an override.** `setIntent` on a service sets `defaultIntent`. A treatment she set herself (`ownIntent: true`) keeps its own intent. A ticked treatment with none of its own follows the default.
- The service's `intent` then stands where the furthest ahead of her treatments stands. Opening with one facial means opening with facials. When every facial she ticked is only being considered, so are facials, and nothing reaches her opening list. Signature opens and hydrodermabrasion later: the hydro machine stays off her list.
- `bringsNeed` names a machine that joins her opening list when she **opens with** that treatment (hydrodermabrasion, LED). Considering it brings nothing.
- `group` is the preference group it belongs to.

### Stage 2: `vision.preferences[]`

One group for each thing a preference can answer. Today:

| `key` | Title | Kind | Covers | Brands |
| --- | --- | --- | --- | --- |
| `skincare` | Professional skincare line | skincare | Her facials, except the ones with a group of their own | Circadia, Face Reality, Skin Script, GlyMed Plus, IMAGE Skincare |
| `trt:dermaplaning` | Dermaplaning | supplies | Dermaplaning | DermaplanePro |
| `hydro` | Hydro facial system | device | Hydrodermabrasion | Glownar, Zemits, Hydrafacial, Glo2Facial, SkinAct |
| `led` | LED therapy | device | LED-enhanced facial | Celluma, LightStim |
| `micro-device` | Microneedling device | device | Microneedling | Crown Aesthetics (SkinPen), Candela, Refine USA, Dermalogica PRO |

The prototype asks treatment by treatment. That works directly: write with the treatment's id (or the service's id for microneedling) and the engine files it in the right place. See `setPreference`. The "Other services" card is `services[].idea`.

| Field | Meaning |
| --- | --- |
| `key`, `need`, `title`, `kind` | The key to write with. `need` is empty when the group is a treatment |
| `relevant` | True when it covers something she is opening with or considering. Show only relevant groups in the flow. This is the prototype's rule |
| `appliesTo[]` | `{ id, name, intent, treatment, hasOwn }`: what the group covers in her vision. `hasOwn` means that treatment has a choice of its own |
| `brands[]` | See below |
| `other` | A brand, product or system in her own words |
| `later` | "Help me compare later" |
| `owned` | She already has it. For a device this is real: see What you write |
| `chosen` | The names she picked in this group, ready to show |
| `overrides[]` | `{ treatment, name, brands, offers, systems, other, later, chosen, picks }`: treatments with a choice of their own |

**`brands[]`:** `{ id, name, kind, art, image, account, forTreatments[], fits, selected, offers[], systems[], source, checkedOn }`

- `account` is one plain sentence on how ordering works, read on the brand's own page on `checkedOn`.
- `forTreatments` and `fits`: the facials the brand is tied to, and whether she ticked one. Use `fits` to order cards, not to hide any.
- `offers[]`: `{ id, name, kind, art, image, priceKind, amount, per, basis, note, package, pack, includes[], soldOut, vendorYield, forTreatments[], selected, ledgerId, source, checkedOn }`. Named things on the brand's site. `kind`: `sample`, `bundle`, `kit`, `training`, `program`, `line` (one product), `consumable`, `accessory`.
  - `priceKind` says what the price is: `regular`, `wholesale`, `retail`, `promo`, `financing`, `account` (only after sign-in), `quote`, `unknown`. `amount` is `null` unless a regular or professional price was read on the page.
  - `vendorYield` is how many treatments the vendor says it gives. Show it as their words ("Their page says 64 facials"). Never divide by it.
  - `pack` is `{ count, unit }`: how many come together. `includes` names what a kit already holds, so it is not bought twice.
- `systems[]` (device groups only): `{ id, vendor, product, name, art, image, price, priceSeen, verifyFirst, selected, supplies[], source, checkedOn }`. `price.kind` is `cash`, `quote`, `lease`, `monthly` or `setup`. A lease is a lease, never the price. `priceSeen: false` means the number was not on the page when we looked: say "price not confirmed".
  - Packages (`offers[]`), supplies and brands carry `stale` too, with the same meaning.
  - `price` also carries `checkedOn` and `stale`. `stale: true` means the price was read more than 31 days ago: show it with its date and "check again".
  - `supplies[]`: what goes with that exact model, as `{ id, name, art, image, note, package, packs[], perVisit, priceKind, amount, source, checkedOn }`. `perVisit` says whether it is used up at each visit or is a part to replace now and then. `packs` are other ways to buy the same supply (a case of 24). An empty list means not recorded, never "needs nothing". Supplies of one model are never shown for another.

**Shared choice and a treatment's own choice.**

- A choice written with a service id is the shared choice for its treatments. A choice written with a facial's id is that facial's own.
- A treatment with no choice of its own follows the shared one. Each then shows the brands tied to it: with Circadia and Face Reality shared, the signature facial shows Circadia and the acne facial shows both.
- A treatment's own choice may be empty. "Nothing for this one" (`own: true`, no brands) is not the same as following the shared choice. `setPreference(treatmentId, null)` clears it, and the treatment follows the shared choice again.
- Reusing brands from another facial is yours to do on her explicit action: read that facial's `picks.brands` and write their ids to this one. Packages are not copied unless you copy them.
- She is never made to choose per treatment, and you may ignore the shared choice entirely and write only per treatment.

**What to show beside a treatment.** `picks` on every ticked treatment, every service in her vision and every `pricing` item: `{ own, brands[], systems[], offers[], other, later }`, with each brand, system and offer as `{ id, name, art, image }`. `own` says whether it is the treatment's own choice. Under a shared choice, a package tied to particular facials is listed beside those only. `prefers` is the same as plain names, without packages.

### Stage 3: `vision.pricing` and `examples[]`

`vision.pricing` is `{ items[], set, of }`. `items[]` is one `{ key, service, name, amount, minutes, prefers, picks, art, image }` for each thing she **opens with**: each treatment whose intent is open, or the service itself when it has no treatments. `set` of `of` have an amount. A missing price is `null`. When `of` is 0 she is opening with nothing yet, and no prices are needed.

Every service and treatment also has `price` (`null`, or `{ amount, minutes, setOn }`) so a price she noted for something she is only considering is kept and shown.

**`browse`** beside `examples[]` (engine 1.7.2): `{ count, buckets: [{ title, minutes, items[] }] }`. The single observations, meaning every kind of visit with fewer than three practices, gathered under a heading for the visit length ("30-minute visits", "Visit length not listed"), shortest first, each list by price. An item is an `examples[].items[]` entry plus its own `basis`. Show it as one list in place of one card per kind of visit. A heading is for browsing only: it has no range and no suggestion, and the screen must not work one out. A kind of visit with a range stays in `examples[]` only.

**`examples[]`** on each service and treatment: what real practices publish. One entry per kind of visit:

`{ basis, count, states, low, high, suggested, evidence, items[] }`, with `items[]` as `{ label, where, state, minutes, amount, note, source, checkedOn }`.

- `basis` says what is compared ("A 60-minute visit", "Face only, one visit"). Different kinds of visit are never mixed.
- `count` is practices, not menu lines: two lines from one practice count once.
- `low` and `high` are `null` below three practices.
- `suggested` is a starting price she may take or ignore. It needs eight practices of that kind of visit across three states, and is then the middle practice to the nearest $5. **One exists today: $120 for a 60-minute signature facial.** It is `null` everywhere else. Offer it as a button that calls `setPrice`, with the count beside it ("from 9 practices in 5 states"). Never put it in her field.
- `evidence` is `'thin'`, `'few'` or `'enough'`. Always show how many practices stand behind a number and when they were read.
- Say "a few practices we looked at". Never "average", "typical" or "market rate".
- `where` is the city and state. The business is reached through `source`. The founder has approved showing these, by city, for now.

Today, by kind of visit:

| What | Practices, states | Range | Suggested |
| --- | --- | --- | --- |
| Signature facial, 60 minutes | 9 in 5 | $65 to $150 | $120 |
| Acne-focused facial, 60 minutes | 4 in 3 | $100 to $165 | None |
| Microneedling, face only | 5 in 2 | $200 to $400 | None |
| Microneedling, face and neck | 3 in 2 | $250 to $550 | None |

Every other kind of visit has one or two practices, so items only.

Her price always starts empty, even where a suggestion exists. The first prototype pre-filled one. V3 does not, and neither may the production screen.

### `vision.kits[]`

`{ id, name, blurb, note, services, treatments, explore, later, applied, unresearched }`. `services` maps a service id to an intent. `treatments` are ticked as opening, `explore` as considering, `later` as later. `unresearched` names the services in the kit we have not researched: show it. Kits are illustrations, never eligibility.

| Kit | Sets |
| --- | --- |
| Essential Facial Studio | Signature and hydrating: open. Acne-focused: considering |
| Advanced Skin Studio | Signature and hydrating: open. Microneedling and hydrodermabrasion: considering |
| Medical Aesthetics Practice | Neurotoxin and dermal filler services: considering |
| Boutique Medspa | Signature and hydrating: open. Microneedling: considering. Neurotoxin and hydrodermabrasion: later |

These now match the prototype's presets.

### `vision.implications`

Only things the engine has researched. Nothing here is a price estimate, a readiness statement or a clinical claim.

| Field | Meaning |
| --- | --- |
| `opening`, `considering`, `later` | Service names by intent |
| `equipment`, `skincare`, `software` | What her opening services put on her list, by name. Items she owns are left out |
| `alreadyHave` | What she owns, so she sees it was recognised |
| `waiting` | What stays off her list and budget until she opens with a service she is considering or keeping for later |
| `broughtForward` | Machines that joined her opening list because of a treatment she opens with |
| `space` | What her room should have |
| `requirements`, `requirementsToConfirm` | How many requirements apply, and how many are not on file yet |
| `needsConfirmation` | Services in her opening or considering list whose scope is not confirmed |
| `unresearched` | Services in her vision we have no research for. Say so plainly |
| `exploring` | Every brand, system and own-words choice she made, by name |
| `consumables` | `{ id, name, note, forItem, source }`: what she will use up at every visit for the things on her opening list. Names only |
| `money` | `{ counted, monthly, notYetPriced, complete }`. `counted` is what her plan counts so far. Never show it as a total cost of opening |

Consumables carry no cost. We do not work out a cost per treatment, because that needs her brand's sizes, her protocol and her real prices.

## Pictures

Every picture belongs to one subject: a service, a treatment, a brand, an offer, a system or a supply. Each of those has two fields.

| Field | Meaning |
| --- | --- |
| `art` | Always present. One of the eleven drawings in ChatGPT's sprite: `skincare`, `kit`, `micro`, `hydro`, `led`, `supply`, `education`, `facial`, `device`, `consultation`, `body`. The fallback. A card is never empty |
| `image` | `null`, or `{ src, alt, kind, label, rights }`: an approved picture of exactly this subject |

- `src` is always a file on our own site (`/images/...`). The engine never hands a screen an address on someone else's site, so nothing is hot-linked.
- `kind` is `brand_mark`, `product_thumbnail`, `exact_model_thumbnail`, `vendor_bundle_art` or `representative_service`. A representative picture carries `label: 'Representative illustration'`: show the label. It is never offered as the exact product.
- `rights` is `own` or `reviewed`. Nothing else is published.
- A picture of one model is never lent to another. SkinPen Precision does not borrow the Elite's.
- **`image` is `null` everywhere today.** No mark or photo has been reviewed and saved yet. Draw `art`, and write a brand's name where its mark would go. If a picture fails to load, do the same. Her saved choices are never affected by a picture.

To publish a picture: save the reviewed file under `public/images/`, then tell Claude the subject id, the kind, the alt text and the rights. It becomes an asset record in the library and appears here with no change to a screen. The 12 company marks and the candidates in your research files are kept in the library as held references, so the monthly audit notices if one breaks.

Wherever a brand's name or mark is shown, the screen carries one line: names and marks belong to their owners, and Medspa Milestone is not affiliated with them.

## What you write

Every call takes her progress and returns new progress. Wrap each in `host.change`. Invalid input returns the progress unchanged, so a bad call can never corrupt her plan.

| Call | Effect |
| --- | --- |
| `G.setTreatmentIntent(p, K, treatmentId, intent, asOf)` | `intent` is `'open'`, `'considering'`, `'later'`, or `'remove'` to untick. Ticking a treatment puts its service in her vision and moves the service to match |
| `G.setIntent(p, K, serviceId, intent, asOf)` | The same for a whole service. For microneedling, peels, laser and body, which have no treatments, this is the intent. For facials and injectables it is the shared default: it moves the treatments that follow it and never one she set herself. `'remove'` takes the service off her menu. Her assessment answers are never rewritten |
| `G.setPreference(p, K, key, patch, asOf)` | `key` is a service id (the shared choice), a treatment id (its own choice), or a group key. You do not need to know the groups: `'skin'` files under skincare, `'micro'` under the microneedling device, `'trt:hydro'` and `'trt:led'` under their machine, any other facial gets a choice of its own, and a service we have not researched keeps an idea. `patch` is `{ brands, offers, systems, other, later, owned }`. Lists replace what was there. A field you leave out is kept. `null` clears the choice. Only ids that belong to the group are accepted, and an offer is kept only while its brand is: removing a brand drops its packages |
| `G.setPrice(p, K, key, patch, asOf)` | `key` is a service id or a treatment id. `patch` is `{ amount, minutes }` with either or both. A cleared field (`''` or `null`) is removed. `patch` of `null` clears the price. Minutes are 5 to 600 |
| `G.applyKit(p, K, kitId, asOf)` | Applies a kit. Never removes what she has and never steps back a treatment she already ticked |
| `G.setMenu(p, K, serviceId, 'scope' \| 'ready' \| 'afford', value)` | The optional checks |
| `G.saveVision(p, K, asOf, path)` | Saves her starting vision and lights the first candle. `path` is `'know'` or `'discover'`. Calling it again on a saved vision records a revision |
| `G.setTreatments`, `G.setSystem` | Earlier forms, kept working. Prefer the calls above |

`owned` in `setPreference`: exploring a model is never owning it. For a device (`hydro`, `led`, `micro-device`) `owned: true` is accepted only when the choice names a model (`systems`) or describes one in her words (`other`). It then marks the device as hers, so it leaves her shopping list. Unsetting it, or removing the model, undoes that. Money already committed is never touched: an order she placed stays an order. For skincare it is kept as her word and changes nothing. It is said of the shared choice, not of one facial.

Mapping from the prototype: `prefs[item].brands` is `brands` (or `systems` when she picks a model), `.offers` is `offers`, `.other` is `other`, `.help` is `later`, `.owned` is `owned`. Send library ids (`brand:circadia`, `prod:circadia-dream`, `MMV-078`), never the prototype's short names.

## What happens downstream

- **Opening with a treatment or service** puts its equipment, skincare, software, steps and requirements on her plan.
- **Considering or later** keeps all of that off her list and her budget. It comes back the moment she opens with it.
- **Shared equipment** appears once, however many services use it.
- **Money already spent stays counted**, even if she later moves or removes the service.
- **Unknown costs stay unknown.**
- **Unresearched services and treatments** are saved in her vision and produce nothing else.
- **Preferences and prices change nothing downstream** except a device she owns. The supplier decision still happens in Suppliers, and her prices do not reach the Money milestone yet (it is frozen). Do not promise that they do.
- **Every change of intent is kept as history** in `guide().log` (`kind: 'menu'`).
- **An order she already placed is never changed by anything on these screens.** When a choice here disagrees with one, the engine says so and you show it:
  - `vision.preferences[].committed` is `{ status, name, product }` when an order stands for that group, else `null`. Show it beside the choice ("You ordered the SkinPen Precision").
  - `vision.preferences[].conflicts[]` and `guide().conflicts[]` are `{ kind, need, title, status, text }`. `text` is a finished sentence. Kinds: `service-later`, `prefers-another`, `said-owned`, `decision-differs`. Show the sentence. Do not hide the choice and do not block her.
- **Taking a service off her menu keeps her three checks.** Adding it back does not ask again.
- **Any order, any door.** She may open this candle again at any time, from Practice or from the road. Read `guide()` each time you render. Never keep a copy of a choice in the screen.

## Candle completion

- The first candle lights when `saveVision` is called. `guide().menu.done` becomes true and the road moves to the next milestone.
- It records a starting plan. It is not readiness, permission or confirmation. Say so on the celebration screen, as the prototype does.
- She can come back and change anything. The candle stays lit and `revisedOn` updates.
- A plan saved before these changes still reads correctly.

## Persistence and errors

- `host.change` saves to her real plan in the browser straight away, and online by itself when she has opened her emailed link on that browser.
- Her own words (`other`, in any group or idea) stay on her device and are never sent. The ids she picked, her intents and her prices are saved online with the rest of her plan.
- Where she paused is yours to keep with `host.keep`. It stays on that device. Do not use `localStorage` yourself: the prototype's own key is not read by anything.
- If storage is unavailable the companion shows "Not saved on this device".
- There are no network calls to make and no loading states to design. Everything is immediate.

## Fixtures

[docs/contracts/fixtures/candle-01.json](fixtures/candle-01.json) holds six founders, each with `answers`, `progress` and the `expect` summary of what the engine returns. They are generated by `scripts/build-candle-01-fixtures.mjs` with the real engine, and a test fails if they go stale.

| Id | Who |
| --- | --- |
| `knows` | Knows her services, picked two facials, prefers SkinPen, saved |
| `undecided` | Nothing chosen. Cannot save yet. The kits are her way in |
| `from-assessment` | Assessment selections only, untouched. Owns a bed |
| `unresearched` | Opening with facials and injectables, considering peels |
| `revising` | Saved ten days ago, device ordered, now moves microneedling to later and adds hydrodermabrasion |
| `personalised` | Opens with a signature facial, considers an acne one with a choice of its own, picked brands and an offer, priced one facial, noted a system and a price for microneedling she is only considering |

To see one in the browser, paste its `progress` into a plan's `work.guide`, or load `MMGuide.build({ answers, progress, knowledge: MMGuideKnowledge, asOf })` in the console.

## Limits, said plainly

- Equipment, steps and requirements exist for facials and microneedling only.
- No skincare product has a price. Every one we could reach is account-only. The two amounts that exist are a training fee and an optional program.
- IMAGE Skincare and GlyMed Plus are brands with no offers: their product pages were behind a sign-in or had moved when we looked.
- No picture is approved yet, so every `image` is `null`.
- LightStim prices were never seen on a page (`priceSeen: false`). Glo2Facial offers are leases. Glownar and Zemits prices are regular prices beside frequent sales.
- Price examples are one or two practices for most kinds of visit. Only the signature facial has enough for a suggestion.
- Her own words have one place per group and one per treatment. There is no free list of several custom products.
- Her prices do not reach the Money milestone or any break-even figure. Nothing here is revenue.
- Imagery is ChatGPT's. This contract only names which drawing goes where.
