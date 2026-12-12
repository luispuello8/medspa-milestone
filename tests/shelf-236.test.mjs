// Build 236 (the founder, December 12, 2026). Services, Facials: "niche should be leading, not cleanser, enzymes, mask";
// "it should say an est"; no made-up number ("dont use 60"); a calm card ("the title needs to stretch across the top",
// "illustration only needs to be removed", no link on the card, "the plus symbol in the middle with the money on the
// bottom"); four pills on a phone ("4 like anti aging then filter"). My Menu, Add a service: "services always has thing
// auto selected for me ... if i finish a service it should reset". The engine is not touched by any of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js'), K = require('../public/launch-guide-knowledge.js');
const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const words = read('../public/companion/components.js'), shelf = read('../public/companion/facial-discovery.js'), page = read('../public/companion/candle-01.js');
const css = read('../public/companion/candle-01.css'), add = read('../public/companion/menu-quick-add.js'), addCss = read('../public/companion/menu-finish.css');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function ui() { const w = {}; new Function('window', words)(w); return w.MMCompanionUI.create({ G, knowledge: K, esc, today: () => '2026-12-12', fmt: d => d, guide: () => ({}), recall: () => '', keep: () => {} }); }

test('a read retail price says est.; a price behind an account or a quote never gets a number', () => {
  const C = ui();
  assert.deepEqual(C.priceTag({ priceKind: 'retail', amount: 37 }), { big: '$37 est.', small: 'retail price' });
  assert.deepEqual(C.priceTag({ priceKind: 'account' }), { big: 'Pro price', small: 'with account', ask: true });
  assert.deepEqual(C.priceTag({ priceKind: 'account', amount: 60 }), { big: 'Pro price', small: 'with account', ask: true }, 'a stray number on an account price is not shown');
  assert.deepEqual(C.priceTag({ priceKind: 'quote' }), { big: 'Quote', small: 'needed', ask: true });
  assert.equal(C.offerPrice({ priceKind: 'account' }), 'Professional login for pricing', 'the founder\'s words in the notes sheet stay');
  assert.equal(C.offerPrice({ priceKind: 'retail', amount: 37 }), '$37 retail price. Professional pricing with your account');
});

test('nothing is estimated from other products, and the engine is the one Build 235 shipped', () => {
  assert.ok(G.VERSION.localeCompare('1.8.51', undefined, { numeric: true }) >= 0, 'engine 1.8.51 or later (1.8.52, Build 240, added the supplies part and changed nothing here)');
  for (const text of [words, shelf, page, read('../public/launch-guide.js')]) assert.ok(!/typical/i.test(text.replace(/typically/gi, '')), 'no "typical" estimate anywhere');
  const gated = K.brands.flatMap(b => b.offers || []).filter(o => o.priceKind === 'account');
  assert.ok(gated.length >= 50 && gated.every(o => o.amount == null), 'account prices in the library hold no number');
});

test('the row leads with her skin focus: four pills on a phone, one more on a wider screen', () => {
  assert.match(shelf, /\['acne','hydration','aging','brightening','barrier'\]\.filter\(f=>focuses\.includes\(f\)\)/, 'her order: Acne, Hydration, Wrinkles, then the rest');
  assert.match(shelf, /const room = byFocus \? \(wide \? 4 : narrow \? 2 : 3\) : \(wide \? 3 : 2\);/);
  assert.match(shelf, /action\(id\?components\.focusLabel\(id\):'All','facial-focus',id,\{pressed:id===focus\}\)/);
  assert.match(shelf, /shortcuts\.reduce\(\(n,id\)=>n\+label\(id\)\.length,0\)>\(narrow\?13:21\)/, 'a long name takes the room of two on a phone');
  assert.match(shelf, /<span>Type<\/span>/, 'a product type she picked shows as a pill');
  assert.match(page, /function setFocus\(value\)/);
  assert.match(css, /@media \(max-width:479px\) \{\n  :is\(#app,#layers\) \[data-category-filter\]\.fd-by-focus \{gap:clamp/);
});

test('the product card is calm: name and line, niche pill, price at the foot, plus half way down, no caption, no link', () => {
  const card = shelf.slice(shelf.indexOf("return '<article class=\"fd-catalog-card fd-card-b\">"), shelf.indexOf("return '<article class=\"fd-catalog-card'+(swap"));
  assert.ok(card.length > 400, 'the card is found');
  assert.ok(!/fd-art-caption|visualLabel/.test(card), '"Illustration only" is off the card');
  assert.ok(!/<a /.test(card) && !/href=/.test(card), 'no link on the card');
  const order = ['class="fd-inspect"', 'class="fd-tags"', 'class="fd-price-tag', 'class="fd-plus"'].map(x => card.indexOf(x));
  assert.ok(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])), 'notes, then pill, then price, then plus');
  assert.match(card, /\(i===0&&focus\?focus\+' · ':''\)\+\(kindLabels\[t\]\|\|t\)|tags\+/, 'the pill row is on the card');
  assert.match(shelf, /\(i===0&&focus\?focus\+' · ':''\)\+\(kindLabels\[t\]\|\|t\)/, 'the pill leads with the niche');
  assert.match(css, /\.fd-card-b > \.fd-plus \{grid-column:2;grid-row:1 \/ span 3;align-self:center;\}/, 'the plus sits half way down the right edge');
  assert.match(css, /\.fd-card-b > \.fd-price-tag \{grid-column:1;grid-row:3;/, 'the price is the last row');
  assert.ok(!/fd-account-line|is-link/.test(css + shelf), 'no banner and no link styles');
  /* The words about the picture and the maker's own page stay one tap away, in the notes sheet. */
  const notes = read('../public/companion/candle-01-views.js');
  assert.match(notes, /visualLabel\(o\)/); assert.match(notes, /source\(o\.source,'Official product page',o\.checkedOn\)/);
});

test('Add a service opens clean: a treatment already on her menu is not drawn as picked, and sits last', () => {
  assert.match(add, /aria-pressed="'\+Boolean\(!saved && draft && draft\.service === family\.id && draft\.preset === t\)\+'"/, 'only the one she is on is picked');
  assert.match(add, /presets = \[\.\.\.all\.filter\(t => !onMenu\(t\)\), \.\.\.all\.filter\(onMenu\)\];/, 'the ones she can still add come first');
  assert.match(add, /if \(b\.dataset\.saved\) removeSaved\(b\.dataset\.saved\);/, 'a tap on one already on her menu still asks first');
  assert.match(add, /<small>On your menu<\/small>/);
  assert.match(addCss, /\.md-add \.md-names button\[data-name\]\[data-saved\]\{background:#f5f0e7/);
});

test('no em dash in what Build 236 added', () => {
  for (const text of [words, shelf, page, css, add, addCss]) for (const line of text.split('\n')) if (/Build 236/.test(line)) assert.ok(!line.includes('\u2014'), line.slice(0, 80));
});
