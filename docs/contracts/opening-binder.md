# My Opening Binder: nine chapters in My Suite

Owner: Claude (the model, the screen, the PDF). Pictures and wording per chapter: ChatGPT. First built as six dividers
in Build 235. Nine chapters, and the whole My Suite tab, since Build 241 (December 12, 2026).
Checked against engine 1.8.52, plan format 16, guide `2026-12-12.guide.51`, on the engine's own test plan and in a real browser.

Luis's direction (December 12): "My Suite should become the home of the interactive Opening Binder. Remove the
existing four-tile navigation... The Opening Binder is not simply a PDF or a read-only report. It is a living,
professional business preparation workspace." And: "These chapters organize existing information. They must not
create nine new independent workflows."

## 1. The rules it keeps

- **It saves nothing.** The Binder only reads her plan. A tick or an answer made inside a chapter is saved by the
  screen that already owned it (Safety, a record's sheet), in the place it was always saved.
- **No number is worked out here.** Every money line is a line the engine wrote for `guide.blueprint`, word for
  word. Money, the Binder and its PDF cannot disagree.
- **No score.** There is no total across chapters, no percentage and no readiness number. A chapter speaks a count
  the app already shows somewhere else.
- **Service Safety is never called ready.** A finished checklist is not an approval. The chapter opens with the
  guide's own line: a guide to support her, not legal advice; her state's law and her state board set the rules.
- **A record lives in one chapter.** Her license and insurance are chapter 06. The records her services bring are
  chapter 05. Nothing is listed twice.
- **The words belong to the screen that owns the answer.** Records: On file, Does not apply, To confirm (Safety).
  Vendors: Account open, Pending, Not open yet, Not started (the Vendors sheet). Tests hold them equal.
- **Only what applies to her plan shows.** A chapter with nothing yet says what will fill it, in one line.

## 2. The nine chapters

| No | Chapter | What it shows | Where it comes from | Words beside the name | Link under it |
| --- | --- | --- | --- | --- | --- |
| 01 | My Business | Practice, license, state, space, opening day, the services she opens with | `blueprint` sections `studio`, `vision` | "Ready" or "2 to add" | Open My Profile |
| 02 | My Service Menu | Each offer with its length and price | `blueprint` section `menu` | "Ready" or "1 to add" | Open My Menu |
| 03 | My Financial Plan | Cost to open, paid, still to fund, monthly costs, break-even; "Cost of each item" folds away | `blueprint` sections `money`, `inventory` | "Ready" or "3 to add" | Open Money |
| 04 | My Space | Where each thing that lasts is: in suite, at home, ordered, still needed | `G.selectInventorySummary`, every group but `products` | "3 still needed" or "All in hand" (the count on Today's Inventory card) | Open Inventory |
| 05 | Service Safety | The Safety screen: today's checks, the records her services bring, the full guide | `ui.openingSafety(g, 'services')` | The words Safety leads with: "7 checks left" | none (it is all inside) |
| 06 | Licenses & Insurance | Her license, insurance and business records, one row each. A tap opens the record's own sheet | `guide.safety.credentials.general`, `ui.actions.safetyItem` | "1 of 6 on file" or "All on file" | none (each row opens) |
| 07 | Products & Suppliers | Where each product is, her everyday supplies count, each vendor with her answer | Inventory group `products`, `guide.supplyList`, her vendor answers | "0 of 2 accounts open" or "All accounts open" | Open Supplies, Open Vendors |
| 08 | Field Kit | The Linen pages (menu, cards, announcements) and the messages for her calls, with Copy | `ui.fieldKitGallery`, each step's `assist.message` in the guide | nothing to count | none |
| 09 | My Opening Roadmap | Steps done in each part of her road, what waits on others, what is open | `blueprint` section `roadmap`, `guide.roadmap.counts` | "10 of 37 steps done" | Open My Road |

"Policies" is not a chapter name yet. Luis: "Use Field Kit rather than Policies until reviewed policy content exists."

## 3. The files

- `public/binder.js`: `MMBinder.model(guide, extras)` gives `{ title, practice, asOfLabel, rev, disclaimer, parts[] }`.
  A chapter is `{ id, no, title, about, lines[], open[], more?, scripts?, note?, state, ok }`. `MMBinder.parts` is the
  nine ids in order: business, menu, money, space, safety, records, products, kit, roadmap. `MMBinder.pdf` draws the
  same model on paper. This file reads only; it runs in tests without a browser.
- `public/companion/suite-binder.js`: the screen. `ui.binderContent(g)` draws the cover, Export PDF and the nine
  chapters. `GO` lists the link under each chapter. Actions: `binderPdf`, `binderCopy`, `binderRoad`.
- `public/companion/my-suite.js`: the tab. `ui.screens.suite` draws the Binder and nothing else, and keeps the
  chapters and folds she had open (for this session, never in her plan). `ui.suiteCounts` still feeds Today's cards.
- `public/companion/inventory.js`: `ui.openingSafety(g, scope)`. With `'services'` the records fold holds only the
  records her services bring, and is left out when there are none. Without a scope it is the screen as before.
- `public/companion/task-detail.js`: `ui.safetyOverview(g, scope)`, the same scope for the records list.
- `public/companion/road-suite.css`: classes `bn-*`. The styles of the old tiles are removed.

## 4. Getting there from somewhere else

`ui.actions.suiteOpen(id, after)` opens My Suite on a chapter, open and in view. `id` is any chapter id.
Older links still land somewhere real: `'inventory'` opens the Inventory sheet, `'suppliers'` opens My Vendors,
`'safety'` opens chapter 05. Search sends a license or insurance record to chapter 06 and a service record to 05.

The engine still puts open safety steps on Today and My Road. Those open the step's own sheet, as before.

## 5. One PDF

Export PDF makes `my-opening-binder.pdf`: a page a chapter, records as tick boxes, each call message ready to read,
and "Cost of each item" on its own page after chapter 03. It uses the same model as the screen, so no figure is
worked out twice.

Still to do in the next build: retire the separate "My Opening Plan PDF" button on Today into this one export.
Luis: "Keep the private Decision Log and its export separate. Do not merge private decision notes into a shareable
Binder." Reviewed for this build: the Binder PDF holds nothing that the Opening Plan PDF or the app's own screens
did not already show her, and nothing from the Decision Log (her notes, her replies, her suite terms).

## 6. Tests

- `tests/binder-235.test.mjs`: the model. Chapters and titles, the split of space and products, records and their
  words, vendor words equal to the Vendors sheet, nothing changed by reading, the PDF pages in order.
- `tests/binder-241.test.mjs` (7): the approved list, counts and no score, never ready, the reused screens and
  links, older links, the tab draws the Binder only, the tour, the page and these notes.
- Browser: 35 checks at 320, 390 and 1280 wide on the sample plan (nothing cut or off the side, each link, a safety
  tick, a record set On file, the chapters still open on return, the PDF, the plan unchanged by viewing).

## 7. To change it

- **A line in a chapter:** one push in that chapter in `public/binder.js`. Use a line the engine already wrote.
- **A link under a chapter:** one entry in `GO` in `suite-binder.js`: `[action, id, words]`.
- **A chapter's name or its one line:** `PARTS` in `public/binder.js`. Keep the id: links and tests use it.
- **The words for an empty chapter:** the `p.open.push('...')` lines in `public/binder.js`. They are Claude's plain
  words; ChatGPT may replace them.
- **New safety, policy or legal content:** not here. It goes through the reviewed guide intake first.
- **Anything to save:** a new saved field. It needs Luis's yes first.
