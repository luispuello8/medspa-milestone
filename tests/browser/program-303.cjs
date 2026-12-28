// Build 303: the 90-day program inside the companion (test site only). Real engine, real library, the customer's screens.
// Build 304: her program is kept in her plan by the engine's program part. These walks read it there, check what may
// leave her device, and that the notes Build 303 kept on the device move into her plan once.
// Build 305: Modules 03 and 06 can be played. Walk D plays them; the kind of space she picks is her plan's own decision.
// Build 306: Modules 07 and 08 can be played. Walk E plays them; the prices she saw near her stay on her device.
// Build 307: Modules 09 and 10 can be played. Walk F plays them; the look she picks is her plan's own decision, and her
// vision board is a picture made on her device.
// Build 308: Modules 11 and 12 can be played. Walk G plays them; her working name is her plan's own practice name, and
// her web address is saved by the app's own web address sheet.
// Seven walks, so they can run side by side: MM_PART=G (Modules 11 and 12), MM_PART=F (Modules 09 and 10), MM_PART=E (Modules 07 and 08), MM_PART=D (Modules 03 and 06), MM_PART=A (welcome, Module 01 and 02, My Path, My Business, the app without
// the program), MM_PART=B (Modules 04, 05, 23 and 32, with what Module 23 writes to her plan) and MM_PART=C (her own saved
// plan, the /ready shortcut, and the live addresses where the program never runs). Without MM_PART all seven run.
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
  const tap = async text => { await now().locator('button, a').filter({hasText: text}).first().click(); };
  const closed = () => page.locator('.bp-flow').waitFor({state: 'detached'});
  const dock = async name => { await page.locator('.c-nav button:visible').filter({hasText: name}).click(); };
  return {page, errors, seen, stage, now, look, title, tap, closed, dock};
}
const plan = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)).guide, PLAN);
// What would leave her device: the engine's own shareable copy of her plan.
const online = page => page.evaluate(key => window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide), PLAN);
const beside = page => page.evaluate(() => Object.keys(localStorage).filter(k => /^mm-program-(sample-)?v1$/.test(k)));

/* The welcome, her starting point, Module 01 and 02, My Path, My Business, and the app with the program off. */
async function walkA(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  assert.equal(await page.locator('.c-nav button:visible').count(), 3, 'the dock has three places');
  assert.deepEqual(await page.locator('.c-nav button:visible span').allTextContents(), ['Today', 'My Path', 'My Business']);
  assert.match(await stage.innerText(), /Before you’re ready\.[\s\S]*47 small modules[\s\S]*8 quick taps/, 'the welcome counts only the questions her plan cannot answer');
  await look('welcome');

  // Module 01: eight questions (her role and her opening date are already in her plan), one tap each.
  await stage.getByRole('button', {name: 'Start'}).click();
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
  await tap('Do my first challenge'); await title(/^Record a private introduction$/, 'challenge-01');
  assert.equal(await now().locator('[data-bp=chal-mode][data-id=voice]').getAttribute('aria-pressed'), 'true');
  assert.equal(await now().locator('#bp-cp').innerText(), 'Hi, I’m Emma.');
  assert.match(await now().innerText(), /Confidence challenge 1 of 47[\s\S]*voice recorder[\s\S]*This app doesn’t record or keep it/);
  await tap('Practice my lines'); await now().locator('.bp-phone.is-on').waitFor(); await tap('Stop');
  await tap('I did it'); await now().getByText(/Done on Dec 3\. Keep the file/).waitFor();
  await tap('Finish'); await title(/^Day 1 is done\.$/, 'finish-01');
  await tap('See my first module'); await closed();
  assert.match(await stage.innerText(), /Day 1 · Phase 1 · Discover yourself[\s\S]*Good [a-z]+, Emma[\s\S]*Module 02 of 47[\s\S]*Your challenge: explain why you want your own business/);
  await look('today');

  // It stays on after a reload, with no ?program in the address, and her place is kept.
  await page.goto(origin + '/companion?sample=1'); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 02 of 47/);

  // Module 02: three taps and one detail become her why, which she can change.
  await stage.getByRole('button', {name: 'Start'}).click();
  await title(/Before the name and the logo/, 'hook-02');
  assert.match(await now().innerText(), /Module 02 · Your dream, motivations and lifestyle/);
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
  assert.match(await now().innerText(), /Module 09[\s\S]*founder story[\s\S]*Module 18[\s\S]*Module 45/);
  await tap('Save to My Content'); await title(/^You know your why\.$/, 'finish-02');
  assert.match(await now().innerText(), /Your challenge waits for you/);
  await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  const biz = await stage.innerText();
  assert.match(biz, /My Content[\s\S]*Voice · Module 01[\s\S]*My own words now\.[\s\S]*My why[\s\S]*Saved for Module 18/);
  assert.match(biz, /Services[\s\S]*My Menu[\s\S]*Money[\s\S]*My Suite[\s\S]*My week and My Road/);
  await look('business');
  // Her post opens again from My Content, with her own words.
  await stage.locator('[data-bp=open-post]').click(); await title(/^We wrote your why\.$/, 'reopen-post');
  assert.equal(await now().locator('.bp-tx').first().innerText(), 'My own words now.');
  await tap('Done'); await closed();

  // My Path is the curriculum: 47 modules in six phases, the challenge under each, checkpoints and check-ins.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  const rows = await stage.locator('.bp-mods').innerText();
  assert.match(rows, /01 · Welcome, onboarding and personal assessment\s+Challenge: record a private introduction\s+Done/);
  assert.match(rows, /02 · Your dream, motivations and lifestyle\s+Challenge: explain why you want your own business\s+Challenge waiting/);
  assert.match(rows, /03 · Strengths, weaknesses and limiting beliefs\s+Challenge: identify something you’re afraid to do\s+Open ›/);
  assert.match(rows, /04 · Time management and organization[\s\S]*Open ›[\s\S]*06 · Exploring different business models\s+Challenge: explain your ideal working environment\s+Open ›[\s\S]*Coaching checkpoint[\s\S]*Tools you’ll meet: Google Drive/);
  await look('path');
  let modules = await stage.locator('.bp-mods > button[data-bp=lesson], .bp-mods > button:disabled').count();
  for (let k = 1; k < 6; k++) {
    await stage.locator('[data-bp=phase][data-id="' + k + '"]').click(); await stage.locator('[data-bp=phase][data-id="' + k + '"][aria-expanded=true]').waitFor();
    modules += await stage.locator('.bp-mods > button[data-bp=lesson], .bp-mods > button:disabled').count();
  }
  assert.equal(modules, 47, 'all 47 modules are on My Path');
  assert.match(await stage.innerText(), /47 · Graduation and personal reflection\s+Challenge: compare your first video with today’s/);
  assert.match(await stage.innerText(), /1 of 47 challenges done[\s\S]*Day 30 check-in[\s\S]*Day 60 check-in[\s\S]*Day 90 check-in[\s\S]*How your confidence grows/);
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
  assert.match(await stage.innerText(), /Module 03 of 47/);
  await dock('My Business'); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Voice · Module 01[\s\S]*My own words now\.[\s\S]*My why/);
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

