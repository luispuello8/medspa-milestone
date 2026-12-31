// The Decision Library (Build 207): the article format, the publishing gate, the routes and the demos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { openLinks, parseArticle, renderBody, checkArticle, linkIndex, isLive } from '../server/guides-core.mjs';
import { demos, SUITE_TOUR, cash, basket, basketLine, cover, coverLine, exit, exitLine } from '../server/guides-demos.mjs';
import { handleGuides } from '../server/guides.mjs';
import { build } from '../scripts/guides.mjs';

const require = createRequire(import.meta.url);
// Build 356: Blog 001 carries a film, so its body needs the films on file to render.
const videos = JSON.parse(readFileSync(new URL('../content/media/videos.json', import.meta.url), 'utf8'));
const media = JSON.parse(readFileSync(new URL('../content/media/manifest.json', import.meta.url), 'utf8'));   // Build 361: and a photo
const FILE = 'content/guides/esthetician-suite-rental-questions.md';
// On its own in these tests, so its links to other guides (Build 291) are taken out. build() checks the real links.
const blog = () => { const a = parseArticle(readFileSync(new URL('../' + FILE, import.meta.url), 'utf8'), FILE); return { ...a, body: a.body.replace(/\r\n/g, '\n').replace(/\n:::next [\s\S]*?\n:::(?=\n|$)/g, '').replace(/\[([^\]]+)\]\(guide:[^)]+\)/g, '$1') }; };
const lib = (articles, extra = {}) => {
  const media = JSON.parse(readFileSync(new URL('../content/media/manifest.json', import.meta.url), 'utf8'));
  const rendered = Object.fromEntries(articles.map(a => [a.slug, renderBody(a, { media, demos, videos })]));
  return { articles, topics: { 'your-space': { name: 'Suites and leases' } }, pillars: { 'how-to': { name: 'How-to', end: 'plan' } }, authors: { 'luis-puello': { name: 'Luis Puello' } }, media, rendered, today: '2026-12-10', fileOk: () => true, localOk: () => true, ...extra };
};
// Build 280: the real guide is approved and live. These put it back in review, with one source unchecked, to test the gate.
const inReview = a => ({ ...a, status: 'review', approval: null, sources: a.sources.map((s, i) => i ? s : { ...s, status: 'needs-review' }) });
const approve = a => ({ ...a, status: 'approved', approval: { by: 'Luis Puello', date: '2026-12-12' }, sources: a.sources.map(s => ({ ...s, status: 'verified' })) });

test('Blog 001 parses and renders with its sections, citations and demos', () => {
  const a = blog();
  assert.equal(a.error, undefined);
  const r = renderBody(a, { media, demos, videos });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.toc.map(t => t.id), ['why-i-care-about-this', 'the-15-questions', 'the-cheaper-suite-might-actually-cost-you-more', 'compare-your-own-suites', 'your-suite-tour-checklist', 'okay-you-ve-found-your-suite-now-what', 'tonight']);
  assert.equal((r.html.match(/class="g-q"/g) || []).length, 15, 'fifteen numbered questions');
  assert.deepEqual(r.cites, ['ri-salon-rules'], 'Build 280: the unchecked Massachusetts sentence is out');
  assert.ok(!/Massachusetts/.test(r.html));
  assert.deepEqual(r.demos, ['suite-compare', 'suite-tour']);
  assert.ok(r.words > 1500);
  assert.ok(!/—/.test(r.html), 'no em dash');
  assert.ok(!/<script/i.test(r.html), 'the body carries no script');
});

test('the gate: a draft may be unfinished, an approved guide may not', () => {
  const a = inReview(blog());
  const draft = checkArticle(a, lib([a]));
  assert.equal(draft.errors.length, 0, JSON.stringify(draft.errors));
  assert.ok(draft.warnings.some(w => /needs-review/.test(w.msg)), 'an unchecked source is flagged');
  const early = { ...a, status: 'approved' };
  const e1 = checkArticle(early, lib([early])).errors.map(x => x.area);
  assert.ok(e1.includes('approval'), 'approval is required');
  assert.ok(e1.includes('sources'), 'an unverified source blocks an approved guide');
  const ok = approve(a);
  assert.deepEqual(checkArticle(ok, lib([ok])).errors, []);
});

