/* Build 181 (the founder, December 9): the candle card on My Road.
    1. "remove so much small text ... just give the cards clean": no facts line, no launch date, no 01-04 | 04-07 switch,
       no "out of 8". Then "having 8 candles can be overwhelming, let's just do 1 candle leading to another, two candles
       at a time, they can select tasks between": "Up next" and the candle she is on, then the next one, big, joined by a
       line. A tap on either shows its steps below.
    2. "foundation should be the first card": a new founder's card starts with 00 My Foundation, and no other candle
       looks chosen until she taps one.
    3. "once they complete it has a nice check mark animation ... and goes into a nice little collapse completed, so the
       more you finish the more the candle goes away. I shouldn't have to see a candle that is done": a lit candle is
       not on the grid; Completed is one folded row that counts them and opens to a chip per candle (kept open or
       closed on this device). A candle that lit since she last looked plays its moment once (glow, a check, it folds
       away, Completed counts it), never behind a sheet, and not at all with reduced motion.
    4. "behind should be a bit behind, nice warm colors, on Today not on the card".
   375 x 812 (MM_WIDTH=320 runs it narrow), touch on. ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the
   test site. MM_SHOT_DIR=<dir> saves the pictures. */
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

// A plan as the assessment leaves it: Candle 00 not lit yet.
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
  await page.addInitScript(() => { const k = 'mm-companion-ui-v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({kept: {tour: 'off|'}})); });   // Build 183: Ember's tour has its own walk (build-183)
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion' + (plan ? '' : '?sample=1'));
  await page.locator('.th-home').waitFor();
  page.tap = async loc => { await loc.tap(); await page.waitForTimeout(520); };
  page.road = () => page.tap(page.locator('[data-cx=todayPeriod][data-id=journey]'));
  page.today = () => page.tap(page.locator('[data-cx=todayPeriod][data-id=today]'));
  page.card = () => page.evaluate(() => {
    const dial = document.querySelector('#stage .hs-dial');
    const tiles = [...dial.querySelectorAll('.hs-stairs [data-candle]')];
    return {
      title: dial.querySelector('.hs-title')?.innerText.replace(/\s+/g, ' ').trim(),
      tiles: tiles.map(t => t.dataset.candle),
      finishing: tiles.filter(t => t.classList.contains('is-finishing')).map(t => t.dataset.candle),
      pressed: tiles.filter(t => t.getAttribute('aria-pressed') === 'true').map(t => t.dataset.candle),
      done: dial.querySelector('.hs-done summary')?.innerText.replace(/\s+/g, ' ').trim() || '',
      doneOpen: !!dial.querySelector('.hs-done[open]'),
      chips: [...dial.querySelectorAll('.hs-done-chip')].map(c => c.innerText.trim()),
      old: dial.querySelectorAll('.hs-facts, .hs-window, .hs-launch, .hs-pace, .hs-count, .hs-dial-top, .th-behind').length,
      text: dial.innerText,
      cut: [...dial.querySelectorAll('.hs-pillar strong, .hs-title')].filter(x => x.scrollWidth > x.clientWidth + .5).map(x => x.textContent),
      rows: [...new Set(tiles.map(t => Math.round(t.getBoundingClientRect().top)))].length,
      links: dial.querySelectorAll('.hs-stairs > .hs-link').length,
      wide: document.documentElement.scrollWidth - innerWidth
    };
  });
  page.lit = () => page.evaluate(() => String(MMCompanionHost.recall('home:lit') || ''));
  // As if this candle lit after she last looked at the card.
  page.forget = id => page.evaluate(id => { const h = MMCompanionHost, kept = String(h.recall('home:lit') || '').split(',').filter(x => x && x !== id); h.keep('home:lit', ',' + kept.join(',')); }, id);
  page.shot = async name => { if (shots) { await page.waitForTimeout(250); await page.screenshot({path: path.join(shots, name + '-' + W + '.png')}); } };
  return page;
}

// 1 and 2. A new founder: 00 My Foundation is up next and leads to Services; nothing done, nothing chosen, no small text.
async function newCard(browser, f) {
  const page = await open(browser, f, {plan: newFounder(f)});
  await page.road();
  const c = await page.card();
  assert.match(c.title, /^Up next 00 ?My Foundation$/i, 'Up next is Candle 00');
  assert.deepEqual(c.tiles, ['foundation', 'services'], 'two candles: Foundation, then Services');
  assert.equal(c.rows, 1, 'side by side');
  assert.equal(c.links, 1, 'joined by a line');
  assert.deepEqual(c.pressed, [], 'no other candle looks chosen while Foundation is up next');
  assert.equal(c.done, '', 'nothing completed yet');
  assert.equal(c.old, 0, 'no facts line, launch date, plan/launch switch, count or Behind on the card');
  assert.doesNotMatch(c.text, /\d\/7|\/100|Launch|of 8|01.04|04.07|Behind/i, 'no small text on the card');
  assert.deepEqual(c.cut, [], 'every name fits');
  assert.ok(c.wide <= 1, 'nothing runs off the side');
  assert.match(await page.locator('.hs-stairs [data-candle=foundation]').getAttribute('aria-label'), /^Candle 00, My Foundation, [1-7] of 8 answered/, 'how far she is stays in the spoken label');
  await page.shot('181-new');
  // A tap on the next candle shows its steps below.
  await page.tap(page.locator('.hs-stairs [data-candle=services]'));
  assert.deepEqual((await page.card()).pressed, ['services']);
  assert.equal(await page.locator('.mr-chapter').getAttribute('data-chapter'), 'services');
  assert.deepEqual(page.errors, []);
  await page.close();
}

// 3. Emma (Candle 00 lit): it is not on the grid; Completed counts it and opens to its chip, and stays as she left it.
async function sampleCard(browser, f) {
  const page = await open(browser, f);
  await page.road();
  let c = await page.card();
  const lit = await page.evaluate(() => MMCompanionHost.guide().homeJourney.chapters.filter(x => x.state === 'lit').map(x => x.id));
  assert.ok(!c.tiles.includes('foundation'), 'a lit candle is not on the grid');
  for (const id of lit) assert.ok(!c.tiles.includes(id), id + ' is lit, so it is in Completed');
  assert.equal(c.tiles.length, Math.min(2, 7 - lit.length), 'two candles at a time');
  assert.match(c.title, /^Up next \d\d ?\S/i);
  const lead = await page.locator('.hs-stairs [data-candle]').first().evaluate(el => el.querySelector('strong').textContent);
  assert.ok(c.title.endsWith(lead) || c.title.includes(lead), 'the first candle is the one Up next names');
  assert.equal(c.done, 'Completed ' + (1 + lit.length));
  assert.equal(c.doneOpen, false, 'Completed starts folded');
  assert.equal(c.links, 1);
  assert.equal(c.old, 0);
  assert.deepEqual(c.cut, []);
  await page.shot('181-sample');
  await page.tap(page.locator('.hs-done summary'));
  c = await page.card();
  assert.equal(c.doneOpen, true);
  assert.equal(c.chips[0], 'Foundation');
  assert.ok(await page.locator('.hs-done-chip.f00-badge.is-lit').isVisible(), 'the Foundation chip opens My Profile, as the 00 line did');
  await page.shot('181-completed-open');
  await page.today(); await page.road();
  assert.equal((await page.card()).doneOpen, true, 'Completed stays open on this device');
  await page.tap(page.locator('.hs-done summary'));
  assert.equal((await page.card()).doneOpen, false);
  assert.deepEqual(page.errors, []);
  await page.close();
}

// 3. The moment: once, after a sheet closes, and never with reduced motion.
async function moment(browser, f) {
  const page = await open(browser, f, {motion: true});
  await page.road();
  assert.match(await page.lit(), /(^|,)foundation(,|$)/, 'the card remembers Candle 00 as seen');
  // A sheet covers the card: nothing plays and nothing is counted.
  await page.forget('foundation');
  await page.evaluate(() => { document.documentElement.classList.add('has-layer'); MMCompanionHost.refresh(); });
  assert.deepEqual((await page.card()).finishing, [], 'nothing plays behind a sheet');
  assert.doesNotMatch(await page.lit(), /foundation/, 'and it is still to play');
  await page.evaluate(() => { document.documentElement.classList.remove('has-layer'); MMCompanionHost.refresh(); });
  let c = await page.card();
  assert.deepEqual(c.finishing, ['foundation'], 'Candle 00 plays its moment');
  assert.deepEqual(c.tiles, ['foundation', 'services'], 'in front while it plays, the next candle beside it');
  assert.equal(c.done, '', 'Completed counts it once it folds');
  assert.equal(await page.locator('.hs-pillar.is-finishing .hs-check').count(), 1, 'with its check');
  assert.match(await page.locator('.hs-pillar.is-finishing').getAttribute('aria-label'), /just lit/);
  await page.waitForTimeout(1500); await page.shot('181-moment');
  // A redraw in the middle keeps the moment where it was.
  await page.evaluate(() => MMCompanionHost.refresh());
  const delay = await page.locator('.hs-pillar.is-finishing').evaluate(el => parseInt(getComputedStyle(el).getPropertyValue('--at'), 10));
  assert.ok(delay <= -1400, 'a redraw carries the moment on (' + delay + ' ms)');
  await page.locator('.hs-pillar.is-finishing').waitFor({state: 'detached', timeout: 3000});
  c = await page.card();
  assert.deepEqual(c.tiles, ['services', 'menu'], 'it folds away; Services moves to the front and Menu comes in');
  assert.equal(c.done.replace(/\d+$/, ''), 'Completed ', 'and Completed counts it');
  assert.equal(await page.locator('.hs-done.is-bump').count(), 1);
  await page.shot('181-moment-after');
  await page.reload(); await page.locator('.th-home').waitFor(); await page.road();
  assert.deepEqual((await page.card()).finishing, [], 'it plays once');
  assert.deepEqual(page.errors, []);
  await page.close();
  // Reduced motion: straight to Completed.
  const calm = await open(browser, f);
  await calm.road();
  await calm.forget('foundation');
  await calm.evaluate(() => MMCompanionHost.refresh());
  c = await calm.card();
  assert.deepEqual(c.finishing, [], 'no moment with reduced motion');
  assert.ok(!c.tiles.includes('foundation'));
  assert.deepEqual(calm.errors, []);
  await calm.close();
}

// 4. A bit behind: on Today, in warm colours, not on the card.
async function behind(browser, f) {
  const page = await open(browser, f);
  await page.evaluate(() => { const h = MMCompanionHost; h.change(p => h.G.setBlank(p, h.knowledge, 'opening_date', '2026-12-20', h.today())); h.refresh(); });
  assert.equal(await page.evaluate(() => MMCompanionHost.guide().pace?.status), 'behind', 'a close date reads behind');
  const pill = page.locator('#stage .th-behind');
  assert.equal((await pill.innerText()).replace(/\s+/g, ' '), 'A bit behind ›');
  assert.match(await pill.getAttribute('aria-label'), /^A bit behind your launch date/);
  const look = await pill.evaluate(el => { const s = getComputedStyle(el); return s.backgroundImage + ' ' + s.color; });
  assert.match(look, /gradient/, 'a warm pill');
  const box = await pill.boundingBox();
  assert.ok(box.height >= 24 && box.x + box.width <= W, 'it fits on the line');
  await page.shot('181-behind-today');
  await page.road();
  assert.equal((await page.card()).old, 0, 'not on the card');
  assert.equal(await page.locator('#stage .th-behind').count(), 0, 'not on My Road');
  assert.deepEqual(page.errors, []);
  await page.close();
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    await newCard(browser, f);
    await sampleCard(browser, f);
    await moment(browser, f);
    await behind(browser, f);
    console.log(engine + ' ' + W + 'px: the candle card is Up next and two candles joined by a line; Foundation first; lit candles fold into Completed after their moment; A bit behind on Today only');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
