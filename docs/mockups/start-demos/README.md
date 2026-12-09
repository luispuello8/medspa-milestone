# Sales page demos: let her use the app before she buys

Founder direction (December 9, 2026): the page should let her try real parts of the app, chosen for return on the $89. The app is a decision tool: it helps her avoid expensive mistakes (a lease without a sink, laundry she did not budget, a room no license covers) and choose between real options. When she tries it, $89 should feel like nothing.

## Order of demos

| # | Demo | Status | Why it sells |
| --- | --- | --- | --- |
| 1 | Suite check: "Try it: check a suite before you sign." | Prototype built in `public/start.html` on `claude/start-demos` | The biggest and most emotional risk. One missed answer costs more than the app. |
| 2 | Profit calculator | Live since Build 160 | Turns her price into a month. |
| 3 | Build a vision: pick one facial and see what you need to buy and what it costs to open | Next | Shows the app knows the products, so she stops guessing at a shopping list. |
| 4 | My Menu | Wait until the founder's menu fix lands | |
| 5 | A Today / My Road card she can add to | Later | Nice, but a lower return than 1 to 3. |

## Demo 1: the suite check

Placed right after the hero, before "See how your decisions come together."

- Suite A / Suite B tabs, so she can compare two spaces.
- "Where is it?" free text. Once typed, "Open in Maps ↗" opens a Google Maps search for it (a plain link, no API key, nothing sent from our page). Address autocomplete with a Places API is a later step for the app itself, not the sales page.
- "What will you offer there?" chips: Facials, Hydro facials, Peels, Renting a room in someone's spa. They decide which questions show, with the same rules as the app's tour questions (`engine/parts/room.js` `RENT_QUESTIONS`: laundry when her services use linens, sink with hydro, facility license when she rents inside someone's spa) plus the library's `q:lease-terms` and `q:premises`.
- Every question has a one-line "why" and answer buttons. Each answer is ok, costs extra, not sure or a deal-breaker ("No" to "Are your services allowed at this address").
- A running tally: "4 still to ask or confirm, 1 extra cost", and Suite A against Suite B once she starts B.
- Then: "Save every suite, log the landlord's replies and see what each one does to your opening costs." and the buy button.
- Nothing is saved or sent. It says so under the card.

Pictures: `suite-check-a.png` (Suite A, partly answered) and `suite-check-compare.png` (both suites).

## Before it goes to production

- The question wording is copied into the page's script. When the app's tour questions change, change these too, or have the page read them from the engine the way the calculator reads `G.profits`.
- Update `tests/browser/start-page.cjs` for the new section and add a walk for the demo: chips change the questions, answers change the tally, the B tab keeps A's answers, no sideways scroll at 320 and 375 px.
- Check the reading level of the new copy.
