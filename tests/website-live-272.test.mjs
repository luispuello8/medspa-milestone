// Build 272: the landing page is the website. What medspamilestone.com does with each address.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../server/plan-worker.mjs';

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const web = JSON.parse(read('wrangler.jsonc').split('\n').filter(l => !l.trim().startsWith('//')).join('\n'));
const assets = { fetch: async req => new Response('<html>file ' + new URL(req.url).pathname + '</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) };
const env = { ...web.vars, ASSETS: assets };
const get = (path, host = 'medspamilestone.com') => worker.fetch(new Request('https://' + host + path), env, {});
const where = async r => [r.status, r.headers.get('Location')];

test('the home address opens the landing page and keeps where she came from', async () => {
  assert.equal(web.vars.APP_HOME, '/start');
  for (const p of ['/', '/index.html']) assert.ok(web.assets.run_worker_first.includes(p), p + ' reaches the worker');
  assert.deepEqual(await where(await get('/')), [302, '/start']);
  assert.deepEqual(await where(await get('/?src=reel01')), [302, '/start?src=reel01']);
  assert.deepEqual(await where(await get('/index.html', 'www.medspamilestone.com')), [302, '/start']);
});

test('the website still sends her own app to the app address', async () => {
  assert.deepEqual(await where(await get('/assessment?src=start')), [302, 'https://app.medspamilestone.com/assessment?src=start']);
  assert.deepEqual(await where(await get('/companion')), [302, 'https://app.medspamilestone.com/companion']);
  assert.deepEqual(await where(await get('/companion?demo=1')), [302, 'https://app.medspamilestone.com/companion?demo=1'], 'only the made-up example is shown on the page');
});

test('the example app inside the landing page is served by the website itself', async () => {
  const r = await get('/companion?sample=1&demo=1&fresh=1&bar=0');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /file \/companion/);
});

test('the website keeps no purchases or plans itself: its buttons open Stripe, and the app records the sale', () => {
  for (const k of ['STRIPE_BUY_LINK_ID', 'BUY_LIVE', 'BUY_AMOUNT_CENTS']) assert.equal(web.vars[k], undefined, k);
  assert.equal(web.vars.TURNSTILE_SITE_KEY, '');
  const map = read('public/buy-links.js').match(/var STRIPE_LINKS = \{([^}]+)\};/)[1];
  for (const host of ['medspamilestone.com', 'www.medspamilestone.com']) assert.ok(map.includes('"' + host + '": LIVE_BUY'), host);
});

test('the sitemap names the landing page, and the library appears only once a guide is live', async () => {
  const xml = await (await get('/sitemap.xml')).text();
  assert.match(xml, /<loc>https:\/\/medspamilestone\.com\/start<\/loc>/);
  assert.doesNotMatch(xml, /<loc>https:\/\/medspamilestone\.com\/<\/loc>/);
  const { GUIDES } = await import('../server/guides-data.mjs');
  const { isLive } = await import('../server/guides-core.mjs');
  const live = GUIDES.articles.filter(a => isLive(a));
  // Build 276: the library always answers. Before a guide is live it says so and is left out of the sitemap.
  assert.equal((await get('/guides')).status, 200);
  if (!live.length) assert.doesNotMatch(xml, /<loc>https:\/\/medspamilestone\.com\/guides<\/loc>/);
  const asked = await (await get('/guides?preview=1')).text();
  for (const a of GUIDES.articles.filter(a => !isLive(a))) assert.ok(!asked.includes(a.slug), 'drafts never show on the website: ' + a.slug);
});
