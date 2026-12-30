import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../server/plan-worker.mjs';
import { GUIDES } from '../server/guides-data.mjs';
import { isLive } from '../server/guides-core.mjs';
import { backend, origin } from './fixtures/practice-backend.mjs';

/* Build 353. (1) Luis's new booking link, a 15-minute call, everywhere the page books a call.
   (2) The question box has its own gate: a site can open questions while plans, the Mini Plan and purchases stay closed. */
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const GUIDE = GUIDES.articles.filter(a => isLive(a, Date.now()))[0];
const call = (env, path, init) => worker.fetch(new Request(origin + path, init), env, {});
const post = (env, path, body) => call(env, path, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.3.5.3' }, body: JSON.stringify(body) });

test('the booking page uses the new 15-minute link everywhere', () => {
  const html = read('public/luis.html');
  assert.equal(html.split('https://calendly.com/medspamilestone/15min').length - 1, 9);
  assert.doesNotMatch(html, /medspamilestone-info|\/30min/);
  assert.match(html, /data-calendly-url="https:\/\/calendly\.com\/medspamilestone\/15min"/);
  assert.match(html, /Book my free 15-minute call/);
});

test('questions can open on a site whose plans and payments stay closed', async t => {
  const b = backend(t);
  delete b.env.TURNSTILE_SITE_KEY;
  b.env.ASK_SITE_KEY = 'ask-site-key';
  const page = await (await call(b.env, '/guides/' + GUIDE.slug)).text();
  assert.match(page, /id="ask"/);
  assert.match(page, /ask-site-key/);
  assert.equal((await post(b.env, '/api/guide-questions/confirm', { token: 'a'.repeat(64) })).status, 404, 'questions are open: an unknown link is simply not found');
  assert.equal((await post(b.env, '/api/mini-plan/unsubscribe', { token: 'b'.repeat(64) })).status, 404, 'she can still unsubscribe');
  assert.equal((await post(b.env, '/api/mini-plan', {})).status, 503);
  assert.equal((await post(b.env, '/api/buy/checkout', {})).status, 503);
  const status = await (await call(b.env, '/api/plan/status')).json();
  assert.deepEqual(status, { available: false, siteKey: null });
});

test('with no key at all the box stays hidden and the questions stay closed', async t => {
  const b = backend(t);
  delete b.env.TURNSTILE_SITE_KEY;
  const page = await call(b.env, '/guides/' + GUIDE.slug);
  assert.equal(page.status, 200);
  assert.doesNotMatch(await page.text(), /id="ask"|guides-ask\.js/);
  assert.equal((await post(b.env, '/api/guide-questions/confirm', { token: 'a'.repeat(64) })).status, 503);
  assert.equal((await post(b.env, '/api/mini-plan/unsubscribe', { token: 'b'.repeat(64) })).status, 503);
  assert.equal((await call(b.env, '/guides/question')).status, 404);
});

test('where everything is set up, nothing changes', async t => {
  const b = backend(t);
  const page = await (await call(b.env, '/guides/' + GUIDE.slug)).text();
  assert.match(page, /id="ask"/);
  assert.equal((await call(b.env, '/guides/question')).status, 200);
  const status = await (await call(b.env, '/api/plan/status')).json();
  assert.equal(status.available, true);
});
