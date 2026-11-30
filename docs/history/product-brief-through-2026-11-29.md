# Medspa Milestone — shared product brief

**Updated:** November 29, 2026

**Audience:** The founder, Claude, ChatGPT, and future collaborators.

**Purpose:** Keep product decisions consistent across conversations and implementation. Read this before proposing a new business model, changing the offer, or expanding the application.

This brief consolidates the founder's conversations, a practitioner's discovery interviews, and the repository. It distinguishes the intended product from what exists. The founder's latest instructions take precedence over older notes. Update this document as decisions change; do not treat an earlier proposal as permanent approval.

## Claude review and integrated follow-up (November 29, 2026)

Claude's review fixes are on `claude/review-pr19`, not on the original PR #19 branch. The subsequent `chatgpt/plan-review-followup` branch starts at Claude's corrected commit `06572a9`, includes PR #20's presentation improvements, and addresses the four product follow-ups: progressive document forms, explicit competing-quote choices, software-cost coverage, and preserved document history with review flags. It also closes a remaining unverified-report fallback-text gap. See [the integrated review handoff](docs/plan-review-followup.md). These changes are source for review, not a production deployment. The staging inbox/attachment/private-link test remains open.

## Customer experience follow-up (November 29, 2026)

While Claude reviews the engine, `chatgpt/launch-experience-polish` adds presentation improvements on a separate branch: a compact mobile workspace that keeps the first action visible in the tested small-phone cases, a branded report email, and clearer roadmap and meeting-sheet presentation in the eight-page PDF. The engine rules, knowledge, costs, accepted homepage, pricing direction and eight-screen assessment remain unchanged. See [the experience review](docs/experience-review.md) for the fictional previews, 127 passing tests and remaining release checks. Responsive browser frames have been reviewed; physical devices and real mail clients have not.

## Current implementation — launch companion engine (November 29, 2026)

The founder authorized building the engine for a later Claude review. The implementation is on `chatgpt/launch-companion-engine`, based on `master` at `be18139e84e2a5f5d2f2a76af648dd23cf8cafc1`. This section supersedes older implementation-status statements below. A review branch does not establish a production release.

**The product is a launch companion with regulatory awareness.** It helps an owner understand her next decision, make progress, record her numbers, and know what to confirm with the appropriate professional. It does not determine eligibility to practice or provide clinical authorization. The founder's motivation remains helping prospective owners make their dream practical; affiliate revenue must never determine a recommendation.

### What is implemented for review

- The existing eight-screen assessment feeds one deterministic planning engine. It recognizes already reported work, chooses a starting priority, sequences the roadmap, and carries explanations into both the workspace and report. The landing page and accepted hero artwork are preserved.
- A completed assessment shows recognition, a starting action and **Open my action plan** before the longer recap. Email saving is optional. Unknown answers remain honest unknowns; no second mandatory questionnaire is introduced. Detailed costs stay in the workspace.
- The workspace can record task progress, context-specific professional confirmations, quotes and actual expenses. An owned item does not become a new purchase, a suitability approval or a cost-free asset. A changed situation can require review while preserving the history of completed work.
- Cost totals use the owner's inputs and explicit billing frequencies. They distinguish opening spending, recurring monthly equivalents, estimates, quotes and missing amounts. Separate expenses add independently; an aggregate software bill is not added again after itemization. Recorded opening spending and accepted ongoing obligations survive a service change. A past recurring bill alone does not imply future overhead.
- The report has eight branded sections and is generated from the same canonical plan as the workspace. A fictional Emma reference PDF is included. The existing requested-email backend now generates and attaches that PDF, and authenticated report download is implemented. Automated tests exercise mocked delivery; real inbox delivery still needs a configured-environment check.
- The PDF contains a stable return address and QR code. Private login tokens stay in the requested email. The report is a dated snapshot, while the workspace reflects subsequent changes.
- The published pilot knowledge snapshot contains 83 records across ten libraries. It supports business-side skincare preparation and generic microneedling equipment, consumables and adviser questions. Detailed injectable, energy-device and body-treatment recommendations remain explicitly unsupported. There are **no researched state clinical domains, numerical reference prices or published state warnings** in this release. Missing research is visible, never a green light.
- Knowledge is maintained in reviewable JSON records, with sources, review dates, immutable releases and compiler checks. The engine uses those reviewed records; it does not generate professional claims in an unrestricted live AI conversation. There is no automatic AI publishing pipeline.

See [the Claude review handoff](docs/engine-review-handoff.md), [engine contract](docs/engine-contract.md), [knowledge maintenance](docs/knowledge-maintenance.md) and [report delivery](docs/report-delivery.md) for the implemented boundaries and checks.

### What remains before a customer release

Claude's code review, physical phone/tablet interaction and configured email-client/inbox/return-link testing remain release work. The experience follow-up adds responsive browser checks at four widths using isolated fictional plans; these do not replace physical-device and delivery checks. Production publishing follows the existing workflow in `PROJECT.md` after review.

