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
// Build 279 (engine 1.8.57): the same domain sheet for a founder who has NOT chosen where her email lives.
// Before this build the two domain tasks did not exist for her. Money stays untouched until she confirms a domain.
(async()=>{
 const f=await import('../fixtures/connected-lib.mjs');
 const browser=await pw.chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 let p;
 try{
 for(const email of ['undecided','other']){
 const plan=newFounder(f);
 plan.work.guide=email==='other'?f.G.choose(f.lockedMenu(),f.K,'dec:email','other',f.D):f.lockedMenu();
 p=await open(browser,f,{plan});
 const tap=id=>p.tap('[data-domain="'+id+'"]');
 const money=()=>p.evaluate(()=>{const g=window.MMConnected.guide(),l=g.money.board.monthly.groups.flatMap(x=>x.lines).find(x=>x.id==='cost:domain');return {line:l?{billed:l.billed,amount:l.amount,status:l.status}:null,missing:g.money.board.monthly.missing,total:g.money.board.monthly.total};});
 const road=id=>p.evaluate(id=>{const i=window.MMConnected.guide().roadmap.items.find(x=>x.id===id);return i&&{required:i.required,done:i.done};},id);
 const shot=async n=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('.dw').scrollWidth<=document.querySelector('.dw').clientWidth+1));
   if(shots)await p.screenshot({path:shots+'/'+W+'-'+email+'-'+n+'.png'});
 };
 const first=await money();
 assert.equal(first.line,null,email+': no domain bill before she starts');
 assert.deepEqual(await road('step:domain-pick'),{required:false,done:false});
 // The task is on her plan and opens the guided sheet.
 await p.evaluate(()=>window.MMConnected.taskDetail('step:domain-pick') && true);await p.calm();
 await p.locator('.dw [name=address]').waitFor();
 await p.fill('.dw [name=address]','studio.example');await shot('address');
 assert.deepEqual(await money(),first,'typing a draft changes nothing in Money');
 await tap('later');await p.reload();await p.tap('.dw-resume');
 assert.equal(await p.inputValue('.dw [name=address]'),'studio.example');
 await tap('check');await tap('choose');
 assert.deepEqual(await road('step:domain-pick'),{required:false,done:true});
 assert.deepEqual(await money(),first,'choosing an address changes nothing in Money');
 await tap('own');
 // She confirmed she controls a domain: now the yearly cost is in Money, unknown and never zero.
 let m=await money();
 assert.deepEqual(m.line,{billed:null,amount:null,status:'missing'});assert.equal(m.missing,first.missing+1);assert.equal(m.total,first.total);
 await tap('unknown');assert.match(await p.innerText('.dw'),/Unknown/);await shot('unknown');
 await tap('price');await p.fill('.dw [name=price]','24');await tap('quote');await shot('review');
 assert.match(await p.innerText('.dw'),/\$2.00/);
 m=await money();assert.deepEqual(m.line,{billed:24,amount:2,status:'mine'});assert.equal(m.missing,first.missing);
 assert.equal(Math.round((m.total-first.total)*100),200);
 await tap('finish');await p.reload();assert.equal(await p.locator('.dw-resume').count(),0);
 assert.deepEqual(await road('step:domain-buy'),{required:false,done:true});
 // Her email choice arrives later: the same two tasks now count, still done, the price kept, one row each.
 await p.evaluate(()=>{const key='mm-launch-preview-v2',plan=JSON.parse(localStorage.getItem(key));plan.work.guide=window.MMGuide.choose(plan.work.guide,window.MMGuideKnowledge,'dec:email','google',new Date().toISOString().slice(0,10));localStorage.setItem(key,JSON.stringify(plan));});
 await p.reload();await p.locator('.th-home').waitFor();
 assert.deepEqual(await road('step:domain-pick'),{required:true,done:true});assert.deepEqual(await road('step:domain-buy'),{required:true,done:true});
 assert.equal(await p.evaluate(()=>window.MMConnected.guide().roadmap.items.filter(i=>/domain/.test(i.id)).length),2);
 assert.equal((await money()).line.billed,24);
 assert.deepEqual(p.errors,[]);await p.close();
 }
 console.log('passed',W);
 }catch(e){if(p)console.log(p.errors,(await p.locator('body').innerText()).slice(-600));throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
