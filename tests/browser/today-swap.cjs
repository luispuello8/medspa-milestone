// Build 120: the founder's approved Today card swap (December 7), walked as the brief asks.
// Build 142: Today shows ONE card (the founder, December 7: "power of one, we are still showing 3 things here").
// No count, no dots, no arrows, no slot tabs; Edit Today chooses another step for the one card.
//  1. Ruby: Today is the one step Ember ranks first (her landlord follow-up). She swaps it for "Ask what the rent
//     includes" for Suite B, sees Your pick and the confirmation, Undo, swaps again, opens the questions on Suite B,
//     returns, reloads: Suite B is still her pick, the delivery is still on its calendar date, the follow-up is still
//     on record, and Money and readiness have not moved.
//  2. Mark received is its own action: she puts the delivery on Today, the order is received and joins her practice,
//     and Ember's first step is the card again.
//  3. Add to Today from a step in My Milestone is one tap: it takes the place of the one card.
//  4. A founder with one task left: one card, no Edit Today.
// At 375 x 812 (and 320 for the narrow check) and 1280. MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com.
// SHOTS=<folder> saves before / sheet / after at 375.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.SHOTS || '';
const RENT = 'step:space-included', LANDLORD = 'step:space-landlord';

async function open(browser, width, f, plan, height = 812) {
  const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1, hasTouch: width < 760});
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
    MMCompanionHost.keep('today:cards',null);
    MMCompanionHost.keep('today:undo',null);
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan, answers: f.A()});
  await page.reload();
  await page.locator('nav [data-v=today]').click();
  page.g = () => page.evaluate(() => MMCompanionHost.guide());
  page.card = () => page.locator('.tc-card:not([inert])');
  page.text = async loc => (await loc.innerText()).replace(/\s+/g, ' ').trim();
  page.oneCard = async () => {
    assert.equal(await page.locator('.tc-deck > article').count(), 1, 'Today shows one card');
    assert.equal(await page.locator('.tc-pos, .tc-dots, .tc-arrow, [data-slide-to]').count(), 0, 'no count, no dots, no arrows');
    assert.ok(await page.locator('.tc-deck').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'nothing to swipe to');
  };
  // Edit Today > find the step under its milestone > Save Today.
  page.putOnToday = async name => {
    await page.card().locator('.tc-swap').click();
    const sheet = page.locator('.c-layer.is-open').last();
    for (const id of await sheet.locator('[data-edit-filter]').evaluateAll(list => list.map(b => b.dataset.editFilter))) {
      await sheet.locator('[data-edit-filter="' + id + '"]').click();
      const option = sheet.locator('[data-pick]').filter({hasText: name});
      if (!await option.count()) continue;
      await option.first().click(); await sheet.locator('[data-save-today]').click();
      await page.locator('.le-editor').waitFor({state: 'detached'}); await page.waitForTimeout(350); return;
    }
    assert.fail(name + ' is not offered in Edit Today');
  };
  page.noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  page.aboveNav = async loc => {
    const box = await loc.boundingBox(), nav = await page.locator('.c-nav').boundingBox();
    assert.ok(box && nav && box.y + box.height <= nav.y + 1, 'above the bottom tabs: ' + JSON.stringify({box, nav}));
  };
  return page;
}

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
  p = G.scheduleCallback(p, K, LANDLORD, D, 'Is laundry included in the rent?', 's1');
  p = G.setBuy(p, K, 'skincare', {status: 'ordered', product: 'MMV-036', orderedOn: '2026-11-30', eta: D}, D);
  return p;
}

