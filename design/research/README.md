# Medspa Milestone — Candle 01 research maintenance and monthly audit

**Research checkpoint:** 2026-11-30. **Next proposed review:** 2026-12-30.
**Status:** review-only research and an audit design; not a production release, not a completed live audit, and not a scheduled monitoring job.

## Read these files together

- `candle-01-relational-draft.json`: initial nine brands, 17 product/program records and 11 market observations.
- `candle-01-relational-expansion.json`: 10 additional brands, 30 additional product/program records, 27 additional market observations, amendments, device/consumable relationships, existing MMV references and visual asset manifest.
- `candle-01-thumbnails.svg`: original generic category artwork, not exact manufacturer imagery. Use individual symbols as inline SVG references or export each symbol into its own image; opening the sprite directly shows the default skincare symbol.
- `candle-01-audit-index.json`: snapshot of the research and asset evidence index, grouped by distinct HTTPS URL. Regenerate from the underlying data whenever the catalog changes; do not manually maintain a second product catalog.
- Existing `knowledge/research/vendor-ledger.json`, `knowledge/assets/assets.json` and Claude's `docs/contracts/candle-01.md` remain authoritative inputs.

At this checkpoint: 77 existing vendor records, 19 mapped brands, 47 draft product/program records (some enrich existing MMV identities), 38 market observations, 32 existing vendor records explicitly mapped to Candle 01, 15/19 mapped brands have an asset URL reference, and all 47 draft product/program records have a thumbnail fallback. The asset manifest contains 12 service/treatment thumbnail mappings. The audit index has 383 reference rows including historical asset rows and aliases, 212 distinct source URLs and 231 rows with review flags. These flags are known research gaps or review requirements, not verified changes. Zero syntactic source/index-reference errors after correction. Counts are not counts of distinct products or live-verified offers.

## Stable identity and provenance

Keep the MMV IDs, service IDs and treatment IDs. A canonical product identity must include manufacturer, exact model/SKU/variant, geography and package unit where applicable. Store supplier offers, observations, programs, training and assets as related records rather than duplicate products. Keep original Precision and Precision Elite separate. A case and its single-kit components are packaging relationships, not automatic extra purchases. Reconcile the explicit alias groups in the index before release.

Every factual observation should record the source URL, retrieval date, exact entity/variant, market/region, evidence excerpt or locator, price basis/currency/unit, applicable conditions, and reviewer. Record the latest attempted check separately from the last successful evidence verification; a failed or blocked check must not refresh verifiedAt. Keep historical observations immutable. Assign an evidence review due date (monthly by default; immediate review when a material change is detected). Keep rights status separate from asset availability.

The two research passes contain local source IDs. They are file-scoped, not globally unique. During compilation, resolve those source references before normalizing to canonical source URLs. Store raw vendor evidence separately from customer-facing summaries.

## Monthly audit: process

1. Generate the audit index from the current approved knowledge and pending research. Validate unique IDs, foreign keys, evidence sources and asset fallback keys.
2. Group identical source URLs for retrieval; preserve variant query parameters. Fetch each approved public source once, and evaluate every referenced record separately. No account bypass, private endpoints, arbitrary user-supplied URL fetching or automatic purchase activity. Use timeouts, throttling, redirect/domain checks, and a reviewed source allowlist.
3. Compare normalized observations to the last approved observation for the SAME product, variant, currency, commercial basis and unit. Treat ambiguous text, missing selectors, blocked pages and conflicting evidence as review issues, not new facts. A page containing the number is not proof that it belongs to the correct product.
4. Produce a change report with evidence and impact. Record any changes as proposed observations, not edits to approved facts. Never automatically overwrite prices or change customer data.
5. Review exceptions, publish a versioned knowledge release only after approval, run guide/engine checks, and preserve release history. Existing committed orders, actual expenses and private quotes must not be rewritten. Affected unresolved plans can receive a review flag.
6. Log reviewer, approval disposition, release version, and dates; regenerate next month's index.

## What to detect

| Domain | Detection | Handling |
|---|---|---|
| Identity | SKU, model name, variant or pack quantity changes | Review identity; never silently substitute a different product |
| Price | Any regular, professional, public, promotion, subscription or financing change | Compare same basis only; show old/new evidence, do not promote automatically |
| Availability | Page removed, redirect, sold-out or explicit discontinuation | Flag for review; a single failed request is not proof of discontinuation |
| Account/eligibility | Professional account, training, minimum order or offer conditions | Flag affected recommendations; verify before financial calculation |
| Bundle | Components, quantities, advertised yields or included accessories change | Review purchase relationships; avoid double-counting component purchases |
| Compatibility | Manufacturer changes supported model, cartridge or accessory | High-priority review; do not infer interchangeability |
| Service fit | New, changed or withdrawn relationship evidence | Review linked services, needs and downstream requirements |
| Market | Published single-session amount, duration, location, device, inclusions or membership terms change | Preserve historical observation; regroup comparable records; no national default from a small sample |
| Assets | URL failure, invalid MIME/dimensions, changed checksum, missing permission or model mismatch | Use named original fallback; review rights and exact identity |
| Freshness | Review deadline passed or source has become unverified | Surface research as stale; do not claim fresh pricing |

## Machine-readable audit events (proposed contract)

Each audit run has `runId`, `startedAt`, `finishedAt`, `baselineRelease`, `indexCommit`, and a summary by status. Each event has:

- `eventId`, `recordId`, `sourceUrl`, `attemptedAt`, `lastVerifiedAt`
- `status`: unchanged, changed, blocked, missing, ambiguous, stale, or not_checked
- `field`, `previousObservation`, `candidateObservation` (null if not obtained)
- `comparisonScope` (variant, unit, currency, price basis, geography)
- `evidence` (locator and retrieval metadata, not copied proprietary assets)
- `severity` and `affectedIds` (service, treatment, need, product, asset, guide record, alias)
- `reviewDisposition`: pending, accepted, rejected, superseded, or recheck_requested
- `reviewedBy`, `reviewedAt`, `publishedRelease` (null until actual review)

Use deterministic IDs, append-only events and explicit unknown values. No arithmetic or classification based on guessed wholesale costs. A monthly dashboard should expose due/overdue counts, checked/unchanged, changed, inaccessible, stale, missing asset, and pending review; select an issue to see its source, exact record, change history and related services. Download or filter the exception list by brand, service and vendor.

## Engine and UI integration request (Claude)

Please use these research files as input for the agreed relational knowledge schema, not a parallel runtime catalog. Extend the Candle 01 contract to expose brand and product preference options, explicit unknowns, asset references and fallbacks, market observations and optional user-entered service selling prices. Store customer intent and proposed prices separately from vendor evidence. Do not promote unsupported service research, manufacture mandatory product links, or generate pricing defaults from these convenience samples. Existing four unsupported categories remain vision-only until independently reviewed coverage is available.

Research-only decisions are not purchase commitments or professional eligibility. Keep market prices separate from product purchase costs and per-treatment consumable costs. Display only supported implications and preserve the existing MMGuide/engine boundaries. The monthly runner and approved-publication pipeline belong to Claude's scripts/backend ownership; the audit index and this document are a specification and initial input, not an implemented crawler or scheduled service.

## Outstanding gaps before publishing

Professional account access and delivered quotes, exact pack prices for many consumables, broader comparable service pricing, approved/local copies of logos, original premium treatment/product illustrations, model-specific asset confirmation and usage review. Four brand mark URLs remain missing; all have text fallbacks. Manufacturer reference thumbnails must not be assumed cleared for production. No full live HTTP audit has been performed in this pass. No production or staging changes.
