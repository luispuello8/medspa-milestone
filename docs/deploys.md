# Deploy log

Newest first. Add a line **before** you deploy, then add the version id after. Staging is shared: check the last line here before overwriting a build someone is reviewing.

| Date | Who | Place | Branch and commit | Version id | Why |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30 | Claude | Staging | `claude/review-candle-01-integrated` `0696916` | `5adf5b17` | Consolidated release candidate for the founder's integration audit: everything approved, plus Candle 01 close-out and the landing-to-app routing |
| 2026-11-30 | Claude | Staging | `claude/review-candle-01-integrated` `d2e6d04` | `e286b528` | The newer build: the candle-lighting celebration, library release 8, engine 1.7.2. The founder asked for it ("new build") |
| 2026-11-30 | Claude | Staging | `claude/review-candle-01-integrated` `b071887` | `915e7375` | Same build, plus /try: opens the companion example from the beginning. The founder had landed on the landing page |
| 2026-11-30 | Claude | Staging | `claude/review-candle-01-integrated` `2e3aada` | `3b2451de` | Candle 01 Build Your Vision with ChatGPT's four fixes, engine 1.7.1, library release 7. For the founder to test. Asked for by the founder |
| 2026-11-30 | Claude | App, app.medspamilestone.com | `claude/v2-companion` `6b406c0` | `5ad1384b` | First deploy of the app to its own address. Tag `published-app-2026-11-30` |
| 2026-11-30 | Claude | Staging | `claude/v2-companion` `c25ce76` | `c9cc05d7` | Online saving, landing after the assessment, calendar, requirements, team, PDF, room prices |
| 2026-11-30 | Claude | Staging | `claude/v2-companion` `a1edf8c` | `3aa3afed` | Five milestones finished |

Commands, run from the repository folder with the `CF_API_TOKEN` variable unset:

- Staging: `npx wrangler deploy -c wrangler.plan-staging.jsonc`
- App: `npx wrangler deploy -c wrangler.app.jsonc`, then `git tag published-app-YYYY-MM-DD` and push the tag
- Website: only when the founder types "publish" for that change. See PROJECT.md
