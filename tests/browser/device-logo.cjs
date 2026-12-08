// Build 140: her logo stays on her device, and her brand colours are saved in her plan.
// A founder picks a logo file. The page keeps a small copy on this device only: it is not in her saved plan, not in
// the copy of the plan that may go online, and nothing is sent anywhere. It is still there after a reload, and she
// can remove it. A file that is not a picture, or is too large, is turned away with plain words.
//   MM_TEST_STAGING=1  run on https://test.medspamilestone.com
//   ENGINE=webkit      a Safari-engine phone (iPhone 13) instead of a Chrome-engine one (375 x 812)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const {D} = f;
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const context = await browser.newContext(engine === 'webkit' ? {...pw.devices['iPhone 13'], reducedMotion: 'reduce'} : {viewport: {width: 375, height: 812}, hasTouch: true, reducedMotion: 'reduce'});
  const page = await context.newPage();
  const errors = [], sent = [];
  page.on('pageerror', e => errors.push(e.message));
  // Everything the page sends that could carry data: anything but a plain GET, and any GET with picture data in it.
  page.on('request', r => { if (r.method() !== 'GET' || /data:image|base64/i.test(r.url())) sent.push(r.method() + ' ' + r.url().slice(0, 120)); });
  page.setDefaultTimeout(live ? 15000 : 8000);
  try {
    if (!live) await page.route('**/*', r => {
      const u = new URL(r.request().url());
      // The Safari engine routes the page's own blob: pictures through here too. They never leave the device.
      if (u.protocol === 'blob:') return r.continue();
      if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
      if (u.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    const home = (live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1';
    await page.goto(home);
    await page.locator('nav [data-v=services]').waitFor();
    assert.equal(await page.evaluate(() => MMDeviceLogo.accept), 'image/png,image/jpeg,image/webp');
    await page.evaluate(() => MMDeviceLogo.remove());
    assert.equal(await page.evaluate(() => MMDeviceLogo.read()), '', 'no logo to begin with');
    sent.length = 0;

    // A 1600 x 800 picture, as a phone photo of a logo would be.
    const saved = await page.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 1600; c.height = 800;
      const x = c.getContext('2d'); x.fillStyle = '#562B40'; x.fillRect(0, 0, 1600, 800); x.fillStyle = '#F4EDE4'; x.fillRect(200, 200, 1200, 400);
      const blob = await new Promise(done => c.toBlob(done, 'image/jpeg', 0.9));
      const result = await MMDeviceLogo.save(new File([blob], 'my-logo.jpg', {type: 'image/jpeg'}));
      const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = result.url; });
      return {ok: result.ok, blob: result.url.startsWith('blob:'), width: img.naturalWidth, height: img.naturalHeight};
    });
    assert.deepEqual(saved, {ok: true, blob: true, width: 512, height: 256}, 'kept, shown from this device, no larger than 512 px');

    // It is not in anything the app saves about her plan, and not in the copy that may go online.
    const kept = await page.evaluate(() => {
      const all = Object.keys(localStorage).map(k => localStorage.getItem(k)).join('\n');
      return {inStorage: /data:image|blob:|my-logo/.test(all), inShareable: /data:image|blob:|my-logo/.test(JSON.stringify(MMGuide.shareable(JSON.parse(MMCompanionHost.revision())[0])))};
    });
    assert.deepEqual(kept, {inStorage: false, inShareable: false});

    // Her brand colours go in her plan as colour codes, and the logo step can be marked as hers.
    const brand = await page.evaluate(day => {
      const h = MMCompanionHost, G = MMConnected.G, K = MMConnected.K;
      h.change(p => G.setBrandColors(p, K, ['#562b40', '#AFB59B']));
      h.change(p => G.choose(p, K, 'dec:logo', 'other', day, '', 'Waiting on the final file'));
      const b = h.guide().brand; return {colors: b.colors, logo: b.logo, palettes: b.palettes.length};
    }, D);
    assert.deepEqual(brand.colors, ['#562B40', '#AFB59B']);
    assert.deepEqual(brand.logo, {step: 'dec:logo', choice: 'other', label: 'I already have one', decided: true, keeps: 'device'});
    assert.ok(brand.palettes >= 3);
    const online = await page.evaluate(() => JSON.stringify(MMGuide.shareable(JSON.parse(MMCompanionHost.revision())[0])));
    assert.deepEqual(JSON.parse(online).ext.brand, {colors: ['#562B40', '#AFB59B']}, 'her colour codes may go online');
    assert.doesNotMatch(online, /Waiting on the final file|data:image|blob:|my-logo/, 'her note and her logo may not');

    // After a reload the logo and the colours are still there.
    await page.reload();
    await page.locator('nav [data-v=services]').waitFor();
    const again = await page.evaluate(async () => {
      const url = await MMDeviceLogo.read(); const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
      return {width: img.naturalWidth, colors: MMCompanionHost.guide().brand.colors, choice: MMCompanionHost.guide().brand.logo.choice};
    });
    assert.deepEqual(again, {width: 512, colors: ['#562B40', '#AFB59B'], choice: 'other'});

    // Files the page turns away, each with plain words, and the logo she has stays.
    const refused = await page.evaluate(async () => {
      const text = await MMDeviceLogo.save(new File(['hello'], 'notes.txt', {type: 'text/plain'}));
      const svg = await MMDeviceLogo.save(new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'logo.svg', {type: 'image/svg+xml'}));
      const fake = await MMDeviceLogo.save(new File(['this is not a picture'], 'logo.png', {type: 'image/png'}));
      const huge = await MMDeviceLogo.save(new File([new Uint8Array(8 * 1024 * 1024 + 1)], 'big.png', {type: 'image/png'}));
      const none = await MMDeviceLogo.save(null);
      return {reasons: [text, svg, fake, huge, none].map(r => r.ok + ':' + r.reason), words: [text, fake, huge].map(r => r.message), still: (await MMDeviceLogo.read()).startsWith('blob:')};
    });
    assert.deepEqual(refused.reasons, ['false:type', 'false:type', 'false:read', 'false:size', 'false:type']);
    assert.deepEqual(refused.words, ['Choose a PNG, JPG or WebP picture.', 'That picture could not be opened. Try another file.', 'That file is over 8 MB. Choose a smaller picture.']);
    assert.equal(refused.still, true);

    // She removes it: it is gone, also after a reload. Her colours stay.
    assert.equal(await page.evaluate(() => MMDeviceLogo.remove()), true);
    assert.equal(await page.evaluate(() => MMDeviceLogo.read()), '');
    await page.reload();
    await page.locator('nav [data-v=services]').waitFor();
    assert.equal(await page.evaluate(() => MMDeviceLogo.read()), '');
    assert.deepEqual(await page.evaluate(() => MMCompanionHost.guide().brand.colors), ['#562B40', '#AFB59B']);

    assert.deepEqual(sent.filter(x => !/cdn-cgi\/rum/.test(x)), [], 'nothing was sent anywhere');
    assert.deepEqual(errors.filter(e => !/cdn-cgi\/rum/.test(e)), []);
    console.log('device-logo (' + engine + (live ? ', live' : '') + '): the logo stays on the device, the colours are in her plan');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
