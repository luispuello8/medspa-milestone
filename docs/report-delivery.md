# Branded launch report and requested delivery

This branch implements a report generator and connects it to the existing saved-plan email flow. It has been exercised locally with a mocked mail provider. It has **not** sent an external email, changed credentials, applied a migration or deployed a Worker.

## One plan, three presentations

The browser and Worker load the same knowledge snapshot, pure engine and assessment adapter. For the same sanitized answers, recorded progress and explicit `asOf` date, `MMEngineAdapter.buildSnapshot(snapshot, {asOf})` produces the same canonical plan hash. A database plan ID is an access identifier, not an input that changes the recommendation hash.

`MMReport.sections(plan, options)` formats that plan into a presentation document. It does not choose new recommendations, calculate new prices or decide professional eligibility. `MMPdf.buildPlan(plan, options)` renders that document. The existing `MMPdf.build(sections)` entry point remains available for legacy downloads.

The email introduction uses `plan.firstPriority` and the same item action and explanation. Its attachment is generated from that exact plan. A later download is a new dated snapshot of the current saved inputs; it is not a promise that an earlier PDF updates itself.

## Report structure

| Section | What it shows |
| --- | --- |
| 01 — Practice at a glance | Name when supplied, location, background, stage, selected services and existing resources. |
| 02 — Where to start | The engine's first priority, why it comes first, an action and a useful completion outcome. A relevant high-severity notice and its source are surfaced when present. |
| 03 — Launch roadmap | The first six milestones from the engine's ordered roadmap, their real status and a count of additional milestones. |
| 04 — Equipment and suppliers | Remaining equipment decisions, existing equipment recognition, supplier questions and ongoing ownership considerations. |
| 05 — Digital foundation | Existing tools, remaining capability decisions and questions to verify before adding subscriptions. |
| 06 — Opening and ongoing costs | Canonical known subtotals, entered/quoted/estimated provenance, monthly equivalents and an open-quotes tracker. |
| 07 — Professional meeting sheet | Explicit research coverage, grouped question topics, suggested contacts and space for notes. Multiple service, equipment or practice contexts remain separate confirmations in the workspace. |
| 08 — Journey continues | The same first action, a stable return address and QR code, and a clear explanation of how to reopen a private plan. |

The reference fixture produces eight Letter pages. The report is an editorial overview of the larger plan: limited equipment, technology, cost and question rows have an explicit additional-item count and a return to the workspace. It never suggests the selected rows are all requirements. Unusually long content continues on additional pages rather than becoming clipped or tiny. A long URL retains its clickable text even if it exceeds the local QR encoder's supported capacity.

Statuses describe preparation progress. “In place” does not mean a device is suitable or a practice is authorized. Missing state notices do not imply approval. The coverage section clearly distinguishes research from unresearched requirements.

## Visual treatment

The document uses the project's ivory, sage, charcoal, blush and restrained champagne palette, generous margins, a staircase mark and consistent footer. White body pages and pale callouts keep the printable report practical. The first release embeds small ASCII subsets of DejaVu Sans and Serif, renamed `MMCompanion`, for consistent rendering without a network font fetch. The Bitstream Vera font permission and copyright notice are retained in `launch-pdf.js` and the subset font metadata. No runtime PDF or font dependency was added.

The experience follow-up uses PDF renderer **1.1**: a larger serif wordmark with the staircase and star, softly rounded callouts, readable preparation-status pills, and a numbered roadmap path with the engine's first step highlighted. The numbered path shows sequence; it does not imply completed work. Meeting-sheet checkboxes are larger and their writing lines are labeled. These are renderer changes only: report content, ordering, canonical hash, amounts and private-return behavior remain unchanged. The fictional reference still has eight pages; long content continues normally. The renderer version is recorded separately in PDF metadata.

The current English report transliterates accented Latin characters and replaces unsupported non-ASCII characters. Full multilingual typography is not implemented. Body text wraps using the actual embedded font advance widths; literal PDF strings escape parentheses and backslashes.

## Security and return links

The PDF return URL is always reduced to a validated HTTPS origin plus `/assessment.html`. Queries, fragments, usernames and passwords are not carried into a report. The QR encodes only that stable address. It never contains a bearer token, recipient email or database plan ID. The address does not grant account access; a visitor requests a fresh private link through the existing saved-plan flow.

The private, expiring token appears only in the requested email. Existing one-time claim, hashed-token storage, secure session cookie, origin checks, rate limits, Turnstile challenge, account isolation, entitlement checks and optimistic revision controls remain in force.

New engine progress is explicitly sanitized under `work.engine`:

