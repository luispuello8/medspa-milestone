# Vendor research

`vendor-ledger.json` holds 63 products and plans from the November 29, 2026 research pass, each with its source page, the recorded price, and the result of an automated check of that page on the same day.

This folder is research. The app does not read it. A fact reaches a customer only when it is written into `knowledge/guide/guide.json` with its source and date, and passes `npm run guide:check`.

Rules for using it:

- Advertised prices are snapshots, often promotions. Show them as "advertised" with the date checked, and tell her to confirm before paying.
- A blank price means unknown or quote-only, never zero.
- Re-run the page check before promoting a record. On November 29, 46 of the 51 priced records showed their price on the live page; the five that did not are marked in the file.
- Customer interviews and anything that identifies a person stay out of this repository.
