// Build 115 (the founder, December 6: "Medspa Milestone is one connected launch plan ... A founder should answer a
// question once"). One sample plan, opening with Signature facial and Hydro facial, walked across the screens:
// My Milestone opens the rent task's guidance in one tap, "+ This week" puts it on Today without completing it, the
// landlord answer survives a reload and opens the same from Today, Hydro facial moved to For later takes its
// question away and keeps the answer, completing the task is a separate tap, and Money and the Blueprint read the
// same plan (a note changes no amount). Lease review and the landlord follow-up carry the answer forward.
// MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com at 375 x 812 and prints what each screen showed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.SHOTS || '';
// Sprint 2: the rent task lists its questions by name (the full wording is in Log answers).
const LAUNDRY = 'Laundry for client towels';
const ANSWER = 'Suite A: washer and dryer included in rent. Water included.';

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
    // A fresh sample plan opening with two facials, made with the engine's own writes.
    let plan = f.vision();
    for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
      plan = f.G.setOffering(plan, f.K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, f.D);
    plan = f.G.setTreatments(plan, f.K, 'skin', ['trt:signature', 'trt:hydro'], f.D);
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
    }, {plan, answers: f.A()});
    await page.reload();
    const nav = id => page.locator('nav [data-v="' + id + '"]').click();
    const task = id => page.locator('[data-act=week-item][data-v="' + id + '"]').first().click();
    const sheet = page.locator('.rg-sheet');
    const money = () => page.evaluate(() => { const g = MMCompanionHost.guide(), e = g.money.expenses;
      return JSON.stringify({rent: e['cost:rent'] && e['cost:rent'].amount, laundry: e['cost:laundry'] ? e['cost:laundry'].amount : 'no line', monthly: g.money.monthly && g.money.monthly.total}); });
    const moneyBefore = await money(), openBefore = await page.evaluate(() => MMCompanionHost.guide().blueprint.openCount);
    const rent = 'step:space-included';

    // 1. My Milestone: one tap on the task title opens its guidance.
    await nav('milestone');
    await page.locator('[data-cx=tile][data-id=space]').click();
    await task(rent);
    let text = await sheet.innerText();
    assert.ok(text.includes(LAUNDRY), 'the laundry question');
    assert.match(text, /Sink installation for the hydro facial machine/);
    assert.equal(await sheet.locator('.rg-chip').count(), 2);
    saw('My Milestone · Ask what the rent includes', 'guidance open in one tap; chips ' + (await sheet.locator('.rg-chip').allInnerTexts()).join(', ') + '; laundry and hydro sink/water questions shown');
    await sheet.locator('.rq-more > summary').click();
    await sheet.locator('textarea').fill(ANSWER);
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'room-rent-task.png')});

    // 2. "+ This week" schedules it in one tap and does not complete it.
    await sheet.locator('[data-room-week]').click();
    assert.equal(await sheet.locator('[data-room-week]').getAttribute('aria-pressed'), 'true');
    const scheduled = await page.evaluate(id => { const g = MMCompanionHost.guide(), i = g.roadmap.items.find(x => x.id === id); return {week: i.week === g.desk.weekOf, done: i.done}; }, rent);
    assert.deepEqual(scheduled, {week: true, done: false});
    saw('My Milestone · + This week', 'on this week, not complete');

    // 3. Reload, Today opens the same task with the same answer.
    await page.reload(); await nav('today');
    assert.ok(await page.locator('.th-home [data-act=week-item][data-v="' + rent + '"]').count(), 'the task is on Today');
    await task(rent);
    assert.equal(await sheet.locator('textarea').inputValue(), ANSWER);
    saw('Today after reload', 'task listed; opens the same sheet with "' + ANSWER + '"');
    await sheet.locator('[data-act=close]').click();

    // 4. Hydro facial moves to For later: its question goes, her answer stays. (The same engine write Services makes.)
    await page.evaluate(() => MMCompanionHost.change(p => MMGuide.setTreatmentIntent(p, MMCompanionHost.knowledge, 'trt:hydro', 'later', MMCompanionHost.today()), true));
    await task(rent);
    text = await sheet.innerText();
    assert.doesNotMatch(text, /hydro facial machine/);
    assert.ok(text.includes(LAUNDRY));
    assert.equal(await sheet.locator('.rg-chip').count(), 1);
    assert.equal(await sheet.locator('textarea').inputValue(), ANSWER);
    saw('Today · Hydro facial For later', 'hydro question gone, laundry stays, chip Signature only, answer kept');
    assert.equal(await money(), moneyBefore, 'a note changes no amount in Money');
    saw('Money', 'unchanged by the note ' + moneyBefore);

    // 5. Completing is its own tap; every screen reads it.
    await sheet.locator('[data-room-done]').click();
    await sheet.waitFor({state: 'detached'});
    const after = await page.evaluate(id => { const g = MMCompanionHost.guide(), i = g.roadmap.items.find(x => x.id === id), tile = g.tiles.find(t => t.id === 'space');
      return {done: i.done, tile: tile && (tile.done + '/' + tile.total), open: g.blueprint.openCount, space: (g.blueprint.sections.find(s => s.id === 'roadmap') || {lines: []}).lines.map(l => l.label + ' ' + l.value).filter(l => /Space/.test(l)).join('; ')}; }, rent);
    assert.equal(after.done, true);
    saw('Today · Mark complete', 'step done; Space & Room tile ' + after.tile);
    saw('Blueprint', 'open items ' + openBefore + ' before, ' + after.open + ' after' + (after.space ? '; ' + after.space : ''));
    assert.equal(await money(), moneyBefore, 'completing a call changes no amount in Money');
    saw('Money after completion', 'unchanged ' + moneyBefore);

    // 6. My Milestone shows it done; the landlord follow-up and the lease review carry the answer and ask only what is open.
    await nav('milestone'); await page.locator('[data-cx=tile][data-id=space]').click();
    await task('step:space-landlord');
    text = await sheet.innerText();
    assert.ok(text.includes(ANSWER));
    assert.ok(text.includes('Which parts of the rent quote still need written confirmation?'));
    assert.ok(!/\n\s*What the rent includes\s*\n/.test('\n' + text + '\n'), 'the rent question is not asked again');
    saw('My Milestone · Ask the landlord your questions', 'answer carried in; asks what still needs written confirmation');
    await sheet.locator('[data-act=close]').click();
    await task('step:space-review');
    text = await sheet.innerText();
    assert.ok(text.includes(ANSWER));
    assert.ok(text.includes('Does the lease say whether laundry is included in the rent or billed separately?'));
    assert.doesNotMatch(text, /water for your hydro facial machine/);
    saw('My Milestone · Lease review', 'answer carried in; asks the lease to record laundry; no hydro question');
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
      console.log(width + 'px' + (live ? ' on test' : '') + ': room guidance connected across My Milestone, Today, Money and the Blueprint passed');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
