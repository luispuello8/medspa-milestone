/* The room part: what to ask in each Space & Room task, from what she already told the plan.

   WHY IT EXISTS
     The founder, December 6: "Medspa Milestone is one connected launch plan ... A founder should answer a question
     once." My Milestone owns the six Space & Room tasks. Opening one shows the questions that fit her opening menu,
     her profile and what she already saved, and nothing she already answered. Today opens the same task through the
     same guide, so it shows the same questions and the same saved answer. Register E-80. First built by ChatGPT in
     the core engine (PR 75, Build 114); moved into this part and extended to all six tasks in Build 115.

   WHAT IT READS (all from the guide; it saves nothing)
     guide.vision     the services she is opening with (intent 'open') and, inside them, the treatments on her
                      menu. A service or treatment marked Considering or For later is left out, so its questions
                      disappear while anything she saved stays saved.
     guide.areas      the six steps of the Space & Room area: done, and her own note on each (her words, on her device).
                      The area's decision says whether she chose a suite in a shared building or her own lease.
     guide.spaces     the suites she is comparing: the checks each one meets (sink, door, storage, parking, laundry),
                      its rent, and the one she picked.
     guide.money      the rent and laundry lines: a confirmed or planned amount, or laundry marked as not for her.

   WHAT IT GIVES
     guide.room = { tasks: { '<step id>': task } }, one task for each of the six steps:
       heading     the title over the questions ('Ask the landlord', ...)
       picks       [{ name, image, service, visit }] her opening treatments (or services) the questions are for
       questions   [string] what to ask or check, most useful first, each topic once across the six tasks
       next        the first question, or '' when there is nothing left to ask
       related     [{ label, note }] her saved answers from earlier tasks, carried forward
       note        her own note on this task
       noteLabel   the label for that note
     G.roomTaskGuide(guide, stepId) returns guide.room.tasks[stepId], or null for any other step.

   HOW A TOPIC IS ASKED ONCE
     Each topic (the monthly total, laundry, water for a hydro facial machine) is asked in the earliest task that
     can answer it. Once that task is done or carries her note, later tasks stop asking it and, where it matters,
     ask her to check it in writing instead (the landlord follow-up, the lease review).

   WHAT IT DOES NOT DO YET (needs the founder's word: it is a change to saved data)
     It cannot tell "included in rent" from "costs extra" for one suite, or keep a per-load quote, because the plan
     has nowhere to save either. Until then a typed landlord answer is a note, and only an amount she confirms in
     Money changes her budget.

   To extend: a new question is one line in TOPICS below, with the services or treatments it applies to. */
