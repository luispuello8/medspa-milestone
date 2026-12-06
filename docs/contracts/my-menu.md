# My Menu: the engine contract for what she sees when she first opens it

Claude, December 1, 2026, for the founder and ChatGPT. **Proposal, not built**, except where marked **implemented**. Sections 3 and 4 are **implemented in engine 1.7.18** (no format change); section 8 (upgrades, bundles, Done with menu) in **engine 1.7.22, plan format 5**; their text below is the contract as built, with the differences from the first proposal called out. The founder settled the navigation: she completes My Vision in Services, Candle 01 lights, and My Menu takes Build's place in the bottom bar. My Vision holds what she can work with; My Menu turns it into offers a client can book. ChatGPT owns the screens.

## 1. What the engine already supports (implemented, engine 1.7.17, plan format 4)

| Need | Where |
| --- | --- |
| Her offers, in her words, built from her collection: `treatment`, `enhancement`, `package` | `offerings[]`; `G.setOffering`, `G.removeOffering`, `G.offeringState`; read `guide.vision.offerings[]` ([v3 coordination, 4b to 4d](candle-01-v3-coordination.md)) |
| An offer references her picks; a pick she removes later stays referenced and is flagged, never silently repaired | `uses[].missing`, `offering-uses-missing:<id>` in `G.attention`; ids are never reused while referenced (1.7.17) |
| Removing an offer leaves her Vision picks intact | `removeOffering` touches only `offerings` |
| Collecting or naming changes nothing in Money | Rule M; tested in `tests/offerings.test.mjs` and `tests/services-collection.test.mjs` |
| Published price examples with their source, only when the kind of visit and length match | `offerings[].evidence.groups[].items[].source` |
| Time added by a standalone enhancement | `offerings[].minutes` may be zero for an add-on performed during the booked visit. A missing value means the founder has yet to enter a duration. Treatment visits start at five minutes. |
| What is still unpriced or unconfirmed underneath an offer | `offerings[].dependsOn`, `costing` |
| Opening a screen creates nothing | every read is a function of her plan; only a write changes it |

## 2. The four menu groups, mapped to the existing kinds

| Group | Meaning | Today | Gap |
| --- | --- | --- | --- |
| Core Services | A bookable treatment | `kind: 'treatment'` | None |
| Enhancements | Added to a treatment in the same appointment | `kind: 'enhancement'` | None |
| **Bundles** | **One appointment**: a treatment with enhancements, sold as one offer ("Facial + Enzyme, $115") | Not representable. A `treatment` cannot include other offers; a `package` means visits sold together | **Gap A** |
| Packages | **Several visits sold together** ("three facials, $400") | `kind: 'package'` with `includes[].qty` as the number of visits | None |

**Gap A, closed in 1.7.22 (section 8).** A bundle needs a new allowed value, `kind: 'bundle'`, with `includes` of exactly one treatment and one or more enhancements, each `qty: 1`, meaning one appointment. A package may then include treatments, enhancements and bundles; a bundle may include only treatments and enhancements; so nothing ever contains a package, and no loops are possible. An engine at format 4 would **drop** an offering with an unknown kind when it reads the plan, so this is a format change (level 5) and the founder's decision. Until then, the screens have Core Services, Enhancements and Packages; a bundle is shown as the next thing to add. Memberships wait, as asked.

## 3. "Suggested from your vision" (implemented, engine 1.7.18, no new saved field)

**The ideas live in the knowledge, not in the code.** A `menuIdeas` list in `knowledge/guide/guide.json`, one entry per idea, so ChatGPT and research can add ideas without an engine release. The first set is four, for facials; `validateKnowledge` checks each (kind `treatment` or `enhancement`, a known service, a visit of that service, declared approaches, needs as `{ category }` from the product categories or `{ need }` from the needs, reason text without a price or a clearance word). **As built, the third idea is `idea:exfoliating-enhancement`, "Exfoliating Enhancement", reason "You saved an exfoliant."**, not "Enzyme Enhancement": the category `exfoliant` also holds scrubs and acid peels, and the knowledge must not call a scrub an enzyme. ChatGPT can rename it in the knowledge.

