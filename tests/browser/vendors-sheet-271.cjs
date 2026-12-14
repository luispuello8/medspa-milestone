/* Build 271: My Vendors at every width (the founder, December 14: "bug with vendor", a picture of the sheet on a wide
   screen with the vendor's name one letter per line).
    1. With her skincare lines, the My Vendors sheet shows each name on one or two lines, at least 120px wide.
    2. Nothing in a row runs past the sheet. No sideways scroll.
    3. One tap on Yes still saves, at every width.
   Runs at 375, 768, 1024 and 1280 unless MM_WIDTH names one. MM_SHOT_DIR=<dir> saves a picture per width. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.MM_SHOT_DIR || '';
const WIDTHS = process.env.MM_WIDTH ? [Number(process.env.MM_WIDTH)] : [375, 768, 1024, 1280];

function founder(f) {
  const {G, K, D} = f;
  return G.setPreference(f.menu(), K, 'skincare', {brands: ['brand:circadia', 'brand:face-reality', 'brand:skin-script']}, D);
}

async function walk(browser, f, W) {
  const page = await browser.newPage({viewport: {width: W, height: 812}, reducedMotion: 'reduce', hasTouch: W < 900});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    if (u.pathname.startsWith('/api/')) return r.fulfill({status: 401, json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto('https://studio.test/companion?sample=1');
  await page.locator('nav [data-v=services]').click();
  await page.evaluate(({plan, answers}) => {
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan: founder(f), answers: f.A({})});
  await page.reload();
  await page.locator('nav [data-v=suite]').waitFor();
  // Open My Vendors the way she does: Today, then the Vendors card in her workspace.
  await page.locator('nav [data-v=today]').click();
  await page.waitForTimeout(520);
  await page.locator('.tw-card[data-work=vendors]').click();
  const rows = page.locator('.su-suppliers .su-row');
  await rows.first().waitFor();
  assert.ok(await rows.count() >= 3, 'her vendors are listed');

  const sizes = await page.evaluate(() => [...document.querySelectorAll('.su-suppliers .su-row')].map(row => {
    const name = row.querySelector('strong'), box = name.getBoundingClientRect(), sheet = row.closest('.td-content').getBoundingClientRect();
    const line = parseFloat(getComputedStyle(name).lineHeight) || 20;
    return {name: name.textContent, width: Math.round(box.width), lines: Math.round(box.height / line),
      past: [...row.querySelectorAll('*')].filter(el => el.getBoundingClientRect().right > sheet.right + 0.5).length, rowHeight: Math.round(row.getBoundingClientRect().height)};
  }));
  for (const s of sizes) {
    assert.ok(s.width >= 120, W + 'px: "' + s.name + '" has room to be read (' + s.width + 'px)');
    assert.ok(s.lines <= 2, W + 'px: "' + s.name + '" sits on one or two lines (' + s.lines + ')');
    assert.equal(s.past, 0, W + 'px: nothing in the row runs past the sheet');
    assert.ok(s.rowHeight < 220, W + 'px: the row is a normal height (' + s.rowHeight + 'px)');
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, W + 'px: no sideways scroll');

  const yes = page.locator('.su-suppliers [data-cx=supplierAccount][data-id="brand:circadia"][data-state=yes]');
  await yes.click();
  await page.waitForTimeout(520);
  assert.equal(await page.locator('.su-suppliers [data-cx=supplierAccount][data-id="brand:circadia"][data-state=yes]').getAttribute('aria-pressed'), 'true', W + 'px: Yes saves in one tap');
  assert.match(await page.locator('.su-suppliers .su-row[data-supplier="brand:circadia"] .su-status').innerText(), /Account open/);
  if (shots) { await page.waitForTimeout(300); await page.screenshot({path: path.join(shots, 'my-vendors-' + W + '.png')}); }
  assert.deepEqual(errors, []);
  await page.close();
  return sizes.map(s => s.width).join('/');
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  try {
    for (const W of WIDTHS) console.log(W + 'px: My Vendors reads on one line each, name widths ' + await walk(browser, f, W) + 'px, Yes saves');
    console.log('PASS My Vendors at ' + WIDTHS.join(', ') + 'px');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
