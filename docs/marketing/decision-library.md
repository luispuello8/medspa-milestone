# The Decision Library

Free, sourced guides at `/guides`, each connected to a real piece of the app, ending at `/start`. Built once in Build 207 so every guide gets the same search setup, design, images, links, tracking and checks without anyone doing them by hand.

Start here: [blog-standard.md](blog-standard.md) (the master standard: what every guide has to be) and [publishing-workflow.md](publishing-workflow.md) (how a guide is written, approved and scheduled). Then [seo-standard.md](seo-standard.md), [media-pipeline.md](media-pipeline.md), [internal-linking.md](internal-linking.md) and [analytics.md](analytics.md).

## What existed before Build 207

- `/start`, the sales page, with its own search tags, Organization and Product structured data, and four working app demos inline.
- `robots.txt` (allows the site, blocks `/api/`) and a static `sitemap.xml` with `/` and `/start`.
- `keepOutOfSearch` in `server/plan-worker.mjs`: every host except medspamilestone.com answers `X-Robots-Tag: noindex, nofollow`; `public/_headers` does the same for files on test and app.
- `mm-analytics.js`: Umami counts with the `src` tag remembered for the visit and carried to checkout.
- The engine's suite questions (`engine/parts/room.js`) and the app's suite record.

## What Build 207 added

| Piece | File |
| --- | --- |
| Article records and bodies | `content/guides/<slug>.md`, `content/guides/topics.json`, `content/guides/authors.json` |
| Image records and originals | `content/media/manifest.json`, `content/media/originals/` |
| Rules: parsing, the publishing gate, links | `server/guides-core.mjs` |
| App demos drawn into the page | `server/guides-demos.mjs` |
| Page templates, sitemap, feed, editorial page | `server/guides-page.mjs` |
| Routes and time-gated publishing | `server/guides.mjs`, wired in `server/plan-worker.mjs` |
| The compiled library | `server/guides-data.mjs` (generated, never edited) |
| Compiler, checks, media, source checks | `scripts/guides.mjs` (`npm run guides:compile`, `guides:check`, `guides:media`, `guides:sources`) |
| Design and page script | `public/guides.css`, `public/guides.js` |
| Resized images and share cards | `public/images/guides/`, `public/images/guides/social/` |
| The `/start` strip and footer link | `public/start.html` (`#library`, `#lib-foot`) |
| Tests | `tests/guides.test.mjs`, `tests/browser/guides.cjs` (writes `content/guides/qa.json`) |

The static `public/sitemap.xml` is gone: the Worker writes `/sitemap.xml` from the published guides. `wrangler*.jsonc` send `/guides`, `/guides/*` and `/sitemap.xml` to the Worker first.

## Decisions

- **Server-rendered, compiled once.** The body becomes HTML at compile time; the Worker only adds the template and decides what is live. Search engines get the full article without running the app.
- **No new dependencies.** The body format is a small markdown subset with our own parser. Images are resized in a browser canvas (Playwright, already used for tests).
- **Publishing is a time gate, not a deploy.** A guide is public when `status` is `approved`, the founder's approval is recorded and `publishAt` has passed.
- **Preview on test only.** `?preview=1` shows drafts with a banner and `noindex`; the website ignores it.
- **The demos reuse the engine.** The suite tour uses the engine's own wording, and a test fails if they drift. The suite compare is new arithmetic (deposit + setup + rent per month); there was no engine function for it.
- **Same look as `/start`.** Plum buttons, cream page, Cormorant Garamond and Plus Jakarta Sans, the same final call to action and footer.
- **Hubs, not tag pages.** Topics are sections of `/guides`, shown only when they hold a live guide, so there are no thin pages.

## Pages

| URL | What | Where |
| --- | --- | --- |
| `/guides` | The library, by topic | 404 until a guide is live |
| `/guides/<slug>` | A guide | 404 until live; `?preview=1` on test |
| `/guides/feed.json` | Up to six newest live guides, for `/start` | |
| `/guides/editorial` | The checks, one card per guide | test only |
| `/sitemap.xml` | `/`, `/start`, `/guides` and every live guide with its images | |

## Still open

- Production: nothing here is on medspamilestone.com until Lu approves a deploy.
- Photos: Blog 001 has no hero photo; it uses the typographic header and the app screenshot. Authorized original photos go through the media pipeline when Lu has them.
- Scheduled maintenance (daily page and link checks, weekly source checks) runs by hand for now: `npm run guides:sources` and the browser check. A Cloudflare cron or a scheduled agent can run them once Lu wants it.
- Search Console: add the property and submit `/sitemap.xml` after the first guide is live.
- An author page for Luis (ProfilePage) only when there is a real one to point to.
