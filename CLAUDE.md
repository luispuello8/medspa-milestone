# Medspa Milestone context

**Engine V2 review continuation (November 30, 2026):** `chatgpt/engine-v2-decision-intelligence` extends the integrated review branch with comparison intelligence, private custom products, purchasing priorities and canonical cost previews. Start with [the V2 handoff](docs/engine-v2-decision-intelligence.md). The approved `/companion` staging source must be located and reconciled before UI integration. The new comparison catalog is review-only; no deployment or public pricing change. Preserve the baseline and run the full checks before shipping.

**Latest continuation:** `chatgpt/plan-review-followup` builds on your `claude/review-pr19` commit `06572a9`. Read [the integrated handoff](docs/plan-review-followup.md) first. It already includes PR #20's mobile/email/PDF changes, so do not reapply that presentation branch independently.

**Mandatory visual and interaction standard:** Read [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) before changing any user-facing surface. Reuse its tokens, component rules and release checks; it supersedes conflicting older design instructions.

Start with **Current implementation — launch companion engine** at the top of [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md), then [the engine review handoff](docs/engine-review-handoff.md). These describe the November 29 review branch and supersede older implementation-status statements. Read the remaining brief for the founder's product decisions, then [PROJECT.md](PROJECT.md). Follow the shared collaboration guidance in [AGENTS.md](AGENTS.md). Review the implementation before expanding scope; this branch is not a claim of production deployment.

The separate `chatgpt/launch-experience-polish` branch adds mobile, email and PDF presentation while the engine is reviewed. Read [the experience review](docs/experience-review.md) for its scope, isolated local previews and remaining checks. It does not change engine decisions or knowledge.

The shared product brief consolidates the founder's decisions and clearly labels proposals and unbuilt features. In particular, the intended $200 one-time price is not a finalized public offer, the guided shopping experience is part of the product vision, and paid launch-coaching sessions have not been selected as the business model.
