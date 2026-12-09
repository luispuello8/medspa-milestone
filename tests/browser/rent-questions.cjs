// Sprint 2 (December 7): "Ask what the rent includes", answered one question at a time for one suite.
// The acceptance test from the brief, with real taps at 375 x 812 (and again at 1280):
//   Ruby's locked menu has a Signature facial and a Hydro facial; Suite A is chosen, Suite B is compared.
//   She opens the task, logs laundry "Included in rent" for Suite A, sets a Thursday follow-up about the sink and
//   leaves utilities unanswered. After a reload the three states are still there. On Thursday Today names the sink
//   question and Suite A; she logs the reply there, and only the sink question closes. Suite B, the laundry answer
//   and Money stay as they were. My Decision Log has both answers, dated.
// Build 146 made this task an "Ask and wait" sheet (docs/contracts/engine-parts.md, Build 144 table): she asks
// per suite and checks back on a day, so the follow-up belongs to Suite A, not to one question; once the landlord
// answers, the Answered tray takes Utilities, Laundry and Sink as pills, one per question. The walk below keeps the
// same story in that shape: Thursday follow-up for Suite A, the reply on Today, then laundry and sink answered and
// utilities left open, Suite B and Money as they were, and both answers dated in My Decision Log.
// MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com. SHOTS=<folder> saves the two task screens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.SHOTS || '';
const TASK = 'step:space-included';
const REPLY = 'Laundry is included. The landlord pays to install the sink.';

async function open(page, f, plan) {
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
  await page.locator('nav [data-v=services]').click();
  await page.evaluate(({plan, answers}) => {
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan, answers: f.A()});
  await page.reload();
}
const inView = async (page, locator, what) => {
  const box = await locator.boundingBox(), height = page.viewportSize().height;
  assert.ok(box && box.y >= 0 && box.y + box.height <= height, what + ' is on screen without scrolling (' + JSON.stringify(box) + ')');
};

