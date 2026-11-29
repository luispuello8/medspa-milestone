# Knowledge maintenance — launch companion pilot

This is a deliberately limited, reviewable knowledge library for the Medspa Milestone launch companion. The production website, paid offer and nationwide professional research are separate decisions. A successful build means that the records meet their declared contract; it does not certify the completeness or professional accuracy of a customer's launch plan.

## What is actually included

The current snapshot is selected by `knowledge/manifest.json`. It contains **83 published records**, with one unfinished warning template kept outside the customer bundle. The first release and subsequent correction are retained as immutable JSON so a report can identify the exact content it used.

| Library | Published records | Pilot depth |
| --- | ---: | --- |
| Services | 6 | Operational preparation for facials/skincare and generic microneedling preparation; broader choices remain explicit |
| Milestones | 12 | Nine core launch actions, two optional clarification actions and one microneedling preparation action |
| Equipment | 7 | Six furnishing categories and an exact-model microneedling review category; no model endorsements |
| Suppliers | 2 | Circadia and Face Reality as options to investigate for a relevant skincare menu |
| Technology | 3 | Aesthetic Record, GlossGenius and Square Appointments; vendor-described capabilities, with exact subscriptions still unconfirmed |
| Costs | 33 | Amount-free cost definitions; opening, recurring and per-use entries use the customer's own figures |
| Questions | 13 | Context-scoped prompts for advisers, landlords and vendors |
| Resources | 6 | Official national government guidance and routes to professional authorities |
| Warnings | 0 | No state-specific legal warning has been published or represented as verified |
| Coverage | 1 | An explicit `not_researched` fallback, never a researched-state claim |

There are **no reviewed state clinical determinations, no numerical market prices, no affiliate rankings and no preconfirmed software entitlements** in this pilot. The warnings namespace exists so carefully researched, scoped warnings can be added later without changing the engine's purpose.

`svc:skin` is supported only for business-side preparation. It does not include treatment protocols, depth-dependent procedures, peel eligibility or a determination that an individual may perform a service. `svc:micro` is supported for generic preparation: model identification, adviser questions, consumable and service quote tracking. It does not provide clinical instructions, an exact-device recommendation or state eligibility. `svc:inject`, `svc:laser`, `svc:body` and `svc:unsure` carry `not_supported_yet` for detailed specialty recommendations. General business planning remains useful for these profiles.

## Files and responsibilities

| File or directory | Purpose |
| --- | --- |
| `knowledge/manifest.json` | Active snapshot identity, comparison baseline, ten namespace paths and truthful scope |
| `knowledge/records/*.json` | Published authoring records, separated by library |
| `knowledge/drafts/*.json` | Unfinished research; never compiled into the customer bundle |
| `knowledge/source-index.json` | Small source audit with the check date, publisher and the limited fact checked |
| `knowledge/releases/*.json` | Immutable snapshots that can be tied to a plan or report revision |
| `knowledge/health.json` | Deterministic machine-readable report: record counts, sources, due reviews and actual research coverage |
| `scripts/compile-knowledge.mjs` | Validation, revision checking and deterministic compilation |
| `public/launch-knowledge.js` | Generated, deeply frozen `MMKnowledge`; do not hand-edit |
| `public/launch-engine.js` | Runtime engine and its own contract validator; maintained with the core engine |
| `tests/knowledge.test.mjs` | Authoring, immutability, sourcing, revision and runtime compatibility tests |

The compiler contains no network lookup, AI draft generator, publishing API or customer-data mutation. The browser bundle has no secrets or private source material. It contains the public guidance and question library only.

## Source checks made for this pilot

The implementation assistant read these primary sources on **November 29, 2026**. That is a retrieval and content check, not an independent legal, clinical or vendor suitability review. Each factual record embeds the URL, publisher, source kind, retrieval date and locator. A directory check does not mean that every linked state page was read.

