/* Medspa Milestone guide layer: decisions, dated steps, unlocks, calendar and
   role-based compliance. Pure and deterministic: no clock, storage or network.
   The caller supplies asOf (YYYY-MM-DD). See docs/guided-app-plan.md. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MMGuide = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  var VERSION = '1.0.0';
  var DEFAULT_SPAN = 84; // twelve weeks when she has not set an opening date
  var arr = function (v) { return Array.isArray(v) ? v : []; };
  var obj = function (v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o || {}, k); };
  var safeKey = function (k) { return typeof k === 'string' && /^[a-z][a-z0-9:_-]{0,60}$/.test(k); };

  function isDate(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    var t = Date.parse(v + 'T12:00:00Z');
    return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v;
  }
  function addDays(date, n) { var d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
  function weekday(date) { return new Date(date + 'T12:00:00Z').getUTCDay(); }

  var ICONS = ['face', 'needle', 'syringe', 'bolt', 'body', 'scale', 'calculator', 'door', 'building', 'type', 'pen', 'bed', 'boxes', 'bottle'];
  var BRAND_LOGOS = ['google', 'microsoft', 'ar', 'gg', 'square'];

  var STATE_KINDS = ['nursing_board', 'medical_board', 'cosmetology_board', 'licensing', 'business', 'medspa', 'salon'];
  var BOARD_KIND = { np: 'nursing_board', rn: 'nursing_board', md: 'medical_board', pa: 'medical_board', esthetician: 'cosmetology_board' };

  /* The three checks on each service, and where she places it. */
  var MENU = { scope: ['yes', 'unsure', 'no'], ready: ['yes', 'training', 'no'], afford: ['yes', 'tight', 'no'], place: ['now', 'later'] };

  function emptyProgress() { return { v: 1, startedOn: '', openingDate: '', blanks: {}, decisions: {}, steps: {}, comply: {}, opened: {}, setup: {}, menu: {} }; }

  /* Keep only well-formed saved progress. Unknown or malformed entries are dropped, never trusted. */
  function normalize(raw) {
    var p = emptyProgress(), r = obj(raw);
    if (isDate(r.startedOn)) p.startedOn = r.startedOn;
    if (isDate(r.openingDate)) p.openingDate = r.openingDate;
    Object.keys(obj(r.blanks)).slice(0, 40).forEach(function (k) { var v = r.blanks[k]; if (safeKey(k) && typeof v === 'string' && v.length <= 80) p.blanks[k] = v; });
    Object.keys(obj(r.decisions)).slice(0, 80).forEach(function (k) {
      var d = obj(r.decisions[k]);
      if (!safeKey(k) || !safeKey(d.option)) return;
      p.decisions[k] = { option: d.option, date: isDate(d.date) ? d.date : '' };
      if (typeof d.other === 'string' && d.other.trim()) p.decisions[k].other = d.other.trim().slice(0, 80);
    });
    Object.keys(obj(r.steps)).slice(0, 300).forEach(function (k) {
      var s = obj(r.steps[k]);
      if (!safeKey(k)) return;
      var out = {};
      if (typeof s.done === 'boolean') out.done = s.done;
      if (isDate(s.due)) out.due = s.due;
      if (isDate(s.date)) out.date = s.date;
      if (typeof s.who === 'string' && s.who.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()) out.who = s.who.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 50);
      if (Object.keys(out).length) p.steps[k] = out;
    });
    Object.keys(obj(r.comply)).slice(0, 80).forEach(function (k) {
      var c = obj(r.comply[k]);
      if (!safeKey(k)) return;
      var out = { status: ['onfile', 'na'].indexOf(c.status) >= 0 ? c.status : 'todo' };
      if (isDate(c.renews)) out.renews = c.renews;
      if (typeof c.note === 'string' && c.note.trim()) out.note = c.note.trim().slice(0, 120);
      p.comply[k] = out;
    });
    Object.keys(obj(r.opened)).slice(0, 40).forEach(function (k) { if (safeKey(k) && isDate(r.opened[k])) p.opened[k] = r.opened[k]; });
    Object.keys(obj(r.setup)).slice(0, 40).forEach(function (k) { if (safeKey(k) && r.setup[k] === true) p.setup[k] = true; });
    Object.keys(obj(r.menu)).slice(0, 20).forEach(function (k) {
      var m = obj(r.menu[k]), out = {};
      if (!safeKey(k)) return;
      Object.keys(MENU).forEach(function (field) { if (MENU[field].indexOf(m[field]) >= 0) out[field] = m[field]; });
      if (Object.keys(out).length) p.menu[k] = out;
    });
    return p;
  }

  /* Conditions read her answers. Anything unknown is simply not true: a pick or a
     pre-filled step needs a real answer behind it. */
  function evaluate(cond, facts) {
    if (!cond) return true;
    if (cond.always === true) return true;
    if (cond.all) return cond.all.every(function (c) { return evaluate(c, facts); });
    if (cond.any) return cond.any.some(function (c) { return evaluate(c, facts); });
    if (cond.not) return !evaluate(cond.not, facts);
    var a = facts.answers;
    if (cond.role) return cond.role.indexOf(a.role) >= 0;
    if (cond.service) return arr(a.services).some(function (s) { return cond.service.indexOf(s) >= 0; });
    if (cond.answer) return a[cond.answer.q] === cond.answer.is;
    if (cond.has) return arr(a[cond.has.q]).indexOf(cond.has.value) >= 0;
    return false;
  }

  function validateKnowledge(k) {
    var errors = [], ids = Object.create(null);
    if (!k || k.schemaVersion !== 'guide-1' || typeof k.id !== 'string' || !isDate(k.reviewBy)) return { valid: false, errors: ['Guide knowledge needs schemaVersion guide-1, id and reviewBy'] };
    function cond(c, where) {
      if (c === undefined) return;
      if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).length !== 1) { errors.push(where + ': invalid condition'); return; }
      var key = Object.keys(c)[0], v = c[key];
      if (key === 'always') { if (v !== true) errors.push(where + ': always must be true'); }
      else if (key === 'all' || key === 'any') { if (!Array.isArray(v) || !v.length) errors.push(where + ': list required'); else v.forEach(function (x) { cond(x, where); }); }
      else if (key === 'not') cond(v, where);
      else if (key === 'role' || key === 'service') { if (!Array.isArray(v) || !v.length || v.some(function (x) { return typeof x !== 'string'; })) errors.push(where + ': string list required'); }
      else if (key === 'answer') { if (!v || typeof v.q !== 'string' || typeof v.is !== 'string') errors.push(where + ': invalid answer condition'); }
      else if (key === 'has') { if (!v || typeof v.q !== 'string' || typeof v.value !== 'string') errors.push(where + ': invalid has condition'); }
      else errors.push(where + ': unknown condition ' + key);
    }
    function id(x, prefix, where) {
      if (!x || typeof x.id !== 'string' || (prefix && x.id.indexOf(prefix) !== 0) || !safeKey(x.id)) { errors.push(where + ': invalid id'); return false; }
      if (ids[x.id]) errors.push('Duplicate id ' + x.id); ids[x.id] = true; return true;
    }
    function url(v, where) { if (v !== undefined && !(typeof v === 'string' && /^https:\/\/[^\s/@]+(?:\/[^\s]*)?$/.test(v))) errors.push(where + ': unsafe URL'); }
    function text(v, where, max) { if (typeof v !== 'string' || !v.trim() || v.length > (max || 140)) errors.push(where + ': text required (max ' + (max || 140) + ')'); }
    var steps = Object.create(null), decisions = Object.create(null), blanks = Object.create(null), areas = Object.create(null);
    arr(k.services).forEach(function (s) { if (!id(s, '', 'service')) return; text(s.name, s.id + ' name', 40); text(s.needs, s.id + ' needs', 90); if (ICONS.indexOf(s.icon) < 0) errors.push(s.id + ': a picture is required'); });
    arr(k.steps).forEach(function (s) {
      if (!id(s, 'step:', 'step')) return; steps[s.id] = s;
      text(s.title, s.id + ' title', 60); text(s.how, s.id + ' how', 120);
      if (!Number.isInteger(s.minutes) || s.minutes < 1 || s.minutes > 480) errors.push(s.id + ': minutes required');
      if (!Number.isInteger(s.offsetDays) || s.offsetDays < 0 || s.offsetDays > 120) errors.push(s.id + ': offsetDays required');
      cond(s.appliesWhen, s.id); cond(s.doneWhen, s.id); url(s.link, s.id);
      if (s.canWait !== undefined && typeof s.canWait !== 'boolean') errors.push(s.id + ': canWait must be true or false');
      if (s.stateLink !== undefined && STATE_KINDS.indexOf(s.stateLink) < 0) errors.push(s.id + ': unknown state link');
      if (s.link && !s.linkLabel) errors.push(s.id + ': linkLabel required');
    });
    arr(k.blanks).forEach(function (b) { if (!id(b, '', 'blank')) return; blanks[b.id] = b; text(b.ask, b.id + ' ask', 80); cond(b.appliesWhen, b.id); if (!b.type && (!Array.isArray(b.options) || b.options.length < 2)) errors.push(b.id + ': options required'); });
    arr(k.decisions).forEach(function (d) {
      if (!id(d, 'dec:', 'decision')) return; decisions[d.id] = d;
      text(d.title, d.id + ' title', 70); text(d.why, d.id + ' why', 120); text(d.otherLabel, d.id + ' otherLabel', 40);
      cond(d.appliesWhen, d.id); cond(d.settledWhen, d.id);
      if (!Array.isArray(d.options) || d.options.length < 2) errors.push(d.id + ': at least two options');
      arr(d.blanks).forEach(function (b) { if (!blanks[b]) errors.push(d.id + ': missing blank ' + b); });
      var seen = Object.create(null);
      arr(d.options).forEach(function (o) {
        var where = d.id + '/' + (o && o.id);
        if (!o || !safeKey(o.id) || o.id === 'other' || seen[o.id]) { errors.push(where + ': invalid option id'); return; }
        seen[o.id] = true; text(o.label, where + ' label', 40); text(o.bestIf, where + ' bestIf', 60);
        cond(o.showWhen, where); cond(o.pickWhen, where); url(o.link, where);
        if (o.icon !== undefined && ICONS.indexOf(o.icon) < 0) errors.push(where + ': unknown picture');
        if (o.logo !== undefined && BRAND_LOGOS.indexOf(o.logo) < 0) errors.push(where + ': unknown logo');
        if (!o.icon && !o.logo && !arr(o.palette).length) errors.push(where + ': every option needs a logo, a picture or a palette');
        if (o.pickWhen && !o.pickWhy) errors.push(where + ': a pick needs its reason');
        if (o.price !== undefined) text(o.price, where + ' price', 90);
        if ((o.price !== undefined || o.priceCheckedOn !== undefined) && (!isDate(o.priceCheckedOn) || !Array.isArray(o.sources) || !o.sources.length)) errors.push(where + ': an advertised price needs the date it was checked and a source');
        if (o.link && (!Array.isArray(o.sources) || !o.sources.length)) errors.push(where + ': a vendor link needs a source');
        arr(o.sources).forEach(function (s) { url(s && s.url, where + ' source'); if (!s || !isDate(s.retrievedAt)) errors.push(where + ': source date required'); });
        arr(o.steps).forEach(function (s) { if (!steps[s]) errors.push(where + ': missing ' + s); });
        arr(o.palette).forEach(function (c) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) errors.push(where + ': invalid colour'); });
      });
      arr(d.otherSteps).forEach(function (s) { if (!steps[s]) errors.push(d.id + ': missing ' + s); });
    });
    arr(k.areas).forEach(function (a) {
      if (!id(a, '', 'area')) return; areas[a.id] = a;
      text(a.name, a.id + ' name', 20); text(a.headline, a.id + ' headline', 50);
      if (typeof a.at !== 'number' || a.at <= 0 || a.at > 1) errors.push(a.id + ': at must be within (0,1]');
      cond(a.litWhen, a.id);
      arr(a.later).forEach(function (t) { text(t, a.id + ' later', 50); });
      arr(a.items).forEach(function (ref) { if (!steps[ref] && !decisions[ref]) errors.push(a.id + ': missing ' + ref); });
    });
    arr(k.areas).forEach(function (a) { arr(a.after).forEach(function (x) { if (!areas[x] || x === a.id) errors.push(a.id + ': invalid after ' + x); }); });
    var visiting = Object.create(null), visited = Object.create(null);
    (function walkAll() { function walk(idv) { if (visiting[idv]) { errors.push('Area cycle at ' + idv); return; } if (visited[idv] || !areas[idv]) return; visiting[idv] = true; arr(areas[idv].after).forEach(walk); visiting[idv] = false; visited[idv] = true; } Object.keys(areas).forEach(walk); })();
    arr(k.compliance).forEach(function (c) {
      if (!id(c, 'comp:', 'compliance')) return;
      text(c.title, c.id + ' title', 50); text(c.note, c.id + ' note', 110); cond(c.appliesWhen, c.id); url(c.link, c.id);
      if (/\bcomplian(t|ce)\b|\bapproved\b|\bcertified\b/i.test(c.title + ' ' + c.note)) errors.push(c.id + ': wording must not claim compliance or approval');
    });
    arr(k.insurers).forEach(function (i) {
      if (!id(i, 'ins:', 'insurer')) return;
      text(i.name, i.id + ' name', 40); text(i.statement, i.id + ' statement', 110); url(i.url, i.id);
      if (!Array.isArray(i.covers) || !i.covers.length) errors.push(i.id + ': covers required');
      if (!Array.isArray(i.sources) || !i.sources.length || i.sources.some(function (s) { return !s || !isDate(s.retrievedAt); })) errors.push(i.id + ': a dated source is required');
      arr(i.sources).forEach(function (s) { url(s && s.url, i.id + ' source'); });
      if (/\b(best|top|leading|approved|certified|compliant|cheapest|trusted)\b/i.test(i.statement)) errors.push(i.id + ': statement must stay neutral');
    });
    Object.keys(obj(k.states)).forEach(function (name) {
      var st = k.states[name];
      if (!st || !isDate(st.checkedOn) || !Array.isArray(st.links) || !st.links.length) { errors.push('State ' + name + ': links and a checked date are required'); return; }
      st.links.forEach(function (l) { if (!l || STATE_KINDS.indexOf(l.kind) < 0) errors.push('State ' + name + ': unknown link kind'); text(l && l.label, 'State ' + name + ' label', 60); url(l && l.url, 'State ' + name); });
    });
    Object.keys(obj(k.boards)).forEach(function (r) { url(k.boards[r] && k.boards[r].url, 'board ' + r); });
    if (!obj(k.boards).default) errors.push('A default board link is required');
    return { valid: errors.length === 0, errors: errors };
  }

  function build(input) {
    input = input || {};
    var k = input.knowledge, asOf = input.asOf;
    if (!isDate(asOf)) throw new Error('A valid asOf date is required');
    if (!k || !Array.isArray(k.areas)) throw new Error('Guide knowledge is required');
    var progress = normalize(input.progress), answers = obj(input.answers);
    var facts = { answers: Object.assign({}, answers, progress.blanks) };

    /* Her launch menu. Each service she is considering gets three quick checks and a place:
       open with it, or add it later. Everything after this follows the services she opens with. */
    var serviceIndex = Object.create(null); arr(k.services).forEach(function (s) { serviceIndex[s.id] = s; });
    var considering = arr(answers.services).filter(function (s) { return serviceIndex[s]; });
    var menuItems = considering.map(function (sid) {
      var saved = progress.menu[sid] || {}, def = serviceIndex[sid], suggest = '', reason = '';
      var answered = !!(saved.scope && saved.ready && saved.afford);
      if (saved.scope === 'no') { suggest = 'later'; reason = 'It is outside what your license covers today.'; }
      else if (saved.ready === 'no') { suggest = 'later'; reason = 'Add it once you have trained for it.'; }
      else if (saved.afford === 'no') { suggest = 'later'; reason = 'Add it once you can fund what it needs.'; }
      else if (answered && saved.scope === 'yes' && saved.ready === 'yes' && saved.afford === 'yes') { suggest = 'now'; reason = 'You can offer it, you are ready, and you can fund it.'; }
      else if (answered) {
        var first = [saved.scope === 'unsure' ? 'checked your scope' : '', saved.ready === 'training' ? 'finished your training' : '', saved.afford === 'tight' ? 'priced what it needs' : ''].filter(Boolean);
        suggest = 'later'; reason = 'Open with it once you have ' + first.join(' and ') + '.';
      }
      return { id: sid, name: def.name, icon: def.icon || '', needs: def.needs, scope: saved.scope || '', ready: saved.ready || '', afford: saved.afford || '', answered: answered, suggest: suggest, reason: reason, place: saved.place || '' };
    });
    var menu = { items: menuItems, needsServices: menuItems.length === 0, done: menuItems.length > 0 && menuItems.every(function (m) { return m.place; }), now: menuItems.filter(function (m) { return m.place !== 'later'; }), later: menuItems.filter(function (m) { return m.place === 'later'; }) };
    if (menuItems.length) facts.answers.services = menu.now.map(function (m) { return m.id; });
    var menuFirst = menuItems.length > 0 && !menu.done;

    /* From the source: her state's own pages where we have checked them, else a national directory. */
    var stateInfo = obj(k.states)[answers.region] || null;
    function stateLink(kind) { return stateInfo ? arr(stateInfo.links).find(function (l) { return l.kind === kind; }) || null : null; }
    var stepIndex = Object.create(null), decIndex = Object.create(null);
    arr(k.steps).forEach(function (s) { stepIndex[s.id] = s; });
    arr(k.decisions).forEach(function (d) { decIndex[d.id] = d; });

    var start = progress.startedOn || asOf;
    var opening = progress.openingDate || (isDate(answers.target) ? answers.target : '');
    var assumed = !opening;
    var span = opening ? Math.max(daysBetween(start, opening), 28) : DEFAULT_SPAN;
    function cap(date) { return opening && date > opening ? opening : date; }

    var areas = arr(k.areas).map(function (a) {
      var lit = !!a.litWhen && evaluate(a.litWhen, facts);
      var base = progress.opened[a.id] || start, seen = Object.create(null);
      var area = { id: a.id, name: a.name, headline: a.headline, after: arr(a.after).slice(), later: arr(a.later).slice(), lit: lit, litNote: lit ? a.litNote || '' : '', target: cap(addDays(start, Math.round(a.at * span))), decisions: [], steps: [], blocker: a.blocker || '' };
      function step(s, stepBase, decisionId) {
        if (seen[s.id] || !evaluate(s.appliesWhen, facts)) return;
        seen[s.id] = true;
        var saved = progress.steps[s.id] || {}, pre = !!s.doneWhen && evaluate(s.doneWhen, facts);
        var done = saved.done === true || ((pre || lit) && saved.done !== false);
        var due = cap(saved.due || addDays(stepBase, s.offsetDays));
        var official = s.stateLink ? stateLink(s.stateLink) : null;
        area.steps.push({ id: s.id, areaId: a.id, decisionId: decisionId || '', title: s.title, how: s.how, minutes: s.minutes, link: official ? official.url : s.link || '', linkLabel: official ? official.label : s.linkLabel || '', canWait: !!s.canWait, who: saved.who || '', goto: s.goto || '', gotoLabel: s.gotoLabel || '', logo: !!s.logo, due: due, done: done, fromAssessment: done && saved.done !== true, overdue: !done && due < asOf, moved: !!saved.due });
      }
      arr(a.items).forEach(function (ref) {
        var d = decIndex[ref];
        if (!d) { if (stepIndex[ref]) step(stepIndex[ref], base); return; }
        if (!evaluate(d.appliesWhen, facts)) return;
        var options = arr(d.options).filter(function (o) { return evaluate(o.showWhen, facts); });
        var pick = options.find(function (o) { return o.pickWhen && evaluate(o.pickWhen, facts); });
        var saved = progress.decisions[d.id];
        var chosen = saved && (saved.option === 'other' || arr(d.options).some(function (o) { return o.id === saved.option; })) ? saved : null;
        var settled = !chosen && (lit || (!!d.settledWhen && evaluate(d.settledWhen, facts)));
        var chosenOption = chosen && chosen.option !== 'other' ? arr(d.options).find(function (o) { return o.id === chosen.option; }) : null;
        var decision = {
          id: d.id, areaId: a.id, title: d.title, why: d.why, otherLabel: d.otherLabel,
          status: chosen ? 'made' : settled ? 'settled' : 'open',
          due: cap(addDays(base, d.dueDays || 5)),
          pickId: pick ? pick.id : '', pickWhy: pick ? pick.pickWhy : '',
          blanks: arr(d.blanks).slice(),
          options: options.map(function (o) { return { id: o.id, label: o.label, bestIf: o.bestIf, points: arr(o.points).slice(), price: o.price || '', priceCheckedOn: o.priceCheckedOn || '', logo: o.logo || '', icon: o.icon || '', palette: arr(o.palette).slice(), link: o.link || '', linkLabel: o.linkLabel || '', weCanSetUp: !!o.weCanSetUp, pick: !!pick && pick.id === o.id }; }),
          chosen: chosen ? { option: chosen.option, label: chosenOption ? chosenOption.label : (chosen.other || d.otherLabel), date: chosen.date || '', palette: chosenOption ? arr(chosenOption.palette).slice() : [], link: chosenOption ? chosenOption.link || '' : '', linkLabel: chosenOption ? chosenOption.linkLabel || '' : '' } : null,
          setupRequested: !!progress.setup[d.id]
        };
        decision.overdue = decision.status === 'open' && decision.due < asOf;
        area.decisions.push(decision);
        if (chosen) (chosenOption ? arr(chosenOption.steps) : arr(d.otherSteps)).forEach(function (sid) { if (stepIndex[sid]) step(stepIndex[sid], chosen.date || asOf, d.id); });
      });
      area.steps.sort(function (x, y) { return x.due < y.due ? -1 : x.due > y.due ? 1 : 0; });
      var openDecisions = area.decisions.filter(function (d) { return d.status === 'open'; }).length;
      // Steps that can wait never hold an area back.
      var needed = area.steps.filter(function (s) { return !s.canWait; });
      var openSteps = needed.filter(function (s) { return !s.done; }).length;
      area.total = area.decisions.length + needed.length;
      area.doneCount = area.total - openDecisions - openSteps;
      area.done = area.total > 0 && openDecisions === 0 && openSteps === 0;
      area.started = area.decisions.some(function (d) { return d.status === 'made'; }) || area.steps.some(function (s) { return s.done && !s.fromAssessment; });
      return area;
    });
    var byId = Object.create(null); areas.forEach(function (a) { byId[a.id] = a; });
    areas.forEach(function (a) {
      var waiting = a.after.filter(function (x) { return byId[x] && !byId[x].done; });
      a.locked = waiting.length > 0 && !progress.opened[a.id] && !a.started && !a.done;
      a.unlockedBy = waiting.map(function (x) { return byId[x].name; });
      a.overdue = !a.done && a.target < asOf;
    });

    var order = areas.filter(function (a) { return a.blocker && a.blocker === answers.blocker; }).concat(areas.filter(function (a) { return !(a.blocker && a.blocker === answers.blocker); }));
    var nextArea = order.find(function (a) { return a.started && !a.done && !a.locked; }) || order.find(function (a) { return !a.done && !a.locked; }) || null;
    areas.forEach(function (a) { a.status = a.done ? 'done' : a.locked ? 'locked' : nextArea && !menuFirst && nextArea.id === a.id ? 'next' : 'open'; });
    var next = null;
    if (menuFirst) next = { kind: 'menu', title: 'Build your launch menu', why: 'What you open with decides everything after it.' };
    else if (nextArea) {
      var d = nextArea.decisions.find(function (x) { return x.status === 'open'; });
      var s = nextArea.steps.find(function (x) { return !x.done && !x.canWait; });
      if (d) next = { kind: 'decision', areaId: nextArea.id, id: d.id, title: d.title, why: d.why, due: d.due, overdue: d.overdue };
      else if (s) next = { kind: 'step', areaId: nextArea.id, id: s.id, title: s.title, why: s.how, due: s.due, minutes: s.minutes, overdue: s.overdue };
    }

    var blanks = arr(k.blanks).filter(function (b) {
      if (b.id === 'opening_date') return assumed;
      if (own(progress.blanks, b.id) || !evaluate(b.appliesWhen, facts)) return false;
      return areas.some(function (a) { return !a.locked && a.decisions.some(function (x) { return x.status === 'open' && x.blanks.indexOf(b.id) >= 0; }); });
    }).map(function (b) { return { id: b.id, ask: b.ask, short: b.short || b.ask, type: b.type || 'choice', options: arr(b.options).map(function (o) { return o.slice(); }) }; });

    // Home asks only for what the current area needs, plus her opening date.
    var homeBlanks = blanks.filter(function (b) { return b.id === 'opening_date' || (!menuFirst && nextArea && nextArea.decisions.some(function (x) { return x.status === 'open' && x.blanks.indexOf(b.id) >= 0; })); });

    var role = answers.role, boards = obj(k.boards);
    var ownBoard = stateLink(BOARD_KIND[role]) || stateLink('licensing');
    var board = ownBoard ? { label: ownBoard.label, url: ownBoard.url } : boards[role] || boards.default || null;
    var medical = ['np', 'rn', 'md', 'pa'].indexOf(role) >= 0 || arr(facts.answers.services).some(function (s) { return ['inject', 'micro', 'devices'].indexOf(s) >= 0; });
    var official = stateInfo ? { state: answers.region, checkedOn: stateInfo.checkedOn, links: arr(stateInfo.links).filter(function (l) { return l.kind === 'business' || l.kind === 'licensing' || l.kind === BOARD_KIND[role] || (l.kind === 'medspa' && medical) || (l.kind === 'salon' && (role === 'esthetician' || arr(facts.answers.services).indexOf('skin') >= 0)); }).map(function (l) { return { label: l.label, url: l.url }; }) } : null;
    var comply = arr(k.compliance).filter(function (c) { return evaluate(c.appliesWhen, facts); }).map(function (c) {
      var saved = progress.comply[c.id] || {}, status = saved.status || 'todo', renews = saved.renews || '';
      var left = renews ? daysBetween(asOf, renews) : null;
      return { id: c.id, title: (c.titles && c.titles[role]) || c.title, note: c.note, kind: c.kind, scope: !!c.scope, insurance: !!c.insurance, canRenew: !!c.renews, link: c.link || (c.scope || c.kind === 'license' || c.kind === 'agreement' ? board && board.url : '') || '', linkLabel: c.linkLabel || (board && board.label) || '', status: status, renews: renews, savedNote: saved.note || '', expired: status === 'onfile' && left !== null && left < 0, dueSoon: status === 'onfile' && left !== null && left >= 0 && left <= 60 };
    });
    // Places to ask for a quote: those that say they serve her profession, then medspa programs.
    var insurers = arr(k.insurers).filter(function (i) { return i.covers.indexOf(role) >= 0 || i.covers.indexOf('medspa_business') >= 0; }).map(function (i) { return { id: i.id, name: i.name, statement: i.statement, url: i.url, checkedOn: i.sources[0].retrievedAt }; });
    var counted = comply.filter(function (c) { return c.status !== 'na'; });
    var complySummary = { total: counted.length, onFile: counted.filter(function (c) { return c.status === 'onfile' && !c.expired; }).length, scopeOpen: comply.filter(function (c) { return c.scope && c.status === 'todo'; }).length, attention: comply.filter(function (c) { return c.expired || c.dueSoon; }).length };

    var events = [];
    areas.forEach(function (a) {
      if (a.done || a.locked) return;
      // Only the area she is working on fills her week. Every other open area
      // shows one target date, so the plan never becomes a wall of tasks.
      if (a.started || (nextArea && nextArea.id === a.id)) {
        a.decisions.forEach(function (x) { if (x.status === 'open') events.push({ date: x.due, title: x.title, kind: 'step', areaId: a.id, ref: x.id, decision: true }); });
        a.steps.forEach(function (x) { if (!x.done && !x.canWait) events.push({ date: x.due, title: x.title, kind: 'step', areaId: a.id, ref: x.id, who: x.who }); });
      }
      events.push({ date: a.target, title: a.name + ' done', kind: 'target', areaId: a.id });
    });
    comply.forEach(function (c) { if (c.status === 'onfile' && c.renews) events.push({ date: c.renews, title: 'Renew: ' + c.title, kind: 'date', ref: c.id }); });
    if (opening) events.push({ date: opening, title: 'Opening day', kind: 'opening' });
    events.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : x.title < y.title ? -1 : 1; });
    /* Is her date realistic? An honest read from what is still open, never a promise. */
    var stillOpen = areas.filter(function (a) { return !a.done; }).length, daysLeft = opening ? daysBetween(asOf, opening) : null;
    var timing = !opening ? { status: 'none', text: 'Set your opening date and we will tell you if it looks realistic.' }
      : daysLeft < stillOpen * 14 ? { status: 'tight', text: 'Your opening date may need to move. ' + stillOpen + ' area' + (stillOpen === 1 ? ' is' : 's are') + ' still open.' }
        : { status: 'ok', text: 'Your date looks reachable at this pace.' };
    var needTotal = areas.reduce(function (n, a) { return n + a.total; }, 0), needDone = areas.reduce(function (n, a) { return n + a.doneCount; }, 0);
    var readiness = { done: needDone, total: needTotal, percent: needTotal ? Math.round(needDone / needTotal * 100) : 0 };
    var weekEnd = addDays(asOf, 7);
    // Until her menu is set, nothing else competes with it on Today.
    var thisWeek = menuFirst ? [] : events.filter(function (e) { return e.kind === 'step' && e.date <= weekEnd; }).slice(0, 5);

    return {
      version: VERSION, knowledgeId: k.id, asOf: asOf, menu: menu, timing: timing, readiness: readiness, startedOn: start, openingDate: opening, openingAssumed: assumed,
      weeksToOpening: opening ? Math.max(0, Math.ceil(daysBetween(asOf, opening) / 7)) : null,
      areas: areas, litCount: areas.filter(function (a) { return a.done; }).length,
      nextAreaId: nextArea ? nextArea.id : '', next: next, blanks: blanks, homeBlanks: homeBlanks, thisWeek: thisWeek, events: events,
      comply: comply, complySummary: complySummary, board: board, official: official, insurers: insurers, practiceName: progress.blanks.practice_name || ''
    };
  }

  /* The copy that may leave her browser: choices, dates and statuses only.
     Her own words (practice name, notes, the name of another provider) stay local. */
  function shareable(raw) {
    var p = normalize(raw);
    Object.keys(p.decisions).forEach(function (k) { delete p.decisions[k].other; });
    Object.keys(p.comply).forEach(function (k) { delete p.comply[k].note; });
    Object.keys(p.steps).forEach(function (k) { delete p.steps[k].who; if (!Object.keys(p.steps[k]).length) delete p.steps[k]; });
    delete p.blanks.practice_name;
    return p;
  }

  /* Progress changes return a new object; the caller saves it. */
  function withProgress(raw, change) { var p = normalize(raw); change(p); return p; }
  function begin(raw, asOf) { return withProgress(raw, function (p) { if (!p.startedOn && isDate(asOf)) p.startedOn = asOf; }); }
  function choose(raw, knowledge, decisionId, optionId, asOf, other) {
    var d = arr(knowledge.decisions).find(function (x) { return x.id === decisionId; });
    if (!d || !isDate(asOf) || !(optionId === 'other' || arr(d.options).some(function (o) { return o.id === optionId; }))) return normalize(raw);
    return withProgress(raw, function (p) { p.decisions[decisionId] = { option: optionId, date: asOf }; if (optionId === 'other' && typeof other === 'string' && other.trim()) p.decisions[decisionId].other = other.trim().slice(0, 80); });
  }
  function reopenDecision(raw, decisionId) { return withProgress(raw, function (p) { delete p.decisions[decisionId]; }); }
  function setStep(raw, knowledge, stepId, done, asOf) {
    if (!arr(knowledge.steps).some(function (s) { return s.id === stepId; })) return normalize(raw);
    return withProgress(raw, function (p) { var s = p.steps[stepId] || {}; s.done = !!done; if (done && isDate(asOf)) s.date = asOf; else delete s.date; p.steps[stepId] = s; });
  }
  function moveStep(raw, knowledge, stepId, due) {
    if (!isDate(due) || !arr(knowledge.steps).some(function (s) { return s.id === stepId; })) return normalize(raw);
    return withProgress(raw, function (p) { var s = p.steps[stepId] || {}; s.due = due; p.steps[stepId] = s; });
  }
  function setBlank(raw, knowledge, blankId, value) {
    var b = arr(knowledge.blanks).find(function (x) { return x.id === blankId; });
    if (!b || typeof value !== 'string') return normalize(raw);
    if (b.type === 'date') return withProgress(raw, function (p) { p.openingDate = isDate(value) ? value : ''; });
    if (b.type === 'text') return withProgress(raw, function (p) { var v = value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60); if (v) p.blanks[blankId] = v; else delete p.blanks[blankId]; });
    if (!arr(b.options).some(function (o) { return o[0] === value; })) return normalize(raw);
    return withProgress(raw, function (p) { p.blanks[blankId] = value; });
  }
  function setComply(raw, knowledge, id, status, renews, note) {
    if (!arr(knowledge.compliance).some(function (c) { return c.id === id; })) return normalize(raw);
    return withProgress(raw, function (p) { var out = { status: ['onfile', 'na'].indexOf(status) >= 0 ? status : 'todo' }; if (isDate(renews)) out.renews = renews; if (typeof note === 'string' && note.trim()) out.note = note.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 120); p.comply[id] = out; });
  }
  function openArea(raw, knowledge, areaId, asOf) {
    if (!isDate(asOf) || !arr(knowledge.areas).some(function (a) { return a.id === areaId; })) return normalize(raw);
    return withProgress(raw, function (p) { if (!p.opened[areaId]) p.opened[areaId] = asOf; });
  }
  /* Who is doing a step. An empty name means she is. Names are her own words and stay on her device. */
  function assignStep(raw, knowledge, stepId, who) {
    if (!arr(knowledge.steps).some(function (s) { return s.id === stepId; })) return normalize(raw);
    var name = typeof who === 'string' ? who.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 50) : '';
    return withProgress(raw, function (p) { var s = p.steps[stepId] || {}; if (name) s.who = name; else delete s.who; if (Object.keys(s).length) p.steps[stepId] = s; else delete p.steps[stepId]; });
  }
  function setMenu(raw, knowledge, serviceId, field, value) {
    if (!arr(knowledge.services).some(function (s) { return s.id === serviceId; }) || !MENU[field] || MENU[field].indexOf(value) < 0) return normalize(raw);
    return withProgress(raw, function (p) { var m = p.menu[serviceId] || {}; m[field] = value; p.menu[serviceId] = m; });
  }
  function requestSetup(raw, knowledge, decisionId) {
    if (!arr(knowledge.decisions).some(function (d) { return d.id === decisionId; })) return normalize(raw);
    return withProgress(raw, function (p) { p.setup[decisionId] = true; });
  }

  /* Her dates as a calendar file she can add to Google, Apple or Outlook. A snapshot:
     it does not update itself, so the app offers it again whenever dates move. */
  function ics(guide) {
    function esc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/[\r\n]+/g, ' ').slice(0, 120); }
    function day(d) { return d.replace(/-/g, ''); }
    var stamp = day(guide.asOf) + 'T000000Z', out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Medspa Milestone//Opening plan//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:My opening plan'];
    arr(guide.events).filter(function (e) { return e.date >= guide.asOf; }).forEach(function (e, i) {
      var uid = (e.ref || e.areaId || e.kind) + '-' + e.kind + '-' + day(e.date) + '@medspamilestone.com';
      out.push('BEGIN:VEVENT', 'UID:' + esc(uid.replace(/[^A-Za-z0-9@.:-]/g, '')), 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + day(e.date), 'DTEND;VALUE=DATE:' + day(addDays(e.date, 1)), 'SUMMARY:' + esc((e.decision ? 'Decide: ' : '') + e.title), 'TRANSP:TRANSPARENT');
      // Renewals warn a month ahead; everything else reminds her that morning.
      out.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), 'TRIGGER:' + (e.kind === 'date' ? '-P30D' : 'PT9H'), 'END:VALARM', 'END:VEVENT');
    });
    out.push('END:VCALENDAR');
    return out.join('\r\n') + '\r\n';
  }

  /* The cost simulator: her own numbers in, monthly overhead and break-even out. Nothing is assumed. */
  function simulate(raw) {
    var r = obj(raw), inputs = {};
    ['rent', 'software', 'insurance', 'other', 'price', 'variable'].forEach(function (key) { var n = Number(r[key]); inputs[key] = Number.isFinite(n) && String(r[key]).trim() !== '' ? Math.min(1000000, Math.max(0, Math.round(n * 100) / 100)) : null; });
    var fixed = ['rent', 'software', 'insurance', 'other'], entered = fixed.filter(function (key) { return inputs[key] !== null; });
    var monthly = entered.reduce(function (n, key) { return n + inputs[key]; }, 0);
    var margin = inputs.price !== null && inputs.variable !== null ? inputs.price - inputs.variable : inputs.price;
    var treatments = entered.length && monthly > 0 && margin !== null && margin > 0 ? Math.ceil(monthly / margin) : null;
    return { inputs: inputs, complete: entered.length === fixed.length, monthly: Math.round(monthly * 100) / 100, annual: Math.round(monthly * 12 * 100) / 100, margin: margin, treatments: treatments, losing: margin !== null && inputs.price !== null && margin <= 0 };
  }

  /* A plain wordmark she can use on day one. Text only; no font files are embedded. */
  function logoSvg(name, palette) {
    var clean = String(name || '').replace(/[<>&"']/g, '').trim().slice(0, 40) || 'Your Practice';
    var colours = arr(palette).length === 4 ? palette : ['#FAF3EA', '#E9D3BC', '#C59A6D', '#4E3B2F'];
    var size = clean.length > 22 ? 40 : clean.length > 14 ? 52 : 64;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="320" viewBox="0 0 800 320" role="img" aria-label="' + clean + '">' +
      '<rect width="800" height="320" fill="' + colours[0] + '"/>' +
      '<text x="400" y="165" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="' + size + '" fill="' + colours[3] + '">' + clean + '</text>' +
      '<text x="400" y="215" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="18" letter-spacing="7" fill="' + colours[2] + '">AESTHETICS</text></svg>';
  }

  return { VERSION: VERSION, emptyProgress: emptyProgress, normalize: normalize, shareable: shareable, evaluate: evaluate, validateKnowledge: validateKnowledge, build: build, begin: begin, choose: choose, reopenDecision: reopenDecision, setStep: setStep, moveStep: moveStep, setBlank: setBlank, setComply: setComply, openArea: openArea, requestSetup: requestSetup, setMenu: setMenu, assignStep: assignStep, simulate: simulate, logoSvg: logoSvg, ics: ics, addDays: addDays, daysBetween: daysBetween, weekday: weekday, isDate: isDate };
});
