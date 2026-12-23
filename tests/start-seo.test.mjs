// The /start landing page is the one page we want in Google (docs: Lu's SEO standard, December 9, 2026).
// Its tags must match the visible page, the website must allow it, and test and the app must stay out of search.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { keepOutOfSearch } from '../server/plan-worker.mjs';
import { sitemap } from '../server/guides-page.mjs';

const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const html = read('start.html');
const tag = re => (html.match(re) || [])[1];

test('the start page is indexable at its own address', () => {
  assert.equal(tag(/<link rel="canonical" href="([^"]+)"/), 'https://medspamilestone.com/start');
  assert.match(tag(/<meta name="robots" content="([^"]+)"/), /^index, follow/);
  assert.doesNotMatch(html, /noindex/);
  assert.doesNotMatch(html, /name="keywords"/);
  assert.doesNotMatch(html, /cdn\.tailwindcss\.com/, 'Tailwind is compiled into the page, not loaded from the CDN');
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /<header[^>]*>[\s\S]*?<img src="\/images\/medspa-milestone-logo(-clear)?\.png"[\s\S]*?<\/header>/, 'the header shows the official logo');
  const title = tag(/<title>([^<]+)<\/title>/), desc = tag(/<meta name="description" content="([^"]+)"/);
  assert.ok(title.length <= 65 && desc.length <= 160, title.length + ' / ' + desc.length);
});

test('the social preview and structured data match the page', () => {
  const og = tag(/<meta property="og:image" content="([^"]+)"/);
  assert.equal(og, 'https://medspamilestone.com/images/social/start-1200x630.png');
  assert.ok(fs.existsSync(new URL('../public/images/social/start-1200x630.png', import.meta.url)));
  assert.equal(tag(/<meta property="og:url" content="([^"]+)"/), 'https://medspamilestone.com/start');
  const ld = JSON.parse(tag(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/));
  const offer = ld['@graph'].find(n => n['@type'] === 'Product').offers;
  assert.equal(offer.price, '89.00');
  assert.equal(offer.priceCurrency, 'USD');
  assert.doesNotMatch(JSON.stringify(ld), /aggregateRating|review/i, 'no invented ratings or reviews');
  assert.match(html, /\$89/);
});

test('buy buttons open the free start except where we sell: the test site with the Stripe test link, the app and the website with the real one', () => {
  const buys = html.match(/<a [^>]*data-buy[^>]*>/g);
  assert.ok(buys.length >= 5);
  for (const a of buys) assert.match(a, /href="\/assessment\?src=start"/);
  // Build 197: the test site sells with a Stripe TEST link. Build 270: the founder approved the real $89 checkout, so the app and the website carry the live link.
  // Build 275: the list of selling hosts moved to /buy-links.js, shared with /pricing. The page itself names no checkout link.
  const links = read('buy-links.js');
  assert.match(links, /var STRIPE_LINKS = \{ "test\.medspamilestone\.com": "https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+", "app\.medspamilestone\.com": LIVE_BUY, "medspamilestone\.com": LIVE_BUY, "www\.medspamilestone\.com": LIVE_BUY \};/);
  assert.equal((links.match(/https:\/\/buy\.stripe\.com\/(?!test_)/g) || []).length, 1, 'the live Stripe link is written once');
  assert.doesNotMatch(html, /buy\.stripe\.com/, 'the landing page reads the links from the shared file');
  assert.match(html, /<script src="\/buy-links\.js\?v=\d+"><\/script>/);
  assert.doesNotMatch(html, /—/, 'no em dash');
  assert.doesNotMatch(html, /openCheckoutModal|Apple Pay ready|PREVIEW STUDIO/i, 'no mock checkout left from the design file');
});

test('robots.txt allows the site and names the sitemap; the sitemap lists /start', () => {
  const robots = read('robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.doesNotMatch(robots, /^Disallow: \/$/m);
  assert.match(robots, /^Sitemap: https:\/\/medspamilestone\.com\/sitemap\.xml$/m);
  // Build 207: the Worker writes /sitemap.xml (server/guides-page.mjs); with no live guide it lists / and /start.
  const map = sitemap([], { media: {} });
  assert.match(map, /<loc>https:\/\/medspamilestone\.com\/start<\/loc>/);
  assert.doesNotMatch(map, /\/guides/);
});

test('test and the app send noindex; the website does not', () => {
  const res = () => new Response('ok', { status: 200, headers: { 'content-type': 'text/html' } });
  assert.equal(keepOutOfSearch(res(), { PLAN_ORIGIN: 'https://test.medspamilestone.com' }).headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(keepOutOfSearch(res(), { PLAN_ORIGIN: 'https://app.medspamilestone.com' }).headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(keepOutOfSearch(res(), { PLAN_ORIGIN: 'https://medspamilestone.com' }).headers.get('x-robots-tag'), null);
  const headers = read('_headers');
  assert.match(headers, /^https:\/\/test\.medspamilestone\.com\/\*\n {2}X-Robots-Tag: noindex, nofollow$/m);
  assert.doesNotMatch(headers, /^(https:\/\/(www\.)?medspamilestone\.com)?\/\*\n {2}X-Robots-Tag/m);
});
