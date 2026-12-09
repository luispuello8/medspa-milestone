/* Part: direction. Candle 00 (My Foundation) gives the engine her opening strategy and what matters most to her.
   This part turns those two answers, with what she can put into opening, into an order for her treatments and one
   short reason for Ember to say. Contract: docs/contracts/candle-00.md.

   WHAT IT GIVES
     guide.direction {
       strategy        'lean' | 'strategic' | 'elevated' | 'undecided' | ''     ('' when she has not answered)
       priority        'startup' | 'monthly' | 'balanced' | 'tech' | 'premium' | 'undecided' | ''
       capital         what she can put into opening (Money's number), or null when she has not said
       left            what is left of it after the costs already in her plan (money.left), or null
       knownOnly       true while other costs in her plan are still unknown: "fits" then means "fits what is known"
       lead            { reason, text }  Ember's opening direction, for the Foundation reveal and Today
       treatments[]    every treatment, in the order to show them:
         { id, name, service, kind, need, from, monthly, fit, over, rank, reason, text, say }
           kind      'hands-on' (no machine or stock), 'device' (a machine), 'stock' (injectable stock)
           from      the lowest price on our list for that machine, read on its own page; null when there is none
           monthly   true when some machine for it on our list comes with payments that continue
           fit       'hands-on' | 'in-plan' (she already chose, ordered or owns it) | 'fits' | 'stretches'
                     | 'confirm' (no price on our list yet) | 'no-budget' (she has not said what she can invest)
           over      by how much `from` goes past `left`, when fit is 'stretches'
           reason    a key of connect.direction.lines, or '' when there is nothing worth saying
           text      the line with its amounts filled in, or ''
           say       true on the first treatment with each reason, so Ember says each thing once
       order[]         the same ids, in order
       services[]      service ids, in the order their first treatment appears
     }

   WHAT IT NEVER DOES
     It hides nothing and blocks nothing: every treatment is in the list, whatever it costs. It saves nothing and
     changes nothing in her plan. It never recommends a product. With no strategy and no priority, the order is the
     knowledge's own and only facts are said (a machine that goes past what she has left).
     When her answers or her money change, the guide is built again and the order follows by itself.

   To change the words: connect.direction.lines and .lead in guide.json ({from}, {left}, {capital} are filled in).
   To change the order: connect.direction.order, one list of kinds per strategy. */
