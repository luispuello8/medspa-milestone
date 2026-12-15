// Build 115 (the founder, December 6: "Medspa Milestone is one connected launch plan ... A founder should answer a
// question once"). One sample plan, opening with Signature facial and Hydro facial, walked across the screens:
// My Milestone opens the rent task in one tap, "This week" puts it on Today without completing it, Today opens the
// same task after a reload, Hydro facial moved to For later takes its question away, completing the task is a
// separate tap, her answers survive a reload, and Money and the Blueprint read the same plan (an answer about a suite
// she has not chosen changes no amount). Lease review and the landlord follow-up carry the answer forward.
// Builds 146 and 151 (the one-sheet standard Lu approved, docs/contracts/task-sheet-standard.md): the rent task is
// one Ask and wait sheet (.task-contract-sheet) per suite. The old .rg-sheet room guide, with its menu chips, free-text
// note and its own "+ This week" / "Mark complete" buttons, is gone: she schedules with "Do this later", completes
// with "Answered" and taps what the landlord said (docs/contracts/engine-parts.md, "Build 144: one sheet per task").
// So the walk now has one suite she is weighing (Suite A), where the answers live.
// MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com at 375 x 812 and prints what each screen showed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {chapter, step} = require('./lib/road.cjs');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.SHOTS || '';
const LAUNDRY = /Can I use the washer and dryer for client towels\?/;
const HYDRO = /For my hydro facial machine, is there a sink I can use, and is water included\?/;