test('the gate catches em dashes, bad links, unknown demos, missing images and reserved slugs', () => {
  const a = approve(blog());
  const bad = { ...a, dek: 'Rent — and more', body: a.body + '\n[next](guide:no-such-guide) [x](http://example.com)\n\n:::demo calculator\n:::\n\n:::figure no-such-image\n:::\n' };
  const msgs = checkArticle(bad, lib([bad])).errors.map(e => e.msg).join('\n');
  assert.match(msgs, /em dash/);
  assert.match(msgs, /no-such-guide/);
  assert.match(msgs, /must start with https/);
  assert.match(msgs, /Demo "calculator"/);
  assert.match(msgs, /no-such-image/);
  const reserved = { ...a, slug: 'editorial', file: 'content/guides/editorial.md' };
  assert.match(checkArticle(reserved, lib([reserved])).errors.map(e => e.msg).join(), /reserved/);
});

test('a link to a guide that opens later is allowed, and stays plain text until it opens', () => {
  const a = approve(blog());
  const later = { ...approve(blog()), id: 'MSM-002', slug: 'later-guide', file: 'content/guides/later-guide.md', cta: { src: 'guide-later' }, publishAt: '2026-12-20T21:00:00-05:00' };
  const linking = { ...a, body: a.body + '\nSee [the next one](guide:later-guide).\n' };
  const r = checkArticle(linking, lib([linking, later]));
  assert.deepEqual(r.errors.filter(e => e.area === 'links'), []);
  assert.match(r.warnings.map(w => w.msg).join(), /opens later/);
  const html = renderBody(linking).html;
  assert.match(openLinks(html, () => true, false), /<a class="g-link" href="\/guides\/later-guide" data-guide-link="later-guide">the next one<\/a>/);
  assert.match(openLinks(html, () => true, true), /href="\/guides\/later-guide\?preview=1"/);
  const shut = openLinks(html, () => false, false);
  assert.ok(shut.includes('See the next one.') && !shut.includes('later-guide'), 'no link and no address before its time');
});

test('the link index finds related guides, links in and out, and orphans', () => {
  const a = blog(), b = { ...blog(), id: 'MSM-002', slug: 'opening-costs-guide', category: 'your-space', tags: ['startup costs'], body: 'See [suites](guide:esthetician-suite-rental-questions).\n\n## One\n' };
  const rendered = { [a.slug]: renderBody(a, { demos }), [b.slug]: renderBody(b, { demos }) };
  const idx = linkIndex([a, b], rendered);
  assert.deepEqual(idx.in[a.slug], [b.slug]);
  assert.deepEqual(idx.orphans, [b.slug]);
  assert.equal(idx.related[a.slug][0], b.slug);
  assert.deepEqual(idx.suggestions[b.slug].map(s => s.from), [a.slug], 'the older guide should link to the new one');
});

/* Routes */
const env = origin => ({ PLAN_ORIGIN: origin, ASSETS: { fetch: async () => new Response('<h1>404 page</h1>', { status: 200 }) } });
const TEST = 'https://test.medspamilestone.com', PROD = 'https://medspamilestone.com';
const get = (origin, path, data, now) => { const url = new URL(origin + path); return handleGuides(new Request(url), env(origin), url, data, now); };
const dataWith = article => {
  const { data } = build({ now: Date.parse('2026-12-10T12:00:00Z') });
  return { ...data, articles: data.articles.map(x => x.slug === article.slug ? { ...x, ...article } : x) };
};

test('a guide in review is hidden on the website and previewable on test only', async () => {
  const data = dataWith({ slug: 'esthetician-suite-rental-questions', status: 'review', approval: null });
  const slug = '/guides/esthetician-suite-rental-questions';
  assert.equal((await get(PROD, slug, data)).status, 404);
  assert.equal((await get(PROD, slug + '?preview=1', data)).status, 404, 'no preview on the website');
  // Build 292: the clock is set before any guide opened, so the library is empty whatever today's date is.
  const early = Date.parse('2026-12-10T12:00:00Z');
  const empty = await get(PROD, '/guides', data, early);
  assert.equal(empty.status, 200, 'Build 276: an empty library still answers, so a Guides link never lands on "not found"');
  const emptyHtml = await empty.text();
  assert.match(emptyHtml, /The first guide is on its way\./);
  assert.match(emptyHtml, /<meta name="robots" content="noindex, follow">/);
  assert.ok(!emptyHtml.includes('esthetician-suite-rental-questions'), 'a guide in review is not named on the website');
  assert.equal((await get(PROD, '/guides/editorial', data)).status, 404);
  const prev = await get(TEST, slug + '?preview=1', data);
  assert.equal(prev.status, 200);
  const html = await prev.text();
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /class="g-preview"/);
  assert.equal((await get(TEST, '/guides/editorial', data)).status, 200);
  const feed = await (await get(PROD, '/guides/feed.json', data, early)).json();
  assert.deepEqual(feed.guides, []);
  assert.equal(feed.library, true, 'the feed says this host has the library');
});

