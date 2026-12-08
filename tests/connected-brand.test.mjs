/* Her brand colours and her logo decision (engine 1.8.35, plan format 15, Build 140). The Branding screen (ChatGPT's
   One Focus preview) lets her tap her colours and upload her logo. The engine keeps the colour codes in her plan and
   says what she decided about her logo. The logo file is never in the plan: it stays on her device. The founder
   approved both for the test site on December 7. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, clone, guide, begin, lockedMenu } from './fixtures/connected-lib.mjs';

const WINE = '#562B40', SAGE = '#AFB59B';

test('before she picks anything: no colours, the looks the guide offers, and an undecided logo', () => {
  const b = guide(begin()).brand;
  assert.deepEqual(b.colors, []);
  assert.equal(b.max, 6);
  assert.equal(b.feel, '');
  assert.ok(b.palettes.length >= 3);
  for (const p of b.palettes) {
    assert.ok(p.id && p.label && p.chosen === false);
    assert.equal(p.colors.length, 4);
    for (const c of p.colors) assert.match(c, /^#[0-9A-F]{6}$/);
  }
  assert.deepEqual(b.logo, { step: 'dec:logo', choice: '', label: '', decided: false, keeps: 'device' });
  assert.deepEqual(guide(begin()).parts.errors, []);
});

test('her colours are saved in order, in capitals, without repeats, and nothing else in her plan changes', () => {
  const p = lockedMenu(), q = G.setBrandColors(p, K, ['#562b40', SAGE, WINE]);
  assert.deepEqual(guide(q).brand.colors, [WINE, SAGE]);
  assert.deepEqual(q.ext.brand, { colors: [WINE, SAGE] });
  const rest = x => { const c = clone(x); if (c.ext) { delete c.ext.brand; if (!Object.keys(c.ext).length) delete c.ext; } delete c.v; delete c.format; return c; };
  assert.deepEqual(rest(q), rest(p));
  assert.deepEqual(guide(q).parts.errors, []);
  assert.equal(guide(JSON.parse(JSON.stringify(q))).brand.colors.length, 2, 'they survive a reload');
});

test('at most six colours are kept, and an empty list takes them away', () => {
  const many = ['#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777', '#888888'];
  const q = G.setBrandColors(lockedMenu(), K, many);
  assert.deepEqual(guide(q).brand.colors, many.slice(0, 6));
  const none = G.setBrandColors(q, K, []);
  assert.deepEqual(guide(none).brand.colors, []);
  assert.ok(!(none.ext && none.ext.brand), 'nothing is kept once she clears them');
});

test('anything that is not a list of colour codes changes nothing', () => {
  const q = G.setBrandColors(lockedMenu(), K, [WINE]);
  for (const bad of ['#562B40', null, undefined, 7, {}, ['wine'], [WINE, 'rgb(1,2,3)'], ['#FFF'], [WINE, 12], ['#562B4G'], ['<b>#562B40</b>']]) {
    assert.deepEqual(guide(G.setBrandColors(q, K, bad)).brand.colors, [WINE], JSON.stringify(bad));
  }
});

test('a damaged slice keeps only what is a colour code', () => {
  const p = lockedMenu();
  p.ext = Object.assign({}, p.ext, { brand: { colors: [WINE, 'javascript:alert(1)', 4, SAGE.toLowerCase()], logo: 'data:image/png;base64,AAAA', note: 'my words' } });
  const g = guide(p);
  assert.deepEqual(g.brand.colors, [WINE, SAGE]);
  assert.deepEqual(G.normalize(p).ext.brand, { colors: [WINE, SAGE] }, 'a logo or a note put in the slice is dropped');
});

test('the plan level is 15 only once she has a colour, and the copy that leaves her device holds colour codes only', () => {
  assert.equal(G.FORMAT, 15);
  const p = lockedMenu();
  assert.ok(p.v < 15, 'a plan without colours keeps its level');
  const q = G.setBrandColors(p, K, [WINE, SAGE]);
  assert.equal(q.v, 15);
  assert.equal(G.setBrandColors(q, K, []).v, p.v, 'and goes back when she clears them');
  const out = G.shareable(q);
  assert.deepEqual(out.ext.brand, { colors: [WINE, SAGE] });
  assert.doesNotMatch(JSON.stringify(out), /data:image|logo-file|blob:/);
});

test('the look she picked is marked, and her own colours do not change that decision', () => {
  const look = guide(begin()).brand.palettes[1];
  const p = G.choose(lockedMenu(), K, 'dec:brand-feel', look.id, D);
  const b = guide(G.setBrandColors(p, K, [WINE])).brand;
  assert.equal(b.feel, look.id);
  assert.deepEqual(b.palettes.filter(x => x.chosen).map(x => x.id), [look.id]);
  assert.deepEqual(b.colors, [WINE]);
  assert.equal(guide(G.choose(p, K, 'dec:brand-feel', 'other', D, 'Plum and cream')).brand.feel, '', 'her own colours are not one of the looks');
});

test('her logo decision is read from the roadmap decision, and the file is never in the plan', () => {
  const p = lockedMenu();
  const own = G.choose(p, K, 'dec:logo', 'other', D, '', 'Waiting on the final file');
  assert.deepEqual(guide(own).brand.logo, { step: 'dec:logo', choice: 'other', label: 'I already have one', decided: true, keeps: 'device' });
  assert.equal(guide(own).roadmap.items.find(i => i.id === 'dec:logo').done, true, 'uploading her own logo finishes the step');
  const simple = guide(G.choose(p, K, 'dec:logo', 'simple', D)).brand.logo;
  assert.deepEqual([simple.choice, simple.label, simple.decided], ['simple', 'Make a simple one', true]);
  // Her note is the decision's own detail: on her device it is there, in the copy that leaves it is not.
  assert.equal(own.decisions['dec:logo'].detail, 'Waiting on the final file');
  assert.equal(G.shareable(own).decisions['dec:logo'].detail, undefined);
  assert.doesNotMatch(JSON.stringify(own), /data:image|blob:/);
});
