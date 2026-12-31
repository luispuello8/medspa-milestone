// Build 366 (test site only): the first challenge, with Luis. One founder says her two lines and keeps her recording;
// another sets it aside; a third would rather not be on camera. The clip screen shows only when there is a clip.
// MM_ORIGIN to walk a real site, MM_SHOT_DIR for pictures, PLAYWRIGHT_MODULE, PW_CHANNEL.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const shots = process.env.MM_SHOT_DIR, folder = path.resolve(__dirname, '../../public'), real = process.env.MM_ORIGIN || '', origin = real || 'https://companion.test';
const SIZES = [[375, 812], [375, 667], [320, 568], [1280, 800]];

async function founder(browser, [width, height], {cam = 'Fine', clip = false, name = ''} = {}) {
  const ctx = await browser.newContext({viewport: {width, height}, reducedMotion: 'reduce', deviceScaleFactor: 2}), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(real ? 20000 : 9000);
  if (!real) await page.route('**/*', r => {
    const url = new URL(r.request().url()); if (url.origin !== origin) return r.abort();
    if (url.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(folder, url.pathname === '/companion' ? 'companion.html' : url.pathname);
    if (clip && url.pathname === '/companion/program-data.js') return r.fulfill({contentType: 'text/javascript', body: fs.readFileSync(file, 'utf8').replace("clip: { src: '', poster: '', line: '' }", "clip: { src: '/luis-files/ruby-suite.mp4', poster: '/luis-files/luis-profile.webp', line: 'His own line goes here.' }")});
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  const now = () => page.locator('.bp-flow:not(.is-closing) .c-flow-body > .c-page').last(), h1 = re => now().locator('h1').filter({hasText: re}).waitFor();
  const tap = text => now().locator('button').filter({hasText: text}).first().click(), size = width + 'x' + height, stage = page.locator('#stage .bp-page');
  let n = 0;
  const look = async what => {
    await page.waitForTimeout(450);   // the page has finished sliding in
    const fit = await page.evaluate(() => { const m = [...document.querySelectorAll('.bp-flow .bp-main')].pop(), l = document.querySelector('.bp-flow'), f = [...document.querySelectorAll('.bp-flow .bp-foot button')].filter(b => b.offsetParent); return {wide: document.documentElement.scrollWidth <= innerWidth + 1, over: m.scrollHeight - m.clientHeight, dark: l.classList.contains('is-dark'), bar: m.offsetWidth - m.clientWidth, tall: f.every(b => b.getBoundingClientRect().height >= 44)}; });
    assert(fit.wide, what + ' ' + size + ' has no sideways scroll'); assert(!fit.dark, what + ' is cream, not plum'); assert.equal(fit.bar, 0, what + ' shows no scrollbar'); assert(fit.tall, what + ' is easy to tap');
    if (height >= 800 && what !== 'plan') assert(fit.over <= 1, what + ' ' + size + ' fits without scrolling, over by ' + fit.over);
    assert.equal(/of 47|\u2014/.test(await now().innerText()), false, what + ' never counts to 47');
    if (shots) await page.screenshot({path: path.join(shots, size + (clip ? '-clip' : '') + '-' + String(++n).padStart(2, '0') + '-' + what + '.png')});
  };
  await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
  await stage.getByRole('button', {name: 'Start', exact: true}).click();
  for (let i = 0; i < 8; i++) { const q = await now().locator('h1').innerText(); const o = now().locator('.bp-opt'); await (q.startsWith('How does recording') ? o.filter({hasText: cam}).first() : o.first()).click(); if (i < 7) await now().locator('h1').filter({hasNotText: q}).waitFor(); }
  await h1(/how we’ll do your 90 days/); await look('plan'); await tap('Do my first challenge'); await h1(/^A little message to your future self\.$/); await look('note');
  const program = () => page.evaluate(() => window.MMCompanionHost.guide().program);
  return {page, ctx, errors, now, h1, tap, look, stage, program};
}

(async () => {
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || undefined}); let bad = 0;
  const run = async (label, fn) => { try { await fn(); console.log('ok ' + label); } catch (e) { bad++; console.log('FAIL ' + label + ': ' + e.message.slice(0, 600)); } };
  try {
    await Promise.all(SIZES.map(size => run('she does it ' + size.join('x'), async () => {
      const f = await founder(browser, size), {page, now, h1, tap, look} = f;
      const words = await now().innerText(); assert.match(words, /A note from Luis/i); assert.match(words, /Nobody has to see this[\s\S]*On Day 90, you’ll understand why\.[\s\S]*Luis/);
      assert.equal(await now().locator('text=I recorded it').count(), 0, 'nobody is asked if she did it before she tried');
      await tap('Let’s try it together'); await h1(/^Voice or camera\?$/); await look('choose');   // no clip yet, so no "Let me go first"
      await tap('Just my voice'); await h1(/^Just one sentence\.$/);
      const line = () => now().locator('.bp-note-say').innerText();
      assert.equal(await line(), 'Hi, I’m Emma, and I want to open my own skincare studio.'); await look('line-1');
      await tap('Try another example'); await now().locator('.bp-note-say').filter({hasText: 'I’m opening my first skincare studio'}).waitFor();
      await tap('Next line'); await h1(/^And one more\.$/); assert.equal(await line(), 'I’m nervous. I’m doing it anyway.'); await look('line-2');
      await page.locator('.bp-note-back').click(); await h1(/^Just one sentence\.$/); await tap('Next line'); await h1(/^And one more\.$/);
      await tap('I’m ready to record'); await h1(/^Now say it for real\.$/); assert.match(await now().innerText(), /voice recorder[\s\S]*opening my first skincare studio[\s\S]*Keep it anyway[\s\S]*This app doesn’t record or keep it/); await look('record');
      await tap('I recorded it'); await h1(/^You did it\.$/); assert.match(await now().innerText(), /Day 1 · Complete[\s\S]*listen back and hear how far you’ve come/i); await look('done');
      const p = await f.program(); assert.equal(p.chal.intro.state, 'done'); assert.equal(p.chal.intro.mode, 'voice'); assert.equal(p.picks.d1say, 1, 'the example she used, as a position'); assert(p.done.includes('intro'));
      await tap('Back to my plan'); await page.locator('.bp-flow').waitFor({state: 'detached'}); assert.match(await f.stage.innerText(), /Lesson 02 of 47/);
      assert.deepEqual(f.errors, []); await f.ctx.close();
    })).concat([
      run('she sets it aside', async () => {
        const f = await founder(browser, [375, 812]); await f.tap('I’ll come back to this'); await f.h1(/^No rush\.$/); await f.look('later'); const p = await f.program(); assert.equal(p.chal.intro.state, 'later'); assert.equal(p.picks.d1say, undefined);
        await f.tap('Back to my plan'); await f.page.locator('.bp-flow').waitFor({state: 'detached'}); assert.deepEqual(f.errors, []); await f.ctx.close();
      }),
      run('no camera for her', async () => {
        const f = await founder(browser, [375, 812], {cam: 'I’d rather not'}); await f.tap('Let’s try it together'); await f.h1(/^Voice or camera\?$/); assert.match(await f.now().innerText(), /rather not be on camera\. Your voice is plenty/); await f.look('choose-shy'); await f.ctx.close();
      })], real ? [] : [run('with a clip, Luis goes first', async () => {
        const f = await founder(browser, [375, 812], {clip: true}); await f.tap('Let’s try it together'); await f.h1(/^Let me go first\.$/); assert.equal(await f.now().locator('video.bp-note-clip').count(), 1); await f.look('luis-first');
        await f.tap('Practice with me'); await f.h1(/^Voice or camera\?$/); await f.tap('On camera'); await f.h1(/^Just one sentence\.$/); await f.ctx.close();
      })]));
  } finally { await browser.close(); }
  console.log(bad ? bad + ' FAILED' : 'All passed.'); process.exit(bad ? 1 : 0);
})();
