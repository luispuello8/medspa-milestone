import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../server/plan-worker.mjs';
import { miniPlanFor } from '../server/mini-plan.mjs';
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
  for (const id of ['solo', 'boutique', 'advanced']) for (const s of miniPlanFor(id).steps.concat(miniPlanFor(id).ember)) assert.doesNotMatch(s, /—/, 'no em dashes');
});

test('a Mini Plan request sends one email and keeps tips separate', async t => {
  const s = setup(t);
  const r = await s.api('mini-plan', ask({ scenario: 'boutique', visits: [2, 1, 1], tips: true }));
  assert.equal(r.status, 200, await r.clone().text());
  const row = s.db.prepare('SELECT * FROM mini_plan_leads').get();
  assert.equal(row.email, 'Maya@Example.test');
  assert.equal(row.scenario, 'boutique'); assert.equal(row.visits, '20-10-10'); assert.equal(row.device, 'phone'); assert.equal(row.src, 'reel01');
  assert.equal(row.tips_consent, 1); assert.ok(row.consent_at); assert.ok(row.sent_at);
  assert.equal(s.sent.length, 1);
  assert.equal(s.sent[0].subject, 'Your Mini Opening Plan: Boutique');
  assert.match(s.sent[0].html, /\/start\?src=mini-plan-email/);
  assert.match(s.sent[0].html, /\/unsubscribe#t=[a-f0-9]{64}/);
  assert.doesNotMatch(s.sent[0].text, /—/);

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
