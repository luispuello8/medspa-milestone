# Links between guides

Build 207. The compiler builds a link index every time it runs (`linkIndex` in `server/guides-core.mjs`).

## What it records

- **Links out**: every `[words](guide:slug)` in a guide's body.
- **Links in**: which guides link to this one.
- **Orphans**: guides no other guide links to. A warning once there is more than one guide.
- **Related guides**: ranked by shared topic (3), shared brand (3 each), shared service (2 each), same app milestone (2), shared tag (1 each) and the next step of the journey (dream, compare, decide, open, grow: 1). Guides named in the record's `related` come first.
- **Suggestions**: older guides that should link to a new one and do not yet, with the reason ("both cover Circadia; same app milestone"). They show on `/guides/editorial` under each guide.

## What the page does with it

The "Your next decision" section shows up to three related guides that are live at that moment. A guide that is not live yet is never linked. A link in the body to a guide that will not be live by this guide's publish time is an error, so a live page never links to a 404.

## Rules for writers

- Link where it helps her next decision, with words that say what she will find: "what a backbar costs to open", not "click here".
- One link to the same guide per article is enough.
- Every link is a plain `<a href>` the crawler can follow. No links that only work with JavaScript.
- When a new guide publishes, check its suggestions and add a sentence with a link in the older guides that fit. That is a content change: set their `updated` date.
- Hubs (topics) group guides on `/guides`. There are no tag pages.

## Outside links

Sources are listed with their publisher and the date checked. Body links to outside pages open in a new tab with `rel="noopener"`. A paid or affiliate link must carry `rel: "sponsored"` on its source record. Trusted sources are normal links; we do not add `nofollow` to everything. `npm run guides:sources` asks each source page whether it still answers; a refusal or a timeout is a reason to check by hand, never proof a fact is wrong.

## Every guide, from Build 291

- One `:::app` card in the middle, with a real app picture and a button to the matching section of /start.
- Two or more links to other guides, inside sentences. A guide that opens later is fine: the link turns on by itself.
- Two or more outside links, by name, to sources she can open.
- When a new guide is added, give at least one older guide a link to it.
