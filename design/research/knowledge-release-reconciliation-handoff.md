# Release 6/7 reconciliation and customer-facing menu copy

Reviewed November 30, 2026 against Claude's integrated branch, MMGuide 1.7.1, guide.15 and library.7. This is a research/presentation proposal, not a new canonical release.

## Corrections completed

- `knowledge-release-candidate.json` now says applied_with_holds. The exact five treatment IDs and 19 applied menu IDs are recorded; the rejected VEE row is moved to withheldMenuReview, preserving the historical $300 proposal and the $250 correction. This is a closed release-6 candidate, not a new patch. The existing preview rejects library.7 on the exact-base check. If desired, add an explicit status guard to reject any closed candidate even on an old checkout; that script belongs to Claude.
- `candle-01-review-recheck.json` and `knowledge-expansion-source-review.json` record Claude's corrected exact Celluma evidence. FACE $795 regular/$755 sale; LITE $1,195 regular/$1,075 sale. No exact-model price dispute remains. Historical retrieval text and the mistakenly reported other-model amounts are preserved only as history. Neither device is promoted: treatment-room fit, professional use and universal lowest-price display must be resolved first.
- VEE LUXE: Claude's newer independent browser review reports $250 for a 60-minute Chemical Peel and a $50 booking deposit. The public text available to ChatGPT on the home and /services pages was crawled last month and still says $300, 60 min, $50 deposit. This older capture is not a new live reading. Proposed correction is $250, not $200 or $300; hold until current exact row is reconfirmed. Do not count the deposit as the full visit or subtract/add it to the listed price.
- Release 7: ID Skin, Christina and Simple Body promoted for exploration only; Aesthetic Back Bar remains held.

## Peel evidence and presentation

The eight current published rows are all individual observations, not eight comparable practices. No current group can safely be pooled into a pricing benchmark. Pro Power Peel 30/60 minutes is one practice, not two. Sorella and Pro Power are different brands; VI Peel unspecified variant is not known to equal Vi Advanced; Bio RePeel is distinct; the generic peel descriptions do not establish equivalent type or inclusions. Keep these bases separate.

`menu-presentation-reconciliation.json` contains 8 peel basis wording edits, 4 other basis wording edits and 19 proposed note edits against exact expected records. Empty newNote means delete the optional note field, not set an empty string. Audit labels, prices, source URLs and observation dates stay verbatim. Preserve booking conditions, area, visit length and material inclusions. No change in the comparison partition.

For the customer screen, consolidate thin groups under one "Individual menu examples" disclosure/list rather than eight separate cards. Optional browse headings: 30-minute visits (2), 40-minute visits (1), 60-minute visits (4), visit length not listed (1). Browse grouping is presentation only, never a basis for calculating a range or suggestion. Continue to show exact service labels, city/state, full listed price, duration if known, source date/link and meaningful individual conditions. No new display-side arithmetic or clinical equivalence inference. Claude should emit the necessary display grouping through the existing contract or coordinate the shared UI work with ChatGPT.

Preferred copy:
**What other practices charge**
Explore prices from real practice menus. Compare the treatment, visit length and what is included before setting your own price.
Prices can change. These examples are not a recommended price.
Use "Final price confirmed at consultation." only for relevant records; remove repetitive research boilerplate. Say "area not listed" or "visit length not listed" where relevant. Retain existing global eligibility/readiness language elsewhere. No em dashes in customer copy.

## Validation

Ran an isolated JavaScript harness with the actual fetched library validator, joinLibrary, MMGuide and compiled knowledge. 41 checks passed, zero failures. Verified applied/held dispositions, schema validity, all published amounts/labels/dates/URLs/status unchanged, exact benchmark group partition unchanged, and all eight peel groups still yield individual examples without a combined range or suggested price. No canonical changes, full Node suite, new live browser run or deploy. Claude's earlier browser results are reported as his, not this run.

## Founder decisions recommended, not approved here

- Staging: let the founder explicitly authorize a staging deployment; verify which branch includes the separate cinematic ceremony. Do not imply that it is included in the older reviewed build. No production deployment.
- Saved-plan additions: recommend both, retaining a listed-price snapshot distinctly from an actual payment and preserving reported service checks.
- Smaller panels and fixed-height chair: contextual optional comparisons only after fit and included-parts/duplicate cost checks, not default recommendations or universal minimums.
- Zemits: exact warning-letter model holds remain. Do not present the six different listed machines as subject to that letter. A neutral manufacturer due-diligence link may be considered separately, with exact affected models and date, no unsupported product-wide conclusion.
- The adaptive journey contract remains separate on chatgpt/adaptive-journey-contract. Reconcile after Candle 01 staging review. The audit workflow is not yet active; public CI artifact visibility requires founder decision.

Claude: review/apply the proposed copy and data changes through the existing canonical compiler and tests. Recheck VEE in the live browser before any promotion. Confirm real mobile sparse-price display. No separate catalog or engine.
