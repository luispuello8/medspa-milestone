/* Part: blueprint. The Launch Blueprint: the business plan she never had to write, assembled from what she
   already chose in the other tabs.
   Contract: docs/contracts/connected-engine.md, sections 2, 5 and 6. It saves nothing.

   WHAT IT GIVES
     guide.blueprint          { ready, missing, title, asOf, rev, disclaimer, sections[] }
     G.blueprintText(input)   the same plan as plain text, for an email body, a text export or a test

   ONE MODEL FOR EVERY SURFACE
     The card on Today, the preview, the PDF and the email all read guide.blueprint. None of them works out a
     number of its own, so they cannot disagree. Each section is a list of lines { label, value, amount? } and a
     list `open` of what she has not given yet: an open input is named, never filled in.

     studio    her practice, license, state, space, opening date, and what she already owns
     vision    the services she opens with, what she is considering and saving for later, her suppliers
     menu      her finished menu: each offer with its length and price
     money     startup budget (planned, paid, still to fund), monthly costs, and break-even
     roadmap   her tools, her four tiles, what she is waiting on, and her date

   THE RULES IT KEEPS
     - `ready` once Services, My Menu and Money each have something in them (their candles are at least ember).
       `missing` names the workspaces that do not, so the card can say what unlocks it.
     - Estimates stay labelled as estimates. A total with unknown lines says "at least".
     - It is her launch plan, never "lender-ready": `disclaimer` says the figures are hers and unaudited.
     - `asOf` and `rev` say which moment this is. A file she already downloaded is that moment; a new `rev` means her
       plan has changed since.
     - Only what she chose and what the app worked out. Her private notes, order references and receipts stay out.

   To extend: section titles and the disclaimer are guide.json `connect.blueprint`. A new line is one push below. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const SECTIONS = ['studio', 'vision', 'menu', 'money', 'roadmap'];
  const KIND_LABELS = { treatment: 'Treatments', enhancement: 'Enhancements', bundle: 'Bundles', package: 'Packages' };

  /* $1,250 or $1,250.50. */
  function dollars(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '';
    const cents = Math.round(Math.abs(n) * 100), whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ','), part = cents % 100;
    return (n < 0 ? '-' : '') + '$' + whole + (part ? '.' + ('0' + part).slice(-2) : '');
  }
  function fingerprint(value) {
    const text = JSON.stringify(value);
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return ('0000000' + h.toString(16)).slice(-8);
  }

  function validate(k, check, t) {
    const cfg = t.obj(t.obj(k.connect).blueprint), list = t.arr(cfg.sections);
    check.text(cfg.title, 'blueprint title', 40); check.text(cfg.disclaimer, 'blueprint disclaimer', 200);
    if (list.length !== SECTIONS.length || list.some((s, at) => !s || s.id !== SECTIONS[at])) check.errors.push('blueprint: connect.blueprint.sections must list ' + SECTIONS.join(', ') + ' in that order');
    list.forEach(s => { if (s) check.text(s.title, 'blueprint section ' + s.id, 60); });
    if (/—/.test(JSON.stringify(cfg))) check.errors.push('blueprint: no em dashes in customer copy');
    if (/lender|investor-ready|guarantee/i.test(JSON.stringify(cfg))) check.errors.push('blueprint: it is her plan, never a promise to a lender');
  }

  function read(c, guide, t) {
    const cfg = t.obj(t.obj(c.k.connect).blueprint), titles = Object.create(null);
    t.arr(cfg.sections).forEach(s => { titles[s.id] = s.title; });
    const vision = t.obj(guide.vision), money = t.obj(guide.money), ledger = money.verified || money, setup = t.obj(ledger.setup), monthly = t.obj(ledger.monthly), visit = t.obj(ledger.visit);
    const decisionOf = id => { let found = null; t.arr(guide.areas).forEach(a => a.decisions.forEach(d => { if (d.id === id) found = d; })); return found; };
    const chosen = id => { const d = decisionOf(id); return d && d.chosen ? d.chosen.label : ''; };
    const section = id => ({ id: id, title: titles[id] || id, lines: [], open: [] });
    const line = (s, label, value, amount) => { const l = { label: label, value: String(value) }; if (typeof amount === 'number') l.amount = amount; s.lines.push(l); };
    const need = (s, label) => s.open.push(label);
    const atLeast = (total, unknown) => (unknown > 0 ? 'At least ' : '') + dollars(total);

    /* 1. Studio concept and what she owns. */
    const studio = section('studio'), f = t.obj(guide.feasibility), owned = t.arr(t.obj(guide.foundation).owned);
    if (guide.practiceName) line(studio, 'Practice', guide.practiceName); else need(studio, 'Your practice name');
    if (guide.roleWord) line(studio, 'License', guide.roleWord);
    if (c.answers.region && c.answers.region !== 'undecided') line(studio, 'State', c.answers.region); else need(studio, 'Your state');
    if (chosen('dec:space-type')) line(studio, 'Space', chosen('dec:space-type')); else if (c.answers.location !== 'secured') need(studio, 'The kind of space you will open in');
    if (f.mode === 'dated') line(studio, 'Opening day', t.longDate(f.openingDate)); else line(studio, 'Opening day', 'Planning, no date set yet');
    if (owned.length) line(studio, 'Already owned', owned.map(o => o.title).join(', '));

    /* 2. Clinical vision and suppliers. */
    const visionS = section('vision'), services = t.arr(vision.services).filter(s => s.inVision);
    const named = intent => services.filter(s => s.intent === intent).map(s => { const picked = t.arr(s.treatments).filter(x => x.selected && x.intent === intent).map(x => x.name); return s.name + (picked.length ? ' (' + picked.join(', ') + ')' : ''); });
    if (named('open').length) line(visionS, 'Opening with', named('open').join('; ')); else need(visionS, 'The services you will open with');
    if (named('considering').length) line(visionS, 'Considering', named('considering').join('; '));
    if (named('later').length) line(visionS, 'For later', named('later').join('; '));
    if (chosen('dec:skincare')) line(visionS, 'Skincare line', chosen('dec:skincare'));
    const makers = t.arr(t.obj(guide.shop).needs).filter(n => (n.group === 'devices' || n.group === 'skincare' || n.group === 'supplies') && n.product && n.product.record && ['open', 'waits', 'deferred', 'dropped'].indexOf(n.state) < 0).map(n => n.title + ': ' + n.product.record.vendor.split(' / ')[0]);
    if (makers.length) line(visionS, 'Equipment and suppliers', makers.filter((m, at) => makers.indexOf(m) === at).join('; '));

    /* 3. Menu and package pricing: her finished menu only. */
    const menuS = section('menu'), offers = t.arr(vision.offerings), locked = !!t.obj(vision.myMenu).locked;
    if (!locked) need(menuS, offers.length ? 'Finish My Menu to add your prices' : 'Your menu');
    else Object.keys(KIND_LABELS).forEach(kind => offers.filter(o => o.kind === kind && o.status === 'ready').forEach(o => {
      const sale = o.seriesAmount !== undefined && o.seriesAmount !== null ? o.seriesAmount : o.amount;
      const about = [KIND_LABELS[kind].replace(/s$/, '')].concat(o.seriesVisits ? [o.seriesVisits + ' visits'] : [], o.minutes ? [o.minutes + ' min' + (o.seriesVisits ? ' a visit' : '')] : []);
      if (sale === null) need(menuS, 'A price for ' + o.label); else line(menuS, o.label, about.join(', ') + ': ' + dollars(sale), sale);
    }));
    if (locked && offers.some(o => o.status !== 'ready')) need(menuS, 'Offers still in draft');

    /* 4. Startup budget and break-even. Estimates stay estimates; unknown lines make a total "at least". */
    const moneyS = section('money');
    const linesOf = pipe => t.arr(pipe.groups).reduce((all, g) => all.concat(g.lines), []);
    const priced = pipe => linesOf(pipe).some(l => l.amount !== null && l.state !== 'credited');
    // A few open amounts are named; many are counted, so the plan stays a page and not a list of blanks.
    const amountsNeeded = (pipe, what) => { const open = linesOf(pipe).filter(l => l.evidence === 'needed'); if (open.length > 3) need(moneyS, open.length + ' ' + what + ' still need an amount'); else open.forEach(l => need(moneyS, 'Pending quote: ' + l.label)); };
    const openingBoard=guide.openingInventory && money.board.setup;
    if (priced(setup) || openingBoard) {
      if(openingBoard)line(moneyS,'Cost to open',atLeast(openingBoard.total,openingBoard.missing)+(openingBoard.estimated?' est.':''),openingBoard.total);
      else line(moneyS, 'Startup budget', atLeast(setup.total, setup.unknown), setup.total);

      line(moneyS, 'Paid so far', dollars(setup.paid), setup.paid);
      line(moneyS, 'Still to fund', atLeast(openingBoard?Math.max(0,openingBoard.total-setup.paid):setup.remaining,openingBoard?openingBoard.missing:setup.unknown), openingBoard?Math.max(0,openingBoard.total-setup.paid):setup.remaining);
    }
    amountsNeeded(setup, 'startup costs');
    if (money.setup.allowances > 0) line(moneyS, 'Your estimates outside verified costs', dollars(money.setup.allowances), money.setup.allowances);
    if (typeof money.capital === 'number') line(moneyS, 'What you can invest', dollars(money.capital), money.capital); else need(moneyS, 'What you can invest');
    /* Build 255 (E-84a): the monthly figure and break-even are Money's own. Money's Monthly tab counts her amounts and
       sourced estimates (the board); this page used to count confirmed bills only, so the two disagreed ($1,050 here,
       $1,076.95 in Money; 8 visits here, 9 there). One basis now: the board's total, "est." when an estimate is in it. */
    const monthBoard = t.obj(t.obj(money.board).monthly), boardPriced = t.arr(monthBoard.groups).some(g => g.lines.some(l => l.amount !== null && l.status !== 'owned'));
    const fixedShown = boardPriced ? monthBoard.total : null;
    // The visit part's own rule (monthly costs / what a visit leaves, rounded up), on the figure Money shows.
    const visitsFor = (leaves, known, per) => fixedShown === null || !(leaves > 0) ? known : Math.ceil(fixedShown / leaves / (per || 1) - 1e-9);
    if (boardPriced) line(moneyS, 'Monthly costs', atLeast(monthBoard.total, monthBoard.missing) + (monthBoard.estimated ? ' est.' : '') + ' a month', monthBoard.total);
    else if (priced(monthly)) line(moneyS, 'Monthly costs', atLeast(monthly.total, monthly.unknown) + ' a month', monthly.total);
    amountsNeeded(monthly, 'monthly costs');
    if (visit.state === 'ready' && visit.mix && visit.mix.breakEvenPerMonth !== null) {
      line(moneyS, 'Modeled visit', dollars(visit.mix.perVisit) + ' a visit, from the visits you expect', visit.mix.perVisit);
      line(moneyS, 'Break-even', visitsFor(visit.mix.exactLeaves, visit.mix.breakEvenPerMonth) + ' visits a month (' + visitsFor(visit.mix.exactLeaves, visit.mix.breakEvenPerWeek, 52 / 12) + ' a week)');
    } else if (visit.state === 'ready' && visit.range) {
      const lo = visitsFor(visit.range.high.leaves, visit.range.high.visitsPerMonth), hi = visitsFor(visit.range.low.leaves, visit.range.low.visitsPerMonth);
      line(moneyS, 'Break-even', (lo === hi ? lo : lo + ' to ' + hi) + ' visits a month, depending on which treatments you sell');
    } else need(moneyS, visit.state === 'ready' ? 'What your treatments use per visit, and your monthly costs' : visit.message || 'A finished menu, to work out break-even');
    t.arr(visit.sharpen).filter(x => x.kind === 'mix').forEach(() => need(moneyS, 'The visits you expect in a month'));

    /* 5. Tech and launch roadmap. */
    const road = section('roadmap');
    t.arr(guide.stack).forEach(job => { if (job.by.length) line(road, job.label, job.by.map(b => b.name).join(', ')); else if (job.status === 'today') line(road, job.label, 'Already in place'); else need(road, job.label); });
    t.arr(guide.tiles).forEach(tile => { if (tile.total) line(road, tile.label, tile.done + ' of ' + tile.total + ' steps done'); });
    if (t.arr(f.waiting).length) line(road, 'Waits outside your control', f.waiting.map(w => w.title + ' (' + w.party + ')').join('; '));
    if (f.message) line(road, 'Your date', f.message);

    const sections = [studio, visionS, menuS, moneyS, road];
    const inventory=G.selectInventorySummary(guide);
    if(inventory){
      const list={id:'inventory',title:'Opening essentials',lines:[],open:[]};
      /* Build 255 (E-84b): a bottle inside a brand's opening order has no price of its own, so it says which order
         it is in, and each brand order has its own line with the amount Money counts. `detail` marks the
         item-by-item lines for a reader that folds them (the Binder). */
      const brandOrders=t.arr(guide.openingOrders).filter(o=>!o.coveredBy),inOrder=Object.create(null);
      brandOrders.forEach(o=>t.arr(o.products).forEach(x=>{if(!x.separate&&!x.owned)inOrder[x.id]=o;}));
      const boardRows=openingBoard?t.arr(openingBoard.groups).reduce((all,g)=>all.concat(g.lines),[]):[];
      const detail=(label,value,amount)=>{line(moneyS,label,value,amount);moneyS.lines[moneyS.lines.length-1].detail=true;};
      for(const i of inventory.items){
        const possession=i.provided?'Provided by suite':i.hasItem?'Owned':'';
        const quantity=i.hasItem?(i.onHand===null?'Quantity to confirm':'Qty '+i.onHand):'';
        line(list,i.name,[possession,quantity,i.place,i.expiryYm?'Expires '+i.expiryYm:''].filter(Boolean).join(' · '));
        const cost=i.provided?'Provided · $0':i.owned?'Owned · $0':i.amount===null?(inOrder[i.id]?'In the '+inOrder[i.id].label:'Amount needed'):dollars(i.amount)+(i.evidence==='estimate'?' est.':'');
        detail(i.name,cost,i.amount);
      }
      brandOrders.forEach(o=>{
        const r=boardRows.find(l=>l.sourceEntityId===o.id);
        if(!r)return;
        detail(o.label,r.amount===null?'Amount needed':dollars(r.amount)+(r.evidence==='allowance'?' budget':r.status==='estimate'?' est.':''),r.amount);
      });
      sections.push(list);
    }
    const lit = Object.create(null); t.arr(guide.candles).forEach(x => { lit[x.id] = x.state !== 'unlit'; });
    const missing = ['services', 'menu', 'money'].filter(id => !lit[id]);
    guide.blueprint = { ready: missing.length === 0, missing: missing, title: cfg.title || '', asOf: c.asOf, asOfLabel: t.longDate(c.asOf), rev: fingerprint(sections), disclaimer: cfg.disclaimer || '', sections: sections,
      openCount: sections.reduce((n, s) => n + s.open.length, 0) };
  }

  /* The plan as plain text: G.blueprintText(input). The same lines, in the same order, with what is still open. */
  function blueprintText(guide, options, t) {
    const b = t.obj(guide.blueprint), out = [];
    out.push(b.title + (guide.practiceName ? ': ' + guide.practiceName : ''), 'As of ' + b.asOfLabel, '');
    t.arr(b.sections).forEach((s, at) => {
      out.push((at + 1) + '. ' + s.title);
      s.lines.forEach(l => out.push('   ' + l.label + ': ' + l.value));
      s.open.forEach(o => out.push('   Still open: ' + o));
      out.push('');
    });
    out.push(b.disclaimer);
    return out.join('\n');
  }

  G.extend({ id: 'blueprint', needs: ['visit', 'roadmap', 'foundation', 'candles'], gives: ['blueprint'], validate: validate, read: read, questions: { blueprintText: blueprintText } });
});
