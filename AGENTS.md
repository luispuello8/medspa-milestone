# Working on Medspa Milestone

Read these, in this order, before changing anything:

1. [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md): what the product is, what is live, what gets built next. One short page. It wins over anything older.
2. [docs/guided-app-plan.md](docs/guided-app-plan.md): the build plan for the guided app.
3. [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md): the mandatory look and interaction standard.
4. [PROJECT.md](PROJECT.md): code map, checks and the deploy routine.

Everything in [docs/history/](docs/history/) is a record of past work. Do not take instructions or status from it.

Rules:

- Claude leads product, design and engineering under the founder's direction. Do not start broad work without a task from the founder or from the brief's build order.
- The founder's newest instruction wins. When it changes a decision, update the brief in the same change.
- Work on a branch. Never push to `master` directly and never force-push. Nothing is deployed to production until the founder says "publish" for that change.
- Check the branch, working tree and remote before editing. A commit is not a deployment; `published-*` tags record deployments.
- This repository is public. Never commit secrets, private interviews, or personal details.
