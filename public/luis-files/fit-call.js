// Use only the public Calendly URL of the free 15-minute event.
(function () {
  'use strict';
  const trigger = document.getElementById('book-call');
  const region = document.getElementById('fit-call');
  const slot = document.getElementById('schedule');
  const status = document.getElementById('schedule-status');
  const heading = document.getElementById('schedule-heading');
  const fallback = document.getElementById('request-time');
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
    status.textContent = 'The calendar couldn’t load. Email me and we’ll find a time together.';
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
        frame.title = 'Schedule a free 15-minute fit call with Luis';
        track('fit-calendar-ready');
      }
      if (name === 'calendly.date_and_time_selected') track('fit-time-selected');
      if (name === 'calendly.event_scheduled') {
        confirmed = true;
        track('fit-booked');
        heading.textContent = 'You’re booked.';
        status.textContent = 'Check your email for the confirmation. Bring one question and we’ll take it from there.';
        trigger.querySelector('span').textContent = 'View my booking confirmation';
        trigger.dataset.track = 'luis-confirmation';
        if (!region.hidden) heading.focus();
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
    region.hidden = !open;
    if (!open) { trigger.focus(); return; }
    showCalendar();
    heading.focus({preventScroll:true});
    region.scrollIntoView({block:'start'});
  }
  trigger.addEventListener('click', function () {
    if (region.hidden && !confirmed) track('fit-open');
    toggle(region.hidden);
  });
  close.addEventListener('click', function () { toggle(false); });
  region.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
})();
