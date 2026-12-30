// Build 348 (test site only): Module 1 after the founder's review of December 29, 2026.
// One founder plays Lessons 03 and 04 and sets every challenge aside:
//   - Lesson 03: her strengths card stays private. No post is made, and no "when to post" page is shown.
//   - Lesson 04: her own day, start time and length (30, then 60, then her own 75 minutes), the family time she
//     protects, and a calendar file that carries her length.
//   - The candle screen: her three saved answers, "4 of 4 lessons done", and "Optional challenges 0 of 4 done".
//     One challenge done later reads "1 of 4 done". A challenge set aside is never counted as done.
// MM_WIDTH (375 by default), MM_SHOT_DIR for pictures, MM_ORIGIN to walk a real site, PLAYWRIGHT_MODULE, PW_CHANNEL.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const width = Number(process.env.MM_WIDTH) || 375, shots = process.env.MM_SHOT_DIR, folder = path.resolve(__dirname, '../../public');
const real = process.env.MM_ORIGIN || '', origin = real || 'https://companion.test', D = '2026-12-03';
const PLAN = 'mm-companion-sample-v2';

(async () => {
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  try {
    const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', acceptDownloads: true}), errors = [], seen = [];
    page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(real ? 20000 : 9000);
    await page.clock.setFixedTime(new Date(D + 'T17:00:00Z'));
    if (!real) await page.route('**/*', r => {
      const url = new URL(r.request().url()); if (url.origin !== origin) return r.abort();
      if (url.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(folder, url.pathname === '/companion' ? 'companion.html' : url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    const stage = page.locator('#stage .bp-page');
    const now = () => page.locator('.bp-flow:not(.is-closing) .c-flow-body > .c-page').last();
    let shot = 0;
    const look = async name => {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ' fits ' + width + ' px without sideways scrolling');
      seen.push(await page.evaluate(() => document.body.innerText));
      if (shots) await page.screenshot({path: path.join(shots, width + '-' + String(++shot).padStart(2, '0') + '-' + name + '.png')});
    };
    const title = async (re, name) => { await now().locator('h1').filter({hasText: re}).waitFor(); await look(name); };
    const tap = async text => { await now().locator('button, a').filter({hasText: text}).first().click(); };
    const closed = () => page.locator('.bp-flow').waitFor({state: 'detached'});
    const dock = async name => { await page.locator('.c-nav button:visible').filter({hasText: name}).click(); };
    const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); };
    const program = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).guide.ext.program, PLAN);
    const online = () => page.evaluate(key => JSON.stringify(window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide)), PLAN);
    const lit = () => stage.locator('.bp-flames svg[aria-label$=", done"]').count();
    const plan = () => now().locator('.bp-plan').innerText();
    const pressed = sel => now().locator(sel + '[aria-pressed=true]').waitFor();
    const focused = () => page.evaluate(() => { const a = document.activeElement; return a ? (a.dataset.bp || '') + ':' + (a.dataset.id || '') : ''; });

    // She has done Lessons 01 and 02, and set both challenges aside. Her reason is "I want something of my own".
    await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
    await page.evaluate(day => { const h = window.MMCompanionHost; h.change(p => h.G.setProgram(p, h.knowledge, {startedOn: day, picks: {'q.cam': 0, pull: 3}, done: ['intro', 'why'], chal: {intro: {state: 'later'}, why: {state: 'later'}}}), true); }, D);
    await page.reload(); await stage.waitFor();
    assert.match(await stage.innerText(), /Module 1 of 12 · Discover yourself[\s\S]*Lesson 03 of 47/);

    // 1. Lesson 03: the card is hers. "Keep it in my plan" goes straight on. No post, no "when to post".
    await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/You already have more than you think/, 'lesson-03'); await tap('Let’s go');
    await title(/What are you already good at/, 'lesson-03-good');
    for (const x of ['I’m good with people', 'I stay calm', 'I don’t give up']) await now().locator('.bp-opt').filter({hasText: x}).click();
    await tap('Next'); await title(/What do you put off because it feels hard/, 'lesson-03-hard'); await tap('Being on camera');
    await title(/What does the doubt in your head say/, 'lesson-03-doubt'); await tap('I’m not ready');
    await title(/^Here’s what you bring\.$/, 'lesson-03-private');
    assert.match(await now().innerText(), /Here’s what you bring\.\s+And what we do with the hard parts\.\s+Private reflection[\s\S]*Your strengths[\s\S]*Saved in your plan\. You decide what to share\./);
    assert.match(await now().locator('.bp-foot').innerText(), /^Keep it in my plan\s+Create an optional post$/);
    assert.ok(!/Make it a post/.test(await now().innerText()), 'the post is no longer the only way on');
    await tap('Keep it in my plan');
    await title(/^What are you afraid to do\?$/, 'lesson-03-afraid'); await tap('Say my price out loud');
    await title(/^Identify something you’re afraid to do$/, 'lesson-03-challenge'); await tap('I’ll do it later');
    await title(/^You named it\.$/, 'lesson-03-done');
    assert.match(await now().innerText(), /Lesson 03 of 47[\s\S]*Your challenge waits for you\. No rush\./);
    let p = await program();
    assert.ok(p.done.includes('self')); assert.equal(p.chal.self.state, 'later'); assert.equal((p.posts || {}).self, undefined, 'no post was made from her private card');
    assert.ok(!seen.some(x => /We made your strengths card|Don’t post this one yet|Saved in My Content/.test(x)), 'she never saw a post screen');
    await tap('What’s next'); await closed();

    // 2. Lesson 04: her day, her start time, her own length.
    await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/A small time you keep/, 'lesson-04'); await tap('Let’s go');
    await title(/^Make time\s+your way\.$/, 'lesson-04-empty');
    assert.match(await now().innerText(), /Pick a weekly time to work on your business\. You can change it anytime\.[\s\S]*Choose a day\s+Mon\s+Tue\s+Wed\s+Thu\s+Fri\s+Sat\s+Sun[\s\S]*Start time[\s\S]*Length in minutes[\s\S]*15 min\s+30 min\s+60 min\s+Custom[\s\S]*Tap a day to start\.[\s\S]*Time I’m protecting/i);
    assert.ok(await now().locator('.bp-foot .bp-btn').isDisabled(), 'her plan waits for a day');
    assert.equal(await now().locator('#bp-clock').inputValue(), '19:30'); assert.equal(await now().locator('#bp-len').innerText(), '30');
    await now().locator('[data-bp=t-day][data-id="0"]').click(); await pressed('[data-bp=t-day][data-id="0"]');
    assert.equal(await now().locator('[data-bp=t-day][aria-pressed=true]').count(), 1); assert.equal(await focused(), 't-day:0', 'the tapped day keeps the focus');
    assert.match(await plan(), /^Every Sunday\s+7:30 PM to 8:00 PM\s+30 minutes · Business planning$/i);
    assert.ok(await now().locator('.bp-foot .bp-btn').isEnabled()); await pressed('[data-bp=t-set][data-id="30"]');
    await now().locator('[data-bp=t-set][data-id="60"]').click(); await pressed('[data-bp=t-set][data-id="60"]');
    assert.match(await plan(), /7:30 PM to 8:30 PM\s+1 hour · Business planning/);
    // Her own length: Custom, then five minutes at a time.
    await now().locator('[data-bp=t-set][data-id="0"]').click(); await pressed('[data-bp=t-set][data-id="0"]');
    assert.equal(await now().locator('[data-bp=t-set][aria-pressed=true]').count(), 1, 'Custom is the one that is on');
    for (const want of ['65', '70', '75']) { await now().locator('[data-bp=t-len][data-id="5"]').click(); await now().locator('#bp-len').filter({hasText: want}).waitFor(); }
    assert.equal(await focused(), 't-len:5', 'the plus keeps the focus, tap after tap');
    assert.match(await plan(), /^Every Sunday\s+7:30 PM to 8:45 PM\s+1 hour 15 minutes · Business planning$/i);
    await now().locator('#bp-clock').fill('18:00'); await now().locator('.bp-plan').filter({hasText: '6:00 PM to 7:15 PM'}).waitFor();
    await now().locator('#bp-clock').fill('19:30'); await now().locator('.bp-plan').filter({hasText: '7:30 PM to 8:45 PM'}).waitFor();
    await now().locator('#bp-protect').fill('Sunday breakfast with my kids.');
    await look('lesson-04-plan');
    const [file] = await Promise.all([page.waitForEvent('download'), tap('Save and add to calendar')]);
    assert.equal(file.suggestedFilename(), 'my-business-time.ics');
    if (!real) assert.match(fs.readFileSync(await file.path(), 'utf8'), /DTSTART:20261206T193000\r\nDURATION:PT75M\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:My business time/, 'the next Sunday, 7:30 PM, her 75 minutes, weekly');
    assert.match(await now().locator('.bp-foot').innerText(), /^Next\s+Make the file again$/);
    await tap('Next'); await title(/^Document your first work session$/, 'lesson-04-challenge'); await tap('I’ll do it later');
    await title(/^That time is yours\.$/, 'lesson-04-done'); await tap('What’s next');

    // 3. The candle: what is saved, and the four challenges she set aside, counted as open.
    await title(/Your first\s+candle is lit\./, 'candle-first');
    const candle = await now().innerText();
    assert.match(candle, /Module 01 complete[\s\S]*Your first\s+candle is lit\.\s+4 of 4 lessons done\s+My Business \/ Discover yourself[\s\S]*My reason\s+I want something of my own\.[\s✓]+My next step\s+Say one price to the mirror\.[\s✓]+My weekly plan\s+Sunday, 7:30 to 8:45 PM\s+See its lessons[\s\S]*Optional challenges\s+0 of 4 done\s+See all 4 saved for later[\s\S]*1 of 12 modules done\s+Up next · Choose how to start/);
    assert.ok(!/breakfast/.test(candle), 'the time she protects is hers: the candle screen does not show it');
    p = await program();
    assert.deepEqual(p.done, ['intro', 'why', 'self', 'time']); assert.equal(p.picks.day, 0); assert.equal(p.picks.len, 14, '75 minutes, as a position');
    assert.equal(p.words.clock, '19:30'); assert.equal(p.words.protect, 'Sunday breakfast with my kids.');
    assert.deepEqual(Object.keys(p.chal).sort().map(id => id + ':' + p.chal[id].state), ['intro:later', 'self:later', 'time:later', 'why:later']);
    const shared = await online();
    assert.match(shared, /"len":14/); assert.ok(!/breakfast/.test(shared), 'what she typed is not in her online copy');
    // "See all 4" opens My Path on Module 1, where each lesson says its challenge is waiting.
    await now().locator('.bp-won-chal button').click(); await closed(); await page.locator('[data-bp-view=path]').waitFor();
    assert.equal(await lit(), 1);
    assert.equal((await stage.locator('.bp-mods').innerText()).match(/Challenge waiting/g).length, 4);
    await look('path-challenges-waiting');

    // After a reload nothing is lost. She does one challenge: the saved screen then says 1 of 4.
    await page.reload(); await stage.waitFor(); await toPath(); assert.equal(await lit(), 1);
    await stage.locator('[data-bp=saved][data-id="1"]').click(); await title(/You finished\s+discover yourself\./, 'candle-view');
    assert.match(await now().innerText(), /Saved work[\s\S]*4 of 4 lessons done[\s\S]*My weekly plan\s+Sunday, 7:30 to 8:45 PM[\s\S]*Optional challenges\s+0 of 4 done\s+See all 4 saved for later/);
    await now().locator('.bp-won-chal button').click(); await closed(); await page.locator('[data-bp-view=path]').waitFor();
    await stage.locator('[data-bp=lesson][data-id="time"]').click(); await title(/A small time you keep/, 'lesson-04-again'); await tap('Let’s go');
    await title(/^Make time\s+your way\.$/, 'lesson-04-kept');
    assert.match(await plan(), /^Every Sunday\s+7:30 PM to 8:45 PM\s+1 hour 15 minutes · Business planning$/i, 'her plan is as she left it');
    assert.equal(await now().locator('#bp-protect').inputValue(), 'Sunday breakfast with my kids.'); await pressed('[data-bp=t-set][data-id="0"]');
    await tap('Save my weekly plan'); await title(/^Document your first work session$/, 'lesson-04-challenge-again'); await tap('I did it'); await tap('Finish');
    await title(/^That time is yours\.$/, 'lesson-04-done-again'); assert.match(await now().innerText(), /Your challenge is done\./);
    await now().locator('.bp-foot .bp-btn').click(); await closed();
    await toPath(); assert.equal(await lit(), 1, 'still one candle');
    await stage.locator('[data-bp=saved][data-id="1"]').click(); await title(/You finished\s+discover yourself\./, 'candle-one-done');
    assert.match(await now().innerText(), /Optional challenges\s+1 of 4 done\s+See the 3 saved for later/);
    await tap('Back to My Path'); await closed();

    const all = seen.join('\n');
    assert.ok(!/—/.test(all), 'no long dash on any screen'); assert.ok(!/\b(must|required)\b/i.test(all), 'nothing she "must" do');
    assert.ok(!/20 minutes/.test(all), 'no screen tells her 20 minutes');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('companion-module1-348 passed at ' + width + ' px' + (real ? ' on ' + real : ''));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
