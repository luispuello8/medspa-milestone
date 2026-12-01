// Records the December 1, 2026 knowledge review: one decision for each of the 154 review identities in
// knowledge/research/audits/2026-12-01-consolidation.json (159 observations), through the existing review interface.
//
//   node scripts/record-december-review.mjs
//
// Writes knowledge/research/reviews/decisions.json (the interface's five dispositions) and
// design/research/december-review-dispositions.json (the founder's categories, the canonical record each draft id now
// maps to, and whether it was published). Evidence is what the source pages showed when they were read on December 1:
// research-output/ holds the raw runs and is not committed.
import fs from 'node:fs';
import { addReview } from './knowledge-operations.mjs';

const root = new URL('../', import.meta.url), read = p => JSON.parse(fs.readFileSync(new URL(p, root), 'utf8'));
const audit = read('knowledge/research/audits/2026-12-01-consolidation.json');
const drafts = ['purchasing-december-candle-01', 'coverage-evidence-2026-12-01', 'state-operating-evidence-2026-12-01', 'business-operating-cost-evidence-2026-12-01'].map(f => read('design/research/' + f + '.json'));
const source = id => { for (const d of drafts) { const s = (d.sources || []).find(x => x.id === id); if (s) return s; } throw new Error('no source ' + id); };
const ev = (id, shows) => ({ url: source(id).url, shows: shows || (source(id).shows || [])[0] });

// The founder's categories (assignment of December 1, 2026), plus one for rules only the founder can set.
const CAT = { V: 'Verified and ready for publication', D: 'Duplicate of an existing record', E: 'Requires additional evidence', C: 'Conflicting information', Q: 'Quote-only or professional-account pricing', R: 'Held for qualified regulatory review', F: 'Held for a founder decision' };
// Each rule: [category, interface disposition, canonical id or '', published, reason, evidence]
const R = {};
const put = (ids, cat, disp, canon, published, reason, evidence) => [].concat(ids).forEach(id => { R[id] = { cat, disp, canon, published, reason, evidence: evidence || [] }; });

