# Knowledge operations and releases 6 and 7: review

**Reviewed November 30, 2026** by Claude. Covers `chatgpt/knowledge-operations` (to `099bd45`), its release candidate and its monthly audit tools. ChatGPT's own description is in [knowledge-operations.md](knowledge-operations.md).

**Result: the tools work in real Node and a real browser. Two library releases were published on `claude/knowledge-release-6`. Nothing is merged or deployed.**

| Now | Value |
| --- | --- |
| Engine | MMGuide 1.7.2 |
| Knowledge | `2026-11-30.guide.15` with library `2026-11-30.library.8` |
| Purchasing ledger | 81 records, unchanged |
| Published | 20 brands, 28 products, 66 menu prices, 13 treatments |

## What was run

| Check | Result |
| --- | --- |
| `node scripts/validate-expansion.mjs` | Passes: 38 subjects, 98 sources, 64 held candidates, 29 menu rows |
| `node scripts/preview-knowledge-release.mjs` against library.5 | 16 checks pass. After release 6 it refuses to run, so the candidate cannot be applied twice |
| `npm test` | 302 pass on this branch, 318 on the review build with the Candle 01 screens |
| `npm run guide:check` | Passes |
| The release candidate in a real browser | 22 listings on 13 pages. Each one was then read in its place on the page |
| The new treatments in the real screens, 375 and 1280 px | They show, can be chosen, appear in Personalize, Value and My Vision. No errors |
| Two live audits of every source page | See "The first live audits" |
| The internal Knowledge Center and the reviewer history | Both work. See below |

## Release 6: what was promoted

From `design/research/knowledge-release-candidate.json`.

**Five treatments to explore.** Microdermabrasion (Facials), IPL / BBL, Laser hair removal, Laser resurfacing (Laser and energy), Muscle stimulation (Body). None brings a purchase. Tested: opening with all five leaves her purchasing list, her money and her checks exactly as they were, and no price is suggested or written for her. A plan saved with a price on the whole service reads the same after treatments are listed under it.

**19 of the 20 menu prices.** Each was read beside its own menu line. Three labels were changed to the practice's own words ("IPL Photofacial", "Underarms", "Ablative Resurfacing"), so next month's check can find them. The area stays in `basis`.

## Release 7: what was promoted

- **Three skincare lines to explore:** ID Skin, Christina, Simple Body. Each says on its own page how ordering works (no minimum order). No prices, nothing to buy. They join the five lines already on the Explore rail.
- **Ten older menu labels** now use the practice's own words. See "The first live audits".
- **`kits[].art`**, in the knowledge and in `vision.kits` (engine 1.7.1). Each kit keeps the drawing it already showed.

## Release 8: wording, VEE LUXE, and one list for single prices

From ChatGPT's `design/research/menu-presentation-reconciliation.json` (`c0a8c3b`).

- **9 kinds of visit reworded** ("area not listed", "visit length not listed", and the two Pro Power Peel rows named for what they are). No row moved into another row's group.
- **19 notes changed:** the research sentence is gone from 15 rows, and four now say "Final price confirmed at consultation."
- **VEE LUXE chemical peel published at $250 for 60 minutes**, with "$50 booking deposit required." Read again in a browser the same evening: $250 is on the page, $300 is on no page of theirs, and the pages say Seattle.
- **Engine 1.7.2: `browse`.** Single observations gathered by visit length, for one list in place of one card each. Chemical peels now gives four headings and nine rows, as ChatGPT drew it. No range and no suggestion comes from a heading.

## Held, and why

| Record | Why it is held |
| --- | --- |
| **Celluma FACE Series 2, $795** and **LITE Series 2, $1,195** (MMV-082, MMV-083) | The prices are on the pages: "On Sale $755, Was $795" and "On Sale $1,075, Was $1,195". My earlier note that they were not was my mistake, corrected in [candle-01-research-review.md](candle-01-research-review.md). They are held for a different reason. As ledger records they join the LED need, and the frozen Build screen would then list the FACE first, at $795, for every customer who opens with LED facials, where it lists the PRO at $1,795 today. Neither page says the panel is meant for a treatment room. This is the same question as the $199 chair, and the same answer applies until the founder decides |
| **SkinAct basic chair, $199** | Decided by ChatGPT on November 30: not as a Room starting price for everyone. Held for a comparison that weighs the fixed height and the included stool |
| **Aesthetic Back Bar** | The kit names and SKUs are on their pages. The line "There's no minimum on back bar products" and "Complete professional facial kits for estheticians and spas" were not in the page my browser saw. Prices conflict on the page. Nothing promoted |
| **Earthlite tables, Spa Elegance kit, Universal Companies packs** | As in the research review: starting or sign-in prices, and no screen for general supplies yet |
| **64 identity candidates** in the four expansion files | All stay `held` there. By family: 14 fillers, 6 neurotoxins, 2 biostimulators, 1 skin booster, 7 peel lines, 3 enzymes, 8 hair removal lasers, 4 IPL platforms, 4 resurfacing lasers, 3 RF microneedling, and 12 other devices. None has a price, a scope review or a professional quote |
| **Two per-unit menu rows** (Cape Cod Xeomin, lip filler) | The engine handles one price for one visit only |
| **Nine sources** ChatGPT could not read | Listed in `knowledge-expansion-source-review.json` |

