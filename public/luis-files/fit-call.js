// Only shown after a confirmed booking in the embedded Calendly frame.
function showThankYou() {
  const sheet = document.getElementById('fit-call');
  if (sheet.open) sheet.close();
  document.querySelectorAll('.hero, #fit-call, #inside, .kitEnd, .tour, .end, .offer, .answers, [data-book], .note').forEach(el => { el.hidden = true; });
  document.getElementById('thanks').hidden = false;
  document.getElementById('preview-label').textContent = 'Before our call';
  document.getElementById('question').textContent = 'Which question will you bring?';
  document.getElementById('print').hidden = false;
  document.title = 'Your call with Luis | Medspa Milestone';
  document.getElementById('thanks-heading').focus({preventScroll:true});
  window.scrollTo(0,0);
}

// Use only the public Calendly URL of the free 15-minute event.
(function () {
  'use strict';
  const trigger = document.getElementById('book-call');
  const region = document.getElementById('fit-call');
  const slot = document.getElementById('schedule');
  const status = document.getElementById('schedule-status');
  const heading = document.getElementById('schedule-heading');
  const fallback = document.querySelector('.fail-links');
  const close = document.getElementById('hide-schedule');
  const eventUrl = (slot.dataset.calendlyUrl || '').trim();
  let initialized = false, ready = false, confirmed = false, timer;
  function track(event) {
    if (typeof window.mmTrack === 'function') window.mmTrack(event);
  }
  function fail() {
    clearTimeout(timer);
    if (ready) return;
    track('fit-load-failed');
    slot.hidden = true;
    status.textContent = 'The calendar couldn’t load here. Open it directly or email me two times that work for you.';
    fallback.hidden = false;
  }
  function showCalendar() {
    if (initialized) return;
    initialized = true;
    if (!/^https:\/\/calendly\.com\/[\w-]+\/[\w-]+\/?$/.test(eventUrl)) {
      track('fit-unconfigured');
      return;
    }
    heading.textContent = 'Choose a time with me';
    slot.hidden = false;
    fallback.hidden = true;
    status.textContent = 'Loading available times from Calendly…';
    window.addEventListener('message', function (msg) {
      const frame = slot.querySelector('iframe');
      if (!frame || msg.origin !== 'https://calendly.com' || msg.source !== frame.contentWindow || !msg.data) return;
      const name = msg.data.event;
      if (confirmed || !['calendly.event_type_viewed','calendly.date_and_time_selected','calendly.event_scheduled'].includes(name)) return;
      clearTimeout(timer);
      if (!ready) {
        ready = true;
        slot.hidden = false;
        status.textContent = '';
        fallback.hidden = true;
        frame.title = 'Schedule a free 15-minute consultation with Luis';
        track('fit-calendar-ready');
      }
      if (name === 'calendly.date_and_time_selected') track('fit-time-selected');
      if (name === 'calendly.event_scheduled') {
        confirmed = true;
        track('fit-booked');
        showThankYou();
      }
    });
    function render() {
      try {
        window.Calendly.initInlineWidget({
          parentElement: slot, resize: true,
          url: eventUrl + '?primary_color=583146&background_color=fcf8f3&text_color=382630',
          utm: { utmSource: 'luis', utmMedium: 'fit-call' }
        });
      } catch (_) { fail(); }
    }
    timer = setTimeout(fail, 16000);
    if (window.Calendly) return render();
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.onload = render;
    script.onerror = fail;
    document.head.appendChild(script);
  }
  function toggle(open) {
    trigger.setAttribute('aria-expanded', String(open));
    // The calendar is a pop-out over the page: a modal dialog, so the page behind it stays still.
    if (!open) { if (region.open) region.close(); return; }
    if (!region.open) region.showModal();
    showCalendar();
    heading.focus({preventScroll:true});
  }
  let opener = trigger;
  function openCalendar(event) {
    event.preventDefault();
    opener = event.currentTarget;
    if (!region.open && !confirmed) track('fit-open');
    toggle(true);
  }
  document.querySelectorAll('#book-call, [data-book]').forEach(link => {
    link.addEventListener('click', openCalendar);
  });
  if (location.hash === '#book') {
    track('fit-open');
    toggle(true);
  }
  close.addEventListener('click', function () { toggle(false); });
  region.addEventListener('close', function () { trigger.setAttribute('aria-expanded', 'false'); if (!confirmed) opener.focus({preventScroll:true}); });
  region.addEventListener('click', function (e) { if (e.target === region) toggle(false); });
  region.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
})();

// No names, responses or notes are stored or sent.
(function () {
  const choices = document.getElementById('choices');
  if (!choices) return;
  const title = document.querySelector('#plan h3');
  const steps = Array.from(document.querySelectorAll('#plan p span'));
  const versions = {
    rent: [title.textContent, ...steps.map(span => span.textContent)],
    post: [
      'This week, make one draft.',
      'Film your own hands setting up a practice tray. Add one sentence about what you learned today. Save it as a draft.',
      'Buying lights or talking on camera. Start with a clip you’re comfortable watching back.',
      'Bring the draft. We’ll work on the first line together and pick a way to share it that feels like you.'
    ],
    cost: [
      'This week, price one service.',
      'Choose one service. List everything you use for one visit, what each item costs per use and how long the whole visit takes.',
      'Designing a full menu. Mark any unknown costs so you know which quotes to ask for.',
      'Bring the list and a price you’re considering. We’ll see what’s left after supplies and what that still needs to cover.'
    ]
  };
  const coaching = document.getElementById('week-example');
  const examples = {
    rent: coaching.textContent,
    cost: 'You bring a facial you’d like to offer. We’ll price the products you use per visit and account for setup and cleanup time. You’ll leave with a draft price and a list of costs to double-check.',
    post: 'You bring a video you’ve been too nervous to post. We’ll write a first line in your own words and practice a voiceover together. You decide when to share it.'
  };
  choices.hidden = false;
  const buttons = choices.querySelectorAll('button');
  buttons.forEach(button => button.addEventListener('click', () => {
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    const [heading, ...text] = versions[button.dataset.plan];
    title.textContent = heading;
    coaching.textContent = examples[button.dataset.plan];
    steps.forEach((step, i) => { step.textContent = text[i]; });
    if (matchMedia('(max-width:760px)').matches) {
      document.getElementById('plan').scrollIntoView({block:'nearest'});
    }
  }));
  const save = document.getElementById('print');
  save.addEventListener('click', () => window.print());
})();
