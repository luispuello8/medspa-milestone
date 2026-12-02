import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compileGuide } from '../scripts/compile-guide.mjs';
import { cleanSnapshot } from '../server/plan-worker.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const TODAY = '2026-11-30';
const plain = value => JSON.parse(JSON.stringify(value));

function answers(overrides = {}) {
  return { blocker: 'digital', stage: 'planning', services: ['skin', 'micro'], microDevice: 'consider', region: 'Florida', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], ...overrides };
}
const build = (a, progress, asOf = TODAY) => G.build({ answers: a, progress, knowledge: K, asOf });
const area = (g, id) => g.areas.find(a => a.id === id);
const decision = (g, id) => g.areas.flatMap(a => a.decisions).find(d => d.id === id);
// Places every service she is considering on her opening menu.
const openWithAll = (p, a) => a.services.reduce((q, s) => G.setMenu(q, K, s, 'place', 'now'), p);

test('guide knowledge is valid and the compiled bundle is current', () => {
  assert.deepEqual(G.validateKnowledge(K), { valid: true, errors: [] });
  assert.equal(compileGuide({ check: true }).result, 'checked');
});

test('knowledge that claims compliance or approval is rejected', () => {
  const bad = plain(K);
  bad.compliance[0].note = 'Upload this and you are compliant.';
  assert.match(G.validateKnowledge(bad).errors.join(' '), /must not claim compliance/);
  const noReason = plain(K);
  delete noReason.decisions.find(d => d.id === 'dec:email').options[0].pickWhy;
  assert.match(G.validateKnowledge(noReason).errors.join(' '), /a pick needs its reason/);
});

test('the baseline lights what her assessment says is in place and starts with her blocker', () => {
  const g = build(answers({ foundation: 'reviewed', location: 'secured' }), G.begin({}, TODAY));
  assert.deepEqual(g.areas.filter(a => a.done).map(a => a.id), ['business', 'space']);
  assert.equal(g.litCount, 2);
  assert.equal(g.nextAreaId, 'digital');
  // Her launch menu comes before anything else.
  assert.equal(g.next.kind, 'menu');
  assert.ok(g.areas.every(a => a.status !== 'next'));
  const placed = build(answers({ foundation: 'reviewed', location: 'secured' }), openWithAll(G.begin({}, TODAY), answers()));
  assert.equal(placed.next.kind, 'decision');
  assert.equal(placed.next.id, 'dec:email');
  assert.equal(area(placed, 'digital').status, 'next');
  assert.equal(area(g, 'branding').status, 'locked');
  assert.deepEqual(area(g, 'branding').unlockedBy, ['Digital']);
  assert.equal(area(g, 'opening').status, 'locked');
  // Nothing she has not reported is pre-filled.
  const fresh = build(answers(), G.begin({}, TODAY));
  assert.equal(fresh.litCount, 0);
  assert.equal(fresh.areas.flatMap(a => a.steps).filter(s => s.done).length, 0);
});

test('a pick follows her answers and is never invented', () => {
  let p = G.begin({}, TODAY);
  assert.equal(decision(build(answers(), p), 'dec:email').pickId, '', 'no pick without a reason');
  assert.equal(decision(build(answers(), G.setBlank(p, K, 'email_today', 'gmail')), 'dec:email').pickId, 'google');
  assert.equal(decision(build(answers(), G.setBlank(p, K, 'email_today', 'outlook')), 'dec:email').pickId, 'microsoft');
  assert.equal(decision(build(answers({ email: 'microsoft' }), p), 'dec:email').pickId, 'microsoft');
  const medical = decision(build(answers(), p), 'dec:booking');
  assert.equal(medical.pickId, '', 'facials and microneedling alone do not justify a clinical platform as our pick');
  assert.deepEqual(medical.options.map(o => o.id), ['ar', 'gg']);
  assert.equal(decision(build(answers({ services: ['skin', 'inject'] }), p), 'dec:booking').pickId, 'ar');
  const studio = decision(build(answers({ role: 'esthetician', services: ['skin'] }), p), 'dec:booking');
  assert.equal(studio.pickId, 'gg');
  assert.deepEqual(studio.options.map(o => o.id), ['gg', 'square']);
  for (const d of build(answers(), p).areas.flatMap(a => a.decisions)) assert.ok(d.options.length >= 2 && d.options.length <= 3, d.id + ' offers two or three options');
});

