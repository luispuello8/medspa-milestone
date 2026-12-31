# Publishing a guide: the workflow

Written for the assistant who writes the guides (ChatGPT) and for Lu, who approves them. Claude owns the system and the design; this page is how to use it. Built in Build 207.

What a guide has to be (the rules, the film, the reading experience) is in [blog-standard.md](blog-standard.md), the master standard Luis adopted on 2026-12-30.

## Who does what

| Step | Who | What |
| --- | --- | --- |
| 1. Research the search intent and competing articles | ChatGPT | Find the question she is really asking and what the top results miss. |
| 2. Verify sources | ChatGPT | Read each source page. Record the exact claim it supports and the date you checked it. |
| 3. Write the founder-voice draft | ChatGPT | Luis's voice: practical, warm, money-aware. No em dashes. No invented experience or vendor facts. |
| 4. Choose the app demo | ChatGPT | One of the demos in the list below. Ask Claude for a new one; do not write your own calculator. |
| 5. Add images | ChatGPT or Lu | Put the original in `content/media/originals/`, add its record to `content/media/manifest.json`. |
| 6. Commit | ChatGPT | One file: `content/guides/<slug>.md`, status `review`. A branch and a pull request into `test`. |
| 7. Compile, check, design, deploy to test | Claude | `npm run guides:media`, `guides:compile`, the browser check, then test. |
| 8. Read, try the demo, approve | Lu | On test: `/guides/<slug>?preview=1` and `/guides/editorial`. |
| 9. Schedule | Claude | Status `approved`, the approval recorded, `publishAt` set to 9:00 PM ET. |
| 10. Go live | automatic | The Worker shows a guide only after its `publishAt` time. No deploy is needed at 9:00 PM. |

Automatic publishing never skips step 8: a guide without `approval` cannot go live, whatever its date.

## The daily 9:00 PM rhythm

Approved guides are deployed ahead of time, each with its own `publishAt`, for example `2026-12-15T21:00:00-05:00`. At that minute the Worker starts serving it, adds it to `/guides`, the sitemap and the `/start` strip. One deploy a week can carry the whole week. Use `-05:00` in winter and `-04:00` from March 8 to November 1 (Eastern daylight time).

Do not publish thin or repeated guides to fill a day. A skipped day is fine.

## The file

`content/guides/<slug>.md` starts with the publishing record in JSON, between `---json` and `---`, then the body.

```
---json
{
  "id": "MSM-002",
  "number": 2,
  "slug": "circadia-vs-face-reality",
  "status": "review",
  "owner": "ChatGPT",
  "headline": "Circadia vs. Face Reality: Which Backbar Fits Your Opening Budget?",
  "seoTitle": "Circadia vs. Face Reality for a New Esthetician",
  "description": "70 to 160 characters. What she gets from the page.",
  "dek": "One or two sentences under the headline.",
  "kicker": "Your skincare line",
  "socialTitle": "Optional. The line on the share card.",
  "category": "professional-skincare",
  "tags": ["backbar", "opening costs"],
  "brands": ["Circadia", "Face Reality"],
  "services": ["facials", "acne"],
  "milestone": "skincare",
  "journey": "compare",
  "searchIntent": "Who is searching and what she needs to decide.",
  "keywords": { "primary": "", "secondary": [], "longTail": [], "validated": false },
  "author": "luis-puello",
  "reviewer": null,
  "publishAt": "2026-12-15T21:00:00-05:00",
  "updated": null,
  "sourcesChecked": "2026-12-11",
  "approval": null,
  "heroImage": null,
  "socialImage": null,
  "cardImage": null,
  "demo": "suite-compare",
  "cta": { "src": "guide-circadia-face-reality", "line": "One decision down. What about the rest?" },
  "related": [],
  "previousSlugs": [],
  "sources": [
    {
      "id": "face-reality-training",
      "url": "https://...",
      "title": "Page title as the site shows it",
      "publisher": "Face Reality Skincare",
      "type": "vendor",
      "claim": "The exact claim this page supports.",
      "verified": "2026-12-11",
      "status": "verified"
    }
  ]
}
---
```

Field notes:

- `slug`: lowercase words and hyphens. It becomes `/guides/<slug>` forever. To change it later, add the old one to `previousSlugs` and the Worker sends a permanent redirect.
- `status`: `draft` or `review` from ChatGPT. Only Claude sets `approved`, after Lu says yes, together with `approval: { "by": "Luis Puello", "date": "2026-12-12" }`.
- `category`: one of the hubs in `content/guides/topics.json`.
- `keywords` are for planning. They never become a meta keywords tag. Set `validated` to true only with real search data.
- `updated`: only for a real change to the content. Never to look fresh.
- `cta.src`: `guide-` plus a short name, unique per guide. It follows her to the purchase.
- `sources[].type`: government, vendor, professional, research, news or other. `status`: verified, needs-review or unverified, with a `note` saying what is left to check. `rel: "sponsored"` for any paid or affiliate link. `listOnly: true` for further reading that the body does not cite.