(function (root, install) {
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const STEPS = ['step:space-needs', 'step:space-tour', 'step:space-included', 'step:space-landlord', 'step:space-zoning', 'step:space-review'];
  const HEADINGS = {
    'step:space-needs': 'On your room tour',
    'step:space-tour': 'At each space you visit',
    'step:space-included': 'Ask the landlord',
    'step:space-landlord': 'Bring to the conversation',
    'step:space-zoning': 'Confirm with the city or county',
    'step:space-review': 'Bring to your lease review'
  };
  /* Linens: services whose visits use towels and linens, so laundry matters. */
  const LINENS = ['skin', 'peels', 'micro', 'body'];
  const HYDRO = 'trt:hydro';

  /* What she is opening with: her menu treatments, else the treatments she picked, else the service itself. */
  function openingPicks(g) {
    const picks = [];
    const vision = g.vision || {};
    (vision.services || []).filter(s => s.intent === 'open').forEach(service => {
      const treatments = service.treatments || [];
      const parked = id => treatments.some(t => t.id === id && t.intent && t.intent !== 'open');
      const offers = (vision.offerings || []).filter(o => o.service === service.id && o.kind === 'treatment' && !parked(o.visit));
      if (offers.length) offers.forEach(o => {
        const t = treatments.find(x => x.id === o.visit);
        picks.push({ name: o.label, image: (t && t.image) || service.image || null, service: service.id, visit: o.visit || '' });
      });
      else {
        const chosen = treatments.filter(t => t.selected && (!t.intent || t.intent === 'open'));
        if (chosen.length) chosen.forEach(t => picks.push({ name: t.name, image: t.image || null, service: service.id, visit: t.id }));
        else picks.push({ name: service.name, image: service.image || null, service: service.id, visit: '' });
      }
    });
    return picks;
  }

  function read(c, guide) {
    const area = (guide.areas || []).find(a => (a.steps || []).some(s => s.id === STEPS[0]));
    if (!area) { guide.room = { tasks: {} }; return; }
    const step = id => area.steps.find(s => s.id === id) || {};
    const settled = id => { const s = step(id); return !!(s.done || s.note); };
    const picks = openingPicks(guide);
    const linens = picks.some(p => LINENS.indexOf(p.service) >= 0);
    const hydro = picks.some(p => p.visit === HYDRO);
    const decision = (area.decisions || []).find(d => d.id === 'dec:space-type');
    const word = decision && decision.chosen && decision.chosen.option === 'suite' ? 'suite' : 'space';
    const spaces = (guide.spaces && guide.spaces.items) || [];
    const picked = spaces.find(s => s.picked) || null;
    const checks = (guide.spaces && guide.spaces.checks) || [];
    const expenses = (guide.money && guide.money.expenses) || {};
    const laundryLine = expenses['cost:laundry'];
    // An answer she was given: a quote, a payment, or "not for her". A sourced estimate or her own allowance is a
    // plan, not an answer, so the landlord question stays until she has one.
    const answered = line => !!line && ['quote', 'paid', 'skipped'].indexOf(line.evidence) >= 0;
    const laundryInMoney = answered(expenses['cost:laundry']);
    const rentKnown = answered(expenses['cost:rent']) || !!(picked && picked.rent !== null);
    const met = id => !!(picked && picked.has && picked.has[id]);

    const tasks = {};
    const put = (id, questions, related, noteLabel) => {
      const s = step(id);
      const list = questions.filter(Boolean).filter((q, i, all) => all.indexOf(q) === i);
      tasks[id] = { heading: HEADINGS[id], picks: picks.slice(), questions: list, next: list[0] || '', related: related,
        note: s.note || '', noteLabel: noteLabel || (s.assist && s.assist.noteLabel) || 'Your notes' };
    };
    const asks = id => ((step(id).assist || {}).asks || []).slice();
    const carried = ids => ids.map(step).filter(s => s.note).map(s => ({ label: s.title, note: s.note }));

    /* 1. List what the room must have: the checks her picked space does not meet yet, tailored to her menu. */
    const needs = checks.filter(ch => !met(ch.id)).map(ch => {
      if (ch.id === 'sink' && hydro) return 'A sink with running water near the room, for your hydro facial machine';
      if (ch.id === 'laundry') return linens ? 'Where laundry will happen for client towels and linens' : '';
      return ch.label;
    });
    put('step:space-needs', needs, [], '');

    /* 2. Visit two spaces: at each space, the checks it does not meet yet and its monthly total if she has no rent for it. */
    const relevant = checks.filter(ch => ch.id !== 'laundry' || linens);
    const tour = spaces.length ? spaces.map((sp, i) => {
      const name = sp.name || ('Space ' + (i + 1));
      const missing = relevant.filter(ch => !(sp.has && sp.has[ch.id])).map(ch => ch.label.toLowerCase());
      const parts = missing.concat(sp.rent === null ? ['the monthly total, not just the rent'] : []);
      return parts.length ? name + ': ' + parts.join(', ') : '';
    }) : relevant.map(ch => ch.label).concat(['The monthly total, not just the rent']);
    put('step:space-tour', tour.concat(asks('step:space-tour').filter(q => /shares/i.test(q))), carried(['step:space-needs']), '');

    /* 3. Ask what the rent includes: the total, then laundry and water if her menu needs them and Money does not know yet. */
    const included = [rentKnown
      ? 'Is the rent the full monthly total for the space? Which utilities and shared fees does it include, and what is the deposit? Can I get that in writing?'
      : 'Which utilities and shared fees are included in the rent for the space? Can I get the monthly total and deposit in writing?'];
    if(decision?.chosen?.option==='sublease') included.push('Whose facility license covers this room and my services, and who can confirm sink access in writing?');
    if (linens && !laundryInMoney) included.push('Can I use the washer and dryer for client towels? Is laundry included, billed per load, or billed monthly?');
    if (hydro) included.push(met('sink') ? 'For my hydro facial machine, is water included in the rent?' : 'For my hydro facial machine, is there a sink I can use, and is water included?');
    put('step:space-included', included, [], 'Landlord’s answer');

    /* 4. Ask the landlord your questions: only what is still open once the rent answer is in. */
    const rentDone = settled('step:space-included');
    const landlord = asks('step:space-landlord').filter(q => !(rentDone && q === 'What the rent includes'));
    if (rentDone) landlord.push('Which parts of the rent quote still need written confirmation?');
    if (hydro && !met('sink')) landlord.push('Can I add a sink for my hydro facial machine?');
    put('step:space-landlord', landlord, carried(['step:space-included']), 'Landlord’s answer');

    /* 5. Confirm the address allows your services: unchanged, with the landlord's answer carried in. */
    put('step:space-zoning', asks('step:space-zoning'), carried(['step:space-landlord']), '');

    /* 6. Lease review: what the landlord agreed to, checked in writing. */
    const review = asks('step:space-review');
    if (rentDone) review.push('Where does the lease record what the landlord agreed to include?');
    if (rentDone && linens) review.push('Does the lease say whether laundry is included in the rent or billed separately?');
    if (rentDone && hydro) review.push('Does the lease cover water for your hydro facial machine?');
    put('step:space-review', review, carried(['step:space-included', 'step:space-landlord']), '');

    // The wording follows her choice of space: "suite" for a suite in a shared building.
    if (word === 'suite') Object.keys(tasks).forEach(id => { tasks[id].questions = tasks[id].questions.map(q => q.replace(/\bthe space\b/g, 'the suite')); tasks[id].next = tasks[id].questions[0] || ''; });
    guide.room = { tasks: tasks };
  }

  /* The task sheet for one Space & Room step, or null for any other step. */
  function roomTaskGuide(guide, id) {
    const tasks = guide && guide.room && guide.room.tasks;
    return tasks && Object.prototype.hasOwnProperty.call(tasks, id) ? tasks[id] : null;
  }

  function decisionLogPages(g){
    const spaces=g.spaces.items.map(s=>({label:(s.name||'Space '+s.id.slice(1))+(s.picked?' · Chosen':s.passedOn?' · Passed':''),text:
      [s.deposit!=null?'$'+s.deposit+' one-time deposit':'',s.rent===null?'Rent still to confirm':'$'+s.rent+' per month',
      s.laundry==='included'?'Laundry included in rent':s.laundry==='monthly'||s.laundry==='load'?'Laundry: '+(s.laundryRate===null?'rate pending':'$'+s.laundryRate+(s.laundry==='load'?' per load':' per month')):s.laundry==='offsite'?'No on-site laundry':'',
      s.sinkCost==='landlord'?'Sink installation covered by landlord':s.sinkCost==='founder'?'Founder covers sink installation':s.sinkCost==='existing'?'Sink already installed':'',s.termsOn?'Saved '+s.termsOn:'',s.note].filter(Boolean).join(' · ')}));
    const bills=g.money.verified.monthly.groups.flatMap(group=>group.lines).filter(l=>['quote','paid'].includes(l.evidence))
      .map(l=>({label:l.label,text:'$'+l.amount+' · '+l.evidence}));
    const unresolved=g.roadmap.callbacks.map(i=>({label:i.followUp.subject||i.title,text:'Follow up '+i.followUp.date+' · '+i.tileLabel}));
    const notes=g.areas.flatMap(a=>a.steps.filter(s=>s.note).map(s=>({label:s.title,text:s.note})));
    const history=g.roadmap.replyLog.slice().reverse().map(e=>({label:e.on+' · '+e.title,text:e.answer}));
    const records=g.comply.filter(r=>r.savedNote || r.status==='na').map(r=>({label:r.title,text:[r.status==='na'?'Doesn’t apply to my setup':r.status==='onfile'?'On file':'To confirm',r.savedNote,r.renews].filter(Boolean).join(' · ')}));
    const choices=g.areas.flatMap(a=>a.decisions.filter(d=>d.chosen).map(d=>({label:d.title,text:[d.chosen.date,d.chosen.label,d.chosen.detail].filter(Boolean).join(' · ')})));
    return [['Opening plan', [{label:'Launch readiness',text:g.homeJourney.readiness+'/100 · '+g.homeJourney.lit+' of 7 candles lit · '+g.asOf}].concat(spaces,bills),'Room terms and confirmed bills will appear here.'],
      ['Saved decisions',choices.concat(records),'No choices recorded yet.'],['Open follow-ups',unresolved,'No callbacks scheduled.'],['Saved task notes',notes,'No notes saved yet.'],
      ['Decision history',history,'Logged replies will appear here.']].map(([title,rows,empty],index)=>({
        id:'decision-log-'+index,title,blocks:(rows.length?rows:[{label:'',text:empty}]).map(b=>({...b,type:'box'}))}));
  }

  G.extend({
    id: 'room',
    needs: ['ledger', 'roadmap'],
    gives: ['room'],
    read: read,
    functions: { roomTaskGuide: roomTaskGuide, decisionLogPages: decisionLogPages }
  });
});
