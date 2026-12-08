// Build 116 (the founder's review of PR 76, December 6). Three founders, at 375 x 812 and at 1280 wide:
//  1. Ruby, with two competing suites: a landlord follow-up for Suite A and for Suite B, moved, answered from Today,
//     reloaded; Suite B's terms (per load) previewed before choosing it, then her loads; Money names the suite and
//     keeps her own quote; My Decision Log in its order, and the PDFs she downloads checked byte by byte.
//  2. A returning founder with weekly tasks saved and a follow-up kept in the PR 76 shape (task id only).
//  3. A founder whose plan is complete.
// MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com and prints what each screen showed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.SHOTS || '';
const LANDLORD = 'step:space-landlord', INCLUDED = 'step:space-included';

async function open(browser, width, f, plan, seen) {
  const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1, acceptDownloads: true});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date(f.D + 'T18:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
  await page.locator('nav [data-v=services]').click();
  if (live && seen && !seen.some(s => s.startsWith('Build'))) {
    const build = await page.evaluate(async () => (await fetch('/build.json', {cache: 'no-store'})).json());
    seen.push('Build: ' + build.build + ' · ' + String(build.commit).slice(0, 7) + ' · engine ' + build.engine);
  }
  await page.evaluate(({plan, answers}) => {
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan, answers: f.A()});
  await page.reload();
  page.nav = id => page.locator('nav [data-v="' + id + '"]').click();
  // Build 134: a step opens its task sheet first, from My Milestone too. Its follow-ups and suite terms are behind
  // Task options, which is folded on the rent task.
  page.task = async id => {
    // Saving a follow-up returns to the task sheet, which stays open over the list: close it before the next tap.
    for (let n = 0; n < 4 && await page.locator('.c-layer.is-open').count(); n++) { await page.locator('.c-layer.is-open').last().locator('button[data-act=close]').first().click(); await page.waitForTimeout(350); }
    await page.locator('[data-act=week-item][data-v="' + id + '"]').first().click();
    const top = page.locator('.c-layer.is-open').last(), options = top.locator('[data-task-options]');
    await options.first().waitFor({state: 'attached'});
    if (!await options.first().isVisible()) await top.locator('details:not([open]) > summary').filter({hasText: /task options/i}).first().click();
    await options.first().click();
  };
  page.g = () => page.evaluate(() => MMCompanionHost.guide());
  page.chip = (name, text) => page.locator('.fu-chips input[name="' + name + '"]').locator('xpath=..').filter({hasText: text}).last().click();
  page.noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  return page;
}
const closeSheets = async page => { for (let n = 0; n < 4 && await page.locator('.c-layer.is-open [data-act=close]').count(); n++) { await page.locator('.c-layer.is-open [data-act=close]').last().click(); await page.waitForTimeout(250); } };
const download = async (page, click) => { const d = page.waitForEvent('download'); await click(); const file = await d; return {name: file.suggestedFilename(), bytes: fs.readFileSync(await file.path()).toString('latin1')}; };

