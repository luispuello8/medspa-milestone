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
    // A room inside someone else's clinic or salon (PR 76): whose license covers it, and who confirms the sink.
    if (decision && decision.chosen && decision.chosen.option === 'sublease') included.push('Whose facility license covers this room and my services, and who can confirm sink access in writing?');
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

  /* My Decision Log: what is true now, what she is still waiting to hear, then what she decided and heard, by date.
     G.decisionLogPages(guide) -> pages [{ id, title, blocks[{ label, text, type }] }], for the sheet and its PDF.
     It is private: suite names, notes, follow-up subjects and replies are her own words. It is made on her device and
     only ever saved there (the PDF she downloads); the emailed blueprint never includes it.
     A corrected answer never replaces the earlier one here: both stay, each with its date. */
  const DLOG_EVIDENCE = { quote: 'Quote', paid: 'Paid', allowance: 'Your estimate' };
  function decisionLogPages(g) {
    const usd = a => a === null || a === undefined ? '' : '$' + (Number.isInteger(a) ? a.toLocaleString('en-US') : Number(a).toFixed(2));
    const day = d => d || '';
    const spaces = ((g.spaces && g.spaces.items) || []).map((s, i) => ({ label: (s.name || 'Space ' + (i + 1)) + (s.picked ? ' · Chosen for opening' : s.passedOn ? ' · Passed ' + s.passedOn : ' · Comparing'), text: [
      typeof s.deposit === 'number' ? usd(s.deposit) + ' one-time deposit' : '',
      s.rent === null ? 'Rent still to confirm' : usd(s.rent) + ' per month',
      s.laundry === 'included' ? 'Laundry included in rent' : s.laundry === 'monthly' ? 'Laundry ' + (s.laundryRate === null ? 'monthly fee still to confirm' : usd(s.laundryRate) + ' per month')
        : s.laundry === 'load' ? 'Laundry ' + (s.laundryRate === null ? 'per load, rate still to confirm' : usd(s.laundryRate) + ' per load') + (s.loadsPerMonth === null ? ', loads a month still to estimate' : ', about ' + s.loadsPerMonth + ' loads a month') : s.laundry === 'offsite' ? 'No laundry on site' : 'Laundry still to confirm',
      s.sinkCost === 'landlord' ? 'Landlord covers the sink' : s.sinkCost === 'founder' ? 'You cover the sink' : s.sinkCost === 'existing' ? 'Sink already installed' : '',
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
    g.roadmap.replyLog.forEach(e => dated.push({ on: e.on, at: 1000 + e.at, label: e.on + ' · ' + e.title + (e.targetLabel ? ' · ' + e.targetLabel : ''), text: (e.kind === 'terms' ? 'Terms: ' : 'Reply: ') + e.answer }));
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
    functions: { roomTaskGuide: roomTaskGuide, decisionLogPages: decisionLogPages }
  });
});
