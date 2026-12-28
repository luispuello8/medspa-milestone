// Build 303, "Before you're ready": the 90-day program inside the companion (test site only).
// These tests hold what keeps it honest: the curriculum is the founder's 47 modules word for word, every module that
// can be played has every screen it names, the sums of Module 23 never guess, the program only ever writes to her
// plan through the engine's own collection, it sends nothing, and it never runs on the live addresses.
// The screens themselves are walked in a real browser by tests/browser/program-303.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import DATA from '../public/companion/program-data.js';
import MATH from '../public/companion/program-math.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const screens = read('companion/program.js'), words = read('companion/program-data.js'), sums = read('companion/program-math.js');
const look = read('companion/program.css'), shell = read('companion.html'), door = read('ready.html');

test('the curriculum is the founder’s: six phases, 47 modules, each with its confidence challenge', () => {
  assert.deepEqual(DATA.PHASES.map(p => [p.n, p.d, p.w, p.m.length]), [
    ['Discover yourself', 'Days 1 to 14', 'Direction', 6],
    ['Build your identity', 'Days 15 to 30', 'Clarity', 8],
    ['Become visible', 'Days 31 to 45', 'Confidence', 8],
    ['Understand your business', 'Days 46 to 60', 'Knowledge', 8],
    ['Make it real', 'Days 61 to 75', 'Business infrastructure', 8],
    ['Prepare to launch', 'Days 76 to 90', 'Execution', 9]
  ]);
  assert.equal(DATA.TOTAL, 47);
  const at = n => DATA.moduleAt(n);
  assert.deepEqual(at(1), ['Welcome, onboarding and personal assessment', 'Record a private introduction']);
  assert.deepEqual(at(2), ['Your dream, motivations and lifestyle', 'Explain why you want your own business']);
  assert.deepEqual(at(3), ['Strengths, weaknesses and limiting beliefs', 'Identify something you’re afraid to do']);
  assert.deepEqual(at(4), ['Time management and organization', 'Document your first work session']);
  assert.deepEqual(at(5), ['Understanding licenses and professional limitations', 'Record something you learned']);
  assert.deepEqual(at(6), ['Exploring different business models', 'Explain your ideal working environment']);
  assert.deepEqual(at(9), ['Brand positioning and messaging', 'Write your founder story']);
  assert.deepEqual(at(12), ['Domains, handles and digital ownership', 'Record your first voiceover']);
  assert.deepEqual(at(18), ['Canva carousels and educational content', 'Publish your first educational post when ready']);
  assert.deepEqual(at(21), ['Speaking naturally on camera', 'Record your first talking head']);
  assert.deepEqual(at(23), ['Product knowledge and professional brands', 'Explain something you learned about a product']);
  assert.deepEqual(at(27), ['Cost per service and profitability', 'Explain a cost you hadn’t considered']);
  assert.deepEqual(at(32), ['EIN and tax registration', 'Create an educational voiceover']);
  assert.deepEqual(at(45), ['Prelaunch marketing and waitlists', 'Record your business introduction']);
  assert.deepEqual(at(47), ['Graduation and personal reflection', 'Compare your first video with today’s']);
  for (let n = 1; n <= 47; n++) { const m = at(n); assert.ok(m && m[0] && m[1], 'module ' + n + ' has a title and a challenge'); }
  assert.equal(DATA.moduleAt(48), null); assert.equal(DATA.moduleAt(0), null);
  assert.deepEqual([1, 6, 7, 14, 15, 23, 30, 31, 38, 39, 47].map(n => DATA.phaseOf(n)), [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5]);
  DATA.PHASES.forEach(p => { assert.ok(p.cp && p.tools, p.n + ' has a coaching checkpoint and its tools'); });
});

test('her starting point is the ten areas, and three of them can come from her plan', () => {
  assert.equal(DATA.QUESTIONS.length, 10);
  assert.deepEqual(DATA.QUESTIONS.map(q => q.k), ['pro', 'biz', 'money', 'tech', 'mkt', 'cam', 'time', 'when', 'learn', 'fear']);
  assert.deepEqual(DATA.QUESTIONS.filter(q => q.plan).map(q => [q.k, q.plan]), [['pro', 'role'], ['money', 'budget'], ['when', 'date']]);
  DATA.QUESTIONS.forEach(q => { assert.ok(q.area && q.q && q.o.length >= 3 && q.o.length <= 7, q.k + ' is one short question with a few answers'); });
  // Every answer that shapes her plan screen has its line.
  ['time', 'cam', 'learn', 'fear'].forEach(k => DATA.QUESTIONS.find(q => q.k === k).o.forEach(o => assert.ok(DATA.PLAN[k][o], k + ': ' + o)));
});

