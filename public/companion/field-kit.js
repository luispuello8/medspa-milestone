/* My Suite, the Founder Field Kit screen (Claude, Build 237). Contract: docs/contracts/field-kit.md.

   Inside My Opening Binder's "Founder field kit". Preview, personalize if needed, export. Not a design editor.
     the collection   one tile per resource of the Linen collection (what each says: public/field-kit/linen-layouts.js)
     one resource     a sheet with the real preview (public/field-kit/linen-render.js draws it), the few details her
                      plan does not hold, and Save PDF / Save PNG

   WHERE EACH DETAIL COMES FROM
     her plan          practice name, brand colours, her priced menu, opening date (the engine's guide; read only)
     her device        her logo (MMDeviceLogo), read for the drawing and never sent anywhere
     typed here        contact details, links, hours, terms. They stay in this page for this visit only: not in her
                       plan, not on her device, not on the server. Closing the app forgets them.
   The one thing this screen saves is her practice name, when her plan has none yet: the plan's own field, through the
   engine's own G.setBlank, so she answers once and every screen has it.

   To extend: a new detail is one line in FIELD (its label and example). A new confirmation is one line in CHECK. */
(function (ui) {
  'use strict';
  const {esc}=ui, FK=()=>window.MMFieldKit, DRAW=()=>window.MMFieldKitRender;
  const typed={}, agreed={};
  const FIELD={practice:['Your business name',''],contact:['Email or phone for the card','hello@yourstudio.com'],bookingUrl:['Your booking link','https://'],
    notice:['Notice you ask for','24 hours'],bookingContact:['Where clients reach you','Email or phone'],latePolicy:['Late or missed visit terms','Your own words'],exceptionPolicy:['Unexpected changes','Your own words'],
    giftValue:['Gift amount or treatment','$100'],giftReference:['Certificate number','001'],giftTerms:['Gift terms','Your own words'],reviewUrl:['Your review link','https://'],
    instagramHandle:['Instagram name','@yourstudio'],instagramUrl:['Instagram link','https://'],eventDate:['Day','Saturday, March 20'],eventTime:['Time','11 am to 2 pm'],eventLocation:['Where','Your address'],
    rsvp:['RSVP to','Email or phone'],providerName:['Your name','First and last name'],providerIntro:['A line about you','One or two sentences'],hours:['Your hours, one line per day','Monday: 10 am to 5 pm']};
  const LONG=['latePolicy','exceptionPolicy','giftTerms','providerIntro','hours'];
  const CHECK={termsReviewed:'I reviewed these terms for my state and my business.',readyToAnnounce:'My booking link works and I am ready to share this.',confirmPricedRowsOnly:'Leave off treatments that have no price yet.'};
  const NEED={menu:'a priced treatment on My Menu',termsReviewed:'your review of the terms',readyToAnnounce:'your go-ahead to share',confirmPricedRowsOnly:'your OK to leave off unpriced treatments'};
  const FORMAT={document:'Letter page',card:'5 x 7 card',landscape:'7 x 5 card',social:'Square post'};
  const NOTE={'appointment-reminder':'Appointment reminder','client-follow-up':'Client follow-up'};

  // "Monday: 10 am to 5 pm" -> { day, hours }. The first colon that is followed by a space splits, so "10:30" stays whole.
  const hoursOf=text=>String(text||'').split('\n').map(line=>{const m=line.match(/^\s*([^:]+?)\s*:\s+(.+?)\s*$/)||line.match(/^\s*([^:]+?)\s*:(.+?)\s*$/);return m?{day:m[1],hours:m[2].trim()}:null;}).filter(Boolean);
  const demo=()=>!!ui.host.isSample();
  const dataOf=g=>FK().project(g.practiceName?g:{...g,practiceName:typed.practice||''},{...typed,hours:hoursOf(typed.hours)});
  const optionsOf=id=>({demo:demo(),...(agreed[id]||{})});
  const specOf=(g,id)=>FK().build(id,dataOf(g),optionsOf(id));
  // A link that passes the rules but is too long for a QR code cannot be exported either.
  const qrFits=s=>!s.qrUrl||!!DRAW().qr(s.qrUrl);

  ui.fieldKitGallery=g=>{
    if(!FK()||!DRAW())return '';
    const d=dataOf(g);
    const tiles=FK().defs.map(def=>{
      const s=FK().build(def.id,d,optionsOf(def.id)), tone=DRAW().tone(def.id);
      return '<button type="button" class="fk-tile" data-cx="fieldKitOpen" data-id="'+esc(def.id)+'"><span class="fk-mini is-'+tone+' is-'+esc(def.layout)+'" aria-hidden="true"><b>'+esc(s.title.replace(/\[[^\]]*\]/g,'').trim()||def.title)+'</b></span>'+
        '<strong>'+esc(def.title)+'</strong><small>'+esc(FORMAT[def.layout]||'')+'</small></button>';
    }).join('');
    const notes=Object.keys(NOTE).map(id=>'<article class="bn-script"><h4>'+esc(NOTE[id])+'</h4><p>'+esc(FK().message(id,d.practice))+'</p><button type="button" class="bn-copy" data-cx="fieldKitCopy" data-id="'+esc(id)+'">Copy message</button></article>').join('');
    return '<section class="fk" data-field-kit><h4 class="fk-head">Linen collection</h4><p class="fk-sub">Made from your plan. Preview, add what is missing, save.</p><div class="fk-grid">'+tiles+'</div>'+
      '<h4 class="fk-head">Messages to copy</h4>'+notes+'</section>';
  };
  ui.actions.fieldKitCopy=id=>{
    const text=FK().message(id,dataOf(ui.guide()).practice), no=()=>ui.host.toast('Could not copy on this browser.');
    if(!text)return;
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>ui.host.toast('Message copied'),no);else no();
  };

  function formOf(g,def,s){
    const checks=Object.keys(CHECK).filter(k=>FK().build(def.id,dataOf(g),{demo:demo()}).missing.includes(k));
    const keys=def.required.filter(k=>k!=='menu'&&(k!=='practice'||!g.practiceName));
    if(!keys.length&&!checks.length)return '';
    const input=k=>{
      const [label,example]=FIELD[k]||[k,''], value=typed[k]||'';
      return '<label class="fk-field"><span>'+esc(label)+'</span>'+(LONG.includes(k)?'<textarea name="'+esc(k)+'" rows="'+(k==='hours'?4:2)+'" placeholder="'+esc(example)+'">'+esc(value)+'</textarea>'
        :'<input type="'+(/Url$/.test(k)?'url':'text')+'" name="'+esc(k)+'" value="'+esc(value)+'" placeholder="'+esc(example)+'" autocomplete="off" autocapitalize="'+(/Url$|Handle$|contact|rsvp/i.test(k)?'off':'sentences')+'">')+'</label>';
    };
    return '<form class="fk-form" data-fk-form novalidate><h3>Make it yours</h3>'+keys.map(input).join('')+
      checks.map(k=>'<label class="fk-check"><input type="checkbox" name="'+k+'"'+((agreed[def.id]||{})[k]?' checked':'')+'><span>'+esc(CHECK[k])+'</span></label>').join('')+
      (keys.some(k=>k!=='practice')?'<p class="fk-private">What you type here stays on this screen. It is not saved to your plan.</p>':'')+'</form>';
  }
  function statusOf(s){
    if(s.canExport&&qrFits(s))return '';
    if(s.canExport)return 'That link is too long for a QR code. Use a shorter link.';
    const words=s.missing.map(k=>NEED[k]||(FIELD[k]?FIELD[k][0].toLowerCase():k));
    return 'To save this, add '+words.join(', ')+'.';
  }
  function actionsOf(s){
    const ok=s.canExport&&qrFits(s), note=statusOf(s);
    return (note?'<p class="fk-need">'+esc(note)+'</p>':'')+'<div class="fk-buttons">'+s.formats.map((f,i)=>'<button type="button" class="cx-button'+(i===0?' primary':'')+'" data-fk-save="'+f.toLowerCase()+'"'+(ok?'':' disabled')+'>Save '+f+'</button>').join('')+'</div>';
  }
  async function preview(sheet,id){
    const token=sheet._fk=(sheet._fk||0)+1, s=specOf(ui.guide(),id), stage=sheet.querySelector('[data-fk-stage]');
    sheet.querySelector('[data-fk-actions]').innerHTML=actionsOf(s);
    try{
      const logoUrl=await (window.MMDeviceLogo?window.MMDeviceLogo.read().catch(()=>''):'');
      const pages=await DRAW().draw(s,{logoUrl,scale:1.5});
      if(sheet._fk!==token||!sheet.isConnected)return;
      stage.textContent='';
      pages.forEach((c,i)=>{c.className='fk-page is-'+s.layout;c.setAttribute('role','img');c.setAttribute('aria-label',s.title+(pages.length>1?', page '+(i+1)+' of '+pages.length:''));stage.appendChild(c);});
    }catch(e){ if(sheet._fk===token)stage.innerHTML='<p class="fk-wait">The preview could not be drawn. Try again.</p>'; }
  }
  const slug=text=>String(text||'').toLowerCase().replace(/\[[^\]]*\]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  async function save(sheet,id,format){
    const g=ui.guide(), s=specOf(g,id);
    if(!s.canExport||!qrFits(s)||sheet._saving)return;
    sheet._saving=true;
    try{
      const logoUrl=await (window.MMDeviceLogo?window.MMDeviceLogo.read().catch(()=>''):'');
      const pages=await DRAW().draw(s,{logoUrl,scale:2}), name=[slug(s.practice),id].filter(Boolean).join('-');
      if(format==='pdf')ui.host.saveFile(DRAW().pdf(pages,s.layout),'application/pdf',name+'.pdf');
      else for(let i=0;i<pages.length;i++)ui.host.saveFile(await DRAW().png(pages[i]),'image/png',name+(pages.length>1?'-'+(i+1):'')+'.png');
      ui.host.toast('Saved. Look in your downloads.');
    }catch(e){ui.host.toast('The file could not be made. Try again.');}
    sheet._saving=false;
  }
  ui.actions.fieldKitOpen=id=>{
    const def=FK()?.defs.find(d=>d.id===id);if(!def||!DRAW())return;
    const g=ui.guide();
    const sheet=ui.sheet(def.title,'<div class="fk-sheet" data-fk="'+esc(id)+'"><div class="fk-stage" data-fk-stage aria-live="polite"><p class="fk-wait">Drawing your preview…</p></div>'+
      formOf(g,def,specOf(g,id))+'<div class="fk-actions" data-fk-actions></div></div>');
    let timer=0;
    const redraw=()=>{clearTimeout(timer);timer=setTimeout(()=>preview(sheet,id),320);};
    sheet.addEventListener('input',e=>{
      const el=e.target, name=el.name;if(!name)return;
      if(el.type==='checkbox'){(agreed[id]=agreed[id]||{})[name]=el.checked;}else typed[name]=el.value;
      redraw();
    });
    // Her practice name is her plan's own field: leaving the box saves it there, once, for every screen.
    sheet.addEventListener('change',e=>{
      if(e.target.name!=='practice'||!ui.host.canWrite())return;
      const value=String(e.target.value||'').trim();
      if(value&&!ui.guide().practiceName)ui.host.change(q=>ui.G.setBlank(q,ui.K,'practice_name',value)||q,true);
    });
    sheet.addEventListener('submit',e=>e.preventDefault());
    sheet.addEventListener('click',e=>{const b=e.target.closest?.('[data-fk-save]');if(b&&!b.disabled)save(sheet,id,b.dataset.fkSave);});
    preview(sheet,id);
  };
})(window.MMConnected);
