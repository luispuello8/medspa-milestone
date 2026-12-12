import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../server/plan-worker.mjs';
import { miniPlanFor, starterPdfFor } from '../server/mini-plan.mjs';
import { backend, origin } from './fixtures/practice-backend.mjs';

/* Build 199: the free Mini Opening Plan from /start. */
function setup(t, action = 'mini_plan') {
  const b = backend(t);
  const sent = [];
  globalThis.fetch.mock.mockImplementation(async (url, init) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      const ok = new URLSearchParams(init.body).get('response') === 'good';
      return Response.json({ success: ok, hostname: new URL(origin).hostname, action });
    }
    assert.equal(url, 'https://api.resend.com/emails');
    sent.push(JSON.parse(init.body));
    return Response.json({ id: 'local' });
  });
  const api = (path, body, headers = {}) => worker.fetch(new Request(origin + '/api/' + path, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }), b.env, {});
  return { ...b, sent, api };
}
const ask = (extra = {}) => ({ email: 'Maya@Example.test', scenario: 'solo', visits: [2, 1, 1], device: 'phone', src: 'reel01', tips: false, token: 'good', ...extra });

test('the Mini Plan uses the same numbers as the /start calculator', () => {
  const html = readFileSync(new URL('../public/start.html', import.meta.url), 'utf8');
  assert.match(html, /<script src="\/start-scenarios\.js\?v=\d+"><\/script>/);
  assert.match(html, /const SCENARIOS = MMStartPlan\.SCENARIOS;/);
  assert.doesNotMatch(html, /const SCENARIOS = \{/, 'one copy of the sample practices');
  assert.match(html, /var MINI_HOSTS = \{ "test\.medspamilestone\.com": 1 \};/, 'the Mini Plan link stays off the website until Lu approves');
  // Solo suite at the page's sample week: 3 visits, $1,513 of bills. Same math as renderProfitsCard.
  const p = miniPlanFor('solo', [1, 1, 1]);
  assert.equal(p.bills, 1513);
  assert.equal(p.net, Math.round((100 + 85 + 107) * 52 / 12) - 1513);
  assert.equal(p.coverPerWeek, 4);
  assert.equal(miniPlanFor('nope', [1]), null);
  assert.equal(miniPlanFor('solo', [99, -4, 'x']).rows.map(r => r.weekly).join(), '12,0,1', 'visits are clamped; a bad value uses the sample');
  for (const id of ['solo', 'boutique', 'advanced']) for (const w of [[], ['cost', 'landlord', 'safety', 'order']]) for (const t of ['', 'hydro', 'signature']) {
    const p = miniPlanFor(id, undefined, { worries: w, treatment: t });
    assert.equal(p.steps.length, 3, 'always three steps');
    for (const s of p.steps) for (const v of [s.why, s.do, s.app]) assert.doesNotMatch(v, /—/, 'no em dashes');
    assert.doesNotMatch(p.ember, /—/);
  }
});

test('the page starts each sample on the visits that cover its bills', () => {
  const P = globalThis.MMStartPlan;
  assert.deepEqual(P.start('solo'), [2, 1, 1]);
  assert.deepEqual(P.start('boutique'), [2, 2, 1]);
  assert.deepEqual(P.start('advanced'), [3, 2, 1]);
  for (const id of Object.keys(P.SCENARIOS)) {
    const sample = P.SCENARIOS[id].services.map(s => s.weeklyVisits), v = P.start(id), plan = P.mini(id, v);
    assert.ok(plan.net >= 0, id + ' opens with its bills covered');
    assert.equal(plan.visitsPerWeek, plan.coverPerWeek, id + ': the visits it opens on are exactly the visits that cover its bills');
    v.forEach((n, i) => {
      assert.ok(n >= sample[i], id + ': never fewer visits than the sample');
      if (n === sample[i]) return;
      const less = v.slice(); less[i] -= 1;
      assert.ok(P.mini(id, less).net < 0, id + ': one visit fewer would not cover the bills');
    });
    assert.deepEqual(P.SCENARIOS[id].services.map(s => s.weeklyVisits), sample, id + ': the sample itself is not changed');
  }
  assert.equal(P.start('nope'), null);
  const html = readFileSync(new URL('../public/start.html', import.meta.url), 'utf8');
  assert.match(html, /MMStartPlan\.start\(id\)/, 'the page takes its starting visits from the shared file');
  assert.doesNotMatch(html, /Plan visits by/, 'the sliders ask a question: How many visits a week?');
  assert.doesNotMatch(html, /data-ans|ans-card/, 'Build 231: no answer cards; the result is profit and bills');
  assert.match(html, /<div class="net-label">Estimated monthly profit<\/div>/);
  assert.doesNotMatch(html, /#bills-box\.closed\{display:none\}/, 'the monthly bills row is always in view');
});

test('her three steps follow what she tapped, and say why', () => {
  const p = miniPlanFor('boutique', [3, 1, 1], { worries: ['landlord', 'safety'], treatment: 'hydro' });
  assert.deepEqual(p.steps.map(s => s.key), ['numbers', 'safety', 'hydro'], 'her numbers, her latest question, her treatment');
  assert.equal(p.steps[0].why, 'Because you’re 1 visit a week short');
  assert.match(p.steps[1].why, /Because you opened "Choose suppliers/);
  assert.deepEqual(p.chips, ['Boutique', '5 visits a week', 'Hydro Facial', 'Signing a lease', 'Suppliers and safety']);
  const none = miniPlanFor('solo', [1, 1, 1]);
  assert.ok(none.steps.slice(1).every(s => s.why === 'A good first step for a solo suite'), 'no "because you opened" she did not open');
  const junk = miniPlanFor('solo', [1, 1, 1], { worries: ['<b>', 'cost', 'cost'], treatment: 'botox' });
  assert.deepEqual(junk.worries, ['cost']); assert.equal(junk.treatment, '');
});

test('a Mini Plan request sends one email and keeps tips separate', async t => {
  const s = setup(t);
  const r = await s.api('mini-plan', ask({ scenario: 'boutique', visits: [2, 1, 1], tips: true, worries: ['landlord'], treatment: 'hydro' }));
  assert.equal(r.status, 200, await r.clone().text());
  const row = s.db.prepare('SELECT * FROM mini_plan_leads').get();
  assert.equal(row.email, 'Maya@Example.test');
  assert.equal(row.scenario, 'boutique'); assert.equal(row.visits, '20-10-10'); assert.equal(row.device, 'phone'); assert.equal(row.src, 'reel01');
  assert.equal(row.tips_consent, 1); assert.ok(row.consent_at); assert.ok(row.sent_at);
  assert.equal(s.sent.length, 1);
  assert.equal(s.sent[0].subject, 'Your Starter Opening Plan: Boutique');
  // Build 203: the 7-page Starter Opening Plan rides along as a PDF, built on the server from the same picks.
  assert.equal(s.sent[0].attachments.length, 1);
  assert.equal(s.sent[0].attachments[0].filename, 'Starter-Opening-Plan.pdf');
  const pdf = Buffer.from(s.sent[0].attachments[0].content, 'base64').toString('latin1');
  assert.match(pdf, /^%PDF-1\.4/); assert.match(pdf, /%%EOF\n$/);
  assert.equal((pdf.match(/\/Type \/Page /g) || []).length, 7);
  assert.match(pdf, /\/XObject << \/Logo \d+ 0 R >>/, 'the official logo is on the pages');
  assert.ok(pdf.includes('/URI (' + origin + '/start?src=starter-pdf)'), 'the CTA links back to /start on the same host');
  assert.match(s.sent[0].html, /ATTACHED: YOUR 7-PAGE STARTER OPENING PLAN/);
  assert.match(s.sent[0].html, /\/start\?src=mini-plan-email/);
  assert.match(s.sent[0].html, /\/unsubscribe#t=[a-f0-9]{64}/);
  assert.doesNotMatch(s.sent[0].text, /—/);
  assert.match(s.sent[0].html, /Because you opened &quot;Sign your lease with confidence&quot;/);
  assert.match(s.sent[0].html, /In the app:/);
  assert.match(s.sent[0].text, /Because you picked the Hydro Facial/);

  const again = await s.api('mini-plan', ask({ email: 'maya@example.test' }));
  assert.equal((await again.json()).again, true, 'a second tap within 10 minutes sends nothing new');
  assert.equal(s.sent.length, 1);

  const quiet = setup(t);
  await quiet.api('mini-plan', ask());
  assert.equal(quiet.db.prepare('SELECT tips_consent, consent_at FROM mini_plan_leads').get().tips_consent, 0, 'tips stay off unless ticked');
  assert.match(quiet.sent[0].html, /won’t send you anything else/);
});

test('bad requests are refused before anything is stored', async t => {
  const s = setup(t);
  assert.equal((await s.api('mini-plan', ask({ email: 'not-an-email' }))).status, 400);
  assert.equal((await s.api('mini-plan', ask({ scenario: 'mansion' }))).status, 400);
  assert.equal((await s.api('mini-plan', ask({ token: 'bad' }))).status, 403);
  assert.equal((await s.api('mini-plan', ask(), { Origin: 'https://elsewhere.test' })).status, 403);
  const wrongAction = setup(t, 'save_plan');
  assert.equal((await wrongAction.api('mini-plan', ask())).status, 403, 'a token made for saving a plan does not send a Mini Plan');
  assert.equal(s.db.prepare('SELECT count(*) n FROM mini_plan_leads').get().n, 0);
  assert.equal(s.sent.length, 0);
});

test('unsubscribe turns off tips for that address', async t => {
  const s = setup(t);
  await s.api('mini-plan', ask({ tips: true }));
  const token = s.sent[0].html.match(/unsubscribe#t=([a-f0-9]{64})/)[1];
  assert.equal((await s.api('mini-plan/unsubscribe', { token: 'f'.repeat(64) })).status, 404);
  assert.equal((await s.api('mini-plan/unsubscribe', { token })).status, 200);
  const row = s.db.prepare('SELECT tips_consent, unsubscribed_at FROM mini_plan_leads').get();
  assert.equal(row.tips_consent, 0); assert.ok(row.unsubscribed_at);
  assert.equal(s.sent.length, 1, 'stopping sends nothing');
});

test('the Starter Opening Plan PDF: 7 pages from her picks, checked prices and sources only', async () => {
  await import('../public/starter-plan.js');
  const K = globalThis.MMGuideKnowledge, S = globalThis.MMStarterPlan;
  const low = cat => K.catalog.records.filter(r => r.category === cat && typeof r.upfront === 'number' && /cash price|listed/i.test(r.basis) && !/lease|training|per user|month/i.test(r.basis)).reduce((a, r) => Math.min(a, r.upfront), Infinity);
  for (const id of ['solo', 'boutique', 'advanced']) for (const w of [[], ['landlord', 'safety'], ['cost', 'order']]) for (const t of ['', 'hydro']) {
    const m = S.model(id, undefined, { worries: w, treatment: t }, { today: '2026-12-10', startUrl: 'https://test.medspamilestone.com/start?src=starter-pdf' });
    assert.doesNotMatch(JSON.stringify(m), /\u2014|—/, 'no em dashes');
    assert.equal(m.cover.bills, miniPlanFor(id, undefined).bills, 'same bills as the Mini Plan');
    assert.equal(m.budget.items.find(i => i.label === 'Treatment bed').price, low('Treatment furniture'), 'the lowest checked price');
    assert.equal(m.budget.total, m.budget.items.filter(i => i.counted).reduce((a, i) => a + i.price, 0));
    assert.equal(m.road.areas.length, 7); assert.equal(m.road.areas.filter(a => a.start).length, 1);
    assert.ok(m.safety.items.length >= 4 && m.safety.items.every(s => /^https:/.test(s.url) && s.source), 'every safety step has its source');
    const pdf = globalThis.MMPdf.buildStarter(m);
    assert.equal((pdf.match(/\/Type \/Page /g) || []).length, 7, id + ' is 7 pages');
    assert.ok(/^[\x00-\xff]*$/.test(pdf), 'one byte per character');
  }
  const b = S.model('boutique', [2, 2, 1], { worries: ['landlord', 'safety'], treatment: 'hydro' }, { today: '2026-12-10' });
  assert.equal(b.numbers.top, 'Hydro Facial'); assert.equal(b.numbers.lever, Math.round(140 * 52 / 12));
  assert.equal(b.road.areas.find(a => a.start).id, 'suppliers', 'start here follows her latest question');
  assert.equal(b.tour.rentShare, Math.round(1800 / 2482 * 100));
  const adv = S.model('advanced', undefined, {}, { today: '2026-12-10' });
  assert.equal(adv.budget.items.find(i => i.label === 'Hydro facial machine').counted, false, 'a machine already paid monthly is not counted twice');
  assert.equal(starterPdfFor('mansion', []), '', 'no PDF for an unknown practice');
  // The app's own PDFs carry no images: the logo is opt-in for this one document.
  assert.doesNotMatch(globalThis.MMPdf.buildGuide({ title: 't', pages: [{ title: 'x', blocks: [] }] }), /XObject/);
});
