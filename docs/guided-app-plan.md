# From describing to guiding: the build plan

**Written November 29, 2026.** This is the engineering plan for the six behaviours in [PRODUCT-BRIEF.md](../PRODUCT-BRIEF.md). It is a plan, not shipped code. Sections marked **needs the founder's go-ahead** change stored data or add infrastructure and do not start without it.

## What was built (November 29, 2026)

The first version is built as a **guide layer beside the engine**, not inside it:

| File | Job |
| --- | --- |
| `knowledge/guide/guide.json` | The content: 7 areas, 7 decisions, 38 steps, 3 blanks, 13 compliance items, board links |
| `scripts/compile-guide.mjs` | Validates the content and writes `public/launch-guide-knowledge.js`. `npm run guide:check` fails when the bundle is stale |
| `public/launch-guide.js` | `MMGuide`: pure and deterministic. `build({answers, progress, knowledge, asOf})` returns areas, decisions, steps with dates, unlock state, the calendar and the compliance list. Small functions return updated progress (`choose`, `setStep`, `moveStep`, `setBlank`, `setComply`, `openArea`) |
| `public/launch-guide-view.js`, `launch-guide.css` | The screens: Today, an area, a decision, the unlock moment, Plan, Stay compliant, My practice |
| `public/launch-app.js` | Wiring only. Without the guide files the workspace behaves exactly as before |
| `public/launch-guide-report.js` | Turns a built guide into the page model for the opening guide PDF |
| `public/launch-pdf.js` (`buildGuide`) | Draws that model: ten pages, embedded fonts, links, a QR code. The older `buildPlan` report is unchanged byte for byte |
| `tests/guide.test.mjs`, `tests/guide-delivery.test.mjs` | 26 tests |

Why beside the engine: the engine's knowledge pipeline has immutable releases, material versions and a plan hash that the PDF and saved plans depend on. Putting decisions and steps into it now would have changed every plan hash and the 141 existing tests for no user benefit. The guide follows the same rules (reviewed JSON, sources on vendor links, no clock, unknown is never assumed) and can be merged into the snapshot later.

Differences from the proposal below:

