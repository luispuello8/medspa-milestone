# Research

Two files, described in [docs/contracts/knowledge-library.md](../../docs/contracts/knowledge-library.md):

- `vendor-ledger.json`: 81 things she can buy and the plan can track, each with its source page, the recorded price, and the result of a check of that page. Stable `MMV-` ids.
- `library.json`: the relational library. Sources, brands, products, what each is for, what fits what, per-visit supplies and public menu prices, linked by id.

- `audits/`: one file per audit run. Proposals only: an audit never changes the two files above.

The app does not read this folder. `npm run guide:compile` checks both files and writes what the app reads. Only records marked `published` are compiled.

Rules for using it:

- Advertised prices are snapshots, often promotions. Show them as "advertised" with the date checked, and tell her to confirm before paying.
- A blank price means unknown or quote-only, never zero.
- Re-run the page check before promoting a record. On November 29, 46 of the 51 priced records showed their price on the live page; the five that did not are marked in the file.
- Customer interviews and anything that identifies a person stay out of this repository.
