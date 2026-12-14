/* Build 256 (Lu, December 13, 2026): a pick in Services goes into the bar like a cart, and the bar says what happened.
   The message that covered the bar is gone. Screen only: the walk in a real browser is the proof of the motion. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const js = read('public/companion/candle-01.js'), css = read('public/companion/candle-01.css');

test('adding or removing in Services tells the bar, never a message on top of it', () => {
  assert.doesNotMatch(js, /host\.toast\([^)]*added to your vision/, 'an add never covers the bar (a removal with Undo keeps its message)');
  assert.equal(js.split('tellDock(').length - 1, 4, 'the helper and its three callers');
  assert.match(js, /if\(!button \|\| !status \|\| !button\.getClientRects\(\)\.length\)\{host\.toast\(text\);return\}/, 'with no bar on screen the usual message still shows');
});

test('the bar says what was added, then invites her on, then shows her count again', () => {
  assert.match(js, /'✓ '\+name\+' added'/);
  assert.match(js, /'Done\? '\+\(root\.matchMedia\?\.\('\(hover: hover\) and \(pointer: fine\)'\)\.matches\?'Click':'Tap'\)\+' here to continue'/);
  assert.match(js, /button\.dataset\.direction!=='forward'\)\{rest\(\);return\}/, 'no invitation when the bar leads back');
  assert.match(js, /const shown=dockNote\|\|detail\+reviewHint;/, 'a redraw keeps the note in view');
  assert.match(js, /status\.setAttribute\('aria-live','polite'\)/);
});

test('motion is optional: reduced motion gets the words without the dot or the hop', () => {
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.mmv-fly \{[^}]*pointer-events:none/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\) \{\.mmv-vision-pill\.is-nudge img \{animation:none;\}\}/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\) \{\.mmv-vision-pill\.is-added \{animation:none;\}\}/);
});

test('Build 256 loads the new files fresh and changes no engine', () => {
  const page = read('public/companion.html'), b = JSON.parse(read('release-manifest.json')).builds.find(x => x.build === 256);
  for (const src of ['/companion/candle-01.js?v=', '/companion/candle-01.css?v=']) assert.ok(Number(page.split(src)[1].split('"')[0]) >= 256, src);
  assert.ok(b && b.engine === '1.8.55');
  assert.doesNotMatch(JSON.stringify(b), /—/);
});

test('Ember\'s tip is a slim strip with a small close button that still says what it does', () => {
  const guide = read('public/companion/ember-guidance.js'), views = read('public/companion/candle-01-views.js');
  assert.match(guide, /class="ember-note ember-note--slim"/);
  assert.match(guide, /class="mmv-text ember-note-x" data-v-action="dismiss-tip"/);
  assert.match(guide, /aria-label="Dismiss this tip">×<\/button>/);
  assert.match(css, /\.ember-note--slim img \{width:26px;height:26px;\}/);
  assert.match(css, /\.ember-note--slim \.ember-note-x \{[^}]*width:40px;min-height:40px/);
  assert.match(views, /'Pick what you’ll open with\. Products and prices come next\.'/);
});
