// A real tap on a chapter must leave what sits under the staircase where it was: the chapter glide never moves it.
// Build 121 (Today in its final layout): the staircase lives in Today's second tab. Build 161 named it My Road: under
// the staircase is Today's plan (.mr-tray, up to three tasks), then "Up next in" the candle she tapped (.mr-chapter);
// a tap on a candle shows that candle, and its link opens the chapter in My Milestone.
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
      // The promise kept: the strip and the nav stay put, and nothing inside or under the staircase moves relative to
      // it (index 4 is Today's plan, directly under the staircase since Build 161).
      const coords=()=>page.evaluate(()=>{const y=s=>document.querySelector(s).getBoundingClientRect().y, hero=y('.hs-hero');
        return [y('.th-strip'),y('.tj-facts'),0,y('.hs-top')-hero,y('.mr-tray')-hero,y('.hs-hero h2')-hero,y('.c-nav')];});
      const detailY=()=>page.evaluate(()=>document.querySelector('.mr-tray').getBoundingClientRect().y);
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
      // Build 161: on My Road the facts row and the tab carry the count; the hero's own count and date pills are hidden.
      const lit=async n=>{assert.match(await page.locator('.tj-facts').innerText(),new RegExp(n+' of 7 lit'));assert.match(await page.locator('[data-cx=todayPeriod][data-id=journey]').innerText(),new RegExp('^My Road\\s*'+n+'/7$'));};
      await lit(2);
      assert.equal(await page.locator('[data-id=money] .hs-badge').innerText().then(x=>x.toLowerCase()),'continue');
      // The public site loads its typefaces over the network before the first layout measurement.
      await page.evaluate(() => document.fonts.ready.then(() => true));
      // The deployed address adds its build label (public/build-info.js, 24 px) after the page loads; measure after it.
      if (liveStaging) await page.locator('.mm-build').waitFor();
      const before=await coords(), detail0=await detailY();
      assert.equal((await page.locator('.hs-hero').boundingBox()).height,356);
      const pivot=await page.locator('.hs-pillar[data-id=business]').boundingBox();
      // Build 121 hid the hero's pace pill in the Journey tab (the facts row shows Timing), so the badge has nothing to clear.
      assert.equal(await page.locator('.tj-journey .hs-pace').isVisible(),false);
      await shot('Card-2-Money');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await win('launch');
      const motion=await page.locator('.hs-pillar[data-id=business]').evaluate(el=>{
        const animation=el.getAnimations().find(a=>a.animationName==='hs-left');
        animation.pause();
        return [0,240,480].map(ms=>{
          animation.currentTime=ms;
          return {x:el.getBoundingClientRect().x, number:el.querySelector('.hs-index').textContent.trim(),
            detail:document.querySelector('.mr-tray').getBoundingClientRect().y};
        });
      });
      assert(motion[0].x>motion[1].x && motion[1].x>motion[2].x);
      for (const frame of motion) {
        assert.equal(frame.number,'04');
        assert.equal(frame.detail,detail0,width+'px: the candle detail moved during the chapter glide');
      }
      await page.emulateMedia({reducedMotion:'reduce'});
      await win('plan');
      // A tap on the Money candle shows it; its button opens Money, where she reviews her numbers.
      await page.locator('.hs-pillar[data-id=money]').click();
      assert.equal(await page.locator('.mr-chapter').getAttribute('data-chapter'),'money');
      await page.locator('.mr-chapter [data-cx=homeChapter][data-id=money]').click();
      await page.locator('[data-cx=review]').click();
      await journey();
      await lit(3);
      assert.deepEqual(await coords(),before);
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'),/Business.*Start/i);
      assert.equal(await page.locator('.hs-pillar.is-started[data-id=vendors]').count(),1);
      assert((await page.locator('.hs-pillar[data-id=business]').boundingBox()).x<pivot.x);
      assert.equal(await page.locator('.hs-pillar').count(),4);
      await shot('Card-3-Business');
      // The supplier step she queued for this week opens from Today's week (Build 161: Today is one card, three rows
      // and the week; what she planned for the week is under View week).
      await period('today');
      await page.locator('[data-cx=todayWeek]').click();
      await page.locator('.c-layer.is-open [data-ref="task:step:sup-apply"] [data-day-act=open]').click();
      assert.match(await page.locator('.c-layer.is-open').last().innerText(),/supplier account/i);
      await page.reload();
      await journey();
      // Build 134: opening a task no longer moves "You are here"; she moves it herself with Focus here (handoff, Build 135
      // rail). Build 161: Focus here is in the chapter in My Milestone, one tap from "See all steps in My Milestone".
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'),/Business.*Start/i);
      await page.locator('[data-id=vendors].hs-pillar').click();
      await page.locator('.mr-chapter .mr-all-steps').click();
      await page.locator('[data-cx=focusHere][data-id=vendors]').click();
      await page.reload();
      await journey();
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'),/Vendors.*Continue/i);
      await win('plan');await win('launch');
      assert.match(await page.locator('.hs-pillar.is-current').innerText(),/Vendors/);
      await page.locator('[data-id=vendors].hs-pillar').click();
      await page.locator('.mr-chapter').getByRole('button',{name:/See all \d+ steps in My Milestone/}).click();
      // Build 137: the milestone's name is the page's one h1; the list's first h2 is now the next step.
      await page.getByRole('heading',{level:1,name:/Vendors/}).waitFor();assert.equal(await page.locator('.cx-list').count(),1);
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
      assert.match(await page.locator('.tj-facts').innerText(),/6 of 7 lit/);
      await win('plan');await page.locator('.hs-pillar[data-id=money]').click();
      await page.locator('.mr-chapter [data-cx=homeChapter][data-id=money]').click();
      await page.locator('[data-cx=review]').click();
      await journey();
      assert.match(await page.locator('.tj-facts').innerText(),/7 of 7 lit/);
      assert.match(await page.locator('.th-strip h1').innerText(),/Maya/);
      // At seven candles My Road says the Blueprint is ready to preview (Build 161: the strip under the road).
      assert.match(await page.locator('.th-blueprint').innerText(),/Your seven launch chapters are lit/);
      assert.match(await page.locator('.th-blueprint').innerText(),/Preview your Blueprint/);
      assert.equal(await page.locator('.hs-pillar.is-done').count(),4);
      await shot('Card-7-Blueprint');
      await page.locator('.th-tools summary').click();
      await page.locator('.th-tools [data-cx=blueprint]').click();
      const preview=page.locator('.c-layer.is-open').last();
      await preview.getByRole('button',{name:'Download PDF'}).waitFor();
      const download=page.waitForEvent('download');
      await preview.getByRole('button',{name:'Download PDF'}).click();
      const pdf=await download;
      assert.equal(pdf.suggestedFilename(),'launch-blueprint.pdf');
      assert.equal(fs.readFileSync(await pdf.path()).subarray(0,5).toString(),'%PDF-');
      assert.deepEqual(errors,[]);console.log(width+'px: chapter glide, zero-pixel shift, queue, focus, deep link, review and quote passed');
      await page.close();
    }
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
