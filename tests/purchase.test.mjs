import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import worker from '../server/plan-worker.mjs';
import { parseRef } from '../server/purchase.mjs';
import { backend, guest, origin } from './fixtures/practice-backend.mjs';

const SECRET = 'whsec_fixture123', LINK = 'plink_fixture123';

function setup(t) {
  const b = backend(t);
  Object.assign(b.env, { STRIPE_BUY_WEBHOOK_SECRET: SECRET, STRIPE_BUY_LINK_ID: LINK, BUY_AMOUNT_CENTS: '8900', BUY_ACCESS_DAYS: '365', SUPPORT_EMAIL: 'support@example.test' });
  const sent = [];
  globalThis.fetch.mock.mockImplementation(async (url, init) => {
    assert.equal(url, 'https://api.resend.com/emails');
    sent.push(JSON.parse(init.body));
    return Response.json({ id: 'local' });
  });
  const hook = (event, secret = SECRET) => {
    const raw = JSON.stringify(event), ts = Math.floor(Date.now() / 1000);
    const sig = createHmac('sha256', secret).update(ts + '.' + raw).digest('hex');
    return worker.fetch(new Request(origin + '/api/buy/webhook', { method: 'POST', headers: { 'Stripe-Signature': 't=' + ts + ',v1=' + sig, 'Content-Type': 'application/json' }, body: raw }), b.env, {});
  };
  const api = (path, method = 'GET', body, cookie) => worker.fetch(new Request(origin + '/api/' + path, { method, headers: { Origin: origin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: body && JSON.stringify(body) }), b.env, {});
  return { ...b, sent, hook, api };
}
const paid = (id = 'cs_test_abc12345', extra = {}) => ({ type: 'checkout.session.completed', livemode: false, data: { object: {
  id, object: 'checkout.session', mode: 'payment', payment_status: 'paid', status: 'complete', amount_total: 8900, currency: 'usd', livemode: false,
  payment_link: LINK, payment_intent: 'pi_fixture1', created: Math.floor(Date.now() / 1000), client_reference_id: 'reel01__solo_10-20-10_p',
  customer_details: { email: 'Maya@Example.test' }, ...extra } } });
const cookieOf = r => r.headers.get('Set-Cookie').split(';')[0];

test('a client reference carries only known values', () => {
  assert.deepEqual(parseRef('reel01__solo_10-20-10_p'), { src: 'reel01', scenario: 'solo', visits: '10-20-10', device: 'phone' });
  assert.deepEqual(parseRef('start__boss_1-2_x'), { src: 'start', scenario: '', visits: '1-2', device: '' });
  assert.deepEqual(parseRef('<script>'), { src: '', scenario: '', visits: '', device: '' });
});

test('a signed payment records one purchase and sends one welcome email', async t => {
  const s = setup(t);
  assert.equal((await s.hook(paid(), 'whsec_wrong')).status, 400, 'bad signature');
  assert.equal((await s.hook(paid())).status, 200);
  assert.equal(await (await s.hook(paid())).text(), 'Already handled');
  const row = s.db.prepare('SELECT * FROM purchases').get();
  assert.equal(row.email, 'maya@example.test');
  assert.equal(row.src, 'reel01'); assert.equal(row.scenario, 'solo'); assert.equal(row.device, 'phone');
  assert.equal(row.access_until - row.paid_at, 365 * 86400000);
  assert.equal(s.sent.length, 1);
  assert.match(s.sent[0].html, /\/welcome#link=[a-f0-9]{64}/);
  assert.equal(s.sent[0].reply_to, 'support@example.test');
  assert.doesNotMatch(s.sent[0].text, /—/, 'no em dashes in customer copy');
});

test('other links, other amounts and live payments are not recorded', async t => {
  const s = setup(t);
  await s.hook(paid('cs_test_other001', { payment_link: 'plink_someoneelse' }));
  await s.hook(paid('cs_test_other002', { amount_total: 100 }));
  const live = paid('cs_live_other003', { livemode: true }); live.livemode = true;
  assert.equal((await s.hook(live)).status, 400);
  assert.equal(s.db.prepare('SELECT count(*) n FROM purchases').get().n, 0);
});

test('the welcome page claims once, then the buyer saves her plan with paid access', async t => {
  const s = setup(t);
  assert.equal((await s.api('buy/claim', 'POST', { session_id: 'cs_test_abc12345' })).status, 202, 'pending before the webhook');
  await s.hook(paid());
  const claimed = await s.api('buy/claim', 'POST', { session_id: 'cs_test_abc12345' });
  assert.equal(claimed.status, 200);
  const buyer = cookieOf(claimed), me = await claimed.json();
  assert.equal(me.state, 'paid'); assert.equal(me.hasPlan, false); assert.equal(me.scenario, 'solo');
  assert.equal((await s.api('buy/claim', 'POST', { session_id: 'cs_test_abc12345' })).status, 403, 'a second browser needs the email link');
  assert.equal((await s.api('buy/claim', 'POST', { session_id: 'cs_test_abc12345' }, buyer)).status, 200, 'a refresh keeps working');

  const attached = await s.api('buy/attach', 'POST', { snapshot: guest() }, buyer);
  assert.equal(attached.status, 201, await attached.clone().text());
  const plan = cookieOf(attached);
  const current = await (await s.api('plan/current', 'GET', undefined, plan)).json();
  assert.equal(current.access, 'paid-test');
  assert.equal(s.db.prepare('SELECT email FROM users').get().email, 'maya@example.test');
  const again = await s.api('buy/attach', 'POST', { snapshot: guest() }, buyer);
  assert.equal((await again.json()).existing, true, 'one plan per purchase; a second tap signs in');
  assert.equal(s.db.prepare('SELECT count(*) n FROM practice_plans').get().n, 1);
});

test('the email link signs her in on another device', async t => {
  const s = setup(t);
  await s.hook(paid());
  const link = s.sent[0].html.match(/#link=([a-f0-9]{64})/)[1];
  const r = await s.api('buy/claim', 'POST', { link });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).email, 'maya@example.test');
  assert.equal((await s.api('buy/claim', 'POST', { link: 'f'.repeat(64) })).status, 403);
});

test('a refund ends access', async t => {
  const s = setup(t);
  await s.hook(paid());
  const buyer = cookieOf(await s.api('buy/claim', 'POST', { session_id: 'cs_test_abc12345' }));
  const plan = cookieOf(await s.api('buy/attach', 'POST', { snapshot: guest() }, buyer));
  await s.hook({ type: 'charge.refunded', livemode: false, data: { object: { object: 'charge', payment_intent: 'pi_fixture1', amount_refunded: 8900 } } });
  assert.equal(s.db.prepare('SELECT state FROM purchases').get().state, 'refunded');
  assert.equal((await s.api('plan/current', 'GET', undefined, plan)).status, 401, 'signed out');
  assert.equal((await s.api('buy/attach', 'POST', { snapshot: guest() }, buyer)).status, 403);
});

test('public sale signal returns one boolean for paid live orders in the last seven complete UTC days', async t => {
  const { api, db, env, hook } = setup(t);
  const day = 86400000, end = Math.floor(Date.now() / day) * day;
  async function verify(recent) {
    const r = await api('buy/recent');
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await r.json(), { recent });
  }
  await verify(false);
  const time = (end - day) / 1000;
  await hook(paid('cs_test_abc', { created: time }));
  env.BUY_LIVE = 'on';
  await verify(false);
  const sale = paid('cs_live_abc', { created: time, livemode: true, payment_intent: 'pi_live2' });
  sale.livemode = true;
  await hook(sale);
  await verify(true);
  env.BUY_LIVE = 'off';
  await verify(false);
  env.BUY_LIVE = 'on';
  const set = db.prepare("UPDATE purchases SET state=?,paid_at=? WHERE session_id='cs_live_abc'");
  for (const state of ['refunded', 'disputed']) { set.run(state, end - day); await verify(false); }
  for (const ts of [end, end + day, end - 7 * day - 1]) { set.run('paid', ts); await verify(false); }
  set.run('paid', end - 7 * day);
  await verify(true);
  assert.equal((await api('buy/recent', 'POST', {})).status, 404);
});
