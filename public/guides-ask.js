/* "Ask Luis a question" (Build 351).
   1. The form at the end of a guide (#ask-form): checks the three fields, runs the silent human check (Turnstile,
      loaded the first time she touches the form) and posts to /api/guide-questions.
   2. The page an email link opens (/guides/question): #c=TOKEN lets a reader confirm, #r=TOKEN lets Luis answer.
      Nothing is sent until a button is tapped.
   3. Build 357: The Future Founders Club invitation under the box (#club-form): one field, her email. It posts to
      /api/guide-questions/join, and /guides/question#j=TOKEN is where she taps to join.
   Visitor counts get the guide's name and nothing else: never the question, the name or the email. */
(function () {
  'use strict';
  var root = window, doc = document;
  var $ = function (id) { return doc.getElementById(id); };
  var article = doc.querySelector('[data-guide]');
  var slug = article ? article.getAttribute('data-guide') : '';
  function track(name) { try { if (root.mmTrack) root.mmTrack(name, { guide: slug }); } catch (e) {} }
  function post(path, body) {
    return fetch('/api/guide-questions' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, data: j || {} }; }); })
      .catch(function () { return { ok: false, status: 0, data: { error: 'No connection. Check your internet and try again.' } }; });
  }
  function teller(el) { return function (text, bad) { el.textContent = text || ''; el.classList.toggle('is-bad', !!bad); }; }
  /* The human check is one script for both forms. It is asked for the first time she touches either one. */
  var tsWaiting = [], tsLoading = false;
  function humanCheck(ready, failed) {
    if (root.turnstile) return ready();
    tsWaiting.push([ready, failed]);
    if (tsLoading) return;
    tsLoading = true;
    var s = doc.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
    s.onload = function () { var w = tsWaiting; tsWaiting = []; w.forEach(function (x) { x[0](); }); };
    s.onerror = function () { tsLoading = false; var w = tsWaiting; tsWaiting = []; w.forEach(function (x) { x[1](); }); };
    doc.head.appendChild(s);
  }

  /* ---------- 1. the form on a guide ---------- */
  var form = $('ask-form');
  if (form) (function () {
    var q = $('ask-q'), name = $('ask-name'), email = $('ask-email'), join = $('ask-join'), trap = $('ask-note2'), done = $('ask-done');
    var btn = form.querySelector('button[type=submit]'), label = btn.textContent, say = teller($('ask-status'));
    var key = form.getAttribute('data-sitekey'), token = '', widget = null, waiting = false, busy = false, started = false;

    function free() { busy = false; waiting = false; btn.disabled = false; btn.textContent = label; }
    function mount() {
      if (widget !== null || !root.turnstile) return;
      widget = root.turnstile.render('#ask-check', { sitekey: key, action: 'guide_question', appearance: 'interaction-only',
        callback: function (t) { token = t; if (waiting) { waiting = false; send(); } },
        'expired-callback': function () { token = ''; },
        'error-callback': function () { token = ''; if (waiting) { free(); say('The human check did not load. Try again.', true); } } });
    }
    function load() { humanCheck(mount, function () { if (waiting) { free(); say('The human check did not load. Try again.', true); } }); }
    form.addEventListener('focusin', function () { load(); if (!started) { started = true; track('guide_question_start'); } });

    function fail(el, text) { say(text, true); el.setAttribute('aria-invalid', 'true'); el.focus(); return false; }
    form.addEventListener('input', function (e) { if (e.target.getAttribute && e.target.getAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); say(''); } });
    function check() {
      [q, name, email].forEach(function (el) { el.removeAttribute('aria-invalid'); });
      var text = q.value.replace(/\s+/g, ' ').trim();
      if (text.length < 10) return fail(q, 'Write a full sentence.');
      if (/https?:|www\.|[<>]|[a-z0-9-]\.(?:com|net|org|io|ly|info|biz|xyz|ru|cn|top|site|online|shop|store|link|click)\b/i.test(text)) return fail(q, 'Please ask without links.');
      if (!name.value.trim()) return fail(name, 'Add your first name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) return fail(email, 'Check your email address.');
      return true;
    }
    function send() {
      post('', { slug: slug, question: q.value, name: name.value, email: email.value, join: join.checked, website: trap.value, token: token, src: (article && article.getAttribute('data-src')) || '' }).then(function (r) {
        free();
        if (r.ok) { say(''); form.hidden = true; form.parentNode.classList.add('is-done'); done.hidden = false; done.focus(); track('guide_question_sent'); return; }
        token = '';
        try { if (root.turnstile && widget !== null) root.turnstile.reset(widget); } catch (e) {}
        var f = r.data.field && form.querySelector('[name="' + r.data.field + '"]');
        if (f) fail(f, r.data.error); else say(r.data.error || 'That did not go through. Please try again.', true);
      });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy || !check()) return;
      busy = true; btn.disabled = true; btn.textContent = 'Sending…'; say('');
      if (token) return send();
      waiting = true; load();
      setTimeout(function () { if (waiting) say('Checking that you are a person. One moment.'); }, 1500);
      setTimeout(function () { if (waiting) { free(); say('The human check is taking too long. Tap the button again.', true); } }, 45000);
    });
  })();

  /* ---------- 3. The Future Founders Club invitation (Build 357) ---------- */
  var club = $('club-form');
  if (club) (function () {
    var email = $('club-email'), trap = $('club-note2'), done = $('club-done');
    var btn = club.querySelector('button[type=submit]'), say = teller($('club-status'));
    /* The button's own words and arrow, kept as nodes so they can be put back after "Sending…". */
    var label = Array.prototype.map.call(btn.childNodes, function (n) { return n.cloneNode(true); });
    var key = club.getAttribute('data-sitekey'), token = '', widget = null, waiting = false, busy = false, started = false;

    function free() { busy = false; waiting = false; btn.disabled = false; btn.textContent = ''; label.forEach(function (n) { btn.appendChild(n.cloneNode(true)); }); }
    function mount() {
      if (widget !== null || !root.turnstile) return;
      widget = root.turnstile.render('#club-check', { sitekey: key, action: 'club_join', appearance: 'interaction-only',
        callback: function (t) { token = t; if (waiting) { waiting = false; send(); } },
        'expired-callback': function () { token = ''; },
        'error-callback': function () { token = ''; if (waiting) { free(); say('The human check did not load. Try again.', true); } } });
    }
    function load() { humanCheck(mount, function () { if (waiting) { free(); say('The human check did not load. Try again.', true); } }); }
    club.addEventListener('focusin', function () { load(); if (!started) { started = true; track('guide_club_start'); } });
    club.addEventListener('input', function () { if (email.getAttribute('aria-invalid')) { email.removeAttribute('aria-invalid'); say(''); } });
    function send() {
      post('/join', { slug: slug, email: email.value, website: trap.value, token: token, src: (article && article.getAttribute('data-src')) || '' }).then(function (r) {
        free();
        if (r.ok) { say(''); club.hidden = true; done.hidden = false; done.focus(); track('guide_club_sent'); return; }
        token = '';
        try { if (root.turnstile && widget !== null) root.turnstile.reset(widget); } catch (e) {}
        if (r.data.field === 'email') { email.setAttribute('aria-invalid', 'true'); email.focus(); }
        say(r.data.error || 'That did not go through. Please try again.', true);
      });
    }
    club.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { say('Check your email address.', true); email.setAttribute('aria-invalid', 'true'); email.focus(); return; }
      busy = true; btn.disabled = true; btn.textContent = 'Sending…'; say('');
      if (token) return send();
      waiting = true; load();
      setTimeout(function () { if (waiting) say('Checking that you are a person. One moment.'); }, 1500);
      setTimeout(function () { if (waiting) { free(); say('The human check is taking too long. Tap the button again.', true); } }, 45000);
    });
  })();

  /* ---------- 2. the page an email link opens ---------- */
  var title = $('qp-title');
  if (title) (function () {
    var eyebrow = $('qp-eyebrow'), text = $('qp-text'), say = teller($('qp-status')), back = $('qp-back'), backLink = $('qp-back-link');
    var confirmBox = $('qp-confirm'), reviewBox = $('qp-review');
    var m = /^#([crj])=([a-f0-9]{64})$/.exec(location.hash || ''), kind = m ? m[1] : '', token = m ? m[2] : '';
    function toTop() { try { root.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { root.scrollTo(0, 0); } }
    function show(head, body, focus) { title.textContent = head; text.textContent = body || ''; text.hidden = !body; if (focus) { title.focus({ preventScroll: true }); toTop(); } }
    function goBack(link, words) { if (link && /^\/guides\/[a-z0-9-]+$/.test(link)) { backLink.href = link + '#ask'; } backLink.textContent = words || 'Back to the guide'; back.hidden = false; }
    function bad(words) { confirmBox.hidden = true; reviewBox.hidden = true; show('This link does not work.', words || 'Ask your question again at the end of any guide.', true); backLink.href = '/guides'; goBack('', 'Go to the blog'); }

    if (!kind) return bad();

    if (kind === 'c' || kind === 'j') {
      var yes = $('qp-yes'), joining = kind === 'j';
      /* What she sent may be an answer to Luis's question, so this page says "it", not "your question". */
      eyebrow.textContent = joining ? 'The Future Founders Club' : 'For Luis';
      if (joining) yes.textContent = 'Yes, add me';
      show(joining ? 'Join the Club?' : 'Send it to Luis?', joining ? 'One tap and you are in. This step shows us you are a real person.' : 'One tap and it is on its way. This step shows us you are a real person.');
      confirmBox.hidden = false;
      yes.addEventListener('click', function () {
        if (yes.disabled) return;
        yes.disabled = true; say('');
        post('/confirm', { token: token }).then(function (r) {
          if (r.ok) {
            confirmBox.hidden = true;
            if (r.data.club) show(r.data.already ? 'You are already in.' : 'You are in.', 'Luis’s new guides will come to this email. Every email has a link to leave.', true);
            else show(r.data.already ? 'You already sent this one.' : 'Sent. Thank you.', 'Luis reads every one. You get an email when Luis writes back.', true);
            return goBack(r.data.link);
          }
          if (r.status === 404 || r.status === 400) return bad(joining ? 'This link is not valid, or it is more than 7 days old. Join again at the end of any guide.' : r.data.error);
          yes.disabled = false; say(r.data.error || 'That did not go through. Tap again.', true);
        });
      });
      return;
    }

    /* Luis's side: read the question, write the answer, post it. */
    var answer = $('qr-answer'), postBtn = $('qr-post'), hideBtn = $('qr-hide'), note = $('qr-note'), who = '';
    function fill(d) {
      who = d.name || 'The reader';
      eyebrow.textContent = 'A question on your guide';
      $('qr-question').textContent = d.question || '';
      if (d.starter) { $('qr-starter').textContent = d.starter; $('qr-starter-row').hidden = false; }
      $('qr-guide').textContent = d.headline || '';
      $('qr-email').textContent = d.email || '';
      $('qr-join').textContent = d.join ? 'Yes, asked to join' : 'No';
      if (d.answer && !answer.value) answer.value = d.answer;
      var live = d.status === 'published', hidden = d.status === 'hidden';
      show(live ? 'Your answer is on the guide.' : hidden ? 'This question is hidden.' : who + (/\?\s*$/.test(d.question || '') ? ' asked you a question.' : ' wrote to you.'),
        live ? (d.stopped ? who + ' stopped our emails, so no email went out. Your answer is on the guide.' : d.mailed ? who + ' got your answer by email. You can still change it below.' : 'It is posted, but the email to ' + who + ' did not go out. Tap the button below to try again.')
          : hidden ? 'It does not show on the guide. To show it, write an answer and post it.' : 'Nothing shows on the guide until you post your answer.');
      postBtn.textContent = live ? 'Update my answer' : 'Post my answer';
      note.textContent = live && d.mailed ? 'A change updates the guide only. ' + who + ' already has your first answer by email.' : live ? 'Your answer shows on the guide with their first name.' : 'Your answer shows on the guide with their first name. They get it by email too.';
      hideBtn.hidden = hidden;
      reviewBox.hidden = false;
      goBack(d.link, 'See the guide');
    }
    function act(action) {
      if (postBtn.disabled) return;
      if (action === 'publish' && answer.value.trim().length < 2) { say('Write your answer first.', true); answer.focus(); return; }
      postBtn.disabled = hideBtn.disabled = true; say('');
      post('/review', { token: token, action: action, answer: answer.value }).then(function (r) {
        postBtn.disabled = hideBtn.disabled = false;
        if (!r.ok) return say(r.data.error || 'That did not go through. Try again.', true);
        fill(r.data); title.focus({ preventScroll: true }); toTop();
        say(action === 'publish' ? 'Posted.' : 'Hidden.');
      });
    }
    show('One moment.', '');
    post('/review', { token: token, action: 'load' }).then(function (r) {
      if (!r.ok) return bad(r.data.error && r.status !== 0 ? 'Open the newest email about this question and tap its button.' : r.data.error);
      fill(r.data);
    });
    answer.addEventListener('input', function () { say(''); });
    postBtn.addEventListener('click', function () { act('publish'); });
    hideBtn.addEventListener('click', function () { act('hide'); });
  })();
})();
