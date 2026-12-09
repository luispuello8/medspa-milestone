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

   QUESTIONS ANSWERED ONE AT A TIME (Sprint 2, plan format 10)
     "Ask what the rent includes" asks the same questions of every suite she is weighing, and each question keeps
     its own answer and status for each suite:
       guide.room.tasks['step:space-included'].suites = [{ id, label, picked, passedOn, questions[] }]
       question  { id, key, label, text, choices[[id, label]], choice, state, answer, followUp, ...amounts }
         id        rent | utilities | laundry | sink | license (laundry only for towels and linens, sink only for a
                   hydro facial machine, license only for a room inside someone else's clinic or salon)
         key       '<task>#<question>@<suite>', the same key its follow-up uses ('step:space-included#sink@s1')
         state     answered | waiting (a follow-up is set for this question) | confirm ("Need to confirm") | open
     The answer lives where it always has: on the suite (rent, deposit, laundry and its rate, sink), plus utilities
     and the facility license. Only the suite chosen for opening reaches Money (the ledger part).
     G.answerSuiteQuestions(plan, K, taskId, suiteId, answers, on): saves the answers she gave, leaves every other
     question as it was, dates each answer in her log, sets a follow-up for a question she still has to confirm, and
     closes the follow-up of a question she answered. It never completes the task.

   THE SUITE RECORD (Build 123, plan format 11)
     The founder's MVP gate: "Ruby can tour a suite, record what it provides, choose it, see her bills and inventory
     update, and later retrieve the landlord's exact answer." One record for each suite she is weighing:
       guide.room.suites = [record]      G.suiteRecord(guide, suiteId) returns one, or null
       record  { id, label, state: 'chosen' | 'passed' | 'comparing', passedOn, termsOn,
                 address, directions (a maps link made from her address, '' without one), contact,
                 costs[{ id: rent | deposit | utilities | laundry, label, text, known, to: 'monthly' | 'once', cost }],
                 provides[{ id, title, art, on, mine }]   every room item on her list; `on` when this suite provides
                                                          it; `mine` is 'owned', 'ordered' or 'received' when it is
                                                          already hers, whatever the suite provides
                 sink { at, atLabel, access, accessLabel, pays, paysLabel },
                 questions[] (the rent questions for this suite, as above), answered,
                 followUps[{ key, subject, date, overdue }]   what she is still waiting to hear about this suite
                 history[{ on, kind: 'terms' | 'reply', text }]   every dated answer and reply, newest first. A
                                                          corrected answer never replaces the earlier one
                 verify[string] }                         what remains to verify, in plain words
     Her address and the person she deals with are her own words: they stay on her device. What a suite provides
     is a list of ids from her own opening list, and the sink answers are choices.
     G.saveSuiteRecord(plan, K, suiteId, values, on): saves { name, address, contact, provides[], sinkAt,
       sinkAccess, sinkCost }, only what is given and only what changed. A change to what the suite provides or to
       its sink is dated in her log; a name, an address or a contact is not a term and is not logged.
     G.chooseSuite(plan, K, suiteId, on): "Choose this suite". It marks the suite chosen for opening and dates the
       choice with its terms. The suite she had chosen before is marked Passed with its terms and history kept.
       Nothing else is written: Money and her list follow because they read the chosen suite.

   THE TREATMENT ROOM (Build 123)
     guide.room.equipment = { suite: { id, label } | null, own[], provided[], need[] }: the room items on her
     opening list, each in exactly one group. item { id, title, art, status, date, name, amount }
       own       status 'foundation' (her Foundation answers), 'marked' (she said so) or 'received' (date)
       provided  status 'provided': the suite she chose provides it
       need      status 'ordered' (date: when it is due, if she has one), 'quoted' (amount), 'choosing' (name: the
                 product she is looking at) or 'open'
     What she owns stays owned whichever suite she chooses. What a suite provided returns to `need` when she
     chooses another suite that does not provide it.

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
  const RENT_TASK = 'step:space-included';
  const EXTRA = [['included', 'Included in rent'], ['extra', 'Costs extra'], ['confirm', 'Need to confirm']];
  /* The questions of "Ask what the rent includes", in the order she asks them. `when` says who is asked. */
  const RENT_QUESTIONS = [
    { id: 'rent', label: 'Rent and deposit', when: () => true, choices: [],
      text: () => 'What is the monthly rent, and is there a one-time deposit?', subject: () => 'Monthly rent and deposit' },
    { id: 'utilities', label: 'Utilities', when: () => true, choices: EXTRA,
      text: x => x.hydro ? 'Which utilities are included in the rent, including water for your hydro facial machine?' : 'Which utilities and shared fees are included in the rent?',
      subject: () => 'Which utilities are included in rent' },
    { id: 'laundry', label: 'Laundry', when: x => x.linens, choices: EXTRA,
      text: () => 'Can you use a washer and dryer for client towels, and is it included in the rent?', subject: () => 'Laundry for client towels' },
    { id: 'sink', label: 'Sink', when: x => x.hydro, choices: [['existing', 'Already installed'], ['landlord', 'Landlord pays to install'], ['founder', 'I pay to install'], ['confirm', 'Need to confirm']],
      text: () => 'Is there a sink for your hydro facial machine, and who pays to install one?', subject: () => 'Sink installation for the hydro facial machine', service: HYDRO },
    { id: 'license', label: 'Facility license', when: x => x.sublease, choices: [['covered', 'The host’s license covers it'], ['own', 'I need my own'], ['confirm', 'Need to confirm']],
      text: () => 'Whose facility license covers this room and your services?', subject: () => 'Whose facility license covers the room' }
  ];
  const money = a => a === null || a === undefined ? '' : '$' + (Number.isInteger(a) ? a.toLocaleString('en-US') : Number(a).toFixed(2));
  /* The suite record's sink answers (Build 123). Who pays uses the same choices as the rent question. */
  const SINK_AT = [['room', 'In the room'], ['shared', 'Shared, outside the room'], ['none', 'No sink yet'], ['confirm', 'Need to confirm']];
  const SINK_ACCESS = [['confirmed', 'Access confirmed'], ['confirm', 'Need to confirm']];
  const SINK_PAYS = [['existing', 'Already installed'], ['landlord', 'Landlord pays to install'], ['founder', 'I pay to install'], ['confirm', 'Need to confirm']];
  const labelOf = (list, id) => { const hit = list.find(c => c[0] === id); return hit ? hit[1] : ''; };
  /* Her answer to one question for one suite: the chip she picked and the words for it. */
  function answerOf(q, sp) {
    if (q.id === 'rent') {
      if (sp.rent === null && sp.deposit === undefined) return { choice: '', answer: '' };
      return { choice: '', answer: [sp.rent === null ? 'Rent still to confirm' : money(sp.rent) + ' a month', typeof sp.deposit === 'number' ? money(sp.deposit) + ' deposit' : ''].filter(Boolean).join(' · ') };
    }
    if (q.id === 'utilities') {
      if (sp.utilities === 'extra') return { choice: 'extra', answer: 'Costs extra · ' + (sp.utilitiesRate === null ? 'monthly amount still to confirm' : money(sp.utilitiesRate) + ' a month') };
      return { choice: sp.utilities || '', answer: sp.utilities === 'included' ? 'Included in rent' : '' };
    }
    if (q.id === 'laundry') {
      if (sp.laundry === 'monthly') return { choice: 'extra', unit: 'monthly', answer: 'Costs extra · ' + (sp.laundryRate === null ? 'monthly fee still to confirm' : money(sp.laundryRate) + ' a month') };
      if (sp.laundry === 'load') return { choice: 'extra', unit: 'load', answer: 'Costs extra · ' + (sp.laundryRate === null ? 'per-load rate still to confirm' : money(sp.laundryRate) + ' a load') + (sp.loadsPerMonth === null ? '' : ' × ' + sp.loadsPerMonth + ' loads a month') };
      if (sp.laundry === 'offsite') return { choice: '', answer: 'No laundry on site' };
      return { choice: sp.laundry || '', answer: sp.laundry === 'included' ? 'Included in rent' : '' };
    }
    const value = q.id === 'sink' ? sp.sinkCost : sp.license;
    const chip = q.choices.find(c => c[0] === value);
    return { choice: value || '', answer: chip && value !== 'confirm' ? chip[1] : '' };
  }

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
      const entries = questions.filter(Boolean).map(q => typeof q === 'string' ? {text:q} : q).filter(q => q.text);
      const list = [...new Set(entries.map(q => q.text))];
      tasks[id] = { heading: HEADINGS[id], picks: picks.slice(), questions: list, questionIds: list.map(text => entries.find(q => q.text === text).id), next: list[0] || '', related: related,
        note: s.note || '', noteLabel: noteLabel || (s.assist && s.assist.noteLabel) || 'Your notes' };
    };
    const asks = id => ((step(id).assist || {}).asks || []).map((text, i) => ({id:'ask-' + (i + 1), text}));
    const carried = ids => ids.map(step).filter(s => s.note).map(s => ({ label: s.title, note: s.note }));

    /* 1. List what the room must have: the checks her picked space does not meet yet, tailored to her menu. */
    const requirement = ch => {
      if (ch.id === 'sink' && hydro) return 'A sink with running water near the room, for your hydro facial machine';
      if (ch.id === 'laundry') return linens ? 'Where laundry will happen for client towels and linens' : '';
      return ch.label;
    };
    const needs = checks.filter(ch => !met(ch.id)).map(ch => ({id:ch.id, text:requirement(ch)}));
    put('step:space-needs', needs, [], '');

    /* 2. Visit two spaces: at each space, the checks it does not meet yet and its monthly total if she has no rent for it. */
    const relevant = checks.filter(ch => ch.id !== 'laundry' || linens);
    const tour = spaces.length ? spaces.map((sp, i) => {
      const name = sp.name || ('Space ' + (i + 1));
      const missing = relevant.filter(ch => !(sp.has && sp.has[ch.id])).map(ch => ch.label.toLowerCase());
      const parts = missing.concat(sp.rent === null ? ['the monthly total, not just the rent'] : []);
      return {id:'tour-' + sp.id, text:parts.length ? name + ': ' + parts.join(', ') : ''};
    }) : relevant.map(ch => ({id:ch.id, text:ch.label})).concat([{id:'monthly-total', text:'The monthly total, not just the rent'}]);
    put('step:space-tour', tour.concat(asks('step:space-tour').filter(q => /shares/i.test(q.text))), carried(['step:space-needs']), '');

    /* 3. Ask what the rent includes: the total, then laundry and water if her menu needs them and Money does not know yet. */
    const included = [rentKnown
      ? 'Is the rent the full monthly total for the space? Which utilities and shared fees does it include, and what is the deposit? Can I get that in writing?'
      : 'Which utilities and shared fees are included in the rent for the space? Can I get the monthly total and deposit in writing?'];
    // A room inside someone else's clinic or salon (PR 76): whose license covers it, and who confirms the sink.
    if (decision && decision.chosen && decision.chosen.option === 'sublease') included.push('Whose facility license covers this room and my services, and who can confirm sink access in writing?');
    if (linens && !laundryInMoney) included.push('Can I use the washer and dryer for client towels? Is laundry included, billed per load, or billed monthly?');
    if (hydro) included.push(met('sink') ? 'For my hydro facial machine, is water included in the rent?' : 'For my hydro facial machine, is there a sink I can use, and is water included?');
    put('step:space-included', included, [], 'Landlord’s answer');
    // Each question for each suite she is weighing, with its own answer, status and follow-up (Sprint 2).
    const who = { linens: linens, hydro: hydro, sublease: !!(decision && decision.chosen && decision.chosen.option === 'sublease') };
    const rentItem = ((guide.roadmap && guide.roadmap.items) || []).find(i => i.id === RENT_TASK);
    const followUps = (rentItem && rentItem.followUps) || [];
    const questionsOf = sp => RENT_QUESTIONS.filter(q => q.when(who)).map(q => {
        const key = RENT_TASK + '#' + q.id + '@' + sp.id, a = answerOf(q, sp), f = followUps.find(x => x.key === key) || null;
        const answered = !!a.answer && a.choice !== 'confirm';
        const out = { id: q.id, key: key, label: q.label, text: q.text(who), subject: q.subject(), service: q.service || '', choices: q.choices.slice(), choice: a.choice, answer: a.answer,
          state: f ? 'waiting' : answered ? 'answered' : a.choice === 'confirm' ? 'confirm' : 'open',
          followUp: f ? { date: f.date, overdue: f.overdue, attempts: f.attempts } : null };
        if (q.id === 'rent') { out.rent = sp.rent; out.deposit = typeof sp.deposit === 'number' ? sp.deposit : null; }
        if (q.id === 'utilities') out.rate = sp.utilitiesRate;
        if (q.id === 'laundry') { out.unit = a.unit || ''; out.rate = sp.laundryRate; out.loads = sp.loadsPerMonth; }
        return out;
      });
    tasks[RENT_TASK].suites = spaces.map((sp, i) => ({ id: sp.id, label: sp.name || ('Space ' + (i + 1)), picked: !!sp.picked, passedOn: sp.passedOn || '', questions: questionsOf(sp) }));
    // The same questions for a suite she has not added yet (every one open), so her first answers can name it.
    tasks[RENT_TASK].newSuite = questionsOf({ id: 'new', rent: null, laundryRate: null, loadsPerMonth: null, utilitiesRate: null, has: {} });

    /* 4. Ask the landlord your questions: only what is still open once the rent answer is in. */
    const rentDone = settled('step:space-included');
    const landlord = asks('step:space-landlord').filter(q => !(rentDone && q.text === 'What the rent includes'));
    if (rentDone) landlord.unshift({id:'rent-writing',text:'Which parts of the rent quote still need written confirmation?'});
    if (hydro && !met('sink')) landlord.push({id:'hydro-sink',text:'Can I add a sink for my hydro facial machine?'});
    put('step:space-landlord', landlord, carried(['step:space-included']), 'Landlord’s answer');

    /* 5. Confirm the address allows your services: unchanged, with the landlord's answer carried in. */
    put('step:space-zoning', asks('step:space-zoning'), carried(['step:space-landlord']), '');

    /* 6. Lease review: what the landlord agreed to, checked in writing. */
    const review = asks('step:space-review');
    if (rentDone) review.unshift({id:'lease-terms',text:'Where does the lease record what the landlord agreed to include?'});
    if (rentDone && linens) review.unshift({id:'lease-laundry',text:'Does the lease say whether laundry is included in the rent or billed separately?'});
    if (rentDone && hydro) review.unshift({id:'lease-water',text:'Does the lease cover water for your hydro facial machine?'});
    put('step:space-review', review, carried(['step:space-included', 'step:space-landlord']), '');

    // The wording follows her choice of space: "suite" for a suite in a shared building.
    if (word === 'suite') Object.keys(tasks).forEach(id => { tasks[id].questions = tasks[id].questions.map(q => q.replace(/\bthe space\b/g, 'the suite')); tasks[id].next = tasks[id].questions[0] || ''; });
    /* Build 123: each suite as one record, for the suite sheet. Everything here is read from what she saved. */
    const roomNeeds = ((guide.shop && guide.shop.needs) || []).filter(n => n.group === 'room' && ['waits', 'dropped', 'deferred'].indexOf(n.state) < 0);
    const callbacks = (guide.roadmap && guide.roadmap.callbacks) || [], replyLog = (guide.roadmap && guide.roadmap.replyLog) || [];
    const mineOf = n => n.providedBy ? '' : n.state === 'owned' ? 'owned' : n.state === 'ordered' || n.state === 'received' ? n.state : '';
    // Build 126: the gear with no need of its own, less any she took off her list, with what she already has of it.
    const inventory = guide.openingInventory || null, gone = (inventory && inventory.dismissed_preset_ids) || [];
    const extras = extraItems().filter(x => gone.indexOf(x.preset) < 0).map(x => {
      const r = (inventory && inventory.records[x.preset]) || {};
      const mine = r.providedBy ? '' : r.whereStatus === 'ordered' || r.whereStatus === 'arriving_today' ? 'ordered' : r.receivedOn ? 'received' : r.owned || r.whereStatus === 'at_home' || r.whereStatus === 'in_suite' ? 'owned' : '';
      return { id: x.id, title: x.title, art: '', mine: mine };
    });
    const suites = spaces.map((sp, i) => {
      const label = sp.name || ('Space ' + (i + 1)), asked = (tasks[RENT_TASK].suites.find(s => s.id === sp.id) || { questions: [] }).questions;
      const costs = [
        { id: 'rent', label: 'Monthly rent', text: sp.rent === null ? 'Still to confirm' : money(sp.rent) + ' a month', known: sp.rent !== null, to: 'monthly', cost: 'cost:rent' },
        { id: 'deposit', label: 'One-time deposit', text: typeof sp.deposit === 'number' ? money(sp.deposit) : 'Still to confirm', known: typeof sp.deposit === 'number', to: 'once', cost: 'cost:location-deposit' },
        { id: 'utilities', label: 'Utilities', text: sp.utilities === 'included' ? 'Included in rent' : sp.utilities === 'extra' ? (sp.utilitiesRate === null ? 'Costs extra · amount still to confirm' : money(sp.utilitiesRate) + ' a month') : 'Still to confirm',
          known: sp.utilities === 'included' || (sp.utilities === 'extra' && sp.utilitiesRate !== null), to: 'monthly', cost: 'cost:utilities' }];
      if (linens || sp.laundry) costs.push({ id: 'laundry', label: 'Laundry', to: 'monthly', cost: 'cost:laundry',
        text: sp.laundry === 'included' ? 'Included in rent' : sp.laundry === 'monthly' ? (sp.laundryRate === null ? 'Monthly fee · amount still to confirm' : money(sp.laundryRate) + ' a month')
          : sp.laundry === 'load' ? (sp.laundryRate === null ? 'Per load · rate still to confirm' : money(sp.laundryRate) + ' a load') + (sp.loadsPerMonth === null ? '' : ' × ' + sp.loadsPerMonth + ' loads a month')
          : sp.laundry === 'offsite' ? 'No laundry on site' : 'Still to confirm',
        known: sp.laundry === 'included' || sp.laundry === 'offsite' || (sp.laundry === 'monthly' && sp.laundryRate !== null) || (sp.laundry === 'load' && sp.laundryRate !== null && sp.loadsPerMonth !== null) });
      const sink = { at: sp.sinkAt || '', atLabel: labelOf(SINK_AT, sp.sinkAt), access: sp.sinkAccess || '', accessLabel: labelOf(SINK_ACCESS, sp.sinkAccess) === 'Need to confirm' ? 'Access still to confirm' : labelOf(SINK_ACCESS, sp.sinkAccess),
        pays: sp.sinkCost || '', paysLabel: labelOf(SINK_PAYS, sp.sinkCost) };
      const mine = callbacks.filter(cb => cb.target === sp.id);
      // What remains to verify: every cost without an answer, then the sink, in the order she would ask.
      const verify = costs.filter(c => !c.known).map(c => c.label);
      if (!sink.at || sink.at === 'confirm') verify.push('Where the sink is');
      if ((sink.at === 'room' || sink.at === 'shared') && sink.access !== 'confirmed') verify.push('Sink access, in writing');
      if (sink.at === 'none' && (!sink.pays || sink.pays === 'confirm' || sink.pays === 'existing')) verify.push('Who pays to install a sink');
      if (sink.pays === 'founder') verify.push('A quote to install the sink');
      asked.filter(q => q.id === 'license' && q.state !== 'answered').forEach(q => verify.push(q.label));
      return { id: sp.id, label: label, state: sp.picked ? 'chosen' : sp.passedOn ? 'passed' : 'comparing', passedOn: sp.passedOn || '', termsOn: sp.termsOn || '',
        address: sp.address || '', directions: sp.address ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(sp.address) : '', contact: sp.contact || '',
        costs: costs, sink: sink,
        provides: roomNeeds.map(n => ({ id: n.id, title: n.title, art: n.art || '', on: (sp.provides || []).indexOf(n.id) >= 0, mine: mineOf(n) }))
          .concat(extras.map(x => ({ id: x.id, title: x.title, art: '', on: (sp.provides || []).indexOf(x.id) >= 0, mine: x.mine }))),
        questions: asked, answered: asked.filter(q => q.state === 'answered').length,
        followUps: mine.map(cb => ({ key: cb.key, subject: cb.subject || cb.title, date: cb.date, overdue: !!cb.overdue })),
        history: replyLog.filter(e => e.target === sp.id).slice().sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : b.at - a.at)).map(e => ({ on: e.on, kind: e.kind === 'terms' ? 'terms' : 'reply', text: e.answer })),
        verify: verify };
    });
    /* Build 123: the treatment room's furnishings, each in one group. */
    const item = (n, status, more) => Object.assign({ id: n.id, title: n.title, art: n.art || '', status: status, date: '', name: '', amount: null }, more || {});
    const equipment = { suite: picked ? { id: picked.id, label: picked.name || ('Space ' + (spaces.indexOf(picked) + 1)) } : null, own: [], provided: [], need: [] };
    roomNeeds.forEach(n => {
      const b = n.buy || {};
      if (n.providedBy) equipment.provided.push(item(n, 'provided'));
      else if (n.state === 'owned') equipment.own.push(item(n, n.fromAnswers ? 'foundation' : 'marked'));
      else if (n.state === 'received') equipment.own.push(item(n, 'received', { date: b.receivedOn || '', name: n.name || '' }));
      else if (n.state === 'ordered') equipment.need.push(item(n, 'ordered', { date: b.eta || '', name: n.name || '' }));
      else if (typeof b.quote === 'number') equipment.need.push(item(n, 'quoted', { amount: b.quote, name: n.name || '' }));
      else equipment.need.push(item(n, n.name ? 'choosing' : 'open', { name: n.name || '' }));
    });
    // Build 126: every item a suite can provide, for the sheet of a suite she has not saved yet.
    const items = roomNeeds.map(n => ({ id: n.id, title: n.title, art: n.art || '', mine: mineOf(n) })).concat(extras);
    /* Engine 1.8.40: the room checks that apply to her menu, for a sheet that lists them. Laundry is only a check
       when her services use towels and linens. `for` says what on her menu makes a check matter ('hydro' for the
       sink, 'linens' for laundry), so a screen can say why in the knowledge's own words. */
    const roomChecks = relevant.map(ch => ({ id: ch.id, label: ch.label, for: ch.id === 'sink' && hydro ? 'hydro' : ch.id === 'laundry' && linens ? 'linens' : '' }));
    guide.room = { tasks: tasks, suites: suites, equipment: equipment, items: items, checks: roomChecks };
  }

  /* One suite's record for the suite sheet, or null. */
  function suiteRecord(guide, id) {
    const list = guide && guide.room && guide.room.suites;
    return (list || []).find(s => s.id === id) || null;
  }

  /* Save a suite's details: G.saveSuiteRecord(plan, K, suiteId, values, on). Only what is given is read, and only
     what changed is saved. What the suite provides and its sink are terms: a change is dated in her log. */
  /* Build 126: the gear on her opening list that has no need of its own (towel warmer, steamer, speaker, trash can).
     A suite can provide these too, under the item's own key, so the suite record and her opening essentials are one
     list. */
  const extraItems = () => (G.openingPresets ? G.openingPresets() : []).filter(p => !p.need).map(p => ({ id: p.key, title: p.name, preset: p.id }));
  function saveSuiteRecord(plan, K, suiteId, values, on) {
    if (!/^s[1-4]$/.test(suiteId) || !G.isDate(on)) return G.normalize(plan);
    const v = values && typeof values === 'object' ? values : {}, given = key => Object.prototype.hasOwnProperty.call(v, key);
    const text = (x, max) => String(x === null || x === undefined ? '' : x).replace(/\s+/g, ' ').trim().slice(0, max);
    const before = (G.normalize(plan).spaces || []).find(sp => sp.id === suiteId) || null, was = before || { has: {} };
    const patch = {}, said = [];
    const name = given('name') ? text(v.name, 60) : '';
    if (name && name !== was.name) patch.name = name; else if (!before) patch.name = 'Suite ' + suiteId.slice(1);
    if (given('address') && text(v.address, 120) !== (was.address || '')) patch.address = text(v.address, 120);
    if (given('contact') && text(v.contact, 60) !== (was.contact || '')) patch.contact = text(v.contact, 60);
    if (given('provides')) {
      const room = ((K && K.needs) || []).filter(n => n.group === 'room').concat(extraItems());
      const next = room.filter(n => Array.isArray(v.provides) && v.provides.indexOf(n.id) >= 0);
      const ids = next.map(n => n.id), old = (was.provides || []).slice().sort().join(',');
      if (ids.slice().sort().join(',') !== old) { patch.provides = ids; said.push(ids.length ? 'Provides: ' + next.map(n => n.title).join(', ') : 'Provides nothing on your list'); }
    }
    const sinkWas = [was.sinkAt || '', was.sinkAccess || '', was.sinkCost || ''].join('|');
    if (given('sinkAt') && (v.sinkAt === '' || SINK_AT.some(c => c[0] === v.sinkAt)) && v.sinkAt !== (was.sinkAt || '')) {
      patch.sinkAt = v.sinkAt;
      // The same fact as the tour check "A sink in or near the room": answered once.
      if (v.sinkAt === 'room' || v.sinkAt === 'shared') patch.has = { sink: true }; else if (v.sinkAt === 'none') patch.has = { sink: false };
    }
    if (given('sinkAccess') && (v.sinkAccess === '' || SINK_ACCESS.some(c => c[0] === v.sinkAccess)) && v.sinkAccess !== (was.sinkAccess || '')) patch.sinkAccess = v.sinkAccess;
    if (given('sinkCost') && (v.sinkCost === '' || SINK_PAYS.some(c => c[0] === v.sinkCost)) && v.sinkCost !== (was.sinkCost || '')) patch.sinkCost = v.sinkCost;
    const now = Object.assign({}, was, patch);
    if ([now.sinkAt || '', now.sinkAccess || '', now.sinkCost || ''].join('|') !== sinkWas) {
      const words = [labelOf(SINK_AT, now.sinkAt), now.sinkAccess === 'confirmed' ? 'Access confirmed' : now.sinkAccess === 'confirm' ? 'Access still to confirm' : '', labelOf(SINK_PAYS, now.sinkCost)].filter(Boolean);
      said.push('Sink: ' + (words.join(' · ') || 'answers removed'));
    }
    if (!Object.keys(patch).length) return G.normalize(plan);
    if (said.length) patch.termsOn = on;
    return G.recordSuiteTerms(plan, K, suiteId, patch, on, said.join(' · '));
  }

  /* "Choose this suite": G.chooseSuite(plan, K, suiteId, on). The choice is dated with the suite's terms as they
     stand, so her log says what she chose it for. The suite she had chosen is marked Passed, with everything kept. */
  function chooseSuite(plan, K, suiteId, on) {
    const p = G.normalize(plan), sp = (p.spaces || []).find(x => x.id === suiteId);
    if (!sp || sp.picked || !G.isDate(on)) return p;
    const room = ((K && K.needs) || []).filter(n => n.group === 'room').concat(extraItems()).filter(n => (sp.provides || []).indexOf(n.id) >= 0).map(n => n.title);
    const summary = ['Chose ' + (sp.name || 'this suite') + ' for opening',
      typeof sp.rent === 'number' ? money(sp.rent) + ' a month' : 'Rent still to confirm',
      typeof sp.deposit === 'number' ? money(sp.deposit) + ' deposit' : '',
      sp.utilities === 'included' ? 'Utilities included' : sp.utilities === 'extra' ? 'Utilities extra' + (typeof sp.utilitiesRate === 'number' ? ' ' + money(sp.utilitiesRate) + ' a month' : '') : '',
      sp.laundry === 'included' ? 'Laundry included' : '',
      room.length ? 'Provides: ' + room.join(', ') : ''].filter(Boolean).join(' · ');
    return G.recordSuiteTerms(p, K, suiteId, { picked: true }, on, summary);
  }

  /* Answers to the rent questions for one suite: G.answerSuiteQuestions(plan, K, taskId, suiteId, answers, on).
     answers = { name?, rent: { rent, deposit }, utilities: { choice, rate }, laundry: { choice, unit, rate, loads },
                 sink: { choice }, license: { choice }, and on any of them followUp: '<date>' }
     A question she did not answer is left as it was. "Need to confirm" with a date sets that question's follow-up.
     An answer closes that question's follow-up only. Each answer is dated in her log (My Decision Log). */
  function answerSuiteQuestions(plan, K, taskId, suiteId, answers, on) {
    if (taskId !== RENT_TASK || !/^s[1-4]$/.test(suiteId) || !G.isDate(on)) return G.normalize(plan);
    const a = answers && typeof answers === 'object' ? answers : {};
    const num = v => v === '' || v === null || v === undefined ? null : (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null);
    let next = plan;
    const existing = (G.normalize(next).spaces || []).find(sp => sp.id === suiteId);
    const name = typeof a.name === 'string' && a.name.trim() ? a.name.trim().slice(0, 60) : existing && existing.name ? existing.name : 'Suite ' + suiteId.slice(1);
    if (!existing || (a.name && a.name.trim() && a.name.trim() !== existing.name)) next = G.recordSuiteTerms(next, K, suiteId, { name: name }, on, '');
    const pending = Object.keys(((G.normalize(next).ext || {}).roadmap || {}).callbacks || {});
    RENT_QUESTIONS.forEach(q => {
      const given = a[q.id];
      if (!given || typeof given !== 'object') return;
      const choice = String(given.choice || ''), key = RENT_TASK + '#' + q.id + '@' + suiteId;
      let values = null, said = '';
      if (q.id === 'rent') {
        const rent = num(given.rent), deposit = num(given.deposit);
        if (rent === null && deposit === null && choice !== 'confirm') return;
        if (choice !== 'confirm') { values = {}; if (rent !== null) values.rent = rent; if (deposit !== null) values.deposit = deposit; said = [rent === null ? '' : money(rent) + ' a month', deposit === null ? '' : money(deposit) + ' deposit'].filter(Boolean).join(' · '); }
      } else if (choice === 'confirm') values = q.id === 'sink' ? { sinkCost: 'confirm' } : q.id === 'laundry' ? { laundry: 'confirm', laundryRate: null, loadsPerMonth: null } : q.id === 'utilities' ? { utilities: 'confirm', utilitiesRate: null } : { license: 'confirm' };
      else if (q.id === 'utilities' && (choice === 'included' || choice === 'extra')) {
        const rate = choice === 'extra' ? num(given.rate) : null;
        values = { utilities: choice, utilitiesRate: rate };
        said = choice === 'included' ? 'Included in rent' : 'Costs extra' + (rate === null ? '' : ' · ' + money(rate) + ' a month');
      } else if (q.id === 'laundry' && (choice === 'included' || choice === 'extra')) {
        const unit = choice === 'included' ? 'included' : given.unit === 'load' ? 'load' : 'monthly', rate = unit === 'included' ? null : num(given.rate);
        const loads = unit === 'load' && Number.isInteger(Number(given.loads)) && given.loads !== '' && given.loads !== null && given.loads !== undefined ? Number(given.loads) : null;
        values = { laundry: unit, laundryRate: rate, loadsPerMonth: loads };
        said = unit === 'included' ? 'Included in rent' : 'Costs extra · ' + (unit === 'load' ? (rate === null ? 'per load' : money(rate) + ' a load') + (loads === null ? '' : ' × ' + loads + ' loads a month') : (rate === null ? 'monthly fee' : money(rate) + ' a month'));
      } else {
        const chip = q.choices.find(c => c[0] === choice && c[0] !== 'confirm');
        if (!chip) return;
        values = q.id === 'sink' ? { sinkCost: choice } : { license: choice };
        said = chip[1];
      }
      // An answer to a question she was following up on is logged once, as the reply that closed it.
      const replying = !!said && choice !== 'confirm' && pending.indexOf(key) >= 0;
      if (values) next = G.recordSuiteTerms(next, K, suiteId, Object.assign(values, { termsOn: on }), on, said && !replying ? q.label + ': ' + said : '', q.id);
      if (choice === 'confirm' && G.isDate(given.followUp)) next = G.scheduleCallback(next, K, RENT_TASK, given.followUp, q.subject(), suiteId, q.service || '', q.id);
      else if (replying) next = G.logCallbackReply(next, K, RENT_TASK, on, q.label + ': ' + said, suiteId, q.id);
    });
    return next;
  }

  /* The task sheet for one Space & Room step, or null for any other step. */
  function roomTaskGuide(guide, id) {
    const tasks = guide && guide.room && guide.room.tasks;
    return tasks && Object.prototype.hasOwnProperty.call(tasks, id) ? tasks[id] : null;
  }

  const TASK_QUESTIONS = {
    "step:adviser-call": ["Who will advise you about setting up your practice?", "What will the first call cost, and what should you bring?"],
    "step:biz-name": ["What name do you want on your filings and bank account?", "Where did you check its availability?"],
    "step:biz-register": ["Which filing office handles the structure you chose?", "What did you submit, what did you pay, and when should you check back?"],
    "step:ein": ["Which business name and address will you use on the application?", "Where will you keep the confirmation once it arrives?"],
    "step:bank": ["Which account meets your expected deposit and payment needs?", "What monthly fee or minimum balance did the bank confirm?"],
    "step:domain-pick": ["Can a client spell the address after hearing it once?", "Which available address matches your practice name?"],
    "step:domain-buy": ["What will you pay today and at renewal?", "Which account controls the domain and its recovery email?"],
    "step:google-create": ["Which address on your own domain will be the administrator?", "What plan and renewal price did you select in Google Workspace?"],
    "step:ms-create": ["Which address on your own domain will be the administrator?", "Which Microsoft 365 subscription and seat count did you choose?"],
    "step:email-own": ["Does a test message show your practice domain as the sender?", "Where did the reply arrive?"],
    "step:email-phone": ["Can you send from the practice mailbox on your phone?", "When a client replies, which inbox receives it?"],
    "step:email-baa": ["What information do you intend to handle in email?", "Which plan and written agreement did the provider confirm for that use?"],
    "step:booking-start": ["Can you book {service} as a new client during the trial?", "What features cost extra after the trial ends?"],
    "step:booking-services": ["Does the booking page match the saved price and duration for {service}?", "Which add-ons or packages can a client actually select?"],
    "step:booking-forms": ["Which forms should a client receive when booking {service}?", "Can you retrieve the completed form from a test booking?"],
    "step:booking-pay": ["Where will deposits and payouts go?", "What did your test checkout show for fees and payout timing?"],
    "step:booking-test": ["Can a new client book {service} from a phone?", "Did the confirmation, reminder and cancellation link arrive?"],
    "step:web-page": ["Can a visitor find your location, price and booking link on a phone?", "Where does the link take someone who selects {service}?"],
    "step:logo-download": ["Where did you save the original logo and a transparent copy?", "Can you read the practice name at phone size?"],
    "step:logo-brief": ["Which practice name, colors and examples did you send?", "What files, usage rights and delivery date did the designer confirm?"],
    "step:brand-apply": ["Does your booking page use the same practice name and look as My Menu?", "How does it read on a client’s phone?"],
    "step:brand-signature": ["Does your signature include your practice name and booking link?", "Does the link work in a test email?"],
    "step:sup-list": ["Which products will you actually use for {service} during opening week?", "Which are already on your shelf?"],
    "step:sup-apply": ["Which supplier account do you need first for {service}?", "What did the rep request, and when will you hear back?"],
    "step:sup-terms": ["What are the opening minimum, shipping cost and reorder minimum?", "Which returns or damaged shipments will the supplier accept in writing?"],
    "step:sup-order": ["What quantity will cover your first bookings of {service}?", "What total, order number and delivery date did the supplier confirm?"],
    "step:room-measure": ["Will your equipment fit through the doorway and into position?", "What usable space remains around the treatment bed?"],
    "step:room-own": ["Which items for {service} are already yours?", "Which item still needs inspection, repair or a replacement part?"],
    "step:room-device": ["Which attachments and consumables are included in the device quote?", "Who handles training, repairs and a loaner if the machine is down?"],
    "step:room-order": ["Which missing item would prevent your first appointment?", "What is its delivered price and earliest confirmed arrival?"],
    "step:open-comply": ["Which records for {service} still need an answer?", "Who can confirm each outstanding item before opening?"],
    "step:open-test": ["Who will run through {service} with you, and when?", "How long did setup, treatment, checkout and reset actually take?"],
    "step:open-soft": ["Which services and appointment slots are ready for your first day?", "What will you leave off the schedule until later?"],
    "step:open-announce": ["Which date and booking link are you ready to share?", "Can a client use that link to book an available opening appointment?"],
    "step:fr-cert": ["What training does the supplier request for your account?", "What fee, session date and approval timeline did the rep confirm?"],
    "step:bed-check": ["Does the quote include freight, delivery inside and assembly?", "How long is that delivered price valid?"],
    "step:bed-order": ["Does the final invoice match your selected model and delivered quote?", "What order reference and delivery window were confirmed?"],
    "step:bed-receive": ["Does the delivered bed match your order and fit the room?", "Did you record any damage or missing parts before accepting it?"],
    "step:bed-own": ["Does your existing bed work for {service} in this room?", "Which repairs or accessories would you still need?"],
    "step:sup-receive": ["Does the shipment match your order quantities and product list?", "Which items arrived damaged, short or too close to expiration?"],
    "dec:biz-help": ["Which setup decisions do you need help with?", "What is included in the quoted fee?"],
    "dec:space-type": ["Will you share a clinic, rent a suite or hold the lease yourself?", "Who controls access, shared facilities and the terms for {service}?"],
    "dec:email": ["Who will own the domain and administer the mailbox?", "What will your selected plan cost after any introductory period?"],
    "dec:booking": ["Can a client book {service} with the forms and timing you need?", "Which fees would you pay in a typical month?"],
    "dec:brand-feel": ["How do you want clients to feel when they see your menu?", "Which look would you use on both the menu and booking page?"],
    "dec:logo": ["Which logo version will you use on opening day?", "Do you have the file and permission to use it?"],
    "dec:room-buy": ["Which furnishings for {service} do you own already?", "What will you buy now, borrow or defer?"],
    "dec:skincare": ["Which line supports {service} on your opening menu?", "What minimum order and account approval does it involve?"],
    "dec:bed": ["Which bed fits your room and the positioning you need for {service}?", "What does it cost with freight and accessories?"],
    "dec:cancellation": ["How much notice will you request and what fee will apply?", "Where will a client see and accept that policy?"],
    "dec:medical-oversight": ["Who reviewed the oversight arrangements for your opening treatments?", "Where are the agreed scope, cost and review date recorded?"],
    "comp:license": ["Which license will you use at this practice address?", "Who confirmed its current status and renewal date?"],
    "comp:scope-micro": ["Who confirmed which microneedling services fit your scope?", "Where is their written answer kept?"],
    "comp:scope-micro-license": ["Which credential did the licensing office ask to see for microneedling?", "What is the reference number or pending contact?"],
    "comp:scope-inject": ["Who confirmed your authority and arrangements for the injectables you plan to offer?", "Where is that confirmation filed?"],
    "comp:scope-devices": ["Which device and treatment did you describe to the licensing office?", "What written conditions or training did they confirm?"],
    "comp:scope-peels": ["Which peel products and strengths did you ask about?", "Where is the answer about your permitted scope recorded?"],
    "comp:scope-body": ["Which body treatment and device did you describe?", "Who confirmed whether that treatment fits your license?"],
    "comp:supervision": ["Who reviewed the supervision arrangement for your services?", "Where are the agreement and next review date recorded?"],
    "comp:malpractice": ["Does the proposed policy name your opening treatments?", "Which exclusions, effective date and premium did the broker confirm?"],
    "comp:pro-liability": ["Which professional services did the insurer confirm are covered?", "Where are the coverage details and renewal date recorded?"],
    "comp:business-liability": ["Does the policy cover this address and the activities planned there?", "What limit, start date and premium did the broker confirm?"],
    "comp:business-license": ["Which local office handles your business at this address?", "What filing reference, fee or follow-up date did they give you?"],
    "comp:establishment": ["Does your room need its own facility license, or does the building cover it?", "Who confirmed that for the address you chose?"],
    "comp:device-training": ["Which machine and model does the training cover?", "Where is the certificate, or when is training booked?"],
    "comp:waste": ["Which vendor will collect full sharps boxes or accept a mail-back kit?", "What pickup or reorder schedule and fee did they quote?"],
    "comp:privacy": ["Where will client forms and treatment photos be stored?", "Which account settings and agreements has your provider confirmed?"]
  };

  const PREVIOUS = {
    'step:biz-register':['step:adviser-call','step:biz-name'],
    'step:ein':['step:biz-register'], 'step:bank':['step:ein'],
    'step:domain-buy':['step:domain-pick'], 'step:email-phone':['step:email-own'],
    'step:booking-services':['step:booking-start'], 'step:booking-test':['step:booking-forms','step:booking-pay'],
    'step:web-page':['step:booking-test'], 'step:brand-apply':['step:logo-brief'],
    'step:sup-apply':['step:sup-list'], 'step:sup-terms':['step:sup-apply'],
    'step:sup-order':['step:sup-terms'], 'step:sup-receive':['step:sup-order'],
    'step:room-order':['step:room-measure','step:room-own','step:room-device'],
    'step:bed-order':['step:bed-check'], 'step:bed-receive':['step:bed-order'],
    'step:open-soft':['step:open-test'], 'step:open-announce':['step:open-soft']
  };

  function lockedTaskContext(g){
    const vision=g.vision, visionLocked=vision.completionMode==='saved', menuLocked=vision.myMenu?.counts;   // Build 154: saved and counts; nothing is locked
    const picks=[], products=new Set(), suppliers=new Set();
    for(const service of vision.services.filter(s=>s.intent==='open')){
      const offers=menuLocked?vision.offerings.filter(o=>o.service===service.id && o.kind==='treatment' && o.status==='ready' && !o.missing && !service.treatments.some(t=>t.id===o.visit && t.intent && t.intent!=='open')):[];
      const selected=service.treatments.filter(t=>t.selected && (!t.intent || t.intent==='open'));
      if(offers.length)for(const o of offers)picks.push({name:o.label,image:service.treatments.find(t=>t.id===o.visit)?.image || service.image});
      else if(visionLocked)for(const t of selected.length?selected:[service])picks.push({name:t.name,image:t.image || service.image});
      const add=p=>{if(p.name)products.add(p.name);if(p.brandName)suppliers.add(p.brandName)};
      for(const offer of offers)for(const p of offer.uses)if(p.kind==='product' && !p.missing && !p.unavailable)add(p);
      if(!visionLocked)continue;
      for(const p of vision.collection.byService[service.id]?.items || [])if(p.kind==='product' && !p.outOfView && !p.unavailable && ['planned','owned'].includes(p.state))add(p);
      for(const choice of [service.picks,...selected.map(t=>t.picks)]){
        if(choice && !choice.later)for(const b of choice.brands)suppliers.add(b.name);
      }
    }
    return {picks,products:[...products],suppliers:[...suppliers]};
  }

  function taskConfirmation(g,id){
    if(id==='step:sup-list'){
      const context=lockedTaskContext(g);
      if(context.products.length)return {answers:context.products,tab:g.vision.completionMode==='saved'?'services':'myMenu'};
    }
    if(id==='step:room-own' && g.foundation.owned.length)return {answers:g.foundation.owned.map(o=>o.title),tab:'foundation'};
    if(id==='step:biz-name' && g.practiceName)return {answers:[g.practiceName],tab:'practice'};
    return null;
  }

  function milestoneTaskGuide(g,id){
    const room=roomTaskGuide(g,id);
    if(room)return room;
    const prompts=TASK_QUESTIONS[id];
    if(!Array.isArray(prompts))return null;
    const safetyServices=id.startsWith('comp:') ? (g.safety?.services || []).filter(s=>s.items.some(i=>i.id===id)).map(s=>s.id) : [];
    const usesMenu=prompts.some(q=>q.includes('{service}')) || ['comp:malpractice','comp:pro-liability','dec:medical-oversight'].includes(id);
    const picks=usesMenu || safetyServices.length ? openingPicks(g).filter(p=>!safetyServices.length || safetyServices.includes(p.service)) : [];
    const example=picks[0]?.name || 'your opening treatment';
    const prior=PREVIOUS[id] || [];
    const related=(g.areas || []).flatMap(a=>a.steps).filter(s=>s.note && prior.includes(s.id)).map(s=>({label:s.title,note:s.note}));
    const item=g.roadmap?.items.find(i=>i.id===id);
    for(const cost of item?.costRefs || []){
      if(cost.amount!=null)related.push({label:cost.label,note:'$'+cost.amount+' · '+cost.evidence+(cost.cadence==='monthly'?' · Monthly':'')});
    }
    const decisionId=id.startsWith('step:sup-')?'dec:skincare':id.startsWith('step:booking-')?'dec:booking':
      ['step:google-create','step:ms-create','step:email-own','step:email-phone','step:email-baa'].includes(id)?'dec:email':null;
    const decision=decisionId && g.areas.flatMap(a=>a.decisions).find(d=>d.id===decisionId)?.chosen;
    if(decision)related.unshift({label:'Your saved choice',note:decision.label});
    return { heading:'Questions to answer', picks, related, questions:prompts.map(q=>q.replace('{service}',example)),
      questionIds:prompts.map((q,i)=>'prompt-'+(i+1)+(q.includes('{service}') && picks[0] ? '-'+(picks[0].visit || picks[0].service).replace(/^trt:/,'') : '')) };
  }

  // Catalog question slots keep their identity when reworded. Room checks and suites have their own IDs.
  function milestoneAnswers(g, id, target = '') {
    if (!G.hasMilestoneQuestions(id)) return null;
    const task = milestoneTaskGuide(g,id), item = G.milestoneItem(g,id);
    if (!task || !item) return null;
    const saved = g.roadmap.questionAnswers || {}, rows = new Map();
    function row(qid, text, active) {
      const key = id + '#' + qid + (target ? '@' + target : '');
      const record = saved[key], followUp = item.followUps.find(f => f.key === key);
      return {id:qid, key, text, active, answer:record?.answer || '', on:record?.on || '',
        state:followUp ? 'waiting' : record?.state || 'open', followUp:followUp || null};
    }
    task.questions.forEach((text,i) => {
      const qid = task.questionIds[i];
      rows.set(qid,row(qid,text,true));
    });
    const targets = item.targets.slice();
    for (const [key,record] of Object.entries(saved)) {
      if (!key.startsWith(id+'#')) continue;
      const [qid,party=''] = key.slice(id.length+1).split('@');
      if (party && !targets.some(t=>t.id===party)) targets.push({id:party,label:record.party || party});
      if (party===target && !rows.has(qid)) rows.set(qid,row(qid,record.label,false));
    }
    const questions = [...rows.values()], current = questions.filter(q => q.active);
    return {questions, targets, allAnswered:current.length>0 && current.every(q=>q.state==='answered')};
  }

  /* My Decision Log: what is true now, what she is still waiting to hear, then what she decided and heard, by date.
     G.decisionLogPages(guide) -> pages [{ id, title, blocks[{ label, text, type }] }], for the sheet and its PDF.
     It is private: suite names, notes, follow-up subjects and replies are her own words. It is made on her device and
     only ever saved there (the PDF she downloads); the emailed blueprint never includes it.
     A corrected answer never replaces the earlier one here: both stay, each with its date. */
  const DLOG_EVIDENCE = { quote: 'Quote', paid: 'Paid', allowance: 'Your estimate' };
  /* One line of her log. A question she marked "Need to confirm" is a question she asked, not a reply she got: it reads
     "Asked, waiting to hear back" (audit, Build 170; what is saved does not change). */
  function logText(e) {
    if (e.kind === 'terms') return 'Terms: ' + e.answer;
    const waiting = / Need to confirm$/.test(e.answer || '');
    return waiting ? 'Asked, waiting to hear back: ' + e.answer.replace(/ Need to confirm$/, '') : 'Reply: ' + e.answer;
  }
  function decisionLogPages(g) {
    const usd = a => a === null || a === undefined ? '' : '$' + (Number.isInteger(a) ? a.toLocaleString('en-US') : Number(a).toFixed(2));
    const day = d => d || '';
    const spaces = ((g.spaces && g.spaces.items) || []).map((s, i) => ({ label: (s.name || 'Space ' + (i + 1)) + (s.picked ? ' · Chosen for opening' : s.passedOn ? ' · Passed ' + s.passedOn : ' · Comparing'), text: [
      typeof s.deposit === 'number' ? usd(s.deposit) + ' one-time deposit' : '',
      s.rent === null ? 'Rent still to confirm' : usd(s.rent) + ' per month',
      s.laundry === 'included' ? 'Laundry included in rent' : s.laundry === 'monthly' ? 'Laundry ' + (s.laundryRate === null ? 'monthly fee still to confirm' : usd(s.laundryRate) + ' per month')
        : s.laundry === 'load' ? 'Laundry ' + (s.laundryRate === null ? 'per load, rate still to confirm' : usd(s.laundryRate) + ' per load') + (s.loadsPerMonth === null ? ', loads a month still to estimate' : ', about ' + s.loadsPerMonth + ' loads a month') : s.laundry === 'offsite' ? 'No laundry on site' : 'Laundry still to confirm',
      s.sinkAt ? 'Sink: ' + labelOf(SINK_AT, s.sinkAt).toLowerCase() : '', s.sinkAccess === 'confirmed' ? 'Sink access confirmed' : '',
      s.sinkCost === 'landlord' ? 'Landlord covers the sink' : s.sinkCost === 'founder' ? 'You cover the sink' : s.sinkCost === 'existing' ? 'Sink already installed' : '',
      (s.provides || []).length ? 'Provides ' + ((g.shop && g.shop.needs) || []).concat(extraItems()).filter(n => s.provides.indexOf(n.id) >= 0).map(n => n.title.toLowerCase()).join(', ') : '',
      s.address, s.contact ? 'Contact: ' + s.contact : '',
      s.termsOn ? 'Terms saved ' + day(s.termsOn) : '', s.note].filter(Boolean).join(' · ') }));
    // Bills: what someone quoted or she paid, and every number a suite supplies (an unknown one says so).
    const bills = Object.keys(g.money.expenses || {}).map(id => g.money.expenses[id]).filter(l => l.evidence === 'quote' || l.evidence === 'paid' || l.fromSpace || l.conflict).map(l => ({ label: l.label, text: [
      l.amount === null ? 'Amount still to confirm' : usd(l.amount) + (l.cadence === 'once' ? '' : ' a month') + (l.evidence === 'allowance' ? ' est.' : ''), DLOG_EVIDENCE[l.evidence] || '',
      l.fromSpace ? 'from ' + l.fromSpace.label + (l.fromSpace.termsOn ? ', terms saved ' + l.fromSpace.termsOn : '') : '',
      l.conflict ? l.conflict.space.label + ' says ' + (l.conflict.spaceAmount === null ? 'an amount still to confirm' : usd(l.conflict.spaceAmount)) + '. Yours is kept' : ''].filter(Boolean).join(' · ') }));
    const records = (g.comply || []).filter(r => r.savedNote || r.status === 'na').map(r => ({ label: r.title, text: [r.status === 'na' ? 'Doesn’t apply to my setup' : r.status === 'onfile' ? 'On file' : 'To confirm', r.savedNote, r.renews ? 'Renews ' + r.renews : ''].filter(Boolean).join(' · ') }));
    const waiting = g.roadmap.callbacks.map(cb => ({ label: (cb.subject || cb.title) + (cb.targetLabel ? ' · ' + cb.targetLabel : ''), text: (cb.overdue ? 'Overdue since ' : 'Follow up ') + day(cb.date) + ' · ' + cb.title }));
    // Dated: every decision she made, every change of mind, every reply and every set of terms, newest first.
    const decisions = Object.create(null); g.areas.forEach(a => a.decisions.forEach(d => { decisions[d.id] = d; }));
    const optionLabel = (d, id) => { const o = (d.options || []).find(x => x.id === id); return o ? o.label : id || ''; };
    const dated = [];
    (g.log || []).filter(e => e.kind === 'decision' && decisions[e.id]).forEach((e, at) => dated.push({ on: e.on, at: at, label: e.on + ' · ' + decisions[e.id].title,
      text: e.from ? 'Changed from ' + optionLabel(decisions[e.id], e.from) + ' to ' + optionLabel(decisions[e.id], e.to) : 'Chose ' + optionLabel(decisions[e.id], e.to) }));
    Object.keys(decisions).forEach(id => { const d = decisions[id]; if (d.chosen && !(g.log || []).some(e => e.kind === 'decision' && e.id === id))
      dated.push({ on: d.chosen.date || '', at: -1, label: (d.chosen.date ? d.chosen.date + ' · ' : '') + d.title, text: [d.chosen.label || optionLabel(d, d.chosen.option) || d.chosen.other || 'Choice recorded', d.chosen.detail].filter(Boolean).join(' · ') }); });
    g.roadmap.replyLog.forEach(e => dated.push({ on: e.on, at: 1000 + e.at, label: e.on + ' · ' + e.title + (e.targetLabel ? ' · ' + e.targetLabel : ''), text: logText(e) }));
    // Dates read the way the rest of the app writes them (December 6, 2026), not as stored (audit, Build 170).
    dated.forEach(x => { x.label = x.label.replace(/^(\d{4}-\d{2}-\d{2})(?= · )/, d => G.tools.longDate(d) || d); });
    dated.sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : b.at - a.at));
    const notes = g.areas.flatMap(a => a.steps.filter(s => s.note).map(s => ({ label: s.title, text: s.note })));
    // ChatGPT, Build 116: launch readiness on the first line.
    const readiness = g.homeJourney && typeof g.homeJourney.readiness === 'number' ? [{ label: 'Launch readiness', text: g.homeJourney.readiness + '/100 · ' + g.homeJourney.lit + ' of 7 candles lit · ' + g.asOf }] : [];
    return [['Current terms', readiness.concat(spaces, bills, records), 'Suite terms and confirmed bills will appear here.'],
      ['Still waiting to hear', waiting, 'Nothing you are waiting on.'],
      ['Decisions and replies, by date', dated.map(x => ({ label: x.label, text: x.text })), 'Your choices and the replies you log will appear here, with their dates.'],
      ['Task notes', notes, 'No notes saved yet.']].map(([title, rows, empty], index) => ({
        id: 'decision-log-' + index, title: title, blocks: (rows.length ? rows : [{ label: '', text: empty }]).map(b => Object.assign({}, b, { type: 'box' })) }));
  }

  G.extend({
    id: 'room',
    needs: ['ledger', 'roadmap'],
    gives: ['room'],
    read: read,
    functions: { logText, milestoneAnswers, answerSuiteQuestions: answerSuiteQuestions, suiteRecord: suiteRecord, saveSuiteRecord: saveSuiteRecord, chooseSuite: chooseSuite, lockedTaskContext, taskConfirmation, milestoneTaskGuide: milestoneTaskGuide, roomTaskGuide: roomTaskGuide, decisionLogPages: decisionLogPages }
  });
});
