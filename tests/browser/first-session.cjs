// Build 107: the first-session bridge. Saving her vision the first time shows the Candle 01 ceremony (her picks, the
// Vision, My Menu, Profits chain, Ember's note). Stay in Services keeps her in Services. A later edit saved again skips
// the ceremony and says Vision updated. The full path to Profits and Today is in menu-to-first-week.cjs.
// Real engine and customer UI. SHOTS=dir saves screenshots.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';
async function check(browser, width, fx, motion) {
  const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: motion, deviceScaleFactor: shots ? 2 : 1});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const origin = 'https://companion.test';
  await page.clock.setFixedTime(new Date(fx.D + 'T17:00:00Z'));
  await page.route('**/*', r => {
    const url = new URL(r.request().url());
    if (url.origin !== origin) return /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) ? r.continue() : r.abort();
    if (url.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, url.pathname === '/companion' ? 'companion.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  const key = 'mm-companion-sample-v2';
  try {
    await page.goto(origin + '/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    await page.evaluate(({key, plan, answers}) => {
      const s = JSON.parse(localStorage.getItem(key)); s.guide = plan; s.answers = answers; localStorage.setItem(key, JSON.stringify(s));
    }, {key, plan: fx.vision(), answers: fx.A()});
    await page.reload();
    await page.locator('nav [data-v=services]').click();
    await page.locator('[data-v-action=finish-service-vision], [data-v-action=build-vision], button:has-text("Build My Vision")').first().waitFor();
    if (!await page.locator('[data-v-action=finish-service-vision]').count()) await page.getByRole('button', {name: 'Build My Vision', exact: true}).click();
    await page.locator('[data-v-action=finish-service-vision]').last().click();
    const ceremony = page.locator('[data-mmc-ceremony]');
    await ceremony.waitFor();
    const words = await ceremony.innerText();
    assert.match(words, /Candle 01 lit · Vision saved/i);
    assert.match(words, /Your vision is lit\. Now, what are you charging\?/);
    assert.match(words, /Put just one treatment on your menu/);
    assert(!/—/.test(words), 'no em dash in the ceremony');
    // Every pick thumbnail is a whole picture inside its circle.
    const thumbs = await ceremony.locator('.mmc-picks i').evaluateAll(list => list.map(i => {
      const box = i.getBoundingClientRect(), art = i.querySelector('.mmv-picture').getBoundingClientRect();
      return Math.abs(box.width - art.width) < 6 && Math.abs(box.left - art.left) < 4;
    }));
    assert(thumbs.length >= 1 && thumbs.every(Boolean), 'pick thumbnails fill their circles');
    assert.equal(await ceremony.locator('.mmc-chain li.is-next strong').innerText(), 'My Menu');
    if (shots) await page.screenshot({path: path.join(shots, `first-session-${width}-${motion}.png`), fullPage: true});
    // The ceremony waits for her; nothing moves on by itself.
    await page.clock.runFor(10000);
    assert.equal(await ceremony.count(), 1);
    await page.getByRole('button', {name: 'Stay in Services'}).click();
    await page.locator('[data-mmc-ceremony]').waitFor({state: 'detached'});
    assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'), 'services');
    // A later edit, saved again, skips the ceremony.
    await page.locator('[data-v-action=vision-unlock]').first().click();
    await page.waitForFunction(() => MMCompanionHost.guide().vision.completionMode === 'editing');
    await page.locator('[data-v-action=finish-service-vision]').last().click();
    await page.locator('.c-toast', {hasText: 'Vision updated'}).waitFor();
    assert.equal(await page.locator('[data-mmc-ceremony]').count(), 0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
(async () => {
  const fx = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try {
    for (const [width, motion] of [[320, 'reduce'], [375, 'no-preference'], [1280, 'reduce']]) {
      await check(browser, width, fx, motion);
      console.log(width + 'px (' + motion + '): ceremony, stay in Services and Vision updated passed.');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
