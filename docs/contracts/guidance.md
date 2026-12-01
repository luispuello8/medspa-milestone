# Guidance: what the engine gives the experience, and Ember

November 30, 2026. Written by Claude in answer to "Product Experience Direction & Ember". The direction itself is recorded in [PRODUCT-BRIEF.md](../../PRODUCT-BRIEF.md). This page is the engine's side of it: what exists, what was added in engine 1.7.7, and what still needs a contract between us.

**The engine is the intelligence. The experience is the companionship.** The engine says what is so, in facts. ChatGPT's screens, and Ember, decide the words, the moment and the tone. The engine never blocks a choice, never changes her plan on its own, and never recommends a product because it is cheaper.

## Candle 01 in three experiences

| Experience | What it needs from the engine | State |
| --- | --- | --- |
| **Imagine.** Choose the services she dreams of. Simple, visual, no money questions | Services and treatments, her assessment selections carried in (`fromAssessment`), `setIntent`, `setTreatmentIntent`, the starting kits | Exists. Keeping money and requirements off this step is a screen decision: the engine sends them, the screen need not show them here |
| **Personalize.** Swipe product cards, select, record what she owns, add her own, decide later | Brands and products from the library, `setPreference`, `setSystem`, owned, her own product, "compare later" | Exists for facials and microneedling. Injectables, laser, peels and body have no products yet (register E-14); a planning line stands in (engine 1.7.5) |
| The quiet indicator on a card: green, amber, neutral | **`G.fit` and `G.fitAll`, new in 1.7.7.** Below | Exists |
| **Reveal.** Her practice, menu, products, brands and proposed prices as a collection, celebrated | `guide.vision`, the saved vision, her proposed prices, the candle-lighting celebration | Exists |

### The indicator: `G.fit(input, needId, productId)`

`input` is what `G.build` takes. It returns facts for one product on a card and changes nothing.

| Field | Meaning |
| --- | --- |
| `state` | `fits`: with this product her known costs stay within what she can invest. `stretches`: they go past it. `confirm`: the engine cannot say |
| `reason` | `within`, `over`, or why it cannot say: `no-budget` (she has not entered what she can invest), `quote` (priced only by quote), `lease` (payments continue), `partial` (only part of the cost is known), `stale` (the price needs checking again) |
| `amount`, `monthly` | The product's listed first cost and monthly cost, or null and 0 |
| `committed` | For a lease with a recorded term: the payments that follow the first one |
| `left`, `leftAfter` | What is left of her investment now, and with this product chosen |
| `over` | How far past, when it stretches |
| `knownOnly` | True while other costs in her plan are unknown. "Fits" then means "fits what is known" |
| `chosen` | This is the product she has chosen |

`G.fitAll(input, needId)` gives one of these per product, in the order her list shows them.

Rules the screen can rely on: a lease is never `fits` on its first payment. A stale or partial price is never `fits`. With no budget entered, everything is `confirm`: the engine does not guess one. **An amber product can always be selected.** A card for something that is not a product in her list (a brand, an unresearched treatment) has no indicator: `G.fit` returns null, and the card stays neutral.

## Money: when her vision goes past her budget

The founder's options, and what the engine gives for each. The conversation happens in Money, not during the vision.

| Her option | What the engine gives | State |
| --- | --- | --- |
| Keep her vision and explore funding | `G.relief(input)`: `over`, `overWithEstimates`, `toCoverKnown`, `toCoverWithEstimates`. How far past, and what she would need to invest to cover it. Funding sources are research, not engine | Amounts exist (1.7.7). Sources: ChatGPT |
| Adjust what she can invest | `setCapital`, and `G.preview` to see it first | Exists |
| Introduce a service later | `G.relief(input).later[]`: for each service she opens with, what moving it to later frees (`frees`, `monthly`, `leftAfter`), largest first. What she already paid, ordered or was quoted still stands and is not counted as freed. Equipment another service still needs is not freed | Exists (1.7.7) |
| Explore suitable, more affordable alternatives | Not given. Price alone is no reason, and suitability is not on record for any product. `G.fitAll` shows every product in a need with its amount, which is a comparison, not a recommendation | **Needs a shared contract.** ChatGPT's research marks which products suit which practice; the engine then lists only those (register E-36) |
| Review whether her opening date should move | Not given. Today's "date at risk" rests on a fixed two weeks per open area (register K-1 to K-5) | Needs the adaptive journey's timing work |
| Compare and substitute, with what follows | `G.preview(input, change)`: all six kinds of money, monthly, what becomes unresolved or resolved. Nothing is saved until she confirms | Money and requirements: exists. Consumables that follow a machine: partly (`systemSupplies`). Timing: not yet |

Never: replace her selection, raise her budget, or put a product forward because it costs less.

## Ember and the six ways of saying something

The engine decides what needs attention. The experience decides how and when.

