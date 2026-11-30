# Review: the relational Candle 01 research draft

**Draft:** `design/research/candle-01-relational-draft.json` on `chatgpt/candle-01-relational-research` (commit `cd68676`). **Reviewed by:** Claude, November 30, 2026. **Method:** every source page opened in a real browser (Edge) the same day and its visible text searched for the claim. No sign-in, no checkout.

The draft asked that nothing be promoted automatically. This page says what was promoted into `knowledge/`, what was not, and why. Its own rules (keep retail, wholesale, quote, promotion and vendor examples apart; no cost per treatment; keep the MMV ids) are now enforced by the engine's knowledge validator and by tests.

## Result

- 22 vendor sources: 18 show the claim, 2 do not show the numbers claimed, 2 now sit behind a sign-in.
- 11 public menu prices: 10 show the amount, 1 shows no price.
- Promoted into `knowledge/research/library.json`: 7 brands (2 more kept as drafts), 11 products, 12 links, 1 fit, 3 per-visit uses, 10 menu prices (1 held). In the ledger: 1 new record (MMV-078) and 1 correction (MMV-040).
- After promotion, `scripts/verify-research.mjs` re-read all 30 pages: every quote the library records is on its page.

## Vendor sources

| Source | Claim | On the page | Decision |
| --- | --- | --- | --- |
| Circadia account | A professional account unlocks wholesale pricing | Yes | Promoted as the brand's account line |
| Circadia sample kit, Dream bundle, Glass Skin protocol | They exist; price needs an account | Yes. No product price is shown | Promoted as named offers, no amount |
| Circadia Glass Skin | The advanced peel is separate | Yes ("should add the 30% Lactic Acid Peel separately") | In the offer's note |
| Circadia Luxe Lift bundle | $336, 28 treatments, $12 each | **No.** None of the three numbers is in the page text | Offer listed by name only. Numbers not promoted |
| Circadia C2O2 bundle | $725, 24 treatments, $18.82 each | **No.** None of the three numbers is in the page text | Offer listed by name only. The draft already flagged that these do not reconcile |
| Circadia Plus | $49 a month, $499 a year | Yes | Promoted as an optional program with its amount and basis. Never counted |
| Face Reality offer FAQ | $800 off a first order, threshold $1,000 or $1,200 | $800 and $1,200. No $1,000 | See below |
| Face Reality training page | Training and the $800 offer | Yes: "$800 discount code valid on one product order of $1,200 or more. Valid for 30 days after completion" | **The conflict is resolved.** Both pages now say $1,200. MMV-040 corrected |
| Face Reality downloads | Protocol resources | Page exists, content behind sign-in | Not used |
| Face Reality catalog | HydraBalance $34, Clearderma $33, cleanser | Yes: $34.00 (1.7 oz), $33.00 (2 oz), cleanser "from $14.00" | Not promoted. The page is titled Wholesale and the sizes say Retail, so the price tier is unclear, and single products are not part of a vision |
| GlyMed Plus products | Mega Cream Cleanser, 6.75 fl oz, $43 retail | Yes | Brand promoted with "public prices are retail". The product is not |
| IMAGE advantage page | A business account has an opening minimum | Yes ("minimum required on first order"), amount not stated | Promoted as the account line |
| IMAGE FAQ, IMAGE treatment essentials | I MASK $30, post-treatment kit $52, student accounts | **Not reachable.** Both pages redirect to the sign-in page | Not promoted |
| SkinPen (US page) | SkinPen Precision, provider inquiry | Yes | Already MMV-026 |
| SkinPen Precision Elite page | The Elite model | Yes, on the maker's international site | See MMV-078 |
| Elite single-use kit | Cartridge, glide gel, calming complex, sheath | Yes, all four | Promoted as a per-visit supply by name. No price exists |
| FDA record K241400 | SkinPen Precision Elite System, Crown Aesthetics | Yes | Source for MMV-078 |
| SkinPen distributors | United States sold by Crown Aesthetics | Yes ("USA (HQ) Crown Aesthetics") | Supports MMV-078 |
| Celluma PRO | $1,795 listed cash | "On Sale $1,435, Was $1,795" | $1,795 stays the regular price in MMV-020. The sale is a dated promotion and is not recorded |
| Celluma professionals | Separate professional pricing | Yes, after registering | Promoted as the account line |

## Public menu prices

