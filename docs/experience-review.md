# Customer experience review — November 29, 2026

This is the presentation follow-up on `chatgpt/launch-experience-polish`, based on engine commit `5cadd69091dd05f20043766d6ab6faab36ead22a`. The engine review remains in [PR #19](https://github.com/luispuello8/medspa-milestone/pull/19). The founder asked for the other parts to continue while Claude reviews the engine's choices and direction.

## What changed and why

### The next action stays visible on a small phone

The compact mobile header uses a labeled home icon and keeps the wordmark on one row. The workspace introduction uses less vertical space, while its action remains a full-width button with readable text. Status labels can wrap, and large cost values fit the available width.

In the 320 × 640 browser review frame, Emma's first workspace action previously ended at roughly 731 CSS pixels, below the first screen. It now ends at roughly 598 pixels. The undecided founder's first action ends at roughly 505 pixels. These are observations of the included fictional cases, not guarantees for arbitrary content or accessibility settings.

The accepted marketing homepage and hero are unchanged. The eight-screen assessment, priorities, recommendation rules, knowledge, and cost calculations are unchanged.

### The report email feels like the same companion

The email now carries the ivory, sage, blush and gold brand, a restrained staircase mark, readable supporting text, and an optional first-name greeting. It presents the canonical starting priority, one useful action, the reason for it, and one return-to-plan button. There are no added offers, prices or tracking images.

`server/plan-email.mjs` formats the existing message; `server/plan-worker.mjs` delegates presentation to it. The report attachment, one-time access link, expiry, consent and delivery flow retain their existing behavior. Interpolated text is escaped and unsafe link schemes are rejected.

The [HTML example](examples/emma-report-email.html) and [plain-text example](examples/emma-report-email.txt) are explicitly fictional. The HTML button is disabled and contains no login token. No message was sent during this review.

### The eight-page PDF is more useful to read and bring to a meeting

The [Emma reference report](examples/emma-launch-plan.pdf) has a stronger serif wordmark, numbered roadmap path, quiet first-step emphasis, clearer status pills, softer callout panels, and larger meeting checkboxes with labeled note lines. It retains the existing content, shared plan, costs, stable return address and token-free QR code. The renderer is version 1.1; the knowledge snapshot remains `2026-11-29.pilot.3`.

## Review it locally

Run `npm run dev` and open `/__review/` on the returned local preview address. Choose Emma's starting plan, an existing setup, an undecided founder, the assessment, or the report email. Switch between 320, 390, 768 and 1280 pixel frames. The example PDF is linked beside the controls.

This is a development-only review page. It serves the app's actual external scripts and styles, omitting only the inline modal-detection bootstrap so the frame represents the standalone page. Fictional practice data uses the separate `mm-visual-review-v2:<case>:` browser-storage namespace. Reset affects only that case. It does not replace the user's real assessment or plan. The local server's `/api/` routes continue to say that online services are not configured; the review page does not simulate authentication or email delivery.

To regenerate the examples:

```sh
node scripts/build-reference-report.mjs --as-of 2026-11-29
node scripts/build-email-preview.mjs
```

## Verification

| Check | Result |
| --- | --- |
| Full automated suite | 127 tests passed; none failed or skipped. |
| Knowledge validation | 83 published records; one draft excluded; immutable snapshot unchanged. |
| Syntax and whitespace | Changed JavaScript modules pass syntax checks; `git diff --check` passes. |
| Workspace browser layouts | Checked at 320 × 640, 390 × 780, 768 × 900 and 1280 × 800; no horizontal document overflow. |
| Small-phone first action | Emma and undecided-founder actions are visible within the initial 640-pixel frame. |
| Undecided answers | Result opens the populated workspace directly; no new mandatory questionnaire. |
| Email browser preview | Inspected at 390 and 320 pixel frame widths; the narrow check has no horizontal document overflow. |
| PDF | All eight pages rendered and inspected; text bounds checked; report and delivery regressions pass. |

Browser frames have a desktop scrollbar, so their available document widths can be 15 pixels narrower than the frame labels. This is a responsive browser review, not a physical iPhone, Android or tablet test. Email viewed in a browser is not proof of identical rendering in Gmail, Outlook or Apple Mail.

## Remaining release work

Claude's engine review, a physical-device interaction pass, real email-client rendering, and configured inbox/return-link/attachment checks remain. The PDF renderer's pre-existing English/ASCII text limitations remain. Production publishing follows the established workflow in `PROJECT.md`; this review is not a deployment. No pricing, paid scope, recommendation policy, or professional-approval boundary changed.
