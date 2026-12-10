// Build 175 (Lu, December 9): Candle 00, My Foundation. Contract: docs/contracts/candle-00.md.
//  1. A new founder's plan: Today's one card is Candle 00 and My Road's dial has the 00 line, unlit. She answers the
//     eight questions; Continue skips the one the assessment already answered (her role); her state comes from a
//     one-tap list (no native dropdown anywhere in the flow); the summary has Ember's line and every answer, each one
//     editable. Every write lands in her plan through the engine: her name, her practice's name, her state, her space,
//     how she starts, what she can put into opening, what matters most and her date.
//  2. Complete: the ceremony plays once, then My Road with Candle 00 set. Today's card is gone and Start your Vision
//     is next. After a reload nothing replays, and the summary's button only says Done.
//  3. The Still deciding paths (practice name, space, strategy, budget, date) complete Candle 00 too: they are kept on
//     this device only, and nothing is counted as $0. At 320 px nothing runs off the side.
//  4. With motion on, the lit candle travels from the ceremony to the 00 line on My Road, by their places on screen.
//  5. The example founder (Emma) reads as set: her Today is unchanged and the 00 line opens My Profile.
//  6. Walk through onboarding (Lu, December 9): from My Profile, a set foundation shows Ember's loading screen, all eight
//     questions in order (answered ones too), then the summary, and the ceremony plays again on purpose. Her answers do
//     not change. Ember's loading screen also comes first the first time she opens Candle 00 on a device (part 1); a tap
//     skips it (part 3), and it does not come back (part 3, resume).
// ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site. MM_SHOT_DIR=<dir> saves screenshots.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.MM_SHOT_DIR || '';
const PLAN = 'mm-launch-preview-v2', UI = 'mm-companion-ui-v1';

/* A plan as the assessment leaves it: her answers and an empty start. */
function planFor(f, answers) {
  return {v: 1, phase: 'workspace', answers: {blocker: 'unsure', stage: 'planning', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], ...answers}, work: {guide: f.G.begin({}, f.D)}};
}
async function open(browser, f, {width = 390, height = 844, plan = null, sample = false, motion = false} = {}) {
  const page = await browser.newPage({viewport: {width, height}, reducedMotion: motion ? 'no-preference' : 'reduce', hasTouch: true});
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
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion' + (sample ? '?sample=1' : ''));
  await page.locator('.th-home').waitFor();
  page.calm = () => page.waitForTimeout(450);
  page.layer = () => page.locator('.c-layer.is-open').last();
  page.scene = () => page.locator('.f00-flow [data-f00-scene]').last().getAttribute('data-f00-scene');
  page.next = async () => { await page.locator('.f00-flow [data-f00-next]').click(); await page.calm(); };
  page.saved = () => page.evaluate(([key, ui]) => ({plan: JSON.parse(localStorage.getItem(key) || 'null'), kept: (JSON.parse(localStorage.getItem(ui) || '{}').kept || {})}), [PLAN, UI]);
  page.guide = () => page.evaluate(() => { const g = MMCompanionHost.guide(); return {profile: g.profile, practiceName: g.practiceName, capital: g.money.capital, openingDate: g.openingDate, answers: g.foundation.answers}; });
  page.noSelect = async where => assert.equal(await page.locator('.c-layer.is-open select').count(), 0, where + ': no native dropdown');
  page.fits = async where => {
    const w = await page.evaluate(() => { const el = document.querySelector('.c-layer.is-open .c-page'); return {page: el ? el.scrollWidth - el.clientWidth : 0, doc: document.documentElement.scrollWidth - innerWidth}; });
    assert.ok(w.page <= 1 && w.doc <= 1, where + ': nothing runs off the side at ' + width + ' px ' + JSON.stringify(w));
  };
  page.shot = async name => { if (!shots) return; await page.waitForTimeout(350); await page.screenshot({path: path.join(shots, name + '.png')}); };
  page.road = async () => { await page.locator('[data-cx=todayPeriod][data-id=journey]').click(); await page.calm(); };
  page.today = async () => { await page.locator('[data-cx=todayPeriod][data-id=today]').click(); await page.calm(); };
  return page;
}