async function twoSuites(browser, width, f, seen) {
  let plan = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    plan = f.G.setOffering(plan, f.K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, f.D);
  plan = f.G.setSpace(plan, 's1', {name: 'Suite A', rent: 1450, laundry: 'included', picked: true, termsOn: f.D});
  plan = f.G.setSpace(plan, 's2', {name: 'Suite B', rent: 1300, note: 'Owner Dana, lockbox 4471'});
  const page = await open(browser, width, f, plan, seen);
  const say = (screen, what) => { if (width === 375) seen.push(screen + ': ' + what); };
  try {
    // My Milestone > Space & Room > the landlord task: a follow-up for Suite A, then one for Suite B.
    await page.nav('milestone');
    await page.locator('[data-cx=tile][data-id=space]').click();
    await page.task(LANDLORD);
    await page.getByRole('button', {name: 'Set follow-up', exact: true}).click();
    await page.chip('target', 'Suite A');
    await page.locator('[name=subject]').fill('Is water included for the hydro machine?');
    await page.locator('[name=day]').fill(f.G.addDays(f.D, 3));
    await page.getByRole('button', {name: 'Save follow-up'}).click();
    await page.waitForTimeout(300);
    await page.task(LANDLORD);
    await page.getByRole('button', {name: 'Follow up with someone else'}).click();
    assert.equal(await page.locator('.fu-chips input[name=target]').count(), 1, 'only the suite she is not already waiting on');
    await page.locator('[name=subject]').fill('Is water included for the hydro machine?');
    await page.locator('[name=day]').fill(f.D);
    await page.getByRole('button', {name: 'Save follow-up'}).click();
    await page.waitForTimeout(300);
    let g = await page.g();
    assert.deepEqual(g.roadmap.callbacks.map(c => [c.key, c.date]), [[LANDLORD + '@s2', f.D], [LANDLORD + '@s1', f.G.addDays(f.D, 3)]]);
    assert.equal(g.calendar.events.filter(e => e.kind === 'callback').length, 2);
    say('Task sheet', 'two follow-ups, Suite A ' + f.G.addDays(f.D, 3) + ' and Suite B ' + f.D);
    // Move Suite A's date from its own row; Suite B is untouched.
    await page.task(LANDLORD);
    await page.locator('.fu-row', {hasText: 'Suite A'}).getByRole('button', {name: 'Change date'}).click();
    await page.locator('[name=day]').fill(f.G.addDays(f.D, 5));
    await page.getByRole('button', {name: 'Save follow-up'}).click();
    await page.waitForTimeout(300);
    await page.reload();
    g = await page.g();
    assert.deepEqual(g.roadmap.callbacks.map(c => [c.key, c.date]), [[LANDLORD + '@s2', f.D], [LANDLORD + '@s1', f.G.addDays(f.D, 5)]], 'after reload');
    // Today: Suite B is due. The approved layout (Ember brief): the due card first, the week strip, the candle journey folded below.
    await page.nav('today');
    const card = page.locator('.tc-card:not([inert])[data-ref^="callback:"]');
    assert.match(await card.innerText(), /Is water included for the hydro machine\?/);
    assert.match(await card.innerText(), /Suite B/);
    assert.equal(await page.locator('.th-home .cinema-staircase').count(), 0, 'the staircase is not on the Today tab (Build 121)');
    assert.match(await page.locator('[data-cx=todayPeriod][data-id=journey]').innerText(), /Journey\s*\d\/7/, 'Candle Journey is the second tab, with the candles lit');
    assert.equal(await page.locator('.fu-week').count(), 1, 'the week strip');
    say('Today', (await card.innerText()).replace(/\s+/g, ' ').trim());
    const home=page.locator('.th-home');
    assert(await home.locator(':scope > .th-calendar').isVisible());
    const strip=card.locator('.tc-ember-note'),photo=card.locator('.tc-photo'); // Build 120: the card-swap layout
    assert(await photo.evaluate(img=>img.complete && img.naturalWidth>0));
    assert(await strip.locator('img').evaluate(img=>img.complete && img.naturalWidth>0));
    for(const id of ['journey','today']){ // Build 121: two tabs
      const tab=home.locator('[data-cx=todayPeriod][data-id='+id+']');
      await tab.click();assert.equal(await tab.getAttribute('aria-pressed'),'true');
    }
    await strip.locator('summary').click();
    assert.match(await strip.locator('p').innerText(),/follow.up|reply/i);
    assert((await photo.boundingBox()).y<(await strip.boundingBox()).y);
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'today-follow-up-375.png')});
    await page.noOverflow();
    // "Open task" lands on the same record.
    await card.locator('.th-follow-options summary').click();
    await card.getByRole('button', {name: 'Open task'}).click();
    const sheetText = await page.locator('.c-layer.is-open').last().innerText();
    assert.match(sheetText, /Suite A/); assert.match(sheetText, /Suite B/);
    await closeSheets(page);
    // Log Suite B's reply from Today.
    await page.locator('.tc-card:not([inert])[data-ref^="callback:"] [data-cx=callbackReply]').click();
    await page.locator('[name=answer]').fill('Suite B: water included, laundry $3 a load.');
    await page.getByRole('button', {name: 'Save reply'}).click();
    await page.waitForTimeout(300);
    await page.reload();
    g = await page.g();
    assert.equal(await page.locator('.tc-card:not([inert])[data-ref^="callback:"]').count(), 0, 'nothing due now');
    assert.deepEqual(g.roadmap.callbacks.map(c => c.key), [LANDLORD + '@s1'], 'Suite A still waits');
    assert.equal(g.roadmap.items.find(i => i.id === LANDLORD).done, false, 'a reply is not completion');
    assert.equal(g.calendar.events.filter(e => e.kind === 'callback').length, 1);
    say('After reply and reload', 'Suite A follow-up kept for ' + g.roadmap.callbacks[0].date + '; task still open');

    // Suite terms: Suite B per load, no loads yet. Preview first, then choose.
    await page.nav('milestone');
    await page.locator('[data-cx=tile][data-id=space]').click();
    await page.task(INCLUDED);
    { const more = page.locator('.c-layer.is-open .rq-more:not([open]) > summary'); if (await more.count()) await more.last().click(); } await page.getByRole('button', {name: 'Record suite terms'}).click();
    await page.chip('suite', 'Suite B');
    await page.chip('laundry', 'Per load');
    await page.locator('[name=rate]').fill('3');
    const budget = (await page.g()).money.monthly.total;
    await page.getByRole('button', {name: 'Save terms'}).click();
    await page.waitForTimeout(300);
    assert.equal((await page.g()).money.monthly.total, budget, 'a suite she is comparing leaves the budget alone');
    await page.task(INCLUDED);
    { const more = page.locator('.c-layer.is-open .rq-more:not([open]) > summary'); if (await more.count()) await more.last().click(); } await page.getByRole('button', {name: 'Record suite terms'}).click();
    await page.chip('suite', 'Suite B');
    await page.getByRole('button', {name: 'Choose this suite'}).click();
    const preview = await page.locator('.fu-preview').innerText();
    assert.match(preview, /\$1,450 a month → \$1,300 a month/);
    assert.match(preview, /Per load, loads a month still to estimate/);
    say('Choose this suite preview', preview.replace(/\s+/g, ' ').trim());
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'suite-preview-375.png')});
    await page.getByRole('button', {name: 'Choose Suite B'}).click();
    await page.waitForTimeout(300);
    g = await page.g();
    assert.deepEqual([g.money.expenses['cost:rent'].amount, g.money.expenses['cost:rent'].fromSpace.label], [1300, 'Suite B']);
    assert.deepEqual([g.money.expenses['cost:laundry'].amount, g.money.expenses['cost:laundry'].note], [null, 'loads-needed']);
    // Her loads: now Money counts it, as hers, and names Suite B.
    await page.task(INCLUDED);
    { const more = page.locator('.c-layer.is-open .rq-more:not([open]) > summary'); if (await more.count()) await more.last().click(); } await page.getByRole('button', {name: 'Record suite terms'}).click();
    await page.locator('[name=loads]').fill('12');
    await page.getByRole('button', {name: 'Save terms'}).click();
    await page.waitForTimeout(300);
    await page.reload();
    g = await page.g();
    assert.deepEqual([g.money.expenses['cost:laundry'].amount, g.money.expenses['cost:laundry'].evidence], [36, 'allowance']);
    await page.nav('money');
    await page.locator('.ml-ledger [data-cx=moneyPane]').filter({hasText: 'Monthly'}).first().click();
    if (await page.locator('[data-cx=moneyFolds][data-id=open]').count()) await page.locator('[data-cx=moneyFolds][data-id=open]').click();
    await page.evaluate(() => document.querySelectorAll('.ml-ledger details').forEach(d => { d.open = true; }));
    const moneyText = await page.locator('.ml-ledger').innerText();
    assert.match(moneyText, /Suite B: \$3 a load × 12 loads/, 'the Money row names the suite');
    assert.match(moneyText, /From Suite B, terms saved/, 'and the rent row too');
    say('Money (Monthly)', (moneyText.match(/[^\n]*Suite B[^\n]*/g) || []).join(' | '));
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'money-suite-375.png'), fullPage: true});
    // Her own laundry quote wins and the conflict is said.
    await page.evaluate(({K, D}) => MMCompanionHost.change(p => MMGuide.setCost(p, MMGuideKnowledge, 'cost:laundry', {amount: 65, kind: 'quote'}, D)), {D: f.D});
    g = await page.g();
    assert.deepEqual([g.money.expenses['cost:laundry'].amount, g.money.expenses['cost:laundry'].conflict.spaceAmount], [65, 36]);

    // My Decision Log: order, history, and the PDF she downloads.
    await page.nav('today');
    await page.locator('.th-strip .th-profile summary').click();
    await page.locator('.th-strip [data-cx=decisionLog]').click();
    const titles = await page.locator('.fu-log h3').allInnerTexts();
    assert.deepEqual(titles, ['Current terms', 'Still waiting to hear', 'Decisions and replies, by date', 'Task notes']);
    const logText = await page.locator('.c-layer.is-open').last().innerText();
    assert.match(logText, /Suite B · Chosen for opening/);
    assert.match(logText, /Suite B: water included, laundry \$3 a load\./);
    say('My Decision Log', titles.join(' > '));
    const log = await download(page, () => page.locator('[data-log-pdf]').click());
    assert.equal(log.name, 'my-decision-log.pdf'); assert.ok(log.bytes.startsWith('%PDF-'));
    assert.ok(log.bytes.includes('Current terms') && log.bytes.includes('Still waiting to hear'), 'the PDF has the log in it');
    await closeSheets(page);
    // The Blueprint she shares has none of it.
    await page.locator('.th-strip .th-profile summary').click();
    await page.locator('.th-strip [data-cx=blueprint]').click();
    const blue = await download(page, () => page.locator('[data-pdf-file]').click());
    assert.ok(blue.bytes.startsWith('%PDF-'));
    for (const words of ['Suite A', 'Suite B', 'Dana', 'lockbox', 'water included', 'hydro machine?', 'Current terms']) assert.equal(blue.bytes.includes(words), false, 'Blueprint PDF: ' + words);
    say('Launch Blueprint PDF', 'no suite names, notes, follow-up subjects or replies');
    // What would go to the server: dates and ids only.
    const shared = await page.evaluate(() => JSON.stringify(MMGuide.shareable(JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide)));
    for (const words of ['Suite A', 'Suite B', 'Dana', 'lockbox', 'water included', 'hydro machine?']) assert.equal(shared.includes(words), false, 'server copy: ' + words);
    say('Server copy', 'follow-up keys and dates only: ' + JSON.stringify(JSON.parse(shared).ext?.roadmap?.callbacks || {}));
    await page.noOverflow();
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function returning(browser, width, f, seen) {
  // Weekly tasks saved last session, and a follow-up kept in the PR 76 shape (task id only), now overdue.
  let plan = f.menu();
  for (const id of ['step:sup-list', 'step:space-needs', 'step:biz-name']) plan = f.G.pinStep(plan, f.K, id, f.D);
  plan = JSON.parse(JSON.stringify(plan));
  plan.ext = Object.assign({}, plan.ext, {roadmap: Object.assign({}, plan.ext.roadmap, {callbacks: {'step:sup-terms': {date: f.G.addDays(f.D, -2), subject: 'Opening order minimum?'}}})});
  const page = await open(browser, width, f, plan, seen);
  try {
    await page.nav('today');
    const card = page.locator('.tc-card:not([inert])[data-ref^="callback:"]');
    assert.match(await card.innerText(), /overdue/i);
    assert.match(await card.innerText(), /Opening order minimum\?/);
    // Build 120 (the card-swap layout): while a follow-up is due, other cards to do meanwhile, and her week under This Week.
    assert.match(await page.locator('.tc-card:not([inert]) .tc-pos').innerText(), /^1 of [23]$/, 'something to do while she waits');
    await page.locator('[data-cx=todayWeek]').first().click(); await page.locator('.td-body').waitFor();
    assert.ok(await page.locator('.td-body .td-row').count() >= 2, 'her saved rows are under View week');
    await page.locator('.c-layer.is-open .cx-close').last().click(); await page.waitForTimeout(450);
    if (width === 375) seen.push('Returning founder, Today: ' + (await card.innerText()).replace(/\s+/g, ' ').trim());
    await page.locator('.tc-card:not([inert])[data-ref^="callback:"] [data-cx=callbackReply]').click();
    await page.locator('[name=answer]').fill('No minimum for the first order.');
    await page.getByRole('button', {name: 'Save reply'}).click();
    await page.waitForTimeout(300);
    await page.reload();
    const g = await page.g();
    assert.equal(g.roadmap.callbacks.length, 0);
    assert.equal(g.desk.steps.filter(i => i.week).length >= 3, true, 'the weekly tasks survived');
    await page.nav('today');
    assert.equal(await page.locator('.tc-card:not([inert])[data-ref^="callback:"]').count(), 0); assert.match(await page.locator('.tc-card:not([inert]) .tc-pos').innerText(), / of 3$/, 'her week is back on Today, as cards'); await page.locator('[data-cx=todayWeek]').first().click(); await page.locator('.td-body').waitFor(); assert.ok(await page.locator('.td-body .td-row').count() >= 2, 'and under View week');
    if (width === 375) seen.push('Returning founder after the reply: ' + await page.locator('.td-body .td-row').count() + ' rows this week');
    await page.noOverflow();
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function completed(browser, width, f, seen) {
  const page = await open(browser, width, f, f.finished(f.menu()), seen);
  try {
    await page.nav('today');
    assert.equal(await page.locator('.tc-card:not([inert])[data-ref^="callback:"]').count(), 0);
    await page.nav('milestone');
    await page.locator('[data-cx=tile][data-id=space]').click();
    await page.locator('.th-strip .th-profile summary, .c-profile-slot .th-profile summary').first().click().catch(() => {});
    await page.nav('today');
    await page.locator('.th-strip .th-profile summary').click();
    await page.locator('.th-strip [data-cx=decisionLog]').click();
    assert.equal(await page.locator('.fu-log h3').count(), 4);
    if (width === 375) seen.push('Completed plan: Today has no follow-up card; Decision Log opens with ' + (await page.locator('.fu-log h3').allInnerTexts()).join(' > '));
    await page.noOverflow();
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  const seen = [];
  try {
    for (const width of live ? [375, 1280] : [375, 1280]) {
      await twoSuites(browser, width, f, seen); console.log(width + 'px two suites passed');
      await returning(browser, width, f, seen); console.log(width + 'px returning founder passed');
      await completed(browser, width, f, seen); console.log(width + 'px completed plan passed');
    }
    if (live || process.env.SHOW) console.log(seen.map(s => '  ' + s).join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
