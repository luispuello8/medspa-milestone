# Medspa Milestone — design standard

**Founder-approved November 28, 2026. Applies across the entire product.** This supersedes earlier conflicting palette, arrow, badge and assessment-transition instructions. It is a design requirement, not proof of deployment or completed implementation.

## Opening a task

Founder-approved December 7, 2026. Every task opened from Today, My Milestone, a calendar day or a linked workspace uses the same task detail, with the same saved answer. Use a bottom sheet on phones. Keep the originating list, filter and scroll position when the founder returns.

- Lead with the actual task or question. Show the service, suite or supplier that makes it relevant when that context helps explain the task.
- Show what the plan already knows, where the answer came from and an edit action when the founder can change it. Open an answered task directly on its saved details. For a partly answered task, ask the next unanswered question. A simple task can have a single action.
- If she needs to ask someone, offer a short note, a contact and an optional follow-up date. Use a verb that describes what the main action does, such as **Save answer**, **Save follow-up** or **View in Money**.
- Link to Money when an arrangement has a financial consequence. Reuse its existing expense record across services and entry points. If a manually entered expense might match, let her choose **Use this expense** before linking. Preserve her quotes and payments. Keep an unknown charge as **Amount needed**. An included fee appears as included in the existing arrangement.
- Keep the billing basis she gives. A setup charge belongs in **To open**. A recurring fee belongs with recurring expenses. A per-pickup quote stays per pickup until a frequency is known. Tasks with no cost need only their own action.
- Track each fact separately. Owning a sharps container answers an Inventory question. A pickup arrangement answers a Safety question. Knowing the provider can resolve that question while the fee still needs confirmation.

**Acceptance example.** A founder records one sharps pickup arrangement for a suite in Vendors & Backbar. Opening the related Safety task from Today shows that provider and the opening services it serves. **View in Money** opens the same expense. Adding another treatment at the suite or reopening the plan keeps one charge. A later fee change updates that expense while preserving payments already recorded. Verify the return trip to the original task. This example is an interaction specification.

## Founder update, November 30, 2026: the application

The founder approved the V2 companion and its rose primary actions. This section wins over the older text below wherever they disagree, **inside the application only**. The landing page, assessment, PDF and email keep the standard below unchanged.

| Role in the application | Value |
|---|---|
| Primary action | Rose #9A5667, hover #7F4453 |
| Selected option, current step | Rose outline, soft rose surface #F6E8EA |
| Done, received, on file, saved | Sage #64795D on #E8EEE4. Sage is confirmation, not action |
| Staircase, candles, milestones, meaningful accomplishment | Champagne gold #C9A05F |
| Attention (date at risk, late delivery, possible double payment) | Amber on #FBEED6 |
| Text, backgrounds | Charcoal #35332E on warm cream #FAF7F2 and #FFFDF9 |

White on rose #9A5667 has contrast 5.9:1. Playfair Display is kept for moments (the greeting, a decision's question, a candle lighting). Screens, controls and numbers use Inter. Real product photos and company marks are used where the exact product or company is known, always over a drawn silhouette. No em dashes in customer copy. Details: [docs/companion-v2.md](docs/companion-v2.md).

Use the same circular initials and brand tint on brand shelves and branded product photos throughout Vision and My Menu. Place the mark at the upper right of photos, scale it to the thumbnail and keep selection controls separate. Display the full brand name on brand cards.

## Ember and the guided companion experience