Broader specialty/state research, exact-model and location-detail editors, a knowledge administration screen, automated monitoring/reminders, delivery retry history, analytics, and a fully verified paid experience are future work. Core context handling supports more detail than the current assessment collects; do not claim that a broad ownership checkbox identifies an exact device model or that selecting an existing software brand confirms its subscription tier.

Pricing and paid scope remain unchanged and unvalidated. Do not turn the proposed $200 one-time direction into a finalized public offer, introduce a subscription, promise a paid consultation or claim a conversion lift from this implementation. Recommend useful products regardless of affiliate availability and disclose any actual commercial relationship when introduced.

## Latest consultation and conversion decision

The founder approved a compact eight-screen, four-phase consultation, a brief branded staircase reveal and one practice snapshot. Give value before optional first name/email capture. Both anonymous and email paths open the same live plan. Keep cost details later; never fabricate a savings claim or change to monthly pricing based on generic funnel advice. Private email links, local PDF downloads and requested-email PDF attachments are implemented in source; actual online operation depends on configuration and deployment. Deferred-profile editors, privacy-respecting analytics and the remaining live-environment checks are not complete. See [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) for the latest standard.

## Latest founder-approved design standard

[DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) is the mandatory visual and interaction standard across the landing page, assessment, results, workspace, PDF and email. Sage is action, gold is progress. No brown primary CTAs, oversized arrow or floating plan badge. Complete the assessment directly into one full-page personalized plan. These instructions supersede any conflicting older descriptions below. Source and staging verification remain separate.

## Latest founder refinement — assessment completion (November 28, 2026)

Finishing the assessment must immediately deliver a useful result. The first mobile viewport should show recognition, the recommended starting priority, and a clear way into the action plan. Keep the completed gold stair cue compact; place the detailed profile and existing-assets recap behind a disclosure after the recommended action.

The main result button opens the owner's populated action-plan overview. It must not start another questionnaire or immediately ask the owner to resolve an answer they deliberately left undecided. State, services, and other unknowns remain explicitly unresolved, with their real task prerequisites intact. Further clarification happens only when the owner deliberately opens that task or edits their answers. Preserve existing answers, recorded work, and separate example progress.

The founder subsequently requested a softer success feeling in the result and product: warm ivory with blush pink and sage green, primary actions (now sage, per DESIGN-SYSTEM.md), and gentle fades between screens. Keep the gold staircase, existing readable type, and compact completion layout. Motion belongs to navigation, not field edits; reduced-motion preferences receive a static presentation. The state picker must retain the chosen option without replacing and refocusing the native control.

This is a development change documented in `docs/assessment-completion-review.md`; publication requires a separately verified deployment.

## Current implementation review — guided first action (November 28, 2026)

### Latest founder refinement — animated landing artwork

The founder approved replacing only the hero's right-hand artwork with a phone conversation leading into an organized tablet plan. Preserve the accepted left headline, supporting copy, CTA, spacing and header. Keep the document checklist, budget sheet and supplier list softly grouped behind the devices. Use a fictional contact name (Emma), not a family member's real name. The phone's questions appear after brief typing dots; the final wish for a clear plan sends a warm gold light toward the tablet, whose plan cards come into view. Play this short sequence once on entering view, then hold the complete scene; provide a quiet replay control and a complete static view for reduced motion or unavailable JavaScript. This is illustrative product artwork, not a real chat, connected account or guarantee of launch readiness. Do not introduce fabricated cost figures. The focused hero branch and private review do not establish deployment to the public domain.

The background papers now show familiar unresolved choices: GlossGenius?, Aesthetic Record?, Square?, Circadia?, and Face Reality?. Most stay static; only Aesthetic Record and Circadia softly type during the existing short sequence. On mobile and desktop, use a subtle traveling gold light from the final wish to the staircase logo; no arrowhead or floating destination label. Keep the phone as the primary motion and preserve the approved left hero exactly.

The founder approved coding the research-informed **personal summary → explained roadmap → useful action → saved outcome** experience for review. This update builds on `chatgpt/personalized-assessment-v2`; it does not establish that either branch is on the public domain. The older implementation tables below describe their stated historical snapshot. For this development branch, use this section and the current code instead.

