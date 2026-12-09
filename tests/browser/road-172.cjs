// Build 174 (Lu, December 9): My Road's Today's plan and the Today tab.
//  1. Drag and drop: a slot dragged onto another changes the order (the first is Now), and Today shows the new Now.
//     The click that ends a drag opens nothing. A tap on a slot still opens its task.
//  2. On a phone a finger holds a slot for a moment, then drags it; a quick swipe that starts on a slot scrolls and moves
//     nothing (Chromium only: it needs real touch events).
//  3. Taking a step off Today (the × on a slot, or the Slot ✓ chip on its row) says so, and Undo puts it back in place.
//  4. A double tap on the Today tab in the bottom bar goes from My Road back to Today; one tap stays on My Road.
//  5. With a pick on Today, a delivery due today is not hidden: "Also today" under the card opens today's sheet with it.
//  6. Slots show whole task names at 390 and 320 (nothing cut after two lines).
// ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {chapter} = require('./lib/road.cjs');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const re = s => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

function founder(f) {
  const {G, K, D} = f;
  let p = f.vision();
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  p = G.choose(p, K, 'dec:space-type', K.decisions.find(d => d.id === 'dec:space-type').options[0].id, D);
  p = G.setBuy(p, K, 'skincare', {status: 'ordered', product: 'MMV-036', orderedOn: '2026-11-30', eta: D}, D);
  return p;
}

async function open(browser, f, width, height, plan) {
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
    MMCompanionHost.keep('today:cards', null);
    if (!plan) return;
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan: plan || null, answers: f.A()});
  await page.reload();
  await page.locator('nav [data-v=today]').click();
  page.picks = () => page.evaluate(() => ((JSON.parse(MMCompanionHost.recall('today:cards') || '{}').picks) || []).map(r => String(r).replace(/^task:/, '')));
  page.calm = () => page.waitForTimeout(600);
  page.view = () => page.locator('[data-cx=todayPeriod][aria-pressed=true]').getAttribute('data-id');
  page.slots = () => page.evaluate(() => [...document.querySelectorAll('.mr-tray .mr-chips > .mr-slot:not(.is-empty) .mr-open')].map(e => e.getAttribute('aria-label').replace(/^(Now|Slot \d): /, '')));
  page.center = async loc => { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); return {x: b.x + b.width / 2, y: b.y + b.height / 2}; };
  page.lineUp = async n => {
    const space = await chapter(page, 'space');
    const rows = space.locator(':scope > .mr-tasks > .mr-task:has(.mr-add)');
    const titles = (await rows.locator('.mr-task-open strong').allInnerTexts()).slice(0, n);
    for (const t of titles) { await space.locator(':scope > .mr-tasks > .mr-task', {has: page.locator('.mr-task-open strong', {hasText: t})}).locator('.mr-add').click(); await page.calm(); }
    return titles;
  };
  return page;
}