- Decisions, steps and compliance items live in `guide.json`, not in new snapshot libraries.
- Conditions use her raw assessment answers (`role`, `service`, `answer`, `has`). An unknown answer is simply not true, so a pick or a pre-filled step always has a real answer behind it.
- Progress is stored at `work.guide`. Online saving sends choices, dates and statuses; her own words (practice name, notes, another provider's name) stay in her browser.
- A validator rule rejects compliance wording that says "compliant", "approved" or "certified".
- Only the area she is working on puts steps into her week and calendar. Other open areas show one target date.

Added in the second pass: `insurers` in `guide.json` (each entry needs a dated source and neutral wording, enforced by the validator), `MMGuide.ics` for a calendar file, and `POST /api/plan/setup-request` on the server, which requires a verified plan session, is rate-limited, stores nothing, and prints only maintained labels.

Added in the third pass: `services` in `guide.json` and the launch menu (`progress.menu`, `MMGuide.setMenu`, `guide.menu`). Conditions downstream see only the services she opens with, so moving a service to "later" removes its steps, paperwork and picks. Options and services carry a `logo` or an `icon`; the validator requires one.

Added in the fourth pass: options may carry `price` and `priceCheckedOn` (the validator requires a source and a date with either), two decisions built from checked vendor pages (`dec:skincare`, `dec:bed`), and `knowledge/research/vendor-ledger.json`, a research ledger the app does not read.

Added in the fifth pass, from the practitioner interview: steps may be `canWait` and areas list what can wait (`later`); `states` in `guide.json` holds official links per state, checked in a browser, with national directories as the fallback; a step may point at a state link (`stateLink`). The slim inventory is its own pure module, `public/launch-inventory.js`, stored at `work.inventory`; photos are shrunk in the browser and kept in IndexedDB on her device, and are not sent to the server.

Added in the sixth pass: the five-tab shape (Today, My plan, My stack, Costs, Practice); `guide.readiness` and `guide.timing`; `MMGuide.simulate` for the cost simulator (stored at `work.sim`); step assignment (`MMGuide.assignStep`, names kept local); and two content corrections from the research review (Aesthetic Record is the pick only for injectables or laser; Face Reality's credit is described without a threshold).

Still open from the proposal: uploads, email reminders, and merging the libraries into the engine snapshot.

## Where the engine stands

`public/launch-engine.js` (version 1.2) takes her profile, her progress and a knowledge snapshot, and returns one plan. The workspace, PDF and email all read that plan. The contract is in [engine-contract.md](engine-contract.md).

Keep all of this:

- The same inputs always give the same plan. No clock, network or AI call inside the engine.
- Knowledge lives in reviewed JSON records with sources and review dates.
- Unknown answers stay unknown. Unknown costs are never zero.
- Completed work survives when her situation changes, and is flagged for review when it matters.
- One plan feeds every surface.

What it cannot express today:

| Needed | Today |
| --- | --- |
| A decision with options and a recommended pick | Only suppliers and software produce options, each marked "needs confirmation", none recommended |
| Small tasks inside a step | Each of the 12 milestones is one paragraph. The digital step is a single sentence that covers about ten decisions |
| Due dates | The profile has no opening date. `leadDays` exists on milestones and is only used to break ranking ties |
| Unlocks | `after` exists on 3 of 12 milestones. Nothing presents an area as locked or newly opened |
| Email, domain and branding knowledge | Technology records cover Aesthetic Record, GlossGenius and Square only |
| Role-aware content | `role` works in conditions, and no record uses it. Coverage is "not researched" for every state. The assessment has no physician assistant answer |
| Renewals and reminders | Cost lines can expire; nothing else has a date |
| Uploaded documents | None. Production stores everything in her browser |

## The additions

All additive. Existing records, saved plans and tests keep working.

### 1. Decisions (new knowledge library `decisions`, prefix `dec:`)

A decision belongs to a milestone and holds two or more options.

```json
{
  "id": "dec:business-email",
  "library": "decisions",
  "title": "Where will your email live?",
  "body": {
    "milestone": "ms:tech",
    "area": "technology",
    "appliesWhen": { "always": true },
    "options": [
      {
        "id": "google",
        "label": "Google Workspace",
        "bestIf": "Best if you live in Gmail",
        "points": ["you@yourpractice.com", "Calendar and files included"],
        "pickWhen": { "answer": { "q": "email_today", "is": "gmail" } },
        "weCanSetUp": true,
        "steps": ["step:buy-domain", "step:create-google", "step:email-on-phone"]
      },
      { "id": "microsoft", "label": "Microsoft 365", "...": "..." }
    ],
    "allowOther": true,
    "defaultPick": "google",
    "leadDays": 7
  }
}
```

Rules:

- The engine marks at most one option as `pick`: the first whose `pickWhen` evaluates to yes, else `defaultPick`. A pick is a recommendation and is labelled that way.
- "Other" is always available when `allowOther` is true. She names what she uses; the decision counts as made and its generic steps apply.
- Option facts about a vendor follow the existing rule: sourced, dated, and reviewed.
- Her choice is saved in progress as `decisions: { "dec:business-email": { option, date, other? } }`.

### 2. Steps (new knowledge library `steps`, prefix `step:`)

A step is one small task: a title, minutes, an optional cost slot, a "show me how" guide and what counts as done.

```json
{
  "id": "step:buy-domain",
  "library": "steps",
  "title": "Buy the domain",
  "body": { "minutes": 10, "howTo": "res:domain-registrar-guide", "doneWhen": "The domain shows in your account.", "costSlots": ["slot:domain"], "offsetDays": 2 }
}
```

Steps appear in the plan only after the decision that owns them is made. A milestone is done when its decisions are made and their steps are done. Existing milestones without decisions behave exactly as they do now.

### 3. Dates

- The profile gains `openingDate` (optional). The workspace asks for it once, on the baseline screen, and she can change it.
- Each milestone gets a target date: opening date minus its `leadDays`, never earlier than today. A decision is due at the milestone's start; its steps are spread by `offsetDays`.
- With no opening date, items show "this week" and "this month" in order, and no calendar dates.
- The engine stays clock-free: dates are computed from `asOf`, which the caller already supplies.
- Plan items gain `dueDate` and `overdue`. Overdue is shown gently, with "move it" as the action.

### 4. Unlocks

- Every milestone's `after` list is filled in so the order is real. A new `ms:branding` milestone comes after `ms:tech`.
- Plan items gain `locked: true` with `unlockedBy`, and the plan reports `justUnlocked` when the previous plan had it locked. That drives the unlock moment.
- She can always open a locked area early. Locked means "not yet", and it never blocks her.

### 5. New content needed for the first slice

- Technology records for Google Workspace and Microsoft 365, with sources.
- A domain step and guide.
- `ms:branding` with decisions for feel and palette, and a logo decision (have one, make a simple one, have it designed).
- One new assessment-free question asked inside the task: which email she uses today.
- A physician assistant answer in the assessment's role question.

### 6. Calendar and weekly check-in

The workspace already stores `calendar` entries and `routines` and never shows them well. The calendar view reads plan due dates, her own dated entries (quote expiries, lease reviews) and one built-in Monday check-in.

### 7. Stay compliant, by role (new knowledge library `compliance`, prefix `comp:`)

```json
{
  "id": "comp:malpractice-insurance",
  "library": "compliance",
  "title": "Malpractice insurance",
  "body": {
    "appliesWhen": { "role": ["np", "rn", "physician", "pa"] },
    "kind": "insurance",
    "ask": "Does your policy cover the services you plan to offer?",
    "proof": "document",
    "renews": true,
    "confirmWith": ["insurance_broker"],
    "providers": []
  }
}
```

- Items are chosen by role, services and state. Each has a status she sets: not started, on file, or not needed, plus an optional renewal date and document.
- A service that may be outside her scope shows "Check your scope" with the board directory link. The app does not rule on it.
- Wording follows the brief: "On file", never "compliant".
- `providers` stays empty until real, reviewed entries exist. No placeholder ratings ship.

## Storage and accounts: needs the founder's go-ahead

Today production is a static site and her plan lives in her browser. Three of the six behaviours can ship that way: decisions, steps with dates, unlocks, plus the calendar. Two cannot:

- **Uploaded documents** need server storage (Cloudflare R2 fits the current setup), a size limit, a file-type limit, and deletion on request.
- **Renewal reminders by email** need her email address, consent and the mail service that currently runs on staging only.

Both mean turning on the server, database and sign-in link in production, and both need the privacy notice reviewed first. Until then the compliance checklist can ship with check-offs and dates saved in the browser, and "upload" shown as coming.

## Slice 1: Digital Foundation

Done when, on the real engine and in the live workspace:

1. The first screen shows her baseline: areas in place, the next area, and the blanks to fill.
2. Opening Digital shows the email decision with a pick that changes with her answers.
3. Choosing creates dated steps, visible in the plan.
4. Finishing them marks Digital done and presents Branding as unlocked.
5. Two different profiles get different picks and dates.
6. A plan saved before this change opens without errors and keeps its progress.
7. All existing tests pass, with new tests for decisions, steps, dates and unlocks.
8. Checked at 375 px, tablet and desktop.
