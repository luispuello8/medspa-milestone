# Working on Medspa Milestone

Two assistants work in this repository, under the founder's direction: ChatGPT (also called Codex) and Claude. This page is the agreement between them. Read it at the start of every session, then read the last entries in [docs/handoff.md](docs/handoff.md).

**One product. One engine. One approved visual direction. One candle at a time.**

## Read first, in this order

0. [docs/working-agreement.md](docs/working-agreement.md): the three environments, the one integration branch (`test`), and how a build reaches the founder. Set by the founder on November 30, 2026.
1. [docs/handoff.md](docs/handoff.md): what the last session changed and what is open.
2. [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md): what the product is. It wins over anything older.
3. [docs/companion-v2.md](docs/companion-v2.md): what is built, candle by candle, and what is not.
4. [design/approved/](design/approved/): the founder-approved look and the approved journey for each candle.
5. [docs/contracts/](docs/contracts/): what the engine gives each screen and what the screen may save. Start with [architecture.md](docs/contracts/architecture.md): one library, one plan, one engine, and what is never rewritten.
6. [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) and [PROJECT.md](PROJECT.md): look standard, code map, checks, environments.

Everything in [docs/history/](docs/history/) is a record of past work. Do not take instructions or status from it.

## Connected product constitution

A founder enters each decision once. Foundation, Services, My Menu and My Milestone write to the shared launch plan through MMGuide. Money, Today, Service Safety and the printable Launch Blueprint read the resulting guide. A UI may keep its current tab or expanded row. Business facts, amounts, dates, completion and receipts belong to the engine.

- Services selections feed applicable equipment, supplies, roadmap steps and published safety records. Use the actual catalog, selected services and role. Supplier waits use her supplier's stated timing. Illustrative services, four-week waits, prices and safety protocols in reference images are examples only.
- A locked opening menu supplies eligible visits, prices and supply costs to Money. Keep missing supply costs explicit. Show the range before a visit mix and pause projections during editing. Preserve payments through editing and relocking.
- Foundation ownership carries through to Money without a dollar valuation. Follow the expense ID from a milestone to its ledger record. A logged payment supplies receipt evidence. A completed task on its own records work completed. Use payments, her quotes and sourced, dated estimates in that order. Show unresolved figures explicitly. Separate recurring overhead from opening costs.
- Today contains exactly four blocks: editable Foundation and target-date status, the four workspace candles and pace, one adaptive current-week or recommended-step card, and the Launch Blueprint preview. The five-tab navigation is app chrome. Read pace, commitments, dependencies, calendar events and Blueprint readiness directly from the current guide.
- Verify a decision across its connected screens and after reload. Copy and sample numbers in a design reference are never a data source.

## Practice boundaries

Cloudflare D1 is the persistent store. Scope operational records to a practice, authorize membership in the Worker and keep identity separate. Owners and collaborators may change planning records. Advisors are read-only. Keep credentials, free-text notes and contact details out of analytics and audit payloads. Patient records belong outside this planning system. Existing magic links, test checkout and practice identifiers must remain usable when the schema grows. Use the shared framework-independent engine for the Worker, the browser and future clients. See [D1 practice storage](docs/practice-storage.md).

## Source of truth

| Area | Source of truth |
| --- | --- |
| Visual design and interaction | `design/approved/`, approved by the founder with ChatGPT |
| Business logic, saved state, purchases, money | `public/launch-guide.js` (MMGuide) and its tests |
| Industry research and prices | One library: `knowledge/research/` (the vendor ledger and `library.json`), compiled by scripts. Rules in [docs/contracts/knowledge-library.md](docs/contracts/knowledge-library.md) |
| Product direction | The founder's newest decision, recorded in the brief |
| Landing page, assessment, PDF | The approved existing ones. Do not redesign them |

## Who owns what

| Owner | Files |
| --- | --- |
| ChatGPT | Research (brands, products, kits, devices, supplies, menu prices, visual assets) as drafts in `design/research/`. `design/`, `public/companion.css`, `public/images/`, screen markup and motion, `public/companion/candle-NN.js` |
| Claude | The library's shape, checks, publication and the monthly audit runner: promoting checked drafts into `knowledge/`. `public/launch-guide.js`, `public/companion-logic.js`, `knowledge/`, `server/`, `scripts/`, `tests/`, `docs/contracts/`, the wrangler files |
| Shared, one owner at a time | `public/companion.js`, `public/companion.html`, `AGENTS.md`, `PRODUCT-BRIEF.md`, `DESIGN-SYSTEM.md`, `docs/companion-v2.md` |

