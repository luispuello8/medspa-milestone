// Build 123: the suite record, Choose this suite, and Inventory & Deliveries. The founder's MVP gate:
// "Ruby can tour a suite, record what it provides, choose it, see her bills and inventory update, and later
//  retrieve the landlord's exact answer."
//  1. Tour: My Milestone, Space & Room, Suite B. She adds the address (Directions), the person she deals with,
//     what the room comes with and where the sink is. The sheet comes back with all of it and what is still to verify.
//  2. Answers: a tour question opens that one question; saving returns to the suite, not to the task.
//  3. Choose this suite: before anything changes she sees Money (Monthly and To open) and Inventory. An amount
//     she does not have yet stays "Still to confirm". After she chooses, Money and Inventory follow.
//  4. Inventory & Deliveries (from Today): On its way, then the treatment room in three groups. Mark received
//     moves the order once.
//  5. Later: Today's day sheet says "Follow up with Maria"; she logs the reply; the suite record and My Decision
//     Log hold her exact words with the date.
//  6. Switching back to Suite A returns what Suite B provided to her list and keeps Suite B's history.
// At 375 x 812, 320 and 1280. MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com.
// SHOTS=<folder> saves the suite sheet, the details form, the Choose preview, Inventory and Money at 375.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.SHOTS || '';
const RENT = 'step:space-included', LANDLORD = 'step:space-landlord';
const REPLY = 'Maria: laundry is included. She will put it in the lease by Friday.';

async function open(browser, width, f, plan) {
  const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1, hasTouch: width < 760});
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
    localStorage.setItem(key, JSON.stringify({...sample, firstName: 'Ruby', guide: plan, answers}));
  }, {plan, answers: f.A()});
  await page.reload();
  await page.locator('nav [data-v=today]').click();
  page.g = () => page.evaluate(() => MMCompanionHost.guide());
  page.text = async loc => (await loc.innerText()).replace(/\s+/g, ' ').trim();
  page.sheet = () => page.locator('.c-layer.is-open').last();
  page.closeSheet = async () => { await page.sheet().locator('.cx-close').click(); await page.waitForTimeout(500); };
  page.noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  page.shot = async name => { if (shots && width === 375) { await page.waitForTimeout(250); await page.screenshot({path: path.join(shots, name + '.png')}); } };
  page.suite = id => page.locator('.c-layer.is-open .sr-body[data-suite=' + id + ']');
  return page;
}

// Ruby compares two suites (neither chosen yet), is waiting on Suite B's landlord today, and her Circadia order is
// expected today.
function ruby(f) {
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  p = G.setSpace(p, 's2', {name: 'Suite B', rent: 1300});
  p = G.choose(p, K, 'dec:space-type', K.decisions.find(d => d.id === 'dec:space-type').options[0].id, D);
  p = G.setStep(p, K, 'step:space-needs', true, D);
  p = G.setStep(p, K, 'step:space-tour', true, D);
  p = G.scheduleCallback(p, K, LANDLORD, D, 'Is laundry included in the rent?', 's2');
  p = G.setBuy(p, K, 'skincare', {status: 'ordered', product: 'MMV-036', orderedOn: '2026-11-30', eta: D}, D);
  return p;
}
const openSuite = async (page, id) => {
  await page.locator('nav [data-v=milestone]').click();
  if (!await page.locator('.sr-card').count()) await page.locator('.cx-tile[data-id=space]').click();
  await page.locator('.sr-card [data-cx=suite][data-id=' + id + ']').click();
  await page.suite(id).waitFor();
};

