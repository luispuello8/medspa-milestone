# My Opening Binder: nine chapters in My Suite

Owner: Claude (the model, the screen, the PDF). Pictures and wording per chapter: ChatGPT. First built as six dividers
in Build 235. Nine chapters, and the whole My Suite tab, since Build 241. The one PDF since Build 242 (December 12, 2026).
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

- `public/binder.js`: `MMBinder.model(guide, extras)` gives `{ title, practice, tagline, asOfLabel, rev, disclaimer, parts[] }`.
  A chapter is `{ id, no, title, about, lines[], open[], more?, waiting?, checks?, steps?, scripts?, note?, state, ok }`.
  `waiting` (chapter 03) names the costs that still need an amount, `checks` (05) is her daily checks with the
  guide's note and source, `steps` (09) is her open steps by part of her road. `MMBinder.parts` is the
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

## 5. One PDF (Build 242)

Luis: "Retire the separate My Opening Plan PDF as a standalone customer-facing document. Consolidate the existing
Opening Plan and Opening Binder exports into one professional Opening Binder."

**What she sees.** One document, `my-opening-binder.pdf`, from two places that do the same thing: Export PDF on the
Binder, and "My Opening Binder PDF" in the profile menu (where "My Opening Plan PDF" was). Beside Export there is
Share PDF, which hands the same file to the phone's own share sheet (Mail, Messages, Print, Save to Files). It is
drawn only where the browser can share a file. The private "My Decision Log PDF" keeps its own menu entry and file.

**What is in it.** The same model as the screen, so no figure is worked out twice.

| Page | What it holds |
| --- | --- |
| Cover | "My Opening Binder", her practice, the three-sentence line, her opening day and state, "Your plan as of ..." |
| Inside your binder | The nine chapters with their page numbers |
| 01 to 09 | A page a chapter. Records and daily checks are boxes to tick by hand. Each call message is ready to read |
| 03 · Cost of each item | Each item's cost, then "Costs that still need an amount": the names, To open and Monthly |
| 05 · Service Safety | The guide's own line first, then "Daily safety checks, matched to your menu": each check with the guide's note and source |
| 09 · Steps still open | Her open steps by part of her road, in the engine's order, as boxes to tick. The closing note |

**Nothing the Opening Plan PDF said was lost.** A test builds both documents from one plan and holds that every
figure line, every "still open" line, every item, every safety record and check, and every cost the old document
marked "Pending quote" is in the Binder (`tests/one-pdf-242.test.mjs`).

**The rules it keeps.**

- No amount is worked out for the PDF. The names of the waiting costs come from the money record's labels; a test
  changes every amount and the list does not move. The counts beside them equal the engine's own
  "12 startup costs still need an amount".
- An item can show an estimate ("$479 est.") under Cost of each item and still be named as waiting, because the
  engine counts an estimate as not yet her amount. One line says so above the names, on the screen and in the PDF
  (Build 243): "An estimate is a start. Add your real amount in Money when you know it." It is `waiting.note`.
- The open steps are listed by the engine's own measure, and a test holds each part's count equal to the engine's.
- Service Safety is still never called ready. Boxes print empty: a tick on paper is hers to make.
- The Decision Log stays out. Luis: "Keep the private Decision Log and its export separate. Do not merge private
  decision notes into a shareable Binder." `public/binder.js` reads no notes, replies, follow-ups or receipts; a
  test plants a private note in every such place and finds it nowhere in the Binder.

**What was retired from the app.** The "My Opening Plan PDF" menu entry, its preview sheet (Download PDF, Email PDF,
Print, Download text), `ui.blueprintFiles`, `ui.blueprintCard`, `host.downloadBlueprint`, and the page's
`/blueprint-pdf.js` tag. Ember's tour, the demo's lock and the road's last line now name the Opening Binder.

**What was left alone, and why.**

- `engine/parts/blueprint.js` and `guide.blueprint`: the Binder is built from them. No engine change.
- `public/blueprint-pdf.js`: kept as a file. Three tests read it to hold that the Binder lost nothing the Opening
  Plan PDF said. No page and no server code loads it.
