// Build 175 (Candle 00, My Foundation) on the screens that already exist.
//  1. My Profile: fourteen rows, each with words (no raw ids: "Where you are today" reads "Planning my practice").
//     One answer is one tap in a list going down: no <select>, the tap saves and closes. How she wants to start and
//     what matters most are saved in her plan (ext.foundation). Once she changed an answer the assessment asked,
//     "Use my assessment answer" takes her change away. A list (what she owns) keeps its boxes.
//  2. My Profile's line to Candle 00, when that flow is on the page: its state and the mode it opens in.
//  3. Services (the list of services): with no strategy and no priority the order does not move; a lean founder sees
//     hands-on first, an elevated founder machines before injectables. Ember says one line under a card, each thing
//     once, and a machine past what she has left says so with the amounts.
//  4. 390 and 320 px: nothing wider than the screen; 1280 px: the line stays with its card.
// ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site. MM_SHOT_DIR=<dir> saves the 390 px pictures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.MM_SHOT_DIR || '';
const KNOWLEDGE = ['Facials', 'Microneedling', 'Chemical peels', 'Injectables', 'Laser and energy treatments', 'Body treatments'];

async function open(browser, f, width, plan, height = 844) {
  const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'reduce', hasTouch: true});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
  await page.locator('nav [data-v=services]').click();
  await page.evaluate(({plan, answers}) => {
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan, answers: f.A()});
  await page.reload();
  page.calm = () => page.waitForTimeout(600);
  page.top = () => page.locator('.c-layer.is-open').last();
  page.saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide.ext?.foundation?.answers || {});
  page.wide = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  return page;
}

async function profileSheet(page) {
  await page.locator('nav [data-v=today]').click();
  await page.locator('.th-profile:visible summary').first().click();
  await page.locator('.th-profile[open] [data-cx=foundation]').click();
  await page.top().locator('[data-foundation-field]').first().waitFor();
  return page.top();
}
const row = (sheet, id) => sheet.locator('[data-foundation-field="' + id + '"]');
const words = async (sheet, id) => (await row(sheet, id).locator('small').innerText()).trim();

