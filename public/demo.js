/* Medspa Milestone demo: one sample practice (Willow Aesthetics), four scenarios, one shared sample plan.
 * Everything stays in this browser. Nothing is sent, bought or applied for. Rules here are illustrative. */
(function () {
  'use strict';
  var KEY = 'mm-demo-plan-v1';

  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function rentTotals(a) {
    var A = (+a.rentA || 0) + (+a.feesA || 0), B = (+a.rentB || 0) + (+a.feesB || 0);
    return { A: A, B: B, diffYear: Math.abs(A - B) * 12, cheaper: A === B ? '' : (A < B ? 'A' : 'B') };
  }
  function rentSentence(a) {
    var t = rentTotals(a);
    if (!t.A && !t.B) return 'Enter the rent for each space to compare.';
    if (!t.cheaper) return 'Both spaces cost the same: ' + money(t.A) + ' a month.';
    return 'Space ' + t.cheaper + ' costs ' + money(t.diffYear) + ' less per year. Before choosing it, check that it doesn’t need more build-out to make up the difference.';
  }

  var PURCHASE_ITEMS = [
    { id: 'light', label: 'Bright, adjustable task lighting', why: 'You can’t treat what you can’t see clearly.' },
    { id: 'stool', label: 'Practitioner stool with adjustable height', why: 'Protects your back through a full day of treatments.' },
    { id: 'trolley', label: 'Trolley with locking drawers', why: 'Keeps supplies within reach and secured between clients.' },
    { id: 'linens', label: 'Linens and covers for two days of clients', why: 'So laundry never decides your schedule.' },
    { id: 'storage', label: 'Closed storage', why: 'Keeps supplies off counters and the room easy to clean.' },
    { id: 'safety', label: 'Clinical safety supplies', why: 'Buy these only through an authorized clinical supplier.' }
  ];
  var SUPPLIER_PREP = [
    { id: 'contact', label: 'Business name, address and contact details' },
    { id: 'license', label: 'Professional license number and state' },
    { id: 'director', label: 'Supervising or medical director arrangement, where your state requires one', clinical: true },
    { id: 'entity', label: 'Business registration and tax ID (have them ready; never upload them here)' },
    { id: 'ship', label: 'A shipping address that can receive deliveries during business hours' }
  ];

  var SCENARIOS = [
    {
      id: 'location', nav: 'Location', title: 'I need to find a location.', sub: 'Before you commit to a lease.',
      proof: 'We help you avoid expensive mistakes.',
      intro: 'Willow is looking at a space. Answer three questions about it, then compare it with a second space.',
      questions: [
        { id: 'type', q: 'What kind of space is it?', options: [
          { v: 'medical', label: 'Medical office suite', sub: 'Built for clinical use' },
          { v: 'salon', label: 'Salon suite', sub: 'A room inside a shared building' },
          { v: 'retail', label: 'Retail storefront', sub: 'Street-facing shop' } ] },
        { id: 'use', q: 'Has the landlord confirmed, in writing, that medical aesthetic services are allowed?', options: [
          { v: 'written', label: 'Yes, in writing' },
          { v: 'verbal', label: 'Only verbally' },
          { v: 'no', label: 'I haven’t asked yet' } ] },
        { id: 'sink', q: 'Is there a sink in the treatment room?', options: [
          { v: 'yes', label: 'Yes' }, { v: 'no', label: 'No' }, { v: 'unsure', label: 'Not sure' } ] }
      ],
      defaults: { rentA: 2400, feesA: 350, rentB: 2950, feesB: 150 },
      decide: function (a) {
        var steps = [], why = [], headline;
        if (a.use !== 'written') {
          headline = 'Don’t sign yet. Get the permitted use in writing first.';
          why.push(a.use === 'verbal' ? 'A verbal yes can disappear when the lease is drafted. The lease or a signed letter is what counts.' : 'Many leases limit what a space can be used for. Finding out after signing is the most expensive surprise.');
          steps.push('Ask the landlord to confirm medical aesthetic services in the lease');
        } else if (a.sink !== 'yes') {
          headline = 'Promising. Find out who pays for a sink before you sign.';
          why.push('A hand-washing sink in or near the treatment room is commonly expected. Adding plumbing later can be costly.');
          steps.push('Ask whether a sink can be added and who pays for it');
        } else {
          headline = 'This space is worth a closer look.';
          why.push('The permitted use is confirmed in writing and the room already has a sink, two of the most common deal-breakers.');
        }
        if (a.type === 'salon') why.push('Salon suites can be affordable, but check that the building allows medical services, not only beauty services.');
        if (a.type === 'retail') why.push('A storefront may need more build-out (privacy, plumbing, accessibility). Ask for an estimate before comparing rents.');
        if (a.type === 'medical') why.push('Medical suites often already have plumbing and privacy built in, which can offset a higher rent.');
        steps.push('Check local zoning and any state facility requirements for the services you plan');
        steps.push('Compare total monthly cost, not just base rent');
        var draft = 'Hi, I’m interested in the space for an aesthetics practice.\n'
          + (a.use !== 'written' ? 'Could you confirm in writing that medical aesthetic services are a permitted use?\n' : '')
          + (a.sink !== 'yes' ? 'Is there plumbing for a sink in the treatment room, and who would cover adding one?\n' : '')
          + 'Could you also share the total monthly costs beyond base rent?\nThank you, Willow Aesthetics';
        var t = rentTotals(a);
        return { headline: headline, why: why, steps: steps, extraTitle: 'Your message to the landlord', extra: draft,
          plan: headline.split('.')[0] + '.' + (t.cheaper ? ' Space ' + t.cheaper + ' saves ' + money(t.diffYear) + ' a year.' : '') };
      }
    },
    {
      id: 'purchasing', nav: 'Purchasing', title: 'I don’t know what to purchase.', sub: 'Build your treatment room.',
      proof: 'We’ve thought of things you might forget.',
      intro: 'Willow is preparing one room for facials and aesthetic services. Tell us what you have, and tick anything you already own.',
      questions: [
        { id: 'chair', q: 'Do you already own a suitable treatment chair or bed?', options: [
          { v: 'yes', label: 'Yes, I already have one' }, { v: 'no', label: 'No, help me choose' } ] },
        { id: 'priority', q: 'What matters most right now?', options: [
          { v: 'low', label: 'Keep startup costs low', sub: 'Buy essentials, upgrade later' },
          { v: 'comfort', label: 'Invest in comfort', sub: 'Adjustability for long days' } ] }
      ],
      defaults: { owned: [] },
      decide: function (a) {
        var owned = a.owned || [];
        var need = PURCHASE_ITEMS.filter(function (i) { return owned.indexOf(i.id) < 0; });
        var have = PURCHASE_ITEMS.filter(function (i) { return owned.indexOf(i.id) >= 0; });
        var later = [a.priority === 'comfort' ? 'A second room setup' : 'An electric chair upgrade', 'Decorative pieces and retail display'];
        var why = [a.chair === 'yes' ? 'You already own a chair, so it’s off the list. That’s often the biggest single purchase.' : 'The chair is where clients spend their whole visit, so it leads the list.',
          a.priority === 'comfort' ? 'Adjustability protects your back on long days, which is where a higher price earns its keep.' : 'Every item here is needed on day one. Everything else can wait until you have clients.'];
        var count = need.length + (a.chair === 'no' ? 1 : 0);
        return { headline: a.priority === 'comfort' ? 'Invest in the chair. Keep the rest simple.' : 'Buy the essentials. Upgrade once you’re busy.',
          why: why, need: need, have: have, later: later,
          steps: ['Compare two or three options for each essential', 'Buy clinical supplies only through authorized channels', 'Record what you actually spend against your budget'],
          plan: 'Treatment room list: ' + count + ' to buy, ' + have.length + ' already owned, ' + later.length + ' for later.' };
      }
    },
    {
      id: 'suppliers', nav: 'Suppliers', title: 'I need to find suppliers.', sub: 'Understand where to begin.',
      proof: 'We save you hours of frustrating research.',
      intro: 'Willow wants to open her first supplier accounts. Answer two questions, then tick what you already have ready.',
      questions: [
        { id: 'kind', q: 'Which supplier do you need first?', options: [
          { v: 'clinical', label: 'Injectables and clinical supplies' },
          { v: 'retail', label: 'Professional skincare to use and sell' },
          { v: 'unsure', label: 'I’m not sure yet' } ] },
        { id: 'stage', q: 'Where are you with applications?', options: [
          { v: 'none', label: 'I haven’t applied anywhere' },
          { v: 'started', label: 'I started one and got stuck' } ] }
      ],
      defaults: { ready: [] },
      decide: function (a) {
        var prep = SUPPLIER_PREP.filter(function (p) { return !p.clinical || a.kind !== 'retail'; });
        var ready = (a.ready || []).filter(function (id) { return prep.some(function (p) { return p.id === id; }); });
        var headline = a.stage === 'started' ? 'Finish what you started. Here’s what they usually ask for.' : 'Prepare once, then apply anywhere.';
        var why = ['Most applications ask for the same facts. Gathering them first turns each application into minutes.',
          a.kind === 'clinical' ? 'Clinical suppliers verify credentials before approving an account, so start early.' : a.kind === 'retail' ? 'Skincare lines may ask about your practice and where you’ll sell before approving you.' : 'Start with what you’ll use on day one. You can add suppliers later.'];
        var draft = 'Hello, I’m opening Willow Aesthetics, an aesthetics practice, and would like to open a professional account.\n'
          + 'Could you tell me what you need to verify an application, and how long approval usually takes?\n'
          + (a.kind === 'clinical' ? 'Please also confirm any supervision or prescriber details you require.\n' : 'Please also share any minimum order or retail requirements.\n')
          + 'Thank you, Willow Aesthetics';
        var next = ready.length === prep.length ? 'Apply through the supplier’s official website' : 'Gather the ' + (prep.length - ready.length) + ' details still missing';
        return { headline: headline, why: why, prep: prep, ready: ready,
          steps: [next, 'Confirm each supplier’s exact requirements directly with them', 'Apply through the supplier’s official website only'],
          extraTitle: 'Your message to the supplier', extra: draft,
          plan: 'Supplier preparation: ' + ready.length + ' of ' + prep.length + ' details ready.' };
      }
    },
    {
      id: 'technology', nav: 'Technology', title: 'I’m overwhelmed by technology.', sub: 'Find out what you actually need.',
      proof: 'We help you spend money wisely.',
      intro: 'Willow wants a professional email and a way for clients to book.',
      questions: [
        { id: 'mail', q: 'Which email are you most comfortable using?', options: [
          { v: 'gmail', label: 'Gmail' }, { v: 'outlook', label: 'Outlook' }, { v: 'neither', label: 'Neither, I’m starting fresh' } ] },
        { id: 'booking', q: 'Will your booking software give clients a booking page?', options: [
          { v: 'yes', label: 'Yes' }, { v: 'no', label: 'No' }, { v: 'unsure', label: 'I haven’t chosen one yet' } ] }
      ],
      decide: function (a) {
        var mail = a.mail === 'gmail' ? 'the business version of Gmail' : a.mail === 'outlook' ? 'the business version of Outlook' : 'one well-known business email provider';
        var headline = a.booking === 'yes' ? 'Check your booking page before buying a website.' : 'Start with email and booking. Add a website when you need one.';
        var why = ['A professional email on ' + mail + ' keeps you in a tool you already know.',
          a.booking === 'yes' ? 'Your booking page may already cover what a simple website would do.' : a.booking === 'no' ? 'Clients need a way to book. Choose that first, then see what’s missing.' : 'Choose booking software first. Many include a booking page, which changes what else you need.'];
        return { headline: headline, why: why,
          steps: ['Connect a professional email address on your own domain', 'Confirm what your booking software includes', 'Check privacy requirements for any client forms'],
          extraTitle: 'You may be able to skip for now', extraList: ['Separate website hosting', 'Extra forms software', 'A separate website builder'],
          plan: headline };
      }
    }
  ];

  var state = { view: 'hub', answers: {}, plan: load() };

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state.plan)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function byId(id) { for (var i = 0; i < SCENARIOS.length; i++) if (SCENARIOS[i].id === id) return SCENARIOS[i]; }
  function savedCount() { return Object.keys(state.plan).length; }
  function li(x) { return '<li>' + esc(x) + '</li>'; }
  function answersFor(s) {
    if (!state.answers[s.id]) {
      var saved = state.plan[s.id] && state.plan[s.id].answers;
      state.answers[s.id] = saved ? JSON.parse(JSON.stringify(saved)) : JSON.parse(JSON.stringify(s.defaults || {}));
    }
    return state.answers[s.id];
  }

  var nav = document.getElementById('demoNav');
  var main = document.getElementById('demoMain');

  function renderNav() {
    var items = [{ id: 'hub', label: 'Demo home' }].concat(SCENARIOS.map(function (s) { return { id: s.id, label: s.nav }; }), [{ id: 'plan', label: 'My sample plan' }]);
    nav.innerHTML = items.map(function (it) {
      var current = state.view === it.id;
      var badge = it.id === 'plan' && savedCount() ? '<span class="count">' + savedCount() + '</span>' : (state.plan[it.id] ? '<span class="count" aria-label="saved">✓</span>' : '');
      return '<button type="button" data-go="' + it.id + '" aria-current="' + current + '">' + esc(it.label) + badge + '</button>';
    }).join('');
  }

  function renderHub() {
    return '<p class="eyebrow">Willow Aesthetics</p><h3 class="h2">What’s on your mind?</h3>'
      + '<p class="muted" style="margin:0">Choose something you’ve been trying to figure out. We’ll walk you through it in about a minute.</p>'
      + '<div class="scenarios">' + SCENARIOS.map(function (s) {
        return '<button type="button" class="scenario" data-go="' + s.id + '"><img class="scenario-photo" src="/images/' + s.id + '.jpg" alt="" width="230" height="116" loading="lazy"><span class="scenario-copy"><strong>' + esc(s.title) + '</strong><span class="scenario-summary">' + esc(s.sub) + '</span>'
          + (state.plan[s.id] ? '<span class="saved">✓ Saved to your sample plan</span>' : '') + '<span class="scenario-arrow" aria-hidden="true">→</span></span></button>';
      }).join('') + '</div>';
  }

  function toggleBtn(sid, key, id, on, onLabel, offLabel) {
    return '<button type="button" class="toggle" data-toggle="' + sid + ':' + key + ':' + id + '" aria-pressed="' + on + '">' + (on ? '✓ ' + onLabel : offLabel) + '</button>';
  }

  function rentField(key, label) {
    return '<label class="field"><span>' + label + '</span><span class="money"><span aria-hidden="true">$</span><input type="number" inputmode="numeric" min="0" step="50" data-rent="' + key + '" value="' + (+state.answers.location[key] || 0) + '"></span></label>';
  }

  function rentBlock(a) {
    var t = rentTotals(a);
    return '<div class="compare-block"><h5>Compare two spaces</h5><p class="small muted" style="margin:0 0 14px">Sample numbers. Type your own to see the difference.</p>'
      + '<div class="compare">'
      + '<div class="space"><strong>Space A</strong>' + rentField('rentA', 'Monthly base rent') + rentField('feesA', 'Shared charges and utilities') + '<p class="total">Total <b id="totA">' + money(t.A) + '</b> a month</p></div>'
      + '<div class="space"><strong>Space B</strong>' + rentField('rentB', 'Monthly base rent') + rentField('feesB', 'Shared charges and utilities') + '<p class="total">Total <b id="totB">' + money(t.B) + '</b> a month</p></div>'
      + '</div><p class="rent-out" id="rentOut" role="status">' + esc(rentSentence(a)) + '</p></div>';
  }

  function renderScenario(s) {
    var a = answersFor(s);
    var html = '<button type="button" class="back" data-go="hub">All questions</button>'
      + '<p class="eyebrow">' + esc(s.proof) + '</p><h3 class="h2">' + esc(s.title) + '</h3>'
      + '<p class="muted">' + esc(s.intro) + '</p>';
    s.questions.forEach(function (q) {
      html += '<section class="question-block"><p class="q" id="q-' + s.id + '-' + q.id + '">' + esc(q.q) + '</p><div class="choices" role="group" aria-labelledby="q-' + s.id + '-' + q.id + '">'
        + q.options.map(function (o) {
          return '<button type="button" class="choice" data-s="' + s.id + '" data-q="' + q.id + '" data-v="' + o.v + '" aria-pressed="' + (a[q.id] === o.v) + '">'
            + esc(o.label) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</button>';
        }).join('') + '</div></section>';
    });
    var done = s.questions.every(function (q) { return a[q.id]; });
    if (!done) return html + '<p class="answer-hint muted">Answer each question to see your recommendation. You can change an answer at any time.</p>';
    var r = s.decide(a);
    html += '<div class="result"><div class="rec"><h5>Our recommendation</h5><h4>' + esc(r.headline) + '</h4><h5>Why</h5><ul>' + r.why.map(li).join('') + '</ul>';

    if (r.need) {
      if (a.chair === 'no') {
        html += '<h5>Choosing your chair</h5><div class="compare compare-tight">'
          + '<div class="space' + (a.priority === 'low' ? ' pick' : '') + '"><strong>Manual or hydraulic</strong><span class="small">Good for: a lower start-up cost and lighter treatment days.</span><span class="small">Upgrade later: easy to replace once you’re busy.</span>' + (a.priority === 'low' ? '<span class="pick-label">Fits your priority</span>' : '') + '</div>'
          + '<div class="space' + (a.priority === 'comfort' ? ' pick' : '') + '"><strong>Electric</strong><span class="small">Worth paying more if: you’ll do long or back-to-back treatments.</span><span class="small">Look for: height, back and leg adjustment.</span>' + (a.priority === 'comfort' ? '<span class="pick-label">Fits your priority</span>' : '') + '</div></div>';
      }
      html += '<h5>Essential now</h5><ul class="items">'
        + (a.chair === 'no' ? '<li><div><b>Treatment chair</b><span class="small muted">See the comparison above.</span></div></li>' : '')
        + r.need.map(function (i) { return '<li><div><b>' + esc(i.label) + '</b><span class="small muted">' + esc(i.why) + '</span></div>' + toggleBtn('purchasing', 'owned', i.id, false, 'Owned', 'I already own this') + '</li>'; }).join('')
        + '</ul>';
      if (r.have.length) html += '<h5>Already owned</h5><ul class="items">' + r.have.map(function (i) { return '<li><div><b>' + esc(i.label) + '</b></div>' + toggleBtn('purchasing', 'owned', i.id, true, 'Owned', '') + '</li>'; }).join('') + '</ul>';
      html += '<h5>Can wait</h5><ul>' + r.later.map(li).join('') + '</ul>';
    }
    if (r.prep) {
      html += '<h5>Your preparation list · ' + r.ready.length + ' of ' + r.prep.length + ' ready</h5><div class="bar" style="margin:6px 0 4px"><span style="width:' + (r.ready.length / r.prep.length * 100) + '%"></span></div><ul class="items">'
        + r.prep.map(function (p) { var on = r.ready.indexOf(p.id) >= 0; return '<li><div><b>' + esc(p.label) + '</b></div>' + toggleBtn('suppliers', 'ready', p.id, on, 'Ready', 'Mark ready') + '</li>'; }).join('') + '</ul>';
    }
    if (r.extraList) html += '<h5>' + esc(r.extraTitle) + '</h5><ul>' + r.extraList.map(li).join('') + '</ul>';
    if (r.extra) html += '<h5>' + esc(r.extraTitle) + '</h5><div class="draft">' + esc(r.extra) + '</div>';
    html += '</div><div class="steps"><h5>Your next steps</h5><ol>' + r.steps.map(li).join('') + '</ol>'
      + '<p style="margin:18px 0 0"><button type="button" class="btn btn-primary btn-small" data-save="' + s.id + '">' + (state.plan[s.id] ? 'Update my sample plan' : 'Add to my sample plan') + '</button></p></div></div>';
    if (s.id === 'location') html += rentBlock(a);
    if (state.justSaved === s.id) html += savedBanner();
    return html;
  }

  function savedBanner() {
    var left = SCENARIOS.length - savedCount();
    return '<div class="saved-banner" role="status"><p><strong>Saved to Willow’s plan.</strong> '
      + (left ? 'You’ve just made a decision with a clear reason and next steps. ' + left + ' more to explore.' : 'You’ve explored all four. Imagine this for your own practice, every step of the way.')
      + '</p><button type="button" class="btn btn-primary btn-small" data-go="' + (left ? 'hub' : 'plan') + '">' + (left ? 'Explore another' : 'See my sample plan') + '</button></div>';
  }

  function renderPlan() {
    var ids = Object.keys(state.plan);
    var html = '<p class="eyebrow">Willow Aesthetics</p><h3 class="h2">My sample plan</h3>';
    if (!ids.length) return html + '<p class="muted">Nothing saved yet. Choose a question and add your decision to see it here.</p><button type="button" class="btn btn-ghost btn-small" data-go="hub">Start exploring</button>';
    SCENARIOS.forEach(function (s) {
      var p = state.plan[s.id];
      if (!p) return;
      html += '<div class="plan-item"><p class="eyebrow" style="margin-bottom:4px">' + esc(s.nav) + '</p><h4 class="h3">' + esc(p.line) + '</h4>'
        + '<p class="small muted" style="margin:0">Next: ' + esc(p.next) + ' · <button type="button" class="back" style="padding:0;min-height:0" data-go="' + s.id + '">Change</button></p></div>';
    });
    html += '<div class="saved-banner"><p><strong>Imagine what we could help you accomplish with your own practice.</strong> Your real plan is built around your services, budget, location and goals.</p>'
      + '<a class="btn btn-primary btn-small" href="#start">Build my free launch plan</a></div>';
    return html;
  }

  function renderHero() {
    var n = savedCount();
    document.getElementById('heroBar').style.width = (n / SCENARIOS.length * 100) + '%';
    document.getElementById('heroCount').textContent = n + ' of ' + SCENARIOS.length + ' sample decisions made';
    var labels = { location: 'Location checked', purchasing: 'Treatment room list', suppliers: 'Supplier preparation', technology: 'Technology plan' };
    document.getElementById('heroList').innerHTML = ['location', 'purchasing', 'suppliers', 'technology'].map(function (id) {
      var on = !!state.plan[id];
      return '<li><span class="tick' + (on ? ' on' : '') + '" aria-hidden="true">' + (on ? '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6.5 5 9 10 3" fill="none" stroke="#fff" stroke-width="2"/></svg>' : '') + '</span>'
        + esc(labels[id]) + (on ? '<span class="sr-only"> (done)</span>' : '') + '</li>';
    }).join('');
  }

  function render(focus, refocus) {
    renderNav();
    main.closest('.demo-shell').classList.toggle('demo-hub', state.view === 'hub');
    var s = byId(state.view);
    main.innerHTML = state.view === 'hub' ? renderHub() : state.view === 'plan' ? renderPlan() : renderScenario(s);
    renderHero();
    if (refocus) { var el = main.querySelector(refocus); if (el) el.focus({ preventScroll: true }); }
    else if (focus) { var h = main.querySelector('h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.go) { state.view = t.dataset.go; state.justSaved = null; render(true);
      var shell = document.querySelector('.demo-shell'); if (shell && shell.getBoundingClientRect().top < 0) shell.scrollIntoView({ block: 'start' }); return; }
    if (t.dataset.q) { var a = state.answers[t.dataset.s]; a[t.dataset.q] = t.dataset.v; state.justSaved = null;
      render(false, '[data-s="' + t.dataset.s + '"][data-q="' + t.dataset.q + '"][data-v="' + t.dataset.v + '"]'); return; }
    if (t.dataset.toggle) { var parts = t.dataset.toggle.split(':'), ans = state.answers[parts[0]], list = ans[parts[1]] || (ans[parts[1]] = []);
      var i = list.indexOf(parts[2]); if (i >= 0) list.splice(i, 1); else list.push(parts[2]); state.justSaved = null;
      render(false, '[data-toggle="' + t.dataset.toggle + '"]'); return; }
    if (t.dataset.save) { var sc = byId(t.dataset.save), an = state.answers[sc.id], r = sc.decide(an);
      state.plan[sc.id] = { answers: JSON.parse(JSON.stringify(an)), line: r.plan, next: r.steps[0] };
      state.justSaved = sc.id; save(); render(false);
      var b = main.querySelector('.saved-banner'); if (b) b.scrollIntoView({ block: 'nearest' }); return; }
    if (t.id === 'resetDemo') { state.plan = {}; state.answers = {}; state.view = 'hub'; state.justSaved = null; save(); render(true); }
  });

  // Rent fields update the totals in place, so typing never loses focus.
  document.addEventListener('input', function (e) {
    var k = e.target.dataset && e.target.dataset.rent;
    if (!k) return;
    var a = state.answers.location; a[k] = Math.max(0, +e.target.value || 0);
    var t = rentTotals(a);
    document.getElementById('totA').textContent = money(t.A);
    document.getElementById('totB').textContent = money(t.B);
    document.getElementById('rentOut').textContent = rentSentence(a);
  });

  render(false);
})();
