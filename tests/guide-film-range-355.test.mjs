// Build 355: a film inside a guide is answered in pieces when a phone asks for pieces.
// iPhones do not play a video from a server that answers such a request with the whole file (see Build 345).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDE_FILM, isMediaPath, handleMedia } from '../server/media-range.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
// The page asks for a film at '/' + its file, as videos.json names it.
const films = Object.values(JSON.parse(read('content/media/videos.json'))).map(film => '/' + film.file);
const FILE = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
const store = { fetch: req => Promise.resolve(new Response(req.method === 'HEAD' ? null : FILE, { status: 200, headers: { 'Content-Type': 'video/mp4', ETag: '"abc"' } })) };

test('every film in a guide takes the path that answers in pieces', () => {
  assert.ok(films.length >= 5);
  for (const path of films) { assert.match(path, GUIDE_FILM); assert.ok(isMediaPath(path), path); }
});

test('nothing else under that folder does, and nothing outside it', () => {
  for (const path of ['/videos/guides/', '/videos/guides/a.webm', '/videos/guides/a/b.mp4', '/videos/guides/A.mp4', '/videos/guides/a.mp4/x', '/videos/a.mp4', '/guides/a.mp4', '/images/guides/video/a.jpg']) {
    assert.ok(!isMediaPath(path), path);
  }
});

test('an iPhone asking for the first two bytes of a film gets just those', async () => {
  const res = await handleMedia(new Request('https://medspamilestone.com' + films[0], { headers: { Range: 'bytes=0-1' } }), { ASSETS: store });
  assert.equal(res.status, 206); assert.equal(res.headers.get('Content-Range'), 'bytes 0-1/1000');
  assert.equal(res.headers.get('Accept-Ranges'), 'bytes'); assert.equal(res.headers.get('Content-Type'), 'video/mp4');
  assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], [0, 1]);
});

test('the website and the test site send film requests to the Worker first', () => {
  for (const file of ['wrangler.jsonc', 'wrangler.plan-staging.jsonc', 'wrangler.plan-staging.example.jsonc']) {
    const first = /"run_worker_first":\s*\[([^\]]*)\]/.exec(read(file))[1];
    assert.ok(first.includes('"/videos/guides/*"'), file);
  }
});

test('the app does not serve guides, so its settings are unchanged', () => {
  const first = /"run_worker_first":\s*\[([^\]]*)\]/.exec(read('wrangler.app.jsonc'))[1];
  assert.ok(!first.includes('/guides'), 'no guide paths on the app');
});
