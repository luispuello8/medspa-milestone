const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
async function run(){
  const f=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined});
  try{for(const width of [375,1280]){
    const page=await browser.newPage({viewport:{width,height:812},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const assets=path.resolve(__dirname,'../../public');
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());if(u.host!=='studio.test')return r.abort();
      if(u.pathname==='/build.json')return r.fulfill({json:{}});
      const file=path.join(assets,u.pathname==='/companion'?'companion.html':u.pathname);
      return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
    });
    await page.goto('https://studio.test/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    const plan=f.G.setIntent(f.begin(),f.K,'micro','open',f.D);
    const answers=f.A({role:'rn',services:['micro']});
    await page.evaluate(({plan,answers})=>{
      const k='mm-companion-sample-v2';
      localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),guide:plan,answers}));
    },{plan,answers});
    await page.reload();
    const top=()=>page.locator('.c-layer.is-open').last();
    const close=async()=>{await page.keyboard.press('Escape');await page.waitForTimeout(380);};
    await page.locator('nav [data-v=today]').click();
    await page.locator('[data-cx=todaySuppliers]').click();
    await top().getByRole('button',{name:'View arrangement'}).click();
    const vendor=()=>top().locator('[data-id="comp:waste#prompt-1"]');
    await vendor().click();
    await top().getByRole('radio',{name:'I have an answer'}).check();
    await top().locator('textarea').fill('Suite pickup service');
    await top().getByRole('button',{name:'Save answer'}).click();
    await page.locator('.mq-form').waitFor({state:'detached'});
    assert.match(await vendor().innerText(),/Suite pickup service/);
    const cost=()=>top().locator('[data-cx=taskExpense]');
    await cost().click();
    await top().getByRole('button',{name:'Add amount'}).click();
    await top().getByLabel('Monthly quote ($)',{exact:true}).fill('45');
    await top().getByRole('button',{name:'Save quote'}).click();
    await top().getByRole('button',{name:'Edit cost'}).waitFor();
    assert.match(await top().innerText(),/\$45 \/ month/);
    await close();
    assert.match(await cost().innerText(),/\$45/);
    if(process.env.SHOTS && width===375){
      fs.mkdirSync(process.env.SHOTS,{recursive:true});
      await page.screenshot({path:path.join(process.env.SHOTS,'sharps-arrangement.png')});
    }
    await page.reload();await page.locator('nav [data-v=money]').click();
    await page.locator('[data-cx=moneyPane][data-id=monthly]').click();
    const row=page.locator('.ml-row[data-row="cost:waste"]');
    assert.equal(await row.count(),1);
    if(!await row.isVisible())await row.locator('xpath=ancestor::details[1]').locator(':scope > summary').click();
    await row.getByRole('button',{name:'View arrangement'}).click();
    assert.match(await vendor().innerText(),/Suite pickup service/);
    assert.match(await cost().innerText(),/\$45/);
    await close();
    await page.locator('nav [data-v=today]').click();await page.locator('[data-cx=todaySafety]').click();
    if(process.env.SHOTS && width===375)await page.screenshot({path:path.join(process.env.SHOTS,'safety-overview.png')});
    await top().getByRole('button',{name:'By treatment',exact:true}).click();
    await top().getByRole('button',{name:'My notes',exact:true}).click();
    assert.match(await top().innerText(),/Suite pickup service/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.deepEqual(errors,[]);
    await page.close();console.log(width+'px: provider, single bill, reload and return from Money passed');
  }}finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
