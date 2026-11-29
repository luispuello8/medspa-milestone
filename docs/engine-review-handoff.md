# Claude review handoff — Medspa Milestone launch engine

**Prepared:** November 29, 2026

**Branch:** `chatgpt/launch-companion-engine`

**Base:** `master` at `be18139e84e2a5f5d2f2a76af648dd23cf8cafc1`

**Status:** Implemented for review. Production deployment and real email delivery have not been performed by this build.

## Start here

Read `AGENTS.md`, `DESIGN-SYSTEM.md` and the latest section of `PRODUCT-BRIEF.md`, then review the diff from the base above. The founder asked us to build the engine and have Claude review it afterward. Keep the accepted homepage, hero, eight-screen initial consultation and light brand direction. The product is a launch companion with regulatory awareness. It helps owners make decisions and track progress; it does not determine clinical or legal permission.

The core business outcome is: **she understands her next step, sees why it fits her circumstances, and can carry it into action without starting again.** The report and the app are two presentations of that same plan. Detailed costs belong in the workspace, after the first useful result. Affiliate revenue never enters selection or ranking.

## What this branch implements

| Layer | Implementation | Main files |
| --- | --- | --- |
| Knowledge | 83 published records, ten libraries, source metadata, review dates and immutable releases | `knowledge/records/`, `knowledge/manifest.json`, `knowledge/releases/`, `public/launch-knowledge.js` |
| Engine | Pure deterministic plan, priority, dependencies, scoped confirmations, source trace, coverage and expense calculations | `public/launch-engine.js` |
| Existing app integration | Maps current assessment/work into the canonical plan; preserves compatible form/state behavior and legacy progress | `public/launch-engine-adapter.js`, `public/launch-app.js` |
| Presentation | Coverage disclosure, grouped confirmation topics, task guidance, expense entry and soft brand styling | `public/launch-engine-view.js`, `public/launch-engine.css`, `public/launch-onboarding.js` |
| Report | Eight branded sections, embedded fonts, safe wrapping, links, QR and local download | `public/launch-report.js`, `public/launch-pdf.js` |
| Requested email | Server-generated PDF attachment, bounded snapshot sanitation, authenticated report endpoint | `server/plan-worker.mjs` |
| Maintenance | Compiler, reproducible example, tests and local static preview | `scripts/`, `tests/`, `package.json` |

No framework, package dependency or application build step was introduced. The existing model is retained for mature input/form helpers. Its recommendations are adapted to the canonical engine instead of maintaining a second final recommendation or cost calculation. The Worker imports the same pure modules used by the browser.

### Customer flow

1. The existing homepage CTA opens the eight-screen assessment. Previously saved work remains available.
2. Completion reveals recognition, one starting priority, the reason for it and **Open my action plan** before the longer recap. Optional email saving follows the useful result.
3. The populated workspace offers the roadmap, equipment/suppliers, digital foundation, costs and professional-confirmation topics. An undecided answer does not trigger a surprise questionnaire before entry.
4. Owners can record progress, confirmations and expenses. Relevant changes request a fresh review while preserving history. Research remains explorable; recording a commitment with open confirmations asks once for that exact context.
5. The downloadable report uses the same canonical priority, questions and amounts. In a configured backend, the existing requested-email flow attaches a server-generated copy and a private return link.

The report's stable URL and QR lead to the ordinary assessment/return entry. They contain no login token. The private email link controls access separately. A canonical hash is a content identity, not an authorization mechanism.

## Important correctness decisions

- **Unknown remains unknown.** Missing amounts do not become zero; an unknown state is not treated as every state; an undecided service does not populate every specialty's shopping list.
- **Ownership, suitability and running cost are separate.** An owned chair avoids an unneeded purchase recommendation. An owned device still needs exact-model checks and recurring consumable/service quotes.
- **Completion is not professional approval.** Confirmations carry the question version and relevant state, role, service, location, asset or subscription context. A task checkbox cannot manufacture a professional confirmation.
- **Existing work is acknowledged.** Reviewed business setup, secured space, supplier accounts and an existing booking tool produce matching narrative variants in the canonical plan. These variants do not automatically complete tasks.
- **Expense semantics are explicit.** Annual and quarterly bills have monthly equivalents, while the original bill is retained. Per-use entries need volume. Separate expense instances add; competing quotes do not all become spending. Itemized software replaces its prior aggregate in totals without deleting that recorded aggregate.
- **Changes preserve financial history.** Removing a service keeps actual opening spending and accepted continuing obligations. An old recurring bill is history unless it represents an ongoing commitment. Only included lines contribute to current totals.
- **Current vendor choices are not confirmed capabilities.** Fit is checked against all selected service families and the role. The selected brand/tier must still be verified. The pilot does not contain model-level device endorsements or numeric vendor price claims.
- **Browser and backend share normalization.** The cloud snapshot retains scoped progress and business expenses, strips private working notes, and produces the same canonical hash for the same inputs and report date.

## Pilot knowledge scope

The active snapshot is `2026-11-29.pilot.3`. Its published counts are six service records, twelve milestones, seven equipment categories, two suppliers, three technology options, thirty-three cost definitions, thirteen confirmation topics, six resources, zero warnings and one explicit unresearched coverage fallback.