- Keep the accepted homepage and the light ivory/champagne/sage identity. Refine the assessment result and guided product, with readable text, quiet line icons, a single highlighted next step, restrained transitions, and reduced-motion support.
- One biggest challenge sets priority. Services, owned items, and existing technology remain multi-select inputs. Recognize existing progress before asking for more work.
- Present one starting action and two expandable upcoming steps. Explain why the action fits the owner's answers. Future steps retain their real prerequisites; a roadmap preview does not mark anything complete.
- **Latest founder refinement: introduce money later.** Remove the budget question from initial onboarding and keep cost-entry, rent-comparison and device-quote tasks out of the initial guided path. Preserve existing saved budgets and all full-plan cost features. The welcome should emphasize understanding, orientation and a useful next decision; cost planning is available when the owner chooses to explore it.
- The optional cost action records an amount, billing frequency, and estimate/quote/bill status into the existing cost model. Show the monthly equivalent and a plainly labeled partial total. Unknown costs remain unknown; adding one bill does not complete the entire cost review. Broad cost ranges are a future content layer that must use maintained sources, assumptions and dates; do not invent prices or imply personalized quotes.
- **Latest founder refinement: visibly illuminate the staircase after every completed assessment step.** Use a warm gold traveling highlight and soft glow, with a fuller star glow at the completed plan. Keep interaction immediate and replace movement with a steady highlight under reduced motion.
- If the practice's state or services are unknown, keep those decisions open in the result. Offer clarification when the owner chooses the corresponding task; do not force another question before the plan. A completed checkbox cannot substitute for the missing information or for outside professional confirmation.
- Keep example and personal progress separate. Entering the example, reloading, and returning must preserve partial assessment answers and recorded work. Example content is labeled and cannot be saved over an online personal plan.
- Offer email saving after useful value, without forcing it before the first action. Online access still depends on the existing Worker, storage, and email configuration; a static review copy supports browser-local work only.
- Existing vendors are recorded choices; comparison options are conditional suggestions. Showing Google, Square, or another provider is not a connection, partnership, or suitability guarantee.

The implementation includes a personalized assessment/workspace, cost and roadmap rules, local progress, and optional server-backed plan-access code. It is broader than the early static-demo snapshot below. Paid fulfillment, production configuration, and the final paid scope require their own verification. The intended **$200 one-time** offer and optional fixed-scope technology setup remain the commercial direction.

The November 28 beauty/UX research informs design hypotheses, not a claim that all women prefer one aesthetic or that these changes have demonstrated a conversion lift. Judge the review by whether a prospective owner understands her starting point, completes a useful action without narration, and can return to it.

### Next phase after the onboarding review: report and action plan

The founder's latest direction gives each surface a distinct job. The emailed report should be one coherent PDF: the owner's situation, recommended steps, and the reasons those steps fit. The app should reflect the same plan as an interactive action plan, with saved decisions and a clear place to resume. Generate both from the same structured practice/plan data so they cannot silently diverge. The report is a dated snapshot; the app reflects subsequent progress.

An optional digital-setup consultation can be offered after delivering that value. Its scope, price, scheduling and fulfillment still need definition. A broader business discussion was raised as a possibility, not a finalized service or a reason to replace the product. The November 28 coding pass recorded that direction. The November 29 engine branch now implements the requested PDF attachment path in source; a consultation checkout or new service promise is still outside scope. Actual email delivery remains a configured-environment check.

## Latest founder alignment — outcome-first product experience (November 28, 2026)

This section supersedes earlier funnel, CTA, demo and design descriptions where they conflict. It records the founder's latest decisions and agreed direction, not a claim that these features are deployed.

### Positioning
**We sell the outcome, not the software. Give away the direction; sell the execution.** A practitioner is not looking to try a demo. She wants to resolve the chaos of opening her own practice. The assessment is how we understand her, the recommendations deliver immediate value, and the app makes the plan easier to execute. The product is the business-side companion, not an EHR or clinical system.

### One continuous customer journey
1. Landing page promises clarity. Target CTA: **Build my free medspa plan →**. Microcopy: **Free assessment. Personalized to your practice.** Switch this CTA only when it actually leads to a functioning personalized flow; preserve the existing truthful sample demo in the meantime.
2. Free assessment: one relevant question at a time, elegant light card choices, soft transitions, adaptive questions. Capture state/locality, launch stage, services, professional roles, space/team, existing purchases/tools, budget and timing. Allow uncertainty; don't make people answer questions they cannot know yet.
3. Generate one actual personalized practice plan, not a series of disconnected mini-reports. Show a useful consolidated free result with tailored recommended room/setup, equipment, supplier options, technology stack, opening/recurring costs, relevant questions and prioritized next steps. Give a downloadable free PDF of the same plan. Specific recommendations must be conditional on supported evidence and user circumstances.
4. The result page **is the personalized application experience**. Populate the user's workspace from assessment data. Let them explore their own plan and experience connected interactions, not just view an empty app or switch into fictional Willow Aesthetics. Let meaningful changes update relevant tasks, costs, purchases and stack. Keep the free recommendations accessible; define which edits/progress are preview versus paid before charging.
5. A polished personalized results email contains useful recommendations and a secure link back into the same private practice workspace. Immediate web results and email return both open the same plan; no repeated onboarding, no second sales questionnaire, no public links exposing business data. Email requires actual delivery infrastructure and consent for marketing separately. A PDF is a portable snapshot, not a second disconnected plan.
6. Purchase unlocks continued use of the workspace already created, with saved progress, operating cost management and supported launch activities. No re-entry of answers or starting over. Current intended price remains $200 one-time, not a validated or finalized public offer; access duration, scope, support and terms still need agreement.
7. Optional fixed-scope Digital Foundation IT implementation is offered in context when a customer needs help executing technology decisions. Owner retains account control; clinical content and professional judgments remain with qualified people.

