// Build 245: the loose ends Build 242 left. 1. The sales page and the legal drafts name the one document, the
// Opening Binder PDF, and their app pictures are retaken. 2. The server's old "email my Opening Plan" route is gone:
// no screen called it, and it mailed the retired document. No engine change, nothing new saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { G } from './fixtures/connected-lib.mjs';
import '../public/launch-pdf.js';
import B from '../public/binder.js';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('the sales page names the Opening Binder PDF, never the retired Opening Plan PDF', () => {
  const page = read('../public/start.html');
  assert.ok(!/Opening Plan PDF|Opening Plan \(PDF\)/.test(page));
  assert.equal(page.split('Your Opening Binder PDF').length - 1, 2);
  assert.ok(page.includes('<b>Opening Binder (PDF)</b> builds as you go'));
  assert.ok(page.includes('Download your Opening Binder PDF any time.'));
  // The paid plan and the free starter keep their own names.
  assert.ok(page.includes('Build my opening plan · $89'));
  // The legal drafts, the page after payment and the welcome email name it the same way.
  for (const legal of ['../public/privacy.html', '../public/terms.html', '../public/welcome.html', '../server/sales-email.mjs']) {
    const text = read(legal);
    assert.ok(!text.includes('Opening Plan PDF'), legal); assert.ok(text.includes('Opening Binder PDF'), legal);
  }
});

test('the tour ends on the binder, and every retaken picture is asked for fresh', () => {
  const page = read('../public/start.html');
  assert.ok(page.includes('t: "My Suite", s: "Your Opening Binder. Nine chapters, one PDF." }'));
  assert.ok(page.includes('suite: "My Suite in the app: My Opening Binder, with Export PDF and its chapters"'));
  assert.ok(!page.includes('Safety, Inventory and Suppliers'), 'the four tiles left My Suite in Build 241');
  assert.ok(page.includes('var BASE = "/images/start/tour/", V = ".webp?v=245";'));
  assert.ok(page.includes('var BASE = "/images/start/plan/", V = ".webp?v=245";'));
  assert.ok(!/\.webp\?v=22[69]/.test(page));
  // Build 267: the questions section left the page at the founder's request, and its Safety picture with it.
  for (const src of ['/images/start/app-today.webp?v=245', '/images/start/plan/road.webp?v=245', '/images/start/tour/road.webp?v=245']) assert.ok(page.includes(src), src);
  for (const f of ['tour/suite', 'app-safety', 'app-today', 'plan/road', 'plan/picked', 'plan/today']) {
    const file = new URL('../public/images/start/' + f + '.webp', import.meta.url);
    assert.ok(existsSync(file) && statSync(file).size > 20000, f);
  }
  // The binder has nine chapters: the caption may say so only while that is true.
  assert.equal(B.parts.length, 9);
});

test('the server no longer mails the retired Opening Plan, and no screen asks it to', () => {
  const server = read('../server/plan-worker.mjs');
  assert.ok(!server.includes('blueprint-email')); assert.ok(!server.includes('blueprint-pdf'));
  const dir = new URL('../public/', import.meta.url);
  const files = [...readdirSync(dir), ...readdirSync(new URL('companion/', dir)).map(f => 'companion/' + f)].filter(f => /\.(js|html)$/.test(f));
  for (const f of files) assert.ok(!read('../public/' + f).includes('blueprint-email'), f);
  // The private Decision Log and the plan routes around it are untouched.
  for (const keep of ['/api/plan/status', '/api/plan/test-checkout']) assert.ok(server.includes(keep), keep);
});

test('the notes say what went and why', () => {
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 245);
  assert.ok(b && b.engine === '1.8.52', 'the manifest has Build 245 on the engine it shipped with (1.8.52; Build 247 moved the engine on)');
  const text = read('../docs/contracts/opening-binder.md');
  for (const need of ['Build 245', 'blueprint-email', 'removed']) assert.ok(text.includes(need), 'the notes say: ' + need);
  assert.ok(!text.includes('—'));
  for (const s of b.whatsNew.concat(b.known, b.toTest)) assert.ok(!s.includes('—'));
});
