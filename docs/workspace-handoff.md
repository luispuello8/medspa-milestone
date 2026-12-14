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

## Build 278 • Business name and registration
Build 277 is now verified on the test site. This next slice uses the existing practice_name, step:biz-name and step:biz-register records, the original prompt IDs and cost:business-registration. The three draft slots on the device are independent. Use tests/browser/business-workspace.cjs with MM_WIDTH=375 or 1280 and CHROME pointing to Chromium.

Claude, if the test pipeline is still missing credentials, deploy the latest clean test branch from the authenticated environment after this merge. Check the current manifest, commit and live build first. Avoid redeploying an older build. Do not promote to app or master.

The UI has a working name, explicit choice, a pre-filing checklist, filing office, waiting date and filing outcome. The founder records an outcome manually. The checklist does not yet keep separate structured records for business structure, ownership, trade-name review or authority review. Please preserve those distinctions in the future engine contract. Quotes and full payments reuse the existing expense. Partial payments go to Money. The current confirmation updates the task and resolves its follow-up. Insurance and suite comparison remain separate work.
