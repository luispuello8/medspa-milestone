# Guided, not forced: mobile experience contract

Founder direction, November 30, 2026. Companion UX proposal for review alongside adaptive-journey-contract.md. This is a design contract, not a new engine, not approval to alter saved state or production. The founder's guidance is that the product should make a complex decision feel manageable while preserving the founder's choice.

## The promise

Do the difficult thinking behind the scenes. Explain the useful conclusion in the fewest words that are still honest. The customer can act on the recommendation, see why, choose a different path, or revisit later. A recommendation is not a command or a purchase.

## One screen, one primary purpose

Today is the guide, Journey is the map of accomplishments, Practice is the evolving record of decisions. Build and Money use that same record. The staircase is accessible at all times, but avoid placing a full road, every outstanding task, supplier grids, percentages, and a competing next-action card above one another on Today.

Phone first, especially the first 320/375 px viewport:
1. A brief personal greeting and a plain-language stage sentence. No fake progress score.
2. One recommended action with an action-oriented heading, one sentence explaining why now, and one rose CTA. Show a deadline only if its basis is meaningful. If a real urgent obligation exists, surface it here rather than a decorative dashboard.
3. A quiet "Explore other options" control reveals at most two useful alternative actions at first. Full plan always remains accessible from Journey. The customer may return to the original recommendation.
4. A compact progress link to the staircase, with actual candle count and the next suggested milestone when supported. A candle count measures accomplishments, never legal/clinical readiness.
5. Show additional detail only when it answers her question; do not require an extra tap to access the explanation or a critical warning.

Progressive disclosure is not hiding material facts. Critical prerequisites, uncertainty, expiring obligations, real costs and what a commit action actually does remain visible before the action is taken. Show essential details without a carousel or expansion if they determine whether the action is appropriate.

## Decision interaction

Use a full-width focused card or an existing companion sheet, not a native confirmation dialog. An option is neutral unless the engine supplies a supported recommendation and its reason. Never manufacture a second recommendation merely to fill a layout.

Start with an understandable question, what has already been established, and the effect of the choice. Show at most two or three useful options at first when actually available, plus "Explore other options", "I have something else" or "I'll decide later" where the action permits. Keep any existing selection visible and distinguish preference from ownership or an actual order. Never preselect, auto-buy, auto-file or auto-activate a proposed option. Recommendations only help her choose.

For a consequential decision:
- "Why this fits" explains the exact facts used, in human language.
- "Before you commit" shows relevant prerequisites and uncertainty.
- "What this changes" explains the supported effect elsewhere in the plan.
- Sources, dates, detailed comparison, full costs and exceptions are available on demand. No invented comparison or amount.
- The primary action label describes the action precisely: "Save my preference", "Review the requirements", "Record my registration" or "Record my order". Do not use an ambiguous "Continue" to imply financial commitment.
- Secondary action: "Choose something else" or "Decide later" where appropriate. Saving an inquiry or preference is not completing a requirement.

A user may dismiss a recommendation without losing progress. "Not now" changes recommendation scheduling only if the engine provides a supported operation. It must never silently defer a required obligation, discard a commitment, change a service intention, or certify readiness. If no supported write action exists, provide navigation to another task instead of a fake snooze.

## When a founder is waiting

A pending external response appears as "Waiting for [specific response]" with an optional user-recorded follow-up date. Show one or two independent useful activities, such as exploring branding or comparing equipment, rather than forcing completion of the waiting task. Do not make her mark work complete just to unlock another screen.

## Before spending

Separate comparing, selecting and committing. Show recurring subscriptions as projected, not activated; show unknown costs as "To confirm". For a distant opening, explain why it may make sense to research without committing now. For a close opening, explain the remaining dependencies. Never use an arbitrary number of months as a universal legal or insurance rule. Real earlier obligations may matter at any horizon.

## Visual and interaction consistency

