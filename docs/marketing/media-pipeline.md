# Images for the Decision Library

Build 207. One manifest, one command, the same image rules for every guide.

## Adding an image

1. Put the original in `content/media/originals/<id>.<jpg|png|webp>`. The id is what the picture shows, in lowercase words with hyphens: `furnished-esthetician-suite-treatment-room`, never `IMG_4827`.
2. Add its record to `content/media/manifest.json`:

```json
"furnished-esthetician-suite-treatment-room": {
  "original": "content/media/originals/furnished-esthetician-suite-treatment-room.jpg",
  "type": "original-photo",
  "source": "Who took it, where, when",
  "rights": "owned",
  "approved": false,
  "alt": "Furnished esthetician suite with a treatment bed, a sink and storage cabinets",
  "caption": "Confirm which furniture comes with the room before you sign.",
  "credit": "",
  "entities": ["esthetician suite", "treatment bed"],
  "added": "2026-12-11"
}
```

3. Run `npm run guides:media` (it needs Playwright: `PLAYWRIGHT_MODULE=<folder>/node_modules/playwright-core`, and Edge or Chrome).
4. Place it in a guide with `:::figure <id>`, or as `heroImage`, `cardImage` or `socialImage` in the record.

## What the command does

- Draws the original on a canvas and saves WebP copies at 480, 640, 800, 1200, 1600 and 1920 px wide, only up to the original's own width (never enlarged), quality 0.82, in `public/images/guides/<id>-<width>.webp`.
- The copies carry no EXIF, GPS, camera or editing data: the canvas writes pixels only. Originals stay in the repository and are never served.
- Writes the original size and every copy back to the manifest. The page uses them for `srcset`, `sizes`, `width` and `height`, so nothing shifts while it loads.
- Draws a 1200 x 630 share card for each guide without its own `socialImage`: the guide's social line on the cream page, the logo, Ember and the address, saved as `public/images/guides/social/<slug>.jpg`.

## Rules

- `type`: original-photo, app-screenshot, licensed-photo, vendor-asset, diagram or illustration.
- `rights`: owned, licensed or authorized. Anything else blocks the guide. Never copy a maker's or a competitor's photo without permission; link to their page instead.
- `approved`: true only after Lu has seen it. An approved guide cannot use an unapproved image.
- Alt text describes the picture in plain words, as you would to someone who cannot see it. No keyword lists. A purely decorative image sets `"decorative": true` and gets empty alt text.
- An illustration never pretends to be a real product. App screenshots come from the screen library or a test walk, with example data only.
- Important pictures are real `<img>` elements, never CSS backgrounds, so search engines can find them; they are listed in the sitemap with their guide.

## Sizes we use

| Use | Size |
| --- | --- |
| Guide hero | the largest copy, up to 1600 or 1920 wide |
| In the text | 680 px column, `srcset` picks the copy |
| Library card | 4:3 crop of the card image |
| Share card | 1200 x 630 |

Instagram sizes (1080 x 1350, 1080 x 1920, 1080 x 1080) are made from the same originals when a post is planned; they are not served by the site.

## A photo in review (Build 360)

A photo inside a guide with `approved: false` shows on test with "Review photo. Not on the website." and is dropped from the website and the sitemap, the same way as a film in review. A top photo (`heroImage`) still needs `approved: true` before its guide can be live.