## The body

Plain text with a few marks. The page design comes from the template; never add HTML or styles.

| Write | You get |
| --- | --- |
| `## Heading` | a section, listed in "In this guide" |
| `### 1. Question?` | a numbered question with the large gold numeral |
| `### Heading` | a smaller heading |
| `**bold**`, `*italic*` | bold, italic |
| `[words](https://...)` | an outside link, opens in a new tab |
| `[words](guide:other-slug)` | a link to another guide (it must be live by this guide's date) |
| `[words](/start)` or `[words](#section-id)` | a link on our site or on the page |
| `[^source-id]` | a numbered citation linking to the source list |
| `- item` / `1. item` / `- [ ] item` | lists and checklists |
| `> sentence` | a pull quote in plum italics |
| a table with `|` | a clean table |

Blocks open with `:::name` and close with `:::` on its own line:

- `:::answer` the short answer at the top. Every guide starts with one. Never hide the answer behind the purchase or an email.
- `:::ember` Ember's take: one or two sentences, a moment of clarity.
- `:::numbers` big figures. One line each: `label | value | small line`, add `| key` to the line to stress, and `note | text` for the small print.
- `:::compare Title` a table whose last row is the total, then optional small print under it.
- `:::checklist Title` the shareable checklist card, with `- [ ] item` lines. It prints on its own.
- `:::figure image-id` an image from the manifest; the lines inside are its caption.
- `:::note` small print in a soft box.
- `:::video film-id` one short film from `content/media/videos.json`, then `:::` on the next line. Nothing goes inside. A film that is not approved shows on test only.
- `:::next Title` the next-step list (Build 359). One row for each place she may be: `what she says | guide:slug | where it takes her`. One tap opens that guide.
- `:::demo <id>` an app demo (below). Its lines set the starting numbers.

## The demos

| id | What she does | Starting numbers |
| --- | --- | --- |
| `suite-tour` | Answers the app's own tour questions for a suite (wording from the engine) | none |
| `suite-compare` | Puts in rent, deposit and setup for two suites and compares the cash over 1, 6, 12 or 24 months | `A \| rent \| deposit \| setup`, `B \| ...`, `months \| 6` |
| `app-steps` | Taps through real pictures of the app, one step at a time (Build 287) | first line `title \| sub-line \| note`, then one line for each step: `picture id \| title \| what happens \| left,top,width,height` (the spot to tap, in percent of the picture; the last step has none). The pictures live in the media manifest. |
| `facial-basket` | Prices the bottles for two facials as one order, counts a shared bottle once, and copies a price request for her rep (Build 287) | `facials \| first name \| second name`, `budget \| 400`, then `product \| price \| both`, `first` or `second`. Example prices only, never a brand's. |
| `rent-cover` | Counts the visits that cover the suite rent, then rent and other bills (Build 290) | `rent \| 300`, `unit \| week` or `month`, `price \| 95`, `product \| 12`, `bills \| 250` |
| `lease-exit` | Shows what leaving a lease early could cost, with a new renter and without one (Build 290) | `rent \| 1300`, `months \| 8`, `refill \| 2`, `fee \| 500`, `setup \| 600` |
| `left-over` | Shows what is left of her savings after the deposit and the first month of rent, then lets her take one more cost out of it (Build 359) | `savings \| 5000`, `deposit \| 1300`, `rent \| 1300` |
| `my-line` | A small exercise in words, no money (Build 361). Either a sentence she finishes, or one tap that gives her one step. Ends with what she has now | `title \| question \| sub-line`, then `field \| label \| example` with `line \| a sentence with {1}`, or `pick \| what she says \| what to do`, and `done \| what she has now` |
| `count-back` | Picks her opening day and gets the date for each step before it (Build 363) | `day \| 2027-04-03`, then `step \| days before \| what to do` |
| `ten-check` | Ten questions, yes or not yet. Each "not yet" shows one step (Build 363) | `ask \| question \| the step when it is not yet` |
| `month-bills` | One month in one room: all her bills, what is left, and what an empty calendar costs. She can save it (Build 364) | `rent`, `unit \| week` or `month`, `visits`, `price`, `product`, `insurance`, `software`, `other` |
| `machine-payback` | How many treatments and months until a machine earns back its price. She can save it (Build 364) | `cost \| 4000`, `extra \| 40`, `booked \| 5` |

A new demo, for example "click a vision, build a menu, see the money" for a skincare comparison, is built by Claude from the app's engine and added to this list. Ask for it in the draft's notes.

## Checks

`npm run guides:check` lists errors and warnings for every guide. Errors block an approved guide; warnings ask for a look. `/guides/editorial` on test shows the same checks as a page, one card per guide. The full list is in [seo-standard.md](seo-standard.md#the-publishing-gate).