- Bounded item keys, allowed states, positive material versions and 64-character context hashes.
- Context-scoped confirmation outcomes, actual calendar dates and a contact selected from the relevant knowledge question's `askWho` list.
- Bounded cost records with finite nonnegative numbers, explicit billing cadence, amount provenance and commitment status. Unknown is preserved separately from a deliberate zero.
- Acknowledgement objects containing an item key and 64-character fingerprint.

Free-form private notes, arbitrary HTML/PDF input, unknown top-level properties and client entitlement flags are not accepted. The report does not include private task or confirmation notes. Business expense labels are intentionally part of the saved cost record. The existing 32 KiB request limit stays unchanged; the full tested 43-confirmation fixture fits within it.

## Server paths and helpers

The Worker imports model, personalization, knowledge, engine, adapter, report and PDF modules in that order. These modules support a browser global and Worker/Node execution without a DOM.

`createPlanReport(rawSnapshot, {asOf, origin})` validates the saved inputs, builds the canonical plan and returns `{plan, pdf, snapshot, returnUrl, filename}`. `reportEmailPayload({from, to, link, report})` constructs a Resend request with a base64 PDF attachment. The caller cannot supply arbitrary PDF bytes through an HTTP request.

The existing challenge-protected `POST /api/plan/request` and `POST /api/plan/reopen` now generate and attach the branded report. Provider rejection or a network failure invalidates the newly created access token. A failed initial request also removes the unverified plan created by that request, preserving the existing retry behavior. A generic response continues to avoid revealing whether an email has a saved account. API acceptance is not proof of inbox delivery.

`GET /api/plan/report` returns a fresh report for the authenticated session's own saved plan. It does not accept a target account ID. Responses use `application/pdf`, attachment disposition, `private, no-store`, `nosniff`, `no-referrer`, and the current revision header. An unconfigured service returns 503 and an unauthenticated request returns 401.

The Resend payload uses the documented `attachments` array with `filename` and base64 `content`, plus the existing idempotency header. Reference checked 2026-11-29: [Resend send-email API](https://resend.com/docs/api-reference/emails/send-email).

No schema migration is required for this release because canonical progress remains inside the already versioned saved snapshot. A durable delivery history, webhook tracking, a retry queue and a retained copy of every previously issued PDF are not implemented.

## Verification performed

The committed fictional visual reference is `docs/examples/emma-launch-plan.pdf`. Its complete invented input is `docs/examples/emma-profile.json`; it uses the active compiled knowledge snapshot and the same server-side sanitation and plan generator. Rebuild it with `node scripts/build-reference-report.mjs --as-of 2026-11-29`. Omitting the date uses the fixture's explicit date, never the wall clock. `--output path.pdf` can write a review copy elsewhere. The first page clearly labels it as a fictional example. Its stable return URL is the production website address, not an authenticated account link or a statement that this branch is deployed.

Run `node --test tests/report-delivery.test.mjs` with Node 20 or later. Twelve tests cover:

- Eight-page canonical report, embedded fonts, page headings, valid PDF object offsets/stream lengths and deterministic output.
- Exact known monthly equivalent of **$250** from entered $1,200 annual insurance and $150 monthly software; unknown opening amounts remain unpriced.
- Shared browser/server plan hash after sanitation, including all contextual confirmations, a new expense and a device milestone outside the old legacy task allowlist.
- Pending confirmations with missing or blank contact/date fields keep the same canonical hash after JSON serialization and cloud sanitation; they remain unconfirmed.
- Removed-service cost retention: historical opening spending remains recorded; an explicitly committed annual obligation remains in ongoing totals; uncommitted historical consumables do not become future spending.
- Grouped meeting topics without merging context-specific confirmations.
- Literal escaping, long text continuation and bounded text baselines.
- Stable return address, absence of authentication secrets in PDFs and QR matrices independently matched against ReportLab for versions 1, 3, 4 and 5.
- Attachment payload generation and HTML escaping.
- Authenticated account isolation, expired sessions, missing configuration, origin protection and revision conflicts.
- A complete requested-email path using mocked Turnstile and Resend responses, including provider and network failure cleanup. No external messages are sent by these tests.

The generated Emma fixture was additionally opened with `pypdf`, measured with `pdfplumber`, rendered with `pdftoppm`, and visually inspected across all eight pages. The inspected text stayed inside the page bounds, the return link had a PDF link annotation and the reference QR matched the independent encoder.

## Before real delivery is represented as working

The Worker still requires its existing D1, origin, rate-limit, Turnstile, sender and Resend configuration. A deployment must bundle the new shared modules. Real sender verification, provider acceptance, inbox receipt, attachment opening, actual QR scanning, claim/restore behavior and cross-device use remain to be verified in the configured environment. The local PDF download works independently of email configuration. This branch does not make the report email service live by itself.