### Additional industry knowledge
See [Industry knowledge — avoidable launch costs](docs/industry-knowledge-cost-protection.md) for the founder's supplied Google AI research. Treat its numeric benchmarks and business model proposals as unverified; the founder explicitly instructed us not to change direction. Use relevant risk checks in the existing launch companion, not a new product or price structure.

### What the app must understand
Build around real opening and back-office decisions: location/lease, utilities and sink/plumbing questions, equipment exact model and maintenance, authorized suppliers, startup supplies and recurring tips/cartridges, product brands and account requirements, software plan capabilities and overlaps, booking/payment/forms/charting configuration, domain/email/phone/security/hardware, cleaning/waste, insurance, payroll/bookkeeping and renewals. Research relevant examples such as Circadia, Face Reality, Zemits, HydraFacial, SkinPen, Aesthetic Record, GlossGenius and Square; these names are examples to evaluate, not automatic recommendations or endorsements. Keep verified plan/model/source/date and unresolved questions with recommendations. Unknown costs are quote needed, never zero. Distinguish opening costs, recurring overhead, usage-based expenses, periodic renewals and actual cash due dates without double counting. Changes to services or equipment should propagate to relevant records while preserving unaffected progress.

Use state and locality to surface relevant questions and professional review tasks. Do not claim nationwide licensing coverage, certify compliance or treat a checklist as authorization. Keep patient data, bookings, intake responses, consent records, photos, charts and patient payments in appropriate external practice systems.

### Approved design and motion
- Hero subheader: **From uncertainty to clarity.** Headline: **Open your own medspa with confidence.** Supporting copy: **Know what you need, what it will cost, and what to do next.**
- Approved hero artwork: quiet warm ivory/champagne, faded iPhone Notes, spreadsheet and supplier list, one flowing path into a prominent light-mode tablet. No before/after room pictures, sticky-note clutter, extra floating benefit badges or competing arrows. Tablet is illustrative for now; replace it with real product visuals when available. The image represents how people naturally organize scattered thoughts, not simply a spa renovation.
- Brand mark: recognizable ascending hand-drawn stairs with elegant gold star/orb at top, no literal trophy. Retain serif wordmark. Light app, not a dark UI.
- Marketing website: editorial pacing, generous whitespace, asymmetrical composition, restrained serif/sans pairing, hairline dividers. Soft fade-in, slight upward movement, gentle blur-to-clear where appropriate, staggered one-time scroll reveals, restrained gold light along the arrow. Native scrolling, no scroll hijacking; respect reduced motion, mobile, performance, keyboard and CTA usability. Exact effects and spacing are design starting points, not hard requirements.
- Founder reviewed the published animation and said it was much better; **landing page is satisfactory for now. Do not keep redesigning it.** Focus next on the actual personalized product. Do not alter the CTA to promise a free personalized plan until that flow works.

### Next engineering milestone
Inspect the existing assessment-to-launch-workspace branch and open PRs before touching code; do not assume the preview is production. Establish a shared practice model and deterministic rules/calculations, with one data source for assessment, recommendation, report, email and app. Prove a vertical slice: change a service/equipment choice, see related purchases and recurring costs update, complete a task, and return to preserved progress. Then implement secure persistent storage, authentication/access controls and email/paid entitlements as needed before promising cross-device access. Keep sample and real customer data separated. No clinical data. Test with real prospective owners beyond the initial design partner.

### Acceptance criteria
- The visitor can explain what they receive without hearing the words demo or software features.
- Two materially different practice profiles produce meaningfully different plans, with existing resources respected.
- Free recommendations are useful and consolidated; both return routes open the same workspace without re-entry.
- At least one connected choice visibly changes the plan, purchases and cost view; unknown amounts and review dependencies are explicit.
- Paid conversion is transparent and does not erase or hold the free result hostage.
- No claims of deployment, legal clearance, validated demand or vendor suitability without evidence.

## 1. The business in one minute

**Medspa Milestone is a guided launch companion for an independent practitioner opening a medspa. It turns her situation into an understandable roadmap, helps her choose what she needs, and gives her the next action to move toward opening.**

The customer should feel: *I know what matters now, what can wait, where to go, and what this step will accomplish.*

| Question | Current direction |
| --- | --- |
| Who is it for? | An independent clinician, especially a solo NP or physician, preparing to open a first medspa and navigating unfamiliar business logistics. |
| What problem does it solve? | Scattered research, uncertainty about what applies, confusing purchasing and software choices, and no clear order of work. |
| What are we building? | A personalized launch roadmap with guided decisions, practical outputs, saved progress, and a curated in-app shopping experience tied to that roadmap. |
| What does the customer buy? | Help making and completing the decisions involved in opening, including knowing what to buy and what to skip. The exact first paid scope is still to be finalized. |
| What is the price? | **Current founder direction: $200 one-time.** Paid scope and public offer still need implementation; the current homepage says pricing to be announced. |
| What is the additional service? | Optional, separately priced, fixed-scope technology setup. A paid launch-coaching session is a new suggestion, not an agreed offer. |
| What exists today? | A static homepage and four interactive sample-practice demos. The personalized assessment, customer accounts, paid companion, and shop are planned. |
| What is the broader vision? | A useful office-manager companion for opening and, if demand supports it, selected ongoing administrative work. |

