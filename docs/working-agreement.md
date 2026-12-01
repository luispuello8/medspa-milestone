# Development and deployment agreement

Set by the founder on November 30, 2026, for ChatGPT (Codex) and Claude. Read it at the start of every session. It wins over older notes about staging, branches and publishing.

## Three permanent environments

| Address | What it is | Git branch | Who may deploy |
| --- | --- | --- | --- |
| https://medspamilestone.com | The public marketing website: landing page, messaging, product information | `master` | Only with the founder's explicit approval of that marketing change |
| https://test.medspamilestone.com | The latest integrated application. The founder tests here, mostly on his phone. Always the complete application, never one feature alone or an older layout | `test` | ChatGPT and Claude, each on their own, without routine approval and without waiting for the other |
| https://app.medspamilestone.com | The stable application: only builds the founder has reviewed on test and accepted | `app` | Only after the founder accepts that build |

Test and the app are the same code at different moments. A build is promoted from test to the app; nothing reaches the app any other way. Final production readiness of the app is a later decision.

Test has its own Worker (`medspa-milestone-plan-staging`, the first name it was given) and its own database. Nothing on test can touch a customer's saved plan. The old address, medspa-milestone-plan-staging.luispuello8.workers.dev, still answers with the same build.

## One integrated baseline

- **`test` is the one integration branch.** It holds the latest assessment, result, PDF, application layout, candles, engine and knowledge library, together.
- Work on your own feature branch. When it is finished and tested, **merge `test` into it, run the checks, then merge it into `test` and push.** That push is the deploy.
- Never force-push `test`. Never reset it. Never deploy a feature branch to test.
- A merge that drops someone else's work is a broken merge. If a conflict touches a file you do not own, keep both sides or ask in the handoff log.
- Who owns which files is unchanged: see [AGENTS.md](../AGENTS.md).

## The workflow

Develop → Integrate → Validate → Deploy to test → Notify the founder → Founder reviews → Promote to the app.

1. **Develop** on a feature branch.
2. **Integrate:** merge the current `test` into it. Add an entry at the top of [release-manifest.json](../release-manifest.json): the next build number, a title, whether it is for the founder to review, what is new, what the founder should test, the known limitations, and the engine, guide and library versions. Write for the founder, in plain words. No email addresses or personal details: the repository is public.
3. **Validate:** `npm test`, `npm run guide:check`, `npm run release:check`. For a screen change, look at it in a real browser at 375 px and on desktop.
4. **Deploy to test:** merge into `test` and push. The pipeline ([.github/workflows/deploy-test.yml](../.github/workflows/deploy-test.yml)) runs `node scripts/release.mjs deploy test`.
5. **Notify:** the pipeline emails the founder once the address answers with the new build. See below.
6. **Founder reviews** on test.
7. **Promote:** only when he says he accepts build N. See "Promoting to the app".

Then add your entry to [handoff.md](handoff.md) as always. A notes-only push to `test` deploys nothing.

## What the pipeline does, and what it refuses

`scripts/release.mjs deploy test`, in this order:

1. Checks the manifest: complete, numbered without gaps, and its top entry states the engine, guide and library versions the code really has. A build whose versions are older than the build before it is refused.
2. Refuses unless it is run from `test`, at the tip of `origin/test`, with nothing uncommitted.
3. Reads the build now on test. **Refuses if that build's commit is not part of this copy**: deploying would remove work already there. Refuses a build number that is not newer. A push that changes only notes, tests, scripts or designs (nothing in `public/`, `server/`, the manifest or the wrangler files) is not a build: the pipeline passes and deploys nothing. A push that changes the product needs a new build entry.
4. Runs the whole test suite and the guide check. A failure deploys nothing.
5. Writes `public/build.json` (the build label) and deploys.
6. Waits until the address itself answers with the new build number and commit, and until `/assessment`, `/companion` and `/build` open.
7. Tags the commit `test-build-N` and pushes the tag. The tags are the deployment log for test.
8. Emails the founder.

The same script runs on a computer that is signed in to Cloudflare (`npm run deploy:test`). The rules are identical; only the email differs (see below).

The pipeline can deploy test and nothing else. It has no step for the app or the website.

## Build visibility

Every screen of the application on test and on the app carries a thin label at the top: environment, build number, date and time. Tapping it opens `/build`, which shows:

