# Sprint 2: questions inside tasks, catalog audit

Build 123 adds private answers and individual follow-ups for all 58 remaining multi-question tasks. The 11 decisions and three saved-answer confirmations keep their own editors. The table below records the Build 118 baseline.

December 7, 2026. Claude. Checked against the code, not described from memory.

- **Staging** is test.medspamilestone.com, Build 117, commit ed1f246 (`/build.json`).
- **Branch** is `claude/sprint-2`: Build 117 plus ChatGPT's `chatgpt/connected-followup` (5f1c97b, 2058e44, 6daf378, never on test) plus this build's per-question answers.
- PR #77 (Profits sliders) is on staging as Build 117. PR #78 (Today Ember) is not merged. None of these keeps an answer per question, except "Ask what the rent includes" on this branch.

## Three task types

| Type | Count | How it should behave |
| --- | --- | --- |
| Single decision | 11 | One tap picks an option. Keeps the existing one-tap path. |
| Multi-question | 59 | Several questions, each with its own answer and status (answered, waiting with a follow-up, need to confirm, not answered). Built for one task so far. |
| Confirm what is saved | 3 | The answer already lives in Vision, My Profile or My Menu: show it and ask "Does this look done?". |

## The pattern, as built for "Ask what the rent includes"

- Question ids: `rent`, `utilities`, `laundry` (towels and linens), `sink` (hydro facial machine), `license` (a room in someone else's clinic). A question appears only when her opening menu needs it.
- Key: `<task>#<question>@<suite>`, for example `step:space-included#sink@s1`. The follow-up, its calendar event and its reply all use it, so logging the sink reply closes only the sink question.
- Answers live where they already did: on the suite (rent, deposit, laundry with its monthly or per-load rate, sink), plus `utilities` and `license`. "Need to confirm" is saved too. Only the suite chosen for opening reaches Money, once.
- Every answer is dated once in My Decision Log (My Profile). Nothing about a suite goes to the server copy or the emailed Blueprint (her words stay on her device).
- Plan format 10, staging only until Lu approves it (format 9 is still waiting too).

## Every task

| Task | Type | On staging (Build 117) | On the branch | Missing |
| --- | --- | --- | --- | --- |
| Book a first call `step:adviser-call` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Choose your business name `step:biz-name` | Confirm what is saved | Step sheet, one note | Questions + "Does this look done?" from saved answers | Per-question answers and status |
| Register the business `step:biz-register` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Get your tax ID (EIN) `step:ein` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Open a business bank account `step:bank` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| List what the room must have `step:space-needs` | Multi-question | Questions from her menu, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Visit two spaces `step:space-tour` | Multi-question | Questions from her menu, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Ask the landlord your questions `step:space-landlord` | Multi-question | Questions from her menu, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Have the lease reviewed before you sign `step:space-review` | Multi-question | Questions from her menu, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Pick your web address `step:domain-pick` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Buy the domain `step:domain-buy` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Create your Google Workspace account `step:google-create` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Create your Microsoft 365 account `step:ms-create` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Check it uses your own web address `step:email-own` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Add the new email to your phone `step:email-phone` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Ask about the health-privacy agreement `step:email-baa` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Start a trial or book a demo `step:booking-start` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Add your services and prices `step:booking-services` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Could confirm the prices and times on her locked My Menu; Per-question answers and status |
| Set up intake and consent forms `step:booking-forms` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Connect payments `step:booking-pay` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Book a test appointment `step:booking-test` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Publish a simple booking page `step:web-page` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Download your simple logo `step:logo-download` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Send a designer your colors and name `step:logo-brief` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Add your look to your booking page `step:brand-apply` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Add your name to your email signature `step:brand-signature` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| List the products you will use first `step:sup-list` | Confirm what is saved | Step sheet, one note | Questions + "Does this look done?" from saved answers | Per-question answers and status |
| Apply for your first supplier account `step:sup-apply` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Ask about the first order and returns `step:sup-terms` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Place a small first order `step:sup-order` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Measure the room `step:room-measure` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Mark what you already own `step:room-own` | Confirm what is saved | Step sheet, one note | Questions + "Does this look done?" from saved answers | Per-question answers and status |
| Get the device terms in writing `step:room-device` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Order what is missing `step:room-order` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Check your Stay compliant list `step:open-comply` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Run a test appointment with a friend `step:open-test` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Pick a quiet first day `step:open-soft` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Tell people you are open `step:open-announce` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Sign up for the Face Reality certification `step:fr-cert` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Get the delivered price in writing `step:bed-check` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Ask what the rent includes `step:space-included` | Multi-question | Questions from her menu, one note; suite terms sheet | **Each question saved per suite with its status and its own follow-up** | None (Blueprint PDF keeps suite answers out, see below) |
| Confirm the address allows your services `step:space-zoning` | Multi-question | Questions from her menu, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Place the order when you are ready `step:bed-order` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Receive and check your bed `step:bed-receive` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Check the bed you already own `step:bed-own` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Could confirm what Foundation says she owns; Per-question answers and status |
| Receive and check your first order `step:sup-receive` | Multi-question | Step sheet, one note | Its questions shown as guidance, one note for all | Per-question answers and status |
| Who will help you set up the business? `dec:biz-help` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice |
| What kind of space fits your start? `dec:space-type` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice; could confirm the space choice in My Profile |
| Where will your business email live? `dec:email` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice |
| Which booking tool will you use? `dec:booking` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice |
| How should your practice feel? `dec:brand-feel` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice; could confirm the look her locked menu already uses |
| What about your logo? `dec:logo` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice |
| How will you furnish the room? `dec:room-buy` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice |
| Which skincare line will you start with? `dec:skincare` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice; could confirm the brands she chose in Vision |
| Which treatment bed will you buy? `dec:bed` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice |
| How will you handle late cancellations? `dec:cancellation` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice |
| Who confirmed your medical oversight plan? `dec:medical-oversight` | Single decision | One-tap choice | Its two questions shown as guidance | Nothing for the choice |
| Your professional license `comp:license` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Microneedling `comp:scope-micro` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Microneedling `comp:scope-micro-license` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Injectables `comp:scope-inject` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Laser and energy devices `comp:scope-devices` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Chemical peels `comp:scope-peels` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Body treatments `comp:scope-body` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Supervision or collaboration rules `comp:supervision` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Malpractice insurance `comp:malpractice` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Professional liability insurance `comp:pro-liability` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Business liability insurance `comp:business-liability` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Local business license `comp:business-license` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Establishment or facility license `comp:establishment` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Device training certificate `comp:device-training` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Sharps and medical waste pickup `comp:waste` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
| Client privacy (HIPAA) `comp:privacy` | Multi-question | Record: status, note, renewal | Its questions shown as guidance, one note for all | Per-question answers and status |
