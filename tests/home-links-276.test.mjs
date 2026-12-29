// Build 276 (Lu: "home page needs to have blog and pricing"): Guides and Pricing in the landing page's top bar,
// and a library that answers even before its first guide is live.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handleGuides } from '../server/guides.mjs';
import { GUIDES } from '../server/guides-data.mjs';

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const start = read('public/start.html'), pricing = read('public/pricing.html');
const WEBSITE = { PLAN_ORIGIN: 'https://medspamilestone.com', ASSETS: { fetch: async () => new Response('missing', { status: 404 }) } };
const none = { ...GUIDES, articles: [] };
const get = (path, data = none) => handleGuides(new Request('https://medspamilestone.com' + path), WEBSITE, new URL('https://medspamilestone.com' + path), data);

test('the landing page top bar has Blog, App and Pricing between the logo and the button (Build 340)', () => {
  const bar = start.slice(start.indexOf('<header class="fs-head'), start.indexOf('</header>', start.indexOf('<header class="fs-head')));
  assert.match(bar, /class="top-logo"[^>]*\/><\/a>\s*<nav class="top-nav" aria-label="Main"><a href="\/guides" data-guides-link data-track="nav-guides">Blog<\/a><a href="\/start" aria-current="page" data-track="nav-app">App<\/a><a href="\/pricing" data-track="nav-pricing">Pricing<\/a><\/nav>\s*<a href="\/assessment\?src=start" data-buy/);
});

test('the links show from tablet size up, and a phone keeps its centered logo', () => {
  assert.match(start, /\.top-nav\{display:none\}/);
  assert.match(start, /@media \(min-width:640px\)\{\s*\.top-nav\{display:flex;/);
  assert.match(start, /\.top-nav a\{display:inline-flex;align-items:center;min-height:40px;/);
  const phone = start.slice(start.indexOf('@media (max-width:639px){\r\n      .top-bar{height:60px') >= 0 ? start.indexOf('@media (max-width:639px){\r\n      .top-bar{height:60px') : start.indexOf('@media (max-width:639px){\n      .top-bar{height:60px'));
  assert.ok(!/\.top-nav\{display:(flex|block)/.test(phone.slice(0, 1500)), 'no phone rule turns the links on');
});

test('the footer keeps both links, so a phone has them too', () => {
  assert.match(start, /<a href="\/guides" id="lib-foot" data-guides-link>Blog<\/a><a href="\/pricing">Pricing<\/a>/);
});

test('the Guides links go away only on a host without the library', () => {
  assert.match(start, /if \(!j \|\| !j\.library\) document\.querySelectorAll\("\[data-guides-link\]"\)\.forEach\(function \(a\) \{ a\.hidden = true; \}\);/);
  assert.match(start, /\.top-nav a\[hidden\]\{display:none\}/);
  assert.match(pricing, /if \(j && j\.library\) return;\s*document\.querySelectorAll\("\[data-guides-link\]"\)\.forEach\(function \(a\) \{ a\.hidden = true; \}\);/);
});

test('the library with no guide is an honest page: it says so, shows every topic as on the way, and offers the sample', async () => {
  const r = await get('/guides');
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /<h2 id="g-soon-title">The first guide is on its way\.<\/h2>/);
  assert.match(html, /<a class="g-btn" href="\/start\?src=guide-library&amp;at=soon#try" data-guide-cta="soon">Try the app<\/a>/);
  assert.equal((html.match(/class="g-door is-empty"/g) || []).length, Object.keys(GUIDES.topics).length);
  assert.ok(!html.includes('g-lead-card') && !html.includes('g-more'), 'no guide cards');
  assert.ok(!/[—–]/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'no long dashes in what she reads');
  assert.ok(start.includes('id="try"'), 'the sample it points to is on the landing page');
});

test('search engines wait for the first guide: noindex on the empty page, and no library line in the sitemap', async () => {
  assert.match(await (await get('/guides')).text(), /<meta name="robots" content="noindex, follow">/);
  const xml = await (await get('/sitemap.xml')).text();
  assert.doesNotMatch(xml, /\/guides/);
  assert.match(xml, /<loc>https:\/\/medspamilestone\.com\/pricing<\/loc>/);
});

test('the feed tells the pages this host has the library', async () => {
  assert.deepEqual(await (await get('/guides/feed.json')).json(), { library: true, guides: [] });
});

test('a guide that is not approved still never shows on the website, with or without ?preview=1', async () => {
  for (const path of ['/guides', '/guides?preview=1']) {
    const html = await (await get(path, GUIDES)).text();
    for (const a of GUIDES.articles.filter(a => a.status !== 'approved')) assert.ok(!html.includes(a.slug), path + ' does not name ' + a.slug);
  }
  for (const a of GUIDES.articles.filter(a => a.status !== 'approved')) assert.equal((await get('/guides/' + a.slug + '?preview=1', GUIDES)).status, 404);
});
