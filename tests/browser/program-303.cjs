// Build 303: the 90-day program inside the companion (test site only). Real engine, real library, the customer's screens.
// Build 304: her program is kept in her plan by the engine's program part. These walks read it there, check what may
// leave her device, and that the notes Build 303 kept on the device move into her plan once.
// Build 305: Modules 03 and 06 can be played. Walk D plays them; the kind of space she picks is her plan's own decision.
// Four walks, so they can run side by side: MM_PART=D (Modules 03 and 06), MM_PART=A (welcome, Module 01 and 02, My Path, My Business, the app without
// the program), MM_PART=B (Modules 04, 05, 23 and 32, with what Module 23 writes to her plan) and MM_PART=C (her own saved
// plan, the /ready shortcut, and the live addresses where the program never runs). Without MM_PART all four run.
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
  // This walk is about Modules 04, 05, 23 and 32. Modules 03 and 06 have their own (walk D), so they are marked done here.
  await page.evaluate(() => { const h = window.MMCompanionHost, p = h.guide().program; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: p.startedOn, picks: p.picks, done: p.done.concat(['self', 'model'])}), true); });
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
  assert.deepEqual(end.done, ['intro', 'why', 'self', 'model', 'time', 'lic', 'use', 'ein']);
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

(async () => {
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try {
    if (!part || part === 'A') await walkA(browser);
    if (!part || part === 'B') await walkB(browser);
    if (!part || part === 'C') await walkC(browser);
    if (!part || part === 'D') await walkD(browser);
    console.log('program-303 ' + (part || 'A+B+C+D') + ' passed at ' + width + ' px');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
