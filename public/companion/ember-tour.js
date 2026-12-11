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
  const HOME={foundation:'today', services:'services', menu:'myMenu', money:'money', road:'today', suite:'suite', 'demo-menu':'myMenu'};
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
  function write(mode, seen) { ui.host.keep(KEY, mode || seen.size ? mode+'|'+[...seen].join(',') : ''); }
  ui.tour = {
    on: () => (!ui.host.isSample() || !!window.MMDemo) && !note().mode,   // Build 208: on in the sales page demo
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
    // Build 215, the demo ends on her menu: her treatment at her price, then her client menu. demo-guide.js then shows
    // the closing card. Lu, December 10: the demo is "not about money", it is her vision made real on a menu.
    if (demo()) return seen.has('y3') ? 'demo-end' : 'demo-menu';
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
  // The dots on Ember's card: the demo has three parts and ends on her menu (Build 215), so it shows three.
  const DOTS=()=>demo() ? ACTS.slice(0, ACTS.indexOf('menu')+1) : ACTS;
  const DEMO_ITEM='[data-v-action=facial-item][data-v-id="prod:face-reality-ultra-gentle-cleanser"]';
  const lead=()=>[...document.querySelectorAll('#stage .hs-stairs [data-candle] strong')].map(x=>x.textContent.trim()).filter(Boolean);
  const serviceCard=()=>{ const on=$('.mmv-status-card [data-v-action=status]'); return on ? on.closest('.mmv-status-card') : null; };
  const unionOf=els=>{ const shown=els.filter(visible); return shown.length ? shown : null; };

  /* THE WORDS (Build 184). Lu, December 9: "Think like dumb ppl, think I'm illiterate to tech, 5th grade reading
     level ... oooh I get it, I understand what I'm supposed to do". So every card: a title of a few plain words, one
     short line on what this is, and the exact button to tap, named the way the screen names it. One idea per card.
     at: where she has to be ('road' is My Road; a tab id otherwise). el: the control (or a list of controls, drawn as
     one ring). read: a step she reads, with Next. Any other step she does herself, on the control in the ring.
     when: anything else the step needs. once: a greeting shown one time. dot: the act's dot to light, when not its own. */
  const STEPS=[
    // 1. Foundation
    {id:'f1', act:'foundation', at:'today', once:true, el:()=>seenOne('[data-cx=todayPeriod][data-id=journey]'),
      title:()=>'Hi'+named()+'. I’m Ember.', text:'I help you make the big decisions before they become expensive mistakes. Tap My Road to start.'},
    {id:'f4', act:'foundation', at:'today', el:()=>$('[data-cx=foundation00]'),
      title:'Let’s finish your first step.', text:'Tap Continue my foundation.'},
    {id:'f2', act:'foundation', at:'road', read:true, el:()=>$('.hs-dial'),
      title:'This is your road.', text:'Each candle is one part of opening your business. You do them one at a time.'},
    {id:'f3', act:'foundation', at:'road', el:()=>$('.hs-stairs [data-candle=foundation]'),
      title:'Start here.', text:'Answer 8 quick questions about you. It takes about 2 minutes. Tap Foundation.'},
    // 2. Vision: from My Road to Services
    {id:'s1', act:'services', at:'road', read:true, el:()=>$('.hs-dial'),
      title:'You did it! One candle is lit.', text:'Next, you pick the services you want to offer. Then you give them prices.'},
    {id:'s2', act:'services', at:'road', read:true, el:()=>$('.mr-chapter[data-chapter=services] .mr-plan'),
      title:'I pick your next step.', text:'The step marked Up next is the one to do first.'},
    {id:'s3', act:'services', at:'road', el:()=>$('[data-cx=homeChapter][data-id=services]'),
      title:'Let’s start.', text:'Tap Choose my services.'},
    {id:'x0', act:'services', at:'today', demo:true, el:()=>seenOne('[data-cx=homeChapter][data-id=services]'),
      title:'Hi, I’m Ember. Let’s build one treatment.', text:'Pick a facial, choose a product, then put it on your menu at your own price. Tap Start your Vision.'},
    {id:'s0', act:'services', at:'today', full:true, el:()=>seenOne('[data-cx=todayPeriod][data-id=journey]'),
      title:'Your next step is ready.', text:'Tap My Road.'},
    {id:'s4', act:'services', at:'services', el:serviceCard,
      title:()=>{ const n=serviceCard()?.querySelector('[data-v-action=service]')?.textContent.trim(); return n ? n+' is on your list.' : 'Your services.'; },
      text:'Tap it to pick the products you’d use.'},
    {id:'s4b', act:'services', at:'services', el:()=>$('.mmv-status-card [data-v-action=status-add]')?.closest('.mmv-status-card'), when:()=>!serviceCard(),
      title:'What do you want to offer?', text:'Tap + on a service to add it.'},
    {id:'s5', act:'services', at:'services', el:()=>demo() ? $('[data-v-action=facial-path][data-v-id=hands-on]') : $('.fd-paths'),
      title:'How do you want to start?', text:'Pick one. You can change it later.'},
    {id:'s6', act:'services', at:'services', read:true, el:()=>$('.fd-filters'), when:()=>visible($('[data-v-action=facial-brand]')),
      title:'See only what you need.', text:'Tap a type, like Cleansers or Serums. You’ll see only the brands that make it.'},
    {id:'s7', act:'services', at:'services', read:true, el:()=>unionOf(all('[data-v-action=facial-brand]').slice(0, 3)),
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
      title:'Now give it a price.', text:'Tap Price my first treatment.'},
    /* Her menu, once it is lit (Build 184, Lu: "i dont see explainers in money or today or menu"). The vision
       ceremony takes her straight into pricing, so My Menu itself is explained here, after her first treatment.
       These belong to the Money act (the Menu candle is lit) but keep the Menu dot. */
    {id:'n1', act:'money', dot:'menu', at:'myMenu', read:true, el:()=>$('.tm-cat .tm-card'),
      title:'Your menu is ready!', text:'This is the list your clients will pick from. Tap a service any time to change its price.'},
    {id:'n2', act:'money', dot:'menu', at:'myMenu', read:true, el:()=>unionOf(all('.tm-cat-add')),
      title:'Want to add more?', text:'Tap any + to add more. An add-on is a small extra. A package is a few visits sold together.'},
    {id:'n3', act:'money', dot:'menu', at:'myMenu', read:true, el:()=>$('.tm-preview'),
      title:'See what clients see.', text:'Tap Preview client menu any time to see your menu the way they will.'},
    // The demo's last stop (Build 215): her menu, then the way her clients will see it.
    {id:'y1', act:'demo-menu', dot:'menu', at:'myMenu', demo:true, read:true, el:()=>$('.tm-cat .tm-card'),
      title:'Your menu is ready!', text:'This is your treatment, at your price. Tap it any time to change the price.'},
    {id:'y3', act:'demo-menu', dot:'menu', at:'myMenu', demo:true, once:true, el:()=>$('.tm-preview'),
      title:'See it the way clients will.', text:'Tap Preview client menu.'},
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
    {id:'d2', act:'road', at:'today', read:true, el:()=>$('.th-calendar'),
      title:'This is your week.', text:'Things with a date show up on their day. Tap a day to see it.'},
    // 6. My Suite
    {id:'t1', act:'suite', at:'suite', read:true, el:()=>unionOf([$('.su-ember'), $('.su-stand')].filter(Boolean)),
      title:'This is My Suite.', text:'Everything for your room is here: safety, supplies and suppliers.'},
    {id:'t2', act:'suite', at:'suite', el:()=>seenOne('.th-profile:not([open]) > summary'),
      title:'Your plan, on paper.', text:'I write down every choice you make. Tap your picture to get it.'},
    {id:'t3', act:'suite', at:'suite', read:true, el:()=>unionOf([...document.querySelectorAll('.th-profile[open] [data-cx=decisionLog], .th-profile[open] [data-cx=blueprint]')]),
      title:'Download them any time.', text:'Decision Log: your choices.\nOpening Plan: your steps.\nThey grow as you go.'}
  ];
  // Somewhere else: Ember points at the tab the act lives on.
  const away=act=>({id:'go-'+act, act, dot:act==='demo-menu' ? 'menu' : undefined, el:()=>seenOne('nav [data-v="'+HOME[act]+'"]'),
    title:{foundation:'Your plan starts on Today.', services:'Next: your services.', menu:'Next: your menu.', 'demo-menu':'Now see your menu.', money:'Next: your money.', road:'Next: the steps to open.', suite:'Last stop: My Suite.'}[act],
    text:'Tap '+TAB[HOME[act]]+'.'});
  const END={id:'end', act:'end', el:()=>seenOne('.th-profile > summary'),
    title:()=>'You’re a Pro'+named()+'!', text:'You know your way around now. Make your big decisions here, before they become expensive mistakes. I’ll always show you what’s next.', go:'Let’s go'};

  function pick() {
    if (!ui.tour.on()) return null;
    const {seen}=note(), g=ui.guide(), act=actOf(g, seen), at=where();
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
    !!document.querySelector('.f00-flow, .f00-flyer, [data-mmc-ceremony], .hs-stairs .is-finishing, .c-layer.is-open');

  // ---------- the drawing ----------
  let root=null, current=null, lastRect='', steady=0, timer=0, raf=0, scrolled='', moved=0;
  const still=()=>!!ui.host.reduceMotion || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function build() {
    root=document.createElement('div');
    root.className='et'; root.hidden=true;
    root.innerHTML='<div class="et-ring" aria-hidden="true"></div>'+
      '<section class="et-card" role="dialog" aria-modal="false" aria-labelledby="et-title" aria-describedby="et-text">'+
      '<header><img src="/images/ember/thoughtful.webp" width="44" height="44" alt=""><ol class="et-acts" aria-label="Ember’s tour">'+DOTS().map(a=>'<li data-act="'+a+'"></li>').join('')+'</ol><button type="button" class="et-skip" data-et="skip">Skip tour</button></header>'+
      '<div aria-live="polite"><h2 id="et-title"></h2><p id="et-text"></p></div><button type="button" class="et-find" data-et="find">Show me</button><button type="button" class="et-go" data-et="go"></button></section>';
    document.body.appendChild(root);
    root.addEventListener('click', event => {
      const b=event.target.closest('[data-et]');
      if (b) act(b.dataset.et);
    });
  }
  function nudge() { const card=root.querySelector('.et-card'); card.classList.remove('is-nudge'); void card.offsetWidth; card.classList.add('is-nudge'); }
  function act(what) {
    const s=current; if (!s) return;
    // Show me: the control has left her screen, so bring it back. Nothing else changes.
    if (what==='find') { const el=s.el(), first=Array.isArray(el) ? el[0] : el; if (first) first.scrollIntoView({block:'center', behavior:still()?'auto':'smooth'}); return; }
    const {mode, seen}=note();
    if (what==='skip') {
      write('off', seen); hide();
      ui.host.toast('Tour off. To see it again, tap your picture, then Ember’s tour.');
      return;
    }
    if (s===END) { write('done', seen); hide(); ui.host.refresh(); return; }
    if (s.read) { seen.add(s.id); write(mode, seen); current=null; root.classList.add('is-waiting'); return tick(true); }
    if (s.once) { seen.add(s.id); write(mode, seen); }
    const el=s.el(), target=Array.isArray(el) ? el[0] : el;
    current=null; root.classList.add('is-waiting');
    // After this tap has finished (a menu that closes on any tap elsewhere would close again at once).
    setTimeout(()=>{ target?.click(); tick(true); }, 0);
  }
  /* While a card shows, a tap goes through only on the control in the ring or on Ember's card; anywhere else it waits
     and the card nods. Decided by what she actually tapped, never by where the ring was last drawn, so a ring a frame
     behind a scroll can never block her control or let another one through. Scrolling is never stopped. */
  document.addEventListener('click', event => {
    const s=current;
    if (!s || !root || root.hidden || root.contains(event.target)) return;
    const el=s.el(), list=(Array.isArray(el) ? el : [el]).filter(Boolean);
    if (list.some(x=>x.contains(event.target))) {
      if (s.once) { const {mode, seen}=note(); seen.add(s.id); write(mode, seen); }   // her own tap counts as the step
      return;
    }
    event.preventDefault(); event.stopImmediatePropagation();
    nudge();
  }, true);
  function hide(soft) {
    if (!root) return;
    root.hidden=true; root.classList.remove('is-on');
    document.documentElement.classList.remove('has-tour');
    cancelAnimationFrame(raf); raf=0;
    if (!soft) current=null;
  }
  function rectOf(el) {
    const list=Array.isArray(el) ? el : [el];
    const rs=list.map(x=>x.getBoundingClientRect());
    const top=Math.min(...rs.map(r=>r.top)), left=Math.min(...rs.map(r=>r.left)), bottom=Math.max(...rs.map(r=>r.bottom)), right=Math.max(...rs.map(r=>r.right));
    return {top, left, bottom, right, width:right-left, height:bottom-top};
  }
  function show(s) {
    if (!root) build();
    const fresh=current!==s;
    current=s;
    const el=s.el();
    if (!el) return hide();
    const first=Array.isArray(el) ? el[0] : el;
    // Bring it into view once per step, then let her scroll.
    if (fresh && scrolled!==s.id) {
      scrolled=s.id;
      const r=rectOf(el), vh=innerHeight;
      if (r.top<70 || r.bottom>vh-150) first.scrollIntoView({block:'center', behavior:still()?'auto':'smooth'});
    }
    if (fresh) {
      const title=typeof s.title==='function' ? s.title() : s.title, text=typeof s.text==='function' ? s.text() : s.text;
      root.querySelector('#et-title').textContent=title;
      root.querySelector('#et-text').textContent=text;
      const go=root.querySelector('.et-go');
      go.textContent=s.read ? 'Next' : s.go || '';
      go.hidden=!s.read && !s.go;
      root.querySelector('.et-card img').src=s===END ? '/images/ember/celebration.svg' : '/images/ember/thoughtful.webp';
      const at=ACTS.indexOf(s.act==='end' ? 'suite' : s.dot || s.act);
      root.querySelectorAll('.et-acts li').forEach((li,i)=>{ li.classList.toggle('is-done', i<at || s===END); li.classList.toggle('is-on', i===at && s!==END); });
      root.querySelector('.et-acts').setAttribute('aria-label', 'Ember’s tour, part '+(at+1)+' of '+DOTS().length);
      root.querySelector('.et-skip').hidden=s===END;
      root.classList.toggle('is-end', s===END);
      // The ring glides to the new control, then follows it without lag while she scrolls.
      if (!root.hidden && !still()) { root.classList.add('is-moving'); clearTimeout(moved); moved=setTimeout(()=>root.classList.remove('is-moving'), 420); }
      root.querySelector('.et-card').classList.remove('is-in'); void root.offsetWidth;
      root.querySelector('.et-card').classList.add('is-in');
      // The last card: the Pro badge pops onto her profile picture inside the ring.
      if (s===END) for (const menu of document.querySelectorAll('.th-profile')) {
        menu.classList.add('is-pro');
        const pic=menu.querySelector('summary');
        if (pic && !pic.querySelector('.th-pro')) pic.insertAdjacentHTML('beforeend', '<b class="th-pro" aria-hidden="true">PRO</b>');
      }
    }
    root.dataset.etStep=s.id; root.classList.remove('is-waiting');   // not data-step: Money's steppers listen for that one
    root.hidden=false; root.classList.add('is-on');
    document.documentElement.classList.add('has-tour');
    place(el);
    if (!raf) { const follow=()=>{ raf=requestAnimationFrame(follow); const now=current && current.el(); if (now && (!Array.isArray(now) || now.length)) place(now); }; raf=requestAnimationFrame(follow); }
  }
  /* The ring and the card beside it. Build 215: when she scrolls the control right off her screen, the dark lifts and
     Ember's card waits at the bottom with Show me (before, the card left with the control and the screen stayed dark,
     looking stuck). */
  function place(el) {
    const r=rectOf(el), pad=s=>s===END ? 4 : 6, p=pad(current), vw=innerWidth, vh=innerHeight;
    const off=r.bottom<12 || r.top>vh-12;
    root.classList.toggle('is-off', off);
    const box={top:Math.max(4, r.top-p), left:Math.max(4, r.left-p), right:Math.min(vw-4, r.right+p), bottom:Math.min(vh-4, r.bottom+p)};
    const ring=root.querySelector('.et-ring');
    Object.assign(ring.style, {top:box.top+'px', left:box.left+'px', width:Math.max(0, box.right-box.left)+'px', height:Math.max(0, box.bottom-box.top)+'px'});
    const card=root.querySelector('.et-card'), w=Math.min(360, vw-24), h=card.offsetHeight || 190, gap=14;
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
  // Every 250 ms: which step, and has its control settled. Every frame while one shows: follow the control.
  function tick(now) {
    clearTimeout(timer);
    const run=()=>{
      if (!ui.tour.on()) return hide();   // off, done or the example plan: nothing runs until replay()
      timer=setTimeout(run, 250);
      if (busy()) { lastRect=''; steady=0; return hide(true); }
      const s=pick();
      if (!s) { lastRect=''; steady=0; return hide(); }
      const el=s.el(), r=rectOf(el), key=[r.top,r.left,r.width,r.height].map(Math.round).join(',');
      if (s!==current) {
        // The card fades while the screen changes; the next one comes in once its control has stopped moving
        // (a glide, a scroll, a screen still drawing) for a quarter of a second.
        if (root && !root.hidden) root.classList.add('is-waiting');
        if (key===lastRect) steady++; else { steady=0; lastRect=key; }
        if (steady<1) return;
      }
      show(s);
    };
    if (now) run(); else timer=setTimeout(run, 250);
  }
  // Start once the app has drawn its first screen.
  const start=()=>{ if (ui.host && ui.guide) tick(); else setTimeout(start, 300); };
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
  addEventListener('resize', ()=>{ if (current && root && !root.hidden) place(current.el()); });
})(window.MMConnected);