// 1. My Profile: words for every row, and one tap per answer.
async function profile(browser, f, width) {
  const page = await open(browser, f, width, f.vision());
  try {
    let sheet = await profileSheet(page);
    assert.equal(await sheet.locator('[data-foundation-field]').count(), 14, 'fourteen answers on My Profile');
    const shown = await sheet.locator('[data-foundation-field] small').allInnerTexts();
    assert.deepEqual(shown.filter(s => /^[a-z][a-z0-9-]*$/.test(s.trim())), [], 'no row shows a raw id');
    assert.equal(await words(sheet, 'stage'), 'Planning my practice');
    assert.equal(await sheet.locator('select').count(), 0, 'no dropdown on My Profile');
    // Candle 00 at the top, with the same state as My Road's line (the example founder reads as set).
    assert.equal(await sheet.locator('.cx-c00').count(), 1, 'the Candle 00 line is at the top of My Profile');
    assert.match(await sheet.locator('.cx-c00').innerText(), /My Foundation · 00\s*Set/);
    assert.equal(await sheet.locator('.cx-c00').getAttribute('data-c00'), 'reveal', 'once set, it opens the summary');
    if (shots && width === 390) await page.screenshot({path: path.join(shots, 'c00-profile.png')});

    // How she wants to start: a list going down, one tap saves and closes.
    await row(sheet, 'strategy').click(); await page.calm();
    const pick = page.top();
    assert.equal(await pick.locator('select').count(), 0, 'the answer list is not a dropdown');
    assert.deepEqual(await pick.locator('[role=option] strong').allInnerTexts(), ['Start lean', 'Build strategically', 'Build elevated', 'Help me decide']);
    assert.equal(await pick.getByRole('option', {name: 'Use my assessment answer'}).count(), 0, 'the assessment never asked this');
    if (shots && width === 390) { await page.mouse.move(0, 0); await page.screenshot({path: path.join(shots, 'c00-profile-picker.png')}); }
    await pick.getByRole('option', {name: 'Start lean'}).click(); await page.calm();
    assert.equal(await page.locator('.c-layer.is-open').count(), 1, 'one tap saves and closes the list');
    sheet = page.top();
    assert.equal(await words(sheet, 'strategy'), 'Start lean');
    assert.equal((await page.saved()).strategy, 'lean', 'saved in her plan');

    await row(sheet, 'priority').click(); await page.calm();
    await page.top().getByRole('option', {name: 'Keeping startup costs low'}).click(); await page.calm();
    sheet = page.top();
    assert.equal(await words(sheet, 'priority'), 'Keeping startup costs low');
    assert.equal((await page.saved()).priority, 'startup');
    // Her answer is checked when the list opens again.
    await row(sheet, 'priority').click(); await page.calm();
    assert.equal(await page.top().locator('[aria-selected=true] strong').innerText(), 'Keeping startup costs low');
    await page.top().getByRole('option', {name: 'Keeping startup costs low'}).click(); await page.calm();
    sheet = page.top();

    // Where she is today: an answer the assessment asked. Changed, then given back to the assessment.
    await row(sheet, 'stage').click(); await page.calm();
    assert.equal(await page.top().getByRole('option', {name: 'Use my assessment answer'}).count(), 0, 'nothing to go back to before she changes it');
    await page.top().getByRole('option', {name: 'Preparing to open'}).click(); await page.calm();
    sheet = page.top();
    assert.equal(await words(sheet, 'stage'), 'Preparing to open');
    await row(sheet, 'stage').click(); await page.calm();
    await page.top().getByRole('option', {name: 'Use my assessment answer'}).click(); await page.calm();
    sheet = page.top();
    assert.equal(await words(sheet, 'stage'), 'Planning my practice', 'back to her assessment answer');
    assert.equal((await page.saved()).stage, undefined);

    // Her state: fifty-one names and Still deciding, one tap.
    await row(sheet, 'region').click(); await page.calm();
    assert.equal(await page.top().locator('[role=option]').count(), 52);
    await page.top().getByRole('option', {name: 'Still deciding'}).click(); await page.calm();
    sheet = page.top();
    assert.equal(await words(sheet, 'region'), 'Still deciding');

    // A list keeps its boxes and its Save.
    await row(sheet, 'owned').click(); await page.calm();
    assert.ok(await page.top().locator('input[type=checkbox]').count() > 0);
    await page.top().locator('.cx-close').click(); await page.calm();

    // The Candle 00 line opens her summary.
    await page.top().locator('.cx-c00').click(); await page.calm();
    assert.match(await page.top().innerText(), /Here is the practice you are building/);

    assert.equal(await page.wide(), false, width + ' px: nothing wider than the screen');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 2. The line to Candle 00, with the flow on the page (here a stand-in for it): its state and the mode it opens in.
async function candle00(browser, f) {
  const page = await open(browser, f, 390, f.vision());
  try {
    await page.evaluate(() => {
      window.__c00 = [];
      MMConnected.actions.foundation00 = mode => window.__c00.push(mode);
      MMConnected.foundation00Progress = () => window.__c00done ? {done: true, answered: 8, total: 8} : {done: false, answered: 3, total: 8};
    });
    let sheet = await profileSheet(page);
    assert.equal(await sheet.locator('.cx-c00').innerText().then(s => s.replace(/\s+/g, ' ').trim()), 'My Foundation · 00 3 of 8 ›');
    await sheet.locator('.cx-c00').click(); await page.calm();
    assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'My Profile closes for the flow');
    assert.deepEqual(await page.evaluate(() => window.__c00), ['resume']);
    await page.evaluate(() => { window.__c00done = true; });
    sheet = await profileSheet(page);
    assert.match(await sheet.locator('.cx-c00').innerText(), /Set/);
    await sheet.locator('.cx-c00').click(); await page.calm();
    assert.deepEqual(await page.evaluate(() => window.__c00), ['resume', 'reveal'], 'a set foundation opens its summary');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 3. The list of services.
async function serviceList(page) {
  await page.locator('nav [data-v=services]').click();
  await page.locator('[data-v-action=define]').first().click();
  await page.locator('.mmv-opening-choices').waitFor(); await page.calm();
  return {
    names: await page.locator('.mmv-opening-choices .mmv-status-detail strong').allInnerTexts(),
    lines: await page.locator('.mmv-opening-choices .mmv-dir-line').evaluateAll(ps => ps.map(p => ({reason: p.dataset.reason, text: p.innerText.trim(), card: p.parentElement.querySelector('.mmv-status-detail strong').textContent}))),
  };
}
async function services(browser, f, width) {
  const {G, K} = f;
  const plans = {
    none: f.vision(),
    lean: G.setCapital(G.setFoundation(f.vision(), K, 'strategy', 'lean'), 10000),
    elevated: G.setCapital(G.setFoundation(f.vision(), K, 'strategy', 'elevated'), 40000),
    over: G.setCapital(f.vision(), 2000),
  };
  const seen = {};
  for (const [name, plan] of Object.entries(plans)) {
    const page = await open(browser, f, width, plan, width >= 1280 ? 900 : 844);
    try {
      seen[name] = await serviceList(page);
      assert.equal(new Set(seen[name].lines.map(l => l.reason)).size, seen[name].lines.length, name + ': Ember says each thing once');
      assert.deepEqual([...seen[name].names].sort(), [...KNOWLEDGE].sort(), name + ': every service is listed');
      assert.equal(await page.wide(), false, width + ' px ' + name + ': nothing wider than the screen');
      if (width >= 1280 && seen[name].lines.length) {
        // On a wide screen the line stays under its own card.
        const card = await page.locator('.mmv-dir .mmv-status-card').first().boundingBox(), line = await page.locator('.mmv-dir-line').first().boundingBox();
        assert.ok(line.y >= card.y + card.height - 10 && line.x >= card.x && line.x + line.width <= card.x + card.width + 1, 'the line sits under its card');
      }
      if (shots && width === 390 && (name === 'lean' || name === 'elevated')) {
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({path: path.join(shots, 'c00-services-' + name + '.png')});
      }
      assert.deepEqual(page.errors, []);
    } finally { await page.close(); }
  }
  assert.deepEqual(seen.none.names, KNOWLEDGE, 'no strategy, no priority: the order does not move');
  assert.deepEqual(seen.none.lines, [], 'and Ember has nothing to say without her money');
  assert.equal(seen.lean.names[0], 'Facials', 'lean: hands-on facials first');
  assert.ok(seen.lean.names.indexOf('Injectables') < seen.lean.names.indexOf('Laser and energy treatments'), 'lean: machines last');
  assert.deepEqual(seen.lean.lines.map(l => [l.card, l.reason]), [['Facials', 'lean-hands-on'], ['Laser and energy treatments', 'lean-device']], 'injectables stock gets no machine line');
  assert.ok(seen.elevated.names.indexOf('Laser and energy treatments') < seen.elevated.names.indexOf('Injectables'), 'elevated: machines before injectables');
  assert.deepEqual(seen.elevated.lines.map(l => l.reason), ['elevated-device']);
  assert.deepEqual(seen.over.names, KNOWLEDGE, 'a fact about money moves nothing');
  assert.equal(seen.over.lines.length, 1);
  assert.equal(seen.over.lines[0].card, 'Facials');
  assert.match(seen.over.lines[0].text, /Hydrodermabrasion · Machines for this start at \$2,950 on our list, more than the \$2,000 you have left to invest/);
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  const only = process.env.ONLY;   // profile, c00 or services: run one part
  const part = name => !only || only === name;
  try {
    if (part('profile')) { for (const w of [390, 320]) await profile(browser, f, w); console.log(engine + ' 390 and 320px: My Profile in words, one tap per answer, saved in her plan'); }
    if (part('c00')) { await candle00(browser, f); console.log(engine + ' 390px: My Profile opens Candle 00 where she left off, or its summary once set'); }
    if (part('services')) { for (const w of [390, 320, 1280]) await services(browser, f, w); console.log(engine + ' 390, 320 and 1280px: Services follows her direction; Ember says each thing once'); }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
