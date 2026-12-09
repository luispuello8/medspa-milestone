// Build 120: the founder's approved Today card swap (December 7), walked as the brief asks.
// Build 142: Today shows ONE card (the founder, December 7: "power of one, we are still showing 3 things here").
// Build 161 (Today | My Road, the founder's brief, December 8): Edit Today goes to My Road, where she lines up to
// three tasks for Today (Today's plan, kept on this device). The first is the card on Today ("Your pick"), the next
// wait their turn ("Next up"). Lining up only changes which tasks she sees first.
//  1. Ruby: Today is her landlord follow-up, due today. Edit Today opens My Road with Today's plan in view; she lines
//     up three Space & Room tasks, a fourth asks which one it replaces, the arrow moves one to Now, the cross takes one
//     off. Back on Today: Your pick, 1 of 2, Next up. Reload: the same. Money, readiness, the follow-up and the
//     delivery have not moved, and the delivery is still on its day.
//  2. Mark received is its own action on the delivery card; with nothing lined up and nothing due, Today offers three
//     ways to start, one per chapter, and Start puts one on Today.
//  3. When the task she lined up is done and nothing else is lined up, Ember's next task shows as a preview: Start this
//     task, or Skip to another.
//  4. A founder with one task left: one way to start, no Edit Today.
// At 375 x 812 (and 320 for the narrow check) and 1280. MM_TEST_STAGING=1 runs it on https://test.medspamilestone.com.
// SHOTS=<folder> saves before / My Road / after at 375.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {suite} = require('./lib/road.cjs');   // Build 165: Service Safety and Opening inventory are parts of My Suite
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
    assert.equal(await page.locator('.tc-dots, .tc-arrow, [data-slide-to]').count(), 0, 'no dots, no arrows');
    assert.ok(await page.locator('.tc-deck').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'nothing to swipe to');
  };
  page.picks = () => page.evaluate(() => (JSON.parse(MMCompanionHost.recall('today:cards') || '{}').picks) || []);
  // Edit Today (or Or pick on My Road) > a candle > + Today.
  page.road = async () => { await page.locator('.tc-card:not([inert]) [data-cx=todayEdit]').first().click(); await page.locator('.mr-tray').waitFor(); };
  page.candle = async id => {
    const pillar = page.locator('.hs-pillar[data-id=' + id + ']');
    if (!await pillar.count()) await page.locator('.hs-window [data-cx=homeWindow]:not([aria-pressed=true])').click();
    await page.locator('.hs-pillar[data-id=' + id + ']').click();
    await page.locator('.mr-chapter[data-chapter=' + id + ']').waitFor();
  };
  page.back = async () => { await page.locator('[data-cx=todayBack]').click(); await page.waitForTimeout(350); };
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

