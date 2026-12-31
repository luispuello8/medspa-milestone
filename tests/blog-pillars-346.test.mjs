// Build 346: the blog's five kinds of guides, the free call button, where Luis posts, and an ending for each kind.
// The kinds are content/guides/pillars.json. The rules a post has to pass are in server/guides-core.mjs (checkArticle).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDES } from '../server/guides-data.mjs';
import { articlePage, indexPage, SOCIAL } from '../server/guides-page.mjs';
import { checkArticle, renderBody, isLive } from '../server/guides-core.mjs';
import { demos } from '../server/guides-demos.mjs';
import { handleGuides } from '../server/guides.mjs';
import { build } from '../scripts/guides.mjs';

const KINDS = ['transformation', 'sacrifice', 'real-life', 'how-to', 'money'];
// Named DRAFT from when it was one (Build 346). Luis approved it on 2026-12-30 (Build 356).
const DRAFT = 'my-first-client-was-my-wife';
const find = slug => GUIDES.articles.find(a => a.slug === slug);
const live = GUIDES.articles.filter(a => a.status === 'approved');
const howTo = find('esthetician-suite-rental-questions'), money = find('how-many-facials-to-cover-suite-rent'), story = find('why-i-built-medspa-milestone');
// A post for The Part Nobody Talks About, made from the founder story: one question, no demo, nothing to buy.
const hard = { ...story, slug: 'the-uncomfortable-part', pillar: 'sacrifice', demo: null, html: '<p>The hard part, said out loud.</p>', toc: [], cta: { src: 'guide-uncomfortable', line: 'What are you giving up right now, and what won’t you give up?' } };
const final = html => html.slice(html.indexOf('<section class="g-final'), html.indexOf('</main>'));
const bar = html => html.slice(html.indexOf('<header class="g-top">'), html.indexOf('</header>'));
const site = { PLAN_ORIGIN: 'https://medspamilestone.com', ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
const testSite = { ...site, PLAN_ORIGIN: 'https://test.medspamilestone.com' };
const get = (path, env) => handleGuides(new Request('https://x.test' + path), env, new URL('https://x.test' + path), GUIDES, Date.parse('2026-12-29T18:00:00-05:00'));

test('there are five kinds, in Luis’s order, and every guide names one of them', () => {
  assert.deepEqual(Object.keys(GUIDES.pillars), KINDS);
  assert.deepEqual(KINDS.map(id => GUIDES.pillars[id].end), ['call', 'question', 'call', 'plan', 'plan']);
  for (const a of GUIDES.articles) assert.ok(GUIDES.pillars[a.pillar], a.slug + ' names a kind');
  const count = id => live.filter(a => a.pillar === id).length;
  assert.deepEqual(KINDS.map(count), [0, 0, 2, 9, 6], 'the seventeen approved guides: two Real life, nine How-to, six Money');
});

test('the gate: a guide with no kind, or one we do not have, cannot publish', () => {
  const { articles } = build();
  const a = articles.find(x => x.slug === howTo.slug);
  const lib = list => ({ articles: list, topics: GUIDES.topics, pillars: GUIDES.pillars, authors: GUIDES.authors, media: {}, rendered: Object.fromEntries(list.map(x => [x.slug, renderBody(x, { media: {}, demos })])), today: '2026-12-29', fileOk: () => true, localOk: () => true });
  const msgs = x => checkArticle(x, lib([x])).errors.map(e => e.msg);
  assert.ok(msgs({ ...a, pillar: undefined }).includes('Missing "pillar".'));
  assert.ok(msgs({ ...a, pillar: 'tips' }).includes('Pillar "tips" is not in content/guides/pillars.json.'));
  assert.ok(msgs({ ...a, next: 'no-such-guide' }).includes('next "no-such-guide" is not another guide.'));
  // A guide needs headings. A story may run without them.
  const plain = { ...a, body: 'One paragraph.\n\nAnother one.', demo: null, sources: [] };
  assert.ok(msgs(plain).includes('The body needs at least one ## heading.'));
  assert.ok(!msgs({ ...plain, pillar: 'real-life' }).includes('The body needs at least one ## heading.'));
  // The Part Nobody Talks About: one question at the end, and nothing for sale.
  const part = { ...plain, pillar: 'sacrifice', cta: { src: 'guide-hard', line: 'Whose face pops into your head?' } };
  assert.deepEqual(msgs(part), []);
  assert.ok(msgs({ ...part, cta: { src: 'guide-hard', line: 'Book a call.' } }).some(m => /ends with one question/.test(m)));
  assert.ok(msgs({ ...part, body: part.body + '\n\nSee [the app](/start).' }).some(m => /sells nothing/.test(m)));
  assert.ok(msgs({ ...part, demo: 'app-steps' }).some(m => /sells nothing/.test(m)));
});

test('the filled button on the blog is the free call, and it opens the calendar on the homepage', () => {
  for (const html of [indexPage(live, GUIDES, {}), articlePage(howTo, GUIDES, {}), articlePage(story, GUIDES, {})]) {
    const top = bar(html);
    assert.equal((top.match(/class="g-buy"/g) || []).length, 1);
    assert.match(top, /class="g-buy" href="\/luis\?src=guide-[a-z-]+&amp;at=header#book" data-guide-cta="call-header">Book my free call<\/a>/);
    assert.match(top, /data-guide-cta="nav">App<\/a>/, 'the app is still one tap away');
    assert.ok(!html.includes('Get the app · $89'));
  }
});

test('a How-to or Money guide ends with the free call first, then the app', () => {
  for (const a of [howTo, money]) {
    const end = final(articlePage(a, GUIDES, {}));
    assert.match(end, new RegExp('<a class="g-final-btn" href="/luis\\?src=' + a.cta.src + '&amp;at=final#book" data-guide-cta="call-final">Book my free 15-minute call</a>'));
    assert.match(end, new RegExp('<a class="g-final-alt" href="/start\\?src=' + a.cta.src + '&amp;at=final" data-guide-cta="final">Build my opening plan · \\$89</a>'));
    assert.ok(end.indexOf('call-final') < end.indexOf('g-final-alt'), 'the call comes first');
    assert.ok(end.includes('<h2 id="g-final-title">' + a.cta.line.replace(/'/g, '&#39;') + '</h2>'));
  }
});

test('a Real life or Transformation story ends with the free call only', () => {
  for (const a of [story, { ...story, pillar: 'transformation' }]) {
    const end = final(articlePage(a, GUIDES, {}));
    assert.match(end, /data-guide-cta="call-final">Book my free 15-minute call<\/a>/);
    assert.ok(!end.includes('$89') && !end.includes('g-final-alt'), 'no price at the end of a story');
    assert.match(end, /<p class="g-final-fine">Free · 15 minutes · With Luis<\/p>/);
  }
});

test('The Part Nobody Talks About ends with one question: no button, no price, nothing to buy', () => {
  const html = articlePage(hard, GUIDES, {});
  const end = final(html);
  assert.match(end, /<section class="g-final g-ask"/);
  assert.match(end, /<p class="g-final-eyebrow">One question to think about<\/p><h2 id="g-final-title">What are you giving up right now, and what won’t you give up\?<\/h2>/);
  assert.ok(!/<a /.test(end), 'no link in the ending');
  assert.ok(!bar(html).includes('g-buy'), 'no button in the top bar');
  assert.ok(!html.includes('$89') && !html.includes('call-final') && !html.includes('call-header'));
  assert.match(bar(html), />Blog<\/a>/, 'she can still find her way around');
});

test('every guide has Luis’s three social icons at the top, and they go to his own pages', () => {
  assert.deepEqual(SOCIAL.map(s => s.url), ['https://www.instagram.com/medspa_milestone', 'https://www.tiktok.com/@medspa_milestone', 'https://www.youtube.com/channel/UCntx2b_N5gUIkkE3Nzt4_vA/shorts']);
  for (const a of [...live, hard]) {
    const html = articlePage(a, GUIDES, {});
    const hero = html.slice(html.indexOf('<header class="g-hero">'), html.indexOf('</header>', html.indexOf('<header class="g-hero">')));
    const icons = [...hero.matchAll(/<a href="([^"]+)" target="_blank" rel="me noopener" aria-label="Luis on ([^"]+)" data-guide-social="([a-z]+)" data-place="top">/g)];
    assert.deepEqual(icons.map(m => m[3]), ['instagram', 'tiktok', 'youtube'], a.slug);
    assert.deepEqual(icons.map(m => m[1]), SOCIAL.map(s => s.url), a.slug);
    assert.ok(hero.indexOf('g-social') > hero.indexOf('g-by-name'), 'beside his name, above the words');
    assert.equal((html.match(/class="g-social"/g) || []).length, 2, 'the top and the footer');
    const org = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'].find(n => n['@type'] === 'Organization');
    assert.deepEqual(org.sameAs, ['https://www.instagram.com/medspa_milestone', 'https://www.tiktok.com/@medspa_milestone', 'https://www.youtube.com/channel/UCntx2b_N5gUIkkE3Nzt4_vA']);
  }
  assert.equal((indexPage(live, GUIDES, {}).match(/class="g-social"/g) || []).length, 1, 'the library has them in its footer');
});

test('a guide names its kind above the title, his name leads to his page, and a story drops the guide number', () => {
  const guide = articlePage(howTo, GUIDES, {}), tale = articlePage(story, GUIDES, {});
  assert.match(guide, /<p class="g-kicker"><a href="\/guides#pillar-how-to"><i class="g-dot" style="background:#C6A16B" aria-hidden="true"><\/i>How-to<\/a> · Decision guide 001/);
  assert.match(tale, /<p class="g-kicker"><a href="\/guides#pillar-real-life"><i class="g-dot" style="background:#9A5667" aria-hidden="true"><\/i>Real life<\/a> · A founder&#39;s story<\/p>/);
  assert.ok(!tale.includes('Decision guide'));
  assert.match(guide, /<p class="g-by-name"><a href="\/luis">Luis Puello<\/a><\/p>/);
  const person = JSON.parse(guide.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'].find(n => n['@type'] === 'Article').author;
  assert.equal(person.url, 'https://medspamilestone.com/luis');
});

test('the cards under a guide say Read next when the story names its next chapter, Keep reading for a story, Your next decision for a guide', () => {
  const title = (a, opts) => (articlePage(a, GUIDES, { related: [money], ...opts }).match(/<h2 id="g-rel-title">([^<]+)<\/h2>/) || [])[1];
  assert.equal(title(howTo, {}), 'Your next decision');
  assert.equal(title(story, {}), 'Keep reading');
  assert.equal(title(story, { next: true }), 'Read next');
});

test('the library sorts every live guide onto one shelf, and says so when a shelf is still empty', () => {
  const html = indexPage(live, GUIDES, {});
  const chips = html.match(/<nav class="g-topics"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...chips.matchAll(/href="([^"]+)"[^>]*>([^<]+)</g)].map(m => m[1] + ' ' + m[2]), ['#main All guides', '#pillar-transformation Transformation', '#pillar-sacrifice The Part Nobody Talks About', '#pillar-real-life Real life', '#pillar-how-to How-to', '#pillar-money Money']);
  const shelf = html.slice(html.indexOf('<section class="g-doors g-pillars"'), html.indexOf('</section>', html.indexOf('<section class="g-doors g-pillars"')));
  assert.match(shelf, /<h2 id="g-pillars-title">Five kinds of guides<\/h2><p>The dream, the truth about it, and what to do next\.<\/p>/);
  const doors = [...shelf.matchAll(/<li class="g-pillar g-door( is-empty)?" id="pillar-([a-z-]+)">([\s\S]*?)(?=<li class="g-pillar|$)/g)];
  assert.deepEqual(doors.map(d => d[2]), KINDS);
  assert.deepEqual(doors.map(d => (d[3].match(/data-place="library-pillar"/g) || []).length), [0, 0, 2, 9, 6]);
  assert.deepEqual(doors.filter(d => d[1]).map(d => d[3].match(/<p class="g-door-soon">([^<]+)<\/p>/)[1]), ['First story on the way', 'First story on the way']);
  for (const a of live) assert.equal(shelf.split('data-rel-guide="' + a.slug + '"').length - 1, 1, a.slug + ' sits on one shelf');
  // The shelves come before the picture cards, and the eight topics are still at the foot of the page.
  assert.ok(html.indexOf('g-pillars-title') > html.indexOf('g-lead-card') && html.indexOf('g-pillars-title') < html.indexOf('g-more-title'));
  assert.match(html, /<h2 id="g-doors-title">Eight decisions before you open<\/h2>/);
  // With no guide yet there is nothing to sort.
  assert.ok(!indexPage([], GUIDES, {}).includes('g-pillars'));
  // With one kind filled there is no row of chips.
  assert.ok(!indexPage([howTo], GUIDES, {}).includes('class="g-topics"'));
});

test('the first Real life story: approved by Luis, and open on the website from its publish time', async () => {
  const first = find(DRAFT), open = Date.parse(first.publishAt);
  assert.equal(first.status, 'approved');
  assert.deepEqual(first.approval, { by: 'Luis Puello', date: '2026-12-30' });
  assert.equal(first.pillar, 'real-life');
  assert.ok(!isLive(first, open - 60000)); assert.ok(isLive(first, open));
  const at = (path, when) => handleGuides(new Request('https://x.test' + path), site, new URL('https://x.test' + path), GUIDES, when);
  assert.equal((await at('/guides/' + DRAFT, open - 60000)).status, 404, 'not before its time');
  const r = await at('/guides/' + DRAFT, open);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /<meta name="robots" content="index, follow, max-image-preview:large">/);
  assert.match(html, /<p class="g-kicker"><a href="\/guides#pillar-real-life">.*?Real life<\/a> · Before You&#39;re Ready<\/p>/);
  assert.match(html, /<article class="g-article is-plain" data-guide="my-first-client-was-my-wife"/, 'no headings: the words sit in the middle');
  assert.match(html, /<div class="g-layout"><div class="g-body">/, 'and there is no list of headings');
  assert.match(articlePage(howTo, GUIDES, {}), /<article class="g-article" data-guide=/, 'a guide with headings keeps its list at the side');
  assert.ok(!html.includes('class="g-toc"'));
  assert.ok(!final(html).includes('$89'));
  assert.ok((await (await at('/guides', open)).text()).includes(DRAFT), 'it is on the blog page');
  assert.ok((await (await at('/sitemap.xml', open)).text()).includes(DRAFT), 'and in the sitemap');
});

test('no long dash in what she reads, on any of the new pieces', () => {
  for (const html of [indexPage(live, GUIDES, {}), articlePage(howTo, GUIDES, {}), articlePage(story, GUIDES, {}), articlePage(hard, GUIDES, {}), articlePage(find(DRAFT), GUIDES, { preview: true })]) {
    assert.ok(!/[—–]/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')));
  }
});
