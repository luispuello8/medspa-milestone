/* My Opening Binder (Build 235; nine chapters since Build 241, after the founder's finalized direction of December 12, 2026).

   Nine chapters put together from what her plan already says. She types nothing here, nothing is saved, and no number
   is worked out in this file: every money line is a line the engine wrote for guide.blueprint, word for word, so the
   Binder, Money and the Launch Blueprint cannot disagree.

     MMBinder.model(guide, extras)   -> { title, practice, tagline, asOfLabel, rev, disclaimer, parts[] }
     MMBinder.pdf(guide, model)      -> the same nine chapters as a US Letter PDF (launch-pdf.js draws it)

   Build 242: this PDF is the one document she exports. The separate Opening Plan PDF (blueprint-pdf.js) is retired
   from the app, and what only it held is here now: which costs still need an amount (`waiting`), her daily safety
   checks by name (`checks`), and, new, her open steps as a list to tick (`steps`). The PDF opens with a cover and a
   contents page. The private Decision Log is a different document and nothing of it is read here.

   A chapter is { id, no, title, about, lines[{label, value}], open[], more?, waiting?, checks?, steps?, scripts?,
   note?, state, ok } (a record's line also says `id` and `done`):
     business   her practice, license, state, space, opening day, and the services she opens with   (blueprint: studio, vision)
     menu       her finished menu, each offer with its length and price                              (blueprint: menu)
     money      cost to open, paid, still to fund, monthly costs, break-even; the names of the
                costs that still need an amount (names only, never an amount)                        (blueprint: money; guide.money.verified labels)
     space      where each thing that lasts is (in suite, at home, ordered, still needed), no prices (inventory summary, every group but products)
     safety     the records her services bring, and her daily checks with the guide's own note
                and source                                                                           (guide.safety)
     records    her license, insurance and business records, on file or not, with renewal dates     (guide.safety.credentials.general)
     products   where each product is, her everyday supplies count, and each vendor with her own
                answer to "Account open?"                                                            (inventory summary, guide.supplyList, extras.suppliers)
     kit        the messages her plan already wrote for the calls she will make                     (guide.areas steps)
     roadmap    steps done in each part of her road, what waits on others, what is still open,
                and her open steps by part in the engine's own order                                 (blueprint: roadmap; guide.tiles)

   `extras` is what only the screen knows: { suppliers: [{ name, state: 'yes' | 'pending' | 'no' | '' }], inventory (the
   engine's own G.selectInventorySummary, read here when it is not passed), date (a formatter for a renewal date),
   safetyState (the words Safety leads with, such as "3 checks left") }.

   `state` is the few words beside a chapter's name, and `ok` says they are good news. Each chapter speaks its own
   measure, one the app already shows somewhere else: "Ready" for her business, menu and numbers (something in it and
   nothing open), "2 still needed" for her space (Today's Inventory card), "1 of 5 on file" for her records, "0 of 2
   accounts open" for her vendors, "2 of 37 steps done" for her road. Service Safety is never called ready: a finished
   checklist is not an approval. There is no total across chapters and no percentage.

   Only what applies to her plan is here: a device message shows when a device step is on her road, a sharps record
   when her services bring one.

   To extend: a new line is one push in its chapter below. Words for a new kind of message belong in guide.json (a
   step's `assist.message`), where they are reviewed; this file never writes advice of its own. */
