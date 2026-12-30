// Build 354: walks every guide that carries a film, at phone and desktop width. Usage: node tests/browser/guide-films-354.cjs <base url> [picture folder]
// Checks: one player, 4:5, at most 420px, nothing downloaded before a tap, the cover picture and the file answer, the words open, it plays.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const path = require('path'), fs = require('fs');
const [base, out] = process.argv.slice(2);
const videos = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'media', 'videos.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
setTimeout(() => { console.log('watchdog: the walk took too long'); process.exit(2); }, 240000).unref();
(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
  for (const [id, v] of Object.entries(videos)) {
    for (const width of [375, 1280]) {
      const ctx = await browser.newContext({ viewport: { width, height: width === 375 ? 812 : 900 }, deviceScaleFactor: width === 375 ? 2 : 1, hasTouch: width === 375, isMobile: width === 375 });
      const page = await ctx.newPage(), tag = id + ' @' + width + ': ';
      const errors = [], films = []; page.on('pageerror', e => errors.push(e.message)); page.on('request', r => { if (/\.mp4/.test(r.url())) films.push(r.url()); });
      await page.goto(base + '/guides/' + v.guide, { waitUntil: 'load' });
      const fig = page.locator('.g-video'), video = page.locator('.g-video video');
      ok(await fig.count() === 1, tag + 'one film');
      await fig.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(500);
      const box = await video.boundingBox();
      ok(box.width <= 420.5 && Math.abs(box.height / box.width - 1.25) < 0.01, tag + Math.round(box.width) + ' px wide, 4:5');
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), tag + 'no sideways scroll');
      ok(films.length === 0 && await video.evaluate(e => e.paused && !e.autoplay), tag + 'waits for a tap, nothing downloaded');
      ok(v.status !== 'approved' || !(await fig.innerText()).includes('Review cut'), tag + 'an approved film has no review tag');
      const res = await page.evaluate(async ([p, f]) => { const a = await fetch('/' + p), b = await fetch('/' + f, { headers: { Range: 'bytes=0-99' } }); return [a.status, a.headers.get('content-type'), b.status, b.headers.get('content-type')]; }, [v.poster, v.file]);
      ok(res[0] === 200 && /image\/jpeg/.test(res[1]), tag + 'cover picture answers');
      ok((res[2] === 206 || res[2] === 200) && /video\/mp4/.test(res[3]), tag + 'film file answers (' + res[2] + ')');
      if (width === 375 && out) await page.screenshot({ path: path.join(out, id + ' on a phone.png') });
      await video.evaluate(e => { e.muted = true; e.play().catch(() => {}); });
      await page.waitForFunction(() => document.querySelector('.g-video video').currentTime > 0.8, null, { timeout: 20000 }).catch(() => {});
      ok(await video.evaluate(e => e.currentTime > 0.8 && e.videoWidth === 720 && e.videoHeight === 900), tag + 'it plays, 720 by 900');
      await video.evaluate(e => e.pause());
      await page.locator('.g-video-read summary').click();
      ok(await page.locator('.g-video-read li').count() === v.read.length && await page.locator('.g-video-read').evaluate(d => d.open), tag + 'the words open, ' + v.read.length + ' lines');
      ok(errors.length === 0, tag + 'no script errors' + (errors[0] ? ': ' + errors[0] : ''));
      await ctx.close();
    }
  }
  await browser.close();
  console.log(fails ? fails + ' CHECKS FAILED' : 'Guide films: the walk passed.');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('walk error:', e.message.split('\n')[0]); process.exit(1); });
