# Animated landing hero review

## Scope

Based on `master` at `c37d2e6d766075ea1a018245b38fe986c175de1b`, which includes the guided assessment work and current assessment CTAs. Only the homepage's right-hand illustration changes. The header, left copy, CTA, shared CSS and assessment/workspace files are preserved.

Files: `public/index.html`, `public/hero-story.css`, `public/hero-story.js`, and `public/images/hero-message-scene.webp`. The shared brief records the founder's latest visual decision.

## Experience

The fictional contact Emma describes wanting to open a medspa, uncertainty about where to start, and the space/software/supplies decisions. Typing dots precede each of four messages. The final message is “I just want a clear plan.” A gold light then travels toward the tablet while the plan cards appear. The sequence lasts 4.9 seconds, plays once when the artwork enters view without waiting on photo decoding, and holds the completed composition. Replay remains focusable while replaying and ignores repeated activation until completion.

The Word-style checklist, spreadsheet and supplier sheet are faded supporting material. There are no fabricated monetary figures, family names, live messages, connected account claims, or clinical requirements in the artwork. The device screens are native SVG text and shapes; the photograph contains blank screens. A concise accessible image description replaces the decorative mock UI in the accessibility tree.

The stage retains the original `1101 / 906` ratio. Native SVG groups use two-dimensional transforms within the illustration, without embedded HTML or CSS 3D projections. The screen content scales with the photographic devices without a resize loop. All styles are scoped to the right-hand scene. The existing caption's line height and footprint are retained.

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

## Blank-screen correction

The founder reported blank phone/tablet screens in the published review. The prior implementation relied on HTML inside SVG `foreignObject`, CSS 3D transforms and a loading class that hid the whole screen layer while image decoding completed. Both dependencies have been removed. The complete screen contents now exist as native SVG in the initial markup. Only actual playback adds an animation class, with a cleanup timer already armed; stalled decoding, observer callbacks or replay frames cannot leave a persistent hidden screen. Asset URLs are versioned to refresh the changed CSS and JavaScript.

The focused `tests/hero-story.test.mjs` regression covers stalled asynchronous setup, missing or failing observers, cancellation, reduced-motion changes, timeout cleanup and keyboard replay focus. The browser review confirmed native SVG contents and full opacity for all four messages and three plan cards after playback. Physical Safari/iOS remains unavailable for direct verification.

## Mobile direction and quiet document typing

The founder requested a clearer mobile connection between the phone's questions and the tablet as the answer. At 620px and below, a longer, stronger gold curve starts beside the final phone wish and ends at the tablet's left edge. A pale outline separates it from the photographic background, and “Your clear plan” identifies the destination above the tablet. Desktop arrow geometry and all left-side hero markup remain unchanged.

Faint question-mark labels add recognizable choices to the papers: GlossGenius, Aesthetic Record and Square on the checklist; Circadia and Face Reality on the supplier sheet. Only Aesthetic Record and Circadia receive short letter-by-letter fades within the existing 4.9-second sequence. Full labels are visible by default, without JavaScript, under reduced motion, and after playback.

Browser review at 390px and 320px confirmed the mobile arrow and destination label, complete static labels after playback, and no horizontal overflow (inner page widths 375px and 305px). The desktop review confirmed the original desktop arrow and complete phone/tablet contents. These checks used Chromium browser frames, not physical mobile devices. The scoped stylesheet is versioned at v3.

## Refinement (Claude, November 28, 2026)

The left side is unchanged. On the right:

- **One arrow on every screen size.** The gold path now starts at a small gold point on the “I just want a clear plan” bubble. It passes between the devices and ends with its arrowhead on the tablet’s “Today” row. An ivory underlay keeps it readable over both bezels. During playback, the line draws itself from the message to the tablet, and the light follows it.
- **“Your clear plan”** is an ivory pill with a gold sparkle above the tablet’s top-left corner. It appears on desktop and phones, in a larger size on phones, and fades in after the plan lights up.
- **The tablet is the destination.** A soft gold halo rises around its screen during the reveal and stays at half strength. A gentle ivory veil, shaped as an oval, softens the three papers. It is masked away from both devices, so the papers stay secondary while their questions remain readable.
- **Quiet replay.** The pill border and background are gone. Replay is a small text-and-icon control on desktop and icon-only on phones, with a 44 px tap area and the same accessible name.

The static, no-JavaScript and reduced-motion versions show everything: all messages, the arrow, the label, the halo and the plan. Checked in Chrome at 1440 and 375 px, including frames during playback, with no sideways scroll and no console errors. `tests/hero-markup.test.mjs` covers the single path, both labels, the five supplier and software questions, no prices, and nothing hidden by default.

Still open: the papers are part of the photograph. Grouping them closer behind the phone and the left side of the tablet needs a new background image. The supplier list still sits behind the tablet’s right side.
