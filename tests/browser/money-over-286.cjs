// Build 286: Money remembers how far over her budget she was when she reviewed. One founder, start to finish, on the
// real screens: over for the first time, her review, a small cost, a large cost, her review again, back within her
// budget, over again. MM_WIDTH (375 by default), MM_SHOT_DIR for pictures, PLAYWRIGHT_MODULE, PW_CHANNEL.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const width = Number(process.env.MM_WIDTH) || 375, shots = process.env.MM_SHOT_DIR, folder = path.resolve(__dirname, '../../public');
const FEE = 'cost:business-registration';
(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce'}), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(9000);
    await page.clock.setFixedTime(new Date(f.D + 'T17:00:00Z'));
    await page.route('**/*', r => {
      const url = new URL(r.request().url()); if (url.host !== 'companion.test') return r.abort();
      if (url.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(folder, url.pathname === '/companion' ? 'companion.html' : url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    await page.goto('https://companion.test/companion?sample=1'); await page.locator('.th-home').waitFor();
    // A reviewed plan, $100 under a budget that has room for a $10,000 fee.
    const answers = f.A({role: 'esthetician', services: ['skin']});
    const plan = f.G.setCost(f.lockedMenu(f.menu(f.vision(), {single: 65})), f.K, FEE, {amount: 10000, kind: 'quote'}, f.D);
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', s = JSON.parse(localStorage.getItem(key)); s.guide = plan; s.answers = answers; localStorage.setItem(key, JSON.stringify(s));
    }, {plan, answers});
    await page.reload(); await page.locator('.th-home').waitFor();
    // The budget is set from the To open total she sees: the app adds her opening list when it saves.
    const {budget, room} = await page.evaluate(day => {
      const H = MMCompanionHost, K = MMConnected.K; H.change(p => ({...p}));
      const total = H.guide().money.board.setup.total, budget = Math.ceil(total) + 100;
      H.change(p => MMGuide.setCapital(p, budget, day));
      const r = H.guide().money.review; H.change(p => MMGuide.reviewMoney(p, K, r.rev, day, r.over));
      return {budget, room: budget - H.guide().money.board.setup.total};
    }, f.G.addDays(f.D, -5));
    const five = budget * .05;
    const read = () => page.evaluate(() => { const g = MMCompanionHost.guide(), s = JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide;
      return {...g.money.review, candle: g.candles.find(c => c.id === 'money').state, lit: g.homeJourney.lit, saved: s.ext.visit.review, v: s.v}; });
    let n = 0;
    const shot = async name => { if (!shots) return; fs.mkdirSync(shots, {recursive: true}); await page.waitForTimeout(350); await page.screenshot({path: path.join(shots, ++n + ' ' + name + '-' + width + '.png')}); };
    // Her cost changes through the app's own save, then she opens the app again on Today.
    const spend = async over => {
      await page.evaluate(({id, amount, day}) => MMCompanionHost.change(p => MMGuide.setCost(p, MMConnected.K, id, {amount, kind: 'quote'}, day)), {id: FEE, amount: 10000 + room + over, day: f.D});
      await page.reload(); await page.locator('.th-home').waitFor(); await page.waitForTimeout(500);
    };
    const asks = async () => /Your plan is over your budget\./.test(await page.locator('.th-home').innerText());
    const review = async () => {
      await page.getByRole('button', {name: 'Review my numbers'}).first().click();
      await page.locator('.ml-review-note').first().waitFor(); await shot('Money asks for her review');
      await page.getByRole('button', {name: 'Mark numbers reviewed'}).first().click(); await page.waitForTimeout(500);
      await page.locator('nav [data-v=today]').click(); await page.locator('.th-home').waitFor(); await page.waitForTimeout(400);
    };
    await page.reload(); await page.locator('.th-home').waitFor();
    assert.equal(await asks(), false, 'within her budget Today does not ask');
    const before = await read(), lit = before.lit; assert.ok(before.v < 19); assert.equal(before.candle, 'lit');

    await spend(500); assert.equal(await asks(), true, 'over for the first time: Today asks'); await shot('Today - over for the first time');
    await review(); let s = await read();
    assert.deepEqual([await asks(), s.saved.over, s.v], [false, 500, 19], 'her review is kept with the amount, and Today lets go'); await shot('Today - after her review');

    await spend(500 + five / 2); s = await read();
    assert.deepEqual([await asks(), s.stale, s.changed, s.acknowledged], [false, false, true, 500], 'a small cost stays quiet'); await shot('Today - a small cost stays quiet');
    await page.locator('nav [data-v=money]').click(); const note = page.locator('.ml-review-note').first(); await note.waitFor();
    assert.match(await note.innerText(), /Updated since your review on /); assert.equal(await page.getByRole('button', {name: 'Mark numbers reviewed'}).count(), 0);
    await note.scrollIntoViewIfNeeded(); await shot('Money - the quiet line');

    await spend(500 + five + 1); assert.equal(await asks(), true, 'another 5%: Today asks once more'); await shot('Today - another 5 percent');
    await review(); s = await read();
    assert.deepEqual([await asks(), s.stale], [false, false]); assert.ok(Math.abs(s.saved.over - (501 + five)) < .011);

    await spend(-50); s = await read();
    assert.deepEqual([await asks(), s.saved.over, s.saved.on, s.v], [false, undefined, f.D, before.v], 'back within her budget: the amount is forgotten, her review is not');
    await spend(40); assert.equal(await asks(), true, 'the next time counts as the first');
    s = await read(); assert.deepEqual([s.candle, s.lit], ['lit', lit], 'no candle ever went out');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); assert.deepEqual(errors, []);
    console.log('PASS ' + width + 'px: first time over, reviewed, small cost quiet, another 5% asks once, back within budget starts fresh');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