Use the approved V2/Candle 01 direction: warm ivory, rose primary CTA, sage for recorded/complete, champagne progress, espresso for cinematic moments. Same Inter controls, Playfair editorial headings, shared component/card/confirmation sheet style, touch targets at least 44px, form text 16px, accessible focus, reduced motion and normal scrolling. No new palette. No em dashes in customer copy. No paid commitment is implied by completing a design or planning task.

Use familiar native mobile disclosure and decision patterns, not admin dashboards, forced quizzes or hidden navigation. A founder should be able to return to any saved business asset. The shared cinematic ceremony plays only on a new, explicit completed outcome.

## Data contract seam (proposal)

All recommendation content comes from one derived MMGuide output. The screen receives the primary action, reason, meaningful time basis, optional alternatives, flags/commitment boundaries and supported action references. The renderer does not compute readiness, rank tasks, determine regulatory applicability, derive costs or reschedule anything. Use real existing state fields and action IDs. A screen never persists a second plan, decision list or progress record.

The attached standalone prototype has three fictional, prewritten fixture snapshots only. It demonstrates screen hierarchy, recommendation detail and free navigation. It performs no real calculations, purchase, legal determination or plan writes. Do not ship it as a customer page. Before implementing, map each view to the canonical adaptive engine output with Fable.

## Acceptance (design review)

At 320px and 375px, the primary action and its reason are obvious before scrolling through secondary work. At 1280px, preserve the same hierarchy; more width should not mean more competing recommendations. Every displayed control has an actual action. Check keyboard, back, cancel, focus return, long titles, screen-reader names, contrast, reduced motion, and no horizontal overflow.

A test founder opening in a year sees a useful research/feasibility action, not an invented registration deadline. A founder with established work sees her remaining actionable gap, not the first generic task. An undated explorer sees a next step without a made-up opening date. A waiting founder can choose parallel work. A founder can choose another option without losing her decisions. The UI must never show "ready to open" solely because all candles are lit.

## Handoff

Use this pattern across all future candles. Existing screens stay frozen until the canonical timing and readiness contract is reviewed. Integrate the cinematic branch separately. No production modifications, schema migration or browser validation are claimed by this design proposal.


## Product-goal review gate (November 30, 2026)

Every future screen or reference must solve a named customer problem. Visual quality is necessary but does not by itself justify a component or additional question.

| Goal | Required UI behavior | Test with a founder |
| --- | --- | --- |
| Reduce cognitive load | Today shows one recommended action and why it matters, before secondary information. | Without coaching, she can identify the next action and explain why. |
| Preserve autonomy | Other relevant actions and the entire Journey remain reachable. Choosing a different focus does not change business decisions. | She explores another option, returns, and finds her choices intact. |
| Protect capital | Inquiry, preference, planned cost, payment and activation are distinguishable. Real prerequisites and consequential costs are visible before a commitment. | She can explain whether a tap actually records or commits spending. |
| Recognize her preparation | Show relevant reported and established facts, not a generic checklist from scratch. | An advanced founder can find the missing piece without repeating completed setup. |
| Make uncertainty understandable | Plain-language reasons and current evidence; unknowns and material warnings stay visible. | She can distinguish a suggested next step from professional confirmation. |
| Reward meaningful progress | Stable candles and a consistent cinematic completion only for a newly achieved outcome. | She can return to any business asset without replaying or invalidating past achievements. |

Review of the current adaptive-today-mobile.html source: one primary action and a short explanation are present; alternate actions are disclosed on demand, focus can be changed and restored, and Journey exposes all seven milestone controls. These are prototype behaviors, not proof of production usability.

