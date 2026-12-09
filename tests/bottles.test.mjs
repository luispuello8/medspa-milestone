// Build 163: our own bottles. A skincare product with no photo of its own is drawn as a bottle in its line's tones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const w = {};
new Function('window', read('public/companion/bottles.js'))(w);
const B = w.MMBottles;
const library = JSON.parse(read('knowledge/research/library.json'));

test('each kind of product has its own shape; toners and activators are the tall bottle', () => {
  assert.deepEqual(B.look({category: 'toner', name: 'Calming Toner'}), ['bottle', 'light']);
  assert.deepEqual(B.look({category: 'activator', name: 'Cocoa Enzyme Activator'}), ['bottle', 'light']);
  assert.equal(B.look({category: 'serum', name: 'Peptide Serum', quantity: {amount: 1, unit: 'oz'}})[0], 'dropper');
  assert.equal(B.look({category: 'mask', name: 'Soothing Clay Mask'})[0], 'jar');
  assert.equal(B.look({category: 'cleanser', name: 'Vitamin Veil Cleansing Oil'})[0], 'pump');
  assert.equal(B.look({category: 'spf', name: 'Mineral Matte SPF 28'})[0], 'tube-slim');
  assert.equal(B.look({category: 'serum', name: 'Body serum', quantity: {amount: 200, unit: 'ml'}})[0], 'pump', 'ml counts as size');
  // A line's own shapes from the approved mockup: Face Reality serums are slim tubes.
  assert.equal(B.look({category: 'serum', name: 'Salicylic+ serum', brand: 'brand:face-reality'})[0], 'tube-slim');
});

test('a line keeps its tones; Face Reality and Circadia carry the mockup tones, others one house palette every time', () => {
  assert.equal(B.tonesOf('brand:circadia').dark[0], '#2C4767');
  assert.equal(B.tonesOf('brand:face-reality').alt[0], '#C9D1EB');
  assert.deepEqual(B.tonesOf('brand:cosmedix'), B.tonesOf('brand:cosmedix'));
  assert.ok(B.tonesOf('') && B.tonesOf(undefined).main, 'her own product without a brand still has tones');
});

test('every skincare product in the library draws, with no words and no images inside', () => {
  const skin = library.products.filter(p => p.category);
  assert.ok(skin.length > 300);
  for (const p of skin) {
    const svg = B.svg(p);
    assert.match(svg, /^<svg class="mmv-bottle"[^>]*aria-hidden="true"/, p.id);
    assert.doesNotMatch(svg, /<text|<image|href=/, p.id);
  }
});

test('equipment and kits are not drawn as bottles', () => {
  assert.equal(B.svg({kind: 'system', category: 'serum'}), '');
  assert.equal(B.svg({category: 'tool', name: 'Fan brush'}), '');
  assert.equal(B.svg({name: 'Sample kit'}), '');
});
