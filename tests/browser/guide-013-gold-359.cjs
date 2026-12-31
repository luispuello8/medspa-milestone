// Guide 013 at the master blog standard (Build 359), in a real browser. Needs the preview server:
//   PORT=4359 MM_ASK=1 node scripts/preview-server.mjs
// The film under the short answer (a review cut), the exercise on her own numbers, the next-step list,
// and the three counts: film played, film finished, words read to the end. Then 320 and 1280 px.
// Run: PLAYWRIGHT_MODULE=<folder>/node_modules/playwright-core node tests/browser/guide-013-gold-359.cjs [origin] [folder for pictures]
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const origin = process.argv[2] || 'http://localhost:4359', shots = process.argv[3] || '';
const SLUG = 'can-you-open-a-facial-suite-with-5000';
const problems = [];
const ok = (cond, what) => { if (!cond) problems.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); return cond; };
// The counts, caught in the page instead of sent: the walk reads what would have gone out.
const CATCH = "(function(){var rec=function(n,d){(window.__ev=window.__ev||[]).push([n,d||{}])};Object.defineProperty(window,'mmTrack',{get:function(){return rec},set:function(){}})})()";
const watchdog = setTimeout(() => { console.log('FAIL the walk took too long'); process.exit(2); }, 240000);

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge', args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  async function open(width) {
    const mobile = width < 760;
    const ctx = await browser.newContext({ viewport: { width, height: mobile ? 780 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    await ctx.addInitScript(CATCH);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(width + ': ' + e.message));
    await page.goto(origin + '/guides/' + SLUG, { waitUntil: 'networkidle' });
    return page;
  }
  const events = page => page.evaluate(() => (window.__ev || []).map(e => e[0] + (e[1].place ? ':' + e[1].place : '') + (e[1].demo ? ':' + e[1].demo : '')));
  const sent = page => page.evaluate(() => JSON.stringify(window.__ev || []));
  const snap = async (page, sel, name) => { if (!shots) return; const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); window.scrollBy(0, r.top - 70); }, sel); await page.waitForTimeout(250); await page.screenshot({ path: path.join(shots, name) }); };

  const page = await open(375);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '375: no sideways scroll');
  ok((await page.locator('h1').count()) === 1, '375: one main heading');

  // the film: under the short answer, never starts by itself, a review cut
  const film = page.locator('figure.g-video[data-video="film-013"]');
  ok((await film.count()) === 1, 'one film in the guide');
  ok(await page.evaluate(() => { const a = document.querySelector('.g-answer'), f = document.querySelector('.g-video'), h = document.querySelector('.g-body h2'); return !!(a.compareDocumentPosition(f) & 4) && !!(f.compareDocumentPosition(h) & 4); }), 'the film sits between the short answer and the first section');
  ok(/Review cut\. Not on the website\./.test(await film.innerText()) === (require('../../content/media/videos.json')['film-013'].status !== 'approved'), 'it says review cut only while it is one');
  const v = await page.evaluate(() => { const x = document.querySelector('.g-video video'); return { controls: x.controls, autoplay: x.autoplay, paused: x.paused, preload: x.preload, inline: x.playsInline, poster: !!x.poster, w: Math.round(x.getBoundingClientRect().width) }; });
  ok(v.controls && !v.autoplay && v.paused && v.preload === 'none' && v.inline && v.poster, 'the film waits for her: controls, no autoplay, a poster');
  ok(v.w <= 420 && v.w >= 300, 'the film fits the phone (' + v.w + ' px wide)');
  await snap(page, '.g-answer', '1 Post 013 - short answer, then the film.png');
  await page.evaluate(() => { const x = document.querySelector('.g-video video'); x.muted = true; return x.play(); });
  await page.waitForFunction(() => document.querySelector('.g-video video').currentTime > 0.4, null, { timeout: 15000 });
  ok(true, 'the film plays');
  for (const [t, name] of [[4.6, '2 The film - the deposit leaves.png'], [10.3, '3 The film - 2,400 left.png'], [14.5, '4 The film - still to buy.png'], [17.4, '5 The film - rent comes again.png'], [21, '6 The film - the last question.png']]) {
    await page.evaluate(x => new Promise(r => { const el = document.querySelector('.g-video video'); el.pause(); el.addEventListener('seeked', () => r(), { once: true }); el.currentTime = x; }), t);
    await page.waitForTimeout(150);
    if (shots) { await page.evaluate(() => { const r = document.querySelector('.g-video').getBoundingClientRect(); window.scrollBy(0, r.top - 12); }); await page.screenshot({ path: path.join(shots, name) }); }
  }
  await page.evaluate(() => document.querySelector('.g-video video').play());
  await page.waitForFunction(() => document.querySelector('.g-video video').ended, null, { timeout: 15000 });
  let ev = await events(page);
  ok(ev.filter(e => e === 'guide_video_play').length === 1, 'the first play is counted once');
  ok(ev.filter(e => e === 'guide_video_end').length === 1, 'the film playing to its end is counted once');
  await page.locator('.g-video-read summary').click();
  const words = await page.locator('.g-video-read').innerText();
  ok(/You saved \$5,000/.test(words) && /What happens if nobody books the first month\?/.test(words), '"Read the video" tells the whole film in words');

  // the exercise
  const demo = page.locator('[data-demo="left-over"]');
  ok((await demo.count()) === 1, 'one exercise: what is left of your savings');
  ok((await demo.locator('[data-left="left"]').innerText()) === '$2,400', 'it starts on the guide’s example: $2,400');
  ok((await demo.locator('[data-left-line]').innerText()) === '$2,400 is 1 more month of rent, with $1,100 over.', 'and says what that is in rent');
  await snap(page, '[data-demo="left-over"]', '7 The exercise - before she types.png');
  await demo.locator('[data-cost-name]').fill('A treatment bed');
  await demo.locator('[data-cost-name]').press('Tab');
  ok((await demo.locator('[data-cost-name]').inputValue()) === 'A treatment bed', 'her words stay as she typed them');
  await demo.locator('[data-num="cost"]').fill('600');
  await demo.locator('[data-num="cost"]').press('Tab');
  ok((await demo.locator('[data-left-line]').innerText()) === '$1,800 is 1 more month of rent, with $500 over.', 'one cost of her own comes out of what is left');
  ok((await demo.locator('[data-done]:visible').innerText()) === 'You now know how much money you’ll have left after getting the keys.', 'and she is told what she knows now');
  await demo.locator('[data-num="cost"]').fill('');
  await demo.locator('[data-num="savings"]').fill('3899.60');
  await demo.locator('[data-num="savings"]').press('Tab');
  ok((await demo.locator('[data-left="left"]').innerText()) === '$1,299.60' && (await demo.locator('[data-left-line]').innerText()) === '$1,299.60 is less than one more month of rent.', 'cents show, so the number and the answer agree');
  await demo.locator('[data-num="cost"]').fill('600');
  await demo.locator('[data-num="savings"]').fill('3000');
  await demo.locator('[data-num="savings"]').press('Tab');
  ok((await demo.locator('[data-left="left"]').innerText()) === '$400' && (await demo.locator('[data-left-line]').innerText()) === 'You would be $200 short.', 'with less saved, it says how short she would be');
  await snap(page, '[data-demo="left-over"]', '8 The exercise - with her own numbers.png');
  const out = await sent(page);
  ok(!/treatment|600|3000|3,000/.test(out), 'nothing she typed is in what would be sent');
  ok((await events(page)).includes('demo_start:left-over') || /demo_start/.test(out), 'starting the exercise is counted by name only');

  // the next-step list
  const rows = page.locator('.g-next li');
  ok((await rows.count()) === 4 && (await page.locator('.g-next li:visible').count()) === 4, 'four next steps, all open');
  ok(/Where are you right now\?/.test(await page.locator('.g-next').innerText()), 'the list asks where she is right now');
  const box = await rows.nth(1).boundingBox();
  ok(box.height >= 44, 'each row is tall enough to tap (' + Math.round(box.height) + ' px)');
  await snap(page, '.g-next', '9 Where are you right now.png');

  // the end of the words
  await page.evaluate(() => { const p = document.querySelectorAll('.g-body > p'); p[p.length - 1].scrollIntoView({ block: 'center' }); });
  await page.waitForFunction(() => (window.__ev || []).some(e => e[0] === 'guide_read_end'), null, { timeout: 5000 }).catch(() => {});
  ev = await events(page);
  ok(ev.filter(e => e === 'guide_read_end').length === 1, 'reading to the end is counted once');
  ok(/Luis asks/i.test(await page.locator('#ask').innerText().catch(() => '')) && /Which cost surprised you most\?/.test(await page.locator('#ask').innerText().catch(() => '')), 'Luis asks: Which cost surprised you most?');
  await snap(page, '#ask', '10 Luis asks - which cost surprised you most.png');
  ok((await page.locator('#club').count()) === 1, 'the Club invitation is under the question');
  ok(!(await page.locator('.g-body').innerText()).includes('But you can do something for it today'), 'the shared closing line is gone');

  // a tap on a row goes to that guide, and is counted with its place
  await page.evaluate(() => { document.addEventListener('click', e => { if (e.target.closest('.g-next a')) e.preventDefault(); }, true); });
  await rows.nth(1).click({ position: { x: 20, y: 12 } });
  ev = await events(page);
  ok(ev.includes('related_guide_click:next'), 'a tap anywhere on a row counts as a tap on to the next guide');
  ok((await rows.nth(1).locator('a').getAttribute('href')) === '/guides/how-many-facials-to-cover-suite-rent', 'the row leads to the rent guide');
  await page.context().close();

  for (const width of [320, 1280]) {
    const p = await open(width);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), width + ': no sideways scroll');
    const w = await p.evaluate(() => Math.round(document.querySelector('.g-video video').getBoundingClientRect().width));
    ok(w <= 420, width + ': the film is at most 420 px wide (' + w + ')');
    ok(await p.evaluate(() => { const d = document.querySelector('[data-demo="left-over"]').getBoundingClientRect(), n = document.querySelector('.g-next').getBoundingClientRect(); return d.right <= window.innerWidth && n.right <= window.innerWidth && d.width > 250; }), width + ': the exercise and the list fit');
    if (shots && width === 1280) { await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: path.join(shots, '11 Post 013 on a computer.png') }); }
    await p.context().close();
  }
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  clearTimeout(watchdog);
  console.log(problems.length ? '\n' + problems.length + ' problem(s).' : '\nAll checks passed.');
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.log('FAIL the walk stopped: ' + e.message); process.exit(2); });
