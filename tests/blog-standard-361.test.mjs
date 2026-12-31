// Build 361: guides 001 to 013 at the master blog standard (docs/marketing/blog-standard.md).
// The film under the answer, a photo, one exercise with a takeaway, a next-step list, the free call about fit,
// and money that never argues with its own answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDES } from '../server/guides-data.mjs';
import { demos, leftOver, leftOverLine, usd, signed, exit, basket, cash } from '../server/guides-demos.mjs';
import '../public/guides.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const VIDEOS = JSON.parse(read('content/media/videos.json')), MEDIA = JSON.parse(read('content/media/manifest.json')), D = globalThis.MMGuideDemos;
const LIVE = GUIDES.articles.filter(a => a.number <= 13).sort((a, b) => a.number - b.number), md = a => read('content/guides/' + a.slug + '.md');
const film = a => VIDEOS['film-' + String(a.number).padStart(3, '0')];

test('the number on screen and the answer under it always agree, cents and all', () => {
  const s = { savings: 3899.6, deposit: 1300, rent: 1300, cost: 0 }, r = leftOver(s);
  assert.equal(signed(r.left), '$1,299.60', 'not $1,300, which would argue with the next line');
  assert.equal(leftOverLine(r, s), '$1,299.60 is less than one more month of rent.');
  const even = { savings: 3900, deposit: 1300, rent: 1300, cost: 0 };
  assert.equal(leftOverLine(leftOver(even), even), '$1,300 is 1 more month of rent.');
  const hair = { savings: 3900.3, deposit: 1300.1, rent: 1300.1, cost: 0 };
  assert.equal(leftOverLine(leftOver(hair), hair), '$1,300.10 is 1 more month of rent.', 'no lost cent from the way computers add');
  assert.equal(leftOver({ savings: 0.3, deposit: 0.1, rent: 0.2, cost: 0 }).left, 0);
  for (let i = 0; i < 4000; i++) {
    const c = n => Math.round(((i * n) % 700000)) / 100, x = { savings: c(7919), deposit: c(3571), rent: c(2339) + 1, cost: c(911) }, a = leftOver(x), said = leftOverLine(a, x);
    assert.deepEqual(D.leftOver(x), a); assert.equal(D.leftOverLine(a, x), said); assert.equal(D.usd(a.left), usd(a.left));
    const shown = Number(usd(Math.abs(a.rest)).replace(/[$,]/g, ''));
    assert.equal(/less than one more/.test(said), a.rest >= 0 && shown < x.rent, JSON.stringify(x));
  }
});

test('the other calculators keep cents the same way on the page and on the server', () => {
  for (const [n, want] of [[1300, '$1,300'], [1299.6, '$1,299.60'], [0, '$0'], [0.05, '$0.05'], [1299.999, '$1,300']]) { assert.equal(usd(n), want); assert.equal(D.usd(n), want); }
  const lease = { rent: 1299.99, months: 8, refill: 2, fee: 500, setup: 600 }; assert.deepEqual(D.exit(lease), exit(lease));
  const shelf = [{ price: 30.1, a: true, b: true }, { price: 42.2, a: true, b: false }, { price: 0.3, a: false, b: true }]; assert.deepEqual(D.basket(shelf), basket(shelf));
  const room = { rent: 1200.1, deposit: 1200.1, equipment: 3500.1 }; assert.equal(D.cash(room, 3), cash(room, 3)); assert.equal(cash(room, 3), 8300.5);
});

test('every exercise closes with what she knows now, hidden until she has used it', () => {
  assert.match(demos['left-over']('savings | 5000\ndeposit | 1300\nrent | 1300'), /<p class="g-done" data-done role="status" hidden>You now know how much money you’ll have left after getting the keys\.<\/p>/);
  for (const a of LIVE) { const n = (a.html.match(/data-demo="(rent-cover|lease-exit|left-over|suite-compare|facial-basket|my-line)"/g) || []).length; assert.equal((a.html.match(/data-done/g) || []).length, n, a.slug); if (![3, 11].includes(a.number)) assert.equal(n, 1, a.slug + ' has one exercise'); }
});

