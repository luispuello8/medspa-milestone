// Build 275: the pricing page, the Decision Library index in its approved design, and the one shared list of
// buy links. The pages were approved as pictures first: docs/mockups/pricing-and-library.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { parseRef } from '../server/purchase.mjs';
import { indexPage, articlePage, sitemap } from '../server/guides-page.mjs';
import { GUIDES } from '../server/guides-data.mjs';

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const there = rel => existsSync(new URL('../' + rel, import.meta.url));
const pricing = read('public/pricing.html'), start = read('public/start.html');

/* Run /buy-links.js as a page on one host would, with made-up buy buttons. */
function buyOn(host, { search = '', width = 1280 } = {}) {
  const made = [];
  const button = track => { const a = { href: '/assessment?src=x', track, on: {}, getAttribute: n => (n === 'data-track' ? track : null), addEventListener: (n, f) => { a.on[n] = f; } }; made.push(a); return a; };
  const buttons = [button('buy-one'), button(null)], tracked = [];
  const window = { matchMedia: q => ({ matches: Number(q.match(/(\d+)px/)[1]) >= width }), mmTrack: (name, data) => tracked.push([name, data]) };
  const ctx = { window, location: { hostname: host, search }, document: { querySelectorAll: () => buttons }, URL, URLSearchParams, encodeURIComponent };
  vm.runInNewContext(read('public/buy-links.js'), ctx);
  return { buy: window.MMBuy, buttons, tracked };
}

test('one list of hosts sells: the test site with the test link, the app and the website with the real one', () => {
  assert.match(buyOn('test.medspamilestone.com').buy.link, /^https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+$/);
  assert.match(buyOn('app.medspamilestone.com').buy.link, /^https:\/\/buy\.stripe\.com\/(?!test_)[A-Za-z0-9]+$/);
  for (const host of ['medspamilestone.com', 'www.medspamilestone.com']) assert.equal(buyOn(host).buy.link, buyOn('app.medspamilestone.com').buy.link, host);
  assert.equal(buyOn('localhost').buy.link, '');
  for (const page of [pricing, start]) {
    assert.doesNotMatch(page, /buy\.stripe\.com/, 'no page carries its own checkout link');
    assert.match(page, /<script src="\/buy-links\.js\?v=296"><\/script>/);
  }
});

test('on a host that does not sell, every buy button opens the free start and keeps where she came from', () => {
  const { buy, buttons } = buyOn('localhost', { search: '?src=Reel_01' });
  assert.equal(buy.source('pricing'), 'reel_01');
  buy.wire(buy.source('pricing'));
  for (const a of buttons) assert.equal(a.href, '/assessment?src=reel_01');
  assert.equal(buyOn('medspamilestone.com', { search: '?src=<bad>' }).buy.source('pricing'), 'pricing', 'an odd ?src= falls back to the page name');
});

test('on a host that sells, a tap sends the source and the device, and the server reads them back', () => {
  const desk = buyOn('test.medspamilestone.com');
  desk.buy.wire(desk.buy.source('pricing'));
  assert.equal(desk.buttons[0].href, desk.buy.link);
  desk.buttons[0].on.click();
  const ref = new URL(desk.buttons[0].href).searchParams.get('client_reference_id');
  assert.equal(ref, 'pricing__na_na_d');
  assert.deepEqual(parseRef(ref), { src: 'pricing', scenario: '', visits: '', device: 'desktop' });
  assert.equal(JSON.stringify(desk.tracked), JSON.stringify([['checkout-start', { button: 'buy-one' }]]));
  const phone = buyOn('test.medspamilestone.com', { width: 375, search: '?src=ig_bio' });
  phone.buy.wire(phone.buy.source('pricing'));
  phone.buttons[1].on.click();
  assert.deepEqual(parseRef(new URL(phone.buttons[1].href).searchParams.get('client_reference_id')), { src: 'ig-bio', scenario: '', visits: '', device: 'phone' });
  // /start passes its own reference text, with what she picked in the calculator.
  const own = buyOn('app.medspamilestone.com');
  own.buy.wire('start', src => src + '__solo_10-20-10_p');
  own.buttons[0].on.click();
  assert.equal(new URL(own.buttons[0].href).searchParams.get('client_reference_id'), 'start__solo_10-20-10_p');
});

test('/start wires its buttons through the shared file and still works if that file does not load', () => {
  assert.ok(start.indexOf('<script src="/buy-links.js?v=296"></script>') < start.indexOf('function buyRef(src)'), 'the shared file loads first');
  assert.match(start, /if \(window\.MMBuy\) \{ window\.MMBuy\.wire\(src, buyRef\); return; \}/);
  assert.match(start, /document\.querySelectorAll\("\[data-buy\]"\)\.forEach\(function \(a\) \{ a\.href = "\/assessment\?src=" \+ encodeURIComponent\(src\); \}\);/);
  assert.match(start, /<a href="\/guides" id="lib-foot" data-guides-link>Guides<\/a><a href="\/pricing">Pricing<\/a>/);
});

