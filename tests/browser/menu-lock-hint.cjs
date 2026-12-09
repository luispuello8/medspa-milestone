// Build 101/102: My Menu names what is not finished yet (a treatment without a price) in a quiet note that opens it,
// and Money leaves it out. Build 154: nothing locks; her priced treatments count as soon as they are saved.
// Real engine and customer UI.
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
    const plan=fx.G.setOffering(fx.menu(fx.vision(),{single:65}),fx.K,{name:'Glownar',service:'skin',kind:'treatment',approaches:['hands-on'],visit:'trt:hydrating',uses:[],status:'ready'},fx.D);
    await page.goto(origin+'/companion?sample=1');
    await page.waitForFunction(()=>window.MMCompanionHost?.guide && document.querySelector('nav [data-v]'));
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(key));
      s.guide=plan;s.answers=answers;localStorage.setItem(key,JSON.stringify(s));
    },{plan,answers:fx.A({role:'esthetician',services:['skin'],region:'Rhode Island'})});
    await page.reload();
    await page.waitForFunction(()=>window.MMCompanionHost?.guide && document.querySelector('nav [data-v]'));
    await page.locator('.c-nav button:has-text("My Menu")').first().click();
    // Build 154: nothing locks. Her priced facial counts at once; the note names Glownar and opens it.
    const hint=page.locator('.vf-build-dock .tm-lock-hint');
    await hint.waitFor();
    assert.equal(await page.locator('[data-v-action=menu-done],[data-v-action=menu-unlock],.vf-ember').count(),0,'no lock or seal');
    assert.match(await hint.innerText(),/Add a price and a visit time to Glownar so it counts in your numbers[.][^]*Set price/);
    assert.match(await page.locator('.tm-seal').innerText(),/Candle 02 · Menu ready/);
    assert.ok(await page.evaluate(()=>MMCompanionHost.guide().vision.myMenu.counts));
    await hint.click();
    await page.locator('.c-layer.is-open').last().waitFor();
    // Build 172: the one treatment editor opens on Glownar, with the cursor in its empty price.
    const editor=page.locator('.c-layer.is-open').last();
    assert.equal(await editor.locator('form.md-add [name=name]').inputValue(),'Glownar');
    assert.equal(await page.evaluate(()=>document.activeElement?.name),'amount');
    await page.keyboard.press('Escape');
    await page.locator('.c-layer.is-open').waitFor({state:'detached'}).catch(()=>{});
    // Money counts only what has a price.
    const counted=await page.evaluate(()=>{const v=MMCompanionHost.guide().money.verified.visit;return (v.draft||v).treatments.map(r=>r.name);});
    assert.ok(!counted.includes('Glownar') && counted.includes('Classic Facial'), counted.join(', '));
    assert.deepEqual(errors,[]);
    console.log(width+' px passed: no lock; the priced facial counts, the note names Glownar and opens it; Money leaves it out.');
  }finally{await page.close()}
}
(async()=>{
  const fx=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try{for(const w of [320,375,1280])await check(browser,w,fx)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
