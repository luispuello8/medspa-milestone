# Medspa Milestone

Read [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md) first for the customer, business model, product scope, and open decisions. This file covers implementation and deployment.

## Product and current implementation

**Integrated review follow-up — November 29, 2026:** Continue from `chatgpt/plan-review-followup` and [its handoff](docs/plan-review-followup.md). It is based on Claude's corrected `claude/review-pr19` branch and already includes PR #20's presentation changes. The original PR #19 remains a separate, unmerged draft. Keep source, staging and production status distinct.

**Current engine review — November 29, 2026:** `chatgpt/launch-companion-engine` adds the canonical planning engine, a sourced 83-record pilot, the workspace adapter, context-specific confirmation tracking, honest expense totals, and a branded eight-section report with a requested-email attachment path. Start with [the review handoff](docs/engine-review-handoff.md). The older implementation descriptions below are historical. No production deployment is established by this branch.

The project still has no application build step or new runtime dependencies. Use `npm run dev` for the local static preview (default port 4173), `npm test` for the complete test suite, and `npm run knowledge:check` for immutable knowledge validation. The preview supports extensionless `/assessment` routing; its `/api/` responses clearly report that the backend is not configured. It does not simulate successful saving or email. Generate the fictional reference report with `node scripts/build-reference-report.mjs --as-of 2026-11-29`.

**Customer experience follow-up:** `chatgpt/launch-experience-polish` is based on the engine review commit and adds a compact mobile workspace header, a branded report email, and refined PDF presentation. See [the experience review](docs/experience-review.md). The local `/__review/` page provides fictional plans in isolated browser storage and 320, 390, 768 and 1280 pixel frames. These browser layouts were inspected; physical-device interaction and real email-client/inbox/return-link checks remain required before release. Deployment identity, domains, credentials and the existing publishing workflow are unchanged.

**Current development branch note — November 28, 2026:** The `chatgpt/personalized-assessment-v2` branch and its focused `chatgpt/guided-first-action` review branch contain the real assessment/workspace and optional plan-access backend. The early implementation description below is historical. Read the current implementation review in `PRODUCT-BRIEF.md` before assuming the assessment is still only planned. Source changes are not evidence of deployment.

The guided review touches `public/launch-personalization.js` (recognition, readiness, roadmap), `public/launch-onboarding.js` and `public/launch-onboarding.css` (summary and guidance), `public/launch-app.js` (state and actual first actions), and `public/plan-access.js` (optional online return flow). The homepage is preserved. Run `node --test tests/*.test.mjs` for the model, local-state, and plan-access regressions. Server checks remain separate from static review hosting.

Medspa Milestone helps prospective independent medspa owners work through the decisions involved in opening a practice. The approved homepage promise is “Open your own medspa with confidence.”

This repository currently contains a static marketing website and an interactive sample practice, Willow Aesthetics. The four demo journeys cover location, treatment-room purchasing, supplier preparation, and technology. They save sample decisions in the visitor's browser under `mm-demo-plan-v1`.

The free assessment is marked as opening soon. The earlier $99 offer was reopened by the founder; the homepage now says pricing to be announced. This repository does not implement checkout or the paid product. Preserve the distinction between displayed copy, current product decisions, and implemented functionality when making changes.

## Design decisions

- Preserve the warm ivory, champagne, blush, espresso and sage palette. The latest brand direction replaces the literal trophy with recognizable ascending hand-drawn stairs and a restrained gold star/orb; use the current mark consistently. See the latest founder alignment in PRODUCT-BRIEF.md. The landing page has been accepted for now; prioritize the personalized product experience.
- Keep the elegant Bodoni wordmark. Use sturdier Playfair Display headings on the marketing page and Inter for working screens, questions, recommendations and controls.
- Prioritize readable instructions and one clear next action. Questions, selected answers, recommendations and next steps should be visibly distinct.
- Support phone, tablet and laptop layouts. Keep essential form controls at least 16px, body copy at 17–18px, and supporting text readable.
- Keep the demo's existing decision rules and data attributes intact during presentation changes.

## Files and checks

The current landing page also includes `public/hero-milestone.css`, `public/milestone-motion.css`, `public/milestone-motion.js` and the illustrative `public/images/hero-launch-plan.webp`. Preserve the free sample CTA until the actual personalized journey is working. The repository source does not by itself establish what is published.

- `public/index.html`: homepage and demo shell.
- `public/styles.css`: shared page and demo styling.
- `public/landing-v2.css`: homepage refinement, responsive photo cards and stronger contrast.
- `public/images/`: photographic crops from the founder-approved generated homepage reference; illustrative artwork, not photos of a real customer practice.
- `public/demo.js`: demo questions, recommendations, local state and calculations.
- `public/favicon.svg` and `public/404.html`: existing icon and fallback page.
- `wrangler.jsonc`: existing Cloudflare Worker, static assets and custom domains.

There is no application build step. A basic JavaScript syntax check is `node --check public/demo.js`.

For UI changes, exercise all four journeys, answer selection, ownership/readiness toggles, the rent comparison, save/change/reset, and state restoration after reload. Review a phone width, the tablet breakpoint, and desktop. The readability update was tested at frame widths of 320, 390, 800 and 1024 pixels plus desktop.

## Collaboration

The default branch is `master`. Before starting, inspect the current branch, working tree, and latest remote changes. Use a separate branch for each task and a pull request for review. Preserve unrelated local and staged work. Both assistants should read this document and the relevant pull request before continuing a task.

Code in a branch or a merged commit is not proof of a live deployment. Publication tags record deployments; create them only after publishing succeeds. Keep existing `published-*` tags intact.

## Deployment

The existing Cloudflare Worker is `medspa-milestone`, serving `medspamilestone.com` and `www.medspamilestone.com`. Its asset directory is `./public`, with the existing 404-page handling.

The established publishing workflow runs `wrangler deploy` from this project's folder on Lu's Windows computer, using the already-installed Wrangler executable from HomeFlow and the saved Cloudflare login. Use that known working invocation. This repository does not currently include an automatic deployment workflow.

Review and commit the intended source changes before publishing. After a successful deployment, retain its returned identifier, verify both domains, and add a unique `published-*` tag to the deployed commit. Do not change Worker identity, routes or other projects as part of a design update. Never commit credentials or authentication files.

## Product boundaries

The site supplies planning guidance and illustrative demonstrations. It does not collect patient records or certify legal, clinical, tax or regulatory compliance. Supplier requirements and practice-specific requirements need verification through the appropriate vendor or professional. The launch purchasing journey is a preparation checklist, not patient-linked inventory management.
