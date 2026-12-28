// Shared by the baseline generator and tests/preliminary-planning.test.mjs.
// A plan saved by engine 1.7.4 must build to the same output on a later engine, apart from fields that are new.
import { createHash } from 'node:crypto';

/* Every field engine 1.7.5 added to the output, wherever it appears. They are removed from both sides before
   comparing, so the comparison is about everything that existed before. Add to this list only for a field
   that is new: never to hide a field whose value changed. */
export const NEW_IN_1_7_5 = ['version', 'outside', 'estimate', 'estimatedOn', 'planning', 'reconcile', 'estimated', 'estimates', 'estimatedOutside', 'estimatesOutside', 'unplanned', 'leftAfterEstimates', 'unknown', 'kinds', 'planId',
  // Added by 1.7.6, the plan format safeguard: the engine's own level, and whether the plan is newer than it.
  'format', 'newerPlan', 'openingInventory',
  // Added by 1.7.8, how receipts, orders at list and source-verified prices contribute to the existing total.
  'actualPaid', 'ordersAtList', 'verifiedListed', 'listedToCheck',
  // Added by 1.7.12 (register E-22): a lease says so in a field, and which services are medical lives with the services.
  'terms', 'medical',
  // Added by 1.7.14 (V3 step 2): approaches on a service and a brand; what an individual product is, is for, and how much one unit holds.
  'approaches', 'focus', 'category', 'purpose', 'quantity',
  // Added by 1.7.15 (V3 step 3): her collection. By 1.7.16 (step 4): her offerings and her menu in numbers.
  'collection', 'offerings', 'menuCounts',
  // Added by 1.7.22 (plan format 5): her menu's completion, and the same identity for an item everywhere (picture, brand), and what uses it.
  'myMenu', 'image', 'usedBy',
  // Added by 1.7.23 (library 15): browsing tags, the words for a price, and what the maker says goes with a product.
  'tags', 'label', 'requires', 'requiredBy', 'soldWith',
  // Added by 1.7.25: effective planning profile and service-by-service completion.
  'profile', 'buildProgress',
  // Added by 1.7.27: what the next service still needs (facials: skincare or equipment).
  'buildNeed',
  // Added by 1.7.28 on each selected service so its own completion can guide the return trip.
  'personalized', 'deferredPen', 'reviewSnapshot', 'lockedRates', 'completionMode', 'orderingHint',
  // Added by 1.8.27 (plan format 11): on each need, the suite she chose when that suite provides the item (null otherwise).
  'providedBy',
  // Added by 1.8.50 (Build 227): on each treatment of a service, whether her menu's Quick add offers it as a name.
  'quick',
  // Added by 1.8.51 (Build 233): on a product, one plain line of ours for its card and where she uses it (backbar, retail, both).
  'summary', 'usageRole'];

/* Added by 1.8.0 (the connected engine): whole new branches of the guide, each given by a part (engine/parts/).
   They are named by where they are, not by name alone: a short name such as `monthly` or `safety` may also be an
   older field somewhere else, and that one must still be compared. A branch inside a list is never matched. */
export const NEW_BRANCHES_1_8_0 = ['parts', 'roadmap', 'tiles', 'recommended', 'completedSteps', 'feasibility', 'desk', 'pace', 'safety', 'foundation', 'candles', 'candleFocus', 'homeJourney', 'practiceOpening', 'brand', 'blueprint', 'calendar',
  'money.verified', 'money.setup', 'money.monthly', 'money.expenses', 'money.visit', 'money.review', 'money.neededFor', 'money.sourced', 'money.supplyBasis', 'money.board', 'search', 'room', 'today', 'sheet',
  // Added by 1.8.48 (Candle 00): her treatments in the order her strategy gives them, with Ember's reasons.
  'direction',
  // Added by 1.8.52 (Build 240): the suggested everyday supplies and her ticks, given by the supplies part.
  'supplyList',
  // Added by 1.8.54 (Build 250): her opening orders, one per skincare brand, given by the inventory part.
  'openingOrders',
  // Added by 1.8.58 (Build 281): what she told a task, as named answers, given by the facts part.
  'taskFacts',
  // Added by 1.8.63 (Build 304): her place in the 90-day program, given by the program part.
  'program'];

