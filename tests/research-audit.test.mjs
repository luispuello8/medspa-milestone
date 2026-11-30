import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditIndex, auditEvents, STATUSES } from '../scripts/audit.mjs';

const LIBRARY = JSON.parse(readFileSync(new URL('../knowledge/research/library.json', import.meta.url), 'utf8'));
const LEDGER = JSON.parse(readFileSync(new URL('../knowledge/research/vendor-ledger.json', import.meta.url), 'utf8'));
const clone = v => JSON.parse(JSON.stringify(v));
const RUN = { runId: 'audit-2026-12-30', today: '2026-12-30' };
const index = auditIndex(LIBRARY, LEDGER);
const allFound = rows => new Map(rows.map(r => [r.url, { status: 200, movedTo: '', error: '', found: r.wants.map(w => w.text), missing: [] }]));
const eventsFor = (result, id) => result.events.filter(e => e.recordId === id);

test('the index opens each page once and lists every record that stands on it', () => {
  assert.equal(new Set(index.map(r => r.url)).size, index.length, 'one row per address');
  const kit = index.find(r => r.url === 'https://skinpeninternational.com/for-providers/single-use-precision-kit/');
  assert.deepEqual(kit.records.map(r => [r.id, r.kind, r.severity]), [['prod:skinpen-elite-kit', 'product', 'normal'], ['offer:skinpen-elite-kit', 'offer', 'high'], ['fits:prod:skinpen-elite>prod:skinpen-elite-kit', 'relation', 'high'], ['use:micro-kit', 'use', 'normal']]);
  assert.ok(kit.wants.some(w => w.text === 'Elite Cartridge Unit (ECU)'));
  const menu = index.find(r => r.url === 'https://beautyhabitpvd.glossgenius.com/services');
  assert.deepEqual(menu.wants.map(w => [w.text, w.minutes]), [['$175', 60], ['$225', 60], ['$275', 75]], 'three menu lines, one page');
  const every = index.flatMap(r => r.records.map(x => x.id));
  LIBRARY.brands.filter(b => b.status === 'published').forEach(b => assert.ok(every.includes(b.id), b.id));
  LIBRARY.menuPrices.forEach(e => assert.ok(every.includes(e.id), e.id));
  LEDGER.records.forEach(r => assert.ok(every.includes(r.id), r.id));
});

test('a regular price in the ledger is watched, a promotional one is not expected to hold', () => {
  const want = id => index.flatMap(r => r.wants).filter(w => w.recordId === id).map(w => w.text);
  assert.deepEqual(want('MMV-020'), ['$1,795'], 'Celluma PRO: the listed price');
  assert.deepEqual(want('MMV-001'), ['$2,950'], 'Glownar TruHydro: the regular price, not the sale');
  assert.deepEqual(want('MMV-026'), [], 'a quote has no number to watch');
  assert.deepEqual(want('MMV-021'), [], 'a price we never saw on the page is not watched as if we had');
});

test('unchanged means the words are still there, and nothing else', () => {
  const result = auditEvents(index, allFound(index), { runId: 'audit-2026-12-01', today: '2026-12-01' });
  assert.deepEqual(Object.keys(result.summary), STATUSES);
  assert.equal(result.summary.changed + result.summary.moved + result.summary.blocked + result.summary.stale, 0);
  assert.equal(result.toReview, 0);
  const e = eventsFor(result, 'brand:circadia')[0];
  assert.deepEqual([e.status, e.reviewDisposition, e.reviewedBy, e.publishedRelease, e.candidateObservation], ['unchanged', 'pending', null, null, null]);
  assert.match(e.note, /not a review of the claim/);
  assert.equal(eventsFor(result, 'MMV-026')[0].status, 'not_checked', 'a page that loads with nothing recorded from it is not called unchanged');
});

