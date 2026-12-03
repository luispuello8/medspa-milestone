// Shared by the connected-engine tests (tests/connected-*.test.mjs and tests/engine-parts.test.mjs).
// The synthetic founder and the saved plans the contract names (docs/contracts/connected-engine.md, sections 8 and 13;
// docs/connected-launch-execution.md, section 4). Every plan is made with the engine's own writes, the way a
// customer's plan is made. The dollar amounts here are test data: none of them is a default on any screen.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const G = require('../../public/launch-guide.js');
export const K = require('../../public/launch-guide-knowledge.js');

export const D = '2026-12-03';                       // a Thursday
export const MONDAY = '2026-11-30';                  // the Monday of that week
export const OPENING = G.addDays(D, 98);             // 14 weeks out
export const clone = v => JSON.parse(JSON.stringify(v));

/* An esthetician opening with facials, nothing in place yet. */
export const A = (more = {}) => ({ blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], ...more });
/* `strict` makes a failing part fail the test instead of being skipped. */
export const input = (progress, more = {}) => ({ knowledge: K, asOf: D, progress, answers: A(), strict: true, ...more });
export const guide = (progress, more) => G.build(input(progress, more));
export const begin = (openingDate = OPENING) => G.begin(openingDate ? { openingDate } : {}, D);

export const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser', MASK = 'prod:face-reality-hydracalm-mask', ENZYME = 'prod:christina-line-repair-glow-oxygen-peel';
export const SINGLE = 'off:1', SERIES = 'off:2', EXTRA = 'off:3';

/* Her vision, saved: hands-on facials with three products. */
export function vision(p = begin()) {
  p = G.setIntent(p, K, 'skin', 'open', D);
  p = G.setApproaches(p, K, 'skin', ['hands-on'], D);
  [CLEANSER, MASK, ENZYME].forEach(id => { p = G.collect(p, K, id, { state: 'planned' }, D); });
  return G.saveVision(p, K, D, 'know');
}
/* Her menu, still open: an $80 facial, a three-visit series at $90 a visit ($270), and a $20 enhancement. */
export function menu(p = vision(), prices = {}) {
  p = G.setOffering(p, K, { name: 'Classic Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydrating', uses: [CLEANSER, MASK], minutes: 60, amount: prices.single ?? 80, status: 'ready' }, D);
  p = G.setOffering(p, K, { name: 'Glow Series', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:signature', uses: [CLEANSER, MASK], minutes: 60, amount: prices.series ?? 90, seriesVisits: 3, status: 'ready' }, D);
  return G.setOffering(p, K, { name: 'Enzyme Boost', service: 'skin', kind: 'enhancement', approaches: ['hands-on'], uses: [ENZYME], amount: prices.extra ?? 20, status: 'ready' }, D);
}
/* The same menu, finished ("Complete menu"). */
export const lockedMenu = (p = menu()) => G.completeMenu(p, K, D);
/* The five-visit month: two single facials, one series sale (three visits) and one enhancement. */
export const FIVE_VISITS = { [SINGLE]: 2, [SERIES]: 1, [EXTRA]: 1 };

/* A fresh copy of the engine with its parts, apart from the one every other test shares. For tests that install a
   part of their own. */
export function freshEngine() {
  const files = Object.keys(require.cache).filter(f => /launch-guide\.js$|[\\/]engine[\\/]parts[\\/]/.test(f));
  const kept = files.map(f => [f, require.cache[f]]);
  files.forEach(f => { delete require.cache[f]; });
  const fresh = require('../../public/launch-guide.js');
  Object.keys(require.cache).filter(f => /launch-guide\.js$|[\\/]engine[\\/]parts[\\/]/.test(f)).forEach(f => { delete require.cache[f]; });
  kept.forEach(([f, m]) => { require.cache[f] = m; });
  globalThis.MMGuide = G;
  return fresh;
}

/* Everything on her roadmap, done: each step ticked, each decision made, each requirement on file, each order in. */
export function finished(p = begin()) {
  for (let round = 0; round < 12; round++) {
    const live = guide(p).roadmap.items.filter(i => i.state === 'open' || i.state === 'waiting');
    if (!live.length) break;
    live.forEach(i => {
      if (i.kind === 'step') p = G.setStep(p, K, i.id, true, D);
      else if (i.kind === 'decision') p = G.choose(p, K, i.id, K.decisions.find(d => d.id === i.id).options[0].id, D);
      else p = G.setComply(p, K, i.id, 'onfile');
    });
    ['skincare', 'chair'].forEach(need => { p = G.setBuy(p, K, need, { status: 'received' }, D); });
  }
  return p;
}