test('an approved guide goes live at its publish time with full search tags', async () => {
  const data = dataWith({ slug: 'esthetician-suite-rental-questions', status: 'approved', approval: { by: 'Luis Puello', date: '2026-12-12' }, publishAt: '2026-12-14T21:00:00-05:00' });
  const at = Date.parse('2026-12-14T21:00:00-05:00'), slug = '/guides/esthetician-suite-rental-questions';
  assert.equal((await get(PROD, slug, data, at - 60000)).status, 404, 'one minute before 9:00 PM ET');
  const res = await get(PROD, slug + '?src=ig&utm_source=x', data, at);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('Cache-Control'), /max-age=300/);
  const html = await res.text();
  assert.match(html, /<link rel="canonical" href="https:\/\/medspamilestone.com\/guides\/esthetician-suite-rental-questions">/, 'tracking parameters never change the canonical');
  assert.match(html, /<meta name="robots" content="index, follow, max-image-preview:large">/);
  assert.match(html, /<title>15 Questions to Ask Before Renting an Esthetician Suite \| Medspa Milestone<\/title>/);
  assert.match(html, /property="og:image" content="https:\/\/medspamilestone.com\/images\/guides\/social\/esthetician-suite-rental-questions.jpg"/);
  assert.equal((html.match(/<h1>/g) || []).length, 1);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  const types = ld['@graph'].map(n => n['@type']);
  assert.deepEqual(types, ['Organization', 'WebSite', 'Article', 'BreadcrumbList', ...(videos['film-001'].status === 'approved' ? ['VideoObject'] : [])], 'the film joins the search data once Luis approves it');
  const art = ld['@graph'][2];
  assert.equal(art.headline, '15 Questions to Ask Before Renting an Esthetician Suite');
  assert.equal(art.author.name, 'Luis Puello');
  assert.equal(art.datePublished, '2026-12-14T21:00:00-05:00');
  assert.ok(!('aggregateRating' in art) && !('review' in art), 'no invented ratings');
  assert.match(html, /href="\/start\?src=guide-suite-rental&amp;at=final"/);
  const map = await (await get(PROD, '/sitemap.xml', data, at)).text();
  assert.match(map, /<loc>https:\/\/medspamilestone.com\/guides\/esthetician-suite-rental-questions<\/loc><lastmod>2026-12-30<\/lastmod>/);
  assert.match(map, /<loc>https:\/\/medspamilestone.com\/start<\/loc>/);
  const feed = await (await get(PROD, '/guides/feed.json', data, at)).json();
  assert.equal(feed.guides[0].url, '/guides/esthetician-suite-rental-questions');
  assert.equal((await get(PROD, '/guides', data, at)).status, 200);
});

test('old slugs move permanently, trailing slashes are trimmed, unknown guides are 404', async () => {
  const data = dataWith({ slug: 'esthetician-suite-rental-questions', status: 'approved', approval: { by: 'Luis Puello', date: '2026-12-12' }, previousSlugs: ['suite-questions'] });
  const now = Date.parse('2026-12-15T12:00:00Z');
  const moved = await get(PROD, '/guides/suite-questions', data, now);
  assert.equal(moved.status, 301);
  assert.equal(moved.headers.get('Location'), PROD + '/guides/esthetician-suite-rental-questions');
  assert.equal((await get(PROD, '/guides/esthetician-suite-rental-questions/', data, now)).status, 301);
  assert.equal((await get(PROD, '/guides/nothing-here', data, now)).status, 404);
  assert.equal((await get(PROD, '/guides/../start', data, now)).status, 404);
});