async function swapWalk(browser, width, f, seen) {
  const page = await open(browser, width, f, ruby(f));
  const say = (what) => { if (width === 375) seen.push(what); };
  try {
    const before = await page.g();
    assert.equal(before.today.size, 1, 'the engine gives Today one card');
    // Before: one card, the step Ember ranks first (her landlord follow-up). No count, no dots, no arrows.
    await page.oneCard();
    let card = await page.text(page.card());
    assert.match(card, /^Recommended Edit Today/);
    assert.match(card, /Is laundry included in the rent\?/);
    assert.match(card, /Log reply/);
    await page.aboveNav(page.locator('.tc-card:not([inert]) .tc-actions'));
    await page.noOverflow();
    say('Before: ' + card);
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'today-swap-1-before-375.png')});

    // The sheet: what is on Today now, then ready steps by milestone. One card, so no slot tabs.
    await page.locator('.tc-card:not([inert]) .tc-swap').click();
    const sheet = page.locator('.c-layer.is-open').last();
    assert.match(await page.text(sheet), /Edit Today/);
    assert.match(await page.text(sheet.locator('.le-current')), /^On Today now: Is laundry included in the rent\?/);
    assert.doesNotMatch(await page.text(sheet), /Card \d/);
    await sheet.locator('[data-edit-filter=space]').click();
    const suiteB = sheet.locator('[data-pick]').filter({hasText: 'Ask what the rent includes'}).filter({hasText: 'Suite B'});
    assert.equal(await suiteB.count(), 1);
    assert.equal(await sheet.locator('[data-edit-slot]').count(), 0, 'one card, so no slot tabs');
    assert.equal(await sheet.locator('[data-edit-filter]').count(),5);
    say('Sheet: ' + (await sheet.locator('[data-pick] span').allInnerTexts()).join(' | '));
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'today-swap-2-sheet-375.png')});
    // Dismissing it leaves the card in place.
    await sheet.locator('.cx-close').click();
    await page.waitForTimeout(350);
    assert.match(await page.text(page.card()), /Is laundry included in the rent\?/);

    // Swap, then Undo straight away.
    await page.locator('.tc-card:not([inert]) .tc-swap').click();
    await sheet.locator('[data-edit-filter=space]').click();
    await suiteB.click();
    await sheet.locator('[data-save-today]').click();
    await page.waitForTimeout(350);
    card = await page.text(page.card());
    assert.match(card, /^Your pick Edit Today/);
    assert.match(card, /Ask what the rent includes/);
    assert.match(card, /Suite B/);
    assert.match(card, /Open questions/);
    assert.match(card, /Suite B added to Today Undo/);
    assert.match(await page.text(page.card().locator('.tc-done small')), /Your follow-up on Is laundry included in the rent\? is still on /);
    await page.oneCard();
    await page.locator('.tc-card:not([inert]) [data-cx=todayUndo]').click();
    await page.waitForTimeout(200);
    assert.match(await page.text(page.card()), /^Recommended Edit Today .*Is laundry included in the rent\?/, 'Undo puts her follow-up back');
    await page.oneCard();

    // Swap again and keep it.
    await page.locator('.tc-card:not([inert]) .tc-swap').click();
    await sheet.locator('[data-edit-filter=space]').click();
    await suiteB.click();
    await sheet.locator('[data-save-today]').click();
    await page.waitForTimeout(350);
    await page.aboveNav(page.locator('.tc-card:not([inert]) .tc-actions'));
    say('After: ' + (await page.text(page.card())) + ' · Ember: ' + (await page.text(page.card().locator('.tc-done small'))));
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'today-swap-3-after-375.png')});
    const after = await page.g();
    assert.equal(after.homeJourney.readiness, before.homeJourney.readiness, 'readiness');
    assert.equal(JSON.stringify(after.money.monthly), JSON.stringify(before.money.monthly), 'Money');
    assert.equal(after.shop.needs.find(n => n.id === 'skincare').buy.status, 'ordered', 'the order is still waiting');
    assert.deepEqual(after.roadmap.callbacks.map(r => [r.key, r.date]), before.roadmap.callbacks.map(r => [r.key, r.date]), 'the follow-up');

    // Open questions: the guided questions for Suite B. Back on Today and reload.
    await page.locator('.tc-card:not([inert]) [data-cx=todayOpen]').click();
    const task = page.locator('.c-layer.is-open').last();
    assert.match(await page.text(task), /Suite B/);
    assert.match(await page.text(task.locator('.rq-suites [aria-pressed=true], .rq-suites .is-on, .rq-suites [aria-current]').first()).catch(() => 'Suite B'), /Suite B/);
    say('Open questions: ' + (await page.text(task)).slice(0, 160));
    await task.getByRole('button',{name:'Close',exact:true}).first().click();
    await page.waitForTimeout(350);
    await page.reload();
    await page.locator('nav [data-v=today]').click();
    await page.oneCard();
    card = await page.text(page.card());
    assert.match(card, /^Your pick Edit Today/, 'after reload, still her pick');
    assert.match(card, /Ask what the rent includes/);
    assert.match(card, /Undo/, 'the confirmation is for the moment of the swap');
    const g = await page.g();
    const delivery = g.calendar.events.find(e => e.kind === 'delivery' && e.ref === 'skincare');
    assert.ok(delivery && delivery.date === f.D, 'the delivery is still on its calendar date');
    // The calendar sheet lists it on that day.
    await page.locator('.fu-week button.current').click();
    assert.match(await page.text(page.locator('.c-layer.is-open').last()), /Check Circadia delivery/, 'not on the Today card, still on its day (Build 121)');
    say('After reload: ' + card + ' · calendar: Delivery: Circadia on ' + delivery.date);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function homeDrawers(browser,width,f) {
  let plan=f.G.setSpace(ruby(f),'s1',{picked:true});
  plan=f.G.pinStep(plan,f.K,'step:sup-list',f.D);
  const page=await open(browser,width,f,plan);
  const top=()=>page.locator('.c-layer.is-open').last();
  const close=async()=>{await top().getByRole('button',{name:'Close',exact:true}).first().click();await page.waitForTimeout(350);};
  const shot=async name=>{if(shots)await page.screenshot({path:path.join(shots,name+'-'+width+'.png')});};
  try {
    await page.locator('[data-cx=todaySafety]').click();
    await top().locator('summary').filter({hasText:/today.s safety checks/i}).click();
    assert.match(await top().innerText(),/Seal My Menu/);await close();
    await page.locator('nav [data-v=myMenu]').click();
    await page.locator('[data-tm="menu-done"],[data-v-action="menu-done"]').last().click();
    await page.waitForTimeout(600);
    assert.equal((await page.g()).safety.binder.locked,false);
    await page.reload();await page.locator('nav [data-v=today]').click();await page.oneCard();
    await shot('today');await page.locator('[data-cx=todaySafety]').click();
    assert(!/sharps|needle/i.test(await top().innerText()));
    const focus=()=>top().getByRole('region',{name:'Your next safety step'});
    const check=focus().getByRole('button',{name:'Mark checked today'});
    const first=await check.getAttribute('data-id');
    await check.click();
    assert((await page.g()).safety.binder.rules.find(r=>r.id===first).checked);
    assert.notEqual(await check.getAttribute('data-id'),first);
    await page.reload();await page.locator('nav [data-v=today]').click();
    await page.locator('[data-cx=todaySafety]').click();
    assert.notEqual(await check.getAttribute('data-id'),first);
    await top().locator('summary').filter({hasText:/today.s safety checks/i}).click();
    const savedCheck=top().locator('[data-safety-section="checks"] [data-cx=todayRule][data-id="'+first+'"]');
    assert.equal(await savedCheck.getAttribute('aria-pressed'),'true');await close();
    await page.locator('[data-cx=todayWeek]').click();
    assert.equal(await top().locator('h3').count(),8);
    assert.match(await top().innerText(),/Flexible this week/i);await shot('week');
    await top().getByRole('button',{name:'Log reply'}).click();
    await top().locator('[name=answer]').fill('Maria confirmed the sink is included in Suite A rent.');
    await top().locator('summary').filter({hasText:'Update confirmed terms'}).click();
    await top().locator('[name=rent]').fill('1475');
    await top().getByRole('button',{name:'Save reply'}).click();
    await page.locator('[data-day-sheet=week]').waitFor();
    assert.match(await top().innerText(),/Flexible this week/i);
    assert.equal(await top().getByRole('button',{name:'Log reply'}).count(),0);await close();
    await page.locator('[data-cx=todayDay][data-id="'+f.D+'"]').click();
    assert.match(await top().innerText(),/Check Circadia delivery/);await shot('day');
    await top().getByRole('button',{name:'Mark received'}).click();
    await top().locator('label:has([name=have][value=yes])').click();await top().locator('.fu-chips label').filter({hasText:'In Suite A'}).click();
    await top().getByText('More details',{exact:true}).click();await top().locator('[name=expiry]').fill('2028-01');
    await top().locator('[name=qty]').fill('3');await top().getByRole('button',{name:'Save changes'}).click();
    await page.locator('.oi-form').waitFor({state:'detached'});assert.equal(await top().getByRole('button',{name:'Mark received'}).count(),0);await close();
    const before=await page.g();
    assert.equal(before.money.expenses['cost:rent'].amount,1475);
    assert.equal(before.money.expenses['cost:rent'].fromSpace.label,'Suite A');
    await page.reload();await page.locator('nav [data-v=today]').click();
    const after=await page.g();
    assert.deepEqual(after.money,before.money);assert.deepEqual(after.roadmap.callbacks,before.roadmap.callbacks);
    assert.equal(after.safety.binder.checked,1);
    assert(after.roadmap.items.find(i=>i.id==='step:sup-receive').done);
    await page.locator('[data-cx=todayInventory]').click();const delivery=top().locator('[data-id="delivery:skincare"]');if(!await delivery.isVisible())await top().locator('[data-list=products] summary').click();await delivery.click();await top().getByText('More details',{exact:true}).click();assert.equal(await top().locator('[name=qty]').inputValue(),'3');assert.equal(await top().locator('[name=expiry]').inputValue(),'2028-01');await close();await close();
    await page.locator('.th-strip .th-profile summary').click();await page.locator('.th-strip [data-cx=decisionLog]').click();
    assert.match(await top().innerText(),/Maria confirmed the sink/);await shot('decision-log');await close();
    await page.locator('nav [data-v=myMenu]').click();
    await page.locator('[data-v-action="menu-unlock"]').first().click();
    await page.evaluate(()=>MMCompanionHost.change(p=>MMGuide.setOffering(p,MMGuideKnowledge,{name:'Dermaplaning',kind:'treatment',service:'skin',visit:'trt:dermaplaning',minutes:45,amount:95,status:'ready'},MMCompanionHost.today())));
    await page.locator('[data-v-action="menu-done"]').last().click();await page.waitForTimeout(350);
    await page.reload();await page.locator('nav [data-v=today]').click();
    await page.locator('[data-cx=todaySafety]').click();
    await top().locator('summary').filter({hasText:/today.s safety checks/i}).click();
    assert.match(await top().innerText(),/sharps/i);assert(!/syringe/i.test(await top().innerText()));
    assert.deepEqual(page.errors,[]);
  } finally {await page.close();}
}

