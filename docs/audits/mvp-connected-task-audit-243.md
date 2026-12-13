# MVP connected-task audit, first pass (Build 243)

Baseline f48b2222bdb6a83d663f6848fc145c556f14e283. This is a quality and coverage audit, not another feature sprint. All inputs are fictional. Actual compiled engine executed in isolated JS; UI source inspected. No customer data touched, no live browser or real-phone test, no professional review or clinical content approval implied.

## Results

74 synthetic scenarios, 2961 projected task/record instances, 72/73 guide definitions seen in the roadmap/record projections. All observed sheets full; no duplicate task identities, orphan waits or orphan launch next steps in these scenarios (0 structural findings). The remaining decision dec:brand-feel is intentionally omitted by roadmap.js and needs direct-screen validation. Individual visible actions and save semantics still need walking. See the JSON for each definition, applicability and dependencies.

## Findings

### MVP-A01: Inventory (high; reproduced_source_and_engine)

Manual add exists and engine persists custom gear, quantity and private location. Inventory content only renders Add my own item when view is All (!one). Scoped views hide the add action; no persistent plus in this view.

- Reproduction: Today > Inventory > All vs Room essentials/Content creation. Add custom gear, reopen after reload. In synthetic engine sample custom:audit-extra-lamp saved quantity 2, owned at home, amount 0; private location omitted from shareable.
- Acceptance: Discoverable Add item control in every writable inventory view. Reuse openingCustom and existing gear group. No new storage.
- Owner: Claude UI

### MVP-A02: Licenses & Insurance (high; reproduced_engine_and_binder)

An expired on-file license is counted as done in Binder chapter 06. Synthetic plan with every general record on file and an expired license produces All on file and ok=true. Roadmap open-comply remains open, so the two signals conflict.

- Reproduction: Set general records onfile, license renews 2025-12-12, asOf 2026-12-12. Inspect safety.credentials.general and Binder model.
- Acceptance: Distinguish recorded from current; show renewal needed and no all-clear indicator. Preserve record history; verify roadmap/Today/printed Binder reflect expired status.
- Owner: Claude engine/UI

### MVP-A03: SDS and device documentation (high; confirmed_missing_in_published_guide)

Four safety paperwork drafts are in design/research/opening-binder-safety-records-2026-12-12.json, not the published guide. No organized product SDS register or per-selected-device documentation index in current Binder/milestone.

- Reproduction: Open chapters 05 and 07 and the related supplier, device and compliance tasks; compare current guide and research intake.
- Acceptance: Review applicable sources and professional/legal wording; then use existing supplier/device/compliance records to ask for and retain current exact-product SDS or exact-model instructions. One status and owner, reflected in Binder and roadmap. No claims that every cosmetic requires an SDS or that file presence proves compliance. No new stored fields without approval.
- Owner: ChatGPT evidence + professional review + Claude integration

### MVP-A04: Service-specific protocol references (high; confirmed_content_gap)

17 published safety rules include before/during/after habits plus treatment-specific triggers; this is not a full protocol/reference preparation workflow per selected service. No separate approved service-specific protocol index in Binder or milestone.

- Reproduction: Compare K.safety, engine/parts/safety.js, Binder 05 and guide task definitions for selected service families.
- Acceptance: For each selected opening treatment, review whether exact product/device instructions, applicable training/scope, clinician-approved procedure/consent/aftercare references and escalation guidance are relevant. Link to approved source or existing record. Record missing/review-needed honestly. Do not invent settings, procedure instructions, universal legal rules or clinical clearance. Do not create duplicate task completion or infer safety from a priced menu.
- Owner: Professional review + ChatGPT evidence + Claude integration

### MVP-A05: Task sequence (review; needs_semantic_walk)

Opening rehearsal depends on booking test, supplier receipt and room ordering in the guide, but open-comply is not a listed dependency. Some prerequisites are intentional soft recommendations, not hard locks.

- Reproduction: Fresh and returning sample; review readiness and recommendation when applicable records still need confirmation, orders are pending and test appointment is available.
- Acceptance: Surface appropriate incomplete preparation before live client visits without blocking harmless planning or implying authorization. Confirm intentional order with product owner.
- Owner: Claude engine review

### MVP-A06: Vendors (review; needs_semantic_walk)

A saved facial menu with selected Face Reality products correctly auto-completes skincare choice and product list and introduces certification. Need walk across multiple suppliers, owned products, generic supplies and changed opening intent.

- Reproduction: Use selected Circadia/Face Reality, second supplier, already-owned items, then remove or defer a service. Compare vendor accounts, product list, Today/My Road, cost lines and Binder 07.
- Acceptance: No repeated decision when already known, no unrelated account, no duplicate money, correct next recommendation and retained completed purchase records.
- Owner: Claude + ChatGPT QA

### MVP-A07: Existing email and branding (review; needs_semantic_walk)

NP choosing Google/Microsoft gets privacy-agreement task; choosing other/existing email yields email-own and email-phone but not email-baa in tested plan. Branding feel intentionally excluded from roadmap; verify it is reachable in its owning screen.

- Reproduction: NP with selected services and existing business email; compare privacy questions. Check branding action and its effect on Field Kit.
- Acceptance: Applicable privacy review should not depend merely on which provider was chosen. Confirm existing-email coverage and branding entry point.
- Owner: Claude guide review

### MVP-A08: Safety and records (review; needs_semantic_walk)

Published device-training record applies to micro and devices, not body service by default. Actual applicability of exact selected body equipment and other service-specific records needs review, not automatic expansion.

- Reproduction: Body-only founder with selected exact device; inspect training documentation and license/insurance questions.
- Acceptance: Review relevant equipment and role/state-specific record needs using approved sources; preserve applicability rules and no generic clearance.
- Owner: Professional review + Claude

## Final one-by-one acceptance procedure

For every applicable task, start from the owning milestone and open the actual sheet. Verify the plain-language task purpose, applicability to role/state/service, prior decisions, current evidence, buttons, and success message. Perform the actual UI action (not just G.setStep), inspect the saved canonical record, reopen it, check Money/Inventory/Supplies/Vendors/Calendar when relevant, check Today and My Road recommendation, and export the affected Binder chapter. Repeat undo/change, pending external reply, already-owned, no price, expired, and returning-plan cases where meaningful. A task is only accepted once this semantic/UI walk is complete. Do not require completing every optional task before browsing.

Safety documentation: PR #112 is a draft intake, not published guidance. A professional must review service-specific procedure references, manufacturer instructions, legal applicability, consent and aftercare. Use the existing Binder chapter 05/06/07 and existing roadmap record identities where possible. No unreviewed clinical protocol, no duplicate task, no additional storage without explicit approval. Existing research backlog and cosmetic refinements are not automatic launch blockers.

No production or runtime edits. Claude owns the engine and live screens. This report is the initial consolidated acceptance queue.
