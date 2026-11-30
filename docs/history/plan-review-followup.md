# Plan review follow-up — November 29, 2026

## Review base and publication status

This work is on `chatgpt/plan-review-followup`, based on Claude's `claude/review-pr19` commit `06572a9186cb76054919c458f9acb39ca25fd2c6`. It includes the corrected engine, the live-site changes Claude had already combined, and the presentation work from PR #20. PR #19 itself remains the original draft. This branch does not change the live site or enable production email.

Claude's staging URL is <https://medspa-milestone-plan-staging.luispuello8.workers.dev/>. Its landing page and assessment entry were checked during this pass. The follow-up changes described here are reviewed locally and saved in Git; they are not claimed to be on that staging deployment.

## The four product decisions

### 1. Reveal document work when it is needed

Documents starts with a confirmation topic connected to the plan's next priority. Other topics are behind **Browse your other questions**. Document preparation is a separate disclosure, with one closed category per form. The current research coverage and any warnings remain available.

Opening and saving one category keeps its disclosure open. This avoids both a long wall of forms and the impression that a save discarded the current work. Existing questions are still available; no professional requirements have been removed or marked complete.

### 2. Make competing quotes an explicit choice

The expense flow distinguishes a separate expense from another quote for an existing purchase. Alternatives stay saved. An explicit budget choice counts at most one option; leaving the choice open creates an unknown amount rather than adding every quote. The UI supports comparisons with a built-in planning row as well as a custom expense.

For example, two quotes of $1,000 and $1,200 for the same item should contribute $1,000 or $1,200 after a choice, never $2,200. Two genuinely separate purchases still add. These figures are an illustration, not market prices.

### 3. Ask whether a software bill is already covered

An additional software entry asks whether it is included in the owner's other software amounts, genuinely additional, or still uncertain. A covered bill remains recorded but is excluded from a second addition. Uncertain coverage leaves a visible review item and partial totals. Switching between a combined total and itemized tools asks for the coverage decision again, keeping the saved amounts.

For example, a $150 combined total plus a $25 bill marked already included stays $150. Marking that bill additional makes it $175. An unresolved answer stays a review question. These figures illustrate the calculation only.

### 4. Preserve document history when the plan changes

Relevant answer changes flag the affected document categories **Needs another look** while preserving the prior status, date and note. Unrelated budget, priority and timing changes do not flag them. Changing the answers back does not clear a pending review automatically.

Ordinary saving keeps the flag. The owner explicitly checks **I reviewed this category for my current plan** to clear it. A preparation record is not professional authorization and does not complete a launch milestone.

Document preparation remains browser-only under the existing storage boundary. Its UI now states that statuses and notes are not included in online saving. Context-specific confirmation answers and the supported cost records continue through the existing online snapshot.

## Preserved and tightened report behavior

Claude's verified-address boundary, uniform resend response, report rate limit, saved-plan recovery, cost rounding and progress migration fixes remain. The branded email consumes the sanitized report snapshot, so it does not restore a name removed before email verification.

One residual redaction gap was fixed: removing a custom cost label could expose a visitor-written cost ID or comparison key as printable fallback text. Unverified reports now use maintained cost-category labels or a fixed neutral label. Original saved data and cost relationships are preserved. Verified reports can retain the owner's name and custom labels.

The mobile header, branded email and eight-page PDF styling from PR #20 are included here. Do not independently reapply PR #20 after adopting this follow-up; its presentation changes are already part of this branch.

## Local review

Run `npm run dev` and open `/__review/` on its returned address. The page uses fictional examples and isolated browser storage. Choose a phone or tablet frame, open **Documents**, then try **Costs**. It does not send email or simulate online saving.

## Release checks

The combined suite passes all **141 tests**. Knowledge validation passes with **83 published records**, one draft excluded, and no records due for review in the checked snapshot. Changed runtime files pass syntax checks and the diff passes whitespace checks.

Browser review used the real workspace scripts in fictional 320-pixel phone and 768-pixel tablet frames. The documents page reveals one conversation first, saved document preparation remains visible, covered software does not increase the monthly total, and selecting a different rent quote changes the budget while preserving both alternatives. The checked pages have no horizontal page overflow. These are browser viewport checks, not physical-device tests.

The branded reference PDF remains **eight pages**. A separate fictional case with uncertain software coverage also stays eight pages; its costs-page note is legible and within the page margins. A small separator overlap in the costs table was corrected. Thirteen focused report and delivery checks pass after that presentation adjustment.

Real inbox delivery, the attached PDF, and opening the private email link on the founder's phone remain the user's staging check. Production publication and enabling email are separate release actions. No prices, paid scope, research coverage or professional-approval promises changed.
