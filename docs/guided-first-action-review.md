# Guided first action — review handoff

Updated 2026-11-29. This records the source changes and checks for the `chatgpt/guided-first-action` review branch. It does not establish a production deployment.

## Intended experience

The assessment leads to a compact personal summary, a three-step path, and one useful action. The owner should recognize what she has already done and know where to begin. The full workspace remains available through a secondary action.

The summary recognizes the selected stage, services, intended state, existing space, recorded room items and named practice platform. It shows one current step with a reason; the following steps expand on request. Existing tools remain visible as things to review. Comparison options are not connected services or endorsements.

The founder refined the first experience during review: introduce money later. Initial onboarding omits the budget question and cost priority choice for new profiles. Previously recorded budgets and priorities remain valid. The guided path defers cost entry, rent comparison and device quote tasks, without marking them complete or treating them as satisfied prerequisites. Optional cost planning remains in the full workspace. General estimated ranges will need maintained sources and assumptions; this pass does not insert invented ranges.

The optional cost action records a real amount in the same workspace used by Costs. It accepts monthly, quarterly or annual bills and distinguishes an estimate, written quote or actual bill. Its confirmation shows the entered bill, any monthly equivalent, and the partial monthly total. Adding one expense does not mark the whole costs task complete. Blank amounts remain unknown; an intentional zero is valid.

Each completed assessment step now illuminates the ascending stairs with a traveling gold highlight and a warm halo. The final star has a fuller glow. The controls do not wait for animation; reduced-motion styling keeps a steady highlight. Operating practices receive optional next-milestone wording instead of being asked when they will open.

Other guided steps save a concrete question, action or follow-up date. Saving a follow-up and marking preparation done are separate actions. When the state or services are still undecided, the guided step asks for the actual answer; checking a task cannot resolve that missing information.

## Continuity and save behavior

- Personal answers and work retain the existing `mm-launch-preview-v2` key. The illustrative practice uses `mm-launch-sample-v1`; `mm-launch-mode-v1` records which experience to reopen. Sample edits, resets and reloads preserve the separate personal state, including local-only notes.
- A partial assessment can enter the example and return to the same question. The example is visibly labeled, has its own downloaded report filename, cannot produce an online snapshot, and cannot overwrite personal work through the restore bridge. An identifiable legacy example is moved out of the personal storage slot; work already overwritten by an older version cannot be reconstructed.
- Sample mode hides and guards online saving, reopening, sign-out, checkout and optional-email controls. An explicit saved-link replacement confirmation can leave the sample and then open the saved personal version.
- Cost drafts are kept locally while typing and when switching cost categories. A saved first action and its confirmation survive reload. When browser storage fails, copy distinguishes the current session from durable local storage.
- The optional online service retains its existing endpoints, security checks, test checkout and marketing behavior. Supported structured records can be saved online; notes, custom tasks, and supplier or provider names remain local. The flow makes no automatic cross-device save claim.
- If a link was successfully claimed but loading the plan fails, retry requests the plan again without reusing the consumed token. An expired or invalid link also has an explicit **Continue with this browser’s plan** exit. That exit preserves local work and reads only optional session metadata; it neither restores a saved snapshot nor sends another claim.

## Completed verification

`node --test tests/*.test.mjs` passed **36 tests, 0 failures** on the combined source. The tests use actual model/application scripts with simulated DOM, storage and network adapters. They do not send email or make live service changes.

| Area | Evidence |
| --- | --- |
| Personalization and ordering | Eleven guided-model tests cover differing stages/priorities, real assets, multiple services, unknown answers, immutable roadmap previews, prerequisites, cost normalization, optional milestone wording and monetary work deferred without completion. |
| Local interaction and continuity | Thirteen guided-state tests cover partial/full personal state preservation, sample reload/migration, bridge guards, focused actions, annual/quarterly amounts, unknown versus zero, drafts, actual state/service answers, prerequisite blocking, future-task notes, unavailable storage and API compatibility without writing an unasked budget answer locally. |
| Email-link recovery and sample isolation | Seven plan-access tests cover consumed-link retry, expired-link exit with local work preserved, confirmed sample exit, session and checkout guards, offline fallback and personal-only email save. |
| Existing behavior | Five existing workspace tests cover costs/personalization, allowlisted snapshots/access, sandbox/consent guards, itemized subscriptions and follow-up restrictions. |

