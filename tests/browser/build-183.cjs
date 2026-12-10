/* Build 183 (the founder, December 9): Ember's tour.
   "we need a strong ember guide walk through ... the moment I open the app what am I doing ... we start with my journey
   and the first task which is foundation ... things get dark and we focus on task explained simple ... then they finish
   foundation ... the card is moved over ... they select service and the task show and one is already recommended ...
   take them to the service tab ... they add their vision, candle lights up ... they go menu ... you teach them they can
   change their vision at any time ... we show them money ... how to see your profit ... my suite ... every decision and
   business plan is logged, they can download pdf ... once the onboarding is done they get a badge on their avatar and
   say pro ... I need button to restart everything from stage 0".
    1. A new founder, start to end: every card in order, each one around the control it is about (the ring holds it),
       Next on the cards she reads, the control itself on the rest. Taps outside the ring do nothing. Ember waits
       while a flow, a ceremony or a sheet is open, and while a candle plays its moment (with motion).
    2. The end: "You're a Pro", the PRO badge on her picture, still there after a reload; the tour does not come back.
    3. Skip: the tour stops, a toast says where to start it again, and the profile menu offers Ember's tour.
    4. Start over: the profile menu asks first; then her plan is back at Stage 0, the badge is gone and Ember greets
       her again.
    5. The example plan (Preview) has no tour and no Start over.
   375 x 812 (MM_WIDTH=320 runs it narrow), touch on. ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the
   test site; MM_MOTION=1 runs part 1 with motion. MM_SHOT_DIR=<dir> saves a picture of every card. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.MM_SHOT_DIR || '';
const W = Number(process.env.MM_WIDTH || 375);
const PLAN = 'mm-launch-preview-v2';
const ORDER = ['f1', 'f2', 'f3', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 'n1', 'n2', 'n3', 'o1', 'o2', 'o3', 'o5', 'o6', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'd1', 'd2', 'go-suite', 't1', 't2', 't3', 'end'];
const READ = new Set(['f2', 's1', 's2', 's6', 's7', 'o2', 'o3', 'o5', 'r2', 'r3', 'r5', 't1', 't3', 'n1', 'n2', 'n3', 'd1', 'd2']);

const newFounder = f => ({v: 1, phase: 'workspace', firstName: 'Ana', answers: {blocker: 'unsure', stage: 'planning', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], role: 'esthetician'}, work: {guide: f.G.begin({}, f.D)}});

async function open(browser, f, {plan = null, motion = false} = {}) {
  const page = await browser.newPage({viewport: {width: W, height: 812}, reducedMotion: motion ? 'no-preference' : 'reduce', hasTouch: true});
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
  if (plan) await page.addInitScript(([key, p]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(p)); }, [PLAN, plan]);
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion' + (plan ? '' : '?sample=1'));
  await page.locator('.th-home').waitFor();
  page.calm = ms => page.waitForTimeout(ms || 520);   // tap-guard.js: a second tap within 500 ms in the same spot is ignored
  page.tap = async sel => { await page.locator(sel).filter({visible: true}).first().tap(); await page.calm(); };
  page.card = async () => {
    await page.locator('.et.is-on').waitFor({timeout: live ? 20000 : 12000});
    await page.waitForTimeout(450);
    return page.evaluate(() => {
      const et = document.querySelector('.et'), ring = et.querySelector('.et-ring').getBoundingClientRect(), card = et.querySelector('.et-card').getBoundingClientRect();
      const go = et.querySelector('.et-go');
      return {id: et.dataset.etStep, title: et.querySelector('#et-title').textContent, text: et.querySelector('#et-text').textContent,
        go: go.hidden ? '' : go.textContent, ring: {top: ring.top, left: ring.left, bottom: ring.bottom, right: ring.right},
        card: {top: card.top, bottom: card.bottom, left: card.left, right: card.right}, vw: innerWidth, vh: innerHeight};
    });
  };
  return page;
}
// The control a card is about, for each card she acts on.
const CONTROL = {
  f1: '[data-cx=todayPeriod][data-id=journey]', f3: '#stage .hs-stairs [data-candle=foundation]', s3: '#stage [data-cx=homeChapter][data-id=services]',
  s4: '#stage .mmv-status-card:has([data-v-action=status]) [data-v-action=service]', s5: '#stage [data-v-action=facial-path]',
  s8: '#stage [data-v-action=facial-item][aria-pressed=false]', s9: '#stage .mmv-vision-pill.is-ready', s10: '#stage [data-v-action=finish-service-vision]:visible',
  o1: '#stage [data-cx=menuNumbers]', o6: '#stage [data-cx=review]', r1: '#stage [data-cx=launchSteps]', r4: '#stage .mr-task:has(.mr-next) [data-cx=roadAdd]', r6: '[data-cx=todayPeriod][data-id=today]:visible',
  'go-suite': 'nav [data-v=suite]', t2: '.th-profile:not([open]) > summary'
};

async function foundation(page) {
  const next = async () => { await page.locator('.f00-flow [data-f00-next]').click(); await page.calm(450); };
  await page.locator('.f00-flow [data-f00-scene=practice]').waitFor();
  assert.equal(await page.locator('.et.is-on').count(), 0, 'Ember waits while the Foundation flow is open');
  await page.locator('[name=f00-practice]').fill('Glow Studio'); await next();
  await page.locator('[data-f00-states]').click(); await page.calm(450); await page.locator('[data-f00-pick="Florida"]').click(); await page.calm(450); await next();
  await page.locator('[data-f00-space=suite]').click(); await page.calm(450); await next();
  await page.locator('[data-f00-strategy=lean]').click(); await page.calm(450); await next();
  await page.locator('[data-f00-amount="10000"]').click(); await page.locator('[data-f00-priority=startup]').click(); await page.calm(450); await next();
  await page.locator('[data-f00-date=d90]').click(); await page.calm(450); await next();
  await page.locator('[data-f00-complete]').click(); await page.calm(900);
  assert.equal(await page.locator('.et.is-on').count(), 0, 'Ember waits during the ceremony');
  await page.locator('[data-f00-road]').click();
}
async function menu(page) {
  const drawer = page.locator('.md-form'); await drawer.waitFor();
  assert.equal(await page.locator('.et.is-on').count(), 0, 'Ember waits while the menu sheet is open');
  const tip = drawer.getByRole('button', {name: /Dismiss tip/}); if (await tip.count()) await tip.click();
  await drawer.locator('[data-visit="trt:signature"]').click();
  await drawer.locator('[name=name]').fill('Signature Facial'); await drawer.locator('[name=amount]').fill('95'); await drawer.locator('[name=minutes]').fill('60');
  await drawer.locator('button[type=submit]').click(); await page.calm(900);
}

async function whole(browser, f, motion) {
  const page = await open(browser, f, {plan: newFounder(f), motion});
  const seen = [];
  for (let i = 0; i < 40; i++) {
    const c = await page.card();
    seen.push(c.id);
    if (shots && !motion) await page.screenshot({path: path.join(shots, String(seen.length).padStart(2, '0') + '-' + c.id + '-' + W + '.png')});
    // The card is on her screen, beside the ring, never over it unless the control is taller than the room left.
    assert.ok(c.card.left >= 0 && c.card.right <= c.vw + .5 && c.card.top >= 0 && c.card.bottom <= c.vh + .5, c.id + ': the card fits the screen');
    assert.ok(c.title && c.text, c.id + ': a title and a line');
    assert.ok(!/\bmust\b|\brequired\b|—/i.test(c.title + ' ' + c.text), c.id + ': no must, required or em dash');
    if (c.id === 't3') assert.equal(await page.locator('.th-profile[open] [data-cx=tourReplay]').count(), 1, 'Ember’s tour is always in the picture menu, even mid-tour');
    if (c.id === 'end') break;
    assert.equal(!!c.go, READ.has(c.id), c.id + (READ.has(c.id) ? ': a card she reads has Next' : ': a card she acts on has no button of its own'));
    if (READ.has(c.id)) {
      assert.equal(c.go, 'Next');
      // With motion, Candle 00 has had its moment on My Road (glow, check, fold) before Ember speaks.
      if (c.id === 's1') assert.equal(await page.locator('.hs-stairs .is-finishing').count(), 0, 'Ember waits for the candle’s moment');
      // A tap outside the ring waits: nothing under it moves, and the card nods.
      if (c.id === 'f2') {
        await page.mouse.click(c.vw / 2, c.vh - 30);   // the tab bar, under the dark
        await page.calm();
        assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'), 'today', 'a tap outside the ring does nothing');
        assert.equal(await page.locator('.et').getAttribute('data-et-step'), 'f2');
      }
      await page.locator('.et-go').click(); await page.calm(650);
      if (c.id === 's7') await page.tap('#stage [data-v-action=facial-brand]');   // Ember waits while she picks a brand
      continue;
    }
    const sel = CONTROL[c.id];
    assert.ok(sel, 'a control for ' + c.id);
    // The ring holds the control, both read in the same moment (the page may still be settling from its own scroll).
    // The ring keeps 4 px from the screen's edges, so a tab on the bottom bar may reach past it.
    let held = false;
    for (let i = 0; i < 16 && !held; i++) {
      held = await page.evaluate(sel => {
        const el = [...document.querySelectorAll(sel.replace(':visible', ''))].find(x => x.getBoundingClientRect().width > 0);
        const b = el.getBoundingClientRect(), r = document.querySelector('.et-ring').getBoundingClientRect();
        const top = Math.max(4, b.top), bottom = Math.min(innerHeight - 4, b.bottom), left = Math.max(4, b.left), right = Math.min(innerWidth - 4, b.right);
        return top >= r.top - 1 && bottom <= r.bottom + 1 && left >= r.left - 1 && right <= r.right + 1;
      }, sel);
      if (!held) await page.waitForTimeout(250);
    }
    assert.ok(held, c.id + ': the ring holds the control');
    if (c.id === 't2') { await page.locator(sel).filter({visible: true}).first().click(); await page.calm(); } else await page.tap(sel);
    if (c.id === 'f3') await foundation(page);
    if (c.id === 's10') {
      await page.locator('[data-mmc-ceremony]').waitFor();
      assert.equal(await page.locator('.et.is-on').count(), 0, 'Ember waits during the vision ceremony');
      await page.getByRole('button', {name: 'Price my first treatment →'}).click(); await page.calm(800);
      await menu(page);
    }
  }
  assert.deepEqual(seen, ORDER, 'every card, in order');
  const end = await page.evaluate(() => document.querySelector('#et-title').textContent);
  assert.equal(end, 'You’re a Pro, Ana!');
  assert.equal(await page.locator('.th-profile .th-pro').filter({visible: true}).count(), 1, 'the PRO badge pops onto her picture with the last card');
  await page.locator('.et-go').click(); await page.calm(800);
  assert.equal(await page.locator('.et.is-on').count(), 0);
  await page.reload(); await page.locator('.th-home').waitFor(); await page.waitForTimeout(1500);
  assert.equal(await page.locator('.th-profile .th-pro').filter({visible: true}).count(), 1, 'the badge stays');
  assert.match(await page.locator('.th-profile > summary').filter({visible: true}).first().getAttribute('aria-label'), /Pro/);
  assert.equal(await page.locator('.et.is-on').count(), 0, 'the tour does not come back');
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function skipAndStartOver(browser, f) {
  const page = await open(browser, f, {plan: newFounder(f)});
  let c = await page.card();
  assert.equal(c.id, 'f1');
  assert.equal(c.title, 'Hi, Ana. I’m Ember.');
  await page.locator('.et-skip').click(); await page.calm();
  assert.equal(await page.locator('.et.is-on').count(), 0, 'Skip stops the tour');
  assert.match(await page.locator('.c-toast').last().innerText(), /tap your picture, then Ember’s tour/);
  await page.reload(); await page.locator('.th-home').waitFor(); await page.waitForTimeout(1500);
  assert.equal(await page.locator('.et.is-on').count(), 0, 'and it stays off');
  const menuOpen = async () => { await page.locator('.th-profile > summary').filter({visible: true}).first().click(); await page.calm(); };
  await menuOpen();
  assert.equal(await page.locator('.th-profile[open] [data-cx=tourReplay]').count(), 1, 'Ember’s tour is in the profile menu');
  await page.locator('.th-profile[open] [data-cx=tourReplay]').click(); await page.calm();
  c = await page.card();
  assert.equal(c.id, 'f1', 'it starts again');

  // Put her plan a little forward (Foundation lit) to see Start over take it back.
  await page.locator('.et-skip').click(); await page.calm();
  await page.locator('[data-cx=foundation00]').first().click();
  await foundation(page);
  await page.calm(900);
  assert.equal(await page.evaluate(() => MMConnected.foundation00.isLit()), true);
  await menuOpen();
  await page.locator('.th-profile[open] [data-cx=startOver]').click(); await page.calm();
  const sheet = page.locator('.mmv-confirm');
  assert.match(await sheet.innerText(), /Start over from the beginning\?[\s\S]*Your name and your first answers stay/);
  await sheet.getByRole('button', {name: 'Keep my plan'}).click(); await page.calm();
  assert.equal(await page.evaluate(() => MMConnected.foundation00.isLit()), true, 'Keep my plan keeps it');
  await menuOpen();
  await page.locator('.th-profile[open] [data-cx=startOver]').click(); await page.calm();
  await page.locator('.mmv-confirm').getByRole('button', {name: 'Start over'}).click(); await page.calm(900);
  const after = await page.evaluate(() => ({lit: MMConnected.foundation00.isLit(), name: MMCompanionHost.firstName(), role: MMCompanionHost.answers().role, saved: !!MMConnected.guide().vision.saved, journey: MMConnected.guide().homeJourney.lit, tour: MMCompanionHost.recall('tour')}));
  assert.deepEqual(after, {lit: false, name: 'Ana', role: 'esthetician', saved: false, journey: 0, tour: ''}, 'back at Stage 0: her name and answers stay');
  c = await page.card();
  assert.equal(c.id, 'f1', 'Ember greets her again');
  await page.reload(); await page.locator('.th-home').waitFor();
  assert.equal(await page.evaluate(() => MMConnected.foundation00.isLit()), false, 'and it is saved');
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function example(browser, f) {
  const page = await open(browser, f);
  await page.waitForTimeout(1500);
  assert.equal(await page.locator('.et.is-on').count(), 0, 'no tour on the example plan');
  await page.locator('.th-profile > summary').filter({visible: true}).first().click(); await page.calm();
  assert.equal(await page.locator('.th-profile[open] [data-cx=startOver], .th-profile[open] [data-cx=tourReplay]').count(), 0, 'nothing to start over in the example');
  assert.deepEqual(page.errors, []);
  await page.close();
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    if (shots) fs.mkdirSync(shots, {recursive: true});
    await whole(browser, f, process.env.MM_MOTION === '1');
    await skipAndStartOver(browser, f);
    await example(browser, f);
    console.log('build-183: Ember’s tour ok (' + engine + ', ' + W + ')');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