**Guided by Ember** is a proposed name for the experience the founder and ChatGPT designed on November 30. The [product brief](PRODUCT-BRIEF.md#product-experience-direction-and-ember-the-founder-with-chatgpt-november-30-2026) and [approved Ember and Candle 01 direction](design/approved/ember-candle-01-direction.md) define how it runs.

Candle 01 follows **Imagine → Personalize → Reveal**. Give the founder one decision at a time. In Personalize, keep the model, its budget tag and her recorded amount together. A tap reveals the relevant estimate, comparison or ownership controls. Keep unresolved scope and budget risks visible. A treatment picker and a visible list of her selections keep the current choice in view. A selected brand with researched products opens its own list. Reveal is the overview she explicitly asks for. Once Vision is saved, the first Today shortcut opens her service menu to price one service at a time. When her candle lights, Ember gives one step from her saved vision and lets her continue to her actual next milestone.

Use the founder-supplied staircase, arc, flame and MEDSPA MILESTONE lettering for the website and application identity. The canonical full artwork is `public/images/medspa-milestone-logo.png`. Ember guides decisions. Candles are a supporting theme for milestones.

Use Thoughtful for an engine-confirmed budget stretch and show its known dollar gap. Keep the preference selectable and offer an explicit timing choice. Use Attention to ask for a missing quote, label the founder’s estimate as hers, and keep it separate from known costs. Use Caution for unresolved scope with visible text. Exploration never places an order. Use Celebration when a vision is saved. Each new candle gets one hop to its own wick, including milestones reached out of sequence. Reduced motion shows the settled state. The transition should recall an actual unresolved choice and offer one achievable next step when Claude’s engine exposes that summary.

## Brand principle

Sage represents action. Champagne gold represents progress. Ivory and warm white create calm. The experience should feel like an attentive, premium consultation, not a dense administrative dashboard. Make useful next actions obvious and recognize what the owner has already accomplished.

## Shared tokens

Use `public/brand-cohesive.css` as the common web token source; load it after legacy styles. Reuse tokens and common components rather than inventing colors per screen. PDF and email renderers should use equivalent values suitable for print and email clients.

| Role | Value |
|---|---|
| Primary action | #64795D |
| Hover/active | #506449 |
| Selected/positive surface | #E8EEE4 |
| Page background | #FAF7F2 |
| Card surface | #FFFDF9 |
| Main text | #35332E |
| Champagne progress/accent | #C9A05F |
| Subtle border | #DEDBD1 |
| Supporting blush | #F6EEEB |

White text on primary sage has calculated contrast 4.74:1. Use dark sage for links and other small text on light backgrounds. Gold is decorative or progress-related, not low-contrast body text. Keep warnings/errors distinguishable by text/icons and meaningful semantic colors. Do not use brown primary CTAs anywhere. Avoid making every action primary: secondary actions use a sage outline or quiet text treatment.

## Components and layout

- Buttons come in two looks, both pills (Build 254, `public/styles/buttons.css`): the **main button** is plum with the start card's soft gradient and gold edge; the **second button** is cream with a thin border. Rows, tiles, tabs, filters and text links are not buttons and keep their own look. Inputs and cards keep rounded corners (about 10px). Legible labels, at least 44px touch areas, and 16px form input text. Prefer thin borders and very subtle shadows.
- Keep Bodoni Moda wordmark, Playfair Display editorial headings, and Inter working text and controls. Maintain a clear type hierarchy, with concise headings and readable body text.
- One prominent next action per view. Secondary navigation, skip, back, download, and optional help remain available without competing with it.
- Selected answers use a soft sage surface, sage border and a recognizable radio/check state. Keep keyboard focus visible; do not conflate focus, selection, disabled and error states.
- Use consistent line icons and natural spacing. Do not stack redundant introductory cards or duplicate plans. Mobile first; use normal page scroll for results and workspace.
- Use brief transitions around 180–300ms where practical. Do not animate every element or delay input. The staircase may have a longer, restrained completion glow. Respect reduced motion, static fallbacks, keyboard navigation and readable contrast.

## Landing hero

Preserve approved left-hand headline, supporting copy, CTA wording and layout; primary CTA color changes to sage. Keep Emma's fictional text-message story, tilted phone and tablet. Bring faded recognizable Word checklist, Excel budget grid and Apple Notes supplier list together behind the devices, near the phone/left side of the tablet. Use recognizable document and spreadsheet interface cues, not a claim of integration or partnership; no fabricated costs. Third-party names remain readable plain text. Public technology tiles use consistent neutral sage initials, not official third-party logos. The hero uses generic document-category icons with familiar blue (Word), green (Excel), and yellow (Notes) accent fills, and a blue Emma avatar. These illustrative accents are exceptions to the neutral technology tiles; preserve app names, with two-line headings, consistent internal margins, and clipping as a fallback only; text must fit fully within the angled paper before clipping. Tablet is the clearest destination. Remove the large arrowhead, floating “Your clear plan” badge and glowing tablet border. A brief fine gold light travels from her last message to the golden staircase itself; the stairs and star illuminate, then settle. A fine, understated gold tether remains visible from the final message to the staircase after the animation, including static and reduced-motion views. No arrowhead or floating label. Keep the tether secondary to the devices. Use a visible deeper-gold core with a soft champagne halo; verify the moving light on the actual pale background. Preserve complete static content, optional replay and reduced-motion behavior. Do not redesign the left-hand story.

## Assessment, results and product

One question at a time; one biggest priority, multiple applicable services and resources, optional uncertainty, no mandatory financial questions in onboarding. The staircase visibly acknowledges completed steps. The assessment modal is only for questions; completion transitions directly to the full-page personalized result, not a second reveal confirmation or a second action plan. Preserve existing answers, progress, example separation and storage-failure fallback. Returning visitors resume their saved plan by default. Provide a quiet, reachable Start over link on the personal summary and guided plan; explicit confirmation is required before clearing local answers and progress. It does not delete an online plan. Edit answers remains the non-destructive choice. Keep one personalized plan as the source for the results, app and report. Show what we understood and one clear starting point, with further guidance available progressively. Costs remain available in the fuller plan with sourced ranges when available and unknowns clearly identified. No clinical data or implied professional approval.

## Email, PDF and future screens

Carry the same ivory, sage, charcoal, gold and restrained blush language into the report, email and optional setup service pages. Email and PDF are readable, accessible, dated snapshots of the same plan; the app is its interactive execution. Do not imply email PDF delivery or paid services are operational until implemented and tested. Preserve actual links and clear scope.

## Release gate

Before publication, reconcile PR #13 (completion and native state selection) and PR #14 (hero, shared palette, full-page handoff). Do not combine redundant confirmation or action-plan screens. Verify desktop and phone widths (320/390px plus tablet and desktop), all primary/secondary/disabled/focus/selection states, animated and reduced-motion versions, no-JS hero, back/skip/return, persistence and unavailable-storage fallback, existing costs/tasks, and deployed asset versions. Run regression tests; check actual rendered screens rather than relying on source assertions. Keep public deployment separate from branch completion; report staging URL and exact commit. Do not change live payment settings, pricing or the business model.

This is the durable design standard for new work. Existing surfaces, PDF and email still need an audit and implementation review; the current PR is not a certification that every screen conforms.


## Latest consultation and conversion standard — November 28, 2026

Eight core screens, four calm phase labels: Your journey, Your practice, Your foundation, Your essentials. Group related canonical answers on each screen. Conditional device/platform questions stay in the appropriate screen. Defer team, email-provider preference, budget and opening date; preserve prior answers and treat omitted information as unknown. No visible numerical countdown. The initial 15% gold illumination is decorative welcome progress, not claimed completion; accessibility values reflect actual answers.

At completion, the plan is built and persisted before a skippable 4-second visual summit (founder extended it from 2.5 seconds on November 29, 2026). The staircase finishes, settles into the existing emblem, and displays three actual profile summary lines. Do not imply active financial calculations or delay a reduced-motion user. Then show one compact practice snapshot and one recommended priority. No fabricated opening ranges or savings. Keep money tools in the full plan, with unknown amounts not treated as zero estimates.

Value-first capture: no required name/email before questions or the result. When the service is configured, optional first name and email fields appear within the result, with a visible Continue without email. Both paths access the same plan. Explain the browser-only tradeoff and supported online fields; keep name optional and marketing consent separate. The secure return-link email and generated PDF attachment are implemented in the engine review source; the experience follow-up adds matching email and PDF presentation. Real inbox delivery and mail-client checks still require a configured environment; do not advertise them as deployed until verified. A local report download remains available. Anonymous users can request a link later.

Track assessment starts/completions, snapshot-to-email requests and verified email links, first useful workspace actions, and revenue per unique eligible visitor (or per assessment start, separately labeled). No invented benchmarks, no hard email gate, and no pricing pivot. Existing proposed one-time offer and optional setup service remain undecided commercially. Analytics events/consent, actual browser QA and deployment remain outstanding.

## Interaction standard for the seven candles

| Moment | Question the screen answers | Candle 01 implementation |
| --- | --- | --- |
| Imagine | What could my practice look like? | Service photography, assessment selections, opening and future intent, and a separate customization control |
| Personalize | What works for this service? | One workspace per service. Explore verified options, record ownership, enter a preference or decide later. |
| Collect | What have I chosen so far? | My collection opens over the current task. Every row comes from the plan and links back to its decision. |
| Review | What does my plan include? | Opening menu, future ideas and proposed prices each have their own section. Missing prices remain blank. |
| Complete | What have I accomplished, and what comes next? | The milestone saves explicitly. Ember lands on the newly lit candle and the engine supplies the next action. |

Use the shared route row for a choice leading to another screen, the metric for a count derived from the plan, and the segment control for mutually exclusive review sections. Keep one primary destination in the action area. Give a short list a count, use a vertical reading order, and keep secondary evidence behind a named disclosure. Use the common ceremony with its reduced-motion state.

A work in progress, a shortlist entry, a preferred option and owned equipment carry different meanings. Use each candle’s engine contract to decide which states apply. Show purchase commitments only when the plan contains one. Images of a treatment may identify the service. Exact model photography requires a reviewed model asset. A model lacking one uses the manufacturer name and an explicit photo status.

These patterns are implemented in Vision. Apply them to the other six candles as each candle receives its own end-to-end customer walk.