// --- purchasing (design/research/purchasing-december-candle-01.json) ---
put('candidate:botox-cosmetic-50', 'Q', 'confirm', 'MMV-089', true, 'Published as one account-priced record for BOTOX Cosmetic. The 50-unit SKU and the 2024 WAC come from a PDF read only in the draft; the variant is not recorded and the historical WAC is never a cost.', [ev('dec:aa-order')]);
put('candidate:botox-cosmetic-100', 'Q', 'confirm', 'MMV-089', true, 'Same account record as the 50-unit vial; the 100-unit variant is not recorded separately until its own page is read.', [ev('dec:aa-order')]);
put('candidate:versa-plus', 'E', 'unresolved', '', false, 'Its only source is a PDF of directions that could not be read in this review. No filler product is published; the filler stock need asks her to add her own.');
put('candidate:gentlemax-pro-plus', 'Q', 'confirm', 'MMV-086', true, 'Published as a quote-only hair removal laser. Candela\'s parts store names it; the spec sheet is a PDF not read here.', [ev('dec:candela-part', 'GentleMax Pro Plus')]);
put('candidate:gentlemax-dcd-0632', 'Q', 'hold', '', false, 'A replacement handpiece behind a signed-in store: a later part, not an opening purchase. Kept for the fits relation once GentleMax products are in the library.');
put('candidate:sciton-mjoule-new', 'D', 'confirm', 'MMV-025', true, 'The existing mJOULE record. Re-filed under IPL and resurfacing platforms; the dual-module wording is recorded.', [ev('dec:sciton')]);
put('candidate:vi-precision-plus', 'Q', 'confirm', 'MMV-095', true, 'Published as an account-priced peel for trained VI providers.', [ev('dec:vi')]);
put('candidate:glymed-five-berry', 'E', 'unresolved', '', false, 'The GlyMed document answered 404 on December 1. Nothing is published until a current page shows the product and its pack.');
put('candidate:emsculpt-neo', 'Q', 'confirm', 'MMV-087', true, 'Published as a quote-only muscle stimulation device. The draft page dec:neo answered 404; BTL\'s current product page (d:btl) shows it.', [ev('d:btl')]);
put('candidate:zemits-sisley-2', 'V', 'hold', '', false, 'Price verified ($2,890 regular, SKU 030522), but it is a compression device and does not do muscle stimulation. No compression treatment exists in the guide; adding one is a founder decision.', [ev('dec:sisley', '$2,890.00')]);
put('candidate:zemits-jolipeel', 'V', 'confirm', 'MMV-082', true, 'Regular price $1,290 on the maker\'s product page (SKU 104823). The sale price has no end date and is not recorded.', [ev('dec:jolipeel', '$1,290.00')]);
put('candidate:diamondtome-dt2', 'Q', 'confirm', 'MMV-083', true, 'Published as quote-only. The distributor listing\'s amount sits behind a login and is not used.', [ev('dec:dt-systems')]);
put('ledger:MMV-014', 'D', 'confirm', 'MMV-014', true, 'The existing lease record. The 24-month term and "as low as" monthly are confirmed on the provider page; the written agreement controls.', [ev('dec:geneo', 'as low as $999/month')]);
put('ledger:MMV-015', 'D', 'confirm', 'MMV-015', true, 'The existing lease record with RF Pro. Term confirmed as 24 months.', [ev('dec:geneo', '$1,099/month')]);
put('candidate:zemits-quidion-lite-pro', 'V', 'confirm', 'MMV-084', true, 'Regular price $22,990 on the product page (SKU 311239111).', [ev('dec:quidion-lite-pro', '$22,990.00')]);
put('candidate:zemits-quidion-ng', 'V', 'confirm', 'MMV-085', true, 'Regular price $28,800 on the product page (SKU 3112425).', [ev('dec:quidion-ng', '$28,800.00')]);
put('candidate:zemits-duocratus-pro', 'D', 'confirm', 'MMV-024', true, 'The existing record; same regular price ($29,900). Source moved to the exact product page and re-filed under hair removal and IPL platforms.', [ev('dec:duocratus-pro', '$29,900.00')]);
put('candidate:zemits-light-expert-pro', 'D', 'confirm', 'MMV-023', true, 'The existing record; same regular price ($17,900). Source moved to the exact product page and re-filed under IPL systems.', [ev('dec:light-expert-pro', '$17,900.00')]);
put('candidate:skin-therapeutic-sc-124', 'V', 'confirm', 'MMV-090', true, '$75.99 for one 4 oz bottle; the seller\'s product feed has a single 30% variant.', [ev('dec:sc-124', '$75.99')]);
put('candidate:skin-therapeutic-sc-106', 'V', 'confirm', 'MMV-091', true, '$42.99 for one 4 oz bottle; single 30% variant in the feed.', [ev('dec:sc-106', '$42.99')]);
put('candidate:dbh-discovery', 'V', 'confirm', 'MMV-092', true, '$250, listed for licensed professionals, no account needed.', [ev('dec:dbh-opening', '$250')]);
put('candidate:dbh-wholesale', 'V', 'confirm', 'MMV-093', true, '$1,275, listed for licensed professionals.', [ev('dec:dbh-opening', '$1,275')]);
put('candidate:dbh-elite', 'V', 'confirm', 'MMV-094', true, '$3,600, listed. The draft says it includes the Wholesale package; the page did not show those words, so no includes relation is recorded.', [ev('dec:dbh-opening', '$3,600')]);

