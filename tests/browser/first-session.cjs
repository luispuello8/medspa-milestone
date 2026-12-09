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
  try {
    await page.goto(origin + '/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    await page.locator('[data-v-action=status-add][data-v-id=skin]').click();
    await page.locator('[data-v-action=service][data-v-id=skin]').click();
    await page.locator('[data-v-action=facial-path][data-v-id="hands-on"]').click();
    await page.locator('[data-v-action=facial-brand][data-v-id="brand:face-reality"]').click();
    await page.locator('[data-v-action=facial-item][data-v-id="prod:face-reality-ultra-gentle-cleanser"]').click();
    if(width===1280){
      const picked=new Set(['brand:face-reality']);
      while(picked.size<3){
        await page.locator('[data-v-action=discover-back]').filter({hasText:'All brands'}).first().click();
        const options=page.locator('[data-v-action=facial-brand]:visible');
        const ids=await options.evaluateAll(nodes=>nodes.map(n=>n.dataset.vId));
        const id=ids.find(id=>!picked.has(id));
        assert(id,'another visible skincare brand');
        await page.locator('[data-v-action=facial-brand][data-v-id="'+id+'"]').click();
        await page.locator('[data-v-action=facial-item]').first().click();
        picked.add(id);
      }
    }
    await page.getByRole('button',{name:/^Build my vision/i}).click();
    await page.locator('[data-v-action=finish-service-vision]').last().click();
    const ceremony = page.locator('[data-mmc-ceremony]');
    await ceremony.waitFor();
    const words = await ceremony.innerText();
    assert.match(words, /Candle 01 lit · Vision saved/i);
    assert.match(words, /Your vision is lit\.\s*Now, what are you charging\?/);
    assert.match(words, /Put just one treatment on your menu/);
    assert(!/—/.test(words), 'no em dash in the ceremony');
    // Every pick thumbnail is a whole picture inside its circle.
    const thumbs = await ceremony.locator('.vc-thumbs i').evaluateAll(list => list.map(i => {
      const box = i.getBoundingClientRect(), art = i.querySelector('.mmv-picture').getBoundingClientRect();
      return Math.abs(box.width - art.width) < 6 && Math.abs(box.left - art.left) < 4;
    }));
    assert(thumbs.length >= 1 && thumbs.every(Boolean), 'pick thumbnails fill their circles');
    assert.equal(await ceremony.locator('.vc-chain [aria-current=step] strong').innerText(), '02 My Menu');
    if(width===1280){
      const more=ceremony.locator('details.vc-picks');
      await more.locator('summary').click();
      assert(await more.locator('li').count()>=4);
      assert.equal(await more.locator('li .mmv-picture').count(),await more.locator('li').count());
      await more.locator('summary').click();
    }
    if (shots) await page.screenshot({path: path.join(shots, `first-session-${width}-${motion}.png`), fullPage: true});
    // The ceremony waits for her; nothing moves on by itself.
    await page.clock.runFor(10000);
    assert.equal(await ceremony.count(), 1);
    await page.getByRole('button', {name: 'Stay in Services'}).click();
    await page.locator('[data-mmc-ceremony]').waitFor({state: 'detached'});
    assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'), 'services');
    // Build 154: the saved vision is never locked. Its pencils stay, and Finished opens My Menu with no second ceremony.
    await page.locator('.mm-review-head .mmv-kicker', {hasText: 'Candle 01 · Lit'}).waitFor();
    assert.equal(await page.locator('[data-v-action=vision-unlock],.vf-ember').count(), 0, 'no lock on her vision');
    assert(await page.locator('.mm-edit-services').isVisible(), 'she can add or edit services any time');
    const finished = page.locator('.mm-vision-dock .mm-finished');
    assert.match(await finished.innerText(), /^Finished/);
    assert((await finished.boundingBox()).height <= 48, 'a slim pill');
    await finished.click();
    await page.waitForFunction(() => document.querySelector('nav [aria-current=page]')?.dataset.v === 'myMenu');
    assert.equal(await page.locator('[data-mmc-ceremony]').count(), 0);
    assert.equal(await page.evaluate(() => MMCompanionHost.guide().vision.completionMode), 'saved');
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
      console.log(width + 'px (' + motion + '): ceremony, stay in Services, no lock and Finished to My Menu passed.');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
