// Build 340 (Luis: "Luis is the home page, blogs, app, pricing page" and "blogs go up"): one top bar for the whole site.
// The logo goes home, to Luis's page. Blog, App and Pricing sit at the top of all four pages, in that order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handleGuides } from '../server/guides.mjs';
import { GUIDES } from '../server/guides-data.mjs';
import { isLive } from '../server/guides-core.mjs';

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const home = read('public/luis.html'), css = read('public/luis-files/home.css'), start = read('public/start.html'), pricing = read('public/pricing.html');
const WEBSITE = { PLAN_ORIGIN: 'https://medspamilestone.com', ASSETS: { fetch: async () => new Response('missing', { status: 404 }) } };
const page = async path => (await handleGuides(new Request('https://medspamilestone.com' + path), WEBSITE, new URL('https://medspamilestone.com' + path), GUIDES)).text();
const cut = (html, from) => html.slice(html.indexOf(from), html.indexOf('</header>', html.indexOf(from)));
const links = bar => [...bar.slice(bar.indexOf('<nav'), bar.indexOf('</nav>')).matchAll(/<a href="([^"?#]*)[^"]*"[^>]*>([^<]*)<\/a>/g)].map(m => [m[2], m[1]]);
const SAME = [['Blog', '/guides'], ['App', '/start'], ['Pricing', '/pricing']];

test('the homepage top bar has Blog, App and Pricing, after the name and before the handwriting', () => {
  const bar = cut(home, '<header class="bar wrap">');
  assert.deepEqual(links(bar), SAME);
  assert.match(bar, />Medspa Milestone<\/div>\s*<nav class="site" aria-label="Site"><a href="\/guides" data-track="home-blog-top">Blog<\/a><a href="\/start" data-track="home-app-top">App<\/a><a href="\/pricing" data-track="home-pricing-top">Pricing<\/a><\/nav>\s*<span class="series">Before You’re Ready<\/span>/);
});

test('on a phone the three links stay on one line and take the place of the handwriting', () => {
  const at = css.indexOf('/* Build 340');
  assert.ok(at > 0 && at > css.lastIndexOf('#inside .paperPile'), 'the rules come last, so they win');
  const mine = css.slice(at);
  assert.match(mine, /@media\(max-width:760px\)\{\.bar\{justify-content:space-between\}\.bar \.series\{display:none\}\.bar nav\.site\{margin-right:0;gap:16px;font-size:\.86rem\}\}/);
  assert.match(mine, /\.bar nav\.site a,\.bar nav\.site a:last-child\{display:inline-block;font-weight:400;color:var\(--ink\)\}/, 'all three links weigh the same');
  assert.ok(!/display:none/.test(mine.replace('.bar .series{display:none}', '')), 'no link is hidden at any width');
});

test('the app page, the pricing page and the blog show the same three links in the same order', async () => {
  assert.deepEqual(links(cut(start, '<header class="fs-head')), SAME);
  assert.deepEqual(links(cut(pricing, '<header class="top">')), SAME);
  for (const path of ['/guides', '/guides/' + GUIDES.articles.find(a => isLive(a)).slug]) assert.deepEqual(links(cut(await page(path), '<header class="g-top">')), SAME, path);
});

test('each page marks itself, and only itself', async () => {
  const marked = bar => [...bar.slice(bar.indexOf('<nav'), bar.indexOf('</nav>')).matchAll(/<a [^>]*aria-current="page"[^>]*>([^<]*)<\/a>/g)].map(m => m[1]);
  assert.deepEqual(marked(cut(start, '<header class="fs-head')), ['App']);
  assert.deepEqual(marked(cut(pricing, '<header class="top">')), ['Pricing']);
  assert.deepEqual(marked(cut(await page('/guides'), '<header class="g-top">')), ['Blog']);
  assert.deepEqual(marked(cut(home, '<header class="bar wrap">')), []);
  assert.match(start, /\.top-nav a\[aria-current\]\{color:#541E32;box-shadow:0 2px 0 #C6A16B\}/);
});

test('the logo goes home, to Luis’s page, from the app page, the pricing page and the blog', async () => {
  assert.match(cut(start, '<header class="fs-head'), /<a href="\/luis" class="top-home" aria-label="Medspa Milestone home" data-track="nav-home"><img [^>]*class="top-logo"[^>]*\/><\/a>/);
  assert.match(start, /\.top-home\{display:block;flex:none\}/);
  assert.match(cut(pricing, '<header class="top">'), /<a href="\/luis" aria-label="Medspa Milestone home" data-track="pricing-nav-home"><img /);
  for (const path of ['/guides', '/guides/' + GUIDES.articles.find(a => isLive(a)).slug]) assert.match(cut(await page(path), '<header class="g-top">'), /<a class="g-logo" href="\/luis" aria-label="Medspa Milestone home"><img /, path);
  assert.match(await page('/guides/' + GUIDES.articles.find(a => isLive(a)).slug), /<nav class="g-crumbs" aria-label="Breadcrumb"><ol><li><a href="\/guides">Decision Library<\/a>/, 'a post still has its way back to the library');
});

test('the footers say Blog too, so one link has one name on a page', async () => {
  for (const [name, html] of [['home', home], ['app', start], ['pricing', pricing], ['blog', await page('/guides')]]) {
    const foot = html.slice(html.lastIndexOf('<footer'));
    assert.match(foot, /<a href="\/guides"[^>]*>Blog<\/a>/, name);
    assert.ok(!/>Guides<\/a>/.test(html), name + ': no link still says Guides');
  }
});

test('the blog links to the app keep their tracking, and there is one filled button (Build 346: the free call)', async () => {
  const bar = cut(await page('/guides'), '<header class="g-top">');
  assert.match(bar, /<a href="\/start\?src=guide-library&amp;at=nav" data-guide-cta="nav">App<\/a>/);
  assert.equal((bar.match(/class="g-buy"/g) || []).length, 1);
  assert.match(bar, /class="g-buy" href="\/luis\?src=guide-library&amp;at=header#book"/);
  assert.match(cut(pricing, '<header class="top">'), /<a href="\/start" data-track="pricing-nav-how">App<\/a>/);
});
