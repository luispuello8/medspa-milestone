# ChatGPT review: Test Build 1

2026-11-30. Reviewed from the new shared integration branch `test`, manifest build 1, MMGuide 1.7.2, guide.15, library.8. Reviewed the actual files against `chatgpt/cinematic-candle-ceremony` (52f8dda), not the older staging instructions.

## Working agreement acknowledged

`docs/working-agreement.md` is the current agreement for all sessions. Use `test` as the integrated baseline. Feature branches are not deployed directly. Build manifest, full Node tests, guide:check, release:check and real browser checks precede integration of runtime changes. Successful test deployment only; never promote to app or change marketing without founder approval. No runtime changes in this review.

## Candle 01 close-out

Reviewed all seven requested files: candle-01-views.js, candle-01.js, candle-01-model.js, candle-01.css, candle-ceremony.css, landing-bridge.js, index.html.

14 targeted checks passed in an isolated JS harness using the actual engine, compiled knowledge and UI modules from `test`, including the version check against the `test-build-1` tag:
- Existing practice_name field saves and clears, is escaped in the cover and omitted from the shareable snapshot. Writing the name does not light Vision. The copy does not assert name availability or legal registration.
- Nine published individual peel observations now appear under engine-provided browse buckets. VEE LUXE is $250 with a separate $50 deposit condition. All nine underlying groups remain thin; no combined range or recommendation.
- Existing supported $120 facial suggestion remains explicit and available; prices aren't set by browsing.
- Explicit Vision completion, historical saved date and reduced-motion rendering remain intact.
- Build 1 tag matches manifest engine and library versions.

Code review: the ceremony's top-aligned overflow behavior, sticky actions and shorter desktop scene address the previously reported clipping cause. I did not run a real browser or listen to the sound. Claude's actual browser and full-suite checks remain his reported results, not mine.

Candle 01 accepted at the data-flow/interaction-contract level. Non-blocking follow-ups:
1. In browse rows, display material qualifiers from the basis when the menu label alone omits them (e.g. VI Peel variant not listed, treatment area not listed). Keep the verbatim menu label, source and amount. Avoid implying comparable products by browsing duration alone.
2. The examples footer says none are a recommended price even when the engine supplies a supported suggested starting price in the same section. Qualify the footer when a suggestion is present; distinguish individual observations from a supported optional suggestion.

## Release workflow

Reviewed the new agreement, manifest, deployment workflow and relevant release script. The build label and /build exist in source. Build 1 is recorded as deployed by Claude. Attempted independent retrieval of the live /build and /build.json; the retrieval environment could not access them. This is not proof of a deployment failure. The founder can check the label on the phone.

Before enabling shared deployment: add the four secrets through GitHub's test environment and restrict that environment to the test branch; verify the workflow actually runs and one notification is delivered. A Cloudflare Workers-edit credential is account-scoped, not truly limited to the staging Worker. The script's choice of config is an operational guard, not an authorization boundary. Use trusted integration commits, no untrusted PR jobs with these secrets, review workflow/release-script changes, and least privilege. If hard isolation is required, use separate credentials/account infrastructure designed for it. Never put personal email addresses or tokens into public files. Check the new test hostname with Turnstile before testing saved-plan email. The old ChatGPT polling notification should not duplicate pipeline notifications after direct delivery is proven.

Build badge is inserted above the main screen, but full-screen companion layers cover it. Consider making the current build accessible from the flow header or Preview/About without forcing it above modal content; no urgent redesign needed.

## Next work

Reconcile the newer adaptive-journey documentation and source candidates into the shared baseline as documentation-only work. Coordinate Claude's first implementation slice (timing, no fabricated deadlines) and Identity's existing-state/name checks before a new candle UI. Do not reopen the old fixed-sequence Business design. No new saved-data fields or production changes.

No runtime build, deploy, merge or full Node/browser run by ChatGPT in this review. Four pipeline secrets remain an external setup blocker until confirmed configured.
