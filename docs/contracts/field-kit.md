# Founder Field Kit: data and export contract

Owner: Claude (data, personalization, export). Design and words: ChatGPT. First built in Build 237, December 12, 2026.
Updated in Build 239 (real thumbnails, QR border, long text, confirmations).
Checked against engine 1.8.51, guide `2026-12-12.guide.51`, on the engine's own test plan and in a real browser.

The Field Kit turns what a founder already decided into business materials. The experience is
**Preview, personalize if needed, export.** It is not a design editor.

## 1. Where the code lives

| File | What it does | Who edits it |
| --- | --- | --- |
| `public/field-kit/linen-layouts.js` | What each resource says, read from her plan: `project`, `build`, `message`, `preview`. One file for the app (`window.MMFieldKit`) and Node (`require`). From PR #102. | ChatGPT edits words and the resource list. Claude edits `project()` (the plan paths). |
| `public/field-kit/linen-render.js` | Draws a resource on a canvas in the Linen look and makes the PNG and the PDF (`window.MMFieldKitRender`). | Claude |
| `public/companion/field-kit.js`, `field-kit.css` | The screen: the collection inside My Opening Binder, the preview sheet, the few inputs, Save PDF / Save PNG. | Claude builds; ChatGPT proposes look and wording. |
| `design/field-kit/linen-layouts.js` | One line that loads the file above, so the old path and PR #102's test keep working. | nobody |
| `design/field-kit/linen-contract.json`, `linen-preview.html` | ChatGPT's design inventory and static gallery. Reference only, not loaded by the app. | ChatGPT |
| `tests/field-kit-237.test.mjs`, `tests/field-kit-239.test.mjs`, `tests/field-kit-linen-v2.test.cjs` | The rules below, held by tests. | whoever changes the rule |
| `design/field-kit/samples/` | ChatGPT's reference pictures and geometry for eight designs. The drawing follows their order and hierarchy. | ChatGPT |

## 2. Every field: where it is, when it exists, who can see it

"Her device plan" is the plan in her browser. "Online copy" is what reaches our server when she saves online; the
engine strips private things from it first (`G.shareable` in `public/launch-guide.js`).

| Field | Engine path (read) | When it exists | Privacy |
| --- | --- | --- | --- |
| Practice name | `guide.practiceName` | Empty string until she answers "What will you call your practice?" (the plan blank `practice_name`, also the step `step:biz-name`). Write with `G.setBlank(plan, K, 'practice_name', value)`. | **Device only.** `G.shareable` deletes it from the online copy. |
| Business colors | `guide.brand.colors` (up to 6, `#RRGGBB`) | Empty list until she picks her own on the Branding screen. Write with `G.setBrandColors`. | In her plan and her online copy (color codes say nothing about her). |
| The look she chose | `guide.brand.palettes[]` (`{ id, label, colors[4], chosen }`), `guide.brand.feel` | `chosen` is true after the decision `dec:brand-feel`. Three looks today: calm, luxe, bold. | In her plan. |
| Logo (the file) | `window.MMDeviceLogo.read()` resolves to a picture address, or `''` | Only after she uploads one on the Branding screen. PNG, at most 512 px on its long side. | **Device only.** Never in her plan, never sent. It must not be put in any shared state. |
| Logo (her decision) | `guide.brand.logo` `{ step: 'dec:logo', choice, label, decided, keeps: 'device' }` | After she decides. | In her plan (the decision, not the file). |
| Treatment names | `guide.vision.offerings[].label` | One entry per offer on My Menu. | Names she typed herself are **device only** (`G.shareable` deletes offering names). |
| Prices | `guide.vision.offerings[].amount`; a series: `seriesAmount` for the whole series | A number once priced, else `null`. Unknown stays unknown. | In her plan. |
| Durations | `guide.vision.offerings[].minutes`; a series: `seriesVisits` | A number once timed, else `null`. | In her plan. |
| Kind of offer | `guide.vision.offerings[].kind`: `treatment`, `enhancement`, `bundle`, `package`; `status` is `ready` when it can be shown; `missing` true when something it uses is gone | Always. | In her plan. |
| Selected services | `guide.vision.services[]` `{ id, name, inVision }` | `inVision` true for the services she opens with. | In her plan. |
| Menu that counts | `guide.vision.myMenu.counts` | True once one treatment is priced and timed. | In her plan. |
| The same menu as text | `guide.blueprint.sections[id='menu'].lines[]` `{ label, value, amount }` | Always. The Binder and the Blueprint PDF read this. | In her plan. |
| Opening date | `guide.openingDate` (same day as `guide.feasibility.openingDate` when `guide.feasibility.mode === 'dated'`); `guide.openingAssumed` | `''` in planning mode. | In her plan. |
| The day she opened | `guide.practiceOpening.openedOn` | Only after she marks her practice open. | In her plan. |
| Her license and state | `guide.profile.role`, `guide.roleWord`, `guide.foundation.answers.region` | From her first answers. `roleWord` can fall back to "licensed professional": do not print it in a client document without her seeing it. | In her plan. |
| Phone, public email, address, hours, website | **Not collected anywhere.** | Never. | Typed for one document, see section 4. |
| Booking URL | **Not collected as a field.** The step `step:web-page` has a free note called `link`, which is her own note and not a checked link. | Never as data. | Typed for one document. |
| Instagram, review link | **Not collected.** | Never. | Typed for one document. |
| Provider name and intro, gift terms, policy terms, event details | **Not collected.** | Never. | Typed for one document. |
| Her email today | `plan.blanks.email_today` is a choice (Gmail, Outlook, something else) about which mail service she uses. It is **not** an address. | When asked. | Do not use it as contact information. |