| Primary source | Narrow use in the pilot |
| --- | --- |
| [SBA: Launch your business](https://www.sba.gov/counseling/launch-your-business/) | A preparation resource covering location, structure, registration, tax IDs, licenses, banking and insurance |
| [SBA: Plan your business](https://www.sba.gov/counseling/plan-your-business/) | A startup-cost planning resource; no benchmark amounts copied |
| [NCSBN: Contact a U.S. Member](https://www.ncsbn.org/membership/us-members/contact-bon.page) | A route to state nursing authorities |
| [FSMB: Contact a State Medical Board](https://www.fsmb.org/contact-a-state-medical-board) | A route to state medical authorities |
| [USAGov: State governments](https://www.usa.gov/state-governments) | A government directory for finding the relevant state agency |
| [HHS: Covered Entities and Business Associates](https://www.hhs.gov/hipaa/for-professionals/covered-entities/index.html) | A resource for asking whether HIPAA applies and discussing the chosen information workflow; the engine makes no applicability decision |
| [Aesthetic Record](https://www.aestheticrecord.com/) | Its descriptions of booking, payments and clinical documentation; no exact tier or price claim |
| [GlossGenius](https://glossgenius.com/) | Its descriptions of booking, payments, website and charting functions; no exact tier or price claim |
| [Square Appointments](https://squareup.com/us/en/appointments) | Its descriptions of booking, website and payment functions; clinical records remain unknown |
| [Circadia: Wholesale Ordering Policy](https://circadia.com/pages/wholesale-ordering-policy) | A professional supplier inquiry route; product-specific peel conditions are not generalized to all skincare purchases |
| [Face Reality: Certification Training](https://facerealityskincare.com/pages/certification-training) | Its professional program, products, education and support; promotional prices and blanket eligibility claims excluded |

The NIC state-board URL attempted during research could not be retrieved. It is documented as excluded in the source audit and is not published as a checked resource.

## The contract in practical terms

See `docs/engine-contract.md` for the shared runtime shape. An envelope is:

```json
{
  "id": "q:software-tier",
  "library": "questions",
  "version": 1,
  "materialVersion": 1,
  "status": "published",
  "title": "Check your exact software plan",
  "editorial": true,
  "verifiedAt": "2026-11-29",
  "reviewBy": "2027-02-27",
  "sources": [],
  "body": {}
}
```

The empty body here illustrates the envelope only and would fail the compiler's question validation. The actual body includes the question text, purpose, who to ask, applicability, attachment selectors and context scope.

- **`version`** identifies a record revision. Any changed record must increase it.
- **`materialVersion`** identifies a change that could invalidate recorded work or confirmation. Changes to actions, dependencies, services, conditions, questions, capabilities, costs, source URLs/locators or researched coverage require an increase. Cosmetic title edits and milestone-summary edits can increase only `version`; factual warning and vendor summaries remain material. The rule is intentionally conservative.
- **`editorial: true`** distinguishes our planning prompts and category definitions from externally verified claims. It cannot bypass evidence requirements for vendors, factual warnings, researched coverage, prices or official resources.
- **`verifiedAt`** means the source or editorial content was checked for this revision. It is not a claim that a lawyer or clinician approved the customer's situation.
- **`reviewBy`** is the content's next review date. It is not a guarantee that a vendor or requirement will remain unchanged until then.
- **`sources`** records precisely what was consulted. A vendor page describes that vendor's product; it does not establish a customer's exact subscription entitlement or legal suitability.

Published references must resolve to other published records or declared capabilities, supplier categories and cost slots. Draft references fail the build. Dependencies must be acyclic. Sources require HTTPS URLs without embedded credentials and valid retrieval dates. Source dates cannot be later than the record's verification or the snapshot date.

`body.contextScope` and question `body.scope` protect the right boundaries of a saved decision. For example, a room review follows service, location and asset context, while a general business-setup milestone follows state and role. A material question change still requires fresh confirmation. Customer completion is never renamed professional authorization.

### Recognizing existing work

The third pilot release adds seven narrative variants across four milestones. They use existing assessment answers: business foundation `reviewed` or `started`, location `secured` or `found`, supplier stage `accounts` or `started`, and `booking` in the selected digital tools. These are part of the canonical plan, so the workspace and report receive the same recognition and next-action wording.

`body.variants` is an ordered list of `{when,title?,summary?,action?,doneWhen?}`. The first condition that evaluates to `yes` supplies its narrative fields. Missing or uncertain answers do not match. Scalar answers use `{answer:{q:"foundation",is:"reviewed"}}`; a selected value in an array uses `{answer:{q:"digital",contains:"booking"}}`. Exactly one of `is` or `contains` is required.

A variant cannot set status, completion, sources, costs, dependencies, coverage or confirmation. A later profile edit that merely selects different recognition copy does not invalidate the milestone's context. Introducing or substantively editing the published variants still follows the record and material-version process. “You already have supplier accounts” records the owner's input; it does not assume that every intended product is approved for purchase.

## Costs and existing resources

All cost records in this pilot omit `amount` and have `required: false`. They provide a place for a customer's bill, quote or estimate, not an inferred price. An applicable plan item can attach a cost slot as an unresolved planning need. Unattached optional slots remain available for later entry without inflating the initial list of unknowns.

Software uses one shared `slot:software` category. Actual subscription instances remain additive; alternative quotes can be compared without counting all alternatives. Domain, email, website, phone and processing definitions remain available for separately incurred costs, but the generic technology milestone does not attach all of them as mandatory separate purchases. A bundled software amount must not be entered a second time under its component names.

The room milestone uses shared cleaning and equipment-maintenance slots. Laundry and waste definitions can be used when the owner actually incurs separate charges. They are not automatically added beside a combined cleaning amount. Skincare opening and replenishment slots follow the relevant service need, not every broad medical-aesthetics selection.

Equipment-linked cost definitions identify their `itemRef`. This lets the engine suppress a new purchase placeholder for an already-owned item while retaining relevant servicing and consumable costs. One microneedling device is not charged twice merely because both its equipment card and its preparation milestone mention it. Multiple actual assets can still create multiple real obligations.

Per-use amounts need an explicitly entered volume for a monthly scenario. Annual amounts are monthly equivalents, not a claim about billing dates. Unknowns remain unknown. A partial total describes modeled entries and cannot be presented as the cost of an entire practice. Removing a service recommendation does not cancel an existing lease, subscription or committed obligation.

## How to update safely

1. Start from the active manifest and look at the relevant record's declared scope. Read the actual primary source; do not update from an AI summary alone. Keep a claim narrow enough that its source supports it.
2. Put unfinished research in a draft file. For a state warning, specify the state, role, exact service, applicability, source passage and question to take to the relevant authority. Do not fill gaps with an assumed permission.
3. Edit the relevant namespace JSON. Update record/source dates, evidence locators, version and material version as needed. Keep unverified tier features or requirements unknown.
4. Give the manifest a new snapshot ID and set `previousSnapshot` to the active release being replaced. Keep older releases intact. Record deliberate removals in `retiredRecordIds`; unresolved references still fail validation.
5. Compile, then run the focused tests and the project's engine/integration checks. The compiler also runs **the actual runtime `MMEngine.validateSnapshot`**, so authoring cannot silently accept a shape the customer engine rejects.
6. Review representative plans and the PDF/workspace projections for the affected profiles. Ask whether the next action, unknowns, existing resources and cost changes are understandable.
7. Review the diff and deployment separately. Compiling a bundle does not publish it to the public domain.

```bash
node scripts/compile-knowledge.mjs
node scripts/compile-knowledge.mjs --check
node --test tests/knowledge.test.mjs
```

`--check` performs no writes and fails when generated artifacts are missing or stale. A release with an existing snapshot ID cannot be overwritten even if the edited records are otherwise valid. Tests work on temporary copies to exercise destructive-looking cases without modifying the real knowledge files.

To inspect review tasks against a new date without changing a release:

```bash
node scripts/compile-knowledge.mjs --health-only --health-as-of=2026-12-30
```

The health file is a snapshot of a particular date, not a live link monitor. No automatic process claims to have rechecked a page. The initial review windows are 30 days for vendor records and 90 days for the current editorial prompts and national-resource records. These are working maintenance intervals; revise them when actual change frequency and customer usage warrant it.

## Adding real state research later

Keep the companion's promise precise: help the owner discover and work through the questions that affect her plan. A state warning should identify a sourced issue and an appropriate confirmation route. It should not decide eligibility from a questionnaire or prohibit research elsewhere in the plan.

The single wildcard coverage record can only be `not_researched`. A `researched` or `partial` entry must name a state, service scope, primary evidence and the reviewed records. Expired coverage cannot silently remain researched. A national board directory, broad business guide or finished checklist is never sufficient evidence for a state-service determination.

Prioritize the actual state, role and service combinations that customers use. The initial draft warning file is only a research template for a Massachusetts NP considering microneedling. It contains **no legal finding** and no customer-visible claim. It must not be promoted by simply changing its status.

## What Claude should review

Focus on whether every rendered recommendation can be explained from the profile, source record and current context; whether unsupported specialties remain honest; and whether a changed service or asset preserves unrelated work while re-opening affected confirmations. Review double counting, ownership, subscription capability checks, incomplete quotes and pending state research together with the engine tests. The 83-record size is an implementation result, not a target to pad or a claim that the pilot is ready to charge for without customer review.