JavaScript syntax checks on the changed app and access scripts, and `git diff --check`, also passed. During review, the future-task notes form was fixed to save planning notes without bypassing completion prerequisites. The guided service chooser received scoped checkbox sizing and large clickable labels.

**Observed in the browser:** a partial personal assessment survived entering the example, reloading and returning to the same selected answer. A complete profile with multiple services, existing space, Square and a treatment chair produced matching recognition. Recording fictional annual insurance of $1,200 produced $100 per month, a partial total and preserved completion after refresh. Native validation blocked a blank required amount and focused the field. Rendered desktop and 390px/320px frames were inspected; the completion amount spacing, mobile wordmark layout and service-checkbox sizing were refined. The final assessment sequence omitted budget, used next-milestone wording for the operating practice, and returned to a nonfinancial starting step. Saving a concrete review question produced a saved-action confirmation. The completed staircase visibly retained the fuller gold glow.

These observations do not establish full assistive-technology support, PDF rendering or a functioning online save service. Reduced-motion rules were inspected in source; a real device preference and full screen-reader session were not exercised.

## Focused product review

Review `/assessment.html` from the branch preview. Keep the approved homepage as the entry point when checking the complete journey.

1. **An owner with an existing setup.** Choose technology or purchasing, a practice that is preparing to open or already operating, a state, skincare, an existing space, a treatment chair and an existing booking system such as Square. Finish the assessment. There should be no budget question. The summary should recognize those choices, keep the platform, explain one nonfinancial starting action and disclose the following steps without a long initial report. Watch the stairs glow after Continue and the star glow at completion.
2. **Costs when the owner chooses.** Use **View my full plan**, open **Costs**, then select **Add a cost with guidance**. Enter the fictional test amount `$1,200` for annual insurance and expect `$100 per month`. Both the guided form and existing cost disclosures use the same data. Expect a partial total and other amounts still unknown. Reload and review the same record. Returning to the initial path must not imply all costs are complete or force another bill entry.
3. **Draft and unknown handling.** Begin a second cost, type an amount, change categories and return. The draft should remain. Reload before saving and check again. A blank required amount must not create a zero record; an explicitly entered zero can be saved. On a phone, typing and expanding the optional date field should not repeatedly rebuild the form.
4. **An owner still deciding.** Complete an assessment with state and services undecided. The first step should ask for a real state. The next should let the owner select multiple services, revealing the equipment question for microneedling. Updating the answers should change the same plan and cost categories without implying professional clearance.
5. **The next steps have real dependencies.** On a room-purchasing path, expand a future step and open it before its prerequisites are done. Expect a short prerequisite view, with links to those steps. Saving a question is progress but must not complete the requirement. In the full workspace, notes for a future task should still save.
6. **The example respects personal answers.** Start a fresh assessment, answer several questions, then select **Skip questions · Explore a starter plan**. Work within the labeled example and reload. Return to personal answers; the prior answers and question position should remain. Use separate test profiles/browser storage when checking a fresh assessment so existing work is not cleared casually.
7. **Presentation and access.** Check approximately 320–390px mobile widths and desktop, visible keyboard focus, answer selection, expanded future steps, service checkboxes, a date field and completion screens. Check the reduced-motion preference. There should be no horizontal overflow or mandatory animation delay, and the large primary action should remain easy to identify.

Saved-link cases are currently covered by mocked recovery tests. Test them against a configured staging service only with an authorized test address and test data. A static preview may correctly hide online access when its optional service is unavailable.

## Remaining boundaries

This pass provides the personal first-use journey and local execution foundation. It does not connect practice vendors, procure supplies, authorize treatments, verify state requirements, create a cash forecast or complete the commercial product. Professional confirmations and final operating decisions remain external.

Actual email delivery, Turnstile behavior, D1 migrations, authenticated cross-device restore, Stripe sandbox lifecycle and follow-up delivery were not exercised by these automated checks. There were no server changes, live payments or marketing sends in this pass. Deployment and live-site review must be reported separately from source completion.

The next founder review phase is the result page and report: one emailed PDF explaining the profile, recommended steps and why, reflected by the same interactive plan in the app. Optional digital setup consultation is a proposed downstream offer; broader business consultation and pricing remain undecided. Email PDF delivery and that offer are recorded in the product brief, not implemented in this pass.
