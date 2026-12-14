const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
for(const width of [375,1280,320,390]){
const p=await b.newPage({viewport:{width,height:840},reducedMotion:'reduce'});p.setDefaultTimeout(3000);
let errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname!=='test.medspamilestone.com')return route.abort();const file=path.join('public',u.pathname==='/start'?'start.html':u.pathname);return fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.fulfill({status:404,body:''})});
await p.goto('https://test.medspamilestone.com/start');
const section=p.locator('#take-home');await section.scrollIntoViewIfNeeded();
await p.locator('.out-cover').click();await p.locator('.out-samples canvas').first().waitFor();
assert.equal(await section.evaluate(e=>e.scrollWidth<=e.clientWidth),true);
console.log(width,errors,await section.evaluate(e=>[e.scrollWidth,e.clientWidth,e.offsetHeight]));
for(let j=0;j<9;j++){await p.locator('#out-pages li button').nth(j).click();assert.equal(await p.locator('.out-detail h4').isVisible(),true);await p.locator('.out-return').click()}
await p.locator('.out-browse').click();
for(let i=0;i<15;i++){await p.locator('.out-art canvas').waitFor();assert.equal(await p.locator('.out-controls span').innerText().then(t=>t.endsWith((i+1)+' / 15')),true);await p.getByLabel('Next design').click()}
await p.keyboard.press('Escape');assert.equal(await p.locator('dialog[open]').count(),0);
assert.match(await p.locator('[data-track=buy-binder]').getAttribute('href'),/^https:\/\/buy.stripe.com\/test_/);assert.deepEqual(errors,[]);await p.emulateMedia({reducedMotion:'no-preference'});await p.reload();await p.locator('.out-case').scrollIntoViewIfNeeded();await p.locator('.out-cover[aria-expanded=true]').waitFor({state:'attached'});await p.close()
}}finally{await b.close()}})()