test('the unanswered blank is asked once, then disappears', () => {
  const p = G.begin({}, TODAY);
  assert.deepEqual(build(answers(), p).blanks.map(b => b.id), ['opening_date', 'email_today']);
  const answered = G.setBlank(G.setBlank(p, K, 'email_today', 'gmail'), K, 'opening_date', '2027-03-09');
  assert.deepEqual(build(answers(), answered).blanks, []);
  assert.deepEqual(build(answers({ email: 'google' }), p).blanks.map(b => b.id), ['opening_date']);
  assert.equal(G.setBlank(p, K, 'email_today', 'nonsense').blanks.email_today, undefined);
});

test('choosing turns into dated steps, worked from the day she decided', () => {
  let p = G.setBlank(G.begin({}, TODAY), K, 'opening_date', '2027-03-09');
  assert.equal(area(build(answers(), p), 'digital').steps.filter(s => s.decisionId === 'dec:email').length, 0, 'no steps before deciding');
  p = G.choose(p, K, 'dec:email', 'google', '2026-12-01');
  const g = build(answers(), p, '2026-12-01');
  const steps = area(g, 'digital').steps.filter(s => s.decisionId === 'dec:email');
  assert.deepEqual(steps.map(s => [s.id, s.due]), [
    ['step:domain-pick', '2026-12-02'], ['step:domain-buy', '2026-12-04'], ['step:google-create', '2026-12-06'],
    ['step:email-phone', '2026-12-09'], ['step:email-baa', '2026-12-10']
  ]);
  assert.equal(decision(g, 'dec:email').chosen.label, 'Google Workspace');
  assert.equal(g.weeksToOpening, 14);
  // A step she already has is recognized; a non-medical studio is not asked about the privacy agreement.
  const owned = area(build(answers({ digital: ['domain'], role: 'esthetician', services: ['skin'] }), p, '2026-12-01'), 'digital').steps;
  assert.equal(owned.find(s => s.id === 'step:domain-buy').fromAssessment, true);
  assert.equal(owned.some(s => s.id === 'step:email-baa'), false);
  // An unknown option is ignored.
  assert.deepEqual(G.choose(p, K, 'dec:email', 'yahoo', TODAY).decisions['dec:email'].option, 'google');
});

test('"Other" counts as a decision and keeps her own words', () => {
  const p = G.choose(G.begin({}, TODAY), K, 'dec:email', 'other', TODAY, '  Proton Mail  ');
  const d = decision(build(answers(), p), 'dec:email');
  assert.equal(d.status, 'made');
  assert.equal(d.chosen.label, 'Proton Mail');
  assert.deepEqual(area(build(answers(), p), 'digital').steps.filter(s => s.decisionId === 'dec:email').map(s => s.id), ['step:email-own', 'step:email-phone']);
});

test('dates never pass her opening day, late steps are flagged, and moving one sticks', () => {
  let p = G.setBlank(G.begin({}, TODAY), K, 'opening_date', '2026-12-05');
  p = G.choose(p, K, 'dec:email', 'google', TODAY);
  let g = build(answers(), p);
  assert.ok(area(g, 'digital').steps.every(s => s.due <= '2026-12-05'));
  assert.ok(g.areas.every(a => a.target <= '2026-12-05'));
  g = build(answers(), p, '2026-12-03');
  const late = area(g, 'digital').steps.find(s => s.id === 'step:domain-pick');
  assert.equal(late.overdue, true);
  p = G.moveStep(p, K, 'step:domain-pick', '2026-12-04');
  assert.equal(area(build(answers(), p, '2026-12-03'), 'digital').steps.find(s => s.id === 'step:domain-pick').overdue, false);
});