async function check(browser, width, f) {
  const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1});
  const errors = [], seen = [];
  const saw = (screen, what) => { seen.push(screen + ': ' + what); };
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
  try {
    await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    if (live) {
      const build = await page.evaluate(async () => (await fetch('/build.json', {cache: 'no-store'})).json());
      saw('Build', build.build + ' · ' + String(build.commit).slice(0, 7) + ' · engine ' + build.engine);
    }
    saw('Engine in the page', await page.evaluate(() => MMGuide.VERSION));
    // A fresh sample plan opening with two facials and one suite she is weighing, made with the engine's own writes.
    let plan = f.vision();
    for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
      plan = f.G.setOffering(plan, f.K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, f.D);
    plan = f.G.setTreatments(plan, f.K, 'skin', ['trt:signature', 'trt:hydro'], f.D);
    plan = f.G.setSpace(plan, 's1', {name: 'Suite A', rent: 1450});
    // Build 282: the room follows the space ("Ask what the rent includes" usually comes after "Visit two spaces"), and
    // Build 284: Today leads with her road's next planning candle (Money) until she has reviewed her numbers once. So she
    // has toured her spaces and reviewed Money; then Today offers the rent task as a way to start, as it did before.
    plan = f.G.setStep(plan, f.K, 'step:space-tour', true, f.D);
    plan = f.G.reviewMoney(plan, f.K, f.guide(plan).money.review.rev, f.D);
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
    }, {plan, answers: f.A()});
    await page.reload();
    const nav = id => page.locator('nav [data-v="' + id + '"]').click();
    // On Today the task is her pick (Build 161): its card opens the questions for the suite.
    const task = async id => {
      const row = page.locator('[data-act=week-item][data-v="' + id + '"]');
      if (await row.count()) return row.first().click();
      return page.locator('.tc-card[data-state=pick][data-ref^="task:' + id + '"] :is([data-cx=todayOpen],[data-act=week-item])').first().click();
    };
    const sheet = page.locator('.task-contract-sheet.is-open');
    const asks = () => sheet.locator('.ts-asks').innerText();
    const close = async () => { await sheet.locator('.cx-close').click(); await sheet.waitFor({state: 'detached'}); };
    const money = () => page.evaluate(() => { const g = MMCompanionHost.guide(), e = g.money.expenses;
      return JSON.stringify({rent: e['cost:rent'] && e['cost:rent'].amount, laundry: e['cost:laundry'] ? e['cost:laundry'].amount : 'no line', monthly: g.money.monthly && g.money.monthly.total}); });
    const answers = () => page.evaluate(() => Object.fromEntries(MMCompanionHost.guide().room.tasks['step:space-included'].suites[0].questions.map(q => [q.id, q.state === 'answered' ? q.choice : q.state])));
    const moneyBefore = await money(), openBefore = await page.evaluate(() => MMCompanionHost.guide().blueprint.openCount);
    const rent = 'step:space-included';

    // 1. My Road (Build 165: My Milestone retired into it): under the Space & Room candle, one tap on the task title
    //    opens it, with the questions her menu raises for Suite A.
    await chapter(page, 'space');
    await task(rent);
    assert.match(await sheet.locator('h2').innerText(), /Ask what the rent includes/);
    assert.equal(await sheet.locator('[data-ts=target][data-value=s1]').getAttribute('aria-pressed'), 'true');
    let text = await asks();
    assert.match(text, LAUNDRY, 'the laundry question');
    assert.match(text, HYDRO, 'the hydro sink and water question');
    saw('My Road · Ask what the rent includes', 'open in one tap for Suite A; laundry and hydro sink/water questions shown');
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'room-rent-task.png')});

    // 2. "This week" schedules it in one tap and does not complete it.
    await sheet.locator('[data-ts=later]').click();
    await sheet.locator('[data-ts=schedule][data-value=this]').click();
    await sheet.waitFor({state: 'detached'});
    const scheduled = await page.evaluate(id => { const g = MMCompanionHost.guide(), i = g.roadmap.items.find(x => x.id === id); return {week: i.week === g.desk.weekOf, done: i.done}; }, rent);
    assert.deepEqual(scheduled, {week: true, done: false});
    saw('My Road · Do this later › This week', 'on this week, not complete');

    // 3. Reload, Today opens the same task.
    await page.reload(); await nav('today');
    // Build 161: Today offers it as the Space & Room way to start (she planned it for this week); Start puts it on Today.
    const start = page.locator('.th-home .tc-starter[data-id^="task:' + rent + '"]');
    assert.ok(await start.count(), 'the task is on Today');
    await start.first().click();
    await page.locator('.tc-card[data-state=pick] [data-cx=todayOpen]').click();
    await sheet.waitFor();
    assert.match(await sheet.locator('h2').innerText(), /Ask what the rent includes/);
    assert.equal(await sheet.locator('[data-ts=stand][data-value=none]').getAttribute('aria-pressed'), 'true', 'still to ask');
    saw('Today after reload', 'task listed under this week; opens the same sheet, still To ask');
    await close();

    // 4. Hydro facial moves to For later: its question goes. (The same engine write Services makes.)
    await page.evaluate(() => MMCompanionHost.change(p => MMGuide.setTreatmentIntent(p, MMCompanionHost.knowledge, 'trt:hydro', 'later', MMCompanionHost.today()), true));
    await task(rent);
    text = await asks();
    assert.doesNotMatch(text, /hydro facial machine/);
    assert.match(text, LAUNDRY);
    saw('Today · Hydro facial For later', 'hydro question gone, laundry stays');

    // 5. Completing is its own tap; she taps what the landlord said, and every screen reads it.
    await sheet.locator('[data-ts=stand][data-value=done]').click();
    assert.equal(await sheet.locator('[data-wrap=sink]').count(), 0, 'no sink answer to give without the hydro facial');
    await sheet.locator('[data-ts="field:laundry"][data-value=included]').click();
    await sheet.locator('[data-ts="field:utilities"][data-value=included]').click();
    assert.equal(await sheet.locator('[data-ts="field:laundry"][data-value=included]').getAttribute('aria-pressed'), 'true');
    const saved = await answers();
    assert.equal(saved.laundry, 'included', 'laundry saved on Suite A');
    assert.equal(saved.utilities, 'included', 'utilities saved on Suite A');
    await sheet.locator('.ts-foot [data-act=close]').click();
    await sheet.waitFor({state: 'detached'});
    const after = await page.evaluate(id => { const g = MMCompanionHost.guide(), i = g.roadmap.items.find(x => x.id === id), tile = g.tiles.find(t => t.id === 'space');
      return {done: i.done, tile: tile && (tile.done + '/' + tile.total), open: g.blueprint.openCount, space: (g.blueprint.sections.find(s => s.id === 'roadmap') || {lines: []}).lines.map(l => l.label + ' ' + l.value).filter(l => /Space/.test(l)).join('; ')}; }, rent);
    assert.equal(after.done, true);
    saw('Today · Answered', 'step done; laundry and utilities included for Suite A; Space & Room tile ' + after.tile);
    saw('Blueprint', 'open items ' + openBefore + ' before, ' + after.open + ' after' + (after.space ? '; ' + after.space : ''));
    assert.equal(await money(), moneyBefore, 'answers about a suite she has not chosen change no amount in Money');
    saw('Money after completion', 'unchanged ' + moneyBefore);
    // Her answers survive a reload.
    // Build 162: a finished step stays in the milestone's Done list (Build 165: "Done in Space & Room" on My Road).
    await page.reload(); await (await step(page, rent, 'space')).first().click();
    assert.equal(await sheet.locator('[data-ts=stand][data-value=done]').getAttribute('aria-pressed'), 'true');
    assert.equal(await sheet.locator('[data-ts="field:laundry"][data-value=included]').getAttribute('aria-pressed'), 'true');
    assert.equal(await sheet.locator('[data-ts="field:utilities"][data-value=included]').getAttribute('aria-pressed'), 'true');
    saw('My Road after reload', 'Answered, laundry and utilities included');
    await close();

    // 6. The landlord follow-up and the lease review carry the answer and ask only what is open.
    await task('step:space-landlord');
    text = await asks();
    assert.ok(text.includes('Which parts of the rent quote still need written confirmation?'));
    assert.doesNotMatch(text, /Which utilities and shared fees are included in the rent/, 'the rent question is not asked again');
    saw('My Road · Ask the landlord your questions', 'asks what still needs written confirmation');
    await close();
    await task('step:space-review');
    text = await asks();
    assert.ok(text.includes('Does the lease say whether laundry is included in the rent or billed separately?'));
    assert.doesNotMatch(text, /water for your hydro facial machine/);
    saw('My Road · Lease review', 'asks the lease to record laundry; no hydro question');
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'room-lease-review.png')});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
    assert.deepEqual(errors, []);
    return seen;
  } finally { await page.close(); }
}
(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch(process.env.PW_CHANNEL ? {channel: process.env.PW_CHANNEL} : {});
  try {
    for (const width of live ? [375] : [375, 1280]) {
      const seen = await check(browser, width, f);
      if (live || process.env.VERBOSE) seen.forEach(line => console.log('  ' + line));
      console.log(width + 'px' + (live ? ' on test' : '') + ': room guidance connected across My Road, Today, Money and the Blueprint passed');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