(function (root, install) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const STRATEGIES = ['lean', 'strategic', 'elevated', 'undecided'];
  const PRIORITIES = ['startup', 'monthly', 'balanced', 'tech', 'premium', 'undecided'];
  const KINDS = ['hands-on', 'device', 'stock'];
  const FILLS = /\{(from|left|capital)\}/g;

  const conf = (k, t) => t.obj(t.obj(t.obj(k).connect).direction);
  const money = n => '$' + Math.round(n).toLocaleString('en-US');

  function validate(k, check, t) {
    const c = conf(k, t);
    if (!Object.keys(c).length) { check.errors.push('direction: connect.direction is required'); return; }
    STRATEGIES.slice(0, 3).forEach(s => {
      const list = t.arr(t.obj(c.order)[s]);
      if (list.length !== KINDS.length || KINDS.some(x => list.indexOf(x) < 0)) check.errors.push('direction: order.' + s + ' lists each kind once: ' + KINDS.join(', '));
    });
    const words = Object.assign({}, t.obj(c.lines), t.obj(c.lead));
    ['over', 'lean-hands-on', 'lean-device'].forEach(r => { if (typeof t.obj(c.lines)[r] !== 'string') check.errors.push('direction: lines.' + r + ' is required'); });
    STRATEGIES.concat(['capital', 'noCapital']).forEach(r => { if (typeof t.obj(c.lead)[r] !== 'string') check.errors.push('direction: lead.' + r + ' is required'); });
    Object.keys(words).forEach(key => {
      const s = words[key];
      check.text(s, 'direction ' + key, 220);
      if (/—/.test(s)) check.errors.push('direction: no em dashes in ' + key);
      if (/\b(must|required)\b/i.test(s)) check.errors.push('direction: guidance never says must or required (' + key + ')');
      (String(s).match(/\{[a-z]+\}/gi) || []).forEach(m => { if (!/^\{(from|left|capital)\}$/.test(m)) check.errors.push('direction: unknown fill ' + m + ' in ' + key); });
    });
  }

  function fill(text, facts) {
    let ok = true;
    const out = String(text || '').replace(FILLS, (m, key) => { const v = facts[key]; if (typeof v !== 'number') { ok = false; return ''; } return money(v); });
    return ok ? out : '';
  }

  /* One machine's facts from her shopping list: the lowest price on our list read on its own page, whether some
     model comes with payments that continue, and whether she already chose, ordered or owns one. */
  function machine(n, t) {
    if (!n) return { from: null, monthly: false, inPlan: false };
    const products = t.arr(n.products);
    const prices = products.filter(q => q && q.record && q.record.onPage === true && q.record.partial !== true && q.price && q.price.kind !== 'quote' && q.price.kind !== 'lease' && !q.price.stale && typeof q.price.upfront === 'number' && q.price.upfront > 0).map(q => q.price.upfront);
    return {
      from: prices.length ? Math.min.apply(null, prices) : null,
      monthly: products.some(q => q && q.price && (q.price.kind === 'lease' || (typeof q.price.monthly === 'number' && q.price.monthly > 0))),
      inPlan: n.state === 'owned' || !!n.committed || products.some(q => q && q.chosen)
    };
  }

  function read(c, guide, t) {
    const k = c.k, cf = conf(k, t), answers = t.obj(c.answers), m = t.obj(guide.money);
    const strategy = STRATEGIES.indexOf(answers.strategy) >= 0 ? answers.strategy : '';
    const priority = PRIORITIES.indexOf(answers.priority) >= 0 ? answers.priority : '';
    const capital = typeof m.capital === 'number' ? m.capital : null;
    const left = capital === null ? null : typeof m.left === 'number' ? m.left : null;
    const needs = t.arr(t.obj(guide.shop).needs), lines = t.obj(cf.lines), lead = t.obj(cf.lead);
    const order = t.arr(t.obj(cf.order)[strategy]);

    const items = t.arr(k.treatments).map((tr, at) => {
      const kind = !tr.need ? 'hands-on' : /-stock$/.test(tr.need) ? 'stock' : 'device';
      const mc = kind === 'hands-on' ? { from: null, monthly: false, inPlan: false } : machine(needs.find(n => n.id === tr.need), t);
      let fit = 'hands-on', over = 0;
      if (kind !== 'hands-on') {
        if (mc.inPlan) fit = 'in-plan';
        else if (mc.from === null) fit = 'confirm';
        else if (left === null) fit = 'no-budget';
        else if (mc.from <= left) fit = 'fits';
        else { fit = 'stretches'; over = Math.round((mc.from - left) * 100) / 100; }
      }
      return { id: tr.id, name: tr.name, service: tr.service, kind: kind, need: tr.need || '', from: mc.from, monthly: mc.monthly, fit: fit, over: over, at: at };
    });

    /* The order. With a strategy: its kinds in its order, then what fits before what needs a price before what goes
       past what she has left. What matters most breaks ties. Without either, the knowledge's own order. */
    const fitRank = { 'hands-on': 0, 'in-plan': 0, fits: 0, 'no-budget': 1, confirm: 1, stretches: 2 };
    const steered = !!order.length || (priority && priority !== 'undecided');
    const tie = x => {
      if (priority === 'startup') return x.kind === 'hands-on' ? 0 : x.from === null ? 2e9 : x.from;
      if (priority === 'monthly') return x.monthly ? 1 : 0;
      if (priority === 'tech') return x.kind === 'device' ? 0 : 1;
      return 0;
    };
    const sorted = items.slice();
    if (steered) sorted.sort((a, b) => {
      const ka = order.length ? order.indexOf(a.kind) : 0, kb = order.length ? order.indexOf(b.kind) : 0;
      return (ka - kb) || (fitRank[a.fit] - fitRank[b.fit]) || (tie(a) - tie(b)) || (a.at - b.at);
    });

    /* One reason each, the first that applies. A fact about money comes before a word about her strategy. */
    const said = Object.create(null);
    sorted.forEach((x, i) => {
      const facts = { from: x.from, left: left, capital: capital };
      const pick = [];
      if (x.fit === 'stretches') pick.push('over');
      // The lean lines speak about hands-on care and machines only. Product stock (injectables) has no lean line: its
      // opening cost is not on our list, so calling it "a larger opening investment" would be a guess.
      if (strategy === 'lean') pick.push(x.kind === 'hands-on' ? 'lean-hands-on' : x.kind === 'device' && x.fit !== 'in-plan' ? 'lean-device' : '');
      if (strategy === 'strategic' && x.kind === 'device' && x.fit !== 'in-plan') pick.push('strategic-device');
      if (strategy === 'elevated' && x.kind === 'device' && x.fit !== 'in-plan') pick.push('elevated-device');
      if (priority === 'startup' && x.kind === 'hands-on') pick.push('startup');
      if (priority === 'monthly' && x.monthly && x.fit !== 'in-plan') pick.push('monthly');
      if (priority === 'tech' && x.kind === 'device') pick.push('tech');
      let reason = '', text = '';
      for (const r of pick) { if (!r || typeof lines[r] !== 'string') continue; const s = fill(lines[r], facts); if (s) { reason = r; text = s; break; } }
      x.reason = reason; x.text = text; x.rank = i + 1;
      x.say = !!reason && !said[reason]; if (reason) said[reason] = true;
      delete x.at;
    });

    const leadReason = strategy || 'undecided';
    const leadText = [String(lead[leadReason] || ''), capital !== null ? fill(lead.capital, { capital: capital }) : String(lead.noCapital || '')].filter(Boolean).join(' ');
    const services = [];
    sorted.forEach(x => { if (services.indexOf(x.service) < 0) services.push(x.service); });
    guide.direction = { strategy: strategy, priority: priority, capital: capital, left: left, knownOnly: m.complete === false,
      lead: { reason: leadReason, text: leadText }, treatments: sorted, order: sorted.map(x => x.id), services: services };
  }

  G.extend({ id: 'direction', needs: ['foundation'], gives: ['direction'], validate: validate, read: read });
});