async function roadWalk(browser, width, f, seen) {
  const page = await open(browser, width, f, ruby(f));
  const say = (what) => { if (width === 375) seen.push(what); };
  try {
    const before = await page.g();
    // Before: one card, her landlord follow-up (due today). No dots, no arrows.
    await page.oneCard();
    let card = await page.text(page.card());
    assert.match(card, /^Follow up Edit Today/);
    assert.match(card, /Is laundry included in the rent\?/);
    assert.match(card, /Log reply/);
    await page.aboveNav(page.locator('.tc-card:not([inert]) .tc-actions'));
    await page.noOverflow();
    say('Before: ' + card);
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'today-swap-1-before-375.png')});

    // Edit Today: My Road, with Today's plan in view and three open slots.
    await page.road();
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'mr-tray-title'); // focus on Today's plan
    assert.equal(await page.locator('.mr-slot.is-empty').count(), 3);
    assert.equal(await page.locator('[data-cx=todayPeriod][data-id=journey]').getAttribute('aria-pressed'), 'true');
    // The Space & Room candle (Build 165): its name and steps left, what she decided there, then every open step,
    // each ready one with + Today. She lines up the first three.
    await page.candle('space');
    const chapter = page.locator('.mr-chapter');
    assert.match(await page.text(chapter), /^05 · Space & Room \d+ left/);
    assert.match(await page.text(chapter), /Decided:\s*A salon suite in a shared building/i);
    const all = await chapter.locator('.mr-add').evaluateAll(list => list.map(b => b.dataset.id));
    assert.ok(all.length >= 3, 'at least three tasks to add');
    const refs = all.slice(0, 3);
    for (const ref of refs) await chapter.locator('.mr-add[data-id="' + ref + '"]').click();
    assert.deepEqual(await page.picks(), refs, 'Today\'s plan, in the order she added them');
    assert.equal(await chapter.locator('.mr-chip.is-on').count(), 3);
    assert.match(await page.text(chapter.locator('.mr-chip.is-on').first()), /^Slot 1 ✓$/);
    say('My Road: ' + await page.text(page.locator('.mr-tray')));
    if (shots && width === 375) { await page.locator('.mr-tray').scrollIntoViewIfNeeded(); await page.screenshot({path: path.join(shots, 'today-swap-2-road-375.png')}); }
    // A fourth: Today is full, so she chooses which one it replaces. The cross keeps Today as it is.
    await page.candle('business');
    const fourth = await page.locator('.mr-chapter .mr-add').first().getAttribute('data-id');
    await page.locator('.mr-chapter .mr-add').first().click();
    const chooser = page.locator('.mr-replace');
    assert.match(await page.text(chooser), /Replace which\? #1 #2 #3/);
    assert.deepEqual(await page.picks(), refs, 'nothing changes until she chooses');
    await page.locator('[data-cx=roadReplaceCancel]').click();
    assert.equal(await page.locator('.mr-replace').count(), 0);
    await page.locator('.mr-chapter .mr-add').first().click();
    await page.locator('[data-cx=roadReplace][data-id="1"]').click();
    assert.deepEqual(await page.picks(), [refs[0], fourth, refs[2]], 'the fourth takes slot 2');
    // Reorder's Now moves slot 3 to the front; the cross on a slot takes it off.
    await page.locator('[data-cx=roadReorder]').click();
    await page.locator('.mr-reorder li').nth(2).locator('[data-cx=roadUp]').click();
    assert.deepEqual(await page.picks(), [refs[2], refs[0], fourth]);
    await page.locator('.mr-slot').nth(2).locator('[data-cx=roadRemove]').click();
    assert.deepEqual(await page.picks(), [refs[2], refs[0]]);
    await page.noOverflow();

    // Back on Today: her pick, 1 of 2, and what is next.
    await page.back();
    await page.oneCard();
    card = await page.text(page.card());
    assert.match(card, /^Your pick 1 of 2 Edit Today/);
    assert.equal(await page.card().getAttribute('data-ref'), refs[2]);
    assert.match(await page.text(page.locator('.tc-next')), /^Next up: .+ View queue$/);
    await page.aboveNav(page.locator('.tc-card:not([inert]) .tc-actions'));
    say('After: ' + card + ' · ' + await page.text(page.locator('.tc-next')));
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'today-swap-3-after-375.png')});
    // Lining up changed nothing in her plan.
    const after = await page.g();
    assert.equal(after.homeJourney.readiness, before.homeJourney.readiness, 'readiness');
    assert.equal(JSON.stringify(after.money.monthly), JSON.stringify(before.money.monthly), 'Money');
    assert.equal(after.shop.needs.find(n => n.id === 'skincare').buy.status, 'ordered', 'the order is still waiting');
    assert.deepEqual(after.roadmap.callbacks.map(r => [r.key, r.date]), before.roadmap.callbacks.map(r => [r.key, r.date]), 'the follow-up');
    assert.deepEqual(after.roadmap.items.map(i => [i.id, i.done, i.week || '']), before.roadmap.items.map(i => [i.id, i.done, i.week || '']), 'her steps');
    // View queue goes back to My Road.
    await page.locator('.tc-next [data-cx=todayEdit]').click();
    await page.locator('.mr-tray').waitFor();
    await page.locator('[data-cx=todayBack]').click();

    // Open task opens it; back on Today and reload.
    await page.locator('.tc-card:not([inert]) .tc-actions .fl-primary').click();
    const task = page.locator('.c-layer.is-open').last();
    await task.waitFor();
    say('Open task: ' + (await page.text(task)).slice(0, 120));
    await task.getByRole('button', {name: 'Close', exact: true}).first().click();
    await page.waitForTimeout(350);
    await page.reload();
    await page.locator('nav [data-v=today]').click();
    await page.oneCard();
    assert.deepEqual(await page.picks(), [refs[2], refs[0]], 'after reload, Today\'s plan is the same');
    assert.equal(await page.card().getAttribute('data-ref'), refs[2]);
    const g = await page.g();
    const delivery = g.calendar.events.find(e => e.kind === 'delivery' && e.ref === 'skincare');
    assert.ok(delivery && delivery.date === f.D, 'the delivery is still on its calendar date');
    // The day sheet lists the delivery and the follow-up on their day.
    await page.locator('.fu-week button.current').click();
    const day = await page.text(page.locator('.c-layer.is-open').last());
    assert.match(day, /Check Circadia delivery/, 'not on the Today card, still on its day (Build 121)');
    assert.match(day, /Follow up/);
    say('After reload: ' + await page.text(page.card()) + ' · calendar: Delivery: Circadia on ' + delivery.date);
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
    // Build 154: nothing locks. Her priced menu opens her safety checks at once; no "Seal My Menu" step.
    assert.equal((await page.g()).safety.binder.locked,false);
    const safety=()=>page.locator('#stage [data-suite-pane=safety]');
    await suite(page,'safety');
    assert.doesNotMatch(await safety().innerText(),/Seal My Menu|lock/i);
    await page.reload();await page.locator('nav [data-v=today]').click();await page.oneCard();
    await shot('today');await suite(page,'safety');
    assert(!/sharps|needle/i.test(await safety().innerText()));
    const focus=()=>safety().getByRole('region',{name:'Your next safety step'});
    const check=focus().getByRole('button',{name:'Mark checked today'});
    const first=await check.getAttribute('data-id');
    await check.click();
    assert((await page.g()).safety.binder.rules.find(r=>r.id===first).checked);
    assert.notEqual(await check.getAttribute('data-id'),first);
    await page.reload();await suite(page,'safety');
    assert.notEqual(await check.getAttribute('data-id'),first);
    await safety().locator('summary').filter({hasText:/today.s safety checks/i}).click();
    const savedCheck=safety().locator('[data-safety-section="checks"] [data-cx=todayRule][data-id="'+first+'"]');
    assert.equal(await savedCheck.getAttribute('aria-pressed'),'true');
    await page.locator('nav [data-v=today]').click();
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
    await suite(page,'inventory');const inv=page.locator('#stage [data-suite-inventory]');const delivery=inv.locator('[data-id="delivery:skincare"]');if(!await delivery.isVisible())await inv.locator('[data-list=products] summary').click();await delivery.click();await top().getByText('More details',{exact:true}).click();assert.equal(await top().locator('[name=qty]').inputValue(),'3');assert.equal(await top().locator('[name=expiry]').inputValue(),'2028-01');await close();
    await page.locator('nav [data-v=today]').click();
    await page.locator('.th-strip .th-profile summary').click();await page.locator('.th-strip [data-cx=decisionLog]').click();
    assert.match(await top().innerText(),/Maria confirmed the sink/);await shot('decision-log');await close();
    await page.locator('nav [data-v=myMenu]').click();
    await page.evaluate(()=>MMCompanionHost.change(p=>MMGuide.setOffering(p,MMGuideKnowledge,{name:'Dermaplaning',kind:'treatment',service:'skin',visit:'trt:dermaplaning',minutes:45,amount:95,status:'ready'},MMCompanionHost.today())));
    await page.waitForTimeout(350);
    await page.reload();await suite(page,'safety');
    await safety().locator('summary').filter({hasText:/today.s safety checks/i}).click();
    assert.match(await safety().innerText(),/sharps/i);assert(!/syringe/i.test(await safety().innerText()));
    assert.deepEqual(page.errors,[]);
  } finally {await page.close();}
}

