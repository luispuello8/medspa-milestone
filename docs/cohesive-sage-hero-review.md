# Cohesive sage hero and plan handoff

Founder-approved design update: maintain the headline, layout and text-message conversation. Replace the large arrow and floating “Your clear plan” badge with a brief golden light that arrives at the staircase logo. Give the staircase/star a visible gold glow, not a continuously pulsing decoration. Keep the illustration complete without JS and under reduced motion. Word, Excel and Notes cues are recognizable illustrative interfaces, not integrations, partnerships or actual pricing. Keep them subordinate to the phone and tablet.

Shared palette: primary sage #64795D, hover #506449, selected #E8EEE4, ivory #FAF7F2, warm white #FFFDF9, text #35332E and champagne #C9A05F. All landing entry CTAs use the same sage action. App primary and secondary actions remain visually distinct. Gold stays for milestones; blush for supporting/warning surfaces. Calculated white-on-primary contrast is 4.74:1.

Assessment opens as a modal, but when the same plan has been saved, completion sends a same-origin, source-checked message and the parent navigates once to /assessment. No reveal-confirmation screen, second assessment or second plan. If local persistence fails, expand the existing live frame instead of reloading it. Existing local progress and sample separation remain in place.

## Verification and handoff
18 source/simulated modal checks passed before the small re-open fallback refinement; JS syntax checked afterward. Need actual desktop/mobile rendering, keyboard, reduced motion, no-storage flow, replay, CTA color and cache review. This PR branches from master; PR #13 has separate unmerged completion/state-selector work. Reconcile those changes with this no-extra-confirmation direction before publishing. Do not deploy an unreviewed branch to production. Email report, online access and final app workflows are separate milestones.
