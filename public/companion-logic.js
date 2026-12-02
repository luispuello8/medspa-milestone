/* Companion prototype: the small pure helpers behind the screens. No DOM, clock or
   storage. Everything a screen shows is derived here from a guide built by MMGuide. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MMCompanion = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  var WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  function word(n) { return WORDS[n] || String(n); }
  function plural(n, one, many) { return n === 1 ? one : (many || one + 's'); }

  /* The fictional founder the prototype opens with. Her answers are the same shape the
     real assessment saves, so every screen is produced by the real guide content. */
  function sample(asOf, addDays) {
    return {
      v: 1, source: 'sample', firstName: 'Emma',
      answers: { blocker: 'digital', stage: 'planning', services: ['skin', 'micro'], microDevice: 'consider', region: 'Massachusetts', role: 'np', foundation: 'started', location: 'secured', owned: ['linens'], suppliers: 'new', digital: [] },
      guide: { v: 1, startedOn: asOf, openingDate: addDays(asOf, 98) },
      sim: {}
    };
  }

  function greeting(hour) { return hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'; }
  function sky(hour) { return hour >= 18 || hour < 6 ? 'dusk' : 'day'; }

  /* The road as the home screen draws it: her menu, six areas as stairs, and opening day as the star. */
  function road(g) {
    var m = g.menu, menuNext = !!(g.next && g.next.kind === 'menu');
    var stairs = [{ id: 'menu', kind: 'menu', name: 'Vision', state: m.done ? 'lit' : menuNext ? 'next' : 'open', note: m.done ? m.now.length + ' to open with' : 'Build your vision' }];
    var star = null;
    g.areas.forEach(function (a) {
      var item = { id: a.id, kind: 'area', name: a.name, state: a.done ? 'lit' : a.review ? 'review' : a.status === 'next' ? 'next' : a.locked ? 'locked' : 'open', note: a.done ? (a.litNote || 'Done') : a.locked ? 'Opens after ' + a.unlockedBy.join(' and ') : a.doneCount + ' of ' + a.total + ' done' };
      if (a.id === 'opening') star = item; else stairs.push(item);
    });
    var lit = stairs.filter(function (s) { return s.state === 'lit'; }).length;
    return { stairs: stairs, star: star, lit: lit, total: stairs.length };
  }

  /* One companion line under the greeting. Says where she is, never what she failed to do. */
  function headline(g, r) {
    if (g.next && g.next.kind === 'menu') return r.lit ? word(r.lit) + ' ' + plural(r.lit, 'candle') + ' already lit. Let’s choose your menu.' : 'Let’s start with what you’ll offer.';
    if (!g.next) return 'Every candle is lit.';
    var left = r.total - r.lit;
    return word(r.lit) + ' ' + plural(r.lit, 'candle') + ' lit. ' + word(left) + ' to go.';
  }

  function openSteps(area) { return area.steps.filter(function (s) { return !s.done && !s.canWait; }); }
  function minutesLeft(area) { return openSteps(area).reduce(function (n, s) { return n + s.minutes; }, 0); }
  function duration(min) {
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60), m = min % 60;
    return h + ' hr' + (m ? ' ' + m + ' min' : '');
  }

  /* What a choice set in motion: compare the guide before and after it. */
  function diff(before, after) {
    function index(g) { var out = Object.create(null); g.areas.forEach(function (a) { a.steps.forEach(function (s) { out[s.id] = s; }); }); return out; }
    var b = index(before), a = index(after);
    var added = Object.keys(a).filter(function (id) { return !b[id]; }).map(function (id) { return a[id]; });
    var removed = Object.keys(b).filter(function (id) { return !a[id]; }).map(function (id) { return b[id]; });
    var todo = added.filter(function (s) { return !s.done; }).sort(function (x, y) { return x.due < y.due ? -1 : x.due > y.due ? 1 : 0; });
    var ready = added.filter(function (s) { return s.done; });
    var lockedBefore = Object.create(null); before.areas.forEach(function (x) { lockedBefore[x.id] = x.locked; });
    var doneBefore = Object.create(null); before.areas.forEach(function (x) { doneBefore[x.id] = x.done; });
    var ids = function (list) { var o = Object.create(null); list.forEach(function (c) { o[c.id] = c; }); return o; };
    var cb = ids(before.comply), ca = ids(after.comply);
    return {
      added: todo, alreadyDone: ready, removed: removed,
      minutes: todo.reduce(function (n, s) { return n + s.minutes; }, 0),
      first: todo[0] || null,
      unlocked: after.areas.filter(function (x) { return lockedBefore[x.id] && !x.locked; }),
      lit: after.areas.filter(function (x) { return x.done && !doneBefore[x.id]; }),
      paperworkAdded: after.comply.filter(function (c) { return !cb[c.id]; }),
      paperworkRemoved: before.comply.filter(function (c) { return !ca[c.id]; }),
      readiness: { before: before.readiness.percent, after: after.readiness.percent }
    };
  }

  /* Break-even in words she can picture. Arithmetic on her own numbers, nothing assumed. */
  function pace(treatments) {
    if (treatments === null || treatments === undefined) return null;
    var week = Math.ceil(treatments / 4.33);
    return { month: treatments, week: week };
  }
  function shares(inputs) {
    var keys = ['rent', 'software', 'insurance', 'other'], total = keys.reduce(function (n, k) { return n + (inputs[k] || 0); }, 0);
    return keys.map(function (k) { return { key: k, amount: inputs[k], share: total > 0 && inputs[k] ? inputs[k] / total : 0 }; });
  }

  /* Every choice she makes or still has to make, for the Practice shelf. */
  function shelf(g) {
    var out = [];
    g.areas.forEach(function (a) {
      a.decisions.forEach(function (d) {
        var o = d.chosen && d.chosen.option !== 'other' ? d.options.find(function (x) { return x.id === d.chosen.option; }) : null;
        out.push({ id: d.id, area: a.name, question: d.title.replace(/\?$/, ''), label: d.chosen ? d.chosen.label : '', option: o, options: d.options, palette: d.chosen ? d.chosen.palette : [], state: d.status === 'made' ? 'chosen' : d.status === 'settled' ? 'have' : a.locked ? 'later' : 'open' });
      });
    });
    return out;
  }

  /* The road ahead as dated milestones: each open area's target, then opening day.
     Only dates the guide already set. Areas, not tasks, so it never becomes a list of fifty. */
  function ahead(g, n) {
    var byId = Object.create(null); g.areas.forEach(function (a) { byId[a.id] = a; });
    return g.events.filter(function (e) { return e.kind === 'target' || e.kind === 'opening'; }).map(function (e) {
      var a = e.areaId ? byId[e.areaId] : null;
      if (e.kind === 'opening' || (a && a.id === 'opening')) return { kind: 'opening', id: 'opening', date: e.date, name: 'Opening day', done: 0, total: 0, locked: false, late: false };
      return { kind: 'area', id: a.id, date: e.date, name: a.name, done: a.doneCount, total: a.total, locked: !!a.locked, late: e.date < g.asOf };
    }).filter(function (x, i, all) { return all.findIndex(function (y) { return y.id === x.id; }) === i; }).slice(0, n || 4);
  }

  /* The shelf grouped by area, in road order, for the Practice list. */
  function shelfByArea(g) {
    var groups = [];
    shelf(g).forEach(function (s) {
      var last = groups[groups.length - 1];
      if (!last || last.area !== s.area) groups.push(last = { area: s.area, items: [], settled: 0 });
      last.items.push(s);
      if (s.state === 'chosen' || s.state === 'have') last.settled++;
    });
    return groups;
  }

  /* The online copy is her saved snapshot with the guide progress replaced. Nothing else changes. */
  function sameFounder(remote, mine) { var a = remote || {}, b = mine || {}, list = function (x) { return JSON.stringify((x || []).slice().sort()); }; return a.role === b.role && a.region === b.region && list(a.services) === list(b.services); }
  function hasProgress(guide) { var p = guide || {}; return ['decisions', 'steps', 'menu', 'buy', 'comply', 'compare', 'collect', 'offerings'].some(function (k) { return p[k] && Object.keys(p[k]).length > 0; }) || (p.spaces || []).length > 0 || typeof p.capital === 'number'; }
  function mergeOnline(snapshot, shareableGuide) { var out = JSON.parse(JSON.stringify(snapshot)); out.work = out.work || {}; out.work.guide = JSON.parse(JSON.stringify(shareableGuide)); return out; }

  /* Her dates in one list: steps, decisions, milestones, renewals, opening day and expected deliveries. */
  function agenda(g) {
    var items = g.events.map(function (e) { return { date: e.date, title: e.kind === 'target' ? 'Aim to finish ' + e.title.replace(/ done$/, '').toLowerCase() : (e.decision ? 'Decide: ' : '') + e.title, kind: e.kind === 'step' ? (e.decision ? 'decision' : 'step') : e.kind === 'target' ? 'milestone' : e.kind === 'date' ? 'renewal' : 'opening', areaId: e.areaId || '', ref: e.ref || '' }; });
    g.shop.needs.forEach(function (n) { if (n.buy && n.buy.eta && (n.state === 'ordered' || n.state === 'quoted')) items.push({ date: n.buy.eta, title: (n.state === 'ordered' ? 'Delivery: ' : 'Delivery if you order now: ') + n.title.toLowerCase(), kind: 'delivery', areaId: '', ref: n.id }); });
    return items.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
  }

  return { sameFounder: sameFounder, hasProgress: hasProgress, mergeOnline: mergeOnline, agenda: agenda, word: word, plural: plural, sample: sample, greeting: greeting, sky: sky, road: road, headline: headline, openSteps: openSteps, minutesLeft: minutesLeft, duration: duration, diff: diff, pace: pace, shares: shares, shelf: shelf, ahead: ahead, shelfByArea: shelfByArea };
});
