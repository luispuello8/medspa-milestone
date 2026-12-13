// Build 248: ChatGPT's illustrated To open (branch chatgpt/illustrated-money-brand-opening), integrated by Claude.
// The branch's money-ledger.js held its own edited copy followed by a second, older copy of the whole screen, with one
// line cut mid-string between them, so the Money screen could not load. These tests keep that from coming back and
// hold the integration choices: Build 247's Monthly cards stay, To open gets one picture per category. Nothing is saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
const ledger = read('../public/companion/money-ledger.js');
const code = ledger.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/mg, '');

test('the Money screen parses and holds one copy of itself', () => {
  assert.doesNotThrow(() => new vm.Script(ledger, { filename: 'money-ledger.js' }));
  for (const once of ["const FOLDS='mm-money-folds-v2'", 'function donut(', 'function thumb(', 'function categoryThumb(', '})(window.MMConnected);'])
    assert.equal(ledger.split(once).length - 1, 1, once + ' appears once');
  assert.doesNotMatch(code, /\bpeek\b/, 'the folded picture strip is gone everywhere, so nothing refers to it');
});

test('To open shows one picture per category; Monthly keeps the Build 247 cards', () => {
  // Since Build 249 To open and Monthly share one picture function (categoryThumb, approved art first).
  assert.match(ledger, /ml-opening-group[^\n]*<summary>'\+categoryThumb\(group\.key\)\+'<span class="ml-g-title">'\+chap/, 'To open category cards carry their picture');
  assert.match(ledger, /class="ml-group ml-monthly-group" data-ledger-group[^\n]*categoryThumb\(group\.key\)/, 'Monthly cards are the approved Build 247 ones');
  assert.match(ledger, /ml-variable-group[^\n]*Treatment supplies/, 'per-visit supplies stay apart from monthly bills');
  assert.match(ledger, /'Monthly overhead'/);
  for (const name of ['business', 'digital', 'equipment', 'skincare', 'space', 'vendors'])
    assert.ok(existsSync(new URL('../public/images/money/' + name + '.webp', import.meta.url)), name + ' picture ships');
});

test('a category with no amount yet says what to add, and a known $0 still shows its sum', () => {
  assert.match(ledger, /\(group\.total \|\| \(!group\.missing && group\.lines\.some\(l=>l\.amount!==null\)\)\)\?'<span class="ml-g-sum">'/, 'since Build 249 (PR #118): a known sum needs a known amount');
  assert.match(ledger, /'<span class="ml-g-sum is-add">'\+\(group\.missing\?group\.missing\+' to add':''\)/);
});

test('a brand opening line opens the supplier quote sheet; nothing about prices is invented', () => {
  assert.match(ledger, /const brand=id\.startsWith\('vision:brand:'\);/);
  assert.match(ledger, /field\(brand\?'Supplier quote \(\$\)':'Confirmed price','price'/);
  assert.doesNotMatch(ledger, /\$1,537|\$1,937|\$2,087|\$800|\$950/, 'mockup and fixture figures never appear on screen');
  assert.doesNotMatch(ledger, /—/, 'no em dashes');
});

test('Build 248 ships the new screen files and the engine of Build 247', () => {
  const page = read('../public/companion.html');
  assert.ok(Number(page.match(/money-ledger\.js\?v=(\d+)/)[1]) >= 248, 'the Money screen is loaded at Build 248 or later');
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 248);
  assert.ok(b && b.engine === '1.8.53', 'the manifest has Build 248 on engine 1.8.53 (no engine change in this build)');
});