| Practice | Claim | On the page | Decision |
| --- | --- | --- | --- |
| Seven Layer Skin, North Providence RI | Signature facial, 60 min, $111 | Yes | Promoted |
| Revival Massage & Bodyworks, Providence RI | Signature facial, 60 min, $125 | Yes | Promoted |
| Skin By Thalia, Chicago IL | Signature Glow Facial, 60 min, $95 | Yes | Promoted |
| Elite Wellness & Aesthetics, Chicago IL | Signature facial, 60 min, $135 | Yes | Promoted |
| Castle Hill Fitness, Austin TX | Signature facial, 60 min, $150 | **No price anywhere on the page** | Not promoted |
| Emerald Essence Aesthetics, Phoenix AZ | Signature facial, 60 min, $65 | Yes | Promoted |
| Mint and Thyme, Austin TX | SkinPen, face only, $300 | Yes | Promoted |
| Spa Sway, Austin TX | SkinPen, face, $400 | Yes | Promoted |
| Austin Plastic Surgeon, TX | SkinPen, face, $299 | Yes | Promoted |
| Wellnest Aesthetics, Austin TX | SkinPen, face and neck, $400 | $400 per session. **The page does not name the area** | Promoted in its own group, "area not stated" |
| DMR Aesthetics, Chicago IL | SkinPen, face and neck, $475 | Yes | Promoted in its own group |

## How the draft's shape maps to the library

| Draft | Knowledge | Note |
| --- | --- | --- |
| `sources` | `sources[]` | Each gains `shows`: the words read on the page |
| `brands` | `brands[]` | `ledgerIds` kept as `ledger`. Mixi and Skinbetter are in as drafts |
| `products` | `products[]` and `offers[]` | A product exists once and has no price. Each price observation is an offer, with one of seven kinds. A product that is a ledger record points at it |
| `links` | `links[]` | Many to many, by brand or by product. `notRequired` is true of every link, so it is the rule, not a field |
| `dependencies` | `relations[]` and `uses[]` | What fits a model, what a package includes, what is a pack of what, and what any system of that kind uses up. No dollar figure is accepted in a use |
| `legacyLinks` | No change | The needs in the guide already point at these ledger categories |
| `marketObservations` | `menuPrices[]` | Each has a `basis` so kinds of visit are never mixed |
| `marketPolicy`, `promotionRules` | The validator in `scripts/library.mjs` and `tests/candle-01-relational.test.mjs` | See [knowledge-library.md](knowledge-library.md) |

## Not promoted, and what would change that

- **Mixi, Skinbetter Science:** the draft has nothing new for them. They stay in the ledger only.
- **Skin Script:** promoted as a brand with a cautious account line. Its "no minimum order" claim in the ledger was not re-read today.
- **LightStim (MMV-021, MMV-022):** the ledger already records that their prices were not found on the page. They are part of the stale-price work in [engine-consolidation.md](engine-consolidation.md).
- **Single products and their prices:** wanted once a brand's professional price list can be read. Today every one is retail, unclear or behind a sign-in.
- **A cost per treatment:** needs verified yield and her real price. Not attempted.

## Second pass: the expansion draft

**Draft:** `design/research/candle-01-relational-expansion.json` (commit `302f611`): 10 more brands, 30 more products, 27 more menu prices. Same method, same day. Where a page was read by me and by the draft and they differ, the page wins.

### Result

- 32 pages for brands and products: 21 show what was recorded, 10 do not, and 1 had nothing recorded to compare.
- 27 menu prices: 25 show the amount beside the service (3 of them with a different or unstated length of visit), 1 shows a different amount, and 1 page did not load.
- Promoted: 10 brands, 16 products with their offers, 7 relations, 25 menu prices, 3 ledger records (MMV-079 to MMV-081). Held: 15 products, 1 menu price. Left as draft: 1 menu price.
- After promotion, every quote in the library was re-read on its page.

### Brands and products

