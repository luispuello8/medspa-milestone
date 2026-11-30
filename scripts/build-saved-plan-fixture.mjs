// A saved plan as an earlier engine wrote it, with what that engine said about it.
// tests/cross-module.test.mjs loads it into today's engine and expects the same answers.
//
// Run it against a published engine, never today's:
//   git show published-app-2026-11-30:public/launch-guide.js > /tmp/old/launch-guide.js
//   git show published-app-2026-11-30:public/launch-guide-knowledge.js > /tmp/old/launch-guide-knowledge.js
//   node scripts/build-saved-plan-fixture.mjs /tmp/old published-app-2026-11-30
// Add a new file for each published engine. Do not regenerate an old one with a newer engine.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [dir, label] = process.argv.slice(2);
if (!dir || !label) { console.error('usage: node scripts/build-saved-plan-fixture.mjs <folder with the old engine> <tag>'); process.exit(1); }
const require = createRequire(import.meta.url);
const G = require(resolve(dir, 'launch-guide.js')), K = require(resolve(dir, 'launch-guide-knowledge.js'));
const DAY = '2026-11-20', LATER = '2026-11-27';
const answers = { blocker: 'digital', stage: 'planning', services: ['skin', 'micro'], region: 'Massachusetts', role: 'np', foundation: 'started', location: 'searching', owned: ['linens'], suppliers: 'new', digital: [] };

let p = G.begin({ openingDate: '2027-03-01' }, DAY);
for (const s of ['skin', 'micro']) { for (const f of ['scope', 'ready', 'afford']) p = G.setMenu(p, K, s, f, 'yes'); p = G.setMenu(p, K, s, 'place', 'now'); }
p = G.setBlank(p, K, 'practice_name', 'Willow Aesthetics');
p = G.setCapital(p, 20000);
// A bed: quoted, then ordered and paid.
p = G.setBuy(p, K, 'chair', { product: 'MMV-027', quote: 650 }, DAY);
p = G.setBuy(p, K, 'chair', { status: 'ordered', paid: 640, ref: 'A-1001', eta: '2026-12-10' }, LATER);
// A trolley: ordered at its listed price, with no amount written down.
p = G.setBuy(p, K, 'trolley', { product: K.catalog.records.find(r => r.category === 'Storage trolleys' && r.upfront !== null).id }, DAY);
p = G.setBuy(p, K, 'trolley', { status: 'ordered' }, LATER);
// A stool: arrived.
p = G.setBuy(p, K, 'stool', { product: K.catalog.records.find(r => r.category === 'Practitioner stools' && r.upfront !== null).id }, DAY);
p = G.setBuy(p, K, 'stool', { status: 'received', paid: 89 }, LATER);
// A microneedling device: waiting on a quote, with a second option she is weighing.
p = G.setBuy(p, K, 'micro-device', { product: 'MMV-026', status: 'awaiting' }, DAY);
// Software in her plan at its listed price.
p = G.setBuy(p, K, 'records', { product: 'MMV-052' }, DAY);
p = G.setCandidate(p, K, 'chair', 'MMV-028', { quote: 700, note: 'Ships in two weeks' });
p = G.choose(p, K, 'dec:email', 'google', DAY);
p = G.choose(p, K, 'dec:skincare', K.decisions.find(d => d.id === 'dec:skincare').options[0].id, DAY);
p = G.setSpace(p, 's1', { name: 'Suite on Main', rent: '1200', use: 'yes' });
p = G.setSpace(p, 's1', { picked: true });
const firstStep = G.build({ answers, progress: p, knowledge: K, asOf: LATER }).areas.flatMap(a => a.steps).find(s => !s.done && !(s.assist && s.assist.stage));
p = G.setStep(p, K, firstStep.id, true, LATER);
p = G.setComply(p, K, K.compliance[0].id, 'onfile', '2027-06-30', 'Renewed in June');
p = G.markLit(p, K, 'digital', LATER);

const g = G.build({ answers, progress: p, knowledge: K, asOf: LATER });
const said = {
  needs: Object.fromEntries(g.shop.needs.map(n => [n.id, { state: n.state, cost: n.cost.kind, value: n.cost.value }])),
  money: { spent: g.money.spent, quoted: g.money.quoted, planned: g.money.planned, known: g.money.known, left: g.money.left, monthlyPlan: g.money.monthlyPlan, spentAtList: g.money.spentAtList },
  decisions: Object.fromEntries(g.areas.flatMap(a => a.decisions).map(d => [d.id, d.status + (d.chosen ? ':' + d.chosen.option : '')])),
  doneSteps: g.areas.flatMap(a => a.steps).filter(s => s.done).map(s => s.id).sort(),
  comply: Object.fromEntries(g.comply.map(c => [c.id, c.status])),
  opening: g.menu.now.map(m => m.id), later: g.menu.later.map(m => m.id), litOn: Object.fromEntries(g.areas.filter(a => a.litOn).map(a => [a.id, a.litOn])),
  practiceName: g.practiceName, openingDate: g.openingDate
};
mkdirSync(new URL('../tests/fixtures/', import.meta.url), { recursive: true });
const out = new URL(`../tests/fixtures/saved-plan-${label}.json`, import.meta.url);
writeFileSync(out, JSON.stringify({ note: 'Written by scripts/build-saved-plan-fixture.mjs with the engine published as ' + label + '. Sample practice, no real person. Do not edit by hand and do not regenerate with a newer engine.', madeWith: { engine: G.VERSION, knowledge: K.id, tag: label }, asOf: LATER, answers, progress: p, said }, null, 2) + '\n');
console.log('written', out.pathname.split('/').pop(), 'engine', G.VERSION, 'knowledge', K.id);
