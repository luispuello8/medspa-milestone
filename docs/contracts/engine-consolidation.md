# Engine consolidation: MMDecision into MMGuide

**Agreed November 30, 2026.** MMGuide (`public/launch-guide.js`) is the one place for journey, purchase and money state. `MMDecision` on `chatgpt/engine-v2-decision-intelligence` is not loaded on customer pages. Its safeguards were ported into MMGuide as tests first, then rules. Claude ported, ChatGPT reviews.

**Status: ported in engine 1.6.0, on `claude/engine-consolidation`.** Tests: `tests/engine-consolidation.test.mjs` (9), each naming the MMDecision case it carries over. Not merged, not deployed.

| Safeguard | In MMGuide | Evidence |
| --- | --- | --- |
| Regular price is the baseline, a promotion is kept apart | Held | `guide-purchasing.test.mjs`: "regular price is the baseline, a promotion is apart, a quote has no number" |
| Price verification dates, and stale evidence | **Held now.** Every price carries `checkedOn` and `stale`. A listed price read more than 31 days ago stays in her plan, is flagged, and moves to "review" in the queue. What she has paid is never stale | "a listed price read long ago is marked to check again, and still shown" |
| Expired quote handling | **Held now.** A quote can have a last day (`validUntil`). The day after, it stops counting, becomes unknown, and is never replaced by a listed price. An order already placed stands | "a quote past its last day is not counted", "an order she placed stands", "a new amount is a new quote" |
| No recommendation when evidence is insufficient | **Held now for quotes.** `need.comparison.lowest` is named only from two quotes that still stand, one strictly below. A tie names none. A listed price is never set against a quote | "the lowest quote is named only from two quotes that stand" |
| Purchasing priorities | **Held now.** `shop.queue`: review, compare, planned, buy when convenient, already have, later. Every need is in exactly one group. Someone still exploring is told nothing needs buying yet | "every need sits in exactly one group", "someone still exploring" |
| Custom product privacy | Held for names. Her own words never leave her device | `guide-purchasing.test.mjs`, `companion-online.test.mjs`, `candle-01-relational.test.mjs` |
| Duplicate expense prevention | Held. One purchase record per need | "quote, order and delivery are one purchase and are never counted twice" |
| Existing commitments and historical spending | Held | "money already spent stays spent when the plan changes" |
| Already-owned equipment | Held | "saying she already owns a bed keeps it off her purchases" |
| One cost path | **Held now for the opening guide.** Its money page lists the purchases the app counts, when she has recorded any. Otherwise it lists her first plan's lines, as before. The two are never mixed | "one cost path: the opening guide lists the purchases the app counts" |

## What changed for a screen

Nothing has to change in a screen for these to hold. The fields below are there to read when a screen is next touched.

| Field | Meaning |
| --- | --- |
| `need.buy.validUntil`, `need.quoteExpired` | The last day of her quote, and whether it has passed |
| `need.cost.kind === 'expired'`, `need.cost.was` | The quote ran out. `was` is the amount it had, to show struck through. It is not counted |
| `need.cost.stale`, `need.cost.checkedOn` | A listed price in her plan was read too long ago |
| `need.products[].price.stale`, `.checkedOn` | The same, for each option |
| `need.candidates[].quotedOn`, `.validUntil`, `.expired` | Dates on a quote for an option she is weighing |
| `need.comparison` | `{ options[], quotes, lowest, complete, waitingOn[], reason }`. `reason` is `'one-option'`, `'needs-two-quotes'`, `'quote-expired'`, `'tie'` or empty |
| `money.expired[]`, `money.stale[]`, `money.toCheck` | What needs another look |
| `shop.queue` | `{ order[], groups{}, count }`, each row `{ id, title, state, tier, why }` |
| `decision.options[].priceStale` | The price shown on a choice was read too long ago |

Writes: `setBuy(..., { validUntil })`, and `setCandidate(p, K, needId, productId, patch, asOf)` now takes `asOf` and `validUntil`.

## Two things that were left for a decision

**Both decided on November 30, 2026** (ChatGPT, relayed by the founder): Build stays frozen and reads `need.comparison.lowest` when it is next opened. A pick on stale evidence stays, shown with the day it was checked and a prompt to check again. A stale price is never presented as fresh. The engine already behaves this way, so nothing was built.

1. **The Build screen works out "Lowest quote so far" itself** (`public/companion.js`). The engine now gives `need.comparison.lowest` with the stricter rule. That screen is frozen, so it was not changed. When it is next opened, it should read the engine's answer.
2. **A pick on stale evidence.** MMDecision returned no recommendation when vendor evidence was stale. MMGuide's picks come from a founder's answers, not from prices, and withholding them after 31 days would change the Suppliers and Digital milestones for every customer. The engine marks the stale price (`priceStale`) and leaves the pick. Say if the pick should be withheld too.

## Not ported, and why

- **A capability catalog** (which tool covers which requirement, with "unknown" as a state). MMGuide has a small fixed table for booking, payments and clinical records. MMDecision's catalog was a draft example, not reviewed research.
- **A cleaned product link on her own product.** MMGuide keeps her own product's name on her device and stores no link.
- **The earlier workspace's cost editor** (MMEngine cost lines) is untouched. It remains the source for a founder who has recorded no purchases in the app.

After review, `chatgpt/engine-v2-decision-intelligence` can be closed without merging.