(function (root) {
  'use strict';
  const arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? v : {};
  const PARTS = [
    ['business', 'My Business', 'Vision, niche and business details'],
    ['menu', 'My Service Menu', 'Treatments, prices, visit times and add-ons'],
    ['money', 'My Financial Plan', 'Opening costs, monthly costs and break-even'],
    ['space', 'My Space', 'Your room and equipment'],
    ['safety', 'Service Safety', 'Safety habits and records for your services'],
    ['records', 'Licenses & Insurance', 'License, insurance and business records'],
    ['products', 'Products & Suppliers', 'Products, supplies and vendor accounts'],
    ['kit', 'Field Kit', 'Pages and messages ready to use'],
    ['roadmap', 'My Opening Roadmap', 'Steps done and what is still open']
  ];
  const PLACES = [['in_suite', 'In suite'], ['at_home', 'At home'], ['ordered', 'Ordered'], ['still_need', 'Still needed']];
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const ASKS = 'Make sure the reply covers'; // the step page's own heading over the same list (companion.js)
  const TAGLINE = 'Every decision. Every number. Every step.';
  const WAITING_NOTE = 'An estimate is a start. Add your real amount in Money when you know it.'; // the founder's words for the cover (December 12, 2026)
  const where = i => i.status === 'arriving_today' ? 'ordered' : i.status;

  function model(guide, extras) {
    const g = obj(guide), b = obj(g.blueprint), x = obj(extras), by = Object.create(null);
    arr(b.sections).forEach(s => { by[s.id] = s; });
    const lines = id => arr(obj(by[id]).lines).map(l => ({ label: l.label, value: String(l.value) }));
    const open = id => arr(obj(by[id]).open).slice();
    const part = (at, fill) => { const p = { id: PARTS[at][0], no: ('0' + (at + 1)).slice(-2), title: PARTS[at][1], about: PARTS[at][2], lines: [], open: [], state: '', ok: false }; fill(p); return p; };
    // "Ready" is for a chapter of her own answers: something in it and nothing left open.
    const answered = p => { if (p.lines.length && !p.open.length) { p.state = 'Ready ✓'; p.ok = true; } else if (p.open.length) p.state = p.open.length + ' to add'; };
    const inventory = x.inventory || (root.MMGuide && typeof root.MMGuide.selectInventorySummary === 'function' ? root.MMGuide.selectInventorySummary(g) : null);
    const items = arr(obj(inventory).items), lasting = items.filter(i => i.group !== 'products'), products = items.filter(i => i.group === 'products');
    const places = (p, list) => PLACES.forEach(([status, label]) => {
      const here = list.filter(i => where(i) === status && !(status === 'still_need' && i.optional));
      if (here.length) p.lines.push({ label: label + ' (' + here.length + ')', value: here.map(i => i.name).join(', ') });
    });
    const safety = obj(g.safety), c = obj(safety.credentials), date = typeof x.date === 'function' ? x.date : (v => v);
    /* One line a record, in the words Safety uses for the same record. Listed once each by the engine; `seen` guards a repeat. */
    const recordLines = list => {
      const seen = Object.create(null), mine = arr(list).filter(r => r && r.id && !seen[r.id] && (seen[r.id] = true));
      return mine.map(r => ({ id: r.id, done: !!r.done && !r.skipped && !r.expired, skipped: !!r.skipped, expired: !!r.expired && !r.skipped, label: r.title,
        value: r.skipped ? 'Does not apply' : r.expired ? 'On file · expired'+(r.renews ? ' '+date(r.renews) : '')+' · renewal needed' : r.done ? 'On file' + (r.renews ? ' · renews ' + date(r.renews) : '') + (r.dueSoon ? ' · renews soon' : '') : 'To confirm' }));
    };
    const toConfirm = list => list.filter(l => !l.done && !l.skipped).length;

    const business = part(0, p => {
      p.lines = lines('studio').concat(lines('vision').filter(l => ['Opening with', 'Considering', 'For later'].indexOf(l.label) >= 0));
      p.open = open('studio').concat(open('vision')); answered(p);
    });
    const menu = part(1, p => { p.lines = lines('menu'); p.open = open('menu'); answered(p); });
    /* The engine lists each opening item's cost after the totals, one line per item, in the same order as its
       "Opening essentials" list. Here the totals lead and the item costs fold away under them. */
    const money = part(2, p => {
      /* Build 255: the engine marks its item-by-item lines (`detail`): each item, then one line per brand opening
         order. They fold away as written. An engine that does not mark them is read the old way, by the item names. */
      const all = lines('money'), each = arr(obj(by.inventory).lines), marked = arr(obj(by.money).lines).findIndex(l => l && l.detail);
      const from = marked > 0 ? marked : all.length - each.length, tail = all.slice(from);
      const split = marked > 0 || (each.length > 0 && tail.length === each.length && tail.every((l, at) => l.label === each[at].label));
      p.lines = split ? all.slice(0, from) : all;
      if (split) p.more = { label: 'Cost of each item', lines: tail };
      p.open = open('money'); answered(p);
      /* The names behind the engine's "12 startup costs still need an amount". Names only: no amount is read here. */
      const book = obj(obj(g.money).verified);
      const named = (pipe, word) => {
        const names = arr(obj(book[pipe]).groups).reduce((list, grp) => list.concat(arr(obj(grp).lines)), []).filter(l => l && l.evidence === 'needed').map(l => l.label);
        return names.length ? [{ label: word + ' (' + names.length + ')', value: names.join(', ') }] : [];
      };
      const waiting = named('setup', 'To open').concat(named('monthly', 'Monthly')); // Money's own two tab names
      // Build 243: a cost can show "$479 est." above and still be named here. One line says why, in the screen and the PDF.
      if (waiting.length) p.waiting = { label: 'Costs that still need an amount', note: WAITING_NOTE, lines: waiting };
    });
    /* What lasts: her bed, her trolley, her machines. The count beside the name is the one on Today's Inventory card. */
    const space = part(3, p => {
      places(p, lasting);
      const toGet = lasting.filter(i => where(i) === 'still_need' && !i.optional).length;
      const need = lasting.filter(i => !i.hasItem && !i.optional).length, have = lasting.filter(i => i.hasItem).length;
      if (!lasting.length) p.open.push('Your room items (they come from your services)');
      else if (toGet) p.open.push(plural(toGet, 'thing', 'things') + ' still to get for your room');
      if (have + need) { p.state = need ? need + ' still needed' : 'All in hand ✓'; p.ok = !need; }
    });
    /* Never "ready": the chapter shows what she has confirmed, and the guide's own line says what it is not. */
    const care = part(4, p => {
      p.lines = recordLines(obj(c.services).items);
      const todo = toConfirm(p.lines), daily = obj(safety.binder);
      if (todo) p.open.push(plural(todo, 'service record', 'service records') + ' to confirm');
      /* Her daily checks by name, with the guide's own note and source. The screen shows them in the Safety screen;
         on paper they are boxes to tick by hand. */
      if (!daily.locked && arr(daily.rules).length) p.checks = daily.rules.map(r => ({ title: r.title, note: r.note || '', source: obj(r.source).label || '' }));
      else if (daily.locked) p.open.push('Your safety checks (they come with your first priced treatment)');
      p.note = safety.banner || ''; p.state = x.safetyState || '';
    });
    const records = part(5, p => {
      p.lines = recordLines(obj(c.general).items);
      const todo = toConfirm(p.lines), counted = p.lines.filter(l => !l.skipped).length, onFile = p.lines.filter(l => l.done).length;
      const expired=p.lines.filter(l=>l.expired).length, other=todo-expired;
      if (!p.lines.length) p.open.push('Your practice records');
      else {
        if(expired)p.open.push(plural(expired,'record','records')+' need renewal');
        if(other)p.open.push(plural(other,'record','records')+' to confirm');
      }
      if (p.lines.length) {
        p.state = expired ? expired+' renewal'+(expired===1?'':'s')+' needed'+(other?' · '+other+' to confirm':'') : todo ? onFile + ' of ' + counted + ' on file' : 'All on file ✓';
        p.ok = !todo;
      }
    });
    const stock = part(6, p => {
      places(p, products);
      const list = obj(g.supplyList);
      if (list.total > 0) p.lines.push({ label: 'Everyday supplies', value: list.have + ' of ' + list.total + ' in hand' });
      const toGet = products.filter(i => where(i) === 'still_need' && !i.optional).length;
      if (toGet) p.open.push(plural(toGet, 'product', 'products') + ' still to get');
      // The words of the Vendors sheet for the same answer (ui.vendorStatus, today-drawers.js).
      const vendors = arr(x.suppliers), words = { yes: 'Account open', pending: 'Pending', no: 'Not open yet' };
      vendors.forEach(s => p.lines.push({ label: s.name, value: words[s.state] || 'Not started' }));
      const opened = vendors.filter(s => s.state === 'yes').length, closed = vendors.length - opened;
      if (!vendors.length) p.open.push('Your vendors (they come from the products you pick in Services)');
      else if (closed) p.open.push(plural(closed, 'vendor account', 'vendor accounts') + ' still to open');
      if (vendors.length) { p.state = closed ? opened + ' of ' + vendors.length + ' accounts open' : 'All accounts open ✓'; p.ok = !closed; }
    });
    const kit = part(7, p => {
      const seen = Object.create(null);
      p.scripts = arr(g.areas).reduce((list, a) => list.concat(arr(a.steps)), []).filter(s => s && obj(s.assist).message && !seen[s.id] && (seen[s.id] = true))
        .map(s => ({ id: s.id, title: s.title, to: s.assist.to || '', message: s.assist.message, asks: arr(s.assist.asks).slice() }));
      if (!p.scripts.length) p.open.push('Messages for your calls (they come with the steps on My Road)');
    });
    const roadmap = part(8, p => {
      p.lines = lines('roadmap'); p.open = open('roadmap');
      const n = obj(obj(g.roadmap).counts);
      if (n.total > 0) { p.state = n.done + ' of ' + n.total + ' steps done'; p.ok = n.done === n.total; }
      /* Her open steps by part of her road, in the engine's own order (guide.tiles) and by its own measure: a step
         counts while it is on her road, not done and not set aside. For the PDF; the screen links to My Road. */
      const byId = Object.create(null); arr(obj(g.roadmap).items).forEach(i => { byId[i.id] = i; });
      const steps = arr(g.tiles).map(tile => ({ label: tile.label, items: arr(tile.items).map(id => byId[id]).filter(i => i && i.required && !i.done && i.state !== 'skipped').map(i => ({ title: i.title, waiting: i.state === 'waiting' })) })).filter(grp => grp.items.length);
      if (steps.length) p.steps = steps;
    });

    return { title: 'My Opening Binder', practice: g.practiceName || '', tagline: TAGLINE, asOfLabel: b.asOfLabel || '', rev: b.rev || '', disclaimer: b.disclaimer || '',
      parts: [business, menu, money, space, care, records, stock, kit, roadmap] };
  }

  /* The one document she exports, drawn by launch-pdf.js: a cover, a contents page with page numbers, then a page a
     chapter. A record and a daily check are boxes she can tick by hand, each message is ready to read out, the item
     costs have a page of their own, and her open steps close the roadmap as a list. Page ids are letters only: the
     contents page finds each chapter's page number by its id ({{bnmoney}}). */
  function pdf(guide, m) {
    if (!root.MMPdf) throw Error('Load launch-pdf.js before exporting the binder.');
    const g = obj(guide), binder = m || model(g), studio = binder.practice || 'My practice', pages = [];
    const said = label => { const l = binder.parts[0].lines.find(x => x.label === label); return l ? l.value : ''; };
    pages.push({ type: 'cover', id: 'cover', kicker: binder.tagline, title: binder.title, subtitle: studio, candles: [],
      facts: ['Opening day', 'State'].filter(said).map(label => ({ label: label, value: said(label) })), prepared: 'Your plan as of ' + binder.asOfLabel + '.' });
    pages.push({ id: 'inside', kicker: studio, title: 'Inside your binder', intro: [g.roleWord, binder.asOfLabel].filter(Boolean).join(' · '),
      blocks: [{ type: 'contents', title: 'Nine chapters', rows: binder.parts.map(p => [p.no, p.title + ', page {{bn' + p.id + '}}']) }] });
    binder.parts.forEach(p => {
      const blocks = [];
      if (p.note) blocks.push({ text: p.note, small: true });
      p.lines.forEach(l => blocks.push(typeof l.done === 'boolean' ? { type: 'check', title: l.label, text: l.value, done: l.done } : { type: 'box', label: l.label, text: l.value }));
      if (arr(p.checks).length) {
        blocks.push({ type: 'sub', text: 'Daily safety checks, matched to your menu' });
        p.checks.forEach(c => blocks.push({ type: 'check', title: c.title, text: [c.note, c.source ? 'Source: ' + c.source + '.' : ''].filter(Boolean).join(' '), done: false }));
      }
      arr(p.scripts).forEach(s => {
        blocks.push({ type: 'message', label: s.title + (s.to ? ' · To: ' + s.to : ''), text: s.message });
        if (s.asks.length) blocks.push({ text: ASKS + ': ' + s.asks.join('; ') + '.', small: true });
      });
      p.open.forEach(note => blocks.push({ text: 'Still open: ' + note }));
      // The costs that still need an amount close the page of item costs; without that page they close the chapter.
      const waiting = p.waiting ? [{ text: p.waiting.note, small: true }].concat(p.waiting.lines.map(l => ({ type: 'box', label: p.waiting.label + ' · ' + l.label, text: l.value }))) : [];
      if (!p.more) waiting.forEach(b => blocks.push(b));
      if (!blocks.length && !arr(p.steps).length) blocks.push({ text: 'Nothing here yet.' });
      pages.push({ id: 'bn' + p.id, kicker: studio, title: p.no + ' · ' + p.title, blocks: blocks });
      if (p.more) pages.push({ id: 'bn' + p.id + 'more', kicker: studio, title: p.no + ' · ' + p.more.label, blocks: p.more.lines.map(l => ({ text: l.label + ': ' + l.value })).concat(waiting) });
      if (arr(p.steps).length) pages.push({ id: 'bn' + p.id + 'steps', kicker: studio, title: p.no + ' · Steps still open', blocks: p.steps.reduce((list, grp) => list.concat(
        [{ type: 'sub', text: grp.label + ' · ' + grp.items.length + ' open' }], grp.items.map(s => ({ type: 'check', title: s.title, text: s.waiting ? 'Waiting' : '', done: false }))), []) });
    });
    pages[pages.length - 1].blocks.push({ type: 'box', label: 'About this binder', text: 'It reflects your plan as of ' + binder.asOfLabel + '. ' + binder.disclaimer });
    return root.MMPdf.buildGuide({ title: studio + ' · My Opening Binder', owner: studio, documentLabel: 'My Opening Binder', footerNote: 'Your plan as of ' + binder.asOfLabel + '.', pages: pages });
  }

  root.MMBinder = { model: model, pdf: pdf, parts: PARTS.map(p => p[0]), asksLabel: ASKS };
  if (typeof module === 'object' && module.exports) module.exports = root.MMBinder;
})(typeof window === 'object' ? window : globalThis);