// 1 and 2. A new founder answers all eight, completes, and nothing replays.
async function walk(browser, f) {
  const page = await open(browser, f, {plan: planFor(f, {role: 'esthetician'})});
  try {
    // Today: the Candle 00 card, before Start your Vision. Her role came from the assessment: 1 of 8.
    const card = page.locator('.f00-card');
    assert.equal(await card.count(), 1, 'Today shows Candle 00');
    assert.equal(await page.locator('.le-next').count(), 0, 'Candle 00 comes before Start your Vision');
    assert.match(await card.innerText(), /1 of 8[\s\S]*Continue my foundation[\s\S]*Next: your name/i);
    await page.shot('c00-today-card');
    await page.road();
    // Build 181: Candle 00 is the first candle on the card and Up next; how far she is stays in its spoken label.
    const badge = page.locator('#stage .f00-badge');
    assert.match(await badge.getAttribute('aria-label'), /^Candle 00, My Foundation, 1 of 8 answered$/);
    assert.equal(await badge.evaluate(b => b.classList.contains('is-lit')), false, 'unlit on My Road');
    assert.match(await page.locator('.hs-title').innerText(), /^Up next\s*00\s*My Foundation$/i);
    assert.deepEqual(await page.locator('.hs-stairs [data-candle]').evaluateAll(els => els.map(e => e.dataset.candle)), ['foundation', 'services'], 'Candle 00, leading to Services (Build 181: two at a time)');
    await page.today();
    // One count for Today, the dial and My Profile.
    assert.deepEqual(await page.evaluate(() => MMConnected.foundation00Progress()), {done: false, answered: 1, total: 8});

    // Ember's loading screen first (Lu, December 9): Ember holds a tablet with her plan, then the first question on its own.
    await card.locator('[data-cx=foundation00]').click();
    await page.locator('.f00-flow .f00-intro').waitFor();
    assert.equal(await page.locator('.f00-intro img[src*="/images/ember/"]').count(), 1, 'Ember is on the loading screen');
    assert.match(await page.locator('.f00-intro h2').innerText(), /Ember is getting your plan ready/);
    await page.shot('c00-intro');
    await page.locator('.f00-flow [data-f00-scene=name]').waitFor({timeout: 4000}); await page.calm();
    assert.equal(await page.scene(), 'name', 'the first open question: her name');
    const go = page.locator('.f00-flow [data-f00-next]');
    assert.equal(await go.isDisabled(), true, 'no name, no Continue');
    await page.locator('[name=f00-name]').fill('Maya');
    assert.equal(await go.isDisabled(), false);
    await page.next();
    assert.equal(await page.scene(), 'practice');
    assert.match(await page.locator('.f00-body h2').innerText(), /What is your practice called, Maya\?/);
    await page.locator('[name=f00-practice]').fill('Glow Studio');
    await page.next();
    assert.equal(await page.scene(), 'location', 'Continue skips her role: the assessment already answered it');
    assert.equal(await page.locator('.f00-chip.is-done').count(), 3, 'name, practice and role show as answered');
    // Her state from a one-tap list: 50 states and Washington, DC.
    await page.locator('[data-f00-states]').click(); await page.calm();
    const sheet = page.locator('.f00-states-sheet');
    assert.equal(await sheet.locator('[data-f00-pick]').count(), 51);
    await page.noSelect('the state list');
    await sheet.locator('[name=f00-find]').fill('rhode');
    assert.equal(await sheet.locator('li:not([hidden]) [data-f00-pick]').count(), 1, 'typing finds her state');
    await sheet.locator('[data-f00-pick="Rhode Island"]').click(); await page.calm();
    assert.match(await page.locator('[data-f00-states]').innerText(), /Rhode Island/);
    await page.next();
    assert.equal(await page.scene(), 'model');
    await page.noSelect('her space');
    await page.locator('[data-f00-space=suite]').click(); await page.calm();
    assert.equal(await page.locator('[data-f00-space=suite]').getAttribute('aria-pressed'), 'true', 'one tap chooses');
    await page.next();
    assert.equal(await page.scene(), 'strategy');
    assert.deepEqual(await page.locator('.f00-pic strong').allInnerTexts(), ['Start lean', 'Build strategically', 'Build elevated'], 'her choices in the engine’s words');
    assert.equal(await page.locator('.f00-pic img[src^="http"]').count(), 0, 'our own pictures, nothing hotlinked');
    await page.locator('[data-f00-strategy=lean]').click(); await page.calm();
    await page.shot('c00-scene-06-strategy');
    await page.next();
    assert.equal(await page.scene(), 'budget');
    assert.match(await page.locator('.f00-lead').innerText(), /After the cash you keep aside/);
    await page.locator('[data-f00-amount="10000"]').click(); await page.calm();
    assert.equal(await go.isDisabled(), true, 'what matters most is still open');
    await page.locator('[data-f00-priority=startup]').click(); await page.calm();
    await page.shot('c00-scene-07-budget');
    await page.next();
    assert.equal(await page.scene(), 'date');
    const in90 = f.G.addDays(f.D, 90);
    assert.match(await page.locator('[data-f00-date=d90]').innerText(), new RegExp(new Date(in90 + 'T12:00:00').toLocaleDateString('en-US', {month: 'short', day: 'numeric'})), 'each choice shows the date it sets');
    await page.locator('[data-f00-date=d90]').click(); await page.calm();
    await page.next();

    // The summary: Ember's line from the engine, every answer, each one editable.
    assert.equal(await page.scene(), 'reveal');
    assert.match(await page.locator('.f00-body h2').innerText(), /Here is the practice you are building, Maya\./);
    assert.match(await page.locator('.f00-ember.is-card').innerText(), /protect your investment[\s\S]*\$10,000 you can put into opening/i);
    assert.equal(await page.locator('[data-f00-edit]').count(), 8);
    await page.locator('[data-f00-edit="2"]').click(); await page.calm();
    assert.equal(await page.scene(), 'role');
    await page.locator('[data-f00-role=rn]').click(); await page.calm();
    assert.equal(await go.innerText(), 'Back to my summary');
    await page.next();
    const rows = await page.locator('.f00-summary').innerText();
    for (const words of ['Maya', 'Glow Studio', 'Registered nurse', 'Rhode Island', 'A salon suite in a shared building', 'Start lean', '$10,000 · Keeping startup costs low'])
      assert.ok(rows.includes(words), 'the summary shows ' + words);
    await page.shot('c00-reveal');

    // Every write is in her plan, through the engine.
    const {plan} = await page.saved(), g = await page.guide();
    assert.equal(plan.firstName, 'Maya', 'her name, at the top of her plan like the assessment keeps it');
    assert.deepEqual(plan.work.guide.ext.foundation.answers, {region: 'Rhode Island', strategy: 'lean', priority: 'startup'});
    assert.equal(plan.work.guide.capital, 10000);
    assert.equal(plan.work.guide.decisions['dec:space-type'].option, 'suite');
    assert.equal(plan.work.guide.openingDate, in90);
    assert.equal(plan.work.guide.blanks.practice_name, 'Glow Studio');
    assert.equal(g.profile.role, 'rn');
    assert.equal(plan.answers.role, 'esthetician', 'her assessment answers are never rewritten');

    // 2. Complete: the ceremony, once.
    assert.equal(await page.locator('[data-f00-complete]').innerText(), 'Complete my foundation');
    await page.locator('[data-f00-complete]').click(); await page.calm();
    const ceremony = page.locator('.f00-flow .mmc-ceremony');
    assert.equal(await ceremony.count(), 1, 'Candle 00 lights');
    assert.match(await ceremony.innerText(), /Your foundation is set\.[\s\S]*Glow Studio[\s\S]*Now, let’s build your vision\./);
    await page.shot('c00-ceremony');
    await page.locator('[data-f00-road]').click(); await page.waitForTimeout(900);
    assert.equal(await page.locator('.c-layer.is-open').count(), 0);
    assert.equal(await page.locator('[data-cx=todayPeriod][aria-pressed=true]').getAttribute('data-id'), 'journey', 'she lands on My Road');
    assert.equal(await badge.evaluate(b => b.classList.contains('is-lit')), true, 'Candle 00 is set on My Road');
    // Build 180: a set candle leaves the grid for Completed (with reduced motion, straight there).
    assert.equal(await page.locator('.hs-stairs [data-candle=foundation]').count(), 0, 'no longer on the grid');
    assert.match(await page.locator('.hs-done summary').innerText(), /Completed\s*1$/);
    await page.shot('c00-road-badge');
    await page.today();
    assert.equal(await page.locator('.f00-card').count(), 0, 'the card is gone');
    assert.match(await page.locator('.le-next').innerText(), /Start your Vision/, 'Services is next');
    assert.match(await page.locator('.th-strip h1').innerText(), /Maya/, 'Today greets her by name');
    const kept = JSON.parse((await page.saved()).kept['foundation:00']);
    assert.equal(kept.litOn, f.D, 'the day it lit, on this device');

    await page.reload(); await page.locator('.th-home').waitFor(); await page.calm();
    assert.equal(await page.locator('.f00-card').count(), 0, 'after a reload: no card');
    assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'after a reload: no ceremony');
    await page.evaluate(() => MMConnected.actions.foundation00('reveal')); await page.calm();
    assert.equal(await page.locator('[data-f00-complete]').innerText(), 'Done', 'editing later never replays the ceremony');
    await page.locator('[data-f00-complete]').click(); await page.calm();
    assert.equal(await page.locator('.mmc-ceremony').count(), 0);
    assert.equal(await page.locator('.c-layer.is-open').count(), 0);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 3. Still deciding, at 320 px.
async function deciding(browser, f) {
  const page = await open(browser, f, {width: 320, height: 640, plan: {...planFor(f, {role: 'other', region: 'Texas'}), firstName: 'Ana'}});
  try {
    await page.fits('Today');
    assert.match(await page.locator('.f00-card').innerText(), /3 of 8[\s\S]*Next: practice name/i);
    await page.locator('.f00-card [data-cx=foundation00]').click(); await page.calm();
    assert.equal(await page.scene(), 'intro', 'the first time on this device, Ember’s loading screen');
    await page.locator('.f00-intro').click(); await page.calm();
    assert.equal(await page.scene(), 'practice', 'a tap skips it; name, role and state are carried forward');
    await page.fits('practice name');
    const go = page.locator('.f00-flow [data-f00-next]');
    assert.equal(await go.isDisabled(), true);
    await page.locator('[data-f00-practice]').click(); await page.calm();
    assert.equal(await go.isDisabled(), false, 'Still deciding is an answer');
    await page.next();
    assert.equal(await page.scene(), 'model'); await page.fits('her space');
    await page.locator('[data-f00-space=exploring]').click(); await page.calm(); await page.next();
    assert.equal(await page.scene(), 'strategy');
    // Save & exit keeps what she answered; 'resume' (My Profile's way back in) opens the first question still open.
    await page.locator('[data-f00-exit]').click(); await page.calm();
    assert.equal(await page.locator('.f00-flow').count(), 0);
    assert.deepEqual(await page.evaluate(() => MMConnected.foundation00Progress(MMConnected.guide())), {done: false, answered: 5, total: 8});
    assert.match(await page.locator('.f00-card').innerText(), /5 of 8[\s\S]*Next: how you start/i, 'the card counts the same way');
    await page.evaluate(() => MMConnected.actions.foundation00('resume')); await page.calm();
    assert.equal(await page.scene(), 'strategy'); await page.fits('how she starts');
    await page.locator('[data-f00-strategy=undecided]').click(); await page.calm(); await page.next();
    assert.equal(await page.scene(), 'budget'); await page.fits('her budget');
    await page.locator('[data-f00-amount=unsure]').click(); await page.calm();
    assert.match(await page.locator('.f00-note').innerText(), /Nothing is counted as \$0/);
    await page.locator('[data-f00-priority=undecided]').click(); await page.calm(); await page.next();
    assert.equal(await page.scene(), 'date'); await page.fits('her date');
    await page.locator('[data-f00-date=pick]').click(); await page.calm(); await page.fits('pick a date');
    await page.locator('[data-f00-date=exploring]').click(); await page.calm(); await page.next();
    assert.equal(await page.scene(), 'reveal'); await page.fits('the summary');
    const rows = await page.locator('.f00-summary').innerText();
    for (const words of ['Ana', 'Still deciding', 'Other background', 'Texas', 'Still exploring', 'Help me decide', 'Not sure yet · Help me decide'])
      assert.ok(rows.includes(words), 'the summary shows ' + words);
    assert.match(await page.locator('.f00-ember.is-card').innerText(), /keep every option open/i, 'Ember’s line for Help me decide');
    // A custom amount, from the summary: typed, then saved before the next tap.
    await page.locator('[data-f00-edit="6"]').click(); await page.calm();
    await page.locator('[data-f00-amount=custom]').click(); await page.calm();
    await page.locator('[name=f00-capital]').fill('12,500');
    await page.locator('[data-f00-priority=monthly]').click(); await page.calm();
    assert.equal((await page.guide()).capital, 12500, 'her own amount, saved as she typed it');
    await page.locator('[data-f00-amount=unsure]').click(); await page.calm();
    await page.next();
    await page.locator('[data-f00-complete]').click(); await page.calm();
    assert.match(await page.locator('.f00-flow .mmc-ceremony').innerText(), /Ana’s practice/, 'no practice name yet: her name');
    await page.fits('the ceremony');
    const {plan, kept} = await page.saved();
    assert.equal(plan.work.guide.capital, null, 'not sure stays unknown, never $0');
    assert.deepEqual(plan.work.guide.ext.foundation.answers, {strategy: 'undecided', priority: 'monthly'});
    assert.ok(!plan.work.guide.decisions || !plan.work.guide.decisions['dec:space-type'], 'still exploring chooses no space');
    assert.ok(!plan.work.guide.blanks || !plan.work.guide.blanks.practice_name);
    assert.equal(plan.work.guide.openingDate || '', '', 'planning without a date');
    const record = JSON.parse(kept['foundation:00']);
    assert.deepEqual(record.passed, [2, 5, 7, 8], 'what she is still deciding stays on this device');
    assert.equal(record.litOn, f.D);
    await page.locator('[data-f00-road]').click(); await page.waitForTimeout(900);
    await page.fits('My Road');
    assert.equal(await page.locator('#stage .f00-badge.is-lit').count(), 1);
    assert.equal((await page.evaluate(() => MMConnected.foundation00Progress())).done, true);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 4. The lit candle travels into My Road.
async function flight(browser, f) {
  const page = await open(browser, f, {motion: true, plan: {...planFor(f, {role: 'np', region: 'Ohio', target: f.G.addDays(f.D, 120)}), firstName: 'Lia'}});
  try {
    await page.evaluate(() => MMConnected.actions.foundation00()); await page.calm();
    await page.locator('.f00-intro').click(); await page.calm();
    await page.locator('[data-f00-practice]').click(); await page.calm(); await page.next();
    await page.locator('[data-f00-space=lease]').click(); await page.calm(); await page.next();
    await page.locator('[data-f00-strategy=elevated]').click(); await page.calm(); await page.next();
    await page.locator('[data-f00-amount="50000"]').click(); await page.locator('[data-f00-priority=tech]').click(); await page.calm(); await page.next();
    assert.equal(await page.scene(), 'reveal');
    await page.locator('[data-f00-complete]').click(); await page.waitForTimeout(800);
    const from = await page.locator('.mmc-flame path').first().boundingBox();
    await page.locator('[data-f00-road]').click();
    const flyer = page.locator('.f00-flyer');
    await flyer.waitFor({state: 'attached', timeout: 3000});
    const start = await flyer.boundingBox();
    assert.ok(Math.abs(start.x + start.width / 2 - (from.x + from.width / 2)) < 40 && Math.abs(start.y + start.height / 2 - (from.y + from.height / 2)) < 40, 'it starts at the ceremony’s flame');
    await page.locator('#stage .f00-badge.is-landed').waitFor({timeout: 4000});
    assert.equal(await flyer.count(), 0, 'and lands on Candle 00');
    // Build 180: then its moment on the card (a check), and it folds into Completed.
    assert.equal(await page.locator('.hs-stairs .f00-badge.is-finishing .hs-check').count(), 1, 'a check on Candle 00');
    await page.locator('.hs-stairs [data-candle=foundation]').waitFor({state: 'detached', timeout: 4000});
    assert.match(await page.locator('.hs-done summary').innerText(), /Completed\s*1$/);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 5. Emma, the example founder.
async function sample(browser, f) {
  const page = await open(browser, f, {sample: true});
  try {
    assert.equal(await page.locator('.f00-card').count(), 0, 'the example founder’s Today is unchanged');
    await page.road();
    // Build 180: set, it is a chip under Completed.
    await page.locator('.hs-done > summary').click();
    const badge = page.locator('#stage .hs-done-chip.f00-badge.is-lit');
    assert.equal(await badge.count(), 1);
    await badge.click(); await page.calm();
    assert.ok(await page.locator('.c-layer.is-open [data-foundation-field]').count() > 0, 'set: the 00 line opens My Profile');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 6. Walk through onboarding, from My Profile.
async function walkthrough(browser, f) {
  const page = await open(browser, f, {plan: {...planFor(f, {role: 'np', region: 'Ohio', target: f.G.addDays(f.D, 120)}), firstName: 'Lia'}});
  try {
    const before = await page.evaluate(() => {
      const h = MMCompanionHost, G = h.G, K = h.knowledge, d = h.today();
      h.change(p => G.setBlank(p, K, 'practice_name', 'Glow Studio'), true);
      h.change(p => G.choose(p, K, 'dec:space-type', 'suite', d), true);
      h.change(p => G.setFoundation(p, K, 'strategy', 'lean'), true);
      h.change(p => G.setCapital(p, 10000), true);
      h.change(p => G.setFoundation(p, K, 'priority', 'startup'), true);
      h.keep('foundation:00', {litOn: d});
      return JSON.stringify(h.guide().foundation.answers);
    });
    await page.locator('.th-profile:visible summary').first().click();
    await page.locator('.th-profile[open] [data-cx=foundation]').click(); await page.calm();
    const walkLine = page.layer().locator('.cx-c00-walk');
    assert.match(await walkLine.innerText(), /Walk through onboarding/);
    await walkLine.click(); await page.calm();
    assert.equal(await page.scene(), 'intro', 'a walk-through starts with Ember’s loading screen');
    await page.locator('.f00-intro').click(); await page.calm();
    const seen = [await page.scene()];
    for (let i = 0; i < 8; i++) { await page.next(); seen.push(await page.scene()); }
    assert.deepEqual(seen, ['name', 'practice', 'role', 'location', 'model', 'strategy', 'budget', 'date', 'reveal'], 'every question in order, answered ones too');
    const done = page.locator('.f00-flow [data-f00-complete]');
    assert.equal((await done.innerText()).trim(), 'Complete my foundation', 'a walk-through ends with the candle, even when set');
    await done.click(); await page.calm();
    assert.equal(await page.locator('.f00-flow .mmc-ceremony-page').count(), 1, 'the ceremony plays again on purpose');
    await page.locator('[data-f00-road]').click(); await page.calm();
    await page.locator('#stage .f00-badge.is-lit').waitFor({state: 'attached'});
    assert.equal(await page.evaluate(() => JSON.stringify(MMCompanionHost.guide().foundation.answers)), before, 'her answers did not change');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  const only = process.env.ONLY;   // walk, deciding, flight or sample: run one part
  const part = name => !only || only === name;
  try {
    if (part('walk')) { await walk(browser, f); console.log(engine + ' 390px: eight questions, carried forward, one-tap state list, summary, writes in her plan, ceremony once'); }
    if (part('deciding')) { await deciding(browser, f); console.log(engine + ' 320px: Still deciding paths complete, kept on this device, nothing runs off the side'); }
    if (part('flight')) { await flight(browser, f); console.log(engine + ' 390px: the lit candle travels from the ceremony to My Road'); }
    if (part('sample')) { await sample(browser, f); console.log(engine + ' 390px: the example founder reads as set'); }
    if (part('walkthrough')) { await walkthrough(browser, f); console.log(engine + ' 390px: Walk through onboarding shows all eight in order, then the candle again'); }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
