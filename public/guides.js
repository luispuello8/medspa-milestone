/* The Decision Library page script (Build 207): the app demos, printing the checklist, the contents list and
   the guide events. Everything works without it except the demos. It reports only names: which guide, which
   demo, which button. Never a number she typed. Events (docs/marketing/analytics.md): guide_view, demo_start,
   demo_interaction, demo_complete, related_guide_click, guide_cta_click, guide_video_play, guide_video_end, guide_read_end. */
(function (root) {
  'use strict';
  var Demos = {
    // Cash out the door for one suite after `months` months: deposit, setup and that many months of rent.
    cash: function (s, months) { return Demos.cents(s.deposit + s.equipment + s.rent * months); },
    // Whole cents, and cents show when there are any, so the number and the answer under it always agree (Build 361).
    cents: function (n) { return Math.round(n * 100) / 100 || 0; },
    usd: function (n) { var c = Demos.cents(n); return '$' + c.toLocaleString('en-US', c % 1 === 0 ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
    // Her words dropped into a sentence. Empty until every blank is filled (Build 361).
    fill: function (line, words) {
      if (!words.length || words.some(function (w) { return !w.trim(); })) return '';
      return line.replace(/\{(\d)\}/g, function (m, k) { return (words[k - 1] || '').trim().replace(/[.\s]+$/, ''); });
    },
    // A date some days before her opening day, and the line under the ten questions (Build 363).
    countBack: function (day, days) {
      var t = Date.parse(day + 'T00:00:00Z');
      return isNaN(t) ? '' : new Date(t - days * 864e5).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
    },
    dayLine: function (day, today) {
      var n = Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 864e5);
      if (isNaN(n)) return '';
      if (n < 1) return 'Pick a day that is still ahead of you.';
      return 'That is ' + n + (n === 1 ? ' day' : ' days') + ' from today.' + (n < 90 ? ' It is less than 90, so some dates have passed. Try a later day, or do those steps first.' : '');
    },
    checkLine: function (yes, not, total) {
      if (yes + not < total) return (yes + not) + ' of ' + total + ' answered.';
      return 'You answered all ' + total + ' questions.';
    },
    things: function (n, what) { return n + (n === 1 ? ' thing ' : ' things ') + what; },
    // One month in one room, and when a machine earns back its price (Build 364).
    month: function (s) {
      var other = s.insurance + s.software + s.other, c = Demos.cover({ rent: s.rent, unit: s.unit, price: s.price, product: s.product, bills: other }), fee = s.price > 0 ? Demos.cents(s.price * 0.026 + 0.15) : 0;
      var empty = Demos.cents(c.month + s.insurance + s.software + s.other), bills = Demos.cents(empty + s.visits * (s.product + fee));
      return { empty: empty, bills: bills, sales: Demos.cents(s.visits * s.price), left: Demos.cents(s.visits * s.price - bills), each: Demos.cents(s.price - s.product - fee), cover: c.all };
    },
    monthLine: function (r) {
      return r.cover === null ? 'This price does not cover the product and the card fee yet.' :
        'It takes ' + r.cover + (r.cover === 1 ? ' visit' : ' visits') + ' to cover these bills. Each one after that leaves ' + Demos.usd(r.each) + '.';
    },
    payback: function (s) {
      function up(n) { return Math.ceil(n - 1e-9); }
      var n = s.extra > 0 ? up(s.cost / s.extra) : null;
      return { visits: n, months: n !== null && s.booked > 0 ? up(n / s.booked) : null };
    },
    paybackLine: function (r, s) {
      return r.visits === null ? 'Add the extra money each treatment leaves you.' : r.months === null ? 'Add how many you expect to book each month.' :
        'At ' + s.booked.toLocaleString('en-US') + ' a month, it takes ' + r.months.toLocaleString('en-US') + (r.months === 1 ? ' month' : ' months') + ' to earn back ' + Demos.usd(s.cost) + '.';
    },
    verdict: function (a, b, months) {
      var span = months + (months === 1 ? ' month' : ' months');
      if (a === b) return 'Both suites take the same cash over ' + span + '.';
      return 'Suite ' + (a < b ? 'A' : 'B') + ' takes ' + Demos.usd(Math.abs(a - b)) + ' less cash over ' + span + '.';
    },
    // One shelf for two facials: a bottle used in both is bought once (Build 287).
    basket: function (items) {
      var a = 0, b = 0, order = 0;
      items.forEach(function (i) { if (i.a) a += i.price; if (i.b) b += i.price; if (i.a || i.b) order += i.price; });
      return { a: Demos.cents(a), b: Demos.cents(b), order: Demos.cents(order), twice: Demos.cents(a + b - order) };
    },
    basketLine: function (r, budget) {
      return (r.order > budget ? 'This order is ' + Demos.usd(r.order - budget) + ' over your ' + Demos.usd(budget) + '.' : 'You keep ' + Demos.usd(budget - r.order) + ' of your ' + Demos.usd(budget) + '.') +
        (r.twice ? ' Sharing bottles keeps ' + Demos.usd(r.twice) + ' from being counted twice.' : ' No bottle is shared yet.');
    },
    // Visits that cover the rent, and what leaving a lease early could cost (Build 290). Same math as guides-demos.mjs.
    cover: function (s) {
      var month = s.unit === 'week' ? s.rent * 52 / 12 : s.rent, left = s.price - s.product - (s.price > 0 ? s.price * 0.026 + 0.15 : 0);
      function up(n) { return Math.ceil(n - 1e-9); }
      return { month: month, left: left, rent: left > 0 ? up(month / left) : null, all: left > 0 ? up((month + s.bills) / left) : null };
    },
    coverLine: function (r) {
      return r.rent === null ? 'This price does not cover the product and the card fee yet.' :
        'Each visit leaves $' + r.left.toFixed(2) + ' after product and the card fee. Rent takes about ' + Math.max(r.rent ? 1 : 0, Math.round(r.rent * 12 / 52)) + ' a week.';
    },
    exit: function (s) { return { found: Demos.cents(s.rent * Math.min(s.refill, s.months) + s.fee + s.setup), empty: Demos.cents(s.rent * s.months + s.setup) }; },
    exitLine: function (r) { return r.empty > r.found ? 'In this example, a new renter takes ' + Demos.usd(r.empty - r.found) + ' off the cost.' : 'In this example, a new renter does not lower the cost. Look at the exit fee.'; },
    // What is left of her savings after the deposit and the first month's rent, then after one more cost (Build 359).
    signed: function (n) { return (n < 0 ? '-' : '') + Demos.usd(Math.abs(n)); },
    leftOver: function (s) {
      var left = Demos.cents(s.savings - s.deposit - s.rent), rest = Demos.cents(left - (s.cost || 0)), months = s.rent > 0 && rest > 0 ? Math.floor(rest / s.rent + 1e-9) : 0;
      return { left: left, rest: rest, months: months, spare: rest > 0 ? Demos.cents(rest - months * (s.rent > 0 ? s.rent : 0)) : 0 };
    },
    leftOverLine: function (r, s) {
      if (r.rest < 0) return 'You would be ' + Demos.usd(-r.rest) + ' short.';
      if (!(s.rent > 0)) return 'You would have ' + Demos.usd(r.rest) + ' left.';
      if (r.months === 0) return Demos.usd(r.rest) + ' is less than one more month of rent.';
      return Demos.usd(r.rest) + ' is ' + r.months + ' more ' + (r.months === 1 ? 'month' : 'months') + ' of rent' + (r.spare > 0 ? ', with ' + Demos.usd(r.spare) + ' over.' : '.');
    },
    // What she sends her rep: names only, never the prices she typed.
    repList: function (names) {
      return 'Hi! I am pricing my first skincare order. Could you quote each of these?\n\n' + names.map(function (n) { return '- ' + n; }).join('\n') +
        '\n\nFor each one, please tell me the professional size, about how many visits it covers, and how long it lasts after opening.\n\nIs there a minimum for my first order or for reorders? What would I pay, with shipping, to reorder just one item? Do I need training before I can order?\n\nThank you!';
    }
  };
  root.MMGuideDemos = Demos;
  if (typeof document === 'undefined') return;

  var article = document.querySelector('[data-guide]');
  var guide = article ? article.getAttribute('data-guide') : '';
  function track(name, data) {
    var d = { guide: guide };
    if (data) for (var k in data) d[k] = data[k];
    if (root.mmTrack) root.mmTrack(name, d);
  }
  if (guide) {
    if (root.mmTrack) track('guide_view');
    else root.addEventListener('load', function () { track('guide_view'); });
  }

  // Build 354: a film in a guide. If its file cannot load, say so and open its words. Count the first play,
  // and (Build 359) the first time it plays to its end. Nothing else.
  Array.prototype.forEach.call(document.querySelectorAll('.g-video'), function (fig) {
    var video = fig.querySelector('video'), source = fig.querySelector('source'), off = fig.querySelector('.g-video-off'), read = fig.querySelector('details');
    if (!video) return;
    var played = false;
    function fail() { if (off) off.hidden = false; if (read) read.open = true; }
    video.addEventListener('error', fail);
    if (source) source.addEventListener('error', fail);
    video.addEventListener('play', function () { if (!played) { played = true; track('guide_video_play'); } });
    var ended = false;
    video.addEventListener('ended', function () { if (!ended) { ended = true; track('guide_video_end'); } });
  });

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var cta = t.closest && t.closest('[data-guide-cta]');
    if (cta) track('guide_cta_click', { place: cta.getAttribute('data-guide-cta') });
    // Build 346: a tap on one of Luis's social icons. Only the network and where the icon sits are sent.
    var soc = t.closest && t.closest('[data-guide-social]');
    if (soc) track('guide_social_click', { network: soc.getAttribute('data-guide-social'), place: soc.getAttribute('data-place') });
    var rel = t.closest && t.closest('[data-rel-guide]');
    if (rel && guide) track('related_guide_click', { to: rel.getAttribute('data-rel-guide') });
    var inner = t.closest && t.closest('[data-guide-link]');
    if (inner && guide) track('related_guide_click', { to: inner.getAttribute('data-guide-link'), place: inner.closest('.g-next') ? 'next' : 'text' });
    if (t.closest && t.closest('[data-print]')) {
      document.body.classList.add('print-checklist');
      track('demo_interaction', { demo: 'checklist', action: 'print' });
      root.print();
      setTimeout(function () { document.body.classList.remove('print-checklist'); }, 500);
    }
  });

  // A demo counts as started on the first tap or keystroke inside it.
  var started = {};
  function begin(id) { if (!started[id]) { started[id] = 1; track('demo_start', { demo: id }); } }

  // What she knows now: the closing line of an exercise shows once she has used it (Build 361).
  function finished(box) { var p = box.querySelector('[data-done]'), k = box.querySelector('[data-save]'); if (p && p.textContent) p.hidden = false; if (k) k.hidden = false; }

  // Build 364: save what she made. The words are put together here, on her device, and go only where she sends them:
  // the phone's own share sheet, a text file on a computer, or a copy. Only that Save was tapped is counted.
  function made(box, id) {
    function text(sel) { var e = box.querySelector(sel); return e ? e.textContent : ''; }
    function val(k) { var e = box.querySelector('[data-num="' + k + '"]'); return e ? e.value : ''; }
    var out = [];
    if (id === 'count-back') {
      out.push('My opening timeline', '');
      Array.prototype.forEach.call(box.querySelectorAll('.g-dates li'), function (li) { out.push(li.querySelector('b').textContent + ': ' + li.querySelector('span').textContent); });
    } else if (id === 'ten-check') {
      out.push('My next steps', '', 'This week: ' + text('[data-ten-next]'));
      var rest = [];
      Array.prototype.forEach.call(box.querySelectorAll('[data-ten]'), function (li) { if (li.querySelector('[data-ans="not"][aria-pressed="true"]')) rest.push('- ' + li.querySelector('p').textContent + ' ' + li.querySelector('[data-ten-say]').textContent); });
      if (rest.length) out.push('', 'To work through:', rest.join('\n'));
    } else if (id === 'month-bills') {
      out.push('My monthly budget', '', 'Rent: $' + val('rent') + ' every ' + box.querySelector('[data-unit][aria-pressed="true"]').getAttribute('data-unit'), 'Insurance: $' + val('insurance'), 'Booking software: $' + val('software'), 'Laundry, phone and the rest: $' + val('other'), 'Price of one facial: $' + val('price'), 'Product per facial: $' + val('product'), 'Facials this month: ' + val('visits'), '',
        'All my bills: ' + text('[data-month="bills"]'), 'What is left, before taxes and my pay: ' + text('[data-month="left"]'), 'An empty month still costs: ' + text('[data-month="empty"]'));
    } else {
      out.push('My machine numbers', '', 'Machine: $' + val('cost'), 'Extra from each treatment: $' + val('extra'), 'Booked each month: ' + val('booked'), 'Treatments to earn it back: ' + text('[data-pay="visits"]'), 'Months to earn it back: ' + text('[data-pay="months"]'));
    }
    return out.concat('', 'Made at medspamilestone.com/guides').join('\n');
  }
  Array.prototype.forEach.call(document.querySelectorAll('.g-demo [data-save]'), function (btn) {
    var box = btn.closest('.g-demo'), id = box.getAttribute('data-demo'), said = box.querySelector('[data-saved]');
    btn.addEventListener('click', function () {
      var words = made(box, id), title = words.split('\n')[0], phone = root.matchMedia && root.matchMedia('(pointer: coarse)').matches;
      track('demo_interaction', { demo: id, action: 'save' });
      function copy() {
        if (!navigator.clipboard) { said.textContent = 'Take a screenshot to keep it.'; return; }
        navigator.clipboard.writeText(words).then(function () { said.textContent = 'Copied. Paste it into your notes.'; }, function () { said.textContent = 'Take a screenshot to keep it.'; });
      }
      if (phone && navigator.share) { navigator.share({ title: title, text: words }).then(function () { said.textContent = 'Done. It is where you sent it.'; }, function (e) { if (!e || e.name !== 'AbortError') copy(); }); return; }
      if (phone) { copy(); return; }
      var a = document.createElement('a'), url = URL.createObjectURL(new Blob([words], { type: 'text/plain' }));
      a.href = url; a.download = title.toLowerCase().replace(/ /g, '-') + '.txt'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      said.textContent = 'Saved to your downloads.';
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.g-demo'), function (box) {
    if (/^(my-line|count-back|ten-check)$/.test(box.getAttribute('data-demo'))) return;
    box.addEventListener('change', function () { finished(box); });
    box.addEventListener('click', function (ev) { if (ev.target.closest('[data-unit],[data-months],[data-in]')) finished(box); });
  });

  // my-line: a small exercise in words. Only that it was used is counted, never a word she typed.
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="my-line"]'), function (box) {
    var fields = box.querySelectorAll('[data-word]'), line = box.querySelector('[data-line]'), full = false;
    box.addEventListener('input', function () {
      begin('my-line');
      var words = Array.prototype.map.call(fields, function (el) { return el.value; }), said = line ? Demos.fill(line.getAttribute('data-line'), words) : '';
      if (line) { line.textContent = said; line.hidden = !said; }
    });
    box.addEventListener('change', function () {
      var all = fields.length && Array.prototype.every.call(fields, function (el) { return el.value.trim(); });
      if (!all) return;
      finished(box);
      if (!full) { full = true; track('demo_complete', { demo: 'my-line' }); }
    });
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-pick]');
      if (!b) return;
      begin('my-line');
      Array.prototype.forEach.call(box.querySelectorAll('[data-pick]'), function (x) {
        x.setAttribute('aria-pressed', String(x === b));
        box.querySelector('[data-pick-say="' + x.getAttribute('data-pick') + '"]').hidden = x !== b;
      });
      finished(box);
      if (!full) { full = true; track('demo_complete', { demo: 'my-line' }); }
    });
  });

  // count-back: her day, and the date for each step before it. The day she picks is never sent.
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="count-back"]'), function (box) {
    var input = box.querySelector('[data-day]'), line = box.querySelector('[data-day-line]'), full = false;
    input.addEventListener('change', function () {
      if (!input.value) return;
      begin('count-back');
      Array.prototype.forEach.call(box.querySelectorAll('[data-back]'), function (b) { b.textContent = Demos.countBack(input.value, +b.getAttribute('data-back')); });
      var d = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; };
      line.textContent = Demos.dayLine(input.value, d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate())); line.hidden = !line.textContent;
      finished(box);
      if (!full) { full = true; track('demo_complete', { demo: 'count-back' }); }
    });
  });

  // ten-check: yes or not yet. Only that it was used is counted, never an answer.
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="ten-check"]'), function (box) {
    var total = box.querySelectorAll('[data-ten]').length, full = false;
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-ans]');
      if (!b) return;
      begin('ten-check');
      var li = b.closest('[data-ten]');
      Array.prototype.forEach.call(li.querySelectorAll('[data-ans]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      li.querySelector('[data-ten-say]').hidden = b.getAttribute('data-ans') !== 'not';
      var yes = box.querySelectorAll('[data-ans="yes"][aria-pressed="true"]').length, not = box.querySelectorAll('[data-ans="not"][aria-pressed="true"]').length;
      box.querySelector('[data-ten-line]').textContent = Demos.checkLine(yes, not, total);
      if (yes + not < total) return;
      var first = box.querySelector('[data-ans="not"][aria-pressed="true"]'), end = box.querySelector('[data-ten-end]');
      box.querySelector('[data-ten-yes]').textContent = Demos.things(yes, 'you’ve figured out.');
      box.querySelector('[data-ten-not]').textContent = Demos.things(not, 'to work through.');
      box.querySelector('[data-ten-next]').textContent = first ? first.closest('[data-ten]').querySelector('[data-ten-say]').textContent : 'Tour a room, get a quote or review your opening budget.';
      end.hidden = false;
      finished(box);
      if (!full) { full = true; track('demo_complete', { demo: 'ten-check' }); }
    });
  });

  // suite-tour: the app's tour questions, one open at a time.
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="suite-tour"]'), function (box) {
    box.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-tour-answer]');
      if (!btn) return;
      begin('suite-tour');
      var q = btn.closest('.sim-q');
      q.classList.remove('open'); q.classList.add('done');
      q.querySelector('.sim-qa').textContent = btn.textContent + ' · Asked ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      var qs = box.querySelectorAll('.sim-q'), done = 0, next = null;
      Array.prototype.forEach.call(qs, function (x) { if (x.classList.contains('done')) done++; else if (!next) next = x; });
      if (next) { next.classList.add('open'); var first = next.querySelector('button'); if (first && ev.detail === 0) first.focus(); }
      box.querySelector('[data-tour-count]').textContent = done + ' of ' + qs.length + ' answered';
      track('demo_interaction', { demo: 'suite-tour', step: done });
      if (!next) {
        box.querySelector('[data-tour-msg]').textContent = 'Every answer is saved with its date. Your money plan changes only when you choose this suite.';
        track('demo_complete', { demo: 'suite-tour' });
      }
    });
  });

  // suite-compare: two suites, her numbers.
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="suite-compare"]'), function (box) {
    var months = Number((box.querySelector('[data-months][aria-pressed="true"]') || {}).getAttribute ? box.querySelector('[data-months][aria-pressed="true"]').getAttribute('data-months') : 6);
    var touched = 0;
    function num(el) { var n = Number(String(el.value).replace(/[^0-9.]/g, '')); return isFinite(n) ? Math.min(n, 10000000) : 0; }
    function read(k) {
      var s = { rent: 0, deposit: 0, equipment: 0 };
      Array.prototype.forEach.call(box.querySelectorAll('input[data-suite="' + k + '"]'), function (el) { s[el.getAttribute('data-key')] = num(el); });
      return s;
    }
    function draw() {
      var A = read('A'), B = read('B'), a = Demos.cash(A, months), b = Demos.cash(B, months);
      box.querySelector('[data-movein="A"]').textContent = Demos.usd(Demos.cash(A, 1));
      box.querySelector('[data-movein="B"]').textContent = Demos.usd(Demos.cash(B, 1));
      box.querySelector('[data-out="A"]').textContent = Demos.usd(a);
      box.querySelector('[data-out="B"]').textContent = Demos.usd(b);
      box.querySelector('[data-verdict]').textContent = Demos.verdict(a, b, months);
    }
    box.addEventListener('input', function (ev) {
      if (!ev.target.matches('input')) return;
      begin('suite-compare'); draw();
    });
    box.addEventListener('change', function (ev) {
      if (!ev.target.matches('input')) return;
      var n = num(ev.target); ev.target.value = n.toLocaleString('en-US');
      touched++;
      track('demo_interaction', { demo: 'suite-compare', action: 'number' });
      if (touched === 3) track('demo_complete', { demo: 'suite-compare' });
    });
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-months]');
      if (!b) return;
      begin('suite-compare');
      months = Number(b.getAttribute('data-months'));
      Array.prototype.forEach.call(box.querySelectorAll('[data-months]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      track('demo_interaction', { demo: 'suite-compare', action: 'months', months: months });
      draw();
    });
  });

  // app-steps: real app pictures. She taps the glowing spot, or a step in the list (Build 287).
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="app-steps"]'), function (box) {
    var pics = box.querySelectorAll('[data-pic]'), steps = box.querySelectorAll('[data-step]'), at = 0, seen = { 0: 1 }, finished = false;
    function load() { Array.prototype.forEach.call(box.querySelectorAll('img[loading]'), function (i) { i.removeAttribute('loading'); }); }
    // The other pictures load as the demo comes near, so a tap never shows an empty phone.
    if ('IntersectionObserver' in root) {
      var near = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { load(); near.disconnect(); } }, { rootMargin: '600px 0px' });
      near.observe(box);
    }
    var want = 0;
    function go(n, focus) {
      var img = pics[n].querySelector('img'), done = false, mine = ++want;
      function ready() { if (!done && mine === want) { done = true; show(n, focus); } }
      load();
      if (img && img.decode) { img.decode().then(ready, ready); setTimeout(ready, 1200); } else ready();
    }
    function show(n, focus) {
      at = n; seen[n] = 1;
      Array.prototype.forEach.call(pics, function (p, i) { p.hidden = i !== n; });
      Array.prototype.forEach.call(steps, function (s, i) {
        s.parentNode.classList.toggle('on', i === n); s.parentNode.classList.toggle('seen', !!seen[i] && i !== n);
        if (i === n) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
      });
      if (focus) (pics[n].querySelector('.g-hot') || steps[n]).focus();
      track('demo_interaction', { demo: 'app-steps', step: n + 1 });
      if (!finished && Object.keys(seen).length === steps.length) { finished = true; track('demo_complete', { demo: 'app-steps' }); }
    }
    box.addEventListener('click', function (ev) {
      var hot = ev.target.closest('[data-step-next]'), s = ev.target.closest('[data-step]');
      if (!hot && !s) return;
      begin('app-steps');
      go(hot ? at + 1 : Number(s.getAttribute('data-step')), !!hot && ev.detail === 0);
    });
  });

  // facial-basket: two facials, one shelf, her quotes (Build 287).
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="facial-basket"]'), function (box) {
    var list = box.querySelector('[data-items]'), touched = 0;
    function num(el) { var n = Number(String(el.value).replace(/[^0-9.]/g, '')); return isFinite(n) ? Math.min(n, 1000000) : 0; }
    function rows() {
      return Array.prototype.map.call(list.children, function (li) {
        return { name: li.querySelector('[data-name]').value.trim(), price: num(li.querySelector('[data-price]')), a: li.querySelector('[data-in="a"]').getAttribute('aria-pressed') === 'true', b: li.querySelector('[data-in="b"]').getAttribute('aria-pressed') === 'true' };
      });
    }
    function draw() {
      var items = rows(), r = Demos.basket(items);
      items.forEach(function (i, n) { list.children[n].querySelector('.g-later').hidden = i.a || i.b; });
      box.querySelector('[data-two]').textContent = Demos.usd(r.a + r.b);
      box.querySelector('[data-order]').textContent = Demos.usd(r.order);
      box.querySelector('[data-basket-line]').textContent = Demos.basketLine(r, num(box.querySelector('[data-budget]')));
    }
    function did(action) {
      begin('facial-basket'); touched++;
      track('demo_interaction', { demo: 'facial-basket', action: action });
      if (touched === 3) track('demo_complete', { demo: 'facial-basket' });
    }
    box.addEventListener('input', function () { begin('facial-basket'); draw(); });
    box.addEventListener('change', function (ev) {
      if (ev.target.matches('[data-budget]')) ev.target.value = num(ev.target).toLocaleString('en-US');
      if (ev.target.matches('[data-price]')) ev.target.value = String(num(ev.target));
      did(ev.target.matches('[data-name]') ? 'name' : 'number');
    });
    box.addEventListener('click', function (ev) {
      var chip = ev.target.closest('[data-in]');
      if (chip) { chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true')); draw(); did('facial'); return; }
      if (ev.target.closest('[data-add]')) {
        var li = list.children[0].cloneNode(true), name = li.querySelector('[data-name]');
        name.value = ''; name.placeholder = 'Product name'; li.querySelector('[data-price]').value = '0';
        Array.prototype.forEach.call(li.querySelectorAll('[data-in]'), function (b) { b.setAttribute('aria-pressed', 'false'); });
        list.appendChild(li); draw(); name.focus(); did('add');
        if (list.children.length >= 20) box.querySelector('[data-add]').hidden = true;
        return;
      }
      if (ev.target.closest('[data-copy]')) {
        var said = box.querySelector('[data-copied]'), names = rows().filter(function (i) { return (i.a || i.b) && i.name; }).map(function (i) { return i.name; });
        if (!names.length) { said.textContent = 'Tap a facial for at least one product first.'; return; }
        var text = Demos.repList(names), done = function (ok) { said.textContent = ok ? 'Copied. Paste it in an email or text to your rep.' : 'Your browser did not let us copy. Use the message below.'; };
        did('copy');
        if (root.navigator.clipboard && root.navigator.clipboard.writeText) root.navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        else done(false);
      }
    });
  });

  // rent-cover and lease-exit: a few number boxes and two answers (Build 290). left-over: the same boxes, one answer (Build 359).
  ['rent-cover', 'month-bills', 'machine-payback', 'lease-exit', 'left-over'].forEach(function (id) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-demo="' + id + '"]'), function (box) {
      var touched = 0;
      function num(el) { var n = Number(String(el.value).replace(/[^0-9.]/g, '')); return isFinite(n) ? Math.min(n, 1000000) : 0; }
      function draw() {
        var s = {}, r;
        Array.prototype.forEach.call(box.querySelectorAll('[data-num]'), function (el) { s[el.getAttribute('data-num')] = num(el); });
        if (id === 'rent-cover') {
          s.unit = box.querySelector('[data-unit][aria-pressed="true"]').getAttribute('data-unit'); r = Demos.cover(s);
          box.querySelector('[data-cover="rent"]').textContent = r.rent === null ? 'None yet' : r.rent.toLocaleString('en-US');
          box.querySelector('[data-cover="all"]').textContent = r.all === null ? 'None yet' : r.all.toLocaleString('en-US');
          box.querySelector('[data-cover-line]').textContent = Demos.coverLine(r);
        } else if (id === 'month-bills') {
          s.unit = box.querySelector('[data-unit][aria-pressed="true"]').getAttribute('data-unit'); r = Demos.month(s);
          box.querySelector('[data-month="left"]').textContent = Demos.signed(r.left);
          box.querySelector('[data-month="bills"]').textContent = Demos.usd(r.bills);
          box.querySelector('[data-month="empty"]').textContent = Demos.usd(r.empty);
          box.querySelector('[data-month-line]').textContent = Demos.monthLine(r);
        } else if (id === 'machine-payback') {
          r = Demos.payback(s);
          box.querySelector('[data-pay="visits"]').textContent = r.visits === null ? 'None yet' : r.visits.toLocaleString('en-US');
          box.querySelector('[data-pay="months"]').textContent = r.months === null ? 'None yet' : r.months.toLocaleString('en-US');
          box.querySelector('[data-pay-line]').textContent = Demos.paybackLine(r, s);
        } else if (id === 'left-over') {
          r = Demos.leftOver(s);
          box.querySelector('[data-left="left"]').textContent = Demos.signed(r.left);
          box.querySelector('[data-left-line]').textContent = Demos.leftOverLine(r, s);
        } else {
          r = Demos.exit(s);
          box.querySelector('[data-exit="found"]').textContent = Demos.usd(r.found);
          box.querySelector('[data-exit="empty"]').textContent = Demos.usd(r.empty);
          box.querySelector('[data-exit-line]').textContent = Demos.exitLine(r);
        }
      }
      function did(action) { begin(id); touched++; track('demo_interaction', { demo: id, action: action }); if (touched === 3) track('demo_complete', { demo: id }); }
      box.addEventListener('input', function () { begin(id); draw(); });
      box.addEventListener('change', function (ev) {
        if (!ev.target.hasAttribute('data-num')) return;   // the name of her cost is words: it stays as she typed it, and is never sent
        ev.target.value = num(ev.target).toLocaleString('en-US'); did('number');
      });
      box.addEventListener('click', function (ev) {
        var u = ev.target.closest('[data-unit]');
        if (!u) return;
        Array.prototype.forEach.call(box.querySelectorAll('[data-unit]'), function (x) { x.setAttribute('aria-pressed', String(x === u)); });
        draw(); did('unit');
      });
    });
  });

  // Build 359: she reached the end of the words. Counted once per page view, when the last paragraph comes into view.
  var words = document.querySelector('.g-body');
  if (guide && words && 'IntersectionObserver' in root) {
    var paras = words.querySelectorAll(':scope > p'), lastP = paras[paras.length - 1];
    if (lastP) {
      var endIo = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { endIo.disconnect(); track('guide_read_end'); }
      }, { threshold: 0.5 });
      endIo.observe(lastP);
    }
  }

  // Contents: closed on a phone, and the current section is marked as she reads.
  var toc = document.querySelector('.g-toc details');
  if (toc && root.matchMedia && root.matchMedia('(max-width:1099px)').matches) toc.open = false;
  if (toc) toc.addEventListener('click', function (ev) { if (ev.target.closest('a') && root.matchMedia('(max-width:1099px)').matches) toc.open = false; });
  var links = document.querySelectorAll('.g-toc a');
  if (links.length && 'IntersectionObserver' in root) {
    var byId = {};
    Array.prototype.forEach.call(links, function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Array.prototype.forEach.call(links, function (a) { a.classList.remove('on'); a.removeAttribute('aria-current'); });
        var a = byId[e.target.id]; if (a) { a.classList.add('on'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    Object.keys(byId).forEach(function (id) { var h = document.getElementById(id); if (h) io.observe(h); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
