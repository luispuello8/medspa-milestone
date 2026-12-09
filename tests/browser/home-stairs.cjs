// A real tap on a candle must leave what sits under the candles where it was. Build 165 (the founder's dial-pad brief):
// My Road is a compact candle dial (.hs-dial, four candles at a time), Today's plan as three slots (.mr-tray), then
// every step of the candle she tapped (.mr-chapter). My Milestone retired into it.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
// Live mode uses an isolated sample plan on the deployed staging site.
const liveStaging = process.env.MM_TEST_STAGING === '1';
(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const assets=path.resolve(__dirname,'../../public'), out=process.env.MM_SCREEN_DIR;
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
  try {
    for (const width of [375,430,1280]) {
      const page=await browser.newPage({viewport:{width,height:812},reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(liveStaging ? 15000 : 6000);
      await page.clock.setFixedTime(new Date(f.D+'T18:00:00Z'));
      if (!liveStaging) await page.route('**/*',r=>{
        const u=new URL(r.request().url());
        if(u.hostname!=='home.test')return r.abort();
        if(u.pathname==='/build.json')return r.fulfill({json:{}});
        const file=path.join(assets,u.pathname==='/companion'?'companion.html':u.pathname);
        return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404});
      });
      const nav=id=>page.locator('nav [data-v="'+id+'"]').click();
      const period=async id=>{const tab=page.locator('[data-cx=todayPeriod][data-id='+id+']');if(await tab.getAttribute('aria-pressed')!=='true')await tab.click();};
      // Build 121: the window toggle is two segments, 01–04 and 04–07.
      const win=id=>page.locator('.hs-window [data-cx=homeWindow][data-id='+id+']').click();
      const journey=async()=>{await nav('today');await period('journey');await page.locator('.tj-journey').waitFor();};
      // The promise kept: the strip, the dial and Today's plan under it, and the nav stay put.
      const coords=()=>page.evaluate(()=>{const box=s=>document.querySelector(s).getBoundingClientRect();
        return [box('.th-strip').y,box('.hs-dial').y,Math.round(box('.hs-dial').height),box('.mr-tray').y,box('.c-nav').y];});
      const shot=async name=>{if(width===375&&out)await page.screenshot({path:path.join(out,name+'.png')})};
      const save=async (plan,answers=f.A({blocker:null}))=>{
        await page.evaluate(({plan,answers})=>{
          const k='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(k));
          Object.assign(s,{guide:plan,answers,firstName:'Maya'});localStorage.setItem(k,JSON.stringify(s));
        },{plan,answers});
        await page.reload();
      };
      await page.goto(liveStaging ? 'https://test.medspamilestone.com/companion?sample=1' : 'https://home.test/companion?sample=1');
      let plan=f.G.completeServiceVision(f.input(f.lockedMenu()),'know');
      plan=f.G.setCost(plan,f.K,'cost:rent',{amount:1200,kind:'quote'},f.D);
      plan=f.G.pinStep(plan,f.K,'step:sup-apply',f.MONDAY);
      await save(plan);
      await journey();
      // Build 165: the dial's one line and the tab carry the count; My Road has no greeting, date line or facts boxes.
      const lit=async n=>{assert.match(await page.locator('.hs-facts').innerText(),new RegExp('^'+n+'/7 lit'));assert.match(await page.locator('[data-cx=todayPeriod][data-id=journey]').innerText(),new RegExp('^My Road\\s*'+n+'/7$'));};
      await lit(2);
      assert.equal(await page.locator('.tj-facts, .th-date-line, .hs-hero').count(),0);
      assert.match(await page.locator('.hs-pillar[data-id=money]').getAttribute('aria-label'),/^Money, .*Continue$/);
      // The public site loads its typefaces over the network before the first layout measurement.
      await page.evaluate(() => document.fonts.ready.then(() => true));
      if (liveStaging) await page.locator('.mm-build').waitFor();
      const before=await coords();
      // A compact dial: four candle buttons, each with a flame, a short name and its count.
      assert.ok((await page.locator('.hs-dial').boundingBox()).height<=200,'the dial stays compact');
      assert.equal(await page.locator('.hs-pillar').count(),4);
      assert.match(await page.locator('.hs-stairs').innerText(),/^Services\s+Lit ✓\s+Menu\s+Lit ✓\s+Money\s+(To do|Started)\s+Business\s+\d+\/\d+$/);
      await shot('Card-2-Money');
      // The other four candles take the same place: nothing under the dial moves.
      await win('launch');
      assert.match(await page.locator('.hs-stairs').innerText(),/^Business\s.*Space\s.*Vendors\s.*Opening\s/s);
      assert.deepEqual(await coords(),before,width+'px: the plan strip moved when the candles changed');
      await win('plan');
      // A tap on the Money candle shows it; its button opens Money, where she reviews her numbers.
      await page.locator('.hs-pillar[data-id=money]').click();
      assert.equal(await page.locator('.mr-chapter').getAttribute('data-chapter'),'money');
      assert.equal(await page.locator('.hs-pillar[data-id=money]').getAttribute('aria-pressed'),'true');
      assert.deepEqual(await coords(),before,width+'px: a candle tap moved the plan strip');
      await page.locator('.mr-chapter [data-cx=homeChapter][data-id=money]').click();
      await page.locator('[data-cx=review]').click();
      await journey();
      await lit(3);
      assert.deepEqual(await coords(),before);
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'),/Business.*Start/i);
      assert.equal(await page.locator('.hs-pillar.is-started[data-id=vendors]').count(),1);
      assert.equal(await page.locator('.hs-pillar').count(),4);
      await shot('Card-3-Business');
      // The supplier step she queued for this week opens from Today's week.
      await period('today');
      await page.locator('[data-cx=todayWeek]').click();
      await page.locator('.c-layer.is-open [data-ref="task:step:sup-apply"] [data-day-act=open]').click();
      assert.match(await page.locator('.c-layer.is-open').last().innerText(),/supplier account/i);
      await page.reload();
      await journey();
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'),/Business.*Start/i);
      // The candle she taps stays on My Road after a reload, and its whole milestone is right under it (Build 165:
      // My Milestone retired into My Road). Its steps open from here.
      await win('launch');
      await page.locator('[data-id=vendors].hs-pillar').click();
      await page.reload();
      await journey();
      assert.equal(await page.locator('.hs-pillar[data-id=vendors]').getAttribute('aria-pressed'),'true');
      const steps=page.locator('.mr-chapter[data-chapter=vendors]');
      assert.match(await steps.innerText(),/^06 · Vendors & Backbar/);
      await steps.locator('[data-act=week-item][data-v="step:sup-apply"]').click();
      assert.match(await page.locator('.c-layer.is-open').last().innerText(),/supplier account/i);
      while (await page.locator('.c-layer.is-open').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(450); }
      // Build 154: nothing locks, so there is no "review menu" stair to send her back to.
      await page.evaluate(()=>{const h=MMCompanionHost;h.change(p=>h.G.unlockMenu(p,h.today()))});
      await journey();assert.doesNotMatch(await page.locator('.hs-window').innerText(),/to review/);
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().money.expenses['cost:rent'].amount),1200);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      let complete=f.finished(f.G.completeServiceVision(f.input(f.lockedMenu()),'know'));
      await save(complete,f.A({team:'solo'}));
      // The page prices her opening list product by product, so its Money lines (and their review stamp) differ from
      // the Node fixture's; she reviews her numbers on the page, the way she does above.
      await journey();
      await lit(6);
      await win('plan');await page.locator('.hs-pillar[data-id=money]').click();
      await page.locator('.mr-chapter [data-cx=homeChapter][data-id=money]').click();
      await page.locator('[data-cx=review]').click();
      await journey();
      await lit(7);
      assert.match(await page.locator('.hs-facts').innerText(),/^7\/7 lit ✓/);
      assert.equal(await page.locator('.hs-pillar.is-done').count(),4);
      // At seven candles My Road says the plan is complete, with the opening-day form.
      assert.match(await page.locator('.le-finish h2').innerText(),/Your opening plan is complete/);
      await shot('Card-7-Blueprint');
      await period('today');
      assert.match(await page.locator('.th-strip h1').innerText(),/Maya/);
      await page.locator('.th-tools summary').click();
      await page.locator('.th-tools [data-cx=blueprint]').click();
      const preview=page.locator('.c-layer.is-open').last();
      await preview.getByRole('button',{name:'Download PDF'}).waitFor();
      const download=page.waitForEvent('download');
      await preview.getByRole('button',{name:'Download PDF'}).click();
      const pdf=await download;
      assert.equal(pdf.suggestedFilename(),'launch-blueprint.pdf');
      assert.equal(fs.readFileSync(await pdf.path()).subarray(0,5).toString(),'%PDF-');
      assert.deepEqual(errors,[]);console.log(width+'px: candle dial, zero-pixel shift, queue, remembered candle, steps, review and quote passed');
      await page.close();
    }
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
