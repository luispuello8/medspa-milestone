// Sprint 2 (December 7): "Ask what the rent includes", answered one question at a time for one suite.
// The acceptance test from the brief, with real taps at 375 x 812 (and again at 1280):
//   Ruby's locked menu has a Signature facial and a Hydro facial; Suite A is chosen, Suite B is compared.
//   She opens the task, logs laundry "Included in rent" for Suite A, sets a Thursday follow-up about the sink and
//   leaves utilities unanswered. After a reload the three states are still there. On Thursday Today names the sink
//   question and Suite A; she logs the reply there, and only the sink question closes. Suite B, the laundry answer
//   and Money stay as they were. My Decision Log has both answers, dated.
// MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com. SHOTS=<folder> saves the two task screens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.SHOTS || '';
const TASK = 'step:space-included';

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
  const openTask = async () => {
    await nav('milestone');
    await page.locator('[data-cx=tile][data-id=space]').click();
    await page.locator('[data-act=week-item][data-v="' + TASK + '"]').first().click();
    await page.locator('.rq-list').waitFor();
  };
  const states = () => page.locator('.c-layer.is-open .rq-list li').evaluateAll(rows => rows.map(li => li.dataset.rq + ':' + li.dataset.state + ':' + li.querySelector('.rq-state').textContent.trim()));
  const chip = (name, text) => page.locator('.c-layer.is-open .fu-chips input[name="' + name + '"]').locator('xpath=..').filter({hasText: text}).click();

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
    // 1. The task: the suite she is asking, her locked menu, the questions for those treatments.
    await openTask();
    const sheet = page.locator('.c-layer.is-open').last();
    assert.match(await sheet.locator('.rq-head h3').innerText(), /Questions for Suite A/);
    assert.deepEqual(await sheet.locator('.rq-suites button').evaluateAll(b => b.map(x => x.getAttribute('aria-pressed'))), ['true', 'false']);
    const menuNames = await sheet.locator('.ms-locked-context .rg-chip').allInnerTexts();
    assert.ok(menuNames.some(n => /Signature facial/.test(n)) && menuNames.some(n => /Hydro facial/.test(n)), 'her own treatments: ' + menuNames.join(', '));
    assert.equal(await sheet.locator('.ms-locked-context .rg-chip img').count(), 2, 'with their pictures');
    assert.deepEqual((await states()).map(s => s.split(':').slice(0, 2).join(':')), ['rent:answered', 'utilities:open', 'laundry:open', 'sink:open']);
    const log = sheet.getByRole('button', {name: 'Log answers'});
    await inView(page, log, 'Log answers');
    say('Task', (await sheet.locator('.rq-head').innerText()).replace(/\s+/g, ' ') + ' · ' + menuNames.join(', ') + ' · ' + (await states()).join(' | '));
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'task-questions-375.png')});
    // 2. Log answers: laundry included, sink to confirm on Thursday, utilities left alone.
    await log.click();
    const form = page.locator('.c-layer.is-open .rq-form').last();
    await form.waitFor();
    assert.equal(await form.locator('.rq-q').count(), 4);
    await chip('laundry', 'Included in rent');
    await chip('sink', 'Need to confirm');
    await form.locator('[data-when=sink]').getByRole('button', {name: 'Thursday'}).click();
    assert.equal(await form.locator('[name=date-sink]').inputValue(), thursday);
    const save = form.getByRole('button', {name: 'Save answers'});
    await inView(page, save, 'Save answers');
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'log-answers-375.png')});
    await save.click();
    await page.locator('.c-layer.is-open .rq-list').waitFor();
    await page.waitForTimeout(300);
    const saved = await states();
    assert.deepEqual(saved.map(s => s.split(':').slice(0, 2).join(':')), ['rent:answered', 'utilities:open', 'laundry:answered', 'sink:waiting'], 'back on the same task');
    // 3. Reload: all three states are kept, and the task is still open.
    await page.reload();
    await openTask();
    assert.deepEqual(await states(), saved, 'after reload');
    say('After reload', (await states()).join(' | '));
    let now = await g();
    assert.equal(now.roadmap.items.find(i => i.id === TASK).done, false);
    const event = now.calendar.events.find(e => e.kind === 'callback' && e.key === TASK + '#sink@s1');
    assert.equal(event.date, thursday); assert.match(event.title, /Sink installation for the hydro facial machine · Suite A/);
    say('Calendar', event.date + ' · ' + event.title);
    // 4. Thursday: Today names the sink question and Suite A; the reply is the sink answer.
    await page.clock.setFixedTime(new Date(thursday + 'T18:00:00Z'));
    await page.reload();
    await nav('today');
    const card = page.locator('.tc-card:not([inert])[data-ref^="callback:"]');
    assert.match(await card.innerText(), /Sink installation for the hydro facial machine/);
    assert.match(await card.innerText(), /Suite A/);
    say('Today on ' + thursday, (await card.innerText()).replace(/\s+/g, ' ').trim().slice(0, 160));
    await card.getByRole('button', {name: 'Log reply'}).click();
    const reply = page.locator('.c-layer.is-open .rq-form').last();
    assert.equal(await reply.locator('.rq-q').count(), 1, 'only the sink question');
    await chip('sink', 'Landlord pays to install');
    await reply.getByRole('button', {name: 'Save answer'}).click();
    await page.locator('.c-layer.is-open .rq-list').waitFor();
    await page.waitForTimeout(300);
    assert.deepEqual((await states()).map(s => s.split(':').slice(0, 2).join(':')), ['rent:answered', 'utilities:open', 'laundry:answered', 'sink:answered']);
    now = await g();
    assert.equal(now.roadmap.callbacks.length, 0, 'the sink follow-up closed');
    assert.equal(now.roadmap.items.find(i => i.id === TASK).done, false, 'still hers to tick');
    // Suite B, the laundry answer and Money.
    const room = now.room.tasks[TASK];
    assert.equal(room.suites.find(s => s.id === 's2').questions.find(q => q.id === 'laundry').answer, 'Costs extra · $3 a load × 12 loads a month');
    assert.equal(room.suites.find(s => s.id === 's1').questions.find(q => q.id === 'laundry').answer, 'Included in rent');
    assert.equal(now.money.expenses['cost:laundry'].amount, 0); assert.equal(now.money.expenses['cost:laundry'].fromSpace.label, 'Suite A');
    assert.equal(now.money.monthly.total, before.money.monthly.total, 'Money totals unchanged');
    assert.equal(now.money.expenses['cost:rent'].amount, 1450);
    say('Money', 'rent $' + now.money.expenses['cost:rent'].amount + ' (Suite A) · laundry $' + now.money.expenses['cost:laundry'].amount + ' included (Suite A) · monthly total ' + now.money.monthly.total + ' before and after');
    // My Decision Log: both answers, dated.
    await page.keyboard.press('Escape').catch(() => {});
    for (let n = 0; n < 4 && await page.locator('.c-layer.is-open [data-act=close]').count(); n++) { await page.locator('.c-layer.is-open [data-act=close]').last().click(); await page.waitForTimeout(250); }
    await nav('today');
    await page.locator('.th-strip .th-profile summary').click();
    await page.locator('.th-strip [data-cx=decisionLog]').click();
    const logText = await page.locator('.c-layer.is-open').last().innerText();
    assert.match(logText, /Sink: Landlord pays to install/); assert.match(logText, /Laundry: Included in rent/);
    say('My Decision Log', 'Sink: Landlord pays to install (' + thursday + ') · Laundry: Included in rent (' + f.D + ')');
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
