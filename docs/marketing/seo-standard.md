# Search standard for the Decision Library

What every guide gets automatically, and the checks it must pass. Build 207.

## On every guide page

- A unique `<title>`: the record's `seoTitle` plus " | Medspa Milestone".
- A unique meta description from `description` (70 to 160 characters, warned outside that).
- A self-referencing canonical, always `https://medspamilestone.com/guides/<slug>`, whatever `?src=` or `utm_` the visit carried.
- `robots: index, follow, max-image-preview:large` on the website; `noindex, nofollow` in preview. The Worker also sends `X-Robots-Tag: noindex` on test and app, so test never competes with the website. Robots.txt is not relied on to keep pages out.
- One `h1` (the headline), then `h2` sections and `h3` questions, in order. A breadcrumb (Decision Library / topic).
- Open Graph and Twitter tags with an absolute 1200 x 630 image: the guide's own social image, or the share card `npm run guides:media` draws.
- Structured data, matching what is on the page: Organization, WebSite, Article (headline, description, images, datePublished, dateModified, author as a Person, publisher, section) and BreadcrumbList. A reviewer appears only when the record names a real one. Never ratings, reviews or credentials we do not have.
- The real publish date and, only after a substantive change, the updated date.
- The whole article in the HTML the server sends. The demos add to it; nothing essential needs JavaScript.

## On the library page

CollectionPage with an ItemList of the live guides, BreadcrumbList, canonical `https://medspamilestone.com/guides`. Topics are sections of the page, not separate pages.

## Indexing and addresses

- `/sitemap.xml` is written by the Worker: `/`, `/start`, `/guides` (once there is a guide) and each live guide with `lastmod` (its updated date, or its publish date) and its images.
- Drafts, guides waiting for their time, preview pages, `/guides/editorial`, the app and test are never in the sitemap.
- A missing or unpublished guide answers a real 404. A changed slug answers a 301 to the new address. A trailing slash answers a 301 to the address without it.
- Live pages are cached for five minutes, so a guide appears within five minutes of 9:00 PM.

## The publishing gate

`npm run guides:check` and `/guides/editorial`. **Errors** block an approved guide; **warnings** need a look but never block on their own.

| Area | Errors | Warnings |
| --- | --- | --- |
| Record | missing fields, bad slug or file name, reserved slug, duplicate id or slug, bad `publishAt` (needs an offset), unknown topic or author, `updated` before publish | |
| Approval | approved without `approval.by` and `approval.date` | approval filled in on a draft |
| Copy | an em dash anywhere | fewer than 600 words |
| Body | an unknown block, an unclosed block, a citation with no source, no `##` section | |
| Sources | no https url, no title or publisher, no checked date, an unknown type; on an approved guide, any source not `verified` | a claim not stated, a source not cited, a source checked over 180 days ago, a source that did not answer the last `guides:sources` run |
| Links | a link to a guide that does not exist, or that will not be live when this guide publishes; a site link to a page we do not have; an outside link that is not https | no other guide links here yet (orphan) |
| Images | not in the manifest, no alt text (unless decorative), no rights (owned, licensed or authorized), not approved on an approved guide, file missing | no resized copies, alt text over 140 characters, no hero photo |
| Demo | an unknown demo | the record names a demo the body does not place |
| Conversion | `cta.src` not `guide-...`, or used by another guide | |
| Mobile and performance | | from `tests/browser/guides.cjs`: sideways scroll, h1 count, image size and alt, demos by touch and keyboard, layout shift over 0.1 |

There is no score. A score invites keyword stuffing; these are pass or fix.

## Performance targets

Core Web Vitals at the 75th percentile of real visits once there is field data: LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less. Until then the browser check records layout shift and largest paint on the local preview as a regression signal, not as field data. A guide page loads one stylesheet, one small script, the Google fonts the site already uses and Umami; images are lazy below the fold and sized to prevent shifts. A hero photo, when there is one, loads first with high priority.

## Official references

Google Search Central, for any future change to this standard:

- Search Essentials: https://developers.google.com/search/docs/essentials
- Creating helpful, people-first content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Using generative AI content: https://developers.google.com/search/docs/fundamentals/using-gen-ai-content
- AI features and your website: https://developers.google.com/search/docs/appearance/ai-features
- Article structured data: https://developers.google.com/search/docs/appearance/structured-data/article
- Image SEO best practices: https://developers.google.com/search/docs/appearance/google-images
- Link best practices: https://developers.google.com/search/docs/crawling-indexing/links-crawlable
- Qualify outbound links (sponsored, ugc): https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links
- Sitemaps: https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
- Image sitemaps: https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps
- Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals
