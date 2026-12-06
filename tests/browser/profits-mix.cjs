// Build 110 (the founder, December 6: "mixed sliders ... for hydro facial, microneedling etc, then profits"). Each
// treatment in Profits has its own patients-a-week slider; the hero, the mix bar and the total follow; the total slider
// shares a new number out by her mix. The figures are the engine's (G.profits with perTreatment). SHOTS=dir saves pictures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';
async function check(browser, width, f) {
  const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date(f.D + 'T18:00:00Z'));
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  try {
    await page.goto('https://studio.test/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    const plan = f.G.setSupplyCost(f.menu(f.vision(), {single: 95}), f.K, f.SERIES, 20);
    await page.evaluate(({plan, answers}) => { const key = 'mm-companion-sample-v2', s = JSON.parse(localStorage.getItem(key)); Object.assign(s, {guide: plan, answers}); localStorage.setItem(key, JSON.stringify(s)); }, {plan, answers: f.A()});
    await page.reload();
    await page.locator('nav [data-v=myMenu]').click();
    await page.getByRole('button', {name: 'Build my menu', exact: true}).click();
    await page.locator('nav [data-v=money]').click();
    await page.locator('.ml-tabs [data-id=profits]').click();
    const total = page.getByRole('slider', {name: /Weekly patients/});
    const facial = page.getByRole('slider', {name: 'Classic Facial patients per week'});
    const series = page.getByRole('slider', {name: 'Glow Series patients per week'});
    // The total shares out by the mix: 7 is 4 and 3, and the parts add up.
    await total.fill('7');
    assert.deepEqual([await facial.inputValue(), await series.inputValue()], ['4', '3']);
    assert.match(await page.locator('.pf-mixlegend').innerText(), /Classic Facial\s*4.*Glow Series\s*3/s);
    // Her own mix: 2 facials and 9 series visits.
    await facial.fill('2');
    await series.fill('9');
    assert.equal(await page.locator('#pf-count').innerText(), '11');
    assert.equal(await total.inputValue(), '11');
    assert.match(await page.locator('#pf-mixnote').innerText(), /Your own mix/);
    const engine = await page.evaluate(id => MMConnected.G.profits(MMConnected.guide(), {perTreatment: {[id.single]: 2, [id.series]: 9}}), {single: f.SINGLE, series: f.SERIES});
    assert.equal(engine.perWeek, 11);
    const whole = n => '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
    await page.waitForFunction(text => document.getElementById('pf-hero').innerText.includes(text), whole(engine.profit));
    const heroText = await page.locator('#pf-hero').innerText();
    assert(heroText.includes(whole(engine.profit)), 'the hero shows the engine profit: ' + whole(engine.profit) + ' in ' + heroText);
    assert.match(await page.locator('#pf-hero').innerText(), /At 11 patients \/ wk/i);
    const seriesRow = engine.treatments.find(r => r.id === f.SERIES);
    assert.equal(await page.locator('[data-month-for="' + f.SERIES + '"]').innerText(), whole(seriesRow.leavesMonth) + '/mo after supplies est. · 9 hrs/wk');
    // A treatment at zero says so; nothing is saved to her plan.
    await facial.fill('0');
    assert.match(await page.locator('[data-month-for="' + f.SINGLE + '"]').innerText(), /Not booked this week/);
    assert.equal(await page.locator('#pf-save').innerText(), 'Synced with My Menu ✓');
    if (shots && width === 375) { await series.scrollIntoViewIfNeeded(); await page.screenshot({path: path.join(shots, 'profits-mix-375.png')}); }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try {
    for (const width of [320, 375, 1280]) { await check(browser, width, f); console.log(width + 'px: patients per treatment, the mix bar and the profit passed.'); }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