test('finishing an area lights it and unlocks the next one', () => {
  let p = G.begin({}, TODAY);
  p = G.choose(p, K, 'dec:email', 'google', TODAY);
  p = G.choose(p, K, 'dec:booking', 'ar', TODAY);
  let g = build(answers(), p);
  assert.equal(area(g, 'digital').done, false);
  assert.equal(area(g, 'branding').locked, true);
  for (const s of area(g, 'digital').steps) p = G.setStep(p, K, s.id, true, TODAY);
  g = build(answers(), p);
  assert.equal(area(g, 'digital').done, true);
  assert.equal(area(g, 'branding').locked, false);
  assert.equal(area(g, 'opening').locked, true, 'opening still waits for the other areas');
  // Unticking a step puts the area back to work without re-locking what she started.
  p = G.choose(p, K, 'dec:brand-feel', 'luxe', TODAY);
  p = G.setStep(p, K, 'step:web-page', false, TODAY);
  g = build(answers(), p);
  assert.equal(area(g, 'digital').done, false);
  assert.equal(area(g, 'branding').locked, false);
});

test('the launch menu suggests open-with or later from her three answers, and she decides', () => {
  let p = G.begin({}, TODAY);
  const item = (q, id) => build(answers(), q).menu.items.find(m => m.id === id);
  assert.deepEqual(build(answers(), p).menu.items.map(m => m.name), ['Facials', 'Microneedling']);
  assert.equal(item(p, 'micro').suggest, '', 'no suggestion before she answers');
  for (const f of ['scope', 'ready', 'afford']) p = G.setMenu(p, K, 'skin', f, 'yes');
  assert.equal(item(p, 'skin').suggest, 'now');
  p = G.setMenu(G.setMenu(G.setMenu(p, K, 'micro', 'scope', 'unsure'), K, 'micro', 'ready', 'training'), K, 'micro', 'afford', 'yes');
  assert.equal(item(p, 'micro').suggest, 'later');
  assert.equal(item(p, 'micro').reason, 'Open with it once you have checked your scope and finished your training.');
  assert.equal(item(G.setMenu(p, K, 'micro', 'scope', 'no'), 'micro').reason, 'It is outside what your license covers today.');
  assert.equal(build(answers(), p).menu.done, false, 'a suggestion is not a decision');
  // She may overrule the suggestion either way.
  p = G.setMenu(G.setMenu(p, K, 'skin', 'place', 'now'), K, 'micro', 'place', 'later');
  const g = build(answers(), p);
  assert.equal(g.menu.done, true);
  assert.deepEqual([g.menu.now.map(m => m.id), g.menu.later.map(m => m.id)], [['skin'], ['micro']]);
  // Unknown services, fields and values are ignored.
  assert.deepEqual(G.setMenu(p, K, 'surgery', 'place', 'now').menu, p.menu);
  assert.deepEqual(G.setMenu(p, K, 'skin', 'place', 'maybe').menu, p.menu);
  assert.deepEqual(G.normalize({ menu: { skin: { scope: 'certified', place: 'now' }, '__proto__': { place: 'now' } } }).menu, { skin: { place: 'now' } });
});

