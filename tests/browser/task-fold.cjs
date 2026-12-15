// Exercise the actual editors with alternative founder profiles and the catalog's conditional choices.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {road}=require('./lib/road.cjs');   // Build 165: My Milestone retired into My Road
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
    const errors=[],failures=[],below=[];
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
      // Build 120: the card's actions stay above the nav. Since Build 141 a plan with no task card (a new plan, a finished
      // one) shows one hero card in its place. Build 161: with nothing lined up, the ways to start are the actions.
      const home=await page.locator('.th-home .tc-deck .tc-card,.th-home .le-start .mm-start').first().boundingBox();
      const nav=await page.locator('.c-nav').boundingBox();
      if(home.y+home.height>nav.y+1)failures.push(['Today',Math.round(home.y+home.height-nav.y)]);
      if(tasks.length)await road(page);
      for(const id of tasks){
        // Build 137 took the task dropdown off My Milestone, and Builds 144 to 151 open every task on her roadmap as
        // one task sheet (docs/contracts/task-sheet-standard.md). A decision that is not on her roadmap still opens
        // in its own editor.
        const sheet=await page.evaluate(id=>!!(MMCompanionHost.guide().sheet.tasks[id]),id);
        if(sheet)await page.evaluate(id=>MMCompanionHost.openWeekItem(id),id);
        else{
          assert(id.startsWith('dec:'),id);
          await page.evaluate(id=>MMCompanionHost.startDecision(id),id);
        }
        const layer=page.locator('.c-layer.is-open').last();
        await layer.waitFor();
        while(await layer.locator('.c-answer').count()){
          await layer.locator('.c-answer').first().click();
          await layer.locator('.c-answer.is-picked').waitFor({state:'detached'});
        }
        // Noted, not failed (see below): a sheet that opens with her first choice under the fold.
        if(await layer.evaluate(l=>{const c=[...l.querySelectorAll('.ts-body > .ts-card')].pop(),el=c&&(c.querySelector('[data-ts]')||c),r=el&&el.getBoundingClientRect(),
          foot=l.querySelector('.ts-foot');return !!r&&r.bottom>Math.min(innerHeight,foot?foot.getBoundingClientRect().top:innerHeight)+1;}))below.push(id);
        const result=await layer.evaluate(l=>{
          const ts=l.classList.contains('task-contract-sheet');
          // Builds 277 to 279: the business name, registration and domain steps open My Workspace, one guided form
          // (form.dw: her question as the heading, her answer, one filled button in the footer), not the task sheet.
          const dw=!ts&&!!l.querySelector('form.dw');
          // On a task sheet (standard, section 1): the guidance is the title with Ember's line, the answer is the
          // action card (her first choice in it, or its one line when there is nothing to choose yet), and the action
          // is the foot, stuck to the bottom (the one filled button, else "Do this later").
          const card=ts?[...l.querySelectorAll('.ts-body > .ts-card')].pop():null;
          const first=ts?l.querySelector('.ts-ember,.cx-sheet-head h2'):dw?l.querySelector('form.dw h3'):l.querySelector('.ms-questions,.mq-list,.rg-sheet ol,.ms-locked-context');
          const action=ts?l.querySelector('.ts-foot .primary,.ts-foot .ts-link'):dw?l.querySelector('form.dw footer .primary'):l.querySelector('[data-choose],[data-room-done],[data-finish],form button[type=submit]');
          const input=ts?(card&&(card.querySelector('[data-ts]')||card))||l.querySelector('.ts-foot [data-ts=complete]'):
            dw?l.querySelector('form.dw input:not([type=hidden]),form.dw select,form.dw textarea')||action:
            l.querySelector('.ms-option-picker select,.rg-sheet textarea,.s-record input,.s-record textarea,form select');
          if(!first||!action||!input)return 'missing guidance, answer or primary action';
          const covered=el=>{const r=el.getBoundingClientRect();return !el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));};
          const onScreen=el=>{const r=el.getBoundingClientRect();return r.width&&r.top>=0&&r.bottom<=innerHeight+1&&!covered(el);};
          // The task sheet standard puts looks over the fold (section 4): a sheet may scroll inside itself, so on a
          // sheet the guidance and the foot are on screen when it opens, and her answer and every other control are
          // reachable there: scrolled to, nothing covers them (the sticky foot included) and nothing runs sideways.
          const reach=el=>{el.scrollIntoView({block:'center',behavior:'instant'});return onScreen(el);};
          for(const [key,el] of [['guidance',first],['answer',input],['action',action]]){
            const r=el.getBoundingClientRect();
            if(!(key==='answer'&&(ts||dw)?reach(el):onScreen(el)))return key+' at '+[r.top,r.bottom].map(Math.round).join('..');
          }
          const owner=l.querySelector('.c-page,.c-sheet-body');
          const essential=owner.querySelectorAll('input:not([type=hidden]),select,textarea,button,summary');
          for(const control of essential){
            if(Array.from(owner.querySelectorAll('details:not([open])')).some(d=>d.contains(control)&&d.firstElementChild!==control))continue;
            let r=control.getBoundingClientRect();
            if(!r.width||!r.height||!control.checkVisibility())continue;
            if(ts||dw){control.scrollIntoView({block:'center',behavior:'instant'});r=control.getBoundingClientRect();}
            if(r.bottom>innerHeight+1 || r.top<0 || r.left< -1 || r.right>innerWidth+1 || (!control.disabled && covered(control)))return (control.name||control.textContent||control.tagName).trim().slice(0,36)+' extends past viewport';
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
    if(below.length)console.log('Note: these sheets open with her first choice below the fold (reachable by scrolling): '+below.join(', '));
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
