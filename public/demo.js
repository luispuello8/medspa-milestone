/* Medspa Milestone demo: one sample practice (Willow Aesthetics), four scenarios, one shared sample plan.
 * Everything stays in this browser. Nothing is sent, bought or applied for. Rules here are illustrative. */
(function () {
  'use strict';
  var KEY = 'mm-demo-plan-v1';

  var SCENARIOS = [
    {
      id: 'location', nav: 'Location', title: 'I need to find a location.', sub: 'Before you commit to a lease.',
      proof: 'We help you avoid expensive mistakes.',
      intro: 'Willow is looking at a space. Answer three questions about it.',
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
        steps.push('Compare total monthly cost: rent plus shared charges and utilities');
        var draft = 'Hi, I’m interested in the space for an aesthetics practice.\n'
          + (a.use !== 'written' ? 'Could you confirm in writing that medical aesthetic services are a permitted use?\n' : '')
          + (a.sink !== 'yes' ? 'Is there plumbing for a sink in the treatment room, and who would cover adding one?\n' : '')
          + 'Could you also share the total monthly costs beyond base rent?\nThank you, Willow Aesthetics';
        return { headline: headline, why: why, steps: steps, extraTitle: 'Your message to the landlord', extra: draft,
          plan: headline.split('.')[0] + '.' };
      }
    },
    {
      id: 'purchasing', nav: 'Purchasing', title: 'I don’t know what to purchase.', sub: 'Build your treatment room.',
      proof: 'We’ve thought of things you might forget.',
      intro: 'Willow is preparing one room for facials and aesthetic services.',
      questions: [
        { id: 'chair', q: 'Do you already own a suitable treatment chair or bed?', options: [
          { v: 'yes', label: 'Yes, I already have one' }, { v: 'no', label: 'No, help me choose' } ] },
        { id: 'priority', q: 'What matters most right now?', options: [
          { v: 'low', label: 'Keep startup costs low', sub: 'Buy essentials, upgrade later' },
          { v: 'comfort', label: 'Invest in comfort', sub: 'Adjustability for long days' } ] }
      ],
      decide: function (a) {
        var now = [], later = [];
        if (a.chair === 'no') now.push(a.priority === 'comfort' ? 'Electric treatment chair with height and back adjustment' : 'Sturdy manual or hydraulic treatment chair');
        now.push('Bright, adjustable task lighting');
        now.push('Practitioner stool with adjustable height');
        now.push('Trolley with locking drawers');
        now.push('Linens and covers for at least two days of clients');
        now.push('Closed storage that keeps supplies off counters');
        now.push('Clinical safety supplies from an authorized supplier');
        later.push(a.priority === 'comfort' ? 'A second room setup' : 'An electric chair upgrade');
        later.push('Decorative pieces and retail display');
        if (a.chair === 'yes') later.push('A new chair: yours is already on your list as owned');
        var why = [a.chair === 'yes' ? 'You already own a chair, so it’s off the list. That’s often the biggest single purchase.' : 'The chair is where clients spend their whole visit, so it leads the list.',
          a.priority === 'comfort' ? 'Adjustability protects your back on long days, which is where a higher price earns its keep.' : 'Every item here is needed on day one. Everything else can wait until you have clients.'];
        return { headline: a.priority === 'comfort' ? 'Invest in the chair. Keep the rest simple.' : 'Buy the essentials. Upgrade once you’re busy.',
          why: why, now: now, later: later,
          steps: ['Compare two or three options for each essential', 'Buy clinical supplies only through authorized channels', 'Record what you actually spend against your budget'],
          plan: 'Treatment room list: ' + now.length + ' essentials, ' + later.length + ' for later.' };
      }
    },
    {
      id: 'suppliers', nav: 'Suppliers', title: 'I need to find suppliers.', sub: 'Understand where to begin.',
      proof: 'We save you hours of frustrating research.',
      intro: 'Willow wants to open her first supplier accounts.',
      questions: [
        { id: 'kind', q: 'Which supplier do you need first?', options: [
          { v: 'clinical', label: 'Injectables and clinical supplies' },
          { v: 'retail', label: 'Professional skincare to use and sell' },
          { v: 'unsure', label: 'I’m not sure yet' } ] },
        { id: 'stage', q: 'Where are you with applications?', options: [
          { v: 'none', label: 'I haven’t applied anywhere' },
          { v: 'started', label: 'I started one and got stuck' } ] }
      ],
      decide: function (a) {
        var prep = ['Your business name, address and contact details', 'Your professional license number and state'];
        if (a.kind !== 'retail') prep.push('Your supervising or medical director arrangement, where your state requires one');
        prep.push('Your business registration and tax ID (have them ready, don’t upload them here)');
        prep.push('A shipping address that can receive deliveries during business hours');
        var headline = a.stage === 'started' ? 'Finish what you started: here’s what they usually ask for.' : 'Prepare once, then apply anywhere.';
        var why = ['Most applications ask for the same facts. Gathering them first turns each application into minutes.',
          a.kind === 'clinical' ? 'Clinical suppliers verify credentials before approving an account, so start early.' : a.kind === 'retail' ? 'Skincare lines may ask about your practice and where you’ll sell before approving you.' : 'Start with what you’ll use on day one. You can add suppliers later.'];
        return { headline: headline, why: why, steps: ['Gather the details in your preparation list', 'Confirm each supplier’s exact requirements directly with them', 'Apply through the supplier’s official website only'],
          extraTitle: 'Your preparation list', extraList: prep,
          plan: 'Supplier preparation list: ' + prep.length + ' items ready to gather.' };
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
    return '<p class="eyebrow">Willow Aesthetics</p><h3 class="h2" style="font-size:clamp(28px,3.4vw,40px)">What’s on your mind?</h3>'
      + '<p class="muted" style="margin:0">Choose something you’ve been trying to figure out. We’ll walk you through it in about a minute.</p>'
      + '<div class="scenarios">' + SCENARIOS.map(function (s) {
        return '<button type="button" class="scenario" data-go="' + s.id + '"><strong>' + esc(s.title) + '</strong><span>' + esc(s.sub) + '</span>'
          + (state.plan[s.id] ? '<span class="saved">✓ Saved to your sample plan</span>' : '') + '</button>';
      }).join('') + '</div>';
  }

  function renderScenario(s) {
    var a = state.answers[s.id] || (state.plan[s.id] && state.plan[s.id].answers) || {};
    state.answers[s.id] = a;
    var html = '<button type="button" class="back" data-go="hub">← All questions</button>'
      + '<p class="eyebrow">' + esc(s.proof) + '</p><h3 class="h2" style="font-size:clamp(28px,3.4vw,40px)">' + esc(s.title) + '</h3>'
      + '<p class="muted">' + esc(s.intro) + '</p>';
    s.questions.forEach(function (q) {
      html += '<p class="q" id="q-' + s.id + '-' + q.id + '">' + esc(q.q) + '</p><div class="choices" role="group" aria-labelledby="q-' + s.id + '-' + q.id + '">'
        + q.options.map(function (o) {
          return '<button type="button" class="choice" data-s="' + s.id + '" data-q="' + q.id + '" data-v="' + o.v + '" aria-pressed="' + (a[q.id] === o.v) + '">'
            + esc(o.label) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</button>';
        }).join('') + '</div>';
    });
    var done = s.questions.every(function (q) { return a[q.id]; });
    if (!done) return html + '<p class="small muted">Answer each question to see your recommendation. You can change an answer at any time.</p>';
    var r = s.decide(a);
    html += '<div class="result"><div class="rec"><h5>Our recommendation</h5><h4>' + esc(r.headline) + '</h4><h5>Why</h5><ul>'
      + r.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    if (r.now) html += '<div class="list-two" style="margin-top:14px"><div><h5>Essential now</h5><ul>' + r.now.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('')
      + '</ul></div><div><h5>Can wait</h5><ul>' + r.later.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>';
    if (r.extraList) html += '<h5>' + esc(r.extraTitle) + '</h5><ul>' + r.extraList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (r.extra) html += '<h5>' + esc(r.extraTitle) + '</h5><div class="draft">' + esc(r.extra) + '</div>';
    html += '</div><div class="steps"><h5>Your next steps</h5><ol>' + r.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>'
      + '<p style="margin:18px 0 0"><button type="button" class="btn btn-primary btn-small" data-save="' + s.id + '">' + (state.plan[s.id] ? 'Update my sample plan' : 'Add to my sample plan') + '</button></p></div></div>';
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
    var html = '<p class="eyebrow">Willow Aesthetics</p><h3 class="h2" style="font-size:clamp(28px,3.4vw,40px)">My sample plan</h3>';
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
    document.getElementById('heroList').innerHTML = SCENARIOS.slice(0, 3).map(function (s) {
      return '<li><span class="tick' + (state.plan[s.id] ? ' on' : '') + '" aria-hidden="true">' + (state.plan[s.id] ? '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6.5 5 9 10 3" fill="none" stroke="#fff" stroke-width="2"/></svg>' : '') + '</span>'
        + esc(s.nav === 'Purchasing' ? 'Treatment room list' : s.nav === 'Location' ? 'Location checked' : 'Supplier preparation') + '<span class="sr-only">' + (state.plan[s.id] ? ' (done)' : '') + '</span></li>';
    }).join('');
  }

  function render(focus) {
    renderNav();
    var s = byId(state.view);
    main.innerHTML = state.view === 'hub' ? renderHub() : state.view === 'plan' ? renderPlan() : renderScenario(s);
    renderHero();
    if (focus) { var h = main.querySelector('h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.go) { state.view = t.dataset.go; state.justSaved = null; render(true);
      var shell = document.querySelector('.demo-shell'); if (shell && shell.getBoundingClientRect().top < 0) shell.scrollIntoView({ block: 'start' }); return; }
    if (t.dataset.q) { var a = state.answers[t.dataset.s] || (state.answers[t.dataset.s] = {}); a[t.dataset.q] = t.dataset.v; state.justSaved = null; render(false); return; }
    if (t.dataset.save) { var sc = byId(t.dataset.save), ans = state.answers[sc.id], r = sc.decide(ans);
      state.plan[sc.id] = { answers: JSON.parse(JSON.stringify(ans)), line: r.plan, next: r.steps[0] };
      state.justSaved = sc.id; save(); render(false);
      var b = main.querySelector('.saved-banner'); if (b) b.scrollIntoView({ block: 'nearest' }); return; }
    if (t.id === 'resetDemo') { state.plan = {}; state.answers = {}; state.view = 'hub'; state.justSaved = null; save(); render(true); }
  });

  render(false);
})();