test('everything downstream follows the services she opens with', () => {
  const a = answers({ role: 'esthetician' });
  const all = build(a, openWithAll(G.begin({}, TODAY), a));
  const later = build(a, G.setMenu(G.setMenu(G.begin({}, TODAY), K, 'skin', 'place', 'now'), K, 'micro', 'place', 'later'));
  const titles = g => g.comply.map(c => c.title);
  assert.ok(titles(all).includes('Microneedling') && titles(all).includes('Sharps and medical waste pickup') && titles(all).includes('Device training certificate'));
  assert.ok(!titles(later).includes('Microneedling') && !titles(later).includes('Sharps and medical waste pickup') && !titles(later).includes('Device training certificate'));
  assert.ok(area(all, 'room').steps.some(s => s.id === 'step:room-device'));
  assert.ok(!area(later, 'room').steps.some(s => s.id === 'step:room-device'));
  // A medical service moved to later changes the booking pick as well.
  const np = answers({ services: ['skin', 'inject'] });
  const withInject = decision(build(np, openWithAll(G.begin({}, TODAY), np)), 'dec:booking');
  assert.equal(withInject.pickId, 'ar');
  // Someone still deciding on services is sent to choose them, not blocked.
  const undecided = build(answers({ services: ['unsure'] }), G.begin({}, TODAY));
  assert.equal(undecided.menu.needsServices, true);
  assert.notEqual(undecided.next.kind, 'menu');
});

test('a locked area can be opened early and stays open', () => {
  const p = G.openArea(G.begin({}, TODAY), K, 'branding', TODAY);
  assert.equal(area(build(answers(), p), 'branding').locked, false);
});

test('her week holds only the area she is working on', () => {
  const g = build(answers({ foundation: 'reviewed', location: 'secured' }), G.begin({}, TODAY));
  assert.deepEqual([...new Set(g.events.filter(e => e.kind === 'step').map(e => e.areaId))], ['digital']);
  assert.ok(g.events.some(e => e.kind === 'target' && e.areaId === 'suppliers'));
  assert.ok(g.thisWeek.length <= 5);
});

test('the paperwork list follows her role and services', () => {
  const p = G.begin({}, TODAY);
  const titles = a => build(a, p).comply.map(c => c.title);
  const np = titles(answers());
  assert.ok(np.includes('Nurse practitioner license') && np.includes('Malpractice insurance') && np.includes('Collaboration or supervision rules'));
  assert.ok(!np.includes('Microneedling'), 'an NP is not shown a scope flag for microneedling');
  const esth = build(answers({ role: 'esthetician' }), p);
  assert.ok(esth.comply.some(c => c.title === 'Esthetician license'));
  const scope = esth.comply.find(c => c.title === 'Microneedling');
  assert.equal(scope.scope, true);
  assert.equal(esth.complySummary.scopeOpen, 1);
  assert.ok(!esth.comply.some(c => c.title === 'Malpractice insurance'));
  assert.ok(titles(answers({ role: 'pa', services: ['inject'] })).includes('Supervising physician agreement'));
  assert.ok(!titles(answers({ role: 'md', services: ['inject'] })).some(t => /supervis/i.test(t)));
  assert.equal(build(answers({ role: 'pa' }), p).board.label, 'Find your medical board');
  for (const c of K.compliance) assert.doesNotMatch(c.title + ' ' + c.note, /\bcompliant\b|\bapproved\b|\bcertified\b/i);
});

test('on-file items count, renewals reach the calendar, and a passed renewal stops counting', () => {
  let p = G.setComply(G.begin({}, TODAY), K, 'comp:license', 'onfile', '2027-01-15', 'Blue folder');
  let g = build(answers(), p);
  const item = g.comply.find(c => c.id === 'comp:license');
  assert.equal(item.status, 'onfile');
  assert.equal(item.dueSoon, true);
  assert.equal(g.complySummary.onFile, 1);
  assert.ok(g.events.some(e => e.kind === 'date' && e.date === '2027-01-15'));
  g = build(answers(), p, '2027-02-01');
  assert.equal(g.comply.find(c => c.id === 'comp:license').expired, true);
  assert.equal(g.complySummary.onFile, 0);
  p = G.setComply(p, K, 'comp:establishment', 'na');
  assert.equal(build(answers(), p).complySummary.total, build(answers(), G.begin({}, TODAY)).complySummary.total - 1);
});

