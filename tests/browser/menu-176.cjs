// Build 176 (Lu, December 9): My Menu's top and Money's total.
//  1. My Menu: the top bar keeps only the logo (no search, no picture, no Preview), and her menu starts right under it.
//     The other tabs keep their tools.
//  2. Her practice name on the menu comes from Candle 00 (My Foundation): print, not a typing field. A tap opens that
//     one question; Save brings her back to My Menu with the name on it, and the engine has it.
//  3. Money: the To open total is large, with "est." small beside it.
// 390 x 844 and 320 x 640, touch on. ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';

/* Two facials and LED Light on her menu. */
function founder(f) {
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  return G.setOffering(p, K, {name: 'LED Light', service: 'skin', kind: 'enhancement', minutes: 10, amount: 20, status: 'ready'}, D);
}

async function open(browser, f, width, height) {
  const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'reduce', hasTouch: true});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    if (u.pathname.startsWith('/api/')) return r.fulfill({status: 401, json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
  await page.locator('nav [data-v=services]').click();
  await page.evaluate(({plan, answers}) => {
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan: founder(f), answers: f.A({})});
  await page.reload();
  page.tap = async loc => { await loc.tap(); await page.waitForTimeout(520); };
  page.calm = () => page.waitForTimeout(600);
  page.shown = sel => page.locator(sel).evaluateAll(els => els.filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }).length);
  return page;
}

// 1 and 2.
async function menu(browser, f, width, height) {
  const page = await open(browser, f, width, height);
  try {
    await page.tap(page.locator('nav [data-v=myMenu]'));
    await page.locator('.tm-sheet').waitFor();
    assert.equal(await page.shown('.c-top .c-brand'), 1, 'the logo stays');
    assert.equal(await page.shown('.c-top .ms-open'), 0, 'no search on My Menu');
    assert.equal(await page.shown('.c-top .c-profile-slot'), 0, 'no picture on My Menu');
    assert.equal(await page.shown('.c-top .c-preview'), 0, 'no Preview on My Menu');
    const logo = await page.locator('.c-top .c-brand').boundingBox(), sheet = await page.locator('.tm-sheet').boundingBox();
    assert.ok(sheet.y - (logo.y + logo.height) <= 14, width + ' px: her menu starts right under the logo (' + Math.round(sheet.y) + ')');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, width + ' px: nothing wider than the screen');

    // Her practice name: from Candle 00, one tap to add it, Save brings her back.
    assert.equal(await page.locator('.tm-plate input').count(), 0, 'the menu has no typing field for the name');
    const name = page.locator('.tm-plate [data-cx=foundation00]');
    assert.equal((await name.innerText()).trim(), 'Add your practice name');
    await page.tap(name);
    await page.locator('.f00-flow [data-f00-scene=practice]').waitFor();
    assert.equal((await page.locator('.f00-flow [data-f00-next]').innerText()).trim(), 'Save', 'one question, then back');
    assert.equal(await page.locator('.f00-flow [data-f00-back]').count(), 0);
    await page.locator('.f00-flow [name=f00-practice]').fill('Glow Studio');
    await page.tap(page.locator('.f00-flow [data-f00-next]'));
    await page.calm();
    assert.equal(await page.locator('.f00-flow').count(), 0, 'Save closes Candle 00');
    assert.equal((await page.locator('.tm-plate [data-cx=foundation00]').innerText()).trim(), 'Glow Studio', 'her name is on her menu');
    assert.equal(await page.evaluate(() => MMCompanionHost.guide().practiceName), 'Glow Studio');

    // The other tabs keep their tools.
    await page.tap(page.locator('nav [data-v=services]'));
    assert.equal(await page.shown('.c-top .ms-open'), 1, 'Services keeps search');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 3.
async function money(browser, f, width, height) {
  const page = await open(browser, f, width, height);
  try {
    await page.tap(page.locator('nav [data-v=money]'));
    const total = page.locator('.ml-summary h2').first();
    await total.waitFor();
    const size = await total.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    assert.ok(size >= 44, width + ' px: the total is large (' + size + ' px)');
    assert.equal((await total.locator('small').innerText()).trim(), 'est.', '"est." sits small beside it');
    const box = await total.boundingBox();
    assert.ok(box.x + box.width <= width, width + ' px: the total fits');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    for (const [w, h] of [[390, 844], [320, 640]]) {
      await menu(browser, f, w, h); console.log(engine + ' ' + w + 'px: My Menu keeps only the logo, starts under it, and her practice name comes from Candle 00');
      await money(browser, f, w, h); console.log(engine + ' ' + w + 'px: Money\'s total is large');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
