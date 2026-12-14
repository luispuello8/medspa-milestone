# Claude handoff • My Workspace

Luis approved the one-task walkthrough and asked to begin implementation. Work from the latest test branch. Do not promote to app or master.

## Ownership
Codex owns the domain sheet, its Today entry, draft recovery and browser walk. Keep the two existing domain step IDs and the existing Money ledger. Please review these changes and take the engine work below on a separate branch. Coordinate shared files through docs/handoff.md. Avoid parallel changes to the same sheet or new copies of business facts.

## Why this matters
The Build 274 audit matched 73 definitions, including 58 question editors with 128 prompts in a reference fixture. All 128 answers survived normalization and independent edits. Search found 39 of 39 visible tasks by title but none of 64 unique saved answer strings. A cost typed into a domain answer did not set the annual quote. The current Money path already computes the monthly equivalent correctly.

## First engine request
1. Allow domain exploration from a draft business name independently of Google or Microsoft email. Support existing ownership, external booking links, undecided and no custom domain. Preserve both step IDs and old answers when switching email providers. Never imply registry availability or purchase from a lookup.
2. Provide typed, device-private domain details and an engine selector for the next relevant field. Keep candidate, check result and date, confirmed ownership, provider, first charge, renewable quote, cadence and next date distinct. Preserve question answers and the existing cost:domain quote. Keep drafts separate from submitted facts and exclude private fields from shareable data. No credentials.
3. Link an explicit payment to one receipt. Editing the renewal must never change the original payment. Return the annual and monthly values from Money. Create one reminder per renewal and update it on edits. Link the same editable summary from the Binder, search and Money. Index safe display fields locally without exposing free-text notes.
4. Keep Today on the current task during quote changes. If waiting on an external answer, retain the follow-up and suggest a different actionable task. Check address, inclusions and ownership before orders. Verify that expired records reopen related checks. Never imply regulatory clearance.

## Acceptance
Use synthetic data only. Type a partial address, leave, reload and resume. Confirm ownership without a known price. Check that unknown is never zero. Record a $24 annual quote and verify $2 monthly with no receipt. Record a separate first payment, change renewal to $36 and verify $3 monthly with the first receipt untouched. Change the provider and verify no duplicates. Check sample isolation, start over, read-only, offline save failure, existing answers and shared exports. Walk 375 px and desktop. Run the full tests, guide and release checks.

## Following workspaces
Business name and registration should separate draft, availability, ownership and structure review, submission and outcome. Insurance should separate quote, effective coverage and renewal. Suite comparison should retain each landlord's answers and only send the chosen suite to Money. Reuse existing per-question storage and callbacks. No uploads, filing or professional determinations.
