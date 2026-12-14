/* Part: search. One box that finds every place a thing touches her plan (the founder, December 4: "solo founders
   think in real-world brands and worries, not app tabs"). Contract: docs/contracts/engine-parts.md.
   It reads what the parts above it gave and the library; it saves nothing.

   WHAT IT GIVES
     guide.search = { hints[], copy, actions }   the words a screen needs before she types (from connect.search)
     G.search(guide, { query, limit })            pure. { query, results[], hints[] }
       a result  { id, kind, chapter, badge, path[2], title, preview, image, scope, inPlan,
                   action: { kind, label, id, tab, pane }, quick: { kind, label, id, on } | null }
       kind      service, treatment, menu, money, step, answer, safety, place
       chapter   services (M1), menu (M2), money (M3), business, space, digital, vendors (M4 to M7, from the
                 roadmap's chapter numbers), safety
       action    what the row opens: open-service, view-cost, open-step, check-rules, open-menu, open-tab
       quick     the one-tap button beside it, when there is one: add-service (a service not in her plan) or
                 this-week (a live step; `on` when it is already on her week)

   WHAT IT INDEXES (only what applies to her: a cost or a rule that does not apply is not in her plan, so it is
   not found; the founder, December 4: "hidden if not needed")
     the six services and their treatments, her menu, every line of To open and Monthly (with the kinds she has not
     priced yet), every roadmap step, every Service Safety item, and a few places (To open, Profits, ...).
     1.8.58: what she told a task (`answer`): every answered field the facts part gives, and every answer a task
     sheet saved. The row's title is the question, its preview her answer, and it opens that task. Her own words are
     only in the plan on her device, so only her device finds them.
     A need carries the names of the brands, systems and vendors the library lists for it, so "skinpen" finds the
     microneedling device and "glossgenius" the booking step.

   MATCHING
     Words are compared without case, accents or punctuation, and with the spaces taken out too ("skin pen" is
     "skinpen"). A word matches whole, as the start of a word, or with one or two letters wrong. Aliases in
     connect.search.aliases turn what she types into the words the plan uses ("botox" into injectables). A service
     she has not chosen still shows the scope note her license brings (the library's comp:scope-* items), so an
     esthetician who types "botox" sees why it needs oversight instead of nothing.

   TO EXTEND
     A new place to search: add its entries in `entries()` with a kind, chapter, action and words. New words for an
     existing thing: connect.search.aliases. Nothing here may decide anything; it only finds. */