| Interface | What it needs | Today |
| --- | --- | --- |
| Quiet indicators | `G.fit`, `cost.stale`, `cost.partial`, `need.coveredBy`, `need.outside` | Exists |
| Gentle nudges | One prioritized list of what deserves a word | Scattered across `conflicts`, `money.toCheck`, `shop.queue`, `comply`, `next`, `timing`. **Proposed: `guide.attention[]`** (register E-34) |
| Transition slides | What she finished in this candle, what comes next, one relevant piece of advice | The facts exist (`areas`, `next`, `litCount`, what she decided and bought). The advice does not. **Proposed: `G.transition(input, areaId)`** with advice from the knowledge (register E-35) |
| Guided decisions | The decision, its options, the recommendation with its reason, what each option changes | Exists (`areas[].decisions`, `pick`, `G.preview`) |
| Celebrations | A candle lit, the day it was first lit, what she built | Exists (`lit`, the celebration, "already behind you") |
| Important warnings | Licensing, safety and money risks that are still open | Exist as facts and are never removed by an estimate or a preference. **They need a mark the screen cannot mute** (E-34) |

### Proposed: `guide.attention[]`

One list, most important first. Each item is facts, never a sentence:

- `id`: stable for as long as the situation lasts, so the screen can remember what it has already said. That memory belongs to the screen, not to her plan.
- `kind`: `warning`, `nudge`, `celebration`.
- `mustShow`: true for unresolved licensing, safety and money risks. Ember may choose the moment and the words. Ember may not leave it out.
- `area`, `subject`, `facts`: which candle, what it is about, and the numbers and names the words will need.
- `since`: the day it became true.

Ember's words are ChatGPT's, keyed by `kind` and `subject`. The engine carries no customer copy for them.

### Proposed: `G.transition(input, areaId)`

What she accomplished in that candle (her decisions, what she chose and bought, what she already had), the next candle and its first decision, and one piece of advice chosen by rules from her actual practice. **The advice needs content:** an `advice` list in the guide knowledge, each with the circumstances it applies to. ChatGPT writes it; Claude gives it its shape and checks it never claims an approval.

## What does not change

### December 1 accepted interface refinements, pending engine implementation

The founder supplied ChatGPT's acceptance in the consolidation request. Keep `id`, `kind`, `mustShow`, `area`, `subject`, `facts` and `since`; add severity (`informational`, `caution`, `critical`), screen/decision context, a relevant resolution action and stable reason code. Distinguish unknown price from budget shortfall and licensing/safety risk. Optional nudges may be dismissed once per occurrence; warnings remain accessible and prominent at the relevant decision. A newly expired quote is a new occurrence, not an inherited dismissal.

For transitions return actual accomplishments, decisions/preferences, unresolved items, next meaningful milestone, one applicable editorial advice item and a destination using an existing area/decision ID. Next/advice may be null. Follow her actual journey, not a fixed candle sequence. Initial founder-supplied advice and PR 26's circumstance-specific variants are preserved in `design/research/ember-advice.json` for Claude's reviewed selection rules. No automatic choice changes, invented personalization or readiness claims. This accepts the shape and copy; `guide.attention[]` and `G.transition` are still not implemented or called by the app. No saved-plan shape is added.

- No chatbot. Ember speaks from the engine's facts and ChatGPT's written words.
- One plan, one engine, one knowledge library.
- She may always choose what is past her budget, and always sees what is unresolved.

## Implemented in engine 1.7.11

December 1, 2026, on the founder's word. Tests: `tests/vision-guidance.test.mjs` (Ruby's walk: $20,000, a signature facial, laser hair removal, before and after her first save).

**Her vision counts as she builds it (E-37).** Her opening list and Money follow her menu as it stands, saved or not. So on the first pass through Personalize, `G.fit` answers for every machine, the estimate entry exists, and Reveal's `vision.implications.equipment` includes the laser. A service she has not touched keeps its questionnaire answer. One set to consider or later waits, and one she took off is gone. Orders, payments and quotes keep their needs whatever her menu says.

**`G.attention(input)`** returns the list (E-34). It is a function rather than `guide.attention`, because a model's budget gap is a preview of her plan, and `build` cannot preview itself. Each item:

