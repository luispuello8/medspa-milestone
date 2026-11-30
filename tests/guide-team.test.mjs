import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cleanSnapshot } from '../server/plan-worker.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const TODAY = '2026-11-30';
const answers = { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Massachusetts', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };

function started() {
  let p = G.setMenu(G.begin({}, TODAY), K, 'skin', 'place', 'now');
  return G.choose(p, K, 'dec:email', 'google', TODAY);
}
const build = p => G.build({ answers, progress: p, knowledge: K, asOf: TODAY });
const steps = g => g.areas.flatMap(a => a.steps);

test('a step can be given to someone, shows on her week with their name, and comes back to her', () => {
  let p = G.assignStep(started(), K, 'step:domain-buy', '  Alex  ');
  let g = build(p);
  assert.equal(steps(g).find(s => s.id === 'step:domain-buy').who, 'Alex');
  assert.equal(g.events.find(e => e.ref === 'step:domain-buy').who, 'Alex');
  assert.equal(steps(g).find(s => s.id === 'step:domain-pick').who, '', 'unassigned steps are hers');
  p = G.assignStep(p, K, 'step:domain-buy', '');
  assert.equal(steps(build(p)).find(s => s.id === 'step:domain-buy').who, '');
  assert.equal(p.steps['step:domain-buy'], undefined, 'nothing is left behind');
  // Assigning keeps what was already recorded on the step.
  p = G.assignStep(G.moveStep(started(), K, 'step:domain-buy', '2026-12-20'), K, 'step:domain-buy', 'Alex');
  assert.deepEqual(p.steps['step:domain-buy'], { due: '2026-12-20', who: 'Alex' });
  assert.deepEqual(G.assignStep(started(), K, 'step:nope', 'Alex').steps, started().steps, 'unknown steps are ignored');
});

test('names are cleaned, and never leave her browser', () => {
  const p = G.assignStep(started(), K, 'step:domain-buy', '<b>Alex</b>\u0007 ' + 'x'.repeat(80));
  assert.equal(p.steps['step:domain-buy'].who.length, 50);
  assert.ok(!/[<>\u0007]/.test(p.steps['step:domain-buy'].who));
  assert.equal(G.shareable(p).steps['step:domain-buy'], undefined, 'an assignment alone sends nothing');
  const dated = G.moveStep(p, K, 'step:domain-buy', '2026-12-20');
  assert.deepEqual(G.shareable(dated).steps['step:domain-buy'], { due: '2026-12-20' });
  const saved = cleanSnapshot({ answers: { ...answers, team: 'unsure', budget: 'unsure', email: 'unsure' }, work: { guide: dated } });
  assert.equal(JSON.stringify(saved).includes('Alex'), false);
});
