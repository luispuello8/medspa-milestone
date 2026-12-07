const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
(async()=>{
  const f=await import('../fixtures/connected-lib.mjs'),{G,K,D}=f;
  let plan=G.completeServiceVision(f.input(f.lockedMenu()),'know');
  const browser=await chromium.launch({channel:'chrome'});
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
    await page.reload();await nav('milestone');
    const progress=()=>page.evaluate(()=>{
      const g=MMCompanionHost.guide();return {score:g.homeJourney.readiness,done:g.tiles.find(t=>t.id==='vendors').done,lit:g.homeJourney.lit};
    });
    const before=await progress();
    await page.locator('[data-ms-task]').selectOption('step:sup-list');
    assert.match(await page.getByRole('dialog').innerText(),/Face Reality/);
    assert(await page.getByRole('dialog').locator('.rg-chip img').count());
    await page.getByRole('button',{name:'Yes, mark done'}).click();
    await page.reload();
    const after=await progress();
    assert.equal(after.done,before.done+1);assert(after.score>before.score);assert.equal(after.lit,before.lit);
    await nav('milestone');
    await page.locator('[data-cx=tile][data-id=space]').click();
    const list=page.locator('.cx-list');
    assert.match(await list.locator('.ms-pickers + .ms-locked-context').innerText(),/Face Reality/);
    const labels=await list.locator('.cx-row-text small').allTextContents();
    assert(labels.every(label=>label.trim().split(/\s+/).length<=5));
    assert(await list.locator('.cx-queued').count());
    const fifth=await list.locator('.cx-row').nth(4).boundingBox(),bar=await page.locator('.c-nav').boundingBox();
    assert(fifth.y+fifth.height<=bar.y,JSON.stringify({fifth,bar}));
    const openQuote=async()=>{await nav('milestone');await page.locator('[data-cx=tile][data-id=vendors]').count() && await page.locator('[data-cx=tile][data-id=vendors]').click();
      if(await page.locator('[data-ms-chapter]').count())await page.locator('[data-ms-chapter]').selectOption('vendors');
      await page.locator('[data-ms-task]').selectOption('step:sup-terms');};
    await openQuote();
    const quote=page.locator('.ms-quote-page').last();
    assert.match(await quote.locator('[data-mail]').getAttribute('href'),/^mailto:.*body=/);
    assert(await quote.getByRole('button',{name:'Copy message'}).isVisible());
    assert(!await quote.locator('[name=quote]').isVisible());
    await quote.getByText('Message preview',{exact:true}).click();
    await quote.locator('summary').filter({hasText:'Prepared message and instructions'}).click();
    const lastAsk=quote.locator('.s-asks li').last();
    await lastAsk.scrollIntoViewIfNeeded();
    const ask=await lastAsk.boundingBox(),foot=await quote.locator('footer').boundingBox();
    assert(ask.y+ask.height<=foot.y+1);
    await quote.getByText('Already sent? Enter quote').click();
    await page.reload();await openQuote();
    assert.match(await quote.innerText(),/Message sent · Waiting on/);
    const input=quote.locator('[name=quote]'),save=quote.getByRole('button',{name:'Save my quote'});
    for(const el of [input,save]){
      const box=await el.boundingBox();assert(box.y>=0 && box.y+box.height<=812);
    }
    await input.fill('245');await save.click();
    await page.waitForFunction(()=>MMCompanionHost.guide().shop.needs.some(n=>n.buy?.quote===245));
    await page.reload();
    for(const height of [812,667]){
      await page.setViewportSize({width:375,height});
      for(const tab of ['today','services','myMenu','money','milestone']){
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
    console.log('Confirmed locked product list, vendor progress and readiness after reload',before,after);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