| Field | Meaning |
| --- | --- |
| `id` | Stable while the situation lasts: `scope-unconfirmed:<service>`, `quote-needed:<need>:<model>`, `model-stretches:<need>:<model>`, `quote-expired:<need>:<validUntil>` (a new expiry is a new id), `price-to-recheck:<need>:<model>`, `budget-shortfall`, `no-budget`, `unpriced` |
| `kind` | `warning` or `nudge` (celebrations stay with the candle) |
| `severity` | `critical` (licensing), `caution` (money at risk, an expired quote, a model past her budget), `informational` |
| `mustShow` | `true` for an unconfirmed scope and a budget shortfall. Ember chooses when and how, never whether |
| `area` | `vision`, or `''` for her money, which belongs to every candle |
| `reason` | The stable code Ember's words are keyed by (same values as the start of `id`) |
| `subject` | The service, the model id, or `money` |
| `context` | Where it applies: `{ screen: 'personalize', need, product }`, `{ screen: 'vision', service }`, `{ screen: 'money' }` |
| `resolve` | What resolves it: `quote` (need, product), `impact` (need, product), `source`, `confirm-scope` (service), `relief`, `capital`, `money` |
| `facts` | The numbers and names the words need. A model: `need, title, product, vendor, name, estimate` (her estimate for that need, or null), and for `model-stretches` also `amount, left, over, knownOnly`. `budget-shortfall`: `capital, known, estimated, over, overWithEstimates, knownOnly`. `unpriced`: `count`. Scope: `service, name` |
| `since` | The day it became true when known (the day after a quote lapsed), else the day her vision was last saved, else `''` |

Order: must-show first, then by severity, then a fixed order of reasons. Model items come only from the models she marked (a preference), never from products she has not chosen. **No lower-priced product is suggested** (E-36).

**`G.transition(input, areaId)`** (E-35). `areaId` is `'vision'` for Candle 01, or an area id. It returns `null` for an unknown id.

- `accomplished`, for her vision: `saved, savedOn, opening, later` (service names), `treatments` (`{ id, name }` she is opening with), `preferences` (`{ key, title, chosen }`, including a treatment's own choice). For an area: `lit`, `decisions` made.
- `unresolved`: the attention list. `mustShow`: the ids that must stay visible beside the celebration.
- `step`: one thing she can do, drawn from her own choices, or `null`. In order: renew an expired quote, request a quote for a model she prefers, look at a model past her budget, a shortfall, set a budget. **No urgency or lead time** is given, because none is on record.
- `next`: the next milestone from her actual journey (`guide.next`): `{ kind, area, id, title }`.
- `advice`: `null` until reviewed advice is in the knowledge.

Ruby, Candela preferred, $18,000 estimate, saved: `step` is `quote-needed` with `{ vendor: 'Candela', name: 'GentleMax Pro Plus', estimate: 18000 }`, and `mustShow` holds her two scope questions.

**`G.fit` and her own quote.** A quote she recorded for the model she chose is a known price already in her money. `fit` now judges it against her budget (`within` or `over`, with `amount` set to her quote and `quoted: true`) instead of asking for a quote she already has. Once she records it, the `quote-needed` item is gone, so a later to-do can tell it is done (E-44).

**Not done:** her estimate is a fact about the need ("hair removal laser"), and her preferred model is a separate fact. Tying an estimate to a model would need a new saved field: a founder decision. A model she marks is not counted in Money at its listed price; that is held until the founder asks for it.

## Implemented in engine 1.7.13: a memory for her open items (E-44)

The founder's decision of December 1, 2026. The engine works out what is open (`G.attention`); this records its life. **Saved field `items`**, plan format level 3: one entry per open-item id, dates only.

| Saved | Meaning |
| --- | --- |
| `since` | The day it appeared (written by `remember`) |
| `due` | The day she chose (`scheduleItem`) |
| `asked` | The day she said she had asked someone (`askedItem`) |
| `done` | The day it closed (written by `remember` when the item is no longer open) |

- **`G.remember(input)`** returns her progress with the memory brought up to date: a new entry for each open item, `done` for each remembered item that is no longer open, and a fresh start for an item that comes back after closing. Nothing else in her plan changes. **The screens call it when her plan is opened and after each change**, with the same input as `build`; without it nothing is remembered.
- **`G.scheduleItem(progress, id, due | null)`**, **`G.askedItem(progress, id, asOf | null)`**: setters like the others; they write only to an item already remembered and not closed.
- **`G.attention`** items now carry `since` from the memory when it has one, and `due`, `asked`, `waiting`, `overdue` and `status` (`open`, `scheduled`, `waiting`, `overdue`). Once she has asked, a passed day is not overdue: she did her part.
- **`G.actions(input)`**: `{ open, done }`. `open` is the attention list; `done` is what she finished, newest first, as `{ id, reason, subject, since, due, asked, done }` (the facts are gone with the situation; the id says what it was).
- **Her calendar:** an item with a chosen day is in `guide.events` as `kind: 'action'` with `ref` (the id), `since` and `waiting`, in `thisWeek`, and in the file for her phone (`G.ics`). Its `title` is a plain label from the id and the knowledge ("Request a quote: Candela GentleMax Pro Plus"); a screen may say it in Ember's words instead.
- The memory travels in the shareable copy (dates only). A damaged entry is dropped, never trusted. The oldest closed items make way after 80.
- **Not done:** reminders that reach her (email, phone). The data for them is here; how they are sent is a separate decision. Tests: `tests/open-item-memory.test.mjs`.
