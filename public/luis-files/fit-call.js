// Only shown after a confirmed booking in the embedded Calendly frame.
function showThankYou() {
  document.querySelectorAll('.hero, #fit-call, #ruby, #real-life, #inside, .kitEnd, .tour, .end, .offer, .answers, [data-book], .note').forEach(el => { el.hidden = true; });
  document.getElementById('thanks').hidden = false;
  document.getElementById('preview-label').textContent = 'Before our call';
  document.getElementById('question').textContent = 'What’s on your mind?';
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
    heading.textContent = 'Your free 15-minute call';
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
        frame.title = 'Schedule a free 15-minute fit call with Luis';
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
          // Build 343 (Luis, December 29, 2026): Calendly's own cookie notice is hidden here. On a phone it covered the days.
          // The privacy page names Calendly and says what she types in the calendar goes to Calendly.
          url: eventUrl + '?primary_color=583146&background_color=fcf8f3&text_color=382630&hide_gdpr_banner=1',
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
    region.hidden = !open;
    if (!open) { opener.focus(); return; }
    showCalendar();
    heading.focus({preventScroll:true});
    region.scrollIntoView({block:'start'});
  }
  let opener = trigger;
  function openCalendar(event) {
    event.preventDefault();
    opener = event.currentTarget;
    if (region.hidden && !confirmed) track('fit-open');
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
  region.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
})();

// No names, responses or notes are stored or sent.
(function () {
  const choices = document.getElementById('choices');
  if (!choices) return;
  const steps = Array.from(document.querySelectorAll('#plan p span'));
  const versions = {
    "life": [
        "“What would you want your own business to give you more time for?”",
        "Maybe it’s picking up your kids from school or being home for dinner. What’s one part of your week you’d love to have back?"
    ],
    "own": [
        "“What’s one decision you wish you could make for yourself at work?”",
        "Maybe you’d give a nervous first-time client an extra 15 minutes, choose the products you use or stop booking people back to back. Which choice would make the biggest difference to you?"
    ],
    "rent": [
        "“What would you need to feel safe taking that first step?”",
        "You might be comfortable seeing clients one Saturday a month while you keep your job. Or even one slow month of rent might feel like too much. Where’s that line for you?"
    ],
    "post": [
        "“Who do you picture seeing your first post?”",
        "It might be a classmate, a coworker or someone you’d love to have as a client. I’d like to hear what you wish you could tell them about your work."
    ],
    "cost": [
        "“What would you love your business to pay for first?”",
        "Maybe it’s groceries for the week. Maybe it’s enough to give up one shift at your job. I want to know what earning your own income would change for you."
    ]
};
  const coaching = document.getElementById('week-example');
  const examples = {
    "life": "You bring your weekly schedule. We’ll mark the time you want to keep for family, map out appointment hours around it and check whether the numbers work. We’ll revisit it at your next check-in.",
    "own": "We’ll build a sample day around the way you want to care for clients. If you want more time between visits, we’ll see what that changes for your booking settings, prices and take-home pay.",
    "rent": "We’ll compare the cost of renting by the day with a monthly suite. Then we’ll look at how many visits each option would take and whether they fit around your job.",
    "post": "You bring one thing you learned in class or at work. We’ll turn it into a short voiceover, practice it together and talk about how it felt at our next check-in. You decide when to share it.",
    "cost": "You choose a take-home goal. We’ll look at your service price, product costs and monthly expenses, then estimate how many appointments you’d need and compare that with your available hours."
};
  choices.hidden = false;
  const buttons = choices.querySelectorAll('button');
  buttons.forEach(button => button.addEventListener('click', () => {
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    const text = versions[button.dataset.plan];
    coaching.textContent = examples[button.dataset.plan];
    steps.forEach((step, i) => { step.textContent = text[i]; });
    if (matchMedia('(max-width:760px)').matches) {
      document.getElementById('plan').scrollIntoView({block:'nearest'});
    }
  }));
  const save = document.getElementById('print');
  save.addEventListener('click', () => window.print());
})();
