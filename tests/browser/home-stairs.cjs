// A real tap on Review must leave the same queued checkbox under the founder's thumb.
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
      const coords=()=>page.evaluate(()=>['.th-strip','.hs-hero','.hs-top','.hs-hero h2','.th-check','.th-ember','.c-nav'].map(sel=>document.querySelector(sel).getBoundingClientRect().y));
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
      assert.match(await page.locator('.road-intro').innerText(),/2 of 7/);
      assert.equal(await page.locator('[data-id=money] .hs-badge').innerText().then(x=>x.toLowerCase()),'continue');
      // The public site loads its typefaces over the network before the first layout measurement.
      await page.evaluate(() => document.fonts.ready.then(() => true));
      // The deployed address adds its build label (public/build-info.js, 24 px) after the page loads; measure after it.
      if (liveStaging) await page.locator('.mm-build').waitFor();
      const before=await coords();
      assert.equal((await page.locator('.hs-hero').boundingBox()).height,356);
      const pivot=await page.locator('.hs-pillar[data-id=business]').boundingBox();
      const badge=await page.locator('.hs-badge').boundingBox(), pace=await page.locator('.hs-pace').boundingBox();
      assert(badge.y >= pace.y+pace.height || badge.x >= pace.x+pace.width,'Money badge clears the pace pill');
      await shot('Card-2-Money');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.locator('.hs-window').click();
      const motion=await page.locator('.hs-pillar[data-id=business]').evaluate(el=>{
        const animation=el.getAnimations().find(a=>a.animationName==='hs-left');
        animation.pause();
        return [0,240,480].map(ms=>{
          animation.currentTime=ms;
          return {x:el.getBoundingClientRect().x, number:el.querySelector('.hs-index').textContent.trim(),
            checkbox:document.querySelector('.th-check').getBoundingClientRect().y};
        });
      });
      assert(motion[0].x>motion[1].x && motion[1].x>motion[2].x);
      for (const frame of motion) {
        assert.equal(frame.number,'04');
        assert.equal(frame.checkbox,before[4],width+'px: the weekly checkbox moved during the chapter glide');
      }
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.locator('.hs-window').click();
      await page.locator('.hs-pillar[data-id=money]').click();
      await page.locator('[data-cx=review]').click();
      await nav('today');
      assert.match(await page.locator('.road-intro').innerText(),/3 of 7/);
      assert.deepEqual(await coords(),before);
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'),/Business.*Start/i);
      assert.equal(await page.locator('.hs-pillar.is-started[data-id=vendors]').count(),1);
      assert((await page.locator('.hs-pillar[data-id=business]').boundingBox()).x<pivot.x);
      assert.equal(await page.locator('.hs-pillar').count(),4);
      await shot('Card-3-Business');
      await page.locator('.th-item').click();
      assert.match(await page.locator('.c-layer.is-open').last().innerText(),/supplier account/i);
      await page.reload();
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'),/Vendors.*Continue/i);
      await page.locator('.hs-window').click();await page.locator('.hs-window').click();
      assert.match(await page.locator('.hs-pillar.is-current').innerText(),/Vendors/);
      await page.locator('[data-id=vendors].hs-pillar').click();
      assert.match(await page.locator('.cx-list h2').innerText(),/Vendors/);
      await page.evaluate(()=>{const h=MMCompanionHost;h.change(p=>h.G.unlockMenu(p,h.today()))});
      await nav('today');assert.match(await page.locator('.hs-window').innerText(),/1 to review/);
      await page.locator('.hs-window').click();assert.match(await page.locator('.hs-badge').innerText(),/review menu/i);
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().money.expenses['cost:rent'].amount),1200);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      let complete=f.finished(f.G.completeServiceVision(f.input(f.lockedMenu()),'know'));
      complete=f.G.reviewMoney(complete,f.K,f.guide(complete).money.review.rev,f.D);
      await save(complete,f.A({team:'solo'}));
      assert.match(await page.locator('.road-intro').innerText(),/7 of 7/);
      assert.match(await page.locator('.hs-pace').innerText(),/Launch plan complete/);
      assert.match(await page.locator('.th-strip h1').innerText(),/Maya/);
      const count=await page.evaluate(()=>MMCompanionHost.guide().blueprint.openCount);
      assert(count>0);
      const tip=await page.locator('.th-plan .th-ember').innerText();
      assert(tip.includes(count+(count===1?' detail still needs':' details still need')+' your input.'));
      assert.doesNotMatch(tip,/safety/i);
      // Check singular and zero copy independently of the number of missing fields in the fixture.
      const variants=await page.evaluate(()=>[1,0].map(openCount=>{
        const g=MMCompanionHost.guide();
        const el=document.createElement('div');
        el.innerHTML=MMConnected.today({...g,blueprint:{...g.blueprint,openCount}},'Maya');
        return el.querySelector('.th-ember').textContent;
      }));
      assert.match(variants[0],/1 detail still needs your input/);
      assert.doesNotMatch(variants[1],/still need|safety/i);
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
