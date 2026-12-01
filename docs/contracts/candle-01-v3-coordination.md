# Candle 01 V3: baseline and coordination contract (Claude, December 1, 2026)

For the founder and ChatGPT, before any implementation. Everything marked **implemented** was read in the code on `test` today; everything marked **proposed** is not built, not merged and not accepted unless the founder says so. The founder's own shape for this direction is [services-facials-shape.md](services-facials-shape.md).

## 1. Baseline, verified today

| | Value |
| --- | --- |
| Integration branch | `test`, head `3be0c0d` (merge of PR #42) |
| Manifest top entry | Build 14, review founder, engine 1.7.12, guide `2026-12-01.guide.20`, library `2026-12-01.library.11` |
| Live test address | **Build 12**, commit `8ee1cc4`, engine 1.7.11, guide 19, library 11 (deployed December 1, 4:53 PM EST). Builds 13 and 14 were never deployed: the pipeline has no Cloudflare token. Tags on origin: `test-build-10` to `12` |
| Merged into `test` | engine 1.7.11 (`claude/vision-guidance`: E-37, `G.attention`, `G.transition`), engine 1.7.12 (`claude/engine-simplify`: named parts, one build per question, lease as a field, medical on services) |
| Not merged | `claude/open-item-memory` (engine 1.7.13, plan format 3: a proposal, 1 commit ahead); `claude/facials-shape` (documents only, 2 commits ahead) |

Outstanding before V3: deploy Build 14 from a signed-in computer when the founder asks (the live address will say Build 12 until then); physical iPhone Safari; the unassisted founder walk; E-39 (a confirmation after a saved preview); PR #27 (the hosted audit schedule); the pipeline secrets; research gaps (filler, replacement supplies, DioPulse and CarbonFrax pages, GlyMed); the founder's decisions in section 6.

## 2. What exists, with exact references (implemented)

Engine: `public/launch-guide.js`, MMGuide 1.7.12, `FORMAT = 2`. Every public call takes `input = { knowledge, asOf, progress, answers }` or `(progress, knowledge, …, asOf)` and returns a new progress; nothing mutates. Contracts: [architecture.md](architecture.md), [candle-01.md](candle-01.md), [guidance.md](guidance.md), [candle-01-preliminary-planning.md](candle-01-preliminary-planning.md).

| Concept | Write | Saved as | Read |
| --- | --- | --- | --- |
| Service interest | `setIntent(p, K, serviceId, intent, asOf)` with `INTENTS` `open`, `considering`, `later`, or `remove`; `setTreatments(p, K, serviceId, ids, asOf)`; `setTreatmentIntent(p, K, treatmentId, intent, asOf)` | `p.menu[serviceId]` `{ added, intent, place, treatments[], tIntent{}, scope, ready, afford, removed }` | `guide.menu` (`items`, `now`, `later`, `done`, `cleared`), `guide.vision.services[]` with `treatments[]` |
| Preference (interested; her collection today) | `setPreference(p, K, key, { brands, offers, systems, other, later, owned }, asOf)`; `key` is a group (a need id) or a treatment id (`prefGroup`) | `p.prefer[key]` (brands up to 8, offers up to 12, systems up to 6, other up to 60 characters, later, owned) | `guide.vision.preferences[]` (`brands[].offers[]`, `brands[].systems[]`, `chosen`, `overrides`, `committed`, `conflicts`), `services[].treatments[].picks` |
| Shortlist (alternatives) | `setCandidate(p, K, needId, productId, { quote, validUntil, note } or null, asOf)`, up to 3 per need | `p.compare[needId][MMV-xxx]` `{ quote, quotedOn, validUntil, note }` | `guide.shop.needs[].candidates[]` (never counted in money) |
| Purchase, ownership, quote, order, estimate | `setBuy(p, K, needId, patch, asOf)`; statuses in `BUY`: `researching`, `awaiting`, `quoted`, `ordered`, `received`, `owned`, `deferred`, `dropped`; fields `product`, `quote`, `validUntil`, `paid`, `listed`, `estimate`, `eta`, `ref`, `name`. `setSystem(p, K, serviceId, value, name, asOf)` is the device shortcut (`own`, `later`, `other`, or a model) | `p.buy[needId]` | `guide.shop.needs[]` (`state`, `tier`, `product`, `cost.kind` paid, listed, quote, estimate, lease, unknown; `coveredBy`), `guide.money` (`kinds`, `known`, `left`, `estimated`, `leftAfterEstimates`, `complete`), `G.fit`, `G.fitAll`, `G.relief`, `G.preview`, `G.previewOpening`, `G.reconcile` |
| Her price | `setPrice(p, K, key, { amount, minutes } or null, asOf)`; `key` is a treatment or service id | `p.prices[key]` | `guide.vision.pricing` `{ items, set, of }`; `services[].treatments[].examples` and `.browse` (published local prices by kind of visit; `MIN_EXAMPLES`, `SUGGEST_MENUS`, `SUGGEST_STATES` rules) |
| Budget, vision | `setCapital(p, value)`, `saveVision(p, K, asOf, path)`, `applyKit(p, K, kitId, asOf)` | `p.capital`, `p.vision` | `guide.vision.saved`, `canSave`, `implications` |
| What deserves attention; the candle moment | | | `G.attention(input)`, `G.transition(input, areaId)` ([guidance.md](guidance.md#implemented-in-engine-1711)) |
| Format safety, privacy | `G.FORMAT`, `G.newer(p)`, `G.normalize(p)`, `G.shareable(p)` strips her words (`other`, `name`, `note`, `practice_name`) | | `guide.format`, `guide.newerPlan` |

Host (ChatGPT's `public/companion.js`): `engineInput()`, `host.change`, `host.fit`, `host.attention`, `host.transition`, `host.openProduct`; the Candle 01 screens read `guide.vision` and write through the calls above. The shortlist button already calls `setCandidate`; a named owned device uses `setPreference` and the ownership confirmation.

Knowledge: `knowledge/research/library.json` (library 11) and `knowledge/guide/guide.json` compile through `scripts/compile-guide.mjs` into `public/launch-guide-knowledge.js`. Rules: [knowledge-library.md](knowledge-library.md).

| Library record | Fields today | Count |
| --- | --- | --- |
| `brand:` | id, name, kind (`skincare`, `supplies`, `device`), ledger, account, sources, status | 30 |
| `prod:` | id, brand, name, kind (`sample`, `bundle`, `program`, `training`, `line`, `kit`, `consumable`), note, sources, status | 43 |
| `offer:` | id, product, seller, market, source, prices[] (`readOn`, `kind`: regular, account, …, `amount`, `per`, `basis`), status | 22 |
| `link:` | subject, service, need, treatments, relation (`explore`, `system`) | 40 |
| `relation` | from, to, kind (`fits`, `pack-of`, `includes`, `alternative`), source, perVisit | 9 |
| `use:` | id, need, name, note | 3 |
| `price:` (menu) | service, treatment, practice, city, state, label, minutes, amount, basis, source, readOn, status | 71 |
| Ledger `MMV-` (`vendor-ledger.json`) | category, vendor, product, fit, capability, upfront, monthly, regular, basis, terms (`lease`), leaseMonths, partial, otherCosts, verifyFirst, source, check | 101 |

Compiled for the engine: `services` (id, name, needs, researched, preferNeed, medical), `treatments` (id, service, name, need, note), `brands` (id, name, kind, key, need, relation, services, treatments, account, source, checkedOn, ledger, art, offers[]), `needs` (id, group `room`, `skincare`, `devices`, `software`, `supplies`; services, tier, cats, art, why), `catalog.records`, `consumables`, `systemSupplies`, `menuPrices`, `images`, `art`, `kits`.

## 3. Gaps, concept by concept

| Concept | Today | Gap |
| --- | --- | --- |
| Approach selection | None. A brand is tied to treatments and to a group key; a need is tied to services | No "hands-on", "device-assisted", "both" on a service; nothing in the library says which approach a line, machine or product serves; nothing saved for her choice |
| Granular collection | Offers under a brand (15 compiled, mostly bundles and kits) collected per group through `prefer[key].offers` (up to 12); models through `prefer[key].systems` (one preferred) and `compare` (three shortlisted); ownership per group (`prefer.owned`) or per need (`buy.status = owned`) | No individual products with a category (cleanser, mask, SPF), a one-line purpose or a published price; no per-item state (interested, planned, owned, later) for a product; a removed or renamed library id is silently dropped from her plan on read (`clean`), with no "stale" signal |
| Alternatives without double counting | Implemented: the shortlist is never counted; a chosen product covering another need is counted once (`coveredBy`, 1.7.10) | None for equipment. Products under a line are not money items at all (see section 4, rule M) |
| Custom entries | `prefer[key].other` (one per group, 60 characters), `buy[need].name`; both stripped from the shareable copy | One custom entry per group only; no custom product with its own state |
| Draft services | None. Treatments are fixed knowledge ids; her prices are keyed to them | No offering with her own name, duration and references to collected items; no draft state |
| Enhancements, packages | None | No add-on kind, no package of offerings, no quantities |
| Pricing evidence and her price | Implemented per fixed treatment or service: published local prices by kind of visit (`examples`, `browse`), her `amount` and `minutes` | Evidence is keyed to our treatment ids, so an offering needs a "kind of visit" to borrow the evidence; no cost per treatment (deliberately: brands do not publish what one treatment uses; `relation.perVisit` and `offer.yield` are vendor words, never divided) |
| Engine counts and completion | `vision.pricing.set/of`, `implications`, `canSave`, `attention`, `transition` | No collection counts per service; no "approach chosen" state; no offerings in completion |
| Provenance and coverage | Every record carries source and checked date; `stale` after `FRESH_DAYS`; `researched` per service; `account` and `training` requirements on brands | No per-approach coverage signal (a shelf with nothing researched needs an honest "still exploring" state) |

## 4. Proposed contracts (proposed, not built)

Format levels are assigned at acceptance. Today `FORMAT = 2`. The separate open-item memory on `claude/open-item-memory` takes level 3 if accepted; the fields below take the next free level. Every new field: absent in older plans and read as empty; a plan above the engine's level is never touched (`newer`); `clean` validates and drops malformed entries. The reading rule that changes: a collected or referenced id that is no longer in the library is **kept and marked `stale: true`** in the engine's output, instead of being dropped, so her collection never loses an item silently.

### 4a. Knowledge additions (library, then compile)

- A service gains `approaches`: `[{ "id": "hands-on", "name": "Hands-on", "shelves": ["skincare", "essentials"] }, { "id": "device-assisted", "name": "Device-assisted", "shelves": ["technology", "essentials"] }]`. Hybrid is both ids chosen, never a third record.
- A line, a product, a machine and a consumable gain `approaches: ["hands-on"]` (a machine: `["device-assisted"]`; a hand tool: `["hands-on"]`). An optional `focus: ["acne"]` on a line brings it forward.
- A product gains `category` (one of `cleanser`, `exfoliant`, `mask`, `serum`, `moisturiser`, `spf`, `tool`, `kit`, `consumable`, `program`) and `for` (one short line). Its offer carries a price of kind `retail` when the brand publishes one. **A product with no published price is not published** (the founder, December 1): status `held`.
- The knowledge check refuses a published product without `category`, `approaches`, a source and a price, and refuses an approach id a service does not declare.

### 4b. Saved plan additions

```json
"menu": { "skin": { "intent": "open", "approaches": ["hands-on", "device-assisted"], "focus": "acne" } },
"collect": {
  "prod:circadia-vitamin-veil": { "on": "2026-12-01", "state": "interested" },
  "prod:skinscript-discovery": { "on": "2026-12-01", "state": "later" },
  "my:1": { "on": "2026-12-01", "state": "owned", "name": "Dermalogica pro kit", "service": "skin" }
},
"offerings": [
  { "id": "off:1", "name": "HydroGlow Facial", "service": "skin", "kind": "treatment", "approaches": ["device-assisted"],
    "visit": "trt:hydro", "uses": ["MMV-016", "prod:circadia-vitamin-veil"], "minutes": 60, "amount": null, "status": "draft", "on": "2026-12-01" },
  { "id": "off:2", "name": "LED boost", "service": "skin", "kind": "enhancement", "uses": ["MMV-031"], "minutes": 15, "amount": 35, "status": "draft", "on": "2026-12-01" },
  { "id": "off:3", "name": "Glow Series", "service": "skin", "kind": "package", "includes": [{ "offering": "off:1", "qty": 3 }, { "offering": "off:2", "qty": 3 }], "amount": 540, "status": "draft", "on": "2026-12-01" }
]
```

- `menu[service].approaches`: ids the service declares; `focus` optional. Changing approaches changes the shelves only; nothing collected is removed.
- `collect[id]`: `id` is a library id (`prod:`, `MMV-`) or a custom `my:n`. `state` is one of `interested` (default), `planned`, `owned`, `later`. Up to 120 entries. A custom entry has `name` (60 characters, stripped from the shareable copy like `prefer.other`) and `service`. **Rule M (money):** a collected product never reaches her money by itself. Equipment and quotes keep using `setBuy` on the need; her skincare opening order keeps using `setBuy('skincare', { estimate | quote })`. A `planned` product is listed under what she means to buy, with its retail price shown as retail; the need's amount is what counts. `owned` keeps it out of purchases. This keeps one money path.
- `offerings[]`: up to 24. `kind` is `treatment`, `enhancement` or `package`. `visit` is the fixed treatment id whose published price evidence it borrows (optional). `uses` are collected ids; `includes` is for a package, with `qty`. `amount` and `minutes` as today (`null` is unset, never zero). `status` `draft` or `ready`. Names are her words: **the current privacy rule would strip them from the shareable (online) copy, as it strips the practice name** (question 2 below).
- Where `prices[key]` exists for a fixed treatment today, it is read unchanged; an offering with `visit` set shows that treatment's examples. No migration rewrites `prices`.

### 4c. Engine functions (proposed names)

`setApproaches(p, K, serviceId, ids, asOf)`, `setFocus(p, K, serviceId, focus, asOf)`, `collect(p, K, id, { state, name, service } or null, asOf)`, `setOffering(p, K, patch, asOf)` (creates with a new `off:n` when `id` is absent), `removeOffering(p, id, asOf)`.

### 4d. What `build` adds (read side)

- `vision.services[].approaches` `{ chosen: [], available: [], shelves: [] }` and `researched` per shelf (`{ skincare: 7, technology: 12, essentials: 6 }` published records; `0` is the honest "still exploring").
- `vision.collection` `{ byService: { skin: { items: [ { id, name, brand, category, for, price: { kind: 'retail', amount } | { kind: 'account' }, state, on, stale, shelf } ], counts: { interested, planned, owned, later } } }, counts }`. Machines and their shortlist stay where they are (`shop.needs`, `candidates`) and are mirrored here read-only.
- `vision.offerings[]` with `uses` resolved to names, `stale` ids flagged, `examples` borrowed from `visit`, `dependsOn` (needs still unpriced or unconfirmed), and `menu` counts `{ offerings, priced, drafts }`.
- `attention` gains `shelf-unresearched` (informational) and `offering-uses-missing` (she named a treatment that uses something no longer in the library).
- `canSave` stays `menuItems.length > 0`: a draft menu never blocks the candle.

### 4e. Tests the engine side will carry

A golden-master recording of every existing plan must build identically apart from the new fields (the method used for 1.7.12 and 1.7.13); hands-on only exposes no machine; hybrid counts the room once; collecting changes no money; a shortlist of two machines counts neither; owned equipment adds no cost; a quote-only product has no amount; an offering that uses an uncollected machine says so; prices and review follow a changed collection; removing a service keeps its orders, payments and quotes; a plan from a newer level is untouched.

## 5. Ownership, reservations, order

| Files | Owner |
| --- | --- |
| `public/launch-guide.js`, `knowledge/**`, `scripts/compile-guide.mjs`, `scripts/knowledge-*.mjs`, `scripts/verify-research.mjs`, `tests/*.test.mjs`, `tests/fixtures/**`, `docs/contracts/**`, `docs/engine-register.md`, `server/**` | Claude |
| `public/companion.js`, `public/companion/**`, `public/*.html`, `public/*.css`, `public/images/**`, `design/**`, `tests/browser/**`, `DESIGN-SYSTEM.md` | ChatGPT |
| `release-manifest.json`, `docs/handoff.md`, `docs/active-work.md`, the `?v=` cache numbers in `public/companion.html` and `public/assessment.html` | Shared: reserve in `active-work.md` before editing; keep both sides on conflict |

Order, each step merged through `test` after `npm test`, `guide:check`, `knowledge:check`, `release:check`:

1. Founder decisions (section 6). Deploy Build 14 if he wants the live address current first.
2. Claude: library additions for facials (approach tags, categories, products with retail prices, held without a price), compile, and the read side of 4d with the new fields absent. Internal build: nothing on screen changes.
3. Claude: the saved fields of 4b and the functions of 4c, with the format bump. Internal build. ChatGPT reviews the contract diff.
4. ChatGPT: the Services tab and discovery screens against real engine output; no mock catalogue. Claude reviews the calls used.
5. ChatGPT: menu assembly, pricing workspace and review against `vision.offerings`.
6. Both: the facials walk of [services-facials-shape.md](services-facials-shape.md#9) on phone, tablet and desktop, keyboard, reduced motion, reload, an old saved plan, downstream candles and the PDF; pictures into `docs/builds/N/`; founder build.
7. Then the next service, same order.

## 6. Questions that need agreement first

1. **The open-item memory (format 3, built on `claude/open-item-memory`):** accept, defer, or drop? It is independent of V3, but it decides the next format number.
2. **Her offerings** as a saved field (4b), and whether her offering names may travel in the online copy (today the privacy rule strips her words; an online plan would then hold her menu without its names).
3. **Rule M:** collected products are informational at their retail price; the need's opening order is what counts in Money. Agree, or should a `planned` product carry an amount into Money?
4. **Hybrid as both approaches** (no third record). Agree?
5. **Stale ids:** keep and flag (proposed) instead of silently dropping (today). Agree?
6. **Which lines first for facials**, under the no-published-price rule; and the retail label on cards ("retail price; professional pricing with your account").
7. **The tab slot** on the phone bar (Services replaces which of Today, Journey, Build, Money, Practice).
8. **Deploy Build 14 now** from a signed-in computer, or hold the live address at Build 12 until V3?
