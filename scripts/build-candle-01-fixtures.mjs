/* Writes docs/contracts/fixtures/candle-01.json: six founders for building and testing the
   Candle 01 screens. Each one is made with the real engine calls, so the saved progress is
   exactly what the app would hold. tests/candle-01.test.mjs fails if this file is stale.
   Run: node scripts/build-candle-01-fixtures.mjs */
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');

export const AS_OF = '2026-12-01';
const base = { blocker: 'digital', stage: 'planning', foundation: 'started', location: 'searching', owned: [], suppliers: 'new', digital: [] };
const start = () => G.begin({ openingDate: G.addDays(AS_OF, 98) }, AS_OF);

export function fixtures() {
  const list = [];
  const add = (id, title, about, answers, progress) => {
    const g = G.build({ answers, progress, knowledge: K, asOf: AS_OF }), v = g.vision;
    list.push({ id, title, about, asOf: AS_OF, answers, progress: G.normalize(progress),
      expect: {
        saved: v.saved, canSave: v.canSave, candleLit: g.menu.done,
        inVision: v.services.filter(s => s.inVision).map(s => ({ id: s.id, intent: s.intent, confirmation: s.confirmation, chosen: s.chosen, fromAssessment: s.fromAssessment, treatments: s.treatments.filter(t => t.selected).map(t => ({ id: t.id, intent: t.intent, prefers: t.prefers, price: t.price })), prefers: s.prefers, system: s.system ? s.system.value : '', price: s.price })),
        preferences: v.preferences.filter(gr => gr.appliesTo.length).map(gr => ({ key: gr.key, title: gr.title, relevant: gr.relevant, appliesTo: gr.appliesTo.map(a => a.id), chosen: gr.chosen, later: gr.later, owned: gr.owned, overrides: gr.overrides.map(o => ({ treatment: o.treatment, chosen: o.chosen })) })),
        pricing: v.pricing,
        implications: v.implications
      } });
  };

  // 1. She already knows what she wants to offer.
  let p = start();
  p = G.setIntent(p, K, 'skin', 'open', AS_OF);
  p = G.setTreatments(p, K, 'skin', ['trt:signature', 'trt:hydrating'], AS_OF);
  p = G.setMenu(p, K, 'skin', 'scope', 'yes');
  p = G.setIntent(p, K, 'micro', 'open', AS_OF);
  p = G.setSystem(p, K, 'micro', 'MMV-026', '', AS_OF);
  p = G.saveVision(p, K, AS_OF, 'know');
  add('knows', 'Knows her services', 'A nurse practitioner who chose facials and microneedling in the assessment, picked two facials, prefers SkinPen and saved her vision.', { ...base, services: ['skin', 'micro'], region: 'Massachusetts', role: 'np' }, p);

  // 2. She is undecided: nothing chosen in the assessment, nothing chosen here.
  add('undecided', 'Undecided', 'A registered nurse who answered "still deciding". Nothing is in her vision yet, so it cannot be saved. The kits are her way in.', { ...base, services: [], region: 'Rhode Island', role: 'rn' }, start());

  // 3. She has assessment selections and has not opened Candle 01 yet.
  add('from-assessment', 'Assessment selections only', 'An esthetician who chose facials in the assessment and owns a bed. She has touched nothing here: her service shows as an untouched default.', { ...base, services: ['skin'], region: 'Florida', role: 'esthetician', owned: ['chair'] }, start());

  // 4. She pictures services we have not researched.
  p = start();
  p = G.setIntent(p, K, 'skin', 'open', AS_OF);
  p = G.setIntent(p, K, 'inject', 'open', AS_OF);
  p = G.setIntent(p, K, 'peels', 'considering', AS_OF);
  p = G.saveVision(p, K, AS_OF, 'discover');
  add('unresearched', 'Includes injectables and peels', 'A nurse practitioner opening with facials and injectables and considering peels. The id is kept for screens that already use it: until library 10 (December 1, 2026) these two had no purchasing research. Now injectable stock waits until she names a treatment, and peels wait while she is only considering them.', { ...base, services: ['skin'], region: 'Massachusetts', role: 'np' }, p);

  // 5. She revises a saved vision after money was spent.
  const earlier = G.addDays(AS_OF, -10);
  p = G.begin({ openingDate: G.addDays(AS_OF, 98) }, earlier);
  p = G.setIntent(p, K, 'skin', 'open', earlier);
  p = G.setIntent(p, K, 'micro', 'open', earlier);
  p = G.saveVision(p, K, earlier, 'know');
  p = G.setBuy(p, K, 'micro-device', { status: 'ordered', product: 'MMV-026', paid: 3200 }, earlier);
  p = G.setIntent(p, K, 'micro', 'later', AS_OF);
  p = G.setTreatments(p, K, 'skin', ['trt:signature', 'trt:hydro'], AS_OF);
  add('revising', 'Revises a saved vision', 'She saved facials and microneedling ten days ago and ordered a device. Today she moves microneedling to later and adds hydrodermabrasion. The money she spent stays counted, and a hydro system joins her list.', { ...base, services: ['skin', 'micro'], region: 'Massachusetts', role: 'np' }, p);
  // 6. She personalised her vision: brands to explore and her own prices.
  p = start();
  p = G.setIntent(p, K, 'skin', 'open', AS_OF);
  p = G.setTreatmentIntent(p, K, 'trt:signature', 'open', AS_OF);
  p = G.setTreatmentIntent(p, K, 'trt:acne', 'considering', AS_OF);
  p = G.setPreference(p, K, 'skincare', { brands: ['brand:circadia', 'brand:face-reality'], offers: ['prod:circadia-dream'] }, AS_OF);
  p = G.setPreference(p, K, 'trt:acne', { brands: ['brand:face-reality'], other: 'A line from my training school' }, AS_OF);
  p = G.setPreference(p, K, 'micro-device', { systems: ['MMV-078'], later: true }, AS_OF);
  p = G.setPrice(p, K, 'trt:signature', { amount: 120, minutes: 60 }, AS_OF);
  p = G.setIntent(p, K, 'micro', 'considering', AS_OF);
  p = G.setPrice(p, K, 'micro', { amount: 350 }, AS_OF);
  p = G.saveVision(p, K, AS_OF, 'know');
  add('personalised', 'Brands and prices', 'An esthetician opening with a signature facial and considering an acne-focused one. She is drawn to Circadia and Face Reality for her facials, with a choice of its own for the acne facial (Face Reality and a line in her own words). She priced the facial she opens with, and noted a price and a system for microneedling, which she is only considering.', { ...base, services: ['skin'], region: 'Rhode Island', role: 'esthetician' }, p);
  return { note: 'Generated by scripts/build-candle-01-fixtures.mjs with the real engine. Build with MMGuide.build({ answers, progress, knowledge: MMGuideKnowledge, asOf }).', engine: G.VERSION, knowledge: K.id, fixtures: list };
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('scripts/build-candle-01-fixtures.mjs')) {
  mkdirSync(new URL('../docs/contracts/fixtures/', import.meta.url), { recursive: true });
  writeFileSync(new URL('../docs/contracts/fixtures/candle-01.json', import.meta.url), JSON.stringify(fixtures(), null, 2) + '\n');
  console.log('candle-01.json written:', fixtures().fixtures.map(f => f.id).join(', '));
}
