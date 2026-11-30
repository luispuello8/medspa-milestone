# Candle 01 screens: review of `chatgpt/candle-01-integrated`

**Reviewed November 30, 2026** by Claude, at `e4f2f70`, merged with engine 1.7.0 on `claude/review-candle-01-integrated`. Against [candle-01.md](candle-01.md) and [architecture.md](architecture.md).

**Verdict: the logic and data are sound and it runs clean. Four things to fix before the founder sees it, all in screen files. Nothing is merged or deployed.**

## What was run

| Check | Result |
| --- | --- |
| `npm test` on the merge | 301 pass: 289 of mine and ChatGPT's 12 |
| `npm run guide:check` | Passes |
| Real browser (Edge), local server, the whole flow: welcome, kits, define, treatments, brands, a package, a model, its supplies, "I already own this", prices, the suggested price, pause, reload, resume, My Vision, complete, the road, the Practice shortcut, revise after saving | No errors, no failed requests, at 320, 375 and 1280 px, and at 375 px with reduced motion |
| Keyboard | A brand button takes focus and Space toggles it. Focus stays on it after the redraw |
| Real path | The real assessment, into the companion, through Build Your Vision, then the opening guide PDF |
| The other six candles | The sample walk and the five-milestone walk pass. My older walk scripts tapped through the old menu screen and had to be pointed at the new flow. That is the scripts, not the app |

Not checked: a real phone, a screen reader, an image that fails to load (no real images are registered yet, so there is nothing to fail).

## Against the contract

| Rule | Held |
| --- | --- |
| Reads only `host.guide()`, fresh on every render | Yes |
| Writes only through engine functions inside `host.change` | Yes: `setIntent`, `setTreatmentIntent`, `setPreference`, `setPrice`, `applyKit`, `saveVision` |
| No catalog, ids, addresses or storage in the screen | Yes. No record id, no outside address, no `localStorage` in the five files |
| No arithmetic | Yes. Money is formatted, never added. The count of prices set comes from `vision.pricing` |
| Her price starts empty. The suggestion is a button with its evidence | Yes. "$65 to $150, 9 practices in 5 states", then "Use $120 as my starting price". Fields were empty until tapped |
| Saving and completing are separate | Yes. Only "Complete my vision" calls `saveVision`. Revising afterwards kept `savedOn` |
| Owning a device needs a named model | Yes. The button is disabled until one model or her own words are there |
| Pictures are local files with rights `own` or `reviewed` | Yes. Marks fall back to the brand name in words |
| No long dashes, none of the words we never say | Yes |

## To fix before the founder reviews it

1. **Ten browser `confirm()` boxes.** They are the browser's own grey dialog with the site address on it, and they cannot be styled. Some in-app browsers suppress them, and then the tap does nothing at all. Use the companion's own sheet.
2. **The picture on Welcome and on each service page is wider than the phone.** `.mmv-concept .mmv-picture` runs from 15 px to 418 px at both 375 and 320 px. It is clipped, so nothing scrolls sideways, and the drawing sits off-centre.
3. **Today still describes the old screen.** The card says "Choose your launch menu. One service at a time. Three quick checks each" (`companion.js`, the `n.kind === 'menu'` card), and the first stair is still labelled "Menu". The new flow asks no checks.
4. **The cover of My Vision.** At 375 px her practice name sits on top of the drawing and is hard to read.

## To confirm, not necessarily change

5. **A brand chosen on one facial is saved for that facial only.** I chose Circadia on the signature facial. The acne facial then showed nothing until "Use brands from Signature facial". When treatments are ticked, the shared choice for the category is never written. If that is the intent, fine. If she should see her line on every facial by default, write the first choice to the service.
6. **The three checks are no longer asked anywhere.** Every service therefore stays under "Requirements to confirm". That matches the approved journey. The old menu screen is still in `companion.js` as the fallback.
7. **Dates read "Checked 2026-11-30".** The rest of the app writes "Nov 30".

## Small things in the code

8. **A picture per kit by its position in the list** (`['facial','device','consultation','body'][i % 4]`). Say the word and each kit gets an `art` in the knowledge, so the screen reads it.
9. **`components.js` keeps its own list of the eleven drawing names.** A twelfth added to the library would silently show the skincare drawing. A test that every name in `knowledge.art` exists in `art.svg` would catch it.
10. **Practice is 388 px wide at 375 px** (`header.c-head`), so it scrolls sideways by 13 px. It was there before this branch.

## New in engine 1.7.0, ready when you want them

- `vision.preferences[].committed` and `.conflicts[]`: show "You ordered the SkinPen Precision" beside a device choice, and the sentence in `text` when her choice and her order disagree.
- `stale` on packages, supplies and brands, as models already had. This is the "kept, with its date and a prompt to check again" rule you decided.
- `need.product.supplies`: the same model supplies, for Build when it is next opened.
