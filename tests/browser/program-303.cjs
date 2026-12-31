// Build 303: the 90-day program inside the companion (test site only). Real engine, real library, the customer's screens.
// Build 304: her program is kept in her plan by the engine's program part. These walks read it there, check what may
// leave her device, and that the notes Build 303 kept on the device move into her plan once.
// Build 305: Lessons 03 and 06 can be played. Walk D plays them; the kind of space she picks is her plan's own decision.
// Build 306: Lessons 07 and 08 can be played. Walk E plays them; the prices she saw near her stay on her device.
// Build 307: Lessons 09 and 10 can be played. Walk F plays them; the look she picks is her plan's own decision, and her
// vision board is a picture made on her device.
// Build 308: Lessons 11 and 12 can be played. Walk G plays them; her working name is her plan's own practice name, and
// her web address is saved by the app's own web address sheet.
// Build 309: Lessons 13 and 14 can be played. Walk H plays them; where her email lives is her plan's own decision with
// her plan's own prices, and her first design is a picture made on her device from the colors already in her plan.
// Build 313: Lesson 15 can be played. Walk I plays it; her profile is put together from what she already made, and
// the app opens no account, looks nothing up and posts nothing.
// Build 314: Lesson 16 can be played. Walk J plays it; her 20 ideas are written from what she already said, and a
// founder who skipped ahead gets plain starters, never made-up ones.
// Build 315: her small-win idea never repeats her name idea or her look idea.
// Build 317: Lesson 18 can be played. Walk L plays it; the app frames her first carousel, her points are her own
// typed words and stay on her device, and nothing is written or posted for her.
// Build 316: Lesson 17 can be played. Walk K plays it; she trains her eye on four pairs of drawings, her three clips
// go with the ideas she tapped in Lesson 16, and nothing new is saved.
// Thirty-four walks, so they can run side by side: MM_PART=AH (Lesson 47), MM_PART=AG (Lesson 46), MM_PART=AF (Lesson 45), MM_PART=AE (Lesson 44), MM_PART=AD (Lesson 43), MM_PART=AC (Lesson 42), MM_PART=AB (Lesson 41), MM_PART=AA (Lesson 40), MM_PART=Z (Lesson 39), MM_PART=Y (Lesson 38), MM_PART=X (Lesson 37), MM_PART=W (Lesson 36), MM_PART=V (Lesson 35), MM_PART=U (Lesson 34), MM_PART=T (Lesson 33), MM_PART=S (Lesson 31), MM_PART=R (Lesson 25), MM_PART=Q (Lesson 24), MM_PART=P (Lesson 22), MM_PART=O (Lesson 21), MM_PART=N (Lesson 20), MM_PART=M (Lesson 19), MM_PART=L (Lesson 18), MM_PART=K (Lesson 17), MM_PART=J (Lesson 16), MM_PART=I (Lesson 15), MM_PART=H (Lessons 13 and 14), MM_PART=G (Lessons 11 and 12), MM_PART=F (Lessons 09 and 10), MM_PART=E (Lessons 07 and 08), MM_PART=D (Lessons 03 and 06), MM_PART=A (welcome, Lesson 01 and 02, My Path, My Business, the app without
// the program), MM_PART=B (Lessons 04, 05, 23 and 32, with what Lesson 23 writes to her plan) and MM_PART=C (her own saved
// plan, the /ready shortcut, and the live addresses where the program never runs). Without MM_PART all twelve run.
// MM_WIDTH (375 by default), MM_SHOT_DIR for pictures, PLAYWRIGHT_MODULE, PW_CHANNEL.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const width = Number(process.env.MM_WIDTH) || 375, shots = process.env.MM_SHOT_DIR, folder = path.resolve(__dirname, '../../public');
const part = process.env.MM_PART || '', origin = 'https://companion.test', D = '2026-12-03';   // a Thursday
const PLAN = 'mm-companion-sample-v2', NOTES = 'mm-program-sample-v1', OWN = 'mm-launch-preview-v2', LIVE = 'https://app.medspamilestone.com';

async function open(browser) {
  const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', acceptDownloads: true}), errors = [], seen = [];
  page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(9000);
  await page.clock.setFixedTime(new Date(D + 'T17:00:00Z'));
  await page.route('**/*', r => {
    const url = new URL(r.request().url()); if (url.origin !== origin && url.origin !== LIVE) return r.abort();
    if (url.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(folder, url.pathname === '/companion' ? 'companion.html' : url.pathname === '/ready' ? 'ready.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  const stage = page.locator('#stage .bp-page');
  const now = () => page.locator('.bp-flow:not(.is-closing) .c-flow-body > .c-page').last();
  // Every screen: it fits the phone, and its words are kept for the copy checks at the end.
  const look = async name => {
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    assert(fits, name + ' fits ' + width + ' px without sideways scrolling');
    seen.push(await page.evaluate(() => document.body.innerText));
    if (shots) await page.screenshot({path: path.join(shots, part + '-' + String(seen.length).padStart(2, '0') + '-' + name + '.png')});
  };
  const title = async (re, name) => { await now().locator('h1').filter({hasText: re}).waitFor(); await look(name); };
  let last = '';
  const tap = async text => { last = text; await now().locator('button, a').filter({hasText: text}).first().click(); };
  const closed = async () => {
    const gone = page.locator('.bp-flow').waitFor({state: 'detached'}).then(() => 'gone');
    const candle = page.locator('.bp-flow .bp-won').waitFor().then(() => 'candle', () => 'gone');
    if (await Promise.race([gone, candle]) !== 'candle') return gone;
    await page.locator('.bp-flow .bp-foot button').filter({hasText: 'Pause here'}).click(); await gone;
    if (last !== 'See My Path') { await page.locator('.c-nav button:visible').filter({hasText: 'Today'}).click(); await page.locator('[data-bp-view=ready]').waitFor(); }
  };
  const dock = async name => { await page.locator('.c-nav button:visible').filter({hasText: name}).click(); };
  return {page, errors, seen, stage, now, look, title, tap, closed, dock};
}
// Build 347: My Path folds the 12 modules. Open the list, then the module that holds this lesson.
const LESSONS = require('../../public/companion/program-data.js'), MOD = {};
LESSONS.MODULES.forEach(m => m.lessons.forEach(n => { if (LESSONS.PLAY[n]) MOD[LESSONS.PLAY[n]] = m.n; }));
const playable = async stage => {
  const all = stage.locator('[data-bp=mods]'); let n = 0;
  if (await all.getAttribute('aria-expanded') !== 'true') { await all.click(); await stage.locator('[data-bp=mods][aria-expanded=true]').waitFor(); }
  for (let m = 1; m <= 13; m++) {
    const top = stage.locator('[data-bp=mod][data-id="' + m + '"]');
    if (await top.getAttribute('aria-expanded') !== 'true') { await top.click(); await stage.locator('[data-bp=mod][data-id="' + m + '"][aria-expanded=true]').waitFor(); }
    n += await stage.locator('.bp-mods > button[data-bp=lesson]').count();
  }
  return n;
};
const pathRows = async stage => {
  const all = stage.locator('[data-bp=mods]'), out = [];
  if (await all.getAttribute('aria-expanded') !== 'true') { await all.click(); await stage.locator('[data-bp=mods][aria-expanded=true]').waitFor(); }
  for (let n = 1; n <= 13; n++) {
    const top = stage.locator('[data-bp=mod][data-id="' + n + '"]');
    if (await top.getAttribute('aria-expanded') !== 'true') { await top.click(); await stage.locator('[data-bp=mod][data-id="' + n + '"][aria-expanded=true]').waitFor(); }
    out.push(...(await stage.locator('.bp-mods > button').allInnerTexts()).filter(t => /^\d\d · /.test(t)));
  }
  return out.sort().join('\n');
};
const reach = async (stage, id) => {
  const row = stage.locator('[data-bp=lesson][data-id=' + id + ']'), all = stage.locator('[data-bp=mods]');
  await row.or(all).first().waitFor();
  if (await row.count() || !await all.count()) return;   // in sight already, or not on My Path
  if (await all.getAttribute('aria-expanded') !== 'true') { await all.click(); await stage.locator('[data-bp=mods][aria-expanded=true]').waitFor(); }
  if (await row.count()) return;
  await stage.locator('[data-bp=mod][data-id="' + MOD[id] + '"]').click(); await row.waitFor();
};
const plan = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)).guide, PLAN);
// What would leave her device: the engine's own shareable copy of her plan.
const online = page => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide), PLAN);
const beside = page => page.evaluate(() => Object.keys(localStorage).filter(k => /^mm-program-(sample-)?v1$/.test(k)));

/* The welcome, her starting point, Lesson 01 and 02, My Path, My Business, and the app with the program off. */
async function walkA(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  assert.equal(await page.locator('.c-nav button:visible').count(), 3, 'the dock has three places');
  assert.deepEqual(await page.locator('.c-nav button:visible span').allTextContents(), ['Today', 'My Path', 'My Business']);
  assert.match(await stage.innerText(), /Before you’re ready\.[\s\S]*12 modules\. 47 small lessons[\s\S]*8 quick taps/, 'the welcome counts only the questions her plan cannot answer');
  await look('welcome');

  // Lesson 01: eight questions (her role and her opening date are already in her plan), one tap each.
  await stage.getByRole('button', {name: 'Start', exact: true}).click();
  const asked = [];
  for (let i = 0; i < 8; i++) {
    await now().locator('.bp-opt').first().waitFor();
    const q = await now().locator('h1').innerText(); asked.push(q);
    if (i === 0) await look('question');
    await now().locator('.bp-opt').filter({hasText: q.startsWith('How does recording') ? 'I’d rather not' : /./}).first().click();
    if (i < 7) await now().locator('h1').filter({hasNotText: q}).waitFor();
  }
  assert(!asked.includes('What are you right now?') && !asked.includes('When would you like to open?'), 'she is never asked what her plan already holds');
  await title(/how we’ll do your 90 days/, 'plan');
  const planText = await now().innerText();
  assert.match(planText, /Your voice first/, 'the plan follows her camera answer');
  assert.match(planText, /Already in your plan: Nurse practitioner, an opening date/);
  assert.match(planText, /Day 30, Day 60 and Day 90/);

  // Her first confidence challenge, in the founder's words. She said no camera, so it starts on her voice.
  await tap('Do my first challenge'); await title(/^A little message to your future self\.$/, 'challenge-01');   // Build 366: with Luis
  await tap('Let’s try it together'); await title(/^Voice or camera\?$/, 'challenge-01-way'); assert.match(await now().innerText(), /Your voice is plenty/);
  await tap('Just my voice'); await title(/^Just one sentence\.$/, 'challenge-01-line'); assert.match(await now().locator('.bp-note-say').innerText(), /^Hi, I’m Emma, and /);
  await tap('Next line'); await title(/^And one more\.$/, 'challenge-01-line-2'); await tap('I’m ready to record'); await title(/^Now say it for real\.$/, 'challenge-01-record');
  assert.match(await now().innerText(), /voice recorder[\s\S]*This app doesn’t record or keep it/);
  await tap('I recorded it'); await title(/^You did it\.$/, 'finish-01');
  await tap('Back to my plan'); await closed();
  assert.match(await stage.innerText(), /Day 1 · Module 1 of 12 · Discover yourself[\s\S]*Good [a-z]+, Emma[\s\S]*Lesson 02 of 47[\s\S]*Your challenge: explain why you want your own business/);
  await look('today');

  // It stays on after a reload, with no ?program in the address, and her place is kept.
  await page.goto(origin + '/companion?sample=1'); await stage.waitFor();
  assert.match(await stage.innerText(), /Lesson 02 of 47/);

  // Lesson 02: three taps and one detail become her why, which she can change.
  await stage.getByRole('button', {name: 'Start', exact: true}).click();
  await title(/Before the name and the logo/, 'hook-02');
  assert.match(await now().innerText(), /Lesson 02 · Your dream, motivations and lifestyle/);
  await tap('Let’s go'); await title(/What pulled you into this/, 'why-1'); await tap('I want something of my own');
  await title(/Who do you picture/, 'why-2'); await tap('Busy moms');
  await title(/Add one thing only you could say/, 'why-3'); await now().locator('#bp-det').fill('I wrote the name on a napkin at work');
  await tap('Put it into words'); await title(/^We wrote your why\.$/, 'post-02');
  assert.equal(await now().locator('.bp-slide').count(), 5);
  const slides = await now().locator('.bp-tx').allInnerTexts();
  assert.deepEqual(slides.slice(0, 4), ['I’m building something of my own.', 'I wrote the name on a napkin at work.', 'I’m building a place for busy moms.', 'I have my license. Now I’m building the rest.']);
  await tap('Bold'); await now().locator('.bp-tx').first().filter({hasText: 'I stopped waiting to feel ready.'}).waitFor();
  await tap('Warm'); await now().locator('.bp-tx').first().filter({hasText: 'I’m building something of my own.'}).waitFor();
  await now().locator('.bp-tx').first().fill('My own words now.');
  await tap('Caption'); assert.match(await now().locator('#bp-cap').inputValue(), /busy moms/);
  await tap('I like it'); await title(/^Explain why you want your own business$/, 'challenge-02');
  await tap('I’ll do it later'); await title(/^Don’t post this one yet\.$/, 'when-02');
  assert.match(await now().innerText(), /Lesson 09[\s\S]*founder story[\s\S]*Lesson 18[\s\S]*Lesson 45/);
  await tap('Save to My Content'); await title(/^You know your why\.$/, 'finish-02');
  assert.match(await now().innerText(), /Your challenge waits for you/);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  const biz = await stage.innerText();
  assert.match(biz, /My Content[\s\S]*Voice · Lesson 01[\s\S]*My own words now\.[\s\S]*My why[\s\S]*Saved for Lesson 18/);
  assert.match(biz, /Services[\s\S]*My Menu[\s\S]*Money[\s\S]*My Suite[\s\S]*My week and My Road/);
  await look('business');
  // Her post opens again from My Content, with her own words.
  await stage.locator('[data-bp=open-post]').click(); await title(/^We wrote your why\.$/, 'reopen-post');
  assert.equal(await now().locator('.bp-tx').first().innerText(), 'My own words now.');
  await tap('Done'); await closed();

  // My Path keeps the curriculum: the 47 lessons in 12 modules and a review, the challenge under each, checkpoints and check-ins.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'why');
  const rows = await stage.locator('.bp-mods').innerText();
  assert.match(rows, /01 · Welcome, onboarding and personal assessment\s+Challenge: record a private introduction\s+Done/);
  assert.match(rows, /02 · Your dream, motivations and lifestyle\s+Challenge: explain why you want your own business\s+Challenge waiting/);
  assert.match(rows, /03 · Strengths, weaknesses and limiting beliefs\s+Challenge: identify something you’re afraid to do\s+Open ›/);
  assert.match(rows, /04 · Time management and organization[\s\S]*Open ›/);
  await look('path');
  let modules = 0;
  for (let n = 1; n <= 13; n++) {
    const top = stage.locator('[data-bp=mod][data-id="' + n + '"]');
    if (await top.getAttribute('aria-expanded') !== 'true') { await top.click(); await stage.locator('[data-bp=mod][data-id="' + n + '"][aria-expanded=true]').waitFor(); }
    modules += await stage.locator('.bp-mods > button[data-bp=lesson], .bp-mods > button:disabled').count();
    if (n === 2) assert.match(await stage.locator('.bp-mods').innerText(), /06 · Exploring different business models\s+Challenge: explain your ideal working environment\s+Open ›[\s\S]*Coaching checkpoint[\s\S]*Tools you’ll meet: Google Drive/);
  }
  assert.equal(modules, 47, 'all 47 lessons are on My Path');
  assert.match(await pathRows(stage), /47 · Graduation and personal reflection\s+Challenge: compare your first video with today’s/);
  assert.match(await stage.innerText(), /Day 30 check-in[\s\S]*Day 60 check-in[\s\S]*Day 90 check-in[\s\S]*1 of 47 challenges done[\s\S]*How your confidence grows/);
  // A coaching checkpoint says what it is and sends nothing.
  await stage.locator('[data-bp=coach]').click(); await page.locator('.bp-sheet').waitFor();
  assert.match(await page.locator('.bp-sheet').innerText(), /Your coaching checkpoint[\s\S]*Nothing in this app is sent to Luis/); await look('checkpoint');
  await page.keyboard.press('Escape'); await page.locator('.bp-sheet').waitFor({state: 'detached'});
  // A check-in asks her starting questions again and keeps the day.
  await stage.locator('[data-bp=checkin][data-id="30"]').click();
  for (let i = 0; i < 8; i++) { const q = await now().locator('h1').innerText(); await now().locator('.bp-opt').nth(1).click(); if (i < 7) await now().locator('h1').filter({hasNotText: q}).waitFor(); }
  await title(/^Your plan is up to date\.$/, 'checkin'); await tap('Done'); await closed();
  assert.match(await stage.locator('[data-bp=checkin][data-id="30"]').innerText(), /Done on Dec 3/);
  // Build 304: all of it is in her plan. A tap is kept as its position; what she typed is kept as her words.
  const whole = await plan(page), kept = whole.ext.program;
  assert.equal(whole.v, 20, 'a plan with her program is level 20');
  assert.equal(kept.startedOn, D); assert.deepEqual(kept.done, ['intro', 'why']);
  assert.deepEqual(kept.chal, {intro: {state: 'done', mode: 'voice', on: D}, why: {state: 'later'}});
  assert.equal(kept.picks.pull, 3); assert.equal(kept.picks.who, 1); assert.equal(kept.picks['q.cam'], 1, 'her Day 30 answer is her answer now');
  assert.deepEqual(kept.checkins.map(c => [c.day, c.on, Object.keys(c.picks).length]), [[30, D, 8]]);
  assert.equal(kept.words.det, 'I wrote the name on a napkin at work'); assert.equal(kept.posts.why.lines[0], 'My own words now.'); assert.equal(kept.posts.why.lines.length, 5);
  assert.deepEqual(await beside(page), [], 'nothing of her program is kept beside her plan');
  // Her online copy: taps, days and marks. Nothing she typed.
  const out = (await online(page)).ext.program;
  assert.deepEqual(out.posts, {why: {tone: 0, aud: 0}}); assert(!('words' in out) && !('vals' in out));
  assert(!/napkin|My own words/.test(JSON.stringify(out)), 'her words stay on her device');
  assert.deepEqual(out.done, ['intro', 'why']); assert.equal(out.picks.pull, 3);
  // After a reload it all comes back from her plan: her place, her post with her own words, her challenge.
  await page.goto(origin + '/companion?sample=1'); await stage.waitFor();
  assert.match(await stage.innerText(), /Lesson 03 of 47/);
  await dock('My Business'); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Voice · Lesson 01[\s\S]*My own words now\.[\s\S]*My why/);
  await stage.locator('[data-bp=open-post]').click(); await title(/^We wrote your why\.$/, 'reopen-after-reload');
  assert.deepEqual((await now().locator('.bp-tx').allInnerTexts()).slice(0, 3), ['My own words now.', 'I wrote the name on a napkin at work.', 'I’m building a place for busy moms.']);
  await tap('Done'); await closed();

  // Behind My Business the app's own screens are untouched, and My Business stays lit.
  await dock('My Business'); await stage.locator('[data-act=tab][data-v=money]').click(); await page.locator('html[data-tab=money]').waitFor();
  assert.equal(await page.locator('.c-nav [aria-current]').innerText(), 'My Business');
  await dock('Today'); await stage.waitFor();

  // With the program off, the app is the app: five tabs and the Today screen as before.
  await page.goto(origin + '/companion?sample=1&program=0'); await page.locator('.th-home').waitFor();
  assert.equal(await page.locator('.c-nav button:visible').count(), 5);
  assert.equal(await page.evaluate(() => window.MMProgram.active()), false);
  assert.equal(await page.locator('.bp-page').count(), 0);

  assert.deepEqual(errors, [], 'no script errors');
  assert(!seen.join('\n').includes('\u2014'), 'no em dashes in the words she reads');
  await page.close();
}

/* Lessons 04, 05, 23 and 32: a calendar file, an email, her facial from the real library, and a voiceover. */
async function walkB(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser';
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(([key, day]) => localStorage.setItem(key, JSON.stringify({v: 1, startedOn: day, done: ['intro', 'why'], A: {cam: 'Fine', time: 'About 30 minutes a week', learn: 'Show me an example', fear: 'Money'}})), [NOTES, D]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Lesson 03 of 47/, 'a phone from Build 303 gets the new Lesson 03 next');
  // Those were Build 303's notes on the device. They are in her plan now, and the device copy is gone.
  await page.waitForFunction(key => !localStorage.getItem(key), NOTES);
  const moved = (await plan(page)).ext.program;
  assert.deepEqual(moved.done, ['intro', 'why']); assert.equal(moved.startedOn, D); assert.deepEqual(moved.picks, {'q.cam': 0, 'q.time': 1, 'q.learn': 0, 'q.fear': 3});
  // This walk is about Lessons 04, 05, 23 and 32. Lessons 03 and 06 (walk D), 07 and 08 (walk E), 09 and 10 (walk F), 11 and 12 (walk G), 13 and 14 (walk H), 15 (walk I), 16 (walk J), 17 (walk K), 18 (walk L), 19 (walk M), 20 (walk N), 21 (walk O), 22 (walk P), 24 (walk Q), 25 (walk R), 31 (walk S), 33 (walk T), 34 (walk U), 35 (walk V), 36 (walk W), 37 (walk X), 38 (walk Y), 39 (walk Z), 40 (walk AA), 41 (walk AB), 42 (walk AC), 43 (walk AD), 44 (walk AE), 45 (walk AF), 46 (walk AG) and 47 (walk AH) have their own, so they are marked done here.
  await page.evaluate(() => { const h = window.MMCompanionHost, p = h.guide().program; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: p.startedOn, picks: p.picks, done: p.done.concat(['self', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'reps', 'gear', 'reg', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site', 'reply', 'local', 'visit', 'soon', 'binder', 'grad'])}), true); });
  await page.reload(); await stage.waitFor(); assert.match(await stage.innerText(), /Lesson 04 of 47/);

  // Lesson 04: a day, a time and a real calendar file that repeats every week.
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/A small time you keep/, 'hook-04'); await tap('Let’s go');
  await title(/^Make time\s+your way\.$/, 'held'); assert.equal(await now().locator('#bp-clock').inputValue(), '19:30');
  assert.ok(await now().locator('.bp-foot .bp-btn').isDisabled(), 'her plan waits for a day');
  await now().locator('[data-bp=t-day][data-id="0"]').click(); await now().locator('[data-bp=t-day][data-id="0"][aria-pressed=true]').waitFor();
  assert.match(await now().locator('.bp-plan').innerText(), /Every Sunday\s+7:30 PM to 8:00 PM\s+30 minutes · Business planning/i);
  await look('held-sunday');
  const [file] = await Promise.all([page.waitForEvent('download'), tap('Save and add to calendar')]);
  assert.equal(file.suggestedFilename(), 'my-business-time.ics');
  const ics = fs.readFileSync(await file.path(), 'utf8');
  assert.match(ics, /DTSTART:20261206T193000\r\nDURATION:PT30M\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:My business time/, 'the next Sunday, 7:30 PM, her 30 minutes, weekly');
  await tap('Next'); await title(/^Document your first work session$/, 'challenge-04');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'a photo has no camera or voice choice');
  await tap('I did it'); await tap('Finish'); await title(/^That time is yours\.$/, 'finish-04'); await tap('What’s next'); await closed();

  // Lesson 05: her license is in her plan, so that question is skipped. The email is hers to change and send.
  assert.match(await stage.innerText(), /Lesson 05 of 47/);
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/Don’t guess what you can offer/, 'hook-05'); await tap('Let’s go');
  await title(/Which service are you wondering about/, 'license-2'); await tap('Chemical peels');
  await title(/^Your email is ready\.$/, 'mail');
  const mail = await now().locator('#bp-mail').inputValue();
  assert.match(mail, /^Hello,\n\nI am a nurse practitioner and I am planning my own practice\.\n\n1\. Can I offer chemical peels\?[\s\S]*Thank you,\nEmma$/);
  assert.match(await now().locator('#bp-mailto').getAttribute('href'), /^mailto:\?subject=Question%20about%20chemical%20peels&body=Hello/);
  assert(!/\bmust\b|\brequired\b/i.test(await now().innerText()), 'the license step guides, it never orders');
  await tap('Next'); await title(/^Record something you learned$/, 'challenge-05');
  assert.equal(await now().locator('[data-bp=chal-mode][data-id=video]').getAttribute('aria-pressed'), 'true');
  await tap('I’ll do it later'); await title(/^Your question is ready\.$/, 'finish-05'); await tap('What’s next'); await closed();

  // Lesson 23: the real library, the facials in each bottle, keep one or several, and her collection in her plan.
  assert.match(await stage.innerText(), /Lesson 23 of 47/);
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/A cheaper bottle can cost you more/, 'hook-23');
  assert.match(await now().innerText(), /Lesson 23 · Product knowledge and professional brands/);
  await tap('Let’s go'); await title(/^Pick your cleansers$/, 'shelf');
  assert(await now().locator('.bp-prod').count() > 10, 'the shelf is the real library');
  await now().locator('#bp-s').fill('face reality');
  assert.deepEqual([...new Set(await now().locator('.bp-prod small').allInnerTexts())], ['Face Reality']);
  await now().locator('.bp-prod[data-id="' + CLEANSER + '"]').click();
  await now().locator('#bp-s').fill('special cleansing gel');
  await now().locator('.bp-prod').filter({hasText: 'Dermalogica'}).first().click();
  assert.equal(await now().locator('.bp-slots > div').count(), 2);
  await tap('Count the facials'); await now().locator('.bp-vs > div').nth(1).waitFor(); await look('compare');
  const card = name => now().locator('.bp-vs > div').filter({hasText: name});
  assert.match(await card('Face Reality').innerText(), /35\s+facials in one bottle\s+93¢ each/);
  assert.match(await card('Dermalogica').innerText(), /99\s+facials in one bottle\s+73¢ each/);
  assert.match(await now().locator('#bp-win').innerText(), /The bigger price is the better deal\.[\s\S]*About \$20 less over 100 facials/);
  await now().locator('#bp-ml').fill('10'); assert.match(await card('Face Reality').innerText(), /17\s+facials in one bottle/);
  await now().locator('#bp-ml').fill('5');
  // Her own price wins, and a price she clears is unknown, never ours again.
  const price = card('Face Reality').locator('[data-bp-f=p]');
  await price.fill('20'); assert.match(await now().locator('#bp-win').innerText(), /Face Reality costs less to use\./);
  await price.fill(''); assert.match(await card('Face Reality').innerText(), /Add the price/);
  await price.fill('33');
  assert.deepEqual(await plan(page).then(g => Object.keys(g.collect || {})), [], 'looking keeps nothing');
  await card('Face Reality').locator('.bp-keep').click(); await card('Dermalogica').locator('.bp-keep').click();
  await tap('Keep both'); await title(/^How will you use them\?$/, 'how'); assert.match(await now().innerText(), /Buying both is \$106\./);
  await tap('One or the other'); await title(/^Your facial so far$/, 'facial');
  assert.match(await now().innerText(), /Products, each facial\s+73¢ to 93¢\s+To buy every bottle once\s+\$106[\s\S]*Cleanser\s+73¢ to 93¢ a facial · depends on the skin/);
  let collect = (await plan(page)).collect;
  assert.equal(Object.keys(collect).length, 2); assert.deepEqual(collect[CLEANSER], {on: D, state: 'interested', service: 'skin'}, 'a kept bottle joins her collection and counts nothing');
  // Her own product: a name is enough. The engine keeps it; the size stays with this lesson.
  await tap('Next: exfoliant'); await title(/^Pick your exfoliants$/, 'shelf-2');
  await now().locator('#bp-s').fill('zzzz'); assert.match(await now().locator('.bp-add').innerText(), /Add “zzzz”/);
  await now().locator('#bp-s').fill(''); await now().locator('.bp-add').click(); await title(/What’s on the bottle/, 'own');
  assert(await now().getByRole('button', {name: 'Add it'}).isDisabled());
  await now().locator('[data-bp-own=name]').fill('Soft <i>Peel</i>'); await now().locator('[data-bp-own=brandName]').fill('Home Brand');
  await now().locator('[data-bp-own=price]').fill('40'); await now().locator('[data-bp-own=size]').fill('200'); await now().locator('[data-bp=unit][data-id=ml]').click();
  await tap('Add it'); await title(/^Pick your exfoliants$/, 'shelf-own');
  assert.equal(await now().locator('.bp-prod b i').count(), 0, 'her words are shown as words, never run as markup');
  assert.match(await now().locator('.bp-prod').first().innerText(), /Yours · Home Brand[\s\S]*\$40 · 200 ml[\s\S]*In your collection/);
  await tap('Count the facials'); await now().locator('.bp-vs > div').first().waitFor();
  assert.match(await now().locator('.bp-vs > div').first().innerText(), /66\s+facials in one bottle\s+60¢ each/);
  await tap('Keep it'); await title(/^Your facial so far$/, 'facial-2');
  assert.match(await now().innerText(), /\$1\.33 to \$1\.53[\s\S]*\$146[\s\S]*Exfoliant\s+60¢ a facial/);
  collect = (await plan(page)).collect;
  const mine = Object.keys(collect).find(k => k.startsWith('my:'));
  assert.equal(collect[mine].brandName, 'Home Brand'); assert.equal(collect[mine].category, 'exfoliant'); assert.equal(collect[mine].amount, 40); assert(!/[<>]/.test(collect[mine].name));
  // The post: for clients it keeps her costs and the brand names out; for people building too it shows the math.
  await tap('Enough for today'); await title(/^We made your post\.$/, 'post-23');
  assert.equal(await now().locator('.bp-tx').first().innerText(), 'Two cleansers. Both made it into my room.');
  assert(!/Face Reality|Dermalogica|¢/.test(await now().locator('.bp-car').innerText()), 'no brand names or costs in a post for clients');
  await tap('For people building too'); await now().locator('.bp-tx').first().filter({hasText: 'I kept two cleansers. Here’s the math.'}).waitFor();
  assert.match(await now().locator('.bp-car').innerText(), /73¢[\s\S]*93¢|93¢[\s\S]*73¢/);
  await tap('I like it'); await title(/^Explain something you learned about a product$/, 'challenge-23');
  await tap('I did it'); await tap('Keep going'); await title(/^Post it when you’re ready\.$/, 'when-23');
  await tap('Save to My Content'); await title(/^You know your number\.$/, 'finish-23'); await tap('See My Business'); await closed();
  await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Product post[\s\S]*Services\s+3 products kept/);
  // The same bottles are in Services, the screen she already has.
  await stage.locator('[data-act=tab][data-v=services]').click(); await page.locator('.mm-services').waitFor();
  assert.equal(await page.locator('.c-nav [aria-current]').innerText(), 'My Business');

  // Lesson 32: what an EIN is, from the app's own EIN step, and a voiceover to read.
  await dock('Today'); await stage.waitFor(); assert.match(await stage.innerText(), /Lesson 32 of 47/);
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/It’s a tax number for your business/, 'hook-32'); await tap('Let’s go');
  await title(/set up your business with your state/, 'ein-1'); await tap('Not yet'); await title(/^Your EIN sheet$/, 'sheet');
  assert.match(await now().innerText(), /Not today[\s\S]*set it up with your state first[\s\S]*It’s free on IRS\.gov/);
  assert.match(await now().locator('.bp-src').getAttribute('href'), /^https:\/\/www\.irs\.gov\//);
  await tap('Now make it a voiceover'); await title(/^We wrote your voiceover\.$/, 'post-32');
  await tap('Play it'); await now().locator('#bp-pb').filter({hasText: 'Stop'}).waitFor(); await now().locator('#bp-pb').click(); await now().locator('#bp-pb').filter({hasText: 'Play again'}).waitFor();
  await tap('I like it'); await title(/^Create an educational voiceover$/, 'challenge-32');
  assert.equal(await now().locator('[data-bp=chal-mode][data-id=voice]').getAttribute('aria-pressed'), 'true');
  await tap('I did it'); await tap('Keep going'); await title(/^Post it when you’re ready\.$/, 'when-32'); await tap('Save to My Content');
  await title(/^You know what an EIN is\.$/, 'finish-32'); await tap('See My Path'); await closed(); await page.locator('[data-bp-view=path]').waitFor();
  await dock('Today'); await stage.getByText('You’ve done every lesson that’s open.').waitFor(); await look('all-done');
  // What Lesson 23 keeps of hers: how she uses her cleansers, the price she typed, the size of her own bottle.
  const end = (await plan(page)).ext.program, mine23 = Object.keys(end.vals).find(k => k.startsWith('my:'));
  assert.deepEqual(end.done, ['intro', 'why', 'self', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'reps', 'gear', 'reg', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site', 'reply', 'local', 'visit', 'soon', 'binder', 'grad', 'time', 'lic', 'use', 'ein']);
  assert.deepEqual(end.use, {cleanser: {mode: 'one', ml: 5}, exfoliant: {mode: 'one'}}); assert.deepEqual(end.vals[CLEANSER], {p: 33}); assert.deepEqual(end.vals[mine23], {z: 200, u: 'ml'});
  assert.deepEqual(end.chal.time, {state: 'done', mode: 'photo', on: D}); assert.deepEqual(end.chal.lic, {state: 'later'}); assert.equal(end.chal.ein.mode, 'voice');
  assert.equal(end.picks.day, 0); assert.equal(end.picks.hr, undefined, 'the time of day is no longer a tap'); assert.equal(end.picks.len, 5, 'her 30 minutes, as a position'); assert.equal(end.words.clock, '19:30'); assert.equal(end.picks.svc, 1); assert.equal(end.picks.biz, 1); assert.match(end.words.mail, /^Hello,\n\nI am a nurse practitioner/);
  const leaves = (await online(page)).ext.program;
  assert(!('vals' in leaves) && !('words' in leaves), 'a price she typed and her email stay on her device'); assert.deepEqual(Object.keys(leaves.posts).sort(), ['ein', 'use']);

  assert.deepEqual(errors, [], 'no script errors');
  assert(!seen.join('\n').includes('\u2014'), 'no em dashes in the words she reads');
  await page.close();
}

/* Her own saved plan, the short address, and the places the program never runs. */
async function walkC(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser';
  // No plan on this device: /ready opens the example.
  await page.goto(origin + '/ready'); await stage.waitFor();
  assert.equal(new URL(page.url()).search, '?sample=1&program=1');
  // Her own plan: an esthetician with no budget and no opening date yet.
  const own = {v: 1, phase: 'workspace', firstName: 'Ana', answers: {blocker: 'unsure', stage: 'planning', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], role: 'esthetician'}, work: {guide: {}}};
  await page.evaluate(([key, plan]) => { localStorage.clear(); localStorage.setItem(key, JSON.stringify(plan)); }, [OWN, own]);
  await page.goto(origin + '/ready'); await stage.waitFor();
  assert.equal(new URL(page.url()).search, '?program=1');
  assert.match(await stage.innerText(), /9 quick taps/, 'only her license is in her plan, so nine questions are left');
  assert.equal(await page.locator('.et-card').count(), 0, 'the app tour stays out of the program');
  await look('own-welcome');
  await stage.getByRole('button', {name: 'Start', exact: true}).click();
  for (let i = 0; i < 9; i++) { const q = await now().locator('h1').innerText(); assert.notEqual(q, 'What are you right now?'); await now().locator('.bp-opt').first().click(); if (i < 8) await now().locator('h1').filter({hasNotText: q}).waitFor(); }
  await title(/how we’ll do your 90 days/, 'own-plan'); assert.match(await now().innerText(), /Already in your plan: Esthetician\. We didn’t ask again/);
  await tap('Do my first challenge'); await title(/^A little message to your future self\.$/, 'own-challenge');
  await tap('I’ll come back to this'); await title(/^No rush\.$/, 'own-later'); await tap('Back to my plan'); await closed();
  // Lesson 23 from My Path: one kept bottle goes into her own plan, and nothing else in it changes.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'use');
  await reach(stage, 'use').then(() => stage.locator('[data-bp=lesson][data-id=use]').click()); await title(/A cheaper bottle can cost you more/, 'own-hook-23'); await tap('Let’s go');
  await now().locator('.bp-prod[data-id="' + CLEANSER + '"]').click(); await tap('Count the facials'); await now().locator('.bp-vs > div').first().waitFor();
  await tap('Keep it'); await title(/^Your facial so far$/, 'own-facial');
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), OWN);
  assert.deepEqual(saved.work.guide.collect, {[CLEANSER]: {on: D, state: 'interested', service: 'skin'}});
  assert.deepEqual(saved.answers, own.answers, 'her answers are untouched'); assert.equal(saved.firstName, 'Ana');
  assert.equal(saved.work.guide.ext.program.startedOn, D, 'her program is in her own plan'); assert.equal(saved.work.guide.v, 20);
  assert.deepEqual(await beside(page), [], 'nothing of her program is kept beside her plan');
  await page.locator('.bp-flow .c-x').click(); await closed();
  // The program's own reset only lets go of its working copy. Her plan keeps her program until she starts over.
  await page.evaluate(() => window.MMProgram.reset());
  assert.equal((await page.evaluate(key => JSON.parse(localStorage.getItem(key)), OWN)).work.guide.ext.program.startedOn, D);

  // With the program off, her own plan gets the app's own tour and its five tabs, as before.
  await page.goto(origin + '/companion?program=0'); await page.locator('.et-card').waitFor();
  assert.equal(await page.locator('.c-nav button:visible').count(), 5); assert.equal(await page.locator('.bp-page').count(), 0);
  await look('own-app-tour');

  // The live app address: the same files, the same address bar request, and the program stays off.
  await page.goto(LIVE + '/companion?sample=1&program=1'); await page.locator('.th-home').waitFor();
  assert.equal(await page.evaluate(() => window.MMProgram.active()), false);
  assert.equal(await page.locator('.c-nav button:visible').count(), 5);
  assert.equal(await page.evaluate(() => localStorage.getItem('mm-program-on')), null, 'nothing is remembered there either');

  assert.deepEqual(errors, [], 'no script errors');
  assert(!seen.join('\n').includes('\u2014'), 'no em dashes in the words she reads');
  await page.close();
}

/* Lessons 03 and 06 (Build 305). 03: her strengths card, where her path works on the hard part, and the thing she is afraid
   to do. 06: the kinds of space, which are her plan's own decision, so a pick here is the pick My Foundation shows. */
async function walkD(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const SPACE = 'dec:space-type';
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has done Lessons 01 and 02, and her plan has no kind of space yet.
  await page.evaluate(([day, id]) => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(h.G.reopenDecision(plan, id, day), h.knowledge, {startedOn: day, done: ['intro', 'why'], picks: {'q.cam': 0}}), true); }, [D, SPACE]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Lesson 03 of 47[\s\S]*Name what you bring, and what scares you[\s\S]*Your challenge: identify something you’re afraid to do/);
  await look('today-03');

  // Lesson 03: up to three strengths, the hard part, the doubt.
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/You already have more than you think/, 'hook-03'); await tap('Let’s go');
  await title(/What are you already good at/, 'good');
  assert.equal(await now().locator('#bp-many').isDisabled(), true, 'she picks at least one');
  for (const x of ['I’m good with people', 'I notice small things', 'I stay calm', 'I’m organized']) await now().locator('.bp-opt').filter({hasText: x}).click();
  assert.equal(await now().locator('.bp-opt[aria-pressed=true]').count(), 3, 'a fourth is not taken');
  await now().locator('.bp-opt').filter({hasText: 'I notice small things'}).click(); await now().locator('.bp-opt').filter({hasText: 'I don’t give up'}).click();
  assert.deepEqual(await now().locator('.bp-opt[aria-pressed=true]').allInnerTexts(), ['I’m good with people', 'I stay calm', 'I don’t give up']);
  await look('good-picked'); await tap('Next');
  await title(/What do you put off because it feels hard/, 'hard'); await tap('Being on camera');
  await title(/What does the doubt in your head say/, 'doubt'); await tap('I’m not ready');
  await title(/^Here’s what you bring\.$/, 'card-03');
  const card = await now().innerText();
  assert.match(card, /People feel at ease around me\.[\s\S]*I stay calm when it gets busy\.[\s\S]*I keep going when it gets hard\./);
  assert.match(card, /The hard part: being on camera[\s\S]*12\s+Record your first voiceover\s+Days 15 to 30 · a confidence challenge[\s\S]*21\s+Speaking naturally on camera\s+Days 31 to 45/, 'where her path works on it, in the curriculum’s own words');
  assert.match(card, /When you hear “I’m not ready”[\s\S]*You only have to do today’s step\./);
  assert.match(card, /Private reflection[\s\S]*Saved in your plan\. You decide what to share\./);
  assert.match(await now().locator('.bp-foot').innerText(), /Keep it in my plan\s+Create an optional post/);
  await tap('Create an optional post'); await title(/^We made your strengths card\.$/, 'post-03');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['Three things I’m bringing to my treatment room.', 'People feel at ease around me.', 'I stay calm when it gets busy.', 'I keep going when it gets hard.', 'One thing I’m still working on: being on camera.', 'I’m learning as I go. Come with me.']);
  await tap('I like it');
  await title(/^What are you afraid to do\?$/, 'afraid'); await tap('Say my price out loud');
  await title(/^Identify something you’re afraid to do$/, 'challenge-03');
  assert.match(await now().innerText(), /Confidence challenge 3 of 47[\s\S]*Your path comes back to it in Lesson 28\./);
  assert.equal(await now().locator('#bp-cp').innerText(), 'Something I’m afraid to do: say my price out loud.');
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-03');
  assert.match(await now().innerText(), /Lesson 09 · Days 15 to 30[\s\S]*Lesson 21 · Days 31 to 45/);
  await tap('Save to My Content'); await title(/^You named it\.$/, 'finish-03'); await tap('What’s next'); await closed();
  assert.match(await stage.innerText(), /Lesson 04 of 47/, 'Today moves on');
  const three = (await plan(page)).ext.program;
  assert.deepEqual(three.done, ['intro', 'why', 'self']);
  assert.deepEqual([three.picks.good1, three.picks.good2, three.picks.good3, three.picks.hard, three.picks.belief, three.picks.afraid], [0, 3, 5, 0, 0, 2], 'her taps, as positions');
  assert.deepEqual(three.chal.self, {state: 'done', mode: 'video', on: D}); assert.equal(three.posts.self.lines.length, 6);
  assert.deepEqual((await online(page)).ext.program.posts.self, {tone: 0, aud: 0}, 'the words of her card stay on her device');

  // Lesson 06: the plan's own three kinds of space, and a room at home.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'model').then(() => stage.locator('[data-bp=lesson][data-id=model]').click()); await title(/You don’t have to sign anything to picture it/, 'hook-06'); await tap('Let’s go');
  await title(/^Four ways to have your own room$/, 'side');
  assert.equal((await plan(page)).decisions[SPACE], undefined, 'nothing is decided yet');
  assert.deepEqual(await now().locator('.bp-kind-top b').allInnerTexts(), ['A salon suite in a shared building', 'A room inside a clinic or salon', 'My own leased storefront / office', 'A room at home']);
  assert.equal(await now().locator('.bp-kind svg.f00-room').count(), 4, 'the room drawings of My Foundation');
  assert.match(await now().locator('.bp-kind[data-kind=suite]').innerText(), /Best if you are starting solo[\s\S]*A smaller commitment to begin[\s\S]*A step for later: ask what the rent includes\./);
  assert.match(await now().locator('.bp-kind[data-kind=home]').innerText(), /Ask your state board and your city before you plan on it[\s\S]*A step for later: confirm the address allows your services\./);
  // Emma’s plan says she has a space already (her assessment), so the screen says so and does not ask as if she had none.
  assert.match(await now().innerText(), /Your plan says you already have a space\. Tap the kind it is, or keep exploring\.[\s\S]*Your board and your city have the answer for you\./);
  assert.equal(await now().locator('.bp-foot .bp-link').innerText(), 'I’m still exploring', 'she is never made to pick');
  // A room at home is kept as the decision's "Something else".
  await now().locator('[data-bp=lean][data-id=home]').click(); await now().locator('.bp-kind[data-kind=home].is-on').waitFor();
  assert.deepEqual((await plan(page)).decisions[SPACE], {option: 'other', date: D, other: 'A room at home'});
  // She changes her mind: a suite. It is the plan's own decision, so My Foundation reads the same pick.
  await now().locator('[data-bp=lean][data-id=suite]').click(); await now().locator('.bp-kind[data-kind=suite].is-on').waitFor(); await look('side-picked');
  assert.equal(await now().locator('[data-bp=lean][aria-pressed=true]').innerText(), '✓ In your plan');
  assert.match(await now().innerText(), /Your plan says: a salon suite in a shared building\. Keep it, or tap another\./);
  const picked = (await plan(page)).decisions[SPACE]; assert.equal(picked.option, 'suite'); assert.equal(picked.date, D);
  assert.equal(await page.evaluate(() => window.MMConnected.foundation00.facts().dec.chosen.label), 'A salon suite in a shared building');
  await tap('Next'); await title(/What matters most in your room/, 'room'); await tap('A window and good light');
  await title(/^We wrote your post\.$/, 'post-06');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['I’m picturing where my business will live.', 'Right now I’m leaning toward a salon suite.', 'I want a window and good light.', 'Before I sign anything, I’m asking what’s included and what my license allows there.', 'Where do you like to get a facial: a spa, a suite or a home studio?']);
  await tap('I like it'); await title(/^Explain your ideal working environment$/, 'challenge-06');
  assert.equal(await now().locator('#bp-cp').innerText(), 'My ideal place to work is a salon suite.');
  await tap('I’ll do it later'); await title(/^Don’t post this one yet\.$/, 'when-06');
  assert.match(await now().innerText(), /Lesson 35 · Days 61 to 75[\s\S]*Lesson 36 · Days 61 to 75[\s\S]*Lesson 37 · Days 61 to 75/);
  await tap('Save to My Content'); await title(/^You can picture it\.$/, 'finish-06'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /What I bring\s+Saved for later on your path[\s\S]*Where I’ll work/); await look('business-after-06');
  const six = (await plan(page)).ext.program;
  assert.deepEqual(six.done, ['intro', 'why', 'self', 'model']); assert.equal(six.picks.room, 1); assert.deepEqual(six.chal.model, {state: 'later'});
  assert(!Object.keys(six.picks).some(k => /space|lean|kind/.test(k)), 'the kind of space is kept once, in her plan’s decision');

  // Coming back with nothing decided: Still exploring moves on and writes nothing.
  await page.evaluate(([day, id]) => { const h = window.MMCompanionHost; h.change(plan => h.G.reopenDecision(plan, id, day), true); }, [D, SPACE]);
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'model').then(() => stage.locator('[data-bp=lesson][data-id=model]').click()); await title(/You don’t have to sign anything to picture it/, 'hook-06-again'); await tap('Let’s go');
  await title(/^Four ways to have your own room$/, 'side-again');
  assert.equal(await now().locator('.bp-kind.is-on').count(), 0);
  const was = JSON.stringify((await plan(page)).decisions);
  await tap('I’m still exploring'); await title(/What matters most in your room/, 'room-again');
  assert.equal(JSON.stringify((await plan(page)).decisions), was, 'still exploring writes nothing to her plan');
  await tap('Close to home'); await title(/^We wrote your post\.$/, 'post-06-exploring');
  assert.deepEqual((await now().locator('.bp-tx').allInnerTexts()).slice(1, 3), ['I haven’t picked yet. I’m looking at every option.', 'I want it close to home.']);
  await tap('I like it'); await title(/^Explain your ideal working environment$/, 'challenge-06-exploring');
  assert.equal(await now().locator('#bp-cp').innerText(), 'I’m still choosing where I’ll work.');
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  await page.close();
}

/* Lessons 07 and 08 (Build 306). 07: three places she looks up become her market card. Every number on it is one she
   typed, it stays on her device, and her post names no place and no price. 08: four taps become her client card; the
   group is the one she pictured in Lesson 02, so she is asked once. */
async function walkE(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Phase 1. In Lesson 02 she pictured busy moms.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: day, done: ['intro', 'why', 'self', 'time', 'lic', 'model'], picks: {'q.cam': 0, who: 1}}), true); }, D);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 2 of 12 · Define your business[\s\S]*Lesson 07 of 47[\s\S]*See what’s already near you[\s\S]*Your challenge: capture research B-roll/);
  await look('today-07');
  const mine = await page.evaluate(() => (window.MMCompanionHost.guide().vision.offerings || []).find(o => o.kind === 'treatment' && o.amount > 0 && o.name) || null);

  // Lesson 07. She looks, then types what she saw. The search she opens carries nothing of hers.
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/You’re looking for the gap/, 'hook-07');
  assert.match(await now().innerText(), /Lesson 07 · Market and competitor research[\s\S]*Then your challenge: capture research B-roll/);
  await tap('Let’s go'); await title(/^Look at three places near you\.$/, 'look');
  assert.match(await now().locator('a.bp-row').getAttribute('href'), /^https:\/\/www\.google\.com\/maps\/search\/(facial|med%20spa)%20near%20me$/);
  assert.match(await now().innerText(), mine ? new RegExp('For something like your ' + mine.name + '\\.') : /For (a basic facial|the first treatment you’d offer)\./);
  await now().locator('[data-bp-m=m1]').fill('65'); await now().locator('[data-bp-m=m2]').fill('$120'); await now().locator('[data-bp-m=m3]').fill('85');
  await look('look-typed');
  await tap('Next'); await title(/What did the best one do well/, 'best'); await tap('I knew the price right away');
  await title(/What didn’t you see anywhere/, 'gap');
  assert(await now().locator('#bp-many').isDisabled(), 'Next waits for the first gap');
  await now().locator('.bp-opt').filter({hasText: 'A face and a story'}).click(); await now().locator('.bp-opt').filter({hasText: 'Prices shown up front'}).click();
  await look('gap-picked');
  await tap('Next'); await title(/^Your market card$/, 'market-card');
  const card = await now().innerText();
  assert.match(card, /\$65 to \$120\s+The middle one is \$85\. These are the prices you saw, not a rule\./);
  if (mine) assert.match(card, new RegExp('Your ' + mine.name + ' is \\$' + mine.amount + ' on your menu\\. That’s ' + (mine.amount < 65 ? 'under' : mine.amount > 120 ? 'over' : 'inside') + ' what you saw\\.'), 'her own price is read from her menu and only placed');
  assert.match(card, /Your path sets your price here\s+28\s+Pricing and competitive positioning\s+Days 46 to 60/i);
  assert.match(card, /Worth borrowing\s+Clear prices make it easy to say yes\.\s+26\s+Building a service menu/);
  assert.match(card, /The gap you could fill[\s\S]*A face and a story\s+You can let people meet you first\. Lesson 09 · Write your founder story[\s\S]*Prices shown up front\s+You can show yours\. Lesson 26 · Building a service menu/);
  assert(!/should charge|raise your|lower your/i.test(card), 'the card places her price, it never says what to charge');

  // The post opens on what to film, and holds no place and no price.
  await tap('Make it a post'); await title(/^We wrote your research post\.$/, 'post-07');
  assert.equal(await now().locator('[data-bp=as][data-id=reel]').getAttribute('aria-pressed'), 'true');
  assert.match(await now().innerText(), /What to film[\s\S]*Your hands, scrolling on your phone[\s\S]*“Research day\.”[\s\S]*You, looking up at the camera/);
  await now().locator('[data-bp=as][data-id=car]').click(); await now().locator('.bp-tx').first().waitFor(); await look('post-07-slides');
  const said = await now().locator('.bp-tx').allInnerTexts();
  assert.deepEqual(said, ['Research day.', 'I looked at what’s already near me.', 'One thing I didn’t see: a face and a story.', 'So that’s what I want to build.', 'What do you wish your spa did better?']);
  assert(!/\$|\d/.test(said.join(' ')), 'no price in the post');
  await tap('I like it'); await title(/^Capture research B-roll$/, 'challenge-07');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'clips have no camera or voice choice');
  assert.equal(await now().locator('#bp-cp').innerText(), 'Clip 1. Your hands, scrolling on your phone.');
  assert.match(await now().innerText(), /Confidence challenge 7 of 47[\s\S]*B-roll is short clips with no talking[\s\S]*See your three clips here\.[\s\S]*Film each one with your phone’s own camera\. Keep them\.[\s\S]*This app doesn’t record or keep it/);
  assert.match(await now().innerText(), /Show me the clips/);
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-07');
  assert.match(await now().innerText(), /Lesson 17 · Days 31 to 45[\s\S]*Lesson 19 · Days 31 to 45[\s\S]*Lesson 28 · Days 46 to 60/);
  await tap('Save to My Content'); await title(/^You’ve seen what’s out there\.$/, 'finish-07'); await tap('What’s next'); await closed();
  // What her plan keeps: the taps as positions, and the prices as her own words, which never leave her device.
  const seven = (await plan(page)).ext.program;
  assert.deepEqual(seven.words, {m1: '65', m2: '120', m3: '85'});
  assert.deepEqual([seven.picks.best, seven.picks.gap1, seven.picks.gap2, seven.picks.gap3], [3, 3, 0, undefined]);
  assert.deepEqual(seven.chal.market, {state: 'done', mode: 'video', on: D});
  const out7 = (await online(page)).ext.program;
  assert(!('words' in out7), 'the prices she saw stay on her device'); assert.deepEqual(out7.posts.market, {tone: 0, aud: 0});

  // Lesson 08. The group from Lesson 02 is already there.
  assert.match(await stage.innerText(), /Lesson 08 of 47[\s\S]*Picture the person you’re for[\s\S]*Your challenge: describe who you want to help/);
  await look('today-08');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/Start with one person/, 'hook-08'); await tap('Let’s go');
  await title(/^Who do you most want to help\?$/, 'who');
  assert.match(await now().innerText(), /In Lesson 02 you pictured busy moms\. Keep them, or pick another\./);
  assert.equal(await now().locator('.bp-opt[aria-pressed=true]').innerText(), 'Busy moms');
  await tap('Busy moms'); await title(/What do they want most/, 'want'); await tap('An hour that’s only theirs');
  await title(/What stops them from booking/, 'stop'); await tap('They think it costs too much');
  await title(/Where do they spend their time/, 'where'); await tap('The gym or a studio');
  await title(/^Meet your client\.$/, 'client-card');
  const who = await now().innerText();
  assert.match(who, /A mom who takes care of everyone but herself\.\s+✓\s+She wants one hour that’s only hers\.\s+✓\s+What gets in the way: the cost\.\s+✓\s+A gym or a studio near you could be a first partner\./);
  assert.match(who, /What you could say\s+“You’ll see every price before you book\.”/);
  assert.match(who, /Your path uses this card here\s+09\s+Brand positioning and messaging[\s\S]*16\s+Understanding content pillars[\s\S]*43\s+Introduce yourself to a local business\s+Days 76 to 90 · a confidence challenge/i);
  await tap('Make it a post'); await title(/^We wrote your post\.$/, 'post-08');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['This is who I’m building it for.', 'A mom who takes care of everyone but herself.', 'She wants one hour that’s only hers.', 'You’ll see every price before you book.', 'If that’s you, I’m building this for you.']);
  await now().locator('[data-bp=tone][data-id=Bold]').click();
  await now().locator('.bp-tx').filter({hasText: 'I’m not for everyone. Here’s who I’m for.'}).waitFor(); await look('post-08-bold');
  await now().locator('[data-bp=tone][data-id=Warm]').click(); await now().locator('.bp-tx').filter({hasText: 'This is who I’m building it for.'}).waitFor();
  await tap('I like it'); await title(/^Describe who you want to help$/, 'challenge-08');
  assert.equal(await now().locator('#bp-cp').innerText(), 'I want to help a mom who takes care of everyone but herself.');
  assert.match(await now().innerText(), /Confidence challenge 8 of 47[\s\S]*Say it like you’re telling a friend about them\./);
  await tap('I’ll do it later'); await title(/^Don’t post this one yet\.$/, 'when-08');
  assert.match(await now().innerText(), /Lesson 09 · Days 15 to 30[\s\S]*Lesson 16 · Days 31 to 45[\s\S]*Lesson 43 · Days 76 to 90/);
  await tap('Save to My Content'); await title(/^You know who you’re for\.$/, 'finish-08'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Video · Lesson 07[\s\S]*Research day\s+Saved for later on your path[\s\S]*Who I help\s+Saved for later on your path/); await look('business-after-08');
  const eight = (await plan(page)).ext.program;
  assert.deepEqual(eight.done, ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client']);
  assert.deepEqual([eight.picks.who, eight.picks.want, eight.picks.stop, eight.picks.where], [1, 2, 1, 3]); assert.deepEqual(eight.chal.client, {state: 'later'});

  // My Path: Phase 2 shows two modules done or waiting, and the rest still closed.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'client');   // open already when her next module is in this phase
  await reach(stage, 'client').then(() => stage.locator('[data-bp=lesson][data-id=client]').waitFor()); await look('path-phase-2');
  assert.match(await pathRows(stage), /07 · Market and competitor research\s+Challenge: capture research B-roll\s+Done[\s\S]*08 · Identifying your ideal customer\s+Challenge: describe who you want to help\s+Challenge waiting/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');

  // Another person: a teenager is a "they", and the card says so.
  await reach(stage, 'client').then(() => stage.locator('[data-bp=lesson][data-id=client]').click()); await title(/Start with one person/, 'hook-08-again'); await tap('Let’s go');
  await title(/^Who do you most want to help\?$/, 'who-again'); await tap('Teens with breakouts');
  await title(/What do they want most/, 'want-again'); await tap('Calmer, clearer skin');
  await title(/What stops them from booking/, 'stop-again'); await tap('They feel embarrassed');
  await title(/Where do they spend their time/, 'where-again'); await tap('TikTok');
  await title(/^Meet your client\.$/, 'client-card-teen');
  assert.match(await now().innerText(), /A teenager who’s tired of hiding their skin\.\s+✓\s+They want to stop thinking about their skin all day\.\s+✓\s+What gets in the way: feeling embarrassed\.\s+✓\s+Show up on TikTok first\.[\s\S]*“Nobody is judging your skin here\.”/);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // Lesson 07 again, with the prices taken out: the card says so and shows no number.
  await reach(stage, 'market').then(() => stage.locator('[data-bp=lesson][data-id=market]').click()); await title(/You’re looking for the gap/, 'hook-07-again'); await tap('Let’s go');
  await title(/^Look at three places near you\.$/, 'look-again');
  assert.equal(await now().locator('[data-bp-m=m2]').inputValue(), '120', 'her prices are still there');
  for (const k of ['m1', 'm2', 'm3']) await now().locator('[data-bp-m=' + k + ']').fill('');
  await tap('Next'); await title(/What did the best one do well/, 'best-again'); await tap('I knew the price right away');
  await title(/What didn’t you see anywhere/, 'gap-again'); await tap('Next'); await title(/^Your market card$/, 'market-card-empty');
  const empty = await now().innerText();
  assert.match(empty, /No prices yet\. Open this lesson again when you’ve looked, and add them\./);
  assert(!/on your menu/.test(empty) && !/\$\d/.test(empty), 'no number is shown that she did not type');
  assert.equal((await plan(page)).ext.program.words, undefined, 'the boxes she cleared are gone from her plan');
  await page.locator('.bp-flow .c-x').click(); await closed();

  // With a priced treatment on her menu, the card places her own price beside what she saw. It is read, never asked.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setOffering(plan, h.knowledge, {name: 'Classic Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], minutes: 60, amount: 80, status: 'ready'}, day), true); }, D);
  await page.reload(); await stage.waitFor(); await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'market');
  await reach(stage, 'market').then(() => stage.locator('[data-bp=lesson][data-id=market]').click()); await title(/You’re looking for the gap/, 'hook-07-menu'); await tap('Let’s go');
  await title(/^Look at three places near you\.$/, 'look-menu');
  assert.match(await now().innerText(), /For something like your Classic Facial\./);
  await now().locator('[data-bp-m=m1]').fill('95'); await now().locator('[data-bp-m=m3]').fill('120');
  await tap('Next'); await title(/What did the best one do well/, 'best-menu'); await tap('I knew the price right away');
  await title(/What didn’t you see anywhere/, 'gap-menu'); await tap('Next'); await title(/^Your market card$/, 'market-card-menu');
  assert.match(await now().innerText(), /\$95 to \$120\s+Two prices so far\. These are the prices you saw, not a rule\.\s+Your Classic Facial is \$80 on your menu\. That’s under what you saw\./);
  assert.deepEqual((await plan(page)).ext.program.words, {m1: '95', m3: '120'});
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/should charge|raise your|lower your/i.test(words), 'her price is placed, never advised');
  await page.close();
}

/* Lessons 09 and 10 (Build 307). 09: two taps, plus what she said in Lessons 02, 03 and 08, become her one line and her
   founder story. 10: the look she taps is her plan's own decision (the Branding screen's), and her vision board is
   saved as a picture that is drawn on her device. */
async function walkF(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 08: her why and her own detail, two strengths, the gap she saw, and who she is for.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: day, done: ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client'],
    picks: {'q.cam': 0, pull: 2, who: 1, good1: 0, good2: 3, gap1: 3, want: 2, stop: 1, where: 3}, words: {det: 'I do my sister’s skin at the kitchen table'}}), true); }, D);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 3 of 12 · Build your brand[\s\S]*Lesson 09 of 47[\s\S]*Say what you do in one line[\s\S]*Your challenge: write your founder story/);
  await look('today-09');
  const role = await page.evaluate(() => (window.MMCompanionHost.guide().profile || {}).role || ''), name = await page.evaluate(() => window.MMCompanionHost.guide().practiceName || '');
  const stageLine = ['esthetician', 'rn', 'np', 'md', 'pa'].includes(role) ? 'I have my license. Now I’m building the rest.' : 'I’m not open yet. I’m building it one step at a time.';

  // Lesson 09. Two taps. The gap she saw in Lesson 07 is offered back to her, and nothing is typed.
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/One clear line beats ten clever ones/, 'hook-09');
  assert.match(await now().innerText(), /Lesson 09 · Brand positioning and messaging[\s\S]*Then your challenge: write your founder story/);
  await tap('Let’s go'); await title(/^What will feel different with you\?$/, 'diff');
  assert.match(await now().innerText(), /Near you, you didn’t see a face and a story\. Pick what’s true for you\./);
  await tap('I take my time'); await title(/How should people feel when they leave/, 'leave'); await tap('Cared for');
  await title(/^Your one line$/, 'line');
  const line = await now().innerText();
  assert.match(line, /“I’m building a place where busy moms feel cared for\.”\s+I take my time with every person\./);
  assert.match(line, /For your bio\s+For busy moms who want to feel cared for\.\s+15\s+Complete your public profile\s+Days 31 to 45 · a confidence challenge/i);
  assert.match(line, /Don’t only say it\. Show it\.\s+Leave room between visits, and say so\.\s+26\s+Building a service menu\s+Days 46 to 60/i);
  assert.equal(await now().locator('input, textarea').count(), 0, 'nothing to type');
  assert(!/\bI help\b|\bwe help\b/i.test(line), 'she is not open yet: the line says what she is building');
  // Her story is her own answers in order: her detail from Lesson 02, a strength from Lesson 03, her line, and where she is.
  await tap('Now your story'); await title(/^We wrote your founder story\.$/, 'post-09');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['Here’s why I’m building this.', 'I do my sister’s skin at the kitchen table.', 'People feel at ease around me.', 'I’m building a place where busy moms feel cared for.', 'I take my time with every person.', stageLine, 'Come with me. I’ll show you as I go.']);
  await now().locator('[data-bp=tone][data-id=Bold]').click(); await now().locator('.bp-tx').filter({hasText: 'Here’s my story. The short one.'}).waitFor(); await look('post-09-bold');
  assert.equal(await now().locator('.bp-tx').last().innerText(), 'Watch me build it.');
  await now().locator('[data-bp=tone][data-id=Warm]').click(); await now().locator('.bp-tx').filter({hasText: 'Here’s why I’m building this.'}).waitFor();
  await now().locator('[data-bp=as][data-id=cap]').click(); await now().locator('#bp-cap').waitFor(); await look('post-09-caption');
  assert.equal(await now().locator('#bp-cap').inputValue(), 'Here’s why I’m building this.\n\nI do my sister’s skin at the kitchen table. People feel at ease around me.\n\nI’m building a place where busy moms feel cared for. I take my time with every person.\n\n' + stageLine + ' Come with me. I’ll show you as I go.\n\nWhat would you want me to know before your first visit?');
  await tap('I like it'); await title(/^Write your founder story$/, 'challenge-09');
  assert.equal(await now().locator('#bp-cp').innerText(), 'Here’s why I’m building this.');
  assert.match(await now().innerText(), /Confidence challenge 9 of 47[\s\S]*It’s written\. Now make it yours: read your story out loud, once\./);
  assert.equal(await now().locator('#bp-modes').count(), 1, 'on camera or voice only');
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-09');
  assert.match(await now().innerText(), /Lesson 15 · Days 31 to 45[\s\S]*Lesson 20 · Days 31 to 45[\s\S]*Lesson 45 · Days 76 to 90/);
  await tap('Save to My Content'); await title(/^You have your story\.$/, 'finish-09'); await tap('What’s next'); await closed();
  const nine = (await plan(page)).ext.program;
  assert.deepEqual([nine.picks.diff, nine.picks.leave], [0, 1]); assert.deepEqual(nine.chal.story, {state: 'done', mode: 'video', on: D});
  assert.equal(nine.posts.story.lines.length, 7, 'her story is kept on her device');
  const out9 = (await online(page)).ext.program;
  assert(!('words' in out9), 'her own detail stays on her device'); assert.deepEqual(out9.posts.story, {tone: 0, aud: 0});

  // Lesson 10. The three looks are her plan's own. Still exploring writes nothing.
  assert.match(await stage.innerText(), /Lesson 10 of 47[\s\S]*Find your look and feel[\s\S]*Your challenge: create a vision board/);
  await look('today-10');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/Before the logo, find the feeling/, 'hook-10'); await tap('Let’s go');
  await title(/^How should your business feel\?$/, 'feel');
  assert.deepEqual(await now().locator('.bp-kind b').allInnerTexts(), ['Calm clinic', 'Soft luxury', 'Modern bold']);
  assert.equal(await now().locator('.bp-kind .bp-sw i').count(), 12, 'four colors for each look, from her plan');
  assert.match(await now().innerText(), /Tap the one you lean toward\. You can change it any time\.[\s\S]*Clean, trusted, medical[\s\S]*Warm, glowing, high-end[\s\S]*Confident, fresh, young/);
  await tap('I’m still exploring'); await title(/^Pick three words for your brand\.$/, 'words-first');
  assert.equal((await plan(page)).decisions['dec:brand-feel'], undefined, 'still exploring writes nothing to her plan');
  await now().locator('.bp-back').click(); await title(/^How should your business feel\?$/, 'feel-again');
  await now().locator('[data-bp=feel][data-id=luxe]').click(); await now().locator('.bp-kind[data-kind=luxe].is-on').waitFor(); await look('feel-picked');
  assert.deepEqual((await plan(page)).decisions['dec:brand-feel'], {option: 'luxe', date: D}, 'her look is her plan’s own decision');
  assert.equal(await page.evaluate(() => window.MMCompanionHost.guide().brand.feel), 'luxe', 'the Branding screen reads the same pick');
  assert.match(await now().innerText(), /Your plan says: soft luxury\. Keep it, or tap another\.[\s\S]*✓ In your plan/);
  await tap('Next'); await title(/^Pick three words for your brand\.$/, 'words');
  for (const x of ['Calm', 'Warm', 'Clean']) await now().locator('.bp-opt').filter({hasText: new RegExp('^' + x + '$')}).click();
  await tap('Next'); await title(/^Pick three pictures that feel right\.$/, 'pictures');
  assert.equal(await now().locator('.bp-pic').count(), 9);
  assert(await now().locator('#bp-many').isDisabled(), 'Next waits for the first picture');
  const missing = await now().locator('.bp-pic').evaluateAll(list => Promise.all(list.map(b => new Promise(ok => { const src = b.style.backgroundImage.slice(5, -2), i = new Image(); i.onload = () => ok(''); i.onerror = () => ok(src); i.src = src; }))).then(all => all.filter(Boolean)));
  assert.deepEqual(missing, [], 'every picture is one of ours and loads');
  for (const x of ['Candlelight', 'Soft towels', 'One golden drop', 'A quiet room']) await now().locator('.bp-pic').filter({hasText: x}).click();
  assert.deepEqual(await now().locator('.bp-pic[aria-pressed=true]').allInnerTexts(), ['Candlelight', 'Soft towels', 'One golden drop'], 'three is plenty: the fourth is not added');
  await look('pictures-picked');
  await tap('Next'); await title(/^Your vision board$/, 'board');
  const board = now().locator('#bp-board');
  assert.equal(await board.locator('.bp-board-pics.is-3 i').count(), 3); assert.equal(await board.locator('.bp-sw i').count(), 4);
  assert.equal(await board.locator('.bp-board-w').innerText(), 'Calm · Warm · Clean');
  assert.equal(await board.locator('small').innerText(), [name, 'Soft luxury'].filter(Boolean).join(' · '));
  assert.deepEqual(await board.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]), ['rgb(250, 243, 234)', 'rgb(78, 59, 47)'], 'the board wears the look from her plan');
  assert.equal(await now().locator('a.bp-row').getAttribute('href'), 'https://www.pinterest.com/search/pins/?q=calm%20warm%20clean%20treatment%20room', 'the search carries only the words she tapped');
  assert.match(await now().innerText(), /Your path uses this board here\s+14\s+Canva, colors, fonts and visual identity\s+Days 15 to 30\s+37\s+Design your future treatment room\s+Days 61 to 75 · a confidence challenge/i);
  // Her board becomes a picture on her device: a portrait post, 1080 by 1350.
  const [file] = await Promise.all([page.waitForEvent('download'), tap('Save it as a picture')]);
  assert.equal(file.suggestedFilename(), 'my-vision-board.png');
  const png = fs.readFileSync(await file.path());
  assert.equal(png.slice(1, 4).toString(), 'PNG'); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]); assert(png.length > 200000, 'the pictures are drawn in');
  if (shots) fs.writeFileSync(path.join(shots, 'F-my-vision-board-' + width + '.png'), png);
  await now().locator('[data-bp=board-save]').filter({hasText: 'Save it again'}).waitFor(); await look('board-saved');
  await tap('Make it a post'); await title(/^We wrote your post\.$/, 'post-10');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['I’m finding the look of my business.', 'Three words: calm, warm and clean.', 'The feel I keep coming back to: soft luxury.', 'I made a board, so every choice after this is easier.', 'Does this feel like a place you’d walk into?']);
  assert.match(await now().locator('.bp-slide.is-photo').getAttribute('style'), /vision-candle\.webp/, 'her first picture opens the post');
  await tap('I like it'); await title(/^Create a vision board$/, 'challenge-10');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'a photo has no camera or voice choice');
  assert.match(await now().innerText(), /Confidence challenge 10 of 47[\s\S]*Your board is made\. Now find one real thing near you that matches it, and take its photo\.[\s\S]*Open your phone’s camera\.[\s\S]*Take the photo\. Keep it\./);
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-10');
  assert.match(await now().innerText(), /Lesson 14 · Days 15 to 30[\s\S]*Lesson 17 · Days 31 to 45[\s\S]*Lesson 37 · Days 61 to 75/);
  await tap('Save to My Content'); await title(/^You can see it now\.$/, 'finish-10'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Video · Lesson 09[\s\S]*Photo · Lesson 10[\s\S]*My founder story\s+Saved for later on your path[\s\S]*My look\s+Saved for later on your path/); await look('business-after-10');
  const ten = (await plan(page)).ext.program;
  assert.deepEqual(ten.done, ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board']);
  assert.deepEqual([ten.picks.word1, ten.picks.word2, ten.picks.word3, ten.picks.pic1, ten.picks.pic2, ten.picks.pic3], [0, 1, 2, 0, 1, 4]); assert.deepEqual(ten.chal.board, {state: 'done', mode: 'photo', on: D});
  assert(!Object.keys(ten.picks).some(k => /feel|look|color/.test(k)), 'her look is kept once, in her plan’s decision');

  // My Path: four of Phase 2 are done, and the next four wait.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'board');
  await reach(stage, 'board').then(() => stage.locator('[data-bp=lesson][data-id=board]').waitFor()); await look('path-phase-2');
  assert.match(await pathRows(stage), /09 · Brand positioning and messaging\s+Challenge: write your founder story\s+Done[\s\S]*10 · Brand personality and inspiration\s+Challenge: create a vision board\s+Done/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');

  // Lesson 10 again: she changes her mind. The plan's decision changes, and her board follows.
  await reach(stage, 'board').then(() => stage.locator('[data-bp=lesson][data-id=board]').click()); await title(/Before the logo, find the feeling/, 'hook-10-again'); await tap('Let’s go');
  await title(/^How should your business feel\?$/, 'feel-third');
  await now().locator('[data-bp=feel][data-id=bold]').click(); await now().locator('.bp-kind[data-kind=bold].is-on').waitFor();
  assert.equal((await plan(page)).decisions['dec:brand-feel'].option, 'bold');
  await tap('Next'); await title(/^Pick three words for your brand\.$/, 'words-again'); await tap('Next'); await title(/^Pick three pictures that feel right\.$/, 'pictures-again'); await tap('Next');
  await title(/^Your vision board$/, 'board-bold');
  assert.deepEqual(await now().locator('#bp-board').evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]), ['rgb(255, 255, 255)', 'rgb(43, 42, 51)']);
  assert.equal(await now().locator('#bp-board small').innerText(), [name, 'Modern bold'].filter(Boolean).join(' · '));
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who already has her own colors (the Branding screen): the module shows them and never repaints her board with them.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setBrandColors(h.G.choose(plan, h.knowledge, 'dec:brand-feel', 'other', day), h.knowledge, ['#562B40', '#AFB59B', '#F4E9DC']), true); }, D);
  await page.reload(); await stage.waitFor(); await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'board');
  await reach(stage, 'board').then(() => stage.locator('[data-bp=lesson][data-id=board]').click()); await title(/Before the logo, find the feeling/, 'hook-10-own'); await tap('Let’s go');
  await title(/^How should your business feel\?$/, 'feel-own');
  assert.match(await now().innerText(), /Your plan has your own colors\. Keep them, or tap a look\.[\s\S]*Your own colors\s+From your Branding screen/);
  assert.equal(await now().locator('.bp-kind[data-kind=own] .bp-sw i').count(), 3); assert.equal(await now().locator('.bp-kind.is-on').count(), 1);
  await tap('Next'); await title(/^Pick three words for your brand\.$/, 'words-own'); await tap('Next'); await title(/^Pick three pictures that feel right\.$/, 'pictures-own'); await tap('Next');
  await title(/^Your vision board$/, 'board-own');
  assert.equal(await now().locator('#bp-board .bp-sw i').count(), 3); assert.equal(await now().locator('#bp-board').getAttribute('style'), null, 'her own colors are shown, never used to paint the board');
  assert.equal(await now().locator('#bp-board small').count(), name ? 1 : 0);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // Lesson 09 with nothing before it: no why, no strength and no group are invented. The story is shorter, and still hers.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 0}}), true); }, D);
  await page.reload(); await stage.waitFor(); await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'story');
  await reach(stage, 'story').then(() => stage.locator('[data-bp=lesson][data-id=story]').click()); await title(/One clear line beats ten clever ones/, 'hook-09-bare'); await tap('Let’s go');
  await title(/^What will feel different with you\?$/, 'diff-bare');
  assert.match(await now().innerText(), /Pick the truest one\./);
  await tap('My prices are easy to see'); await title(/How should people feel when they leave/, 'leave-bare'); await tap('Confident');
  await title(/^Your one line$/, 'line-bare');
  assert.match(await now().innerText(), /“I’m building a place where people feel confident\.”\s+You see every price before you book\.[\s\S]*For people who want to feel confident\.[\s\S]*28\s+Pricing and competitive positioning/i);
  await tap('Now your story'); await title(/^We wrote your founder story\.$/, 'post-09-bare');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['Here’s why I’m building this.', 'I’m building a place where people feel confident.', 'You see every price before you book.', stageLine, 'Come with me. I’ll show you as I go.']);
  await now().locator('[data-bp=as][data-id=cap]').click(); await now().locator('#bp-cap').waitFor();
  assert.equal(await now().locator('#bp-cap').inputValue(), 'Here’s why I’m building this.\n\nI’m building a place where people feel confident. You see every price before you book.\n\n' + stageLine + ' Come with me. I’ll show you as I go.\n\nWhat would you want me to know before your first visit?');
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  await page.close();
}

/* Lessons 11 and 12: her name, tried on her things and kept in her plan's own practice name; then her name online,
   with ideas made from it and the app's own web address sheet. Nothing is looked up, and nothing is said to be free. */
async function walkG(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 10: who she is for, how people should feel, her look (her plan's own decision) and her three words.
  const seed = (done, picks, name) => page.evaluate(([day, done, picks, name]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => h.G.setProgram(h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name), K, {startedOn: day, done, picks}), true); }, [D, done, picks, name]);
  const TEN = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board'];
  await seed(TEN, {'q.cam': 0, who: 1, diff: 0, leave: 1, word1: 0, word2: 1, word3: 2}, '');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 3 of 12 · Build your brand[\s\S]*Lesson 11 of 47[\s\S]*Try a name on[\s\S]*Your challenge: document the naming process/);
  await look('today-11');
  const first = await page.evaluate(() => window.MMCompanionHost.firstName());
  const skin = await page.evaluate(() => { const s = window.MMCompanionHost.answers().services || []; return !s.length || s.includes('skin'); }), what = skin ? 'Skin' : 'Aesthetics';
  assert.ok(first, 'the sample founder has a first name'); assert.equal(await page.evaluate(() => window.MMCompanionHost.guide().practiceName), '', 'her plan has no name yet');
  const openModule = async id => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, id); await stage.locator('[data-bp=lesson][data-id=' + id + ']').click(); };

  // Lesson 11. One tap for the kind of name, then she types her own. The starts are made from her own three words.
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/A good name is easy to say and easy to spell/, 'hook-11');
  assert.match(await now().innerText(), /Lesson 11 · Naming your business[\s\S]*Then your challenge: document the naming process/);
  await tap('Let’s go'); await title(/^What kind of name feels like you\?$/, 'kind');
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), ['My own name', 'A feeling', 'A place', 'Something from my story']);
  await tap('A feeling'); await title(/^Type the names you’re thinking about\.$/, 'names');
  assert.deepEqual(await now().locator('[data-bp=name-start]').allInnerTexts(), ['Calm ' + what + ' Studio', 'The Warm Room', 'Clean ' + what]);
  assert.match(await now().innerText(), /Up to three\. A bad idea is fine\. It gets you to the good one\.[\s\S]*A feeling\s+Start from one of the words you picked for your brand\.[\s\S]*Tap one to try it\. Nobody has checked these\.\s+Only you see these\. They stay on your phone\./);
  assert(await now().locator('#bp-named').isDisabled(), 'Next waits for the first name');
  await now().locator('[data-bp=name-start]').nth(1).click();
  assert.equal(await now().locator('[data-bp-n=nm1]').inputValue(), 'The Warm Room', 'a start goes in the first empty box');
  assert(await now().locator('#bp-named').isEnabled());
  await now().locator('[data-bp-n=nm2]').fill('Glow & Co. Skin'); await now().locator('[data-bp-n=nm3]').fill(' Skin  by ' + first + ' ');
  await now().locator('[data-bp=name-start]').first().click();
  assert.equal(await now().locator('[data-bp-n=nm3]').inputValue(), ' Skin  by ' + first + ' ', 'three is plenty: a fourth start changes nothing');
  await look('names-typed');

  // Each name on her menu (in the look from her plan), on a profile (with her line from Lesson 09) and on a sign.
  await tap('See them on your things'); await title(/^See it on your things\.$/, 'tryon');
  assert.deepEqual(await now().locator('[data-bp=name-at]').allInnerTexts(), ['The Warm Room', 'Glow & Co. Skin', 'Skin by ' + first], 'her names, tidied');
  assert.deepEqual(await now().locator('#bp-try').evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]), ['rgb(250, 243, 234)', 'rgb(78, 59, 47)'], 'the menu wears the look from her plan');
  assert.equal(await now().locator('.bp-try.is-menu b').innerText(), 'The Warm Room');
  assert.match(await now().locator('.bp-try.is-profile').innerText(), /^TW\s+The Warm Room\s+For busy moms who want to feel cared for\.$/);
  assert.match(await now().locator('.bp-try.is-sign').innerText(), /^The Warm Room\s+Calm · Warm · Clean$/);
  const tried = await now().innerText();
  assert.match(tried, /A working name only goes in your plan\. You can change it any time\./);
  assert.match(tried, /Three quick tests\s+1\s+Say it out loud three times\.\s+2\s+Spell it for a friend\. Did they get it right\?\s+3\s+Picture it on a sign\. Would a stranger know what you do\?/);
  assert.match(tried, /Before you print it\s+This app can’t check a name\. These are yours to check\.\s+The name is free with your state\s+The web address is free too\s+No practice near you uses a similar name\s+Check the name with your filing office\. Ask about trade names and possible conflicts\./);
  assert.match(tried, /Your path comes back to it here\s+12\s+Domains, handles and digital ownership\s+Days 15 to 30\s+31\s+Business structures and registration\s+Days 61 to 75/i);
  assert.equal((await plan(page)).blanks.practice_name, undefined, 'looking writes nothing');
  await now().locator('[data-bp=name-at]').nth(1).click(); await now().locator('.bp-try.is-menu b').filter({hasText: 'Glow & Co. Skin'}).waitFor();
  assert.equal(await now().locator('.bp-try.is-profile i').innerText(), 'GC');
  // Her working name goes in her plan's own practice name: the one My Menu, her Field Kit and her posts read.
  await tap('Use it as my working name'); await now().locator('#bp-named-on').filter({hasText: '✓ It’s your working name. It’s in your plan now.'}).waitFor(); await look('tryon-used');
  assert.equal((await plan(page)).blanks.practice_name, 'Glow & Co. Skin');
  assert.equal(await page.evaluate(() => window.MMCompanionHost.guide().practiceName), 'Glow & Co. Skin');
  assert.equal(await now().locator('[data-bp=name-use]').count(), 0, 'the one filled button is now the next step');
  await now().locator('[data-bp=name-at]').first().click(); await now().locator('[data-bp=name-use]').waitFor();
  assert.match(await now().innerText(), /A working name only goes in your plan/, 'another name is only being looked at');
  await now().locator('[data-bp=name-at]').nth(1).click(); await now().locator('#bp-named-on').filter({hasText: '✓ It’s your working name.'}).waitFor();

  // Her post asks people to help her pick. It says which one she keeps coming back to.
  await tap('Make it a post'); await title(/^We wrote your naming post\.$/, 'post-11');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['I’m naming my business.', 'One: The Warm Room.', 'Two: Glow & Co. Skin.', 'Three: Skin by ' + first + '.', 'The one I keep coming back to: Glow & Co. Skin.', 'My test: easy to say, easy to spell.', 'Which one would you pick?']);
  assert.equal(await now().locator('.bp-ft span').first().innerText(), 'Glow & Co. Skin', 'her slides carry her working name');
  await now().locator('[data-bp=tone][data-id=Bold]').click(); await now().locator('.bp-tx').filter({hasText: 'I’m naming my business. Help me pick.'}).waitFor(); await look('post-11-bold');
  assert.equal(await now().locator('.bp-tx').last().innerText(), 'Which one would you book?');
  await now().locator('[data-bp=tone][data-id=Warm]').click(); await now().locator('.bp-tx').filter({hasText: /^I’m naming my business\.$/}).waitFor();
  await tap('I like it'); await title(/^Document the naming process$/, 'challenge-11');
  assert.equal(await now().locator('#bp-cp').innerText(), 'I’m naming my business.');
  assert.match(await now().innerText(), /Confidence challenge 11 of 47[\s\S]*Tell it like a story: the names you tried, and the one you keep coming back to\./);
  assert.equal(await now().locator('#bp-modes').count(), 1, 'on camera or voice only');
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-11');
  assert.match(await now().innerText(), /Lesson 12 · Days 15 to 30[\s\S]*Lesson 15 · Days 31 to 45[\s\S]*Lesson 45 · Days 76 to 90[\s\S]*Posting names\?\s+Do Lesson 12 first, so the web address and the handle are in your name\./);
  await tap('Save to My Content'); await title(/^It has a name to try\.$/, 'finish-11'); await tap('What’s next'); await closed();
  const eleven = (await plan(page)).ext.program;
  assert.equal(eleven.picks.nstyle, 1); assert.deepEqual(eleven.chal.name, {state: 'done', mode: 'video', on: D});
  assert.deepEqual(Object.keys(eleven.words).sort(), ['nm1', 'nm2', 'nm3']); assert.equal(eleven.words.nm2, 'Glow & Co. Skin');
  assert.equal(eleven.posts.name.lines.length, 7, 'her naming post is kept on her device');
  const out11 = await online(page);
  assert(!('words' in out11.ext.program), 'the names she typed stay on her device'); assert(!('practice_name' in out11.blanks), 'and so does her working name');
  assert.deepEqual(out11.ext.program.posts.name, {tone: 0, aud: 0});

  // Lesson 12. Her name is in her plan, so she is not asked again. The ideas are her own name, spelled small.
  assert.match(await stage.innerText(), /Lesson 12 of 47[\s\S]*Line up your name online[\s\S]*Your challenge: record your first voiceover/);
  await look('today-12');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/Get your name online before you print it anywhere/, 'hook-12');
  assert.match(await now().innerText(), /Lesson 12 · Domains, handles and digital ownership[\s\S]*Then your challenge: record your first voiceover/);
  await tap('Let’s go'); await title(/^Your name, online\.$/, 'ideas');
  const ideas = await now().innerText(), web = ['glowandcoskin.com'].concat(skin ? [] : ['glowandcoskinstudio.com'], ['theglowandcoskin.com']);
  assert.match(ideas, /Made from “Glow & Co\. Skin”, the name in your plan\. Nobody has looked these up\./);
  assert.equal(await now().locator('input').count(), 0, 'her name is in her plan: she is not asked again');
  assert.deepEqual(await now().locator('[data-bp=web-try] b').allInnerTexts(), web);
  assert.deepEqual(await now().locator('[data-bp=copy-idea] b').allInnerTexts(), ['@glowandcoskin', '@glow.and.co.skin', '@glow_and_co_skin']);
  assert.match(ideas, /Tap one\. The step in your plan opens with it typed in\.\s+What to look for\s+Short and easy to spell out loud\s+Close to your practice name\s+The \.com is available/i);
  // A check that is hers to make is an open circle, never a tick: nothing on these screens looks confirmed.
  assert.equal(await now().locator('.bp-ln.is-todo').count(), 3); assert.ok(!/✓/.test(await now().locator('.bp-ln.is-todo').first().innerText()));
  assert.match(ideas, /A handle is your name on social media\. The same one on every app makes you easy to find\./);
  assert.match(ideas, /You look them up\s+This app doesn’t look anything up\. A lookup can’t promise a name is free\. The company you buy it from tells you for sure\.\s+Check if it is taken\s+For a handle, search it in the app\. You know for sure when you make the account\./);
  assert.equal(await now().locator('a.bp-src').getAttribute('href'), 'https://lookup.icann.org/en', 'the lookup link is the guide’s own');
  await look('ideas');
  // An idea opens the app's own web address sheet above the module, with the idea typed in. The sheet saves it.
  const sheet = page.locator('.c-layer.is-sheet').last(), pickState = () => page.evaluate(() => window.MMCompanionHost.guide().sheet.tasks['step:domain-pick'].state);
  await now().locator('[data-bp=web-try]').first().click(); await sheet.locator('input[name=address]').waitFor();
  assert.equal(await sheet.locator('input[name=address]').inputValue(), 'glowandcoskin.com');
  assert.match(await sheet.innerText(), /Choose your web address[\s\S]*From My Menu\s*Glow & Co\. Skin/); await look('sheet-web-address');
  assert.equal(await pickState(), 'open', 'opening the sheet saves nothing');
  await sheet.locator('[data-domain=check]').click(); await sheet.locator('h3').filter({hasText: 'Check this address'}).waitFor(); await look('sheet-check');
  await sheet.locator('[data-domain=choose]').click(); await sheet.locator('h3').filter({hasText: 'Do you control this domain?'}).waitFor();
  assert.equal(await pickState(), 'done', 'the sheet saved her address in her plan');
  assert.equal(await page.evaluate(() => { const h = window.MMCompanionHost; return h.G.milestoneAnswers(h.guide(), 'step:domain-pick').questions.find(q => q.id === 'prompt-2').answer; }), 'glowandcoskin.com');
  await sheet.locator('[data-domain=later]').click(); await page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  // Back in the module: it reads her plan again. The ideas can be copied, and the next step of her plan is one tap away.
  await now().locator('[data-bp=web-open]').waitFor(); await look('ideas-picked');
  assert.match(await now().locator('[data-bp=web-open]').innerText(), /✓ You picked your web address\s+Next in your plan: buy the domain\./);
  assert.equal(await now().locator('[data-bp=web-try]').count(), 0); assert.equal(await now().locator('[data-bp=copy-idea]').count(), web.length + 3);
  await now().locator('[data-bp=web-open]').click(); await sheet.locator('h3').filter({hasText: 'Do you control this domain?'}).waitFor();
  await sheet.locator('[data-domain=later]').click(); await page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  await now().locator('[data-bp=web-open]').waitFor();

  await now().locator('.bp-foot .bp-btn').click(); await title(/^Make every account yours\.$/, 'own');   // the row above also says Next
  const mine = await now().innerText();
  assert.match(mine, /The rule\s+Bought in your own name, with your own login\.\s+Owning it in your own name keeps it yours whatever tools you change\./);
  assert.match(mine, /When someone helps you\s+✓\s+They sign in as you\. They don’t open the account in their own name\.\s+✓\s+You keep the login\. Change the password when the work is done\.\s+✓\s+A password never goes in a text or a note\. Lesson 13 gives it a safe place\./);
  assert.match(mine, /Your path sets up each account here\s+13\s+Business email and account security\s+Days 15 to 30\s+15\s+Setting up social media profiles\s+Days 31 to 45\s+39\s+Choosing booking software\s+Days 76 to 90\s+41\s+Websites and local search visibility\s+Days 76 to 90/i);
  assert.equal(await now().locator('input, textarea').count(), 0, 'nothing to type, and no password is asked');
  // Her first voiceover: it opens as a Reel, it teaches, and it never says her address or her handle.
  await tap('Now your first voiceover'); await title(/^We wrote your first voiceover\.$/, 'post-12');
  assert.equal(await now().locator('[data-bp=as][data-id=reel]').getAttribute('aria-pressed'), 'true');
  assert.match(await now().innerText(), /What to film\s+1\s+Your hands, typing\s+“Today I’m looking up my business name online\.”/);
  await now().locator('[data-bp=as][data-id=car]').click(); await now().locator('.bp-tx').first().waitFor(); await look('post-12-carousel');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['Today I’m looking up my business name online.', 'A web address is what people type to find you.', 'A handle is your name on social media.', 'I want the same name in both places.', 'And every account in my own name, with my own login.', 'One small thing at a time. That’s how I’m building this.']);
  assert(!/glowandco/.test(await now().innerText()), 'her voiceover never says the address');
  await tap('I like it'); await title(/^Record your first voiceover$/, 'challenge-12');
  assert.equal(await now().locator('[data-bp=chal-mode][aria-pressed=true]').innerText(), 'Voice only', 'her first voiceover starts on her voice');
  assert.match(await now().innerText(), /Confidence challenge 12 of 47[\s\S]*Your first voiceover\. Your voice, no face\. Read it like you’re telling a friend\./);
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-12');
  assert.match(await now().innerText(), /Lesson 13 · Days 15 to 30[\s\S]*Lesson 15 · Days 31 to 45[\s\S]*Lesson 41 · Days 76 to 90[\s\S]*Want to post it sooner\?/);
  await tap('Save to My Content'); await title(/^You know what’s yours to own\.$/, 'finish-12'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /My Business\s+Glow & Co\. Skin[\s\S]*Video · Lesson 11[\s\S]*Voice · Lesson 12[\s\S]*Help me pick a name\s+Saved for later on your path[\s\S]*My first voiceover\s+Saved for later on your path/); await look('business-after-12');
  const twelve = (await plan(page)).ext.program;
  assert.deepEqual(twelve.done, TEN.concat(['name', 'web'])); assert.deepEqual(twelve.chal.web, {state: 'done', mode: 'voice', on: D});
  assert.deepEqual(Object.keys(twelve.picks).filter(k => !/^(q\.cam|who|diff|leave|word[123]|nstyle)$/.test(k)), [], 'Lesson 12 keeps no answer of its own');
  // My Path: all of Phase 2 can be played, and her first voiceover lights the ladder.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'web');
  await reach(stage, 'web').then(() => stage.locator('[data-bp=lesson][data-id=web]').waitFor()); await look('path-phase-2');
  assert.match(await pathRows(stage), /11 · Naming your business\s+Challenge: document the naming process\s+Done[\s\S]*12 · Domains, handles and digital ownership\s+Challenge: record your first voiceover\s+Done/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  assert.equal(await stage.locator('.bp-ladder .is-on').filter({hasText: 'Lesson 12 · Your first voiceover'}).count(), 1);

  // A founder whose plan already has a name: Lesson 11 starts from it and never asks again.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 0}, 'Rosewater Skin'); await page.reload(); await stage.waitFor();
  await openModule('name'); await title(/A good name is easy to say and easy to spell/, 'hook-11-named'); await tap('Let’s go');
  await title(/^What kind of name feels like you\?$/, 'kind-named'); await tap('My own name'); await title(/^Type the names you’re thinking about\.$/, 'names-named');
  assert.match(await now().innerText(), /Your plan says: Rosewater Skin\. Keep it, or try others\./);
  assert.equal(await now().locator('[data-bp-n=nm1]').inputValue(), 'Rosewater Skin');
  assert.deepEqual(await now().locator('[data-bp=name-start]').allInnerTexts(), [what + ' by ' + first, first + ' ' + what + ' Studio', 'Studio ' + first], 'starts from her own first name');
  await tap('See them on your things'); await title(/^See it on your things\.$/, 'tryon-named');
  assert.match(await now().innerText(), /Here’s how it looks\.[\s\S]*✓ It’s your working name\. It’s in your plan now\./);
  assert.equal(await now().locator('[data-bp=name-at]').count(), 0); assert.equal(await now().locator('[data-bp=name-use]').count(), 0);
  assert.match(await now().locator('.bp-try.is-profile').innerText(), /Your one line goes here\./, 'no line is invented before Lesson 09');
  await tap('Make it a post'); await title(/^We wrote your naming post\.$/, 'post-11-named');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['I’m naming my business.', 'Right now I’m calling it Rosewater Skin.', 'My test: easy to say, easy to spell.', 'Say it out loud. Would you remember it?']);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder with no name at all: nothing is invented for her, and both modules still work.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 0}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await openModule('name'); await title(/A good name is easy to say and easy to spell/, 'hook-11-bare'); await tap('Let’s go');
  await title(/^What kind of name feels like you\?$/, 'kind-bare'); await tap('A feeling'); await title(/^Type the names you’re thinking about\.$/, 'names-bare');
  assert.equal(await now().locator('[data-bp=name-start]').count(), 0, 'no words picked yet, so no start is made up');
  await tap('I don’t have a name yet'); await title(/^No name yet\. That’s fine\.$/, 'tryon-bare');
  assert.match(await now().innerText(), /Names show up in the car and in the shower\.[\s\S]*Three quick tests[\s\S]*Before you print it/);
  await tap('Next'); await title(/^We wrote your naming post\.$/, 'post-11-bare');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['I’m naming my business.', 'I don’t have the name yet.', 'My test: easy to say, easy to spell.', 'What would you call a place like mine?']);
  await page.locator('.bp-flow .c-x').click(); await closed();
  // Lesson 12 with no name: she types one here. The ideas follow as she types, accents and all, and nothing reaches her plan.
  await openModule('web'); await title(/Get your name online before you print it anywhere/, 'hook-12-bare'); await tap('Let’s go'); await title(/^Your name, online\.$/, 'ideas-bare');
  assert.match(await now().innerText(), /Made from your name\. Type one to try\. Nobody has looked these up\.[\s\S]*Type a name, and your ideas show up here\./);
  await now().locator('[data-bp-n=nm1]').fill('Café Élan'); await now().locator('[data-bp=web-try]').first().waitFor();
  assert.deepEqual(await now().locator('[data-bp=web-try] b').allInnerTexts(), ['cafeelan.com', 'cafeelan' + (skin ? 'skin' : 'studio') + '.com', 'thecafeelan.com']);
  assert.deepEqual(await now().locator('[data-bp=copy-idea] b').allInnerTexts(), ['@cafeelan', '@cafe.elan', '@cafe_elan']);
  await look('ideas-typed');
  // She leaves the sheet without choosing: nothing is saved. Another idea replaces the one waiting in the sheet.
  await now().locator('[data-bp=web-try]').first().click(); await sheet.locator('input[name=address]').waitFor();
  assert.equal(await sheet.locator('input[name=address]').inputValue(), 'cafeelan.com');
  await sheet.locator('[data-domain=later]').click(); await page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  assert.equal(await pickState(), 'open'); assert.equal(await now().locator('[data-bp=web-try]').count(), 3);
  await now().locator('[data-bp=web-try]').nth(2).click(); await sheet.locator('input[name=address]').waitFor();
  assert.equal(await sheet.locator('input[name=address]').inputValue(), 'thecafeelan.com');
  await sheet.locator('[data-domain=later]').click(); await page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const bare = await plan(page);
  assert.equal(bare.blanks.practice_name, undefined, 'Lesson 12 never names her business'); assert.equal(bare.ext.program.words.nm1, 'Café Élan');
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  await page.close();
}

/* Lessons 13 and 14 (Build 309). 13: where her business email lives is her plan's own decision, with her plan's own
   prices and steps; her address ideas come from the web address in her plan; no password is ever asked for. 14: her kit
   is the colors already in her plan, how her name is written is one tap, and her first design is a picture made on her
   device. */
async function walkH(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 12: her look (her plan's own decision), her three words, her one line and her working name.
  const seed = (done, picks, name, feel) => page.evaluate(([day, done, picks, name, feel]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (feel) plan = h.G.choose(plan, K, 'dec:brand-feel', feel, day); if (name) plan = h.G.setBlank(plan, K, 'practice_name', name); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, feel]);
  const TWELVE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web'];
  await seed(TWELVE, {'q.cam': 0, who: 1, diff: 0, leave: 1, word1: 0, word2: 1, word3: 2, nstyle: 1}, 'Glow & Co. Skin', 'luxe');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 4 of 12 · Establish your presence[\s\S]*Lesson 13 of 47[\s\S]*Give your business its own inbox[\s\S]*Your challenge: explain your latest milestone/);
  await look('today-13');
  const first = await page.evaluate(() => window.MMCompanionHost.firstName()), me = first.toLowerCase();
  const openModule = async id => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, id); await stage.locator('[data-bp=lesson][data-id=' + id + ']').click(); };
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const taskState = id => page.evaluate(id => { const t = window.MMCompanionHost.guide().sheet.tasks[id]; return t ? t.state : ''; }, id);
  const stepTitle = id => page.evaluate(id => window.MMCompanionHost.knowledge.steps.find(s => s.id === id).title, id);
  // Where her email lives, as her plan holds it: the decision, what Money counts a month, and the steps on her road.
  const mail = () => page.evaluate(() => { const h = window.MMCompanionHost, g = h.guide(), dec = g.areas.flatMap(a => a.decisions || []).find(d => d.id === 'dec:email');
    return {status: dec.status, chosen: dec.chosen ? dec.chosen.option : '', monthly: g.money.monthlyPlan, steps: Object.keys(g.sheet.tasks).filter(k => /^step:(google-create|ms-create|email-own|email-phone)$/.test(k)).sort()}; });
  assert.deepEqual(await mail(), {status: 'open', chosen: '', monthly: 0, steps: []}, 'her plan has no business email yet');
  const opts = await page.evaluate(() => { const h = window.MMCompanionHost; return h.knowledge.decisions.find(d => d.id === 'dec:email').options.map(o => ({id: o.id, label: o.label, bestIf: o.bestIf, price: o.price, on: h.fmt(o.priceCheckedOn, 'long'), link: o.link, points: o.points})); });
  assert.deepEqual(opts.map(o => o.id), ['google', 'microsoft']);

  // Lesson 13. First the plan's own question about the email she uses today, then the plan's own decision.
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Your business needs its own inbox\.$/, 'hook-13');
  assert.match(await now().innerText(), /Lesson 13 · Business email and account security[\s\S]*Then your challenge: explain your latest milestone/);
  await tap('Let’s go'); await title(/^Which email do you use today\?$/, 'mail-today');
  assert.equal(await now().locator('h1').innerText(), await page.evaluate(() => window.MMCompanionHost.guide().blanks.find(b => b.id === 'email_today').ask), 'the question is her plan’s own');
  assert.deepEqual(await now().locator('[data-bp=mail-today]').allInnerTexts(), ['Gmail', 'Outlook', 'Something else']);
  await tap('Gmail'); await title(/^Where will your business email live\?$/, 'mail-cards');
  assert.equal((await plan(page)).blanks.email_today, 'gmail', 'her answer is in her plan, so no screen asks it again');
  assert.equal(await now().locator('.bp-kind').count(), 3);
  for (const o of opts) {
    const card = await now().locator('.bp-kind[data-kind=' + o.id + ']').innerText();
    [o.label, o.bestIf, o.price, 'Advertised price, checked ' + o.on + '. Confirm before you pay.'].concat(o.points).forEach(x => assert(card.includes(x), o.id + ' shows her plan’s own words: ' + x));
    assert.equal(await now().locator('.bp-kind[data-kind=' + o.id + '] a.bp-src').getAttribute('href'), o.link, 'the link is the guide’s own');
  }
  assert.match(await now().locator('.bp-kind[data-kind=google]').innerText(), /You use Gmail today, so we lean Google\./);
  assert.equal(await now().locator('.bp-kind .bp-k').count(), 1, 'one lean, from her answer');
  assert.match(await now().locator('.bp-kind[data-kind=other]').innerText(), /I use something else\s+you@yourpractice\.com, not a free address\./);
  assert.equal(await now().locator('.bp-foot .bp-btn').count(), 0); assert.equal(await now().locator('.bp-foot .bp-link').innerText(), 'I’m still deciding');
  assert.deepEqual(await mail(), {status: 'open', chosen: '', monthly: 0, steps: []}, 'looking picks nothing');
  // Her tap is the plan's own choice: its steps land on her road and Money counts its monthly price, once.
  await now().locator('[data-bp=mail-pick][data-id=google]').click(); await now().locator('#bp-mail-said').waitFor();
  const cost = await page.evaluate(() => { const h = window.MMCompanionHost, n = h.guide().shop.needs.find(x => x.id === 'email'); return [n.cost.monthly, h.money(n.cost.monthly), n.cost.kind]; });
  assert(cost[0] > 0 && cost[2] === 'listed', 'the price is an advertised one from her plan');
  assert.deepEqual(await mail(), {status: 'made', chosen: 'google', monthly: cost[0], steps: ['step:email-phone', 'step:google-create']});
  assert.equal(await now().locator('#bp-mail-said').innerText(), '✓ It’s in your plan. Its steps are on your road. Money counts ' + cost[1] + ' a month for it, at the advertised price.');
  assert.equal(await now().locator('[data-bp=mail-pick][data-id=google]').innerText(), '✓ In your plan');
  assert.match(await now().innerText(), /Your plan says: Google Workspace\. Keep it, or tap another\./);
  // She can change her mind. Something else brings its own steps and nothing to Money; back again counts the price once.
  await now().locator('[data-bp=mail-pick][data-id=other]').click(); await now().locator('[data-bp=mail-pick][data-id=other][aria-pressed=true]').waitFor();
  assert.deepEqual(await mail(), {status: 'made', chosen: 'other', monthly: 0, steps: ['step:email-own', 'step:email-phone']});
  assert.equal(await now().locator('#bp-mail-said').innerText(), '✓ It’s in your plan. Its steps are on your road.');
  await now().locator('[data-bp=mail-pick][data-id=google]').click(); await now().locator('[data-bp=mail-pick][data-id=google][aria-pressed=true]').waitFor();
  assert.deepEqual(await mail(), {status: 'made', chosen: 'google', monthly: cost[0], steps: ['step:email-phone', 'step:google-create']});
  await look('mail-picked');

  // Her address. Her plan has no web address yet, so the ideas say they come from an idea, and nothing is said to exist.
  await next(); await title(/^Your address, at your own name\.$/, 'address-idea');
  const idea = await now().innerText();
  assert.match(idea, /Made from glowandcoskin\.com, an idea from Lesson 12\. Your plan has no web address yet\./);
  assert.deepEqual(await now().locator('[data-bp=copy-idea] b').allInnerTexts(), ['hello@glowandcoskin.com', me + '@glowandcoskin.com', 'book@glowandcoskin.com']);
  assert.match(idea, /One inbox is plenty to start\. Pick the one you’d say out loud\.\s+Nobody has set these up\. You make the address when you open your account\./);
  assert.equal(await now().locator('#bp-sign').innerText(), first + '\nGlow & Co. Skin', 'her signature holds only what her plan knows');
  assert.match(idea, /Add your phone and your booking link when you have them\./);
  // The checks for her new account are her road's own, and hers to make: open circles, never ticks.
  const asks = await page.evaluate(() => window.MMCompanionHost.knowledge.steps.find(s => s.id === 'step:google-create').assist.asks);
  assert.deepEqual((await now().locator('.bp-ln.is-todo').allInnerTexts()).map(x => x.trim()), asks); assert.equal(asks.length, 3);
  assert.equal(await now().locator('input, textarea').count(), 0, 'nothing to type, and no password is asked');
  // The plan's own web address sheet opens above the module and saves her address. The module reads it back.
  assert.match(await now().locator('[data-bp=web-open]').innerText(), new RegExp((await stepTitle('step:domain-pick')).replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + '\\s+The step in your plan'));
  await now().locator('[data-bp=web-open]').click(); await sheet.locator('input[name=address]').waitFor();
  await sheet.locator('input[name=address]').fill('glowandcoskin.com'); await sheet.locator('[data-domain=check]').click();
  await sheet.locator('[data-domain=choose]').click(); await sheet.locator('h3').filter({hasText: 'Do you control this domain?'}).waitFor();
  assert.equal(await taskState('step:domain-pick'), 'done');
  await sheet.locator('[data-domain=later]').click(); await noSheet();
  await now().getByText('Made from glowandcoskin.com, the web address in your plan.').waitFor(); await look('address');
  assert.equal(await now().locator('[data-bp=web-open]').count(), 0);
  assert.equal(await now().locator('#bp-sign').innerText(), first + '\nGlow & Co. Skin\nhello@glowandcoskin.com');
  await now().locator('[data-bp=copy-sign]').click(); await page.getByText('Signature copied').waitFor();
  assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n'), first + '\nGlow & Co. Skin\nhello@glowandcoskin.com');   // Windows hands lines back its own way
  await now().locator('[data-bp=copy-idea]').nth(2).click();
  await page.waitForFunction(() => navigator.clipboard.readText().then(t => t === 'book@glowandcoskin.com'));

  // Account safety: one tap for where her passwords will live, three plain habits, and her plan's own steps.
  await next(); await title(/^Where will your passwords live\?$/, 'passwords');
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), DATA.SAFE.map(x => x[0]));
  assert.match(await now().innerText(), /Pick one\. This app never asks for a password\./);
  await tap('A notebook that stays at home'); await title(/^Lock the door behind you\.$/, 'lock');
  const lock = await now().innerText();
  assert.match(lock, /Three habits\s+1\s+A long password you use nowhere else\.\s+2\s+Two-step sign-in, turned on\.\s+3\s+Backup codes on paper, somewhere safe at home\./);
  assert(/Where your passwords live\s+A notebook that stays at home\s/.test(lock) && lock.includes(DATA.SAFE[2][1]), 'her tap, with its one plain tip');
  assert.match(lock, /This app never asks for a password\. It keeps none\./);
  assert.match(lock, /Your path comes back to it here\s+15\s+Setting up social media profiles\s+Days 31 to 45\s+39\s+Choosing booking software\s+Days 76 to 90\s+42\s+Policies, forms and client communication\s+Days 76 to 90/i);
  assert.equal(await now().locator('input, textarea').count(), 0, 'nothing to type, and no password is asked');
  const road = await page.evaluate(() => { const h = window.MMCompanionHost, t = h.guide().sheet.tasks; return ['step:domain-buy', 'step:google-create', 'step:email-phone', 'step:email-baa'].filter(id => t[id]).map(id => h.knowledge.steps.find(s => s.id === id).title); });
  assert(road.length >= 3, 'her road has the web address step and her email steps');
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), road, 'the steps are her road’s own, in its order');
  assert.deepEqual([...new Set(await now().locator('.bp-idea span').allInnerTexts())], ['Open ›']);
  // A step opens the plan's own task sheet above the module. Finished there, it is finished here: one plan, no second list.
  const phone = await stepTitle('step:email-phone');
  await now().locator('[data-bp=plan-step]').filter({hasText: phone}).click(); await sheet.getByText(phone).first().waitFor(); await look('sheet-step');
  assert.equal(await taskState('step:email-phone'), 'open', 'opening the sheet finishes nothing');
  await sheet.locator('button').filter({hasText: /^Yes$/}).click(); await sheet.getByText('Step complete.').waitFor();
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  await now().locator('.bp-idea').filter({hasText: phone}).filter({hasText: '✓ Done'}).waitFor(); await look('lock-step-done');
  assert.equal(await taskState('step:email-phone'), 'done');

  // Her milestone post explains the newest thing that is true in her plan, and never prints her address.
  await tap('Now your milestone'); await title(/^We wrote your milestone post\.$/, 'post-13');
  const role = await page.evaluate(() => window.MMCompanionHost.answers().role);
  const stageLine = ['esthetician', 'rn', 'np', 'md', 'pa'].includes(role) ? 'I have my license. Now I’m building the rest.' : 'I’m not open yet. I’m building it one step at a time.';
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['A small milestone this week.', 'I chose where my business email will live.', 'It’s a small thing. Now every message about my business has one home.', 'I’m keeping every account in my own name, with my own login.', stageLine, 'What small thing did you finish this week?']);
  assert(!/glowandco|@|Google|\$/.test((await now().locator('.bp-tx').allInnerTexts()).join(' ')), 'her post names no address, no provider and no price');
  await tap('Bold'); await now().locator('.bp-tx').first().filter({hasText: /^A milestone this week\.$/}).waitFor();
  assert.equal(await now().locator('.bp-tx').last().innerText(), 'What’s your next small win?');
  await tap('Warm'); await now().locator('.bp-tx').first().filter({hasText: 'A small milestone this week.'}).waitFor();
  await tap('I like it'); await title(/^Explain your latest milestone$/, 'challenge-13');
  assert.match(await now().innerText(), /Confidence challenge 13 of 47[\s\S]*One milestone, in your own words\. What you did, and why it matters to you\.[\s\S]*This app doesn’t record or keep it/);
  assert.equal(await now().locator('[data-bp=chal-mode][aria-pressed=true]').innerText(), 'On camera');
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-13');
  assert.match(await now().innerText(), /Lesson 15 · Days 31 to 45[\s\S]*Lesson 39 · Days 76 to 90[\s\S]*Lesson 42 · Days 76 to 90[\s\S]*Want to post it sooner\?/);
  await tap('Save to My Content'); await title(/^You know how to lock it up\.$/, 'finish-13'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /My Business\s+Glow & Co\. Skin[\s\S]*Video · Lesson 13[\s\S]*My latest milestone\s+Saved for later on your path/); await look('business-after-13');
  const thirteen = (await plan(page)).ext.program;
  assert.deepEqual(thirteen.done, TWELVE.concat(['inbox'])); assert.equal(thirteen.picks.safe, 2); assert.deepEqual(thirteen.chal.inbox, {state: 'done', mode: 'video', on: D});
  assert.deepEqual(Object.keys(thirteen.picks).filter(k => !/^(q\.cam|who|diff|leave|word[123]|nstyle|safe)$/.test(k)), [], 'Lesson 13 keeps one tap of its own: where her passwords live');
  assert(!/@|glowandco/.test(JSON.stringify(thirteen)), 'no address is kept in her program');
  const out13 = await online(page);
  assert.equal(out13.ext.program.words, undefined); assert(!/@/.test(JSON.stringify(out13.ext.program)));

  // Lesson 14. Her kit is the look already in her plan: four colors, each with a plain job, and a code to copy.
  await dock('Today'); await stage.getByText('Lesson 14 of 47').waitFor();
  assert.match(await stage.innerText(), /Lesson 14 of 47[\s\S]*Build your brand kit[\s\S]*Your challenge: create your first branded design/); await look('today-14');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^A few colors and two fonts\. That’s a brand\.$/, 'hook-14');
  assert.match(await now().innerText(), /Lesson 14 · Canva, colors, fonts and visual identity[\s\S]*Then your challenge: create your first branded design/);
  await tap('Let’s go'); await title(/^Your brand kit$/, 'kit');
  const palette = () => page.evaluate(() => { const b = window.MMCompanionHost.guide().brand, p = b.palettes.find(x => x.chosen); return p ? p.colors : []; });
  const luxe = await palette(); assert.equal(luxe.length, 4);
  assert.match(await now().innerText(), /From your plan: soft luxury\. Tap a color to copy its code\./);
  assert.deepEqual(await now().locator('[data-bp=copy-code] b').allInnerTexts(), luxe); assert.deepEqual(await now().locator('[data-bp=copy-code] small').allInnerTexts(), ['Background', 'Soft touch', 'Accent', 'Words']);
  assert.match(await now().innerText(), /How to use them\s+Mostly your background color\. A little of your accent\. Your words in the darkest one\./);
  assert.match(await now().innerText(), /Your path uses this kit here\s+15\s+Complete your public profile\s+Days 31 to 45 · a confidence challenge\s+18\s+Canva carousels and educational content\s+Days 31 to 45\s+41\s+Create a simple landing page\s+Days 76 to 90 · a confidence challenge/i);
  await now().locator('[data-bp=copy-code]').nth(2).click(); await page.getByText('Copied ' + luxe[2]).waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), luxe[2]);
  // Another look is the same tap as Lesson 10: her plan's own Branding decision. The kit follows, and nothing else is kept.
  assert.equal(await now().locator('.bp-kind').count(), 0);
  await tap('Try another look'); await now().locator('.bp-kind').nth(2).waitFor(); assert.equal(await now().locator('.bp-kind').count(), 3); await look('kit-looks');
  await now().locator('[data-bp=feel][data-id=calm]').click(); await now().locator('[data-bp=kit-looks]').waitFor();
  assert.equal((await plan(page)).decisions['dec:brand-feel'].option, 'calm');
  const calm = await palette(); assert.notDeepEqual(calm, luxe); assert.deepEqual(await now().locator('[data-bp=copy-code] b').allInnerTexts(), calm);
  await tap('Try another look'); await now().locator('[data-bp=feel][data-id=luxe]').click(); await now().locator('[data-bp=kit-looks]').waitFor();
  assert.deepEqual(await now().locator('[data-bp=copy-code] b').allInnerTexts(), luxe);

  // How her name is written: one tap of three, shown in her own name.
  await next(); await title(/^How should your name be written\?$/, 'lettering');
  assert.deepEqual(await now().locator('.bp-type span').allInnerTexts(), DATA.TYPE.map(t => t[0]));
  assert.deepEqual(await now().locator('.bp-type b').allInnerTexts(), ['Glow & Co. Skin', 'GLOW & CO. SKIN', 'Glow & Co. Skin']);
  assert.deepEqual(await now().locator('.bp-type b').evaluateAll(list => list.map(el => getComputedStyle(el).fontStyle)), ['normal', 'normal', 'italic']);
  await tap('Quiet and elegant'); await title(/^Your first design$/, 'design');
  // Her first design: her name, her one line, her three words, in the colors of her plan.
  const design = now().locator('#bp-design');
  assert.match(await design.getAttribute('class'), /is-post is-italic/);
  assert.match(await design.innerText(), /^Glow & Co\. Skin\s+I’m building a place where busy moms feel cared for\.\s+CALM · WARM · CLEAN$/);
  const rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')', bytes = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  assert.deepEqual(await design.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]), [rgb(luxe[0]), rgb(luxe[3])], 'the design wears the look from her plan');
  const kit = await now().innerText();
  assert.match(kit, /Your kit, for Canva\s+A\s+Cormorant Garamond\s+Your name\. Quiet and elegant\.\s+a\s+Plus Jakarta Sans\s+Everything else\./);
  assert(kit.replace(/\s+/g, ' ').includes(luxe.join(' · ') + ' Your colors.'), 'her codes, in one line to copy from');
  assert.match(kit, /Both fonts are free Google Fonts\. Search the name in Canva or any design tool\. Not there\? Pick the closest one\./);
  assert.deepEqual(await page.evaluate(() => ['"Cormorant Garamond"', '"Plus Jakarta Sans"'].map(f => /Cormorant|Jakarta/.test(getComputedStyle(document.querySelector(f.includes('Cormorant') ? '.bp-flow h1' : '.bp-flow .bp-m')).fontFamily))), [true, true], 'the two fonts it names are the two this screen is set in');
  // It becomes a picture on her device: a portrait post, 1080 by 1350, painted in her background color.
  const pixel = (png, x, y) => page.evaluate(async ([b64, x, y]) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return Array.from(g.getImageData(x, y, 1, 1).data.slice(0, 3)); }, [png.toString('base64'), x, y]);
  const [file] = await Promise.all([page.waitForEvent('download'), tap('Save it as a picture')]);
  assert.equal(file.suggestedFilename(), 'my-first-design.png');
  const png = fs.readFileSync(await file.path());
  assert.equal(png.slice(1, 4).toString(), 'PNG'); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]); assert(png.length > 12000, 'her name and her words are drawn in');
  assert.deepEqual(await pixel(png, 12, 12), bytes(luxe[0]));
  if (shots) fs.writeFileSync(path.join(shots, 'H-my-first-design-' + width + '.png'), png);
  await now().locator('[data-bp=design-save]').filter({hasText: 'Save it again'}).waitFor(); await look('design-saved');
  assert.equal(await now().locator('.bp-foot .bp-btn').innerText(), 'Make it a post');
  // The same kit as a profile picture: her initials, square, in her darkest color.
  await tap('A profile picture'); await now().locator('#bp-design.is-mark').waitFor(); await look('design-profile');
  assert.equal(await design.innerText(), 'GC');
  assert.deepEqual(await design.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]), [rgb(luxe[3]), rgb(luxe[0])]);
  const [mark] = await Promise.all([page.waitForEvent('download'), tap('Save it again')]);
  assert.equal(mark.suggestedFilename(), 'my-profile-picture.png');
  const sq = fs.readFileSync(await mark.path());
  assert.deepEqual([sq.readUInt32BE(16), sq.readUInt32BE(20)], [1080, 1080]); assert.deepEqual(await pixel(sq, 12, 12), bytes(luxe[3]));
  if (shots) fs.writeFileSync(path.join(shots, 'H-my-profile-picture-' + width + '.png'), sq);
  await tap('A post'); await now().locator('#bp-design.is-post').waitFor();

  await tap('Make it a post'); await title(/^We wrote your post\.$/, 'post-14');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['I made my first design today.', 'These are my colors.', 'This is how I write my name.', 'A few colors and one or two fonts. That’s all a brand needs to start.', 'It’s small. But it finally looks like mine.', 'What does it make you feel when you see it?']);
  await tap('I like it'); await title(/^Create your first branded design$/, 'challenge-14');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'a design has no camera or voice choice');
  assert.match(await now().innerText(), /Confidence challenge 14 of 47[\s\S]*Make one yourself, with your codes and your lettering\. Or keep the one we made\. Both count\.[\s\S]*Open Canva, or any design tool\.[\s\S]*Make one square with your colors and your lettering\. Save it to your phone\./);
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-14');
  assert.match(await now().innerText(), /Lesson 15 · Days 31 to 45[\s\S]*Lesson 18 · Days 31 to 45[\s\S]*Lesson 41 · Days 76 to 90/);
  await tap('Save to My Content'); await title(/^It looks like yours now\.$/, 'finish-14'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Video · Lesson 13[\s\S]*Design · Lesson 14[\s\S]*My latest milestone\s+Saved for later on your path[\s\S]*My first design\s+Saved for later on your path/); await look('business-after-14');
  const fourteen = (await plan(page)).ext.program;
  assert.deepEqual(fourteen.done, TWELVE.concat(['inbox', 'kit'])); assert.equal(fourteen.picks.letters, 2); assert.deepEqual(fourteen.chal.kit, {state: 'done', mode: 'photo', on: D});
  assert(!Object.keys(fourteen.picks).some(k => /feel|look|color|font/.test(k)) && !/#[0-9A-Fa-f]{6}/.test(JSON.stringify(fourteen)), 'her colors live in her plan’s own decision, never a second time in her program');
  assert.equal((await plan(page)).decisions['dec:brand-feel'].option, 'luxe');
  // My Path: all eight of Phase 2 can be played, and these two are done.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'kit');
  await reach(stage, 'kit').then(() => stage.locator('[data-bp=lesson][data-id=kit]').waitFor()); await look('path-phase-2');
  assert.match(await pathRows(stage), /13 · Business email and account security\s+Challenge: explain your latest milestone\s+Done[\s\S]*14 · Canva, colors, fonts and visual identity\s+Challenge: create your first branded design\s+Done/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  // Back in Lesson 13 her plan already has the answer: no question, and her choice is shown as her plan's.
  await reach(stage, 'inbox').then(() => stage.locator('[data-bp=lesson][data-id=inbox]').click()); await title(/^Your business needs its own inbox\.$/, 'hook-13-again'); await tap('Let’s go');
  await title(/^Where will your business email live\?$/, 'mail-again');
  assert.match(await now().innerText(), /Your plan says: Google Workspace\. Keep it, or tap another\./); assert.equal(await now().locator('[data-bp=mail-today]').count(), 0);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder with her own colors (the Branding screen) and a long name: the colors are shown as they are, never used
  // to paint her design, and her name is never cut short.
  const LONG = 'The Quiet Rosewater Skin and Wellness Studio of Northampton';
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(([day, name]) => { const h = window.MMCompanionHost, K = h.knowledge; h.change(p => h.G.setProgram(h.G.setBlank(h.G.setBrandColors(h.G.choose(p, K, 'dec:brand-feel', 'other', day), K, ['#562B40', '#AFB59B', '#F4E9DC']), K, 'practice_name', name), K, {startedOn: day, done: ['intro'], picks: {'q.cam': 0}}), true); }, [D, LONG]);
  await page.reload(); await stage.waitFor();
  await openModule('kit'); await title(/^A few colors and two fonts\. That’s a brand\.$/, 'hook-14-own'); await tap('Let’s go'); await title(/^Your brand kit$/, 'kit-own');
  assert.match(await now().innerText(), /Your own colors, from your plan\. Tap one to copy its code\./);
  assert.deepEqual(await now().locator('[data-bp=copy-code] b').allInnerTexts(), ['#562B40', '#AFB59B', '#F4E9DC']); assert.deepEqual(await now().locator('[data-bp=copy-code] small').allInnerTexts(), ['Color 1', 'Color 2', 'Color 3']);
  await next(); await title(/^How should your name be written\?$/, 'lettering-own'); await tap('Clean and modern'); await title(/^Your first design$/, 'design-own');
  assert.equal(await design.getAttribute('style'), null, 'her own colors are shown, never used to paint the design'); assert.equal(await design.locator('.bp-sw i').count(), 3);
  assert.equal(await design.locator('b').innerText(), LONG.toUpperCase(), 'her whole name is there');
  assert.match(await now().innerText(), /A\s+Plus Jakarta Sans\s+Your name\. Clean and modern\.\s+a\s+Plus Jakarta Sans\s+Everything else\./);
  const [own] = await Promise.all([page.waitForEvent('download'), tap('Save it as a picture')]);
  const ownPng = fs.readFileSync(await own.path()); assert.deepEqual([ownPng.readUInt32BE(16), ownPng.readUInt32BE(20)], [1080, 1350]);
  if (shots) fs.writeFileSync(path.join(shots, 'H-long-name-own-colors-' + width + '.png'), ownPng);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder with nothing yet: no look, no name, no words, no web address. Nothing is invented, and both modules still work.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 0}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await openModule('kit'); await title(/^A few colors and two fonts\. That’s a brand\.$/, 'hook-14-bare'); await tap('Let’s go'); await title(/^Your brand kit$/, 'kit-bare');
  assert.match(await now().innerText(), /Your plan has no look yet\. Tap the one you lean toward\./);
  assert.equal(await now().locator('[data-bp=copy-code]').count(), 0); assert.equal(await now().locator('.bp-kind').count(), 3);
  assert.equal(await now().locator('.bp-foot .bp-btn').count(), 0);
  await tap('I’m still exploring'); await title(/^How should your name be written\?$/, 'lettering-bare');
  assert.deepEqual(await now().locator('.bp-type b').allInnerTexts(), ['Your Name', 'YOUR NAME', 'Your Name']);
  await tap('Soft and classic'); await title(/^Your first design$/, 'design-bare');
  assert.match(await now().innerText(), /Your plan has no name yet\. Lesson 11 gives it one\./);
  assert.equal(await design.innerText(), 'Something new'); assert.equal(await design.getAttribute('style'), null);
  assert((await plan(page)).decisions['dec:brand-feel'] === undefined, 'still exploring writes nothing to her plan');
  const [bare] = await Promise.all([page.waitForEvent('download'), tap('Save it as a picture')]);
  assert.equal(bare.suggestedFilename(), 'my-first-design.png');
  await tap('Make it a post'); await title(/^We wrote your post\.$/, 'post-14-bare');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['I made my first design today.', 'This is my lettering.', 'A few colors and one or two fonts. That’s all a brand needs to start.', 'It’s small. But it finally looks like mine.', 'What does it make you feel when you see it?']);
  await page.locator('.bp-flow .c-x').click(); await closed();
  // Lesson 13 with nothing decided: she can skip the question and keep deciding. Nothing reaches her plan or Money.
  await openModule('inbox'); await title(/^Your business needs its own inbox\.$/, 'hook-13-bare'); await tap('Let’s go'); await title(/^Which email do you use today\?$/, 'mail-today-bare');
  await tap('Skip this'); await title(/^Where will your business email live\?$/, 'mail-cards-bare');
  assert.equal(await now().locator('.bp-kind .bp-k').count(), 0, 'no answer, so no lean');
  await tap('I’m still deciding'); await title(/^Your address, at your own name\.$/, 'address-bare');
  assert.match(await now().innerText(), /Your plan has no web address yet\. Pick one, and your addresses show up here\./);
  assert.equal(await now().locator('[data-bp=copy-idea]').count(), 0); assert.equal(await now().locator('#bp-sign').count(), 0); assert.equal(await now().locator('.bp-ln.is-todo').count(), 0);
  await next(); await title(/^Where will your passwords live\?$/, 'passwords-bare'); await tap('I’m not sure yet'); await title(/^Lock the door behind you\.$/, 'lock-bare');
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), [await stepTitle('step:domain-pick')], 'her road shows the step she is really on');
  assert.match(await now().innerText(), /Pick where your email lives, and its steps land here too\./);
  await tap('Now your milestone'); await title(/^We wrote your milestone post\.$/, 'post-13-bare');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['A small milestone this week.', 'I started.', 'It’s a small thing. It’s also the hardest one.', stageLine, 'What small thing did you finish this week?']);
  const untouched = await plan(page);
  assert.equal(untouched.decisions['dec:email'], undefined); assert.equal(untouched.blanks.email_today, undefined);
  assert.deepEqual(await mail(), {status: 'open', chosen: '', monthly: 0, steps: []});
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/password:|enter your password|type your password/i.test(words), 'no password is asked for');
  await page.close();
}

/* Lesson 15: her profile, put together from what she already made. */
async function walkI(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  const seed = (done, picks, name, feel) => page.evaluate(([day, done, picks, name, feel]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (feel) plan = h.G.choose(plan, K, 'dec:brand-feel', feel, day); if (name) plan = h.G.setBlank(plan, K, 'practice_name', name); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, feel]);
  // She has finished Phases 1 and 2: who she helps (busy moms), how they leave (cared for), where they spend time
  // (Instagram), her look, her lettering and her working name.
  const FOURTEEN = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit'];
  await seed(FOURTEEN, {'q.cam': 0, who: 1, where: 0, diff: 0, leave: 1, word1: 0, word2: 1, word3: 2, nstyle: 1, letters: 0}, 'Glow & Co. Skin', 'luxe');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 4 of 12 · Establish your presence[\s\S]*Lesson 15 of 47[\s\S]*Set up your profile[\s\S]*Your challenge: complete your public profile/);
  await look('today-15');
  const first = await page.evaluate(() => window.MMCompanionHost.firstName());
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const luxe = await page.evaluate(() => { const b = window.MMCompanionHost.guide().brand, p = b.palettes.find(x => x.chosen); return p ? p.colors : []; });
  const rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')', bytes = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const pixel = (png, x, y) => page.evaluate(async ([b64, x, y]) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return Array.from(g.getImageData(x, y, 1, 1).data.slice(0, 3)); }, [png.toString('base64'), x, y]);
  const copied = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');   // Windows hands lines back its own way
  assert.equal(luxe.length, 4);

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Your profile is your front door\.$/, 'hook-15');
  assert.match(await now().innerText(), /Lesson 15 · Setting up social media profiles[\s\S]*You leave with: your profile, ready to paste: your name, your handle, your bio and your picture[\s\S]*Then your challenge: complete your public profile/);
  // One tap: where she starts. Her client card already said where her people are.
  await tap('Let’s go'); await title(/^Where will you start\?$/, 'app');
  assert.match(await now().innerText(), /From your client card: Instagram\. One profile done well beats three half done\./);
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), DATA.PICKS.app);
  await tap('Instagram'); await title(/^Your bio$/, 'bio');
  // Her bio is built from what she already said: her title (she holds a license), who she helps and how they leave,
  // and that she is building. Nothing says she is open.
  const MADE = 'Nurse practitioner.\nFor busy moms who want to feel cared for.\nBuilding Glow & Co. Skin, one step at a time.';
  const box = now().locator('#bp-bio');
  assert.equal(await box.inputValue(), MADE);
  assert.match(await now().innerText(), new RegExp('Built from your answers\\. Change any word\\.[\\s\\S]*' + MADE.length + ' characters\\. Every app has its own limit\\. If it says too long, cut the last line\\.'));
  assert.equal(await now().locator('#bp-bio-fresh').isVisible(), false, 'nothing to start again from yet');
  assert.match(await now().innerText(), /What a good bio says\s+✓\s+Who you help\s+✓\s+How they’ll feel\s+✓\s+That you’re building it now/);
  assert.match(await now().innerText(), /Before you paste it\s+1\s+Use the title your license gives you\. Your board has the exact words\.\s+2\s+Not open yet\? Say you’re building\. Don’t offer services yet\.\s+3\s+Your bio sits right under your name\. Short lines read best\./);
  // She rewrites it: her words are kept in her plan on her device, and never leave it.
  const OWN = 'Skin care for busy moms.\nStill building. Follow along.';
  await box.fill(OWN);
  assert.equal(await now().locator('#bp-bio-n').innerText(), String(OWN.length));
  await now().locator('#bp-bio-fresh').waitFor(); await look('bio-own');
  await page.waitForFunction(key => { const p = JSON.parse(localStorage.getItem(key)).guide.ext.program; return !!p.words && !!p.words.bio; }, PLAN);
  assert.equal((await plan(page)).ext.program.words.bio, OWN);
  assert.equal((await online(page)).ext.program.words, undefined, 'her bio stays on her device');
  await next(); await title(/^Your profile, ready to paste\.$/, 'profile-own');
  assert.equal((await now().locator('.bp-prof-bio').innerText()).replace(/\r\n/g, '\n'), OWN);
  await now().locator('.bp-back').click(); await title(/^Your bio$/, 'bio-back'); assert.equal(await now().locator('#bp-bio').inputValue(), OWN);
  // Start again: her own words are let go, and the bio follows her answers again.
  await tap('Start again from my answers'); await page.waitForFunction(made => document.querySelectorAll('#bp-bio').length && [...document.querySelectorAll('#bp-bio')].pop().value === made, MADE);
  await page.waitForFunction(key => { const p = JSON.parse(localStorage.getItem(key)).guide.ext.program; return !p.words || !p.words.bio; }, PLAN);
  assert.equal(await now().locator('#bp-bio-fresh').isVisible(), false);

  // Her profile, as an app would show it: her mark in her colors, her name, a handle idea and her bio.
  await next(); await title(/^Your profile, ready to paste\.$/, 'profile');
  assert.match(await now().innerText(), /For Instagram\. It works on any app\. Tap a part to copy it\./);
  const prof = now().locator('#bp-prof'), face = prof.locator('#bp-design');
  assert.equal(await face.innerText(), 'GC');
  assert.deepEqual(await face.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]), [rgb(luxe[3]), rgb(luxe[0])]);
  const size = await face.boundingBox(); assert(Math.abs(size.width - 76) < 1 && Math.abs(size.height - 76) < 1, 'her mark is a small circle');
  assert.equal(await face.locator('b').evaluate(el => getComputedStyle(el).color), rgb(luxe[0]), 'her letters are in her light color, so they read on her dark one');
  assert.match(await face.locator('b').evaluate(el => getComputedStyle(el).fontFamily), /Cormorant/, 'her letters keep her lettering');
  assert.match((await prof.innerText()).replace(/\r\n/g, '\n'), /^GC\s+Glow & Co\. Skin\s+@glowandcoskin\s+Nurse practitioner\.\nFor busy moms who want to feel cared for\.\nBuilding Glow & Co\. Skin, one step at a time\.\s+Your link goes here later$/);
  // Every part copies with one tap. The handle ideas are Lesson 12's, and nobody has looked them up.
  const ideas = await now().locator('[data-bp=copy-idea] b').allInnerTexts();
  assert.deepEqual(ideas, ['Glow & Co. Skin', '@glowandcoskin', '@glow.and.co.skin', '@glow_and_co_skin']);
  await now().locator('[data-bp=copy-idea]').nth(1).click(); assert.equal(await copied(), '@glowandcoskin');
  assert.match(await now().innerText(), /Nobody has looked these up\. You know for sure when you make the account\./);
  await tap('Copy my bio'); assert.equal(await copied(), MADE);
  // Her picture: the same mark as Lesson 14, drawn on her device and saved there.
  const [mark] = await Promise.all([page.waitForEvent('download'), tap('Save my picture')]);
  assert.equal(mark.suggestedFilename(), 'my-profile-picture.png');
  const sq = fs.readFileSync(await mark.path());
  assert.equal(sq.slice(1, 4).toString(), 'PNG'); assert.deepEqual([sq.readUInt32BE(16), sq.readUInt32BE(20)], [1080, 1080]); assert.deepEqual(await pixel(sq, 12, 12), bytes(luxe[3]));
  if (shots) fs.writeFileSync(path.join(shots, 'I-my-profile-picture-' + width + '.png'), sq);
  await now().locator('#bp-face').filter({hasText: 'Save it again'}).waitFor(); await look('profile-saved');
  // Her link waits for a real page, and the account is hers to lock up. No password is asked for.
  const card = await now().innerText();
  assert.match(card, /Your link\s+Leave it empty for now\. Your booking page or your landing page goes here\.\s+39\s+Create a practice booking page\s+Days 76 to 90 · a confidence challenge\s+41\s+Create a simple landing page\s+Days 76 to 90 · a confidence challenge/i);
  assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), ['Sign up with your business email.', DATA.LOCK[0], DATA.LOCK[1]]);
  assert.match(card, /This app never asks for a password\. It keeps none\./); assert.equal(await now().locator('input[type=password]').count(), 0);
  assert.match(card, /Your path comes back to it here\s+16\s+Understanding content pillars\s+Days 31 to 45\s+18\s+Publish your first educational post when ready\s+Days 31 to 45 · a confidence challenge\s+41\s+Create a simple landing page/i);
  assert.equal(await now().locator('a[href]').count(), 0, 'the module links nowhere');

  // The challenge is hers to do in the app she picked. This app does not see her profile.
  await tap('Now set it up'); await title(/^Complete your public profile$/, 'challenge-15');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'a profile has no camera or voice choice');
  assert.match(await now().innerText(), /Confidence challenge 15 of 47[\s\S]*It doesn’t need to be perfect\. You can change every part of it later\.[\s\S]*Open the app you picked, and go to your profile\.[\s\S]*Paste your name, your handle and your bio\. Add your picture\.[\s\S]*Come back and tap I did it\.[\s\S]*Your profile is yours\. This app doesn’t see it, and it posts nothing for you\./);
  assert(!/It stays on your phone|record or keep/.test(await now().innerText()));
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Take a screenshot of it\. You’ll want it on Day 90\.$/}).waitFor(); await look('challenge-15-done');
  await tap('Finish'); await title(/^Your profile is ready\.$/, 'finish-15');
  assert.match(await now().innerText(), /Lesson 15 of 47[\s\S]*Your challenge is done\./); assert(!/Keep that file safe/.test(await now().innerText()));
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Profile · Lesson 15\s+Done Dec 3\.\s/); assert(!/Profile · Lesson 15\s+Done Dec 3\. It’s on your phone/.test(await stage.innerText())); await look('business-after-15');
  // What her plan keeps: the module is done, one tap (the app), and her challenge. No bio, no handle, no name of an app.
  const fifteen = (await plan(page)).ext.program;
  assert.deepEqual(fifteen.done, FOURTEEN.concat(['social'])); assert.equal(fifteen.picks.app, 0); assert.deepEqual(fifteen.chal.social, {state: 'done', mode: 'photo', on: D});
  assert.equal(fifteen.words, undefined); assert(!/@|instagram|glow/i.test(JSON.stringify(fifteen)), 'her program keeps positions, never her handle or her app by name');
  assert.equal(fifteen.posts, undefined, 'Lesson 15 writes no post');
  // Today moves on, and My Path shows Phase 3 with its first module done and the rest still closed.
  await dock('Today'); await stage.getByText('Lesson 16 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'social');
  await reach(stage, 'social').then(() => stage.locator('[data-bp=lesson][data-id=social]').waitFor()); await look('path-phase-3');
  assert.match(await pathRows(stage), /15 · Setting up social media profiles\s+Challenge: complete your public profile\s+Done[\s\S]*16 · Understanding content pillars\s+Challenge: develop 20 content ideas/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');

  // A founder who skipped ahead: no name, no look, no client card. Nothing is made up for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 0}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'social');
  await reach(stage, 'social').then(() => stage.locator('[data-bp=lesson][data-id=social]').click()); await title(/^Your profile is your front door\.$/, 'hook-15-bare'); await tap('Let’s go');
  await title(/^Where will you start\?$/, 'app-bare'); assert(!/From your client card/.test(await now().innerText()));
  await tap('I’m not sure yet'); await title(/^Your bio$/, 'bio-bare');
  assert.equal(await now().locator('#bp-bio').inputValue(), 'Nurse practitioner.\nBuilding something of my own, one step at a time.');
  assert.match(await now().innerText(), /A start\. Lesson 09 adds the line about who you help\.[\s\S]*Start where the people you want to help already spend time\. One is plenty\./);
  await next(); await title(/^Your profile, ready to paste\.$/, 'profile-bare');
  const bare = await now().innerText(), me = first.toLowerCase();
  assert.match(bare, /^[\s\S]*It works on any app\. Tap a part to copy it\./); assert(!/For I’m not sure yet/.test(bare));
  assert.match(bare, /Your plan has no business name yet, so this is your own name\. That works too\./);
  assert.equal(await now().locator('#bp-prof #bp-design').innerText(), first.charAt(0));
  assert.deepEqual((await now().locator('[data-bp=copy-idea] b').allInnerTexts()).slice(0, 2), [first, '@' + me]);
  const [plain] = await Promise.all([page.waitForEvent('download'), tap('Save my picture')]);
  const plainPng = fs.readFileSync(await plain.path()); assert.deepEqual([plainPng.readUInt32BE(16), plainPng.readUInt32BE(20)], [1080, 1080]);
  await next(); await title(/^Complete your public profile$/, 'challenge-15-bare'); await tap('I’ll do it later'); await title(/^Your profile is ready\.$/, 'finish-15-bare');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  await page.locator('.bp-flow .c-x').click(); await closed();
  const skipped = (await plan(page)).ext.program;
  assert.deepEqual(skipped.done, ['intro', 'social']); assert.equal(skipped.picks.app, 3); assert.deepEqual(skipped.chal.social, {state: 'later'});

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/password:|enter your password|type your password/i.test(words), 'no password is asked for');
  assert(!/followers|go viral|algorithm/i.test(words), 'it promises no audience');
  await page.close();
}

/* Lesson 16: her four pillars, and 20 ideas written from what she already said. */
async function walkJ(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  const seed = (done, picks, name, feel) => page.evaluate(([day, done, picks, name, feel]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (feel) plan = h.G.choose(plan, K, 'dec:brand-feel', feel, day); if (name) plan = h.G.setBlank(plan, K, 'practice_name', name); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, feel]);
  // She has finished Lessons 01 to 15, so her answers are all there: her why, what she brings, what scares her, who
  // she helps, what makes her different, her look, the gap she saw near her and her working name.
  const FIFTEEN = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social'];
  await seed(FIFTEEN, {'q.cam': 0, pull: 2, who: 1, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 1, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0}, 'Glow & Co. Skin', 'luxe');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 5 of 12 · Find your voice[\s\S]*Lesson 16 of 47[\s\S]*Find your content pillars[\s\S]*Your challenge: develop 20 content ideas/);
  await look('today-16');
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const copied = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');   // Windows hands lines back its own way
  const idea = name => now().locator('.bp-opt.is-idea[data-val="' + name + '"]');
  const line = name => idea(name).locator('b').innerText();
  const kept = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).guide.ext.program.picks, PLAN);

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^You already know what to post\.$/, 'hook-16');
  assert.match(await now().innerText(), /Lesson 16 · Understanding content pillars[\s\S]*You leave with: your four content pillars, and 20 ideas written from your own answers[\s\S]*Then your challenge: develop 20 content ideas/);
  // Four pillars, each with one line of hers to show what it holds.
  await tap('Let’s go'); await title(/^Your four pillars$/, 'four');
  assert.deepEqual(await now().locator('.bp-card h3').allInnerTexts(), DATA.PILLARS.map(p => p[0]));
  const leads = await now().locator('.bp-card .bp-sign').allInnerTexts();
  assert.equal(leads[0], 'You take care of everybody. Who takes care of you?'); assert.equal(leads[1], 'I’m building this for a mom who takes care of everyone but herself.');
  assert.equal(leads[3], 'My business has a working name: Glow & Co. Skin.');
  assert.match(await now().innerText(), /Teaching shows you know your craft\. Keep it to what your license covers\./);
  // Twenty ideas. Each is a sentence built from one of her answers.
  await tap('See my 20 ideas'); await title(/^Your 20 ideas$/, 'twenty');
  assert.match(await now().innerText(), /Written from your own answers\. Tap up to three to make first\./);
  assert.equal(await now().locator('.bp-opt.is-idea').count(), 20);
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), DATA.IDEAS.map(x => x[0]));
  assert.equal(await line('Why I started'), 'You take care of everybody. Who takes care of you?');
  assert.equal(await line('What I bring'), 'People feel at ease around me. Here’s how that shows up in my work.');
  assert.equal(await line('What scares me'), 'I’m afraid to tell people I’m starting. Here’s my first small step.');
  assert.equal(await line('The thought I’m dropping'), 'I used to think: “Who would pay me?” Here’s what I tell myself now.');
  assert.equal(await line('Where I am today'), 'I have my license. Now I’m building the rest.');
  assert.equal(await line('Who I’m for'), 'I’m building this for a mom who takes care of everyone but herself.');
  assert.equal(await line('What they want'), 'She wants one hour that’s only hers.');
  assert.equal(await line('What stops them'), '“Nobody is judging your skin here.”');
  assert.equal(await line('How they’ll feel'), 'I want you to leave feeling cared for.');
  assert.equal(await line('A question for them'), 'What would you want me to know before your first visit?');
  assert.equal(await line('How I work'), 'I explain every step before I do it. Here’s why.');
  assert.equal(await line('How I choose products'), 'How I choose what goes in my treatment room.', 'she has not done Lesson 23, so it never says she counted');
  assert.equal(await line('My name'), 'My business has a working name: Glow & Co. Skin.');
  assert.equal(await line('My look'), 'My look in three words: calm, warm and clean.');
  assert.equal(await line('What I saw near me'), 'One thing I didn’t see near me: prices shown up front.');
  // Build 315: her newest small win is her name, and "My name" already says it, so the last idea is its plain line.
  assert.equal(await line('This week’s small win'), 'One small thing I finished this week.');
  assert.equal(new Set((await now().locator('.bp-opt.is-idea b').allInnerTexts()).map(x => x.replace(/[:.].*$/, ''))).size, 20, 'no two ideas open with the same words');
  assert.equal(await idea('Why I started').locator('small').innerText(), 'On camera · Lesson 21'); assert.equal(await idea('My look').locator('small').innerText(), 'Carousel · Lesson 18');
  // One pillar at a time, or all of them.
  await now().locator('[data-bp=idea-at]').filter({hasText: 'Who I help'}).click(); await page.waitForFunction(() => [...document.querySelectorAll('.bp-flow .c-page')].pop().querySelectorAll('.bp-opt.is-idea').length === 5);
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), DATA.IDEAS.filter(x => x[1] === 1).map(x => x[0])); await look('twenty-one-pillar');
  await now().locator('[data-bp=idea-at]').filter({hasText: /^All$/}).click(); await page.waitForFunction(() => [...document.querySelectorAll('.bp-flow .c-page')].pop().querySelectorAll('.bp-opt.is-idea').length === 20);
  // She taps three to make first. A fourth is not taken.
  assert.equal(await now().locator('#bp-many').isDisabled(), true);
  for (const name of ['Who I’m for', 'What stops them', 'My name']) { await idea(name).click(); assert.equal(await idea(name).getAttribute('aria-pressed'), 'true'); }
  await idea('My look').click(); assert.equal(await idea('My look').getAttribute('aria-pressed'), 'false');
  await page.locator('.c-toast, [role=status]').filter({hasText: 'Three is plenty. Tap one to take it off.'}).first().waitFor();
  assert.equal(await now().locator('#bp-many').isDisabled(), false); await look('twenty-picked');
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).guide.ext.program.picks.top3 === 15, PLAN);
  const picks = await kept(); assert.deepEqual([picks.top1, picks.top2, picks.top3], [5, 7, 15], 'her three are saved as positions');
  // Her first three, each with how to make it and where her path teaches it.
  await next(); await title(/^Start with these three\.$/, 'three');
  assert.deepEqual(await now().locator('.bp-say').allInnerTexts(), ['I’m building this for a mom who takes care of everyone but herself.', '“Nobody is judging your skin here.”', 'My business has a working name: Glow & Co. Skin.']);
  const three = await now().innerText();
  assert.match(three, /Who I help · On camera[\s\S]*You, talking to one person for 20 seconds\.\s+21\s+Record your first talking head\s+Days 31 to 45 · a confidence challenge/i);
  assert.match(three, /Who I help · Reel[\s\S]*Three short clips, with your words on top\.\s+19\s+Basic video editing\s+Days 31 to 45/i);
  assert.match(three, /Behind the build · Photo[\s\S]*One clear photo, and two lines under it\.\s+17\s+Photography, lighting and framing\s+Days 31 to 45/i);
  assert.match(three, /Your path uses your ideas here\s+18\s+Publish your first educational post when ready\s+Days 31 to 45 · a confidence challenge\s+20\s+Hooks, captions and storytelling\s+Days 31 to 45\s+22\s+Prepare one week of content/i);
  assert.equal(await now().locator('a[href]').count(), 0, 'the module links nowhere'); assert.equal(await now().locator('input, textarea').count(), 0, 'nothing to type');
  // All 20 copy as plain words, sorted by pillar.
  await tap('Copy my 20 ideas');
  const list = await copied();
  assert.equal(list.split('\n').filter(l => /^\d+\. /.test(l)).length, 20); assert.deepEqual(list.split('\n').filter(l => /^[A-Z ]+$/.test(l)), DATA.PILLARS.map(p => p[0].toUpperCase()));
  assert(list.startsWith('MY STORY\n1. You take care of everybody. Who takes care of you? (On camera)\n2. People feel at ease around me.'));
  assert(list.includes('\n\nWHO I HELP\n6. I’m building this for a mom who takes care of everyone but herself. (On camera)\n')); assert(/\n20\. .+ \(On camera\)$/.test(list));

  // The challenge is hers to do in her own notes. This app does not see them.
  await tap('Now make them yours'); await title(/^Develop 20 content ideas$/, 'challenge-16');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'a list of ideas has no camera or voice choice');
  assert.match(await now().innerText(), /Confidence challenge 16 of 47[\s\S]*They’re a start, not a script\. Change any of them until they sound like you\.[\s\S]*Copy your 20 ideas into your notes\.[\s\S]*Change five so they sound like you\. Add one that’s only yours\.[\s\S]*Come back and tap I did it\.[\s\S]*Your notes are yours\. This app doesn’t see them\./);
  await page.evaluate(() => navigator.clipboard.writeText('')); await now().locator('.bp-foot [data-bp=copy-ideas]').click(); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('MY STORY')));
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep your list\. Lesson 22 turns it into a week of content\.$/}).waitFor(); await look('challenge-16-done');
  await tap('Finish'); await title(/^You know what to post\.$/, 'finish-16');
  assert.match(await now().innerText(), /Lesson 16 of 47[\s\S]*Your challenge is done\./); assert(!/Keep that file safe/.test(await now().innerText()));
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Ideas · Lesson 16\s+Done Dec 3\.\s/); await look('business-after-16');
  // What her plan keeps: the module is done, her three as positions, and her challenge. None of her ideas' words.
  const sixteen = (await plan(page)).ext.program;
  assert.deepEqual(sixteen.done, FIFTEEN.concat(['pillars'])); assert.deepEqual([sixteen.picks.top1, sixteen.picks.top2, sixteen.picks.top3], [5, 7, 15]); assert.deepEqual(sixteen.chal.pillars, {state: 'done', mode: 'photo', on: D});
  assert.equal(sixteen.words, undefined); assert.equal(sixteen.posts, undefined); assert(!/glow|judging|mom/i.test(JSON.stringify(sixteen)), 'her program keeps positions, never the words of an idea');
  // Today moves on, and My Path shows two of Phase 3 done and the rest still closed.
  await dock('Today'); await stage.getByText('Lesson 17 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'pillars');
  await reach(stage, 'pillars').then(() => stage.locator('[data-bp=lesson][data-id=pillars]').waitFor()); await look('path-phase-3');
  assert.match(await pathRows(stage), /16 · Understanding content pillars\s+Challenge: develop 20 content ideas\s+Done[\s\S]*17 · Photography, lighting and framing\s+Challenge: capture intentional B-roll/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  // Back in the module her three are still marked.
  await reach(stage, 'pillars').then(() => stage.locator('[data-bp=lesson][data-id=pillars]').click()); await title(/^You already know what to post\.$/, 'hook-16-again'); await tap('Let’s go'); await title(/^Your four pillars$/, 'four-again'); await next(); await title(/^Your 20 ideas$/, 'twenty-again');
  assert.deepEqual(await now().locator('.bp-opt.is-idea[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['Who I’m for', 'What stops them', 'My name']);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead and would rather not be on camera: plain starters, nothing made up, and no camera.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'pillars');
  await reach(stage, 'pillars').then(() => stage.locator('[data-bp=lesson][data-id=pillars]').click()); await title(/^You already know what to post\.$/, 'hook-16-bare'); await tap('Let’s go'); await title(/^Your four pillars$/, 'four-bare');
  const bareLeads = await now().locator('.bp-card .bp-sign').allInnerTexts();
  assert.equal(bareLeads[0], 'I have my license. Now I’m building the rest.'); assert.equal(bareLeads[1], 'This is who I’m building it for.');
  await next(); await title(/^Your 20 ideas$/, 'twenty-bare');
  assert.match(await now().innerText(), /Starters for now\. They fill in as you do your lessons\. Tap up to three to make first\./);
  assert.equal(await line('Why I started'), 'Why I want my own place.'); assert.equal(await line('Who I’m for'), 'This is who I’m building it for.'); assert.equal(await line('My name'), 'Help me pick a name.'); assert.equal(await line('My look'), 'I’m finding the look of my business.');
  assert.equal(await idea('Why I started').locator('small').innerText(), 'Voiceover · Lesson 20', 'she said she would rather not be on camera');
  assert.equal(await line('This week’s small win'), 'A small win: I started.', 'the one thing that is true of her');
  assert(!/On camera/.test(await now().innerText()));
  await idea('Where I am today').click(); await next(); await title(/^Start with this one\.$/, 'three-bare');
  assert.deepEqual(await now().locator('.bp-say').allInnerTexts(), ['I have my license. Now I’m building the rest.']);
  await next(); await title(/^Develop 20 content ideas$/, 'challenge-16-bare'); await tap('I’ll do it later'); await title(/^You know what to post\.$/, 'finish-16-bare');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  await page.locator('.bp-flow .c-x').click(); await closed();
  const skipped = (await plan(page)).ext.program;
  assert.deepEqual(skipped.done, ['intro', 'pillars']); assert.equal(skipped.picks.top1, 4); assert.equal(skipped.picks.top2, undefined); assert.deepEqual(skipped.chal.pillars, {state: 'later'});

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/followers|go viral|algorithm/i.test(words), 'it promises no audience');
  await page.close();
}

async function walkK(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  const seed = (done, picks, name, feel) => page.evaluate(([day, done, picks, name, feel]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (feel) plan = h.G.choose(plan, K, 'dec:brand-feel', feel, day); if (name) plan = h.G.setBlank(plan, K, 'practice_name', name); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, feel]);
  // She has finished Lessons 01 to 16, and tapped three ideas to make first: who she is for, what stops them, her name.
  const SIXTEEN = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 1, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 15};
  await seed(SIXTEEN, PICKS, 'Glow & Co. Skin', 'luxe');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 5 of 12 · Find your voice[\s\S]*Lesson 17 of 47[\s\S]*Use the light you have[\s\S]*Your challenge: capture intentional B-roll/);
  await look('today-17');
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const pair = k => now().locator('.bp-eye').nth(k), rule = async k => (await pair(k).locator('.bp-eye-rule').innerText()).replace(/\s+/g, ' ');
  const kept = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).guide.ext.program.picks, PLAN);
  const before = await kept();

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Good light is free\.$/, 'hook-17');
  assert.match(await now().innerText(), /Lesson 17 · Photography, lighting and framing[\s\S]*You leave with: an eye for light and framing, and your first three clips planned[\s\S]*Then your challenge: capture intentional B-roll/);
  // Four pairs of drawings. No rule shows before she taps, and Next waits until she has looked at all four.
  await tap('Let’s go'); await title(/^Train your eye$/, 'eye');
  assert.equal(await now().locator('.bp-eye').count(), 4); assert.equal(await now().locator('.bp-eye-two button svg').count(), 8);
  assert.equal(await now().locator('.bp-eye-rule').count(), 0); assert(await now().locator('.bp-foot .bp-btn').isDisabled(), 'Next waits');
  for (let k = 0; k < 4; k++) {
    const [a, b] = await pair(k).locator('svg').evaluateAll(els => els.map(e => e.innerHTML)); assert.notEqual(a, b, 'pair ' + (k + 1) + ' shows two different pictures');
    const sizes = await pair(k).locator('button').evaluateAll(els => els.map(e => [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]));
    assert.deepEqual(sizes[0], sizes[1]); assert(sizes[0][0] >= 110 && sizes[0][1] > sizes[0][0], 'two tall pictures, big enough to see: ' + sizes[0]);
  }
  // A right tap says yes and shows the rule.
  await pair(0).locator('button').nth(DATA.EYE[0][3]).click(); await pair(0).locator('.bp-eye-rule').waitFor();
  assert.equal(await rule(0), 'Face the window. Yes. Light from behind turns a thing dark. Put the window in front of it.');
  assert.equal(await pair(0).locator('button.is-good').getAttribute('data-val'), String(DATA.EYE[0][3])); assert.equal(await pair(0).locator('button.is-off').count(), 1);
  assert.match(await pair(0).locator('button.is-good').getAttribute('aria-label'), /^Light, picture (one|two), the better one$/);
  // A wrong tap is told kindly, and shows the same rule and the better picture.
  await pair(1).locator('button').nth(1 - DATA.EYE[1][3]).click(); await pair(1).locator('.bp-eye-rule').waitFor();
  assert.equal(await rule(1), 'Get closer than feels right. Look at the other one. One thing, filling the frame. Small things get lost on a phone.');
  assert.equal(await pair(1).locator('button.is-good').getAttribute('data-val'), String(DATA.EYE[1][3]));
  assert(await now().locator('.bp-foot .bp-btn').isDisabled(), 'two of four: Next still waits');
  await pair(2).locator('button').nth(DATA.EYE[2][3]).click(); await pair(2).locator('.bp-eye-rule').waitFor(); assert.equal(await rule(2), 'Clear what’s behind it. Yes. Move the mail and the cords. It takes ten seconds.');
  await pair(3).locator('button').nth(DATA.EYE[3][3]).click(); await pair(3).locator('.bp-eye-rule').waitFor(); assert.equal(await rule(3), 'Leave room for your words. Yes. Keep the top of the frame clear. Your words go there later.');
  await now().locator('.bp-foot .bp-btn:not([disabled])').waitFor(); await look('eye-done');
  assert.equal(await now().locator('a[href]').count(), 0, 'the module links nowhere'); assert.equal(await now().locator('input, textarea').count(), 0, 'nothing to type');

  // Her three clips go with the three ideas she tapped in Lesson 16.
  await next(); await title(/^Your first three clips$/, 'clips');
  const clips = await now().innerText();
  assert.match(clips, /B-roll is a short clip with no talking\. These go with the three ideas you picked\./);
  assert.deepEqual(await now().locator('.bp-say').allInnerTexts(), ['An empty chair, by a window.', 'A mirror, with soft light on it.', 'Your name, written by hand on paper.']);
  assert.match(clips, /Clip 1 · 5 seconds\s+An empty chair, by a window\.\s+For your idea: I’m building this for a mom who takes care of everyone but herself\./);
  assert.match(clips, /Clip 2 · 5 seconds\s+A mirror, with soft light on it\.\s+For your idea: “Nobody is judging your skin here\.”/);
  assert.match(clips, /Clip 3 · 5 seconds\s+Your name, written by hand on paper\.\s+For your idea: My business has a working name: Glow & Co\. Skin\./);
  assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), DATA.FILM.rules);
  assert.match(clips, /Your path uses your clips here\s+19\s+Edit a 10-second Reel\s+Days 31 to 45 · a confidence challenge\s+20\s+Record an educational voiceover\s+Days 31 to 45 · a confidence challenge\s+22\s+Prepare one week of content/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea').count(), 0);

  // The challenge: her three clips, filmed with her phone's own camera. The app does not film.
  await tap('Now film them'); await title(/^Capture intentional B-roll$/, 'challenge-17');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'clips have no camera or voice choice');
  assert.equal(await now().locator('#bp-cp').innerText(), 'Clip 1. An empty chair, by a window.'); assert.equal(await now().locator('.bp-ticks i').count(), 3);
  assert.match(await now().innerText(), /Confidence challenge 17 of 47[\s\S]*Five seconds each\. No talking\. Stand by a window and hold still\.[\s\S]*See your three clips here\.[\s\S]*Film each one with your phone’s own camera\. Keep them\.[\s\S]*Come back and tap I did it\.[\s\S]*Private\. It stays on your phone\. This app doesn’t record or keep it\./);
  await tap('Show me the clips'); await now().locator('.bp-phone.is-on').waitFor(); await tap('Stop');
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep the file\. You’ll want it on Day 90\.$/}).waitFor(); await look('challenge-17-done');
  await tap('Finish'); await title(/^You know where to stand\.$/, 'finish-17');
  assert.match(await now().innerText(), /Lesson 17 of 47[\s\S]*Your challenge is done\. Keep that file safe\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Video · Lesson 17\s+Done Dec 3\. It’s on your phone\./); await look('business-after-17');
  // What her plan keeps: the module is done, and her challenge. No new answer, no words, no post.
  const seventeen = (await plan(page)).ext.program;
  assert.deepEqual(seventeen.done, SIXTEEN.concat(['light'])); assert.deepEqual(seventeen.chal.light, {state: 'done', mode: 'video', on: D});
  assert.deepEqual(seventeen.picks, before, 'Lesson 17 saves no new answer'); assert.equal(seventeen.words, undefined); assert.equal(seventeen.posts, undefined);
  // Today moves on, and My Path shows four of Phase 3 open.
  await dock('Today'); await stage.getByText('Lesson 18 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'light');
  await reach(stage, 'light').then(() => stage.locator('[data-bp=lesson][data-id=light]').waitFor()); await look('path-phase-3-17');
  assert.match(await pathRows(stage), /17 · Photography, lighting and framing\s+Challenge: capture intentional B-roll\s+Done[\s\S]*18 · Canva carousels and educational content/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  // Opened again, the pairs start fresh: nothing about them was kept.
  await reach(stage, 'light').then(() => stage.locator('[data-bp=lesson][data-id=light]').click()); await title(/^Good light is free\.$/, 'hook-17-again'); await tap('Let’s go'); await title(/^Train your eye$/, 'eye-again');
  assert.equal(await now().locator('.bp-eye-rule').count(), 0); assert(await now().locator('.bp-foot .bp-btn').isDisabled());
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: no ideas tapped, few answers. She still gets three clips, from what is true of her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'light');
  await reach(stage, 'light').then(() => stage.locator('[data-bp=lesson][data-id=light]').click()); await title(/^Good light is free\.$/, 'hook-17-bare'); await tap('Let’s go'); await title(/^Train your eye$/, 'eye-bare');
  for (let k = 0; k < 4; k++) { await pair(k).locator('button').first().click(); await pair(k).locator('.bp-eye-rule').waitFor(); }
  await now().locator('.bp-foot .bp-btn:not([disabled])').waitFor(); await next(); await title(/^Your first three clips$/, 'clips-bare');
  assert.match(await now().innerText(), /B-roll is a short clip with no talking\. These go with your ideas\./);
  assert.deepEqual(await now().locator('.bp-say').allInnerTexts(), ['Your desk, with your notes open.', 'Your hand, checking one box in your notebook.', 'Your hands around a warm cup, by a window.']);
  assert.match(await now().innerText(), /For your idea: I have my license\. Now I’m building the rest\.[\s\S]*For your idea: A small win: I started\.[\s\S]*For your idea: Why I want my own place\./);
  await next(); await title(/^Capture intentional B-roll$/, 'challenge-17-bare');
  assert.equal(await now().locator('#bp-cp').innerText(), 'Clip 1. Your desk, with your notes open.');
  await tap('I’ll do it later'); await title(/^You know where to stand\.$/, 'finish-17-bare');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  await page.locator('.bp-flow .c-x').click(); await closed();
  const skipped = (await plan(page)).ext.program;
  assert.deepEqual(skipped.done, ['intro', 'light']); assert.deepEqual(skipped.chal.light, {state: 'later'}); assert.deepEqual(Object.keys(skipped.picks), ['q.cam']);

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/followers|go viral|algorithm|ring light|tripod/i.test(words), 'it promises no audience and sells no gear');
  await page.close();
}

async function walkL(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  const seed = (done, picks, name, feel, posts) => page.evaluate(([day, done, picks, name, feel, posts]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (feel) plan = h.G.choose(plan, K, 'dec:brand-feel', feel, day); if (name) plan = h.G.setBlank(plan, K, 'practice_name', name); return h.G.setProgram(plan, K, {startedOn: day, done, picks, posts: posts || {}}); }, true); }, [D, done, picks, name, feel, posts]);
  // She has finished Lessons 01 to 17, and saved her why post in Lesson 02. One of the three ideas she tapped in Lesson 16 is from "What I know": how she works.
  const SEVENTEEN = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light'];
  await seed(SEVENTEEN, {'q.cam': 0, pull: 2, who: 1, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 1, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13}, 'Glow & Co. Skin', 'luxe', {why: {tone: 0, aud: 0}});
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 5 of 12 · Find your voice[\s\S]*Lesson 18 of 47[\s\S]*Teach one small thing[\s\S]*Your challenge: publish your first educational post when ready/);
  await look('today-18');
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const copied = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
  const idea = name => now().locator('.bp-opt.is-idea[data-val="' + name + '"]');
  const box = n => now().locator('textarea[data-bp-pt="' + n + '"]');
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^You know things people wish they knew\.$/, 'hook-18');
  assert.match(await now().innerText(), /Lesson 18 · Canva carousels and educational content[\s\S]*You leave with: your first carousel, written in your own words and shown in your colors[\s\S]*Then your challenge: publish your first educational post when ready/);
  // Her topic: the five ideas of "What I know", in her own words where she gave an answer.
  await tap('Let’s go'); await title(/^What will you teach\?$/, 'topic');
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), DATA.PICKS.teach);
  assert.equal(await idea('How I work').locator('b').innerText(), 'I explain every step before I do it. Here’s why.');
  assert.equal(await idea('How I work').locator('small').innerText(), 'You picked this one in Lesson 16'); assert.equal(await now().locator('.bp-opt.is-idea small').count(), 1);
  assert.equal(await now().locator('.bp-opt.is-idea[aria-pressed=true]').count(), 0, 'nothing is picked for her');
  // Three short questions. They ask; she answers. Her slides wait for one point of hers.
  await idea('How I work').click(); await title(/^Three small points$/, 'points');
  assert.match(await now().innerText(), /Your topic\s+I explain every step before I do it\. Here’s why\./);
  assert.deepEqual(await now().locator('label.bp-label').evaluateAll(els => els.map(e => e.childNodes[0].textContent)), ['1. What’s one thing you do your own way?', '2. Why do you do it?', '3. What does it change for the person?']);
  assert.deepEqual(await now().locator('textarea').evaluateAll(els => els.map(e => [e.value, e.maxLength])), [['', 90], ['', 90], ['', 90]]);
  assert(await now().locator('#bp-pts').isDisabled(), 'no point yet');
  assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), ['Keep it to what your license covers. Your board has the rules.', 'Keep it general. A post can’t see anyone’s skin.'], 'her plan says she holds a license');
  await box(1).fill('I tell you what I’m about to do, before I do it.'); await now().locator('#bp-pts:not([disabled])').waitFor();
  await box(2).fill('So nothing is a surprise. <b>Ever</b>'); await look('points-typed');
  await box(3).fill('   '); await page.waitForTimeout(700);
  // Her topic is a position. Her points are words on her device, and never in her online copy.
  const typed = await program();
  assert.equal(typed.picks.teach, 3); assert.deepEqual(typed.words, {pt1: 'I tell you what I’m about to do, before I do it.', pt2: 'So nothing is a surprise. b Ever /b'}, 'her plan keeps her words, without angle brackets');
  const shared = await online(); assert.equal(shared.words, undefined); assert(!/surprise|about to do/.test(JSON.stringify(shared)), 'her points stay on her device');

  // Her slides: a cover, her two points and a closing slide, in the colors of her plan.
  await next(); await title(/^Your slides$/, 'deck');
  assert.match(await now().innerText(), /In your colors and your lettering\. Swipe to see all 4\./);
  assert.deepEqual(await now().locator('.bp-tslide b').allInnerTexts(), ['I explain every step before I do it. Here’s why.', '1. I tell you what I’m about to do, before I do it.', '2. So nothing is a surprise. <b>Ever</b>', 'Save this for later.']);
  assert.equal(await now().locator('.bp-tslide b b').count(), 0, 'what she typed is shown as words, never as markup');
  assert.equal(await now().locator('.bp-tslide').last().locator('p').innerText(), 'I’m building Glow & Co. Skin. Follow along.');
  assert.deepEqual(await now().locator('.bp-tslide small').allInnerTexts(), ['1 of 4', '2 of 4', '3 of 4', '4 of 4']);
  const codes = await now().locator('.bp-code').evaluateAll(els => els.map(e => e.dataset.val));
  assert.equal(codes.length, 4);
  const paint = await now().locator('.bp-tslide').first().evaluate(el => { const c = document.createElement('i'); const rgb = v => { c.style.color = v; document.body.appendChild(c); const out = getComputedStyle(c).color; c.remove(); return out; }; return {bg: getComputedStyle(el).backgroundColor, ink: getComputedStyle(el.querySelector('b')).color, rgb: [...el.closest('.bp-main').querySelectorAll('.bp-code')].map(b => rgb(b.dataset.val))}; });
  assert.equal(paint.bg, paint.rgb[0], 'the slide is her background color'); assert.equal(paint.ink, paint.rgb[3], 'the words are her darkest color');
  const deck = await now().locator('#bp-deck').evaluate(el => [el.scrollWidth > el.clientWidth, getComputedStyle(el).overflowX]); assert.deepEqual(deck, [true, 'auto'], 'she swipes inside the row; the page itself does not move sideways');
  await tap('Copy my slides');
  assert.equal(await copied(), 'SLIDE 1\nI explain every step before I do it. Here’s why.\n\nSLIDE 2\n1. I tell you what I’m about to do, before I do it.\n\nSLIDE 3\n2. So nothing is a surprise. <b>Ever</b>\n\nSLIDE 4\nSave this for later.\nI’m building Glow & Co. Skin. Follow along.');
  await now().locator('.bp-code').first().click(); await page.waitForFunction(v => navigator.clipboard.readText().then(t => t === v), codes[0]);
  const deckText = await now().innerText();
  assert.match(deckText, /Make it in a design tool\s+Open Canva, or any design tool\. Pick a tall post\.\s+Make one page for each slide\. Paste your words\.\s+Use your colors and your lettering\. Big words, lots of room\./);
  assert.match(deckText, /Your name in a soft serif\. Everything else in a clean sans\./);
  assert.match(deckText, /Before you post\s+Keep it to what your license covers\. Your board has the rules\.\s+Keep it general\. A post can’t see anyone’s skin\.\s+Don’t promise a result\.\s+Post it when you’re ready, not before\./);
  assert(!/Not licensed yet/.test(deckText));
  // Lesson 02 said her why becomes her first post here. It is pointed to, between the making and the checks.
  assert.match(deckText, /Also ready\s+Your why from Lesson 02 is a carousel too\. It can be your first post\. It’s in My Business\.\s+Before you post/);
  assert.match(deckText, /Your path uses it here\s+20\s+Hooks, captions and storytelling\s+Days 31 to 45\s+22\s+Prepare one week of content\s+Days 31 to 45 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0, 'the module links nowhere'); assert.equal(await now().locator('input[type=password]').count(), 0);

  // The challenge is hers to make, in her own design tool. Posting is her choice.
  await tap('Now make it'); await title(/^Publish your first educational post when ready$/, 'challenge-18');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'a carousel has no camera or voice choice');
  assert.match(await now().innerText(), /Confidence challenge 18 of 47[\s\S]*Make it first\. Post it when you’re ready, not before\.[\s\S]*Open Canva, or any design tool\. Pick a tall post\.[\s\S]*Make one page for each slide, with your words and your colors\. Save it\.[\s\S]*Come back and tap I did it\.[\s\S]*Post it when you’re ready, not before\. This app posts nothing for you\./);
  await page.evaluate(() => navigator.clipboard.writeText('')); await now().locator('.bp-foot [data-bp=copy-deck]').click(); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('SLIDE 1')));
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep your slides\. Lesson 22 puts them in your first week\.$/}).waitFor(); await look('challenge-18-done');
  await tap('Finish'); await title(/^You taught one small thing\.$/, 'finish-18');
  assert.match(await now().innerText(), /Lesson 18 of 47[\s\S]*Your challenge is done\./); assert(!/Keep that file safe/.test(await now().innerText()));
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Carousel · Lesson 18\s+Done Dec 3\.\s/); assert.match(await stage.innerText(), /My why\s+Ready when you are/); await look('business-after-18');
  const eighteen = await program();
  assert.deepEqual(eighteen.done, SEVENTEEN.concat(['teach'])); assert.equal(eighteen.picks.teach, 3); assert.deepEqual(eighteen.chal.teach, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual(Object.keys(eighteen.words), ['pt1', 'pt2']); assert.deepEqual(eighteen.posts, {why: {tone: 0, aud: 0}}, 'Lesson 18 writes no post of its own');
  // Today moves on to Lesson 19, and My Path shows all eight of Phase 3 open.
  await dock('Today'); await stage.getByText('Lesson 19 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'teach');
  await reach(stage, 'teach').then(() => stage.locator('[data-bp=lesson][data-id=teach]').waitFor()); await look('path-phase-3-18');
  assert.match(await pathRows(stage), /18 · Canva carousels and educational content\s+Challenge: publish your first educational post when ready\s+Done[\s\S]*19 · Basic video editing/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  // Opened again, her topic is still marked and her points are still in their boxes.
  await reach(stage, 'teach').then(() => stage.locator('[data-bp=lesson][data-id=teach]').click()); await title(/^You know things people wish they knew\.$/, 'hook-18-again'); await tap('Let’s go'); await title(/^What will you teach\?$/, 'topic-again');
  assert.deepEqual(await now().locator('.bp-opt.is-idea[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['How I work']);
  await idea('How I work').click(); await title(/^Three small points$/, 'points-again');
  assert.deepEqual(await now().locator('textarea').evaluateAll(els => els.map(e => e.value)), ['I tell you what I’m about to do, before I do it.', 'So nothing is a surprise. b Ever /b', ''], 'read back from her plan');
  // She clears both: her words are let go, and her slides wait again.
  await box(1).fill(''); await box(2).fill(''); await now().locator('#bp-pts[disabled]').waitFor(); await page.waitForTimeout(700);
  assert.equal((await program()).words, undefined);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: plain topics, a plain look, no name. Nothing is made up for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'teach');
  await reach(stage, 'teach').then(() => stage.locator('[data-bp=lesson][data-id=teach]').click()); await title(/^You know things people wish they knew\.$/, 'hook-18-bare'); await tap('Let’s go'); await title(/^What will you teach\?$/, 'topic-bare');
  assert.deepEqual(await now().locator('.bp-opt.is-idea b').allInnerTexts(), DATA.IDEAS.slice(10, 15).map(x => x[3])); assert.equal(await now().locator('.bp-opt.is-idea small').count(), 0);
  await idea('Before a first visit').click(); await title(/^Three small points$/, 'points-bare');
  assert.match(await now().innerText(), /1\. What do you tell every first-timer\?[\s\S]*2\. What can they do the day before\?[\s\S]*3\. What can they stop worrying about\?/);
  await box(2).fill('Come as you are.'); await now().locator('#bp-pts:not([disabled])').waitFor(); await next(); await title(/^Your slides$/, 'deck-bare');
  assert.deepEqual(await now().locator('.bp-tslide b').allInnerTexts(), ['What I wish people knew before their first visit.', '1. Come as you are.', 'Save this for later.']);
  assert.equal(await now().locator('.bp-tslide').last().locator('p').innerText(), 'I’m building something of my own. Follow along.');
  assert(!/Also ready/.test(await now().innerText()), 'she saved no why post, so none is pointed to');
  await next(); await title(/^Publish your first educational post when ready$/, 'challenge-18-bare'); await tap('I’ll do it later'); await title(/^You taught one small thing\.$/, 'finish-18-bare');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  await page.locator('.bp-flow .c-x').click(); await closed();
  const skipped = await program();
  assert.deepEqual(skipped.done, ['intro', 'teach']); assert.equal(skipped.picks.teach, 0); assert.deepEqual(skipped.words, {pt2: 'Come as you are.'}); assert.deepEqual(skipped.chal.teach, {state: 'later'});

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/followers|go viral|algorithm|guarantee/i.test(words), 'it promises no audience and no result');
  await page.close();
}

/* Walk M (Build 318): Lesson 19. She trims her three clips from fifteen seconds to ten, picks one line for the top,
   watches her cut play in the phone frame, and edits it in her own editor. */
async function walkM(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  const seed = (done, picks, name, feel) => page.evaluate(([day, done, picks, name, feel]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (feel) plan = h.G.choose(plan, K, 'dec:brand-feel', feel, day); if (name) plan = h.G.setBlank(plan, K, 'practice_name', name); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, feel]);
  // She has finished Lessons 01 to 18. Her three clips are the ones for the three ideas she tapped in Lesson 16.
  const EIGHTEEN = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach'];
  await seed(EIGHTEEN, {'q.cam': 0, pull: 2, who: 1, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 1, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 3}, 'Glow & Co. Skin', 'luxe');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 5 of 12 · Find your voice[\s\S]*Lesson 19 of 47[\s\S]*Cut your first Reel[\s\S]*Your challenge: edit a 10-second Reel/);
  await look('today-19');
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const go = () => now().locator('.bp-foot .bp-btn');
  const copied = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
  const trim = (k, d) => now().locator('[data-bp=trim][data-id="' + k + '"][data-val="' + d + '"]');
  const lens = () => now().locator('.bp-stepper b').allInnerTexts();
  const say = async () => (await now().locator('.bp-cutsay').innerText()).replace(/\s+/g, ' ');
  const cp = text => now().locator('#bp-cp').filter({hasText: text});
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const CLIPS = ['An empty chair, by a window.', 'A mirror, with soft light on it.', 'Your hands, smoothing a clean sheet.'];
  const LINE = '“Nobody is judging your skin here.”';

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Ten seconds is enough\.$/, 'hook-19');
  assert.match(await now().innerText(), /Lesson 19 · Basic video editing[\s\S]*You leave with: your first Reel planned: three clips, ten seconds and your words on top[\s\S]*Then your challenge: edit a 10-second Reel/);
  // Trim to ten: her three clips of Lesson 17, five seconds each as she filmed them. Next waits for ten.
  await tap('Let’s go'); await title(/^Trim to ten$/, 'trim');
  assert.deepEqual(await now().locator('.bp-cut > p').allInnerTexts(), CLIPS);
  assert.deepEqual(await lens(), ['5 seconds', '5 seconds', '5 seconds']); assert.equal(await say(), '15 seconds. Trim 5 more.');
  assert.equal(await go().isDisabled(), true); assert.equal(await trim(0, 1).isDisabled(), true, 'a clip is never longer than she filmed it');
  assert.equal(await now().locator('.bp-cutbar').getAttribute('aria-label'), 'Your Reel is 15 seconds long. The goal is 10.');
  await trim(0, -1).click(); await trim(0, -1).click(); await trim(0, -1).click();
  assert.deepEqual(await lens(), ['2 seconds', '5 seconds', '5 seconds']); assert.equal(await trim(0, -1).isDisabled(), true, 'two seconds is the shortest');
  assert.equal(await say(), '12 seconds. Trim 2 more.'); await look('trim-part');
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label')), 'Clip 1, one second longer', 'when a button turns off, the other one of that clip takes the focus');
  await trim(2, -1).click(); await trim(2, -1).click(); await trim(2, -1).click();
  assert.equal(await say(), '9 seconds. Add 1 back.'); assert.equal(await go().isDisabled(), true, 'under ten waits too');
  await trim(2, 1).click();
  assert.deepEqual(await lens(), ['2 seconds', '5 seconds', '3 seconds']); assert.equal(await say(), '10 seconds. Just right.');
  assert.equal(await now().locator('.bp-cutbar.is-right').count(), 1); assert.equal(await go().isDisabled(), false);
  // The bar is drawn to scale: her three clips, ending at the ten-second mark.
  const bar = await now().locator('.bp-cutbar').evaluate(el => { const w = el.querySelector('.bp-cuttrack').getBoundingClientRect(), parts = [...el.querySelectorAll('.bp-cuttrack i')].map(i => i.getBoundingClientRect()), mark = el.querySelector('em').getBoundingClientRect();
    return {parts: parts.map(r => Math.round(r.width / w.width * 15)), end: Math.round(parts[2].right - mark.left), inside: mark.right <= w.right + 1}; });
  assert.deepEqual(bar.parts, [2, 5, 3]); assert.ok(Math.abs(bar.end) <= 2, 'her three clips end at the mark'); assert.equal(bar.inside, true, 'the mark’s label stays on the screen');
  const taps = await now().locator('.bp-stepper button').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); }));
  assert.ok(taps.every(x => x >= 44), 'every − and + is big enough for a thumb');
  assert.match(await now().innerText(), /What to cut\s+The start, where you press record\.\s+The end, where you reach for the button\.\s+Any part that shakes\./);
  await look('trim-right');
  // Her words on top: one line about her business, or the line of one of the ideas her clips go with.
  await next(); await title(/^Your words on top$/, 'say');
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), DATA.PICKS.say);
  assert.deepEqual(await now().locator('.bp-opt.is-idea b').allInnerTexts(), ['I’m building Glow & Co. Skin.', 'I’m building this for a mom who takes care of everyone but herself.', LINE, 'I explain every step before I do it. Here’s why.']);
  assert.deepEqual(await now().locator('.bp-opt.is-idea small').allInnerTexts(), ['Goes with all three', 'Goes with clip 1', 'Goes with clip 2', 'Goes with clip 3']);
  assert.equal(await now().locator('.bp-opt.is-idea[aria-pressed=true]').count(), 0);
  assert.match(await now().innerText(), /Where your words go\s+Near the top, where you left room\.\s+Big enough to read on a phone\.\s+Short enough to read in one look\./);
  await now().locator('.bp-opt.is-idea[data-val="My second idea"]').click(); await title(/^Your cut$/, 'cut');
  // Her cut: the phone frame shows her line on top and her first clip, and the list has her seconds.
  assert.equal(await now().locator('#bp-frame .bp-top').innerText(), LINE); assert.equal(await now().locator('#bp-cp').innerText(), 'Clip 1. ' + CLIPS[0]);
  assert.deepEqual(await now().locator('#bp-frame .bp-ticks i').evaluateAll(els => els.map(e => e.style.flexGrow)), ['2', '5', '3']);
  const frame = await now().locator('#bp-frame').evaluate(el => { const f = el.getBoundingClientRect(), t = el.querySelector('.bp-top').getBoundingClientRect(), c = el.querySelector('.bp-cp').getBoundingClientRect(); return [t.top - f.top < f.height / 3, t.bottom <= c.top, t.left >= f.left && t.right <= f.right]; });
  assert.deepEqual(frame, [true, true, true], 'her words sit near the top, above the clip, inside the frame');
  const cutText = await now().innerText();
  assert.match(cutText, /Three clips, 10 seconds, one line\./);
  assert.match(cutText, /Your cut list\s+1\s+An empty chair, by a window\.\s+2 seconds\s+2\s+A mirror, with soft light on it\.\s+5 seconds\s+3\s+Your hands, smoothing a clean sheet\.\s+3 seconds\s+Words on top\s+“Nobody is judging your skin here\.”/);
  assert.match(cutText, /Edit it on your phone\s+Open your app’s editor, or any video editor\.\s+Add your three clips, in this order\.\s+Trim each one to its seconds\.\s+Add your words\. Keep them near the top\.\s+Watch it with the sound off\. Does it still make sense\?\s+Save it to your phone\./);
  assert.match(cutText, /Your path uses it here\s+20\s+Record an educational voiceover\s+Days 31 to 45 · a confidence challenge\s+22\s+Prepare one week of content\s+Days 31 to 45 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0, 'the module links nowhere'); assert.equal(await now().locator('input, textarea, video').count(), 0, 'she types nothing, and the app films nothing');
  // Play: each clip stays up for its own seconds, and her words stay up the whole time.
  await tap('Play my 10 seconds'); await now().locator('#bp-play').filter({hasText: /^Stop$/}).waitFor(); assert.equal(await now().locator('#bp-frame.is-on').count(), 1);
  await cp('Clip 2. ' + CLIPS[1]).waitFor({timeout: 6000}); const two = Date.now();
  assert.deepEqual(await now().locator('#bp-frame .bp-ticks i').evaluateAll(els => els.map(e => e.classList.contains('is-on'))), [true, true, false]);
  assert.equal(await now().locator('#bp-frame .bp-top').innerText(), LINE);
  await cp('Clip 3. ' + CLIPS[2]).waitFor({timeout: 12000}); const held = Date.now() - two;
  assert.ok(held >= 4300, 'her second clip stays up for its five seconds, not for a reading pause: ' + held + ' ms');
  await now().locator('#bp-play').filter({hasText: /^Play it again$/}).waitFor({timeout: 8000}); assert.equal(await now().locator('#bp-frame.is-on').count(), 0);
  await tap('Play it again'); await now().locator('#bp-play').filter({hasText: /^Stop$/}).waitFor(); await cp('Clip 1. ' + CLIPS[0]).waitFor();
  await tap('Stop'); await now().locator('#bp-play').filter({hasText: /^Play it again$/}).waitFor(); assert.equal(await now().locator('#bp-frame.is-on').count(), 0);
  await look('cut');
  await page.evaluate(() => navigator.clipboard.writeText('')); await tap('Copy my cut list'); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('MY 10-SECOND REEL')));
  assert.equal(await copied(), 'MY 10-SECOND REEL\nWords on top: ' + LINE + '\n\nCLIP 1 · 2 seconds\n' + CLIPS[0] + '\n\nCLIP 2 · 5 seconds\n' + CLIPS[1] + '\n\nCLIP 3 · 3 seconds\n' + CLIPS[2]);
  // The challenge is hers to make, in her own editor. Posting is her choice.
  await tap('Now edit it'); await title(/^Edit a 10-second Reel$/, 'challenge-19');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'editing has no camera or voice choice');
  assert.match(await now().innerText(), /Confidence challenge 19 of 47[\s\S]*Edit it on your phone\. Post it when you’re ready, not before\.[\s\S]*Open your app’s editor, or any video editor\. Add your three clips, in order\.[\s\S]*Trim each one to its seconds\. Put your words on top\. Save it\.[\s\S]*Come back and tap I did it\.[\s\S]*Post it when you’re ready, not before\. This app posts nothing for you\./);
  await page.evaluate(() => navigator.clipboard.writeText('')); await now().locator('.bp-foot [data-bp=copy-cut]').click(); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('MY 10-SECOND REEL')));
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep your Reel\. Lesson 22 puts it in your first week\.$/}).waitFor(); await look('challenge-19-done');
  await tap('Finish'); await title(/^You know how to cut a Reel\.$/, 'finish-19');
  assert.match(await now().innerText(), /Lesson 19 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Reel · Lesson 19\s+Done Dec 3\.\s/); await look('business-after-19');
  const nineteen = await program();
  assert.deepEqual(nineteen.done, EIGHTEEN.concat(['reel'])); assert.deepEqual(nineteen.chal.reel, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual([nineteen.picks.cut1, nineteen.picks.cut2, nineteen.picks.cut3, nineteen.picks.say], [0, undefined, 1, 2], 'her seconds and her line are kept as positions; a clip she never trimmed keeps nothing');
  assert.equal(nineteen.picks.teach, 3); assert.equal(nineteen.words, undefined); assert.equal(nineteen.posts, undefined);
  const up = await online(); assert.equal(up.picks.say, 2); assert.equal(up.words, undefined);
  // Today moves on to Lesson 20, and My Path shows all eight of Phase 3 open.
  await dock('Today'); await stage.getByText('Lesson 20 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'reel');
  await reach(stage, 'reel').then(() => stage.locator('[data-bp=lesson][data-id=reel]').waitFor()); await look('path-phase-3-19');
  assert.match(await pathRows(stage), /19 · Basic video editing\s+Challenge: edit a 10-second Reel\s+Done[\s\S]*20 · Hooks, captions and storytelling/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  // Opened again, her cut is as she left it.
  await reach(stage, 'reel').then(() => stage.locator('[data-bp=lesson][data-id=reel]').click()); await title(/^Ten seconds is enough\.$/, 'hook-19-again'); await tap('Let’s go'); await title(/^Trim to ten$/, 'trim-again');
  assert.deepEqual(await lens(), ['2 seconds', '5 seconds', '3 seconds']); assert.equal(await go().isDisabled(), false);
  await next(); await title(/^Your words on top$/, 'say-again');
  assert.deepEqual(await now().locator('.bp-opt.is-idea[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['My second idea']);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: no ideas tapped, no name. She still gets three clips and four lines, and nothing is made up for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'reel');
  await reach(stage, 'reel').then(() => stage.locator('[data-bp=lesson][data-id=reel]').click()); await title(/^Ten seconds is enough\.$/, 'hook-19-bare'); await tap('Let’s go'); await title(/^Trim to ten$/, 'trim-bare');
  const bareClips = await now().locator('.bp-cut > p').allInnerTexts();
  assert.equal(bareClips.length, 3); bareClips.forEach(c => assert.ok(DATA.IDEAS.some(x => x[4] === c), 'a clip from the list: ' + c));
  for (const [k, d] of [[0, -1], [0, -1], [1, -1], [1, -1], [2, -1]]) await trim(k, d).click();
  assert.equal(await say(), '10 seconds. Just right.'); await next(); await title(/^Your words on top$/, 'say-bare');
  assert.equal(await now().locator('.bp-opt.is-idea').count(), 4); assert.equal(await now().locator('.bp-opt.is-idea b').first().innerText(), 'I’m building something of my own.');
  await now().locator('.bp-opt.is-idea').first().click(); await title(/^Your cut$/, 'cut-bare');
  assert.equal(await now().locator('#bp-frame .bp-top').innerText(), 'I’m building something of my own.'); assert.equal(await now().locator('#bp-cp').innerText(), 'Clip 1. ' + bareClips[0]);
  await next(); await title(/^Edit a 10-second Reel$/, 'challenge-19-bare'); await tap('I’ll do it later'); await title(/^You know how to cut a Reel\.$/, 'finish-19-bare');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  await page.locator('.bp-flow .c-x').click(); await closed();
  const skipped = await program();
  assert.deepEqual(skipped.done, ['intro', 'reel']); assert.deepEqual([skipped.picks.cut1, skipped.picks.cut2, skipped.picks.cut3, skipped.picks.say], [1, 1, 2, 0]); assert.deepEqual(skipped.chal.reel, {state: 'later'});

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/followers|go viral|algorithm|guarantee|trending/i.test(words), 'it promises no audience and no result');
  await page.close();
}

/* Walk N (Build 319): Lesson 20. She picks how she opens, sees her own points of Lesson 18 as a short script, picks
   how she closes, gets a caption made of the same words, and records it with her own voice recorder. */
async function walkN(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 19. In Lesson 18 she tapped "The first ten minutes" and typed three points.
  const NINETEEN = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel'];
  const POINTS = ['We sit and talk first.', 'I ask what you want to feel.', 'You choose what we do.'];
  await page.evaluate(([day, done, picks, words]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => h.G.setProgram(h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', 'Glow & Co. Skin'), K, {startedOn: day, done, picks, words}), true); },
    [D, NINETEEN, {'q.cam': 0, pull: 2, who: 1, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 1, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0}, {pt1: POINTS[0], pt2: POINTS[1], pt3: POINTS[2]}]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 5 of 12 · Find your voice[\s\S]*Lesson 20 of 47[\s\S]*Open with a hook[\s\S]*Your challenge: record an educational voiceover/);
  await look('today-20');
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const copied = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
  const parts = () => now().locator('.bp-vo small').allInnerTexts(), said = () => now().locator('.bp-vo p').allInnerTexts();
  const closer = v => now().locator('[data-bp=closer][data-val="' + v + '"]');
  const cp = text => now().locator('#bp-cp').filter({hasText: text});
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const ASK = 'Wondering what the first ten minutes are like?';

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^The first line does the work\.$/, 'hook-20');
  assert.match(await now().innerText(), /Lesson 20 · Hooks, captions and storytelling[\s\S]*You leave with: a hook, a short script and a caption for your first voiceover[\s\S]*Then your challenge: record an educational voiceover/);
  // How she opens: her topic of Lesson 18, three ways in. Nothing is picked for her.
  await tap('Let’s go'); await title(/^How will you open\?$/, 'opener');
  assert.match(await now().innerText(), /Your topic from Lesson 18, three ways in\. Tap the one that sounds like you\./);
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), DATA.PICKS.opener);
  assert.deepEqual(await now().locator('.bp-opt.is-idea b').allInnerTexts(), ['What happens in the first ten minutes with me.', ASK, 'If you’ve never booked before, this is for you.']);
  assert.deepEqual(await now().locator('.bp-opt.is-idea small').allInnerTexts(), ['Just say it. Clear beats clever.', 'Ask a question. It starts a conversation.', 'Talk to one person. One person feels spoken to.']);
  assert.equal(await now().locator('.bp-opt.is-idea[aria-pressed=true]').count(), 0);
  await now().locator('.bp-opt.is-idea[data-val="Ask a question"]').click(); await title(/^Keep it short$/, 'short');
  // Her script: her hook, her own three points, a close. The words between are hers, as she typed them.
  assert.deepEqual(await parts(), ['Hook', 'Point 1', 'Point 2', 'Point 3', 'Close']);
  assert.deepEqual(await said(), [ASK].concat(POINTS, ['Save this for later.']));
  assert.match(await now().innerText(), /A hook, your own points, a close\. About 12 seconds out loud\./);
  assert.deepEqual(await now().locator('[data-bp=closer]').allInnerTexts(), ['Save this for later.', 'Follow along.', 'Send this to a friend.']);
  assert.deepEqual(await now().locator('[data-bp=closer][aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['Save it']);
  await closer('Follow').click(); await now().locator('.bp-vo p').last().filter({hasText: /^Follow along\.$/}).waitFor();
  assert.deepEqual(await now().locator('[data-bp=closer][aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['Follow']);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.val), 'Follow', 'the close she tapped keeps the focus');
  assert.match(await now().innerText(), /About 11 seconds out loud\./);
  await page.evaluate(() => navigator.clipboard.writeText('')); await tap('Copy my script'); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('Wondering')));
  assert.equal(await copied(), [ASK].concat(POINTS, ['Follow along.']).join('\n'));
  const shortText = await now().innerText();
  assert.match(shortText, /Make it shorter\s+One breath for each line\.\s+Cut any word you wouldn’t say to a friend\.\s+Stop when you’ve said it\./);
  // Lesson 09 said she would tell her story shorter here: the same shape, around her one line.
  assert.match(shortText, /Your story, shorter\s+The same shape tells your story: a hook, your one line, a close\.\s+I’m building a place where busy moms feel cared for\./);
  await look('short');
  // Her caption is made of the same words, with her business at the end.
  await next(); await title(/^Your caption$/, 'caption');
  const CAPTION = ASK + '\n\n1. ' + POINTS[0] + '\n2. ' + POINTS[1] + '\n3. ' + POINTS[2] + '\n\nFollow along. I’m building Glow & Co. Skin.';
  assert.equal((await now().locator('#bp-capt').innerText()).replace(/\r\n/g, '\n'), CAPTION);
  await page.evaluate(() => navigator.clipboard.writeText('')); await tap('Copy my caption'); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('Wondering')));
  assert.equal(await copied(), CAPTION);
  const capText = await now().innerText();
  assert.match(capText, /What a caption does\s+First line: your hook, again\.\s+Middle: what you said, in a few lines\.\s+Last line: one small thing to do\./);
  assert.match(capText, /It fits your carousel too\s+Same topic, same words\. Paste it under your slides from Lesson 18\./);
  assert.match(capText, /Before you post\s+Keep it to what your license covers\. Your board has the rules\.\s+Keep it general\. A post can’t see anyone’s skin\.\s+Don’t promise a result\.\s+Post it when you’re ready, not before\./);
  assert.match(capText, /Your path uses it here\s+21\s+Record your first talking head\s+Days 31 to 45 · a confidence challenge\s+22\s+Prepare one week of content\s+Days 31 to 45 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0, 'the module links nowhere'); assert.equal(await now().locator('input, textarea, audio, video').count(), 0, 'she types nothing, and the app records nothing');
  await look('caption');
  // The challenge is her voice. There is no camera choice, and the app records nothing.
  await tap('Now record it'); await title(/^Record an educational voiceover$/, 'challenge-20');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'a voiceover has no camera choice'); assert.equal(await now().locator('#bp-mid .bp-wave').count(), 1);
  assert.match(await now().innerText(), /Confidence challenge 20 of 47[\s\S]*Voice only\. No face needed\. You can lay it over your clips later\.[\s\S]*Practice your lines here, once\.[\s\S]*Record it with your phone’s own voice recorder\. Keep it\.[\s\S]*Come back and tap I did it\.[\s\S]*Private\. It stays on your phone\. This app doesn’t record or keep it\./);
  assert.equal(await now().locator('#bp-cp').innerText(), ASK); assert.equal(await now().locator('#bp-frame .bp-ticks i').count(), 5);
  await tap('Practice my lines'); await cp(POINTS[0]).waitFor({timeout: 8000}); assert.equal(await now().locator('#bp-frame.is-on').count(), 1);
  await tap('Stop'); assert.equal(await now().locator('#bp-frame.is-on').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep the file\. You’ll want it on Day 90\.$/}).waitFor(); await look('challenge-20-done');
  await tap('Finish'); await title(/^You know how to open\.$/, 'finish-20');
  assert.match(await now().innerText(), /Lesson 20 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Voice · Lesson 20\s+Done Dec 3\. It’s on your phone\./); await look('business-after-20');
  const twenty = await program();
  assert.deepEqual(twenty.done, NINETEEN.concat(['hooks'])); assert.deepEqual(twenty.chal.hooks, {state: 'done', mode: 'voice', on: D});
  assert.deepEqual([twenty.picks.opener, twenty.picks.closer], [1, 1], 'how she opens and how she closes are kept as positions');
  assert.deepEqual(twenty.words, {pt1: POINTS[0], pt2: POINTS[1], pt3: POINTS[2]}, 'her points are the ones she typed in Lesson 18: nothing new is kept'); assert.equal(twenty.posts, undefined);
  const up = await online(); assert.deepEqual([up.picks.opener, up.picks.closer], [1, 1]); assert.equal(up.words, undefined, 'her words stay on her device');
  // Today moves on to Lesson 21, and My Path shows all eight of Phase 3 open.
  await dock('Today'); await stage.getByText('Lesson 21 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'hooks');
  await reach(stage, 'hooks').then(() => stage.locator('[data-bp=lesson][data-id=hooks]').waitFor()); await look('path-phase-3-20');
  assert.match(await pathRows(stage), /20 · Hooks, captions and storytelling\s+Challenge: record an educational voiceover\s+Done[\s\S]*21 · Speaking naturally on camera/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  // Opened again, her hook and her close are as she left them.
  await reach(stage, 'hooks').then(() => stage.locator('[data-bp=lesson][data-id=hooks]').click()); await title(/^The first line does the work\.$/, 'hook-20-again'); await tap('Let’s go'); await title(/^How will you open\?$/, 'opener-again');
  assert.deepEqual(await now().locator('.bp-opt.is-idea[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['Ask a question']);
  await now().locator('.bp-opt.is-idea[data-val="Talk to one person"]').click(); await title(/^Keep it short$/, 'short-again');
  assert.deepEqual(await said(), ['If you’ve never booked before, this is for you.'].concat(POINTS, ['Follow along.']));
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: no topic tapped, no points typed, no name, and she would rather not be on camera.
  // She still gets three ways to open. Her script asks her three questions to answer out loud, and nothing is made up for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'hooks');
  await reach(stage, 'hooks').then(() => stage.locator('[data-bp=lesson][data-id=hooks]').click()); await title(/^The first line does the work\.$/, 'hook-20-bare'); await tap('Let’s go'); await title(/^How will you open\?$/, 'opener-bare');
  assert.match(await now().innerText(), /One topic, three ways in\. Tap the one that sounds like you\./);
  assert.deepEqual(await now().locator('.bp-opt.is-idea b').allInnerTexts(), ['What I wish people knew before their first visit.', 'Nervous before a first visit?', 'If your first visit is coming up, this is for you.']);
  await now().locator('.bp-opt.is-idea').first().click(); await title(/^Keep it short$/, 'short-bare');
  assert.deepEqual(await parts(), ['Hook', 'Answer out loud', 'Answer out loud', 'Answer out loud', 'Close']);
  assert.deepEqual(await said(), ['What I wish people knew before their first visit.'].concat(DATA.TEACH.asks[0], ['Save this for later.']));
  const bareShort = await now().innerText();
  assert.match(bareShort, /A hook, three answers out loud, a close\./); assert.ok(!/Your story, shorter|seconds out loud/.test(bareShort), 'no story card before her story, and no length for words she has not said yet');
  await next(); await title(/^Your caption$/, 'caption-bare');
  assert.equal((await now().locator('#bp-capt').innerText()).replace(/\r\n/g, '\n'), 'What I wish people knew before their first visit.\n\nSave this for later.');
  const bareCap = await now().innerText();
  assert.ok(!/It fits your carousel too|I’m building/.test(bareCap), 'no carousel before Lesson 18, and no business name she has not chosen');
  assert.match(bareCap, /Before you post[\s\S]*Don’t promise a result\./);
  await next(); await title(/^Record an educational voiceover$/, 'challenge-20-bare');
  assert.equal(await now().locator('#bp-modes').count(), 0); assert.equal(await now().locator('#bp-cp').innerText(), 'What I wish people knew before their first visit.');
  await tap('I’ll do it later'); await title(/^You know how to open\.$/, 'finish-20-bare');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  await page.locator('.bp-flow .c-x').click(); await closed();
  const skipped = await program();
  assert.deepEqual(skipped.done, ['intro', 'hooks']); assert.deepEqual([skipped.picks.opener, skipped.picks.closer], [0, undefined]); assert.deepEqual(skipped.chal.hooks, {state: 'later'}); assert.equal(skipped.words, undefined);

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/followers|go viral|algorithm|guarantee|trending/i.test(words), 'it promises no audience and no result');
  await page.close();
}

/* Walk O (Build 320): Lesson 21. She taps who she talks to, sees her 20 seconds built from her own answers, taps which
   strength she says, follows a short warm-up, and records with her own camera. A founder who said she would rather not
   be on camera gets the same module on her voice. */
async function walkO(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 20. In Lesson 03 she named three strengths, and said the camera was the thing that scared her.
  const TWENTY = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks'];
  await page.evaluate(([day, done, picks]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => h.G.setProgram(h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', 'Glow & Co. Skin'), K, {startedOn: day, done, picks}), true); },
    [D, TWENTY, {'q.cam': 0, pull: 2, who: 1, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 0, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1}]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 5 of 12 · Find your voice[\s\S]*Lesson 21 of 47[\s\S]*Say it to one person[\s\S]*Your challenge: record your first talking head/);
  await look('today-21');
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const copied = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
  const parts = () => now().locator('.bp-vo small').allInnerTexts(), said = () => now().locator('.bp-vo p').allInnerTexts();
  const bring = v => now().locator('[data-bp=bring][data-val="' + v + '"]');
  const cp = text => now().locator('#bp-cp').filter({hasText: text});
  const mode = () => now().locator('#bp-modes [aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.id));
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const FRIEND = 'A friend asked what I’m building. So here it is.', LINE = 'I’m building a place where busy moms feel cared for.';

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Talk to one person\.$/, 'hook-21');
  assert.match(await now().innerText(), /Lesson 21 · Speaking naturally on camera[\s\S]*You leave with: a 20-second script in your own words, and a warm-up[\s\S]*Then your challenge: record your first talking head/);
  // Who she talks to: her person of Lesson 08, a friend, or herself a year ago. Nothing is picked for her.
  await tap('Let’s go'); await title(/^Who are you talking to\?$/, 'toone');
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), DATA.PICKS.talkto);
  assert.deepEqual(await now().locator('.bp-opt.is-idea b').allInnerTexts(), ['This is for a mom who takes care of everyone but herself.', FRIEND, 'A year ago, I wouldn’t have filmed this.']);
  assert.deepEqual(await now().locator('.bp-opt.is-idea small').allInnerTexts(), ['My future client. The person you met in Lesson 08.', 'A friend. Someone who already likes you.', 'Me, a year ago. The you who wasn’t sure yet.']);
  assert.equal(await now().locator('.bp-opt.is-idea[aria-pressed=true]').count(), 0);
  await now().locator('.bp-opt.is-idea[data-val="A friend"]').click(); await title(/^Your 20 seconds$/, 'say20');
  // Her script: her name, who it is for, her one line of Lesson 09, a strength of Lesson 03, and goodbye. All hers.
  assert.deepEqual(await parts(), ['Hello', 'Who it’s for', 'What you’re building', 'What you bring', 'Goodbye']);
  assert.deepEqual(await said(), ['Hi, I’m Emma.', FRIEND, LINE, 'People feel at ease around me.', 'That’s me. More soon.']);
  assert.match(await now().innerText(), /Built from what you already told us\. About 14 seconds out loud, so there’s room to breathe\./);
  assert.deepEqual(await now().locator('[data-bp=bring]').allInnerTexts(), ['I’m good with people', 'I notice small things', 'I love to learn']);
  assert.deepEqual(await now().locator('[data-bp=bring][aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['1']);
  await bring('3').click(); await now().locator('.bp-vo p').nth(3).filter({hasText: /^I never stop learning\.$/}).waitFor();
  assert.deepEqual(await now().locator('[data-bp=bring][aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['3']);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.val), '3', 'the strength she tapped keeps the focus');
  assert.match(await now().innerText(), /About 13 seconds out loud/);
  const SCRIPT = ['Hi, I’m Emma.', FRIEND, LINE, 'I never stop learning.', 'That’s me. More soon.'];
  await page.evaluate(() => navigator.clipboard.writeText('')); await tap('Copy my script'); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('Hi, I')));
  assert.equal(await copied(), SCRIPT.join('\n'));
  assert.match(await now().innerText(), /Say it like you talk\s+Say it your way\. These lines are a start, not a script to read\.\s+Talk a little slower than feels normal\.\s+If you trip on a word, keep going\./);
  assert.equal(await now().locator('a[href]').count(), 0, 'the module links nowhere'); assert.equal(await now().locator('input, textarea, audio, video').count(), 0, 'she types nothing, and the app records nothing');
  await look('say20');
  // Set up, then warm up. The camera was the thing she named in Lesson 03, so the module says it remembers.
  await next(); await title(/^Set up, then warm up$/, 'warm');
  assert.equal(await now().locator('#bp-cp').innerText(), 'Drop your shoulders.'); assert.equal(await now().locator('#bp-mid .bp-sil').count(), 1);
  assert.deepEqual(await now().locator('#bp-frame .bp-ticks i').evaluateAll(els => els.map(e => e.style.flexGrow)), ['3', '4', '4', '3']);
  const warmText = await now().innerText();
  assert.match(warmText, /You named this one\s+In Lesson 03, this was the thing that scared you\. Your first small step was ten seconds that nobody would see\. This is twenty\. Nobody sees these either\./);
  assert.match(warmText, /Set up\s+Phone at eye level\. Lean it on a shelf\.\s+Face the window, like in Lesson 17\.\s+Stand an arm’s length away\.\s+Look at the lens, not at yourself\./);
  assert.match(warmText, /Three takes\s+Take one is only to hear your voice\.\s+Take two is for the nerves\.\s+Take three is the one you keep\./);
  assert.match(warmText, /Your path uses it here\s+22\s+Prepare one week of content\s+Days 31 to 45 · a confidence challenge\s+45\s+Record your business introduction\s+Days 76 to 90 · a confidence challenge/i);
  assert.ok(!/You said you’d rather not/.test(warmText));
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, audio, video').count(), 0);
  // Play: each thing to do stays up for its own seconds.
  await tap('Play my warm-up'); await now().locator('#bp-play').filter({hasText: /^Stop$/}).waitFor(); assert.equal(await now().locator('#bp-frame.is-on').count(), 1);
  await cp('Breathe out, slowly.').waitFor({timeout: 6000}); const two = Date.now();
  assert.deepEqual(await now().locator('#bp-frame .bp-ticks i').evaluateAll(els => els.map(e => e.classList.contains('is-on'))), [true, true, false, false]);
  await cp('Say hi out loud, like a friend just walked in.').waitFor({timeout: 9000}); const held = Date.now() - two;
  assert.ok(held >= 3300, 'breathing out stays up for its four seconds, not for a reading pause: ' + held + ' ms');
  await now().locator('#bp-play').filter({hasText: /^Play it again$/}).waitFor({timeout: 12000}); assert.equal(await now().locator('#bp-frame.is-on').count(), 0);
  assert.equal(await now().locator('#bp-cp').innerText(), 'Smile. You’re ready.');
  await tap('Play it again'); await now().locator('#bp-play').filter({hasText: /^Stop$/}).waitFor(); await cp('Drop your shoulders.').waitFor();
  await tap('Stop'); await now().locator('#bp-play').filter({hasText: /^Play it again$/}).waitFor(); assert.equal(await now().locator('#bp-frame.is-on').count(), 0);
  await look('warm');
  // The challenge reads her script and starts on camera, because she said the camera is fine. Voice only is one tap away.
  await tap('Now record it'); await title(/^Record your first talking head$/, 'challenge-21');
  assert.deepEqual(await mode(), ['video']); assert.equal(await now().locator('#bp-modes button').count(), 2);
  assert.match(await now().innerText(), /Confidence challenge 21 of 47[\s\S]*Three takes\. Keep the one that sounds like you\.[\s\S]*Practice your lines here, once\.[\s\S]*Record it with your phone’s own camera\. Keep it\.[\s\S]*Come back and tap I did it\.[\s\S]*Private\. It stays on your phone\. This app doesn’t record or keep it\./);
  assert.equal(await now().locator('#bp-cp').innerText(), 'Hi, I’m Emma.'); assert.equal(await now().locator('#bp-frame .bp-ticks i').count(), 5);
  await tap('Practice my lines'); await cp(FRIEND).waitFor({timeout: 8000}); await tap('Stop');
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep the file\. You’ll want it on Day 90\.$/}).waitFor(); await look('challenge-21-done');
  await tap('Finish'); await title(/^You said it to one person\.$/, 'finish-21');
  assert.match(await now().innerText(), /Lesson 21 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Video · Lesson 21\s+Done Dec 3\. It’s on your phone\./); await look('business-after-21');
  const done21 = await program();
  assert.deepEqual(done21.done, TWENTY.concat(['talk'])); assert.deepEqual(done21.chal.talk, {state: 'done', mode: 'video', on: D});
  assert.deepEqual([done21.picks.talkto, done21.picks.bring], [1, 2], 'who she talks to and which strength she says are kept as positions');
  assert.equal(done21.words, undefined, 'nothing typed, nothing kept'); assert.equal(done21.posts, undefined);
  const up = await online(); assert.deepEqual([up.picks.talkto, up.picks.bring], [1, 2]); assert.equal(up.words, undefined);
  // Today moves on to Lesson 22, and My Path shows all eight of Phase 3 open.
  await dock('Today'); await stage.getByText('Lesson 22 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'talk');
  await reach(stage, 'talk').then(() => stage.locator('[data-bp=lesson][data-id=talk]').waitFor()); await look('path-phase-3-21');
  assert.match(await pathRows(stage), /21 · Speaking naturally on camera\s+Challenge: record your first talking head\s+Done[\s\S]*22 · Scheduling and consistency/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  // Opened again, who she talks to and her strength are as she left them.
  await reach(stage, 'talk').then(() => stage.locator('[data-bp=lesson][data-id=talk]').click()); await title(/^Talk to one person\.$/, 'hook-21-again'); await tap('Let’s go'); await title(/^Who are you talking to\?$/, 'toone-again');
  assert.deepEqual(await now().locator('.bp-opt.is-idea[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val)), ['A friend']);
  await now().locator('.bp-opt.is-idea[data-val="Me, a year ago"]').click(); await title(/^Your 20 seconds$/, 'say20-again');
  assert.deepEqual(await said(), ['Hi, I’m Emma.', 'A year ago, I wouldn’t have filmed this.', LINE, 'I never stop learning.', 'That’s me. More soon.']);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead and said she would rather not be on camera: no person met, no strength named, no business name.
  // Nothing is made up for her, and the whole module stays open to her on her voice.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'talk');
  await reach(stage, 'talk').then(() => stage.locator('[data-bp=lesson][data-id=talk]').click()); await title(/^Talk to one person\.$/, 'hook-21-bare'); await tap('Let’s go'); await title(/^Who are you talking to\?$/, 'toone-bare');
  assert.equal(await now().locator('.bp-opt.is-idea b').first().innerText(), 'This is for the person I want to help.');
  assert.equal(await now().locator('.bp-opt.is-idea small').first().innerText(), 'My future client. Lesson 08 is where you meet them.');
  await now().locator('.bp-opt.is-idea').first().click(); await title(/^Your 20 seconds$/, 'say20-bare');
  assert.deepEqual(await parts(), ['Hello', 'Who it’s for', 'What you’re building', 'Goodbye']);
  assert.deepEqual(await said(), ['Hi, I’m Emma.', 'This is for the person I want to help.', 'I’m building something of my own.', 'That’s me. More soon.']);
  const bareSay = await now().innerText();
  assert.match(bareSay, /A few short lines to start from\. About 9 seconds out loud, so there’s room to breathe\./); assert.match(bareSay, /Lesson 03 adds what you bring\./);
  assert.equal(await now().locator('[data-bp=bring]').count(), 0, 'no strength is offered that she did not name');
  await next(); await title(/^Set up, then warm up$/, 'warm-bare');
  assert.equal(await now().locator('#bp-mid .bp-wave').count(), 1, 'her warm-up shows her voice, not a face'); assert.equal(await now().locator('#bp-mid .bp-sil').count(), 0);
  const bareWarm = await now().innerText();
  assert.match(bareWarm, /You said you’d rather not\s+That still stands\. Voice only counts here\. Your face can wait until you want it\./);
  assert.match(bareWarm, /Set up\s+A quiet room, with the door closed\.\s+Hold the phone a hand away from your mouth\.\s+Stand up\. It opens your voice\./);
  assert.ok(!/You named this one|Phone at eye level|Look at the lens/.test(bareWarm), 'nothing about a camera she did not ask for');
  await look('warm-bare');
  await next(); await title(/^Record your first talking head$/, 'challenge-21-bare');
  assert.deepEqual(await mode(), ['voice'], 'her challenge starts on her voice'); assert.equal(await now().locator('#bp-tool').innerText(), 'voice recorder'); assert.equal(await now().locator('#bp-mid .bp-wave').count(), 1);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\./}).waitFor();
  await tap('Finish'); await title(/^You said it to one person\.$/, 'finish-21-bare');
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Voice · Lesson 21\s+Done Dec 3\. It’s on your phone\./);
  const skipped = await program();
  assert.deepEqual(skipped.done, ['intro', 'talk']); assert.deepEqual([skipped.picks.talkto, skipped.picks.bring], [0, undefined]); assert.deepEqual(skipped.chal.talk, {state: 'done', mode: 'voice', on: D});

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/followers|go viral|algorithm|guarantee|trending/i.test(words), 'it promises no audience and no result');
  await page.close();
}

/* Walk P (Build 321): Lesson 22. She taps how many posts a week she can keep and the day she starts. Her week is what she
   already made, then her own ideas. Her talking head stays out of it. The app posts and schedules nothing: it offers a
   reminder file, made on her device. A founder who skipped ahead gets a week of her own ideas, all still to make. */
async function walkP(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 21. Her slides, her Reel and her talking head are done; her voiceover is waiting;
  // her why is a post in My Business. Her weekly time of Lesson 04 is Sunday.
  const TWENTYONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk'];
  const MADE = {teach: {state: 'done', mode: 'photo', on: D}, reel: {state: 'done', mode: 'photo', on: D}, hooks: {state: 'later'}, talk: {state: 'done', mode: 'video', on: D}};
  await page.evaluate(([day, done, picks, chal]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => h.G.setProgram(h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', 'Glow & Co. Skin'), K, {startedOn: day, done, picks, chal, posts: {why: {tone: 0, aud: 0}}}), true); },
    [D, TWENTYONE, {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 0, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1}, MADE]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 5 of 12 · Find your voice[\s\S]*Lesson 22 of 47[\s\S]*Plan a week you can keep[\s\S]*Your challenge: prepare one week of content/);
  await look('today-22');
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const copied = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
  const copyWeek = async () => { await page.evaluate(() => navigator.clipboard.writeText('')); await tap('Copy my week'); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('MY FIRST WEEK'))); return copied(); };
  const heads = () => now().locator('.bp-card > .bp-k').allInnerTexts(), says = () => now().locator('.bp-say').allInnerTexts();
  const pills = () => now().locator('.bp-wkst').evaluateAll(els => els.map(e => [e.innerText, e.classList.contains('is-ready')]));
  const start = () => now().locator('[data-bp=wstart][aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val));
  const pace = () => now().locator('.bp-opt.is-idea[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val));
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const SLIDES = 'What happens in the first ten minutes with me.', REEL = 'I’m building Glow & Co. Skin.', WHY = 'You take care of everybody. Who takes care of you?', VO = 'Wondering what the first ten minutes are like?';

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^A small week you keep beats a big week you miss\.$/, 'hook-22');
  assert.match(await now().innerText(), /Lesson 22 · Scheduling and consistency[\s\S]*You leave with: your first week of posts, on days you picked[\s\S]*Then your challenge: prepare one week of content/);
  // How many a week: three choices, small first. Nothing is picked for her.
  await tap('Let’s go'); await title(/^How many can you keep\?$/, 'pace');
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), DATA.PICKS.pace);
  assert.deepEqual(await now().locator('.bp-opt.is-idea small').allInnerTexts(), ['Easy to keep. A good place to start.', 'A steady rhythm.', 'For a week with more room.']);
  assert.deepEqual(await pace(), []);
  await now().locator('.bp-opt.is-idea[data-val="Three a week"]').click(); await title(/^Your first week$/, 'myweek');
  // Her week starts the day after her weekly time (Sunday), and holds what she already made, in order. All three are ready.
  assert.deepEqual(await start(), ['Monday']);
  assert.deepEqual(await now().locator('[data-bp=wstart]').allInnerTexts(), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  assert.deepEqual(await heads(), ['The day you start', 'Monday · Carousel', 'Wednesday · Reel', 'Friday · Carousel', 'Not in your week', 'The week after']);
  assert.deepEqual(await says(), [SLIDES, REEL, WHY]);
  assert.deepEqual(await pills(), [['Ready', true], ['Ready', true], ['Ready', true]]);
  const first = await now().innerText();
  assert.match(first, /Three a week\. What you already made goes first\. Then your own ideas\./);
  assert.match(first, /Your slides, from Lesson 18\s+Ready[\s\S]*Your Reel, from Lesson 19\s+Ready[\s\S]*Your why, from Lesson 02\s+Ready/);
  // Her talking head was promised private. It is named, and left out.
  assert.match(first, /Not in your week\s+Your talking head from Lesson 21\. It stays private until you want to post it\./);
  // The week after: her voiceover, which is still to make, then the ideas she tapped in Lesson 16.
  assert.deepEqual(await now().locator('.bp-ln p').allInnerTexts(), [VO, 'I’m building this for a mom who takes care of everyone but herself.', '“Nobody is judging your skin here.”']);
  await look('myweek');
  // She moves her first day. The days move with it, the posts stay in order, and the day she tapped keeps the focus.
  await now().locator('[data-bp=wstart][data-val=Tuesday]').click(); await now().locator('.bp-card > .bp-k').filter({hasText: /^Tuesday · Carousel$/}).waitFor();
  assert.deepEqual(await start(), ['Tuesday']); assert.deepEqual(await heads(), ['The day you start', 'Tuesday · Carousel', 'Thursday · Reel', 'Saturday · Carousel', 'Not in your week', 'The week after']);
  assert.deepEqual(await says(), [SLIDES, REEL, WHY]);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.val), 'Tuesday', 'the day she tapped keeps the focus');
  assert.equal(await copyWeek(), 'MY FIRST WEEK\n\nTUESDAY · Carousel\n' + SLIDES + '\nYour slides, from Lesson 18 · Ready\n\nTHURSDAY · Reel\n' + REEL + '\nYour Reel, from Lesson 19 · Ready\n\nSATURDAY · Carousel\n' + WHY + '\nYour why, from Lesson 02 · Ready');
  assert.equal(await now().locator('a[href]').count(), 0, 'the module links nowhere'); assert.equal(await now().locator('input, textarea, audio, video').count(), 0, 'she types nothing');
  // Back, and she takes four a week. Her voiceover joins the week, and it says plainly that it is still to make.
  await now().locator('.bp-back').click(); await title(/^How many can you keep\?$/, 'pace-again'); assert.deepEqual(await pace(), ['Three a week']);
  await now().locator('.bp-opt.is-idea[data-val="Four a week"]').click(); await title(/^Your first week$/, 'myweek-four');
  assert.deepEqual(await start(), ['Tuesday']);
  assert.deepEqual(await heads(), ['The day you start', 'Tuesday · Carousel', 'Wednesday · Reel', 'Friday · Carousel', 'Sunday · Voiceover', 'Not in your week', 'The week after']);
  assert.deepEqual(await says(), [SLIDES, REEL, WHY, VO]);
  assert.deepEqual(await pills(), [['Ready', true], ['Ready', true], ['Ready', true], ['To make', false]]);
  assert.match(await now().innerText(), /Four a week\.[\s\S]*Your voiceover, from Lesson 20\s+To make/);
  const after = await now().locator('.bp-ln p').allInnerTexts();
  assert.equal(after.length, 4); assert.deepEqual(after.slice(0, 2), ['I’m building this for a mom who takes care of everyone but herself.', '“Nobody is judging your skin here.”']);
  assert.ok(!after.includes(SLIDES) && !after.includes(VO) && new Set(after).size === 4, 'nothing in her week is offered again');
  const fit = await now().locator('.bp-wkst').evaluateAll(els => els.every(e => { const r = e.getBoundingClientRect(), c = e.closest('.bp-card').getBoundingClientRect(); return r.left >= c.left && r.right <= c.right; }));
  assert.ok(fit, 'every pill sits inside its card');
  await look('myweek-four');
  // Make it stick: her post days, her sitting, a reminder file and how to keep it small.
  await next(); await title(/^Make it stick$/, 'stick');
  const stick = await now().innerText();
  assert.match(stick, /Your post days are Tuesday, Wednesday, Friday and Sunday\./);
  assert.match(stick, /Your sitting\s+Your business time is on Sunday\. Get your week ready then\./);
  assert.match(stick, /A reminder on each post day\s+We make the file\. You open it once\. A reminder is only a nudge\. This app posts nothing for you\./);
  assert.match(stick, /Keep it small\s+Get them ready in one sitting\. Post them one at a time\.\s+Missed a day\? Post it the next day\. Nothing is lost\.\s+Next week: the same days, the next ideas\./);
  assert.match(stick, /Your path uses it here\s+45\s+Prelaunch marketing and waitlists\s+Days 76 to 90/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, audio, video').count(), 0);
  // The file is made on her device: all day, every week, on her four days, starting on her next post day (Friday, Dec 4).
  const [file] = await Promise.all([page.waitForEvent('download'), tap('Add my post days to my calendar')]);
  assert.equal(file.suggestedFilename(), 'my-post-days.ics');
  const ics = fs.readFileSync(await file.path(), 'utf8');
  assert.match(ics, /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/); assert.match(ics, /\r\nDTSTART;VALUE=DATE:20261204\r\nRRULE:FREQ=WEEKLY;BYDAY=SU,TU,WE,FR\r\nSUMMARY:Post day\r\n/);
  assert.match(ics, /\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n$/); assert.equal(ics.split('BEGIN:VEVENT').length, 2, 'one event');
  assert.ok(!/VALARM|DURATION|LOCATION|ATTENDEE|ORGANIZER|https?:/i.test(ics), 'no alarm, no time of day, no link, nobody invited');
  assert.ok(!ics.includes('Emma') && !ics.includes('Glow') && !ics.includes(SLIDES), 'her name, her business and her posts are not in the file');
  await look('stick');
  // The challenge is hers to do: no camera choice, her own steps, and her week one tap away.
  await tap('Now get it ready'); await title(/^Prepare one week of content$/, 'challenge-22');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera choice'); assert.equal(await now().locator('#bp-mid svg').count(), 1);
  assert.match(await now().innerText(), /Confidence challenge 22 of 47[\s\S]*One sitting\. Get each post ready, then post them one at a time\.[\s\S]*In one sitting, get each post ready: its picture or clip, and its caption\.[\s\S]*Keep them in one album on your phone, in order\.[\s\S]*Come back and tap I did it\.[\s\S]*Post them when you’re ready, not before\. This app posts nothing for you\./);
  assert.match(await copyWeek(), /^MY FIRST WEEK\n\nTUESDAY · Carousel\n[\s\S]*\n\nSUNDAY · Voiceover\nWondering what the first ten minutes are like\?\nYour voiceover, from Lesson 20 · To make$/);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep your week\. Next week: the same days, the next ideas\.$/}).waitFor(); await look('challenge-22-done');
  await tap('Finish'); await title(/^Your first week is planned\.$/, 'finish-22');
  assert.match(await now().innerText(), /Lesson 22 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Week · Lesson 22\s+Done Dec 3\./); await look('business-after-22');
  const done22 = await program();
  assert.deepEqual(done22.done, TWENTYONE.concat(['week'])); assert.deepEqual(done22.chal.week, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual([done22.picks.pace, done22.picks.wstart], [2, 2], 'how many a week and the day she starts are kept as positions');
  assert.equal(done22.words, undefined, 'nothing typed, nothing kept'); assert.deepEqual(done22.posts, {why: {tone: 0, aud: 0}}, 'her why is as it was');
  assert.deepEqual(done22.chal.hooks, {state: 'later'}, 'her voiceover is still hers to do');
  const up = await online(); assert.deepEqual([up.picks.pace, up.picks.wstart], [2, 2]); assert.equal(up.words, undefined);
  // Phase 3 is finished: Today moves on to Phase 4, and My Path shows all eight of Phase 3 open.
  await dock('Today'); await stage.getByText('Lesson 23 of 47').waitFor(); assert.match(await stage.innerText(), /Module 6 of 12 · Design your services/);
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'week');
  await reach(stage, 'week').then(() => stage.locator('[data-bp=lesson][data-id=week]').waitFor()); await look('path-phase-3-22');
  await reach(stage, 'week'); assert.match(await stage.locator('.bp-mods').innerText(), /22 · Scheduling and consistency\s+Challenge: prepare one week of content\s+Done\s+Coaching checkpoint/);
  assert.equal(await playable(stage), Object.keys(LESSONS.PLAY).length, 'every lesson that is built can be played from My Path');
  // Opened again, her week is as she left it.
  await reach(stage, 'week').then(() => stage.locator('[data-bp=lesson][data-id=week]').click()); await title(/^A small week you keep beats a big week you miss\.$/, 'hook-22-again'); await tap('Let’s go'); await title(/^How many can you keep\?$/, 'pace-reopened');
  assert.deepEqual(await pace(), ['Four a week']);
  await now().locator('.bp-opt.is-idea[data-val="Four a week"]').click(); await title(/^Your first week$/, 'myweek-again');
  assert.deepEqual(await start(), ['Tuesday']); assert.deepEqual(await says(), [SLIDES, REEL, WHY, VO]);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: nothing made, no ideas tapped, no weekly time, no talking head. Her week is her own
  // ideas, each one still to make. Nothing is made up for her, and nothing is called ready.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'week');
  await reach(stage, 'week').then(() => stage.locator('[data-bp=lesson][data-id=week]').click()); await title(/^A small week you keep beats a big week you miss\.$/, 'hook-22-bare'); await tap('Let’s go'); await title(/^How many can you keep\?$/, 'pace-bare');
  assert.deepEqual(await pace(), []);
  await now().locator('.bp-opt.is-idea[data-val="Two a week"]').click(); await title(/^Your first week$/, 'myweek-bare');
  assert.deepEqual(await start(), ['Monday'], 'with no weekly time, her week starts on Monday until she taps a day');
  assert.deepEqual(await heads(), ['The day you start', 'Monday · Photo', 'Thursday · Voiceover', 'The week after']);
  assert.deepEqual(await says(), ['I have my license. Now I’m building the rest.', 'A small win: I started.']);
  assert.deepEqual(await pills(), [['To make', false], ['To make', false]]);
  const bare = await now().innerText();
  assert.match(bare, /One of your 20 ideas · My story\s+To make[\s\S]*One of your 20 ideas · Behind the build\s+To make/);
  assert.ok(!/Not in your week|talking head|from Module 1|from Lesson 20|from Lesson 02/.test(bare), 'nothing she did not make is in her week');
  assert.equal((await now().locator('.bp-ln p').allInnerTexts()).length, 2);
  await look('myweek-bare');
  await next(); await title(/^Make it stick$/, 'stick-bare');
  const bareStick = await now().innerText();
  assert.match(bareStick, /Your post days are Monday and Thursday\./); assert.match(bareStick, /Your sitting\s+Pick one sitting to get your week ready\. Lesson 04 helps you find it\./);
  assert.ok(!/Your business time is on/.test(bareStick), 'she is not told she has a weekly time she never picked');
  const [bareFile] = await Promise.all([page.waitForEvent('download'), tap('Add my post days to my calendar')]);
  assert.match(fs.readFileSync(await bareFile.path(), 'utf8'), /\r\nDTSTART;VALUE=DATE:20261203\r\nRRULE:FREQ=WEEKLY;BYDAY=MO,TH\r\n/);
  await next(); await title(/^Prepare one week of content$/, 'challenge-22-bare');
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\./}).waitFor();
  await tap('Finish'); await title(/^Your first week is planned\.$/, 'finish-22-bare');
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Week · Lesson 22\s+Done Dec 3\./);
  const skipped = await program();
  assert.deepEqual(skipped.done, ['intro', 'week']); assert.deepEqual([skipped.picks.pace, skipped.picks.wstart], [0, undefined], 'a day she never tapped is never saved'); assert.deepEqual(skipped.chal.week, {state: 'done', mode: 'photo', on: D});

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/followers|go viral|algorithm|guarantee|trending|best time to post/i.test(words), 'it promises no audience and no result');
  await page.close();
}

/* Walk Q (Build 322): Lesson 24. Her brands are those of the products she kept in Lesson 23. Each one shows what its own
   page says about a first order, as the research library read it. She taps the brand she will message first and up to
   three questions, and gets one short message to copy or to open in her own email. The app sends nothing. A founder
   with no brands yet gets the same message for any brand. */
async function walkQ(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js'));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 23. In Lesson 23 she kept a product of three brands and added one of her own.
  // In Lesson 03 the thing that scared her was calling a vendor or a rep.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use'];
  const BRANDS = ['Skin Script', 'IMAGE Skincare', 'Dermalogica'];
  await page.evaluate(([day, done, picks, brands]) => { const h = window.MMCompanionHost, K = h.knowledge, cats = window.MMProgramData.FACIAL.map(c => c.id);
    const shelf = h.discover({service: 'skin', approaches: ['hands-on']}).items.filter(i => i.kind === 'product' && !i.custom && cats.includes(i.category));
    const ids = brands.map(b => shelf.find(i => i.brandName === b).id);
    h.change(plan => { plan = h.G.setProgram(h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', 'Glow & Co. Skin'), K, {startedOn: day, done, picks});
      ids.forEach(id => { plan = h.G.collect(plan, K, id, {service: 'skin', state: 'interested'}, day); });
      return h.G.collect(plan, K, 'my:', {name: 'Calm Cleanser', brandName: 'Rosewater Lab', service: 'skin', category: cats[0], state: 'interested'}, day); }, true); },
    [D, DONE, {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2}, BRANDS]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 6 of 12 · Design your services[\s\S]*Lesson 24 of 47[\s\S]*Send one short message[\s\S]*Your challenge: contact your first representative/);
  await look('today-24');
  // What the research library says about her three brands: the walk reads it, as the screen does.
  const lib = await page.evaluate(names => names.map(n => { const b = window.MMCompanionHost.knowledge.brands.find(x => x.name === n); return {name: n, says: b.account, page: b.source, on: b.checkedOn}; }), BRANDS);
  const nice = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
  lib.forEach(b => { assert.ok(b.says && b.says.length > 20, b.name + ' has a sentence'); assert.match(b.page, /^https:\/\//); assert.match(b.on, /^\d{4}-\d\d-\d\d$/); });
  const UNREAD = 'We haven’t read this brand’s page. Your message asks them.';
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const copied = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
  const copyNote = async label => { await page.evaluate(() => navigator.clipboard.writeText('')); await tap(label); await page.waitForFunction(() => navigator.clipboard.readText().then(t => t.startsWith('Hello,'))); return copied(); };
  const parts = () => now().locator('.bp-vo small').allInnerTexts(), said = () => now().locator('.bp-vo p').allInnerTexts();
  const pressed = sel => now().locator(sel + '[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val));
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const Q = DATA.REPS.asks;

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^It starts with one short message\.$/, 'hook-24');
  assert.match(await now().innerText(), /Lesson 24 · Vendors and opening order requirements[\s\S]*You leave with: what your brands ask before a first order, and one message ready to send[\s\S]*Then your challenge: contact your first representative/);
  // Her brands: her own first, then the three she kept. Each says what its own page says, and the day it was read.
  await tap('Let’s go'); await title(/^What your brands ask$/, 'vendor');
  assert.deepEqual(await now().locator('.bp-opt.is-idea b').allInnerTexts(), ['Rosewater Lab'].concat(BRANDS));
  assert.deepEqual(await now().locator('.bp-opt.is-idea small').allInnerTexts(), [UNREAD].concat(lib.map(b => b.says + ' Checked ' + nice(b.on) + '.')));
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), ['1', '2', '3', '4']);
  assert.deepEqual(await pressed('.bp-opt.is-idea'), [], 'no brand is picked for her');
  assert.deepEqual(await parts(), ['Opening order', 'Minimum', 'Pro account', 'Rep']);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea').count(), 0);
  await look('vendor');
  await now().locator('.bp-opt.is-idea[data-val="3"]').click(); await title(/^What do you want to know\?$/, 'repqs');
  // Her questions: up to three. The button waits for the first one.
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), Q); assert.deepEqual(await pressed('.bp-opt'), []);
  assert.equal(await now().locator('#bp-many').isDisabled(), true);
  await now().locator('.bp-opt').nth(0).click(); assert.equal(await now().locator('#bp-many').isDisabled(), false);
  await now().locator('.bp-opt').nth(2).click(); await now().locator('.bp-opt').nth(4).click();
  await now().locator('.bp-opt').nth(5).click(); await page.locator('.c-toast').filter({hasText: 'Three is plenty. Tap one to take it off.'}).waitFor();
  assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[2], Q[4]]);
  await now().locator('.bp-opt').nth(4).click(); assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[2]]);
  await look('repqs');
  // Her message: who she is, why she writes, her two questions and thank you. Every part is from an answer she gave.
  await next(); await title(/^Your message is ready\.$/, 'repnote');
  const image = lib[1];
  assert.match(await now().innerText(), /For IMAGE Skincare\. Short on purpose\./);
  assert.deepEqual(await parts(), ['Who you are', 'Why you’re writing', 'Question 1', 'Question 2', 'Thank you']);
  const lines = await said();
  assert.match(lines[0], /^I’m Emma\. I’m a licensed [a-z ]+\. I’m planning my own practice, Glow & Co\. Skin\.$/);
  assert.deepEqual(lines.slice(1), ['I’d like to learn about carrying IMAGE Skincare.', Q[0], Q[2], 'Thank you, Emma.']);
  const NOTE = 'Hello,\n\n' + lines[0] + ' I’d like to learn about carrying IMAGE Skincare.\n\n1. ' + Q[0] + '\n2. ' + Q[2] + '\n\nThank you,\nEmma';
  assert.deepEqual(await now().locator('.bp-two > *').allInnerTexts(), ['Copy it', 'Open my email']);
  assert.equal(await copyNote('Copy it'), NOTE); await page.locator('.c-toast').filter({hasText: 'Your message is copied'}).waitFor();
  // Two links, and only two: her own email app with nobody filled in, and the brand's own page.
  const hrefs = await now().locator('a[href]').evaluateAll(els => els.map(e => [e.getAttribute('href'), e.innerText.trim(), e.target, e.rel]));
  assert.equal(hrefs.length, 2);
  assert.ok(hrefs[0][0].startsWith('mailto:?subject=A%20question%20about%20opening%20an%20account&body='), 'no address is filled in for her'); assert.equal(hrefs[0][1], 'Open my email');
  assert.equal(decodeURIComponent(hrefs[0][0].split('&body=')[1]), NOTE, 'her email is the message she read');
  assert.deepEqual(hrefs[1], [image.page, 'Read it on their page', '_blank', 'noopener']);
  assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing');
  const note = await now().innerText();
  assert.ok(note.includes('What their page says\n\n' + image.says) || note.replace(/\s+/g, ' ').includes('What their page says ' + image.says), 'the library’s sentence, as it is');
  assert.match(note, new RegExp('Checked ' + nice(image.on) + '\\. Pages change\\. Their answer is the one that counts\\.'));
  // Calling a rep was the fear she named in Lesson 03, so the module says it remembers.
  assert.match(note, /You named this one\s+In Lesson 03, this was the thing that scared you\. Your first small step was to write down the one question you’d ask\. You just did\. And nobody is asking you to call\. A message counts\./);
  assert.match(note, /Where to send it\s+Look on their website for Professionals, Wholesale or Contact\.\s+A contact form counts\. So does an email\.\s+One brand is enough for today\./);
  assert.match(note, /When they answer\s+Save their reply\.\s+A minimum or an opening package\? Write the number down\.\s+Asking is not ordering\. Take your time\./);
  assert.match(note, /Your path uses it here\s+29\s+Build your first business budget\s+Days 46 to 60 · a confidence challenge/i);
  await look('repnote');
  // The challenge is hers to do: no camera choice, her own steps, and her message one tap away.
  await tap('Now send it'); await title(/^Contact your first representative$/, 'challenge-24');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera choice'); assert.equal(await now().locator('#bp-mid svg').count(), 1);
  assert.match(await now().innerText(), /Confidence challenge 24 of 47[\s\S]*One brand\. One message\. Their contact form or their email\.[\s\S]*Send your message to one brand\. Their contact form or their email both count\.[\s\S]*Save their reply when it comes\.[\s\S]*Come back and tap I did it\.[\s\S]*This app sends nothing\. It goes from your own email, or their own form\./);
  assert.equal(await copyNote('Copy my message'), NOTE);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Their answer is the one that counts\. Keep it for your budget in Lesson 29\.$/}).waitFor(); await look('challenge-24-done');
  await tap('Finish'); await title(/^You asked\.$/, 'finish-24');
  assert.match(await now().innerText(), /Lesson 24 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Message · Lesson 24\s+Done Dec 3\./); await look('business-after-24');
  const done24 = await program();
  assert.deepEqual(done24.done, DONE.concat(['reps'])); assert.deepEqual(done24.chal.reps, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual([done24.picks.rep, done24.picks.rq1, done24.picks.rq2, done24.picks.rq3], [2, 0, 2, undefined], 'the brand and her questions are kept as positions');
  assert.equal(done24.words, undefined, 'nothing typed, nothing kept'); assert.ok(!JSON.stringify(done24).includes('IMAGE'), 'no brand is written into her program');
  const up = await online(); assert.deepEqual([up.picks.rep, up.picks.rq1, up.picks.rq2], [2, 0, 2]); assert.equal(up.words, undefined);
  // Today moves on, and My Path shows Lessons 23 and 24 of Phase 4 done.
  await dock('Today'); await stage.getByText('Lesson 25 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'reps');
  await reach(stage, 'reps').then(() => stage.locator('[data-bp=lesson][data-id=reps]').waitFor()); await look('path-phase-4-24');
  assert.match(await pathRows(stage), /24 · Vendors and opening order requirements\s+Challenge: contact your first representative\s+Done\s+25 · Equipment research and purchasing decisions/);
  // Opened again, her brand and her questions are as she left them. Another brand, another page.
  await reach(stage, 'reps').then(() => stage.locator('[data-bp=lesson][data-id=reps]').click()); await title(/^It starts with one short message\.$/, 'hook-24-again'); await tap('Let’s go'); await title(/^What your brands ask$/, 'vendor-again');
  assert.deepEqual(await pressed('.bp-opt.is-idea'), ['3']);
  await now().locator('.bp-opt.is-idea[data-val="1"]').click(); await title(/^What do you want to know\?$/, 'repqs-again'); assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[2]]);
  await next(); await title(/^Your message is ready\.$/, 'repnote-own');
  // Her own brand: the library has not read its page, so nothing is said about it and no page is linked.
  assert.match(await now().innerText(), /For Rosewater Lab\. Short on purpose\./); assert.equal((await said())[1], 'I’d like to learn about carrying Rosewater Lab.');
  assert.ok(!/What their page says/.test(await now().innerText())); assert.equal(await now().locator('a[href]').count(), 1); assert.equal(await now().locator('a.bp-src').count(), 0);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: no products kept, so no brand. Nothing is made up for her: her message asks any brand.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}}), true); }, D);
  await page.reload(); await stage.waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'reps');
  await reach(stage, 'reps').then(() => stage.locator('[data-bp=lesson][data-id=reps]').click()); await title(/^It starts with one short message\.$/, 'hook-24-bare'); await tap('Let’s go'); await title(/^No brands picked yet$/, 'vendor-bare');
  assert.match(await now().innerText(), /Your message still works\. It asks any brand the same things\.\s+Where you pick them\s+23\s+Product knowledge and professional brands\s+Days 46 to 60/i);
  assert.equal(await now().locator('.bp-opt').count(), 0, 'no brand is offered that she did not pick'); assert.deepEqual(await parts(), ['Opening order', 'Minimum', 'Pro account', 'Rep']);
  await look('vendor-bare');
  await next(); await title(/^What do you want to know\?$/, 'repqs-bare'); await now().locator('.bp-opt').nth(1).click();
  await next(); await title(/^Your message is ready\.$/, 'repnote-bare');
  assert.deepEqual(await parts(), ['Who you are', 'Why you’re writing', 'Question 1', 'Thank you']);
  const bare = await said();
  assert.match(bare[0], /^I’m Emma\. I’m a licensed [a-z ]+\. I’m planning my own practice\.$/); assert.deepEqual(bare.slice(1), ['I’d like to learn about carrying your line.', Q[1], 'Thank you, Emma.']);
  const bareNote = await now().innerText();
  assert.match(bareNote, /^[\s\S]*Your message is ready\.\s+Short on purpose\./); assert.ok(!/What their page says|You named this one|For .*\. Short on purpose/.test(bareNote), 'no brand, no page, no fear she did not name');
  assert.equal(await now().locator('a[href]').count(), 1, 'only her own email');
  await look('repnote-bare');
  await next(); await title(/^Contact your first representative$/, 'challenge-24-bare');
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\./}).waitFor();
  await tap('Finish'); await title(/^You asked\.$/, 'finish-24-bare');
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Message · Lesson 24\s+Done Dec 3\./);
  const skipped = await program();
  assert.deepEqual(skipped.done, ['intro', 'reps']); assert.deepEqual([skipped.picks.rep, skipped.picks.rq1, skipped.picks.rq2], [undefined, 1, undefined]); assert.deepEqual(skipped.chal.reps, {state: 'done', mode: 'photo', on: D});

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/guarantee|discount|cheapest|best brand/i.test(words), 'it sells nothing and promises nothing');
  await page.close();
}

/* Walk R (Build 323): Lesson 25. A founder of the program has not picked her services yet, so her plan has no opening
   list: the lesson shows the research library's list for a facial room. She taps the one thing she waits on, her
   reasons and when she will look again, and gets short lines to say in her challenge. A founder with her own opening
   list sees her plan's own group for later, in her plan's words. The lesson changes nothing in her plan. */
async function walkR(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), R = DATA.GEAR;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 24. In Lesson 03 the thing that scared her was spending money on this.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps'];
  await page.evaluate(([day, done, picks]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => h.G.setProgram(h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', 'Glow & Co. Skin'), K, {startedOn: day, done, picks}), true); },
    [D, DONE, {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 4, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2}]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 6 of 12 · Design your services[\s\S]*Lesson 25 of 47[\s\S]*Wait on purpose[\s\S]*Your challenge: explain why you’re postponing a purchase/);
  await look('today-25');
  assert.equal(await page.evaluate(() => window.MMCompanionHost.guide().shop.needs.length), 0, 'she has not picked her services: her plan has no opening list');
  // What the research library lists for a facial room: the walk reads it, as the screen does.
  const room = await page.evaluate(svc => window.MMCompanionHost.knowledge.needs.filter(n => n.services.includes(svc)).map(n => ({id: n.id, title: n.title, tier: n.tier, why: n.why})), R.demo.service);
  const later = room.filter(n => n.tier === 'later'), tierRows = ['essential', 'recommended', 'optional'].map(t => room.filter(n => n.tier === t)).filter(l => l.length);
  assert.ok(later.length >= 3 && later[0].id === 'hydro');
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const parts = () => now().locator('.bp-vo small').allInnerTexts(), said = () => now().locator('.bp-vo p').allInnerTexts();
  const pressed = sel => now().locator(sel + '[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val));
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const bought = async () => JSON.stringify((await plan(page)).buy || {});
  const W = R.whys, buyBefore = await bought();

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Not buying yet is a decision too\.$/, 'hook-25');
  assert.match(await now().innerText(), /Lesson 25 · Equipment research and purchasing decisions[\s\S]*You leave with: what can wait, and your own reason for waiting on it[\s\S]*Then your challenge: explain why you’re postponing a purchase/);
  // What can wait: the library's "Can wait" tier for a facial room, each with the library's own sentence.
  await tap('Let’s go'); await title(/^What can wait$/, 'canwait');
  assert.equal((await now().locator('h1 + .bp-m').innerText()).trim(), 'A facial room lists ' + room.length + ' things. ' + later.length + ' can wait. Tap the one you’ll wait on.');
  assert.deepEqual(await now().locator('.bp-opt.is-idea b').allInnerTexts(), later.map(n => n.title));
  assert.deepEqual(await now().locator('.bp-opt.is-idea small').allInnerTexts(), later.map(n => n.why));
  assert.deepEqual(await now().locator('.bp-opt.is-idea').evaluateAll(els => els.map(e => e.dataset.val)), later.map(n => n.id));
  assert.deepEqual(await pressed('.bp-opt.is-idea'), [], 'nothing is picked for her');
  // The rest of the room, under the tier names.
  assert.deepEqual(await parts(), tierRows.map(l => R.tiers[l[0].tier] + ' · ' + l.length)); assert.deepEqual(await said(), tierRows.map(l => l.map(n => n.title).join(', ')));
  assert.match(await now().innerText(), /A facial room opens with\s+Essential · 2\s+Treatment bed, Professional skincare line[\s\S]*Your own list fills in when you pick your services\./);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea').count(), 0);
  await look('canwait');
  await now().locator('.bp-opt.is-idea[data-val="hydro"]').click(); await title(/^Why are you waiting\?$/, 'gearwhy');
  // Her reasons: up to three. The button waits for the first one.
  assert.equal((await now().locator('h1 + .bp-m').innerText()).trim(), 'Hydro facial system. Pick up to three. One is enough.');
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), W); assert.deepEqual(await pressed('.bp-opt'), []);
  assert.equal(await now().locator('#bp-many').isDisabled(), true);
  await now().locator('.bp-opt').nth(0).click(); assert.equal(await now().locator('#bp-many').isDisabled(), false);
  await now().locator('.bp-opt').nth(1).click(); await now().locator('.bp-opt').nth(3).click();
  await now().locator('.bp-opt').nth(5).click(); await page.locator('.c-toast').filter({hasText: 'Three is plenty. Tap one to take it off.'}).waitFor();
  assert.deepEqual(await pressed('.bp-opt'), [W[0], W[1], W[3]]);
  await now().locator('.bp-opt').nth(3).click(); assert.deepEqual(await pressed('.bp-opt'), [W[0], W[1]]);
  await look('gearwhy');
  // Her lines: what can wait, why, and her last line. When she looks again joins once she taps it.
  await next(); await title(/^Your reason, ready to say\.$/, 'gearsay');
  assert.deepEqual(await parts(), ['What can wait', 'Why', 'And', 'Your last line', 'First to buy', 'Can wait']);
  assert.deepEqual(await said(), ['Hydro facial system. Not yet.', W[0], W[1], 'Waiting is part of my plan.', 'Treatment bed, Professional skincare line', 'Hydro facial system']);
  assert.deepEqual(await now().locator('[data-bp=again]').allInnerTexts(), R.again.map(x => x[0])); assert.deepEqual(await pressed('[data-bp=again]'), [], 'no day is picked for her');
  await now().locator('[data-bp=again]').nth(0).click(); await now().locator('.bp-vo small').filter({hasText: /^When you’ll look again$/}).waitFor();
  assert.deepEqual(await said(), ['Hydro facial system. Not yet.', W[0], W[1], 'I’ll look again when I’m booked most weeks.', 'Waiting is part of my plan.', 'Treatment bed, Professional skincare line', 'Hydro facial system']);
  assert.deepEqual(await pressed('[data-bp=again]'), [R.again[0][0]]); assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.val), R.again[0][0], 'she stays on the chip she tapped');
  const say = await now().innerText();
  // The library's own sentence about it. She has no opening list, so nothing is said about her budget.
  assert.ok(say.replace(/\s+/g, ' ').includes('What the research says Hydro facial system · Can wait ' + later[0].why), 'the library’s sentence, as it is');
  assert.ok(!/What your plan says|not counted in your opening budget/.test(say));
  // Spending money was the fear she named in Lesson 03, so the module says it remembers, with both halves of her first small step.
  assert.match(say, /You named this one\s+In Lesson 03, spending money was the thing that scared you\. Your first small step was to write down the first thing you’d buy, and what could wait\. Here are both, for a facial room\./);
  assert.match(say, /Before you buy one\s+What is the full price, with shipping and training\?\s+What does each treatment use up, and what does that cost\?\s+Who fixes it, and how fast\?\s+Does your license cover it in your state\? Your state board decides\./);
  assert.match(say, /Your path uses it here\s+29\s+Build your first business budget\s+Days 46 to 60 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing');
  await look('gearsay');
  // The challenge is the usual one: her lines to practice, her own camera or voice, private.
  await tap('Now say it'); await title(/^Explain why you’re postponing a purchase$/, 'challenge-25');
  assert.equal(await now().locator('#bp-modes button').count(), 2); assert.equal(await now().locator('.bp-ticks i').count(), 5, 'her five lines');
  assert.equal((await now().locator('#bp-cp').innerText()).trim(), 'Hydro facial system. Not yet.');
  assert.match(await now().innerText(), /Confidence challenge 25 of 47[\s\S]*Say what you’re waiting on, and why\. Out loud, once\.[\s\S]*Practice your lines here, once\.[\s\S]*Private\. It stays on your phone\. This app doesn’t record or keep it\./);
  await tap('Practice my lines'); await now().locator('.bp-phone.is-on').waitFor(); await tap('Stop');
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep the file/}).waitFor(); await look('challenge-25-done');
  await tap('Finish'); await title(/^You chose to wait\.$/, 'finish-25');
  assert.match(await now().innerText(), /Lesson 25 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Explain why you’re postponing a purchase\s+Video · Lesson 25\s+Done Dec 3\./); await look('business-after-25');
  const done25 = await program();
  assert.deepEqual(done25.done, DONE.concat(['gear'])); assert.deepEqual(done25.chal.gear, {state: 'done', mode: 'video', on: D});
  assert.deepEqual([done25.picks.gear, done25.picks.gw1, done25.picks.gw2, done25.picks.gw3, done25.picks.again], [R.ids.indexOf('hydro'), 0, 1, undefined, 0], 'what she waits on, her reasons and when she looks again are kept as positions');
  assert.equal(done25.words, undefined, 'nothing typed, nothing kept'); assert.ok(!JSON.stringify(done25).includes('Hydro'), 'no name of an item is written into her program');
  const up = await online(); assert.deepEqual([up.picks.gear, up.picks.gw1, up.picks.gw2, up.picks.again], [R.ids.indexOf('hydro'), 0, 1, 0]);
  // The lesson changed nothing in her plan: no purchase, nothing set aside, still no opening list.
  assert.equal(await bought(), buyBefore); assert.equal(await page.evaluate(() => window.MMCompanionHost.guide().shop.needs.length), 0);
  // Today moves on, and My Path shows three of Phase 4 open.
  await dock('Today'); await stage.getByText('Lesson 31 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'gear');
  await reach(stage, 'gear').then(() => stage.locator('[data-bp=lesson][data-id=gear]').waitFor()); await look('path-phase-4-25');
  assert.match(await pathRows(stage), /25 · Equipment research and purchasing decisions\s+Challenge: explain why you’re postponing a purchase\s+Done\s+26 · Building a service menu/);
  // Opened again, what she waits on, her reasons and when she looks again are as she left them.
  await reach(stage, 'gear').then(() => stage.locator('[data-bp=lesson][data-id=gear]').click()); await title(/^Not buying yet is a decision too\.$/, 'hook-25-again'); await tap('Let’s go'); await title(/^What can wait$/, 'canwait-again');
  assert.deepEqual(await pressed('.bp-opt.is-idea'), ['hydro']);
  await now().locator('.bp-opt.is-idea[data-val="led"]').click(); await title(/^Why are you waiting\?$/, 'gearwhy-again'); assert.deepEqual(await pressed('.bp-opt'), [W[0], W[1]]);
  await next(); await title(/^Your reason, ready to say\.$/, 'gearsay-led');
  assert.equal((await said())[0], 'LED therapy. Not yet.'); assert.deepEqual(await pressed('[data-bp=again]'), [R.again[0][0]]);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who uses the whole app: facials are her opening service, and she set her treatment trolley aside herself,
  // in her plan. The lesson shows her plan's own group for later, in her plan's words.
  const withList = drop => page.evaluate(([day, drop]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(p => { p = h.G.setProgram(p, K, {startedOn: day, done: ['intro'], picks: {'q.cam': 2}});
      p = h.G.setIntent(p, K, 'skin', 'open', day); p = h.G.setApproaches(p, K, 'skin', ['hands-on'], day); p = h.G.saveVision(p, K, day, 'know');
      return h.G.setBuy(p, K, 'trolley', {status: 'deferred'}, day); }, true);
    if (drop) h.change(p => { h.guide().shop.queue.groups.later.forEach(x => { p = h.G.setBuy(p, K, x.id, {status: 'dropped'}, day); }); return p; }, true);
    const shop = h.guide().shop; return {total: shop.queue.count, later: shop.queue.groups.later.map(x => ({id: x.id, why: x.why})), needs: shop.needs.map(n => ({id: n.id, title: n.title, why: n.why, label: n.tierLabel, state: n.state}))}; }, [D, drop]);
  const openGear = async name => { await page.reload(); await stage.waitFor(); await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
    await reach(stage, 'gear');
    await reach(stage, 'gear').then(() => stage.locator('[data-bp=lesson][data-id=gear]').click()); await title(/^Not buying yet is a decision too\.$/, name); await tap('Let’s go'); };
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  const mine = await withList(false), need = id => mine.needs.find(n => n.id === id);
  assert.deepEqual(mine.later.map(x => x.id), ['trolley', 'hydro', 'facial-eq', 'led', 'microderm-device']); assert.equal(mine.later[0].why, 'You set it aside for later.');
  const buyMine = await bought(); assert.match(buyMine, /"trolley":\{[^}]*"status":"deferred"/);
  await openGear('hook-25-own'); await title(/^What can wait$/, 'canwait-own');
  assert.equal((await now().locator('h1 + .bp-m').innerText()).trim(), 'Of the ' + mine.total + ' things on your opening list, ' + mine.later.length + ' can wait. Tap the one you’ll wait on.');
  assert.deepEqual(await now().locator('.bp-opt.is-idea b').allInnerTexts(), mine.later.map(x => need(x.id).title));
  // Her plan's reason comes first, then the library's sentence. Where the sentence already starts with the reason, it is said once.
  assert.deepEqual(await now().locator('.bp-opt.is-idea small').allInnerTexts(), mine.later.map(x => need(x.id).why.startsWith(x.why) ? need(x.id).why : x.why + ' ' + need(x.id).why));
  assert.equal((await now().locator('.bp-opt.is-idea small').allInnerTexts())[0], 'You set it aside for later. ' + need('trolley').why);
  const own = await now().innerText();
  assert.match(own, /The rest of your list\s+Essential · 2\s+Treatment bed, Professional skincare line/); assert.ok(!/A facial room|Your own list fills in/.test(own), 'it is her own list');
  assert.ok(!(await said()).join(' ').includes('Treatment trolley'), 'what waits is not listed twice');
  await look('canwait-own');
  await now().locator('.bp-opt.is-idea[data-val="trolley"]').click(); await title(/^Why are you waiting\?$/, 'gearwhy-own'); await now().locator('.bp-opt').nth(6).click();
  await next(); await title(/^Your reason, ready to say\.$/, 'gearsay-own');
  assert.deepEqual(await said(), ['Treatment trolley. Not yet.', W[6], 'Waiting is part of my plan.']);
  const ownSay = (await now().innerText()).replace(/\s+/g, ' ');
  assert.ok(ownSay.includes('What your plan says Treatment trolley · Recommended You set it aside for later. ' + need('trolley').why + ' It’s not counted in your opening budget.'), 'her plan’s own words, and what the engine does with it');
  assert.ok(!/What the research says|You named this one/.test(ownSay), 'her own plan, and a fear she did not name is not mentioned');
  await look('gearsay-own');
  await page.locator('.bp-flow .c-x').click(); await closed();
  assert.equal(await bought(), buyMine, 'the lesson changed no purchase'); assert.equal((await program()).picks.gear, R.ids.indexOf('trolley'));

  // Her own plan, with nothing set for later: nothing is made up for her. Her reason still works.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  const none = await withList(true); assert.deepEqual(none.later, []);
  await openGear('hook-25-none'); await title(/^Nothing is waiting yet$/, 'canwait-none');
  assert.match(await now().innerText(), /Your plan sets nothing for later\. You can still say why you’d wait on a purchase\.\s+The rest of your list\s+Essential · 2/);
  assert.equal(await now().locator('.bp-opt').count(), 0, 'nothing is offered that her plan does not set for later');
  await look('canwait-none');
  await next(); await title(/^Why are you waiting\?$/, 'gearwhy-none'); assert.equal((await now().locator('h1 + .bp-m').innerText()).trim(), 'Pick up to three. One is enough.');
  await now().locator('.bp-opt').nth(2).click(); await next(); await title(/^Your reason, ready to say\.$/, 'gearsay-none');
  assert.deepEqual(await said(), ['One purchase. Not yet.', W[2], 'Waiting is part of my plan.']);
  assert.ok(!/What your plan says|What the research says|You named this one|not counted/.test(await now().innerText()));
  await look('gearsay-none');
  await next(); await title(/^Explain why you’re postponing a purchase$/, 'challenge-25-none'); assert.equal((await now().locator('#bp-cp').innerText()).trim(), 'One purchase. Not yet.');
  await tap('I’ll do it later'); await title(/^You chose to wait\.$/, 'finish-25-none');
  const skipped = await program();
  assert.deepEqual([skipped.picks.gear, skipped.picks.gw1, skipped.picks.again], [undefined, 2, undefined]); assert.deepEqual(skipped.chal.gear, {state: 'later'});
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|guarantee|discount|cheapest/i.test(words), 'no price is shown, and nothing is sold or promised');
  await page.close();
}

/* Walk S (Build 324): Lesson 31. Who helps her set up the business is her plan's own decision: the lesson shows its
   options and the one her plan leans to, and her tap is saved in her plan, so "Book a first call" lands on her road
   once. She picks her questions and gets short lines to say. Every sentence about registering, and the link, are her
   plan's own. Handling it herself and still deciding both work, and nothing is made up for her. */
async function walkS(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), R = DATA.REG, Q = R.asks.map(x => x[0]);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25, and chose her business name in Lesson 11.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear'];
  const seed = (done, picks, name) => page.evaluate(([day, done, picks, name]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name]);
  await seed(DONE, {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 1, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0}, 'Glow & Co. Skin');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 8 of 12 · Make it official[\s\S]*Lesson 31 of 47[\s\S]*Pick who helps you register[\s\S]*Your challenge: explain what you’ve researched/);
  await look('today-31');
  // What her plan says: the walk reads it, as the screen does.
  const curl = s => String(s || '').replace(/'/g, '’');
  const facts = () => page.evaluate(([id, call, file, key]) => { const h = window.MMCompanionHost, g = h.guide(), K = h.knowledge; let d = null; g.areas.forEach(a => (a.decisions || []).forEach(x => { if (x.id === id) d = x; }));
    const def = K.decisions.find(x => x.id === id), r = g.roadmap.items.find(x => x.id === file), t = g.sheet.tasks, step = x => K.steps.find(s => s.id === x);
    return {title: d.title, why: def.why, other: def.otherLabel, status: d.status, chosen: d.chosen ? d.chosen.option : '', pickWhy: d.pickWhy, options: d.options.map(o => ({id: o.id, label: o.label, bestIf: o.bestIf, points: o.points, pick: o.pick})),
      file: {how: r.how, why: r.why, wait: r.wait.note, link: r.link, label: r.linkLabel}, call: !!t[call], callState: t[call] ? t[call].state : '', callTitle: step(call).title, fileTitle: step(file).title, nameWhy: step('step:biz-name').why,
      totals: JSON.stringify([g.money.known, g.money.left]), saved: (JSON.parse(localStorage.getItem(key)).guide.decisions || {})[id] || null}; }, [R.id, R.call, R.file, PLAN]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const parts = () => now().locator('.bp-vo small').allInnerTexts(), said = () => now().locator('.bp-vo p').allInnerTexts();
  const pressed = sel => now().locator(sel + '[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val || e.dataset.id));
  const lead = async () => (await now().locator('h1 + .bp-m').innerText()).trim();
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const pick = async id => { await now().locator('[data-bp=reg-pick][data-id=' + id + ']').click(); await now().locator('[data-bp=reg-pick][data-id=' + id + '][aria-pressed=true]').waitFor(); };
  const f0 = await facts();
  assert.equal(f0.status, 'open'); assert.equal(f0.chosen, ''); assert.equal(f0.saved, null); assert.equal(f0.call, false, 'no call is on her road until she picks who helps');
  assert.ok(f0.options.length >= 2 && /^https:\/\//.test(f0.file.link));

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^You don’t pick your business type alone\.$/, 'hook-31');
  assert.match(await now().innerText(), /Lesson 31 · Business structures and registration[\s\S]*You leave with: who helps you set up your business, and your questions for them[\s\S]*Then your challenge: explain what you’ve researched/);
  // Who helps: the plan's own question, its own options, and the one the plan leans to, with its reason.
  await tap('Let’s go'); await now().locator('h1').filter({hasText: f0.title}).waitFor(); await look('reghelp');
  assert.equal((await now().locator('h1').innerText()).trim(), f0.title); assert.equal(await lead(), curl(f0.why));
  assert.deepEqual(await now().locator('.bp-kind > span b').allInnerTexts(), f0.options.map(o => o.label).concat([curl(f0.other)]));
  assert.deepEqual(await now().locator('.bp-kind > span small').allInnerTexts(), f0.options.map(o => o.bestIf));
  assert.deepEqual(await now().locator('.bp-kind > .bp-k').allInnerTexts(), f0.options.some(o => o.pick) && f0.pickWhy ? [curl(f0.pickWhy)] : []);
  assert.deepEqual(await now().locator('.bp-kind .bp-ln p').allInnerTexts(), f0.options.flatMap(o => o.points));
  assert.deepEqual(await now().locator('[data-bp=reg-pick]').allInnerTexts(), f0.options.map(() => 'I’ll ask one').concat(['That’s me']));
  assert.deepEqual(await pressed('[data-bp=reg-pick]'), [], 'nothing is picked for her');
  assert.equal(await now().locator('.bp-foot .bp-btn').count(), 0); assert.equal((await now().locator('.bp-foot .bp-link').innerText()).trim(), 'I’m still deciding');
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea').count(), 0);
  // Her tap is saved in her plan's own decision. The call lands on her road, and her money totals stay as they were.
  await pick('cpa');
  const f1 = await facts();
  assert.equal(f1.chosen, 'cpa'); assert.equal(f1.status, 'made'); assert.equal(f1.saved.option, 'cpa'); assert.equal(f1.call, true); assert.equal(f1.totals, f0.totals);
  assert.equal(await lead(), 'Your plan says: an accountant. Keep it, or tap another.');
  assert.equal((await now().locator('#bp-reg-said').innerText()).trim(), '✓ It’s in your plan. “' + f1.callTitle + '” is on your road.');
  assert.equal((await now().locator('[data-bp=reg-pick][data-id=cpa]').innerText()).trim(), '✓ In your plan'); assert.equal((await now().locator('.bp-foot .bp-btn').innerText()).trim(), 'Next');
  // She can change her mind: one answer, never two.
  await pick('attorney'); assert.equal((await facts()).chosen, 'attorney'); assert.deepEqual(await pressed('[data-bp=reg-pick]'), ['attorney']);
  await pick('cpa'); assert.deepEqual(await pressed('[data-bp=reg-pick]'), ['cpa']); await look('reghelp-picked');
  // Her questions: up to three. The button waits for the first one.
  await next(); await title(/^What will you ask\?$/, 'regqs');
  assert.equal(await lead(), 'An accountant. Pick up to three. One is enough.');
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), Q); assert.deepEqual(await pressed('.bp-opt'), []);
  assert.equal(await now().locator('#bp-many').isDisabled(), true);
  await now().locator('.bp-opt').nth(0).click(); assert.equal(await now().locator('#bp-many').isDisabled(), false);
  await now().locator('.bp-opt').nth(3).click(); await now().locator('.bp-opt').nth(4).click();
  await now().locator('.bp-opt').nth(6).click(); await page.locator('.c-toast').filter({hasText: 'Three is plenty. Tap one to take it off.'}).waitFor();
  assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[3], Q[4]]);
  await now().locator('.bp-opt').nth(4).click(); assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[3]]);
  await look('regqs-picked');
  // Her lines: what she is doing (with her business name, as Lesson 11 promised), who helps, what she learned, her questions.
  await next(); await title(/^What you’ve researched, ready to say\.$/, 'regsay');
  assert.deepEqual(await parts(), ['What you’re doing', 'Who helps you', 'What you learned', 'Your first question', 'And', 'Your last line']);
  assert.deepEqual(await said(), ['I’m learning how to register Glow & Co. Skin.', 'An accountant will help me set it up.', R.learned, Q[0], Q[3], R.close]);
  const say = (await now().innerText()).replace(/\s+/g, ' ');
  // Where it gets filed: the plan's own step, word for word, and the link her plan gives it.
  assert.ok(say.includes('Where it gets filed ' + curl(f1.file.how) + ' ' + curl(f1.file.why) + ' ' + curl(f1.file.wait) + ' ' + curl(f1.file.label)), 'the plan’s own words about registering');
  assert.deepEqual(await now().locator('a[href]').evaluateAll(els => els.map(e => [e.getAttribute('href'), e.innerText.trim(), e.target, e.rel])), [[f1.file.link, curl(f1.file.label), '_blank', 'noopener']]);
  assert.ok(say.includes('The name you’d register Glow & Co. Skin ' + curl(f1.nameWhy)));
  assert.match(say, /Your path uses it here 32 EIN and tax registration Days 61 to 75 33 Banking and bookkeeping Days 61 to 75/i);
  assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing');
  // Her road: the plan's own two steps. One opens the plan's own sheet above the lesson; finished there, it is finished here.
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), [f1.callTitle, f1.fileTitle]);
  assert.deepEqual([...new Set(await now().locator('.bp-idea span').allInnerTexts())], ['Open ›']);
  await look('regsay-road');
  await now().locator('[data-bp=plan-step]').filter({hasText: f1.callTitle}).click(); await sheet.getByText(f1.callTitle).first().waitFor(); await look('sheet-call');
  assert.match((await sheet.innerText()).replace(/\s+/g, ' '), /Who you are calling An accountant From your choice of adviser/i);
  assert.equal((await facts()).callState, 'open', 'opening the sheet finishes nothing');
  await sheet.locator('button').filter({hasText: /^Yes$/}).click(); await sheet.getByText('Step complete.').waitFor();
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  await now().locator('.bp-idea').filter({hasText: f1.callTitle}).filter({hasText: '✓ Done'}).waitFor(); await look('regsay-call-done');
  assert.equal((await facts()).callState, 'done'); assert.deepEqual(await said(), ['I’m learning how to register Glow & Co. Skin.', 'An accountant will help me set it up.', R.learned, Q[0], Q[3], R.close], 'her lines are as she left them');
  // The challenge is the usual one: her lines to practice, her own camera or voice, private.
  await tap('Now say it'); await title(/^Explain what you’ve researched$/, 'challenge-31');
  assert.equal(await now().locator('#bp-modes button').count(), 2); assert.equal(await now().locator('.bp-ticks i').count(), 6, 'her six lines');
  assert.equal((await now().locator('#bp-cp').innerText()).trim(), 'I’m learning how to register Glow & Co. Skin.');
  assert.match(await now().innerText(), /Confidence challenge 31 of 47[\s\S]*Say what you’ve learned, and what you’ll ask\. Out loud, once\.[\s\S]*Practice your lines here, once\.[\s\S]*Private\. It stays on your phone\. This app doesn’t record or keep it\./);
  await tap('Practice my lines'); await now().locator('.bp-phone.is-on').waitFor(); await tap('Stop');
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep the file/}).waitFor(); await look('challenge-31-done');
  await tap('Finish'); await title(/^You know who to ask\.$/, 'finish-31');
  assert.match(await now().innerText(), /Lesson 31 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Explain what you’ve researched\s+Video · Lesson 31\s+Done Dec 3\./); await look('business-after-31');
  const done31 = await program();
  assert.deepEqual(done31.done, DONE.concat(['reg'])); assert.deepEqual(done31.chal.reg, {state: 'done', mode: 'video', on: D});
  assert.deepEqual([done31.picks.aq1, done31.picks.aq2, done31.picks.aq3], [0, 3, undefined], 'her questions are kept as positions');
  assert.equal(done31.words, undefined, 'nothing typed, nothing kept'); assert.ok(!/cpa|accountant|attorney/i.test(JSON.stringify(done31)), 'who helps her lives in her plan’s decision, not in her program');
  const up = await online(); assert.deepEqual([up.picks.aq1, up.picks.aq2], [0, 3]);
  assert.equal((await facts()).saved.option, 'cpa'); assert.equal((await facts()).totals, f0.totals, 'her money totals are as they were');
  // Today moves on to Lesson 32, and My Path shows Lesson 31 done.
  await dock('Today'); await stage.getByText('Lesson 32 of 47').waitFor();
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'reg');
  await reach(stage, 'reg').then(() => stage.locator('[data-bp=lesson][data-id=reg]').waitFor()); await look('path-phase-5');
  assert.match(await pathRows(stage), /31 · Business structures and registration\s+Challenge: explain what you’ve researched\s+Done\s+32 · EIN and tax registration/);
  // Opened again, her plan's answer is shown. Handling it herself: no call on her road, and a question about a fee is let go.
  await reach(stage, 'reg').then(() => stage.locator('[data-bp=lesson][data-id=reg]').click()); await title(/^You don’t pick your business type alone\.$/, 'hook-31-again'); await tap('Let’s go'); await now().locator('h1').filter({hasText: f0.title}).waitFor();
  assert.equal(await lead(), 'Your plan says: an accountant. Keep it, or tap another.'); assert.deepEqual(await pressed('[data-bp=reg-pick]'), ['cpa']);
  await pick('other');
  const f2 = await facts();
  assert.equal(f2.chosen, 'other'); assert.equal(f2.call, false, 'the call leaves her road'); assert.equal(f2.totals, f0.totals);
  assert.equal(await lead(), 'Your plan says: ' + curl(f0.other) + '. Keep it, or tap another.'); assert.equal((await now().locator('#bp-reg-said').innerText()).trim(), '✓ It’s in your plan.');
  await look('reghelp-self');
  await next(); await title(/^What will you ask\?$/, 'regqs-self');
  assert.equal(await lead(), 'You’re handling it yourself. Pick up to three. One is enough.');
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), R.asks.filter(x => !x[1]).map(x => x[0])); assert.deepEqual(await pressed('.bp-opt'), [Q[0]]);
  assert.deepEqual([(await program()).picks.aq1, (await program()).picks.aq2], [0, undefined], 'the question about a fee was let go');
  await next(); await title(/^What you’ve researched, ready to say\.$/, 'regsay-self');
  assert.deepEqual(await said(), ['I’m learning how to register Glow & Co. Skin.', curl(f0.other) + '.', R.learned, Q[0], R.close]);
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), [f1.fileTitle], 'only the registration step is on her road');
  assert.ok((await now().innerText()).replace(/\s+/g, ' ').includes('On your road Your plan keeps this step for you.'));
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: no name yet, and she is still deciding. Nothing is chosen for her, and her lines still work.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '');
  await page.reload(); await stage.waitFor(); await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await reach(stage, 'reg');
  await reach(stage, 'reg').then(() => stage.locator('[data-bp=lesson][data-id=reg]').click()); await title(/^You don’t pick your business type alone\.$/, 'hook-31-ahead'); await tap('Let’s go'); await now().locator('h1').filter({hasText: f0.title}).waitFor();
  await tap('I’m still deciding'); await title(/^What will you ask\?$/, 'regqs-ahead');
  assert.equal(await lead(), 'Pick up to three. One is enough.'); assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), Q);
  await now().locator('.bp-opt').nth(1).click(); await next(); await title(/^What you’ve researched, ready to say\.$/, 'regsay-ahead');
  assert.deepEqual(await said(), ['I’m learning how to register my business.', 'I’m still choosing who helps me.', R.learned, Q[1], R.close]);
  const ahead = (await now().innerText()).replace(/\s+/g, ' ');
  assert.ok(!/The name you’d register/.test(ahead), 'no name is made up for her'); assert.ok(ahead.includes('Where it gets filed ' + curl(f0.file.how)));
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), [f0.fileTitle]);
  const f3 = await facts(); assert.equal(f3.saved, null, 'nothing is chosen for her'); assert.equal(f3.status, 'open');
  await next(); await title(/^Explain what you’ve researched$/, 'challenge-31-ahead'); assert.equal((await now().locator('#bp-cp').innerText()).trim(), 'I’m learning how to register my business.');
  await tap('I’ll do it later'); await title(/^You know who to ask\.$/, 'finish-31-ahead');
  const skipped = await program();
  assert.deepEqual([skipped.picks.aq1, skipped.picks.aq2], [1, undefined]); assert.deepEqual(skipped.chal.reg, {state: 'later'});
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|guarantee|discount|cheapest/i.test(words), 'no price is shown, and nothing is sold or promised');
  await page.close();
}

/* Walk T (Build 325): Lesson 33. Why a business bank account, what to bring and what comes first are her plan's own
   steps, shown in the plan's own words and order. She picks her questions for the bank and copies them on her own
   phone. What the bank tells her goes in the plan's own step, opened from her road. Her money routine sits in the
   weekly time she picked in Lesson 04. Nothing is typed, no bank or tool is named, nothing is priced, and the lesson
   changes nothing in her plan. A founder who skipped ahead gets a routine too, and nothing is made up for her. */
async function walkT(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), B = DATA.BANK, Q = B.asks, DO = DATA.DOING.bank;
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25, 31 and 32. Her weekly time is on Sunday (Lesson 04), an accountant helps her
  // (Lesson 31), and in Lesson 03 she said "I'm not a business person".
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein'];
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  await seed(DONE, {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1}, 'Glow & Co. Skin', 'cpa');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 8 of 12 · Make it official[\s\S]*Lesson 33 of 47[\s\S]*Give your business money its own home[\s\S]*Your challenge: establish a financial organization routine/);
  await look('today-33');
  // What her plan says: the walk reads it, as the screen does.
  const curl = s => String(s || '').replace(/'/g, '’');
  const facts = () => page.evaluate(([b, key]) => { const h = window.MMCompanionHost, g = h.guide(), K = h.knowledge, t = g.sheet.tasks, step = x => K.steps.find(s => s.id === x), road = x => g.roadmap.items.find(r => r.id === x), ids = b.first.concat([b.step]), need = K.needs.find(n => n.id === b.need);
    return {titles: ids.map(x => road(x).title), whys: ids.map(x => road(x).why), how: road(b.step).how, states: ids.map(x => t[x] ? t[x].state : ''), pay: [step(b.pay).title, step(b.pay).how, step(b.pay).why], need: [need.title, need.why],
      totals: JSON.stringify([g.money.known, g.money.left]), decisions: JSON.stringify(JSON.parse(localStorage.getItem(key)).guide.decisions || {})}; }, [{step: B.step, first: B.first, pay: B.pay, need: B.need}, PLAN]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const parts = () => now().locator('.bp-vo small').allInnerTexts(), said = () => now().locator('.bp-vo p').allInnerTexts();
  const pressed = sel => now().locator(sel + '[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val || e.dataset.id));
  const lead = async () => (await now().locator('h1 + .bp-m').innerText()).trim();
  const flat = async () => (await now().innerText()).replace(/\s+/g, ' ');
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'bank'); await stage.locator('[data-bp=lesson][data-id=bank]').waitFor(); };
  const f0 = await facts();
  assert.deepEqual(f0.states, ['open', 'open', 'open']); assert.equal(f0.titles.length, 3);

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Keep your business money apart from your own\.$/, 'hook-33');
  assert.match(await now().innerText(), /Lesson 33 · Banking and bookkeeping[\s\S]*You leave with: your questions for the bank, and a small weekly money routine[\s\S]*Then your challenge: establish a financial organization routine/);
  // The bank step: the plan's own title and reason, the plan's own order with each step's own sentence, and what the account is for later.
  await tap('Let’s go'); await now().locator('h1').filter({hasText: f0.titles[2]}).waitFor(); await look('bankopen');
  assert.equal((await now().locator('h1').innerText()).trim(), curl(f0.titles[2])); assert.equal(await lead(), curl(f0.whys[2]));
  assert.deepEqual(await now().locator('.bp-ln b').allInnerTexts(), f0.titles.map(curl));
  assert.deepEqual(await now().locator('.bp-ln small').allInnerTexts(), [curl(f0.whys[0]), curl(f0.whys[1]), curl(f0.how)]);
  assert.deepEqual(await now().locator('.bp-ln span').allInnerTexts(), ['1', '2', '3']);
  assert.ok((await flat()).includes('What comes first 1 ' + curl(f0.titles[0])), 'the plan’s own order');
  assert.ok((await flat()).includes('Where card payments land ' + curl(f0.pay[0]) + ' ' + curl(f0.pay[1]) + ' ' + curl(f0.pay[2])), 'the plan’s own words about card payments');
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea').count(), 0);
  // Her questions: up to three. The button waits for the first one.
  await next(); await title(/^What will you ask the bank\?$/, 'bankqs');
  assert.equal(await lead(), 'Pick up to three. One is enough.');
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), Q); assert.deepEqual(await pressed('.bp-opt'), [], 'nothing is picked for her');
  assert.equal(await now().locator('#bp-many').isDisabled(), true);
  await now().locator('.bp-opt').nth(0).click(); assert.equal(await now().locator('#bp-many').isDisabled(), false);
  await now().locator('.bp-opt').nth(1).click(); await now().locator('.bp-opt').nth(3).click();
  await now().locator('.bp-opt').nth(5).click(); await page.locator('.c-toast').filter({hasText: 'Three is plenty. Tap one to take it off.'}).waitFor();
  assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[1], Q[3]]);
  await now().locator('.bp-opt').nth(3).click(); assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[1]]);
  await look('bankqs-picked');
  // Ready for the bank: her questions, copied on her own phone, and the plan's own three steps on her road.
  await next(); await title(/^Your questions, ready for the bank\.$/, 'bankask');
  assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), [Q[0], Q[1]]);
  await page.evaluate(() => navigator.clipboard.writeText('')); await now().locator('[data-bp=copy-bank]').click(); await page.locator('.c-toast').filter({hasText: 'Your questions are copied'}).waitFor();
  assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n'), Q[0] + '\n' + Q[1]);   // Windows hands lines back its own way
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), f0.titles.map(curl));
  assert.deepEqual([...new Set(await now().locator('.bp-idea span').allInnerTexts())], ['Open ›']);
  assert.ok((await flat()).includes('On your road Your plan keeps these steps for you.'));
  assert.ok((await flat()).includes(B.theirs[0] + B.theirs[1].replace('{step}', curl(f0.titles[2]))));
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing');
  // The bank step opens the plan's own sheet above the lesson. Opening it finishes nothing. When she says the account
  // is open, that sheet asks for the fee the bank confirmed: the bank's answer lives there, and the lesson keeps no copy.
  await now().locator('[data-bp=plan-step]').filter({hasText: f0.titles[2]}).click(); await sheet.getByText(f0.titles[2]).first().waitFor(); await look('sheet-bank');
  assert.match((await sheet.innerText()).replace(/\s+/g, ' '), /Bring with you[\s\S]*Bring your registration and your EIN\.[\s\S]*Is the account open\?/i);
  assert.deepEqual((await facts()).states, ['open', 'open', 'open'], 'opening the sheet finishes nothing');
  await sheet.locator('button').filter({hasText: /^Yes$/}).click(); await sheet.getByText('Step complete.').waitFor();
  assert.match((await sheet.innerText()).replace(/\s+/g, ' '), /Monthly fee the bank confirmed No fee Has a fee/i, 'the plan’s own step asks what the bank said');
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  await now().locator('.bp-idea').filter({hasText: f0.titles[2]}).filter({hasText: '✓ Done'}).waitFor(); await look('bankask-bank-done');
  assert.deepEqual((await facts()).states, ['open', 'open', 'done']);
  assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), [Q[0], Q[1]], 'her questions are as she left them');
  // Where her numbers live: one tap.
  await tap('Now your routine'); await title(/^Where will your numbers live\?$/, 'nums');
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), B.keep.map(x => x[0])); assert.deepEqual(await pressed('.bp-opt'), []);
  // Her routine: on the day of her weekly time (Lesson 04), in the place she tapped, three small things.
  await tap('A spreadsheet'); await title(/^Your money routine\.$/, 'routine');
  assert.deepEqual(await parts(), ['When', 'Where', 'One', 'Two', 'Three']);
  assert.deepEqual(await said(), ['Every Sunday, at the start of my business time.', 'In a spreadsheet.'].concat(B.does));
  const r = await flat();
  assert.ok(r.includes('Keep it small ' + B.keep[0][1] + ' ' + B.small.join(' ')));
  // What bookkeeping is for: the library's own sentence. What else to keep: her accountant, the one her plan names.
  assert.ok(r.includes(B.says + ' ' + curl(f0.need[0]) + ' ' + curl(f0.need[1]) + ' ' + B.acct[0]), 'the library’s own sentence, then her accountant');
  assert.ok(r.includes(B.belief[1] + ' ' + B.belief[2]), 'the belief she named in Lesson 03');
  assert.ok(!r.includes(B.find), 'she has her time already');
  assert.match(r, /Your path uses it here 29 Build your first business budget Days 46 to 60 · a confidence challenge 40 POS systems and accepting payments Days 76 to 90/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0);
  await now().locator('.bp-card').last().scrollIntoViewIfNeeded(); await look('routine-lower');
  // The challenge is something she does: two steps of her own, no camera, and the app sees none of it.
  await tap('Now start it'); await title(/^Establish a financial organization routine$/, 'challenge-33');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera and no voice: it is something she does');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [DO[1], DO[2], 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), DO[3]);
  assert.match(await now().innerText(), /Confidence challenge 33 of 47[\s\S]*Set it up once\. Then do it one time, this week\./);
  assert.equal(await now().locator('.bp-foot [data-bp=practice]').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + DO[4]}).waitFor(); await look('challenge-33-done');
  await tap('Finish'); await title(/^Your money has a routine\.$/, 'finish-33');
  assert.match(await now().innerText(), /Lesson 33 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Establish a financial organization routine\s+Routine · Lesson 33\s+Done Dec 3\./); await look('business-after-33');
  const done33 = await program();
  assert.deepEqual(done33.done, DONE.concat(['bank'])); assert.deepEqual(done33.chal.bank, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual([done33.picks.bq1, done33.picks.bq2, done33.picks.bq3, done33.picks.nums], [0, 1, undefined, 0], 'her questions and her place are kept as positions');
  assert.equal(done33.words, undefined, 'nothing typed, nothing kept'); assert.equal(done33.picks.day, 0, 'her day is still the one from Lesson 04');
  const up = await online(); assert.deepEqual([up.picks.bq1, up.picks.bq2, up.picks.nums], [0, 1, 0]);
  // The lesson changed nothing in her plan: her decisions and her money totals are as they were. The one step she finished, she finished in the plan's own sheet.
  const f9 = await facts(); assert.equal(f9.totals, f0.totals); assert.equal(f9.decisions, f0.decisions); assert.deepEqual(f9.states, ['open', 'open', 'done']);
  // Today offers the next module (Lesson 34 has its own walk, U), and My Path shows Lesson 33 done.
  await dock('Today'); await stage.getByText('Ask for your first insurance quotes').waitFor();
  await toPath(); await look('path-phase-5');
  assert.match(await pathRows(stage), /32 · EIN and tax registration[\s\S]*33 · Banking and bookkeeping\s+Challenge: establish a financial organization routine\s+Done\s+34 · Insurance and risk management/);
  // Opened again: the step she finished in her plan shows its tick, and her questions are as she left them.
  await reach(stage, 'bank').then(() => stage.locator('[data-bp=lesson][data-id=bank]').click()); await title(/^Keep your business money apart from your own\.$/, 'hook-33-again'); await tap('Let’s go'); await now().locator('h1').filter({hasText: f0.titles[2]}).waitFor();
  assert.deepEqual(await now().locator('.bp-ln span').allInnerTexts(), ['1', '2', '✓']); await look('bankopen-done');
  await next(); await title(/^What will you ask the bank\?$/, 'bankqs-again'); assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[1]]);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: no weekly time yet, nobody picked to help her, no belief named. Her routine still works, and nothing is made up for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor(); await toPath();
  await reach(stage, 'bank').then(() => stage.locator('[data-bp=lesson][data-id=bank]').click()); await title(/^Keep your business money apart from your own\.$/, 'hook-33-ahead'); await tap('Let’s go'); await now().locator('h1').filter({hasText: f0.titles[2]}).waitFor();
  assert.deepEqual(await now().locator('.bp-ln span').allInnerTexts(), ['1', '2', '3']);
  await next(); await title(/^What will you ask the bank\?$/, 'bankqs-ahead'); assert.deepEqual(await pressed('.bp-opt'), []);
  await now().locator('.bp-opt').nth(6).click(); await next(); await title(/^Your questions, ready for the bank\.$/, 'bankask-ahead');
  assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), [Q[6]]);
  await tap('Now your routine'); await title(/^Where will your numbers live\?$/, 'nums-ahead'); await tap('I’m not sure yet'); await title(/^Your money routine\.$/, 'routine-ahead');
  assert.deepEqual(await said(), ['One sitting a week.', 'In a notebook, for now.'].concat(B.does));
  const ahead = await flat();
  assert.ok(ahead.includes(B.find), 'Lesson 04 is where she finds her time'); assert.ok(ahead.includes('Keep it small ' + B.keep[3][1]));
  assert.ok(ahead.includes(B.acct[1]) && !ahead.includes(B.acct[0]), 'no accountant is put in her plan for her');
  assert.ok(!ahead.includes(B.belief[1]), 'a belief she never named is not put in her mouth');
  await tap('Now start it'); await title(/^Establish a financial organization routine$/, 'challenge-33-ahead');
  await tap('I’ll do it later'); await title(/^Your money has a routine\.$/, 'finish-33-ahead');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const skipped = await program();
  assert.deepEqual([skipped.picks.bq1, skipped.picks.bq2, skipped.picks.nums, skipped.picks.day], [6, undefined, 3, undefined]); assert.deepEqual(skipped.chal.bank, {state: 'later'});
  assert.deepEqual((await facts()).states, ['open', 'open', 'open'], 'nothing in her plan is finished for her');
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|guarantee|discount|cheapest/i.test(words), 'no price is shown, and nothing is sold or promised');
  await page.close();
}

/* Walk U (Build 326): Lesson 34. What to put in place is her plan's own list for her license, in the plan's own words.
   Who she can ask is her plan's own list for her profession, each with its own page. She picks her questions, and her
   request is written from her license and her plan's records and copied on her own phone. The day she asked and what a
   policy costs are kept by the plan's own record, opened from her road. Nothing is typed, nothing is priced, nothing is
   sent, and the lesson changes nothing in her plan. A founder who skipped ahead gets a request too. */
async function walkU(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.INS, Q = N.asks, DO = DATA.DOING.ins;
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin});
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 33. In Lesson 05 she wrote to her board about microneedling.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank'];
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  await seed(DONE, {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0}, 'Glow & Co. Skin', 'cpa');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 8 of 12 · Make it official[\s\S]*Lesson 34 of 47[\s\S]*Ask for your first insurance quotes[\s\S]*Your challenge: request and compare quotes/);
  await look('today-34');
  // What her plan says: the walk reads it, as the screen does.
  const curl = s => String(s || '').replace(/'/g, '’'), low = s => s.charAt(0).toLowerCase() + s.slice(1);
  const facts = () => page.evaluate(key => { const h = window.MMCompanionHost, g = h.guide(), K = h.knowledge, t = g.sheet.tasks, recs = g.comply.filter(c => c.insurance), first = t[recs[0].id];
    return {ids: recs.map(c => c.id), titles: recs.map(c => c.title), notes: recs.map(c => c.note), status: recs.map(c => c.status), states: recs.map(c => t[c.id] ? t[c.id].state : ''),
      wait: K.compliance.find(c => c.id === recs[0].id).wait.note, before: first.before.map(b => b.title), money: first.money[0].label, stand: Object.fromEntries(first.stand.map(s => [s.id, s.label])),
      who: g.insurers.map(i => ({name: i.name, says: i.statement, url: i.url})), role: g.roleWord, first: h.firstName(),
      totals: JSON.stringify([g.money.known, g.money.left]), decisions: JSON.stringify(JSON.parse(localStorage.getItem(key)).guide.decisions || {})}; }, PLAN);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const parts = () => now().locator('.bp-vo small').allInnerTexts(), said = () => now().locator('.bp-vo p').allInnerTexts();
  const pressed = sel => now().locator(sel + '[aria-pressed=true]').evaluateAll(els => els.map(e => e.dataset.val || e.dataset.id));
  const lead = async () => (await now().locator('h1 + .bp-m').innerText()).trim();
  const flat = async () => (await now().innerText()).replace(/\s+/g, ' ');
  const program = async () => (await plan(page)).ext.program;
  const online = () => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide).ext.program, PLAN);
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'ins'); await stage.locator('[data-bp=lesson][data-id=ins]').waitFor(); };
  const f0 = await facts();
  assert.deepEqual(f0.states, ['open', 'open']); assert.equal(f0.titles.length, 2); assert.ok(f0.who.length >= 2 && f0.role && f0.first);
  const hello = 'Hello, I am a ' + f0.role + ' planning an aesthetic practice. Could you send me a quote for ' + f0.titles.map(low).join(' and ') + '?';

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^The insurer’s clock is not yours\. So ask early\.$/, 'hook-34');
  assert.match(await now().innerText(), /Lesson 34 · Insurance and risk management[\s\S]*You leave with: your quote request, ready to send to two insurers[\s\S]*Then your challenge: request and compare quotes/);
  // The insurance in her plan: the plan's own records with their own notes, the plan's own wait, what it puts first, and its Money line by name.
  await tap('Let’s go'); await title(/^The insurance in your plan\.$/, 'inswhat');
  assert.equal(await lead(), curl(f0.wait));
  assert.deepEqual(await now().locator('.bp-ln b').allInnerTexts(), f0.titles.map(curl)); assert.deepEqual(await now().locator('.bp-ln small').allInnerTexts(), f0.notes.map(curl));
  assert.deepEqual(await now().locator('.bp-card').first().locator('.bp-ln span').allInnerTexts(), ['1', '2']);
  const w = await flat();
  assert.ok(w.includes(N.keep + ' 1 ' + curl(f0.titles[0])), 'her plan’s own records'); assert.ok(w.includes(N.first + ' ' + f0.before.map(curl).join(' ')), 'what her plan puts first');
  assert.ok(w.includes(N.goes[0] + ' ' + curl(f0.money) + ' ' + N.goes[1]), 'her plan’s Money line, by name');
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea').count(), 0);
  // Who she can ask: her plan's own list, each with its own words and its own page, opened apart from the app.
  await next(); await title(/^Who you can ask\.$/, 'inswho');
  assert.equal(await lead(), N.lead + ' ' + N.two[0]);
  assert.deepEqual(await now().locator('a.bp-row b').allInnerTexts(), f0.who.map(i => curl(i.name)));
  assert.deepEqual(await now().locator('a.bp-row small').allInnerTexts(), f0.who.map(i => curl(i.says) + ' Checked Nov 29.'));
  assert.deepEqual(await now().locator('a[href]').evaluateAll(els => els.map(a => [a.getAttribute('href'), a.target, a.rel].join(' '))), f0.who.map(i => i.url + ' _blank noopener noreferrer'));
  assert.ok((await flat()).includes(N.theirs)); assert.equal(await now().locator('input, textarea, form').count(), 0);
  // Her questions: up to three. The button waits for the first one.
  await next(); await title(/^What will you ask\?$/, 'insqs');
  assert.equal(await lead(), 'Pick up to three. One is enough.');
  assert.deepEqual(await now().locator('.bp-opt').allInnerTexts(), Q); assert.deepEqual(await pressed('.bp-opt'), [], 'nothing is picked for her');
  assert.equal(await now().locator('#bp-many').isDisabled(), true);
  await now().locator('.bp-opt').nth(0).click(); assert.equal(await now().locator('#bp-many').isDisabled(), false);
  await now().locator('.bp-opt').nth(1).click(); await now().locator('.bp-opt').nth(3).click();
  await now().locator('.bp-opt').nth(5).click(); await page.locator('.c-toast').filter({hasText: 'Three is plenty. Tap one to take it off.'}).waitFor();
  assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[1], Q[3]]);
  await now().locator('.bp-opt').nth(3).click(); assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[1]]);
  await look('insqs-picked');
  // Her request: her license as her plan has it, the records her plan lists, her questions. Copied on her own phone.
  await next(); await title(/^Your request, ready to send\.$/, 'insask');
  assert.deepEqual(await parts(), ['Your request', 'You ask', 'And', 'Your last line']); assert.deepEqual(await said(), [hello, Q[0], Q[1], 'Thank you.']);
  await page.evaluate(() => navigator.clipboard.writeText('')); await now().locator('[data-bp=copy-ins]').click(); await page.locator('.c-toast').filter({hasText: 'Your request is copied'}).waitFor();
  assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n'), hello + '\n\n' + Q[0] + '\n' + Q[1] + '\n\nThank you,\n' + f0.first);   // Windows hands lines back its own way
  const a = await flat();
  assert.ok(a.includes(N.board[0] + ' ' + N.board[1].replace('{svc}', 'microneedling')), 'the service she asked her board about in Lesson 05');
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), f0.titles.map(curl)); assert.deepEqual(await now().locator('.bp-idea span').allInnerTexts(), ['Open ›', 'Open ›']);
  assert.ok(a.includes('On your road ' + N.road[1])); assert.ok(a.includes(N.road[2].replace('{wait}', f0.stand.wait) + ' ' + N.road[3].replace('{done}', f0.stand.done)), 'the plan’s own words for those two states');
  assert.match(a, /Your path uses it here 36 Practice speaking with a landlord Days 61 to 75 · a confidence challenge 38 Identify your outstanding requirements Days 61 to 75 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing');
  // Her record opens the plan's own sheet above the lesson. Opening it finishes nothing. When she says she has asked,
  // that sheet keeps the day to check back: the lesson keeps no copy.
  await now().locator('[data-bp=plan-step]').first().click(); await sheet.getByText(f0.titles[0]).first().waitFor(); await look('sheet-insurance');
  assert.match((await sheet.innerText()).replace(/\s+/g, ' '), /A record to keep[\s\S]*Where does this stand\?/i);
  assert.deepEqual((await facts()).states, ['open', 'open'], 'opening the sheet finishes nothing');
  await sheet.getByRole('button', {name: f0.stand.wait}).click(); await sheet.getByRole('button', {name: 'Next week'}).click();
  await sheet.getByText(/Check back December 10\./).waitFor(); await look('sheet-insurance-asked');
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  await now().locator('.bp-idea').first().filter({hasText: f0.stand.wait + ' ›'}).waitFor(); await look('insask-asked');
  assert.deepEqual((await facts()).states, ['waiting', 'open']); assert.deepEqual(await said(), [hello, Q[0], Q[1], 'Thank you.'], 'her request is as she left it');
  // When a policy is hers, the same sheet asks what it costs a year, for Money. The lesson never asks.
  await now().locator('[data-bp=plan-step]').first().click(); await sheet.getByText(f0.titles[0]).first().waitFor();
  await sheet.getByRole('button', {name: f0.stand.done}).click(); await sheet.getByText('Add what it costs a year').waitFor();
  assert.match((await sheet.innerText()).replace(/\s+/g, ' '), /Renewal date[\s\S]*Add what it costs a year[\s\S]*Note the policy number or contact/i, 'the plan’s own record asks what the insurer said');
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  await now().locator('.bp-idea').first().filter({hasText: '✓ ' + f0.stand.done}).waitFor(); await look('insask-on-file');
  const f5 = await facts(); assert.deepEqual(f5.states, ['done', 'open']); assert.deepEqual(f5.status, ['onfile', 'todo']); assert.equal(f5.totals, f0.totals, 'no amount was typed, so Money is as it was');
  // The challenge is something she does: two steps of her own, no camera, and the app sends nothing.
  await tap('Now send it'); await title(/^Request and compare quotes$/, 'challenge-34');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera and no voice: it is something she does');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [DO[1], DO[2], 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), DO[3]);
  assert.match(await now().innerText(), /Confidence challenge 34 of 47[\s\S]*Send it to two\. Compare when they answer\./);
  assert.equal(await now().locator('.bp-foot [data-bp=practice]').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + DO[4]}).waitFor(); await look('challenge-34-done');
  await tap('Finish'); await title(/^You know what to ask an insurer\.$/, 'finish-34');
  assert.match(await now().innerText(), /Lesson 34 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Request and compare quotes\s+Quotes · Lesson 34\s+Done Dec 3\./); await look('business-after-34');
  const done34 = await program();
  assert.deepEqual(done34.done, DONE.concat(['ins'])); assert.deepEqual(done34.chal.ins, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual([done34.picks.iq1, done34.picks.iq2, done34.picks.iq3], [0, 1, undefined], 'her questions are kept as positions');
  assert.equal(done34.words, undefined, 'nothing typed, nothing kept'); assert.equal(done34.picks.svc, 0, 'her Lesson 05 answer is as it was');
  const up = await online(); assert.deepEqual([up.picks.iq1, up.picks.iq2], [0, 1]);
  // The lesson changed nothing in her plan: her decisions and her money totals are as they were. The one record she moved, she moved in the plan's own sheet.
  const f9 = await facts(); assert.equal(f9.totals, f0.totals); assert.equal(f9.decisions, f0.decisions); assert.deepEqual(f9.states, ['done', 'open']);
  // Today offers the next module (Lesson 35 has its own walk, V), and My Path shows Lesson 34 done.
  await dock('Today'); await stage.getByText('Look at your first real room').waitFor();
  await toPath(); await look('path-phase-5-34');
  assert.match(await pathRows(stage), /33 · Banking and bookkeeping[\s\S]*34 · Insurance and risk management\s+Challenge: request and compare quotes\s+Done\s+35 · Home studios, suites and commercial spaces/);
  // Opened again: the record she put on file shows its tick, and her questions are as she left them.
  await reach(stage, 'ins').then(() => stage.locator('[data-bp=lesson][data-id=ins]').click()); await title(/^The insurer’s clock is not yours\. So ask early\.$/, 'hook-34-again'); await tap('Let’s go'); await title(/^The insurance in your plan\.$/, 'inswhat-on-file');
  assert.deepEqual(await now().locator('.bp-card').first().locator('.bp-ln span').allInnerTexts(), ['✓', '2']);
  await next(); await title(/^Who you can ask\.$/, 'inswho-again'); await next(); await title(/^What will you ask\?$/, 'insqs-again'); assert.deepEqual(await pressed('.bp-opt'), [Q[0], Q[1]]);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: she never wrote to her board, and picked nothing. Her request still works, and nothing is made up for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor(); await toPath();
  await reach(stage, 'ins').then(() => stage.locator('[data-bp=lesson][data-id=ins]').click()); await title(/^The insurer’s clock is not yours\. So ask early\.$/, 'hook-34-ahead'); await tap('Let’s go'); await title(/^The insurance in your plan\.$/, 'inswhat-ahead');
  assert.deepEqual(await now().locator('.bp-card').first().locator('.bp-ln span').allInnerTexts(), ['1', '2']);
  await next(); await title(/^Who you can ask\.$/, 'inswho-ahead'); await next(); await title(/^What will you ask\?$/, 'insqs-ahead'); assert.deepEqual(await pressed('.bp-opt'), []);
  await now().locator('.bp-opt').nth(4).click(); await next(); await title(/^Your request, ready to send\.$/, 'insask-ahead');
  assert.deepEqual(await said(), [hello, Q[4], 'Thank you.']);
  const ahead = await flat();
  assert.ok(!ahead.includes(N.board[0]), 'a board email she never wrote is not put in her past'); assert.ok(ahead.includes('On your road ' + N.road[1]));
  await tap('Now send it'); await title(/^Request and compare quotes$/, 'challenge-34-ahead');
  await tap('I’ll do it later'); await title(/^You know what to ask an insurer\.$/, 'finish-34-ahead');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const skipped = await program();
  assert.deepEqual([skipped.picks.iq1, skipped.picks.iq2, skipped.picks.svc], [4, undefined, undefined]); assert.deepEqual(skipped.chal.ins, {state: 'later'});
  assert.deepEqual((await facts()).states, ['open', 'open'], 'nothing in her plan is moved for her');
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|guarantee|discount|cheapest/i.test(words), 'no price is shown, and nothing is sold or promised');
  await page.close();
}

/* Walk V (Build 327): Lesson 35. Her kind of space and what matters most are her Lesson 06 answers: she is not asked
   again. What to look for is her plan's own room list. What to bring back is what her plan's visit step asks for. The
   room itself is recorded in the plan's own visit sheet, opened from her road, and read back from her plan. Nothing is
   typed in the lesson, no tap of its own is saved, and it changes nothing in her plan. A founder still looking and a
   founder who skipped ahead get the same lesson, in their plan's words. */
async function walkV(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.TOUR, DO = DATA.DOING.tour;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 34. In Lesson 06 she said quiet and private. Her plan says she already has a space.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  const looking = () => page.evaluate(key => { const raw = JSON.parse(localStorage.getItem(key)); raw.answers = Object.assign({}, raw.answers, {location: 'looking'}); localStorage.setItem(key, JSON.stringify(raw)); }, PLAN);
  await seed(DONE, PICKS, 'Glow & Co. Skin', 'cpa');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 9 of 12 · Find your space[\s\S]*Lesson 35 of 47[\s\S]*Look at your first real room[\s\S]*Your challenge: document a room evaluation/);
  await look('today-35');
  // What her plan says: the walk reads it, as the screen does.
  const low = s => s.charAt(0).toLowerCase() + s.slice(1);
  const facts = () => page.evaluate(key => { const h = window.MMCompanionHost, g = h.guide(), K = h.knowledge, t = g.sheet.tasks, tn = t['step:space-needs'], tv = t['step:space-tour'];
    let dec = null; g.areas.forEach(a => (a.decisions || []).forEach(x => { if (x.id === 'dec:space-type') dec = x; }));
    return {kinds: dec.options.map(o => [o.label, o.bestIf || '']), chosen: dec.chosen ? dec.chosen.option : '', status: dec.status,
      rows: tn.views[''].rows.map(r => r.name), count: tn.views[''].count, why: tn.ember, goes: tn.said.next,
      asks: K.steps.find(s => s.id === 'step:space-tour').assist.asks, two: tv.ember, title: tv.title, pill: tv.pill, states: [tn.state, tv.state],
      rooms: tv.suites.filter(s => !s.blank).map(s => tv.views[s.id].line), has: JSON.stringify(g.spaces.items.map(x => [x.id, x.has])),
      totals: JSON.stringify([g.money.known, g.money.left]), decisions: JSON.stringify(JSON.parse(localStorage.getItem(key)).guide.decisions || {})}; }, PLAN);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const lead = async () => (await now().locator('h1 + .bp-m').innerText()).trim();
  const flat = async () => (await now().innerText()).replace(/\s+/g, ' ');
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, [data-bp=lean], input, textarea, form, a[href]').count();
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'tour'); await stage.locator('[data-bp=lesson][data-id=tour]').waitFor(); };
  const f0 = await facts(), of = ' of ' + f0.rows.length;
  assert.deepEqual(f0.states, ['done', 'done']); assert.deepEqual([f0.status, f0.chosen], ['settled', '']); assert.deepEqual(f0.rooms, []); assert.ok(f0.rows.length >= 4 && f0.asks.length === 3);
  const kinds = f0.kinds.concat([[DATA.SPACE.home.label, DATA.SPACE.home.bestIf]]);

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^You can’t pick a room from a photo\.$/, 'hook-35');
  assert.match(await now().innerText(), /Lesson 35 · Home studios, suites and commercial spaces[\s\S]*You leave with: your list for a room visit, and one room on record[\s\S]*Then your challenge: document a room evaluation/);
  // What she is looking for: the kinds in her plan with the plan's own line for each, and what she said in Lesson 06. She is not asked again.
  await tap('Let’s go'); await title(/^What you’re looking for\.$/, 'tourwant');
  assert.equal(await lead(), N.kind[1], 'her plan says she already has a space');
  assert.deepEqual(await now().locator('.bp-ln b').allInnerTexts(), kinds.map(k => k[0])); assert.deepEqual(await now().locator('.bp-ln small').allInnerTexts(), kinds.map(k => k[1]));
  assert.deepEqual(await now().locator('.bp-ln span').allInnerTexts(), ['1', '2', '3', '4']);
  assert.ok((await flat()).includes(N.want[0] + ' ' + DATA.ROOM[0][0] + ' ' + N.want[1] + ': ' + low(N.see[0])), 'what she said matters most, and a way to see it');
  assert.equal(await asked(), 0, 'nothing to pick, type or open: she answered in Lesson 06');
  // What to look for: her plan's own list, under the plan's own count and sentence.
  await next(); await title(/^What to look for\.$/, 'tourlook');
  assert.equal(await lead(), f0.why); assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), f0.rows);
  assert.ok((await flat()).includes(f0.count + ' ' + f0.rows.join(' ') + ' ' + f0.goes + ' ' + N.yes)); assert.equal(await asked(), 0);
  // What to bring back: what her plan's visit step asks for, and where each thing goes.
  await next(); await title(/^What to bring back\.$/, 'tourback');
  assert.equal(await lead(), f0.two); assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), f0.asks);
  assert.ok((await flat()).includes(N.from + ' ' + f0.asks.join(' ') + ' ' + N.keep[0] + ' ✓ ' + N.keep.slice(1).join(' ✓ '))); assert.equal(await asked(), 0);
  // Her first room: the plan's own step, open to tap, with the plan's own two labels. No room is on record yet.
  await next(); await title(/^Your first room, on record\.$/, 'tourroad');
  assert.equal(await lead(), N.road[0]);
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), [f0.title]); assert.deepEqual(await now().locator('.bp-idea span').allInnerTexts(), ['Open ›']);
  const r0 = await flat();
  assert.ok(r0.includes('On your road ' + f0.title + ' Open › ' + N.road[1].replace('{off}', f0.pill.off).replace('{on}', f0.pill.on)), 'the plan’s own two labels');
  assert.ok(r0.includes(N.now + ' ' + N.none));
  assert.match(r0, /Your path uses it here 36 Practice speaking with a landlord Days 61 to 75 · a confidence challenge 37 Design your future treatment room Days 61 to 75 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing in the lesson');
  // Her visit opens the plan's own sheet above the lesson. Opening it records nothing. She taps what the room has, in the plan's sheet.
  await now().locator('[data-bp=plan-step]').click(); await sheet.getByText(f0.title).first().waitFor(); await look('sheet-visit');
  assert.match((await sheet.innerText()).replace(/\s+/g, ' '), /Which space are you in\?[\s\S]*Space 1 · 0 of \d[\s\S]*Space 1 has 0 of \d/i);
  assert.deepEqual((await facts()).rooms, [], 'opening the sheet records nothing');
  await sheet.getByRole('button', {name: f0.pill.off}).first().click(); await sheet.getByText('Space 1 has 1' + of).waitFor();
  await sheet.getByRole('button', {name: f0.pill.off}).last().click(); await sheet.getByText('Space 1 has 2' + of).waitFor(); await look('sheet-visit-two-ticks');
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  // Back in the lesson, the screen is drawn again from her plan: one room on record, in the plan's own line.
  await now().locator('.bp-idea').filter({hasText: '1 on record ›'}).waitFor(); await look('tourroad-one-room');
  const f1 = await facts(); assert.deepEqual(f1.rooms, ['Space 1 has 2' + of]);
  assert.ok((await flat()).includes(N.now + ' ✓ ' + f1.rooms[0] + ' ' + f0.two), 'her room, read back from her plan');
  // A second room goes in the same sheet. The lesson counts what her plan holds.
  await now().locator('[data-bp=plan-step]').click(); await sheet.getByText(f0.title).first().waitFor();
  await sheet.getByRole('button', {name: 'Space 2'}).click(); await sheet.getByText('Space 2 has 0' + of).waitFor();
  await sheet.getByRole('button', {name: f0.pill.off}).first().click(); await sheet.getByText('Space 2 has 1' + of).waitFor();
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  await now().locator('.bp-idea').filter({hasText: '2 on record ›'}).waitFor(); await look('tourroad-two-rooms');
  const f2 = await facts(); assert.deepEqual(f2.rooms, ['Space 1 has 2' + of, 'Space 2 has 1' + of]);
  assert.deepEqual(await now().locator('.bp-card').nth(1).locator('.bp-ln p').allInnerTexts(), f2.rooms);
  assert.equal(f2.totals, f0.totals, 'no amount was typed, so Money is as it was'); assert.equal(f2.decisions, f0.decisions);
  // The challenge is something she does: two steps of her own, no camera, and the photos stay on her phone.
  await tap('Now visit one'); await title(/^Document a room evaluation$/, 'challenge-35');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera and no voice: it is something she does');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [DO[1], DO[2], 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), DO[3]);
  assert.match(await now().innerText(), /Confidence challenge 35 of 47[\s\S]*One room is enough\. Tap what it has while you stand in it\./);
  assert.equal(await now().locator('.bp-foot [data-bp=practice]').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + DO[4]}).waitFor(); await look('challenge-35-done');
  await tap('Finish'); await title(/^You know what to look for in a room\.$/, 'finish-35');
  assert.match(await now().innerText(), /Lesson 35 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Document a room evaluation\s+Room visit · Lesson 35\s+Done Dec 3\./); await look('business-after-35');
  const done35 = await program();
  assert.deepEqual(done35.done, DONE.concat(['tour'])); assert.deepEqual(done35.chal.tour, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual(Object.keys(done35.picks).sort(), Object.keys(PICKS).sort(), 'the lesson saved no tap of its own'); assert.equal(done35.picks.room, 0, 'her Lesson 06 answer is as it was');
  assert.equal(done35.words, undefined, 'nothing typed, nothing kept');
  // The lesson changed nothing in her plan: her decisions and her money totals are as they were. The rooms she recorded, she recorded in the plan's own sheet.
  const f9 = await facts(); assert.equal(f9.totals, f0.totals); assert.equal(f9.decisions, f0.decisions); assert.deepEqual(f9.rooms, f2.rooms); assert.deepEqual(f9.states, f0.states);
  // Today offers the next module (Lesson 36 has its own walk, W), and My Path shows Lesson 35 done.
  await dock('Today'); await stage.getByText('Say your questions to a landlord').waitFor();
  await toPath(); await look('path-phase-5-35');
  assert.match(await pathRows(stage), /34 · Insurance and risk management[\s\S]*35 · Home studios, suites and commercial spaces\s+Challenge: document a room evaluation\s+Done\s+36 · Lease considerations and facility requirements/);
  // Opened again: her two rooms are still read from her plan.
  await reach(stage, 'tour').then(() => stage.locator('[data-bp=lesson][data-id=tour]').click()); await title(/^You can’t pick a room from a photo\.$/, 'hook-35-again'); await tap('Let’s go'); await title(/^What you’re looking for\.$/, 'tourwant-again');
  await next(); await title(/^What to look for\.$/, 'tourlook-again'); await next(); await title(/^What to bring back\.$/, 'tourback-again'); await next(); await title(/^Your first room, on record\.$/, 'tourroad-again');
  assert.deepEqual(await now().locator('.bp-idea span').allInnerTexts(), ['2 on record ›']);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder still looking, who leaned toward a suite in Lesson 06 and wanted a window and good light.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await looking(); await page.reload(); await stage.waitFor();
  await page.evaluate(day => { const h = window.MMCompanionHost, K = h.knowledge; h.change(plan => h.G.setProgram(h.G.choose(plan, K, 'dec:space-type', 'suite', day), K, {startedOn: day, done: ['intro', 'why', 'self', 'time', 'lic', 'model'], picks: {'q.cam': 0, room: 1}}), true); }, D);
  await page.reload(); await stage.waitFor(); await toPath();
  const g0 = await facts(); assert.deepEqual(g0.states, ['open', 'open']); assert.equal(g0.chosen, 'suite'); assert.deepEqual(g0.rooms, []);
  await reach(stage, 'tour').then(() => stage.locator('[data-bp=lesson][data-id=tour]').click()); await title(/^You can’t pick a room from a photo\.$/, 'hook-35-looking'); await tap('Let’s go'); await title(/^What you’re looking for\.$/, 'tourwant-looking');
  assert.equal(await lead(), N.kind[0].replace('{kind}', low(g0.kinds[0][0])), 'the kind her plan holds, in the plan’s words');
  assert.deepEqual(await now().locator('.bp-ln span').allInnerTexts(), ['✓', '2', '3', '4']);
  assert.ok((await flat()).includes(N.want[0] + ' ' + DATA.ROOM[1][0] + ' ' + N.want[1] + ': ' + low(N.see[1]))); assert.equal(await asked(), 0);
  await next(); await title(/^What to look for\.$/, 'tourlook-looking'); assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), g0.rows);
  await next(); await title(/^What to bring back\.$/, 'tourback-looking'); await next(); await title(/^Your first room, on record\.$/, 'tourroad-looking');
  assert.deepEqual(await now().locator('.bp-idea span').allInnerTexts(), ['Open ›']); assert.ok((await flat()).includes(N.now + ' ' + N.none));
  // A visit can take days to set up: she can come back to it, and nothing is recorded for her.
  await tap('Now visit one'); await title(/^Document a room evaluation$/, 'challenge-35-looking');
  await tap('I’ll do it later'); await title(/^You know what to look for in a room\.$/, 'finish-35-looking');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const later = await program(); assert.deepEqual(later.chal.tour, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam', 'room']);
  const g9 = await facts(); assert.deepEqual(g9.rooms, []); assert.deepEqual(g9.states, ['open', 'open'], 'nothing in her plan is moved for her'); assert.equal(g9.decisions, g0.decisions);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead and is still looking: no kind picked, nothing said in Lesson 06. Nothing is put in her past.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await looking(); await page.reload(); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor(); await toPath();
  await reach(stage, 'tour').then(() => stage.locator('[data-bp=lesson][data-id=tour]').click()); await title(/^You can’t pick a room from a photo\.$/, 'hook-35-ahead'); await tap('Let’s go'); await title(/^What you’re looking for\.$/, 'tourwant-ahead');
  assert.equal(await lead(), N.kind[2]); assert.deepEqual(await now().locator('.bp-ln span').allInnerTexts(), ['1', '2', '3', '4']);
  assert.ok(!(await flat()).includes(N.want[0]), 'an answer she never gave is not shown'); assert.equal(await asked(), 0);
  await next(); await title(/^What to look for\.$/, 'tourlook-ahead'); assert.ok((await now().locator('.bp-ln.is-todo p').count()) >= 4);
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|guarantee|discount|cheapest/i.test(words), 'no price is shown, and nothing is sold or promised');
  await page.close();
}

/* Walk W (Build 328): Lesson 36. What to bring to a landlord is her plan's own list. What to ask about the rent is what
   her plan's rent step asks for, and where the answer goes is that step's own Money lines, by name. Before she signs,
   her plan's own steps and records open from her road in the plan's own sheets: she marks one sent there, and the lesson
   reads it back. Her lines are the plan's asks in her own voice. Nothing is picked or typed in the lesson, no amount is
   shown, and the lesson changes nothing in her plan. A founder who already has a space gets her plan's own words too. */
async function walkW(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), L = DATA.LAND;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 35, and she is still looking for a room.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 1, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  const looking = () => page.evaluate(key => { const raw = JSON.parse(localStorage.getItem(key)); raw.answers = Object.assign({}, raw.answers, {location: 'looking'}); localStorage.setItem(key, JSON.stringify(raw)); }, PLAN);
  await looking(); await page.reload(); await stage.waitFor();
  await seed(DONE, PICKS, 'Glow & Co. Skin', 'cpa');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 9 of 12 · Find your space[\s\S]*Lesson 36 of 47[\s\S]*Say your questions to a landlord[\s\S]*Your challenge: practice speaking with a landlord/);
  await look('today-36');
  // What her plan says: the walk reads it, as the screen does.
  const IDS = [L.incl, L.ask, L.zone, L.review, L.proof, L.room];
  const facts = () => page.evaluate(([key, L, ids]) => { const h = window.MMCompanionHost, g = h.guide(), K = h.knowledge, t = g.sheet.tasks, step = id => K.steps.find(s => s.id === id);
    const lab = (id, k) => ((t[id].stand || []).find(s => s.id === k) || {}).label || '';
    return {bring: t[L.ask].plan.list, bringLabel: t[L.ask].plan.listLabel, why: t[L.ask].ember, how: step(L.ask).how, asks: step(L.ask).assist.asks,
      rentAsks: step(L.incl).assist.asks, rentWhy: t[L.incl].ember, rentLabel: t[L.incl].plan.listLabel, lines: (t[L.incl].money || []).map(m => m.label), signWhy: t[L.review].ember,
      titles: ids.map(id => t[id].title), states: ids.map(id => t[id].state), wait: ids.map(id => lab(id, 'wait')), done: ids.map(id => lab(id, 'done')),
      notes: [L.proof, L.room].map(id => (g.comply.find(c => c.id === id) || {}).note || ''),
      totals: JSON.stringify([g.money.known, g.money.left]), decisions: JSON.stringify(JSON.parse(localStorage.getItem(key)).guide.decisions || {})}; }, [PLAN, L, IDS]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const lead = async () => (await now().locator('h1 + .bp-m').innerText()).trim();
  const flat = async () => (await now().innerText()).replace(/\s+/g, ' ');
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, [data-bp=lean], input, textarea, form, a[href]').count();
  const parts = () => now().locator('.bp-vo small').allInnerTexts(), said = () => now().locator('.bp-vo p').allInnerTexts();
  const stands = () => now().locator('.bp-idea span').allInnerTexts();
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'land'); await stage.locator('[data-bp=lesson][data-id=land]').waitFor(); };
  const f0 = await facts();
  assert.deepEqual(f0.states, ['open', 'open', 'open', 'open', 'open', 'open']); assert.equal(f0.asks.length, 4); assert.deepEqual(f0.bring, f0.asks, 'while she is still looking, her plan’s list is the step’s own asks');
  assert.ok(f0.lines.length >= 2 && f0.wait.every(Boolean) && f0.done.every(Boolean) && f0.notes.every(Boolean));
  const lines = ['Hi, I’m Emma. I’m looking at your space for an aesthetic practice.'].concat(L.say, [L.close]);

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Ask before you sign\. Not after\.$/, 'hook-36');
  assert.match(await now().innerText(), /Lesson 36 · Lease considerations and facility requirements[\s\S]*You leave with: your questions for a landlord, ready to say[\s\S]*Then your challenge: practice speaking with a landlord/);
  // What her plan asks a landlord: the plan's own list, under the plan's own heading and sentences.
  await tap('Let’s go'); await title(/^What your plan asks a landlord\.$/, 'landask');
  assert.equal(await lead(), f0.why); assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), f0.bring);
  assert.ok((await flat()).includes(f0.bringLabel + ' ' + f0.bring.join(' ') + ' ' + f0.how)); assert.equal(await asked(), 0, 'nothing to pick, type or open');
  // The rent, in writing: what her plan's rent step asks for, and the names of the Money lines the answer goes to. No amount.
  await next(); await title(/^The rent, in writing\.$/, 'landrent');
  assert.equal(await lead(), f0.rentWhy); assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), f0.rentAsks);
  const rent = await flat();
  assert.ok(rent.includes(f0.rentLabel + ' ' + f0.rentAsks.join(' ') + ' ' + L.goes[0] + ' ✓ ' + f0.lines.join(' ✓ ') + ' ' + L.goes[1]));
  assert.ok(!/\$|\d/.test(rent), 'names only: no amount is shown'); assert.equal(await asked(), 0);
  // Before she signs: her plan's own four steps and two records, each where it stands and open to tap.
  await next(); await title(/^Before you sign\.$/, 'landsign');
  assert.equal(await lead(), f0.signWhy);
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), f0.titles); assert.deepEqual(await stands(), IDS.map(() => 'Open ›'));
  const s0 = await flat();
  assert.ok(s0.includes('On your road ' + L.road + ' ' + f0.titles.slice(0, 4).map(t => t + ' Open ›').join(' ')));
  assert.ok(s0.includes(L.may + ' ' + f0.titles[4] + ' Open › ' + f0.notes[0] + ' ' + f0.titles[5] + ' Open › ' + f0.notes[1]), 'each record with the plan’s own note');
  assert.match(s0, /Your path uses it here 37 Design your future treatment room Days 61 to 75 · a confidence challenge 38 Identify your outstanding requirements Days 61 to 75 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing in the lesson');
  // Her questions open the plan's own sheet above the lesson, with the same list. Opening it records nothing.
  await now().locator('[data-bp=plan-step][data-id="' + L.ask + '"]').click(); await sheet.getByText(f0.titles[1]).first().waitFor(); await look('sheet-landlord');
  assert.ok((await sheet.innerText()).replace(/\s+/g, ' ').includes(f0.bringLabel + ' ' + f0.bring.join(' ')), 'the same list the lesson showed');
  assert.deepEqual((await facts()).states, f0.states, 'opening the sheet records nothing');
  // She says she sent them, in the plan's sheet, and picks a day to check back. The plan keeps it.
  await sheet.getByRole('button', {name: f0.wait[1]}).first().click(); await sheet.getByRole('button', {name: 'Next week'}).click();
  await sheet.getByText(/Saved under Waiting on My Road\. Check back December 10\./).waitFor(); await look('sheet-landlord-sent');
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  // Back in the lesson, the screen is drawn again from her plan: that step now reads as the plan says it.
  await now().locator('.bp-idea').filter({hasText: f0.wait[1] + ' ›'}).waitFor(); await look('landsign-sent');
  const sent = ['Open ›', f0.wait[1] + ' ›', 'Open ›', 'Open ›', 'Open ›', 'Open ›'];
  assert.deepEqual(await stands(), sent);
  const f1 = await facts(); assert.deepEqual(f1.states, ['open', 'waiting', 'open', 'open', 'open', 'open']);
  assert.equal(f1.totals, f0.totals, 'no amount was typed, so Money is as it was'); assert.equal(f1.decisions, f0.decisions);
  // Her lines: hello with her first name, the plan's four asks in her own voice, and what the plan asks for in writing.
  await next(); await title(/^Your questions, ready to say\.$/, 'landsay');
  assert.deepEqual(await parts(), ['You say hello', 'You ask', 'And', 'And', 'And', 'Your last line']); assert.deepEqual(await said(), lines);
  assert.ok((await flat()).includes(L.calm)); assert.equal(await asked(), 0);
  // The challenge is the usual one: her lines to practice, her own camera or voice, private.
  await tap('Now say it'); await title(/^Practice speaking with a landlord$/, 'challenge-36');
  assert.equal(await now().locator('#bp-modes button').count(), 2); assert.equal(await now().locator('.bp-ticks i').count(), 6, 'her six lines');
  assert.equal((await now().locator('#bp-cp').innerText()).trim(), lines[0]);
  assert.match(await now().innerText(), /Confidence challenge 36 of 47[\s\S]*Say it like you’re standing in the doorway\. Out loud, once\.[\s\S]*Practice your lines here, once\.[\s\S]*Private\. It stays on your phone\. This app doesn’t record or keep it\./);
  await tap('Practice my lines'); await now().locator('.bp-phone.is-on').waitFor(); await tap('Stop');
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: /^Done on Dec 3\. Keep the file/}).waitFor(); await look('challenge-36-done');
  await tap('Finish'); await title(/^You know what to ask a landlord\.$/, 'finish-36');
  assert.match(await now().innerText(), /Lesson 36 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Practice speaking with a landlord\s+Video · Lesson 36\s+Done Dec 3\./); await look('business-after-36');
  const done36 = await program();
  assert.deepEqual(done36.done, DONE.concat(['land'])); assert.deepEqual(done36.chal.land, {state: 'done', mode: 'video', on: D});
  assert.deepEqual(Object.keys(done36.picks).sort(), Object.keys(PICKS).sort(), 'the lesson saved no tap of its own'); assert.equal(done36.words, undefined, 'nothing typed, nothing kept');
  // The lesson changed nothing in her plan. What she marked sent, she marked in the plan's own sheet.
  const f9 = await facts(); assert.equal(f9.totals, f0.totals); assert.equal(f9.decisions, f0.decisions); assert.deepEqual(f9.states, f1.states);
  // Today offers the next module (Lesson 37 has its own walk, X), and My Path shows Lesson 36 done.
  await dock('Today'); await stage.getByText('Draw your room on one page').waitFor();
  await toPath(); await look('path-phase-5-36');
  assert.match(await pathRows(stage), /35 · Home studios, suites and commercial spaces[\s\S]*36 · Lease considerations and facility requirements\s+Challenge: practice speaking with a landlord\s+Done\s+37 · Floor plans, furniture and inventory/);
  // Opened again: where each one stands is still read from her plan.
  await reach(stage, 'land').then(() => stage.locator('[data-bp=lesson][data-id=land]').click()); await title(/^Ask before you sign\. Not after\.$/, 'hook-36-again'); await tap('Let’s go'); await title(/^What your plan asks a landlord\.$/, 'landask-again');
  await next(); await title(/^The rent, in writing\.$/, 'landrent-again'); await next(); await title(/^Before you sign\.$/, 'landsign-again');
  assert.deepEqual(await stands(), sent);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder whose plan says she already has a space, and who skipped ahead. Her plan's steps are answered, so the
  // lesson shows her plan's own list as it is now, and each step in the plan's own word for done. Nothing is put in her past.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor(); await toPath();
  const g0 = await facts(); assert.deepEqual(g0.states, ['done', 'done', 'done', 'done', 'open', 'open']);
  await reach(stage, 'land').then(() => stage.locator('[data-bp=lesson][data-id=land]').click()); await title(/^Ask before you sign\. Not after\.$/, 'hook-36-space'); await tap('Let’s go'); await title(/^What your plan asks a landlord\.$/, 'landask-space');
  assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), g0.bring); assert.notDeepEqual(g0.bring, g0.asks, 'her plan’s list moved on once the rent was answered, and the lesson shows her plan’s');
  await next(); await title(/^The rent, in writing\.$/, 'landrent-space'); assert.deepEqual(await now().locator('.bp-ln.is-todo p').allInnerTexts(), g0.rentAsks);
  await next(); await title(/^Before you sign\.$/, 'landsign-space');
  assert.deepEqual(await stands(), g0.done.slice(0, 4).map(x => '✓ ' + x).concat(['Open ›', 'Open ›']));
  await next(); await title(/^Your questions, ready to say\.$/, 'landsay-space'); assert.deepEqual(await said(), lines);
  // She said voice only in Lesson 01, so the challenge opens that way. She can come back to it, and nothing is recorded for her.
  await tap('Now say it'); await title(/^Practice speaking with a landlord$/, 'challenge-36-space');
  assert.match(await now().innerText(), /Record it with your phone’s own voice recorder\./);
  await tap('I’ll do it later'); await title(/^You know what to ask a landlord\.$/, 'finish-36-later');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const later = await program(); assert.deepEqual(later.chal.land, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  const g9 = await facts(); assert.deepEqual(g9.states, g0.states, 'nothing in her plan is moved for her'); assert.equal(g9.totals, g0.totals); assert.equal(g9.decisions, g0.decisions);
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|guarantee|discount|cheapest/i.test(words), 'no price is shown, and nothing is sold or promised');
  await page.close();
}

/* Walk X (Build 329): Lesson 37. How her room should feel is what she already said in Lessons 06, 09 and 10: she is not
   asked again. What goes in it is her plan's own list. How she will furnish it is the plan's own decision: her tap is
   saved there, and she can change it. Marking what she owns happens in the plan's own sheet, opened from her road, and
   the lesson reads her plan's own line back. Nothing is typed in the lesson and it shows no price. A founder who
   skipped ahead and is still deciding gets the same lesson, and nothing is decided for her. */
async function walkX(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.DRAW, DO = DATA.DOING.draw;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 36. Lesson 06: quiet and private. Lesson 09: her room is calm and private. Lesson 10: three words and a look.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  await seed(DONE, PICKS, 'Glow & Co. Skin', 'cpa');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 10 of 12 · Build your suite[\s\S]*Lesson 37 of 47[\s\S]*Draw your room on one page[\s\S]*Your challenge: design your future treatment room/);
  await look('today-37');
  // What her plan says: the walk reads it, as the screen does.
  const facts = () => page.evaluate(([key, N]) => { const h = window.MMCompanionHost, g = h.guide(), K = h.knowledge, t = g.sheet.tasks, step = id => K.steps.find(s => s.id === id), def = K.decisions.find(d => d.id === N.id), v = Object.values(t[N.own].views)[0];
    let dec = null; g.areas.forEach(a => (a.decisions || []).forEach(x => { if (x.id === N.id) dec = x; }));
    const look = ((g.brand && g.brand.palettes) || []).find(p => p.chosen);
    return {title: dec.title, why: def.why, labels: def.options.map(o => o.label), bestIf: def.options.map(o => o.bestIf), ids: def.options.map(o => o.id), other: def.otherLabel, status: dec.status, chosen: dec.chosen ? [dec.chosen.option, dec.chosen.label] : null,
      rows: v.rows.map(r => r.name), on: v.rows.filter(r => r.on).length, count: v.count, line: v.line, ownWhy: t[N.own].ember, pill: t[N.own].pill,
      asks: step(N.measure).assist.asks, measureWhy: step(N.measure).why, measureHow: step(N.measure).how, titles: [t[N.measure].title, t[N.own].title, t[N.order].title], states: [t[N.measure].state, t[N.own].state, t[N.order].state],
      look: look ? look.label : '', totals: JSON.stringify([g.money.known, g.money.left]), decisions: JSON.parse(localStorage.getItem(key)).guide.decisions || {}}; }, [PLAN, N]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const lead = async () => (await now().locator('h1 + .bp-m').innerText()).trim();
  const flat = async () => (await now().innerText()).replace(/\s+/g, ' ');
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, [data-bp=lean], input, textarea, form, a[href]').count();
  const priced = async () => /\$\s?\d/.test(await now().innerText());
  const picks = () => now().locator('.bp-ghost').allInnerTexts();
  const pick = async id => { await now().locator('[data-bp=room-pick][data-id=' + id + ']').click(); await now().locator('[data-bp=room-pick][data-id=' + id + '][aria-pressed=true]').waitFor(); };
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const shut = async () => { await sheet.locator('button').filter({hasText: /^×$/}).first().click(); await noSheet(); };
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'draw'); await stage.locator('[data-bp=lesson][data-id=draw]').waitFor(); };
  const f0 = await facts();
  assert.deepEqual(f0.states, ['open', 'open', 'open']); assert.equal(f0.status, 'open'); assert.equal(f0.chosen, null); assert.equal(f0.on, 0);
  assert.ok(f0.rows.length >= 5 && f0.asks.length === 3 && f0.labels.length >= 2 && f0.other && f0.look);
  const of = f0.rows.length;

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^Design the room before you buy for it\.$/, 'hook-37');
  assert.match(await now().innerText(), /Lesson 37 · Floor plans, furniture and inventory[\s\S]*You leave with: your room on one page, and what goes in it[\s\S]*Then your challenge: design your future treatment room/);
  // How it should feel: what she said in Lessons 06, 09 and 10, and the colors of the look her plan holds. She is not asked again.
  await tap('Let’s go'); await title(/^How your room should feel\.$/, 'drawfeel');
  assert.equal(await lead(), N.lead[0]);
  assert.deepEqual(await now().locator('.bp-card .bp-k').allInnerTexts(), N.from);
  assert.deepEqual(await now().locator('.bp-card h3').allInnerTexts(), [DATA.ROOM[0][0], DATA.DIFF[3][1], [DATA.WORDS[0], DATA.WORDS[1], DATA.WORDS[2]].join(' · ')]);
  assert.equal(await now().locator('.bp-sw i').count(), 4); assert.ok((await flat()).includes(N.from[3] + ' ' + f0.look + ' ' + N.use), 'the look her plan holds, by the plan’s own name');
  assert.equal(await asked(), 0, 'nothing to pick, type or open: she already said it');
  // What goes in the room: her plan's own list under its own count and sentence, and what its measuring step asks for.
  await next(); await title(/^What goes in the room\.$/, 'drawlist');
  assert.equal(await lead(), f0.ownWhy);
  assert.deepEqual(await now().locator('.bp-card').nth(0).locator('.bp-ln.is-todo p').allInnerTexts(), f0.rows); assert.deepEqual(await now().locator('.bp-card').nth(1).locator('.bp-ln.is-todo p').allInnerTexts(), f0.asks);
  assert.ok((await flat()).includes(f0.count + ' ' + f0.rows.join(' ') + ' ' + N.size + ' ' + f0.asks.join(' ') + ' ' + f0.measureWhy)); assert.equal(await asked(), 0); assert.equal(await priced(), false);
  // How she will furnish it: the plan's own decision, with the plan's own options and lines. Nothing is picked for her.
  await next(); await now().locator('h1').filter({hasText: f0.title}).waitFor(); await look('drawbuy');
  assert.equal(await lead(), f0.why);
  assert.deepEqual(await now().locator('.bp-kind b').allInnerTexts(), f0.labels.concat([f0.other])); assert.deepEqual(await now().locator('.bp-kind small').allInnerTexts(), f0.bestIf);
  assert.deepEqual(await picks(), f0.ids.map(() => N.pick[0]).concat([N.pick[1]]));
  assert.ok((await flat()).includes(N.still)); assert.equal(await now().locator('.bp-foot .bp-btn').count(), 0); assert.equal(await now().locator('.bp-foot .bp-link').filter({hasText: 'I’m still deciding'}).count(), 1);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0);
  // Her tap is saved in her plan's own decision. She can change it, and the plan's own other answer is one of the taps.
  await pick(f0.ids[0]); await look('drawbuy-picked');
  let f1 = await facts(); assert.deepEqual(f1.chosen, [f0.ids[0], f0.labels[0]]); assert.deepEqual(await picks(), [N.pick[2]].concat(f0.ids.slice(1).map(() => N.pick[0]), [N.pick[1]]));
  assert.ok((await flat()).includes(N.said)); assert.equal(await now().locator('.bp-foot .bp-btn').count(), 1);
  await pick('other'); f1 = await facts(); assert.deepEqual(f1.chosen, ['other', f0.other]);
  await pick(f0.ids[1]); f1 = await facts(); assert.deepEqual(f1.chosen, [f0.ids[1], f0.labels[1]]);
  await pick(f0.ids[0]); f1 = await facts(); assert.deepEqual(f1.chosen, [f0.ids[0], f0.labels[0]]);
  // That is all it changed: her list, her steps and her Money are as they were, and only that one decision is new.
  assert.equal(f1.line, f0.line); assert.deepEqual(f1.states, f0.states); assert.equal(f1.totals, f0.totals);
  assert.deepEqual(Object.keys(f1.decisions).sort(), Object.keys(f0.decisions).concat([N.id]).sort()); Object.keys(f0.decisions).forEach(k => assert.deepEqual(f1.decisions[k], f0.decisions[k], k));
  // Her road: the plan's two steps, open to tap, the name of the step that comes after, and what her plan holds now.
  await next(); await title(/^Your room, on your road\.$/, 'drawroad');
  assert.equal(await lead(), N.road);
  assert.deepEqual(await now().locator('.bp-idea b').allInnerTexts(), f0.titles.slice(0, 2)); assert.deepEqual(await now().locator('.bp-idea span').allInnerTexts(), ['Open ›', 'Open ›']);
  const r0 = await flat();
  assert.ok(r0.includes('On your road ' + f0.titles[0] + ' Open › ' + f0.titles[1] + ' Open › ' + N.then.replace('{step}', f0.titles[2])), 'the plan’s own name for what comes after');
  assert.ok(r0.includes(N.now + ' ✓ ' + f0.labels[0] + ' ✓ ' + f0.line), 'her choice and the plan’s own line');
  assert.match(r0, /Your path uses it here 38 Identify your outstanding requirements Days 61 to 75 · a confidence challenge 44 Rehearse your customer journey Days 76 to 90 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing in the lesson'); assert.equal(await priced(), false);
  // Her list opens the plan's own sheet above the lesson. Opening it records nothing. She ticks two things she owns there.
  await now().locator('[data-bp=plan-step][data-id="' + N.own + '"]').click(); await sheet.getByText(f0.titles[1]).first().waitFor();
  assert.equal((await facts()).on, 0, 'opening the sheet records nothing');
  await sheet.getByRole('button', {name: f0.pill.off}).first().click(); await sheet.getByText(new RegExp('1 of ' + of + ' yours', 'i')).waitFor();
  await sheet.getByRole('button', {name: f0.pill.off}).first().click(); await sheet.getByText(new RegExp('2 of ' + of + ' yours', 'i')).waitFor();
  await shut();
  // Back in the lesson, the screen is drawn again from her plan: the plan's own line now counts two as hers.
  const f2 = await facts(); assert.equal(f2.on, 2); assert.equal(f2.line, '2 yours, ' + (of - 2) + ' still to buy');
  await now().getByText(f2.line).waitFor(); await look('drawroad-two-hers');
  assert.ok((await flat()).includes(N.now + ' ✓ ' + f0.labels[0] + ' ✓ ' + f2.line)); assert.equal(f2.totals, f0.totals, 'no amount was typed, so Money is as it was');
  // Measuring opens the plan's own sheet too, with the plan's own words. Closing it records nothing.
  await now().locator('[data-bp=plan-step][data-id="' + N.measure + '"]').click(); await sheet.getByText(f0.titles[0]).first().waitFor(); await look('sheet-measure');
  assert.ok((await sheet.innerText()).replace(/\s+/g, ' ').includes(f0.measureHow)); await shut();
  assert.deepEqual((await facts()).states, f0.states);
  // The challenge is something she does: two steps of her own, no camera, and her page stays with her.
  await tap('Now draw it'); await title(/^Design your future treatment room$/, 'challenge-37');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera and no voice: it is something she does');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [DO[1], DO[2], 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), DO[3]);
  assert.match(await now().innerText(), /Confidence challenge 37 of 47[\s\S]*One page is enough\. Boxes and labels, not art\./);
  assert.equal(await now().locator('.bp-foot [data-bp=practice]').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + DO[4]}).waitFor(); await look('challenge-37-done');
  await tap('Finish'); await title(/^You know what goes in your room\.$/, 'finish-37');
  assert.match(await now().innerText(), /Lesson 37 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Design your future treatment room\s+Room sketch · Lesson 37\s+Done Dec 3\./); await look('business-after-37');
  const done37 = await program();
  assert.deepEqual(done37.done, DONE.concat(['draw'])); assert.deepEqual(done37.chal.draw, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual(Object.keys(done37.picks).sort(), Object.keys(PICKS).sort(), 'the lesson saved no tap of its own'); assert.equal(done37.words, undefined, 'nothing typed, nothing kept');
  // Today offers the next module (Lesson 38 has its own walk, Y), and My Path shows Lesson 37 done.
  await dock('Today'); await stage.getByText('See what’s still open').waitFor();
  await toPath(); await look('path-phase-5-37');
  assert.match(await pathRows(stage), /36 · Lease considerations and facility requirements[\s\S]*37 · Floor plans, furniture and inventory\s+Challenge: design your future treatment room\s+Done\s+38 · Professional compliance and operational readiness/);
  // Opened again: her choice and her list are still read from her plan.
  await reach(stage, 'draw').then(() => stage.locator('[data-bp=lesson][data-id=draw]').click()); await title(/^Design the room before you buy for it\.$/, 'hook-37-again'); await tap('Let’s go'); await title(/^How your room should feel\.$/, 'drawfeel-again');
  await next(); await title(/^What goes in the room\.$/, 'drawlist-again');
  assert.equal(await now().locator('.bp-card').nth(0).locator('.bp-ln.is-todo').count(), of - 2, 'what she owns is ticked'); assert.ok((await flat()).includes(f2.count));
  await next(); await now().locator('h1').filter({hasText: f0.title}).waitFor(); assert.equal((await picks())[0], N.pick[2]);
  await next(); await title(/^Your room, on your road\.$/, 'drawroad-again'); assert.ok((await flat()).includes(N.now + ' ✓ ' + f0.labels[0] + ' ✓ ' + f2.line));
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: nothing said in Lessons 06, 09 or 10, and she is still deciding. Nothing is put in her
  // past, and nothing is decided for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor(); await toPath();
  const g0 = await facts(); assert.equal(g0.status, 'open'); assert.equal(g0.look, '');
  await reach(stage, 'draw').then(() => stage.locator('[data-bp=lesson][data-id=draw]').click()); await title(/^Design the room before you buy for it\.$/, 'hook-37-ahead'); await tap('Let’s go'); await title(/^How your room should feel\.$/, 'drawfeel-ahead');
  assert.equal(await lead(), N.lead[1]); assert.equal(await now().locator('.bp-card').count(), 0, 'an answer she never gave is not shown'); assert.ok(!(await flat()).includes(N.use));
  await next(); await title(/^What goes in the room\.$/, 'drawlist-ahead'); assert.deepEqual(await now().locator('.bp-card').nth(0).locator('.bp-ln.is-todo p').allInnerTexts(), g0.rows);
  await next(); await now().locator('h1').filter({hasText: g0.title}).waitFor(); await look('drawbuy-ahead');
  await now().locator('.bp-foot .bp-link').filter({hasText: 'I’m still deciding'}).click(); await title(/^Your room, on your road\.$/, 'drawroad-ahead');
  const r9 = await flat();
  assert.ok(r9.includes(N.now + ' ✓ ' + g0.line + ' Your path uses it here'), 'no choice is shown, because she made none');
  await tap('Now draw it'); await title(/^Design your future treatment room$/, 'challenge-37-ahead');
  await tap('I’ll do it later'); await title(/^You know what goes in your room\.$/, 'finish-37-later');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const later = await program(); assert.deepEqual(later.chal.draw, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  const g9 = await facts(); assert.equal(g9.status, 'open'); assert.equal(g9.chosen, null); assert.deepEqual(g9.decisions, g0.decisions, 'nothing in her plan is decided for her'); assert.deepEqual(g9.states, g0.states); assert.equal(g9.totals, g0.totals);
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|guarantee|discount|cheapest/i.test(words), 'no price is shown, and nothing is sold or promised');
  await page.close();
}

/* Walk Y (Build 330): Lesson 38. Her plan's own practice records are shown as they are: the plan's name and note for
   each, the plan's own count, and the plan's own three stands with one plain line each. She says where a record
   stands in the plan's own sheet, opened from her road, and the lesson is drawn again from her plan: what is on file
   goes last, what she waits on sits above it. The lesson saves nothing of its own, links nowhere and shows no
   price. A founder who skipped ahead gets the same list with no earlier module named, and a record she sets aside
   in her plan comes off it. */
async function walkY(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.FILE, DO = DATA.DOING.onfile;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 37.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 0, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  await seed(DONE, PICKS, 'Glow & Co. Skin', 'cpa');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 10 of 12 · Build your suite[\s\S]*Lesson 38 of 47[\s\S]*See what’s still open[\s\S]*Your challenge: identify your outstanding requirements/);
  await look('today-38');
  // What her plan says: the walk reads it, as the screen does.
  const facts = () => page.evaluate(key => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, raw = JSON.parse(localStorage.getItem(key)).guide;
    return {recs: g.comply.map(c => ({id: c.id, title: c.title, note: c.note, status: c.status, state: t[c.id].state, stand: t[c.id].stand.map(s => s.label)})), sum: g.complySummary,
      totals: JSON.stringify([g.money.known, g.money.left]), saved: JSON.stringify([raw.comply || {}, raw.steps || {}]), decisions: JSON.stringify(raw.decisions || {})}; }, PLAN);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const lead = async () => (await now().locator('h1 + .bp-m').innerText()).trim();
  const flat = async () => (await now().innerText()).replace(/\s+/g, ' ');
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, [data-bp=plan-step], [data-bp=lean], input, textarea, form, a[href]').count();
  const priced = async () => /\$\s?\d/.test(await now().innerText());
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rows = () => texts('.bp-idea');
  const count = (n, total) => N.count.replace('{n}', n).replace('{total}', total);
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const done = async () => { await sheet.locator('button').filter({hasText: /^Done$/}).first().click(); await noSheet(); };
  const openRec = async r => { await now().locator('[data-bp=plan-step][data-id="' + r.id + '"]').click(); await sheet.getByText(r.title).first().waitFor(); };
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'onfile'); await stage.locator('[data-bp=lesson][data-id=onfile]').waitFor(); };
  const f0 = await facts(), of = f0.recs.length, first = f0.recs[0], second = f0.recs[1];
  assert.ok(of >= 4); assert.deepEqual([f0.sum.onFile, f0.sum.total], [0, of]);
  assert.ok(f0.recs.every(r => r.status === 'todo' && r.state === 'open' && r.stand.length === 3 && r.title && r.note));
  const open0 = r => plain(r.title + ' ' + r.stand[0] + ' ›');

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/^You don’t need it all done\. You need to know what’s open\.$/, 'hook-38');
  assert.match(await now().innerText(), /Lesson 38 · Professional compliance and operational readiness[\s\S]*You leave with: your open list, and where each one stands[\s\S]*Then your challenge: identify your outstanding requirements/);
  // What her plan keeps on file: every record under the plan's own name and note, with the plan's own count. Nothing looks confirmed.
  await tap('Let’s go'); await title(/^What your plan keeps on file\.$/, 'filewhat');
  assert.equal(await lead(), N.lead);
  assert.deepEqual(await texts('.bp-ln b'), f0.recs.map(r => plain(r.title))); assert.deepEqual(await texts('.bp-ln small:first-of-type'), f0.recs.map(r => plain(r.note)));
  assert.equal(await now().locator('.bp-ln.is-todo').count(), of, 'an open circle for each: nothing looks confirmed'); assert.equal((await now().locator('.bp-card .bp-k').first().innerText()).trim(), count(0, of));
  // A record she met in an earlier module says so. She finished Lessons 05, 34 and 36.
  const met = f0.recs.filter(r => N.from[r.id]).map(r => N.from[r.id][1]);
  assert.ok(met.length >= 3); assert.deepEqual(await texts('.bp-ln small:nth-of-type(2)'), met.map(plain));
  assert.ok((await flat()).includes(N.ready)); assert.equal(await asked(), 0, 'nothing to pick, type or open here'); assert.equal(await priced(), false);
  // Three places a record can stand: the plan's own labels, each with one plain line.
  await next(); await title(/^Three places a record can stand\.$/, 'filestand');
  assert.equal(await lead(), N.three);
  assert.deepEqual(await texts('.bp-card .bp-k'), first.stand.map(plain)); assert.deepEqual(await texts('.bp-card .bp-k + p'), [N.means.none, N.means.wait, N.means.done].map(plain));
  assert.ok((await flat()).includes(N.aside)); assert.equal(await asked(), 0); assert.equal(await priced(), false);
  // Where hers stand today: every record is a row of her plan, named by the plan's own first label, under the plan's own count.
  await next(); await title(/^Where yours stand today\.$/, 'fileroad');
  assert.equal(await lead(), N.road);
  assert.deepEqual(await rows(), f0.recs.map(open0));
  const r0 = await flat();
  assert.ok(plain(r0).includes(count(0, of) + ' ' + plain(first.title)));
  assert.match(r0, /Your path uses it here 39 Create a practice booking page Days 76 to 90 · a confidence challenge 46 Present your business plan Days 76 to 90 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing in the lesson'); assert.equal(await priced(), false);
  // A record opens the plan's own sheet above the lesson. Opening it records nothing.
  await openRec(first); await look('sheet-record');
  assert.equal((await facts()).saved, f0.saved, 'opening the sheet records nothing');
  // She says it is on file, in the plan's own sheet. Back in the lesson, the screen is drawn again from her plan: it goes last.
  await sheet.locator('button').filter({hasText: new RegExp('^' + first.stand[2] + '$')}).first().click(); await done();
  const f1 = await facts(); assert.deepEqual([f1.sum.onFile, f1.sum.total], [1, of]); assert.equal(f1.recs[0].status, 'onfile');
  await now().getByText(count(1, of)).waitFor(); await look('fileroad-one-on-file');
  assert.deepEqual(await rows(), f0.recs.slice(1).map(open0).concat([plain(first.title + ' ✓ ' + first.stand[2])]), 'what is on file goes last');
  // She asked about the next one and waits: the plan's own label, below what is still to ask and above what is on file.
  await openRec(second);
  await sheet.locator('button').filter({hasText: second.stand[1]}).first().click(); await sheet.locator('button').filter({hasText: 'Next week'}).first().click(); await done();
  const f2 = await facts(); assert.equal(f2.recs[1].state, 'waiting'); assert.deepEqual([f2.sum.onFile, f2.sum.total], [1, of]);
  await now().locator('.bp-idea').filter({hasText: second.stand[1]}).waitFor(); await look('fileroad-one-waits');
  assert.deepEqual(await rows(), f0.recs.slice(2).map(open0).concat([plain(second.title + ' ' + second.stand[1] + ' ›'), plain(first.title + ' ✓ ' + first.stand[2])]));
  assert.equal(f2.totals, f0.totals, 'no amount was typed, so Money is as it was'); assert.equal(f2.decisions, f0.decisions, 'no decision of her plan was touched');
  // The challenge is something she does: two steps of her own, no camera, and her list stays with her.
  await tap('Now go through them'); await title(/^Identify your outstanding requirements$/, 'challenge-38');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera and no voice: it is something she does');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [DO[1], DO[2], 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), DO[3]);
  assert.match(await now().innerText(), /Confidence challenge 38 of 47[\s\S]*One record at a time\./);
  assert.equal(await now().locator('.bp-foot [data-bp=practice]').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + DO[4]}).waitFor(); await look('challenge-38-done');
  await tap('Finish'); await title(/^You know what’s still open\.$/, 'finish-38');
  assert.match(await now().innerText(), /Lesson 38 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Identify your outstanding requirements\s+Records check · Lesson 38\s+Done Dec 3\./); await look('business-after-38');
  const done38 = await program();
  assert.deepEqual(done38.done, DONE.concat(['onfile'])); assert.deepEqual(done38.chal.onfile, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual(Object.keys(done38.picks).sort(), Object.keys(PICKS).sort(), 'the lesson saved no tap of its own'); assert.equal(done38.words, undefined, 'nothing typed, nothing kept');
  // Today offers Lesson 39, and My Path shows Lesson 38 done, with the phase's coaching checkpoint after it.
  await dock('Today'); await stage.getByText('Pick the tool clients book you with').waitFor();
  await toPath(); await look('path-phase-5-38');
  await reach(stage, LESSONS.PLAY[38]); assert.match(await stage.locator('.bp-mods').innerText(), /37 · Floor plans, furniture and inventory[\s\S]*38 · Professional compliance and operational readiness\s+Challenge: identify your outstanding requirements\s+Done\s+Coaching checkpoint/);
  // Opened again: the first screen reads her plan as it stands now. One record is ticked.
  await reach(stage, 'onfile').then(() => stage.locator('[data-bp=lesson][data-id=onfile]').click()); await title(/^You don’t need it all done\. You need to know what’s open\.$/, 'hook-38-again'); await tap('Let’s go'); await title(/^What your plan keeps on file\.$/, 'filewhat-again');
  assert.equal(await now().locator('.bp-ln.is-todo').count(), of - 1, 'what is on file is ticked'); assert.equal((await now().locator('.bp-card .bp-k').first().innerText()).trim(), count(1, of));
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead: no earlier module is named, and a record she sets aside in her plan comes off her list.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor(); await toPath();
  const g0 = await facts(), last = g0.recs[g0.recs.length - 1];
  await reach(stage, 'onfile').then(() => stage.locator('[data-bp=lesson][data-id=onfile]').click()); await title(/^You don’t need it all done\. You need to know what’s open\.$/, 'hook-38-ahead'); await tap('Let’s go'); await title(/^What your plan keeps on file\.$/, 'filewhat-ahead');
  assert.deepEqual(await texts('.bp-ln b'), g0.recs.map(r => plain(r.title))); assert.equal(await now().locator('.bp-ln small:nth-of-type(2)').count(), 0, 'a module she has not done is not named');
  await next(); await title(/^Three places a record can stand\.$/, 'filestand-ahead'); await next(); await title(/^Where yours stand today\.$/, 'fileroad-ahead');
  await openRec(last);
  await sheet.locator('button').filter({hasText: 'Not part of my setup'}).first().click(); await done();
  const g1 = await facts(); assert.deepEqual([g1.sum.onFile, g1.sum.total], [0, g0.recs.length - 1]); assert.equal(g1.recs[g1.recs.length - 1].status, 'na');
  await now().getByText(N.set[0].replace('{n}', 1)).waitFor(); await look('fileroad-one-aside');
  assert.deepEqual(await rows(), g0.recs.slice(0, -1).map(open0), 'what she set aside is off her list');
  assert.ok((await flat()).includes(count(0, g0.recs.length - 1)));
  await tap('Now go through them'); await title(/^Identify your outstanding requirements$/, 'challenge-38-ahead');
  await tap('I’ll do it later'); await title(/^You know what’s still open\.$/, 'finish-38-later');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const later = await program(); assert.deepEqual(later.chal.onfile, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  const g9 = await facts(); assert.equal(g9.totals, g0.totals); assert.equal(g9.decisions, g0.decisions, 'nothing in her plan is decided for her');
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|guarantee|discount|cheapest/i.test(words), 'no price is shown, and nothing is sold or promised');
  await page.close();
}

/* Lesson 39: her booking tool. Her plan's own decision, its checked prices, and one tap saved where the app saves it. */
async function walkZ(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.BOOK, DO = DATA.DOING.book;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 38. In Lesson 07 she said nobody near her made booking easy.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  await seed(DONE, PICKS, 'Glow & Co. Skin', 'cpa');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 11 of 12 · Get ready for clients[\s\S]*Lesson 39 of 47[\s\S]*Pick the tool clients book you with[\s\S]*Your challenge: create a practice booking page/);
  await look('today-39');
  // What her plan says: the walk reads it, as the screen does.
  const facts = () => page.evaluate(([key, id, needId, startId, recId]) => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, raw = JSON.parse(localStorage.getItem(key)).guide; let d = null;
    (g.areas || []).forEach(a => (a.decisions || []).forEach(x => { if (x.id === id) d = x; }));
    const def = h.knowledge.decisions.find(x => x.id === id), n = (g.shop.needs || []).find(x => x.id === needId), start = h.knowledge.steps.find(s => s.id === startId), rec = g.comply.find(c => c.id === recId);
    return {title: d.title, why: def.why, other: def.otherLabel, otherSteps: def.otherSteps, status: d.status, chosen: d.chosen ? d.chosen.option : '', label: d.chosen ? d.chosen.label : '',
      opts: d.options.map(o => ({id: o.id, label: o.label, bestIf: o.bestIf, points: o.points, price: o.price, on: h.fmt(o.priceCheckedOn, 'long'), stale: !!o.priceStale, link: o.link, steps: def.options.find(x => x.id === o.id).steps})),
      need: n ? {name: n.name, kind: n.cost.kind, monthly: n.cost.monthly || 0, once: n.cost.value || 0, monthSaid: h.money(n.cost.monthly || 0), onceSaid: h.money(n.cost.value || 0)} : null,
      jobs: g.stack.filter(s => s.need === needId).map(s => ({label: s.label, status: s.status, by: s.by.map(b => b.name).join(' and ')})),
      road: Object.keys(t).filter(k => /^step:booking-/.test(k)).sort(), titles: Object.fromEntries(Object.keys(t).filter(k => /^step:/.test(k)).map(k => [k, t[k].title])), states: Object.fromEntries(Object.keys(t).filter(k => /^step:booking-/.test(k)).map(k => [k, t[k].state])),
      asks: start.assist.asks, startWhy: start.why, startHow: start.how, rec: rec ? {title: rec.title, note: rec.note} : null,
      money: [g.money.known, g.money.monthly.total], saved: JSON.stringify(raw.decisions || {}), comply: JSON.stringify([raw.comply || {}, raw.steps || {}])}; }, [PLAN, N.id, N.need, N.start, N.rec]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, [data-bp=plan-step], [data-bp=lean], input, textarea, form, a[href]').count();
  const priced = async () => /\$\s?\d/.test(await now().innerText());
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rows = () => texts('.bp-idea'), rowIds = () => now().locator('.bp-idea').evaluateAll(l => l.map(e => e.dataset.id));
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'book'); await stage.locator('[data-bp=lesson][data-id=book]').waitFor(); };
  const HOOK = /^One link\. That’s how a client books you\.$/, JOBS = /^What a booking tool does for you\.$/, PICK = /^Which booking tool will you use\?$/, ASK = /^Before you sign up\.$/, ROAD = /^Your booking page, on your road\.$/;
  const f0 = await facts();
  assert.equal(f0.title, 'Which booking tool will you use?'); assert.deepEqual([f0.status, f0.chosen, f0.need], ['open', '', null]);
  assert.ok(f0.opts.length >= 2 && f0.jobs.length >= 2 && f0.jobs.every(j => j.status === 'open') && f0.asks.length >= 3 && f0.rec); assert.deepEqual(f0.road, []);

  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-39');
  assert.match(await now().innerText(), /Lesson 39 · Choosing booking software[\s\S]*You leave with: your booking tool, and what to ask before you pay[\s\S]*Then your challenge: create a practice booking page/);
  // What a booking tool does for her: the plan's own reason, what she saw near her in Lesson 07, and the plan's own stack. Nothing is covered yet.
  await tap('Let’s go'); await title(JOBS, 'bookjobs');
  assert.equal(await lead(), plain(f0.why));
  assert.deepEqual(await texts('.bp-card .bp-k'), [N.saw, N.jobs]); assert.ok((await flat()).includes(plain(N.saw + ' ' + DATA.GAP[1][1])), 'her own answer from Lesson 07');
  assert.deepEqual(await texts('.bp-ln b'), f0.jobs.map(j => plain(j.label))); assert.deepEqual(await texts('.bp-ln small'), f0.jobs.map(() => N.open));
  assert.equal(await now().locator('.bp-ln.is-todo').count(), f0.jobs.length, 'an open circle for each: nothing looks covered');
  assert.ok((await flat()).includes(plain(N.does))); assert.equal(await asked(), 0, 'nothing to pick, type or open here'); assert.equal(await priced(), false);
  // Her plan's own decision: every option under the plan's own words, its advertised price, the day it was checked and the plan's own link.
  await next(); await title(PICK, 'bookpick');
  assert.equal(await lead(), plain(N.still));
  assert.deepEqual(await now().locator('.bp-kind').evaluateAll(l => l.map(e => e.dataset.kind)), f0.opts.map(o => o.id).concat(['other']));
  for (const o of f0.opts) {
    const card = plain(await now().locator('.bp-kind[data-kind=' + o.id + ']').innerText());
    [o.label, o.bestIf, o.price, 'Advertised price, checked ' + o.on + '. ' + (o.stale ? 'It needs checking again. ' : '') + 'Confirm before you pay.'].concat(o.points).forEach(x => assert(card.includes(plain(x)), o.id + ' shows her plan’s own words: ' + x));
    assert.equal(await now().locator('.bp-kind[data-kind=' + o.id + '] a.bp-src').getAttribute('href'), o.link, 'the link is the guide’s own');
    assert.equal(await now().locator('.bp-kind[data-kind=' + o.id + '] a.bp-src').getAttribute('target'), '_blank', 'it opens beside the app');
    assert.equal(await now().locator('.bp-kind[data-kind=' + o.id + '] [data-bp=book-pick]').innerText(), N.pick[0]);
  }
  assert.ok(plain(await now().locator('.bp-kind[data-kind=other]').innerText()).startsWith(plain(f0.other)));
  assert.equal(await now().locator('.bp-kind a[href]').count(), f0.opts.length, 'no link of the lesson’s own'); assert.equal(await now().locator('input, textarea, form').count(), 0, 'she types nothing');
  assert.equal(await now().locator('.bp-foot .bp-btn').count(), 0); assert.equal(await now().locator('.bp-foot .bp-link').innerText(), 'I’m still deciding');
  assert.equal(await now().locator('#bp-book-said').count(), 0); assert.equal((await facts()).saved, f0.saved, 'looking picks nothing');
  // Her tap is the plan's own choice. For every tool of her plan: the decision is made, its steps land on her road, and the
  // lesson says what Money now counts, in the plan's own product name and amounts. Counted once, however often she changes her mind.
  const line = need => plain(N.said + (need && need.monthly > 0 ? N.counts[need.once > 0 ? 1 : 0].replace('{month}', need.monthSaid).replace('{once}', need.onceSaid).replace('{name}', need.name) : ''));
  const pick = async id => { await now().locator('[data-bp=book-pick][data-id="' + id + '"]').click(); await now().locator('[data-bp=book-pick][data-id="' + id + '"][aria-pressed=true]').waitFor(); return facts(); };
  const paid = [];
  for (const o of f0.opts) {
    const f = await pick(o.id); paid.push(f.need);
    assert.deepEqual([f.status, f.chosen], ['made', o.id]); assert.ok(f.need.kind === 'listed' && f.need.monthly > 0, o.id + ': an advertised price from her plan');
    assert.equal(plain(await now().locator('#bp-book-said').innerText()), line(f.need), o.id + ': the lesson says what Money counts');
    assert.deepEqual(f.money, [f0.money[0] + f.need.once, f0.money[1] + f.need.monthly], o.id + ' is counted once');
    assert.deepEqual(f.road, o.steps.slice().sort(), o.id + ': its steps are on her road');
    assert.equal(await now().locator('[data-bp=book-pick][data-id="' + o.id + '"]').innerText(), N.pick[1]); assert.equal(await now().locator('[data-bp=book-pick][aria-pressed=true]').count(), 1);
    assert.equal(await lead(), plain('Your plan says: ' + f.label + '. Keep it, or tap another.'));
  }
  assert.ok(paid.some(n => n.once > 0), 'one tool of her plan has a price to start, and the lesson says so'); await look('bookpick-last-tool');
  // Something else: the plan's own other answer brings its own steps and no price.
  const fo = await pick('other');
  assert.deepEqual([fo.status, fo.chosen], ['made', 'other']); assert.equal(fo.need.monthly, 0); assert.deepEqual(fo.money, f0.money); assert.deepEqual(fo.road, f0.otherSteps.slice().sort());
  assert.equal(plain(await now().locator('#bp-book-said').innerText()), plain(N.said)); await look('bookpick-other');
  // She settles on one whose booking page her plan counts.
  const mine = f0.opts.find(o => o.id === 'gg'); assert.ok(mine, 'the sample founder’s plan offers this tool');
  const f1 = await pick(mine.id);
  assert.deepEqual(f1.money, [f0.money[0] + f1.need.once, f0.money[1] + f1.need.monthly]); assert.equal(plain(await now().locator('#bp-book-said').innerText()), line(f1.need));
  assert.deepEqual(JSON.parse(f1.saved)[N.id], {option: mine.id, date: D}, 'her tool is her plan’s own decision');
  assert.equal(await now().locator('.bp-foot .bp-btn').innerText(), 'Next'); await look('bookpick-made');
  // Before she signs up: the plan's own first step, its asks as open circles, the plan's privacy record, and her business email from Lesson 13.
  await next(); await title(ASK, 'bookask');
  assert.equal(await lead(), plain(f0.startWhy));
  assert.deepEqual(await texts('.bp-card .bp-k'), [N.ask, N.keeps]); assert.deepEqual(await texts('.bp-ln'), f0.asks.map(plain)); assert.equal(await now().locator('.bp-ln.is-todo').count(), f0.asks.length);
  assert.ok((await flat()).includes(plain(f0.startHow))); assert.deepEqual(await rows(), [plain(f0.rec.title + ' Open ›')]); assert.ok((await flat()).includes(plain(f0.rec.note)));
  assert.ok((await flat()).includes(plain(N.mail))); assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0); assert.equal(await priced(), false);
  // The record opens the plan's own sheet above the lesson. Opening it records nothing.
  await now().locator('[data-bp=plan-step][data-id="' + N.rec + '"]').click(); await sheet.getByText(f0.rec.title).first().waitFor(); await look('sheet-privacy');
  assert.equal((await facts()).comply, f1.comply, 'opening the sheet records nothing');
  await sheet.locator('button').filter({hasText: /^×$/}).first().click(); await noSheet();
  // Her road: the steps her tool put there, without payments and forms (Lessons 40 and 42), then her booking page and her signature.
  await next(); await title(ROAD, 'bookroad');
  assert.equal(await lead(), plain(N.road));
  const ids = mine.steps.filter(id => !N.skip.includes(id)).concat([N.page, N.sign]);
  assert.ok(mine.steps.some(id => N.skip.includes(id)) && ids.length >= 4); assert.deepEqual(await rowIds(), ids); assert.deepEqual(await rows(), ids.map(id => plain(f1.titles[id] + ' Open ›')));
  const r = await flat(), got = f1.jobs.filter(j => j.by).map(j => j.label);
  assert.ok(got.length >= 2 && f1.jobs.every(j => !j.by || j.by === f1.need.name));
  assert.ok(r.includes(plain(N.rest)) && !r.includes(plain(N.none))); assert.ok(r.includes(plain(N.now + ' ✓ ' + [f1.label].concat(got).join(' ✓ '))), 'what her plan holds now, in the plan’s own words');
  assert.match(r, /Your path uses it here 40 Practice a checkout experience Days 76 to 90 · a confidence challenge 42 Practice answering an inquiry Days 76 to 90 · a confidence challenge/i);
  assert.equal(await now().locator('a[href]').count(), 0); assert.equal(await now().locator('input, textarea, form').count(), 0); assert.equal(await priced(), false);
  // A step opens the plan's own task sheet. Finished there, it is finished here: one plan, no second list.
  await now().locator('[data-bp=plan-step][data-id="' + N.start + '"]').click(); await sheet.getByText(f1.titles[N.start]).first().waitFor(); await look('sheet-booking-start');
  assert.equal((await facts()).states[N.start], 'open', 'opening the sheet finishes nothing');
  await sheet.locator('button').filter({hasText: /^Yes$/}).click(); await sheet.getByText('Step complete.').waitFor();
  await sheet.locator('button').filter({hasText: /^Done$/}).click(); await noSheet();
  await now().locator('.bp-idea').filter({hasText: f1.titles[N.start]}).filter({hasText: '✓ Done'}).waitFor(); await look('bookroad-step-done');
  const f2 = await facts(); assert.equal(f2.states[N.start], 'done'); assert.deepEqual(f2.money, f1.money); assert.equal(f2.saved, f1.saved);
  // The challenge is something she does: two steps of her own, no camera, and it stays practice.
  await tap('Now try it'); await title(/^Create a practice booking page$/, 'challenge-39');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera and no voice: it is something she does');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [DO[1], DO[2], 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), DO[3]);
  assert.match(await now().innerText(), /Confidence challenge 39 of 47[\s\S]*A trial is for looking around\./);
  assert.equal(await now().locator('.bp-foot [data-bp=practice]').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + DO[4]}).waitFor(); await look('challenge-39-done');
  await tap('Finish'); await title(/^You know how clients will book you\.$/, 'finish-39');
  assert.match(await now().innerText(), /Lesson 39 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Create a practice booking page\s+Practice booking page · Lesson 39\s+Done Dec 3\./); await look('business-after-39');
  const done39 = await program();
  assert.deepEqual(done39.done, DONE.concat(['book'])); assert.deepEqual(done39.chal.book, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual(Object.keys(done39.picks).sort(), Object.keys(PICKS).sort(), 'the lesson saved no tap of the program’s own'); assert.equal(done39.words, undefined, 'nothing typed, nothing kept');
  // Today offers Lesson 40 (walk AA), and My Path shows Lesson 39 done.
  await dock('Today'); await stage.getByText('Get ready to take a card').waitFor();
  await toPath(); await look('path-phase-6-39');
  assert.match(await pathRows(stage), /39 · Choosing booking software\s+Challenge: create a practice booking page\s+Done/);
  // Opened again: the screens read her plan as it stands now. Her tool's name is on every job it covers.
  await reach(stage, 'book').then(() => stage.locator('[data-bp=lesson][data-id=book]').click()); await title(HOOK, 'hook-39-again'); await tap('Let’s go'); await title(JOBS, 'bookjobs-again');
  assert.deepEqual(await texts('.bp-ln small'), f2.jobs.map(j => plain(j.by ? N.covered.replace('{name}', j.by) : N.open))); assert.equal(await now().locator('.bp-ln.is-todo').count(), f2.jobs.filter(j => !j.by).length);
  await next(); await title(PICK, 'bookpick-again');
  assert.equal(await lead(), plain('Your plan says: ' + f1.label + '. Keep it, or tap another.')); assert.equal(plain(await now().locator('#bp-book-said').innerText()), line(f1.need));
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder who skipped ahead and is still deciding: nothing is picked for her, and her road says where a tool's steps will land.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor(); await toPath();
  const g0 = await facts();
  await reach(stage, 'book').then(() => stage.locator('[data-bp=lesson][data-id=book]').click()); await title(HOOK, 'hook-39-ahead'); await tap('Let’s go'); await title(JOBS, 'bookjobs-ahead');
  assert.deepEqual(await texts('.bp-card .bp-k'), [N.jobs], 'what she never said is not shown');
  await next(); await title(PICK, 'bookpick-ahead');
  await now().locator('.bp-foot .bp-link').click(); await title(ASK, 'bookask-ahead');
  await next(); await title(ROAD, 'bookroad-ahead');
  assert.deepEqual(await rowIds(), [N.page, N.sign]);
  const a = await flat(); assert.ok(a.includes(plain(N.none)) && !a.includes(plain(N.rest)) && !a.includes(plain(N.now)));
  await tap('Now try it'); await title(/^Create a practice booking page$/, 'challenge-39-ahead');
  await tap('I’ll do it later'); await title(/^You know how clients will book you\.$/, 'finish-39-later');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const later = await program(); assert.deepEqual(later.chal.book, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  const g9 = await facts(); assert.deepEqual([g9.status, g9.chosen, g9.need], ['open', '', null]); assert.deepEqual(g9.money, g0.money); assert.equal(g9.saved, g0.saved, 'nothing in her plan is decided for her');
  await page.locator('.bp-flow .c-x').click(); await closed();

  // A founder whose plan says she already has a booking tool: the job reads as the tool she uses today, in the app's own words, and nothing nudges her to pick.
  await page.evaluate(key => { const p = JSON.parse(localStorage.getItem(key)); p.answers.digital = ['booking']; localStorage.setItem(key, JSON.stringify(p)); }, PLAN);
  await page.reload(); await stage.waitFor(); await toPath();
  const h0 = await facts(); assert.equal(h0.status, 'settled'); assert.ok(h0.jobs.some(j => j.status === 'today'));
  await reach(stage, 'book').then(() => stage.locator('[data-bp=lesson][data-id=book]').click()); await title(HOOK, 'hook-39-has'); await tap('Let’s go'); await title(JOBS, 'bookjobs-has');
  assert.deepEqual(await texts('.bp-ln small'), h0.jobs.map(j => j.status === 'today' ? N.today : N.open)); assert.equal(await now().locator('.bp-ln.is-todo').count(), h0.jobs.filter(j => j.status !== 'today').length);
  await next(); await title(PICK, 'bookpick-has');
  assert.equal(await lead(), plain(N.have)); assert.equal(await now().locator('.bp-foot .bp-btn').innerText(), 'Next');
  await next(); await title(ASK, 'bookask-has'); await next(); await title(ROAD, 'bookroad-has');
  const hr = await flat(); assert.ok(!hr.includes(plain(N.none)) && !hr.includes(plain(N.rest)) && !hr.includes(plain(N.now)));
  assert.equal((await facts()).saved, h0.saved, 'nothing in her plan is decided for her');
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  // Every amount she read is her plan's own: an option's advertised price, or what Money counts for a tool she tapped.
  const AMOUNT = /\$\s?\d+(?:[.,]\d+)*/g, mayShow = new Set((JSON.stringify(f0.opts.map(o => [o.price, o.bestIf])).match(AMOUNT) || []).concat(paid.flatMap(n => [n.monthSaid, n.onceSaid])));
  (words.match(AMOUNT) || []).forEach(x => assert(mayShow.has(x), 'an amount that is not her plan’s: ' + x));
  assert(!/guarantee|discount|cheapest/i.test(words), 'nothing is sold or promised');
  await page.close();
}

// Walk AA (Build 332): Lesson 40, getting ready to take a card. Her plan's own payments step, what it asks for first,
// what the library lists about fees for the tool her plan counts, and her plan's own sheet for where it stands.
async function walkAA(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.PAY, DO = DATA.DOING.pay, BOOK = DATA.BOOK.id;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 39.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  // Her booking tool is picked the way Lesson 39 picks it: the engine's own choice.
  const choose = id => page.evaluate(([dec, id, day]) => { const h = window.MMCompanionHost; h.change(plan => h.G.choose(plan, h.knowledge, dec, id, day), true); }, [BOOK, id, D]);
  // What her plan says: the walk reads it, as the screen does. "saved" is her whole plan without her program.
  const facts = () => page.evaluate(([key, dec, needId, stepId]) => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, raw = JSON.parse(localStorage.getItem(key)).guide; let d = null;
    (g.areas || []).forEach(a => (a.decisions || []).forEach(x => { if (x.id === dec) d = x; }));
    const st = h.knowledge.steps.find(s => s.id === stepId), n = (g.shop.needs || []).find(x => x.id === needId), r = n && n.product && n.product.record, kept = JSON.parse(JSON.stringify(raw)); if (kept.ext) delete kept.ext.program;
    return {status: d.status, chosen: d.chosen ? d.chosen.option : '', opts: d.options.map(o => o.id),
      step: {title: st.title, why: st.why, how: st.how, asks: st.assist.asks, after: st.after, party: st.wait.party, note: st.wait.note},
      titles: Object.fromEntries(Object.keys(t).map(k => [k, t[k].title])), states: Object.fromEntries(Object.keys(t).map(k => [k, t[k].state])),
      stand: t[stepId] && t[stepId].stand ? Object.fromEntries(t[stepId].stand.map(s => [s.id, s.label])) : null,
      tool: r ? {name: n.name, other: r.otherCosts || '', on: h.fmt(r.checkedOn, 'long'), stale: !!(n.product.price && n.product.price.stale)} : null,
      money: [g.money.known, g.money.monthly.total], saved: JSON.stringify(kept)}; }, [PLAN, BOOK, N.need, N.step]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, [data-bp=plan-step], [data-bp=lean], input, textarea, form, a[href]').count();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rows = () => texts('.bp-idea'), rowIds = () => now().locator('.bp-idea').evaluateAll(l => l.map(e => e.dataset.id));
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'pay'); await stage.locator('[data-bp=lesson][data-id=pay]').waitFor(); };
  const HOOK = /^Getting paid should feel easy\. For both of you\.$/, FIRST = /^Before you can take a card\.$/, COST = /^What a card payment costs you\.$/, ROAD = /^Your first payment, on your road\.$/, TRY = /^Practice a checkout experience$/, END = /^You know what paying you feels like\.$/;
  const toFirst = async name => { await toPath(); await reach(stage, 'pay').then(() => stage.locator('[data-bp=lesson][data-id=pay]').click()); await title(HOOK, 'hook-40-' + name); await tap('Let’s go'); await title(FIRST, 'payfirst-' + name); };
  const leave = async () => { await page.locator('.bp-flow .c-x').click(); await closed(); };
  // The fees card, as the app's own product sheet words it: the library's other costs, then the day they were checked.
  const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
  const card = async () => plain(await now().locator('#bp-pay-tool').innerText());
  const cardOf = t => plain(N.lists.replace('{name}', t.name) + ' ' + N.also + lower(t.other) + (/[.!?]$/.test(t.other) ? '' : '.') + ' ' + N.checked[t.stale ? 1 : 0].replace('{date}', t.on));
  const standing = f => plain(f.titles[N.step] + ' ' + (f.states[N.step] === 'waiting' ? f.stand.wait : f.stand.none) + ' ›');

  await seed(DONE, PICKS, 'Glow & Co. Skin', 'cpa');
  await page.reload(); await stage.waitFor();
  const f = await facts(); assert.equal(f.status, 'open'); assert.ok(f.opts.length >= 2); assert.ok(!f.titles[N.step], 'no payments step before her tool is picked');
  await choose(f.opts[0]); await page.reload(); await stage.waitFor();
  const f0 = await facts(); assert.deepEqual([f0.status, f0.chosen], ['made', f.opts[0]]); assert.ok(f0.tool && f0.tool.other && f0.tool.on, 'the library lists other costs for her tool, with the day it checked');
  assert.equal(f0.states[N.step], 'open'); assert.ok(f0.stand && f0.stand.none && f0.stand.wait && f0.stand.done);
  assert.match(await stage.innerText(), /Module 11 of 12 · Get ready for clients[\s\S]*Lesson 40 of 47[\s\S]*Get ready to take a card[\s\S]*Your challenge: practice a checkout experience/);
  await look('today-40');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-40');
  assert.match(await now().innerText(), /Lesson 40 · POS systems and accepting payments[\s\S]*You leave with: what comes before your first card payment, and what to check[\s\S]*Then your challenge: practice a checkout experience/);

  // What comes first: the plan's own step, the steps it asks for first as far as they are on her road, and its note about waiting.
  await tap('Let’s go'); await title(FIRST, 'payfirst');
  assert.equal(await lead(), plain(N.lead[0]));
  assert.deepEqual(await texts('.bp-card .bp-k'), [f0.step.title, N.first, f0.step.party].map(plain));
  const first = f0.step.after.filter(id => f0.titles[id]); assert.ok(first.length >= 2);
  assert.deepEqual(await rowIds(), first); assert.deepEqual(await rows(), first.map(id => plain(f0.titles[id] + ' Open ›')));
  const a = await flat(); [f0.step.why, f0.step.how, f0.step.note, N.bank].forEach(x => assert.ok(a.includes(plain(x)), x)); assert.ok(!a.includes(plain(N.tool)), 'her tool is picked, so nothing sends her back to pick it');
  assert.equal(await now().locator('input, textarea, form, a[href], .bp-opt').count(), 0); assert.ok(!/\$\s?\d|\d\s?%/.test(a), 'no amount and no rate on this screen');
  // A row opens her plan's own sheet. Looking changes nothing, and the screen is drawn again when the sheet closes.
  await now().locator('.bp-idea[data-id="' + first[0] + '"]').click(); await sheet.waitFor(); await look('payfirst-sheet');
  assert.ok(plain(await sheet.innerText()).includes(plain(f0.titles[first[0]])));
  await sheet.locator('button').filter({hasText: /^×$/}).first().click(); await noSheet(); await title(FIRST, 'payfirst-back');
  assert.equal((await facts()).saved, f0.saved, 'looking changes nothing in her plan');

  // What her tool lists about fees: the library's record for the product her plan counts, with the day it was checked. Reading only.
  await next(); await title(COST, 'paycost');
  assert.equal(await lead(), plain(N.know)); assert.equal(await card(), cardOf(f0.tool));
  assert.deepEqual(await texts('.bp-card .bp-k'), [N.lists.replace('{name}', f0.tool.name), N.check].map(plain));
  assert.deepEqual(await texts('.bp-ln.is-todo p'), f0.step.asks.map(plain)); assert.equal(await asked(), 0, 'nothing to tap: she reads');

  // Her road: the plan's payments step under the plan's first label, then the test appointment, then where her path comes back.
  await next(); await title(ROAD, 'payroad');
  assert.equal(await lead(), plain(N.road)); assert.deepEqual(await rowIds(), [N.step, N.test]);
  assert.deepEqual(await rows(), [standing(f0), plain(f0.titles[N.test] + ' Open ›')]);
  const r = await flat(); N.later.forEach(([n, kind]) => assert.ok(r.includes(plain(DATA.moduleAt(n)[kind === 'c' ? 1 : 0])), 'her path comes back in Module ' + n));
  assert.equal(await now().locator('input, textarea, form, a[href], .bp-opt').count(), 0);
  // Where it stands is said in her plan's own sheet, under the plan's own labels. The lesson's row then says the same.
  await now().locator('.bp-idea[data-id="' + N.step + '"]').click(); await sheet.waitFor(); await look('payroad-sheet');
  const s0 = plain(await sheet.innerText()); [f0.titles[N.step], f0.stand.none, f0.stand.wait, f0.stand.done].forEach(x => assert.ok(s0.includes(plain(x)), x));
  await sheet.locator('button').filter({hasText: f0.stand.wait}).first().click(); await sheet.locator('button').filter({hasText: /^Done$/}).first().waitFor(); await look('payroad-sheet-waiting');
  await sheet.locator('button').filter({hasText: /^Done$/}).first().click(); await noSheet();
  await now().locator('.bp-idea[data-id="' + N.step + '"]').filter({hasText: f0.stand.wait}).waitFor(); await title(ROAD, 'payroad-waiting');
  const f1 = await facts(); assert.equal(f1.states[N.step], 'waiting'); assert.deepEqual(f1.money, f0.money, 'Money is as it was'); assert.notEqual(f1.saved, f0.saved, 'her plan’s own sheet saved it');
  assert.deepEqual(await rows(), [standing(f1), plain(f1.titles[N.test] + ' Open ›')]); assert.ok((await rows())[0].includes(plain(f0.stand.wait)));

  // The challenge is something she does: two steps of her own, no camera, and it stays practice.
  await tap('Now try it'); await title(TRY, 'challenge-40');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera and no voice: it is something she does');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [DO[1], DO[2], 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), DO[3]);
  assert.match(await now().innerText(), /Confidence challenge 40 of 47[\s\S]*You’re the client today\./);
  assert.equal(await now().locator('.bp-foot [data-bp=practice]').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + DO[4]}).waitFor(); await look('challenge-40-done');
  await tap('Finish'); await title(END, 'finish-40');
  assert.match(await now().innerText(), /Lesson 40 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Practice a checkout experience\s+Practice checkout · Lesson 40\s+Done Dec 3\./); await look('business-after-40');
  const done40 = await program();
  assert.deepEqual(done40.done, DONE.concat(['pay'])); assert.deepEqual(done40.chal.pay, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual(Object.keys(done40.picks).sort(), Object.keys(PICKS).sort(), 'the lesson saved no tap of the program’s own'); assert.equal(done40.words, undefined, 'nothing typed, nothing kept');
  assert.equal((await facts()).saved, f1.saved, 'the challenge changes nothing in her plan');
  // Today offers Lesson 41 (walk AB), and My Path shows Lesson 40 done.
  await dock('Today'); await stage.getByText('Put your one page together').waitFor();
  await toPath(); await look('path-phase-6-40');
  assert.match(await pathRows(stage), /40 · POS systems and accepting payments\s+Challenge: practice a checkout experience\s+Done/);

  // Every other tool her plan offers, then a tool of her own: the fees card reads her plan as it stands now.
  const listed = [f0.tool.other];
  for (const id of f0.opts.slice(1).concat('other')) {
    await choose(id); await page.reload(); await stage.waitFor();
    const fx = await facts(); assert.equal(fx.chosen, id);
    await toFirst(id); assert.deepEqual(await rowIds(), fx.step.after.filter(k => fx.titles[k]));
    await next(); await title(COST, 'paycost-' + id);
    if (id === 'other') { assert.equal(fx.tool, null, 'the library has no record of a tool of her own'); assert.equal(await card(), plain(N.own)); }
    else { assert.ok(fx.tool.other && fx.tool.name !== f0.tool.name); assert.equal(await card(), cardOf(fx.tool)); listed.push(fx.tool.other); }
    await next(); await title(ROAD, 'payroad-' + id); assert.deepEqual(await rowIds(), [N.step, N.test]); assert.equal((await rows())[0], standing(fx));
    await leave();
  }

  // A founder who skipped ahead and is still deciding: nothing is picked for her, and each screen says where her tool comes from.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor();
  const g0 = await facts(); assert.deepEqual([g0.status, g0.chosen, g0.tool], ['open', '', null]); assert.ok(!g0.titles[N.step] && !g0.titles[N.test]);
  await toFirst('ahead');
  assert.equal(await lead(), plain(N.lead[1])); assert.deepEqual(await rowIds(), g0.step.after.filter(k => g0.titles[k]));
  const b = await flat(); assert.ok(b.includes(plain(N.tool)) && !b.includes(plain(N.bank)), 'what she never did is not said');
  await next(); await title(COST, 'paycost-ahead'); assert.equal(await card(), plain(N.pick)); assert.deepEqual(await texts('.bp-ln.is-todo p'), g0.step.asks.map(plain));
  await next(); await title(ROAD, 'payroad-ahead'); assert.equal(await lead(), plain(N.none[0])); assert.deepEqual(await rowIds(), []);
  await tap('Now try it'); await title(TRY, 'challenge-40-ahead');
  await tap('I’ll do it later'); await title(END, 'finish-40-later');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const later = await program(); assert.deepEqual(later.chal.pay, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  assert.equal((await facts()).saved, g0.saved, 'nothing in her plan is decided for her');
  await leave();

  // A founder whose plan says she already has a booking tool: nothing sends her to pick one, and her road says how its steps get there.
  await page.evaluate(key => { const p = JSON.parse(localStorage.getItem(key)); p.answers.digital = ['booking']; localStorage.setItem(key, JSON.stringify(p)); }, PLAN);
  await page.reload(); await stage.waitFor();
  const h0 = await facts(); assert.equal(h0.status, 'settled'); assert.equal(h0.tool, null);
  await toFirst('has'); assert.equal(await lead(), plain(N.lead[1])); assert.ok(!(await flat()).includes(plain(N.tool)));
  await next(); await title(COST, 'paycost-has'); assert.equal(await card(), plain(N.own));
  await next(); await title(ROAD, 'payroad-has'); assert.equal(await lead(), plain(N.none[1])); assert.deepEqual(await rowIds(), []);
  assert.equal((await facts()).saved, h0.saved, 'nothing in her plan is decided for her');
  await leave();

  // Much later the library's check is old, and the card says so.
  await page.clock.setFixedTime(new Date('2027-01-20T17:00:00Z')); await choose(f0.opts[0]); await page.reload(); await stage.waitFor();
  const old = await facts(); assert.equal(old.tool.stale, true);
  await toFirst('old'); await next(); await title(COST, 'paycost-old');
  assert.equal(await card(), cardOf(old.tool)); assert.ok((await card()).includes('It needs checking again.'));
  await leave();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  // Every amount and every rate she read is her plan's own: what the library lists for a tool her plan counts.
  const AMOUNT = /\$\s?\d+(?:[.,]\d+)*/g, RATE = /\d+(?:\.\d+)?\s?%/g, all = listed.join(' | '), mayShow = new Set((all.match(AMOUNT) || []).concat(all.match(RATE) || []));
  (words.match(AMOUNT) || []).concat(words.match(RATE) || []).forEach(x => assert(mayShow.has(x), 'an amount or a rate that is not her plan’s: ' + x));
  assert((words.match(RATE) || []).length > 0, 'the walk read a tool whose record lists a rate');
  assert(!/guarantee|discount|cheapest/i.test(words), 'nothing is sold or promised');
  await page.close();
}

// Walk AB (Build 333): Lesson 41, her one page. Her plan's own page step and its asks, the plan's stack job, and the
// words and colors she already made, gathered in the profile card of Lesson 15. Her web address is saved by the plan's own sheet.
async function walkAB(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.SITE, DO = DATA.DOING.site, BOOK = DATA.BOOK, WEB = DATA.WEB;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 40. Her plan has her name and her look, and no web address yet.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const NAME = 'Glow & Co. Skin', ADDRESS = 'glowandcoskin.com';
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  const choose = id => page.evaluate(([dec, id, day]) => { const h = window.MMCompanionHost; h.change(plan => h.G.choose(plan, h.knowledge, dec, id, day), true); }, [BOOK.id, id, D]);
  // What her plan says: the walk reads it, as the screen does. "saved" is her whole plan without her program.
  const facts = () => page.evaluate(([key, dec, jobId, stepId, lookId, pickId, askId]) => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, raw = JSON.parse(localStorage.getItem(key)).guide; let d = null, web = '';
    (g.areas || []).forEach(a => (a.decisions || []).forEach(x => { if (x.id === dec) d = x; }));
    try { const q = h.G.milestoneAnswers(g, pickId).questions.find(x => x.id === askId); web = (q && q.answer) || ''; } catch (e) { web = ''; }
    const st = h.knowledge.steps.find(s => s.id === stepId), j = g.stack.find(s => s.id === jobId), kept = JSON.parse(JSON.stringify(raw)); if (kept.ext) delete kept.ext.program;
    return {status: d.status, opts: d.options.map(o => o.id), name: g.practiceName || '', first: h.firstName(), web,
      step: {title: st.title, why: st.why, how: st.how, asks: st.assist.asks},
      job: j ? {label: j.label, status: j.status, by: (j.by || []).map(b => b.name).join(' and ')} : null,
      titles: Object.fromEntries(Object.keys(t).map(k => [k, t[k].title])), states: Object.fromEntries(Object.keys(t).map(k => [k, t[k].state])), saved: JSON.stringify(kept)}; }, [PLAN, BOOK.id, N.job, N.step, N.look, WEB.pick, WEB.ask]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, [data-bp=plan-step], [data-bp=lean], input, textarea, form, a[href]').count();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rowIds = () => now().locator('[data-bp=plan-step]').evaluateAll(l => l.map(e => e.dataset.id)), rows = () => texts('[data-bp=plan-step]');
  const copies = () => now().locator('[data-bp=copy-idea]').evaluateAll(l => l.map(e => e.dataset.val));
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'site'); await stage.locator('[data-bp=lesson][data-id=site]').waitFor(); };
  const HOOK = /^You don’t need a website yet\. You need one page\.$/, WHY = /^What your page is for\.$/, SAY = /^Your page, in your words\.$/, ROAD = /^Your page, on your road\.$/, TRY = /^Create a simple landing page$/, END = /^You know what your page says\.$/;
  const toWhy = async name => { await toPath(); await reach(stage, 'site').then(() => stage.locator('[data-bp=lesson][data-id=site]').click()); await title(HOOK, 'hook-41-' + name); await tap('Let’s go'); await title(WHY, 'sitewhy-' + name); };
  const leave = async () => { await page.locator('.bp-flow .c-x').click(); await closed(); };
  // The job row as her plan has it, in the app's own words, and every open circle on the first screen.
  const jobSays = j => j.by ? BOOK.covered.replace('{name}', j.by) : j.status === 'today' ? BOOK.today : BOOK.open, has = j => !!j.by || j.status === 'today';
  const circles = f => (has(f.job) ? [] : [f.job.label + ' ' + jobSays(f.job)]).concat(f.step.asks, N.find).map(plain);
  const jobRow = async () => plain(await now().locator('.bp-card').first().locator('.bp-ln').innerText());
  const roadOf = f => [WEB.pick, WEB.buy, N.step, N.look].filter(id => f.titles[id]);
  const rowOf = (f, id) => plain(f.titles[id] + ' ' + (f.states[id] === 'done' ? '✓ Done' : 'Open ›'));
  const preview = async () => plain(await now().locator('#bp-site').innerText());

  await seed(DONE, PICKS, NAME, 'cpa');
  await page.reload(); await stage.waitFor();
  const f = await facts(); assert.equal(f.status, 'open'); assert.equal(f.web, ''); assert.equal(f.name, NAME);
  // A tool whose record covers the booking page job, picked the way Lesson 39 picks it.
  let f0 = f;
  for (const id of f.opts) { await choose(id); await page.reload(); await stage.waitFor(); f0 = await facts(); if (f0.job.by) break; }
  assert.ok(f0.job && f0.job.by, 'one of her plan’s tools covers the booking page job'); assert.equal(f0.states[N.step], 'open');
  assert.match(await stage.innerText(), /Module 11 of 12 · Get ready for clients[\s\S]*Lesson 41 of 47[\s\S]*Put your one page together[\s\S]*Your challenge: create a simple landing page/);
  await look('today-41');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-41');
  assert.match(await now().innerText(), /Lesson 41 · Websites and local search visibility[\s\S]*You leave with: what your page needs, and your own words for it[\s\S]*Then your challenge: create a simple landing page/);

  // What her page is for: the plan's own step, the plan's stack job, the plan's asks, then three habits of ours. Reading only.
  await tap('Let’s go'); await title(WHY, 'sitewhy');
  assert.equal(await lead(), plain(f0.step.why));
  assert.deepEqual(await texts('.bp-card .bp-k'), [f0.step.title, N.checks, N.near].map(plain));
  assert.ok((await flat()).includes(plain(f0.step.how)));
  assert.equal(await jobRow(), plain('✓ ' + f0.job.label + ' ' + BOOK.covered.replace('{name}', f0.job.by)));
  assert.deepEqual(await texts('.bp-ln.is-todo p'), circles(f0)); assert.equal(await asked(), 0, 'nothing to tap: she reads');

  // Her page in her words: Lesson 15's profile card with what she already made. A missing part is a label, never a made-up detail.
  await next(); await title(SAY, 'sitesay');
  assert.equal(await lead(), plain(N.words[0])); assert.deepEqual(await texts('.bp-card h3'), Object.values(N.parts).map(plain));
  const mine = await copies(); assert.equal(mine.length, 2); assert.equal(mine[0], NAME); assert.match(mine[1], /^I’m building a place where .+ feel .+\.$/);
  const p0 = await preview(); [NAME, N.noweb, mine[1], N.link].forEach(x => assert.ok(p0.includes(plain(x)), x)); assert.ok(!p0.includes(ADDRESS), 'no address is made up for her');
  assert.equal(plain(await now().locator('#bp-site .bp-prof-bio').innerText()), plain(mine[1]));
  assert.ok(plain(await now().locator('#bp-bio-out').innerText()).includes(plain(DATA.BIO.open.replace('{name}', NAME))), 'her bio is Lesson 16’s');
  assert.equal(await now().locator('#bp-site .bp-design.is-mark').count(), 1); assert.equal(await now().locator('.bp-sw i').count(), 4, 'her four colors, from her plan');
  const s0 = await flat(); assert.ok(s0.includes(plain(N.none.web)) && !s0.includes(plain(N.none.line)) && !s0.includes(plain(N.none.colors)) && !N.none.name.some(x => s0.includes(plain(x))));
  assert.deepEqual(await rowIds(), [WEB.pick]); assert.equal(await now().locator('input, textarea, form, a[href], .bp-opt').count(), 0);
  assert.equal((await facts()).saved, f0.saved, 'looking changes nothing in her plan');
  // Her web address is picked in the app's own web address sheet, opened from the lesson. The sheet saves it, and the page shows it.
  await now().locator('[data-bp=plan-step][data-id="' + WEB.pick + '"]').click(); await sheet.locator('input[name=address]').waitFor(); await look('sitesay-web-sheet');
  assert.equal((await facts()).saved, f0.saved, 'opening the sheet saves nothing');
  await sheet.locator('input[name=address]').fill(ADDRESS); await sheet.locator('[data-domain=check]').click(); await sheet.locator('[data-domain=choose]').click();
  await sheet.locator('h3').filter({hasText: 'Do you control this domain?'}).waitFor(); await sheet.locator('[data-domain=later]').click(); await noSheet();
  await now().locator('#bp-site').filter({hasText: ADDRESS}).waitFor(); await title(SAY, 'sitesay-with-web');
  const f1 = await facts(); assert.equal(f1.web, ADDRESS); assert.equal(f1.states[WEB.pick], 'done');
  assert.deepEqual(await copies(), [NAME, mine[1], ADDRESS]); assert.deepEqual(await rowIds(), []);
  const s1 = await flat(); assert.ok(!s1.includes(plain(N.none.web)) && !s1.includes(plain(N.noweb + ' ' + mine[1])) && s1.includes(plain(N.from)));

  // Her road: her web address steps, the page step and her look on it. Each opens the plan's own sheet.
  await next(); await title(ROAD, 'siteroad');
  assert.equal(await lead(), plain(N.road)); assert.deepEqual(await rowIds(), roadOf(f1)); assert.ok(roadOf(f1).includes(N.step) && roadOf(f1).includes(WEB.pick));
  assert.deepEqual(await rows(), roadOf(f1).map(id => rowOf(f1, id))); assert.ok((await rows())[0].includes('✓ Done'));
  const r = await flat(); N.later.forEach(([n, kind]) => assert.ok(r.includes(plain(DATA.moduleAt(n)[kind === 'c' ? 1 : 0])), 'her path comes back in Module ' + n));
  assert.equal(await now().locator('input, textarea, form, a[href], .bp-opt').count(), 0);
  await now().locator('[data-bp=plan-step][data-id="' + N.step + '"]').click(); await sheet.waitFor(); await look('siteroad-sheet');
  assert.ok(plain(await sheet.innerText()).includes(plain(f1.titles[N.step])));
  await sheet.locator('button').filter({hasText: /^×$/}).first().click(); await noSheet(); await title(ROAD, 'siteroad-back');
  assert.equal((await facts()).saved, f1.saved, 'looking changes nothing in her plan');

  // The challenge is something she does: two steps of her own, no camera, and it can stay private.
  await tap('Now try it'); await title(TRY, 'challenge-41');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'no camera and no voice: it is something she does');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [DO[1], DO[2], 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), DO[3]);
  assert.match(await now().innerText(), /Confidence challenge 41 of 47[\s\S]*A plain page that works is enough for today\./);
  assert.equal(await now().locator('.bp-foot [data-bp=practice]').count(), 0);
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + DO[4]}).waitFor(); await look('challenge-41-done');
  await tap('Finish'); await title(END, 'finish-41');
  assert.match(await now().innerText(), /Lesson 41 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Create a simple landing page\s+Simple landing page · Lesson 41\s+Done Dec 3\./); await look('business-after-41');
  const done41 = await program();
  assert.deepEqual(done41.done, DONE.concat(['site'])); assert.deepEqual(done41.chal.site, {state: 'done', mode: 'photo', on: D});
  assert.deepEqual(Object.keys(done41.picks).sort(), Object.keys(PICKS).sort(), 'the lesson saved no tap of the program’s own'); assert.equal(done41.words, undefined, 'nothing typed, nothing kept');
  assert.equal((await facts()).saved, f1.saved, 'the challenge changes nothing in her plan');
  // Today offers Lesson 42 (walk AC), and My Path shows Lesson 41 done.
  await dock('Today'); await stage.getByText('Answer your first inquiry').waitFor();
  await toPath(); await look('path-phase-6-41');
  assert.match(await pathRows(stage), /41 · Websites and local search visibility\s+Challenge: create a simple landing page\s+Done/);

  // A founder who skipped ahead: no name, no one line, no look, no web address, no tool. Each part says which module makes it.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor();
  const g0 = await facts(); assert.deepEqual([g0.status, g0.name, g0.web, g0.job.by, g0.job.status], ['open', '', '', '', 'open']);
  await toWhy('ahead');
  assert.equal(await jobRow(), plain(g0.job.label + ' ' + BOOK.open)); assert.deepEqual(await texts('.bp-ln.is-todo p'), circles(g0));
  await next(); await title(SAY, 'sitesay-ahead');
  assert.equal(await lead(), plain(N.words[1])); assert.deepEqual(await copies(), [g0.first]);
  const p9 = await preview(); [g0.first, N.noweb, N.link].forEach(x => assert.ok(p9.includes(plain(x)), x));
  const s9 = await flat(); [N.none.name[0], N.none.line, N.none.web, N.none.colors].forEach(x => assert.ok(s9.includes(plain(x)), x));
  assert.equal(await now().locator('.bp-sw i').count(), 0, 'no color is made up for her'); assert.ok(!/\.com\b|@/.test(s9), 'no address and no handle is made up for her');
  await next(); await title(ROAD, 'siteroad-ahead'); assert.deepEqual(await rowIds(), roadOf(g0)); assert.deepEqual(await rows(), roadOf(g0).map(id => rowOf(g0, id)));
  await tap('Now try it'); await title(TRY, 'challenge-41-ahead');
  await tap('I’ll do it later'); await title(END, 'finish-41-later');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const later = await program(); assert.deepEqual(later.chal.site, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  assert.equal((await facts()).saved, g0.saved, 'nothing in her plan is decided for her');
  await leave();

  // A founder whose answers say she already has a booking tool and a website: the job reads as hers today, and the page step is done.
  await page.evaluate(key => { const p = JSON.parse(localStorage.getItem(key)); p.answers.digital = ['booking', 'website']; localStorage.setItem(key, JSON.stringify(p)); }, PLAN);
  await page.reload(); await stage.waitFor();
  const h0 = await facts(); assert.equal(h0.job.status, 'today'); assert.equal(h0.states[N.step], 'done');
  await toWhy('has'); assert.equal(await jobRow(), plain('✓ ' + h0.job.label + ' ' + BOOK.today)); assert.deepEqual(await texts('.bp-ln.is-todo p'), circles(h0));
  await next(); await title(SAY, 'sitesay-has'); await next(); await title(ROAD, 'siteroad-has');
  assert.deepEqual(await rows(), roadOf(h0).map(id => rowOf(h0, id))); assert.ok((await rows()).includes(plain(h0.titles[N.step] + ' ✓ Done')));
  assert.equal((await facts()).saved, h0.saved, 'nothing in her plan is decided for her');
  await leave();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|\d\s?%/.test(words), 'no amount and no rate anywhere in this lesson');
  assert(!/guarantee|discount|cheapest|first page|rank higher/i.test(words), 'nothing is sold or promised');
  await page.close();
}

// Walk AC (Build 334): Lesson 42, her first inquiry. Her plan's own policy question with the guide's options, the plan's forms
// step, a reply made from her plan's name and her own name, and a challenge she says out loud. Her policy is saved by the plan's own sheet.
async function walkAC(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.REPLY, BOOK = DATA.BOOK, MAIL = DATA.MAIL;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 41. Her plan has her name, her booking tool and where her email lives. Her menu is not started.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const NAME = 'Glow & Co. Skin';
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  const choose = (dec, id) => page.evaluate(([dec, id, day]) => { const h = window.MMCompanionHost; h.change(plan => h.G.choose(plan, h.knowledge, dec, id, day), true); }, [dec, id, D]);
  // Her menu gets its first services the way the app's Services tab saves them (the fixture's vision).
  const startMenu = () => page.evaluate(day => { const h = window.MMCompanionHost, K = h.knowledge, G = h.G;
    h.change(p => { p = G.setIntent(p, K, 'skin', 'open', day); p = G.setApproaches(p, K, 'skin', ['hands-on'], day);
      ['prod:face-reality-ultra-gentle-cleanser', 'prod:face-reality-hydracalm-mask', 'prod:christina-line-repair-glow-oxygen-peel'].forEach(id => { p = G.collect(p, K, id, {state: 'planned'}, day); });
      return G.saveVision(p, K, day, 'know'); }, true); }, D);
  // What her plan says: the walk reads it, as the screen does. "saved" is her whole plan without her program.
  const facts = () => page.evaluate(([key, rule, mail, ids]) => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, K = h.knowledge, raw = JSON.parse(localStorage.getItem(key)).guide;
    const dec = id => { let d = null; (g.areas || []).forEach(a => (a.decisions || []).forEach(x => { if (x.id === id) d = x; })); return d; };
    const step = id => { const s = K.steps.find(x => x.id === id); return {title: s.title, why: s.why, how: s.how, asks: s.assist.asks}; };
    const r = dec(rule), m = dec(mail), def = K.decisions.find(d => d.id === rule), kept = JSON.parse(JSON.stringify(raw)); if (kept.ext) delete kept.ext.program;
    return {rule: r ? {status: r.status, option: r.chosen ? r.chosen.option : '', label: r.chosen ? r.chosen.label : ''} : null, mail: m && m.chosen ? {option: m.chosen.option, label: m.chosen.label} : null, mails: m ? m.options.map(o => o.id) : [],
      def: {title: def.title, why: def.why, opts: def.options.map(o => [o.id, o.label, o.bestIf || '']), other: def.otherLabel},
      forms: step(ids[0]), privacy: step(ids[1]), sign: step(ids[2]), name: g.practiceName || '', first: h.firstName(),
      titles: Object.fromEntries(Object.keys(t).map(k => [k, t[k].title])), states: Object.fromEntries(Object.keys(t).map(k => [k, t[k].state])),
      money: [g.money.known, g.money.monthly.total], saved: JSON.stringify(kept)}; }, [PLAN, N.rule, MAIL.id, [N.forms, N.privacy, N.sign]]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, [data-bp=plan-step], [data-bp=lean], input, textarea, form, a[href]').count();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rowIds = () => now().locator('[data-bp=plan-step]').evaluateAll(l => l.map(e => e.dataset.id)), rows = () => texts('[data-bp=plan-step]');
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'reply'); await stage.locator('[data-bp=lesson][data-id=reply]').waitFor(); };
  const HOOK = /^One day soon, someone will ask how to book\.$/, RULE = /^How will you handle late cancellations\?$/, FORM = /^Forms come before the visit\.$/, SAY = /^Your first reply, in your words\.$/, ROAD = /^Policies and forms, on your road\.$/, TRY = /^Practice answering an inquiry$/, END = /^You know what you’ll say\.$/;
  const toRule = async name => { await toPath(); await reach(stage, 'reply').then(() => stage.locator('[data-bp=lesson][data-id=reply]').click()); await title(HOOK, 'hook-42-' + name); await tap('Let’s go'); await title(RULE, 'replyrule-' + name); };
  const toRoad = async name => { await next(); await title(FORM, 'replyform-' + name); await next(); await title(SAY, 'replysay-' + name); await next(); await title(ROAD, 'replyroad-' + name); };
  const leave = async () => { await page.locator('.bp-flow .c-x').click(); await closed(); };
  // What the screens say, from her plan: the option cards, the open circles, her lines, her road.
  const cards = f => f.def.opts.map(o => plain(o[1] + ' ' + o[2])).concat([plain(f.def.other)]);
  const cardsWith = (f, id) => f.def.opts.map(o => plain(o[1] + ' ' + o[2] + (o[0] === id ? ' ' + N.mine : ''))).concat([plain(f.def.other + (id === 'other' ? ' ' + N.mine : ''))]);
  const circles = f => f.forms.asks.concat(f.titles[N.privacy] ? f.privacy.asks : []).map(plain);
  const linesOf = f => [f.name ? N.hi[0] + f.name + (/[.!?]$/.test(f.name) ? '' : '.') : N.hi[1]].concat(N.rows.map(r => r[1]));
  const textOf = f => linesOf(f).join('\n') + ([f.first, f.name].filter(Boolean).length ? '\n\n' + [f.first, f.name].filter(Boolean).join('\n') : '');
  const roadOf = f => [N.rule, N.forms, N.privacy, N.sign].filter(id => f.titles[id]);
  const rowOf = (f, id) => plain(f.titles[id] + ' ' + (f.states[id] === 'done' ? '✓ Done' : 'Open ›'));

  await seed(DONE, PICKS, NAME, 'cpa');
  await page.reload(); await stage.waitFor();
  const f = await facts(); assert.equal(f.rule, null, 'the policy question is not in her plan before she has picked services'); assert.equal(f.name, NAME); assert.equal(f.mail, null);
  // A booking tool whose steps do not list forms, and where her email lives, picked the way Lessons 39 and 13 pick them.
  await choose(BOOK.id, 'square'); await choose(MAIL.id, f.mails[0]);
  await page.reload(); await stage.waitFor();
  const f0 = await facts(); assert.ok(f0.mail && f0.mail.label); assert.equal(f0.titles[N.forms], undefined); assert.ok(f0.titles[N.sign]);
  assert.match(await stage.innerText(), /Module 11 of 12 · Get ready for clients[\s\S]*Lesson 42 of 47[\s\S]*Answer your first inquiry[\s\S]*Your challenge: practice answering an inquiry/);
  await look('today-42');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-42');
  assert.match(await now().innerText(), /Lesson 42 · Policies, forms and client communication[\s\S]*You leave with: the policy your plan asks for, what it says about forms, and a reply in your words[\s\S]*Then your challenge: practice answering an inquiry/);

  // The policy: the guide's own question, reason and options. Reading only. Her plan asks it once she has picked services.
  await tap('Let’s go'); await title(RULE, 'replyrule');
  assert.equal(plain(await now().locator('h1').innerText()), plain(f0.def.title)); assert.equal(await lead(), plain(f0.def.why));
  assert.deepEqual(await texts('.bp-kind'), cards(f0)); assert.equal(await now().locator('.bp-kind.is-on').count(), 0);
  assert.equal(plain(await now().locator('#bp-rule').innerText()), plain(N.state[1])); assert.equal(await asked(), 0, 'nothing to tap: she reads');

  // Forms: the plan's own step with its asks, and the privacy step when her plan gives it to her. Reading only.
  await next(); await title(FORM, 'replyform');
  assert.equal(await lead(), plain(f0.forms.why)); assert.ok((await flat()).includes(plain(f0.forms.how)));
  assert.deepEqual(await texts('.bp-card .bp-k'), [f0.forms.title].concat(f0.titles[N.privacy] ? [f0.privacy.title] : []).map(plain));
  assert.deepEqual(await texts('.bp-ln.is-todo p'), circles(f0)); assert.equal(await asked(), 0, 'nothing to tap: she reads');

  // Her reply: the inquiry, where it lands (her plan's email decision), her lines, and the same reply to send in writing.
  await next(); await title(SAY, 'replysay');
  assert.equal(plain(await now().locator('.bp-say').innerText()), plain(N.ask)); assert.ok((await flat()).includes(plain(N.inbox[0].replace('{label}', f0.mail.label))));
  assert.deepEqual(await texts('.bp-vo small'), [N.first].concat(N.rows.map(r => r[0])).map(plain)); assert.deepEqual(await texts('.bp-vo p'), linesOf(f0).map(plain));
  assert.ok(linesOf(f0)[0].includes(NAME));
  assert.equal(await now().locator('[data-bp=copy-idea]').getAttribute('data-val'), textOf(f0));
  assert.equal(plain(await now().locator('#bp-reply').innerText()), plain(textOf(f0))); assert.ok(textOf(f0).endsWith('\n\n' + f0.first + '\n' + NAME));
  assert.equal(await now().locator('input, textarea, form, a[href], .bp-opt, [data-bp=plan-step]').count(), 0);
  assert.equal((await facts()).saved, f0.saved, 'looking changes nothing in her plan');

  // Her road: what her plan holds of the four. Each opens the plan's own sheet.
  await next(); await title(ROAD, 'replyroad');
  assert.equal(await lead(), plain(N.road[0])); assert.deepEqual(await rowIds(), roadOf(f0)); assert.ok(!roadOf(f0).includes(N.rule) && !roadOf(f0).includes(N.forms) && roadOf(f0).includes(N.sign));
  assert.deepEqual(await rows(), roadOf(f0).map(id => rowOf(f0, id)));
  const r = await flat(); N.later.forEach(([n, kind]) => assert.ok(r.includes(plain(DATA.moduleAt(n)[kind === 'c' ? 1 : 0])), 'her path comes back in Module ' + n));
  assert.equal(await now().locator('input, textarea, form, a[href], .bp-opt').count(), 0);
  await now().locator('[data-bp=plan-step][data-id="' + N.sign + '"]').click(); await sheet.waitFor(); await look('replyroad-sheet');
  assert.ok(plain(await sheet.innerText()).includes(plain(f0.titles[N.sign])));
  await sheet.locator('button').filter({hasText: /^×$/}).first().click(); await noSheet(); await title(ROAD, 'replyroad-back');
  assert.equal((await facts()).saved, f0.saved, 'looking changes nothing in her plan');

  // The challenge is hers to say: her lines to practice, her own camera or her own voice. The app records nothing.
  await tap('Now say it'); await title(TRY, 'challenge-42');
  assert.equal(await now().locator('#bp-modes').count(), 1); assert.equal(await now().locator('#bp-modes [aria-pressed=true]').innerText(), 'On camera');
  assert.equal(await now().locator('.bp-ticks i').count(), linesOf(f0).length); assert.equal(plain(await now().locator('#bp-cp').innerText()), plain(linesOf(f0)[0]));
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), ['Practice your lines here, once.', 'Record it with your phone’s own camera. Keep it.', 'Come back and tap I did it.']);
  assert.equal((await now().locator('#bp-priv').innerText()).trim(), 'Private. It stays on your phone. This app doesn’t record or keep it.');
  assert.match(await now().innerText(), /Confidence challenge 42 of 47[\s\S]*Say your reply out loud, the way you’d say it on the phone\./);
  await now().locator('#bp-modes button').filter({hasText: 'Voice only'}).click(); await now().locator('#bp-tool').filter({hasText: 'voice recorder'}).waitFor();
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. Keep the file.'}).waitFor(); await look('challenge-42-done');
  await tap('Finish'); await title(END, 'finish-42');
  assert.match(await now().innerText(), /Lesson 42 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Practice answering an inquiry\s+Voice · Lesson 42\s+Done Dec 3\./); await look('business-after-42');
  const done42 = await program();
  assert.deepEqual(done42.done, DONE.concat(['reply'])); assert.deepEqual(done42.chal.reply, {state: 'done', mode: 'voice', on: D});
  assert.deepEqual(Object.keys(done42.picks).sort(), Object.keys(PICKS).sort(), 'the lesson saved no tap of the program’s own'); assert.equal(done42.words, undefined, 'nothing typed, nothing kept');
  assert.equal((await facts()).saved, f0.saved, 'the lesson and its challenge change nothing in her plan');
  // Today offers Lesson 43 (walk AD), and My Path shows Lesson 42 done.
  await dock('Today'); await stage.getByText('Say hello to one local business').waitFor();
  await toPath(); await look('path-phase-6-42');
  assert.match(await pathRows(stage), /42 · Policies, forms and client communication\s+Challenge: practice answering an inquiry\s+Done/);

  // She picks her first services in the app. Now the policy question is in her plan, and the lesson says it waits there.
  await startMenu(); await page.reload(); await stage.waitFor();
  const m0 = await facts(); assert.deepEqual(m0.rule, {status: 'open', option: '', label: ''}); assert.equal(m0.states[N.rule], 'open');
  await toRule('menu');
  assert.deepEqual(await texts('.bp-kind'), cards(m0)); assert.equal(plain(await now().locator('#bp-rule').innerText()), plain(N.state[0])); assert.equal(await asked(), 0);
  await toRoad('menu');
  assert.deepEqual(await rowIds(), roadOf(m0)); assert.equal(roadOf(m0)[0], N.rule); assert.equal((await rows())[0], plain(m0.def.title + ' Open ›'));
  // The plan's own sheet asks it and saves her pick. The lesson shows it when the sheet closes.
  await now().locator('[data-bp=plan-step][data-id="' + N.rule + '"]').click(); await sheet.locator('[data-ts=pick]').first().waitFor(); await look('replyroad-policy-sheet');
  assert.ok(plain(await sheet.innerText()).includes(plain(m0.def.title))); assert.equal((await facts()).saved, m0.saved, 'opening the sheet saves nothing');
  const pickId = m0.def.opts[0][0];
  await sheet.locator('[data-ts=pick][data-value="' + pickId + '"]').click(); await sheet.locator('button').filter({hasText: /^Done$/}).first().waitFor(); await look('replyroad-policy-picked');
  await sheet.locator('button').filter({hasText: /^Done$/}).first().click(); await noSheet();
  await now().locator('[data-bp=plan-step][data-id="' + N.rule + '"]').filter({hasText: '✓ Done'}).waitFor(); await title(ROAD, 'replyroad-policy-done');
  const m1 = await facts(); assert.equal(m1.rule.option, pickId); assert.equal(m1.states[N.rule], 'done'); assert.deepEqual(m1.money, m0.money, 'a policy costs nothing in Money');
  assert.deepEqual(await rows(), roadOf(m1).map(id => rowOf(m1, id)));
  await leave();
  await toRule('picked');
  assert.deepEqual(await texts('.bp-kind'), cardsWith(m1, pickId)); assert.equal(await now().locator('.bp-kind.is-on').count(), 1); assert.equal(await now().locator('#bp-rule').count(), 0);
  await leave();

  // The tool whose steps list forms: the forms step is on her road, as a row that opens the plan's own sheet.
  const withForms = await page.evaluate(([dec, forms]) => (window.MMCompanionHost.knowledge.decisions.find(d => d.id === dec).options.find(o => (o.steps || []).includes(forms)) || {}).id || '', [BOOK.id, N.forms]);
  assert.ok(withForms, 'one of her plan’s tools lists the forms step');
  await choose(BOOK.id, withForms); await page.reload(); await stage.waitFor();
  const a0 = await facts(); assert.ok(a0.titles[N.forms]);
  await toRule('forms'); await toRoad('forms');
  assert.deepEqual(await rowIds(), roadOf(a0)); assert.ok((await rows()).includes(plain(a0.forms.title + ' Open ›')));
  await leave();

  // A founder who skipped ahead: no name, no tool, no email picked, no services. The lesson still reads true.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '');
  await page.reload(); await stage.waitFor();
  const g0 = await facts(); assert.deepEqual([g0.rule, g0.mail, g0.name], [null, null, '']);
  await toRule('ahead');
  assert.equal(plain(await now().locator('#bp-rule').innerText()), plain(N.state[1]));
  await next(); await title(FORM, 'replyform-ahead');
  assert.deepEqual(await texts('.bp-card .bp-k'), [plain(g0.forms.title)]); assert.deepEqual(await texts('.bp-ln.is-todo p'), g0.forms.asks.map(plain));
  await next(); await title(SAY, 'replysay-ahead');
  assert.ok((await flat()).includes(plain(N.inbox[1]))); assert.deepEqual(await texts('.bp-vo p'), linesOf(g0).map(plain)); assert.equal(linesOf(g0)[0], N.hi[1]);
  assert.equal(await now().locator('[data-bp=copy-idea]').getAttribute('data-val'), textOf(g0)); assert.ok(!/\.com\b|@/.test(await flat()), 'no address and no handle is made up for her');
  await next(); await title(ROAD, 'replyroad-ahead'); assert.deepEqual(await rowIds(), roadOf(g0)); assert.deepEqual(await rows(), roadOf(g0).map(id => rowOf(g0, id)));
  // She said she would rather not be on camera, so her challenge starts on her voice.
  await tap('Now say it'); await title(TRY, 'challenge-42-ahead');
  assert.equal(await now().locator('#bp-modes [aria-pressed=true]').innerText(), 'Voice only');
  await tap('I’ll do it later'); await title(END, 'finish-42-later');
  assert.match(await now().innerText(), /Your challenge waits for you\. No rush\./);
  const later = await program(); assert.deepEqual(later.chal.reply, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  assert.equal((await facts()).saved, g0.saved, 'nothing in her plan is decided for her');
  await leave();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|\d\s?%/.test(words), 'no amount and no rate anywhere in this lesson');
  assert(!/guarantee|discount|cheapest/i.test(words), 'nothing is sold or promised');
  await page.close();
}

// Walk AD (Build 335): Lesson 43, her hello to a local business. The lesson is the program's own: her plan has no step for it.
// Her hello is made from answers she already gave, her plan's name and her own name. Nothing is picked, saved or sent.
async function walkAD(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.LOCAL, BOOK = DATA.BOOK, MAIL = DATA.MAIL, WEB = DATA.WEB, DO = DATA.DOING.local;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 42. Her client is a busy mom who spends time on Instagram. Her plan has her name, and no web address.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site', 'reply'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const NAME = 'Glow & Co. Skin', ADDRESS = 'glowandcoskin.com';
  const seed = (done, picks, name, who) => page.evaluate(([day, done, picks, name, who]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks}); }, true); }, [D, done, picks, name, who]);
  const choose = (dec, id) => page.evaluate(([dec, id, day]) => { const h = window.MMCompanionHost; h.change(plan => h.G.choose(plan, h.knowledge, dec, id, day), true); }, [dec, id, D]);
  // What her plan says: the walk reads it, as the screen does. "saved" is her whole plan without her program.
  const facts = () => page.evaluate(([key, tell, pick, ask]) => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, K = h.knowledge, raw = JSON.parse(localStorage.getItem(key)).guide;
    const s = K.steps.find(x => x.id === tell), kept = JSON.parse(JSON.stringify(raw)); if (kept.ext) delete kept.ext.program;
    let web = ''; try { const a = h.G.milestoneAnswers(g, pick).questions.find(q => q.id === ask); web = t[pick] && t[pick].state === 'done' && a && a.answer ? String(a.answer) : ''; } catch (e) { web = ''; }
    return {tell: {title: s.title, why: s.why, on: !!t[tell], state: t[tell] ? t[tell].state : ''}, name: g.practiceName || '', first: h.firstName(), web, mails: (() => { let m = null; (g.areas || []).forEach(a => (a.decisions || []).forEach(x => { if (x.id === 'dec:email') m = x; })); return m ? m.options.map(o => o.id) : []; })(),
      money: [g.money.known, g.money.monthly.total], saved: JSON.stringify(kept)}; }, [PLAN, N.tell, WEB.pick, WEB.ask]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, .bp-idea, [data-bp=plan-step], [data-bp=lean], input, textarea, form, a[href]').count();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const toPath = async id => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, id); await stage.locator('[data-bp=lesson][data-id=' + id + ']').waitFor(); };
  const HOOK = /^Someone near you already sees your client every week\.$/, WHO = /^Who already sees your client\?$/, SAY = /^Your hello, in your words\.$/, WAY = /^Say it your way\.$/, TRY = /^Introduce yourself to a local business$/, END = /^You know how to say hello\.$/;
  const toWho = async name => { await toPath('local'); await reach(stage, 'local').then(() => stage.locator('[data-bp=lesson][data-id=local]').click()); await title(HOOK, 'hook-43-' + name); await tap('Let’s go'); await title(WHO, 'localwho-' + name); };
  const leave = async () => { await page.locator('.bp-flow .c-x').click(); await closed(); };
  // What the screens say, from her answers and her plan.
  const ONE = DATA.WHOM.find(r => r[0] === DATA.WHO[1])[1], LINE = 'I’m building a place where ' + DATA.WHO[1].toLowerCase() + ' feel ' + DATA.LEAVE[1][1] + '.';
  const places = N.places.map(p => plain(p[0] + ' ' + p[1]));
  const helloOf = async () => (await now().locator('.bp-vo p').first().innerText()).replace(/\s+/g, ' ').trim();
  const rowsOf = (hello, second) => [[N.labels[0], hello], [N.labels[1], second]].concat(N.rows);
  const textOf = (rows, f) => { const r = rows.map(x => x[1]), sign = [f.first, f.name].filter(Boolean); return N.hi + '\n\n' + r[0] + ' ' + r[1] + '\n\n' + r.slice(2, -1).join(' ') + '\n\n' + r[r.length - 1] + (sign.length ? '\n\n' + sign.join('\n') : ''); };

  await seed(DONE, PICKS, NAME, 'cpa');
  await page.reload(); await stage.waitFor();
  const f = await facts(); await choose(BOOK.id, 'square'); await choose(MAIL.id, f.mails[0]);
  await page.reload(); await stage.waitFor();
  const f0 = await facts(); assert.equal(f0.name, NAME); assert.equal(f0.web, '', 'her plan has no web address yet'); assert.ok(f0.tell.on && f0.tell.title && f0.tell.why, 'the step for the day she opens is on her road');
  assert.match(await stage.innerText(), /Module 12 of 12 · Prepare to launch[\s\S]*Lesson 43 of 47[\s\S]*Say hello to one local business[\s\S]*Your challenge: introduce yourself to a local business/);
  await look('today-43');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-43');
  assert.match(await now().innerText(), /Lesson 43 · Client acquisition and relationship building[\s\S]*You leave with: where to start, a hello in your words, and what to do after[\s\S]*Then your challenge: introduce yourself to a local business/);
  await tap('Let’s go'); await title(WHO, 'localwho');

  // Who already sees her client: the person she built in Lesson 08, the line for the place she tapped there, and places to read. Nothing to tap.
  assert.equal(await lead(), plain(N.who[0].replace('{one}', ONE) + ' ' + N.where[0]));
  assert.deepEqual(await texts('.bp-kind'), places); assert.deepEqual(await texts('.bp-ln.is-todo p'), N.tip.slice(1).map(plain));
  assert.equal(await asked(), 0, 'the places are reading: nothing to tap, type or follow');
  await next(); await title(SAY, 'localsay');

  // Her hello: who she is, her one line from Lesson 09, and three lines of the lesson. The written one is the same words, signed with her names.
  const hello = await helloOf(); assert.match(hello, new RegExp('^I’m ' + f0.first + '\\. .*I’m planning my own practice, ' + NAME.replace(/[.&]/g, '\\$&') + '\\.$'));
  const rows = rowsOf(hello, LINE);
  assert.deepEqual(await texts('.bp-vo'), rows.map(r => plain(r[0] + ' ' + r[1])));
  assert.equal(await now().locator('[data-bp=copy-idea]').count(), 1, 'one thing to copy: her hello');
  assert.equal(await now().locator('[data-bp=copy-idea]').getAttribute('data-val'), textOf(rows, f0));
  assert.equal(plain(await now().locator('#bp-hello').innerText()), plain(textOf(rows, f0)));
  const say0 = await flat(); assert.ok(say0.includes(plain(N.web[0] + ' ' + N.web[2])), 'no web address in her plan: the card says so'); assert.ok(!say0.includes(plain(N.fear[0])), 'she did not name asking for help');
  assert.ok(!/\.com\b|@/.test(say0), 'no address and no handle is made up for her');
  assert.equal(await now().locator('input, textarea, form, a[href], [data-bp=plan-step], .bp-opt').count(), 0, 'nothing to type, follow or pick');
  await now().locator('[data-bp=copy-idea]').click(); await page.getByText('Copied').first().waitFor();
  assert.equal((await facts()).saved, f0.saved, 'copying saves nothing');
  await next(); await title(WAY, 'localway');

  // Say it her way: two short lists of hers to do, then her plan's step for the day she opens, as reading.
  assert.deepEqual(await texts('.bp-ln.is-todo p'), N.walk[1].concat(N.after[1]).map(plain));
  const way0 = await flat(); assert.ok(way0.includes(plain(N.open[0] + ' ' + f0.tell.title + ' ' + f0.tell.why + ' ' + N.open[1])), 'the step is her plan’s own, word for word');
  assert.ok(way0.includes('Prelaunch marketing and waitlists'));
  assert.equal(await asked(), 0, 'reading only: her plan’s step cannot be marked from here');
  await tap('Now say hello'); await title(TRY, 'chal-43');

  // The challenge is hers to do: a message or a visit. No camera, no recorder, and the app sends nothing.
  assert.equal(await now().locator('#bp-modes').count(), 0);
  assert.deepEqual(await texts('.bp-how li'), [DO[1], DO[2], 'Come back and tap I did it.'].map(plain));
  assert.equal(plain(await now().locator('#bp-priv').innerText()), plain(DO[3]));
  assert.deepEqual(await texts('.bp-foot button'), ['I did it', "I'll do it later"]);
  await tap('I did it'); await now().getByText(DO[4]).waitFor(); await look('chal-43-done');
  await tap('Finish'); await title(END, 'finish-43');
  const done43 = await program(); assert.deepEqual(done43.done, DONE.concat(['local'])); assert.equal(done43.chal.local.state, 'done'); assert.equal(done43.chal.local.on, D);
  assert.deepEqual(Object.keys(done43.picks).sort(), Object.keys(PICKS).sort(), 'no tap of the lesson’s is saved');
  assert.equal((await facts()).saved, f0.saved, 'the lesson and its challenge change nothing in her plan');
  await tap('See My Business'); await stage.getByText('Hello · Lesson 43').waitFor(); await look('business-43');
  // Today offers Lesson 44 (walk AE), and My Path shows Lesson 43 done.
  await dock('Today'); await stage.getByText('Walk one visit, start to finish').waitFor();
  await toPath('local'); await look('path-phase-6-43');
  assert.match(await reach(stage, 'local').then(() => stage.locator('[data-bp=lesson][data-id=local]').innerText()), /43 · Client acquisition and relationship building[\s\S]*Challenge: introduce yourself to a local business[\s\S]*Done/);

  // Her client goes to a gym or a studio, and asking for help is what she puts off (Lesson 03). Her web address is picked in her plan's own sheet, from Lesson 41.
  await seed(DONE, Object.assign({}, PICKS, {where: 3, hard: 5}), NAME, 'cpa'); await page.reload(); await stage.waitFor();
  await toPath('site'); await reach(stage, 'site').then(() => stage.locator('[data-bp=lesson][data-id=site]').click()); await now().locator('h1').first().waitFor(); await tap('Let’s go'); await now().locator('h1').filter({hasText: /^What your page is for\.$/}).waitFor();
  await next(); await now().locator('h1').filter({hasText: /^Your page, in your words\.$/}).waitFor();
  await now().locator('[data-bp=plan-step][data-id="' + WEB.pick + '"]').click(); await sheet.locator('input[name=address]').waitFor();
  await sheet.locator('input[name=address]').fill(ADDRESS); await sheet.locator('[data-domain=check]').click(); await sheet.locator('[data-domain=choose]').click();
  await sheet.locator('h3').filter({hasText: 'Do you control this domain?'}).waitFor(); await sheet.locator('[data-domain=later]').click(); await noSheet();
  await now().getByText(ADDRESS).first().waitFor(); await leave();
  const g0 = await facts(); assert.equal(g0.web, ADDRESS);
  await dock('Today'); await toWho('gym');
  assert.equal(await lead(), plain(N.who[0].replace('{one}', ONE) + ' ' + N.where[3]));
  await next(); await title(SAY, 'localsay-gym');
  const say1 = await flat(); assert.ok(say1.includes(plain(N.web[0] + ' ' + ADDRESS + ' Copy ' + N.web[1])), 'her web address is the one in her plan'); assert.ok(say1.includes(plain(N.fear[0] + ' ' + N.fear[1])), 'the thing she named in Lesson 03');
  assert.deepEqual(await now().locator('[data-bp=copy-idea]').evaluateAll(l => l.map(b => b.dataset.val)), [textOf(rowsOf(await helloOf(), LINE), g0), ADDRESS]);
  assert.ok(!(await now().locator('#bp-hello').innerText()).includes(ADDRESS), 'her address is hers to add: the lesson does not say her page is up');
  assert.equal((await facts()).saved, g0.saved); await leave();

  // A founder who skipped ahead: no client, no line, no plan name. Nothing is made up for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', ''); await page.reload(); await stage.waitFor();
  const h0 = await facts(); assert.equal(h0.name, ''); assert.equal(h0.web, '');
  await toWho('ahead'); assert.equal(await lead(), plain(N.who[1]), 'no client is given to her, and no place');
  assert.deepEqual(await texts('.bp-kind'), places);
  await next(); await title(SAY, 'localsay-ahead');
  const hello2 = await helloOf(); assert.match(hello2, /I’m planning my own practice\.$/);
  const rows2 = rowsOf(hello2, N.help[1]);
  assert.deepEqual(await texts('.bp-vo'), rows2.map(r => plain(r[0] + ' ' + r[1])));
  assert.equal(await now().locator('[data-bp=copy-idea]').getAttribute('data-val'), textOf(rows2, h0)); assert.ok(!/\.com\b|@/.test(await flat()), 'no address and no handle is made up for her');
  await next(); await title(WAY, 'localway-ahead');
  assert.equal((await flat()).includes(plain(N.open[0])), h0.tell.on, 'her plan’s step shows when it is on her road');
  await tap('Now say hello'); await title(TRY, 'chal-43-ahead');
  await tap('I’ll do it later'); await title(END, 'finish-43-later');
  assert.match(await now().innerText(), /Your challenge waits for you\./);
  const later = await program(); assert.deepEqual(later.chal.local, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  assert.equal((await facts()).saved, h0.saved, 'nothing in her plan is decided for her');
  await leave();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|\d\s?%/.test(words), 'no amount and no rate anywhere in this lesson');
  assert(!/guarantee|discount|cheapest|referral|commission/i.test(words), 'nothing is sold, promised or traded');
  await page.close();
}

// Walk AE (Build 336): Lesson 44, one visit start to finish. Her plan's own rehearsal step, the challenges she already met,
// what she said brings people back, and a walk-through she does herself. Her plan's own sheets do the saving.
async function walkAE(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.VISIT, BOOK = DATA.BOOK, DO = DATA.DOING.visit;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 43, and did three of the four challenges one visit passes through. Her plan has her booking tool.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site', 'reply', 'local'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, best: 2, diff: 4, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 5, gap2: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const CHAL = {book: {state: 'done', mode: 'photo', on: D}, pay: {state: 'done', mode: 'photo', on: D}, reply: {state: 'done', mode: 'voice', on: D}}, DID = ['book', 'pay', 'reply'];
  const NAME = 'Glow & Co. Skin';
  const seed = (done, picks, name, who, chal) => page.evaluate(([day, done, picks, name, who, chal]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks, chal}); }, true); }, [D, done, picks, name, who, chal]);
  const choose = (dec, id) => page.evaluate(([dec, id, day]) => { const h = window.MMCompanionHost; h.change(plan => h.G.choose(plan, h.knowledge, dec, id, day), true); }, [dec, id, D]);
  // What her plan says: the walk reads it, as the screen does. "saved" is her whole plan without her program.
  const facts = () => page.evaluate(([key, test]) => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, K = h.knowledge, raw = JSON.parse(localStorage.getItem(key)).guide;
    const s = K.steps.find(x => x.id === test), kept = JSON.parse(JSON.stringify(raw)); if (kept.ext) delete kept.ext.program;
    return {test: {title: s.title, why: s.why, how: s.how, asks: s.assist.asks}, name: g.practiceName || '',
      titles: Object.fromEntries(Object.keys(t).map(k => [k, t[k].title])), states: Object.fromEntries(Object.keys(t).map(k => [k, t[k].state])),
      money: [g.money.known, g.money.monthly.total], saved: JSON.stringify(kept)}; }, [PLAN, N.test]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, .bp-idea, [data-bp=plan-step], [data-bp=lean], input, textarea, form, a[href]').count();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rowIds = () => now().locator('[data-bp=plan-step]').evaluateAll(l => l.map(e => e.dataset.id)), rows = () => texts('[data-bp=plan-step]');
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const shut = async () => { await sheet.locator('[data-act=close]').filter({hasText: 'Done'}).click(); await noSheet(); };
  const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, 'visit'); await stage.locator('[data-bp=lesson][data-id=visit]').waitFor(); };
  const HOOK = /^A client’s visit starts long before your door\.$/, MAP = /^One visit, start to finish\.$/, BACK = /^What brings them back\.$/, ROAD = /^Your rehearsal, on your road\.$/, TRY = /^Rehearse your customer journey$/, END = /^You know every stop of the visit\.$/;
  const toMap = async name => { await toPath(); await reach(stage, 'visit').then(() => stage.locator('[data-bp=lesson][data-id=visit]').click()); await title(HOOK, 'hook-44-' + name); await tap('Let’s go'); await title(MAP, 'visitmap-' + name); };
  const leave = async () => { await page.locator('.bp-flow .c-x').click(); await closed(); };
  // What the screens say, from her program and her plan.
  const stopsOf = did => N.stops.map(x => plain(x[0] + ' ' + DATA.moduleAt(DATA.LESSONS[x[1]].n)[1] + ' · Lesson ' + String(DATA.LESSONS[x[1]].n).padStart(2, '0') + ' · ' + N.did[did.includes(x[1]) ? 0 : 1]));
  const roadOf = f => [N.book, N.test, N.soft].filter(id => f.titles[id]);
  const rowOf = (f, id) => plain(f.titles[id] + ' ' + (f.states[id] === 'done' ? '✓ Done' : 'Open ›'));

  await seed(DONE, PICKS, NAME, 'cpa', CHAL); await choose(BOOK.id, 'square');
  await page.reload(); await stage.waitFor();
  const f0 = await facts(); assert.equal(f0.name, NAME); assert.deepEqual(roadOf(f0), [N.book, N.test, N.soft], 'with a booking tool, all three steps are on her road');
  assert.match(await stage.innerText(), /Module 11 of 12 · Get ready for clients[\s\S]*Lesson 44 of 47[\s\S]*Walk one visit, start to finish[\s\S]*Your challenge: rehearse your customer journey/);
  await look('today-44');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-44');
  assert.match(await now().innerText(), /Lesson 44 · Client experience and retention[\s\S]*You leave with: every stop of one visit, what brings people back, and the rehearsal step in your plan[\s\S]*Then your challenge: rehearse your customer journey/);
  await tap('Let’s go'); await title(MAP, 'visitmap');

  // One visit: the plan's own rehearsal step, then the four stops with the challenges she met, then what her plan checks. Nothing to tap.
  assert.equal(await lead(), plain(f0.test.why)); assert.ok((await flat()).includes(plain(f0.test.title + ' ' + f0.test.how)), 'the step is her plan’s own, word for word');
  assert.deepEqual(await texts('.bp-ln p'), stopsOf(DID).concat(f0.test.asks.map(plain)));
  assert.equal(await now().locator('.bp-ln:not(.is-todo)').count(), 3, 'a tick only for a challenge she did'); assert.equal(await now().locator('.bp-ln.is-todo').count(), 1 + f0.test.asks.length);
  assert.equal(await asked(), 0, 'reading only');
  await next(); await title(BACK, 'visitback');

  // What brings them back: her own answers from Lessons 07 and 09, in those lessons' words.
  assert.equal(await lead(), plain(N.lead[0]));
  const back0 = await flat();
  assert.ok(back0.includes(plain(N.back[0] + ' ' + DATA.BEST[2][1])), 'what she liked somewhere else (Lesson 07)');
  assert.ok(back0.includes(plain(N.back[1] + ' ' + DATA.GAP[5][1] + ' ' + DATA.GAP[1][1])), 'what she did not see near her (Lesson 07)');
  assert.ok(back0.includes(plain(N.back[2] + ' “' + DATA.DIFF[4][1] + '” ' + N.back[3] + ' ' + DATA.DIFF[4][2])), 'what is different with her, and its habit (Lesson 09)');
  assert.deepEqual(await texts('.bp-ln.is-todo p'), N.keep[1].map(plain)); assert.equal(await asked(), 0, 'reading only');
  await next(); await title(ROAD, 'visitroad');

  // Her road: the three steps of her plan. Each opens the plan's own sheet, and the sheet does the saving.
  assert.equal(await lead(), plain(N.road[0])); assert.deepEqual(await rowIds(), roadOf(f0)); assert.deepEqual(await rows(), roadOf(f0).map(id => rowOf(f0, id)));
  assert.ok((await flat()).includes('Prelaunch marketing and waitlists') && (await flat()).includes('Opening readiness and next steps'));
  await now().locator('[data-bp=plan-step][data-id="' + N.test + '"]').click(); await sheet.locator('[data-ts=stand][data-value=wait]').waitFor(); await look('visitroad-test-sheet');
  assert.ok(plain(await sheet.innerText()).includes(plain(f0.test.title)));
  // "Friend invited" asks when. The day she taps goes on her plan's calendar: the plan's sheet saves it, not the lesson.
  await sheet.locator('[data-ts=stand][data-value=wait]').click(); await sheet.locator('[data-ts=check][data-value=soon]').click(); await sheet.getByText(/On your calendar for/).waitFor(); await look('visitroad-test-dated'); await shut();
  const f1 = await facts(); assert.notEqual(f1.saved, f0.saved, 'her plan’s own sheet saved the day of her rehearsal'); assert.equal(f1.states[N.test], 'waiting', 'a day on her calendar is not a finished step'); assert.deepEqual(f1.money, f0.money);
  await now().locator('[data-bp=plan-step][data-id="' + N.book + '"]').click(); await sheet.locator('[data-ts=answer][data-value=yes]').waitFor();
  await sheet.locator('[data-ts=answer][data-value=yes]').click(); await sheet.getByText('Step complete.').waitFor(); await shut();
  await now().locator('[data-bp=plan-step][data-id="' + N.book + '"]').filter({hasText: '✓ Done'}).waitFor(); await look('visitroad-booked');
  const f2 = await facts(); assert.equal(f2.states[N.book], 'done'); assert.deepEqual(await rows(), roadOf(f2).map(id => rowOf(f2, id))); assert.deepEqual(f2.money, f0.money, 'Money as it was');
  assert.deepEqual(Object.keys((await program()).picks).sort(), Object.keys(PICKS).sort(), 'the program saved no tap');
  await tap('Now walk it'); await title(TRY, 'chal-44');

  // The challenge is hers to do: a walk-through with a friend. Nobody is treated.
  assert.equal(await now().locator('#bp-modes').count(), 0);
  assert.deepEqual(await texts('.bp-how li'), [DO[1], DO[2], 'Come back and tap I did it.'].map(plain));
  assert.equal(plain(await now().locator('#bp-priv').innerText()), plain(DO[3]));
  await tap('I did it'); await now().getByText(DO[4]).waitFor(); await look('chal-44-done');
  await tap('Finish'); await title(END, 'finish-44');
  const done44 = await program(); assert.deepEqual(done44.done, DONE.concat(['visit'])); assert.equal(done44.chal.visit.state, 'done'); assert.equal(done44.chal.visit.on, D);
  assert.deepEqual(Object.keys(done44.picks).sort(), Object.keys(PICKS).sort(), 'no tap of the lesson’s is saved');
  assert.equal((await facts()).saved, f2.saved, 'the lesson and its challenge change nothing in her plan: only the plan’s own sheets did');
  await tap('See My Business'); await stage.getByText('Rehearsal · Lesson 44').waitFor(); await look('business-44');
  // Today offers Lesson 45 (walk AF), and My Path shows Lesson 44 done.
  await dock('Today'); await stage.getByText('Tell people before you open').waitFor();
  await toPath(); await look('path-phase-6-44');
  assert.match(await reach(stage, 'visit').then(() => stage.locator('[data-bp=lesson][data-id=visit]').innerText()), /44 · Client experience and retention[\s\S]*Challenge: rehearse your customer journey[\s\S]*Done/);

  // A founder who skipped ahead: no answers, no booking tool, no challenge done. Nothing is ticked or said for her.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '', {}); await page.reload(); await stage.waitFor();
  const h0 = await facts(); assert.deepEqual(roadOf(h0), [N.test, N.soft], 'no booking tool: the test booking is not on her road');
  await toMap('ahead'); assert.deepEqual(await texts('.bp-ln p'), stopsOf([]).concat(h0.test.asks.map(plain))); assert.equal(await now().locator('.bp-ln:not(.is-todo)').count(), 0, 'nothing is ticked for her');
  await next(); await title(BACK, 'visitback-ahead');
  assert.equal(await lead(), plain(N.lead[1])); assert.equal(await now().locator('.bp-say').count(), 0, 'no answer is made up for her'); assert.ok(!(await flat()).includes(plain(N.back[0])));
  await next(); await title(ROAD, 'visitroad-ahead');
  assert.deepEqual(await rowIds(), roadOf(h0)); assert.deepEqual(await rows(), roadOf(h0).map(id => rowOf(h0, id)));
  await tap('Now walk it'); await title(TRY, 'chal-44-ahead');
  await tap('I’ll do it later'); await title(END, 'finish-44-later');
  assert.match(await now().innerText(), /Your challenge waits for you\./);
  const later = await program(); assert.deepEqual(later.chal.visit, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  assert.equal((await facts()).saved, h0.saved, 'nothing in her plan is decided for her');
  await leave();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|\d\s?%/.test(words), 'no amount and no rate anywhere in this lesson');
  assert(!/guarantee|discount|cheapest/i.test(words), 'nothing is sold or promised');
  await page.close();
}

// Walk AF (Build 337): Lesson 45, tell people before you open. The places she already made, her "opening soon" in her
// words, her plan's own step for a quiet first day, and an introduction she records herself. The app keeps no list.
async function walkAF(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.SOON, L = DATA.LOCAL, BOOK = DATA.BOOK, WEB = DATA.WEB;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 44. Her profile, her week and her hello are done; her page is still open.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site', 'reply', 'local', 'visit'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const made = {state: 'done', mode: 'photo', on: D}, CHAL = {social: made, week: made, local: made}, DID = ['social', 'week', 'local'];
  const NAME = 'Glow & Co. Skin', ADDRESS = 'glowandcoskin.com';
  const seed = (done, picks, name, who, chal) => page.evaluate(([day, done, picks, name, who, chal]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks, chal}); }, true); }, [D, done, picks, name, who, chal]);
  const choose = (dec, id) => page.evaluate(([dec, id, day]) => { const h = window.MMCompanionHost; h.change(plan => h.G.choose(plan, h.knowledge, dec, id, day), true); }, [dec, id, D]);
  // What her plan says: the walk reads it, as the screen does. "saved" is her whole plan without her program.
  const facts = () => page.evaluate(([key, tell, pick, ask]) => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, K = h.knowledge, raw = JSON.parse(localStorage.getItem(key)).guide;
    const s = K.steps.find(x => x.id === tell), kept = JSON.parse(JSON.stringify(raw)); if (kept.ext) delete kept.ext.program;
    let web = ''; try { const a = h.G.milestoneAnswers(g, pick).questions.find(q => q.id === ask); web = t[pick] && t[pick].state === 'done' && a && a.answer ? String(a.answer) : ''; } catch (e) { web = ''; }
    return {tell: {title: s.title, why: s.why, asks: s.assist.asks}, name: g.practiceName || '', first: h.firstName(), web,
      titles: Object.fromEntries(Object.keys(t).map(k => [k, t[k].title])), states: Object.fromEntries(Object.keys(t).map(k => [k, t[k].state])),
      money: [g.money.known, g.money.monthly.total], saved: JSON.stringify(kept)}; }, [PLAN, N.tell, WEB.pick, WEB.ask]);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, .bp-idea, [data-bp=plan-step], [data-bp=lean], input, textarea, form, a[href]').count();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rowIds = () => now().locator('[data-bp=plan-step]').evaluateAll(l => l.map(e => e.dataset.id)), rows = () => texts('[data-bp=plan-step]');
  const copies = () => now().locator('[data-bp=copy-idea]').evaluateAll(l => l.map(b => b.dataset.val));
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const shut = async () => { await sheet.locator('[data-act=close]').filter({hasText: 'Done'}).click(); await noSheet(); };
  const toPath = async id => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, id); await stage.locator('[data-bp=lesson][data-id=' + id + ']').waitFor(); };
  const HOOK = /^People can only wait for you if they know you’re coming\.$/, WHO = /^You already have places to say it\.$/, SAY = /^Opening soon, in your words\.$/, ROAD = /^Your opening, on your road\.$/, TRY = /^Record your business introduction$/, END = /^You know how to say you’re coming\.$/;
  const toWho = async name => { await toPath('soon'); await reach(stage, 'soon').then(() => stage.locator('[data-bp=lesson][data-id=soon]').click()); await title(HOOK, 'hook-45-' + name); await tap('Let’s go'); await title(WHO, 'soonwho-' + name); };
  const leave = async () => { await page.locator('.bp-flow .c-x').click(); await closed(); };
  // What the screens say, from her program and her plan.
  const LINE = 'I’m building a place where ' + DATA.WHO[1].toLowerCase() + ' feel ' + DATA.LEAVE[1][1] + '.';
  const placesOf = did => N.first.map(x => plain(x[0] + ' ' + DATA.moduleAt(DATA.LESSONS[x[1]].n)[1] + ' · Lesson ' + String(DATA.LESSONS[x[1]].n).padStart(2, '0') + ' · ' + N.did[did.includes(x[1]) ? 0 : 1]));
  const helloOf = async () => (await now().locator('.bp-vo p').first().innerText()).replace(/\s+/g, ' ').trim();
  const rowsOf = (hello, second) => [[L.labels[0], hello], [L.labels[1], second]].concat(N.rows);
  const textOf = r => r[0][1] + ' ' + r[1][1] + '\n\n' + r.slice(2, -1).map(x => x[1]).join(' ');
  const rowOf = (f, id) => plain(f.titles[id] + ' ' + (f.states[id] === 'done' ? '✓ Done' : 'Open ›'));

  await seed(DONE, PICKS, NAME, 'cpa', CHAL); await choose(BOOK.id, 'square'); await page.reload(); await stage.waitFor();
  // Her web address is picked in her plan's own sheet, from Lesson 41.
  await toPath('site'); await reach(stage, 'site').then(() => stage.locator('[data-bp=lesson][data-id=site]').click()); await now().locator('h1').first().waitFor(); await tap('Let’s go'); await now().locator('h1').filter({hasText: /^What your page is for\.$/}).waitFor();
  await next(); await now().locator('h1').filter({hasText: /^Your page, in your words\.$/}).waitFor();
  await now().locator('[data-bp=plan-step][data-id="' + WEB.pick + '"]').click(); await sheet.locator('input[name=address]').waitFor();
  await sheet.locator('input[name=address]').fill(ADDRESS); await sheet.locator('[data-domain=check]').click(); await sheet.locator('[data-domain=choose]').click();
  await sheet.locator('h3').filter({hasText: 'Do you control this domain?'}).waitFor(); await sheet.locator('[data-domain=later]').click(); await noSheet();
  await now().getByText(ADDRESS).first().waitFor(); await leave();
  const f0 = await facts(); assert.equal(f0.name, NAME); assert.equal(f0.web, ADDRESS); assert.ok(f0.titles[N.soft] && f0.titles[N.tell], 'both opening steps are on her road');
  await dock('Today');
  assert.match(await stage.innerText(), /Module 12 of 12 · Prepare to launch[\s\S]*Lesson 45 of 47[\s\S]*Tell people before you open[\s\S]*Your challenge: record your business introduction/);
  await look('today-45');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-45');
  assert.match(await now().innerText(), /Lesson 45 · Prelaunch marketing and waitlists[\s\S]*You leave with: places to say it, your opening soon in your words, and a waitlist you keep yourself[\s\S]*Then your challenge: record your business introduction/);
  await tap('Let’s go'); await title(WHO, 'soonwho');

  // Her places: four earlier challenges, a tick only for the ones she did. Then a waitlist she keeps herself. Nothing to tap.
  assert.equal(await lead(), plain(N.lead));
  assert.deepEqual(await texts('.bp-ln p'), placesOf(DID).concat(N.list[1].map(plain)));
  assert.equal(await now().locator('.bp-ln:not(.is-todo)').count(), 3, 'a tick only for a challenge she did'); assert.equal(await now().locator('.bp-ln.is-todo').count(), 1 + N.list[1].length);
  assert.ok((await flat()).includes(plain(N.list[0])) && (await flat()).includes(plain(N.mine)), 'the app keeps no list, and says so'); assert.equal(await asked(), 0, 'reading only');
  await next(); await title(SAY, 'soonsay');

  // Her "opening soon": who she is and her one line (the first two rows of her hello in Lesson 43), then three lines of the lesson.
  const hello = await helloOf(); assert.match(hello, new RegExp('^I’m ' + f0.first + '\\. .*I’m planning my own practice, ' + NAME.replace(/[.&]/g, '\\$&') + '\\.$'));
  const said = rowsOf(hello, LINE);
  assert.deepEqual(await texts('.bp-vo small'), said.map(r => plain(r[0]))); assert.deepEqual(await texts('.bp-vo p'), said.map(r => plain(r[1])));
  assert.equal(plain(await now().locator('#bp-soon').innerText()), plain(textOf(said)));
  // One tap copies each: her post, a reply for someone who says yes, and the web address in her plan. The lesson does not put the address in her post.
  assert.deepEqual(await copies(), [textOf(said), N.yes[1], ADDRESS]); assert.ok(!textOf(said).includes(ADDRESS), 'her address is hers to add');
  const say0 = await flat();
  assert.ok(say0.includes(plain(N.post[0])) && say0.includes(plain(N.post[1] + ' ' + N.post[2])), 'the app posts nothing, and says so');
  assert.ok(say0.includes(plain(N.yes[0] + ' ' + N.yes[1] + ' Copy ' + N.yes[2]))); assert.ok(say0.includes(plain(L.web[0] + ' ' + ADDRESS + ' Copy ' + L.web[1])), 'her web address is the one in her plan');
  await now().locator('.bp-ghost[data-bp=copy-idea]').click(); await page.locator('.c-toast').filter({hasText: 'Copied'}).first().waitFor(); await look('soonsay-copied');
  assert.equal((await facts()).saved, f0.saved, 'copying saves nothing');
  await next(); await title(ROAD, 'soonroad');

  // Her road: her first day opens the plan's own sheet. The step for the day she opens is reading, with no row to tap.
  assert.equal(await lead(), plain(N.road[0])); assert.deepEqual(await rowIds(), [N.soft]); assert.deepEqual(await rows(), [rowOf(f0, N.soft)]);
  const road0 = await flat();
  assert.ok(road0.includes(plain([N.open[0], f0.tell.title, f0.tell.why].concat(f0.tell.asks, [N.open[1]]).join(' '))), 'the plan’s step for the day she opens, word for word');
  assert.ok(road0.includes(plain(N.week[0] + ' ' + N.week[1].replace('{pace}', 'three a week').replace('{day}', 'Tuesday'))), 'her posting week from Lesson 22');
  assert.ok(road0.includes('Opening readiness and next steps') && road0.includes(plain('Compare your first video with today’s')));
  await now().locator('[data-bp=plan-step][data-id="' + N.soft + '"]').click(); await sheet.locator('[data-ts=answer][data-value=yes]').waitFor(); await look('soonroad-soft-sheet');
  assert.ok(plain(await sheet.innerText()).includes(plain(f0.titles[N.soft])));
  await sheet.locator('[data-ts=answer][data-value=yes]').click(); await sheet.getByText('Step complete.').waitFor(); await shut();
  await now().locator('[data-bp=plan-step][data-id="' + N.soft + '"]').filter({hasText: '✓ Done'}).waitFor(); await look('soonroad-day-picked');
  const f1 = await facts(); assert.equal(f1.states[N.soft], 'done'); assert.equal(f1.states[N.tell], 'open', 'the day she opens is not ticked from this lesson'); assert.deepEqual(f1.money, f0.money, 'Money as it was');
  assert.deepEqual(Object.keys((await program()).picks).sort(), Object.keys(PICKS).sort(), 'the program saved no tap');
  await tap('Now say it'); await title(TRY, 'chal-45');

  // The challenge is hers to say: the same lines to practice, her own camera or her own voice. The app records nothing.
  assert.equal(await now().locator('#bp-modes').count(), 1); assert.equal(await now().locator('#bp-modes [aria-pressed=true]').innerText(), 'On camera');
  assert.equal(await now().locator('.bp-ticks i').count(), said.length); assert.equal(plain(await now().locator('#bp-cp').innerText()), plain(said[0][1]));
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), ['Practice your lines here, once.', 'Record it with your phone’s own camera. Keep it.', 'Come back and tap I did it.']);
  assert.match(await now().innerText(), /Confidence challenge 45 of 47[\s\S]*Say it like you’re telling a friend\.[\s\S]*Private\. It stays on your phone\. This app doesn’t record or keep it\./);
  await now().locator('#bp-modes button').filter({hasText: 'Voice only'}).click(); await now().locator('#bp-tool').filter({hasText: 'voice recorder'}).waitFor();
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. Keep the file.'}).waitFor(); await look('chal-45-done');
  await tap('Finish'); await title(END, 'finish-45');
  assert.match(await now().innerText(), /Lesson 45 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Record your business introduction\s+Voice · Lesson 45\s+Done Dec 3\./); await look('business-45');
  const done45 = await program(); assert.deepEqual(done45.done, DONE.concat(['soon'])); assert.deepEqual(done45.chal.soon, {state: 'done', mode: 'voice', on: D});
  assert.deepEqual(Object.keys(done45.picks).sort(), Object.keys(PICKS).sort(), 'no tap of the lesson’s is saved');
  assert.equal((await facts()).saved, f1.saved, 'the lesson and its challenge change nothing in her plan: only the plan’s own sheet did');
  // Today offers Lesson 46 (walk AG), and My Path shows Lesson 45 done.
  await dock('Today'); await stage.getByText('See your whole plan in one place').waitFor();
  await toPath('soon'); await look('path-phase-6-45');
  assert.match(await reach(stage, 'soon').then(() => stage.locator('[data-bp=lesson][data-id=soon]').innerText()), /45 · Prelaunch marketing and waitlists[\s\S]*Challenge: record your business introduction[\s\S]*Done/);

  // A founder who skipped ahead: no answers, no plan name, no challenge done, no web address. She'd rather not be on camera.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '', {}); await page.reload(); await stage.waitFor();
  const h0 = await facts(); assert.equal(h0.name, ''); assert.equal(h0.web, '');
  await toWho('ahead'); assert.deepEqual(await texts('.bp-ln p'), placesOf([]).concat(N.list[1].map(plain))); assert.equal(await now().locator('.bp-ln:not(.is-todo)').count(), 0, 'nothing is ticked for her');
  await next(); await title(SAY, 'soonsay-ahead');
  const hello2 = await helloOf(); assert.match(hello2, /I’m planning my own practice\.$/);
  const said2 = rowsOf(hello2, L.help[1]);
  assert.deepEqual(await texts('.bp-vo p'), said2.map(r => plain(r[1]))); assert.deepEqual(await copies(), [textOf(said2), N.yes[1]]);
  assert.ok(!(await flat()).includes(plain(L.web[0])) && !/\.com\b|@/.test(await flat()), 'no address and no handle is made up for her');
  await next(); await title(ROAD, 'soonroad-ahead');
  assert.deepEqual(await rowIds(), [N.soft]); assert.ok(!(await flat()).includes(plain(N.week[0])), 'no posting week is made up for her');
  await tap('Now say it'); await title(TRY, 'chal-45-ahead');
  assert.equal(await now().locator('#bp-modes [aria-pressed=true]').innerText(), 'Voice only', 'she said she’d rather not be on camera');
  await tap('I’ll do it later'); await title(END, 'finish-45-later');
  assert.match(await now().innerText(), /Your challenge waits for you\./);
  const later = await program(); assert.deepEqual(later.chal.soon, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  assert.equal((await facts()).saved, h0.saved, 'nothing in her plan is decided for her');
  await leave();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\$\s?\d|\d\s?%/.test(words), 'no amount and no rate anywhere in this lesson');
  assert(!/guarantee|discount|cheapest|giveaway|limited/i.test(words), 'nothing is sold or promised');
  await page.close();
}

// Walk AG (Build 338): Lesson 46, see your whole plan in one place. Her Opening Binder read as it stands, her plan's own
// next step and the steps before a first client, and her plan said out loud. Nothing is counted twice, nothing is demanded.
async function walkAG(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.BINDER, L = DATA.LOCAL, BOOK = DATA.BOOK, MAIL = DATA.MAIL, FILE = DATA.FILE;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 45.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site', 'reply', 'local', 'visit', 'soon'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const NAME = 'Glow & Co. Skin';
  const seed = (done, picks, name, who, chal) => page.evaluate(([day, done, picks, name, who, chal]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: day, done, picks, chal}); }, true); }, [D, done, picks, name, who, chal]);
  const choose = (dec, id) => page.evaluate(([dec, id, day]) => { const h = window.MMCompanionHost; h.change(plan => h.G.choose(plan, h.knowledge, dec, id, day), true); }, [dec, id, D]);
  // Her plan says what she opens with: the engine's own calls, as Services makes them.
  const withServices = () => page.evaluate(day => { const h = window.MMCompanionHost, K = h.knowledge, G = h.G;
    h.change(p => { p = G.setIntent(p, K, 'skin', 'open', day); p = G.setApproaches(p, K, 'skin', ['hands-on'], day); return G.saveVision(p, K, day, 'know'); }, true); }, D);
  // Her whole plan as it is stored, without her program and without the two things the Binder's own precheck may touch:
  // the engine's inventory record and the plan's save counter. My Suite and Today run the same precheck on every draw.
  const kept = () => page.evaluate(key => { const g = JSON.parse(localStorage.getItem(key)).guide; if (g.ext) { delete g.ext.program; delete g.ext.inventory; } delete g.v; return JSON.stringify(g); }, PLAN);
  // What her plan says: her Binder as My Suite draws it, her plan's next step and her steps. "saved" is her whole plan without her program.
  const facts = () => page.evaluate(key => { const h = window.MMCompanionHost, ui = window.MMConnected, g = h.guide(), t = g.sheet.tasks;
    const m = ui.binder(g), raw = JSON.parse(localStorage.getItem(key)).guide, saved = JSON.parse(JSON.stringify(raw)); if (saved.ext) delete saved.ext.program;
    return {binder: {title: m.title, note: m.disclaimer, parts: m.parts.map(p => ({id: p.id, no: p.no, title: p.title, about: p.about, state: p.state || '', lines: (p.lines || []).map(l => [String(l.label), String(l.value)]), open: (p.open || []).map(String)}))},
      next: g.next ? {id: g.next.id || '', title: g.next.title, why: g.next.why || ''} : null, name: g.practiceName || '', first: h.firstName(),
      titles: Object.fromEntries(Object.keys(t).map(k => [k, t[k].title])), states: Object.fromEntries(Object.keys(t).map(k => [k, t[k].state])),
      money: [g.money.known, g.money.monthly.total], saved: JSON.stringify(saved)}; }, PLAN);
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, .bp-idea, [data-bp=plan-step], [data-bp=lean], [data-act], input, textarea, form, a[href]').count();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rowIds = () => now().locator('[data-bp=plan-step]').evaluateAll(l => l.map(e => e.dataset.id)), rows = () => texts('[data-bp=plan-step]');
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const shut = async () => { await sheet.locator('[data-act=close]').filter({hasText: 'Done'}).click(); await noSheet(); };
  const toPath = async id => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, id); await stage.locator('[data-bp=lesson][data-id=' + id + ']').waitFor(); };
  const HOOK = /^You’ve built more than you think\.$/, WHERE = /^Where your plan stands today\.$/, PAGE = /^Your plan, in a few lines\.$/, NEXT = /^What comes next\.$/, SAY = /^Your plan, out loud\.$/, TRY = /^Present your business plan$/, END = /^You can say your plan out loud\.$/;
  const toWhere = async name => { await toPath('binder'); await reach(stage, 'binder').then(() => stage.locator('[data-bp=lesson][data-id=binder]').click()); await title(HOOK, 'hook-46-' + name); await tap('Let’s go'); await title(WHERE, 'binderwhere-' + name); };
  const leave = async () => { await page.locator('.bp-flow .c-x').click(); await closed(); };
  // What the screens say, from her program and her plan.
  const LINE = 'I’m building a place where ' + DATA.WHO[1].toLowerCase() + ' feel ' + DATA.LEAVE[1][1] + '.';
  const chaptersOf = b => b.parts.map(p => plain(p.no + ' ' + p.title + ' ' + (p.state || p.about)));
  const shownOf = b => N.show.map(id => b.parts.find(p => p.id === id));
  const helloOf = async () => (await now().locator('.bp-vo p').first().innerText()).replace(/\s+/g, ' ').trim();
  const rowOf = (f, id) => plain(f.titles[id] + ' ' + (f.states[id] === 'done' ? '✓ Done' : 'Open ›'));
  const idsOf = f => (f.next && f.titles[f.next.id] ? [f.next.id] : []).concat([N.ready, N.test, N.soft].filter(id => !(f.next && f.next.id === id)));
  // Every amount she reads is one her Binder wrote.
  const amounts = [], keep = f => f.binder.parts.forEach(p => p.lines.forEach(l => amounts.push(...(l[1].match(/\$[\d,.]*\d/g) || []))));
  // The page that reads her Binder: its first chapter and its money chapter, line for line, what each still needs, and the Binder's own note.
  const pageIs = async (f, why) => { const s = shownOf(f.binder);
    assert.deepEqual(await texts('.bp-card h3'), s.map(p => plain(p.title)), why);
    assert.deepEqual(await texts('.bp-vo small'), s.flatMap(p => p.lines.map(l => plain(l[0]))), why); assert.deepEqual(await texts('.bp-vo p'), s.flatMap(p => p.lines.map(l => plain(l[1]))), why);
    assert.deepEqual(await texts('.bp-ln.is-todo p'), s.flatMap(p => p.open.map(plain)), why);
    const t = await flat(); assert.ok(t.includes(plain(f.binder.note)), 'the Binder’s own note'); assert.ok(t.includes(plain(N.where[0] + ' ' + N.where[1])), 'where the whole Binder is'); assert.equal(await asked(), 0, 'reading only'); };

  await seed(DONE, PICKS, NAME, 'cpa', {}); await choose(BOOK.id, 'square'); await choose(MAIL.id, 'google'); await page.reload(); await stage.waitFor();
  const k0 = await kept();
  await dock('Today');
  assert.match(await stage.innerText(), /Module 12 of 12 · Prepare to launch[\s\S]*Lesson 46 of 47[\s\S]*See your whole plan in one place[\s\S]*Your challenge: present your business plan/);
  await look('today-46');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-46');
  assert.match(await now().innerText(), /Lesson 46 · Opening readiness and next steps[\s\S]*You leave with: your nine chapters as they stand today, your plan in a few lines, and your next step[\s\S]*Then your challenge: present your business plan/);
  await tap('Let’s go'); await title(WHERE, 'binderwhere');
  // Drawing her Binder runs the Binder's own precheck, as My Suite does. Nothing else in her plan has changed.
  assert.equal(await kept(), k0, 'reading her Binder changes nothing she said');
  const f0 = await facts(), B0 = f0.binder; keep(f0);
  assert.equal(f0.name, NAME); assert.equal(B0.parts.length, 9); assert.ok(f0.next && f0.next.title && f0.titles[f0.next.id], 'her plan has a next step with a sheet of its own');

  // Nine chapters, each with the Binder's own number, name and words for where it stands. Nothing to tap, no percentage, no total.
  assert.equal(await lead(), plain(N.lead));
  assert.deepEqual(await texts('.bp-ln'), chaptersOf(B0)); assert.equal(await now().locator('.bp-ln').count(), 9);
  const where0 = await flat();
  assert.ok(where0.includes(plain(B0.title)) && where0.includes(plain(N.not)), 'nothing here is a grade, and it says so');
  assert.ok(!/\d\s?%|percent|\bscore\b/i.test(where0)); assert.equal(await asked(), 0, 'reading only');
  await next(); await title(PAGE, 'binderplan');

  // Her plan in a few lines.
  assert.equal(await lead(), plain(N.plan[0])); await pageIs(f0, 'her Binder, line for line');
  assert.ok(B0.parts[0].lines.some(l => l[1] === NAME), 'her practice name is a line of her Binder');
  assert.ok((await flat()).includes(plain(N.plan[1])), 'what is still to add is the Binder’s own list');
  await next(); await title(NEXT, 'bindernext');

  // What comes next: her plan's own next step, then the plan's steps before a first client. Each opens the plan's own sheet.
  // The step for the day she opens is reading, with no row to tap.
  assert.equal(await lead(), plain(N.road)); assert.deepEqual(await rowIds(), idsOf(f0)); assert.deepEqual(await rows(), idsOf(f0).map(id => rowOf(f0, id)));
  const next0 = await flat();
  assert.ok(next0.includes(plain(N.next[0] + ' ' + f0.next.title)), 'her plan’s next step, by its own name'); assert.ok(next0.includes(plain((f0.next.why ? f0.next.why + ' ' : '') + N.next[1])));
  assert.ok(next0.includes(plain(N.week[0] + ' ' + N.week[1]))); assert.ok(next0.includes(plain(N.week[2].replace('{step}', f0.titles[N.tell]))), 'the day she opens is named, not offered');
  assert.ok(!(await rowIds()).includes(N.tell)); assert.ok(next0.includes(plain(FILE.ready)), 'her state and her board say when she can open');
  assert.ok(next0.includes('Graduation and personal reflection') && next0.includes(plain('Compare your first video with today’s')));
  // Her next step opens the plan's own sheet. Closing it saves nothing.
  await now().locator('[data-bp=plan-step][data-id="' + f0.next.id + '"]').click(); await sheet.waitFor();
  assert.ok(plain(await sheet.innerText()).length > 20, 'the plan’s own sheet, with the plan’s own words'); await sheet.locator('button[data-act=close]').first().click(); await noSheet();
  assert.equal((await facts()).saved, f0.saved, 'looking at a sheet saves nothing');
  // Her quiet first day is said in the plan's own sheet. The plan saves it, and the screen is drawn again from her plan.
  await now().locator('[data-bp=plan-step][data-id="' + N.soft + '"]').click(); await sheet.locator('[data-ts=answer][data-value=yes]').waitFor(); await look('bindernext-soft-sheet');
  await sheet.locator('[data-ts=answer][data-value=yes]').click(); await sheet.getByText('Step complete.').waitFor(); await shut();
  await now().locator('[data-bp=plan-step][data-id="' + N.soft + '"]').filter({hasText: '✓ Done'}).waitFor(); await look('bindernext-day-picked');
  const f1 = await facts(); keep(f1);
  assert.equal(f1.states[N.soft], 'done'); assert.equal(f1.states[N.tell], 'open', 'the day she opens is not ticked from this lesson'); assert.deepEqual(f1.money, f0.money, 'Money as it was');
  assert.notEqual(f1.binder.parts[8].state, B0.parts[8].state, 'her Binder counts the step her plan just saved');
  assert.deepEqual(Object.keys((await program()).picks).sort(), Object.keys(PICKS).sort(), 'the program saved no tap');
  await next(); await title(SAY, 'bindersay');

  // Her plan out loud: who she is and who she helps (the first two rows of her hello in Lesson 43), then two lines of the lesson.
  // Her plan has not said what she opens with, so the lesson does not say it for her.
  const hello = await helloOf(); assert.match(hello, new RegExp('^I’m ' + f0.first + '\\. .*I’m planning my own practice, ' + NAME.replace(/[.&]/g, '\\$&') + '\\.$'));
  const said = [[L.labels[0], hello], [L.labels[1], LINE]].concat(N.rows.slice(1));
  assert.equal(await lead(), plain(N.say));
  assert.deepEqual(await texts('.bp-vo small'), said.map(r => plain(r[0]))); assert.deepEqual(await texts('.bp-vo p'), said.map(r => plain(r[1])));
  assert.ok(!B0.parts[0].lines.some(l => l[0] === 'Opening with') && !(await flat()).includes(plain(N.rows[0][0]))); assert.equal(await asked(), 0, 'reading only');
  await tap('Now present it'); await title(TRY, 'chal-46');

  // The challenge is hers to say: the same lines to practice, her own camera or her own voice. The app records nothing.
  assert.equal(await now().locator('#bp-modes').count(), 1); assert.equal(await now().locator('#bp-modes [aria-pressed=true]').innerText(), 'On camera');
  assert.equal(await now().locator('.bp-ticks i').count(), said.length); assert.equal(plain(await now().locator('#bp-cp').innerText()), plain(said[0][1]));
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), ['Practice your lines here, once.', 'Record it with your phone’s own camera. Keep it.', 'Come back and tap I did it.']);
  assert.match(await now().innerText(), /Confidence challenge 46 of 47[\s\S]*About a minute\. Your plan, out loud\.[\s\S]*Private\. It stays on your phone\. This app doesn’t record or keep it\./);
  await now().locator('#bp-modes button').filter({hasText: 'Voice only'}).click(); await now().locator('#bp-tool').filter({hasText: 'voice recorder'}).waitFor();
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. Keep the file.'}).waitFor(); await look('chal-46-done');
  await tap('Finish'); await title(END, 'finish-46');
  assert.match(await now().innerText(), /Lesson 46 of 47[\s\S]*Your challenge is done\./);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Present your business plan\s+Voice · Lesson 46\s+Done Dec 3\./); await look('business-46');
  // The door the lesson named is there: My Business, then My Suite.
  assert.equal(await stage.locator('.bp-doors button[data-v=suite]').filter({hasText: 'My Suite'}).count(), 1);
  const done46 = await program(); assert.deepEqual(done46.done, DONE.concat(['binder'])); assert.deepEqual(done46.chal.binder, {state: 'done', mode: 'voice', on: D});
  assert.deepEqual(Object.keys(done46.picks).sort(), Object.keys(PICKS).sort(), 'no tap of the lesson’s is saved');
  assert.equal((await facts()).saved, f1.saved, 'the lesson and its challenge change nothing in her plan: only the plan’s own sheet did');
  // Today offers Lesson 47 (walk AH), and My Path shows Lesson 46 done.
  await dock('Today'); await stage.getByText('Meet your Day 90 self').waitFor();
  await toPath('binder'); await look('path-phase-6-46');
  assert.match(await reach(stage, 'binder').then(() => stage.locator('[data-bp=lesson][data-id=binder]').innerText()), /46 · Opening readiness and next steps[\s\S]*Challenge: present your business plan[\s\S]*Done/);

  // A founder whose plan says what she opens with. Her Binder's first chapter may be finished: it keeps the Binder's own words, and its number.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(DONE, PICKS, NAME, 'cpa', {}); await withServices(); await page.reload(); await stage.waitFor();
  await toWhere('services'); const v0 = await facts(); keep(v0);
  const opens = v0.binder.parts[0].lines.find(l => l[0] === 'Opening with'); assert.ok(opens && opens[1], 'her Binder says what she opens with');
  assert.deepEqual(await texts('.bp-ln'), chaptersOf(v0.binder)); assert.ok(/^01 /.test((await texts('.bp-ln'))[0]));
  await next(); await title(PAGE, 'binderplan-services'); await pageIs(v0, 'her Binder, line for line'); assert.ok((await texts('.bp-vo p')).includes(plain(opens[1])));
  await next(); await title(NEXT, 'bindernext-services'); assert.deepEqual(await rowIds(), idsOf(v0));
  await next(); await title(SAY, 'bindersay-services');
  const names = opens[1].split('; ').map(x => x.trim().replace(/^[A-Z](?![A-Z])/, c => c.toLowerCase())), spoken = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  const hello1 = await helloOf(), said1 = [[L.labels[0], hello1], [L.labels[1], LINE], [N.rows[0][0], N.rows[0][1].replace('{svc}', spoken)]].concat(N.rows.slice(1));
  assert.deepEqual(await texts('.bp-vo small'), said1.map(r => plain(r[0]))); assert.deepEqual(await texts('.bp-vo p'), said1.map(r => plain(r[1])));
  assert.equal((await facts()).saved, v0.saved, 'the lesson changes nothing in her plan'); await leave();

  // A founder who skipped ahead: no answers, no plan name, no challenge done. She'd rather not be on camera.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '', {}); await page.reload(); await stage.waitFor();
  const k2 = await kept();
  await toWhere('ahead'); assert.equal(await kept(), k2, 'reading her Binder changes nothing she said');
  const h0 = await facts(); keep(h0); assert.equal(h0.name, '');
  assert.deepEqual(await texts('.bp-ln'), chaptersOf(h0.binder)); assert.equal(await asked(), 0);
  await next(); await title(PAGE, 'binderplan-ahead'); await pageIs(h0, 'her Binder, line for line');
  assert.ok(!h0.binder.parts[0].lines.some(l => l[0] === 'Practice') && h0.binder.parts[0].open.length > 0, 'no name is made up for her: the Binder lists it as still to add');
  await next(); await title(NEXT, 'bindernext-ahead'); assert.deepEqual(await rowIds(), idsOf(h0)); assert.ok((await flat()).includes(plain(N.next[0] + ' ' + h0.next.title)));
  await next(); await title(SAY, 'bindersay-ahead');
  const hello2 = await helloOf(); assert.match(hello2, /I’m planning my own practice\.$/);
  const said2 = [[L.labels[0], hello2], [L.labels[1], L.help[1]]].concat(N.rows.slice(1));
  assert.deepEqual(await texts('.bp-vo p'), said2.map(r => plain(r[1])));
  await tap('Now present it'); await title(TRY, 'chal-46-ahead');
  assert.equal(await now().locator('#bp-modes [aria-pressed=true]').innerText(), 'Voice only', 'she said she’d rather not be on camera');
  await tap('I’ll do it later'); await title(END, 'finish-46-later');
  assert.match(await now().innerText(), /Your challenge waits for you\./);
  const later = await program(); assert.deepEqual(later.chal.binder, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  assert.equal((await facts()).saved, h0.saved, 'nothing in her plan is decided for her');
  await leave();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\d\s?%|percent/i.test(words), 'no percentage and no rate anywhere in this lesson');
  (words.match(/\$[\d,.]*\d/g) || []).forEach(x => assert(amounts.includes(x), 'an amount her Binder did not write: ' + x));
  assert(!/guarantee|discount|cheapest|giveaway|limited/i.test(words), 'nothing is sold or promised');
  await page.close();
}

// Walk AH (Build 339): Lesson 47, graduation. The founder's six sentences beside the modules that teach them, her plan's
// own next step, her Day 1 words next to today's, and one more recording. Nothing is scored, and nothing has to be open.
async function walkAH(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const DATA = require(path.join(folder, 'companion/program-data.js')), N = DATA.GRAD, B = DATA.BINDER, L = DATA.LOCAL, BOOK = DATA.BOOK, MAIL = DATA.MAIL;
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Lessons 01 to 25 and 31 to 46. She started 89 days ago and recorded her first hello that day.
  const DONE = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site', 'reply', 'local', 'visit', 'soon', 'binder'];
  const PICKS = {'q.cam': 0, pull: 2, who: 1, day: 0, hr: 2, svc: 0, room: 0, want: 2, stop: 2, where: 0, good1: 0, good2: 1, good3: 2, afraid: 3, belief: 4, diff: 3, leave: 1, word1: 0, word2: 1, word3: 2, gap1: 1, nstyle: 1, letters: 0, app: 0, top1: 5, top2: 7, top3: 13, teach: 1, cut1: 1, cut2: 2, cut3: 1, say: 0, opener: 1, closer: 1, talkto: 0, bring: 1, pace: 1, wstart: 2, rep: 1, rq1: 0, rq2: 2, gear: 12, gw1: 0, again: 0, aq1: 0, aq2: 3, biz: 1, bq1: 0, bq2: 1, nums: 0, iq1: 0, iq2: 1};
  const NAME = 'Glow & Co. Skin', START = '2026-09-05';
  const seed = (done, picks, name, who, chal, start) => page.evaluate(([day, done, picks, name, who, chal, start]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => { if (name) plan = h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name); if (who) plan = h.G.choose(plan, K, 'dec:biz-help', who, day); return h.G.setProgram(plan, K, {startedOn: start || day, done, picks, chal}); }, true); }, [D, done, picks, name, who, chal, start || '']);
  const choose = (dec, id) => page.evaluate(([dec, id, day]) => { const h = window.MMCompanionHost; h.change(plan => h.G.choose(plan, h.knowledge, dec, id, day), true); }, [dec, id, D]);
  // Her plan says what she opens with: the engine's own calls, as Services makes them.
  const withServices = () => page.evaluate(day => { const h = window.MMCompanionHost, K = h.knowledge, G = h.G;
    h.change(p => { p = G.setIntent(p, K, 'skin', 'open', day); p = G.setApproaches(p, K, 'skin', ['hands-on'], day); return G.saveVision(p, K, day, 'know'); }, true); }, D);
  // Her whole plan as it is stored, without her program and without the two things the Binder's own precheck may touch:
  // the engine's inventory record and the plan's save counter. My Suite and Today run the same precheck on every draw.
  const kept = () => page.evaluate(key => { const g = JSON.parse(localStorage.getItem(key)).guide; if (g.ext) { delete g.ext.program; delete g.ext.inventory; } delete g.v; return JSON.stringify(g); }, PLAN);
  // What her plan says: its next step and her steps. "saved" is everything stored for her, without her program.
  const facts = () => page.evaluate(key => { const h = window.MMCompanionHost, g = h.guide(), t = g.sheet.tasks, raw = JSON.parse(localStorage.getItem(key)).guide; if (raw.ext) delete raw.ext.program;
    return {next: g.next ? {id: g.next.id || '', title: g.next.title, why: g.next.why || ''} : null, name: g.practiceName || '', first: h.firstName(),
      titles: Object.fromEntries(Object.keys(t).map(k => [k, t[k].title])), states: Object.fromEntries(Object.keys(t).map(k => [k, t[k].state])), saved: JSON.stringify(raw)}; }, PLAN);
  // What her Binder says she opens with, read the way My Suite draws it.
  const opensWith = () => page.evaluate(() => { const m = window.MMConnected.binder(window.MMCompanionHost.guide()), l = m.parts[0].lines.find(x => String(x.label) === 'Opening with'); return l ? String(l.value) : ''; });
  const next = () => now().locator('.bp-foot .bp-btn').click();
  const plain = x => String(x).replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const lead = async () => plain(await now().locator('h1 + .bp-m').innerText());
  const flat = async () => plain(await now().innerText());
  const program = async () => (await plan(page)).ext.program;
  const asked = () => now().locator('.bp-opt, .bp-ghost, .bp-idea, [data-bp=plan-step], [data-bp=lean], [data-act], input, textarea, form, a[href]').count();
  const texts = async sel => (await now().locator(sel).allInnerTexts()).map(plain);
  const rowIds = () => now().locator('[data-bp=plan-step]').evaluateAll(l => l.map(e => e.dataset.id)), rows = () => texts('[data-bp=plan-step]');
  const open6 = () => now().locator('.bp-ln').evaluateAll(l => l.map(e => e.classList.contains('is-todo')));
  const sheet = page.locator('.c-layer.is-sheet').last(), noSheet = () => page.locator('.c-layer.is-sheet').waitFor({state: 'detached'});
  const shut = async () => { await sheet.locator('[data-act=close]').filter({hasText: 'Done'}).click(); await noSheet(); };
  const toPath = async id => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); await reach(stage, id); await stage.locator('[data-bp=lesson][data-id=' + id + ']').waitFor(); };
  const HOOK = /^Look how far you’ve come\.$/, SAY = /^What the 90 days were for\.$/, NEXT = /^After Day 90\.$/, THEN = /^Then and now\.$/, TRY = /^Compare your first video with today’s$/, END = /^You’ve seen how far you’ve come\.$/;
  const toSay = async name => { await toPath('grad'); await reach(stage, 'grad').then(() => stage.locator('[data-bp=lesson][data-id=grad]').click()); await title(HOOK, 'hook-47-' + name); await tap('Let’s go'); await title(SAY, 'gradsay-' + name); };
  const leave = async () => { await page.locator('.bp-flow .c-x').click(); await closed(); };
  // What the screens say, from her program and her plan.
  const LINE = 'I’m building a place where ' + DATA.WHO[1].toLowerCase() + ' feel ' + DATA.LEAVE[1][1] + '.';
  const sixOf = done => N.say.map(r => { const id = DATA.PLAY[r[1]], did = !!id && done.includes(id);
    return plain((did ? '✓ ' : '') + r[0] + ' ' + N.from[did ? 0 : id ? 1 : 2].replace('{n}', String(r[1]).padStart(2, '0')).replace('{t}', id ? DATA.LESSONS[id].t : '')); });
  const helloOf = async () => (await now().locator('.bp-vo p').first().innerText()).replace(/\s+/g, ' ').trim();
  const rowOf = (f, id) => plain(f.titles[id] + ' ' + (f.states[id] === 'done' ? '✓ Done' : 'Open ›'));

  await seed(DONE, PICKS, NAME, 'cpa', {intro: {state: 'done', mode: 'video', on: START}}, START); await choose(BOOK.id, 'square'); await choose(MAIL.id, 'google'); await page.reload(); await stage.waitFor();
  const k0 = await kept(), f0 = await facts();
  assert.equal(f0.name, NAME); assert.ok(f0.next && f0.next.title && f0.titles[f0.next.id], 'her plan has a next step with a sheet of its own');
  await dock('Today');
  assert.match(await stage.innerText(), /Day 90 · Days 85 to 90 · Your milestone[\s\S]*Lesson 47 of 47[\s\S]*Meet your Day 90 self[\s\S]*Your challenge: compare your first video with today’s/);
  await look('today-47');
  await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(HOOK, 'hook-47');
  assert.match(await now().innerText(), /Lesson 47 · Graduation and personal reflection[\s\S]*You leave with: what the 90 days were for, your next step, and your Day 1 words next to today’s[\s\S]*Then your challenge: compare your first video with today’s/);
  await tap('Let’s go'); await title(SAY, 'gradsay');

  // Six sentences, the founder's own. A tick only where her path shows the module finished. Lesson 29 is not built yet:
  // its row says so and stays open. Nothing to tap, and nothing is counted.
  assert.equal(await lead(), plain(N.lead));
  assert.deepEqual(await texts('.bp-ln'), sixOf(DONE)); assert.deepEqual(await open6(), [false, false, true, false, false, false]);
  const say0 = await flat();
  assert.ok(say0.includes(plain(N.free)), 'none of them needs her to open'); assert.ok(say0.includes(plain(N.from[2].replace('{n}', '29'))));
  assert.ok(!/\d\s?%|percent|\bscore\b|\d of \d/i.test(say0), 'nothing is counted'); assert.equal(await asked(), 0, 'reading only');
  assert.equal((await facts()).saved, f0.saved, 'the page stores nothing');
  await next(); await title(NEXT, 'gradnext');

  // After Day 90: her plan's own next step, in the card Lesson 46 shows, and where everything stays.
  assert.equal(await lead(), plain(N.next)); assert.deepEqual(await rowIds(), [f0.next.id]); assert.deepEqual(await rows(), [rowOf(f0, f0.next.id)]);
  const next0 = await flat();
  assert.ok(next0.includes(plain(B.next[0] + ' ' + f0.next.title)), 'her plan’s next step, by its own name'); assert.ok(next0.includes(plain((f0.next.why ? f0.next.why + ' ' : '') + B.next[1])));
  assert.deepEqual(await texts('.bp-vo small'), N.keep.map(r => plain(r[0]))); assert.deepEqual(await texts('.bp-vo p'), N.keep.map(r => plain(r[1])));
  assert.ok(next0.includes(plain(N.keepAt)) && next0.includes(plain(B.not)), 'opening is never asked of her');
  // Her next step opens the plan's own sheet. Closing it saves nothing.
  await now().locator('[data-bp=plan-step][data-id="' + f0.next.id + '"]').click(); await sheet.waitFor();
  assert.ok(plain(await sheet.innerText()).length > 20, 'the plan’s own sheet, with the plan’s own words'); await sheet.locator('button[data-act=close]').first().click(); await noSheet();
  assert.equal((await facts()).saved, f0.saved, 'looking at a sheet saves nothing'); await title(NEXT, 'gradnext-again');
  await next(); await title(THEN, 'gradthen');

  // Then and now. Her Day 1 lines are Lesson 01's, with the day she started and the day she recorded them. Today's are
  // who she is and who she helps (her hello in Lesson 43), then two lines of the lesson. Her plan has not said what she
  // opens with, so the lesson does not say it for her.
  assert.equal(await lead(), plain(N.then));
  const then0 = await flat();
  assert.ok(then0.includes(plain('Day 1 · Sep 5 Hi, I’m ' + f0.first + ', and I want to open my own skincare studio. Today I’m starting.')), 'the day she started, and the lines she said');
  assert.ok(then0.includes(plain(N.first[0].replace('{date}', 'Sep 5'))), 'the day she recorded her first one'); assert.ok(then0.includes('Today · Day 90'));
  const hello = await helloOf(); assert.match(hello, new RegExp('^I’m ' + f0.first + '\\. .*I’m planning my own practice, ' + NAME.replace(/[.&]/g, '\\$&') + '\\.$'));
  const said = [[L.labels[0], hello], [L.labels[1], LINE]].concat(N.rows);
  assert.deepEqual(await texts('.bp-vo small'), said.map(r => plain(r[0]))); assert.deepEqual(await texts('.bp-vo p'), said.map(r => plain(r[1])));
  assert.equal(await opensWith(), ''); assert.ok(!then0.includes(plain(B.rows[0][0]))); assert.equal(await asked(), 0, 'reading only');
  // Reading her hello draws her Binder, which runs the Binder's own precheck, as My Suite does. Nothing she said has changed.
  assert.equal(await kept(), k0, 'reading changes nothing she said'); const f1 = await facts();
  await tap('Now record today’s'); await title(TRY, 'chal-47');

  // The challenge is hers to say: the same lines to practice, her own camera or her own voice, and her first one to play.
  // The app records nothing.
  assert.equal(await now().locator('#bp-modes').count(), 1); assert.equal(await now().locator('#bp-modes [aria-pressed=true]').innerText(), 'On camera');
  assert.equal(await now().locator('.bp-ticks i').count(), said.length); assert.equal(plain(await now().locator('#bp-cp').innerText()), plain(said[0][1]));
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [N.how[0], N.how[1].replace('{tool}', 'camera'), 'Come back and tap I did it.']);
  assert.match(await now().innerText(), /Confidence challenge 47 of 47[\s\S]*About two minutes\. One more hello\.[\s\S]*Private\. Both stay on your phone\. This app doesn’t record or keep them\./);
  await now().locator('#bp-modes button').filter({hasText: 'Voice only'}).click(); await now().locator('#bp-tool').filter({hasText: 'voice recorder'}).waitFor();
  assert.equal((await now().locator('.bp-how li').allInnerTexts())[1], N.how[1].replace('{tool}', 'voice recorder'));
  await now().locator('#bp-modes button').filter({hasText: 'On camera'}).click(); await now().locator('#bp-tool').filter({hasText: 'camera'}).waitFor();
  await tap('I did it'); await now().locator('#bp-priv').filter({hasText: 'Done on Dec 3. ' + N.how[3]}).waitFor(); await look('chal-47-done');
  await tap('Finish'); await title(END, 'finish-47');
  assert.match(await now().innerText(), /Lesson 47 of 47[\s\S]*Your challenge is done\.[\s\S]*See My Path[\s\S]*See My Business/);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Compare your first video with today’s\s+Video · Lesson 47\s+Done Dec 3\. It’s on your phone\./); await look('business-47');
  const done47 = await program(); assert.deepEqual(done47.done, DONE.concat(['grad'])); assert.deepEqual(done47.chal.grad, {state: 'done', mode: 'video', on: D});
  assert.equal(done47.startedOn, START); assert.deepEqual(done47.chal.intro, {state: 'done', mode: 'video', on: START}, 'her first one is as it was');
  assert.deepEqual(Object.keys(done47.picks).sort(), Object.keys(PICKS).sort(), 'no tap of the lesson’s is saved');
  assert.equal((await facts()).saved, f1.saved, 'the lesson and its challenge change nothing in her plan');
  // Today has no module left to offer, and My Path shows Lesson 47 done.
  await dock('Today'); await stage.getByText('You’ve done every lesson that’s open.').waitFor();
  await toPath('grad'); await look('path-phase-6-47');
  assert.match(await reach(stage, 'grad').then(() => stage.locator('[data-bp=lesson][data-id=grad]').innerText()), /47 · Graduation and personal reflection[\s\S]*Challenge: compare your first video with today’s[\s\S]*Done/);

  // A founder whose plan says what she opens with: today's hello says it, in her Binder's own names.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(DONE, PICKS, NAME, 'cpa', {intro: {state: 'done', mode: 'voice', on: START}}, START); await withServices(); await page.reload(); await stage.waitFor();
  await toSay('services'); assert.deepEqual(await texts('.bp-ln'), sixOf(DONE));
  await next(); await title(NEXT, 'gradnext-services'); const v0 = await facts(); assert.deepEqual(await rowIds(), v0.next && v0.titles[v0.next.id] ? [v0.next.id] : []);
  await next(); await title(THEN, 'gradthen-services');
  const opens = await opensWith(); assert.ok(opens, 'her Binder says what she opens with');
  const names = opens.split('; ').map(x => x.trim().replace(/^[A-Z](?![A-Z])/, c => c.toLowerCase())), spoken = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  const hello1 = await helloOf(), said1 = [[L.labels[0], hello1], [L.labels[1], LINE], [B.rows[0][0], B.rows[0][1].replace('{svc}', spoken)]].concat(N.rows);
  assert.deepEqual(await texts('.bp-vo small'), said1.map(r => plain(r[0]))); assert.deepEqual(await texts('.bp-vo p'), said1.map(r => plain(r[1])));
  const v1 = await facts();
  await tap('Now record today’s'); await title(TRY, 'chal-47-services'); assert.equal(await now().locator('.bp-ticks i').count(), said1.length);
  assert.equal((await facts()).saved, v1.saved, 'the lesson changes nothing in her plan'); await leave();

  // A founder who skipped ahead: no answers, no plan name, no challenge done. She'd rather not be on camera.
  await page.evaluate(() => localStorage.clear()); await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await seed(['intro'], {'q.cam': 2}, '', '', {}); await page.reload(); await stage.waitFor();
  const s0 = await facts();
  await toSay('ahead');
  assert.deepEqual(await texts('.bp-ln'), sixOf(['intro'])); assert.deepEqual(await open6(), [true, true, true, true, true, true], 'no tick she has not earned');
  assert.equal(await asked(), 0); assert.equal((await facts()).saved, s0.saved, 'the page stores nothing');
  await next(); await title(NEXT, 'gradnext-ahead');
  // Her plan's next step is the plan's own decision. She answers it in the plan's own sheet, and the page is drawn again
  // from her plan: it shows a new next step.
  assert.equal(s0.next.id, MAIL.id, 'a founder who has decided nothing is first asked where her email will live'); assert.deepEqual(await rowIds(), [s0.next.id]);
  assert.ok((await flat()).includes(plain(B.next[0] + ' ' + s0.next.title)));
  await now().locator('[data-bp=plan-step][data-id="' + s0.next.id + '"]').click(); await sheet.locator('[data-ts=pick][data-value=other]').waitFor();
  await sheet.locator('[data-ts=pick][data-value=other]').click(); await shut();
  const s1 = await facts(); assert.ok(s1.next && s1.next.id !== s0.next.id, 'her plan moved on');
  await now().locator('[data-bp=plan-step][data-id="' + s1.next.id + '"]').waitFor(); assert.deepEqual(await rowIds(), [s1.next.id]); await look('gradnext-ahead-moved');
  assert.ok((await flat()).includes(plain(B.next[0] + ' ' + s1.next.title)), 'drawn again from her plan');
  assert.deepEqual(Object.keys((await program()).picks).sort(), ['q.cam'], 'the program saved no tap');
  const k3 = await kept();
  await next(); await title(THEN, 'gradthen-ahead');
  const then2 = await flat();
  assert.ok(then2.includes(plain(N.first[1])), 'no first recording is claimed for her'); assert.ok(then2.includes('Day 1 · Dec 3') && then2.includes('Today · Day 1'));
  const hello2 = await helloOf(); assert.match(hello2, /I’m planning my own practice\.$/);
  const said2 = [[L.labels[0], hello2], [L.labels[1], L.help[1]]].concat(N.rows);
  assert.deepEqual(await texts('.bp-vo p'), said2.map(r => plain(r[1])));
  await tap('Now record today’s'); await title(TRY, 'chal-47-ahead');
  assert.equal(await now().locator('#bp-modes [aria-pressed=true]').innerText(), 'Voice only', 'she said she’d rather not be on camera');
  assert.deepEqual(await now().locator('.bp-how li').allInnerTexts(), [N.solo[0], N.solo[1].replace('{tool}', 'voice recorder'), 'Come back and tap I did it.']);
  const chal2 = await flat(); assert.ok(chal2.includes(plain(N.solo[2])) && !chal2.includes('first one'), 'she is not asked to play a recording she never made');
  await tap('I’ll do it later'); await title(END, 'finish-47-later');
  assert.match(await now().innerText(), /Your challenge waits for you\./);
  const later = await program(); assert.deepEqual(later.chal.grad, {state: 'later'}); assert.deepEqual(Object.keys(later.picks).sort(), ['q.cam']);
  assert.equal(await kept(), k3, 'nothing in her plan is decided for her');
  await leave();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
  assert(!/\d\s?%|percent/i.test(words), 'no percentage and no rate anywhere in this lesson');
  assert(!/\$\s?\d/.test(words), 'no amount on any page of this lesson');
  assert(!/guarantee|discount|cheapest|giveaway|limited|certificate|congratulations/i.test(words), 'nothing is sold, promised or handed out');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try {
    if (!part || part === 'A') await walkA(browser);
    if (!part || part === 'B') await walkB(browser);
    if (!part || part === 'C') await walkC(browser);
    if (!part || part === 'D') await walkD(browser);
    if (!part || part === 'E') await walkE(browser);
    if (!part || part === 'F') await walkF(browser);
    if (!part || part === 'G') await walkG(browser);
    if (!part || part === 'H') await walkH(browser);
    if (!part || part === 'I') await walkI(browser);
    if (!part || part === 'J') await walkJ(browser);
    if (!part || part === 'K') await walkK(browser);
    if (!part || part === 'L') await walkL(browser);
    if (!part || part === 'M') await walkM(browser);
    if (!part || part === 'N') await walkN(browser);
    if (!part || part === 'O') await walkO(browser);
    if (!part || part === 'P') await walkP(browser);
    if (!part || part === 'Q') await walkQ(browser);
    if (!part || part === 'R') await walkR(browser);
    if (!part || part === 'S') await walkS(browser);
    if (!part || part === 'T') await walkT(browser);
    if (!part || part === 'U') await walkU(browser);
    if (!part || part === 'V') await walkV(browser);
    if (!part || part === 'W') await walkW(browser);
    if (!part || part === 'X') await walkX(browser);
    if (!part || part === 'Y') await walkY(browser);
    if (!part || part === 'Z') await walkZ(browser);
    if (!part || part === 'AA') await walkAA(browser);
    if (!part || part === 'AB') await walkAB(browser);
    if (!part || part === 'AC') await walkAC(browser);
    if (!part || part === 'AD') await walkAD(browser);
    if (!part || part === 'AE') await walkAE(browser);
    if (!part || part === 'AF') await walkAF(browser);
    if (!part || part === 'AG') await walkAG(browser);
    if (!part || part === 'AH') await walkAH(browser);
    console.log('program-303 ' + (part || 'A to AH') + ' passed at ' + width + ' px');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
