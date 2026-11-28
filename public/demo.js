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

  var state = { view: 'hub', questionIndex: 0, activePlan: '', answers: {}, plan: load() };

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
    var isPlan = state.view === 'plan';
    nav.innerHTML = '<button type="button" data-go="' + (isPlan ? 'hub' : 'plan') + '">' + (isPlan ? 'All topics' : 'My sample plan') + '</button>';
  }

  function journeyGuide(stage) {
    var labels=['Choose a topic','Find your answer','Your launch plan'];
    return '<div class="guided-stages" aria-label="Demo journey">'+labels.map(function(label,i){
      var status=i<stage?'past':i===stage?'current':'future';
      return '<div class="guided-stage '+status+'"'+(i===stage?' aria-current="step"':'')+'><span class="stage-number">'+(i+1)+'</span><span>'+esc(label)+'</span></div>';
    }).join('')+'</div>';
  }

  function renderHub() {
    return journeyGuide(0)+'<h3 class="h2">What’s holding you back?</h3><p class="guide-intro">Pick one decision to try with Willow, our sample practice. Get a recommendation, see why it fits, and try the next steps in the plan.</p>'
      + '<div class="scenarios">' + SCENARIOS.map(function (s) {
        return '<button type="button" class="scenario" data-go="' + s.id + '"><img class="scenario-photo" src="/images/' + s.id + '.jpg" alt="" width="230" height="116" loading="lazy"><span class="scenario-copy"><strong>' + esc(s.title) + '</strong><span class="scenario-summary">' + esc(s.sub) + '</span>'
          + (state.plan[s.id] ? '<span class="saved">Saved to your plan</span>' : '') + '<span class="scenario-arrow" aria-hidden="true">→</span></span></button>';
      }).join('') + '</div>';
  }

  function toggleBtn(sid, key, id, on, onLabel, offLabel) {
    return '<button type="button" class="toggle" data-toggle="' + sid + ':' + key + ':' + id + '" aria-pressed="' + on + '">' + (on ? onLabel : offLabel) + '</button>';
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
    var index = Math.max(0, Math.min(state.questionIndex, s.questions.length));
    var done = s.questions.every(function (q) { return a[q.id]; });
    if (index === s.questions.length && !done) {
      index = s.questions.findIndex(function (q) { return !a[q.id]; });
      state.questionIndex = index;
    }
    var html = journeyGuide(1)+'<button type="button" class="back" data-go="hub">← All topics</button>'
      + '<h3 class="h2">' + esc(s.title) + '</h3>';
    if (index < s.questions.length) {
      var q = s.questions[index];
      html += '<div class="question-progress"><div><span>Step ' + (index + 1) + ' of ' + s.questions.length + '</span><span>' + (index === s.questions.length-1 ? 'Almost there' : 'One decision at a time') + '</span></div><div class="question-track" role="progressbar" aria-label="Questions completed" aria-valuemin="0" aria-valuemax="' + s.questions.length + '" aria-valuenow="' + (index+(a[q.id]?1:0)) + '"><span style="width:' + ((index+(a[q.id]?1:0)) / s.questions.length * 100) + '%"></span></div></div>';
      html += '<section class="question-block"><p class="q" tabindex="-1" id="q-' + s.id + '-' + q.id + '">' + esc(q.q) + '</p><div class="choices" role="group" aria-labelledby="q-' + s.id + '-' + q.id + '">'
        + q.options.map(function (o) {
          return '<button type="button" class="choice" data-s="' + s.id + '" data-q="' + q.id + '" data-v="' + o.v + '" aria-pressed="' + (a[q.id] === o.v) + '">'
            + esc(o.label) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</button>';
        }).join('') + '</div></section>';
      html += '<div class="question-actions">' + (index > 0 ? '<button type="button" class="btn btn-ghost" data-question-back>Back</button>' : '<span></span>')
        + '<button type="button" class="btn btn-primary" data-question-next' + (a[q.id] ? '' : ' disabled') + '>' + (index === s.questions.length - 1 ? 'See my recommendation' : 'Continue') + ' →</button></div>';
      return html;
    }
    html += '<div class="question-progress"><div><span>All '+s.questions.length+' questions answered</span><span>Here’s your recommendation</span></div><div class="question-track" role="progressbar" aria-label="Questions completed" aria-valuemin="0" aria-valuemax="'+s.questions.length+'" aria-valuenow="'+s.questions.length+'"><span style="width:100%"></span></div></div><button type="button" class="edit-answers" data-question-edit>Edit my answers</button>';
    var r = s.decide(a);
    html += '<div class="result"><div class="outcome-summary"><p class="eyebrow">Your recommendation</p><h4>' + esc(r.headline) + '</h4><p>' + esc(r.why[0]) + '</p><div class="next-action"><span>Your first action</span><strong>' + esc(r.steps[0]) + '</strong><small>' + esc(unlocks(s.id)) + '</small></div><p class="recommendation-action"><button type="button" class="btn btn-primary" data-save="' + s.id + '">' + (state.plan[s.id] ? 'Update my plan →' : 'See my interactive plan →') + '</button></p></div><details class="rec result-details"><summary>' + esc(deliverable(s.id)) + '</summary><h5>Why this fits</h5><ul>' + r.why.map(li).join('') + '</ul>';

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
    html += '</details>' + (s.id === 'location' ? '<details class="rec result-details"><summary>Compare monthly costs</summary>' + rentBlock(a) + '</details>' : '') + '<details class="steps result-details"><summary>Your next steps</summary><ol>' + r.steps.map(li).join('') + '</ol></details></div>';
    if (state.justSaved === s.id) html += savedBanner();
    return html;
  }

  function deliverable(id) {
    return { location:'Landlord questions and location review', purchasing:'Your treatment-room shopping list', suppliers:'Your supplier preparation checklist', technology:'Your technology choices and what can wait' }[id] || 'Details';
  }
  function unlocks(id) {
    return { location:'This helps you compare spaces before committing to rent or furnishing a room.', purchasing:'This helps you avoid duplicate purchases and estimate your remaining room costs.', suppliers:'This helps you approach suppliers with the right information; approval is up to the supplier.', technology:'This helps you avoid overlapping subscriptions and establish a workable digital foundation.' }[id] || '';
  }
  function outputLines(s,a,r) {
    if(s.id === 'location') {
      var t=rentTotals(a);
      return ['Space A: '+money(t.A)+'/month. Space B: '+money(t.B)+'/month.', rentSentence(a), 'Landlord inquiry: '+r.extra];
    }
    if(s.id === 'purchasing') return ['To consider buying: '+(a.chair==='no'?'Treatment chair; ':'')+(r.need.map(function(i){return i.label;}).join('; ')||'No additional listed items'), 'Already owned: '+(a.chair==='yes'?'Treatment chair; ':'')+(r.have.map(function(i){return i.label;}).join('; ')||'No other items marked'), 'Can wait: '+r.later.join('; ')];
    if(s.id === 'suppliers') return ['Prepared: '+r.ready.length+' of '+r.prep.length+' items.', 'Still to prepare: '+(r.prep.filter(function(p){return r.ready.indexOf(p.id)<0;}).map(function(p){return p.label;}).join('; ')||'No remaining sample items; confirm actual supplier requirements.'), 'Supplier inquiry: '+r.extra];
    return ['Email: '+r.why[0], 'Booking: '+r.why[1], 'Review before buying: '+r.extraList.join('; ')];
  }
  function getEntries() {
    return SCENARIOS.filter(function(s){return state.plan[s.id] && state.plan[s.id].answers;}).map(function(s){var a=state.plan[s.id].answers;return {s:s,a:a,r:s.decide(a)};});
  }
  function savedBanner() { return ''; }
  function planOptions(e) {
    var keys={location:['use','sink'],purchasing:['chair','priority'],suppliers:['stage'],technology:['mail','booking']}[e.s.id]||[];
    return '<div class="plan-play"><p class="visual-label">Try changing an answer</p>'+e.s.questions.filter(function(q){return keys.indexOf(q.id)>=0;}).map(function(q){
      return '<div class="play-question"><p>'+esc(q.q)+'</p><div class="play-options" role="group" aria-label="'+esc(q.q)+'">'+q.options.map(function(o){
        return '<button type="button" class="play-choice" data-plan-choice="'+e.s.id+':'+q.id+':'+o.v+'" aria-pressed="'+(e.a[q.id]===o.v)+'">'+esc(o.label)+'</button>';
      }).join('')+'</div></div>';
    }).join('')+'</div>';
  }
  function planChecklist(e) {
    var items=e.s.id==='purchasing'?PURCHASE_ITEMS:e.s.id==='suppliers'?e.r.prep:null;
    if(!items)return '';
    var key=e.s.id==='purchasing'?'owned':'ready', active=e.a[key]||[];
    return '<div class="plan-play plan-checklist"><p class="visual-label">'+(key==='owned'?'What do you already own?':'What have you prepared?')+'</p>'+items.map(function(item){
      var on=active.indexOf(item.id)>=0;
      return '<div class="checklist-row"><span>'+esc(item.label)+'</span><button type="button" class="play-choice" data-plan-toggle="'+e.s.id+':'+key+':'+item.id+'" aria-pressed="'+on+'">'+(on?(key==='owned'?'Owned':'Ready'):(key==='owned'?'Mark owned':'Mark ready'))+'</button></div>';
    }).join('')+'</div>';
  }
  function storeDecision(s,a) {
    var r=s.decide(a);
    state.plan[s.id]={answers:JSON.parse(JSON.stringify(a)),line:r.plan,next:r.steps[0]};
    state.answers[s.id]=JSON.parse(JSON.stringify(a));
    save();
  }
  function renderPlan() {
    var entries=getEntries();
    var html=journeyGuide(2)+'<div class="print-report-header"><img src="/favicon.svg" width="58" height="44" alt=""><div><strong>Medspa Milestone</strong><span>Your dream. Your practice. One milestone at a time.</span></div></div><p class="eyebrow">Willow Aesthetics · Sample practice</p><h3 class="h2">Your launch plan</h3>';
    if(!entries.length) return html+'<p class="muted">Your plan starts with one decision. Choose a topic and save your recommendation.</p><button type="button" class="btn btn-primary" data-go="hub">Choose a topic</button>';
    var first=entries[0], missing=SCENARIOS.filter(function(s){return !state.plan[s.id];});
    if(state.activePlan!=='none'&&(!state.activePlan||!state.plan[state.activePlan]))state.activePlan=entries[entries.length-1].s.id;
    html+='<p class="plan-intro">A clearer path toward opening. Start with the action below, then explore your checklist, change an answer, and see your plan update.</p>'
      +'<div class="plan-finish"><div><span class="visual-label">Your sample plan</span><strong>'+entries.length+' of '+SCENARIOS.length+' areas explored</strong></div><div class="finish-track" role="progressbar" aria-label="Sample areas explored" aria-valuemin="0" aria-valuemax="4" aria-valuenow="'+entries.length+'"><span style="width:'+(entries.length/SCENARIOS.length*100)+'%"></span></div></div>'
      +'<div class="outcome-summary"><p class="eyebrow">A suggested next action · '+esc(first.s.nav)+'</p><h4>'+esc(first.r.steps[0])+'</h4><p>'+esc(unlocks(first.s.id))+'</p></div>';
    html+='<div class="report-cta"><div><strong>Take your plan with you</strong><span>Save a branded PDF of your current decisions and next actions.</span></div><button type="button" class="btn btn-primary" data-download-plan>Save as PDF <span aria-hidden="true">↓</span></button></div><div class="plan-deliverables">';
    entries.forEach(function(e){
      var lines=outputLines(e.s,e.a,e.r), open=state.activePlan===e.s.id;
      html+='<article class="plan-output'+(open?' is-open':'')+'"><div class="plan-output-head"><span class="visual-label">'+esc(e.s.nav)+'</span><button type="button" class="edit-answers" data-go="'+e.s.id+'">Edit all answers</button></div><h4>'+esc(deliverable(e.s.id))+'</h4><p class="plan-decision">'+esc(e.r.headline)+'</p><button type="button" class="plan-reveal" data-plan-section="'+e.s.id+'" aria-expanded="'+open+'" aria-controls="plan-body-'+e.s.id+'">'+(open?'Hide details':'Explore this part of your plan')+' <span aria-hidden="true">'+(open?'−':'+')+'</span></button><div class="plan-body" id="plan-body-'+e.s.id+'"'+(open?'':' hidden')+'><ul class="output-list">'+lines.map(li).join('')+'</ul><h5>Actions to take</h5><ol>'+e.r.steps.map(li).join('')+'</ol><p class="unlock-line"><strong>What this enables:</strong> '+esc(unlocks(e.s.id))+'</p>'+planOptions(e)+planChecklist(e)+'</div></article>';
    });
    html+='</div><div class="plan-actions">'+(missing.length?'<button type="button" class="btn btn-primary" data-go="'+missing[0].id+'">Explore '+esc(missing[0].nav.toLowerCase())+' next →</button>':'<button type="button" class="btn btn-ghost" data-go="hub">Explore another decision</button>')+'</div><p class="plan-intro">The full companion will build a plan around your own services, space and budget. Personalized assessment coming soon.</p><p class="report-disclosure">Illustrative sample only. This is not an assessment of your actual practice, a complete purchasing list, or professional approval. Nothing has been purchased, submitted or sent. Confirm applicable requirements with the relevant professionals and suppliers.</p>';
    return html;
  }
  function downloadPlan() {
    if (!getEntries().length) return;
    // Use the browser's native PDF destination. No third-party renderer, email,
    // server-side storage or account is needed to keep this sample report.
    document.title = 'Medspa Milestone - Willow Aesthetics sample launch plan';
    window.print();
  }
  window.addEventListener('afterprint', function () {
    document.title = 'Medspa Milestone · Open your own medspa with confidence';
  });
  function renderHero() {
    var count=savedCount(); var el=document.getElementById('heroCount'); el.textContent=count+' of '+SCENARIOS.length+' decisions saved';el.hidden=!count;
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
    if (t.dataset.go) { if(t.tagName === 'A') e.preventDefault(); state.view = t.dataset.go; state.questionIndex = 0; state.justSaved = null; render(true);
      var shell = document.querySelector('.demo-shell'); if (shell && (t.tagName === 'A' || shell.getBoundingClientRect().top < 0)) shell.scrollIntoView({ block: 'start' }); return; }
    if(t.hasAttribute('data-download-plan')) { downloadPlan(); return; }
    if(t.dataset.planSection) { state.activePlan=state.activePlan===t.dataset.planSection?'none':t.dataset.planSection; render(false,'[data-plan-section="'+t.dataset.planSection+'"]'); return; }
    if(t.dataset.planChoice || t.dataset.planToggle) {
      var attr=t.dataset.planChoice?'plan-choice':'plan-toggle';
      var value=t.dataset.planChoice||t.dataset.planToggle, p=value.split(':'), s=byId(p[0]);
      if(!s||!state.plan[s.id])return;
      var ans=JSON.parse(JSON.stringify(state.plan[s.id].answers));
      if(t.dataset.planChoice){
        var question=s.questions.find(function(q){return q.id===p[1];});
        if(!question||!question.options.some(function(o){return o.v===p[2];}))return;
        ans[p[1]]=p[2];
      }else{
        var allowed=s.id==='purchasing'&&p[1]==='owned'?PURCHASE_ITEMS:s.id==='suppliers'&&p[1]==='ready'?s.decide(ans).prep:[];
        if(!allowed.some(function(item){return item.id===p[2];}))return;
        var list=ans[p[1]]||(ans[p[1]]=[]), i=list.indexOf(p[2]);
        if(i>=0)list.splice(i,1);else list.push(p[2]);
      }
      storeDecision(s,ans);state.activePlan=s.id;render(false,'[data-'+attr+'="'+value+'"]');return;
    }
    if (t.hasAttribute('data-question-next') || t.hasAttribute('data-question-back') || t.hasAttribute('data-question-edit')) {
      var current = byId(state.view); if (!current) return;
      var index = state.questionIndex;
      if(t.hasAttribute('data-question-next')) { if(index >= current.questions.length || !answersFor(current)[current.questions[index].id]) return; state.questionIndex=index+1; }
      else if(t.hasAttribute('data-question-back')) state.questionIndex=Math.max(0,index-1);
      else state.questionIndex=0;
      state.justSaved=null;render(true);
      var heading=main.querySelector('.q')||main.querySelector('.outcome-summary h4'); if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});heading.scrollIntoView({block:'nearest'});}return;
    }
    if (t.dataset.q) { var a = state.answers[t.dataset.s]; a[t.dataset.q] = t.dataset.v; state.justSaved = null;
      render(false, '[data-s="' + t.dataset.s + '"][data-q="' + t.dataset.q + '"][data-v="' + t.dataset.v + '"]'); return; }
    if (t.dataset.toggle) { var parts = t.dataset.toggle.split(':'), ans = state.answers[parts[0]], list = ans[parts[1]] || (ans[parts[1]] = []);
      var i = list.indexOf(parts[2]); if (i >= 0) list.splice(i, 1); else list.push(parts[2]); state.justSaved = null;
      render(false, '[data-toggle="' + t.dataset.toggle + '"]'); return; }
    if (t.dataset.save) { var sc = byId(t.dataset.save), an = state.answers[sc.id], r = sc.decide(an);
      state.plan[sc.id] = { answers: JSON.parse(JSON.stringify(an)), line: r.plan, next: r.steps[0] };
      state.justSaved = sc.id; state.activePlan=sc.id; state.view = 'plan'; save(); render(true);
      var shell = main.closest('.demo-shell'); if (shell) shell.scrollIntoView({block:'start'}); return; }
    if (t.id === 'resetDemo') { state.plan = {}; state.answers = {}; state.activePlan=''; state.view = 'hub'; state.questionIndex = 0; state.justSaved = null; save(); render(true); }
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