test('every module that can be played has all its screens, and hands her something finished', () => {
  assert.deepEqual(DATA.ORDER, ['intro', 'why', 'time', 'lic', 'use', 'ein']);
  assert.deepEqual(DATA.PLAY, {1: 'intro', 2: 'why', 4: 'time', 5: 'lic', 23: 'use', 32: 'ein'});
  const steps = screens.slice(screens.indexOf('var STEP = {'));
  DATA.ORDER.forEach(id => {
    const l = DATA.LESSONS[id];
    assert.equal(DATA.PLAY[l.n], id);
    assert.ok(l.t && l.m && l.get && l.img, id + ' says what she leaves with');
    assert.equal(!!l.hook, DATA.FLOW[id].includes('hook'), id + ' opens with its hook when it has one');
    assert.equal(l.video, '', id + ' shows no video until the founder records one');
    assert.ok(DATA.FLOW[id].length >= 2 && DATA.FLOW[id].includes('chal'), id + ' ends in its confidence challenge');
    DATA.FLOW[id].forEach(s => assert.ok(new RegExp('\\b' + s + ': function').test(steps), id + ' step ' + s + ' is drawn'));
    assert.ok(DATA.DONE[id] && DATA.HOW[id], id + ' has an ending and a way to do the challenge');
  });
  // Pictures are the app's own, never a brand's.
  DATA.ORDER.forEach(id => assert.match(DATA.LESSONS[id].img, /^\/images\/[a-z0-9\-\/]+\.webp$/));
});

test('Module 23 counts the facials in a bottle and never guesses', () => {
  const oz = n => ({amount: n, unit: 'oz'}), ml = n => ({amount: n, unit: 'ml'});
  assert.equal(MATH.uses(oz(16.9), 5), 99); assert.equal(MATH.uses(oz(6), 5), 35); assert.equal(MATH.uses(ml(200), 5), 40); assert.equal(MATH.uses(ml(200), 3), 66);
  assert.equal(MATH.cents(MATH.costPerUse(73, oz(16.9), 5)), '73¢'); assert.equal(MATH.cents(MATH.costPerUse(33, oz(6), 5)), '93¢'); assert.equal(MATH.cents(MATH.costPerUse(40, ml(200), 3)), '60¢');
  // Unknown stays unknown: no size, no price, a size in grams, a silly amount.
  assert.equal(MATH.uses(null, 5), null); assert.equal(MATH.uses(oz(0), 5), null); assert.equal(MATH.uses(ml(200), 0), null);
  assert.equal(MATH.toMl({amount: 50, unit: 'g'}), null); assert.equal(MATH.uses({amount: 50, unit: 'g'}, 5), null);
  assert.equal(MATH.costPerUse(null, oz(6), 5), null); assert.equal(MATH.costPerUse('', oz(6), 5), null); assert.equal(MATH.costPerUse(33, null, 5), null);
  assert.equal(MATH.cents(null), null); assert.equal(MATH.range(null), null); assert.equal(MATH.usd(undefined), null); assert.equal(MATH.range([0.5, null]), null);
  // One or the other is a range. Both in the same facial is the sum. A bottle with no price is left out of the sum,
  // never counted as zero or guessed, and the screen says how many are not counted yet.
  assert.deepEqual(MATH.span([0.73, 0.93], 'either'), [0.73, 0.93]);
  assert.equal(MATH.range(MATH.span([0.73, 0.93], 'both')), '$1.66');
  assert.deepEqual(MATH.span([0.73, null], 'either'), [0.73, 0.73]); assert.equal(MATH.span([null], 'both'), null); assert.equal(MATH.span([], 'either'), null);
  assert.equal(MATH.range(MATH.total([[0.73, 0.93], [0.6, 0.6]])), '$1.33 to $1.53');
  assert.deepEqual(MATH.total([[0.73, 0.93], null]), [0.73, 0.93]); assert.equal(MATH.total([null, null]), null);
  assert.match(screens, /a price or a size, so it isn’t counted yet\./);
  assert.equal(MATH.range([0.6, 0.6]), '60¢'); assert.equal(MATH.usd(146), '$146'); assert.equal(MATH.cents(1.5), '$1.50');
  // The amounts for one facial are examples she changes, and say so in the file.
  assert.deepEqual(DATA.FACIAL.map(f => [f.id, f.ml]), [['cleanser', 5], ['exfoliant', 3], ['mask', 8], ['serum', 1], ['moisturiser', 2], ['spf', 2]]);
  assert.match(screens, /It’s only our example\. Measure yours once\./);
});

