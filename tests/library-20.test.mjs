// Library 20 and engine 1.8.51 (the founder, December 12, 2026: "a provider works in these focuses, acne, hydration,
// brightening, not by cleansers ... our data base needs to upgrade"). A product says what it is for on the skin in one
// or two focuses, "barrier" among them; it may carry a plain line of ours for its card and where she uses it. The
// engine passes these on. A price without a number is still never a zero.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { validateLibrary, joinLibrary, FOCUS, USAGE_ROLES } from '../scripts/library.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const LIBRARY = JSON.parse(readFileSync(new URL('../knowledge/research/library.json', import.meta.url), 'utf8'));
const CONTEXT = { ledgerIds: new Set(K.catalog.records.map(r => r.id)), services: new Set(K.services.map(s => s.id)), treatments: new Map(K.treatments.map(t => [t.id, t.service])), needs: new Set(K.needs.map(n => n.id)) };
const D = '2026-12-12';
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const plan = () => G.setIntent(G.begin({ openingDate: G.addDays(D, 98) }, D), K, 'skin', 'open', D);
const shelf = (k = K) => G.discover({ knowledge: k, asOf: D, progress: plan(), answers: A }, { service: 'skin', approaches: ['hands-on'] }).items;
const clone = v => JSON.parse(JSON.stringify(v));
const BARRIER_CLEANSER = 'prod:face-reality-barrier-balance-creamy-cleanser', GEL = 'prod:face-reality-ultra-gentle-cleanser';
const rejects = (change, pattern) => { const lib = clone(LIBRARY); change(lib.products.find(p => p.id === GEL)); assert.match(validateLibrary(lib, CONTEXT).errors.join(' | '), pattern); };

test('the library is valid, and "barrier" stands only where the maker names the skin barrier', () => {
  assert.deepEqual(validateLibrary(LIBRARY, CONTEXT), { valid: true, errors: [] });
  assert.ok(FOCUS.includes('barrier'));
  const tagged = LIBRARY.products.filter(p => (p.focus || []).includes('barrier'));
  assert.equal(tagged.length, 9);
  for (const p of tagged) assert.match(p.name + ' ' + p.for, /barrier/i, p.name);
  /* Every product whose maker's words name the barrier carries it: none was left out by hand. */
  const said = LIBRARY.products.filter(p => p.kind === 'item' && /barrier/i.test(p.name + ' ' + (p.for || '')));
  assert.deepEqual(said.map(p => p.id).sort(), tagged.map(p => p.id).sort());
  /* The product's own name leads: "Barrier Balance Creamy Cleanser" is barrier first, its line's acne second. */
  assert.deepEqual(LIBRARY.products.find(p => p.id === BARRIER_CLEANSER).focus, ['barrier', 'acne']);
});

test('a focus is one or two different ones, and "general" stands alone', () => {
  rejects(p => { p.focus = ['acne', 'hydration', 'barrier']; }, /focus is one or two different ones/);
  rejects(p => { p.focus = ['acne', 'acne']; }, /focus is one or two different ones/);
  rejects(p => { p.focus = ['general', 'acne']; }, /general stands alone/);
  rejects(p => { p.focus = ['wrinkles']; }, /focus must be from/);
  const lib = clone(LIBRARY); lib.products.find(p => p.id === GEL).focus = ['acne', 'barrier'];
  assert.equal(validateLibrary(lib, CONTEXT).valid, true, 'two different ones are fine');
});

test('a plain summary and a usage role are optional, checked, and passed on by the compile', () => {
  assert.deepEqual(USAGE_ROLES, ['backbar', 'retail', 'both']);
  rejects(p => { p.usageRole = 'shelf'; }, /usageRole must be backbar, retail or both/);
  rejects(p => { p.summary = 'x'.repeat(81); }, /summary must be text of at most 80/);
  rejects(p => { p.summary = 'The best gel wash — for everyone'; }, /summary (uses an em dash|makes a claim)/);
  rejects(p => { p.summary = 'Guaranteed to clear skin'; }, /summary makes a claim we do not make/);
  const lib = clone(LIBRARY); Object.assign(lib.products.find(p => p.id === GEL), { summary: 'A gentle gel wash for skin that breaks out', usageRole: 'both' });
  assert.equal(validateLibrary(lib, CONTEXT).valid, true);
  const offer = joinLibrary(lib).brands.flatMap(b => b.offers || []).find(o => o.id === GEL);
  assert.equal(offer.summary, 'A gentle gel wash for skin that breaks out');
  assert.equal(offer.usageRole, 'both');
  assert.equal(offer.for, LIBRARY.products.find(p => p.id === GEL).for, 'the maker\'s line stays beside it');
});

test('the shelf gives each product its focus, a summary (empty until the library has one) and a usage role (backbar unless it says)', () => {
  assert.ok(G.VERSION.localeCompare('1.8.51', undefined, { numeric: true }) >= 0, 'engine 1.8.51 or later (1.8.52, Build 240, added the supplies part and changed nothing here)');
  const items = shelf();
  const barrier = items.find(i => i.id === BARRIER_CLEANSER);
  assert.deepEqual(barrier.focus, ['barrier', 'acne']);
  assert.equal(barrier.summary, '');
  assert.equal(barrier.usageRole, 'backbar');
  assert.ok(items.filter(i => i.kind === 'product' && !i.custom).every(i => typeof i.summary === 'string' && USAGE_ROLES.includes(i.usageRole)));
  assert.equal(items.filter(i => (i.focus || []).includes('barrier')).length, 9, 'the nine are on the shelf');
  /* When the library carries a line and a role, they arrive on the card's item unchanged. */
  const k = clone(K); Object.assign(k.brands.flatMap(b => b.offers || []).find(o => o.id === GEL), { summary: 'A gentle gel wash for skin that breaks out', usageRole: 'both' });
  const gel = shelf(k).find(i => i.id === GEL);
  assert.equal(gel.summary, 'A gentle gel wash for skin that breaks out');
  assert.equal(gel.usageRole, 'both');
});

test('a price without a number is never a zero: a login-priced product has no amount on the shelf or in her money', () => {
  const login = shelf().filter(i => i.kind === 'product' && i.price.kind === 'account');
  assert.ok(login.length >= 40, String(login.length));
  assert.ok(login.every(i => i.price.amount == null), 'no amount, not 0');
  const retail = shelf().find(i => i.id === BARRIER_CLEANSER);
  assert.deepEqual([retail.price.kind, retail.price.amount, retail.price.reference], ['retail', 37, true], 'a retail number is a reference, never her cost');
  let p = G.collect(G.setApproaches(plan(), K, 'skin', ['hands-on'], D), K, login[0].id, { state: 'planned' }, D);
  const g = G.build({ knowledge: K, asOf: D, progress: p, answers: A });
  const item = g.vision.collection.byService.skin.items.find(i => i.id === login[0].id);
  assert.ok(item, 'it is in her collection');
  assert.equal(item.price.amount == null, true, 'still no number once she picks it');
  assert.deepEqual(item.focus, login[0].focus || [], 'and her pick carries its focus (1.8.51)');
});