// Her delivery is due today and she has nothing lined up.
function delivery(f) {
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  return G.setBuy(p, K, 'skincare', {status: 'ordered', product: 'MMV-036', orderedOn: '2026-11-30', eta: D}, D);
}

async function received(browser, width, f) {
  const page = await open(browser, width, f, delivery(f));
  try {
    // The delivery is the card: it is due today.
    await page.oneCard();
    const card = await page.text(page.card());
    assert.match(card, /^Expected today Edit Today/);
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
    // Nothing due and nothing lined up: three ways to start, one per chapter, each with Start.
    await page.oneCard();
    const start = page.locator('.tc-starters');
    assert.match(await page.text(start), /^Where would you like to start\? Pick one small win for today, or plan on My Road\./);
    const rows = start.locator('.tc-starter');
    assert.equal(await rows.count(), 3);
    const chapters = await rows.evaluateAll(list => list.map(b => b.querySelector('.tc-starter-icon').className.replace(/.*is-/, '')));
    assert.deepEqual(chapters, ['business', 'space', 'vendors']);
    assert.match(await page.text(start.locator('.tc-road-link')), /^Or pick on My Road/);
    await page.aboveNav(rows.last());
    assert.match(await page.text(page.locator('.tc-row.tc-suite')), /^My Suite .*\b[1-9]\d*\/\d+ items/, 'the received order counts on the My Suite card (Build 165)');
    // Start puts it on Today.
    const ref = await rows.first().getAttribute('data-id');
    await rows.first().click();
    await page.oneCard();
    assert.match(await page.text(page.card()), /^Your pick Edit Today/);
    assert.equal(await page.card().getAttribute('data-ref'), ref);
    assert.deepEqual(await page.picks(), [ref]);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// When the task she lined up is done and nothing else is lined up, Ember's next task is a preview.
async function preview(browser, width, f) {
  // Nothing due: her menu and one suite.
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  const page = await open(browser, width, f, p);
  try {
    await page.locator('.tc-starter').first().click();
    const [ref] = await page.picks(), id = ref.replace(/^task:/, '').replace(/@.*$/, '');
    // She finishes it (the same write the task sheet makes: a decision is answered, a step is ticked).
    await page.evaluate(id => MMCompanionHost.change(p => {
      const K = MMGuideKnowledge, on = MMCompanionHost.today(), d = K.decisions.find(x => x.id === id);
      return d ? MMGuide.choose(p, K, id, d.options[0].id, on) : MMGuide.setStep(p, K, id, true, on);
    }), id);
    assert.ok(await page.evaluate(id => MMConnected.G.milestoneItem(MMConnected.guide(), id).done, id), 'her pick is done');
    await page.locator('[data-cx=todayPeriod][data-id=journey]').click();
    await page.locator('[data-cx=todayPeriod][data-id=today]').click();
    await page.oneCard();
    const card = page.locator('.tc-card[data-state=preview]');
    assert.match(await page.text(card), /^Auto-suggested · Preview Pick on My Road/i);
    assert.equal(await card.locator('.fl-primary').count(), 1, 'one filled button');
    assert.match(await page.text(card.locator('.fl-primary')), /^Start this task$/);
    const first = await card.getAttribute('data-ref');
    assert.notEqual(first, ref);
    if (shots && width === 375) await page.screenshot({path: path.join(shots, 'today-swap-4-preview-375.png')});
    // Skip to another: Ember's next one. Start this task: it is her pick.
    await card.locator('[data-cx=todaySkip]').click();
    const second = await page.locator('.tc-card[data-state=preview]').getAttribute('data-ref');
    assert.notEqual(second, first);
    await page.locator('.tc-card[data-state=preview] [data-cx=todayStart]').click();
    assert.match(await page.text(page.card()), /^Your pick Edit Today/);
    assert.equal(await page.card().getAttribute('data-ref'), second);
    assert.deepEqual(await page.picks(), [second]);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function oneTask(browser, width, f) {
  const {G, K, D} = f;
  let p = f.finished();
  p = G.setStep(p, K, 'step:open-soft', false, D);
  const page = await open(browser, width, f, p, width === 320 ? 640 : 812);
  try {
    await page.oneCard();
    assert.equal(await page.locator('.tc-starter').count(), 1, 'one way to start');
    assert.equal(await page.locator('.tc-card:not([inert]) .tc-swap').count(), 0, 'nothing to swap it for');
    assert.equal(await page.locator('.tc-arrow').count(), 0);
    await page.aboveNav(page.locator('.tc-starter').first());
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
      await roadWalk(browser, width, f, seen);
      await homeDrawers(browser,width,f); await received(browser, width, f); await preview(browser, width, f);
      await oneTask(browser, width, f);
      console.log(width + 'px Today | My Road passed');
    }
    await oneTask(browser, 320, f);
    await narrow(browser, f);
    console.log('320px narrow passed');
    if (live || process.env.SHOW) console.log(seen.join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
