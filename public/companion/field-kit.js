/* My Suite, the Founder Field Kit screen (Claude, Build 237; Build 239). Contract: docs/contracts/field-kit.md.

   Inside My Opening Binder's "Founder field kit". Preview, personalize if needed, export. Not a design editor.
     the collection   one tile per resource of the Linen collection (what each says: public/field-kit/linen-layouts.js).
                      Each tile shows the real page, drawn small by the same code that makes the file.
     one resource     a sheet with the real preview (public/field-kit/linen-render.js draws it), the few details her
                      plan does not hold, and Save PDF / Save PNG

   WHERE EACH DETAIL COMES FROM
     her plan          practice name, brand colours, her priced menu, opening date (the engine's guide; read only)
     her device        her logo (MMDeviceLogo), read for the drawing and never sent anywhere
     typed here        contact details, links, hours, terms. They stay in this page for this visit only: not in her
                       plan, not on her device, not on the server. Closing the app forgets them.
   The one thing this screen saves is her practice name, when her plan has none yet: the plan's own field, through the
   engine's own G.setBlank, so she answers once and every screen has it.

   Build 239, from ChatGPT's review (docs/field-kit-237-qa-review.md):
     - A confirmation ("I reviewed these terms", "I am ready to share this") covers the words as they were when she
       ticked it. Changing one of those words unticks it, in every piece that uses that detail and in no other.
     - Words that do not fit a card or post at a readable size are never cut: the screen asks her to shorten them and
       Save stays off until they fit.
     - What is typed while looking at the sample never follows into her own plan, or the other way round.

   To extend: a new detail is one line in FIELD (its label and example). A new confirmation is one line in CHECK. */