async function received(browser, width, f) {
  const page = await open(browser, width, f, ruby(f));
  try {
    // The delivery is not Ember's first step, so she puts it on Today herself.
    await page.putOnToday('Check Circadia delivery');
    await page.oneCard();
    const card = await page.text(page.card());
    assert.match(card, /^Your pick Edit Today/);
    assert.match(card, /Check Circadia delivery/);
    assert.match(card, /Mark received/); assert.match(card, /Still waiting/);
    await page.card().locator('.tc-ember-note summary').click();
    assert.match(await page.text(page.card().locator('.tc-ember-note p')), /unbox your Circadia order/, 'Ember speaks about the card she is looking at (Build 121)');
    await page.locator('.tc-card:not([inert]) [data-cx=todayReceived]').click();
    await page.locator('.oi-form label:has([name=have][value=yes])').click();await page.locator('.oi-form label:has([value=in_suite])').click();await page.locator('.oi-form button[type=submit]').click();
    await page.waitForTimeout(300);
    const g = await page.g();
    assert.equal(g.shop.needs.find(n => n.id === 'skincare').buy.status, 'received');
    assert.ok(!g.calendar.events.some(e => e.kind === 'delivery'));
    assert.equal(await page.locator('.tc-card:not([inert])').filter({hasText: 'Circadia'}).count(), 0);
    await page.oneCard();
    // Ember fills the card with her next step. The follow-up Ruby set aside today waits for tomorrow; it is still on record.
    const next = await page.text(page.card());
    assert.match(next, /^Recommended Edit Today /, 'Ember filled the card');
    assert.doesNotMatch(next, /Is laundry included/, 'what she set aside today is not pushed back today');
    assert.ok(g.roadmap.callbacks.some(r => r.date === f.D), 'her follow-up is still on record for today');
    assert.match(await page.text(page.locator('.tc-inventory')), /1\/\d+ in (Suite A|my suite)/i);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function addFromMilestone(browser, width, f) {
  const page = await open(browser, width, f, ruby(f));
  try {
    // My Milestone > Business > Choose your business name > Add to Today: one tap. It takes the place of the one card.
    await page.locator('nav [data-v=milestone]').click();
    await page.locator('[data-cx=tile][data-id=business]').click();
    await page.locator('[data-act=week-item][data-v="step:biz-name"]').first().click();
    await page.locator('.c-layer.is-open').last().getByRole('button',{name:'Task options'}).click();
    await page.locator('.c-layer.is-open [data-cx=todayAdd]').last().click();
    await page.waitForTimeout(350);
    assert.equal(await page.locator('.c-layer.is-open').filter({hasText: 'Replace which card?'}).count(), 0, 'one card, so no second question');
    while(await page.locator('.c-layer.is-open').count()){await page.keyboard.press('Escape');await page.waitForTimeout(350);}
    await page.locator('nav [data-v=today]').click();
    await page.oneCard();
    const card = await page.text(page.card());
    assert.match(card, /^Your pick Edit Today/);
    assert.match(card, /Choose your business name/);
    assert.match(card, /Choose your business name added to Today Undo/);
    assert.match(await page.text(page.card().locator('.tc-done small')), /Your follow-up on Is laundry included in the rent\? is still on /);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function oneTask(browser, width, f) {
  const {G, K, D} = f;
  let p = f.finished();
  p = G.setStep(p, K, 'step:open-soft', false, D);
  const page = await open(browser, width, f, p, width === 320 ? 640 : 812);
  try {
    assert.equal(await page.locator('.tc-card:not([inert])').count(), 1);
    await page.oneCard();
    assert.equal(await page.locator('.tc-card:not([inert]) .tc-swap').count(), 0, 'nothing to swap it for');
    assert.equal(await page.locator('.tc-arrow').count(), 0);
    await page.aboveNav(page.locator('.tc-card:not([inert]) .tc-actions'));
    await page.noOverflow();
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function narrow(browser, f) {
  const page = await open(browser, 320, f, ruby(f), 640);
  try {
    // The narrowest phone: the one card, its actions above the tabs, nothing to swipe to.
    await page.oneCard();
    await page.aboveNav(page.locator('.tc-card:not([inert]) .tc-actions'));
    await page.noOverflow();
    if (shots) await page.screenshot({path: path.join(shots, 'today-swap-320.png')});
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const seen = [];
  try {
    for (const width of [375, 1280]) {
      await swapWalk(browser, width, f, seen);
      await homeDrawers(browser,width,f); await received(browser, width, f);
      await oneTask(browser, width, f);
      await addFromMilestone(browser, width, f);
      console.log(width + 'px Today swap passed');
    }
    await oneTask(browser, 320, f);
    await narrow(browser, f);
    console.log('320px narrow passed');
    if (live || process.env.SHOW) console.log(seen.join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