/* Modules 04, 05, 23 and 32: a calendar file, an email, her facial from the real library, and a voiceover. */
async function walkB(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser';
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await page.evaluate(([key, day]) => localStorage.setItem(key, JSON.stringify({v: 1, startedOn: day, done: ['intro', 'why'], A: {cam: 'Fine', time: 'About 30 minutes a week', learn: 'Show me an example', fear: 'Money'}})), [NOTES, D]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 03 of 47/, 'a phone from Build 303 gets the new Module 03 next');
  // Those were Build 303's notes on the device. They are in her plan now, and the device copy is gone.
  await page.waitForFunction(key => !localStorage.getItem(key), NOTES);
  const moved = (await plan(page)).ext.program;
  assert.deepEqual(moved.done, ['intro', 'why']); assert.equal(moved.startedOn, D); assert.deepEqual(moved.picks, {'q.cam': 0, 'q.time': 1, 'q.learn': 0, 'q.fear': 3});
  // This walk is about Modules 04, 05, 23 and 32. Modules 03 and 06 (walk D), 07 and 08 (walk E), 09 and 10 (walk F) and 11 and 12 (walk G) have their own, so they are marked done here.
  await page.evaluate(() => { const h = window.MMCompanionHost, p = h.guide().program; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: p.startedOn, picks: p.picks, done: p.done.concat(['self', 'model', 'market', 'client', 'story', 'board', 'name', 'web'])}), true); });
  await page.reload(); await stage.waitFor(); assert.match(await stage.innerText(), /Module 04 of 47/);

  // Module 04: a day, a time and a real calendar file that repeats every week.
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/A small time you keep/, 'hook-04'); await tap('Let’s go');
  await title(/Which day is quietest/, 'time-1'); await tap('Sunday'); await title(/^What time\?$/, 'time-2'); await tap('After dinner');
  await title(/^Sunday is yours\.$/, 'held'); assert.equal(await now().locator('#bp-clock').inputValue(), '19:30');
  const [file] = await Promise.all([page.waitForEvent('download'), tap('Add it to my calendar')]);
  assert.equal(file.suggestedFilename(), 'my-20-minutes.ics');
  const ics = fs.readFileSync(await file.path(), 'utf8');
  assert.match(ics, /DTSTART:20261206T193000\r\nDURATION:PT20M\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:My 20 minutes/, 'the next Sunday, 7:30 PM, 20 minutes, weekly');
  await tap('Next'); await title(/^Document your first work session$/, 'challenge-04');
  assert.equal(await now().locator('#bp-modes').count(), 0, 'a photo has no camera or voice choice');
  await tap('I did it'); await tap('Finish'); await title(/^That time is yours\.$/, 'finish-04'); await tap('What’s next'); await closed();

  // Module 05: her license is in her plan, so that question is skipped. The email is hers to change and send.
  assert.match(await stage.innerText(), /Module 05 of 47/);
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/Don’t guess what you can offer/, 'hook-05'); await tap('Let’s go');
  await title(/Which service are you wondering about/, 'license-2'); await tap('Chemical peels');
  await title(/^Your email is ready\.$/, 'mail');
  const mail = await now().locator('#bp-mail').inputValue();
  assert.match(mail, /^Hello,\n\nI am a nurse practitioner and I am planning my own practice\.\n\n1\. Can I offer chemical peels\?[\s\S]*Thank you,\nEmma$/);
  assert.match(await now().locator('#bp-mailto').getAttribute('href'), /^mailto:\?subject=Question%20about%20chemical%20peels&body=Hello/);
  assert(!/\bmust\b|\brequired\b/i.test(await now().innerText()), 'the license step guides, it never orders');
  await tap('Next'); await title(/^Record something you learned$/, 'challenge-05');
  assert.equal(await now().locator('[data-bp=chal-mode][data-id=video]').getAttribute('aria-pressed'), 'true');
  await tap('I’ll do it later'); await title(/^Your question is ready\.$/, 'finish-05'); await tap('What’s next'); await closed();

  // Module 23: the real library, the facials in each bottle, keep one or several, and her collection in her plan.
  assert.match(await stage.innerText(), /Module 23 of 47/);
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/A cheaper bottle can cost you more/, 'hook-23');
  assert.match(await now().innerText(), /Module 23 · Product knowledge and professional brands/);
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

  // Module 32: what an EIN is, from the app's own EIN step, and a voiceover to read.
  await dock('Today'); await stage.waitFor(); assert.match(await stage.innerText(), /Module 32 of 47/);
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/It’s a tax number for your business/, 'hook-32'); await tap('Let’s go');
  await title(/set up your business with your state/, 'ein-1'); await tap('Not yet'); await title(/^Your EIN sheet$/, 'sheet');
  assert.match(await now().innerText(), /Not today[\s\S]*set it up with your state first[\s\S]*It’s free on IRS\.gov/);
  assert.match(await now().locator('.bp-src').getAttribute('href'), /^https:\/\/www\.irs\.gov\//);
  await tap('Now make it a voiceover'); await title(/^We wrote your voiceover\.$/, 'post-32');
  await tap('Play it'); await now().locator('#bp-pb').filter({hasText: 'Stop'}).waitFor(); await now().locator('#bp-pb').click(); await now().locator('#bp-pb').filter({hasText: 'Play again'}).waitFor();
  await tap('I like it'); await title(/^Create an educational voiceover$/, 'challenge-32');
  assert.equal(await now().locator('[data-bp=chal-mode][data-id=voice]').getAttribute('aria-pressed'), 'true');
  await tap('I did it'); await tap('Keep going'); await title(/^Post it when you’re ready\.$/, 'when-32'); await tap('Save to My Content');
  await title(/^You know what an EIN is\.$/, 'finish-32'); await tap('See My Path'); await closed(); await page.locator('[data-bp-view=path]').waitFor();
  await dock('Today'); await stage.getByText('You’ve done every module that’s open.').waitFor(); await look('all-done');
  // What Module 23 keeps of hers: how she uses her cleansers, the price she typed, the size of her own bottle.
  const end = (await plan(page)).ext.program, mine23 = Object.keys(end.vals).find(k => k.startsWith('my:'));
  assert.deepEqual(end.done, ['intro', 'why', 'self', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'time', 'lic', 'use', 'ein']);
  assert.deepEqual(end.use, {cleanser: {mode: 'one', ml: 5}, exfoliant: {mode: 'one'}}); assert.deepEqual(end.vals[CLEANSER], {p: 33}); assert.deepEqual(end.vals[mine23], {z: 200, u: 'ml'});
  assert.deepEqual(end.chal.time, {state: 'done', mode: 'photo', on: D}); assert.deepEqual(end.chal.lic, {state: 'later'}); assert.equal(end.chal.ein.mode, 'voice');
  assert.equal(end.picks.day, 0); assert.equal(end.picks.hr, 2); assert.equal(end.picks.svc, 1); assert.equal(end.picks.biz, 1); assert.match(end.words.mail, /^Hello,\n\nI am a nurse practitioner/);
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
  await stage.getByRole('button', {name: 'Start'}).click();
  for (let i = 0; i < 9; i++) { const q = await now().locator('h1').innerText(); assert.notEqual(q, 'What are you right now?'); await now().locator('.bp-opt').first().click(); if (i < 8) await now().locator('h1').filter({hasNotText: q}).waitFor(); }
  await title(/how we’ll do your 90 days/, 'own-plan'); assert.match(await now().innerText(), /Already in your plan: Esthetician\. We didn’t ask again/);
  await tap('Do my first challenge'); await title(/^Record a private introduction$/, 'own-challenge'); assert.equal(await now().locator('#bp-cp').innerText(), 'Hi, I’m Ana.');
  await tap('I’ll do it later'); await tap('See my first module'); await closed();
  // Module 23 from My Path: one kept bottle goes into her own plan, and nothing else in it changes.
  await dock('My Path'); await stage.locator('[data-bp=phase][data-id="3"]').click();
  await stage.locator('[data-bp=lesson][data-id=use]').click(); await title(/A cheaper bottle can cost you more/, 'own-hook-23'); await tap('Let’s go');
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

/* Modules 03 and 06 (Build 305). 03: her strengths card, where her path works on the hard part, and the thing she is afraid
   to do. 06: the kinds of space, which are her plan's own decision, so a pick here is the pick My Foundation shows. */
async function walkD(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  const SPACE = 'dec:space-type';
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has done Modules 01 and 02, and her plan has no kind of space yet.
  await page.evaluate(([day, id]) => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(h.G.reopenDecision(plan, id, day), h.knowledge, {startedOn: day, done: ['intro', 'why'], picks: {'q.cam': 0}}), true); }, [D, SPACE]);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Module 03 of 47[\s\S]*Name what you bring, and what scares you[\s\S]*Your challenge: identify something you’re afraid to do/);
  await look('today-03');

  // Module 03: up to three strengths, the hard part, the doubt.
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/You already have more than you think/, 'hook-03'); await tap('Let’s go');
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
  await tap('Make it a post'); await title(/^We made your strengths card\.$/, 'post-03');
  assert.deepEqual(await now().locator('.bp-tx').allInnerTexts(), ['Three things I’m bringing to my treatment room.', 'People feel at ease around me.', 'I stay calm when it gets busy.', 'I keep going when it gets hard.', 'One thing I’m still working on: being on camera.', 'I’m learning as I go. Come with me.']);
  await tap('I like it');
  await title(/^What are you afraid to do\?$/, 'afraid'); await tap('Say my price out loud');
  await title(/^Identify something you’re afraid to do$/, 'challenge-03');
  assert.match(await now().innerText(), /Confidence challenge 3 of 47[\s\S]*Your path comes back to it in Module 28\./);
  assert.equal(await now().locator('#bp-cp').innerText(), 'Something I’m afraid to do: say my price out loud.');
  await tap('I did it'); await tap('Keep going'); await title(/^Don’t post this one yet\.$/, 'when-03');
  assert.match(await now().innerText(), /Module 09 · Days 15 to 30[\s\S]*Module 21 · Days 31 to 45/);
  await tap('Save to My Content'); await title(/^You named it\.$/, 'finish-03'); await tap('What’s next'); await closed();
  assert.match(await stage.innerText(), /Module 04 of 47/, 'Today moves on');
  const three = (await plan(page)).ext.program;
  assert.deepEqual(three.done, ['intro', 'why', 'self']);
  assert.deepEqual([three.picks.good1, three.picks.good2, three.picks.good3, three.picks.hard, three.picks.belief, three.picks.afraid], [0, 3, 5, 0, 0, 2], 'her taps, as positions');
  assert.deepEqual(three.chal.self, {state: 'done', mode: 'video', on: D}); assert.equal(three.posts.self.lines.length, 6);
  assert.deepEqual((await online(page)).ext.program.posts.self, {tone: 0, aud: 0}, 'the words of her card stay on her device');

  // Module 06: the plan's own three kinds of space, and a room at home.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await stage.locator('[data-bp=lesson][data-id=model]').click(); await title(/You don’t have to sign anything to picture it/, 'hook-06'); await tap('Let’s go');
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
  assert.match(await now().innerText(), /Module 35 · Days 61 to 75[\s\S]*Module 36 · Days 61 to 75[\s\S]*Module 37 · Days 61 to 75/);
  await tap('Save to My Content'); await title(/^You can picture it\.$/, 'finish-06'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /What I bring\s+Saved for later on your path[\s\S]*Where I’ll work/); await look('business-after-06');
  const six = (await plan(page)).ext.program;
  assert.deepEqual(six.done, ['intro', 'why', 'self', 'model']); assert.equal(six.picks.room, 1); assert.deepEqual(six.chal.model, {state: 'later'});
  assert(!Object.keys(six.picks).some(k => /space|lean|kind/.test(k)), 'the kind of space is kept once, in her plan’s decision');

  // Coming back with nothing decided: Still exploring moves on and writes nothing.
  await page.evaluate(([day, id]) => { const h = window.MMCompanionHost; h.change(plan => h.G.reopenDecision(plan, id, day), true); }, [D, SPACE]);
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  await stage.locator('[data-bp=lesson][data-id=model]').click(); await title(/You don’t have to sign anything to picture it/, 'hook-06-again'); await tap('Let’s go');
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

