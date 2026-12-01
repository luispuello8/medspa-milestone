# Medspa Milestone: code, checks and deployment

Read [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md) first. This page is the map of the code and the routine for checking and publishing it.

## How it is built

A static site with no build step and no runtime dependencies. Plain HTML, CSS and JavaScript in `public/`. An optional Cloudflare Worker in `server/` adds saved plans and email; it runs on staging only.

| Part | Files |
| --- | --- |
| Landing page | `public/index.html`, `brand-cohesive.css` (shared tokens), `hero-story.*`, `landing-bridge.*`, `audience-reveal.js`, `tool-hooks.js`, `assessment-modal.*` |
| Assessment and workspace | `public/assessment.html`, `launch-app.js` (state, screens, actions), `launch-onboarding.*`, `launch-personalization.js`, `launch-model.js`, `launch-vendors.js`, `launch-*.css` |
| Plan engine | `public/launch-engine.js` (pure; see [docs/engine-contract.md](docs/engine-contract.md)), `launch-engine-adapter.js` (maps app state to the engine), `launch-engine-view.js` |
| Inventory | `public/launch-inventory.js` (pure logic); photos live in the browser's IndexedDB via `launch-app.js` |
| Guide layer | `public/launch-guide.js` (pure logic), `launch-guide-view.js` and `launch-guide.css` (screens), `knowledge/guide/guide.json` (content) compiled by `scripts/compile-guide.mjs` into `public/launch-guide-knowledge.js`. See [docs/guided-app-plan.md](docs/guided-app-plan.md) |
| Knowledge | `knowledge/records/*.json` are the source. `scripts/compile-knowledge.mjs` compiles them into `public/launch-knowledge.js`. See [docs/knowledge-maintenance.md](docs/knowledge-maintenance.md) |
| Opening guide PDF | `public/launch-guide-report.js` (page model) and `buildGuide` in `launch-pdf.js` |
| Report | `public/launch-report.js`, `launch-pdf.js`. See [docs/report-delivery.md](docs/report-delivery.md) |
| Server (staging only) | `server/plan-worker.mjs`, `plan-email.mjs`, `server/migrations/`, `public/plan-access.js` |
| Reference fixture | `docs/examples/` holds the fictional Emma profile, PDF and email used by tests and previews |

## Checks

- `npm test` runs the whole suite (180 tests on November 29, 2026). It must pass before any merge.
- `npm run knowledge:check` and `npm run guide:check` confirm the compiled bundles match their sources. After editing `knowledge/guide/guide.json`, run `npm run guide:compile`.
- Knowledge records are released as immutable snapshots: change a record, raise its version, give the manifest a new id, then run `node scripts/compile-knowledge.mjs`. Knowledge files are pinned to LF line endings in `.gitattributes`.
- `npm run dev` serves a local preview on port 4173. Its `/api/` answers say the backend is not configured; it never fakes saving or email.
- For any screen change, look at it in a real browser at 375 px, a tablet width and desktop. Check for sideways scrolling and console errors. Walk the assessment to the end at least once.
- Windows note: normalize CRLF to LF before scripted text replacements.

## Environments

The rules for all three are in [docs/working-agreement.md](docs/working-agreement.md).

| Environment | What it is |
| --- | --- |
| Production | Worker `medspa-milestone`, serving `medspamilestone.com` and `www`. Live it is still static files only. On the branch, `wrangler.jsonc` adds the saved-plan API and the database `medspa-milestone-plan`; see [docs/production-accounts.md](docs/production-accounts.md). |
| App | Worker `medspa-milestone-app`, serving `app.medspamilestone.com` (`wrangler.app.jsonc`). Created November 30, 2026 at the founder's request. Its home address opens the app. Deployed from the working branch with `wrangler deploy -c wrangler.app.jsonc`; deployments are tagged `published-app-YYYY-MM-DD`. Saved plans by email are off until the Turnstile key and secrets are added (see the comments in that file). |
| Test | https://test.medspamilestone.com. Worker `medspa-milestone-plan-staging` with its own D1 database, email and bot protection (`wrangler.plan-staging.jsonc`). The latest integrated application. Deployed by pushing to the `test` branch. Formerly called staging; see [docs/staging.md](docs/staging.md). |

## Branches and publishing

- `master` is the default branch and matches the marketing website after each publish. `test` is the integration branch and matches test.medspamilestone.com. `app` matches app.medspamilestone.com.
- A push to `test` deploys to the test address through `.github/workflows/deploy-test.yml`. Either assistant may do it without approval. The app takes only a build the founder accepted on test.
- Do work on a branch and open it for review. Never push to `master` directly, never force-push.
- Publishing happens only when the founder says "publish" for that specific change. Approval does not carry over to the next change.
- The routine: fast-forward `master`, run `wrangler deploy` from this folder on the founder's computer, verify both domains, then add a `published-YYYY-MM-DD-name` tag to the deployed commit. Run the push, each database migration and each deploy as separate commands.
- Ask the founder before creating a hosting project, changing a domain, or changing stored data shapes.
- Secrets are typed by the founder into the Cloudflare dashboard or `wrangler secret put`. They are never pasted into chat or committed. The repository is public.

## Boundaries

The site gives planning guidance. It does not collect patient records and does not certify legal, clinical, tax or regulatory compliance. See the rules in the brief.
