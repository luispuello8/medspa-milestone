# Medspa Milestone

Read [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md) first for the customer, business model, product scope, and open decisions. This file covers implementation and deployment.

## Product and current implementation

Medspa Milestone helps prospective independent medspa owners work through the decisions involved in opening a practice. The approved homepage promise is “Open your own medspa with confidence.”

This repository currently contains a static marketing website and an interactive sample practice, Willow Aesthetics. The four demo journeys cover location, treatment-room purchasing, supplier preparation, and technology. They save sample decisions in the visitor's browser under `mm-demo-plan-v1`.

The free assessment is marked as opening soon. The earlier $99 offer was reopened by the founder; the homepage now says pricing to be announced. This repository does not implement checkout or the paid product. Preserve the distinction between displayed copy, current product decisions, and implemented functionality when making changes.

## Design decisions

- Preserve the warm ivory, champagne, blush, espresso and sage palette. The approved homepage refinement adds a small gold trophy above the staircase; use the same mark throughout the site.
- Keep the elegant Bodoni wordmark. Use sturdier Playfair Display headings on the marketing page and Inter for working screens, questions, recommendations and controls.
- Prioritize readable instructions and one clear next action. Questions, selected answers, recommendations and next steps should be visibly distinct.
- Support phone, tablet and laptop layouts. Keep essential form controls at least 16px, body copy at 17–18px, and supporting text readable.
- Keep the demo's existing decision rules and data attributes intact during presentation changes.

## Files and checks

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


## Launch assessment preview (separate from sample demo)

The new branch adds `public/assessment.html`, `public/launch-model.js`, `public/launch-pdf.js`, `public/launch-app.js`, and `public/launch.css`. The homepage links to the free assessment; the existing sample demo remains accessible. Storage key `mm-launch-preview-v1` is separate from the sample demo key. The PDF is generated client-side. No email, authentication, paid access or external integrations are implemented. See [docs/assessment-to-workspace.md](docs/assessment-to-workspace.md) for checks and scope. Before publishing, verify assessment flow, recommendation variants and dependencies, downloadable PDF in a real browser, mobile layout, keyboard navigation, storage and the existing sample demo.
