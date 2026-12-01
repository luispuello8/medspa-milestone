# MedSpa Milestone · Candle 01 Release · V2 → V3

## Where V2 stopped on December 1

PR #41 merged the Candle 01 redesign, the collection editor return and engine 1.7.12 into the integrated test branch. The manifest identifies Build 14, guide 20 and library 11. During V2 the [live build stamp](https://test.medspamilestone.com/build.json) still identified Build 12 at `8ee1cc4`. [The Build 14 deployment](https://github.com/luispuello8/medspa-milestone/actions/runs/46768876802) ran the tests and then stopped before uploading to Cloudflare because the runner had no Cloudflare key.

V2 checked out the actual test merge and reran all 414 unit tests, the guide, knowledge and release checks. Local Chromium walked the guided Vision flow at 375, 768 and 1280 pixels. It covered Circadia, a SkinPen shortlist and preference, editing a facial from My collection, returning focus to the same row, recovering the device search, recording an owned pen with no committed spend, saving a $125 Signature facial price through reload, and lighting the candle. The assessment also reached Imagine with both NP and esthetician profiles. The mobile [opening menu](../design/review/guided-vision/build-14-opening-menu.jpg) and [pricing](../design/review/guided-vision/build-14-pricing.jpg) pictures are from the local integrated build. Live phone and desktop checks, physical iPhone Safari, and a first-time unassisted review are pending.

## Copy into Resume‑V3

> Continue MedSpa Milestone’s Candle 01 release from Resume‑V2. Read this handoff and check the latest remote test branch and the public /build.json before changing anything. Build 14 passed locally and PR #41 merged. At the V2 check the public test site still served Build 12. The failed deployment needs the GitHub test environment’s CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, or the release command on the Cloudflare-signed-in computer. Once credentials are available, use the repository release process from the current clean integrated test tip and verify the build and commit on the public address. Walk the live assessment, collection edit and return, search restoration, opening/future menu, saved pricing and candle completion on phone and desktop. Give Luis one verified review link. Record physical iPhone and independent usability results separately. Keep production promotion for the founder’s acceptance. Before ending, save a numbered V4 handoff.

## Claude’s separate saved-plan proposal

Build 14 already saves shortlisted products. The Shortlist button calls `setCandidate` with a purchasing need and a model ID. An empty entry means “I’m considering it.” Up to three alternatives per need can carry a quote, its dates and a private note. My collection reads the same comparisons after reload. Removing an option also removes its comparison details and the UI asks before removing an option with saved details.

| Example | Integrated Build 14 | Claude’s separate engine branch |
| --- | --- | --- |
| Shortlist SkinPen Precision Elite | The pen is saved under the microneedling device comparison. An older saved comparison keeps its model and quote. | The existing comparison continues to serve as the shortlist. |
| A supplier quote is needed | The engine derives an open item from the current plan. Its displayed date can come from the Vision revision. The plan has no independent record of when that particular item first appeared. | An older plan starts with empty item history. When the app first records an open item, the engine can save its first observed day. |
| Choose Friday to ask, then record the quote on Monday | The engine stops requesting the quote when it is recorded. The quote task has no separately saved chosen day or closure date. | The proposed item stores the chosen day, an optional day the owner asked, and the day closure is observed. A chosen day can appear on the calendar. |

Claude implemented this proposal separately on `claude/open-item-memory`, engine 1.7.13, plan format 3. Build 14 uses engine 1.7.12, supporting format 2. Integration of the new format and connecting the screens are separate decisions. No migration was applied in V2.

## Earlier V1 handoff

This is **MedSpa Milestone · Candle 01 Release · V2**. Continue from V1. Keep this chat number separate from the application build number. At each handoff, save the next numbered prompt in this document and give me the link while the current chat is still usable.

Read the latest entry in docs/handoff.md, release-manifest.json and docs/working-agreement.md on the test branch of luispuello8/medspa-milestone. Check both the current test branch and the build number and commit served by https://test.medspamilestone.com/build.json. Tell me which version I can actually open. Build 12 at 8ee1cc4 was the last confirmed deployment when V1 started. Later builds may already be live.

V1 combined Build 13's Candle 01 redesign (ea9d1ea), the collection-return fix (1b9806f), and Claude's Step 1 engine simplification (2817bca) for integrated Build 14. Engine 1.7.12, guide 20, library 11. Luis authorized publishing to test. Production promotion requires acceptance of a specific test build.

Walk Candle 01 from the assessment. Carry forward opening and future services. Keep Signature facial and the filter easy to reach. Show facial brands as rows with right-side thumbnails. Try Facials with Circadia and Microneedling with SkinPen. Open a model, shortlist it, and record ownership without creating a new purchase. In My Collection, edit a preference and return to the same row. Close the collection and recover the original search. On My Vision, show opening services, future ideas and pricing immediately. Set a facial price, reload to check it persisted, and light the first candle. Check iPhone Safari and a first-time user's unassisted walkthrough. Preserve the warm visual design and show research when someone asks for it.

Claude's Step 2 is a proposal. Trace how setCandidate and the existing comparison choices persist before proposing a new shortlist field. Show, in plain words, what an old plan and a new plan would save for shortlisted models and an open item's first appearance, chosen day and closure. Implementation of the new saved-plan format is a separate decision.

If deployment is blocked, identify the exact failed step and keep the verified version visible. Finish each session with what shipped, what the user can open, what remains, and a copy-ready prompt for the next numbered chat.
