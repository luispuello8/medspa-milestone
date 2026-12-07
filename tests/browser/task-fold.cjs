// Exercise the actual editors with alternative founder profiles and the catalog's conditional choices.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
async function run(){
  const f=await import('../fixtures/connected-lib.mjs'), {G,K,D}=f;
  const ids=new Set([...K.steps,...K.decisions,...K.compliance].map(x=>x.id));
  const cases=[];
  for(const [role,variant] of [['esthetician',-1],['np',0],['other',1],['rn',2],['esthetician',2]]){
    const services=K.services.map(s=>s.id),answers=f.A({role,services});
    let plan=f.menu();
    for(const service of services)plan=G.setIntent(plan,K,service,'open',D);
    if(variant>=0){
      for(const d of K.decisions)plan=G.choose(plan,K,d.id,d.options[Math.min(d.options.length-1,variant)].id,D);
    }
    if(role==='rn')plan=G.choose(plan,K,'dec:email','other',D,'Practice mail');
    const g=f.guide(plan,{answers});
    const visible=new Set([...g.roadmap.items,...g.comply,...g.areas.flatMap(a=>a.decisions)].map(i=>i.id));
    const tasks=[...ids].filter(id=>visible.has(id));
    tasks.forEach(id=>ids.delete(id));
    cases.push({plan,answers,tasks});
  }
  assert.deepEqual([...ids],[],'conditional task coverage');
  let busy=f.menu();
  for(const id of ['step:space-included','step:sup-apply','step:biz-register'])busy=G.pinStep(busy,K,id,D);
  let overdue=G.scheduleCallback(busy,K,'step:sup-apply',D,'Call the supplier about the opening order');
  overdue=G.scheduleCallback(overdue,K,'step:space-included',D,'Confirm who pays the water bill');
  let blocked=G.setBlank(overdue,K,'opening_date',G.addDays(D,5));
  blocked=G.setWaitDays(blocked,K,'step:biz-register',30);
  assert.ok(f.guide(blocked).feasibility.blocker);
  let complete=f.finished(f.lockedMenu());
  complete=G.completeServiceVision(f.input(complete),'know');
  complete=G.setCapital(complete,5000);
  complete=G.reviewMoney(complete,K,f.guide(complete).money.review.rev,D);
  assert.equal(f.guide(complete).homeJourney.lit,7);
  for(const plan of [f.begin(''),busy,overdue,blocked,complete])cases.push({plan,answers:f.A(),tasks:[]});
  const width=Number(process.env.FOLD_WIDTH || 375),height=Number(process.env.FOLD_HEIGHT || 812);
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[],failures=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date(D+'T18:00:00Z'));
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname!=='studio.test')return r.abort();
      const file=path.join(__dirname,'../../public',u.pathname==='/companion'?'companion.html':u.pathname);
      return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
    });
    await page.goto('https://studio.test/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    for(const {plan,answers,tasks} of cases){
      await page.evaluate(({plan,answers})=>{
        const key='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(key));
        localStorage.setItem(key,JSON.stringify({...s,guide:plan,answers}));
      },{plan,answers});
      await page.reload();
      await page.locator('nav [data-v=today]').click();
      const home=await page.locator('.th-home .tc-actions,.th-home>.wd-card.th-plan').first().boundingBox(); // Build 120: the card's actions stay above the nav
      const nav=await page.locator('.c-nav').boundingBox();
      if(home.y+home.height>nav.y+1)failures.push(['Today',Math.round(home.y+home.height-nav.y)]);
      if(tasks.length)await page.locator('nav [data-v=milestone]').click();
      for(const id of tasks){
        const safety=id.startsWith('comp:');
        // Build 122: My Milestone has one view; a safety record opens from its milestone or directly.
        const selector=page.locator('[data-ms-task]');
        if(safety){
          await page.evaluate(id=>MMConnected.actions.safetyItem(id),id);
        }else if(await selector.locator('option[value="'+id+'"]').count()){
          await selector.selectOption(id);
        }else{
          // Vision owns brand feel. A previously chosen decision can also be reopened from its editor.
          assert(id.startsWith('dec:'),id);
          await page.evaluate(id=>MMCompanionHost.startDecision(id),id);
        }
        const layer=page.locator('.c-layer.is-open').last();
        while(await layer.locator('.c-answer').count()){
          await layer.locator('.c-answer').first().click();
          await layer.locator('.c-answer.is-picked').waitFor({state:'detached'});
        }
        const result=await layer.evaluate(l=>{
          const known=l.querySelector('[data-confirm-known]'), send=l.querySelector('.ms-quote-page [data-mail]');
          const first=l.querySelector('.ms-questions,.rg-sheet ol,.ms-locked-context');
          const action=known||send||l.querySelector('[data-choose],[data-room-done],[data-finish],form button[type=submit]');
          // Sprint 2: a task with questions is answered through Log answers (its note folds away).
          const input=known||send||l.querySelector('[data-cx=logAnswers]')||l.querySelector('.ms-option-picker select,.rg-sheet textarea,.s-record input,.s-record textarea,form select');
          if(!first||!action||!input)return 'missing guidance, answer or primary action';
          for(const [key,el] of [['guidance',first],['answer',input],['action',action]]){
            const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
            if(!r.width||r.top<0||r.bottom>innerHeight+1||!el.contains(document.elementFromPoint(x,y)))return key+' at '+[r.top,r.bottom].map(Math.round).join('..');
          }
          const owner=l.querySelector('.c-page,.c-sheet-body');
          const essential=owner.querySelectorAll('input:not([type=hidden]),select,textarea,button,summary');
          for(const control of essential){
            if(Array.from(owner.querySelectorAll('details:not([open])')).some(d=>d.contains(control)&&d.firstElementChild!==control))continue;
            const r=control.getBoundingClientRect();
            if(!r.width||!r.height||!control.checkVisibility())continue;
            if(r.bottom>innerHeight+1 || r.top<0 || r.left< -1 || r.right>innerWidth+1 || (!control.disabled && !control.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))))return (control.name||control.textContent||control.tagName).trim().slice(0,36)+' extends past viewport';
          }
          return '';
        });
        if(result)failures.push([id,result]);
        await layer.getByRole('button',{name:'Close',exact:true}).first().click();
        await layer.waitFor({state:'detached'});
      }
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(failures,[]);
    console.log(width+' × '+height+': Today and all '+cases.reduce((n,c)=>n+c.tasks.length,0)+' catalog editors passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