| What | On the page | Decision |
| --- | --- | --- |
| Skin Script sign-up | "No minimum order requirements". Prices after log-in | Promoted. The brand's account line now says so |
| Skin Script Discovery Kit | "a total of 39 samples", "limited to 1 per account" | Promoted as a sample, pack of 39 |
| Skin Script Fundamentals, Power Pack | "It allows for 64 facials", "enough supplies for 96 facials" | Promoted as bundles with a vendor-stated yield. No price, so no cost per facial |
| Skin Script serum and moisturizer | Named in the catalog. "Please login to view price" | Promoted as single products, account-only |
| Circadia Dream at $538 | **No price in the text of either page given** | Held. The bundle stays, without a number |
| Circadia C2O2 as an acne bundle | Yes: "C2O2 Acne Facial Protocol Complete Bundle" | Link changed from signature to acne. Its $725 was again not on the page |
| IMAGE backbar products (9), I MASK, post-treatment kit | **Every page redirects to sign-in** | All 11 held |
| GlyMed student kit and three seasonal kits | **The kit pages redirect to the product list.** Prices not on it | All 4 held |
| DermaplanePro kit | Contents, SKU 1110D, "Sold out" | Promoted as a kit, marked sold out |
| DermaplanePro #10R and #10D blades | Boxes of 25, 50, 100. "Fits #3 Metal Handle (sold separately)". A public price ($69.00, $86.00) beside the box-size choice | Promoted. The prices are not recorded: the page does not say which box they are for. The draft had them as account-only |
| SkinPen Precision kit, and case of 24 | FDA device records: catalog F5SP013, and F5SP014 "Case of 24 count of Single Treatment Kits" | Promoted. The case is a pack of the kit, not a second thing to buy |
| Candela Exceed and its cartridge | Power unit, "Sterile, individually packed for single-use", United States only, financing offered | Promoted. New ledger record MMV-079, by quote |
| Rejuvapen NXT and ISO Tips | Yes | Promoted. MMV-080, by quote |
| Dermalogica PRO Pen and 14-pin cartridge | Yes. "Connect with a business development manager" | Promoted. MMV-081, by quote |
| Glownar, Zemits, Hydrafacial, Glo2Facial, SkinAct, LightStim | Each brand page loads and names its systems | Promoted as brands over their existing ledger records. No record was duplicated |
| LightStim order form | "This page is for LightStim Pro and Partner accounts" | This is why MMV-021 and MMV-022 never showed a price. The engine marks them "price not seen" |

### Menu prices

| Observation | On the page | Decision |
| --- | --- | --- |
| MedBeautyLA acne facial, $335 | **"$355+"** | Held. A starting price is not comparable to a fixed one |
| Beauty Habit Deluxe Hydrafacial, 75 min | $225 beside **60 min** | Promoted at 60 minutes |
| Beauty Habit Platinum Hydrafacial, 90 min | $275 beside **75 min** | Promoted at 75 minutes |
| Skin Vida custom facial, 90 min | $95, with no length beside it | Promoted as "Length not stated" |
| Allura Hydrafacial MD | The page did not load | Left as draft. Not checked |
| The other 22 | Amount beside the service name | Promoted |

Each promoted price has a `basis` in plain words, so a 50-minute visit is never compared with a 60-minute one. Three lines from one practice count as one practice. With that, no new group reaches three practices: the widest is still the signature facial at 60 minutes, with five.

### Identities reconciled

- The ledger records ChatGPT listed (MMV-001 to 015, 020 to 022, 026, 036, 040, 061, 062) are referenced from brands and products. None was re-entered.
- Glownar's two supply records (MMV-061, MMV-062) stay ledger records under the Glownar brand. They are not yet tied to a model with a `fits` relation, because no page we read says which machines they fit.
- SkinPen Precision (MMV-026) and Precision Elite (MMV-078) are two products with separate kits.
- The draft's `p:` ids became `prod:` ids. Each price observation became an `offer:`.

### Not done from the expansion

- **The visual asset manifest** (19 marks, 47 product thumbnails). The library carries the 12 marks the earlier harvest already held, all as `reference`, and maps every service and treatment to one of your eleven drawings. Vendor photo references were not brought in: the founder's decision is no manufacturer photos.
- **The audit index** (383 rows). The audit builds its own index from the library and the ledger, so it cannot drift from them. Your README's event contract is what its events follow.

## Third pass: the evidence file

**File:** `design/research/candle-01-evidence-pass3.json` (commit `c01c2ae`). It uses the agreed format: every source has `shows`. So it was checked with the runner as it stands: `node scripts/verify-research.mjs design/research/candle-01-evidence-pass3.json`.