```json
{ "id": "idea:hydrating-facial", "name": "Hydrating Facial", "kind": "treatment", "service": "skin", "visit": "trt:hydrating", "approaches": ["hands-on"],
  "needs": [{ "category": "mask" }], "also": [{ "category": "cleanser" }, { "category": "serum" }],
  "reason": "You saved a mask; a hydrating facial is built around it." }
{ "id": "idea:exfoliating-enhancement", "name": "Exfoliating Enhancement", "kind": "enhancement", "service": "skin", "needs": [{ "category": "exfoliant" }], "reason": "You saved an exfoliant." }
{ "id": "idea:led-enhancement", "name": "LED Enhancement", "kind": "enhancement", "service": "skin", "needs": [{ "need": "led" }], "reason": "You chose an LED device." }
{ "id": "idea:signature-facial", "name": "Signature Facial", "kind": "treatment", "service": "skin", "visit": "trt:signature", "needs": [{ "category": "cleanser" }, { "category": "mask" }], "reason": "You saved a cleanser and a mask." }
```

- `needs` must all be met by her collection (a product of that category, in any state but `later`) or her equipment planner (a model she preferred, owns, planned or committed to, for that need). `also` items are added to `uses` when she has them.
- **A combination (facial + LED) is suggested only when the library records that pairing.** It does not today: no relation says which device goes with which treatment. So the first set has no combinations; adding one needs a `pairs-with` relation in the library, which is research, not code (**Gap B**, no format change).
- Reason text is the idea's own words from the knowledge, shown as written; no Ember copy in the engine.

**Reads.** `G.suggestions(input, { service: 'skin' })` returns, in the knowledge's order:

```
[{ id: 'idea:hydrating-facial', name: 'Hydrating Facial', kind: 'treatment', service: 'skin', visit: 'trt:hydrating',
   uses: [{ id: 'prod:face-reality-hydracalm-mask', name: 'HydraCalm Mask', kind: 'product', why: 'needs' },
          { id: 'prod:face-reality-ultra-gentle-cleanser', name: 'Ultra Gentle Gel Cleanser', kind: 'product', why: 'also' }],
   reason: 'You saved a mask; a hydrating facial is built around it.', accepted: null },
 { id: 'idea:led-enhancement', name: 'LED Enhancement', kind: 'enhancement', service: 'skin',
   uses: [{ id: 'MMV-020', name: 'Celluma PRO Series 2', kind: 'system', why: 'needs' }], reason: 'You chose an LED device.', accepted: null }]
```