test('the guide is deterministic and never mutates its inputs', () => {
  const a = answers(), p = G.choose(G.begin({}, TODAY), K, 'dec:email', 'google', TODAY);
  const before = JSON.stringify([a, p]);
  assert.deepEqual(build(a, p), build(a, p));
  assert.equal(JSON.stringify([a, p]), before);
  assert.throws(() => G.build({ answers: a, progress: p, knowledge: K, asOf: 'today' }), /asOf/);
});

test('a plan saved before the guide existed opens cleanly, and malformed progress is dropped', () => {
  const g = build(answers(), undefined);
  assert.equal(g.areas.length, 7);
  const dirty = G.normalize({ startedOn: 'yesterday', decisions: { 'dec:email': { option: '<script>' }, '__proto__': { option: 'google' } }, steps: { 'step:ein': { done: 'yes', due: '2026-13-40' } }, comply: { 'comp:license': { status: 'verified', note: 'x'.repeat(500) } } });
  assert.equal(dirty.startedOn, '');
  assert.deepEqual(dirty.decisions, {});
  assert.deepEqual(dirty.steps, {});
  assert.equal(dirty.comply['comp:license'].status, 'todo');
  assert.equal(dirty.comply['comp:license'].note.length, 120);
});

test('online saving keeps choices and dates but not her own words', () => {
  let p = G.begin({}, TODAY);
  p = G.setBlank(p, K, 'practice_name', 'Emma Skin');
  p = G.choose(p, K, 'dec:email', 'other', TODAY, 'Proton Mail');
  p = G.setComply(p, K, 'comp:license', 'onfile', '2028-04-30', 'Blue folder');
  const raw = { answers: { ...answers({ role: 'pa' }), team: 'unsure', budget: 'unsure', email: 'unsure' }, work: { guide: p } };
  const saved = cleanSnapshot(raw);
  assert.equal(saved.answers.role, 'pa');
  assert.equal(saved.work.guide.decisions['dec:email'].option, 'other');
  assert.equal(saved.work.guide.decisions['dec:email'].other, undefined);
  assert.equal(saved.work.guide.comply['comp:license'].renews, '2028-04-30');
  assert.equal(saved.work.guide.comply['comp:license'].note, undefined);
  assert.equal(saved.work.guide.blanks.practice_name, undefined);
  assert.throws(() => cleanSnapshot({ ...raw, work: { guide: 'x' } }), /Invalid guide progress/);
});

test('the simple logo is plain text in her colors and cannot carry markup', () => {
  const svg = G.logoSvg('Emma <script>Skin', ['#FAF3EA', '#E9D3BC', '#C59A6D', '#4E3B2F']);
  assert.match(svg, /^<svg /);
  assert.doesNotMatch(svg, /<script/);
  assert.match(svg, /Emma scriptSkin/);
});

test('the assessment page loads the guide before the workspace', () => {
  const html = readFileSync(new URL('../public/assessment.html', import.meta.url), 'utf8');
  const order = ['launch-guide-knowledge.js', 'launch-guide.js', 'launch-guide-view.js', 'launch-app.js'].map(name => html.indexOf('/' + name));
  assert.ok(order.every(i => i > 0));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.ok(html.includes('/launch-guide.css'));
});

test('opening guide shows a selected service and only a published example from her state', () => {
  const progress = G.begin(null, TODAY);
  const before = structuredClone(progress);
  const preview = (region, services) => G.assessmentPreview({ answers: answers({region, services}), progress, knowledge: K, asOf: TODAY });
  const match = preview('Rhode Island', ['skin']);
  assert.equal(match.service, 'skin');
  assert.equal(match.example.state, 'RI');
  assert.equal(match.example.service, match.service);
  assert.ok(K.menuPrices.some(r => r.id === match.example.id && r.source === match.example.source));
  assert.ok(match.image.src);
  assert.equal(preview('Alaska', ['skin']).example, null);
  assert.equal(preview('Rhode Island', []), null);
  assert.deepEqual(progress, before);
});