// --- coverage (design/research/coverage-evidence-2026-12-01.json) ---
put('ledger:MMV-016', 'D', 'confirm', 'MMV-016', true, 'The existing diamond microdermabrasion unit, re-filed under microdermabrasion systems so it serves both facial equipment and microdermabrasion. Its page lists nine diamond tips and two handles.', [ev('d:skinact-diamond', '$899.00')]);
put('ledger:MMV-063', 'E', 'unresolved', 'MMV-063', false, 'Crystal for a crystal machine. No page connects it to any published device, so it is not attached to one.');
put('ledger:MMV-023', 'D', 'confirm', 'MMV-023', true, 'Confirmed at $17,900 and re-filed under IPL systems.', [ev('dec:light-expert-pro', '$17,900.00')]);
put('ledger:MMV-024', 'D', 'confirm', 'MMV-024', true, 'Confirmed at $29,900 and re-filed under hair removal and IPL platforms.', [ev('dec:duocratus-pro', '$29,900.00')]);
put('ledger:MMV-025', 'D', 'confirm', 'MMV-025', true, 'Confirmed as quote-only and re-filed under IPL and resurfacing platforms.', [ev('dec:sciton')]);
put('candidate:zemits-diopulse', 'E', 'unresolved', '', false, 'The collection page names it but shows no price without running its scripts; no product page was recorded.');
put('candidate:zemits-carbonfrax-pro', 'E', 'unresolved', '', false, 'Same as DioPulse: named on a collection page, price not visible there.');
put('candidate:cutera-truflex', 'Q', 'confirm', 'MMV-088', true, 'Published as a quote-only muscle stimulation device.', [ev('d:cutera')]);
put('microdermabrasion-device', 'V', 'confirm', 'need:microderm-device', true, 'New need for trt:microdermabrasion, with three machines (MMV-016, MMV-082, MMV-083).', [ev('d:skinact-diamond', 'nine diamond microdermabrasion tips')]);
put('microdermabrasion-supplies', 'E', 'unresolved', '', false, 'No model-specific replacement tip, filter or serum price was read. The machines\' notes ask her to request them.');
put('laser-platform', 'V', 'confirm', 'need:laser-hair, need:ipl-device, need:resurfacing-laser', true, 'Published as three needs, one per treatment, so a hair removal laser is never offered as an IPL. A platform that does two is listed under both and counted once.', [ev('dec:duocratus-pro', '$29,900.00')]);
put('laser-safety-and-facility', 'E', 'unresolved', '', false, 'Its federal source (OSHA) answered 403. The device records ask her to confirm operator, space and oversight.');
put('muscle-stimulation-platform', 'V', 'confirm', 'need:muscle-device', true, 'New need for trt:muscle-stimulation, with two quote-only devices.', [ev('d:btl')]);
put('muscle-stimulation-accessories', 'E', 'unresolved', '', false, 'Which applicators come with each device is not on a page we read. The device records ask.');
put('peel-stock', 'V', 'confirm', 'need:peel-stock', true, 'New need for chemical peels, with six products from three makers.', [ev('d:fda-peels')]);
put('peel-account-training', 'E', 'unresolved', '', false, 'A vendor-specific condition with no cost read. The VI Peel record says to ask how to become a provider.');
put('injectable-stock', 'V', 'confirm', 'need:neurotoxin-stock, need:filler-stock', true, 'Two needs, one per injectable treatment. Neurotoxin has one account-priced record; filler has none yet and asks her to add hers.', [ev('d:fda-inject')]);
put('sharps-and-exposure-controls', 'V', 'confirm', 'need:sharps-disposal', true, 'The disposal half is published as a need with two mail-back products. Staff exposure controls depend on employees and are held with osha-staff-exposure.', [ev('d:cdc-outpatient')]);
put('injectable-storage-and-supply', 'R', 'hold', '', false, 'Storage, transport and stock tracking are a clinical lead\'s call. Not published as guidance.');
put('scope-peels', 'V', 'confirm', 'comp:scope-peels', true, 'Published as a question to confirm, for every founder opening peels. It decides nothing.', [ev('d:fda-peels')]);
put('scope-body', 'V', 'confirm', 'comp:scope-body', true, 'Published as a question to confirm, for every founder opening body treatments.', [ev('d:fda-body')]);

// --- state and operating (design/research/state-operating-evidence-2026-12-01.json) ---
put(['ma-facility', 'ma-salon-space', 'ma-salon-name', 'ma-laser-registration', 'ma-treatment-scope', 'ma-nursing-scope', 'ri-facility', 'ri-inject-rn', 'ri-micro-scope', 'ri-ipl-scope', 'ri-body-scope', 'ri-peel-scope', 'ri-dermaplane-scope', 'ri-waste-generator', 'fl-cosmo-treatment', 'fl-electrolysis-supervision', 'fl-laser-registration', 'fl-clinic-route', 'fl-waste-permit', 'ma-waste-route'],
  'R', 'hold', '', false, 'State-specific scope, facility or permit guidance. The research packet itself says applicability needs current qualified review. Not turned into anything that reads as an eligibility decision.');
put('osha-staff-exposure', 'R', 'hold', '', false, 'Applies to employers with exposed employees; the assessment does not ask about staff (register E-17), and the OSHA page answered 403.');
put(['fee:ma-salon-application', 'fee:fl-waste-initial', 'fee:fl-waste-renewal', 'fee:fl-waste-late-renewal'], 'R', 'hold', '', false, 'Whether the fee applies depends on a licence or permit route that needs qualified review. The knowledge also has no record type for a state fee (register E-40).');
put('candidate:sharps-mailback-11000', 'V', 'confirm', 'MMV-096', true, '$82.50, SKU 11000, freight and tax extra.', [ev('vendor:sharps-11000', '$82.50')]);
put('candidate:sharps-mailback-12000-012', 'V', 'confirm', 'MMV-097', true, '$1,157.75 for a case of 12, SKU 12000-012.', [ev('vendor:sharps-12000-012', '$1,157.75')]);