What follows from the privacy column: her practice name, her logo and her own treatment names exist only on her
device. So the Field Kit is drawn **on her device**. A server could not draw it, and nothing in it is sent anywhere.

## 3. One menu, one source

The service menu and the price list read the same rows: `MMFieldKit.project(guide).menu`, made from
`guide.vision.offerings` (ready, not missing, with a real number). The row price is `seriesAmount ?? amount`, formatted
only. No file in the Field Kit adds, multiplies or rounds money. A test holds the rows equal to the Blueprint's own
menu lines (`tests/field-kit-237.test.mjs`), so the Field Kit, the Binder, Money and the Blueprint cannot disagree.

An offer without a price is left off and its id is listed in `omittedMenuIds`. The file then waits for her OK
("Leave off treatments that have no price yet"). It is never shown at zero.

## 4. What her plan does not hold

These are typed on the document's own sheet: contact, booking link, hours, notice period, late terms, gift value and
terms, review link, Instagram name and link, event day, time and place, RSVP, provider name and intro.

- They live in the page's memory for this visit, shared across the collection (type the booking link once, the QR
  card, the menu footer and "Books are open" all have it). Closing the app forgets them.
- What is typed while she looks at the sample practice is cleared when she moves to her own plan, and the other way
  round.
- They are **not** saved to her plan, her device or the server. There is no storage call and no network call in the
  three Field Kit files, and a test holds that.
- The only thing the screen writes is her **practice name**, and only when her plan has none: it is the plan's own
  field, written by the engine's own `G.setBlank`. Answer once, update everywhere.
- A detail she has not typed shows in the preview in square brackets in plain words (`[booking contact]`), and the
  file cannot be saved until it is filled.
- Never invented: a name, an address, a social account, a credential, hours, a price or a link.

Open decision for Luis (saved data, so it is his): should these typed details be **remembered on her device** so she
does not type her phone and booking link again next visit? Today they are not kept at all. If yes, I would keep them
the way the logo is kept (device only, never in the plan or on the server). Nothing is built for this.

## 5. Export

Three layouts cover the collection. Sizes are in `MMFieldKitRender.sizes`.

| Layout | Used for | Paper / pixels | Files |
| --- | --- | --- | --- |
| `document` | service menu, price list, cancellation policy, business hours | US Letter, 612 x 792 pt, drawn at 2448 x 3168 px | PDF, PNG |
| `card` | welcome, booking QR, review request, Instagram | 5 x 7 in, 360 x 504 pt, 1800 x 2520 px | PDF, PNG |
| `landscape` | business contact, gift certificate, thank-you | 7 x 5 in, 504 x 360 pt, 2520 x 1800 px | PDF, PNG |
| `social` | coming soon, books are open, soft opening, meet your provider | 2160 x 2160 px (1080 x 1080 at 2x) | PNG |

