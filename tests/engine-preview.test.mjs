// The engine test bench (public/engine-preview.html and .js): the page where the connected engine is tried on a
// phone before a screen exists. It reads every field the parts give and wires every write to a button, so it is
// also the canary for the contract in docs/contracts/engine-parts.md: a field that is renamed or dropped shows up
// here as "undefined" on the page, and these tests fail.
// The page runs here against a small stand-in for the browser's document: enough to build the page and press its
// buttons, nothing more.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { G, D } from './fixtures/connected-lib.mjs';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');

/* A stand-in for the document: elements keep their children, attributes and listeners, and nothing is drawn. */
function open({ saved = null, answer = () => '' } = {}) {
  const node = tag => {
    let text = '';
    return { tag, kids: [], attrs: {}, on: {}, value: '', open: false,
      get textContent() { return text + this.kids.map(k => k.textContent).join(' '); },
      set textContent(v) { text = String(v); this.kids = []; },
      setAttribute(k, v) { this.attrs[k] = v; if (k === 'value') this.value = v; if (k === 'open') this.open = true; },
      addEventListener(name, fn) { this.on[name] = fn; },
      appendChild(kid) { this.kids.push(kid); return kid; },
      remove() {},
      click() { if (this.on.click) this.on.click(); } };
  };
  const out = node('main'), about = node('p'), asked = [], stored = { v: saved === null ? null : JSON.stringify(saved) };
  const page = vm.createContext({ console, Blob: function () {}, URL: { createObjectURL: () => 'blob:calendar' } });
  page.window = page;
  page.document = { getElementById: id => (id === 'out' ? out : about), createElement: node, createTextNode: v => ({ textContent: String(v), kids: [] }), body: node('body') };
  page.scrollY = 0; page.scrollTo = () => {};
  page.prompt = (question, current) => { asked.push(question); return answer(question, current); };
  page.localStorage = { getItem: () => stored.v, setItem: (k, v) => { stored.v = v; throw new Error('the test bench never writes her plan'); } };
  // The page's own scripts, in the order the page names them.
  const scripts = [...read('public/engine-preview.html').matchAll(/<script src="\/([^"?]+)[^"]*">/g)].map(m => m[1]);
  for (const file of scripts) vm.runInContext(read('public/' + file), page, { filename: file });
  const all = (tag, from = out) => from.kids.flatMap(k => (k.tag === tag ? [k] : []).concat(k.kids ? all(tag, k) : []));
  const label = b => b.textContent.trim();
  return { out, about, asked, stored, scripts, all,
    text: () => out.textContent,
    buttons: () => all('button'),
    press: (name, nth = 0) => { const found = all('button').filter(b => label(b) === name); if (!found.length) return false; found[Math.min(nth, found.length - 1)].click(); return true; },
    section: name => all('details').find(d => all('summary', d)[0].kids[0].textContent === name) };
}
/* What a wrong field name looks like on a page. */
const healthy = (bench, when) => {
  // The last section prints the fields as they are (JSON, where "null" is a value). Everything above it is prose.
  const text = bench.out.kids.filter(k => k !== bench.section('The fields themselves')).map(k => k.textContent).join(' ');
  const wrong = /undefined|NaN|\[object Object\]|null/.exec(text);
  assert.equal(wrong && text.slice(Math.max(0, wrong.index - 70), wrong.index + 30), null, when);
  assert.doesNotMatch(text, /could not build|A part failed/, when);
  assert.equal(bench.all('details').length, 7, when + ': every section is there');
};
const SAMPLES = ['New plan, with a date', 'New plan, no date', 'New plan, date too close', 'Finished menu', 'Menu, costs and a visit mix',
  'Nurse: injectables and microneedling', 'Head start: business, bed and booking', 'In motion: desk, steps done, a wait'];