async function road(browser, f) {
  const page = await open(browser, f, 390, 844);
  try {
    const [a, b, c] = await page.lineUp(3);
    assert.deepEqual(await page.slots(), [a, b, c]);

    // 1. Drag the third slot onto the first with a mouse: it becomes Now.
    const from = await page.center(page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(3) .mr-open'));
    const to = await page.center(page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(1) .mr-open'));
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    await page.mouse.move(to.x, to.y, {steps: 10});
    assert.equal(await page.locator('.mr-tray .mr-chips > .mr-slot.is-drop:nth-child(1)').count(), 1, 'the slot under the drag shows where it lands');
    await page.mouse.up(); await page.calm();
    assert.deepEqual(await page.slots(), [c, a, b], 'drag and drop: the dragged slot is Now');
    assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'the end of a drag opens no task');
    // A drop on an empty spot moves nothing; dropping a slot back on itself moves nothing.
    const back = await page.center(page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(2) .mr-open'));
    await page.mouse.move(back.x, back.y); await page.mouse.down(); await page.mouse.move(back.x + 3, back.y + 30, {steps: 4}); await page.mouse.move(back.x, back.y, {steps: 4}); await page.mouse.up(); await page.calm();
    assert.deepEqual(await page.slots(), [c, a, b], 'dropped where it started: no change');
    assert.equal(await page.locator('.c-layer.is-open').count(), 0);

    // 3. The × takes it off, says so, and Undo puts it back in the same place.
    await page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(2) .mr-x').click(); await page.calm();
    assert.deepEqual(await page.slots(), [c, b]);
    const toast = page.locator('.mm-toast');
    assert.match(await toast.innerText(), new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' is off Today'));
    await toast.getByRole('button', {name: 'Undo'}).click(); await page.calm();
    assert.deepEqual(await page.slots(), [c, a, b], 'Undo puts the step back where it was');
    // The Slot ✓ chip on the step's own row does the same.
    await page.locator('.mr-chapter .mr-chip.is-on').first().click(); await page.calm();
    assert.equal((await page.slots()).length, 2);
    await page.locator('.mm-toast').getByRole('button', {name: 'Undo'}).click(); await page.calm();
    assert.deepEqual(await page.slots(), [c, a, b], 'Undo from the step row puts it back too');

    // A tap on a slot still opens its task.
    await page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(2) .mr-open').click(); await page.calm();
    assert.equal(await page.locator('.c-layer.is-open').count(), 1, 'a tap on a slot opens its task');
    await page.locator('.c-layer.is-open .cx-close').first().click(); await page.calm();

    // 4. The Today tab: one tap stays on My Road, a double tap goes back to Today, where the new Now leads.
    const home = page.locator('nav [data-v=today]');
    await home.tap(); await page.calm();
    assert.equal(await page.view(), 'journey', 'one tap on the Today tab stays on My Road');
    const h = await page.center(home);
    await page.touchscreen.tap(h.x, h.y); await page.waitForTimeout(150); await page.touchscreen.tap(h.x, h.y); await page.calm();
    assert.equal(await page.view(), 'today', 'a double tap on the Today tab goes back to Today');
    assert.match(await page.locator('.tc-card:not([inert])').innerText(), re(c), 'Today shows the slot she dragged to Now');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 2. Touch: hold, then drag. A quick swipe scrolls instead. (Chromium: CDP touch events.)
async function touch(browser, f) {
  const page = await open(browser, f, 390, 844);
  try {
    const [a, b, c] = await page.lineUp(3);
    const cdp = await page.context().newCDPSession(page);
    const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: Math.round(x), y: Math.round(y)}]});
    const from = await page.center(page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(2) .mr-open'));
    const to = await page.center(page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(1) .mr-open'));
    const y0 = await page.evaluate(() => scrollY);
    // A quick swipe that starts on a slot: it moves nothing.
    await send('touchStart', from.x, from.y);
    for (let i = 1; i <= 6; i++) await send('touchMove', from.x, from.y + i * 12);
    await send('touchEnd'); await page.calm();
    assert.deepEqual(await page.slots(), [a, b, c], 'a quick swipe moves no slot');
    assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'a swipe opens no task');
    await page.evaluate(y => scrollTo(0, y), y0); await page.calm();
    // Hold, then drag the second slot onto the first.
    const f2 = await page.center(page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(2) .mr-open'));
    const t2 = await page.center(page.locator('.mr-tray .mr-chips > .mr-slot:nth-child(1) .mr-open'));
    const y1 = await page.evaluate(() => scrollY);
    await send('touchStart', f2.x, f2.y); await page.waitForTimeout(450);
    assert.equal(await page.locator('.mr-slot.is-lifted').count(), 1, 'after a short hold the slot lifts');
    for (let i = 1; i <= 8; i++) await send('touchMove', f2.x + (t2.x - f2.x) * i / 8, f2.y + (t2.y - f2.y) * i / 8);
    assert.equal(await page.evaluate(() => scrollY), y1, 'the page does not scroll while she drags');
    await send('touchEnd'); await page.calm();
    assert.deepEqual(await page.slots(), [b, a, c], 'hold and drag: the second slot is Now');
    assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'the end of a drag opens no task');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 5. A delivery due today stays in view under her pick.
async function alsoToday(browser, f) {
  const page = await open(browser, f, 390, 844, founder(f));
  try {
    assert.match(await page.locator('.tc-card:not([inert])').innerText(), /delivery/i, 'with no pick, the delivery is the card');
    const [a] = await page.lineUp(1);
    await page.locator('[data-cx=todayBack]').click(); await page.calm();
    assert.match(await page.locator('.tc-card:not([inert])').innerText(), re(a), 'her pick leads');
    const also = page.locator('.tc-also');
    assert.match(await also.innerText(), /Also today:.*delivery/i, 'the delivery due today is named under the card');
    await also.getByRole('button', {name: 'View today'}).click(); await page.calm();
    const sheet = page.locator('.c-layer.is-open');
    assert.match(await sheet.innerText(), /delivery/i, "today's sheet lists the delivery");
    assert.equal(await sheet.getByRole('button', {name: 'Mark received'}).count(), 1, 'with its own action');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 6. Whole names in the slots.
async function names(browser, f, width) {
  const page = await open(browser, f, width, 740, founder(f));
  try {
    await page.lineUp(3);
    const cut = await page.evaluate(() => [...document.querySelectorAll('.mr-tray .mr-chips > .mr-slot:not(.is-empty) .mr-open')]
      .filter(e => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
    assert.deepEqual(cut, [], width + ' px: every slot shows its whole task name');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  const only = process.env.ONLY;   // road, touch, also or names: run one part
  const part = name => !only || only === name;
  try {
    if (part('road')) { await road(browser, f); console.log(engine + ' 390px: drag and drop, Undo on taking off, a tap opens, double tap Today'); }
    if (part('touch') && engine === 'chromium') { await touch(browser, f); console.log(engine + ' 390px: hold then drag; a quick swipe moves nothing'); }
    if (part('also')) { await alsoToday(browser, f); console.log(engine + ' 390px: a delivery due today shows under her pick'); }
    if (part('names')) { for (const w of [390, 320]) await names(browser, f, w); console.log(engine + ' 390 and 320px: whole names in the slots'); }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