test('the exercise in words: a sentence she finishes, or one tap for one step', () => {
  const f = demos['my-line']('title | Who? | One line.\nfield | I want to help people who | are nervous\nline | “I want to help people who {1}.”\ndone | Done <b>.');
  assert.match(f, /data-word="1"/); assert.ok(f.includes('Nothing you type is saved or sent')); assert.ok(f.includes('Done &lt;b&gt;.'));
  assert.equal(D.fill('“I want to help people who {1}.”', ['break out. ']), '“I want to help people who break out.”');
  assert.equal(D.fill('{1}, {2} and {3}.', ['A', '', 'C']), '', 'nothing until every line is filled');
  assert.equal(D.fill('{1}!', ['$& $1']), '$& $1!', 'her words go in as they are');
  const p = demos['my-line']('title | When? | Tap.\npick | Lunch | Call.\npick | Night | Write.\ndone | Now you know.');
  assert.equal((p.match(/data-pick="/g) || []).length, 2); assert.equal((p.match(/data-pick-say="\d" hidden/g) || []).length, 2);
  const js = read('public/guides.js');
  assert.equal(/track\([^)]*(words|said|\.value)/.test(js), false, 'what she typed is never sent');
});

test('the film sits right under the short answer, twenty-two seconds, four of them for the question', () => {
  for (const a of LIVE) {
    const t = md(a), v = film(a); assert.equal(v.guide, a.slug); assert.equal(v.seconds, 22);
    assert.equal(v.read[v.read.length - 1][0], '18s'); assert.match(v.read[v.read.length - 1][1], /^The sound stops\. .+\? Keep reading\.$/);
    if (![3, 11].includes(a.number)) assert.match(t, new RegExp('\n:::answer\n[\\s\\S]*?\n:::\n\n:::video film-' + String(a.number).padStart(3, '0') + '\n:::\n'), a.slug);
  }
});

test('every price in a film is in its guide, or is worked out on screen from prices that are', () => {
  const sums = { 2: ['$117'], 3: ['$0'], 5: ['$2,600'], 8: ['$0'], 13: ['$100', '$3,700'] };
  for (const a of LIVE) { const t = md(a), words = film(a).read.map(r => r[1]).join(' '); const odd = [...new Set(words.match(/\$[\d,]+(\.\d\d)?/g) || [])].map(x => x.replace(/,$/, '')).filter(x => !t.includes(x) && !t.includes('| ' + x.slice(1) + ' |') && !(sums[a.number] || []).includes(x)); assert.deepEqual(odd, [], a.slug); }
});

test('one real photo of our own in every guide, described and free of invented facts', () => {
  for (const a of LIVE) { const ids = [...md(a).matchAll(/^:::figure (\S+)/gm)].map(m => m[1]); assert.equal(ids.length, 1, a.slug); const m = MEDIA[ids[0]]; assert.ok(m.alt.length > 20 && m.caption, ids[0]); assert.match(m.source, /own footage/); assert.equal(/\u2014/.test(m.alt + m.caption), false); }
});

test('the next step is hers to choose, except in the family story that sells nothing', () => {
  for (const a of LIVE) { const n = (a.html.match(/class="g-next-say"/g) || []).length; if (a.number === 11) assert.equal(n, 0); else assert.ok(n >= 3 && n <= 4, a.slug); assert.equal(md(a).includes('](guide:' + a.slug + ')') || md(a).includes('| guide:' + a.slug + ' |'), false, 'never to itself'); }
});

test('every guide ends on its own task, and the free call is about her and fit, never her numbers', () => {
  const lines = LIVE.map(a => a.cta.line).filter(Boolean); assert.equal(new Set(lines).size, lines.length, 'no two guides close with the same line');
  for (const a of LIVE) {
    const t = md(a); assert.equal(t.includes('You don\'t have to open your business today.'), false, a.slug);
    assert.equal(/Bring one question|Bring your list|talk through your number/.test(t), false, a.slug);
    if (t.includes('](/luis)')) assert.ok(t.includes("We'll talk about your goals, what's in your way, and whether we're a good fit."), a.slug);
    if (![3, 11].includes(a.number)) assert.ok(t.includes('\n## Tonight\n'), a.slug);
  }
});

test('jumps inside a guide land on a real heading', () => {
  for (const a of LIVE) for (const [, id] of md(a).matchAll(/\]\(#([a-z0-9-]+)\)/g)) assert.ok(a.html.includes('id="' + id + '"'), a.slug + ' #' + id);
});

test('guide 012 no longer says rent starts the day she signs; she asks which date it is', () => {
  const t = md(LIVE.find(a => a.number === 12));
  assert.equal(/rent starts the day you sign|Rent starts when you sign/.test(t), false);
  assert.ok(t.includes('Ask each suite which date the agreement says rent begins.'));
});

test('the standard holds the pace, the type size and the takeaway', () => {
  const s = read('docs/marketing/blog-standard.md');
  for (const x of ['**The pace: up to two guides a day.**', 'An empty slot is fine.', '**Big enough to read on a phone.**', 'whether we are a good fit', 'A clear takeaway at the end of every exercise']) assert.ok(s.includes(x), x);
});
