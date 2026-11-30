# Release candidate, November 30, 2026: integration audit

Asked for by the founder: one build with everything approved, checked against every branch, tested from the landing page to the companion, for a new visitor and a returning customer. Written by Claude.

**Branch:** `claude/release-candidate` (the same commit as `claude/review-candle-01-integrated`). **On staging:** version `5adf5b17`. **Not on the live app or the live website.**

## What was wrong

Three different builds were in front of customers, and the newest work was in none of them.

| Address | What it serves today | Built |
| --- | --- | --- |
| medspamilestone.com | The landing page. Its buttons open **its own old copy** of the assessment and the old workspace. The companion does not exist there | November 29 |
| app.medspamilestone.com | The companion as it was this morning: engine 1.2.0, the old menu screen, no Build Your Vision, no celebration | November 30, 9 am |
| Staging | Whatever was last put there | varies |

So a visitor who tapped "Build my free medspa plan" on the landing page went through the old application on the marketing address and never reached the app. That is the disconnect.

## What the release candidate does about it

- **One destination.** On medspamilestone.com every button into the product goes to app.medspamilestone.com. The marketing address no longer serves the assessment, the workspace or the companion: it forwards those addresses to the app, including links already sent by email.
- **The landing page itself is unchanged.** Same page, same words, same look. Only where its buttons lead.
- **The guide she downloads** now points back to the app, not to the marketing address.
- **The app address** gets everything below.

## What is included

| Area | In the release candidate |
| --- | --- |
| Landing page | The approved page published November 29, unchanged |
| Assessment: questions, layout, personalized result | The latest in the repository. It is the same assessment the live app has today |
| Opening guide PDF | Included. Its money page reads the companion's purchases |
| Onboarding | After the assessment she lands in the companion. A returning customer lands there too |
| Companion: Today, Journey, Build, Money, Practice | Included, with ChatGPT's approved Candle 01 screens |
| Candle 01, Build Your Vision | Define, Personalize, Value, My Vision. Confirmation sheets, the working practice name, one list for single price examples |
| Celebration | ChatGPT's candle-lighting scene, fitted to small phones and desktop |
| Candles 02 to 07 | Included, unchanged |
| Engine | MMGuide 1.7.2. One plan, any order. Orders and payments stand. Conflicts are raised, not resolved for her |
| Knowledge library | Release 8: 20 brands, 28 products, 66 menu prices, 13 treatments, 81 purchasing records |
| Monthly audit tools | Included and calibrated. First live audit saved. The schedule is not switched on |
| Founder approvals of November 30 | The listed price kept with an order. Check answers kept when a service is removed. The FDA letter kept to its three named models |

### Every branch, accounted for

All of these are in: `master` (the live website), `app`, the published app, and ChatGPT's `candle-01-integrated`, `candle-01-review-fixes`, `cinematic-candle-ceremony`, `knowledge-operations`, `knowledge-release-reconciliation`, `approved-ui-baseline`, `personalized-assessment-v2`, `assessment-completion-result`, `lean-assessment-email`, `plan-review-followup`, `launch-companion-engine` and the homepage branches.

Not merged, and why:

| Branch | Why it is not in |
| --- | --- |
| `chatgpt/assessment-to-launch-workspace` (Nov 28) | Earlier version of work that is in. Most of its lines are present; its homepage was replaced by the approved one |
| `chatgpt/launch-experience-polish` (Nov 29) | Already in, through `master`. 121 of its 128 added lines are present |
| `chatgpt/engine-v2-decision-intelligence` | A second engine. Its safeguards were moved into the one engine on purpose ([contracts/engine-consolidation.md](contracts/engine-consolidation.md)) |
| `chatgpt/adaptive-journey-contract` | Direction approved, design files only. The engine work has not started |
| `chatgpt/candle-01-relational-research` | Research drafts. What passed checking is in the library |
| `claude/hero-scene`, `claude/assessment-modal`, `docs/product-alignment` | Older experiments and notes, replaced by what was published |

Nothing approved was found missing or overwritten.

## How it was tested

`npm test`: 329 pass. `npm run guide:check` passes.

On staging, in a real browser at phone size:

| Journey | Result |
| --- | --- |
| **New visitor.** Landing page, the main button, the assessment, the result, into the companion, Build Your Vision, the celebration, the opening guide PDF | Passes. No errors. The old workspace never appears |
| **Returning customer.** A plan made today on the live app (engine 1.2.0) as an ordinary visitor, then opened on staging | She lands in the new companion. Her first candle is lit, her next step is the business decision, all five tabs work, and her answers, menu and purchases are exactly as she left them |
| Candle 01 close-out: the name, the price list, the celebration fit | Passes at 320, 375, 390 and 1280 px |
| The other candles | Pass |

**The two live addresses**, simulated: every request to medspamilestone.com and app.medspamilestone.com answered by the real server code with each address's settings.

| She does this | She ends up |
| --- | --- |
| Taps the landing page's button | app.medspamilestone.com/assessment, on the new build. Nothing opens over the landing page |
| Chooses a priority first | The same, with her priority carried over |
| Types medspamilestone.com/assessment, or the www address | The app |
| Opens medspamilestone.com/companion | The app's companion |
| Opens a link from an earlier email | The app, with her access code intact |

## What remains unfinished

1. **Customers with a plan saved only on their device, made on medspamilestone.com.** A browser keeps each address's saved data apart. After publishing, such a customer would find a fresh start on the app unless she had used "send me a link". **Needs your answer: are there real customers yet?** If so, a hand-over has to be built before the website is published.
2. **The old workspace is still linked from two places in Practice:** "Change my assessment answers" and the saved-plan options. Those two jobs exist only there. It is otherwise reachable only with `?classic=1`.
3. **The two-address routing is proven by simulation, not on the live addresses.** It can only be seen for real after publishing. Publishing is two steps, the app first and the website second.
4. **Lower-priced equipment as contextual alternatives.** Approved in principle. Not built. The two Celluma panels and the $199 chair stay held until their suitability is established.
5. **The adaptive journey engine.** Approved, not started. Due dates and "your date looks reachable" still work as they did.
6. **A returning customer who placed her menu on the old screen** has her first candle lit, and My Vision invites her to build her vision. Completing it plays the celebration once. Her first lit date does not move.
7. **Not checked by a person:** a real phone, a screen reader, how the flame and the sound feel.
8. **The monthly audit schedule** is not switched on. The repository is public, so its report would be downloadable.
9. **On staging the assessment opens over the landing page,** because staging is one address. On the live website it will go to the app.
10. **I edited screen files that are ChatGPT's** to close Candle 01 at your request: `candle-01-views.js`, `candle-01.js`, `candle-01-model.js`, `candle-01.css`, `candle-ceremony.css`, `landing-bridge.js`, `index.html` (one script line). ChatGPT should review them.
11. **Only the repository was audited.** A design that exists only in ChatGPT's workspace or in a file on your computer is not in this build.

## To publish, when you say so

1. Merge `claude/release-candidate` into `app` after ChatGPT's review.
2. Publish the app: app.medspamilestone.com gets this build.
3. Publish the website: medspamilestone.com starts sending its buttons to the app.
4. Check both live addresses the same day.

Nothing here is published until you type "publish" for it.