test('the page loads the engine, its parts, the knowledge and then itself, and says what it is', () => {
  const html = read('public/engine-preview.html'), bench = open();
  assert.deepEqual(bench.scripts, ['launch-guide.js', 'launch-guide-parts.js', 'launch-guide-knowledge.js', 'engine-preview.js']);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/, 'a test page is not for search engines');
  assert.match(bench.about.textContent, /^Internal\. Not the app's design\. Nothing here is saved\./);
  assert.ok(bench.about.textContent.includes('Engine ' + G.VERSION + ' · format ' + G.FORMAT));
  G.parts().forEach(part => assert.ok(bench.about.textContent.includes(part.id), part.id));
  assert.deepEqual(bench.all('details').map(d => bench.all('summary', d)[0].kids[0].textContent), ['Today', 'My Milestone', 'Service Safety', 'Money', 'Launch Blueprint', 'Calendar', 'The fields themselves']);
});

test('every sample plan shows every section, and no field it reads is missing', () => {
  const bench = open();
  SAMPLES.forEach(name => { assert.ok(bench.press(name), name); healthy(bench, name); });
  // The costed plan reaches the end of the line: a Blueprint that is ready.
  assert.match(bench.all('summary', bench.section('Launch Blueprint'))[0].textContent, /ready · rev [0-9a-f]{8}/);
  assert.match(bench.all('pre', bench.section('Launch Blueprint'))[0].textContent, /Classic Facial/);
});

test('each sample shows the state it is named for', () => {
  const bench = open();
  const head = name => bench.all('summary', bench.section(name))[0].textContent, body = name => bench.section(name).textContent;
  // The three founders: a workable date, no date, and a date that cannot work, said on day one and never in red.
  bench.press('New plan, with a date'); assert.match(body('Today'), /weeks to opening · reachable/);
  bench.press('New plan, no date'); assert.match(body('Today'), /Planning mode/);
  bench.press('New plan, date too close');
  assert.match(body('Today'), /6 weeks to opening · not-reachable/);
  assert.match(body('Today'), /Delays here are normal and outside your control/);
  assert.match(body('Today'), /Waits not started: 8 of 8/);
  assert.match(body('Today'), /Pace: behind · Behind/, '1.8.44: six weeks out with all of the work still open is behind, said in plain words');
  // A nurse with injectables and microneedling: both cards have items, and what they share is counted once.
  bench.press('Nurse: injectables and microneedling');
  assert.match(head('Service Safety'), /2 services with items · 25 open/);
  assert.deepEqual(bench.all('h3', bench.section('Service Safety')).map(h => h.textContent), ['Microneedling · 0 of 15', 'Injectables · 0 of 17', 'Every practice · 0 of 5', 'Licenses & credentials · For your services']);
  assert.match(body('Service Safety'), /Habit: before[^]*Source: OSHA/, 'a habit names its phase and the page it was read on');
  assert.match(body('Service Safety'), /Listed once: [^]*Sharps and medical waste pickup[^]*license: Registered nurse/);
  assert.match(body('Service Safety'), /Sharps and medical waste pickup[^]*Shared: /, 'the same item on two cards says so');
  assert.match(body('Service Safety'), /Also on her roadmap: /);
  assert.match(body('Money'), /sharps/i, 'what the service needs is a line in Money');
  // A head start: Foundation credits steps, and what she owns has no dollar value.
  bench.press('Head start: business, bed and booking');
  assert.match(body('Today'), /3 steps credited · 2 things she already owns · owned value: never shown/);
  assert.match(head('My Milestone'), /^My Milestone 3 of \d+ done/);
  assert.match(body('Today'), /04 My Milestone: unlit/, 'a credit is not her own action, so it does not start the candle');
  // In motion: her desk is hers, her commitments are on the calendar, and Money keeps paid apart from what is left.
  bench.press('In motion: desk, steps done, a wait');
  assert.match(head('Today'), /assigned/);
  assert.match(body('Today'), /04 My Milestone: ember \(started\)/);
  assert.match(body('Today'), /Waits not started: 7 of 8/);
  assert.match(head('Calendar'), /4 events/);
  ['week', 'task', 'wait', 'opening'].forEach(kind => assert.match(body('Calendar'), new RegExp(' ' + kind + ' · [0-9]{4}-'), kind));
  assert.match(body('My Milestone'), /Waiting on someone else[^]*Register the business[^]*Told 21 days/);
  assert.match(body('Money'), /Paid \$125 · still to fund \$1,200/);
});