// --- business operating costs (design/research/business-operating-cost-evidence-2026-12-01.json) ---
const P = id => 'plan:opsplan:' + id;
put([P('square-free'), P('square-plus'), P('square-premium')], 'D', 'confirm', '', true, 'Already in the ledger (MMV-041, MMV-042, MMV-043) at the same monthly amounts.', [ev('ops:square-plans')]);
R[P('square-free')].canon = 'MMV-041'; R[P('square-plus')].canon = 'MMV-042'; R[P('square-premium')].canon = 'MMV-043';
put(P('gg-standard'), 'C', 'confirm', 'MMV-049', true, 'Conflict resolved: the ledger had $24, the draft $28. The page shows $28 a month, or $24 a month billed annually. MMV-049 corrected to $28 with the annual figure in its basis.', [{ url: 'https://glossgenius.com/pricing', shows: 'Standard $28 $24 / monthly Billed annually' }]);
put(P('gg-essentials'), 'D', 'confirm', 'MMV-054', true, 'Same as the ledger: $168 a month, $148 billed annually.', [ev('ops:gg-plans', '$168')]);
put(P('gg-advanced'), 'D', 'confirm', 'MMV-055', true, 'Same as the ledger: $298 a month, $248 billed annually.', [ev('ops:gg-plans', '$298')]);
put([P('gg-payroll'), P('gg-reception')], 'F', 'hold', '', false, 'Price verified, but no need for payroll or reception exists. Whether to offer them to every practice is a founder decision (register E-14, E-17).', [ev('ops:gg-plans', '$40/month + $6/seat')]);
put([P('ar-essentials'), P('ar-accelerator')], 'D', 'confirm', '', true, 'Already in the ledger (MMV-052, MMV-053).', [ev('ops:ar-price')]);
R[P('ar-essentials')].canon = 'MMV-052'; R[P('ar-accelerator')].canon = 'MMV-053';
put([P('workspace-flex'), P('workspace-annual')], 'D', 'confirm', 'MMV-057', true, 'One record, MMV-057, whose basis already gives both the annual $7 and the flexible $8.40.', [ev('ops:workspace')]);
put([P('voice-starter'), P('quo-starter')], 'F', 'hold', '', false, 'Price verified; no business phone need exists. A founder decision (opsneed:communications).', [ev('ops:voice')]);
put([P('gusto-simple'), P('gusto-plus')], 'E', 'unresolved', '', false, 'The Gusto pricing page answered 403 on December 1.');
put(P('qb-simple'), 'D', 'confirm', 'MMV-060', true, 'Confirmed at $38 a month; the page now shows a different 3-month discount, recorded in the basis.', [{ url: 'https://quickbooks.intuit.com/pricing/', shows: 'Simple Start Top pick for you $38' }]);
put(P('wave-starter'), 'V', 'confirm', 'MMV-098', true, 'Free plan, published as a known $0, not as unknown.', [{ url: 'https://www.waveapps.com/pricing', shows: 'STARTERPlan Just starting your business or looking for the basics? This is the place. $0' }]);
put(P('wave-pro'), 'V', 'confirm', 'MMV-099', true, '$19 a month billed monthly; the 3-month discount is not recorded as the price.', [{ url: 'https://www.waveapps.com/pricing', shows: '$19USD/month Billed monthly' }]);
put(P('zoho-free'), 'V', 'confirm', 'MMV-100', true, 'Free with a $50K revenue threshold, recorded in its notes.', [ev('ops:zoho', 'threshold of $50K')]);
put(P('zoho-standard'), 'V', 'confirm', 'MMV-101', true, '$20 a month, $15 billed annually.', [{ url: 'https://www.zoho.com/us/books/pricing/', shows: 'STANDARD Efficiently organize your transactions, accounts, reports, and books $20 $15' }]);
put(P('ascp-professional'), 'F', 'hold', '', false, 'Price verified, but insurance is a requirement to confirm, not a purchase in her list. Whether to suggest a policy is a founder decision.', [ev('ops:ascp')]);
put(P('ppib-medspa'), 'Q', 'hold', '', false, 'Priced by application only.');
put([P('mdco'), P('accessplus-collab'), P('accessplus-md'), P('mso-full')], 'Q', 'hold', '', false, 'Starting-from or range prices for oversight services. A starting price is not an acquisition price, and whether she needs oversight is a regulatory question.');
put(P('mso-exams'), 'R', 'hold', '', false, 'A listed price, but whether an exam service applies to her practice is a regulatory question.');