- 17 pages: 13 show every quote recorded.
- Not found: the Circadia Luxe figures ($336.00, 28, $12.00) and the C2O2 $725.00, for the third time. Your file already holds them, and so does the library.
- Not found as written: "active aesthetic or cosmetology license on file" (Skin Script Discovery Kit) and two Face Reality lines. These read as paraphrases. A quote in `shows` has to be the page's own words, or the check cannot find it.
- "Login to View Pricing" is on the Circadia product pages. That is the best evidence yet that these are account-only.
- Nothing new to promote: its five products and two fits are already in the library from the second pass. Its account line for Skin Script and its Face Reality terms agree with what is published.
- Its 13 picture references are not brought in as publishable. See Pictures in [knowledge-library.md](knowledge-library.md).
- One identity question it raises is still open: the Celluma page names the "PRO Series 2". The ledger record MMV-020 says "PRO". Until someone confirms they are the same model, no exact-model picture should be tied to it.

## Fourth pass: research pass 3 and the two lean files

**Files:** `candle-01-research-pass-3.json` (`98593dd`), `candle-01-lean-options.json` (`a827f4a`), `candle-01-lean-opening-baskets.json` (`3372464`). All three have `shows`, so all three were checked with the runner as written.

| File | Listings | Every quote on the page |
| --- | --- | --- |
| Research pass 3 | 33 | 25 |
| Lean options | 13 | 6 |
| Lean opening baskets | 16 | 8 |

### Promoted: eleven menu prices from pass 3

Each amount was found beside its service name, with its length where the page gives one.

- Signature facial, 60 minutes: Indulgences Day Spa (Denver, $120), SoNu Beauty Bar (Seattle, $130), Skincense (Denver, $105), Lux Beauty (Bellevue, $150).
- Acne-focused facial, 60 minutes: Indulgences Day Spa ($165), Angel Aesthetics (Denver, $150).
- Hydrating facial, 60 minutes: Emerald Ivory Wellness Spa (Chicago, $105).
- Microneedling: Dewskin (Denver: face $350, face and neck $550), Luxe Looks Med Spa (Denver: face $200, face and neck $250).

Held: Sway Spa's winter hydration facial and Lets Face It's $400. Neither was on its page.

**This is the first time the bar is reached.** A 60-minute signature facial now has nine practices in five states, so the engine offers a suggested starting price of $120: the middle practice of nine. It is offered, never applied. Nothing else has a suggestion.

### Celluma, settled

The maker's product page says "The PRO Series 2". Its manuals page lists a Series 2 manual and a Series 1 manual, both naming the PRO. Its Series 2 power supply page says "(SERIES 2 Only)" and that it will not work with Series 1 panels sold before September 5, 2024.

- MMV-020 is now "PRO Series 2". No second record was made.
- Its note tells a founder who owns an older PRO not to assume parts fit both.
- The Series 2 replacement power supply ($49.95, listed) is recorded as a part that fits this model.

### Checked and not promoted

- **Pass 3 products** (Zemits accessories, Glownar parts, Celluma accessories): most pages show their quotes. They are accessories for machines no founder has chosen yet, and the file's own notes warn about variant identity ("Do not link MMV-001 to SKU 8005"). They wait for the hydro and LED choices to be used by a screen.
- **Lean options and lean baskets.** About half the quotes are on the page. Not promoted, for two reasons.
  1. Several prices are recorded beside "Log In for Pricing" (Universal Companies: $67.04, $9.95, $26.95, $37.50). The live public page shows the log-in prompt and no price. This is the Circadia pattern again: a number that a search index holds and the page does not show. Those stay unknown.
  2. The files propose lean, balanced and expanded approaches and example baskets. That is a product decision about how the app advises on spending, and it reaches past Candle 01. It needs the founder first.
- **What does hold from the lean files** and can be used as soon as there is a place for it: Circadia's "No minimum order requirements", Skin Script's no-minimum statement (already published from its sign-up page), and the Earthlite and Aesthetic Back Bar pages that loaded.

### A note on quotes

Eight of the misses across the three files are joined or reworded text: "Price: $150 Duration: 60 min", "$3,950.00 $4,590.00", "Celluma FACE$755". The fact was often right (Lux Beauty is $150 for 60 minutes) and the quote was not what the page says. One short verbatim phrase per fact works better than a combined one.

## Fifth pass: the lean verification file

`design/research/candle-01-lean-verification.json` at `d8dc7f8`, 30 pages, opened in a real browser on November 30, 2026 with the runner as written. **19 show every quote as recorded. 11 do not.**

### Promoted: two account terms (library `2026-11-30.library.5`)

