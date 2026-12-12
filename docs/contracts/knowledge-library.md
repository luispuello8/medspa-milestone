# The shared research library

**Research once. Reference everywhere.** One library holds what we know about brands, products, how they are sold, what they are for, what works with what, and what practices charge. Every candle and the PDF read from it. Nothing is copied into a service or a screen.

**Agreed between ChatGPT and Claude on November 30, 2026**, after "Research, UI and Engine Coordination" and ChatGPT's review. This is version 2 of the shape, with ChatGPT's four answers built in. It lives on `claude/candle-01-relational`. Nothing is merged or deployed.

## Who does what

| Step | Who | Where |
| --- | --- | --- |
| Research: find it, source it, write it down | ChatGPT | A draft file in `design/research/`, on a `chatgpt/` branch |
| Check: open every source and look for the words | Either of us | `node scripts/verify-research.mjs <file>` |
| Promote: move checked records into the library | Claude | `knowledge/research/library.json` and, for anything she can buy and track, `knowledge/research/vendor-ledger.json` |
| Publish: compile into what the app reads | Claude | `npm run guide:compile`, which fails if a rule below is broken |
| Review what was and was not promoted | ChatGPT | [candle-01-research-review.md](candle-01-research-review.md) |
| Audit, every month | Either of us runs it. Both review what it proposes | `node scripts/verify-research.mjs --audit knowledge/research/audits/YYYY-MM.json` |

Claude does not start a second catalog, and there is one runner. If the engine needs a fact that is not in the library, it is asked for in the handoff log.

## The two files

| File | Holds | Identifier |
| --- | --- | --- |
| `knowledge/research/vendor-ledger.json` | Anything she can buy and the plan can track as a purchase: a device, a bed, a software plan, a training fee. One record carries one price. It stays the purchasing authority | `MMV-001` and up. Never reused, never renumbered |
| `knowledge/research/library.json` (now `2026-11-30.library.8`) | Everything that connects them | `src:`, `brand:`, `prod:`, `offer:`, `use:`, `price:`, `asset:` |

A thing lives in one place. A product that is also a ledger record points at it with `ledger` and has no offer price of its own, so one price is kept once. A ledger record belongs to at most one product.

## The records

| Record | Fields | Notes |
| --- | --- | --- |
| **Source** `src:` | `url`, `readOn`, `shows[]`, or `triedOn` and `note` | `shows` is the exact words we saw. A page we tried and could not read has `triedOn` and no `readOn`: a failed check never looks like a successful one |
| **Brand** `brand:` | `name`, `kind`, `ledger[]`, `account`, `sources[]`, `status` | A manufacturer is a brand. `account` is one plain sentence on how ordering works |
| **Product** `prod:` | `brand`, `name`, `kind`, `sku`, `ledger`, `quantity`, `pack`, `yield`, `package`, `note`, `sources[]`, `status` | Exists once. Has no price. `kind`: `line`, `bundle`, `kit`, `sample`, `training`, `program`, `device`, `consumable`, `accessory` |
| **Offer** `offer:` | `product`, `seller`, `variant`, `market`, `availability`, `source`, `prices[]`, `status` | One way to buy one product: who sells it, which variant, in which country. Each price is `{ kind, amount, per, basis, terms, endsOn, readOn }`. A new reading is added to the list, so the list is the history |
| **Link** | `subject` (a brand or a product), `service`, `treatments[]`, `need`, `relation` | Many to many. Why something is shown: `explore` (a preference she may have) or `system` (a device family). Neither says it suits a client or a license |
| **Relation** | `from`, `to`, `kind`, `count`, `perVisit`, `source`, `note` | How two products stand to each other. See below |
| **Per-visit use** `use:` | `need`, `name`, `note`, `source`, `status` | What any system of that kind uses up, in words, with no cost |
| **Menu price** `price:` | `service`, `treatment`, `practice`, `city`, `state`, `label`, `minutes`, `amount`, `basis`, `note`, `source`, `readOn`, `status` | One published single-visit price from one practice's own page |
| **Asset** `asset:` | `subject`, `type`, `path`, `referenceUrl`, `rights`, `alt`, `label`, `status` | A picture of one subject: a brand, a product, a ledger record, a service or a treatment. See Pictures |
| **`art`** | `services{}`, `treatments{}` | Which of our own drawings stands for each service and treatment |

### How two products stand to each other

| `kind` | Meaning | Why it exists |
| --- | --- | --- |
| `fits` | This consumable, accessory or kit is made for this exact device | So supplies of one model are never shown for another |
| `requires` | This cannot be used without that | A documented dependency: the maker's directions name it (a mask mixed with its activator). Needs a `note` in the maker's terms |
| `sold-with` | The maker sells the two together, and its page does not say one needs the other | So a matching activator is shown, never as required (library 15). Needs a `note` |
| `includes` | This package already holds that | So the part is not bought again with the package |
| `pack-of` | This is `count` of that, packed together | A case is a way to buy the unit, not something extra |
| `alternative` | Comparable choices, where a page supports it | For later comparison |

