// Build 271: the My Vendors row must size to its sheet, never to the window.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const suite = read('public/companion/road-suite.css'), work = read('public/companion/workspace.css');

test('the vendor row goes wide only when the My Vendors sheet is wide', () => {
  assert.match(work, /\.td-content\.su-suppliers\{container:vendors \/ inline-size\}/);
  for (const css of [suite, work]) {
    assert.match(css, /@container vendors \(min-width:640px\)\{\s*\.td-stock-row\.su-row\{grid-template-columns:/);
    assert.doesNotMatch(css, /@media\(min-width:\d+px\)\{\s*\.td-stock-row\.su-row\{/, 'no window-width rule for the vendor row');
  }
});

test('the page loads the corrected style sheets', () => {
  const page = read('public/companion.html');
  assert.match(page, /road-suite\.css\?v=271/);
  assert.ok(Number(/workspace\.css\?v=(\d+)/.exec(page)[1]) >= 271);
});