**Product first.** The setup service can help a customer delegate specific work. It should not silently become the central business or an ongoing helpdesk.

## 2. What changed most recently

**Founder clarification, November 28:** Preserve the emotional connection between the problem she is facing now and the practice she wants to open. The plan should demonstrate immediate understanding and value, then showcase an app that helps her act on it. The founder’s current intended offer is a **$200 one-time fee**, superseding the earlier monthly/annual pricing suggestions. Public pricing, paid scope, and checkout are not implemented by this UI refinement. The interactive sample is the current demonstration, not a completed personalized app.

The founder's latest clarification takes precedence over the earlier $99 discussion:

- **Pricing direction is $200 one-time.** This supersedes the earlier $99 and subscription suggestions; willingness to pay remains unvalidated.
- **The shopping experience is part of the product vision.** The owner should find relevant supplies and equipment inside her roadmap, understand why she needs them, and know when to purchase.
- **The product provides useful guidance.** It does not determine whether someone is legally or clinically authorized to open or perform treatments.
- **Professional review of claims and terms is needed.** Calling the product a guide, adding a footer disclaimer, or showing completed checkboxes must not be treated as automatic legal protection.

The founder mentioned starter kits priced around $169 as a reference point. That is a founder-supplied observation, not a verified competitor benchmark or proof of demand for this product. Do not publish it as research or use it to invent a new price.

## 3. The customer and the job she needs done

The useful initial segment is defined by **stage and unresolved decisions**: a practitioner close enough to opening that she is choosing space, suppliers, equipment, and technology. She may understand treatment delivery well while being unfamiliar with business setup.

Do not define the customer by an assumed age range, assume every owner has a large budget, or treat the initial practitioner interview as representative of all medspas. Established chains and enterprise practice management are outside the first customer focus.

The discovery interviews describe a repeated problem: finding information is possible, but deciding whether it applies and what to do with it remains difficult. Specific examples include supplier account requirements, expensive product bundles, suitable equipment, business email, overlapping software subscriptions, and what to confirm about a space.

The initial practitioner is a design partner and product lab. Her actual use can expose confusing workflows and useful features. Her enthusiasm does not establish market size, conversion, retention, or a validated selling price. Other prospective owners must test the experience and face a real offer.

## 4. Four connected problems, with useful outputs

These are the four agreed homepage demo scenarios. They are also a way to organize the product's opening journey; their exact paid depth remains a scope decision.

| Owner's question | What the product helps her do | A useful output |
| --- | --- | --- |
| **I need to find a location.** | Compare spaces and costs; identify unanswered questions before committing. | A comparison, questions for the landlord or appropriate professional, and a concrete next action. |
| **I don't know what to purchase.** | Build a room list around planned services, available space, budget, and things already owned. | Essentials, later purchases, owned items, and explained shopping options linked to the roadmap. |
| **I need to find suppliers.** | Understand account preparation and find official application routes. | A preparation list, relevant official links, questions to confirm, and application progress. |
| **I'm overwhelmed by technology.** | Choose a sensible starting combination of tools and avoid paying twice for capabilities already included. | One explained starting recommendation and setup steps for the relevant domain, email, booking, forms, or website decisions. |

The larger opening vision includes establishing the business, location, suppliers, treatment room, digital foundation, costs, and opening-day preparation. These are journey categories, not evidence that every section is implemented or that the app provides professional advice in each category.

## 5. The experience we are designing

| Stage | What the visitor sees or receives | Status |
| --- | --- | --- |
| Homepage | The opening outcome and an invitation to explore a relevant scenario. | Built. |
| Free demo | Willow Aesthetics, a fictional sample practice, with choices and a sample plan. No account or email is required. | Built; sample choices persist in that browser. |
| Free assessment | Relevant questions about her own practice and current situation. | Planned; exact questions and email-capture point are not finalized. |
| Free result | A useful starting recommendation, why it applies, and a first action. | Planned. |
| Paid companion | Her own roadmap, supported guided journeys, shopping guidance, saved decisions, and a clear place to resume. | Planned; final price, access terms, and initial scope remain open. |
| Optional setup | A defined technology task or package she can delegate for a separate fee. | Proposed service; exact deliverables and pricing are open. |
| Follow-through | Helpful reminders and explanations linked to her actual progress. | Planned; no email workflow exists in this repository. |

The free result needs to be useful on its own. The paid experience should continue the work and save the owner from assembling everything herself. The current demo is a demonstration of that value, not a customer's actual launch workspace.