- The Worker's `/api/plan/blueprint-email` was **removed in Build 245**, with its import of `blueprint-pdf.js`. No
  screen called it, the email keys were never set, and it mailed the retired document. It was not moved to the
  Binder: the Binder's vendor and safety words are worked out in screen files, so a server copy could disagree with
  the PDF she exports. On a phone, Share PDF hands the file to her mail app. If "email me my Binder" is wanted
  later, the screen should build the PDF and send that file, so there is still one document.
- "Print" and "Download text" are not offered separately: the PDF prints from any viewer or from the share sheet,
  and `G.blueprintText` still exists for anyone who needs the plain text.

**The demo on the sales page.** The Binder reads freely. Export PDF and Share PDF carry the small lock and say what
the full app does, like the Opening Plan entry did.

## 6. Tests

- `tests/binder-235.test.mjs`: the model. Chapters and titles, the split of space and products, records and their
  words, vendor words equal to the Vendors sheet, nothing changed by reading, the PDF pages in order.
- `tests/binder-241.test.mjs` (7): the approved list, counts and no score, never ready, the reused screens and
  links, older links, the tab draws the Binder only, the tour, the page and these notes.
- `tests/one-pdf-242.test.mjs` (8): the cover and contents page, nothing lost from the Opening Plan PDF, names and
  never amounts, the daily checks, the open steps, the Decision Log kept out, one export in the app, the page.
- Browser: 35 checks (Build 241) and 27 checks (Build 242) at 320, 390 and 1280 wide on the sample plan: nothing cut
  or off the side, each link, a safety tick, a record set On file, the chapters still open on return, the menu
  entry, Export and Share, the file handed to the share sheet, the PDF's pages, the demo's lock, the plan unchanged.

## 7. To change it

- **A line in a chapter:** one push in that chapter in `public/binder.js`. Use a line the engine already wrote.
- **A link under a chapter:** one entry in `GO` in `suite-binder.js`: `[action, id, words]`.
- **A chapter's name or its one line:** `PARTS` in `public/binder.js`. Keep the id: links and tests use it.
- **The words for an empty chapter:** the `p.open.push('...')` lines in `public/binder.js`. They are Claude's plain
  words; ChatGPT may replace them.
- **New safety, policy or legal content:** not here. It goes through the reviewed guide intake first.
- **The book on the cover (Build 244):** Luis, December 13: "have the binder animation flip through pages as you go
  through different topics". The cover is a front board (`.bn-front`), a page under it (`.bn-page`) and one sheet
  that turns (`.bn-leaf`). `turn(to)` in `suite-binder.js` moves it when she taps a chapter heading; `ui.binderBook`
  draws it already open on a redraw, so nothing replays. A page shows the chapter's number, name, one line and state,
  from the same model, hidden from screen readers. Nothing is saved. With "reduce motion" on, nothing moves.
  The look (angles, timing, the three ring holes) is in `road-suite.css` under "Build 244".
- **A ring binder at every size (Build 246):** Luis, December 13, on a phone: "mobile needs to be fixed it looks
  not like a binder". The boards stop 12px short of the right edge so nine chapter tabs (`.bn-tabs`, one `<i>`
  per chapter, numbered 1 to 9) stick out; the open chapter's tab lights (`is-on`, set by `mark` on a turn and on a
  redraw). Three rings (`.bn-rings`) hold the pages when the cover is open. The front board has a stitched edge and
  two rivets. On a phone (under 900px) the binder stands upright, about 4 by 5, with the note, Export PDF and Share
  PDF beside it; on a computer the Build 244 size stays. All of it is aria-hidden and nothing is saved.
- **A page in the PDF:** `pdf()` in `public/binder.js`. Page ids are letters only (`bnmoney`), because the contents
  page finds a chapter's page number by its id.
- **Anything to save:** a new saved field. It needs Luis's yes first.
