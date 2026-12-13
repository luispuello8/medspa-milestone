# Approved designs: the index

**A design is part of the product's baseline only when its file is in this folder and it has a row here.** Neither developer may say a build "contains the approved design" for anything that is not listed. This rule exists because on November 30, 2026 the approved Today screen turned out to live only in ChatGPT's library: an audit of every branch honestly found nothing missing, and the founder was shown the wrong screen.

How to use it:

- ChatGPT keeps this page. When the founder approves a design, put the file here and add a row the same day.
- "Approved" is the founder's word, with the date he gave it. If the date is not known, write "not recorded" and ask him.
- "Implemented in" names the files that draw it. "First shipped" is the test build that first carried it.
- Pictures of every founder build are in [docs/builds/](../../docs/builds/). Compare them with the files here.

| Design | File here | Approved by the founder | Implemented in | First shipped | State |
| --- | --- | --- | --- | --- | --- |
| First-session Vision, My Menu, Profits and Today | [Journey map](first-session/journey-map.webp) · [Vision ceremony](first-session/vision-ceremony.webp) · [Compact Add a service](first-session/compact-menu.jpg) · [Add-on details](first-session/compact-add-on.jpg) | December 6, 2026, founder-directed handoff | Candle 01 ceremony, menu drawer, Profits and Today | Pending integrated staging deployment | See PR #67 and the phone walkthrough |
| Candle 01 original illustrative imagery | [Phone reference](../../design/review/candle-01-brand-illustrations/cards-375.jpg) | December 1, 2026, imagery approved | Candle 01 treatment and brand cards | Integrated for Build 11, deployment pending | Imagery approved |
| Companion: the cinematic road on Today and Journey | `medspa-companion-v2-cinematic.html`, `medspa-companion-v2-swipe.html` | Date not recorded. Recovered from ChatGPT's library on November 30, 2026 | `public/companion/road-scene.js`, `road-scene.css`, `todayView` and `journeyView` in `public/companion.js` | Build 2 | **Waiting for the founder to confirm that build 3's Today screen is the one he approved** |
| Companion: the earlier swipe layout | `companion-v2-swipe.html` | Not recorded. ChatGPT: say whether this is replaced by the two files above | `public/companion.js`, `public/companion.css` | Before build 1 | To be settled |
| Candle 01, Build Your Vision: the journey and its limits | `candle-01.md` | November 30, 2026 | `public/companion/candle-01.js`, `candle-01-views.js`, `candle-01-model.js`, `candle-01.css` | Build 1 | **Reopened by the founder.** Built as approved; it did not pass his hands-on test. New acceptance standard: [docs/contracts/candle-01-preliminary-planning.md](../../docs/contracts/candle-01-preliminary-planning.md) |
| The candle-lighting celebration | No file here. The contract is [docs/contracts/candle-ceremony.md](../../docs/contracts/candle-ceremony.md) | Integration approved November 30, 2026 | `public/companion/candle-ceremony.js`, `candle-ceremony.css` | Build 1 | ChatGPT: add the design file |
| The questionnaire: eight screens | No design file. The reference is the questionnaire as published on the website on November 29, 2026 (`public/assessment.html`, `launch-onboarding.*`) | Approved as built, November 29, 2026 | the same files | Before build 1 | **Keep its roomy spacing.** On November 30 the founder rejected a tightened phone layout: "questions have to look nice, spacious, even if they have to scroll" |
| The opening guide PDF | No design file. The reference is `docs/examples/` | Approved as built | `public/launch-guide-report.js`, `launch-pdf.js` | Before build 1 | In force |
| The landing page | No design file. The reference is the website as published November 29, 2026 | "Good for now", November 29, 2026 | `public/index.html` and its styles | Not part of the application | Changes only with the founder's approval of that marketing change |
| The look standard | [DESIGN-SYSTEM.md](../../DESIGN-SYSTEM.md) | In force | every screen | | In force |
| Ember and revised Candle 01 direction | `ember-candle-01-direction.md`; original `public/images/ember/guide.svg` and `celebrate.svg` | November 30, 2026, as recorded in PR 24; appearance/flow, not release acceptance | PR 26 screens are the primary candidate; its six expression SVGs differ from this artwork | Not shipped | **Build 9 shows the approved Ember only.** The six expression drawings that came with PR 26 are a different character (a flat rose flame, no star on the chest) and were set aside in [design/review/ember-runtime-expressions/](../review/ember-runtime-expressions/README.md). Every Ember in the application is now one of the two approved drawings. Still needed from ChatGPT: the approved character at a higher resolution, and approved drawings for a thoughtful and a cautious Ember. The optional palette and next-area presentation remain as built, for the founder to judge. PR 24 is not merged |

December 1 disposition: the cinematic road, earlier swipe reference and missing approval dates above remain as recorded. No approval date was invented. Candle ceremony presentation is preserved unchanged from test. Candidate screenshots are in [design/review/consolidation/](../review/consolidation/) and [the candidate report](../review/candle-01-experience/README.md); they do not constitute founder approval.

- [Monthly and Profits visual refinement](money-monthly-profits-direction.md) — founder-approved direction, December 13; implementation candidate.