### After she builds her plan

The intended first screen answers four questions: **Where am I? What should I do next? Why does this matter? What will be possible afterward?** It should make one useful action prominent, with the wider roadmap available for context.

Every substantial step should contain:

1. **The decision or action**, in plain language.
2. **Why it fits this practice**, using the owner's relevant answers.
3. **What to prepare and where to go**, including a reliable resource or vendor destination.
4. **What counts as complete**, separating owner-reported progress from externally verified facts.
5. **What it enables next**, so progress means more than a checked box.

**One clear starting recommendation is preferred.** Explain it and make alternatives available when they help. Do not return three equally prominent options and leave the customer with the same original decision burden.

### Example: professional email

If she already has a domain and a booking provider, the tool first checks what she has and what her provider covers. It then helps her decide what additional email or website setup is actually needed. The plan can guide her through choosing an appropriate email service, connecting the domain, testing the address, and recording account ownership.

The outcome explanation is practical: she now has a working business address for supplier correspondence and business communication. Buying a domain alone does not create a mailbox or website or establish legal business status. A domain is not required to create social media accounts. Vendor-specific recommendations need verified current information.

### Returning after an interruption

The intended paid product saves decisions and resumes the unfinished step. If an answer changes, affected recommendations and dependencies should update while relevant completed work remains intact. These are planned requirements, not claims about current account or synchronization features.

A follow-up email should help the owner resume or understand what she accomplished. The earlier suggestion to upsell every five days is not an adopted communication policy. Offer setup help when delegation is relevant and let the customer understand its separate scope and price.

## 6. The in-app shopping experience

**Accepted direction:** connect the roadmap to what the owner needs to purchase. It should feel like someone has thought through her room and launch with her.

**Recommended first implementation, still a proposal:** a curated shopping area inside the plan, with purchasing completed through the relevant retailer or authorized supplier. This provides the shopping experience without immediately adding merchant checkout, fulfillment, returns, or stock management. The founder has not yet selected the transaction model.

A useful item card could show:

- What the item is for and why it applies to the selected services.
- Whether it is needed now, later, already owned, or unnecessary for this plan.
- Relevant fit considerations and what must be confirmed before purchase.
- A sensible starting option, with alternatives when budget or requirements differ.
- A dated price estimate and source, rather than a promise of current stock or permanent pricing.
- A link to the appropriate seller and a planning status such as shortlisted, ordered, or received.

For example, room furniture should appear in the context of services and space requirements. A room list should not encourage a large purchase before the relevant location questions have been resolved.

General business items may be found at ordinary retailers. Prescription products and treatment equipment require their own appropriate supplier and professional checks; a general marketplace list is not an authorization to buy or use clinical products. Do not prescribe treatment quantities or represent a shopping list as a complete clinical setup.

Startup purchasing is distinct from ongoing inventory. Shipment scanning, automatic product depletion, lot-to-patient tracing, expiry management, and reorder integrations came from discovery interviews; they are not committed first-release features.

Affiliate links are a possible later revenue stream. Recommendations should follow the customer's needs, and any commission relationship needs clear disclosure near the recommendation. See the [FTC's affiliate guidance](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking).

## 7. The recommendation engine and content

Relevant assessment inputs may include stage, location/state, services, target opening date, existing equipment and accounts, budget constraints, and the current blocker. Ask questions because their answers change the plan. The final schema is an implementation decision.

The proposed decision approach is to identify requirements, respect existing resources, eliminate unsuitable options, and explain a starting recommendation based on fit, total cost, and unnecessary overlap. Do not invent a scoring algorithm and describe it as approved or clinically validated.

For vendor or product facts, record the official source, relevant plan or product, verification date, and any unresolved conditions. Focus on the facts that change a recommendation. If a material fact is unknown or stale, turn it into a clear verification step instead of guessing. Supplier acceptance of an NP, required oversight, and suitability of a location cannot be inferred from a generic profile.

The durable value should come from retained context, useful sequencing, maintained guidance, actionable outputs, and continuity. More links or a longer checklist alone will not demonstrate it. AI can assist implementation, but “AI-powered” is not the customer outcome.

## 8. Money, packaging, and support

| Revenue idea | Current status |
| --- | --- |
| Paid launch companion | Central product direction. Current intended price: $200 one-time. Included scope and access terms remain to be defined; the previous one-year format is not a finalized renewal policy. |
| Fixed-scope technology setup | Accepted optional service direction. Earlier figures around $1,500+ were exploratory. Scope, delivery terms, and final price still need definition. |
| Affiliate referrals | Possible later addition, with disclosure and independent recommendations. |
| $300–$500 launch-plan session | A new suggestion from Claude. Not selected as the first offer, approved as a price, or assigned to anyone to deliver. |

The paid companion needs a defined deliverable before a price can be assessed. Distinguish access duration, supported journeys, shopping guidance, updates, and included support. Do not quietly add unlimited advice, two weeks of email support, automatic annual billing, or lifetime access.

