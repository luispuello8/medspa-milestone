# Medspa Milestone · shared MVP plan

## December 6 release checklist

The final staging walkthrough waits for both the reviewed Money changes and the completed Vision and My Menu flow. On the integrated build, Quick add accepts multiple treatments and saved Vision shows each item with an **Edit in My Menu** action. Use the browser commands below from the revision matching that deployment. These behaviors also identify the menu if the release is renumbered or the commits are squashed. The first-session bridge is in [PR #67](https://github.com/luispuello8/medspa-milestone/pull/67). A tap on **Price my first treatment →** in the first ceremony opens the pricing drawer. A later Services save shows “Vision updated”. The guided map candidate adds an explicit menu lock, Money review, and choice of Business task. On that revision, **Mark numbers reviewed** opens M4 on My Milestone, then **Add to this week →** queues the displayed task and opens Today.

Build 109 candidate, engine 1.8.18, guide 33, library 17. It includes the shared Foundation entry and follows the Build 108 candidate. Staging Build 107 (`b808aa3`, engine 1.8.16) introduced the first-session links. Build 108 integrates the reviewed Money math, multi-select menu, pick names and automatic Business task. The integrated code was tested with a synthetic founder in Chromium at phone and desktop widths. The handoff links the [Money review](https://github.com/luispuello8/medspa-milestone/pull/66) and [cost research](https://github.com/luispuello8/medspa-milestone/pull/65).

| Status | Sprint 1 check | Expected result |
| --- | --- | --- |
| Passed on candidate | Open the app directly or finish the landing assessment | Direct entry spotlights M0. Finishing the assessment from either entry credits Foundation and spotlights Vision. Reopening an unfinished menu spotlights M2. |
| Passed on candidate | Finish Vision, price a 60-minute facial at $95 and lock My Menu | Vision and Menu have their candles. The locked menu opens Profits. |
| Passed on candidate | Look at the locked menu, then tap Ember | The card is grayscale, the enlarged Ember seal stays in color and the lock turns. The testing build hides Save & sync my plan. |
| Passed on candidate | Save $18 directly on the facial and tap Mark numbers reviewed | Each visit leaves $77. Money lights with rent and opening budget blank. An entered $0 also qualifies in the engine test. |
| Passed on candidate | Return to Today and add the recommended task to this week from My Milestone | Today shows 3 of 7 and 04 Business moves left. The weekly task is still there after reloading. |
| Passed on candidate | Open the Blueprint on a separate completed plan | Today shows 7 of 7. The preview opens and downloads a valid PDF. |
| Passed on candidate | Plan three $95 facials and three $200 treatments per week with the second supply cost missing | All appointments contribute to $3,835/month revenue and 4.5 hours/week. Saving the second supply total enables the full profit estimate. |
| Passed on candidate | Reopen a $119 annual insurance quote | It displays $9.92 per month and reopens at $119 per year. A founder-entered zero overrides a published default. |
| Source packet merged | Eleven cost categories across RI, MA and FL | Claude verifies eligibility and publishes the applicable records before the expanded estimates appear on test. |
| Open for Claude | Review the engine PR, merge the reviewed candidate and deploy staging | Check the build at the test address and repeat the phone walk on that deployment. |
| Open for Luis | Review the deployed test build | Luis decides promotion over Build 50. Sprint 2 covers My Milestone and Service Safety. |

At the approved staging revision, run `MM_TEST_STAGING=1 node tests/browser/menu-to-first-week.cjs` and `MM_TEST_STAGING=1 node tests/browser/home-stairs.cjs` with Playwright and Chrome. Both use the deployed sample plan in an isolated browser context. The same commands without that flag exercise the checkout. Run `node tests/browser/opening-guide.cjs` for the two Foundation entries, interrupted setup and the desktop return to Today. `MM_TEST_STAGING=1 node tests/browser/add-a-service.cjs` checks the full first-session path with a fresh anonymous founder at 375 × 812 in both motion settings.

## Where we are

Sprint 1 starts at test Build 86, commit `957c83c`. That release brought the staircase artwork, four workspace candles, weekly scheduling, Blueprint preview, Service Safety, the Money ledger and practice-scoped saved plans together. Its fourth candle represented all of My Milestone. Its separate chapter prompt pushed the weekly card below the first phone screen.

Build 87 keeps that foundation and changes Today. Engine 1.8.5 adds the seven-chapter Home reading. Guide 26, library 17 and plan format 8 carry forward. Deployment and acceptance belong to the test branch before any promotion.

## What we are building

A founder enters a decision once. Services supplies the opening menu, the menu supplies Money, and her actual selections and opening date determine the launch work. Today shows where she is and one place to work through her week. The final Blueprint reflects the plan she recorded.

| Sprint | Customer outcome | Review before advancing |
| --- | --- | --- |
| 1 · Today | See seven chapters through four candles, choose a task and return to it | Review the Card 2/3 pair and the completed Blueprint state on a phone |
| 2 · My Milestone and Service Safety | Choose real work from four launch categories and see guidance for the selected services | Check task ownership, prerequisites, service filtering and the ten existing safety habits with Claude |
| 3 · Money | Trace opening and monthly costs and understand what her menu contributes | Check receipt precedence, ownership, visit mix, and pausing projections during menu edits |
| 4 · Launch Blueprint and landing | Print her dossier and offer the plan review from the approved website | Review the printable result, booking flow and three landing-page hurdles |
| 5 · Paid launch | Complete billing, portal access and refunds | Verify provider events and saved customer identity before charging |

## Sprint 1 acceptance

| Moment | What Maya sees |
| --- | --- |
| Fresh plan | My Milestone shows the full path and highlights Foundation. A submitted assessment credits Foundation and highlights Vision. Foundation is counted separately from the seven candles. |
| Money underway | Two gold candles, Continue on Money, one weekly task card. Recording a quote and marking numbers reviewed are separate actions. |
| Money reviewed | Three of seven lit. Business and its 04 label move to the left. Business receives Start. Earlier chapters remain reachable. |
| Supplier task queued | A neutral Vendors pillar gains an amber flame. The scheduled row appears below. Queuing alone leaves focus in place. |
| Supplier task opened | The existing task sheet opens for that exact record. Vendors receives Continue on return. |
| Menu reopened | The launch window offers a review pill. It returns to Review menu. Quotes and payments retain their evidence, and the existing menu projection guard remains in force. |
| All seven complete | Four launch chapters remain visible, seven of seven are counted, and the full-width Blueprint action opens its existing preview. |

[Card 2 and Card 3](builds/87/Today-before-after.png) · [Card 7](builds/87/Card-7-Blueprint.png)

The hero is 356 px high. The 430 px Home shell stays centered on desktop. The weekly card can grow with real content or larger text. At the same width and task list, the window transition keeps the task's checkbox, guidance, header, hero title, Blueprint and navigation at the same vertical positions.

## Claude's engine review

1. Start from this build on the shared test branch. Review `engine/parts/candles.js` and the `homeJourney` projection. Existing consumers still read `candles` and `candleFocus`. Check empty, optional, credited, waiting, carried and completed launch tasks against real plans.
2. Check reopening Menu and Services independently and together on a saved practice and a second device. An explicit Menu unlock records a flag in the existing plan blanks. Existing reviews provide a fallback for older plans. Evaluate what can be recovered from a legacy plan that never retained a lock date.
3. Chapter focus, browsing and the last task opened are device navigation preferences. Confirm whether a future cross-device resume needs its own persisted field. A queued supplier task should never take focus by itself.
4. Money lights through its existing reviewed-snapshot rule. Test a missing figure, a saved quote, a paid receipt and a stale review. Keep the distinction between current PDF preview eligibility and the seven-of-seven completion celebration. Check the same receipts after unlocking and relocking Menu.
5. Verify that each weekly row opens one actionable record. The catalog already has separate business registration and EIN steps. Supplier guidance uses the generic document prompt until a supplier-specific verified requirement is available.
6. Keep custom tasks, the ten-habit safety review and billing on their respective work lists. Record findings and proposed fixes against this baseline, then integrate and retest on the same test branch.

ChatGPT owns the Home interactions, screenshot comparison and browser checks. Claude reviews engine behavior and proposes corrections. Luis reviews the integrated experience on test before promotion to the stable app. The next sprint begins after the Home review.

## Reproduce the proof

Run `npm test`, `npm run guide:check`, `npm run parts:check` and `npm run release:check`. With Chrome and Playwright installed, run `node tests/browser/home-stairs.cjs`. Set `MM_SCREEN_DIR` to an existing folder to capture the three rendered states. It uses the real engine with a synthetic founder and locally served application assets. The saved-practice recovery check is in `tests/browser/practice-recovery.mjs`. Live email delivery and cross-device stage verification require the configured test environment.

