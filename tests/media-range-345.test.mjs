// Build 345: the homepage video is answered in pieces when a phone asks for pieces. iPhones need this to play a video;
// Cloudflare's file store answers every such request with the whole file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEDIA_PATHS, isMediaPath, readRange, handleMedia } from '../server/media-range.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const FILE = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
const store = { calls: [], fetch(req) { this.calls.push(req); return Promise.resolve(new Response(req.method === 'HEAD' ? null : FILE, { status: 200, headers: { 'Content-Type': 'video/mp4', ETag: '"abc"', 'Cache-Control': 'public, max-age=0, must-revalidate' } })); } };
const ask = (headers = {}, method = 'GET') => handleMedia(new Request('https://medspamilestone.com/luis-files/ruby-suite.mp4', { method, headers }), { ASSETS: store });
const body = async res => new Uint8Array(await res.arrayBuffer());

test('only the homepage video files take this path, and each one is in the site', () => {
  assert.deepEqual(MEDIA_PATHS, ['/luis-files/ruby-suite.mp4', '/luis-files/ruby-suite.webm']);
  assert.ok(isMediaPath('/luis-files/ruby-suite.mp4')); assert.ok(!isMediaPath('/luis-files/luis-profile.webp')); assert.ok(!isMediaPath('/luis'));
  const home = read('public/luis.html');
  for (const path of MEDIA_PATHS) { assert.ok(home.includes('src="' + path + '"'), path + ' is on the page'); assert.ok(readFileSync(new URL('../public' + path, import.meta.url)).length > 100000, path); }
});

test('with no piece asked for, the whole file comes back and says pieces are welcome', async () => {
  const res = await ask();
  assert.equal(res.status, 200); assert.equal(res.headers.get('Accept-Ranges'), 'bytes'); assert.equal(res.headers.get('Content-Type'), 'video/mp4');
  assert.equal((await body(res)).length, 1000);
});

test('the first two bytes, as an iPhone asks before it plays anything', async () => {
  const res = await ask({ Range: 'bytes=0-1' });
  assert.equal(res.status, 206); assert.equal(res.headers.get('Content-Range'), 'bytes 0-1/1000'); assert.equal(res.headers.get('Content-Length'), '2');
  assert.equal(res.headers.get('Accept-Ranges'), 'bytes'); assert.equal(res.headers.get('Content-Type'), 'video/mp4'); assert.equal(res.headers.get('ETag'), '"abc"');
  assert.deepEqual([...await body(res)], [0, 1]);
});

test('a piece from the middle, to the end, and the last bytes', async () => {
  let res = await ask({ Range: 'bytes=100-199' });
  assert.equal(res.status, 206); assert.equal(res.headers.get('Content-Range'), 'bytes 100-199/1000');
  const piece = await body(res); assert.equal(piece.length, 100); assert.equal(piece[0], 100); assert.equal(piece[99], 199);
  res = await ask({ Range: 'bytes=900-' });
  assert.equal(res.headers.get('Content-Range'), 'bytes 900-999/1000'); assert.equal((await body(res)).length, 100);
  res = await ask({ Range: 'bytes=-10' });
  assert.equal(res.headers.get('Content-Range'), 'bytes 990-999/1000'); assert.equal((await body(res)).length, 10);
  res = await ask({ Range: 'bytes=990-5000' });
  assert.equal(res.status, 206); assert.equal(res.headers.get('Content-Range'), 'bytes 990-999/1000');
});

test('a piece past the end is refused with the file’s size', async () => {
  const res = await ask({ Range: 'bytes=1000-1100' });
  assert.equal(res.status, 416); assert.equal(res.headers.get('Content-Range'), 'bytes */1000');
});

test('anything that is not one plain range gets the whole file', async () => {
  for (const range of ['bytes=0-1,5-9', 'items=0-1', 'bytes=abc', 'bytes=-']) {
    const res = await ask({ Range: range });
    assert.equal(res.status, 200, range); assert.equal(res.headers.get('Content-Length'), '1000', range); assert.equal((await body(res)).length, 1000, range);
  }
});

test('a piece is only cut from the file she already has part of', async () => {
  let res = await ask({ Range: 'bytes=0-9', 'If-Range': '"abc"' }); assert.equal(res.status, 206);
  res = await ask({ Range: 'bytes=0-9', 'If-Range': '"old"' }); assert.equal(res.status, 200); assert.equal((await body(res)).length, 1000);
});

test('a HEAD request for a piece gets the numbers and no bytes; other methods go to the store untouched', async () => {
  const res = await ask({ Range: 'bytes=0-9' }, 'HEAD');
  assert.equal(res.status, 206); assert.equal(res.headers.get('Content-Range'), 'bytes 0-9/1000'); assert.equal((await body(res)).length, 0);
  store.calls.length = 0; await ask({}, 'POST'); assert.equal(store.calls[0].method, 'POST');
});

test('the store is asked for the plain file, never with the phone’s own headers, when a piece is cut', async () => {
  store.calls.length = 0; await ask({ Range: 'bytes=0-1', 'If-None-Match': '"abc"' });
  assert.equal(store.calls.length, 1); assert.equal(store.calls[0].headers.get('Range'), null); assert.equal(store.calls[0].headers.get('If-None-Match'), null);
});

test('readRange reads what phones send', () => {
  assert.deepEqual(readRange('bytes=0-1', 10), { start: 0, end: 1 }); assert.deepEqual(readRange('bytes=5-', 10), { start: 5, end: 9 });
  assert.deepEqual(readRange('bytes=-3', 10), { start: 7, end: 9 }); assert.deepEqual(readRange('bytes=-30', 10), { start: 0, end: 9 });
  assert.equal(readRange('bytes=10-', 10), 'none'); assert.equal(readRange('bytes=5-2', 10), 'none'); assert.equal(readRange('bytes=-0', 10), 'none');
  assert.equal(readRange('', 10), null); assert.equal(readRange(null, 10), null);
});

test('the Worker sends these files down this path, on the website, the test site and the app', () => {
  const worker = read('server/plan-worker.mjs');
  assert.match(worker, /import \{ handleMedia, isMediaPath \} from "\.\/media-range\.mjs";/);
  assert.match(worker, /if\(isMediaPath\(path\)\)return handleMedia\(req,env\);/);
  for (const file of ['wrangler.jsonc', 'wrangler.plan-staging.jsonc', 'wrangler.app.jsonc']) {
    const first = /"run_worker_first":\s*\[([^\]]*)\]/.exec(read(file))[1];
    for (const path of MEDIA_PATHS) assert.ok(first.includes('"' + path + '"'), file + ' ' + path);
  }
});
