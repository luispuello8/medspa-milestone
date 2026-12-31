// Build 359: guide 013 is built to the master blog standard first (docs/marketing/blog-standard.md).
// A film in five beats (the website shows it only once Luis approves it), a small exercise on her own numbers,
// a next-step list, and three counts: film finished, words read to the end, taps on to the next guide.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GUIDES } from '../server/guides-data.mjs';
import { renderBody, openLinks, DEMOS } from '../server/guides-core.mjs';
import { demos, leftOver, leftOverLine, signed } from '../server/guides-demos.mjs';
import { handleGuides } from '../server/guides.mjs';
import '../public/guides.js';

const at = p => new URL('../' + p, import.meta.url);
const read = p => readFileSync(at(p), 'utf8').replace(/\r\n/g, '\n');
const SLUG = 'can-you-open-a-facial-suite-with-5000';
const VIDEOS = JSON.parse(read('content/media/videos.json'));
const guide = GUIDES.articles.find(a => a.slug === SLUG);
const md = read('content/guides/' + SLUG + '.md');
const page = async (origin, query = '') => {
  const url = new URL(origin + '/guides/' + SLUG + query);
  const r = await handleGuides(new Request(url), { PLAN_ORIGIN: origin, ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, url);
  return { status: r.status, html: await r.text() };
};

test('what is left: the guide’s example gives $2,400, and one more cost comes out of it', () => {
  const s = { savings: 5000, deposit: 1300, rent: 1300, cost: 0 };
  assert.deepEqual(leftOver(s), { left: 2400, rest: 2400, months: 1, spare: 1100 });
  assert.equal(leftOverLine(leftOver(s), s), '$2,400 is 1 more month of rent, with $1,100 over.');
  const bed = { ...s, cost: 600 };
  assert.equal(leftOverLine(leftOver(bed), bed), '$1,800 is 1 more month of rent, with $500 over.');
  const big = { ...s, cost: 3000 };
  assert.equal(leftOverLine(leftOver(big), big), 'You would be $600 short.');
  const thin = { ...s, cost: 1500 };
  assert.equal(leftOverLine(leftOver(thin), thin), '$900 is less than one more month of rent.');
  const even = { savings: 5200, deposit: 1300, rent: 1300, cost: 0 };
  assert.equal(leftOverLine(leftOver(even), even), '$2,600 is 2 more months of rent.');
  const free = { savings: 900, deposit: 0, rent: 0, cost: 100 };
  assert.equal(leftOverLine(leftOver(free), free), 'You would have $800 left.');
  assert.equal(signed(-200), '-$200');
});

test('the page works the same sums as the server, so the first answer never jumps', () => {
  const D = globalThis.MMGuideDemos;
  for (const s of [{ savings: 5000, deposit: 1300, rent: 1300, cost: 0 }, { savings: 5000, deposit: 1300, rent: 1300, cost: 2399.5 }, { savings: 800, deposit: 900, rent: 400, cost: 0 }, { savings: 12000, deposit: 2000, rent: 1150, cost: 4200 }, { savings: 0, deposit: 0, rent: 0, cost: 0 }]) {
    assert.deepEqual(D.leftOver(s), leftOver(s));
    assert.equal(D.leftOverLine(D.leftOver(s), s), leftOverLine(leftOver(s), s));
    assert.equal(D.signed(leftOver(s).left), signed(leftOver(s).left));
  }
});

test('the exercise in guide 013 starts on the guide’s own example and keeps her words on her device', () => {
  assert.ok(DEMOS.includes('left-over'));
  assert.equal(guide.demo, 'left-over');
  const html = demos['left-over']('savings | 5000\ndeposit | 1300\nrent | 1300', {});
  assert.match(html, /data-left="left">\$2,400</);
  assert.ok(html.includes('What still has to come out of that money?'));
  assert.ok(html.includes('Nothing you type is saved or sent.'));
  assert.match(html, /<input type="text"[^>]*data-cost-name/);
  assert.equal(/data-cost-name[^>]*data-num|data-num[^>]*data-cost-name/.test(html), false, 'the name of her cost is never read as a number');
  const js = read('public/guides.js');
  assert.ok(js.includes("if (!ev.target.hasAttribute('data-num')) return;"));
  assert.equal(/data-cost-name/.test(js), false, 'the page script never reads what she called her cost');
});

test('the next-step list: one row per place she may be, each one tap to one guide', () => {
  const r = renderBody({ body: ':::next Where are you right now?\nI am touring rooms. | guide:esthetician-suite-rental-questions | Take these 15 questions with you\nI already signed. | guide:cost-to-leave-salon-suite-lease-early | See what leaving early can cost\n:::', sources: [] }, {});
  assert.deepEqual(r.problems, []);
  assert.equal((r.html.match(/<li>/g) || []).length, 2);
  assert.match(r.html, /<nav class="g-next" aria-label="Where are you right now\?">/);
  assert.match(r.html, /<a class="g-link" href="\/guides\/esthetician-suite-rental-questions" data-guide-link="esthetician-suite-rental-questions">Take these 15 questions with you<\/a>/);
  const closed = openLinks(r.html, slug => slug !== 'cost-to-leave-salon-suite-lease-early', false);
  assert.equal((closed.match(/<a class="g-link"/g) || []).length, 1, 'a guide that is not open yet loses its link');
  assert.ok(read('public/guides.css').includes('.g-next li:not(:has(a)){display:none}'), 'and the page hides that row');
  const bad = renderBody({ body: ':::next\nOnly one row | guide:esthetician-suite-rental-questions | Go\n:::', sources: [] }, {});
  assert.equal(bad.problems.length, 1);
  assert.equal((md.match(/^:::next /gm) || []).length, 1);
  assert.equal((guide.html.match(/class="g-next-say"/g) || []).length, 4);
});

test('film 013: its file matches its record, and it says what it shows', () => {
  const v = VIDEOS['film-013'];
  assert.deepEqual([v.guide, v.width, v.height, v.seconds], [SLUG, 720, 900, 22]);
  assert.ok(existsSync(at('public/' + v.poster)));
  assert.equal(createHash('sha256').update(readFileSync(at('public/' + v.file))).digest('hex'), v.sha256);
  assert.deepEqual(v.read.map(r => r[0]), ['0s', '3s', '7s', '11s', '15s', '18s'], 'hook, problem, lesson, lesson, what it leads to, the question');
  assert.ok(v.read[5][1].includes('What happens if nobody books the first month?'));
  assert.equal(JSON.stringify(v).includes('\u2014'), false);
});

test('the film teaches the guide’s own numbers, nothing new', () => {
  const words = VIDEOS['film-013'].read.map(r => r[1]).join(' ');
  for (const n of ['$5,000', '$1,300', '$2,400']) { assert.ok(words.includes(n), n + ' in the film'); assert.ok(md.includes(n), n + ' in the guide'); }
  assert.ok(md.includes('$300 a week') && words.includes('$300 a week'));
  assert.ok(md.includes('$2,400 is less than two more months of rent.') && words.includes('$2,400 won’t cover two more months.'));
  for (const thing of ['bed', 'linens', 'products', 'insurance']) assert.ok(md.includes(thing) && words.toLowerCase().includes(thing), thing);
  assert.deepEqual(words.match(/\$[\d,]+/g).filter(x => !md.includes(x)).sort(), ['$100', '$3,700'], 'only the size of a block and one running total are worked out on screen');
});

test('the website shows the film only once approved; the test site always does, right under the short answer', async () => {
  const live = await page('https://medspamilestone.com'), yes = VIDEOS['film-013'].status === 'approved';
  assert.equal(live.status, 200);
  assert.equal(live.html.includes('film-013'), yes);
  assert.equal(live.html.includes('Review cut'), false);
  assert.ok(live.html.includes('data-demo="left-over"') && live.html.includes('class="g-next"'));
  const t = await page('https://test.medspamilestone.com');
  assert.ok(t.html.includes('data-video="film-013"')); assert.equal(t.html.includes('Review cut. Not on the website.'), !yes);
  assert.ok(t.html.indexOf('class="g-answer"') < t.html.indexOf('data-video="film-013"'));
  const first = t.html.indexOf('goes first</h2>');
  assert.ok(first > 0 && t.html.indexOf('data-video="film-013"') < first, 'the film sits before the first section');
  assert.match(md, /It can't keep the door open while you wait for clients\.\n:::\n\n:::video film-013\n:::\n\n## Where the \$5,000 goes first\n/);
  assert.ok(t.html.includes('<div class="g-numbers"') || t.html.includes('g-numbers'), 'the $5,000 table is still there');
});

test('guide 013 asks which cost surprised her, and ends on its own task', () => {
  assert.equal(guide.ask, 'Which cost surprised you most?');
  assert.equal(md.includes('You don\'t have to open your business today. But you can do something for it today.'), false, 'the closing every guide shared is gone here');
  assert.ok(md.includes('Find the rent of one room you like. Multiply the weekly rent by 52. Divide by 12.'));
  assert.equal(guide.cta.line, 'Know your monthly number before you sign anything.');
  assert.equal((md.match(/^:::app /gm) || []).length, 1, 'one app card, as before');
});

test('three new counts, and none of them carries her words or numbers', () => {
  const js = read('public/guides.js'), doc = read('docs/marketing/analytics.md');
  for (const ev of ['guide_video_end', 'guide_read_end']) { assert.ok(js.includes("track('" + ev + "')"), ev); assert.ok(doc.includes('`' + ev + '`'), ev + ' is documented'); }
  assert.ok(js.includes("place: inner.closest('.g-next') ? 'next' : 'text'"));
  assert.ok(doc.includes('`next`'));
});

test('the master blog standard is in the repo and names guide 013 as the first', () => {
  const std = read('docs/marketing/blog-standard.md');
  for (const line of ['Every article should leave the reader feeling more capable of starting her business.', '| 0 to 3 seconds | Hook |', '| 18 to 22 seconds | Ask the question that leads to the next decision, and leave time to read it |', 'What happens if nobody books the first month?']) assert.ok(std.includes(line), line);
  assert.equal(std.includes('\u2014'), false);
});

test('a film block left open is a problem, not a swallowed section', () => {
  const film = { 'film-x': { file: 'videos/guides/x.mp4', poster: 'images/guides/video/x.jpg', width: 720, height: 900, status: 'review', title: 'T', caption: 'C', read: [['0s', 'Words.']] } };
  const open = renderBody({ body: ':::video film-x\n\n## A section\n\nWords she should read.\n\n:::note\nSmall print.\n:::', sources: [] }, { videos: film });
  assert.equal(open.problems.length, 1);
  assert.match(open.problems[0], /takes no lines inside/);
  const closed = renderBody({ body: ':::video film-x\n:::\n\n## A section\n\nWords she should read.', sources: [] }, { videos: film });
  assert.deepEqual(closed.problems, []);
  assert.ok(closed.html.includes('Words she should read.'));
});

/* Build 360: a photo in review travels like a film in review. */
test('the photo in guide 013 is on the website, and in the sitemap, only once Luis approved it', async () => {
  const live = await page('https://medspamilestone.com'), t = await page('https://test.medspamilestone.com');
  const yes = JSON.parse(read('content/media/manifest.json'))['empty-suite-unfinished'].approved === true;
  assert.ok(t.html.includes('empty-suite-unfinished')); assert.equal(t.html.includes('Review photo. Not on the website.'), !yes);
  assert.equal(live.html.includes('empty-suite-unfinished'), yes);
  assert.equal(live.html.includes('Review photo'), false);
  assert.ok(live.html.includes('Nothing breaks.') && live.html.includes('every one of those questions gets'), 'the words around it stay');
  const url = new URL('https://medspamilestone.com/sitemap.xml');
  const map = await (await handleGuides(new Request(url), { PLAN_ORIGIN: url.origin, ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, url)).text();
  assert.ok(map.includes(SLUG));
  assert.equal(map.includes('empty-suite-unfinished'), yes);
  assert.match(md, /\[How many facials would cover next month's rent\?\]\(guide:how-many-facials-to-cover-suite-rent\)/);
});