test('the suite demo uses the app engine wording, and the compare math matches the article', () => {
  const room = readFileSync(new URL('../engine/parts/room.js', import.meta.url), 'utf8');
  for (const q of SUITE_TOUR) assert.ok(room.includes("subject: () => '" + q.subject + "'"), q.subject + ' is the engine wording');
  for (const id of ['utilities', 'laundry']) assert.deepEqual(SUITE_TOUR.find(q => q.id === id).choices, ['Included in rent', 'Costs extra', 'Need to confirm']);
  assert.deepEqual(SUITE_TOUR.find(q => q.id === 'sink').choices, ['Already installed', 'Landlord pays to install', 'I pay to install', 'Need to confirm']);
  const A = { rent: 1200, deposit: 1200, equipment: 3500 }, B = { rent: 1500, deposit: 1500, equipment: 500 };
  // The article's tables: move in, six, nine and twelve months.
  assert.deepEqual([1, 6, 9, 12].map(m => cash(A, m)), [5900, 11900, 15500, 19100]);
  assert.deepEqual([1, 6, 9, 12].map(m => cash(B, m)), [3500, 11000, 15500, 20000]);
  globalThis.window = undefined;
  require('../public/guides.js');
  const D = globalThis.MMGuideDemos;
  assert.equal(D.cash(A, 6), cash(A, 6), 'the page and the compiler agree');
  assert.equal(D.verdict(11900, 11000, 6), 'Suite B takes $900 less cash over 6 months.');
  assert.equal(D.verdict(15500, 15500, 9), 'Both suites take the same cash over 9 months.');
  const html = demos['suite-compare']('A | 1200 | 1200 | 3500\nB | 1500 | 1500 | 500\nmonths | 6');
  assert.match(html, /data-out="A">\$11,900/);
  assert.match(html, /Suite B takes \$900 less cash over 6 months/);
});

test('one shelf for two facials: a shared bottle is bought once, and the page, the compiler and guide 002 agree', () => {
  require('../public/guides.js');
  const D = globalThis.MMGuideDemos;
  const items = [[30, 1, 1], [42, 1, 1], [45, 1, 1], [38, 1, 0], [40, 0, 1], [48, 0, 1], [52, 0, 0]].map(([price, a, b]) => ({ price, a: !!a, b: !!b }));
  assert.deepEqual(basket(items), { a: 155, b: 205, order: 243, twice: 117 });
  assert.deepEqual(D.basket(items), basket(items));
  for (const [list, budget] of [[items, 300], [items, 200], [[{ price: 10, a: true, b: false }], 10], [[], 0]]) assert.equal(D.basketLine(D.basket(list), budget), basketLine(basket(list), budget));
  assert.equal(basketLine(basket(items), 300), 'You keep $57 of your $300. Sharing bottles keeps $117 from being counted twice.');
  assert.equal(basketLine(basket(items), 200), 'This order is $43 over your $200. Sharing bottles keeps $117 from being counted twice.');
  const { data } = build(), g = data.articles.find(a => a.slug === 'professional-skincare-lines-no-minimum-order');
  for (const n of ['$155', '$205', '$360', '$243']) assert.ok(g.html.includes(n), n + ' is in the guide');
  assert.match(g.html, /data-order>\$243</);
  assert.doesNotMatch(D.repList(['Cleanser']), /\$/, 'the rep message never carries a price she typed');
});

