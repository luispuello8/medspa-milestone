// Build 270: the real $89 checkout. The app's own settings must sell for real; the test site's must never.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import worker from '../server/plan-worker.mjs';
import { backend, origin } from './fixtures/practice-backend.mjs';

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const config = rel => JSON.parse(read(rel).split('\n').filter(l => !l.trim().startsWith('//')).join('\n'));
const app = config('wrangler.app.jsonc').vars, staging = config('wrangler.plan-staging.jsonc').vars;
const SECRET = 'whsec_fixture270';
const buyVars = v => Object.fromEntries(['STRIPE_BUY_LINK_ID', 'BUY_AMOUNT_CENTS', 'BUY_ACCESS_DAYS', 'BUY_LIVE', 'SUPPORT_EMAIL'].filter(k => k in v).map(k => [k, v[k]]));

function setup(t, vars) {
  const b = backend(t);
  Object.assign(b.env, buyVars(vars), { STRIPE_BUY_WEBHOOK_SECRET: SECRET });
  const sent = [];
  globalThis.fetch.mock.mockImplementation(async (url, init) => {
    assert.equal(url, 'https://api.resend.com/emails');
    sent.push(JSON.parse(init.body));
    return Response.json({ id: 'local' });
  });
  const hook = event => {
    const raw = JSON.stringify(event), ts = Math.floor(Date.now() / 1000);
    const sig = createHmac('sha256', SECRET).update(ts + '.' + raw).digest('hex');
    return worker.fetch(new Request(origin + '/api/buy/webhook', { method: 'POST', headers: { 'Stripe-Signature': 't=' + ts + ',v1=' + sig, 'Content-Type': 'application/json' }, body: raw }), b.env, {});
  };
  return { ...b, sent, hook };
}
const realPaid = (id, extra = {}) => ({ type: 'checkout.session.completed', livemode: true, data: { object: {
  id, object: 'checkout.session', mode: 'payment', payment_status: 'paid', status: 'complete', amount_total: 8900, currency: 'usd', livemode: true,
  payment_link: app.STRIPE_BUY_LINK_ID, payment_intent: 'pi_fixture270', created: Math.floor(Date.now() / 1000), client_reference_id: 'start__solo_10-20-10_p',
  customer_details: { email: 'Maya@Example.test' }, ...extra } } });

test('the app sells for real: its own payment link, $89, 12 months, real payments on', () => {
  assert.match(app.STRIPE_BUY_LINK_ID, /^plink_[A-Za-z0-9]+$/);
  assert.notEqual(app.STRIPE_BUY_LINK_ID, staging.STRIPE_BUY_LINK_ID, 'the app never uses the test link');
  assert.equal(app.BUY_AMOUNT_CENTS, '8900');
  assert.equal(app.BUY_ACCESS_DAYS, '365');
  assert.equal(app.BUY_LIVE, 'on');
  assert.equal(app.SUPPORT_EMAIL, staging.SUPPORT_EMAIL);
  assert.equal(app.TURNSTILE_SITE_KEY, staging.TURNSTILE_SITE_KEY, 'one person-check widget covers both addresses');
  assert.ok(app.TURNSTILE_SITE_KEY.length > 10);
  assert.equal(app.PLAN_ORIGIN, 'https://app.medspamilestone.com');
});

test('the test site never takes a real payment', () => {
  assert.equal(staging.BUY_LIVE, undefined);
});

test('with the app settings, a real paid checkout is recorded once and one welcome email goes out', async t => {
  const s = setup(t, app);
  assert.equal((await s.hook(realPaid('cs_live_abc12345'))).status, 200);
  assert.equal(await (await s.hook(realPaid('cs_live_abc12345'))).text(), 'Already handled');
  const row = s.db.prepare('SELECT * FROM purchases').get();
  assert.equal(row.livemode, 1);
  assert.equal(row.amount_cents, 8900);
  assert.equal(row.email, 'maya@example.test');
  assert.equal(row.access_until - row.paid_at, 365 * 86400000);
  assert.equal(s.sent.length, 1);
  assert.match(s.sent[0].html, /\/welcome#link=[a-f0-9]{64}/);
  assert.equal(s.sent[0].reply_to, app.SUPPORT_EMAIL);
});

test('with the app settings, a real payment of another amount or from another link opens nothing', async t => {
  const s = setup(t, app);
  await s.hook(realPaid('cs_live_other001', { amount_total: 7900 }));
  await s.hook(realPaid('cs_live_other002', { payment_link: staging.STRIPE_BUY_LINK_ID }));
  await s.hook(realPaid('cs_live_other003', { payment_status: 'unpaid' }));
  assert.equal(s.db.prepare('SELECT count(*) n FROM purchases').get().n, 0);
  assert.equal(s.sent.length, 0);
});

test('with the test site settings, the same real payment is refused', async t => {
  const s = setup(t, { ...staging, STRIPE_BUY_LINK_ID: app.STRIPE_BUY_LINK_ID });
  assert.equal((await s.hook(realPaid('cs_live_abc12345'))).status, 400);
  assert.equal(s.db.prepare('SELECT count(*) n FROM purchases').get().n, 0);
});

test('the landing page opens the real checkout on the app and the website, and the test checkout on the test site', () => {
  const html = read('public/buy-links.js'); // Build 275: the one list of selling hosts, read by /start and /pricing
  const live = html.match(/var LIVE_BUY = "(https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+)";/);
  assert.ok(live, 'the real link is named once');
  assert.doesNotMatch(live[1], /test_/);
  const map = html.match(/var STRIPE_LINKS = \{([^}]+)\};/)[1];
  assert.match(map, /"test\.medspamilestone\.com": "https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+"/);
  assert.ok(map.includes('"app.medspamilestone.com": LIVE_BUY'));
  // Build 296: the website sells through the same link. Publish it only after one real purchase has worked on the app.
  for (const host of ['medspamilestone.com', 'www.medspamilestone.com']) assert.ok(map.includes('"' + host + '": LIVE_BUY'), host);
});

test('the welcome page says access ended for a refunded purchase, never "You are in"', () => {
  const page = read('public/welcome.html');
  assert.match(page, /mine\.data\.state === "paid" \? paid\(mine\.data\) : refused\(\{ended: true\}\)/);
  assert.match(page, /This purchase was refunded\./);
});
