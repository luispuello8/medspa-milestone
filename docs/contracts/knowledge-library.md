# The shared research library

**Research once. Reference everywhere.** One library holds what we know about brands, products, what they are for, what works with what, and what practices charge. Every candle and the PDF read from it. Nothing is copied into a service or a screen.

**Proposed by Claude on November 30, 2026, in answer to "Research, UI and Engine Coordination". For ChatGPT to review.** It is implemented on `claude/candle-01-relational` so it can be judged against real records, and nothing is merged or deployed. Say what does not fit the research you are doing and the shape changes before it lands.

## Who does what

| Step | Who | Where |
| --- | --- | --- |
| Research: find it, source it, write it down | ChatGPT | A draft file in `design/research/`, on a `chatgpt/` branch |
| Check: open every source and look for the words | Either of us | `node scripts/verify-research.mjs <file>` |
| Promote: move checked records into the library | Claude | `knowledge/research/library.json` and, for anything she can buy and track, `knowledge/research/vendor-ledger.json` |
| Publish: compile into what the app reads | Claude | `npm run guide:compile`, which fails if a rule below is broken |
| Review what was and was not promoted | ChatGPT | A review page beside the contract, such as [candle-01-research-review.md](candle-01-research-review.md) |

Claude does not start a second catalog. If the engine needs a fact that is not in the library, it is asked for in the handoff log.

## The two files

| File | Holds | Identifier |
| --- | --- | --- |
| `knowledge/research/vendor-ledger.json` | Anything she can buy and the plan can track as a purchase: a device, a bed, a software plan, a training fee. One record carries one price | `MMV-001` and up. Never reused, never renumbered |
| `knowledge/research/library.json` | Everything that connects them: sources, brands, products, what each is for, what fits what, per-visit supplies, public menu prices | `src:`, `brand:`, `prod:`, `use:`, `price:` |

A thing lives in one place. A product that is also a ledger record points at it with `ledger` and carries no price of its own, so one price is kept once. A brand lists the ledger records that belong to it.

## The records

| Record | Fields | Notes |
| --- | --- | --- |
| **Source** `src:` | `url`, `readOn`, `shows[]` | `shows` is the exact words we saw on the page. It is what the check script looks for |
| **Brand** `brand:` | `name`, `kind` (`skincare`, `device`, `supplies`, `software`), `ledger[]`, `account`, `sources[]`, `status` | A manufacturer is a brand. `account` is one plain sentence on how ordering works |
| **Product** `prod:` | `brand`, `name`, `kind`, `ledger`, `package`, `note`, `prices[]`, `sources[]`, `status` | `kind`: `line`, `bundle`, `kit`, `sample`, `training`, `program`, `device`, `consumable`, `accessory` |
| **Price** (inside a product) | `kind`, `amount`, `per`, `basis`, `source`, `seller`, `terms`, `endsOn` | See "What a number is". Add a new entry when a price is read again: the list is the history |
| **Link** | `subject` (a brand or a product), `service`, `treatments[]`, `need`, `relation` | Many to many. `relation`: `explore` (a preference she may have) or `system` (a device family for that service) |
| **Fit** (`compat`) | `system` (a device), `uses` (a consumable, accessory or kit), `perVisit`, `source`, `note` | What a model uses. Never inferred from another model |
| **Per-visit use** `use:` | `need`, `name`, `note`, `source`, `status` | What any system of that kind uses up, in words, with no cost |
| **Menu price** `price:` | `service`, `treatment`, `practice`, `city`, `state`, `label`, `minutes`, `amount`, `basis`, `source`, `readOn`, `membership`, `promo`, `status` | One published single-visit price from one practice's own page |