| Brand | What their page says | Page |
| --- | --- | --- |
| Circadia | "No mandatory opening order packages", "No minimum order requirements." | circadia.com/pages/love-letter |
| GlyMed Plus | "professional pricing, no minimum order" | glymedplus.com/become-pro |

Both are brands already in the library. Only the sentence about how ordering works changed. No price was added.

### On the page, and waiting for a decision

| What | Why it waits |
| --- | --- |
| SkinAct basic facial chair, $199 regular, SKU 161341, fixed height | Every quote is on the page. As a ledger record it would become the lowest-priced treatment bed in Room for every customer, and that screen would then say "from $199" for a fixed-height chair. That is the founder's call |
| iD Skin, Christina, Simple Body: no minimum order | The words are on each page. They are new brands for the Explore rail. ChatGPT marked them "candidate only", so say which ones belong there |
| Aesthetic Back Bar kits: names, SKUs, contents | On the page. Prices stay held, as you said. A new brand for the rail, as above |
| Spa Elegance supply kit, $65.75 listed | On the page. No screen shows general supplies yet |
| Universal Companies packs | "LOG IN FOR PRICING" is on each page. Kept as account-only |

### Not on the page

| Recorded | What the page showed |
| --- | --- |
| Celluma FACE "$795.00 USD" | **Corrected, see below.** The price is on the page as "Was $795". Only the quoted words "$795.00 USD" are not |
| Celluma LITE "$1,195.00 USD" | **Corrected, see below.** The price is on the page as "Was $1,195" |
| Skin Script "We do not have any order requirements." | The question is there. The answer is not in the page's text |
| Earthlite table list, "Regular Price $449.00" and "$699.00" | The product names, with no prices in the text |
| Aesthetic Back Bar "There's no minimum on back bar products." | Not found |
| Nutrivamos "$152.00 $190.00", Universal "temporarily out of stock", Spa's Best "Item #: AS101" | Not found |

Right fact, different words (not promoted either, for the reasons above): Earthlite tilt table shows "$594.15" and "$699.00" apart; Christina says "No minimum order."; Dermatude lists "Backbar Starter $500, 7 salon-size products".

**Correction, the same day.** This pass first said the two Celluma prices were not on their pages. That was wrong, and it was my mistake. The runner looked for the quoted words "$795.00 USD" and "$1,195.00 USD", found neither, and I reported the other dollar figures on the page (prices of other panels) without reading the top of the saved text. Both pages show "On Sale $755, Was $795" and "On Sale $1,075, Was $1,195". ChatGPT's prices were right. What follows from it is in [knowledge-release-6.md](knowledge-release-6.md).

## What the first audit found

`knowledge/research/audits/2026-11-baseline.json`, run on library release 4: 139 pages, 245 records. 178 unchanged, none changed, 19 moved, 2 blocked, 46 with nothing recorded to compare. Every published menu price, including the eleven added from pass 3, was found on its page.

Four published records need a person. All four are ledger records whose pages have moved:

- MMV-029: the Cosmo treatment table has a new address on spaandequipment.com.
- MMV-054 and MMV-055: GlossGenius pricing moved to glossgenius.com/pricing.
- MMV-059: Cloudflare Registrar moved to cloudflare.com/domains.

Each needs its new page read before the source is changed. The audit did not change them.

The other moved and blocked pages belong to held or draft records (IMAGE, GlyMed, one menu price), which is why they are held.

An earlier run the same day reported the two FDA device pages for the SkinPen Precision kit as blocked: they timed out. They loaded and showed their quotes in the runs before and after. That is the "one failed request is not proof" rule at work.

## Decided by the founder

On November 30, 2026 the founder said yes to all three, "for now".

1. **Real practices' prices inside the app.** They are public and each links to its own page. The engine gives the city and the link, not the business name. Say if you would rather not show them at all.
2. **Her prices and the Money milestone.** Her prices are saved in her vision. Money does not read them yet, because that milestone is frozen.
3. **When a starting price may be suggested.** Proposed: 8 public menus of the same kind of visit, from at least 3 states. Nothing reaches that today, so no price is suggested anywhere.
4. **Saved plan shape.** Four additions, all optional and all inside the guide progress: `menu[service].brands`, `menu[service].offers`, `menu[service].brandOther` and `prices`. Older plans read unchanged. Nothing is deployed, so no saved plan holds them yet.