test('the words are plain, guide and never order, and promise nothing', () => {
  [['program-data.js', words], ['program.js', screens], ['program-math.js', sums], ['program.css', look], ['ready.html', door]].forEach(([name, text]) => {
    assert.ok(!text.includes('\u2014'), name + ' has no em dash');
    const said = name === 'program-data.js' ? text.replace(/Nothing here says "must" or "required"\./, '') : text;
    assert.ok(!/\bmust\b|\brequired\b|\bguarantee/i.test(said), name + ' never orders or guarantees');
  });
  // The license module sends her to her own board and the EIN module to the IRS, in the guide's own words.
  assert.match(DATA.EIN.link, /^https:\/\/www\.irs\.gov\//);
  assert.ok(!/testimonial|clients say|members have/i.test(words + screens), 'no invented proof');
});

test('the program is kept in her plan by one engine write, changes nothing else but her collection, and sends nothing', () => {
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|navigator\.share/.test(screens), 'nothing is sent anywhere');
  assert.ok(!/getUserMedia|MediaRecorder/.test(screens), 'the app does not record');
  assert.ok(!/mm-launch-preview|mm-companion-sample|mm-companion-ui/.test(screens), 'it never opens the plan’s own storage');
  // Three engine calls change a plan, all through the host: the two collection writes of Module 23, and her program (Build 304).
  const writes = screens.match(/h\.change\(function \(plan\) \{[^\n]*/g) || [];
  assert.equal(writes.length, 3);
  assert.equal(writes.filter(wr => /h\.G\.collect\(plan, h\.knowledge/.test(wr)).length, 2);
  assert.equal(writes.filter(wr => /h\.G\.setProgram\(plan, h\.knowledge, next\); \}, true\)/.test(wr)).length, 1, 'her program is saved quietly, by the program part');
  assert.deepEqual([...new Set(screens.match(/\.G\.[a-zA-Z]+\(/g))].sort(), ['.G.collect(', '.G.setProgram('], 'no other engine write or sum');
  assert.match(screens, /state: 'interested'/, 'a kept bottle is only marked as one she likes: nothing reaches Money');
  // Beside her plan the device keeps only the switch. The two older names are Build 303's notes: read once, moved into her plan, then removed.
  assert.deepEqual([...new Set(screens.match(/'mm-program[a-z0-9-]*'/g))].sort(), ["'mm-program-on'", "'mm-program-sample-v1'", "'mm-program-v1'"]);
  assert.match(screens, /OLD_KEYS = \['mm-program-v1', 'mm-program-sample-v1'\]/);
  assert.equal((screens.match(/localStorage\.setItem\(/g) || []).length, 1, 'the only thing it writes beside her plan is the switch');
  assert.match(screens, /localStorage\.setItem\(ON_KEY/);
});

test('it is switched on only by address, and never on the live app, the website or the sales demo', () => {
  const live = new RegExp(screens.match(/var LIVE = \/(.+?)\/,/)[1]);
  ['app.medspamilestone.com', 'medspamilestone.com', 'www.medspamilestone.com'].forEach(h => assert.ok(live.test(h), h + ' is live'));
  ['test.medspamilestone.com', 'localhost', 'companion.test', 'notmedspamilestone.com', 'app.medspamilestone.com.evil.test'].forEach(h => assert.ok(!live.test(h), h));
  assert.match(screens, /if \(w\.MMDemo \|\| LIVE\.test\(/, 'the sales page demo and the live addresses leave before anything is read');
  // The shell loads the program before the app, so the app can ask it; the app tour stays out of it.
  const order = ['/companion/program-data.js', '/companion/program-math.js', '/companion/program.js', '/companion.js'].map(f => shell.indexOf('src="' + f));
  assert.ok(order.every(i => i > 0) && order.join() === [...order].sort((a, b) => a - b).join(), 'data, sums, screens, then the app');
  assert.match(shell, /href="\/companion\/program\.css\?v=\d+"/);
  assert.match(read('companion/ember-tour.js'), /!\(window\.MMProgram && window\.MMProgram\.active\(\)\)/);
  const app = read('companion.js');
  assert.match(app, /program\.owns\(tab\)\) stage\.innerHTML = program\.view\(host, tab, current\)/);
  assert.match(door, /name="robots" content="noindex"/); assert.match(door, /\/companion\?sample=1&program=1/);
});
