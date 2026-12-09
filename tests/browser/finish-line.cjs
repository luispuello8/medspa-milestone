// Build 136: the Finish Line saves her actual opening day. A founder with every step done opens My Road, picks a
// day, taps "Mark my practice open", reloads, changes the day, and her planned launch date never moves.
//   MM_TEST_STAGING=1  run on https://test.medspamilestone.com
//   ENGINE=webkit      a Safari-engine phone (iPhone 13) instead of a Chrome-engine one (375 x 812)
//   SHOTS=<folder>     save screenshots
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const R = require('./lib/road.cjs');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.SHOTS || '';

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const {G, K, D} = f;
  // Every step done, her vision complete, her menu sealed and her numbers reviewed.
  let plan = f.finished(f.lockedMenu());
  plan = G.completeServiceVision(f.input(plan), 'know'); plan = G.setCapital(plan, 5000);
  plan = G.reviewMoney(plan, K, f.guide(plan).money.review.rev, D);
  assert.equal(f.guide(plan).roadmap.complete, true, 'every step in the sample plan is done');
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const context = await browser.newContext(engine === 'webkit' ? {...pw.devices['iPhone 13'], reducedMotion: 'reduce'} : {viewport: {width: 375, height: 812}, hasTouch: true, reducedMotion: 'reduce'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const shot = async name => { if (shots) { await page.waitForTimeout(300); await page.screenshot({path: path.join(shots, 'finish-' + engine + '-' + name + '.png')}); } };
  const g = () => page.evaluate(() => MMCompanionHost.guide());
  try {
    await page.clock.setFixedTime(new Date(D + 'T15:00:00Z'));
    if (!live) await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
      if (u.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
    await page.locator('nav [data-v=services]').waitFor();
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, firstName: 'Ruby', guide: plan, answers}));
    }, {plan, answers: f.A()});
    await page.reload();
    // Build 165: My Milestone retired into My Road; the finish card sits there once every step is done.
    await R.road(page);
    const form = page.locator('[data-opening-form]');
    await form.waitFor();
    const start = await g(), target = start.openingDate;
    assert.deepEqual(start.practiceOpening, {openedOn: '', target, ready: true});
    assert.equal(await page.locator('.le-finish h2').innerText(), 'Your opening plan is complete');
    // The field and the button are live now that the engine can save the day.
    const day = form.locator('[name=day]'), submit = form.locator('button[type=submit]');
    assert.equal(await day.isDisabled(), false); assert.equal(await submit.isDisabled(), false);
    assert.equal((await submit.innerText()).trim(), 'Mark my practice open');
    assert.equal(await form.getByText('coming in a future update').count(), 0);
    await shot('1-ready');
    await day.fill('2026-12-03');
    await submit.click();
    await page.getByText('Practice marked open.').waitFor();
    let now = await g();
    assert.deepEqual([now.practiceOpening.openedOn, now.openingDate], ['2026-12-03', target]);
    await shot('2-marked');
    // After a reload the day is still there, and the button now saves a change.
    await page.reload();
    await R.road(page);
    await form.waitFor();
    assert.equal(await day.inputValue(), '2026-12-03');
    assert.equal((await submit.innerText()).trim(), 'Save opening day');
    await day.fill('2026-12-01');
    await submit.click();
    await page.waitForFunction(() => MMCompanionHost.guide().practiceOpening.openedOn === '2026-12-01');
    now = await g();
    assert.equal(now.openingDate, target, 'her planned launch date never moves');
    assert.deepEqual(now.homeJourney.chapters.map(c => c.state), start.homeJourney.chapters.map(c => c.state), 'marking the day changes no candle');
    // Today still shows the date she planned for.
    await page.locator('nav [data-v=today]').click();
    await page.locator('[data-cx=todayPeriod][data-id=today]').click();
    const launch = (await page.locator('.th-launch-date').innerText()).trim();
    assert.match(launch, /^Launch /);
    assert.deepEqual(errors, []);
    console.log('1. Mark my practice open: the day is saved (' + '2026-12-03' + '), reads "Practice marked open." and is there after a reload');
    console.log('2. Save opening day changes it; her planned launch target stays ' + target + ' ("' + launch + '" on Today); no candle changes');
    console.log((live ? 'test.medspamilestone.com' : 'local files') + ' · ' + engine + ' · Finish Line checks passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
