# Engine consolidation: MMDecision into MMGuide

**Agreed November 30, 2026.** MMGuide (`public/launch-guide.js`) is the one place for journey, purchase and money state. `MMDecision` on `chatgpt/engine-v2-decision-intelligence` is not loaded on customer pages. Its safeguards are ported into MMGuide as tests first, then rules. Claude ports, ChatGPT reviews.

This page is the checklist. It is not done yet: only the rows marked "Held" are true today.

| Safeguard | Today in MMGuide | Evidence | Work left |
| --- | --- | --- | --- |
| Regular price is the baseline, a promotion is kept apart | Held | `guide-purchasing.test.mjs`: "regular price is the baseline, a promotion is apart, a quote has no number" | None |
| Price verification dates | Partly | Every catalog record carries `checkedOn` and screens show it | No rule for a price that has gone stale. Add a review-by date and a "check again" state |
| Expired quote handling | Missing | A quote has `quotedOn` but no validity | Add an optional "valid until" date. An expired quote stops counting and asks her to confirm it again. It never turns into a listed price |
| No recommendation when evidence is insufficient | Partly | A pick only appears when a knowledge rule matches her answers. "Lowest quote so far" needs two real quotes | Port the comparison rules: no pick on a tie, on stale evidence, or when a required capability is unknown |
| Custom product privacy | Held for names | `guide-purchasing.test.mjs`: "her own words stay on her device"; `companion-online.test.mjs` runs the server's own validation | MMDecision also keeps a cleaned product link. Decide whether MMGuide should store one |
| Purchasing priorities | Partly | Needs have a tier (essential, recommended, optional, later) and a state | Port the queue groups (already have, review, compare, planned, buy when convenient, later) as one ordered list |
| Duplicate expense prevention | Held | One purchase record per need. Test: "quote, order and delivery are one purchase and are never counted twice" | None |
| Existing commitments and historical spending | Held | Tests: "money already spent stays spent when the plan changes", "revising a saved vision keeps ... the money already spent" | None |
| Already-owned equipment | Held | Tests: "her list follows her services and what she owns", "saying she already owns a bed keeps it off her purchases" | None |
| Canonical cost calculations | Not reconciled | MMGuide counts purchases for the companion. MMEngine still produces the cost lines the PDF and the earlier workspace use | Decide one path. Proposal: the PDF reads purchases and money from MMGuide, and MMEngine keeps the assessment's first plan only |

## Order of work

1. Port the MMDecision test cases that apply, as failing tests in `tests/`, on `claude/engine-consolidation`.
2. Make them pass in MMGuide: quote validity, stale prices, comparison rules, the purchasing queue.
3. Reconcile the PDF with MMGuide so every customer surface shows the same purchases and money.
4. ChatGPT reviews. After the merge, `chatgpt/engine-v2-decision-intelligence` is closed without merging.

Candle 01 does not wait for this. Nothing in Candle 01 buys anything.
