# The task sheet standard

This page is for whoever builds or changes a task sheet screen. Read it before every round that touches `public/companion/task-sheet.js` or `public/companion/task-sheet.css`. Claude checks every task sheet build against it before publishing.

- **The picture.** `docs/mockups/task-sheets/index.html`, approved by the founder on December 7. When this page and the picture disagree, the picture wins and this page is corrected.
- **The data.** `g.sheet.tasks[id]`, described in `docs/contracts/engine-parts.md` (Builds 144 to 151). The screen draws what the engine gives. It does not work anything out on its own.
- **The code.** `public/companion/task-sheet.js` and `task-sheet.css`, as published in Build 151. Start from them.

## 1. One sheet, top to bottom

Every task opens as one sheet with the same order of pieces. A piece with nothing to show is left out. Nothing is added.

1. **Handle.**
2. **Top row.** The chapter chip, "05 · Space & Room" (`chapter.number · chapter.title`), then the time (`meta`), then the round close button on the right. The kind of task (`kindLabel`) is our word, not hers: it is not shown.
3. **Title.** The task title, in the display face, plum.
4. **Ember.** Ember's picture and the one `ember` line, on the blush band.
5. **Plan card**, only when the plan has something to show:
   - an eyebrow;
   - the top part: the space or person she is asking about (quiet pills), who it is (a medal, the name, a tag), and the plan's own boxes;
   - a thin rule;
   - the rest: what is ready (chips with a check), what to bring (a bulleted list under a small label), record rows (name, state, chevron), a line of text, and one outlined pill (a link with an arrow, or Copy).
6. **Action card.** An eyebrow, then her choices: pills, options, or a list going down. Once she has answered, a sage **tray** opens under them with what it still asks, then the one line that says what happened, with Undo.
7. **Foot**, stuck to the bottom of the sheet, edge to edge:
   - the one filled button;
   - under it, the quiet links: "Do this later ›" ("Decide later ›" on a decision) and the skip label ("Not part of my setup ›") when the task has one;
   - "Do this later" opens its three pills (Tomorrow, This week, Next week) in the foot itself.

## 2. Buttons and pills

- **One filled button per view, and it is in the foot.** Before she answers an Ask and wait task or a record, it is "Open <their site> ↗" when the engine gives a site, and nothing otherwise. Once she has answered, it is "Done". On a Have or need list it is `primary.label`.
- **Her answer is a filled plum pill.** Two kinds of pill stay quiet (blush, with a plum edge) when lit: a pill that only says where she is looking (a space, an insurer), and the first pill of a question, which is where everything starts ("To ask", "Not yet").
- **An option of a decision** is a round mark, the name, and one small line: the price, or what it is when it has no price. The suggested one adds the "Suggested for you" tag and its one reason.
- **Every control is at least 44 px tall.** Boxes are 46 px. An amount box has "$" in front of it.
- **No native dropdowns.** A choice is pills or options.

## 3. Words

- Every word on a sheet comes from the engine's sheet or its guide copy. The screen's own words are only these: Done, Undo, Do this later, Decide later, Tomorrow, This week, Next week, Copied. Anything else a screen needs, ask Claude to add to the engine first.
- The copy rules hold everywhere: no "must" or "required"; no claims that she is compliant, approved, certified, cleared or licensed; no em dashes; an unknown is never shown as zero; an estimate says "est.".
- A label the style sets in capitals (an eyebrow) is read in any case by the tests.

## 4. Behaviour

- **A tap is the save.** Every change goes through `G.sheetSave`. The screen never writes the plan itself.
- **After she acts, one true line.** The tray's line says what happened ("Ordered. Today shows it the day it arrives."). Undo sits beside it when `canUndo`.
- **A box that loses focus saves, and the sheet is not redrawn**, so the button she is about to tap stays where it is. The words that changed are written in place instead: the row's line, its state, the lines under the box (hint, where it goes in Money, the note), and the tray's line. Taps redraw the sheet.
- **Pick date saves nothing.** It opens a date box under the pills and puts her cursor in it. The box is shown only when the field's value is `pick` or right after she taps Pick date. The day she types is the save.
- **Folded boxes** (`closed: true`) sit behind one plus line. A row's tray has one fold at most.
- **Have or need rows:**
  - a picture on the left on `have`, `order` and `receive` lists (the same picture her inventory shows, chosen by `group`), a soft medal when there is none, nothing on the checks and the tour;
  - the name, then one small line (`sub`);
  - the state pill on the right: blush when off, sage when on;
  - a row she cannot change shows its `locked` words once, where the pill would be;
  - a row's own Undo is `data-ts="rowoff"`, never `undo` (that one belongs to the whole sheet).
- **Looks over the fold.** When a sheet is too long, remove a piece. Never squeeze the spacing.

## 5. The look

All of it is in `task-sheet.css`, scoped to `.task-contract-sheet`, so no other sheet changes. The values are the picture's:

| Piece | Look |
| --- | --- |
| Sheet | Linen canvas, `#F9F4ED` to `#F4EDE4` |
| Chapter chip | Blush `#F7E8ED`, plum, 13 px semibold, round |
| Title | Floating Cormorant 600, 31 px, plum `#541E32` |
| Ember band | Blush band `#FAF0F3`, radius 18, Ember at 40 px |
| Card | `#FFFDFB`, radius 22, hairline edge, soft card shadow, 16 px inside |
| Eyebrow | Floating Jakarta 700, 11 px, capitals, muted `#6E5F58` |
| Pill | 44 px, round, 14 px semibold. Lit: plum with white text. Quiet lit: blush |
| Tray | Sage card `#F2F7F1`, radius 16, its line in sage ink `#2F5A40` with a check |
| Primary | 54 px, round, plum, 16 px bold, plum shadow |

## 6. What the tests hold on to

Keep these names, or change the tests in the same build:

- `.task-contract-sheet.is-open`, `.cx-close`, `footer [data-act=close]`, `footer .primary`
- `[data-ts=…]`: `stand`, `check`, `renew`, `target`, `pick`, `answer`, `later`, `schedule`, `skip`, `undo`, `record`, `row`, `rowoff`, `tray`, `complete`, `copy`, `field:<id>`, `day:<id>`
- `input[data-day=check]`, `[data-field=<id>]`, `[data-fold=<id>] summary`, `[data-own-row=<id>]`, `[data-value=…]`, `.ts-tray`
- `.ts-feedback` with exactly one `span` (the line) and its `[data-ts=undo]`
- every `.ts-body [data-ts]` at least 43.5 px tall, and nothing in `.ts-body` or `.ts-card` wider than its box

## 7. Before you hand a build over

1. Look at it at 375 px wide first, then at desktop.
2. Run `npm test`, then `node tests/browser/task-sheets.cjs` and `node tests/browser/mvp-acceptance.cjs`, in the Chrome engine and the Safari engine (`ENGINE=webkit`). If the Safari engine will not start for you, say so in the handoff and Claude runs it.
3. Put a picture of each sheet you changed beside the same sheet in the approved picture, at 375 px.
4. In the handoff, list what differs from the picture and why.

## 8. Ask Lu first

- Anything that saves something new (for example, taking a check off her room list).
- Words that are not in the engine.
- Moving a piece to a new place on the sheet.
