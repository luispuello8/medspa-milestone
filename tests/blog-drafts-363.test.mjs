// Build 363: guides 019 to 022 are drafts for Luis and ChatGPT to read, with two new exercises (count-back, ten-check).
// Nothing here is live until Luis approves it. When one is approved, take its number out of DRAFTS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDES } from '../server/guides-data.mjs';
import { isLive } from '../server/guides-core.mjs';
import { countBack, checkLine, cover, demos } from '../server/guides-demos.mjs';
import { handleGuides } from '../server/guides.mjs';
import '../public/guides.js';

const D = globalThis.MMGuideDemos, DRAFTS = [19, 20, 21, 22];
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const all = GUIDES.articles.filter(a => a.number >= 19 && a.number <= 22), md = a => read('content/guides/' + a.slug + '.md'), body = a => md(a).split('\n---\n').slice(1).join('\n---\n');
const site = { PLAN_ORIGIN: 'https://medspamilestone.com', ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
const get = path => handleGuides(new Request('https://medspamilestone.com' + path), site, new URL('https://medspamilestone.com' + path));

test('the four drafts wait for Luis: no approval, never open by date, hidden on the website', async () => {
  assert.equal(all.length, 4);
  const list = await (await get('/guides')).text();
  for (const a of all.filter(x => DRAFTS.includes(x.number))) {
    assert.deepEqual([a.status, a.approval], ['draft', null], a.slug);
    assert.equal(isLive(a, Date.parse('2027-06-01T00:00:00-04:00')), false);
    assert.equal((await get('/guides/' + a.slug)).status, 404); assert.equal(list.includes(a.slug), false);
  }
});

test('each draft has every part of the blog standard, and no film is needed', () => {
  for (const a of all) {
    const t = body(a);
    assert.ok(t.startsWith(':::answer\n'), a.slug); assert.ok(t.includes('\n## Common questions\n')); assert.ok(t.includes('\n## Tonight\n'));
    assert.equal((t.match(/^:::app /gm) || []).length, 1); assert.equal((t.match(/^:::demo /gm) || []).length, 1); assert.equal((t.match(/^:::figure /gm) || []).length, 1);
    assert.equal((a.html.match(/data-done/g) || []).length, 1, 'one takeaway'); assert.equal((a.html.match(/class="g-next-say"/g) || []).length, 4);
    assert.ok(new Set(t.match(/\(guide:[a-z0-9-]+\)/g)).size >= 2); assert.ok((t.match(/\]\(https:\/\//g) || []).length >= 2);
    assert.ok(t.includes('](/luis)') && t.includes("whether we're a good fit")); assert.equal(/[\u2014\u2013]/.test(md(a)), false, 'no long dashes');
    assert.equal(/\b(must|required|guaranteed?)\b/i.test(t), false, a.slug + ' guides, it does not order');
  }
});

test('the monthly bills add up, and so do the machine numbers', () => {
  const t = body(all.find(a => a.number === 19)), money = n => (n < 0 ? '-' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
  for (const n of [10, 20, 40]) { const c = Math.round((1300 + 23 + n * (12 + 2.62)) * 100) / 100; assert.ok(t.includes('| ' + n + ' | $' + (n * 95).toLocaleString('en-US') + ' | ' + money(c) + ' | ' + money(n * 95 - c) + ' |'), 'row ' + n); }
  assert.equal(cover({ rent: 300, unit: 'week', price: 95, product: 12, bills: 23 }).all, 17, 'the first 17 facials');
  assert.equal(Math.ceil(4000 / 80.38), 50); assert.equal(4000 / 40, 100); assert.equal(Math.floor(4000 / 1300), 3);
});

test('count-back: the page and the server give the same dates, across months and clock changes', () => {
  assert.equal(countBack('2027-04-03', 90), 'Sunday, January 3'); assert.equal(countBack('2027-04-03', 0), 'Saturday, April 3'); assert.equal(countBack('', 5), '');
  for (let i = 0; i < 400; i++) { const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10); for (const n of [90, 45, 7, 0]) assert.equal(D.countBack(day, n), countBack(day, n)); }
  assert.equal(D.dayLine('2027-04-03', '2027-01-03'), 'That is 90 days from today.'); assert.match(D.dayLine('2027-01-04', '2027-01-03'), /^That is 1 day from today\. It is less than 90/); assert.equal(D.dayLine('2027-01-03', '2027-01-03'), 'Pick a day that is still ahead of you.');
});

test('ten-check: ten questions, a step under each, and no score that judges her', () => {
  const a = all.find(x => x.number === 21); assert.equal((a.html.match(/data-ten="/g) || []).length, 10); assert.equal((a.html.match(/data-ten-say hidden/g) || []).length, 10);
  for (let y = 0; y <= 10; y++) for (let n = 0; n + y <= 10; n++) assert.equal(D.checkLine(y, n, 10), checkLine(y, n, 10));
  assert.equal(checkLine(10, 0, 10), 'Yes to all 10. Now put a date on it.'); assert.equal(checkLine(3, 2, 10), '5 of 10 answered.');
  assert.ok(demos['ten-check']('ask | <b>? | x').includes('&lt;b&gt;?'));
  assert.equal(/track\([^)]*(input\.value|data-ans)/.test(read('public/guides.js')), false, 'nothing she picks is sent');
});
