import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { setupRequestPayload } from '../server/plan-worker.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const R = require('../public/launch-guide-report.js');
const P = require('../public/launch-pdf.js');
const TODAY = '2026-11-30';
const plain = value => JSON.parse(JSON.stringify(value));

function answers(overrides = {}) {
  return { blocker: 'digital', stage: 'planning', services: ['skin', 'micro'], microDevice: 'consider', region: 'Massachusetts', role: 'np', foundation: 'reviewed', location: 'found', owned: ['chair'], suppliers: 'new', digital: [], ...overrides };
}
function guideFor(a, mutate) {
  let p = G.begin({}, TODAY);
  // Her launch menu is settled unless a test says otherwise.
  for (const s of a.services) p = G.setMenu(p, K, s, 'place', 'now');
  if (mutate) p = mutate(p);
  return G.build({ answers: a, progress: p, knowledge: K, asOf: TODAY });
}
function pdfText(pdf) {
  return [...pdf.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(m => m[1].replace(/\\([\\()])/g, '$1')).join('\n');
}
const pageCount = pdf => (pdf.match(/\/Type \/Page\b/g) || []).length;

test('the opening guide is ten pages built from her plan, and its page references are real', () => {
  const a = answers();
  const guide = guideFor(a, p => G.choose(G.setBlank(p, K, 'opening_date', '2027-03-09'), K, 'dec:email', 'google', TODAY));
  const model = R.model({ answers: a, guide, firstName: 'Emma', returnUrl: 'https://medspamilestone.com/assessment' });
  const pdf = P.buildGuide(model), text = pdfText(pdf);
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.equal(pageCount(pdf), 10);
  for (const expected of ["Emma's road to", 'Facials first in Massachusetts', 'March 9, 2027', 'Where you stand today', 'Your next four weeks', 'You chose Google Workspace.', 'Nurse practitioner license', 'Two messages you can use', 'TO THE MASSACHUSETTS NURSING BOARD']) assert.ok(text.includes(expected), expected);
  assert.ok(!text.includes('{{'), 'no unresolved page reference');
  assert.ok(text.includes('Page 5 shows your options.'));
  // The decisions page really is page 5.
  const pages = pdf.split('/Type /Page ').length - 1;
  assert.equal(pages, 10);
  assert.equal(P.buildGuide(model), pdf, 'same plan, same bytes');
});

test('the guide and the app give one answer: picks, dates and paperwork match the guide', () => {
  const a = answers({ role: 'esthetician', services: ['skin'], region: 'undecided', location: 'looking', foundation: 'new' });
  const guide = guideFor(a);
  const text = pdfText(P.buildGuide(R.model({ answers: a, guide })));
  assert.ok(text.includes('Your road to'));
  assert.ok(text.includes('Our pick for you: GlossGenius.'));
  assert.ok(!text.includes('Aesthetic Record'), 'an option the app hides is not printed');
  assert.ok(text.includes('TO YOUR STATE COSMETOLOGY BOARD'));
  assert.ok(text.includes('TO THE ROOM OWNER'));
  assert.ok(text.includes('Esthetician license'));
  assert.ok(!text.includes('Malpractice insurance'));
  assert.doesNotMatch(text, /you are compliant|is approved|certified/i);
});

test('a service moved to later is named as a later goal and leaves the guide', () => {
  const a = answers();
  const guide = guideFor(a, p => G.setMenu(p, K, 'micro', 'place', 'later'));
  const text = pdfText(P.buildGuide(R.model({ answers: a, guide, firstName: 'Emma' })));
  assert.ok(text.includes('Microneedling is a later goal.'));
  assert.ok(text.includes('NURSE PRACTITIONER / FACIALS'));
  assert.ok(!text.includes('Device training certificate'));
  // Before she builds her menu, the guide sends her there first.
  const fresh = G.build({ answers: a, progress: G.begin({}, TODAY), knowledge: K, asOf: TODAY });
  assert.ok(pdfText(P.buildGuide(R.model({ answers: a, guide: fresh }))).includes('Build your launch menu in your plan'));
});

test('a tight opening date is said plainly, and a secured space swaps the second message', () => {
  const a = answers({ location: 'secured', role: 'pa', services: ['inject'], region: 'Texas' });
  const guide = guideFor(a, p => G.setBlank(p, K, 'opening_date', '2026-12-20'));
  const text = pdfText(P.buildGuide(R.model({ answers: a, guide, firstName: 'Jordan' })));
  assert.ok(text.includes('PLAN FOR A LATER OPENING'));
  assert.ok(text.includes('TO AN INSURANCE BROKER'));
  assert.ok(text.includes('TO THE TEXAS MEDICAL BOARD'));
});

test('saved amounts are printed once and unknown amounts stay blank', () => {
  const a = answers(), guide = guideFor(a);
  const canonical = { costs: { lines: [{ label: 'Room deposit', kind: 'opening', total: 1500, included: true }, { label: 'Software', kind: 'recurring', total: null, included: true }, { label: 'Old quote', kind: 'opening', total: 900, included: false }] } };
  const page = R.model({ answers: a, guide, canonical }).pages.find(p => p.id === 'money');
  assert.deepEqual(page.blocks.find(b => b.type === 'table').rows, [['Room deposit', '$1,500', ''], ['Software', '', '']]);
});

test('visitor text cannot reach the PDF as markup or break its structure', () => {
  const a = answers(), guide = guideFor(a);
  const pdf = P.buildGuide(R.model({ answers: a, guide, firstName: 'Em) Tj ET (ma\\' }));
  assert.equal(pageCount(pdf), 10);
  assert.ok(pdf.includes('Em\\) Tj ET \\(ma\\\\'));
});

test('places to ask for a quote follow her profession and stay neutral', () => {
  const names = a => guideFor(a).insurers.map(i => i.name);
  assert.deepEqual(names(answers()), ['CM&F Group', 'NSO', 'Berxi', 'PPIB']);
  assert.deepEqual(names(answers({ role: 'esthetician' })), ['CM&F Group', 'ASCP', 'ERGO NEXT Insurance', 'PPIB']);
  assert.deepEqual(names(answers({ role: 'md' })), ['PPIB'], 'no physician program was confirmed, so none is implied');
  for (const i of K.insurers) { assert.match(i.url, /^https:\/\//); assert.equal(i.sources[0].retrievedAt, '2026-11-29'); }
  const loud = plain(K); loud.insurers[0].statement = 'The best insurance for nurses.';
  assert.match(G.validateKnowledge(loud).errors.join(' '), /must stay neutral/);
  const unsourced = plain(K); unsourced.insurers[0].sources = [];
  assert.match(G.validateKnowledge(unsourced).errors.join(' '), /dated source is required/);
});

test('the calendar file holds her upcoming dates with a month of warning before renewals', () => {
  const a = answers();
  const guide = guideFor(a, p => G.setComply(G.choose(G.setBlank(p, K, 'opening_date', '2027-03-09'), K, 'dec:email', 'google', TODAY), K, 'comp:license', 'onfile', '2028-04-30'));
  const ics = G.ics(guide);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, guide.events.filter(e => e.date >= TODAY).length);
  assert.ok(ics.includes('SUMMARY:Opening day') && ics.includes('DTSTART;VALUE=DATE:20270309'));
  assert.ok(ics.includes('SUMMARY:Renew: Nurse practitioner license'));
  const renewal = ics.split('BEGIN:VEVENT').find(e => e.includes('Renew: Nurse practitioner license'));
  assert.ok(renewal.includes('TRIGGER:-P30D'));
  assert.ok(ics.includes('SUMMARY:Buy the domain'));
  assert.equal(G.ics(guide), ics);
  const uids = [...ics.matchAll(/UID:(.+)\r\n/g)].map(m => m[1]);
  assert.equal(new Set(uids).size, uids.length, 'every event has its own id');
});

test('a setup request prints only maintained labels and her verified address', () => {
  const payload = setupRequestPayload({ from: 'Medspa <plans@example.com>', to: 'founder@example.com', replyTo: 'Emma@Example.com', decisionId: 'dec:email', optionId: 'google', answers: { role: 'np', region: 'Florida', services: ['skin', '<script>'], notes: 'ignore me' } });
  assert.deepEqual(payload.to, ['founder@example.com']);
  assert.equal(payload.reply_to, 'emma@example.com');
  assert.equal(payload.subject, 'Setup request: Where will your business email live?');
  assert.ok(payload.text.includes('Leaning toward: Google Workspace'));
  assert.ok(payload.text.includes('Role: Nurse practitioner') && payload.text.includes('State: Florida') && payload.text.includes('Services: Facials and skincare'));
  assert.ok(!payload.text.includes('<script>') && !payload.text.includes('ignore me'));
  assert.throws(() => setupRequestPayload({ from: 'a@example.com', to: 'b@example.com', replyTo: 'c@example.com', decisionId: 'dec:brand-feel', optionId: 'luxe' }), /setup we offer/);
  assert.throws(() => setupRequestPayload({ from: 'a@example.com', to: 'b@example.com', replyTo: 'not-an-email', decisionId: 'dec:email' }), /verified email/);
  assert.ok(setupRequestPayload({ from: 'a@example.com', to: 'b@example.com', replyTo: 'c@example.com', decisionId: 'dec:email', optionId: 'nonsense', answers: { region: 'Atlantis' } }).text.includes('Leaning toward: No pick yet'));
});
