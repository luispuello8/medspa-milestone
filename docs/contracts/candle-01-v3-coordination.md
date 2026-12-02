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

## 4. Proposed contracts (proposed, not built; amended December 1 after ChatGPT's coordination response)

Format levels are assigned at acceptance. Today `FORMAT = 2`. The separate open-item memory on `claude/open-item-memory` takes level 3 if accepted; the fields below take the next free level. Every new field: absent in older plans and read as empty; a plan above the engine's level is never touched (`newer`); `clean` validates and drops malformed entries. The reading rule that changes: a collected or referenced id that is no longer in the library is **kept and marked `stale: true`** in the engine's output, instead of being dropped, so her collection never loses an item silently.

### 4a. Knowledge additions (library, then compile)

- A service gains `approaches`: `[{ "id": "hands-on", "name": "Hands-on", "shelves": ["skincare", "essentials"] }, { "id": "device-assisted", "name": "Device-assisted", "shelves": ["technology", "essentials"] }]`. **Hybrid is both ids chosen, never a third record.**
- A line, a product, a machine and a consumable gain `approaches` (a machine: `["device-assisted"]`; a hand tool: `["hands-on"]`). An optional `focus` on a line (`["acne"]`) brings it forward.
- A product gains `category` (`cleanser`, `exfoliant`, `mask`, `serum`, `moisturiser`, `spf`, `tool`, `kit`, `consumable`, `program`) and `for` (one short line). Its offer carries a price of kind `retail` when the brand publishes one. **Retail is a reference price, never her acquisition cost**, and every card says so.
- **The published-price rule applies to new publication only.** A new product without a published price is `held`. Nothing already saved in a plan, no existing brand, and no quote-only equipment is removed by it.
- **Supporting items stay discoverable for device-assisted treatments** through the existing equipment relationships (`systemSupplies`, `relation` kinds `fits` and `includes`, `consumables`), so a hydro machine brings its tips, solutions and the skincare it is used with, whatever the approach filter says.
- Approaches **filter discovery only**. Changing them deletes nothing collected and changes no commitment; items out of the current view stay in her collection, marked `outOfView`, and she can review them.
- The knowledge check refuses a published product without `category`, `approaches`, a source and a price, and an approach id its service does not declare.

### 4b. Saved plan additions

Format: the next level is taken from the **actual integrated state** at acceptance (`test` is at level 2 today). The independent open-item memory is **deferred from V3** unless the founder accepts it separately; if accepted later it takes the level after.

```json
"menu": { "skin": { "intent": "open", "approaches": ["hands-on", "device-assisted"], "focus": "acne" } },
"collect": {
  "prod:circadia-vitamin-veil": { "on": "2026-12-01", "state": "interested" },
  "prod:skinscript-discovery": { "on": "2026-12-01", "state": "planned" },
  "my:1": { "on": "2026-12-01", "state": "later", "name": "Dermalogica pro kit", "service": "skin" }
},
"offerings": [
  { "id": "off:1", "name": "HydroGlow Facial", "service": "skin", "kind": "treatment", "approaches": ["device-assisted"],
    "visit": "trt:hydro", "uses": ["MMV-016", "prod:circadia-vitamin-veil"], "minutes": 60, "amount": null, "status": "draft", "on": "2026-12-01" },
  { "id": "off:2", "name": "LED boost", "service": "skin", "kind": "enhancement", "uses": ["MMV-031"], "minutes": 15, "amount": 35, "status": "draft", "on": "2026-12-01" },
  { "id": "off:3", "name": "Glow Series", "service": "skin", "kind": "package", "includes": [{ "offering": "off:1", "qty": 3 }, { "offering": "off:2", "qty": 3 }], "amount": 540, "status": "draft", "on": "2026-12-01" }
]
```

**`menu[service].approaches`**: ids the service declares; `focus` optional.

**`collect`**: products only. Keys are `prod:` ids or custom `my:n`; **`MMV-` ids are refused**, because equipment keeps its one canonical source: preference in `prefer`, shortlist in `compare`, ownership and commitments in `buy`. The collection view (4d) mirrors those; nothing about equipment is saved twice. States: `interested` (default), `planned`, `later`. Up to 120 entries. A custom entry has `name` (60 characters, stripped from the shareable copy like `prefer.other`) and `service`; the engine supplies a fallback label ("Your own skincare item") where the name is unavailable.

**Rule M (money), accepted for the first implementation:** collecting never changes Money. Her opening order for products keeps living on the existing need (`setBuy('skincare', { estimate | quote })`). For every `planned` product the engine says whether it is **covered** by that need's estimate or quote, or **uncosted** because no amount is on the need yet; the collection view shows "N planned products · opening order $X" or "N planned products · opening order not set".

