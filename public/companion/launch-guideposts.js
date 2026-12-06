/* These signposts read the same menu and week that Money and Today display. */
(function (ui) {
  'use strict';
  const openSteps = guide => guide.desk.steps.filter(step => step.state === 'open' || step.state === 'waiting');
  const practiceButton = label => ui.button(label, 'launchSteps');
  ui.actions.launchSteps=()=>ui.openLaunchTile('');
  const guidance = [
    ['Services & My Menu', 'Choose your opening treatments and give each visit a price.'],
    ['Money', 'See what each visit leaves after supplies and which costs still need a figure.'],
    ['My Milestone', 'Choose a launch step to work on this week.'],
    ['Today', 'Come back here to open that step and record your progress.']
  ];

  ui.actions.launchGuide = () => {
    ui.sheet('How to use your plan', '<ol class="lp-guide">' + guidance.map(([title, description]) =>
      '<li><strong>' + title + '</strong><p>' + description + '</p></li>').join('') + '</ol>' +
      '<button class="cx-button primary" data-cx="launchSteps">Open My Milestone</button>');
  };

  ui.practiceLink = guide => '<aside class="lp-link"><span>' +
    (openSteps(guide).length ? 'Your launch week' : 'Your next launch step') +
    '</span>' + practiceButton('Open My Milestone →') + '</aside>';

  function firstBusiness(guide) {
    const week=openSteps(guide);
    if (week.length>=guide.desk.size || week.some(i=>i.tile==='business')) return null;
    return guide.recommended.find(i=>i.tile==='business' && i.state==='open' && !i.week && !i.waitsOn.length) || null;
  }
  ui.profitsToday = (guide, synced) => {
    if (!guide.vision.myMenu.locked || !ui.host.canWrite()) return '';
    const step=firstBusiness(guide), review=guide.money.review;
    const ready=review.canReview && !review.current;
    const note=[ready?'This marks your current numbers reviewed.':'',step?'Adds “'+step.title+'” to this week.':'Opens your current week.'].filter(Boolean).join(' ');
    return '<aside class="lp-bridge pf-today" id="pf-today" data-profits-today'+(synced?'':' hidden')+'><p>'+ui.esc(note)+'</p>'+ui.button('Start Step 1 on Today →','startBusinessToday',step?.id||'','primary')+'</aside>';
  };
  ui.actions.startBusinessToday = id => {
    if (!ui.host.canWrite() || !ui.profitsSynced()) return;
    const guide=ui.guide(), next=firstBusiness(guide), review=guide.money.review;
    if (!guide.vision.myMenu.locked || (next?.id||'')!==id) { ui.host.refresh(); return; }
    if ((review.canReview && !review.current) || next) ui.host.change(plan=>{
      if (review.canReview && !review.current) plan=ui.G.reviewMoney(plan,ui.K,review.rev,ui.host.today());
      return next ? ui.G.pinStep(plan,ui.K,next.id,guide.desk.weekOf) : plan;
    },true);
    const chapter=guide.homeJourney.chapters.find(c=>c.id==='business');
    if(chapter && chapter.state!=='lit')ui.actions.todayChapter('business');else ui.host.showTab('today');
  };

  ui.practiceWeek = guide => {
    const week = openSteps(guide);
    const next = guide.desk.suggested;
    const current = week[0] || next;
    let title = 'Your launch plan', note = 'You can revisit your launch steps in My Milestone.';
    if (week.length) {
      title = current.title;
      note = 'On your plan for this week. Open Today to pick up here.';
    } else if (next) {
      title = next.title;
      note = next.whyFirst || next.why || '';
    } else if (guide.roadmap.complete) {
      title = 'Your launch steps are complete';
      note = 'Your Blueprint on Today includes the decisions you recorded.';
    }
    const add = !week.length && next && !next.week && ui.host.canWrite();
    return '<section class="lp-bridge"><p class="c-eyebrow">' +
      (week.length ? 'This week' : next ? 'Recommended launch step' : 'Your launch plan') +
      '</p><h2>' + ui.esc(title) + '</h2><p>' + ui.esc(note) + '</p>' +
      (add ? ui.button('Add to this week & see it on Today', 'startLaunchWeek', next.id, 'primary') :
        ui.button('Open Today', 'launchWeekOnToday', '', 'primary')) + '</section>';
  };

  ui.actions.launchWeekOnToday = () => ui.host.showTab('today', () => {
    const card = document.querySelector('.th-plan');
    if (card) {
      card.tabIndex = -1;
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: 'nearest' });
    }
  });

  ui.actions.startLaunchWeek = id => {
    const guide = ui.guide();
    if (!ui.host.canWrite() || guide.desk.suggested?.id !== id || guide.desk.suggested.week || openSteps(guide).length) {
      ui.host.refresh();
      return;
    }
    window.MMWeekDesk.pin(ui.host, id);
    if (openSteps(ui.guide()).some(step => step.id === id)) ui.actions.launchWeekOnToday();
  };
})(window.MMConnected);
