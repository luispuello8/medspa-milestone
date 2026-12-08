// Direct editing on a plan saved before Build 154.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
async function check(browser, width, fx) {
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5500);
  const origin='https://companion.test';
  await page.clock.setFixedTime(new Date(fx.D+'T17:00:00Z'));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!==origin)return r.abort();
    if(url.pathname==='/build.json')return r.fulfill({json:{}});
    const file=path.join(assets,url.pathname==='/companion'?'companion.html':url.pathname);
    return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
  });
  try {
    // Her menu: a priced facial, and a treatment named after her device with no price and no time yet. Not locked.
    const plan=fx.G.setOffering(fx.lockedMenu(fx.menu(fx.vision(),{single:65})),fx.K,{name:'Glownar',service:'skin',kind:'treatment',approaches:['hands-on'],visit:'trt:hydrating',uses:[],status:'ready'},fx.D);
    await page.goto(origin+'/companion?sample=1');
    await page.locator('nav [data-v=services]').waitFor();
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(key));
      s.guide=plan;s.answers=answers;localStorage.setItem(key,JSON.stringify(s));
    },{plan,answers:fx.A({role:'esthetician',services:['skin'],region:'Rhode Island'})});
    await page.reload();
    await page.locator('nav [data-v=services]').waitFor();
    await page.locator('.c-nav button:has-text("My Menu")').first().click();
    const moneyNames=()=>page.evaluate(()=>MMCompanionHost.guide().money.verified.visit.treatments.map(r=>r.name));
    assert.ok(!(await moneyNames()).includes('Glownar'));
    const row=page.locator('.tm-card').filter({has:page.getByRole('heading',{name:'Glownar'})});
    await row.getByRole('button',{name:'Set price for Glownar'}).click();
    const form=page.locator('.c-layer.is-open').last();
    await form.locator('[name=amount]').fill('95');
    await form.locator('[name=minutes]').fill('45');
    await form.locator('[data-save]').click();
    await page.waitForFunction(()=>MMCompanionHost.guide().money.verified.visit.treatments.some(r=>r.name==='Glownar'));
    await row.getByRole('button',{name:'Remove Glownar from menu'}).click();
    await page.getByRole('button',{name:'Remove from menu',exact:true}).click();
    await row.waitFor({state:'detached'});
    assert.ok(!(await moneyNames()).includes('Glownar'));
    await page.reload();
    assert.ok(!(await moneyNames()).includes('Glownar'));
    await page.locator('nav [data-v=services]').click();
    await page.locator('.fa-dismiss[data-v-action=remove-vision-service][data-v-id=skin]').click();
    await page.locator('[data-mm-confirm=yes]').click();
    await page.waitForFunction(()=>!MMCompanionHost.guide().vision.services.find(s=>s.id==='skin').inVision);
    assert.ok(!(await moneyNames()).includes('Classic Facial'));
    const add=page.getByRole('button',{name:'Add another service'});
    if(await add.isVisible())await add.click();
    await page.locator('[data-v-action=status-add][data-v-id=skin]').click();
    await page.waitForFunction(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='skin').inVision);
    assert.deepEqual(errors,[]);
    console.log(width+' px passed: priced, removed, reloaded and opened Services for editing.');
  }finally{await page.close()}
}
(async()=>{
  const fx=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try{for(const w of [320,375,1280])await check(browser,w,fx)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