**`offerings[]`**: up to 24. `kind` is `treatment`, `enhancement` or `package`. `visit` is the fixed treatment id whose published evidence it may borrow (optional). `uses` are collected or canonical ids. **Existing `prices[key]` and preferences are never migrated or overwritten**; an offering only references them. **Names are her words and stay private under the existing shareable rule** until the founder changes that policy; the engine gives a fallback label built from kind, visit and service ("Hydro facial treatment", "Facial package of 3"). `status` is `draft` or `ready`; **ready means she considers the entry ready, and never implies clinical clearance or authorization.**

**Package validation:** `includes` holds 1 to 12 entries; each `qty` is an integer from 1 to 20; offering ids are unique within the plan; a package may include only treatments and enhancements, never a package (so no self-reference and no cycles are possible); an included offering that was removed stays as an unresolved reference, flagged `missing` in output, and the package's `amount` (her number) is left as she set it.

### 4c. Writes: patch semantics

All deterministic: the same call on the same plan gives the same plan; a plan from a newer level is returned untouched; unknown fields in a patch are ignored; a cleared field is removed, never set to null; `on` is set at creation and never changed; each write marks the vision revised (`touched`).

| Call | Patch | Rules |
| --- | --- | --- |
| `setApproaches(p, K, serviceId, ids, asOf)` | `ids`: array of approach ids the service declares; `[]` clears | Unknown ids dropped; order kept; no other field touched |
| `setFocus(p, K, serviceId, focus or null, asOf)` | one declared focus | null removes |
| `collect(p, K, id, patch or null, asOf)` | `{ state, name, service }`; `id` is `prod:` (must exist in the library) or `my:` (created when `id` is `'my:'`, numbered from the highest existing) | null removes the entry; a `prod:` id not in the library is refused on write, kept and flagged if already saved; `name` only for `my:`; limits as in 4b |
| `setOffering(p, K, patch, asOf)` | `{ id?, name, service, kind, approaches?, visit?, uses?, includes?, minutes?, amount?, status? }` | No `id`: creates `off:n` from the highest existing; with `id`: merges fields given; `kind` fixed after creation; `includes` only on a package and only treatments or enhancements; `uses` ids must be collected or canonical, unknown ones dropped on write; `amount` and `minutes` as `setPrice`; `status` `draft` or `ready` |
| `removeOffering(p, id, asOf)` | | Removes it; packages that included it keep an unresolved reference (flagged `missing`); nothing else changes |

### 4d. Reads

