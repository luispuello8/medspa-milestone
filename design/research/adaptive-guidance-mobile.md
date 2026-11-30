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
