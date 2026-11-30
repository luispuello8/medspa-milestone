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
| `products` | `products[]` | A product that is a ledger record points at it and carries no price. `price.kind` becomes one of seven kinds |
| `links` | `links[]` | Many to many, by brand or by product. `notRequired` is true of every link, so it is the rule, not a field |
| `dependencies` | `compat[]` and `uses[]` | What a model uses, and what any system of that kind uses up. No dollar figure is accepted in a use |
| `legacyLinks` | No change | The needs in the guide already point at these ledger categories |
| `marketObservations` | `menuPrices[]` | Each has a `basis` so kinds of visit are never mixed |
| `marketPolicy`, `promotionRules` | The validator in `scripts/library.mjs` and `tests/candle-01-relational.test.mjs` | See [knowledge-library.md](knowledge-library.md) |

## Not promoted, and what would change that

- **Mixi, Skinbetter Science:** the draft has nothing new for them. They stay in the ledger only.
- **Skin Script:** promoted as a brand with a cautious account line. Its "no minimum order" claim in the ledger was not re-read today.
- **LightStim (MMV-021, MMV-022):** the ledger already records that their prices were not found on the page. They are part of the stale-price work in [engine-consolidation.md](engine-consolidation.md).
- **Single products and their prices:** wanted once a brand's professional price list can be read. Today every one is retail, unclear or behind a sign-in.
- **A cost per treatment:** needs verified yield and her real price. Not attempted.

## For the founder to decide

1. **Real practices' prices inside the app.** They are public and each links to its own page. The engine gives the city and the link, not the business name. Say if you would rather not show them at all.
2. **Her prices and the Money milestone.** Her prices are saved in her vision. Money does not read them yet, because that milestone is frozen.
3. **When a starting price may be suggested.** Proposed: 8 public menus of the same kind of visit, from at least 3 states. Nothing reaches that today, so no price is suggested anywhere.
4. **Saved plan shape.** Four additions, all optional and all inside the guide progress: `menu[service].brands`, `menu[service].offers`, `menu[service].brandOther` and `prices`. Older plans read unchanged. Nothing is deployed, so no saved plan holds them yet.