Changes required before implementing:
- Keep the five existing product destinations: Today, Journey, Build, Money and Practice. The prototype's three-destination navigation is a demonstration shortcut, not a decision to remove Build or Money.
- Preserve the approved staircase on Journey and a compact progress summary on Today. Do not replace it with a new generic dashboard or move its detailed controls ahead of the primary recommendation.
- The existing prototype CTA opens a detail sheet and then offers Make this my focus. In production use the supported engine action when the primary CTA already describes it; avoid a redundant confirmation just to read or research. Use a review/confirmation sheet when there is a consequential write or commitment.
- Use engine-provided material cautions before a commitment, not a generic warning box on every recommendation. Keep why-now and essential boundaries concise. Never bury a real warning to achieve a cleaner appearance.
- Reuse the approved application tokens and components; prototype-specific colors are not new canonical tokens.
- Test phone first at 320/375 px, plus desktop, keyboard, screen reader, reduced motion and realistic long copy. A source-code inspection or mocked event test is not a viewport/usability test.

Human validation proposal: observe an early explorer, a founder already close to opening and a founder waiting on a response. Give each a task without explaining the interface first. Check whether she can find her next step, explain the reason, distinguish exploration from spending, change focus and resume her saved work. Record misunderstandings and requests for help, not just clicks or time on screen. No private founder details in the public repository.

Mobbin reference status: an iOS coaching-home search returned candidate references, but this session could not retrieve the actual screenshots for inspection. No application-specific visual pattern has been adopted on the basis of those results. Evaluate future references one screen/flow at a time, inspect the actual visuals, and adopt only interaction patterns that pass the goal review above. Do not copy visual identities or add features simply because another app has them.

This is an acceptance addendum, not a new redesign, engine implementation or release approval.


## Reward and momentum pattern

The first ceremony remains easy to reach through a meaningful saved Vision. The recommended Identity experience can be longer because it creates a reusable brand asset. Offer immediate visual feedback as the founder chooses her name, palette, typography or logo. Incorporate useful name/domain checks at their natural moment without forcing registration or purchases. Do not add required naming questions to Candle 01.

Use small, quiet rewards for recorded work: "Your colors are saved", a visible brand preview, or "This also advances your Business foundation" when a canonical engine contribution exists. Other candles can glow softly in progress. Only a new explicit completed outcome earns a full ignition. Avoid numeric XP, streak pressure, fake progress, repeated celebration for edits, or rewards tied to spending. Retain completed candles when review is needed and show that status with text/icon. A reduced-motion view communicates identical facts without animation. Always allow an alternative action or a break.

Review question: does the founder leave the session with something useful she owns, or a clearer next step? If not, reduce the friction instead of adding rewards. The exact Identity completion rule, contribution model and UI remain proposed for engine review.

## Entrepreneurial confidence, not a game

Treat the founder as a capable adult learning the business side of her profession. Celebrate a specific true accomplishment and explain what it gives her: a service collection, a working identity, a question answered, an expense avoided when supported by facts, or a documented commitment. Prefer 'Your service collection is saved. You now have something to build around' to generic praise. A founder can be building her business before registration, but do not declare her legally registered, qualified or ready to operate merely for completing a plan. On return after a pause, show what is saved and a useful next action without guilt, lost rewards or a streak. Give confidence through clarity and ownership. Measure success by whether she understands her decisions and can take the next real-world step independently, not session length or reward chasing.

## Emotional acceptance gate for every screen

Ask what brought the founder here, what she may be worried about, what this screen actually helps her accomplish, and how she can proceed without a new uncertainty. Evaluate copy, hierarchy, imagery, animation, error handling, waiting states, saved progress, prices and handoffs together, not only the happy-path implementation. Keep a concise, factual reassurance adjacent to the relevant next action; do not flood every screen with encouragement or promise outcomes. Examples: a missing price becomes a clear request-quote action; a name conflict becomes options to explore; a delayed plan becomes a review of real dependencies rather than blame; a return after a pause shows preserved progress. A commitment is always explicit. Progress never implies permission or guaranteed opening. Review in actual founder sessions, asking her to explain her next step and its reason without coaching. Observe real comprehension, confidence, useful outcomes and willingness to pay; do not infer success from animation completion or test counts alone.