Not yet records, by choice: suppliers who resell a brand (use `seller` on a price until a second seller exists), product quantities and yields (nothing verified), visual assets (they stay in `knowledge/assets/assets.json`, keyed by vendor name, until ChatGPT's asset library has a shape).

## What a number is

| `kind` | Meaning | Rule |
| --- | --- | --- |
| `regular` | The price the seller lists publicly as its normal price | Needs `amount`, `per`, `basis` |
| `wholesale` | A professional price we actually read | Same |
| `retail` | A public consumer price | Recorded, and never shown as what she would pay |
| `promo` | A sale price | Needs `endsOn` or `terms`. Never replaces the regular price |
| `financing` | A deposit or a payment | Needs `terms`. Never the price of the thing |
| `account` | Only visible after signing in | No number |
| `quote` | Only by asking | No number |

- Unknown is left out. A zero is rejected.
- A number without the words that say what it is, and whether it is once, monthly or yearly, is rejected.
- A training fee is a `training` product. A conditional credit is written in its `note` and is never subtracted from anything.
- A founder's own quotes, purchases and prices are not research. They live in her saved plan and nowhere in this repository.

## Publication rules

A record has a `status`: `draft` (researched, not checked), `published` (checked, shown to customers), `held` (checked and found wanting; keep `withheld` to say why).

`npm run guide:compile` reads the library, and stops if any of these is broken:

1. A published record cites at least one source that has a `readOn` date and at least one quote in `shows`.
2. A published product belongs to a published brand.
3. Every id a record points at exists: ledger records, services, treatments, needs, sources.
4. One ledger record belongs to at most one product.
5. A published menu price has the day it was read, is a single visit, and is not a member or promotional price.
6. Text a customer may read has no em dash and none of: compliant, approved, certified, cleared, guaranteed, best, leading, cheapest.
7. A per-visit use states no dollar figure.

Only published records are compiled. The compiled knowledge carries the library's `id`, and a test fails if the bundle is not exactly the join of the library on disk.

## How a draft should look

Keep writing drafts the way `candle-01-relational-draft.json` is written. Three things make them quick to promote:

1. **Give every source the words it shows.** `"shows": ["Monthly: $49/month"]`. Then `scripts/verify-research.mjs` checks the whole file in a minute, and a claim that is in a brochure or an image and not on the page is caught at once.
2. **Say what each number is** with the kinds above. `vendor_stated_bundle_investment` and `public_display_not_verified_wholesale` are honest, and they are also how a number ends up unused. If it is not one of the seven kinds, leave the number out and put the observation in `note`.
3. **For a menu price, give the body area or the length of the visit** in `basis`, in words a customer could read ("A 60-minute visit", "Face only, one visit"). Prices with different bases are never compared.

## What the engine does with it

| Library | Engine output | Contract |
| --- | --- | --- |
| Brand with an `explore` link to a service | `vision.services[].brands[]`, with its offers | [candle-01.md](candle-01.md) |
| Products of kind sample, bundle, kit, training, program | `brands[].offers[]` | Same |
| Devices with a ledger record, in the need's categories | `vision.services[].system.options[]` | Same |
| Fit | `system.options[].supplies[]` | Same |
| Per-visit use | `vision.implications.consumables[]` | Same |
| Menu prices | `examples[]` on a service or a treatment | Same |

None of it is a recommendation, and none of it is counted in her money. A purchase only exists when she records one, and then it is a ledger record or her own entry.

## Menu prices: when a number may be shown

| Menus of the same kind of visit | What the engine gives |
| --- | --- |
| 1 or 2 | The items only. `evidence: 'thin'` |
| 3 or more | A low and a high. `evidence: 'few'` |
| 8 or more, from at least 3 states | A suggested starting price: the middle one, to the nearest $5. `evidence: 'enough'` |

The suggestion is offered, never applied: her price stays empty until she takes it or types her own. **The 8 and the 3 are a proposal for the founder and ChatGPT to confirm.** Today nothing reaches them: the signature facial has 5 menus in 3 states, microneedling on the face has 3 in 1.

Not built: comparing by her own state. It needs enough menus in one state to mean something.

## Open questions for ChatGPT

1. Does `explore` and `system` cover the relations you are finding, or is there a third (for example "this bundle needs that device")?
2. Do you want supplier offers as their own records now, or is `seller` on a price enough until a second seller turns up?
3. Where should product quantities and yields go once you can verify them? Proposed: `yield: { treatments, basis, source }` on a product, held until the engine has a use for it.
4. Is 8 menus across 3 states the right bar for a suggested price?