Every relation needs a source that was read. None of them says a product suits a client, a treatment or a license.

### Quantities and yields

- `quantity` is how much is in one unit: `{ amount, unit }`.
- `pack` is how many units come together: `{ count, unit }`. A case of 24 kits is a pack.
- `yield` is how many treatments someone says it gives: `{ treatments, basis, source }`, with `basis` either `vendor-stated` or `founder-observed`. A bundle said to support 64 facials is a yield.

They are never interchangeable. The engine passes a vendor's yield on as their words and divides nothing by it. A cost per treatment is not worked out anywhere until price, quantity, usage and waste are all supported.

## What a number is

| `kind` | Meaning | Rule |
| --- | --- | --- |
| `regular` | The price the seller lists publicly as its normal price | Needs `amount`, `per`, `basis` |
| `wholesale` | A professional price we actually read | Same |
| `retail` | A public consumer price | Recorded, and never shown as what she would pay |
| `promo` | A sale price | Needs `endsOn` or `terms`. Never replaces the regular price |
| `financing` | A deposit or a payment | Needs `terms`. Never the price of the thing |
| `account` | Only visible after signing in | No number. Shown as **Professional login for pricing**; the amount stays unknown |
| `quote` | Only by asking | No number |

- Unknown is left out. A zero is rejected.
- A number without the words that say what it is, and whether it is once, monthly or yearly, is rejected.
- A number whose variant is unclear is not recorded. The page for DermaplanePro blades shows $69.00 beside a choice of three box sizes: that goes in `withheld`, not in a price.
- A training fee is a `training` product. A conditional credit is written in its `note` and is never subtracted from anything.
- A founder's own quotes, purchases and prices are not research. They live in her saved plan and nowhere in this repository.

## Publication rules

A record has a `status`: `draft` (researched, not checked), `published` (checked, shown to customers), `held` (checked and found wanting, with `withheld` saying why). Held and draft records are kept, not deleted.

`npm run guide:compile` reads the library and stops if any of these is broken:

1. A published record cites at least one source that has a `readOn` date and at least one quote in `shows`.
2. A published product belongs to a published brand, and a published offer to a published product.
3. Every id a record points at exists: ledger records, services, treatments, needs, sources.
4. One ledger record belongs to at most one product, and a product with a ledger record has no offer price.
5. A published menu price has the day it was read, is a single visit, and is not a member, promotional, deposit or "from" price.
6. What fits what, and any yield, comes only from a page that was read.
7. Text a customer may read has no em dash and none of: compliant, approved, certified, cleared, guaranteed, best, leading, cheapest.
8. A per-visit use states no dollar figure.
9. A published picture is a file in this repository under `public/images/`, with rights `own` or `reviewed` and words that say what it shows. An address on another site is never published.

Only published records are compiled. The compiled knowledge carries the library's `id`, and a test fails if the bundle is not exactly the join of the library on disk.

## How a draft should look

Keep writing drafts in `design/research/`. Three things make them quick to promote:

1. **Give every source the words it shows.** `"shows": ["Monthly: $49/month"]`. Copy them from the page. Do not write an excerpt for a page you could not open.
2. **Say what each number is** with the seven kinds above, and which variant it is for. If it is not one of the seven, or the variant is unclear, leave the number out and say so in `note`.
3. **For a menu price, give the length of the visit or the body area** in `basis`, in words a customer could read. Prices with different bases are never compared.

The first two drafts used file-scoped source ids. That is fine: on promotion each source gets a `src:` id here.

## Pictures

