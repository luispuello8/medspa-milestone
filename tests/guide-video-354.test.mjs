import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GUIDES } from '../server/guides-data.mjs';
import { renderBody, SITE } from '../server/guides-core.mjs';
import { handleGuides, reviewFilms } from '../server/guides.mjs';

/* A short film inside a guide (":::video <id>", facts in content/media/videos.json). It never plays by itself, its words can
   be read without playing it, and a film Luis has not approved never reaches the website. */
const at = p => new URL('../' + p, import.meta.url);
const read = p => readFileSync(at(p), 'utf8');
const VIDEOS = JSON.parse(read('content/media/videos.json'));
const FILM = { file: 'videos/guides/x.mp4', poster: 'images/guides/video/x.jpg', width: 720, height: 900, status: 'review', title: 'Rent "math" <fast>', caption: 'Twenty seconds.', note: 'One shot is drawn.', read: [['0s', 'First & foremost'], ['4s', 'Second']] };
const body = (text, videos) => renderBody({ body: text, sources: [] }, { videos });
const SLUG = 'how-many-facials-to-cover-suite-rent';
const page = async origin => {
  const url = new URL(origin + '/guides/' + SLUG);
  const r = await handleGuides(new Request(url), { PLAN_ORIGIN: origin, ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } }, url);
  return { status: r.status, html: await r.text() };
};

test('a film has controls, never plays by itself and loads nothing until she taps', () => {
  const r = body('Before.\n\n:::video f\n:::\n\nAfter.', { f: FILM });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.videos, ['f']);
  const tag = r.html.match(/<video[^>]*>/)[0];
  for (const need of ['controls', 'playsinline', 'preload="none"', 'width="720"', 'height="900"', 'poster="/images/guides/video/x.jpg"']) assert.ok(tag.includes(need), need);
  assert.doesNotMatch(tag, /autoplay|loop|muted/);
  assert.match(r.html, /<source src="\/videos\/guides\/x\.mp4" type="video\/mp4">/);
  assert.match(tag, /aria-label="Rent &quot;math&quot; &lt;fast&gt;"/);
});

test('"Read the video" says everything in order, without playing', () => {
  const r = body(':::video f\n:::', { f: FILM });
  const read = r.html.match(/<details class="g-video-read">[\s\S]*<\/details>/)[0];
  assert.match(read, /<summary>Read the video<\/summary>/);
  assert.ok(read.indexOf('First &amp; foremost') > 0 && read.indexOf('First &amp; foremost') < read.indexOf('Second'));
  assert.equal((read.match(/<li>/g) || []).length, 2);
  assert.match(read, /One shot is drawn\./);
  assert.match(r.html, /<p class="g-video-off" hidden>/);
});

test('a film in review is marked, and only an approved film is plain', () => {
  const review = body(':::video f\n:::', { f: FILM }).html, approved = body(':::video f\n:::', { f: { ...FILM, status: 'approved' } }).html;
  assert.ok(review.startsWith('<!--g-video-review-->') && review.endsWith('<!--/g-video-review-->'));
  assert.match(review, /Review cut\. Not on the website\./);
  assert.doesNotMatch(approved, /g-video-review|Review cut|is-review/);
  assert.equal(reviewFilms('a' + review + 'b', true), 'ab');
  assert.equal(reviewFilms('a' + review + 'b', false), 'a' + review + 'b');
  assert.equal(reviewFilms('a' + approved + 'b', true), 'a' + approved + 'b');
});

test('an unknown film, or the same film twice, is a problem', () => {
  assert.match(body(':::video nope\n:::', {}).problems.join(' '), /not in content\/media\/videos\.json/);
  assert.match(body(':::video f\n:::\n\n:::video f\n:::', { f: FILM }).problems.join(' '), /used twice/);
});

test('the rent film sits at the end of the math section, once', () => {
  const md = read('content/guides/' + SLUG + '.md');
  assert.equal(md.split(':::video ').length - 1, 1);
  const i = md.indexOf(':::video film-004');
  assert.ok(md.indexOf('## The math, one step at a time') < i && i < md.indexOf('## Find your rent on this table'));
  assert.ok(md.indexOf(':::ember') < i, 'after the note that closes the section');
});

test('the website never shows a film in review; a preview does', async () => {
  const live = await page(SITE), preview = await page('https://test.medspamilestone.com');
  assert.equal(live.status, 200);
  assert.equal(VIDEOS['film-004'].status, 'review', 'Luis has not approved this film');
  assert.doesNotMatch(live.html, /g-video|\.mp4|Read the video/);
  assert.equal(preview.html.split('<figure class="g-video').length - 1, 1);
  assert.match(preview.html, /Read the video/);
  assert.match(live.html, /Find your rent on this table/);
});

test('every film on file is whole: its bytes, its picture, its words, its status', () => {
  for (const [id, v] of Object.entries(VIDEOS)) {
    assert.ok(existsSync(at('public/' + v.file)), id + ' file');
    assert.ok(existsSync(at('public/' + v.poster)), id + ' poster');
    assert.equal(createHash('sha256').update(readFileSync(at('public/' + v.file))).digest('hex'), v.sha256, id + ' matches the handoff');
    assert.ok(['review', 'approved'].includes(v.status));
    if (v.status === 'approved') assert.ok(v.approval && v.approval.by && v.approval.date, id + ' has a recorded yes');
    assert.ok(v.read.length >= 3 && v.title && v.caption);
    const words = [v.title, v.caption, v.note || '', ...v.read.map(r => r[1])].join(' ');
    assert.doesNotMatch(words, /[\u2014\u2013]/, 'no long dashes');
    assert.ok(GUIDES.articles.some(a => a.slug === v.guide), id + ' belongs to a guide');
  }
});

test('the look: at most 420 wide, always 4:5, and the page script never starts a film', () => {
  const css = read('public/guides.css'), js = read('public/guides.js');
  assert.match(css, /\.g-video\{margin:32px auto;max-width:420px\}/);
  assert.match(css, /\.g-video video\{[^}]*aspect-ratio:4\/5/);
  assert.doesNotMatch(js, /\.play\(\)|autoplay/);
  assert.match(js, /guide_video_play/);
});