test('a price that left the page is a proposal with the old evidence, never an edit', () => {
  const before = JSON.stringify(LIBRARY) + JSON.stringify(LEDGER), pages = allFound(index);
  const celluma = index.find(r => r.records.some(x => x.id === 'MMV-020')), page = pages.get(celluma.url);
  page.found = page.found.filter(t => t !== '$1,795'); page.missing = ['$1,795'];
  const result = auditEvents(index, pages, RUN), e = eventsFor(result, 'MMV-020')[0];
  assert.deepEqual([e.status, e.field, e.severity, e.previousObservation, e.candidateObservation, e.lastVerifiedAt, e.attemptedAt], ['changed', 'price', 'high', ['$1,795'], { noLongerShown: ['$1,795'] }, '2026-11-30', '2026-12-30']);
  assert.match(e.note, /A person needs to read it/);
  assert.equal(eventsFor(result, 'prod:celluma-pro')[0].status, 'unchanged', 'another record on the same page is judged on its own words');
  assert.equal(JSON.stringify(LIBRARY) + JSON.stringify(LEDGER), before, 'the research is not touched');
});

test('a moved, blocked or unopened page is never taken as a fact about the product', () => {
  const pages = allFound(index), url = id => index.find(r => r.records.some(x => x.id === id)).url;
  Object.assign(pages.get(url('brand:lightstim')), { movedTo: 'https://lightstim.com/account/login' });
  Object.assign(pages.get(url('brand:glownar')), { status: 503 });
  Object.assign(pages.get(url('brand:zemits')), { error: 'net::ERR_TIMED_OUT' });
  pages.delete(url('brand:candela'));
  const result = auditEvents(index, pages, RUN), one = id => eventsFor(result, id)[0];
  assert.deepEqual([one('brand:lightstim').status, one('brand:lightstim').note], ['moved', 'The address now leads to a sign-in page.']);
  assert.deepEqual([one('brand:glownar').status, /not proof that anything changed/.test(one('brand:glownar').note)], ['blocked', true]);
  assert.equal(one('brand:zemits').status, 'blocked');
  assert.deepEqual([one('brand:candela').status, one('brand:candela').attemptedAt, one('brand:candela').lastVerifiedAt], ['not_checked', null, '2026-11-30'], 'a failed or skipped check never refreshes the date it was last verified');
  assert.equal(auditEvents(index, pages, { runId: 'x', today: '2027-02-01' }).events.find(e => e.recordId === 'brand:candela').status, 'stale', 'left unread for more than a month, it is overdue');
});

test('a company picture we only refer to is followed, so a broken one is known early', () => {
  const rows = index.filter(r => r.asset);
  assert.equal(rows.length, LIBRARY.assets.filter(x => x.referenceUrl).length);
  const pages = allFound(index); Object.assign(pages.get(rows[0].url), { error: 'Not an image any more.' });
  const e = auditEvents(index, pages, RUN).events.find(x => x.sourceUrl === rows[0].url);
  assert.deepEqual([e.recordKind, e.field, e.status, e.severity, e.recordStatus], ['asset', 'asset', 'blocked', 'low', 'held']);
});

test('held and draft records are followed without raising an alarm', () => {
  const pages = allFound(index), image = index.find(r => r.records.some(x => x.id === 'prod:image-mask'));
  Object.assign(pages.get(image.url), { movedTo: 'https://professional.imageskincare.com/account/login' });
  const result = auditEvents(index, pages, RUN), e = eventsFor(result, 'prod:image-mask')[0];
  assert.deepEqual([e.recordStatus, e.status, e.severity], ['held', 'moved', 'low']);
  assert.equal(result.events.filter(x => x.recordStatus === 'published' && x.status === 'moved').length, 0);
  assert.equal(eventsFor(result, 'price:castle')[0].recordStatus, 'held');
  const lib = clone(LIBRARY); lib.sources.find(s => s.id === 'src:circadia-plus').readOn = '2026-10-01';
  const old = auditEvents(auditIndex(lib, LEDGER), new Map(), { runId: 'x', today: '2026-12-01' });
  assert.equal(old.events.find(x => x.recordId === 'offer:circadia-plus-monthly').status, 'stale');
});