Skincare/facial business preparation and generic microneedling preparation have useful pilot guidance. Detailed injectable, laser/energy-device and body-treatment guidance is explicitly unsupported. There are **zero researched state clinical domains**, **zero numerical reference prices**, and **zero preconfirmed subscription entitlements**. The draft warning template is excluded from the customer bundle. A directory source check does not mean each state's rules were researched.

Reviewable JSON is the authoring surface for this release. The compiler rejects missing references, invalid dates, unsupported contracts, circular dependencies, inadequate evidence and unsafe release mutations. Published content has sources and review dates; automatic AI drafting/publishing, monitoring and an administration dashboard are not implemented. See `docs/knowledge-maintenance.md` for the maintenance workflow.

## Run and inspect

Use Node 20 or later:

```bash
npm test
npm run knowledge:check
node scripts/build-reference-report.mjs --as-of 2026-11-29
npm run dev
```

The preview serves `public/` at port 4173 by default, supports `/assessment` as well as `/assessment.html`, and accepts `PORT` if needed. Its `/api/` responses report that the backend is unconfigured; it does not pretend email or online saving succeeded. Use the established Worker environment for backend integration checks. Do not change domains, access settings or credentials to make a static preview look live.

The reference inputs are `docs/examples/emma-profile.json`; output is `docs/examples/emma-launch-plan.pdf`. Emma is fictional. Her $1,200 annual insurance plus $150 monthly software produces **$250 known monthly equivalent**, clearly a partial total. The report does not invent the cost of her treatment space or device. Its example return address is not a functioning customer login.

### Verification performed

- Final full suite: **124 tests passed, 0 failed, 0 skipped**. The knowledge check validated all 83 published records, excluded the draft warning and reported no reviews due on the snapshot date. Changed JavaScript syntax checks and Git whitespace checks passed.
- Full repository tests cover the existing model and state behavior, canonical engine, knowledge/compiler, actual assessment script order, workspace event handlers, PDF structure and server delivery paths.
- Regression scenarios include the native state picker, exactly eight screens, direct entry to the plan, incomplete answers, sample/personal separation, preserved local notes, contextual re-review, one-time commitment prompts, extra expenses, software aggregation, owned items, removed-service costs, missing confirmations and a failed knowledge load without lost answers.
- Server tests cover bounded input, account isolation, sessions, CSRF/origin checks, revision conflicts, requested-email attachment creation and mocked provider/network failure cleanup. **These tests send no external emails.**
- The eight-page fictional PDF was parsed, measured, rendered and visually inspected. Text fits within page bounds; QR matrices were compared with an independent encoder. Long reports can continue beyond eight physical pages rather than clipping information.
- The live desktop homepage-to-workspace route and the plan, costs and documents screens were visually inspected. The final eight-screen completion was also exercised without changing saved answers: the starting priority and action-plan button appeared before the recap, and the button entered the workspace directly. The accepted landing source was preserved.

The exact final suite result is recorded in the pull request. Test counts are evidence of exercised cases, not a completeness claim.

## What Claude should review first

1. **Plan consistency and migration:** inspect `buildPlan`, adapter normalization and existing-progress migration. Confirm meaningful changes reopen review without erasing decisions, notes or expenses. Check ambiguous multiple-asset transitions conservatively.
2. **Financial edge cases:** inspect ownership transitions, multiple instances, current/expired quotes, service removal, software itemization and incomplete totals. Confirm the report and app present the same included amounts and original billing cadence.
3. **Authentication and email boundary:** inspect `cleanSnapshot`, session-authenticated `/api/plan/report`, the existing request/reopen paths and failure cleanup. Keep login tokens out of the PDF and private notes out of cloud exports. Do not infer account security from plan hashes.
4. **Scope and wording:** confirm a coverage gap cannot look like permission; vendor descriptions are not subscription entitlements; no affiliate field influences ranking; unknown inputs do not produce invented research.
5. **Visual completion:** test at phone and tablet widths, particularly the first result viewport, native state selection, confirmation disclosures, expense forms and the transition into the action plan. Preserve the existing brand and useful first action.

## Remaining release work and boundaries

- **Manual mobile/tablet QA is still open.** This environment's managed browser blocked its mobile-testing controls. Desktop inspection and automated flow checks are not a substitute for that visual gate.
- **Real delivery is still open.** Verify sender configuration, provider acceptance, inbox receipt, attachment opening, real QR scanning, private-link claim and cross-device return in the configured environment. Existing D1, origin, Turnstile, rate-limit and Resend settings are still required. No migration/configuration/production deployment was performed here.
- The current assessment does not collect an exact physical address, every device model or a verified subscription tier. The engine's richer context support does not create those missing facts. Add focused workspace editors when needed; do not expand the initial eight screens.
- Detailed state/specialty research, delivery retry history, proactive reminders, a knowledge administration screen, analytics and a complete verified paid experience remain future work. The user has not approved a new price or finalized the paid offer.
- No real customer record is included in the branch. No marketing message, consultation booking, live purchase, production merge or deployment is part of this handoff.

Report concrete findings against this implementation and propose the smallest necessary corrections. The engine and the accompanying report now exist; review the working slice before expanding it into a nationwide authority or a much larger unmaintainable content project.