- **How it is drawn.** `MMFieldKitRender.draw(spec, { logoUrl, scale })` paints a canvas with the app's own fonts
  (Cormorant Garamond for headings, Plus Jakarta Sans for labels; prices and numbers use a lining-figure serif so a 1
  never reads as an I). The preview on screen is the same drawing at a smaller scale, so what she sees is what she gets.
- **PNG.** `MMFieldKitRender.png(canvas)`. A long menu gives one PNG per page.
- **PDF.** `MMFieldKitRender.pdf(canvases, layout)`: one page per canvas at the paper size, the picture placed edge
  to edge. The text in these PDFs is a picture (not selectable), which suits print pieces.
- **QR.** `MMFieldKitRender.qr(url)` uses the app's own encoder (`MMPdf.qrMatrix` in `public/launch-pdf.js`). It runs
  on her device, with no outside service. It holds up to 106 characters; a longer link is refused with a plain
  message, never cut short. Only a real `https` link is accepted; a sample link (`example.com`) is refused in a real
  founder's document. The code is drawn on a light panel with four clear modules on every side and whole pixels per
  module, so it scans on the dark and rose pages too.
- **Long and short names.** The practice name shrinks its size and spacing to fit. A title shrinks to fit its line. A
  treatment name that does not fit takes a second line; it is never shortened. A menu longer than a page continues
  on the next page, and so does a long policy section. A word wider than the line (a long link) is broken to the line.
- **Words that do not fit.** A card and a post have one page. The drawing tries smaller, still readable sizes. When
  her words still do not fit, `draw()` returns `pages.overflow === true`: the screen says "This is too long to fit.
  Shorten your words." and no file is made. Nothing is ever clipped or dropped.
- **Thumbnails.** The collection's tiles are the same drawing at 300 px wide, from her own details, made on her
  device when the collection opens.
- **No logo.** An oval with her initials takes its place.
- **Colors.** Her first color that stays readable on the page (contrast 4.5 or more) becomes the accent. A color
  that would be hard to read is not used; the collection's own burgundy is.
- **The sample practice.** Every file made in the sample practice carries "DESIGN SAMPLE / FICTIONAL BUSINESS".
- **What waits for her.** Gift and cancellation terms wait for "I reviewed these terms". "Books are open" waits for
  "My booking link works and I am ready to share this"; the soft opening for "These details are right and I am ready
  to share this".
- **A tick covers the words as they were.** When she changes a detail, the review or go-ahead is taken back on every
  resource whose field list has that detail (a booking link changed on the QR card unticks "Books are open"), and on
  no other resource. Her practice name is on every piece and resets nothing.

Existing PDF code, for reference (unchanged): `MMPdf` in `public/launch-pdf.js` is a block writer with embedded fonts
(cover, facts, table, box, message, qr and more). `MMBlueprintPdf.build(guide, asOf, privatePages)` and
`MMBinder.pdf(guide, model)` use it. It suits text reports. The Linen pieces are designed pages, so they are drawn on
a canvas instead; the two do not share a second copy of any data.

## 6. How to change or add something (for ChatGPT)

1. **Words or a new resource.** Edit `public/field-kit/linen-layouts.js` on a `chatgpt/` branch: one line in `defs`
   (`id`, title, layout, the fields it needs), its title and body in `build`, and its quiet lines (subtitle, eyebrow,
   closing). It then draws by its layout with no other code. Keep `tests/field-kit-linen-v2.test.cjs` passing.
2. **A new typed detail.** Add its key to the resource's fields and tell me its label and example in
   `docs/coordination.md`; the screen needs one line for it (`FIELD` in `public/companion/field-kit.js`).
3. **A change to the look** (spacing, a new ornament, a fourth layout, another collection). Send the sample picture
   in `design/field-kit/samples/` and a note in `docs/coordination.md`. The drawing code is mine to change.
4. **Do not** change the plan paths in `project()`, add storage, or add a network call. Say what you need and why in
   `docs/coordination.md`.

## 7. Not done yet

- The designs follow the approved samples and ChatGPT's reference in order and hierarchy. They are not
  pixel-identical: the app's own fonts are used, and the reference pictures are small.
- PR #101's six message templates are not shown yet. Five attach to steps on her road and one to an insurance
  record; that placement needs the Binder to read compliance records, which is a later build.
- Checked in a desktop browser at 320, 390 and 1280 wide, with the saved QR files decoded back to the link. Not yet
  checked on a real phone (file saving on iPhone in particular) or printed on paper.
