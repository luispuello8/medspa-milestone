const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const {chapter,suite}=require('./lib/road.cjs');
async function run(){
  const f=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined});
  try{for(const width of [375,320,1280]){
    const page=await browser.newPage({viewport:{width,height:812},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date(f.D+'T15:00:00Z'));
    const folder=path.resolve(__dirname,'../../public');
    await page.route('**/*',r=>{
      const url=new URL(r.request().url());if(url.host!=='studio.test')return r.abort();
      if(url.pathname==='/build.json')return r.fulfill({json:{}});
      const file=path.join(folder,url.pathname==='/companion'?'companion.html':url.pathname);
      return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
    });
    await page.goto('https://studio.test/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    const base=f.G.setSpace(f.lockedMenu(),'s1',{name:'Suite 204',picked:true});
    await page.evaluate(({p,a})=>{const key='mm-companion-sample-v2';localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),guide:p,answers:a}));},{p:base,a:f.A()});
    await page.reload();
    // Build 165: the sheet opens from the Space & Room candle on My Road (Opening essentials); My Suite > Inventory
    // shows the same list in the page (checked below).
    const open=async()=>{const space=await chapter(page,'space');await space.locator('.oi-staging [data-cx=todayInventory]').click();await page.locator('.c-layer.is-open [data-inventory]').waitFor();};
    const top=()=>page.locator('.c-layer.is-open').last();
    const row=id=>page.locator('.oi-row[data-id="'+id+'"]');
    const close=async()=>{const layer=top();await layer.getByRole('button',{name:'Close',exact:true}).first().click();await page.waitForTimeout(350);};
    const save=async()=>{await top().getByRole('button',{name:'Save changes'}).click();await page.locator('.oi-form').waitFor({state:'detached'});};
    const place=async text=>top().locator('.fu-chips label').filter({hasText:text}).click();
    await open();
    assert.equal(await page.locator('.oi-group').count(),3);
    assert.doesNotMatch(await top().textContent(),/\$|cost|price|estimate/i);
    await row('preset:gear_bed').click();await place('I own this');await place('At home');await save();
    assert.match(await row('preset:gear_bed').innerText(),/At home/);
    await row('preset:gear_bed').click();await place('In Suite 204');await save();
    assert.match(await row('preset:gear_bed').innerText(),/In Suite 204/);
    await row('preset:gear_trolley').click();await place('I own this');await place('At home');await top().getByLabel('How many?').fill('2');
    if(width===375 && process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await page.locator('.c-toast').waitFor({state:'detached',timeout:12000});await page.screenshot({path:path.join(process.env.SHOTS,'opening-item.png')});}
    await save();
    assert.match(await row('preset:gear_trolley').innerText(),/I own this\s+2 trolleys · At home/);
    const id='vision:'+f.CLEANSER;
    await row(id).click();await top().getByText('More details',{exact:true}).click();await top().getByLabel('Already ordered').check();await top().locator('[name=eta]').fill(f.D);await save();
    assert.match(await row(id).innerText(),/Arriving today/);
    const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth || [...document.querySelectorAll('.c-layer.is-open .c-panel')].some(p=>p.scrollWidth>p.clientWidth+1));
    assert.equal(await overflow(),false);
    if(width===375 && process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await page.locator('.c-toast').waitFor({state:'detached',timeout:12000});await top().getByRole('heading',{name:'Opening inventory',exact:true}).scrollIntoViewIfNeeded();await top().evaluate(s=>{for(const el of s.querySelectorAll('*'))if(el.scrollTop)el.scrollTop=0;});await page.screenshot({path:path.join(process.env.SHOTS,'opening-precheck.png')});}
    await close();await page.locator('nav [data-v=today]').click();await page.locator('[data-cx=todayPeriod][data-id=today]').click();await page.locator('.fu-week button.current').click();
    await top().locator('[data-day-act=inventory]').click();await place('I own this');await place('In Suite 204');await top().getByText('More details',{exact:true}).click();
    await top().locator('[name=expiry]').fill('2027-01');await save();
    assert.equal(await page.locator('[data-day-act=inventory]').count(),0);
    await page.reload();await page.locator('nav [data-v=today]').click();
    // Build 165: Today's My Suite card counts what she has out of her list: the same rows My Suite > Inventory shows
    // under Have it. The bed and the cleanser are in Suite 204.
    const card=(await page.locator('[data-cx=suiteOpen]').innerText()).match(/(\d+)\/(\d+) items/);
    assert.ok(card,'the My Suite card counts her items');
    await suite(page,'inventory');
    const list=page.locator('#stage [data-suite-inventory]');
    await list.locator('.oi-views .cf-more').click();await page.locator('.cf-pop').getByRole('button',{name:'Have it',exact:true}).click();
    await list.locator('[data-oi-filter=have][aria-pressed=true]').waitFor({state:'attached'});
    for(const more of await list.locator('.oi-more:not([open]) summary').all())await more.click();
    assert.equal(await list.locator('.oi-row').count(),Number(card[1]),'the card and Have it agree');
    assert.match(await list.locator('.oi-row[data-id="preset:gear_bed"]').innerText(),/In Suite 204/);
    assert.match(await list.locator('.oi-row[data-id="vision:'+f.CLEANSER+'"]').innerText(),/In Suite 204/);
    // Service Safety is My Suite's first part: the expiry she entered is a reminder there.
    await suite(page,'safety');assert.match(await page.locator('#stage').innerText(),/Expiration reminders/);
    assert.match(await page.locator('#stage').innerText(),/2027-01/);
    await page.getByText('Full safety guide',{exact:true}).click();
    assert.equal(await page.locator('#stage select').count(),0);
    assert.equal(await overflow(),false);assert.deepEqual(errors,[]);
    // Build 153: Content creation. Every row is optional until one tap; nothing on the sheet but the two answers.
    await open();await top().locator('.oi-views .cf-more').click();await page.locator('.cf-pop').getByRole('button',{name:/^Content creation/}).click();   // Build 164: behind the filter button
    assert.deepEqual(await top().locator('.oi-row .oi-state').allInnerTexts(),['Optional','Optional','Optional','Optional','Optional']);
    await row('preset:gear_camera').click();assert.equal(await top().locator('.oi-form [type=submit]').count(),0);
    assert.match(await top().innerText(),/The phone you have counts/);
    await place('I own this');await page.locator('.oi-form').waitFor({state:'detached'});
    await row('preset:gear_tripod').click();await place('I’ll get it');await page.locator('.oi-form').waitFor({state:'detached'});
    assert.match(await row('preset:gear_camera').innerText(),/I own this/);assert.match(await row('preset:gear_tripod').innerText(),/Still need/);
    await top().locator('.oi-views .cf-more').click();await page.locator('.cf-pop').getByRole('button',{name:'Still need',exact:true}).click();assert.deepEqual(await top().locator('.oi-row').evaluateAll(r=>r.map(x=>x.dataset.id)),['preset:gear_tripod']);
    assert.equal(await overflow(),false);await close();
    await open();await top().getByRole('button',{name:'Add my own product',exact:true}).click();
    assert.doesNotMatch(await top().textContent(),/\$|price|estimate|cost/i);
    assert.equal(await top().getByRole('radio',{name:'My own product'}).isChecked(),true);
    await top().getByLabel('Item name').fill('Extra towels');await place('Room gear');await top().getByLabel('How many?').fill('4');await place('At home');
    await top().getByRole('button',{name:'Add item',exact:true}).click();await page.locator('.oi-form').waitFor({state:'detached'});
    await page.reload();await open();await top().locator('[data-list=gear] summary').click();
    const extra=top().locator('.oi-row').filter({hasText:'Extra towels'});assert.match(await extra.innerText(),/Qty 4 · At home/);
    await close();await page.locator('nav [data-v=money]').click();
    const moneyBed=page.locator('[data-cx=openingCost][data-id="preset:gear_bed"]').first();
    const parent=moneyBed.locator('xpath=ancestor::details[contains(@class,"ml-group")]').first();
    if(!await moneyBed.isVisible())await parent.locator(':scope > summary').click();
    await moneyBed.click();await place('Hydraulic bed');
    assert.match(await top().locator('[data-bed-source]').innerText(),/stool/i);
    assert.ok(await top().locator('[data-bed-source] a').isVisible());
    await top().getByRole('button',{name:'Save cost'}).click();await page.locator('[name=bed]').first().waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>MMGuide.selectInventorySummary(MMCompanionHost.guide()).items.find(i=>i.id==='preset:gear_bed').amount),749);
    // The tripod she will get is in To open with an amount to add; the five optional rows are not.
    const money=await page.evaluate(()=>MMCompanionHost.guide().money.board.setup.groups.flatMap(g=>g.lines.map(l=>[l.sourceEntityId,l.status])).filter(([id])=>/gear_(camera|tripod|video_light|phone_mic|overhead)/.test(id||'')));
    assert.deepEqual(money.sort(),[['preset:gear_camera','owned'],['preset:gear_tripod','missing']]);
    assert.deepEqual(errors,[]);
    await page.close();console.log(width+'px opening precheck, delivery, safety tab and hard reload passed');
  }}finally{await browser.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