test('visits that cover the rent: the page, the compiler and guide 004 agree', () => {
  require('../public/guides.js');
  const D = globalThis.MMGuideDemos, s = { rent: 300, unit: 'week', price: 95, product: 12, bills: 250 }, r = cover(s);
  assert.equal(r.month, 1300); assert.equal(r.rent, 17); assert.equal(r.all, 20);
  assert.equal(coverLine(r), 'Each visit leaves $80.38 after product and the card fee. Rent takes about 4 a week.');
  for (const x of [s, { ...s, unit: 'month' }, { ...s, price: 10 }, { ...s, price: 0, product: 0 }, { ...s, rent: 0, bills: 0 }]) {
    assert.deepEqual(D.cover(x), cover(x)); assert.equal(D.coverLine(D.cover(x)), coverLine(cover(x)));
  }
  assert.equal(cover({ ...s, price: 10 }).rent, null, 'a price under its own costs never covers rent');
  const { data } = build(), g = data.articles.find(a => a.slug === 'how-many-facials-to-cover-suite-rent');
  assert.match(g.html, /data-cover="rent">17</);
  // Every number in the guide's table comes from the same math.
  const rows = [...g.html.matchAll(/<tr>(.*?)<\/tr>/gs)].map(m => [...m[1].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(c => c[1].replace(/<[^>]+>/g, '').trim()));
  for (const rent of [900, 1300, 1700, 2200]) {
    const want = [75, 95, 125].map(price => String(cover({ rent, unit: 'month', price, product: 12, bills: 0 }).rent));
    const row = rows.find(c => c[0] === '$' + rent.toLocaleString('en-US'));
    assert.ok(row, 'a row for ' + rent); assert.deepEqual(row.slice(1), want, 'rent ' + rent);
  }
  assert.equal(cover({ ...s, bills: 2250 }).all, 45, 'the pay example in the guide');
});

test('leaving a lease early: the page, the compiler and guide 005 agree', () => {
  require('../public/guides.js');
  const D = globalThis.MMGuideDemos, s = { rent: 1300, months: 8, refill: 2, fee: 500, setup: 600 };
  assert.deepEqual(exit(s), { found: 3700, empty: 11000 });
  assert.equal(exitLine(exit(s)), 'In this example, a new renter takes $7,300 off the cost.');
  for (const x of [s, { ...s, refill: 20 }, { ...s, months: 0 }, { ...s, fee: 99999 }]) { assert.deepEqual(D.exit(x), exit(x)); assert.equal(D.exitLine(D.exit(x)), exitLine(exit(x))); }
  assert.equal(exit({ ...s, refill: 20 }).found, 1300 * 8 + 1100, 'never more months than the lease has left');
  const { data } = build(), g = data.articles.find(a => a.slug === 'cost-to-leave-salon-suite-lease-early');
  for (const n of ['$3,700', '$11,000', '$7,300']) assert.ok(g.html.includes(n), n + ' is in the guide');
});

test('the app card and a text link to the landing page say which guide sent her', () => {
  const a = { cta: { src: 'guide-x' }, sources: [], body: '## A\n\nSee [how it works](/start).\n\n:::app shot #numbers\ntitle | One slider\nMove it.\nbutton | Try it\n:::\n' };
  const r = renderBody(a, { media: { shot: { file: 'images/a.webp', width: 10, height: 10, alt: 'A real screen' } }, demos });
  assert.deepEqual(r.problems, []);
  assert.match(r.html, /href="\/start\?src=guide-x&amp;at=text" data-guide-cta="text">how it works</);
  assert.match(r.html, /href="\/start\?src=guide-x&amp;at=app#numbers" data-guide-cta="app">Try it</);
  assert.ok(renderBody({ ...a, body: '## A\n\n:::app shot\nNo title\n:::\n' }, { media: {}, demos }).problems.length >= 2);
  // Every section a guide's card points to is really on the landing page.
  const start = readFileSync(new URL('../public/start.html', import.meta.url), 'utf8');
  for (const g of build().data.articles) for (const m of g.html.matchAll(/at=app(?:#([a-z-]+))?"/g)) if (m[1]) assert.ok(start.includes('id="' + m[1] + '"'), g.slug + ' points to #' + m[1]);
});

test('app-steps places pictures from the manifest, with a spot to tap on every step but the last', () => {
  const { data } = build(), g = data.articles.find(a => a.slug === 'professional-skincare-lines-no-minimum-order');
  const box = g.html.slice(g.html.indexOf('data-demo="app-steps"'), g.html.indexOf('data-demo="facial-basket"'));
  assert.equal((box.match(/data-pic="/g) || []).length, 4);
  assert.equal((box.match(/data-step-next/g) || []).length, 3);
  assert.equal((box.match(/<img[^>]+alt="[^"]{20,}"/g) || []).length, 4);
  const bad = renderBody({ body: '## A\n\n:::demo app-steps\nT | S\nno-such-picture | One | Line | 1,1,1,1\n:::\n', sources: [] }, { media: {}, demos });
  assert.ok(bad.problems.some(p => /no-such-picture/.test(p)), 'a missing picture is reported');
});

test('a table of sentences becomes cards on a phone, and a table of numbers stays a table', () => {
  const t = cell => renderBody({ body: '## A\n\n| Line | Rule |\n| --- | --- |\n| One | ' + cell + ' |\n', sources: [] }).html;
  assert.match(t('No minimum and no required opening order'), /g-table-wrap words.*<td data-k="Rule">/s);
  assert.doesNotMatch(t('$1,200'), /words/);
});

test('the compiled library has no error that blocks an approved guide', () => {
  const { report, articles } = build();
  for (const a of articles.filter(x => x.status === 'approved')) assert.deepEqual(report[a.slug].errors, [], a.slug);
  for (const a of articles) assert.equal(a.error, undefined, a.file);
});

test('/start shows live guides only, as text, linking only into /guides', () => {
  const start = readFileSync(new URL('../public/start.html', import.meta.url), 'utf8');
  assert.match(start, /<section id="library" class="lib" hidden/);
  assert.match(start, /<a href="\/guides" id="lib-foot" data-guides-link>Blog<\/a>/);
  assert.match(start, /\/\^\\\/guides\\\/\[a-z0-9-\]\+\$\/\.test\(g\.url\)/);
  assert.ok(!/innerHTML/.test(start.slice(start.indexOf('Build 207: show up to three'))), 'cards are built with textContent');
});
