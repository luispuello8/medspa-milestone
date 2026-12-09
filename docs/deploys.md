# Deploy log

Newest first. **Test deployments are no longer written here:** each one is a tag `test-build-N` and an entry in [release-manifest.json](../release-manifest.json), made by the pipeline. Rules: [working-agreement.md](working-agreement.md). For the app and the website, add a line **before** you deploy, then add the version id after.

| Date | Who | Place | Branch and commit | Version id | Why |
| --- | --- | --- | --- | --- | --- |
| 2026-12-08 | Claude | Test, test.medspamilestone.com/start | `test` (tag `test-build-160`) | `8db6ab99-da93-423e-9008-613ef1a7dda7` | The founder asked for the approved sales page B on test, logged here: "ship it to the test environment ... log it in docs/deploys.md". Build 160, the page only. Production not touched |
| 2026-12-02 | Claude | Website, medspamilestone.com | `master` `46c1d5a` (tag `published-2026-12-02-landing-to-app`) | `ac219989-59d4-4487-a6c3-c168797db87f` | The founder: "connect it to the landing page, after they complete it it is still going to the old build". Start buttons and the old /assessment address lead to the app. Static files only; the landing page looks the same |
| 2026-12-02 | Claude | App, app.medspamilestone.com | `test-build-50` `0a73505` (tag `app-build-50`) | `5e87f1b8-ab43-432b-82a0-0d33867da092` | The founder: "after that publish to all". Build 49 to Build 50 |
| 2026-12-02 | Claude | App, app.medspamilestone.com | `test-build-49` `8bdde25` (tag `app-build-49`) | `97dd9f0f-e025-41b2-a782-81f0ac972ae0` | The founder: "publish everywhere, app and test". Build 27 to Build 49 |
| 2026-12-01 | ChatGPT | App, app.medspamilestone.com | `test-build-27` | `0355fcdf-b48d-4e7e-9971-229f2c0437d1` | Founder approved publication with the visible Example label removed. |
| 2026-11-30 | Claude | Test, test.medspamilestone.com | `test` `1f5a509`, build 1 (tag `test-build-1`) | `25b96289` | First deploy to the new test address. Adds the address to the Worker, opens the application at its home, and shows the build label. Asked for by the founder |
| 2026-11-30 | Claude | Staging | `claude/review-candle-01-integrated` `0696916` | `5adf5b17` | Consolidated release candidate for the founder's integration audit: everything approved, plus Candle 01 close-out and the landing-to-app routing |
| 2026-11-30 | Claude | Staging | `claude/review-candle-01-integrated` `d2e6d04` | `e286b528` | The newer build: the candle-lighting celebration, library release 8, engine 1.7.2. The founder asked for it ("new build") |
| 2026-11-30 | Claude | Staging | `claude/review-candle-01-integrated` `b071887` | `915e7375` | Same build, plus /try: opens the companion example from the beginning. The founder had landed on the landing page |
| 2026-11-30 | Claude | Staging | `claude/review-candle-01-integrated` `2e3aada` | `3b2451de` | Candle 01 Build Your Vision with ChatGPT's four fixes, engine 1.7.1, library release 7. For the founder to test. Asked for by the founder |
| 2026-11-30 | Claude | App, app.medspamilestone.com | `claude/v2-companion` `6b406c0` | `5ad1384b` | First deploy of the app to its own address. Tag `published-app-2026-11-30` |
| 2026-11-30 | Claude | Staging | `claude/v2-companion` `c25ce76` | `c9cc05d7` | Online saving, landing after the assessment, calendar, requirements, team, PDF, room prices |
| 2026-11-30 | Claude | Staging | `claude/v2-companion` `a1edf8c` | `3aa3afed` | Five milestones finished |

Commands, run from the repository folder with the `CF_API_TOKEN` variable unset:

- Test: push to the `test` branch. By hand, from a computer signed in to Cloudflare: `npm run deploy:test`
- App: only a build the founder accepted on test. `git checkout test-build-N`, then `node scripts/release.mjs deploy app --build N --accepted`
- Website: only when the founder types "publish" for that change. See PROJECT.md