export function withoutNew(value, drop = NEW_IN_1_7_5, branches = NEW_BRANCHES_1_8_0, path = '') {
  if (Array.isArray(value)) return value.map(v => withoutNew(v, drop, branches, path + '[]'));
  if (value && typeof value === 'object') {
    const out = {};
    Object.keys(value).sort().forEach(k => { const at = path ? path + '.' + k : k; if (drop.indexOf(k) < 0 && branches.indexOf(at) < 0) out[k] = withoutNew(value[k], drop, branches, at); });
    return out;
  }
  return value;
}
export function hashOf(output) { return createHash('sha256').update(JSON.stringify(withoutNew(output))).digest('hex'); }

export const TODAY = '2026-12-01';
const A = (more = {}) => ({ blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], ...more });

/* Plans made with the engine's own actions, the way a customer's plan is made. Only actions that exist in 1.7.4. */
export function plans(G, K) {
  const begin = () => G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY);
  const opened = (a, p = begin()) => { for (const s of a.services) p = G.setIntent(p, K, s, 'open', TODAY); return G.saveVision(p, K, TODAY); };
  const list = [];
  const add = (name, answers, progress) => list.push({ name, answers, progress });
  let a = A();
  add('esthetician, just started', a, begin());
  add('esthetician, vision saved', a, opened(a));
  a = A({ role: 'np', services: ['inject'] });
  add('injector, nothing researched', a, opened(a));
  a = A({ role: 'np', services: ['skin', 'micro', 'inject', 'devices', 'body'], team: 'team' });
  let p = G.setCapital(opened(a), 40000);
  p = G.setBuy(p, K, 'skincare', { product: 'other', name: 'Her own line', quote: 500 }, TODAY);
  p = G.setBuy(p, K, 'chair', { product: 'MMV-027', status: 'ordered' }, TODAY);
  p = G.setBuy(p, K, 'light', { product: 'MMV-064', status: 'received', paid: 95 }, TODAY);
  p = G.setBuy(p, K, 'stool', { product: 'MMV-067' }, TODAY);
  add('multiservice, a quote, an order, a payment and a listed price', a, p);
  a = A({ role: 'np', services: ['skin', 'micro'], microDevice: 'owned', owned: ['chair', 'light', 'stool', 'trolley', 'storage', 'linens'], digital: ['domain', 'email', 'booking', 'website', 'payments'], platform: 'ar' });
  add('owner, most things already hers', a, opened(a));
  a = A({ services: ['skin', 'micro'] });
  p = opened(a); p = G.setBuy(p, K, 'micro-device', { product: 'MMV-026', quote: 4100, status: 'ordered' }, TODAY); p = G.setIntent(p, K, 'micro', 'later', TODAY);
  add('an order for a service she moved to later', a, p);
  a = A();
  p = G.setCapital(G.setBuy(G.setTreatmentIntent(opened(a), K, 'trt:hydro', 'open', TODAY), K, 'hydro', { product: 'MMV-014' }, TODAY), 10000);
  add('a lease with a recorded term', a, p);
  p = G.setIntent(opened(a), K, 'skin', 'remove', TODAY);
  add('every service taken off her menu', a, p);
  a = A({ services: ['skin', 'body', 'inject'] });
  p = opened(a); p = G.setTreatmentIntent(p, K, 'trt:muscle-stimulation', 'open', TODAY); p = G.setTreatmentIntent(p, K, 'trt:neurotoxin', 'considering', TODAY);
  add('treatments we have not researched, one opening and one considered', a, p);
  a = A({ services: ['skin', 'micro'] });
  p = opened(a); p = G.setBuy(p, K, 'micro-device', { product: 'MMV-026', quote: 4100, validUntil: '2026-11-20' }, '2026-11-10'); p = G.setCandidate(p, K, 'micro-device', 'MMV-078', { quote: 3900 }, TODAY);
  add('a quote that ran out and an option she is weighing', a, p);
  return list;
}
