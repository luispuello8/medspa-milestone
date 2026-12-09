// Build 121: Today in its final layout (the founder's picture and calendar addendum, December 7).
// Build 161 renamed Journey to My Road (Today | My Road, the founder's brief, December 8) and retired the Edit Today
// sheet: Edit Today goes to My Road, where she lines up to three tasks for Today.
//  1. The order on a phone: Today | My Road n/7, greeting and launch date, the task card and its optional Ember note,
//     three rows (Opening essentials, My suppliers, Service Safety), the week with View week. No This Week or
//     This Month tab, no staircase on the Today tab.
//  2. The calendar acceptance check: Ruby lines up a task on My Road (her pick takes the card), taps the day, still finds her follow-up,
//     logs the reply there. The sheet comes back without it, the follow-up is closed, the answer is in My Decision
//     Log under Suite B, and closing the sheet returns her to the card she was on.
//  3. View week groups by day and lists "Flexible this week"; an empty day says so and links to View week.
//  4. Each row opens its place in one tap. My suppliers links to the supplier and its milestone.
//  5. My Road: candles, readiness and timing apart; 01–04 and 04–07; a tap shows "Up next in" that candle, with what
//     she decided there; See all steps in My Milestone goes to that chapter. Chapters 06 and 07 carry their new names.
// At 375 x 812, 320 and 1280. MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com.
// SHOTS=<folder> saves Today, the swap sheet, the day sheet and Candle Journey at 375.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.SHOTS || '';
const LANDLORD = 'step:space-landlord';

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
  page.closeSheet = async () => { await page.sheet().locator('.cx-close').click(); await page.waitForTimeout(450); };
  page.noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  page.shot = async name => { if (shots && width === 375) { await page.waitForTimeout(250); await page.screenshot({path: path.join(shots, name + '.png')}); } };
  return page;
}

// Ruby compares two suites, waits on Suite B's landlord (two days from now), and her Circadia order is expected today.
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
  p = G.pinStep(p, K, 'step:sup-list', D);
  return p;
}