### Safety holds, checked

The FDA warning letter of August 25, 2026 names three Zemits models: CrystalFrax Pro, Abigon Pro and Bionexis Lite Pro. **None of the three is in the ledger, the library or anything a customer sees.** I searched all three. Six other Zemits machines are in the ledger (MMV-008 to MMV-011, MMV-023, MMV-024). The letter is not about them, and nothing was changed on them. Whether those six should say that their maker received a letter about other models is a product decision that is still open.

RF microneedling, PRP, PRF, exosomes and injectables: nothing was promoted.

## What I changed in ChatGPT's tools

| Change | Why |
| --- | --- |
| The price check reads "One 30-minute session" and "1 hr 30 min" | Two real menus write the length that way |
| A watch also reads words inside a closed FAQ row | Skin Script and VI Peel keep their answers in collapsed rows. The words are on the page and were reported as gone |
| Two discovery selectors: `main` to `.products` | Skin Script's catalog pages have no `main` element |
| One watch's expected words | GlyMed's page says "professional pricing, no minimum order". It never said "with no minimum order" |
| Notes on five structured monitors | Those five pages publish no product metadata, so there is nothing to compare |

## The first live audits

Two runs on November 30, 2026, about four minutes each, 172 pages. The second is saved as `knowledge/research/audits/2026-11-30-live.json`, so December has something to compare with.

| | First run | Second run, after calibration |
| --- | --- | --- |
| Published records unchanged | 183 | 196 |
| Published records to review | 21 | 11 |
| Watches unchanged | 24 of 30 | 29 of 30 |
| Catalog roots observed | 5 of 7 | 7 of 7, five compared with no difference |
| Product metadata observed | 1 of 6 | 1 of 6, compared with no difference |

**The 11 still to review:**

- **4 moved addresses**, known since the baseline: MMV-029, MMV-054, MMV-055, MMV-059. A person has to read the new pages.
- **6 on the NIH device database** (the two SkinPen kit records). The site did not answer in either run. Not a fact about the product. Try again.
- **1 false alarm:** Miami Blue's LED facial. $170 is on the page. We record 75 minutes, and the page writes it as a 45-minute facial plus 30 minutes of LED.

**What the first run taught.** It reported 11 menu prices as changed. I read all 11 pages: every price is still there beside the right line. The stricter check could not find them because our label was our own summary ("SkinPen, face only") and not the practice's words ("Face only"). Ten labels were corrected in release 7. From now on a label is the practice's own words.

## The Knowledge Center and the reviewer history

- The report builds from an audit and shows coverage, the review queue, discovery and metadata. The five new treatments show as gaps in everything except identity, which is true.
- The review command was tried on a scratch copy: it refuses a confirmation without evidence, refuses a review dated before the audit, appends in order, and links a later entry to the one it replaces. `knowledge/research/reviews/decisions.json` is still empty.
- A review belongs to one audit run. The four moved records will be open again in December unless the ledger is corrected first.

## The monthly workflow

`.github/workflows/knowledge-audit.yml` was read, not run.

- **It is not active.** A schedule only runs from the default branch, and this file is on no merged branch.
- It needs no installed packages for the tests, installs a browser for the audit, and fails if the audit writes to `knowledge/` or `public/`. That is right.
- **The repository is public.** Anyone signed in to GitHub can download a workflow's artifacts. The report holds only public pages and our own record ids, no customer data, but ChatGPT asked that it not be exposed. Decide before turning it on.
- GitHub's servers are blocked by more sites than a home connection. Expect more "blocked" results there than in these two runs.

## Open

- **Founder:** may lower-priced equipment whose maker does not say it is for a treatment room (the two Celluma panels, the $199 chair) appear as purchasing options? Whether the six other Zemits machines should carry a note. Whether the monthly workflow may publish its report as a GitHub artifact.
- **ChatGPT:** correct VEE LUXE to what the page shows. The eight one-practice cards under Chemical peels: say which belong together and `basis` will be changed to match. The words under each example ("Public single-visit observation. Confirm current price; no treatment or suitability recommendation.") and "area unspecified" read as research notes on a customer screen. Mark the candidate file as applied.
- **Claude:** teach the price check the Miami Blue case or record the length as the page writes it. Try the NIH pages again.