Each entry also carries `approaches` (the idea's, as declared) and `visit: ''` when the idea has none. `accepted` is the id of the offering she already made from this idea, or `null`. Ideas whose `needs` she does not have are not returned (a screen that wants them can read `G.suggestions(input, { service, all: true })`, each with `missing: [{ category } | { need }, ...]`, for "This needs something from your collection: Add to my Vision"). Without `service`, every service's ideas. A `needs` entry met by several items (two masks) lists them all, in collection order.

**What "having it" means, as built.** A product of that category in her collection in any state but `later`, and not one that left the library; a machine she **preferred, owns, planned or committed to** for that need. A **shortlisted** machine is being weighed, not had, and meets nothing.

**Writes.**
- **Add to menu:** `G.acceptSuggestion(p, K, 'idea:hydrating-facial', null, asOf)` creates one draft offering from the idea: its name, kind, visit, approaches and resolved `uses`, `status: 'draft'`, no price. **Accepting the same idea twice creates nothing the second time**: the engine finds the earlier offering and returns the plan unchanged; `G.suggestions` then shows `accepted: 'off:1'`. No new saved field: the match is derived.
- **The derived match, precisely.** An offering is "the one she made from this idea" when it has the idea's service, kind and visit (an enhancement idea matches only an offering with no visit), and **each of the idea's `needs` is met by one of its `uses`, by what the knowledge says that use is** (the product's category; the need the machine's brand answers). The match reads the knowledge, not her collection, so it holds after she removes the item (the offering is then flagged `missing`, and with `all: true` the idea still shows `accepted`). Her own entries (`my:`) have no category the knowledge can vouch for and meet nothing, so a facial built only on `my:1` is never read as an idea. The earliest matching offering wins when several match.
- **What the saved format cannot tell apart, and how it is kept safe.** An offering saves no idea id. Two ideas of the same service, kind and visit whose `needs` nest (one's needs a subset of the other's, such as an LED enhancement and an "LED and mask" enhancement) would make one offering match both, and the engine could name the wrong one. Telling them apart durably would need a saved idea id on the offering: a format change, the founder's decision. Until then **`validateKnowledge` refuses such a pair**, so the knowledge can only hold ideas the derived match distinguishes, and no ambiguous match is ever shown. The first four never collide: the two facials differ by visit, the two enhancements by need.
- **Customize:** `G.acceptSuggestion(p, K, ideaId, { name, uses, amount, minutes }, asOf)` creates the draft with her changes in one write. The same rule of one. **Her `uses` keep every item the idea needs** (the needs are what make it that idea, and what the match recognises); what she lists is added after them, filtered as `setOffering` filters (an item not in her collection or her equipment planner is dropped). Her `name` replaces the idea's; an empty one keeps the idea's. An idea whose needs her vision does not meet, an unknown idea or a bad day creates nothing; a plan above the engine's format is returned untouched.
- **Skip** is the screen's own memory (`host.keep('menu:skipped')`), not her plan; a skipped idea is not saved. If the founder wants skips to survive a change of device, that is a new saved field and his decision (**Gap C**).
- Opening My Menu creates zero offerings: `suggestions` is a read.

## 4. What depends on a Vision item (implemented, engine 1.7.18, no new saved field)

- `guide.vision.collection.byService[sid].items[].usedBy`: `['off:1', 'off:3']`, the offerings whose `uses` name this item (products and machines alike).
- `G.dependents(input, 'MMV-020')` returns `[{ id: 'off:2', label: 'LED Enhancement', kind: 'enhancement' }, { id: 'off:4', label: 'Deluxe Glow Facial', kind: 'treatment' }]`, so the screen can say "This device supports LED Enhancement and Deluxe Glow Facial" before she removes it.
- If she removes it anyway (`setPreference`, `setCandidate` or `setBuy` for a machine; `collect(id, null)` for a product), her offers and their prices stay; each shows the item as `missing`, and `offering-uses-missing:<id>` is in attention until she edits the offer. `dependents` still lists an offering whose use of the item is `missing`, so the screen can say it after the fact too. In the shareable copy the label is the engine's plain one ("Facial enhancement"), never her name.

## 5. Money (implemented in 1.7.19, no new saved field)

- `G.scenario(input, { visits: { 'off:1': 20, 'off:2': 12 } })` returns `{ monthly: 3340, lines: [{ offering, label, amount, visits, revenue }], unpriced: ['off:3'] }`: her prices times the visits she enters, offers without a price listed as unpriced and excluded, nothing about costs. Visits are passed by the screen for the scenario; saving them is a new field and the founder's decision (**Gap D**).
- Collecting, accepting a suggestion or naming an offer leaves `guide.money` unchanged (Rule M, implemented).
- Unknown costs stay open (`dependsOn`, `costing: 'incomplete'`). A published price example carries its practice, city, state, source and the day it was read (`evidence.groups[].items[]`, implemented).
- No cost per treatment is calculated: brands do not publish what one treatment uses, and we agreed never to invent it.

## 6. The worked example: a cleanser, a hydrating mask and an LED device

Her plan after Services: she chose hands-on and device-assisted facials, collected the Face Reality cleanser and HydraCalm mask (planned), and preferred the Celluma PRO for LED.

```
p = G.setApproaches(p, K, 'skin', ['hands-on', 'device-assisted'], D)
p = G.collect(p, K, 'prod:face-reality-ultra-gentle-cleanser', { state: 'planned' }, D)
p = G.collect(p, K, 'prod:face-reality-hydracalm-mask', { state: 'planned' }, D)
p = G.setPreference(p, K, 'led', { systems: ['MMV-020'] }, D)
```

**1. She opens My Menu.** `G.suggestions(input, { service: 'skin' })`, with `p.offerings` still `[]`:

```
[ { id: 'idea:signature-facial', name: 'Signature Facial', kind: 'treatment', visit: 'trt:signature',
    uses: [cleanser (needs), HydraCalm Mask (needs)], reason: 'You saved a cleanser and a mask.', accepted: null },
  { id: 'idea:hydrating-facial', name: 'Hydrating Facial', kind: 'treatment', visit: 'trt:hydrating',
    uses: [HydraCalm Mask (needs), cleanser (also)], reason: 'You saved a mask; a hydrating facial is built around it.', accepted: null },
  { id: 'idea:led-enhancement', name: 'LED Enhancement', kind: 'enhancement',
    uses: [Celluma PRO (needs)], reason: 'You chose an LED device.', accepted: null } ]
```

No enzyme enhancement: she has no exfoliant. No "Hydrating Facial + LED" combination: the library has no pairing on record (Gap B).

**2. She taps Add to menu on Hydrating Facial.** `p = G.acceptSuggestion(p, K, 'idea:hydrating-facial', null, D)` saves:

```
{ id: 'off:1', service: 'skin', kind: 'treatment', on: '2026-12-01', name: 'Hydrating Facial', approaches: ['hands-on'],
  visit: 'trt:hydrating', uses: ['prod:face-reality-hydracalm-mask', 'prod:face-reality-ultra-gentle-cleanser'], status: 'draft' }
```

`G.offeringState(p, 'off:1')` confirms it. `G.suggestions` now shows that idea with `accepted: 'off:1'`. Tapping Add again changes nothing. `guide.money` is unchanged.

**3. She customizes LED Enhancement before saving.** `p = G.acceptSuggestion(p, K, 'idea:led-enhancement', { name: 'LED Glow Boost', amount: 25, minutes: 15 }, D)` saves `off:2` with her name and price, `uses: ['MMV-020']`.

**4. Before she removes the LED device.** `G.dependents(input, 'MMV-020')` returns `[{ id: 'off:2', label: 'LED Glow Boost', kind: 'enhancement' }]`; the collection item for the Celluma shows `usedBy: ['off:2']`. The screen can say "This device supports LED Glow Boost".

**5. She removes it anyway.** `p = G.setPreference(p, K, 'led', { systems: [] }, D)`. Then `guide.vision.offerings[1]` reads `{ id: 'off:2', label: 'LED Glow Boost', amount: 25, uses: [{ id: 'MMV-020', missing: true, ... }], missing: true }`, and `G.attention` holds `offering-uses-missing:off:2`. Her price stands. `G.suggestions` no longer offers the LED idea (its need is gone), and `off:2` stays hers to edit or remove.

**6. A revenue scenario.** `G.scenario(input, { visits: { 'off:1': 20, 'off:2': 12 } })` gives `{ monthly: 300, lines: [...], unpriced: ['off:1'] }` until she prices the facial; with `off:1` at $125 it gives `2800`.

## 7. The smallest addition the screens need, in order

1. **Done (1.7.18):** `menuIdeas` in the guide knowledge (a first set of four for facials) and `G.suggestions` with `G.acceptSuggestion`: no saved-format change. Tests: `tests/my-menu.test.mjs`, the worked example of section 6 end to end.
2. **Done (1.7.18):** `usedBy` on collection items and `G.dependents`: no saved-format change.
3. Implemented in 1.7.19. `G.scenario` reads temporary monthly sales counts (whole numbers from 0 to 99,999). Each priced offering has one line. The total excludes unpriced offers and counts each package sale once.
4. **Gap A, `kind: 'bundle'`**: a format change, the founder's decision. **Gap B**, a `pairs-with` relation in the library for combinations: research. **Gap C** (saved skips) and **Gap D** (saved visit volumes): the founder's decision, both small.

Steps 1 to 3 are one internal build. Nothing here deploys anything.

## 8. Included and optional products, bundles, Done with menu (implemented, engine 1.7.22, plan format 5)

The founder asked for this on December 2, 2026, and approved the saved fields it needs. Gap A (bundles) is closed here.

**What is saved (format 5).** Three additions; a plan that uses none of them stays at its level, so the app (format 4) still reads it whole.

| Field | Shape | Rules |
| --- | --- | --- |
| `offerings[].upgrades` | `[{ use, amount?, name? }]` | On a treatment or enhancement. Each `use` is one of its `uses`, once; `amount` is her client price for that upgrade on this offering only (absent: not set); `name` is her words, private like the offering's name. Kept in the order of `uses`. A use not listed is included in the base price. |
| `kind: 'bundle'` | `includes: [{ offering, qty: 1, with? }]` | One appointment: exactly one treatment, any number of enhancements, each once; `with` names upgrades of that treatment sold in the bundle. At least one thing beside the treatment. A package may include treatments, enhancements and bundles; nothing includes a package. |
| `vision.menuDoneOn` | a date | "Done with menu". While set, `setOffering`, `removeOffering`, `acceptSuggestion` and `useInOffering` return the plan unchanged. Her Vision stays open. |

**Writes.**
- `G.setOffering(p, K, { id, uses, upgrades }, asOf)`: `uses` is her order, `upgrades` which of them are optional and at what price. `upgrades` given replaces the list; not given, an upgrade whose product is still used keeps its price. A use already on the offering stays when she re-saves it, even if it has left her Vision (kept and flagged, never dropped).
- `G.setOffering(p, K, { name, service, kind: 'bundle', includes: [{ offering: 'off:1', with: [id] }, { offering: 'off:2' }], amount }, asOf)`: a bundle that does not hold together is refused (plan unchanged).
- `G.useInOffering(p, K, offeringId, itemId, { optional, amount, name, state }, asOf)`: quick add from the editor. A product not in her Vision is collected first (`interested` unless `state` says otherwise); a machine is put on her comparison for its need (weighing, never a purchase). Without `optional` an item already on the offering keeps its role and a new one is included.
- `G.completeMenu(p, K, asOf)` needs her vision saved and at least one treatment. `G.unlockMenu(p, asOf)` removes the mark.

**Reads.**
- `guide.vision.offerings[].uses[]`: `{ id, name, kind, brand, brandName, category, image, state, role: 'included'|'optional', upgrade: { amount|null, name } | null, missing, ... }`, in her order. A missing use keeps its catalog name, brand and picture.
- `guide.vision.offerings[].includes[]`: `{ offering, qty, name, label, kind, with: [{ id, name, missing }], missing }`. A `with` item is missing when the treatment no longer offers it as an upgrade.
- `guide.vision.myMenu`: `{ completed, completedOn, canComplete, locked }`. `guide.vision.menuCounts.bundlesUnresolved`.
- `G.menuPreview(input, { service })`: `{ completed, groups: [{ kind, title, items: [{ id, title, minutes, amount, text, upgrades: [{ use, label, amount, text }], parts: [{ label, qty, with, text }], priced, missing }] }] }`, groups in the order Core services, Enhancements, Bundles, Packages, empty groups left out.
- `G.discover` items carry `usedBy`; collection items carry `image`, and a machine its brand id, the same as discovery.
- Attention: `bundle-unresolved:<id>` (a removed part or upgrade), beside `package-unresolved` and `offering-uses-missing`.

**Money.** Unchanged by any of this. Reusing a product is not a purchase. `G.scenario` counts her base prices only: an optional upgrade is never assumed revenue. A machine added from the editor is on her comparison, which is not in Money.

**Worked example (tests/my-menu-roles.test.mjs).** Ruby collects the Face Reality Ultra Gentle Gel Cleanser and HydraCalm Mask (planned) and the Christina Line Repair Glow Oxygen Peel (interested), saves her vision, and takes the Signature Facial suggestion. Before (format 4):

```
{ "id": "off:1", "service": "skin", "kind": "treatment", "on": "2026-12-02", "name": "Signature Facial", "approaches": ["hands-on"], "visit": "trt:signature",
  "uses": ["prod:face-reality-ultra-gentle-cleanser", "prod:face-reality-hydracalm-mask"], "status": "draft" }
```

`G.setOffering(p, K, { id: 'off:1', name: 'Haven Hydration Facial', uses: [cleanser, mask, enzyme], upgrades: [{ use: enzyme, amount: 20, name: 'enzyme upgrade' }], minutes: 60, amount: 95 }, D)`. After (format 5):

```
{ "id": "off:1", "service": "skin", "kind": "treatment", "on": "2026-12-02", "name": "Haven Hydration Facial", "approaches": ["hands-on"], "visit": "trt:signature",
  "uses": ["prod:face-reality-ultra-gentle-cleanser", "prod:face-reality-hydracalm-mask", "prod:christina-line-repair-glow-oxygen-peel"],
  "upgrades": [{ "use": "prod:christina-line-repair-glow-oxygen-peel", "amount": 20, "name": "enzyme upgrade" }], "minutes": 60, "amount": 95, "status": "draft" }
```

`G.menuPreview` then reads `Haven Hydration Facial · 60 min · $95` with `Optional enzyme upgrade +$20` under it. The Signature Facial suggestion shows `accepted: 'off:1'` (retired, although renamed). A second facial can include the same enzyme in its base price; both reference the one product in her Vision.

## 9. Her own product (implemented, engine 1.7.24, plan format 6)

The founder, December 2, 2026: we will never hold every product, so adding her own must be as easy as saving one of ours. Only a name is needed.

**Saved.** A `my:N` entry of `collect` may also carry, all optional:

| Field | What it is | Limits |
| --- | --- | --- |
| `brand` | The brand it belongs to, when it is one of ours | A brand id of the knowledge. One we do not have is refused |
| `brandName` | The brand in her words, when it is not one of ours | 40 characters. Never together with `brand`: naming one removes the other |
| `category` | Its type | One of the product categories |
| `tags` | Where else it is found | Up to three of the product tags, other than its category (an enzyme exfoliant is `exfoliant` with `['enzyme']`) |
| `about` | Her description | 160 characters |
| `amount` | What she pays for it | Above zero, to the cent |

A plan with any of these is format 6. A plan whose own products have only a name stays at its level. `G.collect(p, K, 'my:' or 'my:N', { name, service, state, brand | brandName, category, tags, about, amount }, asOf)`; an empty value clears one field; the rest are kept. A catalog product takes none of them.

**Read.** Her collection item and each offering `uses[]` entry carry `brand`, `brandName`, `category`, `tags` and `purpose` (her description) as a catalog product does, with `custom: true` and `image: null`: the screens show the illustration of its type. With a price, `price` is `{ kind: 'own', amount, per: 'once', label: 'Your price' }`; without, it is unknown as before. `G.discover` lists her own products first on the skincare shelf, under the brand and types she gave them, with `custom: true` and `collected: true`; they are never counted in `coverage` or `researched`.

**What it never does.** Her price is a note on her product: it never reaches her money or her opening budget. Her product never meets a menu idea's need (ideas are met by what the library knows, as before). Nothing she adds enters the shared catalog. `G.shareable` removes its name, `brandName`, `about` and `amount`; its type and a catalog brand stay.

**Screens (Build 40).** One form, `components.ownProductForm`, in three places: Discover your skincare (under the filters, with the brand and type she is browsing already chosen), My collection, and a service's page. A type is chosen by its picture. Her product's card says "Yours"; tapping it opens the same form to change or remove it.

### Build 52

Build 57 adds the derived boolean `personalized` on each selected service. The service list and the sticky button read the same completion rules for opening, considering and later services. The button can return from a completed service even when another service comes earlier in the list. The field adds no saved state or budget entry.

The guide derives `vision.buildProgress` from service-linked collection items. It returns `total`, `complete`, the next unfinished service ID and `ready`. Both opening and later services participate. Existing saved menus remain readable. The founder can correct her professional role and practice setup with `setPlanningProfile`. Enumerated overrides use the existing progress blanks and survive sync without replacing her assessment. The effective role drives the guide’s requirements guidance.

The optional extras picker reads `addOnOptions(input, {service})` from the collection. Discovery is an explicit second action. Facial masks, serums, exfoliants, enzymes and LED, plus upgrades expressly used for that service, are eligible. The editor excludes items already included in the treatment. An optional price belongs to the offering’s use and leaves its base price intact.

## Locked vision, series and enhancement layout (Build 68)

The founder approved format 7 on December 3. A treatment may store seriesVisits (2–20), sharedExtras, customExtras with an owner label, price and optional minutes, and minutes on individual product upgrades. An offering amount remains the price per visit. Series revenue uses the whole sale price. Existing plans retain their lowest sufficient format. Owner-entered names are redacted from shared snapshots. Money forecasts base product uses per service visit, optional uses separately, and container demand only with a known yield. Devices do not consume bottles.
