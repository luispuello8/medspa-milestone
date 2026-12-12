# Supplies: the opening checklist and its saved ticks

Owner: Claude (engine, saved data, the screen). Design, words and pictures: ChatGPT. Built in Build 240, December 12, 2026.
Checked against engine 1.8.52, plan format 16, guide `2026-12-12.guide.51`, on the engine's own test plan and in a real browser.

Supplies is one opening checklist: **All, Essentials, Treatment, Cleaning**. It should feel like a shopping list she
can use while walking through a store. It is a guide, never a rule: nothing on it is something she has to have.

## 1. Two kinds of row, one list

| Row | Where it comes from | What a tap does |
| --- | --- | --- |
| **Treatment**: a product her treatments use | An inventory record in the engine's `products` group (`engine/parts/inventory.js`). She chose it in Services or added it herself. Shown in Supplies since Build 238 | The same tick as before (`supplyTick`): the Edit sheet's "I own this". A product that was ordered, paid, received or comes with her suite opens Edit, so a purchase is never undone by a tap |
| **Essentials, Cleaning**: an everyday suggestion | The engine's `supplies` part (`engine/parts/supplies.js`): fourteen fixed rows | Tick "In hand", or "Set aside" |

A record is never copied from one kind to the other. A supply she adds herself ("Add my own supply") goes through the
existing Add an item sheet and is an inventory record like any product of hers: it shows under Treatment, can carry a
quantity and a price there, and reaches Money the way it always did.

## 2. What is saved

```
plan.ext.supplies = { have: ['sup:cotton-rounds', ...], hidden: ['sup:gauze', ...] }
```

- `have`: the suggestions she ticked. `hidden`: the suggestions she set aside.
- Fixed ids only, in the list's own order, once each. Anything else in the slice is dropped when the plan is read.
- No names, no prices, no quantities, no dates, no vendors. Nothing here reaches Money, her inventory records, her
  roadmap, Service Safety or any readiness count.
- An empty slice is not kept. A plan is level 16 only while the slice exists, and goes back to its earlier level
  when she clears it.
- Setting a suggestion aside does not untick it. It comes back with its tick.

Luis approved this on December 12, 2026, for the test site: "Yes sure for now that is fine". "For now" means it can
be revisited. The app (production) is not changed by this build.

## 3. What the guide gives

`guide.supplyList = { rows, hidden, covered, total, have }`

| Field | Meaning |
| --- | --- |
| `rows[]` | The suggestions on her list: `{ id, name, group, art, have }`. `group` is `essentials` or `cleaning`. `art` is a picture path under `/images/` |
| `hidden[]` | The ones she set aside, same shape. `have` is the tick it comes back with |
| `covered[]` | Ids left out because a product of her own has the same name (section 5) |
| `total`, `have` | How many are on her list, and how many of those she ticked |

The count on the screen is her products plus these: `ui.suiteCounts(g).supplies` (`public/companion/my-suite.js`).
Today's Supplies card and the top of the Supplies sheet both read it, so they always agree.

## 4. Writing

| Call | What it does |
| --- | --- |
| `G.setSupplyHave(plan, K, id, true)` | Ticks a suggestion. `false` unticks it |
| `G.setSupplyHidden(plan, K, id, true)` | Sets a suggestion aside. `false` brings it back |

A write with an unknown id, or with a value that is not true or false, changes nothing. A suggestion that is set
aside cannot be ticked. Each returns the new plan, like every engine write.

## 5. Her own product wins

When a product record of hers is named like a suggestion (her own "Cotton rounds"), the suggestion steps aside: one
row, hers, with its own quantity and price. Only an exact name counts, after case and punctuation, or one of the
other names listed in the part (`ALSO`, from ChatGPT's candidate): "Cotton rounds, organic 500 pack" is a different
product and covers nothing. Room gear never covers a suggestion. Her tick on the suggestion stays in her plan and
shows again if her product is removed.

## 6. Her online copy, and older engines

- The online copy keeps the same two id lists. They hold none of her words.
- One Worker serves each site together with its own engine, so the test site's server knows the part.
- An engine from before Build 240 does not know the `supplies` slice. Such an engine treats the plan as newer and
  never rewrites it (`tests/engine-parts.test.mjs`, "a plan from a newer engine, or holding what an unknown part
  kept, is never rewritten"). Her ticks are safe there.

## 7. The screen

`public/companion/inventory.js`, `suppliesContent`, opened from Today's Supplies card (`todaySupplies`).

- One line and one count on top: "3 of 15 in hand", with "Opening checklist, not a safety approval."
- Four views. The row follows the app's filter rule (`filter-standard.js`): three pills and a filter button.
- All shows Essentials, Treatment, Cleaning. A single view has no heading.
- A suggestion row is one button (48 px or taller): picture, name, "Suggested" or "In hand". "Set aside" sits at its
  end (44 by 44 or larger). After Set aside a message offers Undo, and the row waits under "Set aside (n)" at the
  bottom with Restore.
- Styles: `public/companion/workspace.css`, classes `es-*`. The rows keep the look of Inventory.
- Reading only (a plan she cannot change): ticks are off and Set aside, Restore and Add are not offered.

## 8. From ChatGPT's candidate (`design/supplies/`, merged as intake)

Used: the four views, every line of words, "Suggested" and "In hand", Set aside and Restore, the count on top, the
rule that her own product with the same name wins, its list of other names, the rule that a set-aside keeps its
tick, and plain true or false writes. The engine and the candidate are held equal on ticks and set-asides by a test.

Not used, and why:

- **`own`, a saved list of supplies she names herself.** That is her own words in a new saved field. Luis approved
  ticks and set-asides only, so it waits for his answer. Until then "Add my own supply" makes the inventory record
  the app already had, which shows under Treatment.
- **Its own row styles.** The app's Inventory rows are used, as the approved direction asks ("reuse the compact list
  styling from Inventory").
- **Its 11 pictures for treatment consumables** (blades, cartridges, tips). Not wired yet: each id has to be checked
  against a real record first.

The candidate files are a design reference. The app does not load them.

## 9. Tests

- `tests/supplies-240.test.mjs` (9): the fourteen rows equal ChatGPT's file; ids only; level 16 and back; junk
  dropped; Money, inventory, roadmap and Today unchanged; the online copy; the newer-plan safeguard; her own product
  wins; the candidate and the engine agree; the screen's words and writes; the page and these notes.
- `tests/everyday-supplies-candidate.test.cjs` (ChatGPT's 5, run with `node --test`).
- Browser: 34 checks at 320, 390 and 1280 wide, on the sample plan, with local files over the test site.

## 10. To change it

- **A new suggestion:** one row in `ROWS` in `engine/parts/supplies.js` with a new key, then
  `npm run parts:compile`. Never reuse or rename a key: her plan keeps it.
- **Retire one:** remove its row. Its id is dropped from each plan the next time that plan is saved.
- **Words:** in `suppliesContent`. They are ChatGPT's; a test holds them equal to its view file.
- **Anything more to save** (a quantity, a price, her own names): a new saved field. It needs Luis's yes first.
