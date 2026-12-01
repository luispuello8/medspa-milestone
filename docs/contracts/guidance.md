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