/* Modules 07 and 08 (Build 306). 07: three places she looks up become her market card. Every number on it is one she
   typed, it stays on her device, and her post names no place and no price. 08: four taps become her client card; the
   group is the one she pictured in Module 02, so she is asked once. */
async function walkE(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Phase 1. In Module 02 she pictured busy moms.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: day, done: ['intro', 'why', 'self', 'time', 'lic', 'model'], picks: {'q.cam': 0, who: 1}}), true); }, D);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Phase 2 · Build your identity[\s\S]*Module 07 of 47[\s\S]*See what’s already near you[\s\S]*Your challenge: capture research B-roll/);
  await look('today-07');
  const mine = await page.evaluate(() => (window.MMCompanionHost.guide().vision.offerings || []).find(o => o.kind === 'treatment' && o.amount > 0 && o.name) || null);

  // Module 07. She looks, then types what she saw. The search she opens carries nothing of hers.
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/You’re looking for the gap/, 'hook-07');
  assert.match(await now().innerText(), /Module 07 · Market and competitor research[\s\S]*Then your challenge: capture research B-roll/);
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
  assert.match(card, /The gap you could fill[\s\S]*A face and a story\s+You can let people meet you first\. Module 09 · Write your founder story[\s\S]*Prices shown up front\s+You can show yours\. Module 26 · Building a service menu/);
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
  assert.match(await now().innerText(), /Module 17 · Days 31 to 45[\s\S]*Module 19 · Days 31 to 45[\s\S]*Module 28 · Days 46 to 60/);
  await tap('Save to My Content'); await title(/^You’ve seen what’s out there\.$/, 'finish-07'); await tap('What’s next'); await closed();
  // What her plan keeps: the taps as positions, and the prices as her own words, which never leave her device.
  const seven = (await plan(page)).ext.program;
  assert.deepEqual(seven.words, {m1: '65', m2: '120', m3: '85'});
  assert.deepEqual([seven.picks.best, seven.picks.gap1, seven.picks.gap2, seven.picks.gap3], [3, 3, 0, undefined]);
  assert.deepEqual(seven.chal.market, {state: 'done', mode: 'video', on: D});
  const out7 = (await online(page)).ext.program;
  assert(!('words' in out7), 'the prices she saw stay on her device'); assert.deepEqual(out7.posts.market, {tone: 0, aud: 0});

  // Module 08. The group from Module 02 is already there.
  assert.match(await stage.innerText(), /Module 08 of 47[\s\S]*Picture the person you’re for[\s\S]*Your challenge: describe who you want to help/);
  await look('today-08');
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/Start with one person/, 'hook-08'); await tap('Let’s go');
  await title(/^Who do you most want to help\?$/, 'who');
  assert.match(await now().innerText(), /In Module 02 you pictured busy moms\. Keep them, or pick another\./);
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
  assert.match(await now().innerText(), /Module 09 · Days 15 to 30[\s\S]*Module 16 · Days 31 to 45[\s\S]*Module 43 · Days 76 to 90/);
  await tap('Save to My Content'); await title(/^You know who you’re for\.$/, 'finish-08'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Video · Module 07[\s\S]*Research day\s+Saved for later on your path[\s\S]*Who I help\s+Saved for later on your path/); await look('business-after-08');
  const eight = (await plan(page)).ext.program;
  assert.deepEqual(eight.done, ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client']);
  assert.deepEqual([eight.picks.who, eight.picks.want, eight.picks.stop, eight.picks.where], [1, 2, 1, 3]); assert.deepEqual(eight.chal.client, {state: 'later'});

  // My Path: Phase 2 shows two modules done or waiting, and the rest still closed.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  if (!await stage.locator('[data-bp=lesson][data-id=client]').count()) await stage.locator('[data-bp=phase][data-id="1"]').click();   // open already when her next module is in this phase
  await stage.locator('[data-bp=lesson][data-id=client]').waitFor(); await look('path-phase-2');
  assert.match(await stage.innerText(), /07 · Market and competitor research\s+Challenge: capture research B-roll\s+Done[\s\S]*08 · Identifying your ideal customer\s+Challenge: describe who you want to help\s+Challenge waiting/);
  assert.equal(await stage.locator('[data-bp=lesson]').count(), 6, 'only the six modules that can be played open in this phase');

  // Another person: a teenager is a "they", and the card says so.
  await stage.locator('[data-bp=lesson][data-id=client]').click(); await title(/Start with one person/, 'hook-08-again'); await tap('Let’s go');
  await title(/^Who do you most want to help\?$/, 'who-again'); await tap('Teens with breakouts');
  await title(/What do they want most/, 'want-again'); await tap('Calmer, clearer skin');
  await title(/What stops them from booking/, 'stop-again'); await tap('They feel embarrassed');
  await title(/Where do they spend their time/, 'where-again'); await tap('TikTok');
  await title(/^Meet your client\.$/, 'client-card-teen');
  assert.match(await now().innerText(), /A teenager who’s tired of hiding their skin\.\s+✓\s+They want to stop thinking about their skin all day\.\s+✓\s+What gets in the way: feeling embarrassed\.\s+✓\s+Show up on TikTok first\.[\s\S]*“Nobody is judging your skin here\.”/);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // Module 07 again, with the prices taken out: the card says so and shows no number.
  await stage.locator('[data-bp=lesson][data-id=market]').click(); await title(/You’re looking for the gap/, 'hook-07-again'); await tap('Let’s go');
  await title(/^Look at three places near you\.$/, 'look-again');
  assert.equal(await now().locator('[data-bp-m=m2]').inputValue(), '120', 'her prices are still there');
  for (const k of ['m1', 'm2', 'm3']) await now().locator('[data-bp-m=' + k + ']').fill('');
  await tap('Next'); await title(/What did the best one do well/, 'best-again'); await tap('I knew the price right away');
  await title(/What didn’t you see anywhere/, 'gap-again'); await tap('Next'); await title(/^Your market card$/, 'market-card-empty');
  const empty = await now().innerText();
  assert.match(empty, /No prices yet\. Open this module again when you’ve looked, and add them\./);
  assert(!/on your menu/.test(empty) && !/\$\d/.test(empty), 'no number is shown that she did not type');
  assert.equal((await plan(page)).ext.program.words, undefined, 'the boxes she cleared are gone from her plan');
  await page.locator('.bp-flow .c-x').click(); await closed();

  // With a priced treatment on her menu, the card places her own price beside what she saw. It is read, never asked.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setOffering(plan, h.knowledge, {name: 'Classic Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], minutes: 60, amount: 80, status: 'ready'}, day), true); }, D);
  await page.reload(); await stage.waitFor(); await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  if (!await stage.locator('[data-bp=lesson][data-id=market]').count()) await stage.locator('[data-bp=phase][data-id="1"]').click();
  await stage.locator('[data-bp=lesson][data-id=market]').click(); await title(/You’re looking for the gap/, 'hook-07-menu'); await tap('Let’s go');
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

/* Modules 09 and 10 (Build 307). 09: two taps, plus what she said in Modules 02, 03 and 08, become her one line and her
   founder story. 10: the look she taps is her plan's own decision (the Branding screen's), and her vision board is
   saved as a picture that is drawn on her device. */
async function walkF(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Modules 01 to 08: her why and her own detail, two strengths, the gap she saw, and who she is for.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: day, done: ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client'],
    picks: {'q.cam': 0, pull: 2, who: 1, good1: 0, good2: 3, gap1: 3, want: 2, stop: 1, where: 3}, words: {det: 'I do my sister’s skin at the kitchen table'}}), true); }, D);
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Phase 2 · Build your identity[\s\S]*Module 09 of 47[\s\S]*Say what you do in one line[\s\S]*Your challenge: write your founder story/);
  await look('today-09');
  const role = await page.evaluate(() => (window.MMCompanionHost.guide().profile || {}).role || ''), name = await page.evaluate(() => window.MMCompanionHost.guide().practiceName || '');
  const stageLine = ['esthetician', 'rn', 'np', 'md', 'pa'].includes(role) ? 'I have my license. Now I’m building the rest.' : 'I’m not open yet. I’m building it one step at a time.';

  // Module 09. Two taps. The gap she saw in Module 07 is offered back to her, and nothing is typed.
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/One clear line beats ten clever ones/, 'hook-09');
  assert.match(await now().innerText(), /Module 09 · Brand positioning and messaging[\s\S]*Then your challenge: write your founder story/);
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
  // Her story is her own answers in order: her detail from Module 02, a strength from Module 03, her line, and where she is.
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
  assert.match(await now().innerText(), /Module 15 · Days 31 to 45[\s\S]*Module 20 · Days 31 to 45[\s\S]*Module 45 · Days 76 to 90/);
  await tap('Save to My Content'); await title(/^You have your story\.$/, 'finish-09'); await tap('What’s next'); await closed();
  const nine = (await plan(page)).ext.program;
  assert.deepEqual([nine.picks.diff, nine.picks.leave], [0, 1]); assert.deepEqual(nine.chal.story, {state: 'done', mode: 'video', on: D});
  assert.equal(nine.posts.story.lines.length, 7, 'her story is kept on her device');
  const out9 = (await online(page)).ext.program;
  assert(!('words' in out9), 'her own detail stays on her device'); assert.deepEqual(out9.posts.story, {tone: 0, aud: 0});

  // Module 10. The three looks are her plan's own. Still exploring writes nothing.
  assert.match(await stage.innerText(), /Module 10 of 47[\s\S]*Find your look and feel[\s\S]*Your challenge: create a vision board/);
  await look('today-10');
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/Before the logo, find the feeling/, 'hook-10'); await tap('Let’s go');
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
  assert.match(await now().innerText(), /Module 14 · Days 15 to 30[\s\S]*Module 17 · Days 31 to 45[\s\S]*Module 37 · Days 61 to 75/);
  await tap('Save to My Content'); await title(/^You can see it now\.$/, 'finish-10'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /Video · Module 09[\s\S]*Photo · Module 10[\s\S]*My founder story\s+Saved for later on your path[\s\S]*My look\s+Saved for later on your path/); await look('business-after-10');
  const ten = (await plan(page)).ext.program;
  assert.deepEqual(ten.done, ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board']);
  assert.deepEqual([ten.picks.word1, ten.picks.word2, ten.picks.word3, ten.picks.pic1, ten.picks.pic2, ten.picks.pic3], [0, 1, 2, 0, 1, 4]); assert.deepEqual(ten.chal.board, {state: 'done', mode: 'photo', on: D});
  assert(!Object.keys(ten.picks).some(k => /feel|look|color/.test(k)), 'her look is kept once, in her plan’s decision');

  // My Path: four of Phase 2 are done, and the next four still wait, closed.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  if (!await stage.locator('[data-bp=lesson][data-id=board]').count()) await stage.locator('[data-bp=phase][data-id="1"]').click();
  await stage.locator('[data-bp=lesson][data-id=board]').waitFor(); await look('path-phase-2');
  assert.match(await stage.innerText(), /09 · Brand positioning and messaging\s+Challenge: write your founder story\s+Done[\s\S]*10 · Brand personality and inspiration\s+Challenge: create a vision board\s+Done/);
  assert.equal(await stage.locator('[data-bp=lesson]').count(), 6);

  // Module 10 again: she changes her mind. The plan's decision changes, and her board follows.
  await stage.locator('[data-bp=lesson][data-id=board]').click(); await title(/Before the logo, find the feeling/, 'hook-10-again'); await tap('Let’s go');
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
  if (!await stage.locator('[data-bp=lesson][data-id=board]').count()) await stage.locator('[data-bp=phase][data-id="1"]').click();
  await stage.locator('[data-bp=lesson][data-id=board]').click(); await title(/Before the logo, find the feeling/, 'hook-10-own'); await tap('Let’s go');
  await title(/^How should your business feel\?$/, 'feel-own');
  assert.match(await now().innerText(), /Your plan has your own colors\. Keep them, or tap a look\.[\s\S]*Your own colors\s+From your Branding screen/);
  assert.equal(await now().locator('.bp-kind[data-kind=own] .bp-sw i').count(), 3); assert.equal(await now().locator('.bp-kind.is-on').count(), 1);
  await tap('Next'); await title(/^Pick three words for your brand\.$/, 'words-own'); await tap('Next'); await title(/^Pick three pictures that feel right\.$/, 'pictures-own'); await tap('Next');
  await title(/^Your vision board$/, 'board-own');
  assert.equal(await now().locator('#bp-board .bp-sw i').count(), 3); assert.equal(await now().locator('#bp-board').getAttribute('style'), null, 'her own colors are shown, never used to paint the board');
  assert.equal(await now().locator('#bp-board small').count(), name ? 1 : 0);
  await page.locator('.bp-flow .c-x').click(); await closed();

  // Module 09 with nothing before it: no why, no strength and no group are invented. The story is shorter, and still hers.
  await page.evaluate(day => { const h = window.MMCompanionHost; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: day, done: ['intro'], picks: {'q.cam': 0}}), true); }, D);
  await page.reload(); await stage.waitFor(); await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  if (!await stage.locator('[data-bp=lesson][data-id=story]').count()) await stage.locator('[data-bp=phase][data-id="1"]').click();
  await stage.locator('[data-bp=lesson][data-id=story]').click(); await title(/One clear line beats ten clever ones/, 'hook-09-bare'); await tap('Let’s go');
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