async function walk(browser, width, f, seen) {
  const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date(f.D + 'T18:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  const say = (screen, what) => { if (width === 375) seen.push(screen + ': ' + what); };
  const g = () => page.evaluate(() => MMCompanionHost.guide());
  const nav = id => page.locator('nav [data-v="' + id + '"]').click();
  const sheet = page.locator('.task-contract-sheet.is-open');
  const openTask = async () => {
    await nav('milestone');
    await page.locator('[data-cx=tile][data-id=space]').click();
    const step = page.locator('[data-act=week-item][data-v="' + TASK + '"]').first();
    if (!await step.isVisible()) await page.locator('.mt-done summary').click();   // a finished step sits under Done
    await step.click();
    await sheet.waitFor();
    assert.equal(await page.locator('.c-layer.is-open').count(), 1, 'one sheet');
  };
  // Each question per suite, from the engine's room record: id:state.
  const states = async suite => (await g()).room.tasks[TASK].suites.find(s => s.id === suite).questions.map(q => q.id + ':' + q.state);
  const pressed = (ts, value) => sheet.locator('[data-ts="' + ts + '"][data-value="' + value + '"]').getAttribute('aria-pressed');
  const suitePills = () => sheet.locator('[data-ts=target]').evaluateAll(b => b.map(x => x.textContent.trim() + ':' + x.getAttribute('aria-pressed')));

  let plan = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    plan = f.G.setOffering(plan, f.K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, f.D);
  plan = f.G.completeMenu(plan, f.K, f.D);
  plan = f.G.recordSuiteTerms(plan, f.K, 's1', {name: 'Suite A', rent: 1450, picked: true}, f.D, 'Chose Suite A for opening');
  plan = f.G.recordSuiteTerms(plan, f.K, 's2', {name: 'Suite B', rent: 1300, laundry: 'load', laundryRate: 3, loadsPerMonth: 12}, f.D, 'Saved terms for Suite B');
  let thursday = f.G.addDays(f.D, 1);
  while (new Date(thursday + 'T12:00:00Z').getUTCDay() !== 4) thursday = f.G.addDays(thursday, 1);

  try {
    await open(page, f, plan);
    if (live && !seen.some(s => s.startsWith('Build'))) {
      const build = await page.evaluate(async () => (await fetch('/build.json', {cache: 'no-store'})).json());
      seen.push('Build: ' + build.build + ' · ' + String(build.commit).slice(0, 7) + ' · engine ' + build.engine);
    }
    const before = await g();
    // 1. The task: the suite she is asking, and the questions her locked menu raises (the sink, for the hydro machine).
    await openTask();
    assert.deepEqual(await suitePills(), ['Suite A:true', 'Suite B:false'], 'open on the chosen suite');
    const card = await sheet.locator('.ts-card').first().innerText();
    assert.match(card, /Rent in your plan: \$1,450 a month/);
    assert.match(card, /hydro facial machine.*sink/i, 'the sink question comes from her Hydro facial');
    // The locked-menu chips with treatment pictures were left out of the sheet in Build 146: the standard's plan card
    // names what she asks, and the questions above already say which treatment raises them.
    assert.deepEqual(await states('s1'), ['rent:answered', 'utilities:open', 'laundry:open', 'sink:open']);
    assert.equal(await pressed('stand', 'none'), 'true', 'nothing asked yet');
    say('Task', card.replace(/\s+/g, ' ').slice(0, 200) + ' · ' + (await states('s1')).join(' | '));
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'task-questions-375.png')});
    // 2. She has asked Suite A, and checks back on Thursday.
    await sheet.locator('[data-ts=stand][data-value=wait]').click();
    await sheet.locator('[data-ts=check][data-value=pick]').click();
    const day = sheet.locator('input[data-day=check]');
    await day.fill(thursday); await day.dispatchEvent('change');
    await page.waitForTimeout(300);
    assert.match(await sheet.locator('.ts-feedback span').innerText(), /Check back/);
    const done = sheet.locator('.ts-foot .primary');
    await inView(page, done, 'Done');
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'log-answers-375.png')});
    await done.click();
    // 3. Reload: Suite A is waiting with its day, Suite B is untouched, and the task is still open.
    await page.reload();
    await openTask();
    assert.equal(await pressed('stand', 'wait'), 'true', 'Suite A is waiting after reload');
    assert.equal((await g()).sheet.tasks[TASK].views.s1.check.date, thursday, 'with its day');
    await sheet.locator('[data-ts=target][data-value=s2]').click();
    assert.equal(await pressed('stand', 'none'), 'true', 'Suite B has its own state');
    await sheet.locator('.cx-close').click();
    let now = await g();
    assert.equal(now.roadmap.items.find(i => i.id === TASK).done, false);
    const event = now.calendar.events.find(e => e.kind === 'callback' && e.key === TASK + '@s1');
    assert.equal(event.date, thursday); assert.match(event.title, /Ask what the rent includes · Suite A/);
    say('Calendar', event.date + ' · ' + event.title);
    // 4. Thursday: Today names the task and Suite A; she logs the reply there and the follow-up closes.
    await page.clock.setFixedTime(new Date(thursday + 'T18:00:00Z'));
    await page.reload();
    await nav('today');
    const today = page.locator('.tc-card:not([inert])[data-ref^="callback:"]');
    assert.match(await today.innerText(), /What the rent includes/);
    assert.match(await today.innerText(), /Suite A/);
    say('Today on ' + thursday, (await today.innerText()).replace(/\s+/g, ' ').trim().slice(0, 160));
    await today.getByRole('button', {name: 'Log reply'}).click();
    const reply = page.locator('.c-layer.is-open form').last();
    assert.match(await reply.innerText(), /Suite A/);
    await reply.locator('textarea[name=answer]').fill(REPLY);
    await reply.getByRole('button', {name: 'Save reply'}).click();
    await page.waitForTimeout(500);
    now = await g();
    assert.equal(now.roadmap.callbacks.length, 0, 'the follow-up closed');
    assert.equal(now.roadmap.items.find(i => i.id === TASK).done, false, 'still hers to tick');
    for (let n = 0; n < 4 && await page.locator('.c-layer.is-open [data-act=close]').count(); n++) { await page.locator('.c-layer.is-open [data-act=close]').last().click(); await page.waitForTimeout(250); }
    // 5. The answers: laundry included and the landlord pays for the sink; utilities stay open.
    await openTask();
    assert.deepEqual(await suitePills(), ['Suite A:true', 'Suite B:false']);
    await sheet.locator('[data-ts=stand][data-value=done]').click();
    await sheet.locator('[data-ts="field:laundry"][data-value=included]').click();
    await sheet.locator('[data-ts="field:sink"][data-value=landlord]').click();
    await page.waitForTimeout(300);
    assert.equal(await pressed('field:laundry', 'included'), 'true');
    assert.equal(await pressed('field:sink', 'landlord'), 'true');
    assert.deepEqual(await states('s1'), ['rent:answered', 'utilities:open', 'laundry:answered', 'sink:answered']);
    await sheet.locator('.cx-close').click();
    await page.reload();
    await openTask();
    assert.equal(await pressed('field:laundry', 'included'), 'true', 'kept after reload');
    assert.equal(await pressed('field:sink', 'landlord'), 'true', 'kept after reload');
    say('After reload', (await states('s1')).join(' | '));
    await sheet.locator('.cx-close').click();
    // Suite B, the laundry answer and Money.
    now = await g();
    const room = now.room.tasks[TASK];
    assert.equal(room.suites.find(s => s.id === 's2').questions.find(q => q.id === 'laundry').answer, 'Costs extra · $3 a load × 12 loads a month');
    assert.equal(room.suites.find(s => s.id === 's1').questions.find(q => q.id === 'laundry').answer, 'Included in rent');
    assert.equal(now.money.expenses['cost:laundry'].amount, 0); assert.equal(now.money.expenses['cost:laundry'].fromSpace.label, 'Suite A');
    assert.equal(now.money.monthly.total, before.money.monthly.total, 'Money totals unchanged');
    assert.equal(now.money.expenses['cost:rent'].amount, 1450);
    say('Money', 'rent $' + now.money.expenses['cost:rent'].amount + ' (Suite A) · laundry $' + now.money.expenses['cost:laundry'].amount + ' included (Suite A) · monthly total ' + now.money.monthly.total + ' before and after');
    // My Decision Log: both answers and the reply.
    await nav('today');
    await page.locator('.th-strip .th-profile summary').click();
    await page.locator('.th-strip [data-cx=decisionLog]').click();
    const logText = await page.locator('.c-layer.is-open').last().innerText();
    assert.match(logText, /Sink: Landlord pays to install/); assert.match(logText, /Laundry: Included in rent/);
    assert.ok(logText.includes(REPLY), 'the reply she logged on Today');
    say('My Decision Log', 'Sink: Landlord pays to install · Laundry: Included in rent (' + thursday + ') · her reply');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  const seen = [];
  try {
    for (const width of [375, 1280]) { await walk(browser, width, f, seen); console.log(width + 'px rent questions passed'); }
    if (live || process.env.SHOW) console.log(seen.map(s => '  ' + s).join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
