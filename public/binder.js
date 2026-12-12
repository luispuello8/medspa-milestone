/* My Opening Binder (Build 235; nine chapters since Build 241, after the founder's finalized direction of December 12, 2026).

   Nine chapters put together from what her plan already says. She types nothing here, nothing is saved, and no number
   is worked out in this file: every money line is a line the engine wrote for guide.blueprint, word for word, so the
   Binder, Money and the Launch Blueprint cannot disagree.

     MMBinder.model(guide, extras)   -> { title, practice, asOfLabel, rev, disclaimer, parts[] }
     MMBinder.pdf(guide, model)      -> the same nine chapters as a US Letter PDF (launch-pdf.js draws it)

   A chapter is { id, no, title, about, lines[{label, value}], open[], more?, scripts?, note?, state, ok }
   (a record's line also says `id` and `done`):
     business   her practice, license, state, space, opening day, and the services she opens with   (blueprint: studio, vision)
     menu       her finished menu, each offer with its length and price                              (blueprint: menu)
     money      cost to open, paid, still to fund, monthly costs, break-even                         (blueprint: money)
     space      where each thing that lasts is (in suite, at home, ordered, still needed), no prices (inventory summary, every group but products)
     safety     the records her services bring, and her daily checks                                (guide.safety)
     records    her license, insurance and business records, on file or not, with renewal dates     (guide.safety.credentials.general)
     products   where each product is, her everyday supplies count, and each vendor with her own
                answer to "Account open?"                                                            (inventory summary, guide.supplyList, extras.suppliers)
     kit        the messages her plan already wrote for the calls she will make                     (guide.areas steps)
     roadmap    steps done in each part of her road, what waits on others, what is still open        (blueprint: roadmap)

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
      return mine.map(r => ({ id: r.id, done: !!r.done && !r.skipped, skipped: !!r.skipped, label: r.title,
        value: r.skipped ? 'Does not apply' : r.done ? 'On file' + (r.renews ? ' · renews ' + date(r.renews) : '') + (r.expired ? ' · expired' : r.dueSoon ? ' · renews soon' : '') : 'To confirm' }));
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
      const all = lines('money'), each = arr(obj(by.inventory).lines), tail = all.slice(all.length - each.length);
      const split = each.length > 0 && tail.length === each.length && tail.every((l, at) => l.label === each[at].label);
      p.lines = split ? all.slice(0, all.length - each.length) : all;
      if (split) p.more = { label: 'Cost of each item', lines: tail };
      p.open = open('money'); answered(p);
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
      if (!daily.locked && arr(daily.rules).length) p.lines.push({ label: 'Daily safety checks', value: plural(daily.rules.length, 'check', 'checks') + ' matched to your menu' });
      else if (daily.locked) p.open.push('Your safety checks (they come with your first priced treatment)');
      p.note = safety.banner || ''; p.state = x.safetyState || '';
    });
    const records = part(5, p => {
      p.lines = recordLines(obj(c.general).items);
      const todo = toConfirm(p.lines), counted = p.lines.filter(l => !l.skipped).length, onFile = p.lines.filter(l => l.done).length;
      if (!p.lines.length) p.open.push('Your practice records');
      else if (todo) p.open.push(plural(todo, 'record', 'records') + ' to confirm');
      if (p.lines.length) { p.state = todo ? onFile + ' of ' + counted + ' on file' : 'All on file ✓'; p.ok = !todo; }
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
    });

    return { title: 'My Opening Binder', practice: g.practiceName || '', asOfLabel: b.asOfLabel || '', rev: b.rev || '', disclaimer: b.disclaimer || '',
      parts: [business, menu, money, space, care, records, stock, kit, roadmap] };
  }

  /* The same nine chapters on paper, drawn by launch-pdf.js like the Launch Blueprint: a page a chapter, a record as a
     tick box she can check by hand, each message ready to read out, and the item costs on a page of their own. */
  function pdf(guide, m) {
    if (!root.MMPdf) throw Error('Load launch-pdf.js before exporting the binder.');
    const g = obj(guide), binder = m || model(g), studio = binder.practice || 'My practice', pages = [];
    binder.parts.forEach((p, at) => {
      const blocks = [];
      if (p.note) blocks.push({ text: p.note, small: true });
      p.lines.forEach(l => blocks.push(typeof l.done === 'boolean' ? { type: 'check', title: l.label, text: l.value, done: l.done } : { type: 'box', label: l.label, text: l.value }));
      arr(p.scripts).forEach(s => {
        blocks.push({ type: 'message', label: s.title + (s.to ? ' · To: ' + s.to : ''), text: s.message });
        if (s.asks.length) blocks.push({ text: ASKS + ': ' + s.asks.join('; ') + '.', small: true });
      });
      p.open.forEach(note => blocks.push({ text: 'Still open: ' + note }));
      if (!p.lines.length && !arr(p.scripts).length && !p.open.length) blocks.push({ text: 'Nothing here yet.' });
      pages.push({ id: 'binder' + p.no, kicker: studio, title: p.no + ' · ' + p.title, intro: at === 0 ? [g.roleWord, binder.asOfLabel].filter(Boolean).join(' · ') : undefined, blocks: blocks });
      if (p.more) pages.push({ id: 'binder' + p.no + 'b', kicker: studio, title: p.no + ' · ' + p.more.label, blocks: p.more.lines.map(l => ({ text: l.label + ': ' + l.value })) });
    });
    pages[pages.length - 1].blocks.push({ type: 'box', label: 'About this binder', text: 'It reflects your plan as of ' + binder.asOfLabel + '. ' + binder.disclaimer });
    return root.MMPdf.buildGuide({ title: studio + ' · My Opening Binder', owner: studio, documentLabel: 'My Opening Binder', footerNote: 'Your plan as of ' + binder.asOfLabel + '.', pages: pages });
  }

  root.MMBinder = { model: model, pdf: pdf, parts: PARTS.map(p => p[0]), asksLabel: ASKS };
  if (typeof module === 'object' && module.exports) module.exports = root.MMBinder;
})(typeof window === 'object' ? window : globalThis);