async function gate(browser, width, f, seen) {
  const page = await open(browser, width, f, ruby(f));
  const say = (label, what) => { if (width === 375) seen.push(label + ': ' + what); };
  try {
    // ---- 1. Tour Suite B
    await page.locator('nav [data-v=milestone]').click();
    await page.locator('.cx-tile[data-id=space]').click();
    const card = page.locator('.sr-card');
    assert.match(await page.text(card), /Your suites.*Suite A.*Comparing.*\$1,450 a month.*Suite B.*Comparing.*\$1,300 a month/i);
    await card.locator('[data-cx=suite][data-id=s2]').click();
    const b = page.suite('s2');
    await b.waitFor();
    assert.equal(await page.sheet().locator('h2').first().innerText(), 'Suite B');
    assert.match(await page.text(b), /Comparing/i);
    assert.match(await page.text(b), /Nothing recorded yet/i, 'what the room comes with starts empty');
    await b.locator('.sr-foot [data-sr=edit]').click();
    const form = page.locator('.c-layer.is-open .sr-form form');
    await form.waitFor();
    assert.equal(await form.locator('select').count(), 0, 'no native dropdowns');
    await form.locator('[name=address]').fill('12 Harbor Street, Salem, MA');
    await form.locator('[name=contact]').fill('Maria');
    await form.locator('.sr-pick', {hasText: 'Treatment bed'}).click();
    await form.locator('.sr-pick', {hasText: 'Practitioner stool'}).click();
    assert.equal(await form.locator('[data-sr-access]').isHidden(), true, 'the access question waits for a sink');
    await form.locator('label', {hasText: 'Shared, outside the room'}).click();
    assert.equal(await form.locator('[data-sr-access]').isVisible(), true);
    assert.equal(await form.locator('[data-sr-pays]').isHidden(), true, 'who pays is only asked when there is no sink');
    await page.noOverflow(); await page.shot('suite-2-details');
    await form.locator('button[type=submit]').click();
    await b.waitFor();
    let all = await page.text(b);
    assert.match(all, /12 Harbor Street, Salem, MA/i); assert.match(all, /Your contact · Maria/i);
    assert.equal(await b.locator('.sr-directions').getAttribute('href'), 'https://www.google.com/maps/dir/?api=1&destination=12%20Harbor%20Street%2C%20Salem%2C%20MA');
    assert.match(await page.text(b.locator('.sr-items')), /Treatment bed.*Practitioner stool/i);
    assert.match(all, /Sink.*Where.*Shared, outside the room.*Access.*Access still to confirm/i);
    assert.match(await page.text(b.locator('.sr-verify')), /Sink access, in writing/i);
    assert.match(all, /Provides: Treatment bed, Practitioner stool · Sink: Shared, outside the room/i, 'what she recorded is dated in the history');
    say('Suite B after the tour', all);

    // ---- 2. One question at a time, and back to the suite
    await b.locator('.sr-q[data-key="' + RENT + '#rent@s2"]').click();
    let q = page.locator('.c-layer.is-open .rq-form');
    await q.waitFor();
    assert.equal(await q.locator('.rq-q').count(), 1, 'only the question she tapped');
    await q.locator('[name=deposit]').fill('500');
    await q.locator('button[type=submit]').click();
    await b.waitFor();
    assert.match(await page.text(b.locator('.sr-q[data-key="' + RENT + '#rent@s2"]')), /\$1,300 a month · \$500 deposit/i);
    assert.equal(await page.locator('.c-layer.is-open').count(), 1, 'the suite sheet came back, not the task');
    await b.locator('.sr-q[data-key="' + RENT + '#utilities@s2"]').click();
    q = page.locator('.c-layer.is-open .rq-form');
    await q.waitFor();
    await q.locator('label', {hasText: 'Costs extra'}).click();
    await q.locator('button[type=submit]').click();
    await b.waitFor();
    assert.match(await page.text(b.locator('.sr-q[data-key="' + RENT + '#utilities@s2"]')), /Costs extra · monthly amount still to confirm/i);
    assert.match(await page.text(b.locator('.sr-verify')), /Utilities/i);
    await page.noOverflow(); await page.shot('suite-1-record');
    // The footer follows her down the record and nothing shows beneath it.
    assert.ok(await b.evaluate(el => { const foot = el.querySelector('.sr-foot').getBoundingClientRect(), panel = el.closest('.c-panel').getBoundingClientRect(); return Math.abs(foot.bottom - panel.bottom) <= 1; }), 'the footer reaches the bottom of the sheet');
    let g = await page.g();
    assert.equal(g.money.expenses['cost:rent'].fromSpace, undefined, 'comparing a suite changes nothing in Money');
    assert.deepEqual(g.room.equipment.provided, []);

    // ---- 3. Choose this suite: the preview, then the change
    await b.locator('.sr-foot [data-sr=choose]').click();
    const choose = page.locator('.c-layer.is-open .sr-choose');
    await choose.waitFor();
    all = await page.text(choose);
    assert.match(all, /Money · Monthly.*Rent or space payment.*→ \$1,300 a month/i);
    assert.match(all, /Electricity and other utilities.*→ Still to confirm/i, 'an amount she does not have stays pending');
    assert.match(all, /Money · To open.*Location deposit or move-in payment.*→ \$500/i);
    assert.match(all, /Inventory · Treatment room.*Provided by Suite B.*Treatment bed, Practitioner stool.*These leave your To open list/i);
    say('Choose Suite B preview', all);
    await page.noOverflow(); await page.shot('suite-3-choose');
    assert.equal((await page.g()).room.suites.find(s => s.id === 's2').state, 'comparing', 'the preview saves nothing');
    await choose.locator('[data-sr-yes]').click();
    await b.waitFor();
    assert.match(await page.text(b), /Chosen for opening/i);
    assert.equal(await b.locator('[data-sr=choose]').count(), 0);
    g = await page.g();
    assert.equal(g.money.expenses['cost:rent'].amount, 1300); assert.equal(g.money.expenses['cost:rent'].fromSpace.label, 'Suite B');
    assert.equal(g.money.expenses['cost:location-deposit'].amount, 500);
    assert.equal(g.money.expenses['cost:utilities'].amount, null);
    assert.deepEqual(g.room.equipment.provided.map(x => x.id), ['chair', 'stool']);
    await page.closeSheet();
    // Money says the same on its own screens.
    await page.locator('nav [data-v=money]').click();
    await page.evaluate(() => MMConnected.actions.moneyPane('setup'));
    let money = (await page.locator('.ml-money').textContent()).replace(/\s+/g, ' ');
    assert.match(money, /Treatment bed.*\$0 ✓.*Provided by Suite B/i);
    assert.match(money, /Location deposit or move-in payment.*\$500/i);
    await page.shot('suite-5-money-to-open');
    await page.evaluate(() => MMConnected.actions.moneyPane('monthly'));
    money = (await page.locator('.ml-money').textContent()).replace(/\s+/g, ' ');
    assert.match(money, /Rent or space payment.*\$1,300/i);
    assert.match(money, /From Suite B/i);
    await page.noOverflow();

    // ---- 4. Inventory & Deliveries
    await page.locator('nav [data-v=today]').click();
    if (await page.locator('[data-cx=todayPeriod][data-id=today]').getAttribute('aria-pressed') !== 'true') await page.locator('[data-cx=todayPeriod][data-id=today]').click();
    assert.match(await page.text(page.locator('.tc-row.tc-inventory')), /Inventory & Deliveries.*1 delivery expected/i);
    await page.locator('[data-cx=todayInventory]').click();
    const inv = page.locator('.c-layer.is-open [data-inventory]');
    await inv.waitFor();
    all = await page.text(inv);
    assert.match(all, /On its way.*Circadia.*Expected today.*Mark received/i);
    assert.match(all, /On the shelf.*What you receive lands here/i, 'the shelf (Build 122) sits between the orders and the room');
    assert.match(all, /Treatment room.*Already own.*Provided by Suite B.*Treatment bed.*Practitioner stool.*Still need.*Task lighting/i);
    assert.equal(await inv.locator('.iv-group').nth(1).locator('.td-row').count(), 2, 'two items provided');
    assert.equal(await inv.locator('.iv-group').nth(1).locator('.cx-button').count(), 0, 'a provided item has nothing to do');
    say('Inventory', all);
    await page.noOverflow(); await page.shot('suite-4-inventory');
    await inv.locator('[data-iv=received]').click();
    await page.waitForTimeout(300);
    assert.match(await page.text(inv), /Nothing is on its way/i);
    g = await page.g();
    assert.equal(g.shop.needs.find(n => n.id === 'skincare').state, 'received');
    assert.equal(await page.evaluate(() => MMCompanionHost.inventory().count), 1, 'received once, counted once');
    assert.match(await page.text(inv.locator('.iv-shelf')), /On the shelf.*1 on hand/i, 'and it is on the shelf');
    // She corrects how many arrived (Build 122's shelf form). It opens on top, and Inventory is read again underneath.
    await inv.locator('.iv-shelf [data-cx=todayStock]').click();
    await page.sheet().locator('[name=qty]').fill('3');
    await page.sheet().getByRole('button', {name: 'Save shelf item'}).click();
    await page.waitForTimeout(700);
    assert.equal(await page.locator('.c-layer.is-open').count(), 1);
    assert.match(await page.text(inv.locator('.iv-shelf')), /3 on hand/i);
    assert.equal(await inv.locator('.iv-shelf .td-row').count(), 1, 'still one row: a count is corrected, never added twice');
    // An item opens on top of Inventory, which is still there when it closes.
    await inv.locator('.iv-group').nth(2).locator('[data-iv=need]').first().click();
    await page.waitForTimeout(600);
    assert.equal(await page.locator('.c-layer.is-open').count(), 2);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    assert.equal(await page.locator('.c-layer.is-open').count(), 1);
    await inv.waitFor();
    await page.shot('suite-4b-inventory-shelf');
    await page.closeSheet();
    assert.match(await page.text(page.locator('.tc-row.tc-inventory')), /Treatment room · 2 in place, 4 to get/i);

    // ---- 5. Later: the landlord's exact answer
    await page.locator('.fu-week button.current').click();
    const dayRow = page.sheet().locator('.td-row', {hasText: 'Follow up with Maria'});
    await dayRow.waitFor();
    assert.match(await page.text(dayRow), /Follow up with Maria.*Is laundry included in the rent\?.*Suite B/i);
    await dayRow.locator('[data-day-act=reply]').click();
    await page.locator('.c-layer.is-open textarea[name=answer]').fill(REPLY);
    await page.locator('.c-layer.is-open form button[type=submit]').click();
    await page.waitForTimeout(700);
    if (await page.locator('.c-layer.is-open').count()) await page.closeSheet();
    await openSuite(page, 's2');
    all = await page.text(b);
    assert.ok(all.includes(REPLY), 'the suite record holds her exact words');
    assert.match(all, /Answers and replies, by date/i);
    assert.equal(await b.locator('.sr-row').count(), 0, 'nothing left to hear back on');
    assert.equal(await b.locator('.sr-foot.is-quiet [data-sr=edit]').count(), 1, 'a chosen suite keeps one quiet button');
    await b.locator('.sr-history').first().scrollIntoViewIfNeeded();
    await page.shot('suite-6-answer');
    await page.closeSheet();
    await page.evaluate(() => MMConnected.actions.decisionLog());
    assert.ok((await page.text(page.sheet())).includes(REPLY), 'and so does My Decision Log');
    assert.match(await page.text(page.sheet()), /Suite B · Chosen for opening.*12 Harbor Street, Salem, MA · Contact: Maria/i);
    await page.closeSheet();

    // ---- 6. Back to Suite A: what Suite B provided returns to her list, and its history stays
    await openSuite(page, 's1');
    await page.suite('s1').locator('.sr-foot [data-sr=choose]').click();
    await choose.waitFor();
    all = await page.text(choose);
    assert.match(all, /Back on your list.*Treatment bed, Practitioner stool.*Suite B provided these/i);
    assert.match(all, /Suite B will be marked Passed\. Its terms and history stay in My Decision Log\./i);
    await choose.locator('[data-sr-yes]').click();
    await page.suite('s1').waitFor();
    g = await page.g();
    assert.deepEqual(g.room.equipment.provided, []);
    assert.ok(g.room.equipment.need.some(x => x.id === 'chair'));
    assert.equal(g.money.expenses['cost:rent'].amount, 1450);
    const passed = g.room.suites.find(s => s.id === 's2');
    assert.equal(passed.state, 'passed'); assert.ok(passed.history.some(h => h.text === REPLY)); assert.equal(passed.address, '12 Harbor Street, Salem, MA');
    await page.closeSheet();
    // Her data survives a reload.
    await page.reload();
    g = await page.g();
    assert.equal(g.room.suites.find(s => s.id === 's2').contact, 'Maria');
    assert.equal(g.format, 11);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// A new suite from the card, and the rent task's way in.
async function ways(browser, width, f) {
  const page = await open(browser, width, f, ruby(f));
  try {
    await page.locator('nav [data-v=milestone]').click();
    await page.locator('.cx-tile[data-id=space]').click();
    await page.locator('.sr-card [data-cx=suite][data-id=new]').click();
    const form = page.locator('.c-layer.is-open .sr-form form');
    await form.waitFor();
    await form.locator('[name=name]').fill('Suite C');
    await form.locator('label', {hasText: 'No sink yet'}).click();
    assert.equal(await form.locator('[data-sr-pays]').isVisible(), true);
    await form.locator('label', {hasText: 'I pay to install'}).click();
    await form.locator('button[type=submit]').click();
    const c = page.suite('s3');
    await c.waitFor();
    assert.match(await page.text(c), /Comparing.*Add the address for directions/i);
    assert.match(await page.text(c.locator('.sr-verify')), /Monthly rent.*A quote to install the sink/i);
    await page.closeSheet();
    assert.match(await page.text(page.locator('.sr-card')), /Suite C.*Rent still to confirm/i);
    // From the rent task: Open suite record follows the suite shown.
    await page.evaluate(id => MMWeekDesk.detail(MMCompanionHost, id, false, 's2'), RENT);
    const more = page.locator('.c-layer.is-open .rq-more:not([open]) > summary');
    if (await more.count()) await more.last().click();
    await page.getByRole('button', {name: 'Open suite record'}).click();
    await page.suite('s2').waitFor();
    await page.noOverflow();
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const seen = [];
  if (shots) fs.mkdirSync(shots, {recursive: true});
  try {
    for (const width of [375, 320, 1280]) {
      await gate(browser, width, f, seen);
      await ways(browser, width, f);
      console.log(width + 'px suite record, Choose this suite and Inventory passed');
    }
    if (live || process.env.SHOW) console.log(seen.join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