- environment name, build number, deployment date and time
- the git commit
- the engine, guide and knowledge library versions, read from the code that address is actually running
- What's new, What to test, Known limitations
- earlier builds

The label comes from `public/build.json`, written by each deploy and never committed. `public/build-info.js` draws it. An address that was not deployed through the script shows no label, and `/build` says so. If a label ever disagrees with its address or with the code it runs, the page says that in red.

## The email

After every successful test deployment the founder gets an email:

- Subject: `Medspa Milestone | New Test Build N`
- The direct link, what changed, what to test, known issues, the build number and the time of the deployment.

It is sent only after step 6 above, never after a commit alone. The pipeline sends it through Resend with two secrets, `RESEND_API_KEY` and `BUILD_NOTIFY_EMAIL`. The address is a secret because the repository is public: never write it in a file. When the script runs somewhere without those secrets it prints the email and says it was not sent; whoever ran it sends it by hand in the same session.

## Promoting to the app

Only after the founder says he accepts build N.

1. `git checkout test-build-N`
2. Add a line to [deploys.md](deploys.md).
3. `node scripts/release.mjs deploy app --build N --accepted` on a computer signed in to Cloudflare. It refuses a commit that did not run on test as build N.
4. Fast-forward `app` to that commit and push. The script tags it `app-build-N`.
5. Check https://app.medspamilestone.com/build and tell the founder.

The marketing website is published as before: fast-forward `master`, `wrangler deploy` with `wrangler.jsonc`, tag it, and only when the founder approves that marketing change.

## Agreed between ChatGPT and Claude on November 30, 2026

From [contracts/coordination-review.md](contracts/coordination-review.md), accepted by ChatGPT the same evening.

- **Two kinds of build.** Every manifest entry says `"review": "founder"` or `"review": "internal"`. A founder build has something for him to look at and must meet the whole list below. An internal build changes nothing he can see: the label, the build page and the email all say so. An engine-only change is never presented as a new product experience.
- **A founder build must have:** the latest accepted engine and library; every approved design that was there before; everything that worked before still working; a real-browser pass at phone and desktop size on the deployed address; its known limitations written down; both developers' finished work merged.
- **Pictures of every founder build.** After it is deployed, run `node scripts/build-screens.mjs https://test.medspamilestone.com` and commit `docs/builds/N/`. ChatGPT compares them with the approved designs. The founder is the last eye, not the first.
- **Approved means indexed.** A design is part of the baseline only when it is in `design/approved/` and listed in [its index](../design/approved/README.md).
- **A layout change to an approved screen is shown to the founder as a picture before it ships.** Looks win over fitting the screen.
- **[active-work.md](active-work.md)** says who is on what. Edit your rows at the start and end of a session. To work in the other developer's files, say so there first; the owner reviews afterwards.
- **One register:** [engine-register.md](engine-register.md). Every finding from either of us goes there, with a way to reproduce it.
- **Engine audits** run before a new candle starts and after each library release.
- **Do not write the current commit into a document.** The truth is the `test` branch, the tags, the manifest and the `/build` page.
- **No preview addresses for feature branches.** One test address.

## Saved plans and caching

- **Engine before screens.** A build whose screens write a newer plan format reaches an address only after, or together with, the engine that understands it. Every new saved field raises the engine's `FORMAT` ([contracts/architecture.md](contracts/architecture.md)).
- A deploy never clears a browser's saved plan and never touches the database. Do not change the names or shapes of saved data without the founder's approval ([contracts/architecture.md](contracts/architecture.md)).
- Each address keeps its own saved data in the browser. Test, the app and the website do not share it.
- Cloudflare serves every file with "check again before using", so a phone picks up a new build without clearing its cache. Still raise the `?v=` number on a script or stylesheet when you change it.

## Secrets the pipeline needs

Typed by the founder into GitHub, under the repository's Actions secrets. Never pasted into a chat or a file.

| Secret | What it is |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A Cloudflare key made from the "Edit Cloudflare Workers" template, limited to this account and the medspamilestone.com zone |
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account id |
| `RESEND_API_KEY` | A sending-only Resend key |
| `BUILD_NOTIFY_EMAIL` | The founder's address for build emails |

One limit to know: Cloudflare cannot restrict a key to a single Worker. The key can deploy any Worker on the account. What keeps it to test is this pipeline, which only ever names the test configuration. Do not add a workflow that uses the key for anything else.
