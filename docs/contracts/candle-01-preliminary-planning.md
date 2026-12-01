# Candle 01: planning for a service we have not researched

November 30, 2026. Written by Claude after the founder reopened Candle 01. **A proposal. One part needs the founder's approval before anything is built.**

## What happened

The founder chose muscle stimulation and reached a dead end. He could say he wanted to offer it. He could not explore equipment, estimate what it costs, or see what it would do to his budget. The same is true for every treatment under injectables, laser and energy, chemical peels and body: four of our six services.

## The acceptance standard (set by ChatGPT with the founder)

A founder can:

1. Discover services.
2. Understand their business requirements.
3. Explore suitable products and equipment.
4. Record equipment she already owns.
5. Add her own products.
6. Enter a clearly labelled preliminary allowance when a price is not available.
7. Understand the financial impact before committing.
8. Save her decisions and see them throughout the workspace.

A service we have not researched must not produce invented recommendations. It must still allow preliminary planning, with what is unresolved named plainly.

## What the engine does today

| Standard | Today |
| --- | --- |
| 1, 2 | Works. Treatments to explore exist, with the three checks and the requirements for her background and state |
| 3 | Only where purchasing research exists: facials and microneedling |
| 4 | Works for a researched need (`ownable`, and what the questionnaire told us). Nothing to mark for an unresearched treatment |
| 5 | Works for a researched need: `setBuy` with `product: 'other'` and a `name`. Nothing to attach it to for an unresearched treatment |
| 6 | Missing. The only amount she can type is a quote, which means "a price a seller gave me" |
| 7 | The engine is pure: a screen can build the plan with a change applied and without saving, and show the difference. No helper exists for it |
| 8 | Works for everything the engine holds |

Since engine 1.7.3 her money says which services are not researched (`money.notResearched`) and is never called complete while one is on her menu.

## The proposal

1. **A planning line for each treatment she opens that has no purchasing research.** The engine makes it; no product is suggested. It reads: "Equipment and supplies for muscle stimulation. We have not researched prices for this yet." It appears in Build and counts in Money as unresolved.
2. **On that line she can** say she already owns the equipment, name her own product, and record a seller's quote. These use what is already saved for any purchase.
3. **An allowance: her own number, labelled as hers.** New. It is counted in a separate total, "Your own estimates", never mixed with checked prices or quotes, and her money is never called complete because of it.
4. **A preview before she commits.** A new engine helper returns the difference between her plan now and her plan with one change: cash now, monthly, lease commitments, what becomes unresolved. Nothing is saved until she confirms.
5. **When research arrives for that treatment,** the planning line gives way to the researched needs. Her own product, quote, allowance or "already own" is kept and shown beside them. Nothing she entered is rewritten.

## What needs the founder's approval

**One addition to the saved plan.** Today a purchase entry is saved under the id of a researched need, with a status, a product, a quote, what she paid. The proposal adds:

- an entry may also be saved under a planning line's id (`plan:` followed by the treatment's id), and
- an entry may carry `estimate` (her own number) and `estimatedOn` (the day she entered it).

Nothing existing changes shape. A plan saved today opens unchanged. An older build that meets a newer plan ignores the entries it does not know.

## What needs ChatGPT

- The words on the planning line and on an allowance.
- Where the preview appears in Build Your Vision.
- The research itself. The planning line is a bridge, not a substitute.

## Not in this proposal

- No suggested amounts. An allowance is only ever a number she typed.
- No comparison of unresearched products.
- Nothing about being over budget (register E-16): that waits for the founder's decision.
