# Animated landing hero review

## Scope

Based on `master` at `c37d2e6d766075ea1a018245b38fe986c175de1b`, which includes the guided assessment work and current assessment CTAs. Only the homepage's right-hand illustration changes. The header, left copy, CTA, shared CSS and assessment/workspace files are preserved.

Files: `public/index.html`, `public/hero-story.css`, `public/hero-story.js`, and `public/images/hero-message-scene.webp`. The shared brief records the founder's latest visual decision.

## Experience

The fictional contact Emma describes wanting to open a medspa, uncertainty about where to start, and the space/software/supplies decisions. Typing dots precede each of four messages. The final message is “I just want a clear plan.” A gold light then travels toward the tablet while the plan cards appear. The sequence lasts 4.9 seconds, plays once when the artwork enters view after the photo decodes, and holds the completed composition. Replay remains focusable while replaying and ignores repeated activation until completion.

The Word-style checklist, spreadsheet and supplier sheet are faded supporting material. There are no fabricated monetary figures, family names, live messages, connected account claims, or clinical requirements in the artwork. The device screens are illustrative HTML layers; the photograph contains blank screens. A concise accessible image description replaces the decorative mock UI in the accessibility tree.

The stage retains the original `1101 / 906` ratio. HTML screen content uses perspective transforms within a scaled SVG so it stays aligned with the photographic screens without a resize loop. All styles are scoped to the right-hand scene. The existing caption's line height and footprint are retained.

## Verification

- `node --check public/hero-story.js` passes.
- Header and entire left hero markup checked against the base commit: identical apart from the added scoped stylesheet link in the head.
- Browser measurements at the desktop preview: header, copy block, headline, lead, CTA and artwork bounds all match the baseline exactly.
- Responsive iframe checks at 320, 390, 800 and 1024 pixels: no horizontal page overflow. The device UI is illustrative and becomes small at phone widths; the main headline and CTA remain the readable primary message.
- Actual first animation frame: only the active typing indicator is visible; subsequent indicators remain hidden until their delays.
- Replay inspected during playback: control remains visible, focused, and `aria-disabled=true` until completion.
- Static fixture without the hero script: all four messages and three plan cards visible, replay hidden.
- Reduced-motion CSS and preference-change handling inspected: complete static state, no animated typing, no replay motion. Browser QA used Chromium; physical Safari/iOS was not available in this environment.

## Asset provenance

Built-in image generation used the founder-approved conversation/phone/tablet composition as its reference. Prompt: standalone right-hand photographic scene matching warm ivory/champagne, gold-rimmed portrait phone left, dominant landscape tablet right, faint checklist/spreadsheet/supplier papers grouped behind the devices, blank pale ivory screens, marble tabletop, gold pen, soft candles and upper-right leaf; no website header, copy, controls, labels, numbers, brand names, arrows, or glow strokes.

The generated 1383×1137 PNG was encoded to WebP at quality 84 for delivery (54,138 bytes); dimensions and composition are unchanged. Source artwork is separate from the original `hero-launch-plan.webp`, which is retained.

## Publication boundary

The dedicated owner-private Sites review is used for visual review. Its static assets do not run the plan email backend. A GitHub branch/PR and a private review deployment do not establish a Cloudflare deployment to `medspamilestone.com`; the existing production workflow remains in `PROJECT.md`.