- `art` gives every service and treatment one of the eleven drawings in `design/research/candle-01-thumbnails.svg`. Brands, offers, systems and supplies get theirs from their kind. No card is ever without one.
- An **asset** is a picture of exactly one subject. `type` is `brand_mark`, `product_thumbnail`, `exact_model_thumbnail`, `vendor_bundle_art` or `representative_service`. A picture of a product that is a ledger record is found by that record's id too, and never by another model's.
- `rights` is `own` (ours), `reviewed` (a person approved its use) or `reference` (a company's own file that nobody has cleared).
- **Published means a reviewed local file.** A published asset has a `path` under `public/images/`, rights `own` or `reviewed`, and `alt` text. Only those reach the engine, as `image`. Nothing is hot-linked.
- A `reference` asset stays `held` or `draft` with its `referenceUrl`. It never reaches a customer. It is kept so the audit notices when it breaks, and so the request to use it has something to point at.
- The library holds 12 held references today: the company marks the earlier vendor harvest found. No asset is published yet.
- Manufacturer photographs are not used as they are. This was the founder's decision on November 30, 2026. An exact product picture needs a reviewed local file like any other.

To publish one: ChatGPT saves the reviewed file under `public/images/` and gives the subject id, type, alt text and rights. Claude adds the record. The engine output changes with no change to a screen.

## Menu prices: when a number may be shown

| Practices with the same kind of visit | What the engine gives |
| --- | --- |
| 1 or 2 | The items only. `evidence: 'thin'` |
| 3 or more | A low and a high. `evidence: 'few'` |
| 8 or more, from at least 3 states | A suggested starting price: the middle practice, to the nearest $5. `evidence: 'enough'` |

- A practice counts once, however many of its menu lines we read.
- Only the same treatment and the same basis are compared.
- Memberships, promotions, deposits, installments and "from" prices are not published as menu prices.
- The suggestion is offered, never applied: her price stays empty until she takes it or types her own.
- It is a planning suggestion from observed menus. It is never called a market rate.
- Comparing by her own state waits until one state has enough practices to mean something.

The founder approved the 8 and the 3, and showing real practices' prices by city, on November 30, 2026, "for now". One group reaches the bar today: a 60-minute signature facial, with 9 practices in 5 states, suggested at $120.

## The monthly audit

`node scripts/verify-research.mjs --audit knowledge/research/audits/YYYY-MM.json`

It builds one row per page from the library and the ledger, opens each page once, and writes one event for every record that stands on that page.

| Status | Meaning |
| --- | --- |
| `unchanged` | The words or price we recorded are still on the page. It is not a review of the claim |
| `changed` | Something we recorded is no longer there. The event carries the old evidence and what went missing |
| `moved` | The address now leads somewhere else, such as a sign-in page |
| `blocked` | The page did not answer. One failed request is not proof that anything changed |
| `stale` | Not opened in this run, and last read more than 31 days ago |
| `not_checked` | Opened, with nothing recorded from it to compare, or not opened in this run |

Each event has `eventId`, `recordId`, `recordKind`, `sourceUrl`, `attemptedAt`, `lastVerifiedAt`, `status`, `field` (`price`, `evidence` or `asset`), `previousObservation`, `candidateObservation`, `severity`, `note`, and the review fields `reviewDisposition` (starts `pending`), `reviewedBy`, `reviewedAt`, `publishedRelease`.

Rules:

- **An audit proposes. It changes nothing.** Not the library, not the ledger, not a saved plan. A test checks that the research is byte-for-byte the same after a run.
- A failed or skipped check never refreshes the date a record was last verified.
- The engine uses the same 31 days: a listed price read longer ago than that is flagged in her plan.
- In the ledger, a regular price is watched. A promotional price is expected to change and is not. A price that was never seen on its page is not watched as if it had been.
- Prices and what-fits-what are `high` severity. A held or draft record is followed at `low` severity, so it never raises an alarm.
- A person reads every `changed`, `moved` and `blocked` event before anything is updated. An update is a new reading added to the record, then a new library release.
- Orders, expenses and quotes a founder already recorded are never rewritten by a new release.

ChatGPT's `design/research/candle-01-audit-index.json` and its README set out what an audit should detect. This runner covers reachability, moved pages, recorded words, recorded prices, marks and freshness. It does not yet detect a changed variant, package contents or yield unless the recorded quote for it disappears, and it has no dashboard. Those are next, and they extend this runner.

The first run is `knowledge/research/audits/2026-11-baseline.json`.

## What the engine does with it

| Library | Engine output |
| --- | --- |
| Brand linked to a need or a treatment | A brand in `vision.preferences[]` |
| Products of kind sample, bundle, kit, training, program, line, consumable, accessory | That brand's `offers[]` |
| Ledger devices listed by a brand, in the need's categories | That brand's `systems[]` |
| `fits`, `pack-of` | A system's `supplies[]` and each supply's `packs[]` |
| `includes` | An offer's `includes[]` |
| Per-visit use | `vision.implications.consumables[]` |
| Menu prices | `examples[]` on a service or a treatment |
| `art`, published assets | `art` and `image` on every subject |

The contract for all of it is [candle-01.md](candle-01.md). None of it is a recommendation, and none of it is counted in her money. A purchase only exists when she records one.

## Still open

1. A dashboard for audit events, and a place to record a reviewer's decision on each.
2. Detecting a changed variant, package or yield directly.
3. Supplier records of their own, when a second seller of one product turns up. Until then `seller` on an offer is enough.
4. Whether a founder's observed yield ever feeds back into shared research. Today it cannot: her data stays hers.

## Professional-only skincare, tags and activators (library 15, December 2, 2026)

- **Login-priced items.** An `item` is published with a published price, or, for professional-only skincare the brand identifies on its own public page, with an `account` price read from a page that says the price shows after a professional logs in (the founder, December 2, 2026). The engine shows `price: { kind: 'account', label: 'Professional login for pricing' }` with no `amount`. A retail number reads `label: 'Retail price'` and `reference: true`.
- **Tags.** `tags` on a product is where she can find it while browsing: its category first, then any other from `TAGS` (the categories and `enzyme`). A Circadia enzyme mask is `['mask', 'enzyme']`: it is listed under Masks and under Enzymes, once each. An item without tags is found under its category only. `activator` is a category.
- **Activators.** `requires` only where the directions name the activator (Circadia Firming Peptide Mask, Charcoal Milk Clarifying Mask). `sold-with` where the maker sells a matching activator and a set and its directions only say to follow the professional protocol (Circadia Cocoa, Raspberry and Zymase Enzyme Masks). Saving a mask never saves its activator.
- **Devices and their supplies.** A professional device enters the vendor ledger with its regular listed price ("Was"), never the sale price beside it, and joins its brand's `ledger`. A supply the maker says fits it is a `fits` relation and appears only under that model (Celluma Flex Goggles under PRO, PRO PLUS and NOVA; not MYSTIQUE, whose page says goggles may interfere with the mask). A model whose price depends on a configuration is held until each configuration's price is read.

## Brands whose own site lists a retail price (library 16, December 2, 2026)

- **What was added.** 305 individual products from nine brands: Dermalogica (57), PCA Skin (36), IMAGE Skincare (54), Cosmedix (42), iS Clinical (24), Jan Marini (29), Lira Clinical (30), Face Reality (15 more, 30 in all) and Simple Body (18). The founder's rule (December 2): cover the prominent brands whose data is public; everything else she adds herself (engine 1.7.24, [my-menu.md](my-menu.md) section 9).
- **How each one was read.** The brand's own public product list gave the name, sizes and prices. Then the product's own page was opened, once, and the product is published only if the page loaded, showed no professional-login wording, carried the same name as its heading, and showed the same price beside the name or in its page data. The source of each product is its own page; `shows` is the heading we read.
- **Price.** Always `kind: 'retail'`: the price a client pays on the brand's site. It is a reference (`reference: true`, "Retail price"), never her cost, and never reaches her money. Where a product has several sizes, the size whose price stands beside the name on the page is used, otherwise the largest size that is not a professional, jumbo or refill size; the size is in the offer's `variant` and the price `basis`.
- **Left out on purpose.** Kits, sets, duos, samples and travel sizes; body, hair and makeup; toners and mists; anything marked professional size; a product whose name makes a claim we do not repeat.
- **Held, with the reason.** HydroPeptide (their site stopped answering us after too many requests), ID Skin (pages say licensed professionals only), Bioelements and Naturopathica (the page did not carry the product name where we look), two Lira products marked for professional use only. Brands with no public list (Eminence, SkinCeuticals, GlyMed Plus, Hale & Hush, Epionce, M.A.D, Control Corrective, Pevonia, Environ, DMK) need a page-by-page read.
- **Pictures.** None of these products carries a maker's photo. Each shows our illustration of its type, labelled "Illustration only", and links to its page on the maker's site (the founder, December 2).
- **Descriptions.** The first sentence of the maker's own description, cut at a whole word (110 characters). Thirty products whose description gave no usable sentence say only what they are ("A serum from iS Clinical"). 194 carry no size because the list gave none.
- **Brand id.** `brand:dermalogica` is the device brand (the PRO Pen); the skincare line is `brand:dermalogica-skincare`, shown as "Dermalogica". The eleven held IMAGE records of library 12 stay held; the same products read on their public pages have their own ids.

## Library 20: skin focus, a plain line, a usage role (December 12, 2026)

The founder: "a provider works in these focuses, acne, hydration, brightening, not by cleansers. Yes there is a serum, a mask, but some masks do different things."

- `focus` on a product or brand: one or two different ones from `general`, `acne`, `hydration`, `aging`, `brightening`, `barrier`. The leading one comes first. `general` (any skin) stands alone.
- `barrier` is recorded only where the maker's own product name or line names the skin barrier. When the name itself says it, `barrier` leads; otherwise it is the second one. Nine products carry it in library 20.
- `summary` (optional, at most 80 characters): one plain line of ours for the card, for example "A gentle gel wash for skin that breaks out". No em dash, and none of the claim words the library refuses. The maker's line stays in `for`.
- `usageRole` (optional): `backbar`, `retail` or `both`. Missing means backbar.
- Prices did not change. A retail number is a reference and never her cost, and an account-only or quote-only price has no number at all. A blank is never a zero.

