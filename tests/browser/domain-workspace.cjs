const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.MM_SHOT_DIR || '';
const W = Number(process.env.MM_WIDTH || 375);
const PLAN = 'mm-launch-preview-v2';

const newFounder = f => ({v: 1, phase: 'workspace', firstName: 'Ana', answers: {blocker: 'unsure', stage: 'planning', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], role: 'esthetician'}, work: {guide: f.G.begin({}, f.D)}});

async function open(browser, f, {plan = null, motion = false} = {}) {
  const page = await browser.newPage({viewport: {width: W, height: 812}, reducedMotion: motion ? 'no-preference' : 'reduce', hasTouch: true});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    if (u.pathname.startsWith('/api/')) return r.fulfill({status: 401, json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.addInitScript(()=>{if(!localStorage.getItem('mm-companion-ui-v1'))localStorage.setItem('mm-companion-ui-v1',JSON.stringify({kept:{tour:'off|'}}));});
  if (plan) await page.addInitScript(([key, p]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(p)); }, [PLAN, plan]);
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion' + (plan ? '' : '?sample=1'));
  await page.locator('.th-home').waitFor();
  page.calm = ms => page.waitForTimeout(ms || 520);   // tap-guard.js: a second tap within 500 ms in the same spot is ignored
  page.tap = async sel => { await page.locator(sel).filter({visible: true}).first().tap(); await page.calm(); };
  return page;
}
(async()=>{
 const f=await import('../fixtures/connected-lib.mjs');
 const browser=await pw.chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 let p;
 try{
 const plan=newFounder(f);
 plan.work.guide=f.G.choose(f.lockedMenu(),f.K,'dec:email','google',f.D);
 p=await open(browser,f,{plan});
 const start=()=>p.evaluate(()=>window.MMConnected.taskDetail('step:domain-pick') && true);
 const tap=id=>p.tap('[data-domain="'+id+'"]');
 const shot=async n=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('.dw').scrollWidth<=document.querySelector('.dw').clientWidth+1));
   if(shots)await p.screenshot({path:shots+'/'+W+'-'+n+'.png'});
 };
 await start();await p.calm();
 await p.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('simulated storage failure')};});
 await p.fill('.dw [name=address]','partial');
 assert.match(await p.innerText('.dw [role=status]'),/not saved/);
 await p.evaluate(()=>{Storage.prototype.setItem=window.originalSet;});
 await p.fill('.dw [name=address]','studio.example');await shot('domain');
 await tap('later');await p.reload();await p.tap('.dw-resume');
 assert.equal(await p.inputValue('.dw [name=address]'),'studio.example');
 await tap('check');await shot('check');await tap('choose');await shot('control');await tap('own');
 await tap('unknown');assert.match(await p.innerText('.dw'),/Unknown/);await tap('price');
 await p.fill('.dw [name=price]','24');await shot('quote');
 await p.reload();await p.tap('.dw-resume');assert.equal(await p.inputValue('.dw [name=price]'),'24');
 await tap('quote');await shot('review');
 assert.match(await p.innerText('.dw'),/\$2.00/);
 await tap('finish');await p.reload();assert.equal(await p.locator('.dw-resume').count(),0);await start();await p.calm();
 assert.match(await p.innerText('.dw'),/studio.example/);
 await tap('price');await p.fill('.dw [name=price]','36');await tap('quote');
 assert.match(await p.innerText('.dw'),/\$3.00/);
 assert.deepEqual(p.errors,[]);console.log('passed',W);
 }catch(e){if(p)console.log(p.errors,(await p.locator('body').innerText()).slice(-600));throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
