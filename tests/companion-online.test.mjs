import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cleanSnapshot } from '../server/plan-worker.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const C = require('../public/companion-logic.js');
const TODAY = '2026-11-30';
const answers = { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Massachusetts', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], team: 'unsure', budget: 'unsure', email: 'unsure' };

function progress() {
  let p = G.begin({}, TODAY);
  p = G.setMenu(p, K, 'skin', 'place', 'now');
  p = G.choose(p, K, 'dec:bed', 'other', TODAY, 'A bed from my friend Dana');
  p = G.setBuy(p, K, 'chair', { quote: 612.5, eta: '2026-12-20', ref: 'private order note' }, TODAY);
  p = G.setCandidate(p, K, 'skincare', 'MMV-036', { quote: 640, note: 'spoke to Priya' });
  p = G.setSpace(p, 's1', { name: '12 Main Street', rent: 1200, has: { sink: true } });
  p = G.setCapital(p, 15000);
  return G.noteStep(p, K, 'step:room-measure', 'ten by twelve');
}

test('what the companion saves online is accepted by the server, without her own words', () => {
  const stored = cleanSnapshot({ answers, work: { guide: G.begin({}, TODAY) } });
  const sent = C.mergeOnline(stored, G.shareable(progress()));
  const kept = cleanSnapshot(sent), text = JSON.stringify(kept);
  assert.deepEqual(kept.answers, stored.answers, 'her answers are untouched');
  assert.equal(kept.work.guide.buy.chair.quote, 612.5);
  assert.equal(kept.work.guide.buy.chair.eta, '2026-12-20');
  assert.equal(kept.work.guide.compare.skincare['MMV-036'].quote, 640);
  assert.equal(kept.work.guide.spaces[0].rent, 1200);
  assert.equal(kept.work.guide.capital, 15000);
  ['Dana', 'private order note', 'Priya', '12 Main Street', 'ten by twelve'].forEach(word => assert.equal(text.includes(word), false, word + ' must stay on her device'));
  assert.notEqual(stored.work.guide.capital, 15000, 'the stored copy is not changed in place');
});

test('the online copy is only kept in step when it is the same founder', () => {
  assert.equal(C.sameFounder(answers, { ...answers, services: ['skin'] }), true);
  assert.equal(C.sameFounder(answers, { ...answers, role: 'rn' }), false);
  assert.equal(C.sameFounder(answers, { ...answers, services: ['skin', 'micro'] }), false);
  assert.equal(C.sameFounder(null, answers), false);
});

test('a device with nothing done takes the online copy; real work on both sides asks her', () => {
  assert.equal(C.hasProgress(G.begin({}, TODAY)), false);
  assert.equal(C.hasProgress(progress()), true);
  assert.equal(C.hasProgress(G.setCapital({}, 500)), true);
  const js = readFileSync(new URL('../public/companion.js', import.meta.url), 'utf8');
  assert.ok(/if \(!C\.hasProgress\(state\.guide\) && C\.hasProgress\(/.test(js), 'an empty device pulls');
  assert.ok(/setOnline\('differs'\)/.test(js) && /data-online="mine"/.test(js) && /data-online="theirs"/.test(js), 'a real difference is her choice');
  assert.ok(!/online[^;]{0,80}answers\s*=[^=]/.test(js), 'saving online never rewrites her answers');
});

test('her calendar lists steps, milestones, opening day and expected deliveries in date order', () => {
  let p = G.setMenu(G.begin({ openingDate: G.addDays(TODAY, 70) }, TODAY), K, 'skin', 'place', 'now');
  p = G.choose(p, K, 'dec:bed', 'manual', TODAY);
  p = G.setBuy(p, K, 'chair', { status: 'ordered', paid: 500, eta: G.addDays(TODAY, 12) }, TODAY);
  const g = G.build({ answers, progress: p, knowledge: K, asOf: TODAY }), list = C.agenda(g);
  assert.deepEqual(list.map(x => x.date), list.map(x => x.date).slice().sort());
  assert.ok(list.some(x => x.kind === 'delivery' && x.ref === 'chair' && x.date === G.addDays(TODAY, 12)));
  assert.equal(list[list.length - 1].kind, 'opening');
  assert.ok(list.some(x => x.kind === 'milestone'));
  assert.match(G.ics(g), /BEGIN:VCALENDAR[\s\S]*Opening day[\s\S]*END:VCALENDAR/);
});

test('after the assessment she lands in the companion, and the earlier workspace stays reachable', () => {
  const app = readFileSync(new URL('../public/launch-app.js', import.meta.url), 'utf8');
  assert.ok(/L\.replace\('\/companion'\)/.test(app));
  assert.ok(/classic=1/.test(app), 'the earlier workspace opens with ?classic=1');
  assert.ok(/cameByLink/.test(app) && /state\.phase==='assessment'/.test(app) && /state\.sample/.test(app), 'never during the assessment, the example, or an emailed link being opened');
  assert.ok(/if\(!save\(\)\)return false/.test(app), 'never leaves before her answers are saved');
});

test('on the app address the home page opens the app, and the public website is unaffected', async () => {
  const worker = (await import('../server/plan-worker.mjs')).default;
  const assets = { fetch: async () => new Response('<html>landing</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) };
  const app = await worker.fetch(new Request('https://app.medspamilestone.com/'), { ASSETS: assets, APP_HOME: '/assessment' }, {});
  assert.equal(app.status, 302);
  assert.equal(app.headers.get('Location'), '/assessment');
  const site = await worker.fetch(new Request('https://medspamilestone.com/'), { ASSETS: assets }, {});
  assert.equal(site.status, 200);
  assert.equal(await site.text(), '<html>landing</html>');
  const inner = await worker.fetch(new Request('https://app.medspamilestone.com/companion'), { ASSETS: assets, APP_HOME: '/assessment' }, {});
  assert.equal(inner.status, 200, 'only the home address is redirected');
});
