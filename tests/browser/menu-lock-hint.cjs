// Build 101: My Menu says what stops it from being built (the founder, December 4: "I can't build my menu and it's
// not locked"). Build 102 ("still happening!"): a treatment without a price no longer stops it. It is named in a quiet
// note that opens it, the note is never under the button, and Money leaves it out. Real engine and customer UI.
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
    await page.locator('.wd-card').waitFor();
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(key));
      s.guide=plan;s.answers=answers;localStorage.setItem(key,JSON.stringify(s));
    },{plan,answers:fx.A({role:'esthetician',services:['skin'],region:'Rhode Island'})});
    await page.reload();
    await page.locator('.wd-card').waitFor();
    await page.locator('.c-nav button:has-text("My Menu")').first().click();
    const build=page.locator('.vf-build-dock [data-v-action=menu-done]');
    await build.waitFor();
    assert.ok(!await build.isDisabled(),'one priced treatment is enough to build');
    const hint=page.locator('.vf-build-dock .tm-lock-hint');
    assert.match(await hint.innerText(),/Glownar has no price yet, so it stays out of your numbers\.[\s\S]*Set price/);
    // The reason sits above the button, never under it.
    const h=await hint.boundingBox(), b=await build.boundingBox();
    assert.ok(h.y+h.height<=b.y+1,'the reason is above the button');
    // It opens that treatment.
    await hint.click();
    await page.locator('.c-layer.is-open').last().waitFor();
    assert.match(await page.locator('.c-layer.is-open').last().innerText(),/Glownar/);
    await page.keyboard.press('Escape');
    await page.locator('.c-layer.is-open').waitFor({state:'detached'}).catch(()=>{});
    // Build my menu locks it; Money counts only what has a price.
    await page.locator('.vf-build-dock [data-v-action=menu-done]').click();
    await page.waitForFunction(()=>MMCompanionHost.guide().vision.myMenu.locked);
    const counted=await page.evaluate(()=>{const v=MMCompanionHost.guide().money.verified.visit;return (v.draft||v).treatments.map(r=>r.name);});
    assert.ok(!counted.includes('Glownar') && counted.includes('Classic Facial'), counted.join(', '));
    assert.deepEqual(errors,[]);
    console.log(width+' px passed: builds with Glownar unpriced; the note names it, sits above the button and opens it; Money leaves it out.');
  }finally{await page.close()}
}
(async()=>{
  const fx=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try{for(const w of [320,375,1280])await check(browser,w,fx)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