// --- shared jobs and fees ---
put(['opsfee:ein'], 'F', 'hold', '', false, 'Free from the IRS, verified; there is no record type for a government filing (register E-40).', [ev('ops:ein')]);
put(['opsfee:ri-llc-formation', 'opsfee:ri-llc-report', 'opsfee:ri-llc-minimum-tax'], 'F', 'hold', '', false, 'Rhode Island amounts verified, but they apply only to a Rhode Island LLC, which is her accountant\'s and her decision; no record type for a state fee (register E-40).', [ev('ops:ri-fees')]);
put(['opsfee:ma-llc-formation', 'opsfee:ma-llc-report', 'opsfee:fl-llc-formation', 'opsfee:fl-llc-report', 'opsfee:fl-llc-report-late'], 'E', 'unresolved', '', false, 'The government pages were blocked or recorded with nothing to check; the amounts are indexed observations only.');
put(['opsneed:banking', 'opsneed:entity-renewal', 'opsneed:professional-oversight', 'opsneed:insurance', 'opsneed:payroll', 'opsneed:communications', 'opsneed:payment-cost', 'opsneed:bookkeeping', 'opsneed:contract-risk', 'opsneed:maintenance', 'opsneed:privacy', 'opsneed:staff'],
  'F', 'hold', '', false, 'A proposed rule for when a business job applies to her, not a fact to verify. Which jobs apply to every practice is the founder\'s decision (register E-14).');

// --- payment rates: verified on the fee pages, no record type for a rate ---
for (const e of audit.events.filter(x => x.recordId.startsWith('rate:'))) {
  const plan = e.recordId.slice(5).split('|')[0], src = plan.includes('square') ? 'ops:square-fees' : plan.includes('gg') ? 'ops:gg-fees' : plan.includes('wave') ? 'ops:wave' : null;
  put(e.recordId, 'V', 'hold', '', false, 'The rate is on the payment page' + (src ? '' : ' recorded in the draft') + ', but the knowledge has no field for a percentage and fixed fee per transaction, and nothing to multiply it by without her volume (register E-40). Kept for when that exists.', src ? [ev(src)] : []);
}

// ---------- write ----------
const missing = audit.events.filter(e => !R[e.recordId]).map(e => e.recordId);
if (missing.length) throw new Error('no decision for: ' + missing.join(', '));
let history = [];
for (const e of audit.events) {
  const r = R[e.recordId];
  history = addReview(audit, history, { eventId: e.eventId, disposition: r.disp, reviewedBy: 'Claude', reviewedOn: '2026-12-01', reason: CAT[r.cat] + '. ' + r.reason + (r.canon ? ' Canonical: ' + r.canon + '.' : ''), evidence: r.disp === 'confirm' ? r.evidence : r.evidence.filter(x => x && x.url) });
}
fs.writeFileSync(new URL('knowledge/research/reviews/decisions.json', root), JSON.stringify(history, null, 1) + '\n');
const rows = audit.events.flatMap(e => e.candidateObservation.references.map(ref => ({ identity: e.recordId, packet: ref.path.split('/').pop(), field: ref.field, draftId: ref.id, category: CAT[R[e.recordId].cat], canonical: R[e.recordId].canon || null, published: R[e.recordId].published, reason: R[e.recordId].reason })));
const counts = rows.reduce((a, r) => { a[r.category] = (a[r.category] || 0) + 1; return a; }, {});
fs.writeFileSync(new URL('design/research/december-review-dispositions.json', root), JSON.stringify({ reviewedOn: '2026-12-01', reviewedBy: 'Claude', audit: audit.runId, identities: audit.events.length, observations: rows.length, counts, note: 'One row per observation. "canonical" is the record a draft id now maps to: use it, not the draft id, for pictures and links. "published" says whether it reaches customers in library 10.', rows }, null, 1) + '\n');
console.log(audit.events.length + ' identities, ' + rows.length + ' observations: ' + JSON.stringify(counts));