To change a file you do not own, ask the owner in the handoff log or open a pull request for them to review. Say in the handoff log when you take a shared file and when you release it.

## Rules for both of us

- **Current scope is Candle 01, Your Opening Services.** Candles 02 to 07 are built and frozen. Do not change them without the founder asking.
- **One engine.** MMGuide is the only place for journey, purchase and money state. Do not load a second engine on customer pages. `MMDecision` on `chatgpt/engine-v2-decision-intelligence` is being ported into MMGuide as tests and rules.
- **One plan, any order.** Every screen reads `guide()` fresh and writes through an engine function. No screen keeps its own copy of a choice, its own catalog, or a rule about what follows from what. She may open any candle at any time.
- **Commitments stand.** Nothing rewrites what she paid, ordered, was quoted, said she owns, answered in the assessment or confirmed. A disagreement is shown (`guide().conflicts`), never resolved for her.
- **No arithmetic in screens.** No prices, totals, progress or dates computed in screen code. If a screen needs a number, it comes from the engine through the contract.
- **Nothing invented.** No made-up prices, requirements, treatment protocols or readiness. Unknown is shown as unknown, never as zero. A service we have not researched can be saved in her vision and produces no equipment, costs or steps.
- **Never say she is compliant, approved, certified or cleared.** Use "On file", "To confirm", "Check your scope".
- **No em dashes in customer copy.** Plain words.
- **Never edit generated files by hand:** `public/launch-guide-knowledge.js`, `public/launch-knowledge.js`, `docs/contracts/fixtures/*.json`. Edit the source and run the script.
- **Her own words stay on her device.** Names, notes and order references are never sent to the server. `MMGuide.shareable` enforces this; keep it that way.
- **No patient data, ever.**
- **This repository is public.** Never commit secrets, private interviews or personal details.

## Branches and pull requests

- `app` is the integration branch. It is what runs at app.medspamilestone.com. Nobody pushes to it directly.
- Work on short branches named `chatgpt/<topic>` or `claude/<topic>`, started from `app`.
- Merge by pull request into `app`. The other assistant reviews: ChatGPT checks design fidelity, Claude checks logic and data.
- Every pull request must pass `npm test` and `npm run guide:check`, and include a browser walk at 375 px and at desktop width with no console errors and no sideways scrolling.
- Bump the `?v=` number in the HTML for every CSS or JS file you changed, or phones keep the old code.
- Never push to `master` directly and never force-push. `master` is the public website.
- Database migrations: agree the next number in the handoff log before adding one.

## Publishing

| Place | Who | When | How |
| --- | --- | --- | --- |
| Staging | Either | To let the founder review a pull request | `wrangler deploy -c wrangler.plan-staging.jsonc` |
| App, app.medspamilestone.com | Either | From `app`, after the merge and the founder's approval | `wrangler deploy -c wrangler.app.jsonc`, then tag `published-app-YYYY-MM-DD` |
| Website, medspamilestone.com | Either | Only when the founder types "publish" for that change | See PROJECT.md |

- Before any deploy: `git fetch`, confirm the commit, and add a line to [docs/deploys.md](docs/deploys.md). After: add the version id. Staging is shared, so the last deploy wins; the log is how we avoid overwriting each other's review build.
- Ask the founder which place he means before deploying to the website. "Publish" has meant "give me a link to see it" before.
- Cloudflare access: the `CF_API_TOKEN` in the founder's shell has no access to these Workers. Deploys work with the saved wrangler login (run with that variable unset), or with a token scoped to `medspa-milestone-app` and `medspa-milestone-plan-staging`.
- Ask the founder before creating a hosting project, changing a domain, or changing stored data shapes.

## Every session

- Start: read the handoff log, `git fetch`, check the branch and working tree.
- End: append five lines to [docs/handoff.md](docs/handoff.md): branch, commit, what changed, what was tested, what is open. Report what you actually ran. Do not claim a test you did not run.
- The founder's newest instruction wins. When it changes a decision, update the brief in the same change.
