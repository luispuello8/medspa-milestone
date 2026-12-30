// Build 358: guide 014 is a draft for Luis to read. It is the first Transformation post, drafted from ChatGPT's plan
// for January 4 to 10, 2027, with two pictures from Luis's own footage. Nothing here is live until Luis approves it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDES } from '../server/guides-data.mjs';
import { isLive } from '../server/guides-core.mjs';
import { handleGuides } from '../server/guides.mjs';

const SLUG = 'we-cleared-a-corner-of-our-basement';
const find = slug => GUIDES.articles.find(a => a.slug === slug);
const body = slug => readFileSync(new URL('../content/guides/' + slug + '.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const media = JSON.parse(readFileSync(new URL('../content/media/manifest.json', import.meta.url), 'utf8'));
const site = { PLAN_ORIGIN: 'https://medspamilestone.com', ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
const get = path => handleGuides(new Request('https://medspamilestone.com' + path), site, new URL('https://medspamilestone.com' + path));

test('guide 014 is a Transformation draft that Luis has not approved', () => {
  const a = find(SLUG);
  assert.ok(a, 'the guide is in the library');
  assert.deepEqual([a.id, a.pillar, a.status, a.approval], ['MSM-014', 'transformation', 'draft', null]);
  assert.equal(isLive(a, Date.parse('2027-02-01T00:00:00-05:00')), false, 'a draft never opens by date alone');
});

test('the draft is hidden on the website, at its address and in the list', async () => {
  const page = await get('/guides/' + SLUG);
  assert.equal(page.status, 404);
  const list = await (await get('/guides')).text();
  assert.equal(list.includes(SLUG), false);
});

test('its two pictures come from the media manifest, are owned, and wait for approval with the post', () => {
  const text = body(SLUG);
  for (const id of ['basement-corner-before', 'basement-corner-after']) {
    assert.ok(text.includes(':::figure ' + id), id + ' is in the post');
    const m = media[id];
    assert.equal(m.rights, 'owned');
    assert.equal(m.approved, false, 'approved together with the post, not before');
    assert.ok(m.alt.length >= 10 && m.alt.length <= 140);
    assert.ok(m.variants.length >= 2);
  }
});

test('the post offers the tape exercise in the article, and names no bed size of its own', () => {
  const text = body(SLUG);
  assert.ok(text.includes(':::checklist Your corner, in tape'));
  assert.equal(/\d+\s*(inches|inch|feet|foot|ft|cm)\b/i.test(text.slice(text.indexOf('---\n', 10))), false, 'no invented measurements');
  assert.equal(text.includes(':::app'), false, 'no app card: the room sketch step is not in the live app');
});

test('guide 014 asks one question from Luis, and sells nothing it cannot back up', () => {
  const a = find(SLUG);
  assert.equal(a.ask, 'What would you want to practice if you had one quiet corner?');
  const text = body(SLUG);
  assert.equal(/\$\s?\d/.test(text.slice(text.indexOf('---\n', 10))), false, 'a story post: no prices in it');
  assert.equal(text.includes('\u2014'), false, 'no em dashes');
});

test('guide 011 ends with one link to guide 012, in the story itself', () => {
  const text = body('my-first-client-was-my-wife').trimEnd();
  assert.ok(text.endsWith("If you're building around a full-time job too, [here's what you can get done on a lunch break](guide:open-your-suite-while-working-9-to-5)."));
  assert.equal((text.match(/\(guide:/g) || []).length, 1);
});
