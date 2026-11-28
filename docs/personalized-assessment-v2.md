# Personalized assessment → own practice workspace (preview v2)

## Founder direction
The assessment is both recommendation and onboarding. Every answer should improve the free guidance or configure the same workspace. We sell clarity and execution, not a generic demo. Read the latest outcome-first alignment in PRODUCT-BRIEF.md before expanding this work.

## Review this version
Open /assessment.html on a local static preview of this branch. Do not replace the approved homepage CTA until the production personalized path is ready. The existing homepage and sample demo are unchanged. The implementation reuses the previous browser-local launch workspace and adds the personalization layer.

### Implemented
- One question at a time, warm light cards, adaptive follow-ups, progress indicator, service multi-select (Still deciding is exclusive). Profile includes stage, intended state, role, team, existing room items, supplier progress, tools, named existing practice platform, budget and opening goal.
- All answers populate the same workspace. On completion, the first view is the personalized plan inside the application, not a standalone generic report.
- Service-specific purchasing and review tasks, existing equipment recognition, existing software review, basic team tasks and relevant cost categories.
- Costs include startup, monthly overhead, and service-related recurring items. User-entered estimates, quotes, or actual amounts; blank amounts remain unknown. Microneedling device ownership changes the upfront line; pack price × the owner's estimated monthly pack purchases produces a monthly planning amount. No clinical usage instructions, prices or treatment quantities supplied.
- Purchase records feed the opening-cost summary; owned/skipped items are excluded from prospective costs. Avoid duplicate expense entries. Monthly equivalents are not a dated cash forecast.
- Edit answers with prefilled values; affected completed tasks reopen for review, unaffected work remains. Cancel restores previous answers. Inactive service cost records are excluded from totals but retained locally.
- Consolidated free web result and downloadable PDF snapshot, including the current cost summary. This is a browser-local preview with no login or payment. The new storage key is mm-launch-preview-v2; older preview data is separate and not migrated.
- Lightweight fade/slide styling with reduced-motion support.

### Checks completed
JavaScript source compilation, eight initial model assertions (profile variants, exclusive choice, existing software, costs, owned device, removed service and reconciliation), and simulated DOM/event tests (assessment completion, cost entry, same totals on results, saved task, reload, service removal and unchanged task progress). Simulated tests are not real browser layout/accessibility testing.

### Remaining
Real browser testing at mobile/tablet/desktop widths, keyboard and reduced-motion tests, PDF rendering/printing, reviewed vendor/product catalogues, model-specific equipment and software capability guidance, state-specific reviewed rules, finer cost and quote provenance, inventory and payment timing, email design/delivery, secure cross-device access, account and paid entitlements. No production readiness, complete cost estimate, professional approval or legal compliance claim. Do not collect patient data.

### Acceptance test for the next review
1. Open assessment, choose facials and microneedling, a prospective device, and an existing practice platform.
2. Complete the questions; verify the personalized workspace and that the platform is retained.
3. In Costs enter a fictional pack quote of $120 and three packs/month; verify $360/month in both Costs and My plan (test inputs only).
4. Mark an unrelated task complete, reload, confirm progress remains.
5. Edit the assessment to remove microneedling, confirm its active cost/task rows disappear while the unrelated completion remains. Restore the service, check prior records and review outstanding quotes.
6. Test both device ownership alternatives, empty vs explicit zero, cancel edits, existing purchases, and no horizontal overflow. Verify the PDF and existing homepage demo remain usable.

No deployment performed.

## Founder refinement — compact assessment and operating costs
The owner wants a sleek, short visual experience, not a full-page questionnaire or a long wall of results. Use the branded ascending stairs to make assessment progress visible. Each completed step illuminates more of the gold staircase; the destination star lights at 100%. Adaptive question counts are reflected in the visible progress. Respect reduced motion. The website itself remains unchanged.

Implemented in the same PR: a compact light assessment frame (max 640px), two-column choices when space permits, animated progress with accessible values, a smaller results screen with one next action and direct links to purchases, digital foundation, roadmap and review questions. All recommendations remain available in a single expandable section and the downloadable PDF. Cost editing uses expandable rows rather than a long wall of forms.

Monthly overhead rows now support monthly, quarterly and annual bill frequencies, with a separately recorded optional payment date. The summary normalizes recurring commitments to monthly equivalents. The Costs and Today screens list the next recorded payment dates and actual bill amounts (or an estimated monthly purchase amount for pack-based entries). Blank remains unknown; explicit zero is allowed. No automatic recurrence, payment processing, reminders or cash-flow forecast is implemented.

Additional checks: four model conditions (annual bill normalization, full bill amount and due date, explicit zero, owned device exclusion) and 13 simulated UI assertions passed on the revised version, covering assessment staircase progress, exclusive choices, result tiles, shared cost totals, annual billing, Today payment visibility, persistence and service removal. These are simulated event/markup checks, not visual browser tests. Browser layout, keyboard, PDF rendering and reduced-motion visual checks are still required before release. Secure cross-device accounts, email, verified recommendation catalogue and paid access remain outstanding.

For the next development phase: connect secure plan persistence, transactional results email and opt-in segmented follow-ups, then paid entitlements; build out reviewed supplier/device/software catalogue and state-specific question pathways. Keep the recommendation output free and transparent. Do not describe the current preview as the completed paid product.
