const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const R=require('./lib/road.cjs');
(async()=>{
  const f=await import('../fixtures/connected-lib.mjs'),{G,K,D}=f;
  let plan=G.completeServiceVision(f.input(f.lockedMenu()),'know');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
    await page.clock.setFixedTime(new Date(D+'T18:00:00Z'));
    await page.route('**/*',r=>{
      const u=new URL(r.request().url()),file=path.join(__dirname,'../../public',u.pathname==='/companion'?'companion.html':u.pathname);
      return u.hostname==='studio.test' && fs.existsSync(file) && fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort();
    });
    const nav=id=>page.locator('nav [data-v="'+id+'"]').click();
    await page.goto('https://studio.test/companion?sample=1');
    await nav('services');
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key,JSON.stringify({...s,guide:plan,answers}));
    },{plan,answers:f.A()});
    await page.reload();
    const progress=()=>page.evaluate(()=>{
      const g=MMCompanionHost.guide();return {score:g.homeJourney.readiness,done:g.tiles.find(t=>t.id==='vendors').done,lit:g.homeJourney.lit};
    });
    // Build 137 (inside a milestone, the page reads in one order): the "Open a task" dropdown is gone; a step opens
    // from its row. Builds 146-151: every task opens as one sheet.
    const sheet=page.locator('.task-contract-sheet.is-open');
    // Build 165: My Milestone retired into My Road; a milestone's steps are under its candle.
    let tile='vendors';
    const chapter=id=>{tile=id;return R.chapter(page,id);};
    const task=async id=>(await R.step(page,id,tile)).first().click();
    const closeSheet=async()=>{await sheet.locator('.cx-close').click();await sheet.waitFor({state:'detached'});};
    const before=await progress();
    // Build 128: her menu answers the product list (completionSource 'menu'), so "List the products you will use first"
    // is already done and sits under Done in this milestone. Its sheet (Build 149, Have or need) lists her menu's
    // Face Reality products with their pictures.
    await chapter('vendors');
    // Build 162: Done is an open list at the foot of the milestone.
    await task('step:sup-list');
    assert.match(await sheet.innerText(),/Ultra Gentle Gel Cleanser/);
    assert.match(await sheet.innerText(),/HydraCalm Mask/);
    // Build 179: a product from her vision shows its Services picture (a photo or our own bottle).
    assert(await sheet.locator('[data-own-row] :is(img, .ts-pic)').count());
    assert.deepEqual(await page.evaluate(()=>{const i=MMCompanionHost.guide().roadmap.items.find(x=>x.id==='step:sup-list');return [i.done,i.completionSource];}),[true,'menu']);
    await closeSheet();
    // A vendor step she completes from My Road moves the chapter and readiness, and lights no candle by itself.
    await task('step:fr-cert');
    await sheet.locator('[data-ts=answer][data-value=yes]').click();
    await closeSheet();
    await page.reload();
    const after=await progress();
    assert.equal(after.done,before.done+1);assert(after.score>before.score);assert.equal(after.lit,before.lit);
    const list=await chapter('space');
    // Build 137 removed the dropdowns (.ms-pickers) and Build 154 removed locks, so the locked-menu strip under them
    // (.ms-locked-context) is gone from the milestone page. Build 137 also replaced the short row labels ("Next after
    // quote") with the step a later row waits for ("After: Visit two spaces") and the queued marker with the Later group.
    const titles=await list.innerText();
    const waits=(await list.locator('.mr-task small span').allTextContents()).filter(label=>label.startsWith('After: '));
    assert(waits.length,'later steps name the step they wait for');
    assert(waits.every(label=>titles.includes(label.slice(7))),JSON.stringify({waits,titles}));
    // Build 165: the step Ember starts with leads the candle's list and says Up next; it is above the fold, under the
    // dial and Today's plan.
    const next=await list.locator('.mr-task:has(.mr-next) [data-act=week-item]').first().boundingBox(),bar=await page.locator('.c-nav').boundingBox();
    assert(next.y+next.height<=bar.y,JSON.stringify({next,bar}));
    // Build 146: "Ask about the first order and returns" is one Ask and wait sheet. The message we wrote is copied
    // from the sheet (the mailto link and the Message preview fold left with the old quote page).
    const openQuote=async()=>{await chapter('vendors');
      await task('step:sup-terms');await sheet.waitFor();};
    await openQuote();
    assert.match(await sheet.locator('.ts-who').innerText(),/Face Reality/);
    assert(await sheet.getByRole('button',{name:'Copy the message'}).isVisible());
    assert.equal(await sheet.locator('[data-field=total]').count(),0,'no total box before she has an answer');
    const foot=await sheet.locator('.ts-foot').boundingBox(),stand=await sheet.locator('[data-ts=stand][data-value=done]').boundingBox();
    assert(stand.y+stand.height<=foot.y+1);
    // Already sent: Asked · Waiting with a day to check back. It is still waiting after a reload.
    await sheet.locator('[data-ts=stand][data-value=wait]').click();
    await sheet.locator('[data-ts=check][data-value=soon]').click();
    await page.reload();await openQuote();
    assert.equal(await sheet.locator('[data-ts=stand][data-value=wait]').getAttribute('aria-pressed'),'true');
    assert.match(await sheet.innerText(),/Saved under Waiting on My Road/);
    // The reply: Answered, then the opening order total, which completes the step.
    await sheet.locator('[data-ts=stand][data-value=done]').click();
    const input=sheet.locator('[data-field=total]');
    assert.equal(await input.count(),1,'Answered shows the opening order total box ("'+(await sheet.locator('.ts-feedback span').innerText())+'")');
    // Looks over the fold: the box may sit below the first screen, but she reaches it by scrolling the sheet, never under the foot.
    await input.scrollIntoViewIfNeeded();
    const box=await input.boundingBox(),under=await sheet.locator('.ts-foot').boundingBox();assert(box.y>=0 && box.y+box.height<=under.y+1,JSON.stringify({box,under}));
    await input.fill('245');await input.press('Tab');
    // Build 255: the supplier's total is her brand order's quote (an older whole-line order still keeps it on the need).
    await page.waitForFunction(()=>{const g=MMCompanionHost.guide();return (g.openingOrders||[]).some(o=>o.quote===245)||g.shop.needs.some(n=>n.buy?.quote===245)});
    await page.reload();
    for(const height of [812,667]){
      await page.setViewportSize({width:375,height});
      for(const tab of ['today','services','myMenu','money','suite']){
        await nav(tab);
        const bottom=page.locator('.c-nav');
        assert.equal(await bottom.locator('button[data-v]').count(),5);
        const last=page.locator('#stage').locator('button:visible:not([disabled]),a:visible,summary:visible').last();
        await last.scrollIntoViewIfNeeded();
        await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
        const bounds=await last.boundingBox(),bar=await bottom.boundingBox();
        assert(bounds.y+bounds.height<=bar.y+1,tab+JSON.stringify({bounds,bar}));
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab);
      }
    }
    console.log('Confirmed menu product list, vendor progress and readiness after reload',before,after);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
