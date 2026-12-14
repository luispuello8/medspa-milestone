(async function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const token=location.hash.slice(8);
  if(location.hash) history.replaceState(null,'','/account');
  const say=message=>{$('notice').textContent=message;};
  async function api(path,body,method='POST'){
    const response=await fetch('/api/plan/'+path,{method:body?method:'GET',cache:'no-store',
      headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
    if(path==='current'&&!body&&response.status===401)return null;
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'Try again in a moment.');
    return result;
  }
  function entry(){
    $('entry').hidden=$('guest').hidden=false;
    try{if(localStorage.getItem('mm-launch-preview-v2'))$('guest').textContent='Continue my plan on this device';}catch{}
    let mode='signup',challenge='',widget;
    const submit=$('link').querySelector('button');
    document.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{
      mode=button.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      submit.textContent=mode==='signup'?'Email me a sign-up link':'Email me a sign-in link';
    });
    const unavailable=()=>say('Verification is unavailable. Reload to try again.');
    api('status').then(status=>{
      if(!status.available)return unavailable();
      const script=document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onerror=unavailable;
      script.onload=()=>{widget=turnstile.render('#verify',{sitekey:status.siteKey,action:'save_plan',size:'flexible',
        callback:value=>{challenge=value;submit.disabled=false;},
        'expired-callback':()=>{submit.disabled=true;},'error-callback':unavailable});};
      document.head.append(script);
    }).catch(unavailable);
    $('link').onsubmit=async event=>{
      event.preventDefault();submit.disabled=true;say('Requesting your link…');
      try{
        await api('account',{mode,email:$('email').value.trim(),challenge});
        say('Check your inbox. If your address matches, your link will arrive shortly. Check spam or try Create account if you’re new.');
      }catch(error){say(error.message);}
      finally{turnstile.reset(widget);$('notice').scrollIntoView({block:'nearest'});}
    };
  }
  function setup(account){
    $('setup').hidden=$('leave').hidden=false;
    const chosen=new Map();
    for(const service of MMGuideKnowledge.services){
      const row=document.createElement('div'),title=document.createElement('strong');
      row.className='family';title.textContent=service.name;row.append(title);
      for(const [intent,label] of [['open','Opening with'],['considering','Considering']]){
        const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed','false');
        b.setAttribute('aria-label',label+' '+service.name);
        b.onclick=()=>{
          if(chosen.get(service.id)===intent)chosen.delete(service.id);else chosen.set(service.id,intent);
          row.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b&&chosen.has(service.id))));
        };
        row.append(b);
      }
      $('families').append(row);
    }
    $('leave').onclick=async()=>{try{await api('logout',{});location.replace('/account');}catch(e){say(e.message);}};
    $('vision').onsubmit=async e=>{
      e.preventDefault();
      if(!chosen.size)return say('Choose at least one service.');
      const button=$('vision').querySelector('.primary');button.disabled=true;
      const {planId,revision,snapshot}=account,day=new Date().toISOString().slice(0,10);
      let plan=MMGuide.begin({},day);
      for(const [id,intent] of chosen)plan=MMGuide.setIntent(plan,MMGuideKnowledge,id,intent,day);
      const services=Array.from(new Set([...chosen.keys()].map(id=>id==='peels'?'skin':id)));
      const answers={...snapshot.answers,services,role:$('role').value,microDevice:'unsure'};
      const guide=MMGuide.shareable(MMGuide.saveVision(plan,MMGuideKnowledge,day,'discover'));
      try{
        await api('current',{planId,revision,snapshot:{accountPlan:true,answers,work:{...snapshot.work,guide}}},'PUT');
        location.replace('/companion?account=1');
      }catch(err){button.disabled=false;say(err.message);}
    };
  }
  try{
    if(token)await api('claim',{token});
    const account=await api('current');
    say('');
    if(!account)return entry();
    if(account.snapshot.onboarding)return setup(account);
    location.replace('/companion?account=1');
  }catch(err){say(err.message);entry();}
})();