/* Modules 11 and 12: her name, tried on her things and kept in her plan's own practice name; then her name online,
   with ideas made from it and the app's own web address sheet. Nothing is looked up, and nothing is said to be free. */
async function walkG(browser) {
  const {page, errors, seen, stage, now, look, title, tap, closed, dock} = await open(browser);
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  // She has finished Modules 01 to 10: who she is for, how people should feel, her look (her plan's own decision) and her three words.
  const seed = (done, picks, name) => page.evaluate(([day, done, picks, name]) => { const h = window.MMCompanionHost, K = h.knowledge;
    h.change(plan => h.G.setProgram(h.G.setBlank(h.G.choose(plan, K, 'dec:brand-feel', 'luxe', day), K, 'practice_name', name), K, {startedOn: day, done, picks}), true); }, [D, done, picks, name]);
  const TEN = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board'];
  await seed(TEN, {'q.cam': 0, who: 1, diff: 0, leave: 1, word1: 0, word2: 1, word3: 2}, '');
  await page.reload(); await stage.waitFor();
  assert.match(await stage.innerText(), /Phase 2 · Build your identity[\s\S]*Module 11 of 47[\s\S]*Try a name on[\s\S]*Your challenge: document the naming process/);
  await look('today-11');
  const first = await page.evaluate(() => window.MMCompanionHost.firstName());
  const skin = await page.evaluate(() => { const s = window.MMCompanionHost.answers().services || []; return !s.length || s.includes('skin'); }), what = skin ? 'Skin' : 'Aesthetics';
  assert.ok(first, 'the sample founder has a first name'); assert.equal(await page.evaluate(() => window.MMCompanionHost.guide().practiceName), '', 'her plan has no name yet');
  const openModule = async id => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); if (!await stage.locator('[data-bp=lesson][data-id=' + id + ']').count()) await stage.locator('[data-bp=phase][data-id="1"]').click(); await stage.locator('[data-bp=lesson][data-id=' + id + ']').click(); };

  // Module 11. One tap for the kind of name, then she types her own. The starts are made from her own three words.
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/A good name is easy to say and easy to spell/, 'hook-11');
  assert.match(await now().innerText(), /Module 11 · Naming your business[\s\S]*Then your challenge: document the naming process/);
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

  // Each name on her menu (in the look from her plan), on a profile (with her line from Module 09) and on a sign.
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
  assert.match(await now().innerText(), /Module 12 · Days 15 to 30[\s\S]*Module 15 · Days 31 to 45[\s\S]*Module 45 · Days 76 to 90[\s\S]*Posting names\?\s+Do Module 12 first, so the web address and the handle are in your name\./);
  await tap('Save to My Content'); await title(/^It has a name to try\.$/, 'finish-11'); await tap('What’s next'); await closed();
  const eleven = (await plan(page)).ext.program;
  assert.equal(eleven.picks.nstyle, 1); assert.deepEqual(eleven.chal.name, {state: 'done', mode: 'video', on: D});
  assert.deepEqual(Object.keys(eleven.words).sort(), ['nm1', 'nm2', 'nm3']); assert.equal(eleven.words.nm2, 'Glow & Co. Skin');
  assert.equal(eleven.posts.name.lines.length, 7, 'her naming post is kept on her device');
  const out11 = await online(page);
  assert(!('words' in out11.ext.program), 'the names she typed stay on her device'); assert(!('practice_name' in out11.blanks), 'and so does her working name');
  assert.deepEqual(out11.ext.program.posts.name, {tone: 0, aud: 0});

  // Module 12. Her name is in her plan, so she is not asked again. The ideas are her own name, spelled small.
  assert.match(await stage.innerText(), /Module 12 of 47[\s\S]*Line up your name online[\s\S]*Your challenge: record your first voiceover/);
  await look('today-12');
  await stage.getByRole('button', {name: 'Start'}).click(); await title(/Get your name online before you print it anywhere/, 'hook-12');
  assert.match(await now().innerText(), /Module 12 · Domains, handles and digital ownership[\s\S]*Then your challenge: record your first voiceover/);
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
  assert.match(mine, /When someone helps you\s+✓\s+They sign in as you\. They don’t open the account in their own name\.\s+✓\s+You keep the login\. Change the password when the work is done\.\s+✓\s+A password never goes in a text or a note\. Module 13 gives it a safe place\./);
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
  assert.match(await now().innerText(), /Module 13 · Days 15 to 30[\s\S]*Module 15 · Days 31 to 45[\s\S]*Module 41 · Days 76 to 90[\s\S]*Want to post it sooner\?/);
  await tap('Save to My Content'); await title(/^You know what’s yours to own\.$/, 'finish-12'); await tap('See My Business'); await closed(); await page.locator('[data-bp-view=business]').waitFor();
  assert.match(await stage.innerText(), /My Business\s+Glow & Co\. Skin[\s\S]*Video · Module 11[\s\S]*Voice · Module 12[\s\S]*Help me pick a name\s+Saved for later on your path[\s\S]*My first voiceover\s+Saved for later on your path/); await look('business-after-12');
  const twelve = (await plan(page)).ext.program;
  assert.deepEqual(twelve.done, TEN.concat(['name', 'web'])); assert.deepEqual(twelve.chal.web, {state: 'done', mode: 'voice', on: D});
  assert.deepEqual(Object.keys(twelve.picks).filter(k => !/^(q\.cam|who|diff|leave|word[123]|nstyle)$/.test(k)), [], 'Module 12 keeps no answer of its own');
  // My Path: six of Phase 2 can be played, and her first voiceover lights the ladder.
  await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor();
  if (!await stage.locator('[data-bp=lesson][data-id=web]').count()) await stage.locator('[data-bp=phase][data-id="1"]').click();
  await stage.locator('[data-bp=lesson][data-id=web]').waitFor(); await look('path-phase-2');
  assert.match(await stage.innerText(), /11 · Naming your business\s+Challenge: document the naming process\s+Done[\s\S]*12 · Domains, handles and digital ownership\s+Challenge: record your first voiceover\s+Done/);
  assert.equal(await stage.locator('[data-bp=lesson]').count(), 6);
  assert.equal(await stage.locator('.bp-ladder .is-on').filter({hasText: 'Module 12 · Your first voiceover'}).count(), 1);

  // A founder whose plan already has a name: Module 11 starts from it and never asks again.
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
  assert.match(await now().locator('.bp-try.is-profile').innerText(), /Your one line goes here\./, 'no line is invented before Module 09');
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
  // Module 12 with no name: she types one here. The ideas follow as she types, accents and all, and nothing reaches her plan.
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
  assert.equal(bare.blanks.practice_name, undefined, 'Module 12 never names her business'); assert.equal(bare.ext.program.words.nm1, 'Café Élan');
  await page.locator('.bp-flow .c-x').click(); await closed();

  assert.deepEqual(errors, [], 'no script errors');
  const words = seen.join('\n');
  assert(!words.includes('\u2014'), 'no em dashes in the words she reads');
  assert(!/\bmust\b|\brequired\b/i.test(words), 'a guide, never an order');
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
    console.log('program-303 ' + (part || 'A to G') + ' passed at ' + width + ' px');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
