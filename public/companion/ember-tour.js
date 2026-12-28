/* Ember's tour (Build 183). Lu, December 9: "we need a strong ember guide walk through ... the moment I open the app
   what am I doing ... things that get dark and we focus on task explained simple ... nice transitions during on
   boarding, smooth process with next button or tap button ... once the onboarding is done they get a badge on their
   avatar and say pro ... without this education we are done, this is legit the most important part of the app".

   HOW IT WORKS
   - Six acts, in the order her plan lights: Foundation, Vision (Services), Menu, Money, My Road (her first opening
     task, then Today itself), My Suite. The act is read from her plan (which candles are lit), never stored, so the tour is about where
     she really is, after any detour and on any day.
   - Inside an act each step is about one control. The screen goes dark around it, a gold ring marks it, and Ember's
     card says what it is in a line or two. A step she only reads has Next; a step that asks her to do something has
     no button of its own: she taps the control in the ring ("next button or tap button"). Everything outside waits.
   - It waits for her screen: while a sheet, a flow or a ceremony is open, while a candle plays its moment, and until
     the control has stopped moving. A step whose control is not on her screen is passed over until it is; on another
     tab, Ember points at the tab the act lives on.
   - What she has read, Skip, and the end are one note on this device ('tour'). Nothing goes into her plan.
   - The end: Ember's last card and a Pro badge on her profile picture (today.js).
   - Off in the example plan (Preview). Start over, in the profile menu, takes her plan back to Stage 0 and the tour
     begins again (companion.js, host.startOver).
   The words of each step are below, one place to change them. Ember speaks in Lu's voice (December 9): "Medspa Milestone
   helps you make the big decisions before they become expensive mistakes." */