test('the pricing page has the tags a search engine needs and one heading', () => {
  assert.match(pricing, /<title>Pricing &amp; Private Launch Support \| Medspa Milestone<\/title>/);
  assert.match(pricing, /<link rel="canonical" href="https:\/\/medspamilestone\.com\/pricing">/);
  assert.match(pricing, /<meta name="robots" content="index, follow, max-image-preview:large">/);
  assert.equal((pricing.match(/<h1[ >]/g) || []).length, 1);
  const desc = pricing.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(desc.length <= 160, 'description fits');
  const ld = JSON.parse(pricing.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  const offer = ld['@graph'].find(n => n['@type'] === 'Product').offers;
  assert.deepEqual([offer.price, offer.priceCurrency, offer.url], ['89.00', 'USD', 'https://medspamilestone.com/pricing']);
  assert.ok(!JSON.stringify(ld).match(/aggregateRating|"review"/), 'no invented ratings');
  assert.match(pricing, /<script src="\/mm-analytics\.js\?v=3" data-site="[0-9a-f-]{36}" defer><\/script>/);
});

test('the pricing page says only what the landing page and the refund policy already say', () => {
  assert.doesNotMatch(pricing, /—/, 'no em dash');
  assert.doesNotMatch(pricing, /\$ \?|Not for sale yet|mock-note|Preview only|sample time|noindex|data:image\/(png|webp|jpe?g)|data:font|<dialog/i, 'Build 293: nothing from a mockup is on the page');
  assert.doesNotMatch(pricing, /testimonial|guarantee|\d+ founders|rated/i, 'no invented proof');
  for (const line of ['The Solo Suite Launch Bundle', 'Plan · Price · Open', '9 chapters · One PDF', '15 designs · PDF or PNG', 'Get the whole bundle · $89',
    'US list prices for one person for a year, read December 13 and 14, 2026: Trello Standard, Google Workspace Business Starter, LivePlan Standard, Adobe Express Premium and Notion Plus. General tools, shown only to compare.',
    'You can keep the files you download.', 'Always confirm requirements with your state licensing board and qualified professionals.'])
    assert.ok(pricing.includes(line) && start.includes(line), line);
  // The five prices are the five on /start, and they do add up to more than $550.
  const mine = [...pricing.matchAll(/<em>\$(\d+) a year<\/em>/g)].map(m => Number(m[1]));
  const theirs = [...start.matchAll(/<dd>\$(\d+) a year<\/dd>/g)].map(m => Number(m[1]));
  assert.deepEqual(mine, [60, 84, 180, 120, 120]);
  assert.deepEqual(mine, theirs);
  assert.ok(mine.reduce((a, b) => a + b) > 550);
  // The bars are drawn to scale against the largest price.
  const bars = [...pricing.matchAll(/<i style="width:(\d+)%"><\/i>/g)].map(m => Number(m[1]));
  assert.deepEqual(bars, mine.map(p => Math.round(p / 180 * 100)));
  // Refund and access: the policy's own terms.
  const refund = read('public/refund.html');
  assert.match(refund, /full refund within <span class="accent">14 calendar days<\/span>/);
  assert.match(refund, /one-time payment of \$89, which provides 12 months of access\. Your access does not automatically renew\./);
  assert.match(pricing, /email us within 14 days of your purchase for a full refund/);
  assert.match(pricing, /12 months of app access/);
  assert.match(pricing, /Your access does not renew by itself\./);
});

test('every buy button on the pricing page is named, and opens the free start until the shared file says otherwise', () => {
  const buys = pricing.match(/<a [^>]*data-buy[^>]*>/g);
  assert.equal(buys.length, 3);
  for (const a of buys) { assert.match(a, /href="\/assessment\?src=pricing"/); assert.match(a, /data-track="buy-pricing-(essential|card|final)"/); }
  assert.match(pricing, /window\.MMBuy\.wire\(window\.MMBuy\.source\("pricing"\)\);/);
});

test('Build 293: three plans sit above the app bundle, and only the app can be bought on the page', () => {
  const plans = [...pricing.matchAll(/<article class="mm-plan[^"]*" id="(\w+)">[\s\S]*?<p class="mm-amount">(\$[\d,]+) <small>([^<]+)<\/small>[\s\S]*?<\/article>/g)].map(m => [m[1], m[2], m[3]]);
  assert.deepEqual(plans, [['essential', '$89', 'one payment'], ['sprint', '$597', 'for 30 days'], ['partner', '$2,500', 'for 90 days']]);
  const at = id => pricing.indexOf('id="' + id + '"');
  assert.ok(at('plans') > 0 && at('plans') < at('book') && at('book') < at('app-bundle'), 'plans, then the calls, then the bundle');
  // Sprint and Partner start with a free call. Nothing but the app has a buy button.
  for (const id of ['sprint', 'partner']) {
    const card = pricing.match(new RegExp('id="' + id + '">[\\s\\S]*?</article>'))[0];
    assert.doesNotMatch(card, /data-buy/);
    assert.match(card, /<a class="mm-action" href="#book"/);
  }
  // The call button asks by email until a booking page is named in the one shared file.
  assert.match(pricing, /<a class="mm-action" data-mm-book data-track="pricing-book" href="mailto:support@medspamilestone\.com\?subject=Medspa%20Milestone%20call%20request">Request a call by email /);
  assert.match(pricing, /<script src="\/launch-booking\.js\?v=293"><\/script>/);
  const booking = read('public/launch-booking.js');
  assert.match(booking, /var BOOKING_URL = "";/, 'no booking page yet');
  const link = { href: 'mailto:x', firstChild: { nodeType: 3, nodeValue: 'Request a call by email ' } };
  const run = code => vm.runInNewContext(code, { document: { querySelectorAll: () => [link] } });
  run(booking);
  assert.equal(link.href, 'mailto:x', 'blank: the button stays as written');
  run(booking.replace('var BOOKING_URL = "";', 'var BOOKING_URL = "https://book.example/luis";'));
  assert.deepEqual([link.href, link.firstChild.nodeValue, link.rel], ['https://book.example/luis', 'Book a call ', 'noopener']);
  // Every link inside the page has somewhere to land.
  for (const m of pricing.matchAll(/href="#([\w-]+)"/g)) assert.ok(pricing.includes('id="' + m[1] + '"'), m[1]);
  // The landing page: one quiet line under the first screen, never inside it.
  assert.equal((start.match(/class="mm-support"/g) || []).length, 1);
  const line = start.indexOf('class="mm-support"');
  assert.ok(line > start.indexOf('<p class="fs-honest">') && line < start.indexOf('<section class="dz"'));
  assert.match(start, /<a href="\/pricing#plans" data-track="start-support">Compare plans &amp; calls /);
  assert.doesNotMatch(start.slice(line, line + 400), /data-buy/);
});

test('the pricing page links only to pages that exist, and its pictures are real app screens with size and alt', () => {
  const routes = ['/start', '/pricing', '/guides', '/privacy', '/terms', '/refund', '/assessment'];
  const hrefs = [...pricing.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1]).filter(h => h.startsWith('/'));
  for (const h of hrefs) assert.ok(routes.includes(h.split(/[?#]/)[0]), h);
  assert.match(start, /<section id="try"/, 'the "Try the app" link has somewhere to land');
  assert.ok(hrefs.includes('/start?src=pricing#try'));
  const imgs = pricing.match(/<img [^>]+>/g);
  assert.equal(imgs.length, 6);
  for (const i of imgs) {
    assert.match(i, / width="\d+" height="\d+"/); assert.match(i, / alt="[^"]+"/);
    assert.ok(there('public' + i.match(/src="([^"?]+)/)[1]), i);
  }
  // The Guides links wait for a live guide, as on /start.
  assert.equal((pricing.match(/<a href="\/guides" data-guides-link[^>]*>Guides<\/a>/g) || []).length, 2);
  assert.ok(!/data-guides-link[^>]* hidden/.test(pricing), 'Build 276: the Guides links show; the page takes them away only where the library does not answer');
  assert.match(pricing, /fetch\("\/guides\/feed\.json"/);
});

/* ---------- the Decision Library index ---------- */
const real = GUIDES.articles.find(a => a.slug === 'esthetician-suite-rental-questions');
const copy = (n, over) => ({ ...real, slug: 'guide-' + n, headline: 'Guide number ' + n, publishAt: '2026-12-1' + n + 'T21:00:00-05:00', cardImage: null, demo: null, ...over });

test('the library draws the newest guide large, with its topic picture, its demo and a link that works in a preview', () => {
  const html = indexPage([real], GUIDES, { preview: true });
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
  assert.doesNotMatch(html, /—/, 'no em dash');
  assert.match(html, /<p class="g-lib-lead">Make the big decisions before they become expensive mistakes\.<\/p>/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  const lead = html.match(/<a class="g-lead-card"[\s\S]*?<\/a>/)[0];
  assert.match(lead, /href="\/guides\/esthetician-suite-rental-questions\?preview=1"/);
  assert.match(lead, /<img src="\/images\/items\/bed\.webp" width="512" height="512" alt="" fetchpriority="high"/, 'no card picture yet, so the topic picture');
  assert.match(lead, /<span class="g-new">Newest guide<\/span>/);
  assert.match(lead, /<h2>15 Questions to Ask Before Renting an Esthetician Suite<\/h2>/);
  assert.match(lead, /<span class="g-try">Compare two suites on your numbers<\/span>/);
  assert.doesNotMatch(html, /class="g-more"|class="g-topics"/, 'one guide: no second row, no topic chips');
  assert.doesNotMatch(html, /Sample/, 'only real guides are drawn');
  // Every topic is named; the one with a guide lists it, the others say a guide is on the way.
  assert.match(html, /<h2 id="g-doors-title">Eight decisions before you open<\/h2>/);
  assert.equal((html.match(/<li class="g-door[ "]/g) || []).length, Object.keys(GUIDES.topics).length);
  assert.equal((html.match(/Guide on the way/g) || []).length, Object.keys(GUIDES.topics).length - 1);
  assert.match(html, /<li class="g-door" id="topic-your-space"><h3>Suites and leases<\/h3>/);
  // Header and footer: Guides, Pricing, and the buy button still opens the landing page.
  assert.match(html, /<a href="\/guides\?preview=1" aria-current="page">Guides<\/a><a href="\/pricing"/);
  assert.match(html, /class="g-buy" href="\/start\?src=guide-library&amp;at=header"/);
  assert.match(html, /<a href="\/pricing">Pricing<\/a><a href="\/privacy">Privacy<\/a>/);
  assert.match(html, /data-guide-cta="final">Build my opening plan · \$89<\/a>/);
});

test('with more guides the library adds topic chips and picture cards, newest first as it was given them', () => {
  const list = [copy(3, { category: 'opening-costs', demo: 'suite-compare' }), copy(2, { category: 'treatment-pricing', kicker: '' }), real];
  const html = indexPage(list, GUIDES, {});
  assert.match(html, /<meta name="robots" content="index, follow, max-image-preview:large">/);
  assert.doesNotMatch(html, /preview=1/);
  assert.match(html.match(/<a class="g-lead-card"[\s\S]*?<\/a>/)[0], /href="\/guides\/guide-3"[\s\S]*images\/items\/trolley\.webp/);
  const cards = html.match(/<a class="g-guide"[\s\S]*?<\/a>/g);
  assert.deepEqual(cards.map(c => c.match(/href="([^"]+)"/)[1]), ['/guides/guide-2', '/guides/esthetician-suite-rental-questions']);
  assert.match(cards[0], /images\/candle-01\/scene-skin\.webp" width="512" height="512" alt="" loading="lazy"/);
  assert.match(cards[1], /<span class="g-try">Try it<\/span>/);
  const chips = html.match(/<nav class="g-topics"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...chips.matchAll(/href="([^"]+)"/g)].map(m => m[1]), ['#main', '#topic-your-space', '#topic-opening-costs', '#topic-treatment-pricing']);
  for (const id of ['your-space', 'opening-costs', 'treatment-pricing']) assert.match(html, new RegExp('<li class="g-door" id="topic-' + id + '">'));
  assert.equal((html.match(/Guide on the way/g) || []).length, 5);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(ld['@graph'].find(n => n['@type'] === 'CollectionPage').mainEntity.itemListElement.length, 3);
});

test('each topic picture is a file we have, and a guide page keeps ?preview=1 on its way back to the library', () => {
  for (const [id, t] of Object.entries(GUIDES.topics)) assert.ok(t.art && there('public/' + t.art), id);
  for (const f of ['public/images/hero.jpg', 'public/images/start/app-today.webp']) assert.ok(there(f), f);
  const draft = articlePage(real, GUIDES, { preview: true });
  assert.match(draft, /<li><a href="\/guides\?preview=1">Decision Library<\/a><\/li><li><a href="\/guides\?preview=1#topic-your-space">/);
  const live = articlePage(real, GUIDES, {});
  assert.match(live, /<li><a href="\/guides">Decision Library<\/a><\/li><li><a href="\/guides#topic-your-space">/);
  assert.match(live, /<nav class="g-nav" aria-label="Main">/);
});

test('the sitemap names the pricing page, and the policy pages no longer call themselves drafts', () => {
  const map = sitemap([], { media: {} });
  assert.match(map, /<loc>https:\/\/medspamilestone\.com\/pricing<\/loc>/);
  for (const f of ['refund', 'privacy', 'terms']) assert.doesNotMatch(read('public/' + f + '.html').match(/<title>[^<]*<\/title>/)[0], /draft/i, f);
});