test('every write on the page goes through the engine and leaves the page whole', () => {
  const answers = { 'A date she chooses': G.addDays(D, 30), 'How many days': '21', 'What did she pay': '300', 'What she can invest': '8000', 'What one visit': '12', 'Sales a month': 'off:1=3, off:2=1', 'Her state': 'Texas' };
  const bench = open({ answer: question => { const key = Object.keys(answers).find(k => question.includes(k)); return key ? answers[key] : '450'; } });
  bench.press('Menu, costs and a visit mix');
  const pressed = [];
  // Each name is pressed where it first appears, the page is checked, and the next one is looked up again: every
  // press builds the page anew, as it does for a person.
  ['This week', 'Off my desk', 'This week', 'Date', 'I did my part', 'Days told', 'Not waiting', 'Choose first option', 'Done', 'Undo',
    'State', 'Business started', 'Owns her bed', 'On file', 'To do', 'Not for me', 'Applies',
    'Capital', 'Amount', 'Paid', 'Started', 'Not started', 'Supplies', '+', '-', 'Mix', 'I reviewed my numbers', 'Download the calendar file', 'No date']
    .forEach(name => { if (bench.press(name)) { pressed.push(name); healthy(bench, 'after ' + name); } });
  // A button that never appeared would be a write nobody could try.
  assert.deepEqual(pressed.length, 29, 'pressed: ' + pressed.join(', '));
  // The four tiles open and close.
  const tiles = () => bench.buttons().filter(b => b.attrs.class.startsWith('tile'));
  assert.equal(tiles().length, 4);
  [0, 1, 2, 3, 3].forEach(at => { tiles()[at].click(); healthy(bench, 'tile ' + at); });
  // Every field in the picker prints.
  const pick = () => bench.all('select')[0];
  bench.all('option', pick()).map(o => o.attrs.value).forEach(field => { const p = pick(); p.value = field; p.on.change(); healthy(bench, 'raw ' + field); assert.ok(bench.all('pre', bench.section('The fields themselves'))[0].textContent.length > 1, field); });
  // Eight of those writes ask for a value first: a date, days, her state, capital, an amount, a payment, supplies, a mix.
  assert.equal(bench.asked.length, 8, bench.asked.join(' | '));
});

test('her own plan on this device is opened as a copy and never written', () => {
  const mine = { answers: { role: 'esthetician', region: 'Texas', services: ['skin'], stage: 'planning' }, work: { guide: G.begin({ openingDate: G.addDays(D, 200) }, D), sim: {} } };
  const bench = open({ saved: mine }), before = bench.stored.v;
  assert.ok(bench.press('My plan on this device (a copy)'));
  healthy(bench, 'her own plan');
  // A write on the page changes the copy in memory. Her saved plan is as it was (the stand-in throws on any write).
  assert.ok(bench.press('This week')); healthy(bench, 'a write on her copy');
  assert.match(bench.all('summary', bench.section('Today'))[0].textContent, /assigned/);
  assert.equal(bench.stored.v, before);
  // With no plan on the device, the button is not offered.
  assert.equal(open().press('My plan on this device (a copy)'), false);
});

test('the page works nothing out: it reads, formats and prints', () => {
  const code = read('public/engine-preview.js');
  // No sums, shares or differences of plan values. The only arithmetic is the visits-a-week stepper (its own
  // control, not a plan value), dates handed to the engine's own date tool, and how a number is printed.
  const sums = code.split('\n').filter(line => /[a-z)\]] [*/] [a-z(]|\.reduce\(function \(n|Math\.round|toFixed/i.test(line)).filter(line => !line.trim().startsWith('/*') && !line.trim().startsWith('//'));
  assert.deepEqual(sums, []);
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|document\.write/, 'her words are only ever set as text');
  assert.doesNotMatch(code, /localStorage\.setItem|fetch\(|XMLHttpRequest|sendBeacon/, 'nothing is saved and nothing is sent');
  assert.doesNotMatch(read('public/engine-preview.html') + code, /—/);
});
