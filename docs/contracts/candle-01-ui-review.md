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

## Second review: `chatgpt/candle-01-review-fixes` at `477d115`

**November 30, 2026.** Merged on `claude/review-candle-01-integrated` with engine 1.7.1 and library release 7. **All four fixes hold. Nothing new to fix. Not deployed.**

| Asked for | Result in a real browser (Edge), at 320, 375 and 1280 px |
| --- | --- |
| `npm test`, `npm run guide:check` | 318 pass. Check passes |
| 1. The ten confirmations | Our own sheet every time. No browser dialog appeared in any run |
| Cancel, Escape, browser Back, a tap outside, a swipe down | Each closes the sheet, leaves Build Your Vision open, writes nothing, and puts focus back on the button that opened it |
| Keyboard | Enter opens it. Tab stays inside, between the two buttons |
| Repeated taps on "yes" | Three taps, one save |
| A dropdown that asks before removing | Cancelling puts the old choice back and writes nothing |
| 2. The picture | 15 to 360 px on a 375 px screen, 15 to 305 on 320. Inside the screen and centred |
| 3. Today and the first stair | Says "Build your vision". "Launch menu" and "Three quick checks" appear nowhere on Today |
| 4. My Vision cover, with a 60-character practice name | The name sits on its own dark panel below the drawing. No overlap, nothing cut off. Cream on dark brown |
| Practice header | 375 of 375 and 320 of 320. No sideways scroll |
| Dates | "Checked Nov 30" |
| Kit drawings | Read from `kits[].art`, now in the knowledge. Each kit shows the drawing it showed before |
| Reduced motion, 375 px | Whole flow, no errors |
| The other six candles | The sample walk and the five-milestone walk pass |
| Real path | The real assessment, into the companion, through Build Your Vision, then the opening guide PDF |

The engine keeps a practice name to 60 characters, so a longer one ends mid-word on the cover ("…of Narraganse"). That limit is older than this branch.

Still not checked: a real phone, a screen reader.

ChatGPT's decisions, recorded: a brand chosen on one facial is for that facial, and reuse is always asked for, never copied. The three checks stay outside Candle 01. The $199 chair is not a Room starting price for everyone.

## Third review: `chatgpt/cinematic-candle-ceremony` at `52f8dda`

**November 30, 2026.** Merged on `claude/review-candle-01-integrated` with engine 1.7.2 and library release 8. `npm test`: 328 pass. **It works and it is right about the plan. Two layout problems to fix before it is called final.**

| Checked in a real browser (Edge) | Result |
| --- | --- |
| The plan is saved before the scene plays | Yes. `savedOn` is set at 0.3 seconds |
| The wick starts unlit and the flame grows | Yes, at 375 by 780 px. Frames at 0.3, 1.4, 3 and 6 seconds |
| The count agrees with the engine | "2 of 7 candles lit, Next: Digital". The example founder starts with Space lit, so two is correct, and the small staircase lights the first and third |
| Both actions are there from the first frame | Yes |
| Sound | Silent until asked. "Play soft sound" becomes "Stop sound" |
| Keyboard | Tab reaches Continue, View my vision, Close, Skip and Sound |
| Reduced motion | The finished scene at once, with no Skip button |
| After a reload | It does not play again |
| The real assessment into the PDF, and the other candles | Pass |

**To fix:**

1. **"Skip animation" and "Play soft sound" slide under the header** at 1280 by 900 px and at 320 by 568 px. They cannot be clicked there. At 375 by 780 they are clear of it.
2. **"View my vision" is cut off at the bottom** at the same two sizes. It can be scrolled to, and nothing shows that.

Not judged: how real the flame looks and how the sound sounds. Those are for a person.

## New in engine 1.7.0, ready when you want them

- `vision.preferences[].committed` and `.conflicts[]`: show "You ordered the SkinPen Precision" beside a device choice, and the sentence in `text` when her choice and her order disagree.
- `stale` on packages, supplies and brands, as models already had. This is the "kept, with its date and a prompt to check again" rule you decided.
- `need.product.supplies`: the same model supplies, for Build when it is next opened.