(function (root, install) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const STOP = new Set(['a', 'an', 'the', 'my', 'for', 'of', 'and', 'to', 'in', 'i', 'do', 'need', 'how', 'is', 'what', 'with', 'on']);
  const OWN_GROUPS = new Set(['devices', 'skincare', 'supplies']);
  const ALIAS_WEIGHT = 0.7, DIRECT_BONUS = 0.8;
  const KIND_ORDER = { service: 0, money: 1, step: 2, answer: 2, safety: 3, treatment: 4, menu: 5, place: 6 };
  const KNOW = new WeakMap();          // a built guide -> { k, answers }, so G.search needs only the guide
  const INDEX = new WeakMap();         // a built guide -> its entries, built once

  const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  const words = s => fold(s).split(' ').filter(Boolean);
  const compact = s => fold(s).replace(/ /g, '');
  const fill = (text, map) => String(text || '').replace(/\{(\w+)\}/g, (m, key) => map[key] == null ? '' : String(map[key]));
  const firstSentence = s => { const m = String(s || '').match(/^.*?\.(?=\s|$)/); return m ? m[0] : String(s || ''); };
  const dollars = n => '$' + (Math.round(n) === n ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

  function config(k, t) { return t.obj(t.obj(t.obj(k).connect).search); }

  /* Letters apart, stopping once past `max` (Damerau: a swapped pair counts once). */
  function near(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return false;
    let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur.push(v); if (v < low) low = v;
      }
      if (low > max) return false;
      prev2 = prev; prev = cur;
    }
    return prev[b.length] <= max;
  }
  /* A short word (three letters or fewer, "pos", "md") counts as the start of a word only in a title. */
  function tokenScore(q, list, starts) {
    let best = 0;
    for (const w of list) {
      if (w === q) return 1;
      if (q.length >= 2 && (starts || q.length >= 4) && w.startsWith(q)) best = Math.max(best, 0.85);
      else if (best < 0.6 && q.length >= 5 && w.length >= 4 && q[0] === w[0] && near(q, w, q.length >= 8 ? 2 : 1)) best = 0.6;
    }
    return best;
  }
  /* How well a phrase (her words, or an alias's meaning) fits an entry. 0 when a word finds nothing. */
  function phraseScore(tokens, e) {
    if (!tokens.length) return 0;
    let sum = 0;
    for (const q of tokens) {
      // Two letters ("md") are a word only in a title; elsewhere they are too often part of a product name.
      const s = q.length <= 2 ? 3 * (e.title.indexOf(q) >= 0 ? 1 : 0) : Math.max(3 * tokenScore(q, e.title, true), 2 * tokenScore(q, e.words), tokenScore(q, e.body));
      if (!s) {
        const joined = tokens.join('');
        if (joined.length >= 4 && (e.titleC.includes(joined) || e.wordsC.includes(joined))) return 2.6 * (e.titleC.includes(joined) ? 1.15 : 1);
        return 0;
      }
      sum += s;
    }
    const all = tokens.every(q => e.title.indexOf(q) >= 0);
    return sum / tokens.length + (all ? 0.6 : 0);
  }
  /* The alias meanings her words call up: whole-phrase, spaced or not ("skinpen"), or a one-word start ("hydr"). */
  function meanings(query, aliases, t) {
    const f = fold(query), c = f.replace(/ /g, ''), single = f.indexOf(' ') < 0, out = [];
    t.arr(aliases).forEach(a => {
      const hit = t.arr(a.terms).some(term => {
        const tf = fold(term);
        if (!tf) return false;
        if (tf.replace(/ /g, '') === c) return true;
        if ((' ' + f + ' ').indexOf(' ' + tf + ' ') >= 0) return true;
        if (c.length >= 6 && tf.replace(/ /g, '').length >= 6 && c[0] === tf[0] && near(c, tf.replace(/ /g, ''), c.length >= 9 ? 2 : 1)) return true;
        return single && f.length >= 3 && tf.indexOf(' ') < 0 && tf.length > f.length && tf.startsWith(f);
      });
      if (hit) t.arr(a.means).forEach(m => out.push(words(m)));
    });
    return out;
  }

  /* ---------- what she can find ---------- */
  function entries(guide, k, answers, t) {
    const cfg = config(k, t), copy = t.obj(cfg.copy), act = t.obj(cfg.actions), art = t.obj(cfg.art), list = [];
    const chapters = Object.assign({}, t.obj(cfg.chapters));
    t.arr(t.obj(t.obj(k.connect).roadmap).tiles).forEach(tile => {
      const n = parseInt(t.obj(tile.chapter).number, 10);
      chapters[tile.id] = { badge: n ? 'M' + n : '', label: t.obj(tile.chapter).label || tile.label };
    });
    const chapter = id => t.obj(chapters[id]);
    const serviceArt = id => t.obj(art.services)[id] || '';
    const services = new Map(t.arr(k.services).map(s => [s.id, s]));
    const visionServices = new Map(t.arr(t.obj(guide.vision).services).map(s => [s.id, s]));
    const inPlan = id => !!t.obj(visionServices.get(id)).inVision;
    const catalog = t.arr(t.obj(k.catalog).records);
    // The names a need answers to: its title, the brands and offers listed for it, the systems and vendors in its
    // catalog categories, and the options of the decision that picks it.
    const needWords = new Map();
    t.arr(k.needs).forEach(n => {
      const bag = [n.title];
      const cats = new Set(t.arr(n.cats));
      catalog.forEach(r => { if (cats.has(r.category)) bag.push(r.vendor, r.product, r.category); });
      t.arr(k.brands).forEach(b => { if (b.need === n.id) { bag.push(b.name); t.arr(b.offers).forEach(o => bag.push(o.name)); } });
      t.arr(k.decisions).forEach(d => { if (d.need === n.id) t.arr(d.options).forEach(o => bag.push(o.label)); });
      needWords.set(n.id, bag.filter(Boolean).join(' '));
    });
    const brandNames = new Map();
    t.arr(k.needs).forEach(n => {
      const cats = new Set(t.arr(n.cats)), names = [];
      catalog.forEach(r => { if (cats.has(r.category) && r.vendor) names.push({ name: r.vendor, also: [r.vendor, r.product] }); });
      t.arr(k.decisions).forEach(d => { if (d.need === n.id) t.arr(d.options).forEach(o => names.push({ name: o.label, also: [o.label] })); });
      brandNames.set(n.id, names);
    });
    // A scope note for a service, as if she offered it (a service she has not chosen still says why it needs care).
    const scopeOf = sid => {
      const facts = { answers: Object.assign({}, t.obj(answers), { services: [sid] }) };
      const hit = t.arr(k.compliance).find(c => c.scope && t.evaluate(c.appliesWhen, facts) && JSON.stringify(c.appliesWhen || {}).indexOf('"' + sid + '"') >= 0);
      return hit ? hit.note : '';
    };
    const oversight = sid => t.arr(k.compliance).filter(c => !c.scope && JSON.stringify(c.appliesWhen || {}).indexOf('"' + sid + '"') >= 0)
      .map(c => [c.title].concat(Object.values(t.obj(c.titles))).join(' ')).join(' ');
    const push = e => list.push(e);

    // Services (M1)
    t.arr(k.services).forEach(s => {
      const on = inPlan(s.id), scope = scopeOf(s.id), sysNeed = s.systemNeed && t.arr(k.needs).find(n => n.id === s.systemNeed);
      // Only what is the service's own (devices, products, supplies): booking or a room belong to every service.
      const extra = t.arr(k.needs).filter(n => t.arr(n.services).indexOf(s.id) >= 0 && OWN_GROUPS.has(n.group)).map(n => needWords.get(n.id)).join(' ');
      const preview = [on ? copy.inPlan : '', scope || (sysNeed ? fill(copy.addsDevice, { need: sysNeed.title.toLowerCase().replace(/^/, 'a ') }) : s.needs)].filter(Boolean).join(' · ');
      push({ id: 'service:' + s.id, kind: 'service', chapter: 'services', path: [chapter('services').label, s.name], title: s.name, preview: preview,
        image: serviceArt(s.id), scope: scope || '', inPlan: on, serviceId: s.id,
        action: { kind: 'open-service', label: act.openService, id: s.id, tab: 'services' },
        quick: on ? null : { kind: 'add-service', label: act.addService, id: s.id, on: false },
        text: { title: s.name, words: extra + ' ' + t.arr(k.treatments).filter(x => x.service === s.id).map(x => x.name).join(' '), body: s.needs + ' ' + scope + ' ' + oversight(s.id) } });
    });
    // Treatments (M1)
    t.arr(k.treatments).forEach(x => {
      const s = services.get(x.service); if (!s) return;
      push({ id: 'treatment:' + x.id, kind: 'treatment', chapter: 'services', path: [chapter('services').label, s.name], title: x.name,
        preview: x.note || (inPlan(s.id) ? copy.inPlan : copy.notInPlan), image: serviceArt(s.id), scope: '', inPlan: inPlan(s.id), serviceId: s.id,
        action: { kind: 'open-service', label: act.openService, id: s.id, tab: 'services' }, quick: null,
        text: { title: x.name, words: x.need ? needWords.get(x.need) || '' : '', body: s.name + ' ' + (x.note || '') } });
    });
    // My Menu (M2)
    t.arr(t.obj(guide.vision).offerings).forEach(o => {
      if (!o || !o.id) return;
      const s = services.get(o.service), bits = [];
      if (typeof o.amount === 'number') bits.push(dollars(o.amount));
      if (typeof o.minutes === 'number') bits.push(o.minutes + ' min');
      push({ id: 'menu:' + o.id, kind: 'menu', chapter: 'menu', path: [chapter('menu').label, s ? s.name : chapter('menu').label], title: o.label || o.name,
        preview: bits.join(' · ') || (o.visitName || ''), image: art.menu || '', scope: '', inPlan: true,
        action: { kind: 'open-menu', label: act.openMenu, id: o.id, tab: 'myMenu' }, quick: null,
        text: { title: o.label || o.name, words: [o.visitName].concat(t.arr(o.uses).map(u => u.brandName + ' ' + u.name)).join(' '), body: s ? s.name : '' } });
    });
    // Money: every line of To open and Monthly, and the consumables (M3)
    const board = t.obj(t.obj(guide.money).board);
    [['setup', 'To open'], ['monthly', 'Monthly']].forEach(([pane, label]) => {
      t.arr(t.obj(board[pane]).groups).forEach(group => t.arr(group.lines).forEach(l => {
        const need = /^need:/.test(l.id) ? l.id.slice(5).replace(/:monthly$/, '') : '';
        const per = pane === 'monthly' ? (l.cadence === 'annual' ? '/yr' : '/mo') : '';
        const figure = l.status === 'owned' ? 'You already own · $0 needed' : l.amount === null || l.amount === undefined ? 'No figure yet' : dollars(l.amount) + per + (l.status === 'estimate' ? ' est.' : '');
        push({ id: 'money:' + pane + ':' + l.id, kind: 'money', chapter: 'money', path: [chapter('money').label, label], title: l.label,
          preview: [figure, l.status === 'owned' ? '' : l.note, group.key === 'owned' ? '' : group.label].filter(Boolean).join(' · '), image: ['services', 'skincare', 'equipment'].indexOf(group.key) >= 0 && need ? serviceArt(t.arr(t.obj(t.arr(k.needs).find(n => n.id === need)).services)[0]) || art.money || '' : typeof art[group.key] === 'string' ? art[group.key] : art.money || '',
          scope: '', inPlan: true, need: need,
          action: { kind: 'view-cost', label: act.viewCost, id: l.id, tab: 'money', pane: pane }, quick: null,
          text: { title: l.label, words: need ? needWords.get(need) || '' : '', body: group.label + ' ' + (l.note || '') } });
      }));
    });
    t.arr(t.obj(board.monthly).consumables).forEach(c => {
      push({ id: 'money:consumables:' + c.id, kind: 'money', chapter: 'money', path: [chapter('money').label, 'Monthly'], title: c.name + ' consumables',
        preview: c.amount === null || c.amount === undefined ? 'No figure yet' : dollars(c.amount) + '/visit' + (c.status === 'estimate' ? ' est.' : ''),
        image: art.money || '', scope: '', inPlan: true, action: { kind: 'view-cost', label: act.viewCost, id: c.id, tab: 'money', pane: 'monthly' }, quick: null,
        text: { title: c.name + ' consumables supplies', words: '', body: 'per visit' } });
    });
    // Roadmap steps (M4 to M7)
    const weekOf = t.obj(guide.desk).weekOf;
    const decisions = new Map(t.arr(k.decisions).map(d => [d.id, d]));
    const groups = new Map(t.arr(t.obj(t.obj(k.connect).roadmap).groups).map(g => [g.id, g.label]));
    t.arr(t.obj(guide.roadmap).items).forEach(i => {
      const live = i.state === 'open' || i.state === 'waiting', on = !!i.week && i.week === weekOf, tile = chapter(i.tile);
      const d = decisions.get(i.decisionId || i.id);
      const preview = i.done ? copy.done : on ? copy.onWeek : firstSentence(i.how || i.why);
      push({ id: 'step:' + i.id, kind: 'step', chapter: i.tile, path: [tile.label || i.tileLabel, groups.get(i.group) || i.tileLabel], title: i.title,
        preview: preview, image: art[i.tile] || '', scope: '', inPlan: true, done: !!i.done,
        action: { kind: 'open-step', label: act.openStep, id: i.id, tab: 'milestone', tile: i.tile },
        quick: live ? { kind: 'this-week', label: i.week ? act.onWeek : act.thisWeek, id: i.id, on: !!i.week } : null,
        text: { title: i.title, words: d ? t.arr(d.options).map(o => o.label).join(' ') + ' ' + (d.need ? needWords.get(d.need) || '' : '') : '', body: [i.how, i.why, i.tileLabel].join(' ') } });
    });
    // What she told a task (1.8.58). One row per answer; it opens the task it belongs to.
    const taskOf = new Map(t.arr(t.obj(guide.roadmap).items).concat(t.arr(t.obj(guide.roadmap).records)).map(i => [i.id, i]));
    const told = new Set();
    const answer = (taskId, key, label, text) => {
      const i = taskOf.get(taskId); if (!i || !label || !text || told.has(taskId + '/' + key)) return;
      told.add(taskId + '/' + key);
      const tileId = i.tile || 'business', tile = chapter(tileId);
      push({ id: 'answer:' + taskId + ':' + key, kind: 'answer', chapter: tileId, path: [tile.label || i.tileLabel || '', i.title], title: label,
        preview: text, image: art[tileId] || '', scope: '', inPlan: true,
        action: { kind: 'open-step', label: act.openStep, id: taskId, tab: 'milestone', tile: tileId }, quick: null,
        text: { title: label + ' ' + text, words: text, body: i.title } });
    };
    Object.values(t.obj(t.obj(guide.taskFacts).tasks)).forEach(v => {
      t.arr(v.fields).filter(f => f.state === 'answered').forEach(f => answer(v.task, f.id, f.label, f.text));
      t.arr(t.obj(v.records).items).forEach(r => t.arr(r.fields).filter(f => f.state === 'answered').forEach(f => answer(v.task, r.id + '.' + f.id, f.label, f.text)));
    });
    const fieldAnswers = new Set();
    Object.values(t.obj(t.obj(guide.taskFacts).tasks)).forEach(v => t.arr(v.fields).forEach(f => { if (f.home === 'answer' && f.state === 'answered') fieldAnswers.add(v.task + '|' + f.text); }));
    Object.keys(t.obj(t.obj(guide.roadmap).questionAnswers)).forEach(key => {
      const a = guide.roadmap.questionAnswers[key], taskId = key.split('#')[0].split('@')[0];
      if (a && a.state === 'answered' && a.answer && !fieldAnswers.has(taskId + '|' + a.answer)) answer(taskId, 'q.' + key.slice(taskId.length), a.label, a.answer);
    });
    // Service Safety
    const safety = t.obj(guide.safety), creds = t.obj(safety.credentials), seen = new Set();
    const safetyItem = (item, where, image) => {
      if (!item || !item.id || seen.has(item.id)) return;
      if (item.from === 'research' && !safety.binder.rules.some(r => r.id === item.id)) return; seen.add(item.id);
      const title = item.kind === 'scope' ? fill(copy.scopeTitle, { title: item.title }) : item.title;
      push({ id: 'safety:' + item.id, kind: 'safety', chapter: 'safety', path: [chapter('safety').label, where], title: title,
        preview: item.note || '', image: image || art.safety || '', scope: item.kind === 'scope' ? item.note || '' : '', inPlan: true,
        action: { kind: 'check-rules', label: act.checkRules, id: item.id, tab: 'milestone', pane: 'safety' }, quick: null,
        text: { title: title, words: t.arr(item.serviceNames).join(' '), body: (item.note || '') + ' ' + item.kind } });
    };
    t.arr(t.obj(creds.general).items).forEach(i => safetyItem(i, creds.label || 'Licenses & credentials', art.safety));
    t.arr(t.obj(creds.services).items).forEach(i => safetyItem(i, creds.label || 'Licenses & credentials', serviceArt(t.arr(i.services)[0]) || art.safety));
    t.arr(t.obj(safety.general).items).forEach(i => safetyItem(i, t.obj(safety.general).label || 'Every practice', art.safety));
    t.arr(safety.services).forEach(card => t.arr(card.items).forEach(i => safetyItem(i, card.name, serviceArt(card.id))));
    // Places
    t.arr(cfg.places).forEach(p => {
      push({ id: p.id, kind: 'place', chapter: p.chapter, path: [chapter(p.chapter).label, p.title], title: p.title, preview: '', image: p.chapter === 'services' ? serviceArt('skin') : art[p.chapter] || '',
        scope: '', inPlan: true, action: { kind: 'open-tab', label: act.open, id: p.id, tab: p.tab, pane: p.pane || '' }, quick: null,
        text: { title: p.title, words: p.words || '', body: '' } });
    });
    list.forEach(e => {
      const c = chapter(e.chapter);
      e.badge = c.badge || '';
      e.title_ = e.title;
      e.title = words(e.text.title); e.words = words(e.text.words); e.body = words(e.text.body + ' ' + e.path.join(' '));
      e.titleC = compact(e.text.title); e.wordsC = compact(e.text.words);
      e.brands = e.need ? brandNames.get(e.need) || [] : [];
    });
    return list;
  }

  function read(c, guide, t) {
    KNOW.set(guide, { k: c.k, answers: c.answers });
    const cfg = config(c.k, t);
    guide.search = { hints: t.arr(cfg.hints).slice(), copy: Object.assign({}, t.obj(cfg.copy)), actions: Object.assign({}, t.obj(cfg.actions)) };
  }

  function search(guide, options, t) {
    const know = KNOW.get(guide) || { k: options.knowledge, answers: options.answers };
    const k = t.obj(know.k), cfg = config(k, t), copy = t.obj(cfg.copy);
    const query = String(options.query == null ? '' : options.query).slice(0, 80);
    const out = { query: query, results: [], hints: t.arr(cfg.hints).slice() };
    const mine = words(query), tokens = mine.filter(w => !STOP.has(w));
    const direct = tokens.length ? tokens : mine;
    if (!direct.length) return out;
    let list = INDEX.get(guide);
    if (!list) { list = entries(guide, k, know.answers, t); INDEX.set(guide, list); }
    const means = meanings(query, cfg.aliases, t), folded = fold(query);
    const scored = [];
    list.forEach(e => {
      // Her own words count more than an alias's meaning of them.
      let d = phraseScore(direct, e), a = 0;
      if (d >= 0.85) d += DIRECT_BONUS; else d = 0;
      means.forEach(m => { a = Math.max(a, ALIAS_WEIGHT * phraseScore(m, e)); });
      if (a < 0.7) a = 0;
      if (!d && !a) return;
      // The stronger of her words and the alias's meaning, helped a little when both agree; her exact title wins.
      const via = a > d ? 'alias' : '';
      let s = Math.max(d, a) + 0.3 * Math.min(d, a) + (folded === fold(e.title_) ? 1 : 0);
      if (e.kind === 'place' && s < 2.5) return;
      if (e.inPlan && e.kind !== 'place') s += 0.25;
      if (e.kind === 'step' && e.done) s -= 0.3;
      scored.push({ e: e, s: s, via: via });
    });
    scored.sort((a, b) => b.s - a.s || KIND_ORDER[a.e.kind] - KIND_ORDER[b.e.kind] || a.e.title_.localeCompare(b.e.title_));
    // At most two from one chapter first, so one search shows every place the thing touches.
    const limit = Math.max(1, Math.min(12, Number(options.limit) || 6)), picked = [], perChapter = {};
    scored.forEach(x => { if (picked.length < limit && (perChapter[x.e.chapter] || 0) < 2) { picked.push(x); perChapter[x.e.chapter] = (perChapter[x.e.chapter] || 0) + 1; } });
    scored.forEach(x => { if (picked.length < limit && picked.indexOf(x) < 0) picked.push(x); });
    picked.sort((a, b) => b.s - a.s);
    out.results = picked.map(x => {
      const e = x.e;
      let preview = e.preview;
      // A brand she typed that is not in the row's own words: say it is one of the options.
      if (e.brands.length && compact(query).length >= 5 && !direct.some(q => e.title.some(w => w.startsWith(q)))) {
        const q = compact(query), hit = e.brands.find(b => b.also.some(a => a && (compact(a).indexOf(q) >= 0 || (q.length >= 4 && near(q, compact(a).slice(0, q.length), 1)))));
        if (hit && fold(e.title_).indexOf(fold(hit.name)) < 0) preview = [fill(copy.options, { names: hit.name }), preview].filter(Boolean).join(' · ');
      }
      return { id: e.id, kind: e.kind, chapter: e.chapter, badge: e.badge, path: e.path.slice(), title: e.title_, preview: preview, image: e.image,
        scope: e.scope, inPlan: e.inPlan, action: Object.assign({}, e.action), quick: e.quick ? Object.assign({}, e.quick) : null,
        score: Math.round(x.s * 100) / 100 };
    });
    return out;
  }

  function validate(k, check, t) {
    const cfg = config(k, t), errors = check.errors;
    if (!Object.keys(cfg).length) { errors.push('search: connect.search is required'); return; }
    t.arr(cfg.hints).forEach((h, i) => check.text(h, 'search hint ' + i, 40));
    ['placeholder', 'hintsLabel', 'quickLabel', 'closeHint', 'addedToast', 'none', 'inPlan', 'notInPlan', 'onWeek', 'done', 'addsDevice', 'scopeTitle', 'options'].forEach(key => check.text(t.obj(cfg.copy)[key], 'search copy ' + key, 120));
    ['addService', 'openService', 'viewCost', 'checkRules', 'thisWeek', 'onWeek', 'openStep', 'openMenu', 'open', 'view', 'check', 'added'].forEach(key => check.text(t.obj(cfg.actions)[key], 'search action ' + key, 24));
    ['services', 'menu', 'money', 'safety'].forEach(key => { const c = t.obj(t.obj(cfg.chapters)[key]); check.text(c.badge, 'search chapter ' + key + ' badge', 8); check.text(c.label, 'search chapter ' + key + ' label', 40); });
    t.arr(cfg.aliases).forEach((a, i) => {
      if (!t.arr(a.terms).length || !t.arr(a.means).length) errors.push('search: alias ' + i + ' needs terms and means');
      t.arr(a.terms).concat(t.arr(a.means)).forEach(w => check.text(w, 'search alias ' + i, 40));
    });
    t.arr(cfg.places).forEach(p => { if (!p || !t.safeKey(String(p.id || '').replace(/^place:/, '')) || !p.tab) errors.push('search: a place needs an id and a tab'); else check.text(p.title, 'search place ' + p.id, 40); });
    const art = t.obj(cfg.art), paths = [art.menu, art.money, art.business, art.space, art.digital, art.vendors, art.safety].concat(Object.values(t.obj(art.services)));
    paths.forEach(p => { if (typeof p !== 'string' || !/^\/images\/[a-z0-9\-\/]+\.(webp|jpg|png|svg)$/.test(p)) errors.push('search: an art path is not an image under /images/'); });
    const text = JSON.stringify(cfg);
    if (text.indexOf(String.fromCharCode(0x2014)) >= 0) errors.push('search: no em dash in connect.search');
  }

  G.extend({
    id: 'search',
    needs: ['roadmap', 'facts', 'profits', 'safety', 'desk'],
    gives: ['search'],
    validate: validate,
    read: read,
    questions: { search: search }
  });
});
