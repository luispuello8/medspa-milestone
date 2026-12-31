// Build 363: guides 019 to 022 are drafts for Luis and ChatGPT to read, with two new exercises (count-back, ten-check).
// Luis approved all four on 2026-12-31: one a day through January 3. Each opens at its own time, never before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDES } from '../server/guides-data.mjs';
import { isLive } from '../server/guides-core.mjs';
import { countBack, checkLine, things, cover, month, monthLine, payback, paybackLine, demos } from '../server/guides-demos.mjs';
import { handleGuides } from '../server/guides.mjs';
import '../public/guides.js';

const D = globalThis.MMGuideDemos, WHEN = { 22: '2026-12-31T00:00:00-05:00', 20: '2027-01-01T21:00:00-05:00', 21: '2027-01-02T21:00:00-05:00', 19: '2027-01-03T21:00:00-05:00' };
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const all = GUIDES.articles.filter(a => a.number >= 19 && a.number <= 22), md = a => read('content/guides/' + a.slug + '.md'), body = a => md(a).split('\n---\n').slice(1).join('\n---\n');
const site = { PLAN_ORIGIN: 'https://medspamilestone.com', ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
const get = path => handleGuides(new Request('https://medspamilestone.com' + path), site, new URL('https://medspamilestone.com' + path));

test('all four are approved, one a day, and closed until their own time', async () => {
  assert.equal(all.length, 4);
  for (const a of all) {
    const at = Date.parse(WHEN[a.number]); assert.deepEqual([a.status, a.approval.by, a.approval.date, a.publishAt], ['approved', 'Luis Puello', '2026-12-31', WHEN[a.number]], a.slug);
    assert.equal(isLive(a, at - 1000), false); assert.equal(isLive(a, at), true);
    if (Date.now() < at - 60000) { assert.equal((await get('/guides/' + a.slug)).status, 404); assert.equal((await (await get('/guides')).text()).includes(a.slug), false); }
  }
});

test('each draft has every part of the blog standard, and no film is needed', () => {
  for (const a of all) {
    const t = body(a);
    assert.ok(t.startsWith(':::answer\n'), a.slug); assert.ok(t.includes('\n## Common questions\n')); assert.ok(t.includes('\n## Tonight\n'));
    assert.equal((t.match(/^:::app /gm) || []).length, 1); assert.equal((t.match(/^:::demo /gm) || []).length, a.number === 22 ? 2 : 1); assert.equal((t.match(/^:::figure /gm) || []).length, a.number === 22 ? 0 : 1, 'a photo only where one fits');
    assert.equal((a.html.match(/data-done/g) || []).length, a.number === 22 ? 2 : 1, 'a takeaway for each exercise'); assert.equal((a.html.match(/data-save hidden/g) || []).length, 1, 'something to keep'); assert.equal((a.html.match(/class="g-next-say"/g) || []).length, 4);
    assert.ok(new Set(t.match(/\(guide:[a-z0-9-]+\)/g)).size >= 2); assert.ok((t.match(/\]\(https:\/\//g) || []).length >= 2);
    assert.ok(t.includes('](/luis)') && t.includes("whether we're a good fit")); assert.equal(/[\u2014\u2013]/.test(md(a)), false, 'no long dashes');
    assert.equal(/\b(must|required|guaranteed?)\b/i.test(t), false, a.slug + ' guides, it does not order');
  }
});

test('the monthly bills add up, and so do the machine numbers', () => {
  const t = body(all.find(a => a.number === 19)), money = n => (n < 0 ? '-' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
  for (const n of [10, 20, 40]) { const c = Math.round((1300 + 23 + n * (12 + 2.62)) * 100) / 100; assert.ok(t.includes('| ' + n + ' | $' + (n * 95).toLocaleString('en-US') + ' | ' + money(c) + ' | ' + money(n * 95 - c) + ' |'), 'row ' + n); }
  const m = month({ rent: 300, unit: 'week', visits: 20, price: 95, product: 12, insurance: 23, software: 0, other: 0 });
  assert.deepEqual(m, { empty: 1323, bills: 1615.4, sales: 1900, left: 284.6, each: 80.38, cover: 17 }); assert.ok(t.includes('$284.60') && t.includes('$1,323') && t.includes('Facial number 18 leaves another $80.38'));
  assert.equal(Math.ceil(4000 / 80.38), 50); assert.equal(4000 / 40, 100); assert.equal(Math.floor(4000 / 1300), 3);
});

test('the two calculators say the same on the page and on the server, and never divide by nothing', () => {
  const x = { cost: 4000, extra: 40, booked: 5 }; assert.deepEqual(payback(x), { visits: 100, months: 20 }); assert.deepEqual(payback({ ...x, booked: 10 }), { visits: 100, months: 10 });
  assert.deepEqual(payback({ ...x, extra: 0 }), { visits: null, months: null }); assert.deepEqual(payback({ ...x, booked: 0 }), { visits: 100, months: null });
  assert.equal(paybackLine(payback(x), x), 'At 5 a month, it takes 20 months to earn back $4,000.');
  assert.equal(month({ rent: 0, unit: 'month', visits: 0, price: 0, product: 0, insurance: 0, software: 0, other: 0 }).left, 0);
  for (let i = 0; i < 3000; i++) {
    const c = (n, m) => Math.round((i * n) % (m * 100)) / 100, s = { rent: c(7919, 2500), unit: i % 2 ? 'week' : 'month', visits: i % 70, price: c(3571, 250), product: c(911, 60), insurance: c(311, 90), software: c(127, 60), other: c(1013, 400) }, r = month(s);
    assert.deepEqual(D.month(s), r); assert.equal(D.monthLine(r), monthLine(r)); assert.ok(Math.abs(r.sales - r.bills - r.left) < 0.011);
    const p = { cost: c(6151, 9000), extra: c(277, 90), booked: i % 25 }, q = payback(p); assert.deepEqual(D.payback(p), q); assert.equal(D.paybackLine(q, p), paybackLine(q, p));
  }
});

test('count-back: the page and the server give the same dates, across months and clock changes', () => {
  assert.equal(countBack('2027-04-03', 90), 'Sunday, January 3'); assert.equal(countBack('2027-04-03', 0), 'Saturday, April 3'); assert.equal(countBack('', 5), '');
  for (let i = 0; i < 400; i++) { const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10); for (const n of [90, 45, 7, 0]) assert.equal(D.countBack(day, n), countBack(day, n)); }
  assert.equal(D.dayLine('2027-04-03', '2027-01-03'), 'That is 90 days from today.'); assert.match(D.dayLine('2027-01-04', '2027-01-03'), /^That is 1 day from today\. It is less than 90/); assert.equal(D.dayLine('2027-01-03', '2027-01-03'), 'Pick a day that is still ahead of you.');
});

test('ten-check: ten questions, a step under each, and no score that judges her', () => {
  const a = all.find(x => x.number === 21); assert.equal((a.html.match(/data-ten="/g) || []).length, 10); assert.equal((a.html.match(/data-ten-say hidden/g) || []).length, 10);
  for (let y = 0; y <= 10; y++) for (let n = 0; n + y <= 10; n++) assert.equal(D.checkLine(y, n, 10), checkLine(y, n, 10));
  assert.equal(checkLine(7, 3, 10), 'You answered all 10 questions.'); for (const n of [0, 1, 3]) assert.equal(D.things(n, 'x'), things(n, 'x')); assert.equal(things(1, 'to work through.'), '1 thing to work through.'); assert.equal(checkLine(3, 2, 10), '5 of 10 answered.');
  assert.ok(demos['ten-check']('ask | <b>? | x').includes('&lt;b&gt;?'));
  assert.equal(/track\([^)]*(input\.value|data-ans|words|made\()/.test(read('public/guides.js')), false, 'nothing she picks or saves is sent');
});