(function (ui) {
  'use strict';
  const {esc}=ui, FK=()=>window.MMFieldKit, DRAW=()=>window.MMFieldKitRender;
  const typed={}, agreed={}, thumbs=new Map();
  const FIELD={practice:['Your business name',''],contact:['Email or phone for the card','hello@yourstudio.com'],bookingUrl:['Your booking link','https://'],
    notice:['Notice you ask for','24 hours'],bookingContact:['Where clients reach you','Email or phone'],latePolicy:['Late or missed visit terms','Your own words'],exceptionPolicy:['Unexpected changes','Your own words'],
    giftValue:['Gift amount or treatment','$100'],giftReference:['Certificate number','001'],giftTerms:['Gift terms','Your own words'],reviewUrl:['Your review link','https://'],
    instagramHandle:['Instagram name','@yourstudio'],instagramUrl:['Instagram link','https://'],eventDate:['Day','Saturday, March 20'],eventTime:['Time','11 am to 2 pm'],eventLocation:['Where','Your address'],
    rsvp:['RSVP to','Email or phone'],providerName:['Your name','First and last name'],providerIntro:['A line about you','One or two sentences'],hours:['Your hours, one line per day','Monday: 10 am to 5 pm']};
  const LONG=['latePolicy','exceptionPolicy','giftTerms','providerIntro','hours'];
  const CHECK={termsReviewed:'I reviewed these terms for my state and my business.',readyToAnnounce:'My booking link works and I am ready to share this.',confirmPricedRowsOnly:'Leave off treatments that have no price yet.'};
  // The same confirmation in the words of the piece it is on: a soft opening has an RSVP, not a booking link.
  const CHECK_FOR={'soft-opening':{readyToAnnounce:'These details are right and I am ready to share this.'}};
  // The confirmations that stand for the words she typed. Changing those words takes the tick back.
  const STANDS=['termsReviewed','readyToAnnounce'];
  const NEED={menu:'a priced treatment on My Menu',termsReviewed:'your review of the terms',readyToAnnounce:'your go-ahead to share',confirmPricedRowsOnly:'your OK to leave off unpriced treatments'};
  const FORMAT={document:'Letter page',card:'5 x 7 card',landscape:'7 x 5 card',social:'Square post'};
  const NOTE={'appointment-reminder':'Appointment reminder','client-follow-up':'Client follow-up'};
  const TOO_LONG='This is too long to fit. Shorten your words.';

  // "Monday: 10 am to 5 pm" -> { day, hours }. The first colon that is followed by a space splits, so "10:30" stays whole.
  const hoursOf=text=>String(text||'').split('\n').map(line=>{const m=line.match(/^\s*([^:]+?)\s*:\s+(.+?)\s*$/)||line.match(/^\s*([^:]+?)\s*:(.+?)\s*$/);return m?{day:m[1],hours:m[2].trim()}:null;}).filter(Boolean);
  const demo=()=>!!ui.host.isSample();
  // The sample and her own plan never share what was typed or ticked: moving between them starts clean.
  let mode=null;
  const own=()=>{const now=demo();if(mode!==null&&mode!==now){for(const k of Object.keys(typed))delete typed[k];for(const k of Object.keys(agreed))delete agreed[k];thumbs.clear();}mode=now;};
  const dataOf=g=>{own();return FK().project(g.practiceName?g:{...g,practiceName:typed.practice||''},{...typed,hours:hoursOf(typed.hours)});};
  const optionsOf=id=>({demo:demo(),...(agreed[id]||{})});
  const specOf=(g,id)=>FK().build(id,dataOf(g),optionsOf(id));
  // A link that passes the rules but is too long for a QR code cannot be exported either.
  const qrFits=s=>!s.qrUrl||!!DRAW().qr(s.qrUrl);
  const logoOf=()=>window.MMDeviceLogo?window.MMDeviceLogo.read().catch(()=>''):Promise.resolve('');
  // Every piece that uses `field` loses the confirmations that stood for it. Her business name is on every piece and
  // is not what a terms review or a go-ahead is about, so it resets nothing. Returns the ids that changed.
  function unconfirm(field){
    if(field==='practice')return [];
    return FK().defs.filter(def=>def.required.includes(field)&&STANDS.some(k=>(agreed[def.id]||{})[k])).map(def=>{STANDS.forEach(k=>{delete agreed[def.id][k];});return def.id;});
  }

  /* The collection. A tile first shows a plain drawn card, then the real page drawn small from her own details. */
  const THUMB=300;   // pixels wide: sharp at the tile's size on a phone screen
  let filling=0;
  async function fillThumbs(){
    const run=++filling, spots=[...document.querySelectorAll('[data-fk-thumb]')];
    if(!spots.length||!FK()||!DRAW())return;
    const g=ui.guide(), d=dataOf(g), logoUrl=await logoOf();
    for(const spot of spots){
      if(run!==filling)return;
      if(!spot.isConnected)continue;
      const id=spot.dataset.fkThumb, def=FK().defs.find(x=>x.id===id);if(!def)continue;
      const s=FK().build(id,d,optionsOf(id)), key=JSON.stringify([s.title,s.subtitle,s.eyebrow,s.closing,s.closingLink,s.practice,s.colors,s.body,s.rows,s.qrUrl,s.demo,!!logoUrl]);
      let hit=thumbs.get(id);
      if(!hit||hit.key!==key){
        try{
          const size=DRAW().sizes[def.layout]||DRAW().sizes.document, pages=await DRAW().draw(s,{logoUrl,scale:THUMB/size.w});
          hit={key,canvas:pages[0]};thumbs.set(id,hit);
        }catch(e){continue;}   // the plain drawn card stays
      }
      if(run!==filling||!spot.isConnected)continue;
      hit.canvas.className='fk-thumb is-'+def.layout;
      spot.textContent='';spot.appendChild(hit.canvas);
    }
  }
  ui.fieldKitGallery=g=>{
    if(!FK()||!DRAW())return '';
    const d=dataOf(g);
    const tiles=FK().defs.map(def=>{
      const s=FK().build(def.id,d,optionsOf(def.id)), tone=DRAW().tone(def.id);
      return '<button type="button" class="fk-tile" data-cx="fieldKitOpen" data-id="'+esc(def.id)+'"><span class="fk-spot" data-fk-thumb="'+esc(def.id)+'" aria-hidden="true"><span class="fk-mini is-'+tone+' is-'+esc(def.layout)+'"><b>'+esc(s.title.replace(/\[[^\]]*\]/g,'').trim()||def.title)+'</b></span></span>'+
        '<strong>'+esc(def.title)+'</strong><small>'+esc(FORMAT[def.layout]||'')+'</small></button>';
    }).join('');
    const notes=Object.keys(NOTE).map(id=>'<article class="bn-script"><h4>'+esc(NOTE[id])+'</h4><p>'+esc(FK().message(id,d.practice))+'</p><button type="button" class="bn-copy" data-cx="fieldKitCopy" data-id="'+esc(id)+'">Copy message</button></article>').join('');
    setTimeout(fillThumbs,0);   // the caller puts this HTML on the page first
    return '<section class="fk" data-field-kit><h4 class="fk-head">Linen collection</h4><p class="fk-sub">Made from your plan. Preview, add what is missing, save.</p><div class="fk-grid">'+tiles+'</div>'+
      '<h4 class="fk-head">Messages to copy</h4>'+notes+'</section>';
  };
  // Copy with the browser's clipboard; where that is not offered (an older phone browser), the older way.
  function copyText(text){
    if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(text);
    return new Promise((ok,no)=>{
      const box=document.createElement('textarea');box.value=text;box.setAttribute('readonly','');box.style.cssText='position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(box);box.select();
      let done=false;try{done=document.execCommand('copy');}catch(e){}
      box.remove();if(done)ok();else no();
    });
  }
  ui.actions.fieldKitCopy=id=>{
    const text=FK().message(id,dataOf(ui.guide()).practice);
    if(!text)return;
    copyText(text).then(()=>ui.host.toast('Message copied'),()=>ui.host.toast('Could not copy on this browser.'));
  };

  function formOf(g,def){
    const checks=Object.keys(CHECK).filter(k=>FK().build(def.id,dataOf(g),{demo:demo()}).missing.includes(k));
    const keys=def.required.filter(k=>k!=='menu'&&(k!=='practice'||!g.practiceName));
    if(!keys.length&&!checks.length)return '';
    const input=k=>{
      const [label,example]=FIELD[k]||[k,''], value=typed[k]||'';
      return '<label class="fk-field"><span>'+esc(label)+'</span>'+(LONG.includes(k)?'<textarea name="'+esc(k)+'" rows="'+(k==='hours'?4:2)+'" placeholder="'+esc(example)+'">'+esc(value)+'</textarea>'
        :'<input type="'+(/Url$/.test(k)?'url':'text')+'" name="'+esc(k)+'" value="'+esc(value)+'" placeholder="'+esc(example)+'" autocomplete="off" autocapitalize="'+(/Url$|Handle$|contact|rsvp/i.test(k)?'off':'sentences')+'">')+'</label>';
    };
    const words=k=>(CHECK_FOR[def.id]||{})[k]||CHECK[k];
    return '<form class="fk-form" data-fk-form novalidate><h3>Make it yours</h3>'+keys.map(input).join('')+
      checks.map(k=>'<label class="fk-check"><input type="checkbox" name="'+k+'"'+((agreed[def.id]||{})[k]?' checked':'')+'><span>'+esc(words(k))+'</span></label>').join('')+
      (keys.some(k=>k!=='practice')?'<p class="fk-private">What you type here stays on this screen. It is not saved to your plan.</p>':'')+'</form>';
  }
  function statusOf(s,over){
    if(!s.canExport){
      const words=s.missing.map(k=>NEED[k]||(FIELD[k]?FIELD[k][0].toLowerCase():k));
      return 'To save this, add '+words.join(', ')+'.';
    }
    if(!qrFits(s))return 'That link is too long for a QR code. Use a shorter link.';
    return over?TOO_LONG:'';
  }
  function actionsOf(s,over){
    const ok=s.canExport&&qrFits(s)&&!over, note=statusOf(s,over);
    return (note?'<p class="fk-need">'+esc(note)+'</p>':'')+'<div class="fk-buttons">'+s.formats.map((f,i)=>'<button type="button" class="cx-button'+(i===0?' primary':'')+'" data-fk-save="'+f.toLowerCase()+'"'+(ok?'':' disabled')+'>Save '+f+'</button>').join('')+'</div>';
  }
  async function preview(sheet,id){
    const token=sheet._fk=(sheet._fk||0)+1, s=specOf(ui.guide(),id), stage=sheet.querySelector('[data-fk-stage]'), actions=sheet.querySelector('[data-fk-actions]');
    actions.innerHTML=actionsOf(s,!!sheet._over);
    try{
      const logoUrl=await logoOf();
      const pages=await DRAW().draw(s,{logoUrl,scale:1.5});
      if(sheet._fk!==token||!sheet.isConnected)return;
      stage.textContent='';
      pages.forEach((c,i)=>{c.className='fk-page is-'+s.layout;c.setAttribute('role','img');c.setAttribute('aria-label',s.title+(pages.length>1?', page '+(i+1)+' of '+pages.length:''));stage.appendChild(c);});
      // The drawing itself says whether her words fit. When they do not, Save stays off and she is told why.
      sheet._over=pages.overflow===true;stage.classList.toggle('is-over',sheet._over);
      // Build 243: the reason sits under the picture as well as by the Save buttons, which are below the fold on a phone.
      if(sheet._over){const say=document.createElement('p');say.className='fk-need fk-over';say.textContent=TOO_LONG;stage.appendChild(say);}
      actions.innerHTML=actionsOf(s,sheet._over);
    }catch(e){ if(sheet._fk===token)stage.innerHTML='<p class="fk-wait">The preview could not be drawn. Try again.</p>'; }
  }
  const slug=text=>String(text||'').toLowerCase().replace(/\[[^\]]*\]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  async function save(sheet,id,format){
    const g=ui.guide(), s=specOf(g,id);
    if(!s.canExport||!qrFits(s)||sheet._saving)return;
    sheet._saving=true;
    try{
      const logoUrl=await logoOf();
      const pages=await DRAW().draw(s,{logoUrl,scale:2}), name=[slug(s.practice),id].filter(Boolean).join('-');
      // The file is the drawing she saw. Words that do not fit are never saved cut off.
      if(pages.overflow){ui.host.toast(TOO_LONG);sheet._saving=false;return;}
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
      formOf(g,def)+'<div class="fk-actions" data-fk-actions></div></div>');
    let timer=0;
    // The tiles behind the sheet follow what she types, so the collection always shows her own pages.
    const redraw=()=>{clearTimeout(timer);timer=setTimeout(()=>preview(sheet,id).then(fillThumbs),320);};
    sheet.addEventListener('input',e=>{
      const el=e.target, name=el.name;if(!name)return;
      if(el.type==='checkbox'){(agreed[id]=agreed[id]||{})[name]=el.checked;}
      else{
        typed[name]=el.value;
        // Her tick stood for the words as they were. New words need a new tick, here and on any piece sharing them.
        if(unconfirm(name).includes(id))STANDS.forEach(k=>{const box=sheet.querySelector('input[type="checkbox"][name="'+k+'"]');if(box)box.checked=false;});
      }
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
