// Optional public sales measurement. No visitor data or URL forwarded from the host page.
(() => {
  'use strict';
  const origin='https://medspamilestone.com';
  if (location.origin!==origin || top!==self || !/^\/(start|welcome)(?:\.html)?\/?$/.test(location.pathname)) return;
  const sales=location.pathname.startsWith('/start'), key='mm-ad-choice-v1';
  const blocked=()=>navigator.globalPrivacyControl===true || navigator.doNotTrack==='1';
  const read=()=>{try{return localStorage.getItem(key)}catch{return 'no'}};
  const allowed=()=>!blocked() && read()==='yes';
  const settings=document.createElement('button');
  settings.type='button'; settings.textContent='Ad privacy choices';
  settings.style.cssText='display:block;margin:16px auto 90px;padding:12px;color:#583146;background:#fcf8f3;border:1px solid #9a5667;border-radius:12px;cursor:pointer';
  document.body.append(settings);
  const dialog=document.createElement('dialog');
  dialog.style.cssText='max-width:min(390px,90vw);box-sizing:border-box;border:1px solid #c9a05f;border-radius:20px;background:#fcf8f3;color:#583146;padding:22px;font:16px/1.45 system-ui;z-index:2147483646;position:fixed;inset:12px 12px auto auto;margin:0';
  dialog.setAttribute('aria-label','Optional ad measurement');
  dialog.innerHTML='<strong>Help us measure our ads?</strong><p>With your permission, Meta receives website visits, sign-ups, checkout starts and completed purchases, including amount, browser and network information. Meta may use cookies. Your plan and form answers stay private. <a href="/privacy">Privacy</a></p><p hidden>Your browser or storage settings keep measurement off.</p><button type="button">Decline</button> <button type="button">Allow</button>';
  document.body.append(dialog);
  const [no,yes]=dialog.querySelectorAll('button');
  for(const b of [no,yes]) b.style.cssText='padding:12px 18px;background:#583146;color:white;border:0;border-radius:12px;cursor:pointer';
  function show(){
    yes.disabled=blocked();
    dialog.querySelector('p:last-of-type').hidden=!blocked();
    if(!dialog.open) dialog.show();
  }
  settings.onclick=show;
  let frame,ready=false,queue=[];
  function stop(){frame?.remove();frame=null;ready=false;queue=[]}
  function send(event){
    if(!allowed()) return stop();
    if(ready) frame.contentWindow.postMessage(event,'*'); // sandbox has an opaque origin
    else queue.push(event);
  }
  function start(){
    if(frame || !allowed()) return;
    frame=document.createElement('iframe');
    frame.hidden=true; frame.title='Optional ad measurement';
    frame.sandbox='allow-scripts'; frame.referrerPolicy='no-referrer';
    frame.src='/ad-events';
    document.body.append(frame);
    if(sales){send('PageView');send('ViewContent')}
  }
  addEventListener('message',e=>{
    if(!frame || e.source!==frame.contentWindow || e.origin!=='null' || e.data!=='mm-ready' || ready) return;
    ready=true;queue.splice(0).forEach(send);
  });
  function choose(v){
    stop();
    try{localStorage.setItem(key,v)}catch{
      dialog.querySelector('p:last-of-type').hidden=false;
      if(v==='no') dialog.close();
      return;
    }
    dialog.close();start();
  }
  yes.onclick=()=>choose('yes'); no.onclick=()=>choose('no');
  addEventListener('storage',()=>{if(!allowed())stop()});
  addEventListener('pageshow',()=>{if(!allowed())stop()});
  if(sales){
    let lead=false, last=0;
    window.mmAdLead=()=>{if(!lead && allowed()){lead=true;send('Lead')}};
    window.mmAdCheckout=()=>{if(Date.now()-last>1500){last=Date.now();send('InitiateCheckout')}};
  }else{
    window.mmAdSale=receipt=>{
      if(!allowed() || !receipt || !/^[a-f0-9]{64}$/.test(receipt.id) || receipt.cents!==8900) return;
      const marker='mm-sale-'+receipt.id;
      try{
        if(localStorage.getItem(marker)) return;
        localStorage.setItem(marker,'1');
      }catch{return}
      send({sale:receipt.id});
    };
  }
  if(allowed()) start();
  else if(sales && !blocked() && !read()) show();
})();