(function (ui) {
  'use strict';
  const {esc}=ui;
  const KEY='tour';
  const ACTS=['foundation','services','menu','money','road','suite'];
  // The tab bar's ids: My Menu is 'myMenu' (the page's first HTML says 'build' until the app draws its tabs).
  const HOME={foundation:'today', services:'services', menu:'myMenu', money:'money', road:'today', suite:'suite', 'demo-menu':'myMenu', 'demo-money':'money'};
  const TAB={today:'Today', services:'Services', myMenu:'My Menu', money:'Money', suite:'My Suite'};
  const $=s=>document.querySelector('#stage '+s) || null;
  const all=s=>[...document.querySelectorAll('#stage '+s)];
  // The first one on her screen (the profile menu is drawn in two headers; one is hidden).
  const seenOne=s=>[...document.querySelectorAll(s)].find(visible) || null;

  // The one note: mode ('' on, 'off' skipped, 'done' finished) and the steps she has read.
  function note() {
    const [mode='', seen=''] = String(ui.host.recall(KEY) || '').split('|');
    return {mode, seen:new Set(seen.split(',').filter(Boolean))};
  }
  function write(mode, seen) { ui.host.keep(KEY, mode || seen.size ? mode+'|'+[...seen].join(',') : ''); stale(); document.dispatchEvent(new Event('mm-tour-note')); }
  ui.tour = {
    on: () => (!ui.host.isSample() || !!window.MMDemo) && !note().mode && !(window.MMProgram && window.MMProgram.active()),   // Build 303: the program has its own way in   // Build 208: on in the sales page demo
    done: () => note().mode==='done',
    replay: () => { write('', new Set()); tick(true); },
    // The Pro badge is drawn once the last card shows (today.js reads this).
    pro: () => note().mode==='done' || current===END,
    // Has she read (or done) this step? demo-guide.js waits for the demo's last one.
    seen: id => note().seen.has(id)
  };

  // Which act she is in, from her plan.
  function actOf(g, seen) {
    const lit=id=>(g.homeJourney.chapters.find(c=>c.id===id)||{}).state==='lit';
    if (!demo() && ui.foundation00 && !ui.foundation00.isLit()) return 'foundation';
    if (!lit('services')) return 'services';
    if (!lit('menu')) return 'menu';
    // The demo: her menu (Build 215), then the money (Build 220; Lu, December 11: "I'm trying to get them to do
    // services, menu and see the money"). demo-guide.js then shows the closing card. The client menu preview left the
    // path: it is a sheet with no button to close, a dead end on the way to Money. It is still there to tap.
    if (demo()) return !seen.has('y1') ? 'demo-menu' : !seen.has('y5') ? 'demo-money' : 'demo-end';
    if (!lit('money')) return 'money';
    if (!seen.has('d2')) return 'road';   // My Road, then Today itself
    if (!seen.has('t3')) return 'suite';
    return 'end';
  }
  function where() {
    let tab=document.querySelector('nav [aria-current=page]')?.dataset.v || '';
    if (tab==='build') tab='myMenu';
    const road=tab==='today' && document.querySelector('[data-cx=todayPeriod][aria-pressed=true]')?.dataset.id==='journey';
    return road ? 'road' : tab;
  }
  function visible(el){ if (!el || !el.isConnected) return false; const r=el.getBoundingClientRect(); return r.width>0 && r.height>0 && getComputedStyle(el).visibility!=='hidden'; }
  const named=()=>{ const n=ui.host.firstName().trim(); return n ? ', '+n : ''; };
  /* Build 209, the sales page demo (window.MMDemo): one path, Facials to her menu (Build 215; it was Money). Steps marked demo:true show only there,
     steps marked full:true only in the app itself; a step's words can read demo() to say it the demo's way. */
  const demo=()=>!!window.MMDemo;
  // The dots on Ember's card: the demo has four parts and ends on Money (Build 220), so it shows four.
  const DOTS=()=>demo() ? ACTS.slice(0, ACTS.indexOf('money')+1) : ACTS;
  const DEMO_ITEM='[data-v-action=facial-item][data-v-id="prod:face-reality-ultra-gentle-cleanser"]';
  const lead=()=>[...document.querySelectorAll('#stage .hs-stairs [data-candle] strong')].map(x=>x.textContent.trim()).filter(Boolean);
  const serviceCard=()=>{ const on=$('.mmv-status-card [data-v-action=status]'); return on ? on.closest('.mmv-status-card') : null; };
  const unionOf=els=>{ const shown=els.filter(visible); return shown.length ? shown : null; };

  /* THE WORDS (Build 184). Lu, December 9: "Think like dumb ppl, think I'm illiterate to tech, 5th grade reading
     level ... oooh I get it, I understand what I'm supposed to do". So every card: a title of a few plain words, one
     short line on what this is, and the exact button to tap, named the way the screen names it. One idea per card.
     at: where she has to be ('road' is My Road; a tab id otherwise). el: the control (or a list of controls, drawn as
     one ring). hand: where the finger taps, when that is one small control inside a wider ring (the demo). read: a step she reads, with Next. Any other step she does herself, on the control in the ring.
     when: anything else the step needs. once: a greeting shown one time. dot: the act's dot to light, when not its own. */
  const STEPS=[
    // 1. Foundation
    {id:'f1', act:'foundation', at:'today', read:true, go:'Show me My Road', el:()=>$('.f00-card'),
      title:'Today shows your next task.', text:'I’m Ember. Come back here each time you visit. I’ll guide you through one step at a time.'},
    {id:'f2', act:'foundation', at:'today', read:true, go:'Got it', el:()=>seenOne('[data-cx=todayPeriod][data-id=journey]'),
      title:'My Road shows your progress.', text:'Each candle marks a milestone. Finish Foundation to light your first one.'},
    {id:'f3', act:'foundation', at:'road', el:()=>$('.hs-stairs [data-candle=foundation]'),
      title:'Start here.', text:'Tap Foundation to answer five questions about your plans.'},
    {id:'s1', act:'services', at:'road', once:true, el:()=>seenOne('[data-cx=todayPeriod][data-id=today]'),
      title:'Your foundation is in place.', text:'Tap Today for your next task. You can come back to My Road anytime.'},
    {id:'x0', act:'services', at:'today', demo:true, el:()=>seenOne('[data-cx=homeChapter][data-id=services]'),
      title:'Hi, I’m Ember. Let’s build one treatment.', text:'Pick a facial, choose a product, put it on your menu, then see what you keep. Tap Start a service.'},
    {id:'s0', act:'services', at:'today', full:true, read:true, go:'Got it', el:()=>$('.le-start') || $('[data-cx=homeChapter][data-id=services]'),
      title:'Start with one service.', text:'Pick a treatment you’d like to offer on opening day. You can always change your mind.'},
    {id:'swipe', act:'services', at:'services', full:true, read:true, go:'Show me how to move it', el:()=>$('.fa-service-pick'),
      title:'Swipe left to see Remove.', text:'This is a preview. Your service is still here. Tap Remove or swipe all the way to take it off your list.'},
    {id:'move', act:'services', at:'services', full:true, read:true, go:'Got it', el:()=>$('.fa-service-pick'),
      title:'Want to keep the idea?', text:()=>all('.fa-service-pick').length>1 ? 'Tap the card and choose For later. Hold and drag to reorder, or use the arrows.' : 'Tap the card and choose For later. You can also tap Remove service there.'},
    {id:'s4', act:'services', at:'services', el:serviceCard, tap:()=>serviceCard()?.querySelector('[data-v-action=service]'),
      title:()=>{ const n=serviceCard()?.querySelector('[data-v-action=service]')?.textContent.trim(); return n ? n+' is on your list.' : 'Your services.'; },
      text:'Tap it to pick the products you’d use.'},
    {id:'s4b', act:'services', at:'services', el:()=>$('.mmv-status-card [data-v-action=status-add]')?.closest('.mmv-status-card'), when:()=>!serviceCard(),
      hand:()=>$('.mmv-status-card [data-v-action=status-add]'),
      then:hit=>{ const add=hit.closest && hit.closest('[data-v-action=status-add]'); if (add) $('.mmv-status-card [data-v-action=service][data-v-id="'+CSS.escape(add.dataset.vId)+'"]')?.click(); },
      title:'What do you want to offer?', text:'Tap + on a service to add it.'},
    {id:'s5', act:'services', at:'services', el:()=>demo() ? $('[data-v-action=facial-path][data-v-id=hands-on]') : $('.fd-paths'),
      title:'How do you want to start?', text:'Pick one. You can change it later.'},
    {id:'s6', act:'services', at:'services', full:true, read:true, el:()=>$('.fd-filters'), when:()=>visible($('[data-v-action=facial-brand]')),
      title:'See only what you need.', text:'Tap a type, like Cleansers or Serums. You’ll see only the brands that make it.'},
    {id:'s7', act:'services', at:'services', full:true, read:true, el:()=>unionOf(all('[data-v-action=facial-brand]').slice(0, 3)),
      title:'These are brands.', text:'Some let you buy right away. Some ask for a first order or a class first. Tap a brand to see its products.'},
    {id:'x7', act:'services', at:'services', demo:true, el:()=>$('[data-v-action=facial-brand][data-v-id="brand:face-reality"]'),
      title:'Let’s open one.', text:'Tap Face Reality. Circadia and every other line open in the full app.'},
    {id:'s8', act:'services', at:'services', el:()=>$(demo() ? DEMO_ITEM+'[aria-pressed=false]' : '[data-v-action=facial-item][aria-pressed=false]'),
      when:()=>!$('[data-v-action=facial-item][aria-pressed=true]') && !$('.mmv-vision-pill.is-ready'),
      title:'Add what you’d use.', text:()=>demo() ? 'Tap + on Ultra Gentle Gel Cleanser. I add it to your prices and costs for you.' : 'Tap + on a product. I add it to your prices and costs for you.'},
    {id:'s9', act:'services', at:'services', el:()=>$('.mmv-vision-pill.is-ready'),
      title:'Nice pick!', text:()=>demo() ? 'Tap Build my vision.' : 'Add more if you like. When you’re done, tap Build my vision.'},
    {id:'s10', act:'services', at:'services', el:()=>all('[data-v-action=finish-service-vision]').filter(visible).pop(),
      title:'This is your vision.', text:'It’s the services you want to offer. Tap Finished. You can change it any time.'},
    // 3. Menu
    {id:'m1', act:'menu', at:'myMenu', el:()=>$('[data-v-action=menu-add-service]'),
      title:'Now give it a price.', text:'Tap Start a service.'},
    /* Her menu, once it is lit (Build 184, Lu: "i dont see explainers in money or today or menu"). The vision
       ceremony takes her straight into pricing, so My Menu itself is explained here, after her first treatment.
       These belong to the Money act (the Menu candle is lit) but keep the Menu dot. */
    {id:'n1', act:'money', dot:'menu', at:'myMenu', read:true, el:()=>$('.tm-cat .tm-card'),
      title:'Your menu is ready!', text:'This is the list your clients will pick from. Tap a service any time to change its price.'},
    {id:'n2', act:'money', dot:'menu', at:'myMenu', read:true, el:()=>unionOf(all('.tm-cat-add')),
      title:'Want to add more?', text:'Tap any + to add more. An add-on is a small extra. A package is a few visits sold together.'},
    {id:'n3', act:'money', dot:'menu', at:'myMenu', read:true, el:()=>$('.tm-preview'),
      title:'See what clients see.', text:'Tap Preview client menu any time to see your menu the way they will.'},
    // The demo's menu stop (Build 215): her treatment at her price.
    {id:'y1', act:'demo-menu', dot:'menu', at:'myMenu', demo:true, read:true, el:()=>$('.tm-cat .tm-card'),
      title:'Your menu is ready!', text:'This is your treatment, at your price. Your clients will pick from this list.'},
    // The demo's last stop (Build 220): the money. One tap from her menu, then what she keeps, then the closing card.
    {id:'y4', act:'demo-money', dot:'money', at:'myMenu', demo:true, el:()=>$('[data-cx=menuNumbers]') || $('.tm-payback'),
      title:'Now see the money.', text:'Tap My Profits.'},
    {id:'y4b', act:'demo-money', dot:'money', at:'money', demo:true, el:()=>$('[data-cx=moneyPane][data-id=profits]'), when:()=>$('[data-cx=moneyPane][data-id=profits]')?.getAttribute('aria-pressed')!=='true',
      title:'Now see what you keep.', text:'Tap Profits at the top.'},
    {id:'y5', act:'demo-money', dot:'money', at:'money', demo:true, read:true, el:()=>$('#pf-month-result'),
      title:'This is what you keep.', text:'It’s the money left each month after the example bills. Add visits and watch it grow.'},
    // 4. Money
    {id:'o1', act:'money', at:'myMenu', el:()=>$('.tm-payback') || $('[data-cx=menuNumbers]'),
      title:'How much will you make?', text:'This shows what each visit puts toward your bills. Tap My Profits.'},
    {id:'o2', act:'money', at:'money', read:true, el:()=>$('.ml-tabs'),
      title:'Money has 3 parts.', text:'To open: what you buy before you open.\nMonthly: bills you pay every month.\nProfits: what you keep.'},
    {id:'o3', act:'money', at:'money', read:true, el:()=>$('[data-cx=moneyPane][data-id=monthly]'),
      title:'Your monthly bills go here.', text:'Start with rent, then add the rest. Don’t know a cost yet? Leave it blank.'},
    {id:'o4', act:'money', at:'money', el:()=>$('[data-cx=moneyPane][data-id=profits]'), when:()=>$('[data-cx=moneyPane][data-id=profits]')?.getAttribute('aria-pressed')!=='true',
      title:'Now see what you keep.', text:'Tap Profits at the top.'},
    {id:'o5', act:'money', at:'money', read:true, el:()=>$('#pf-month-result'),
      title:'This is what you keep.', text:'It’s the money left each month after your bills. Change your visits a week and watch it change.'},
    {id:'o6', act:'money', at:'money', el:()=>$('[data-cx=review]'),
      title:'Do the numbers look right?', text:'Tap Mark numbers reviewed. You can change any number later.'},
    // 5. My Road: her first opening task
    {id:'r1', act:'road', at:'money', el:()=>$('[data-cx=launchSteps]') || $('[data-cx=startBusinessToday]'),
      title:'Money is done!', text:'Next: the steps to open your business. Tap Open My Road.'},
    {id:'r0', act:'road', at:'today', el:()=>seenOne('[data-cx=todayPeriod][data-id=journey]'), when:()=>!note().seen.has('r5'),
      title:'Your next steps are on My Road.', text:'Tap My Road.'},
    {id:'r2', act:'road', at:'road', read:true, el:()=>$('.hs-dial'),
      title:()=>{ const [a,b]=lead(); return a && b ? 'Next: '+a+' and '+b+'.' : 'Your next candles.'; },
      text:'Each candle holds the steps for opening. You do them one at a time.'},
    {id:'r3', act:'road', at:'road', read:true, el:()=>$('.mr-chapter .mr-task:has(.mr-next)'),
      title:'Start with this one.', text:'Up next is the step to do first. Tap any step to see how to do it.'},
    {id:'r4', act:'road', at:'road', el:()=>$('.mr-chapter .mr-task:has(.mr-next) [data-cx=roadAdd]'), when:()=>!$('.mr-slot:not(.is-empty)'),
      title:'Put it on today’s list.', text:'Tap + Today.'},
    {id:'r5', act:'road', at:'road', read:true, el:()=>$('.mr-slot')?.parentElement,
      title:'This is your list for today.', text:'You can have up to 3 steps. Tap × to take one off.'},
    // Today itself (Build 184): the screen she opens to every day, once her task is on it.
    {id:'r6', act:'road', at:'road', el:()=>seenOne('[data-cx=todayPeriod][data-id=today]'),
      title:'Now look at Today.', text:'Tap Today at the top.'},
    {id:'d1', act:'road', at:'today', read:true, el:()=>$('.tc-deck'),
      title:'This is Today.',
      text:()=>'You see it first every time you open the app. It shows what to do next.'+(/Edit Today/.test($('.tc-deck [data-cx=todayEdit]')?.textContent || '') ? ' Tap Edit Today to change it.' : '')},
    {id:'d2', act:'road', at:'today', read:true, el:()=>$('.tw-work'),
      title:'This is your workspace.', text:'Three places you will use often: your inventory and supplies, your vendors and your calendar.'},
    // 6. My Suite
    {id:'t1', act:'suite', at:'suite', read:true, el:()=>$('.bn-side'),
      title:'This is My Suite.', text:'Your Opening Binder is here. It fills in as you plan.'},
    {id:'t2', act:'suite', at:'suite', el:()=>seenOne('.th-profile:not([open]) > summary'),
      title:'Your plan, on paper.', text:'I write down every choice you make. Tap your picture to get it.'},
    {id:'t3', act:'suite', at:'suite', read:true, el:()=>unionOf([...document.querySelectorAll('.th-profile[open] [data-cx=decisionLog], .th-profile[open] [data-cx=binderPdf]')]),
      title:'Download them any time.', text:'Decision Log: your choices.\nOpening Binder: your whole plan.\nThey grow as you go.'}
  ];
  // Somewhere else: Ember points at the tab the act lives on.
  const away=act=>({id:'go-'+act, act, dot:act==='demo-menu' ? 'menu' : act==='demo-money' ? 'money' : undefined, el:()=>seenOne('nav [data-v="'+HOME[act]+'"]'),
    title:{foundation:'Your plan starts on Today.', services:'Next: your services.', menu:'Next: your menu.', 'demo-menu':'Now see your menu.', 'demo-money':'Now see the money.', money:'Next: your money.', road:'Next: the steps to open.', suite:'Last stop: My Suite.'}[act],
    text:'Tap '+TAB[HOME[act]]+'.'});
  const END={id:'end', act:'end', el:()=>seenOne('.th-profile > summary'),
    title:()=>'You’re a Pro'+named()+'!', text:'You know your way around now. Make your big decisions here, before they become expensive mistakes. I’ll always show you what’s next.', go:'Let’s go'};

  /* Her act is read from her plan, which is a full engine pass. Build 220 looks on every frame for a moment after each
     tap, so the act is kept and read again only when something could have changed it: her tap or key, the app drawing,
     Ember's own note, and once a second in any case. */
  let actNow='', actAt=-1e9, changed=true, urgent=true;
  function stale() { urgent=true; }
  function actFresh(seen) {
    const t=performance.now();
    if (urgent || t-actAt>(changed ? 200 : 1000)) { actNow=actOf(ui.guide(), seen); actAt=t; changed=false; urgent=false; }
    return actNow;
  }
  function pick() {
    if (!ui.tour.on()) return null;
    const {seen}=note(), act=actFresh(seen), at=where();
    // Only on My Road and the five tabs: a screen of its own (the Opening Guide from her emailed link) is left alone.
    if (!['road','today','services','myMenu','money','suite'].includes(at)) return null;
    if (act==='end') return visible(END.el()) ? END : null;
    if (act==='demo-end') return null;
    const steps=STEPS.filter(s=>s.act===act && (demo() ? !s.full : !s.demo));
    for (const s of steps) {
      if (s.at!==at || ((s.read || s.once) && seen.has(s.id)) || (s.when && !s.when())) continue;
      const el=s.el();
      if (Array.isArray(el) ? el.length : visible(el)) return s;
    }
    // Her act's own screen with nothing to point at (a detour inside it): Ember waits.
    if (steps.some(s=>s.at===at) || (act==='road' && at==='road')) return null;
    const step=away(act);
    return visible(step.el()) ? step : null;
  }

  // Busy: a layer, a ceremony, a flow, a candle's moment, a flight.
  const busy=()=>document.documentElement.classList.contains('has-layer') ||
    !!document.querySelector('.foundation-moment, .f00-flow, .f00-flyer, [data-mmc-ceremony], .hs-stairs .is-finishing, .c-layer.is-open');

  // ---------- the drawing ----------
  /* Build 220. Lu, December 11: "laggy upon clicking and doesn't go to the next page smoothly", "sometimes I'll click
     but it doesn't go to the next part, sometimes it keeps looping", "places her randomly at the middle".
     - The next card no longer waits for a quarter-second clock. After every tap, and whenever the app redraws, Ember
       looks on every frame (fast) and shows the next card once its control has held still for STILL ms.
     - A tap is judged against the step her screen is on at that moment (pick()), never against the card drawn a moment
       ago, so a quick tap on the next control is never swallowed.
     - A step can name the one control that counts (tap: any tap in the ring goes to it) and what Ember does right
       after her tap (then).
     - On a screen that has just been drawn she lands on the control at once; a control pinned to the screen is never
       scrolled to. The layer fades in and out, and the ring's glow breathes without repainting the dark. */
  let root=null, current=null, live=false, lastKey='', since=0, waitId='', waitFrom=0, timer=0, raf=0, scrolled='', moved=0, leaving=0, drawn='', lastEl=null, fastUntil=0, fastRaf=0;
  const STILL=90, GIVE_UP=1500;
  const still=()=>!!ui.host.reduceMotion || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const listOf=el=>(Array.isArray(el) ? el : [el]).filter(Boolean);
  function build() {
    root=document.createElement('div');
    root.className='et'; root.hidden=true;
    root.innerHTML='<div class="et-ring" aria-hidden="true"></div><span class="et-tap" aria-hidden="true"></span>'+
      '<section class="et-card" role="dialog" aria-modal="false" aria-labelledby="et-title" aria-describedby="et-text">'+
      '<header><img src="/images/ember/thoughtful.webp" width="44" height="44" alt=""><ol class="et-acts" aria-label="Ember’s tour">'+DOTS().map(a=>'<li data-act="'+a+'"></li>').join('')+'</ol><button type="button" class="et-skip" data-et="skip">Skip tour</button>'+
      '<span class="et-count" hidden aria-hidden="true"><svg viewBox="0 0 26 26"><circle class="bg" cx="13" cy="13" r="11"/><circle class="fg" cx="13" cy="13" r="11"/></svg><b></b></span></header>'+
      '<div aria-live="polite"><h2 id="et-title"></h2><p id="et-text"></p></div><button type="button" class="et-find" data-et="find">Show me</button><button type="button" class="et-go" data-et="go"></button></section>'+
      '<button type="button" class="et-chip" data-et="more" aria-label="Show Ember’s tip"><img src="/images/ember/thoughtful.webp" width="30" height="30" alt=""></button>';
    document.body.appendChild(root);
    root.addEventListener('click', event => {
      const b=event.target.closest('[data-et]');
      if (b) act(b.dataset.et);
    });
  }
  function nudge() { const card=root.querySelector('.et-card'); card.classList.remove('is-nudge'); void card.offsetWidth; card.classList.add('is-nudge'); }
  /* The light touch (Build 221, the sales page demo only). Lu, December 11: "have it where it's there for about 6
     seconds and then it disappears, with a countdown on the top corner where it says Skip tour, and then just leave
     the Start your Vision highlight with a small Ember icon, so it's not taking up a lot of the screen and it's the
     interface guiding this process more than a blob of text ... if they click somewhere and want to be annoying it
     will start to guide them through the process. Having a simulated mouse click inside would help."
     - Each card counts down beside Skip tour: about 6 seconds, up to 8 for the longest card.
     - Then a step she does herself keeps only its ring, a small Ember and a finger that taps the control (is-mini).
       A step she only reads moves on by itself, as if she had tapped Next.
     - A tap anywhere else, or on the small Ember, brings the card back and the count starts again.
     The app's own tour is unchanged: its cards stay until she acts. */
  let countTimer=0;
  const secondsFor=(title, text)=>Math.max(6, Math.min(8, Math.round((title+' '+text).trim().split(/\s+/).length/3.4)));
  function count(s, secs) {
    clearInterval(countTimer);
    const el=root.querySelector('.et-count');
    root.classList.remove('is-mini');
    if (!demo() || s===END) { el.hidden=true; return; }
    let left=secs; const num=el.querySelector('b');
    el.hidden=false; num.textContent=left;
    el.style.setProperty('--et-secs', secs+'s'); el.classList.remove('is-run'); void el.offsetWidth; el.classList.add('is-run');
    countTimer=setInterval(()=>{
      if (current!==s || !live) return clearInterval(countTimer);
      num.textContent=Math.max(0, --left);
      if (left>0) return;
      clearInterval(countTimer);
      if (busy() || root.classList.contains('is-waiting') || pick()!==s) return;   // the screen has moved on
      if (s.read || s.go) act('go'); else root.classList.add('is-mini');
    }, 1000);
  }
  function wake() {
    if (!current || !root.classList.contains('is-mini')) return;
    count(current, 6);
    const card=root.querySelector('.et-card'); card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');
  }
  function act(what) {
    const s=current; if (!s) return;
    if (what==='more') return wake();   // the small Ember: her card comes back
    // Show me: the control has left her screen, so bring it back. Nothing else changes.
    if (what==='find') { const first=listOf(s.el())[0]; if (first) first.scrollIntoView({block:'center', behavior:still()?'auto':'smooth'}); return; }
    const {mode, seen}=note();
    if (what==='skip') {
      write('off', seen); hide();
      ui.host.toast('Tour off. To see it again, tap your picture, then Ember’s tour.');
      return;
    }
    if (s===END) { write('done', seen); hide(); ui.host.refresh(); return; }
    if (s.read) { seen.add(s.id); write(mode, seen); current=null; root.classList.add('is-waiting'); fast(); return look(); }
    if (s.once) { seen.add(s.id); write(mode, seen); }
    const target=listOf(s.el())[0];
    current=null; root.classList.add('is-waiting');
    // After this tap has finished (a menu that closes on any tap elsewhere would close again at once).
    setTimeout(()=>{ target?.click(); fast(); look(); }, 0);
  }
  /* While a card shows, a tap goes through only on the control in the ring or on Ember's card; anywhere else it waits
     and the card nods. Decided by what she actually tapped and by the step her screen is on right now, so a ring a
     frame behind a scroll, or a card a moment behind a new screen, can never block her control. Scrolling is never stopped. */
  document.addEventListener('click', event => {
    if (!root || !live || root.contains(event.target) || busy()) return;
    const s=pick();
    if (!s) return;
    // Keep the preview read-only. Leave real controls and Undo available during the finish hint.
    if (s.id==='swipe') { event.preventDefault(); event.stopImmediatePropagation(); return; }
    if (s.id==='s10' && !demo() && event.target.closest('.fa-world-done,.c-toast')) return;
    const list=listOf(s.el());
    if (list.some(x=>x.contains(event.target))) {
      // One control in the ring is the step: a tap anywhere else in the ring goes to it (Lu: the check mark on the
      // card took Facials off again and the tour "keeps looping").
      const only=s.tap && s.tap();
      if (only && !only.contains(event.target)) { event.preventDefault(); event.stopImmediatePropagation(); only.click(); return; }
      if (s.once) { const {mode, seen}=note(); seen.add(s.id); write(mode, seen); }   // her own tap counts as the step
      // What Ember does right after her tap runs as soon as the app has handled it (window's own listener, below),
      // in the same beat, so the screen between the two is never drawn. The timer is only a net.
      if (s.then) { pending={s, hit:event.target}; setTimeout(runPending, 80); }
      return;
    }
    event.preventDefault(); event.stopImmediatePropagation();
    if (s!==current) show(s);   // the card had not caught up yet: show it now, so she sees what to tap
    wake(); nudge();          // the demo: a card that had stepped aside comes back
  }, true);
  let pending=null;
  function runPending() { const p=pending; if (!p) return; pending=null; p.s.then(p.hit); stale(); fast(); }
  // Her finger is down on the control in the ring: the glow answers before the app has done anything.
  document.addEventListener('pointerdown', event => {
    if (!root || !live || !current) return;
    if (!listOf(current.el()).some(x=>x.contains(event.target))) return;
    const ring=root.querySelector('.et-ring');
    ring.classList.add('is-press'); setTimeout(()=>ring.classList.remove('is-press'), 240);
  }, true);
  function hide(soft) {
    if (!soft) current=null;
    waitId=''; clearInterval(countTimer);
    if (!root || !live) return;
    live=false;
    root.classList.remove('is-on');   // fades out (ember-tour.css), then leaves the page
    document.documentElement.classList.remove('has-tour');
    cancelAnimationFrame(raf); raf=0;
    clearTimeout(leaving); leaving=setTimeout(()=>{ if (!live) root.hidden=true; }, 200);
  }
  function rectOf(el) {
    const list=Array.isArray(el) ? el : [el];
    const rs=list.map(x=>x.getBoundingClientRect());
    const top=Math.min(...rs.map(r=>r.top)), left=Math.min(...rs.map(r=>r.left)), bottom=Math.max(...rs.map(r=>r.bottom)), right=Math.max(...rs.map(r=>r.right));
    return {top, left, bottom, right, width:right-left, height:bottom-top};
  }
  // Pinned to her screen (a bar that stays at the bottom): it is already in view wherever the page is scrolled.
  function pinned(el) {
    for (let x=el; x && x!==document.body; x=x.parentElement) { const p=getComputedStyle(x).position; if (p==='fixed' || p==='sticky') return true; }
    return false;
  }
  /* Bring the control into view, once per step, then let her scroll. On a screen that has just been drawn (the control
     before this one is gone) she lands on it at once, so a new page never opens somewhere in its middle and then
     slides. On the same screen it glides. */
  function reach(s, el) {
    if (scrolled===s.id) return;
    scrolled=s.id;
    const first=listOf(el)[0], r=rectOf(el), vh=innerHeight;
    if (!first || (r.top>=70 && r.bottom<=vh-150) || pinned(first)) return;
    const same=!!lastEl && lastEl.isConnected;
    first.scrollIntoView({block:'center', behavior:still() || !same ? 'auto' : 'smooth'});
  }
  function show(s) {
    if (!root) build();
    const el=s.el();
    if (!el || (Array.isArray(el) && !el.length)) return hide();
    const fresh=current!==s;
    current=s;
    if (fresh) {
      const title=typeof s.title==='function' ? s.title() : s.title, text=typeof s.text==='function' ? s.text() : s.text;
      root.querySelector('#et-title').textContent=title;
      root.querySelector('#et-text').textContent=text;
      const go=root.querySelector('.et-go');
      go.textContent=s.go || (s.read ? 'Next' : '');
      go.hidden=!s.read && !s.go;
      root.querySelector('.et-card img').src=s===END ? '/images/ember/celebration.svg' : '/images/ember/thoughtful.webp';
      const at=ACTS.indexOf(s.act==='end' ? 'suite' : s.dot || s.act);
      root.querySelectorAll('.et-acts li').forEach((li,i)=>{ li.classList.toggle('is-done', i<at || s===END); li.classList.toggle('is-on', i===at && s!==END); });
      root.querySelector('.et-acts').setAttribute('aria-label', 'Ember’s tour, part '+(at+1)+' of '+DOTS().length);
      root.querySelector('.et-skip').hidden=s===END;
      root.classList.toggle('is-end', s===END);
      root.classList.toggle('is-light', demo()); root.classList.toggle('is-read', !!(s.read || s.go));
      count(s, secondsFor(title, text));
      // Already on screen: the ring glides to the new control. Coming back from nothing, it is simply there.
      clearTimeout(moved); root.classList.toggle('is-moving', live && !still());
      if (live && !still()) moved=setTimeout(()=>root.classList.remove('is-moving'), 320);
      root.querySelector('.et-card').classList.remove('is-in'); void root.offsetWidth;
      root.querySelector('.et-card').classList.add('is-in');
      // The last card: the Pro badge pops onto her profile picture inside the ring.
      if (s===END) for (const menu of document.querySelectorAll('.th-profile')) {
        menu.classList.add('is-pro');
        const pic=menu.querySelector('summary');
        if (pic && !pic.querySelector('.th-pro')) pic.insertAdjacentHTML('beforeend', '<b class="th-pro" aria-hidden="true">PRO</b>');
      }
      lastEl=listOf(el)[0];
    }
    if(s.id==='swipe' && fresh) el.classList.add('preview-swipe');
    if(s.id==='move') el.classList.remove('preview-swipe');
    waitId=''; root.dataset.etStep=s.id; root.classList.remove('is-waiting');   // not data-step: Money's steppers listen for that one
    clearTimeout(leaving);
    if (!live) { root.hidden=false; drawn=''; place(el); void root.offsetWidth; }   // drawn in place first, then it fades in
    live=true; root.classList.add('is-on');
    document.documentElement.classList.add('has-tour');
    place(el);
    if (!raf) { const follow=()=>{ raf=requestAnimationFrame(follow); const now=current && current.el(); if (now && (!Array.isArray(now) || now.length)) place(now); }; raf=requestAnimationFrame(follow); }
  }
  /* The ring and the card beside it. Build 215: when she scrolls the control right off her screen, the dark lifts and
     Ember's card waits at the bottom with Show me. Build 220: everything is read first and written only when it has
     changed, so a still screen costs one measurement a frame and nothing is repainted. */
  function place(el) {
    const r=rectOf(el), p=current===END ? 4 : 6, vw=innerWidth, vh=innerHeight;
    const card=root.querySelector('.et-card'), w=Math.min(360, vw-24), h=card.offsetHeight || 190, gap=14;
    const off=r.bottom<12 || r.top>vh-12;
    const box={top:Math.max(4, r.top-p), left:Math.max(4, r.left-p), right:Math.min(vw-4, r.right+p), bottom:Math.min(vh-4, r.bottom+p)};
    // The finger (the demo): on the one control to tap, or the middle of the ring.
    const hand=(current && current.hand && current.hand()) || null, hr=hand ? hand.getBoundingClientRect() : r;
    const hx=Math.round((hr.left+hr.right)/2), hy=Math.round((hr.top+hr.bottom)/2);
    const key=[box.top,box.left,box.right,box.bottom,vw,vh,h,hx,hy].map(Math.round).join(',')+(off ? 'x' : '');
    if (key===drawn) return;
    drawn=key;
    root.classList.toggle('is-off', off);
    const ring=root.querySelector('.et-ring');
    Object.assign(ring.style, {top:box.top+'px', left:box.left+'px', width:Math.max(0, box.right-box.left)+'px', height:Math.max(0, box.bottom-box.top)+'px'});
    Object.assign(root.querySelector('.et-tap').style, {left:hx+'px', top:hy+'px'});
    // The small Ember sits just above the ring's corner, or just under it near the top of the screen.
    Object.assign(root.querySelector('.et-chip').style, {top:Math.round(box.top-46>=8 ? box.top-46 : Math.min(vh-48, box.bottom+6))+'px', left:Math.round(Math.min(vw-48, Math.max(8, box.left)))+'px'});
    card.style.width=w+'px';
    const below=vh-box.bottom-gap-12, above=box.top-gap-12;
    let top;
    if (off) top=vh-h-12;
    else if (below>=h) top=box.bottom+gap;
    else if (above>=h) top=box.top-gap-h;
    else top=vh-h-12;   // a tall control: the card sits at the bottom of the screen, over it
    const mid=(box.left+box.right)/2;
    card.style.top=Math.round(top)+'px';
    card.style.left=Math.round(Math.min(vw-w-12, Math.max(12, mid-w/2)))+'px';
    card.dataset.side=top>box.bottom ? 'below' : top+h<box.top ? 'above' : 'over';
  }

  // ---------- the loop ----------
  /* look(): which step is her screen on, and has its control settled. It runs on every frame for a moment after each
     tap and each redraw (fast), and four times a second otherwise (tick), so a card is never more than a beat behind
     the screen. Every frame while a card shows, the ring follows its control (show). */
  function look() {
    if (!ui.tour.on()) return hide();   // off, done or the example plan: nothing runs until replay()
    if (pending) return;                // Ember is about to act on her tap: the screen is not the next one yet
    if (busy()) { lastKey=''; return hide(true); }
    const s=pick();
    if (!s) { lastKey=''; return hide(); }
    if (s===current && live) return show(s);
    const el=s.el(), t=performance.now();
    if (waitId!==s.id) { waitId=s.id; waitFrom=t; }
    reach(s, el);
    const r=rectOf(el), key=s.id+':'+[r.top,r.left,r.width,r.height].map(Math.round).join(',');
    // The card fades while the screen changes; the next one comes in once its control has stopped moving (a glide,
    // a scroll, a screen still drawing). A control that never settles is pointed at anyway after GIVE_UP.
    if (live) root.classList.add('is-waiting');
    if (key!==lastKey) { lastKey=key; since=t; if (t-waitFrom<GIVE_UP) return; }
    if (t-since<STILL && t-waitFrom<GIVE_UP) return;
    show(s);
  }
  function fast(ms) {
    fastUntil=Math.max(fastUntil, performance.now()+(ms || 1400));
    if (fastRaf) return;
    const loop=()=>{ fastRaf=0; if (!ui.tour.on()) return; look(); if (performance.now()<fastUntil) fastRaf=requestAnimationFrame(loop); };
    fastRaf=requestAnimationFrame(loop);
  }
  function tick(now) {
    clearTimeout(timer);
    const run=()=>{
      if (!ui.tour.on()) return hide();
      timer=setTimeout(run, 250);
      look();
    };
    if (now) { stale(); run(); } else timer=setTimeout(run, 250);
  }
  // Her taps and keys, and the app drawing: look again at once, and read her plan again.
  // (Not on a timer: right after a touch the browser holds timers back for several frames, and the next card came late.)
  addEventListener('click', ()=>fast(), true);
  addEventListener('click', ()=>{ stale(); runPending(); fast(); }, false);   // after the app has handled her tap
  addEventListener('keyup', event=>{ if (event.key==='Enter' || event.key===' ' || event.key==='Escape') { stale(); fast(); } }, true);
  // Start once the app has drawn its first screen.
  const start=()=>{
    if (!(ui.host && ui.guide)) return setTimeout(start, 300);
    new MutationObserver(list=>{ if (!ui.tour.on() || (root && list.every(m=>root.contains(m.target)))) return; changed=true; fast(600); })
      .observe(document.body, {childList:true, subtree:true});
    tick(true);
  };
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
  addEventListener('resize', ()=>{ if (current && live) { drawn=''; place(current.el()); } });
})(window.MMConnected);