async function layout(browser, width, f, seen) {
  const page = await open(browser, width, f, ruby(f));
  const say = what => { if (width === 375) seen.push(what); };
  try {
    const home = page.locator('.th-home');
    const all = await page.text(home);
    say('Today: ' + all);
    assert.match(await page.text(home.locator('h1')), /^Good (morning|afternoon|evening), Ruby$/);
    assert.match(await page.text(home.locator('.th-date-line')), /^\w{3}, \w{3} \d+ • Launch \w{3} \d+$/);
    // The order down the page.
    // Build 165: the card, the week, then one My Suite card (the three rows moved into the My Suite tab).
    const tops = await page.evaluate(() => ['.th-mast .th-periods', '.th-strip h1', '.tc-card:not([inert])', '.tc-ember-note summary', '.th-calendar', '.tc-suite'].map(s => { const el = document.querySelector('.th-home ' + s); return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1; }));
    assert.ok(tops.every(y => y >= 0), 'every block is on the page: ' + tops);
    assert.deepEqual(tops, tops.slice().sort((a, b) => a - b), 'in the approved order: ' + tops);
    const note=home.locator('.tc-card:not([inert]) .tc-ember-note');
    assert.equal(await note.locator('p').isVisible(),false);
    await note.locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.equal(await note.locator('p').isVisible(),true);
    await page.keyboard.press('Space');
    assert.equal(await note.locator('p').isVisible(),false);
    // Two tabs, and the retired ones are gone.
    const tabs = page.locator('.th-periods [data-cx=todayPeriod]');
    assert.equal(await tabs.count(), 2);
    assert.match(await page.text(tabs.nth(0)), /^Today$/);
    assert.match(await page.text(tabs.nth(1)), /^My Road \d\/7$/);
    assert.doesNotMatch(all, /This Week|This Month/);
    assert.equal(await home.locator('.cinema-staircase').count(), 0, 'no staircase on the Today tab');
    // The card and its controls sit above the fold on a phone.
    if (width <= 375) {
      const nav = await page.locator('.c-nav').boundingBox();
      for (const sel of ['.tc-status', '.tc-swap', '.tc-photo', '.tc-actions']) {
        const box = await page.locator(sel).first().boundingBox();
        assert.ok(box && box.y + box.height <= nav.y + 1, sel + ' is above the bottom tabs');
      }
    }
    // Build 142: Today shows one card. No count, no dots, no arrows.
    assert.equal(await page.locator('.tc-deck > article').count(), 1, 'one card');
    assert.equal(await page.locator('.tc-pos, .tc-dots, .tc-arrow, [data-slide-to]').count(), 0, 'no count, no dots, no arrows');
    // One My Suite card with real counts: what Safety leads with (Build 174: checks or questions left today), items she
    // has, suppliers.
    assert.equal(await page.locator('.tc-rows, .tc-row:not(.tc-suite)').count(), 0, 'the three rows are gone');
    assert.match(await page.text(home.locator('.tc-suite')), /^My Suite (\d+ (checks?|questions?) left · |Checks done today · )?\d+\/\d+ items · \d+ suppliers? ›$/);
    // The week: a range, View week, seven dates, today marked.
    assert.match(await page.text(page.locator('.th-calendar header')), /^\w{3} \d+ – \w{3} \d+ View week/);
    assert.equal(await page.locator('.fu-week button').count(), 7);
    assert.equal(await page.locator('.fu-week button.current').count(), 1);
    assert.match(await page.evaluate(() => getComputedStyle(document.body).backgroundImage), /linear-gradient\(rgb\(249, 244, 237\).*rgb\(244, 237, 228\)/, 'linen canvas');
    // The week strip clears the five tabs once she scrolls to it.
    await page.locator('.fu-week').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const strip = await page.locator('.fu-week').boundingBox(), nav = await page.locator('.c-nav').boundingBox();
    if (width < 760) assert.ok(strip.y + strip.height <= nav.y + 1, 'the week strip clears the bottom tabs');
    await page.noOverflow();
    await page.evaluate(() => scrollTo(0, 0));
    await page.shot('today-final-1-today');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function calendar(browser, width, f, seen) {
  const page = await open(browser, width, f, ruby(f));
  const say = what => { if (width === 375) seen.push(what); };
  try {
    const key = LANDLORD + '@s2';
    // The follow-up is due today, so it is the card. Edit Today goes to My Road; she lines up a task, and her pick
    // takes the card (Build 161).
    const card = page.locator('.tc-card:not([inert])');
    assert.match(await page.text(card), /Is laundry included in the rent\?/);
    await page.locator('.tc-card:not([inert]) .tc-swap').click();
    await page.locator('.mr-tray').waitFor();
    await page.locator('.hs-pillar[data-id=business]').click();
    await page.locator('.mr-chapter .mr-add').first().click();
    await page.shot('today-final-2-road');
    await page.locator('[data-cx=todayBack]').click();
    await page.waitForTimeout(300);
    assert.match(await page.text(card), /^Your pick/);
    assert.equal(await page.locator('.tc-card:not([inert])[data-ref="callback:' + key + '"]').count(), 0, 'the follow-up is off Today');
    // She taps its day, and it is still there.
    await page.locator('.fu-week button.current').click();
    const body = page.locator('.td-body');
    await body.waitFor();
    assert.match(await page.text(page.sheet()), /Follow up · Suite B\s*Is laundry included in the rent\?\s*Log reply/);
    assert.match(await page.text(page.sheet()), /Check Circadia delivery .*Mark received/);
    assert.equal(await body.locator('.td-row .tc-photo').count(), await body.locator('.td-row').count(), 'every row has its thumbnail');
    assert.ok((await body.locator('.td-row').count()) === (await body.locator('.td-row .cx-button').count()), 'one action per row');
    say('Day sheet: ' + await page.text(page.sheet()));
    await page.noOverflow();
    await page.shot('today-final-3-day');
    // She logs the reply there.
    await body.locator('[data-day-act=reply]').click();
    await page.locator('[name=answer]').fill('Maria says laundry is included, two loads a day.');
    await page.getByRole('button', {name: 'Save reply'}).click();
    // The sheet comes back, read again from her plan: the follow-up is gone, the delivery is still there.
    await page.locator('.td-body').waitFor();
    const after = await page.text(page.sheet());
    assert.doesNotMatch(after, /Follow up · Suite B/);
    assert.match(after, /Check Circadia delivery/);
    let g = await page.g();
    assert.ok(!g.roadmap.callbacks.some(c => c.key === key), 'the follow-up is closed');
    const reply = g.roadmap.replyLog.find(e => e.id === LANDLORD);
    assert.ok(reply && /two loads a day/.test(reply.answer) && reply.targetLabel === 'Suite B' && reply.on === f.D);
    // Mark received from the sheet: the same record as the card; the sheet is read again.
    await page.locator('.td-body [data-day-act=received]').click();
    await page.locator('.oi-form label:has([name=have][value=yes])').click();await page.locator('.oi-form label:has([value=in_suite])').click();await page.locator('.oi-form button[type=submit]').click();await page.locator('.oi-form').waitFor({state:'detached'});
    await page.waitForTimeout(300);
    assert.match(await page.text(page.locator('.td-body')), /Nothing scheduled for this day\.\s*View week/);
    g = await page.g();
    assert.equal(g.shop.needs.find(n => n.id === 'skincare').buy.status, 'received');
    // The empty day links to the week, which keeps "Flexible this week".
    await page.locator('.td-body [data-day-act=week]').click();
    await page.locator('.td-body[data-day-sheet=week]').waitFor();
    assert.match(await page.text(page.sheet()), /^Your week/);
    assert.match(await page.text(page.sheet()), /Flexible this week\s*List the products you will use first/i);
    say('Week sheet: ' + await page.text(page.sheet()));
    await page.closeSheet();
    // Closing returns her to the card she was on, and nothing reopens by itself.
    assert.equal(await page.locator('.c-layer.is-open').count(), 0);
    assert.equal(await page.locator('.tc-deck > article').count(), 1, 'still one card');
    await page.waitForTimeout(500);
    assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'the day sheet does not come back on its own');
    // The answer is in My Decision Log, under Suite B, with its date.
    await page.locator('.th-home .th-profile summary').click();
    await page.locator('.th-home [data-cx=decisionLog]').click();
    await page.waitForTimeout(400);
    const log = await page.text(page.sheet());
    assert.match(log, /Suite B/);
    assert.match(log, /Reply: Maria says laundry is included, two loads a day\./);
    say('Decision Log has: Reply: Maria says laundry is included, two loads a day. (Suite B)');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// Build 165: Today's My Suite card opens the fifth tab: Safety, Inventory and Suppliers, the three old rows.
async function rows(browser, width, f) {
  const page = await open(browser, width, f, ruby(f));
  try {
    await page.locator('.th-home [data-cx=suiteOpen]').click();
    await page.locator('#stage [data-suite-pane]').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.tab), 'suite');
    assert.equal(await page.locator('nav [data-v=suite][aria-current=page]').count(), 1);
    const pane = id => page.locator('#stage [data-suite-pane=' + id + ']');
    assert.match(await page.text(pane('safety')), /safety/i);
    await page.locator('[data-cx=suitePane][data-id=suppliers]').click();
    const list = pane('suppliers');
    await list.waitFor();
    assert.match(await page.text(list), /Circadia/);
    // Build 154: her menu counts, so the brands it uses (Face Reality) come first; Circadia keeps its own row and link.
    const circadia = list.locator('.td-stock-row').filter({has: page.locator('strong', {hasText: /^Circadia$/})});
    assert.match(await circadia.locator('a').first().getAttribute('href'), /^https:\/\/circadia\.com\//);
    // The founder, December 8: a small milestone tag, no Save portal and no Open milestone button. Build 178: the tag
    // shows once above the list, and each row asks "Account open?" (No, Pending, Yes) instead.
    assert.match(await page.text(list.locator('.su-head .su-tag')), /^06 · Vendors/i);
    assert.equal(await list.locator('.su-row .su-tag').count(), 0);
    assert.match(await page.text(circadia.locator('.su-account')), /Account open\?\s*No\s*Pending\s*Yes/);
    assert.equal(await list.getByRole('button', {name: /Save portal|Edit portal|Open milestone/}).count(), 0);
    await page.locator('[data-cx=suitePane][data-id=inventory]').click();
    const inv = page.locator('#stage [data-suite-inventory]');
    await inv.waitFor();
    assert.match(await page.text(inv), /Room essentials.*Opening products/i, 'the two pre-opening lists');
    assert.doesNotMatch(await page.text(inv),/\$|price|cost/i);
    await page.noOverflow();
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function journey(browser, width, f, seen) {
  const page = await open(browser, width, f, ruby(f));
  const say = what => { if (width === 375) seen.push(what); };
  try {
    await page.locator('[data-cx=todayPeriod][data-id=journey]').click();
    const view = page.locator('.tj-journey');
    await view.waitFor();
    assert.equal(await page.locator('.tc-card:not([inert])').count(), 0, 'the card belongs to the Today tab');
    // Build 165: no greeting and no facts boxes; the dial's one line carries candles, readiness and the launch date.
    assert.equal(await page.locator('.tj-facts, .th-date-line, .th-strip h1:not(.rd-sr)').count(), 0);
    // Build 170: at 320 px readiness leaves the line, so the launch date reads whole.
    assert.match(await page.text(page.locator('.hs-facts')), page.viewportSize().width > 360 ? /^\d\/7 lit · \d+\/100 · Launch \w{3} \d+$/ : /^\d\/7 lit · Launch \w{3} \d+$/);
    assert.equal(await view.locator('.hs-pillar').count(), 4, 'four candles at a time');
    // 04 to 07, with short names.
    await page.locator('.hs-window [data-id=launch]').click();
    assert.match(await page.text(page.locator('.hs-stairs')), /^Business .*Space .*Vendors .*Opening /);
    await page.locator('.hs-pillar[data-id=vendors]').click();
    const detail = page.locator('.mr-chapter');
    assert.equal(await detail.getAttribute('data-chapter'), 'vendors');
    assert.match(await page.text(detail), /^06 · Vendors & Backbar (\d+ left|Lit ✓)/i);
    // The whole milestone lives here now: every open step she can line up, not two or three.
    const open = await page.evaluate(() => { const c = MMConnected.G.journeyChapter(MMCompanionHost.guide(), 'vendors'), items = MMCompanionHost.guide().roadmap.items;
      return ['ready', 'waiting', 'later'].reduce((n, k) => n + c.steps[k].filter(r => items.find(i => i.id === r.id)?.required !== false).length, 0); });
    assert.equal(await detail.locator('.mr-chapter > .mr-tasks > .mr-task, .mr-tasks:not(details .mr-tasks) > .mr-task').count(), open, 'every open step');
    assert.doesNotMatch(await page.text(detail), /My Milestone/);
    assert.equal(await page.locator('.hs-pillar[data-id=vendors]').getAttribute('aria-pressed'), 'true');
    say('Candle 06: ' + await page.text(detail));
    await page.locator('.hs-pillar[data-id=space]').click();
    assert.match(await page.text(detail), /^05 · Space & Room/i);
    assert.match(await page.text(detail), /Decided:\s*A salon suite in a shared building/i, 'her saved choice');
    await page.locator('.hs-pillar[data-id=digital]').click();
    assert.match(await page.text(detail), /^07 · Booking & Opening/i);
    await page.noOverflow();
    await page.evaluate(() => scrollTo(0, 0));
    await page.shot('today-final-4-journey');
    await detail.scrollIntoViewIfNeeded();
    await page.shot('today-final-5-candle');
    // 01 to 04.
    await page.locator('.hs-window [data-id=plan]').click();
    assert.match(await page.text(page.locator('.hs-stairs')), /^Services .*Menu .*Money .*Business /);
    await page.locator('.hs-pillar[data-id=menu]').click();
    assert.match(await page.text(detail), /^02 · My Menu/i);
    assert.match(await page.text(detail), /2 treatments on your menu/);
    // A step opens its task sheet right here (My Milestone retired into My Road).
    await page.locator('.hs-window [data-id=launch]').click();
    await page.locator('.hs-pillar[data-id=space]').click();
    await detail.locator('.mr-task-open').first().click();
    await page.locator('.c-layer.is-open').waitFor();
    while (await page.locator('.c-layer.is-open').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(450); }
    assert.equal(await page.evaluate(() => document.documentElement.dataset.tab), 'today');
    // The tab she was on is remembered while she is in the app.
    await page.locator('nav [data-v=today]').click();
    assert.equal(await page.locator('[data-cx=todayPeriod][data-id=journey]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-cx=todayPeriod][data-id=today]').click();
    assert.equal(await page.locator('.tc-card:not([inert])').count(), 1);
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
      await layout(browser, width, f, seen);
      await calendar(browser, width, f, seen);
      await rows(browser, width, f);
      await journey(browser, width, f, seen);
      console.log(width + 'px Today final layout passed');
    }
    if (live || process.env.SHOW) console.log(seen.join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
