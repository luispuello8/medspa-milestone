(() => {
 const root=document.querySelector('#take-home'), $=s=>root.querySelector(s);
 const titles=["My Business","My Service Menu","My Financial Plan","My Space","Service Safety","Licenses & Insurance","Products & Suppliers","Field Kit","My Opening Roadmap"];
 // Build 266: each chapter opens on a filled-in sample page for one made-up studio, so flipping through shows what
 // she gets. The labels and the status words are the ones the real binder prints (public/binder.js). Sample only.
 const notes=[
 ["Bring your practice details, location and opening services together.","Ready ✓",[["Practice","Willow Skin Studio"],["Space","Solo suite"],["Opening with","Facials"],["Opening day","May 8"]]],
 ["See your treatments, prices and appointment lengths together.","Ready ✓",[["Signature facial","60 min · $150"],["Express facial","30 min · $85"],["Hydrating facial","75 min · $175"]]],
 ["See what you need to open and how many visits could cover your monthly bills.","2 to add",[["One Signature facial","$150"],["Supplies per visit","$30"],["Left per visit","$120"],["Monthly bills","$1,200"],["Visits to cover bills","10 a month"]]],
 ["Separate what you own from what the suite provides and what you still need.","1 still needed",[["In suite (2)","Treatment bed, Sink"],["At home (2)","Linens, Trolley"],["Ordered (1)","Magnifying lamp"],["Still needed (1)","Towel warmer"]]],
 ["Review the checks that apply to your services. Confirm local requirements with your board.","1 to confirm",[["Product safety sheets","2 of 3"],["Daily checks","Boxes to tick"]]],
 ["See which records you’ve saved and which renewals need attention.","2 of 3 on file",[["Professional license","Renews Mar 2028"],["Business license","On file"],["Liability insurance","To confirm"]]],
 ["Keep track of your product choices and vendor accounts.","1 of 2 accounts open",[["In suite (2)","Cleanser, Mask"],["Everyday supplies","9 of 14 in hand"],["Skincare vendor","Account open"],["Linen vendor","Pending"]]],
 ["Turn your menu into a client price list. Add your details to cards, signs and invitations.","15 designs",[["Price list","From your menu"],["Gift certificate","Your value"],["Business hours","Your hours"],["12 more","Cards and signs"]]],
 ["Review completed tasks, open decisions and replies you’re waiting for.","3 of 7 done",[["Done","Space type chosen"],["Done","Suite toured"],["Waiting on","Lease reply"],["Next step","Confirm the lease"]]]
 ];
 function page(box,n){
   const state=document.createElement('b'),dl=document.createElement('dl');state.className='out-state';state.textContent=n[1];
   n[2].forEach(([k,v])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd)});
   box.replaceChildren(state,dl);
 }
 const cover=$('.out-cover'),paper=$('.out-paper'),reset=$('.out-reset'),auto=$('.out-auto'),list=$('ol'),detail=$('.out-detail');
 let current=0,timer=0,inView=!('IntersectionObserver' in window);
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const flip=()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)paper.animate([{transform:'perspective(800px) rotateY(-16deg)',opacity:.5},{transform:'none',opacity:1}],{duration:320})};
 function contents(){detail.hidden=true;list.hidden=false;$('h3').hidden=false}
 function openBook(open){
   cover.setAttribute('aria-expanded',String(open));paper.inert=!open;cover.inert=open;
   reset.textContent=open?'Close sample binder':'Open sample binder';contents();
   auto.hidden=!open;if(!open)play(false);
 }
 function chapter(i,quiet){
   current=i;list.hidden=true;$('h3').hidden=true;detail.hidden=false;
   $('h4').textContent=titles[i];$('.out-detail p').textContent=notes[i][0];page($('.out-example'),notes[i]);
   $('.out-next').textContent=i===8?'Back to contents':'Next chapter →';
   flip();if(!quiet)$('.out-return').focus({preventScroll:true});
 }
 // Build 261: the open binder turns its own pages while it is on screen. Her first tap or key inside it stops that,
 // and Pause / Play is always beside it. With reduced motion it never starts by itself.
 function step(){
   if(paper.inert||!inView||document.hidden||root.querySelector('dialog[open]'))return;
   if(detail.hidden)chapter(0,true);else if(current===8){contents();flip()}else chapter(current+1,true);
 }
 function play(on){clearInterval(timer);timer=on?setInterval(step,4500):0;auto.textContent=timer?'Pause':'Play'}
 auto.onclick=()=>play(!timer);
 paper.addEventListener('pointerdown',()=>play(false));paper.addEventListener('keydown',()=>play(false));
 titles.forEach((title,i)=>{
   const li=document.createElement('li'),b=document.createElement('button');
   b.type='button';b.innerHTML='<span>0'+(i+1)+'</span>';b.append(title);
   b.onclick=()=>chapter(i);li.append(b);list.append(li);
 });
 openBook(false);
 cover.onclick=e=>{openBook(true);$('li button').focus({preventScroll:true});if(e.detail&&!still.matches)play(true)};
 reset.onclick=()=>{openBook(paper.inert);(paper.inert?cover:$('li button')).focus({preventScroll:true})};
 $('.out-return').onclick=()=>{contents();flip();list.children[current].firstChild.focus({preventScroll:true})};
 $('.out-next').onclick=()=>current===8?$('.out-return').click():chapter(current+1);
 if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){
     io.disconnect();setTimeout(()=>{if(!$('.out-book').matches(':focus-within')&&paper.inert){openBook(true);if(!still.matches)play(true)}},1050);
   }
 },{threshold:.45});io.observe($('.out-case'));
   new IntersectionObserver(es=>{inView=es[es.length-1].isIntersecting},{threshold:.3}).observe($('.out-case'));}
 // Build 264: a phone in the showcase opens larger, so the real screen can be read. On a phone, dots follow the swipe.
 const zoom=$('.app-zoom-box'),shots=[...root.querySelectorAll('.app-zoom')],strip=$('.app-strip');
 if(zoom&&shots.length){
   const big=zoom.querySelector('img'),zb=zoom.querySelectorAll('button');let zi=0;
   const look=i=>{zi=(i+shots.length)%shots.length;const im=shots[zi].querySelector('img');big.src=im.currentSrc||im.src;big.alt=im.alt;
     zoom.querySelector('.zoom-name').textContent=shots[zi].dataset.name;zoom.querySelector('.zoom-nav span').textContent=(zi+1)+' / '+shots.length;
     if(!zoom.open)zoom.showModal();zoom.scrollTop=0};
   shots.forEach((a,i)=>a.onclick=e=>{e.preventDefault();look(i)});
   zb[0].onclick=()=>zoom.close();zb[1].onclick=()=>look(zi-1);zb[2].onclick=()=>look(zi+1);
   zoom.onclick=e=>{if(e.target===zoom)zoom.close()};
   zoom.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')look(zi+(e.key==='ArrowLeft'?-1:1))};
   const dots=document.createElement('div');dots.className='app-dots';dots.setAttribute('aria-hidden','true');dots.innerHTML='<i></i>'.repeat(shots.length);strip.after(dots);
   const mark=()=>{const mid=strip.scrollLeft+strip.clientWidth/2;let best=0,gap=1e9;
     shots.forEach((a,i)=>{const li=a.parentNode,d=Math.abs(li.offsetLeft+li.offsetWidth/2-mid);if(d<gap){gap=d;best=i}});
     [...dots.children].forEach((el,i)=>el.classList.toggle('on',i===best))};
   strip.addEventListener('scroll',mark,{passive:true});addEventListener('resize',mark);mark();
 }
 const kit=window.MMFieldKit,render=window.MMFieldKitRender;
 if(!kit||!render){$('.out-browse').hidden=true;return}
 const data=kit.project({practiceName:'Willow Skin Studio',vision:{offerings:['Signature facial','Express facial','Hydrating facial'].map((label,i)=>({id:'sample'+i,label,minutes:[60,30,75][i],amount:[150,85,175][i],kind:'treatment',status:'ready'}))}},
 {hours:[{day:'Tuesday to Friday',hours:'10 am to 6 pm'},{day:'Saturday',hours:'9 am to 3 pm'}],giftValue:'$100',giftReference:'SAMPLE',giftTerms:'For illustration only',contact:'hello@example.com',notice:'24 hours',bookingContact:'hello@example.com',latePolicy:'Contact us to reschedule.',exceptionPolicy:'Please call if plans change.',bookingUrl:'https://example.com/book',instagramUrl:'https://example.com/social',instagramHandle:'@willowexample',reviewUrl:'https://example.com/review',eventDate:'May 8',eventTime:'10 am',eventLocation:'Willow Skin Studio',rsvp:'hello@example.com',providerName:'Maya',providerIntro:'I specialize in customized facials.'});
 async function draw(i,scale){const spec=kit.build(kit.defs[i].id,data,{demo:true});const [c]=await render.draw(spec,{scale});c.setAttribute('aria-label',spec.title);return c}
 const dialog=$('dialog'),buttons=dialog.querySelectorAll('button');let index=0,seq=0;
 async function preview(i){
   const token=++seq;index=(i+kit.defs.length)%kit.defs.length;
   $('.out-controls span').textContent=kit.defs[index].title+' · '+(index+1)+' / '+kit.defs.length;
   if(!dialog.open) dialog.showModal();
   $('.out-art').textContent='Preparing sample…';
   const c=await draw(index,1);if(token===seq)$('.out-art').replaceChildren(c);
 }
 buttons[0].onclick=()=>dialog.close();buttons[1].onclick=()=>preview(index-1);buttons[2].onclick=()=>preview(index+1);
 dialog.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')preview(index+(e.key==='ArrowLeft'?-1:1))};
 $('.out-browse').onclick=()=>preview(0);
 for(const id of ['price-list','gift-certificate','thank-you']){
   const i=kit.defs.findIndex(x=>x.id===id),b=document.createElement('button');
   b.type='button';b.textContent=kit.defs[i].title;b.onclick=()=>preview(i);
   $('.out-samples').append(b);draw(i,.6).then(c=>b.prepend(c));
 }
})();