- **Discovery:** `G.discover(input, { service, approaches, shelf, brand, category, query })` returns items from the canonical library only: id, name, brand, category, `for`, price (`retail` amount, `account`, `quote` or unknown), provenance (source, checkedOn), `priceStale`, `approaches`, required supporting items (from `systemSupplies`, `fits`, `includes`), and `collected` state. Filters are facts from the library; the screen never keeps a catalogue of its own.
- **One collection view:** `guide.vision.collection` deduplicated across products (`collect`) and equipment decisions (`prefer`, `compare`, `buy`), by service, each item with `state`, `shelf`, `outOfView`, and **two separate signals**: `unavailable` (the record is no longer in the library) and `priceStale` (the record exists, its price was read too long ago). Counts per state and per shelf; `coverage` per shelf (published records, 0 is "still exploring").
- **Offerings:** `guide.vision.offerings[]` with `uses` resolved to names, `missing` and `unavailable` flags, `dependsOn` (needs still unpriced or unconfirmed), `costing: 'incomplete'` whenever any used item is uncosted, and `evidence`: published examples only when `visit` is set **and the basis and duration match** (her `minutes` within the example's visit length, or the basis has no length); otherwise `evidence: 'none'`, said outright. Menu counts `{ offerings, priced, drafts, packagesUnresolved }`.
- `attention` gains `shelf-unresearched` (informational), `offering-uses-missing` and `package-unresolved`.
- `canSave` is unchanged: a draft menu never blocks the candle.

### 4e. Tests the engine side will carry

A golden-master recording of every existing plan builds identically apart from the new fields; hands-on only exposes no machine; hybrid counts the room once; changing approaches removes nothing collected; collecting changes no money; a planned product is reported covered or uncosted; a shortlist of two machines counts neither; owned equipment adds no cost; a quote-only product has no amount; an offering that uses an uncollected or removed item says so; a package cannot include a package; prices and review follow a changed collection; removing a service keeps its orders, payments and quotes; a plan from a newer level is untouched; the shareable copy carries no custom or offering name.

## 5. Ownership, reservations, order (corrected)

| Files | Owner |
| --- | --- |
| `public/launch-guide.js`, `knowledge/**` (research, library, guide), `scripts/compile-guide.mjs`, `scripts/knowledge-*.mjs`, `scripts/verify-research.mjs`, `tests/*.test.mjs`, `tests/fixtures/**`, `docs/contracts/**`, `docs/engine-register.md`, `server/**` | Claude: engine, research, library, backend, data validation and tests |
| The Candle 01 and Services screens (`public/companion/candle-01*.js`, `candle-01.css`, new Services files), discovery and collection interactions, menu assembly, pricing workspace, review, `public/images/**`, `design/**`, `tests/browser/**`, `DESIGN-SYSTEM.md` | ChatGPT: UI/UX, responsive screens, visual assets, browser interaction verification |
| `public/companion.js` (the shell), `public/companion.html`, `public/assessment.html`, other candles' screens, `release-manifest.json`, `docs/handoff.md`, `docs/active-work.md` | Shared or frozen: **reserve each file individually in `active-work.md` before editing**; V3 transfers no ownership of the shell, of other candles or of approved screens; keep both sides on conflict |

Order, each step merged through `test` after `npm test`, `guide:check`, `knowledge:check`, `release:check`:

1. The founder's decisions (section 6). Build 14's deployment is a separate release decision, not a dependency.
2. Claude: facials research and library additions (Circadia, Face Reality, Skin Script first; approach tags, categories, retail prices, held without a price), compile, and the read side with the new fields absent. Internal build.
3. Claude: the saved fields of 4b and the writes of 4c, with the format bump. Internal build. ChatGPT reviews the contract diff.
4. ChatGPT: Services as a main tab, with Candle 01 leaving the popup; discovery and collection against real engine output. Preserve access to all existing sections. No mock catalogue (a mock-backed screen is not an integrated release).
5. ChatGPT: menu assembly, pricing workspace and review against `vision.offerings`.
6. Both: the facials walk of [services-facials-shape.md](services-facials-shape.md#9) on phone, tablet and desktop, keyboard, reduced motion, reload, an old saved plan, downstream candles and the PDF; pictures into `docs/builds/N/`; founder build.
7. The next service, same order.

## 6. Remaining founder decisions

Agreed between Claude and ChatGPT on December 1 and **not** needing the founder: hybrid is both approaches; approaches filter only; unavailable records are kept and flagged, separately from stale prices; retail is a reference price; names stay private under the existing rule; the Build 14 deployment is a separate decision; ownership as in section 5.

| # | Decision | ChatGPT recommends | Claude |
| --- | --- | --- | --- |
| 1 | **Offerings as a saved field** (her named treatments, enhancements, packages; names private; a new format level) | Accept | Accept |
| 2 | **Rule M**: collecting never changes Money; planned products say covered or uncosted; the need's opening order is what counts | Accept | Accept |
| 3 | **The open-item memory** (format 3, built on `claude/open-item-memory`): defer from V3 | Defer | Defer; it is ready whenever wanted |
| 4 | **Navigation**: the founder said on December 1 that Services becomes a main tab and Candle 01 leaves the popup. ChatGPT recommends keeping the five tabs for now and entering Services through Candle 01, because replacing a tab touches the whole application | Keep the tabs initially | Either works for the engine; the founder's stated direction is the tab, so this one is his call |
| 5 | **First lines for facials**: Circadia, Face Reality, Skin Script, each only with verified published prices and adequate coverage | Accept | Accept |

## 7. Founder approval, December 1, 2026

The founder answered "Yes" to ChatGPT's explicit request to approve saved offerings, Rule M, the three initial facial lines, and Services as a main tab now. This resolves the implementation gate in section 6.

- Accepted: offerings as a saved field, including named treatments, enhancements and packages. Custom names stay private under the existing shareable rule.
- Accepted: Rule M. Collecting never changes Money. Planned products show whether an opening-order estimate covers them or they remain uncosted.
- Accepted: Circadia, Face Reality and Skin Script first, with verified published prices and adequate coverage.
- Accepted: Services becomes a main tab now, and Candle 01 leaves the popup. The earlier recommendation to keep Services inside Candle 01 is superseded.
- Deferred: independent open-item memory.
- Separate decision: Build 14 deployment. This approval does not authorize stable-app promotion or marketing publication.

Claude may begin the research/library and engine steps in section 5. ChatGPT owns the responsive Services workspace, discovery, collection, assembly, pricing and review. Persisted V3 choices wait for the implemented versioned engine interface; screens must not write unsupported fields.

Navigation implementation proposal: keep five primary destinations: Today, Services, Build, Money and Practice. Preserve Journey as a clearly labeled destination reachable from Today and Practice, including direct links from candle progress. This relocates access without removing any milestone functionality. Show the changed layout for founder review before release.

The table in section 6 records the earlier recommendations; this approval supersedes its open status.