**Website recommendation while the offer is unsettled:** describe the paid companion as coming soon, without a settled numeric price, while keeping the existing free demo accessible. Update the public price when the revised package is decided. This is a recommendation, not a website change made by this document.

A hosted payment flow is a reasonable implementation starting point when there is a real offer to fulfill. The founder's payment-account status is unknown. A Stripe Payment Link still uses a Stripe account; these are not mutually exclusive options. [Stripe's official Payment Links documentation](https://docs.stripe.com/payment-links) describes the hosted flow and account requirement.

The technology service should have explicit deliverables, completion criteria, handover, and support boundaries. The owner should control her accounts. The founder has not chosen a business built around general consulting or indefinite IT support.

## 9. Guidance, trust, and professional review

The founder has explicitly raised the need for legal protection. **This brief defines product boundaries and review needs; it does not supply legal clearance or a finished legal policy.**

Prepare the actual offer, product screens, and data flow for review by an appropriately qualified lawyer. Ask that review to cover the claims being made, scope of guidance, commercial terms, privacy practices, affiliate relationships, and responsibility for decisions and third-party purchases. Do not assume a generic template fits the product or that a disclaimer removes responsibility for its claims.

This is also a design issue: the product should distinguish **information gathered, a question to confirm, owner-marked completion, and a professional confirmation**. If it records an external confirmation, identify the source and date. Recording that confirmation does not mean Medspa Milestone independently verified or certified the practice. Avoid “you're compliant,” guaranteed approval, guaranteed opening dates, or claims of comprehensive legal coverage. The FTC explains that a disclosure can qualify a claim but cannot fix a false claim; see [.com Disclosures](https://www.ftc.gov/system/files/documents/plain-language/bus41-dot-com-disclosures-information-about-online-advertising.pdf).

The first supported jurisdiction is **not confirmed**. A sensible starting proposal is the initial practice's actual operating state, once known. Do not infer it from the founder's home address. General planning workflows can proceed while jurisdiction-specific guidance is researched and reviewed.

### Data and functionality boundaries

- Keep patient bookings, intake answers, consent records, photos, charts, treatment messages, and patient-linked payments in the appropriate practice systems.
- Forms guidance means helping the owner choose or configure her vendor workflow. It does not mean collecting patient answers in this app.
- A business profile and nonpatient documents are potential future features, not permission to collect everything by default. Store only what a defined workflow needs and protect it appropriately.
- Legal, clinical, tax, professional eligibility, facility approval, and prescription decisions require appropriate external confirmation. The app can help prepare questions and record next steps.

The discovery interview also included bookkeeping, payroll, social posting, patient retention, treatment documentation, and industry trends. These inform the broader context; they do not all become product commitments.

## 10. Brand and interface decisions

**Brand:** Medspa Milestone.

**Homepage direction:** Connect the desired practice to the uncertainty of getting started: “You can picture your own practice. Let’s figure out how to get you there.” Demonstrate the value through a useful next step and an interactive plan.

**Supporting brand line:** “Your dream. Your practice. One milestone at a time.”

Keep the calm, warm, elegant identity: ivory, champagne, blush, terracotta, espresso, and sage, with the current staircase mark. Readability is part of the brand experience. The user wants to understand the screen quickly, especially inside the guided product.

The merged readability work uses **Bodoni Moda for the wordmark, Playfair Display for major marketing headings, and Inter for working screens and controls**. The claim that the fancy serif now appears only in the logo is not an accurate description of that code. Changing it further would be another design decision.

Phone use must work well. A laptop can be recommended for substantial account setup or comparison work, without making the mobile experience a dead end. The product should visibly distinguish questions, selections, recommendations, and next actions.

Keep claims tied to delivered functionality. Do not invent testimonials, customer numbers, verified savings, a guaranteed 30-day opening, professional endorsements, or evidence that nobody else offers this combination.

## 11. What the repository actually implements

**Verified source snapshot:** `master` at [`897efa0`](https://github.com/luispuello8/medspa-milestone/commit/897efa0d2dd0d1c0e2721d0b01ed2eaf770df6a1), November 28, 2026. [Readability PR #1](https://github.com/luispuello8/medspa-milestone/pull/1) is merged. A merged commit alone does not prove which version is deployed.

| Capability | Source status at this snapshot |
| --- | --- |
| Public homepage, brand, four sample scenarios | Implemented. |
| Demo choices, rent comparison, sample recommendations, saved sample plan | Implemented in client-side JavaScript. |
| Sample progress after reload | Browser local storage under `mm-demo-plan-v1`; not a signed-in account. |
| Assessment for a visitor's actual practice | Not implemented; homepage says opening soon. |
| Accounts, cross-device saved plans, paid access | Not implemented. |
| Checkout or payment fulfillment | Not implemented. |
| Email capture, email delivery, automated reminders | Not implemented. |
| Personalized shopping area, retailer integrations, supplier applications | Not implemented as a real customer service. |
| Full office-manager operations | Future vision, not implemented. |

The source is a static website: `public/index.html`, `public/styles.css`, and `public/demo.js`, with existing assets and Cloudflare configuration. [PROJECT.md](PROJECT.md) contains engineering and deployment notes.

HomeFlow is a separate product. Its task, recurrence, list, reminder, and onboarding patterns may be reusable after reviewing actual code. No HomeFlow reuse assessment has established that it can simply be renamed or connected to this product. Keep the products' repositories, deployments, and customer data separate.

The repo is currently public although the setup conversation called for private. Treat that as an unresolved repository-setting issue. This document contains product synthesis, not private interview transcripts, credentials, or identifiable customer records. Source visibility and public website availability are different settings.

## 12. Answers to Claude's current questions

| Question | Alignment answer |
| --- | --- |
| Who runs sessions? | No paid coaching-session offer or presenter has been chosen. Practitioner input does not automatically assign someone a coaching or cofounder role. |
| Which state first? | Unknown. Confirm the initial practice's operating state before promising state-specific guidance. |
| Stripe account or payment link? | Account status is unknown; a payment link is a payment-flow option, not an alternative to having the relevant provider account. Resolve this when implementing the actual offer. |
| Is the first package a $300–$500 session? | That is a new proposal. Current direction remains the paid product plus optional technology setup. |
| Keep $99 showing? | The founder has reopened pricing. Treat the public figure as outdated planning context until the revised offer is decided, and make availability truthful. No price change is authorized by this brief alone. |
| Collect email? | Planned as part of useful follow-through; exact capture point and provider remain open. A managed email-list service is a possible first implementation, so a custom database is not automatically required just for a waitlist. A real saved-plan journey has additional storage and authentication needs. |
| Founder story? | The known origin is an IT professional helping a practitioner navigate confusing opening logistics. Draft from those facts; obtain the intended public names, roles, quotes, and story details rather than inventing them. |
| More luxury typography? | Warm, elegant, readable design is the direction. The merged source retains serif marketing headings; evaluate the actual screen before changing it again. |
| Public or private repository? | Private was the intended setup; current metadata says public. This brief does not change that setting. |

These questions should not force a pivot to coaching before the product has a usable customer journey.

## 13. What to build next and how to judge it

**Recommended next implementation:** complete one real journey from assessment to useful action, saved outcome, and return visit. Connect that journey to the relevant purchasing guidance where it helps. This is a proposed delivery sequence, not a claim that the entire roadmap is already specified.

For example: an owner enters her services and existing items, receives an explained room-preparation plan, checks an important dependency, saves a relevant purchase decision, and returns to the next unfinished action. Keep scope small enough that the guidance and links can be maintained accurately.

Useful product checks:

1. Relevant differences in answers visibly change the guidance or tasks.
2. Existing equipment and software reduce duplicate recommendations.
3. A customer can explain what completing the next step accomplishes.
4. Each recommendation identifies what to prepare, where to go, and what remains to verify.
5. Progress survives interruption and clearly distinguishes planned, owner-completed, and externally confirmed items.
6. A tester can complete a useful action on a phone or laptop without the founder narrating the interface.
7. The eventual paid offer describes exactly what the customer receives, for how long, and with what support.

Observe the initial design partner using the product, then test with outside prospective owners and an actual price. Look for completed useful actions, return at the next relevant point, and payment. Daily use is not automatically the right success measure for an opening journey. Earlier suggested tester counts and conversion targets were hypotheses, not established benchmarks.

### Decisions still needed

- Exact first paid deliverable, revised price, access duration, renewal/refund terms, and included support.
- First jurisdiction and the limits of reviewed guidance.
- Shopping transaction model and the first maintainable product/supplier catalogue.
- Final assessment questions, free-result scope, saved-plan model, and useful email flow.
- Scope and price of the optional technology setup service.

### Decisions to carry forward

- Product-led launch help is the core business.
- Location, purchasing, suppliers, and technology are connected parts of the journey.
- Explain one clear starting recommendation and the outcome of each action.
- Preserve an elegant, readable interface on mobile and desktop.
- Treat clinical systems and professional determinations as external responsibilities.
- Keep hypotheses, proposals, implemented features, and validated evidence visibly distinct.

## 14. Collaboration reference

Use this brief for product direction and [PROJECT.md](PROJECT.md) for implementation and deployment. Inspect the repository and relevant branch before saying a feature exists. Inspect deployment evidence before saying it is live.

When a new idea arrives, classify it: does it clarify an existing journey, extend the paid deliverable, add another business, or belong to the longer-term vision? Preserve the latest founder decision and document meaningful changes. Do not repeatedly reopen settled direction merely because another conversation starts.

**Evidence basis:** founder instructions and practitioner discovery supplied in conversation; the source snapshot linked above; official Stripe and FTC documents linked next to their relevant claims. This is not a fresh market-size study, competitor audit, legal opinion, or validation report.
