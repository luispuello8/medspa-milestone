/* The map follows the same seven chapters as Today. A submitted assessment earns Foundation separately. */
(function (ui) {
  'use strict';
  const {esc, button} = ui;
  const setup = [
    {id:'foundation', n:'0', label:'Foundation', next:'Start here'},
    {id:'services', n:'1', label:'Vision', next:'After Foundation'},
    {id:'menu', n:'2', label:'My Menu', next:'After Vision'},
    {id:'money', n:'3', label:'Money & Profits', next:'After My Menu'}
  ];
  const launchTiles = window.MMGuideKnowledge.connect.roadmap.tiles;
  const lock = '<svg class="gm-lock" viewBox="0 0 20 20" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6a3 3 0 0 1 6 0v3"/></svg>';

  function card(step, state, inside, badge) {
    const current = state === 'active';
    return '<li class="gm-step gm-' + state + '" data-chapter="' + esc(step.id) + '"' +
      (current ? ' aria-current="step"' : '') + '><span class="gm-node" aria-hidden="true">' +
      (state === 'done' ? '✓' : '') + '</span><div class="gm-card">' +
      (badge ? '<span class="gm-badge">' + badge + '</span>' : '') +
      '<h2>M' + Number(step.n) + ' · ' + esc(step.label) + (state === 'done' ? '<small>Done ✓</small>' : '') +
      '</h2>' + inside + '</div></li>';
  }

  function foundationSummary(g) {
    const f = g.foundation;
    const facts = [ui.G.profileOptions.role[g.profile.role], window.MMModel.label('region',f.answers.region)];
    if (f.ownedCount) facts.push(f.ownedCount + (f.ownedCount === 1 ? ' item owned' : ' items owned'));
    return facts.filter(Boolean).map(esc).join(' · ');
  }

  function picks(vision) {
    const chosen = vision.services.filter(s => s.inVision);
    const photos = chosen.filter(s => s.image?.src).slice(0, 4).map(s =>
      '<img width="30" height="30" alt="" src="' + esc(s.image.src) + '">').join('');
    return '<div class="gm-picks">' + photos + '<span>' + esc(chosen.map(s => s.name).join(', ')) + '</span></div>';
  }

  function setupCard(step, g, active, partial) {
    const chapter = g?.homeJourney.chapters.find(c => c.id === step.id);
    const done = step.id === 'foundation' ? !!g : chapter?.state === 'lit';
    if (done) {
      const info = step.id === 'foundation' ? '<p>' + foundationSummary(g) + '</p>' :
        step.id === 'services' ? picks(g.vision) : '';
      return card(step, 'done', info);
    }
    if (step.id !== active) return card(step, 'upcoming', '<p>' + step.next + '</p>' + lock);
    const resume = chapter?.state === 'ember' || (step.id === 'foundation' && partial);
    const badge = resume ? 'Continue here' : ['foundation','services'].includes(step.id) ? 'Start here' : 'Up next';
    let text, action;
    switch (step.id) {
      case 'foundation':
        text = 'Your license, state, timeline and what you already own.';
        action = '<a class="cx-button primary" href="/assessment?from=milestone">' +
          (partial ? 'Continue my Foundation' : 'Start quick Foundation') + ' →</a>';
        break;
      case 'services':
        text = 'Choose the services, brands and equipment you want to offer.';
        action = button(resume ? 'Continue my vision →' : 'Choose my services →', 'tab', 'services', 'primary');
        break;
      case 'menu':
        text = 'Set a price and visit time, then lock your opening menu.';
        action = button(resume ? 'Continue my menu →' : 'Price my first treatment →', 'mapMenu', '', 'primary');
        break;
      case 'money':
        text = 'See what each visit leaves after supplies and mark your numbers reviewed.';
        action = button('Review my numbers →', 'menuNumbers', '', 'primary');
        break;
    }
    return card(step, 'active', '<p>' + text + '</p>' + action, badge);
  }

  function launchCard(chapter, g, active) {
    const detail = button('View ' + chapter.label + ' steps →', 'mapChapter', chapter.id);
    if (chapter.id !== active) {
      const state = chapter.state === 'lit' ? 'done' : 'available';
      return card(chapter, state, detail);
    }
    const step = ui.chapterWeek(g, chapter.id);
    if (!step) return card(chapter, 'active', detail, 'Up next');
    const pinned = step.week === g.desk.weekOf;
    const action = pinned ? button('Open on Today →', 'launchWeekOnToday', '', 'primary') :
      ui.host.canWrite() ? button('Add to this week →', 'mapPin', step.id, 'primary') : detail;
    return card(chapter, 'active', '<p class="gm-task">' + esc(step.title) + '</p>' +
      '<p>' + esc(pinned ? 'On your plan for this week.' : step.whyFirst || step.why) + '</p>' + action,
      pinned ? 'This week' : 'Up next');
  }

  function welcome(active, g, entry) {
    if (active === 'foundation') return entry.partial ? 'Welcome back. Pick up where you left off in Foundation.' :
      'Welcome! Tell me your license and state so I can tailor your launch plan.';
    if (active === 'services') {
      if (g.homeJourney.review.includes('services')) return 'Your saved vision is open for edits. Finish your changes here.';
      return entry.fromFoundation ? 'Baseline saved! Choose your services to light Candle 01.' :
        'Your Foundation is saved. Choose your opening services and we’ll use them to build your menu.';
    }
    if (active === 'menu') return 'Your vision is set. A priced treatment lets you see what each visit can contribute.';
    if (active === 'money') return 'Your opening menu is locked. Let’s look at what each visit leaves toward fixed costs.';
    if (!active) return 'All seven milestones are lit. Your Launch Blueprint is ready on Today.';
    return 'Your setup is complete. Choose a launch step for this week.';
  }

  ui.guidedMap = (g, entry = {}) => {
    const journey = g?.homeJourney, active = journey ? journey.suggested : 'foundation';
    const setupList = '<ol class="gm-path">' + setup.map(s => setupCard(s,g,active,entry.partial)).join('') + '</ol>';
    const summary = journey?.planningComplete ? 'Foundation ✓ · ' + journey.lit + ' of 7 milestones' : '';
    const preview = '<details class="gm-launch-preview"><summary>M4 to M7 · Launch chapters</summary><ol>' +
      launchTiles.map(t => '<li>M' + Number(t.chapter.number) + ' · ' + esc(t.chapter.label) + '</li>').join('') + '</ol></details>';
    return '<section class="gm-map" aria-labelledby="gm-title"><h1 id="gm-title">My Milestone</h1>' +
      '<div class="gm-welcome"><img src="/images/ember/default.svg" alt="Ember" width="48" height="52"><p>' +
      esc(welcome(active,g,entry)) + '</p></div>' +
      (summary ? '<details class="gm-setup"><summary>' + summary + '</summary>' + setupList + '</details>' +
        '<ol class="gm-path">' + journey.chapters.slice(3).map(c => launchCard(c,g,active)).join('') + '</ol>' +
        (!active ? button('Open my Blueprint →','blueprint','','primary') : '') :
        setupList + preview) + '</section>';
  };

  ui.actions.mapMenu = () => {
    const vision = ui.guide().vision;
    if (!vision.offerings.length) window.MMTreatmentMenu.prepareFirst(vision, ui.host);
    ui.host.showTab('myMenu');
  };
  ui.actions.mapChapter = id => ui.openLaunchTile(id);
  ui.actions.mapPin = id => {
    const g = ui.guide(), chapter = g.homeJourney.suggested;
    const next = ui.chapterWeek(g, chapter);
    if (!g.homeJourney.planningComplete || !ui.host.canWrite() || !next || next.week || next.id !== id) {
      ui.host.refresh();
      return;
    }
    window.MMWeekDesk.pin(ui.host, id);
    if (ui.guide().desk.steps.some(step => step.id === id)) ui.actions.todayChapter(chapter);
  };
})(window.MMConnected);
