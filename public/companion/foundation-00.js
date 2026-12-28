/* Candle 00, My Foundation (Build 175, founder decision December 9, 2026). Contract: docs/contracts/candle-00.md.
   Five opening questions. Keep the original scene IDs for profile edits,
   practice name shortcuts and existing device answers.
   WHAT IT READS   every answer comes from the engine (host.guide()): g.foundation, g.profile, g.practiceName,
                   g.money.capital, g.openingDate, the dec:space-type decision and g.direction.lead. Answers she gave
                   in the assessment are carried forward: Continue skips a question that already has an answer.
   WHAT IT WRITES  only engine writes through host.change(), one tap at a time:
                     G.setBlank(practice_name), G.setPlanningProfile(role, team), G.setFoundation(region | stage |
                     strategy | priority), G.choose / G.reopenDecision('dec:space-type'), G.setCapital, and
                     G.setBlank(opening_date). Her first name goes through host.setFirstName (her plan on this device).
   ON THIS DEVICE  host.keep('foundation:00', { passed: [question numbers], litOn, met }): the questions she answered
                   "Still deciding", "Not sure yet" or "Still exploring" (the engine keeps no value for those), and the
                   day Candle 00 lit here, and met once she has seen Ember's loading screen. Never part of her plan
                   and never sent anywhere. On a new device those questions show once more and the ceremony can play
                   once there.
   EMBER'S LOADING SCREEN (Lu, December 9): Ember holds a tablet while her plan fills in, the first time she opens
                   Candle 00 on this device and at the start of every walk-through. A tap skips it.
   The example founder (Emma, ?sample=1) reads as already set: her Today and My Road stay as they are.
   Nothing here does money arithmetic or decides what fits: Ember's line is the engine's (g.direction.lead.text). */
(function (ui) {
  'use strict';
  const KEY = 'foundation:00', ORDER = [2, 3, 4, 7, 6], TOTAL = ORDER.length;
  const SCENES = [
    { id: 'name', label: 'Your name' },
    { id: 'practice', label: 'Practice name' },
    { id: 'role', label: 'Your role' },
    { id: 'location', label: 'Where you open' },
    { id: 'model', label: 'Your space' },
    { id: 'strategy', label: 'How you start' },
    { id: 'budget', label: 'Your budget' },
    { id: 'date', label: 'Opening date' }
  ];
  const esc = v => ui.esc(v);
  const host = () => ui.host;

  /* ---------- what she has answered ---------- */
  function record() {
    try { const v = JSON.parse(host().recall(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
  }
  function keepRecord(r) {
    const passed = [...new Set((Array.isArray(r.passed) ? r.passed : []).filter(n => Number.isInteger(n) && n >= 1 && n <= SCENES.length))].sort();
    const out = {}; if (passed.length) out.passed = passed; if (r.litOn && ui.G.isDate(r.litOn)) out.litOn = r.litOn;
    if (r.met === true) out.met = true;
    host().keep(KEY, Object.keys(out).length ? JSON.stringify(out) : null);
  }
  function pass(n, on) {
    const r = record(), list = new Set(r.passed || []);
    if (on) list.add(n); else list.delete(n);
    keepRecord({ ...r, passed: [...list] });
  }
  const passedSet = () => new Set(record().passed || []);
  function spaceDecision(g) {
    for (const a of g.areas || []) { const d = (a.decisions || []).find(x => x.id === 'dec:space-type'); if (d) return d; }
    return null;
  }
  const field = (g, id) => (g.foundation.fields || []).find(f => f.id === id) || { value: '', choices: [] };
  /* Her answers as the flow shows them, read from the engine each time. */
  function facts(g) {
    const passed = passedSet(), answers = g.foundation.answers || {}, dec = spaceDecision(g);
    const capital = g.money && typeof g.money.capital === 'number' ? g.money.capital : null;
    const f = {
      name: host().firstName().trim(),
      practice: g.practiceName || '',
      role: (g.profile && g.profile.role) || '',
      team: (g.profile && g.profile.team) || 'unsure',
      region: typeof answers.region === 'string' ? answers.region : '',
      stage: typeof answers.stage === 'string' ? answers.stage : '',
      dec: dec, strategy: field(g, 'strategy').value || '', priority: field(g, 'priority').value || '',
      capital: capital, date: g.openingDate || '', passed: passed
    };
    f.done = {
      name: !!f.name,
      practice: !!f.practice || passed.has(2),
      role: !!f.role,
      location: !!f.region,
      model: f.stage === 'operating' || !!(dec && dec.status !== 'open') || passed.has(5),
      strategy: !!f.strategy,
      budget: (capital !== null || passed.has(7)),
      date: !!f.date || passed.has(8)
    };
    f.count = ORDER.filter(i => f.done[SCENES[i].id]).length;
    return f;
  }
  /* Candle 00 is lit on this device once she completed it here. The example founder reads as set. */
  const isLit = () => host().isSample() || !!record().litOn;
  const nextOpen = (f, after = -1) => ORDER.slice(ORDER.indexOf(after)+1).find(i => !f.done[SCENES[i].id]) ?? -1;
  const firstOpen = f => nextOpen(f, -1);

  /* ---------- words ---------- */
  const money = n => '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
  const longDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const choiceWords = (g, id, value) => { const c = (field(g, id).choices || []).find(x => x[0] === value); return c ? c[1] : ''; };
  const roleWords = role => (ui.G.profileOptions.role || {})[role] || '';
  function spaceWords(f) {
    if (f.stage === 'operating') return 'Already open';
    if (f.dec && f.dec.chosen) return f.dec.chosen.label;
    if (f.dec && f.dec.status === 'settled') return 'You already have a space';
    return f.passed.has(5) ? 'Still exploring' : '';
  }
  function summary(g, f) {
    return [
      [0, 'Your name', f.name],
      [1, 'Practice', f.practice || (f.passed.has(2) ? 'Still deciding' : '')],
      [2, 'Your role', roleWords(f.role)],
      [3, 'Where you open', f.region === 'undecided' ? 'Still deciding' : f.region],
      [4, 'Your space', spaceWords(f)],
      [5, 'How you start', choiceWords(g, 'strategy', f.strategy)],
      [6, 'To put into opening', f.done.budget ? [f.capital !== null ? money(f.capital) : 'Not sure yet', choiceWords(g, 'priority', f.priority)].filter(Boolean).join(' · ') : ''],
      [7, 'Opening date', f.date ? longDate(f.date) : f.passed.has(8) ? 'Still exploring' : '']
    ];
  }

  /* ---------- small drawings ---------- */
  const TICK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m3.5 8.4 2.9 2.9 6.1-6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const FLAME = (lit, size = 18) => '<svg viewBox="0 0 18 24" width="' + Math.round(size * .75) + '" height="' + size + '" aria-hidden="true">' +
    (lit ? '<ellipse cx="9" cy="9.5" rx="7" ry="6.5" fill="#e6a954" opacity=".35"/><path d="M9 1.5c2.4 3.3 3.6 5.9 3.6 8.3 0 2.2-1.6 3.7-3.6 3.7s-3.6-1.5-3.6-3.7c0-2.4 1.2-5 3.6-8.3z" fill="#e6a954"/><path d="M9 4.8c1.2 2 2 3.6 2 5.1 0 1.3-.9 2.3-2 2.3s-2-1-2-2.3c0-1.5.8-3.1 2-5.1z" fill="#fff4cc"/><rect x="5.5" y="13.8" width="7" height="9" rx="2" fill="#fbf3e8"/>'
      : '<rect x="8.3" y="9" width="1.4" height="4.5" rx=".7" fill="#8c7b74"/><rect x="5.5" y="13.5" width="7" height="9" rx="2" fill="#6e5d57"/>') + '</svg>';
  /* Lu's room drawings from the Candle 00 prototype (the design she chose), one per kind of space. */
  const ROOM = {
    suite: '<rect x="10" y="8" width="60" height="40" rx="5" fill="#FFFCF9" stroke="#764A5E" stroke-width="1.5"/><rect x="24" y="20" width="32" height="14" rx="4" fill="#E89566" opacity=".35" stroke="#4A2C3A" stroke-width="1.4"/><circle cx="61" cy="17" r="3.5" fill="#DCEAE2" stroke="#24553A" stroke-width="1.2"/>',
    sublease: '<rect x="8" y="8" width="30" height="40" rx="4" fill="#FFFCF9" stroke="#4A2C3A" stroke-width="1.5"/><rect x="42" y="8" width="30" height="40" rx="4" fill="#FAF5F0" stroke="#B7A396" stroke-width="1.3" stroke-dasharray="3 2"/><rect x="15" y="21" width="16" height="12" rx="3" fill="#E89566" opacity=".4"/>',
    lease: '<path d="M12 22 L40 9 L68 22 V47 H12 V22 Z" fill="#FFFCF9" stroke="#4A2C3A" stroke-width="1.5"/><rect x="33" y="31" width="14" height="16" rx="2" fill="#DCEAE2" stroke="#24553A" stroke-width="1.3"/><circle cx="40" cy="20" r="3" fill="#F3C669"/>',
    open: '<rect x="12" y="14" width="38" height="33" rx="4" fill="#FFFCF9" stroke="#764A5E" stroke-width="1.5"/><rect x="44" y="10" width="24" height="24" rx="4" fill="#FBF0D9" stroke="#4A2C3A" stroke-width="1.5"/><path d="M56 17 V27 M51 22 H61" stroke="#4A2C3A" stroke-width="1.8" stroke-linecap="round"/>',
    exploring: '<circle cx="40" cy="28" r="17" fill="#FFFCF9" stroke="#764A5E" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M40 19 L42.2 25.8 L49 28 L42.2 30.2 L40 37 L37.8 30.2 L31 28 L37.8 25.8 Z" fill="#E89566"/>'
  };
  const room = kind => '<svg class="f00-room" viewBox="0 0 80 56" aria-hidden="true">' + (ROOM[kind] || ROOM.exploring) + '</svg>';
  const STRATEGY_ART = { lean: '/images/candle-01/scene-skin.webp', strategic: '/images/candle-01/scene-peels.webp', elevated: '/images/candle-01/scene-devices.webp' };
  // One line under each picture (Lu's prototype). Her choice's own words come from the engine.
  const STRATEGY_LINE = { lean: 'Hands-on treatments and essential equipment. Protect your investment.', strategic: 'Signature treatments with carefully selected technology.', elevated: 'Advanced devices, premium treatments and a distinctive experience.' };
  const ROLE_HINT = { esthetician: 'Skincare, facials and esthetic care', np: 'Advanced clinical nursing and aesthetic care', rn: 'Clinical aesthetic nursing', pa: 'Medical aesthetics with a physician', md: 'Practice ownership and clinical supervision', other: 'Students, partners and other paths', unsure: 'Choose whenever you are ready' };
  const TAG = 'Candle 00<span class="f00-tag-more"> · My Foundation</span>';
  const EMBER = '<img class="f00-ember-face" src="/images/ember/thoughtful.webp" width="40" height="40" alt="">';

  /* ---------- the flow ---------- */
  let flow = null;   // { layer, body, at, from: 'reveal' | '', trail: [] }
  const asOf = () => host().today();
  function change(fn) { if (!host().canWrite()) return null; return host().change(fn, true); }
  function choiceTile(attr, value, on, title, sub, extra = '') {
    return '<button type="button" class="f00-tile' + (on ? ' is-on' : '') + '" ' + attr + '="' + esc(value) + '" aria-pressed="' + on + '">' + extra +
      '<span class="f00-tile-text"><strong>' + esc(title) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="f00-check" aria-hidden="true">' + (on ? TICK : '') + '</span></button>';
  }
  function chips(f) {
    if (flow.only || !ORDER.includes(flow.at)) return '';
    return '<nav class="f00-chips" aria-label="Your five questions">' + ORDER.map((i, step) => {
      const s = SCENES[i];
      const done = f.done[s.id], on = flow && flow.at === i;
      return '<button type="button" class="f00-chip' + (done ? ' is-done' : '') + (on ? ' is-on' : '') + '" data-f00-jump="' + i + '" aria-label="Question ' + (step + 1) + ', ' + esc(s.label) + (done ? ', answered' : '') + '"' + (on ? ' aria-current="step"' : '') + '>' + (done && !on ? TICK : '0' + (step + 1)) + '</button>';
    }).join('') + '</nav>';
  }
  function scene(g, f, i) {
    const nameTouch = f.name ? ', ' + esc(f.name) : '';
    const carried = '<p class="f00-carried">' + TICK + ' Already in your plan · change it anytime</p>';
    const was = f.done[SCENES[i].id] && flow.fresh && flow.fresh.has(i) ? carried : '';
    if (i === 0) return was + '<div class="f00-ember">' + EMBER + '<p>Hi, I’m Ember. Let’s start with your name.</p></div>' +
      '<h2>What should I call you?</h2><p class="f00-lead">Just your first name. It stays on this device.</p>' +
      '<label class="f00-field"><span>First name</span><input name="f00-name" type="text" maxlength="60" autocomplete="given-name" value="' + esc(f.name) + '" placeholder="Your first name"></label>';
    if (i === 1) return was + '<h2>What is your practice called' + nameTouch + '?</h2><p class="f00-lead">Your practice name appears on Today and My Menu. It stays on this device.</p>' +
      '<label class="f00-field"><span>Practice name</span><input name="f00-practice" type="text" maxlength="60" autocomplete="organization" value="' + esc(f.practice) + '" placeholder="e.g. Skyn Haven"></label>' +
      '<div class="f00-tiles">' + choiceTile('data-f00-practice', 'deciding', !f.practice && f.passed.has(2), 'Still deciding', 'Add your practice name whenever you are ready.') + '</div>';
    if (i === 2) {
      const roles = Object.keys(ui.G.profileOptions.role);
      return was + '<h2>What is your professional role?</h2><p class="f00-lead">It shapes the board, insurance and oversight questions we prepare for your state.</p>' +
        '<div class="f00-tiles">' + roles.map(r => choiceTile('data-f00-role', r, f.role === r, roleWords(r), ROLE_HINT[r] || '')).join('') + '</div>';
    }
    if (i === 3) {
      const known = f.region && f.region !== 'undecided';
      return was + '<h2>Where are you planning to open?</h2><p class="f00-lead">Licensing, facility rules and oversight depend on your state.</p>' +
        '<div class="f00-tiles"><button type="button" class="f00-tile f00-state' + (known ? ' is-on' : '') + '" data-f00-states aria-haspopup="dialog"><span class="f00-tile-text"><small>State or Washington, DC</small><strong>' + esc(known ? f.region : 'Choose your state') + '</strong></span><span class="f00-chev" aria-hidden="true">' + (known ? 'Change' : '›') + '</span></button>' +
        choiceTile('data-f00-region', 'undecided', f.region === 'undecided', 'Still deciding', 'General guidance for now, with a reminder where state rules differ.') + '</div>';
    }
    if (i === 4) {
      const options = f.dec ? f.dec.options || [] : [];
      const chosen = f.stage === 'operating' ? 'open' : f.dec && f.dec.chosen ? f.dec.chosen.option : f.passed.has(5) ? 'exploring' : '';
      const settled = f.dec && f.dec.status === 'settled' && !f.dec.chosen && f.stage !== 'operating' ? '<p class="f00-note">Your assessment says you already have a space. Pick the kind it is, or leave it as it is.</p>' : '';
      return was + '<h2>Picture your future space.</h2><p class="f00-lead">Your space shapes your room setup, sink checks and monthly bills.</p>' + settled +
        '<div class="f00-tiles">' + options.map(o => choiceTile('data-f00-space', o.id, chosen === o.id, o.label, o.bestIf || '', room(o.id))).join('') +
        choiceTile('data-f00-space', 'open', chosen === 'open', 'Already open', 'Improving or growing a practice that is open now.', room('open')) +
        choiceTile('data-f00-space', 'exploring', chosen === 'exploring', 'Still exploring', 'Help me understand my options.', room('exploring')) + '</div>';
    }
    if (i === 5) {
      const choices = field(g, 'strategy').choices || [];
      const cards = choices.filter(c => STRATEGY_ART[c[0]]).map(c => {
        const on = f.strategy === c[0];
        return '<button type="button" class="f00-pic' + (on ? ' is-on' : '') + '" data-f00-strategy="' + esc(c[0]) + '" aria-pressed="' + on + '"><img src="' + STRATEGY_ART[c[0]] + '" alt="" loading="lazy" decoding="async">' +
          '<span class="f00-pic-text"><strong>' + esc(c[1]) + '</strong><small>' + esc(STRATEGY_LINE[c[0]] || '') + '</small></span><span class="f00-check" aria-hidden="true">' + (on ? TICK : '') + '</span></button>';
      }).join('');
      const help = choices.find(c => c[0] === 'undecided');
      return was + '<h2>How do you want to start?</h2><p class="f00-lead">Choosing a direction never sets a budget, a space or a date.</p>' +
        '<div class="f00-pics">' + cards + '</div>' + (help ? '<div class="f00-tiles">' + choiceTile('data-f00-strategy', help[0], f.strategy === help[0], help[1], 'Keep every option open while you decide.') + '</div>' : '');
    }
    if (i === 6) {
      const AMOUNTS = [5000, 10000, 15000, 25000, 50000];
      const preset = f.capital !== null && AMOUNTS.includes(f.capital), custom = f.capital !== null && !preset;
      const open = flow.custom || custom;
      const notSure = f.capital === null && f.passed.has(7) && !flow.custom;
      const priorities = isLit() ? field(g, 'priority').choices || [] : [];
      return was + '<h2>How much are you comfortable investing?</h2><p class="f00-lead">After the cash you keep aside. Every treatment is checked against it.</p>' +
        '<div class="f00-amounts" role="group" aria-label="What you can put into opening">' + AMOUNTS.map(n => '<button type="button" class="f00-amount' + (f.capital === n ? ' is-on' : '') + '" data-f00-amount="' + n + '" aria-pressed="' + (f.capital === n) + '">' + money(n) + '</button>').join('') +
        '<button type="button" class="f00-amount' + (open ? ' is-on' : '') + '" data-f00-amount="custom" aria-pressed="' + !!open + '">Custom amount</button>' +
        '<button type="button" class="f00-amount' + (notSure ? ' is-on' : '') + '" data-f00-amount="unsure" aria-pressed="' + notSure + '">Not sure yet</button></div>' +
        (open ? '<label class="f00-field is-money"><span>Your amount</span><b aria-hidden="true">$</b><input name="f00-capital" type="text" inputmode="numeric" maxlength="11" value="' + (custom ? esc(Number(f.capital).toLocaleString('en-US')) : '') + '" placeholder="12,500"></label>' : '') +
        (notSure ? '<p class="f00-note">Not sure is fine. Nothing is counted as $0, and Money asks again when you are ready.</p>' : '') +
        (priorities.length ? '<h3>What matters most?</h3><div class="f00-tiles is-compact">' + priorities.map(c => choiceTile('data-f00-priority', c[0], f.priority === c[0], c[1], '')).join('') + '</div>' : '');
    }
    const today = asOf(), presets = [['d30', 'In 30 days', ui.G.addDays(today, 30)], ['d60', 'In 60 days', ui.G.addDays(today, 60)], ['d90', 'In 90 days', ui.G.addDays(today, 90)], ['m6', 'In 6 months', addMonths(today, 6)]];
    const match = presets.find(p => p[2] === f.date), picked = f.date && !match;
    return was + '<h2>When would you like to open?</h2><p class="f00-lead">A date to work toward, not a promise. Every step is dated back from it, and you can move it whenever life does.</p>' +
      '<div class="f00-tiles is-compact">' + presets.map(p => choiceTile('data-f00-date', p[0], !!match && match[0] === p[0], p[1], longDate(p[2]))).join('') +
      '<button type="button" class="f00-tile' + (picked || flow.pickDate ? ' is-on' : '') + '" data-f00-date="pick" aria-pressed="' + !!(picked || flow.pickDate) + '"><span class="f00-tile-text"><strong>Pick a date</strong>' + (picked ? '<small>' + esc(longDate(f.date)) + '</small>' : '') + '</span><span class="f00-check" aria-hidden="true">' + (picked ? TICK : '') + '</span></button>' +
      (picked || flow.pickDate ? '<label class="f00-field"><span>Opening date</span><input name="f00-date" type="date" min="' + esc(today) + '" value="' + esc(f.date) + '"></label>' : '') +
      choiceTile('data-f00-date', 'exploring', !f.date && f.passed.has(8), 'Still exploring', 'Plan without a date for now.') + '</div>';
  }
  function addMonths(d, m) {
    const [y, mo, da] = d.split('-').map(Number), t = new Date(Date.UTC(y, mo - 1 + m, 1));
    const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
    t.setUTCDate(Math.min(da, last)); return t.toISOString().slice(0, 10);
  }
  function footer(f, i) {
    const ready = f.done[SCENES[i].id] || (i === 0 && flow.typed) || (i === 1 && flow.typed);
    // Opened for one question from another screen (My Menu's practice name): Save, then back to that screen.
    const back = !flow.only && (flow.trail.length > 0 || ORDER.indexOf(i) > 0 || flow.from === 'reveal');
    const label = flow.only ? 'Save' : flow.from === 'reveal' ? 'Back to my summary' : i === 6 ? 'Review my answers' : 'Continue';
    return '<footer class="f00-foot">' + (back ? '<button type="button" class="f00-back" data-f00-back>Back</button>' : '') +
      '<button type="button" class="c-btn f00-go" data-f00-next' + (ready ? '' : ' disabled') + '>' + label + '</button></footer>';
  }
  function draw(back) {
    const g = host().guide(), f = facts(g), i = flow.at;
    host().setSegs(flow.layer, 0, 0);
    flow.layer.classList.remove('is-ceremony');
    flow.layer.querySelector('.c-flow-tag').innerHTML = TAG;
    const html = '<div class="f00-page" data-f00-scene="' + SCENES[i].id + '">' + chips(f) + '<div class="f00-body">' + scene(g, f, i) + '</div>' + footer(f, i) + '</div>';
    flow.page = host().swap(flow.body, html, back);
    flow.page.classList.add('f00-scroll');
  }
  /* Redraw the same question in place (after a tap), keeping her scroll and focus. */
  function redraw() {
    if (!flow || !flow.page || flow.at < 0) return;
    const g = host().guide(), f = facts(g), top = flow.page.scrollTop, focus = document.activeElement;
    const key = focus && focus.closest && focus.closest('[data-f00-jump],[data-f00-role],[data-f00-region],[data-f00-space],[data-f00-strategy],[data-f00-amount],[data-f00-priority],[data-f00-date],[data-f00-practice],[data-f00-states]');
    const sel = key ? [...key.attributes].filter(a => a.name.startsWith('data-f00-')).map(a => '[' + a.name + '="' + a.value + '"]').join('') : '';
    flow.page.innerHTML = '<div class="f00-page" data-f00-scene="' + SCENES[flow.at].id + '">' + chips(f) + '<div class="f00-body">' + scene(g, f, flow.at) + '</div>' + footer(f, flow.at) + '</div>';
    flow.page.scrollTop = top;
    if (sel) flow.page.querySelector(sel)?.focus({ preventScroll: true });
  }
  function reveal(back) {
    const g = host().guide(), f = facts(g), lit = isLit();
    flow.at = -1; flow.from = '';
    host().setSegs(flow.layer, 0, 0); flow.layer.classList.remove('is-ceremony');
    flow.layer.querySelector('.c-flow-tag').innerHTML = TAG;
    const allRows = summary(g, f);
    const rows = (lit && !flow.walk ? allRows : ORDER.map(i => allRows[i])).map(([n, label, value]) => '<li><button type="button" class="f00-row' + (value ? '' : ' is-open') + '" data-f00-edit="' + n + '"><span><small>' + esc(label) + '</small><strong>' + esc(value || 'Add') + '</strong></span><span class="f00-row-edit" aria-hidden="true">' + (value ? 'Edit' : '›') + '</span></button></li>').join('');
    const left = TOTAL - f.count, all = left === 0;
    const line = g.direction && g.direction.lead ? g.direction.lead.text : '';
    const cta = all ? (lit && !flow.walk ? 'Done' : 'Finish Foundation') : 'Answer ' + left + ' more';
    flow.page = host().swap(flow.body, '<div class="f00-page is-reveal" data-f00-scene="reveal"><div class="f00-body">' +
      '<p class="f00-kicker">' + FLAME(lit, 20) + ' Candle 00 · ' + (lit ? 'Lit' : f.count + ' of ' + TOTAL) + '</p>' +
      '<h2>Here is the practice you are building' + (f.name ? ', ' + esc(f.name) : '') + '.</h2>' +
      (line ? '<div class="f00-ember is-card">' + EMBER + '<p>' + esc(line) + '</p></div>' : '') +
      '<ul class="f00-summary">' + rows + '</ul></div>' +
      '<footer class="f00-foot"><button type="button" class="c-btn f00-go" data-f00-complete>' + esc(cta) + '</button></footer></div>', back);
    flow.page.classList.add('f00-scroll');
  }
  function go(i, back, from = '') { flow.at = i; flow.from = from; flow.custom = false; flow.pickDate = false; flow.typed = false; draw(back); }

  /* Save what she typed (her name, her practice's name, a custom amount, a picked date) before she moves on. */
  function commitTyped() {
    if (!flow || !flow.page) return true;
    const name = flow.page.querySelector('[name=f00-name]');
    if (name) { const v = name.value.trim(); if (!v) return false; if (v !== host().firstName()) host().setFirstName(v); }
    const practice = flow.page.querySelector('[name=f00-practice]');
    if (practice) {
      const v = practice.value.trim(), g = host().guide();
      if (v && v !== g.practiceName) { change(p => ui.G.setBlank(p, ui.K, 'practice_name', v)); pass(2, false); }
      else if (!v && g.practiceName && !passedSet().has(2)) change(p => ui.G.setBlank(p, ui.K, 'practice_name', ''));
    }
    const amount = flow.page.querySelector('[name=f00-capital]');
    if (amount && amount.value.trim()) {
      const n = Number(amount.value.replace(/[^0-9.]/g, ''));
      if (isFinite(n) && n > 0 && n <= 10000000) { change(p => ui.G.setCapital(p, Math.round(n))); pass(7, false); }
    }
    return true;
  }
  function next() {
    if (!commitTyped()) { flow.page.querySelector('[name=f00-name]')?.focus(); return; }
    const f = facts(host().guide());
    if (flow.only) { host().close(); return; }
    if (flow.from === 'reveal') return reveal(true);
    // A walk-through shows every question in order, answered or not.
    const k = flow.walk || flow.guided ? (ORDER[ORDER.indexOf(flow.at)+1] ?? -1) : nextOpen(f, flow.at);
    if (k < 0) return reveal(false);
    flow.trail.push(flow.at); go(k, false);
  }
  function previous() {
    commitTyped();
    if (flow.from === 'reveal') return reveal(true);
    const k = flow.trail.length ? flow.trail.pop() : ORDER[Math.max(0, ORDER.indexOf(flow.at)-1)];
    go(k, true);
  }

  /* ---------- the moment Candle 00 lights ---------- */
  function complete() {
    const g = host().guide(), f = facts(g);
    if (f.count < TOTAL) { flow.trail = []; return go(firstOpen(f), false); }
    // A walk-through plays the ceremony again on purpose; otherwise it plays once.
    if (isLit() && !flow.walk) { host().close(); return; }
    if (!isLit()) keepRecord({ ...record(), litOn: asOf() });
    // Put the actual Road behind the celebration. No duplicate progress model.
    const layer = flow.layer;
    host().closeThen(layer, () => ui.openRoad('services', () => {
      const road = document.querySelector('.mr-road');
      if (!road) return;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const dialog = document.createElement('dialog');
      dialog.className = 'foundation-moment';
      dialog.setAttribute('aria-labelledby','foundation-lit');
      dialog.innerHTML = '<small>00 · FOUNDATION</small><div class="moment-art">'+FLAME(true,100)+'</div>'+
        '<h2 id="foundation-lit">Your first candle is lit'+(f.name?', '+esc(f.name):'')+'.</h2>'+
        '<p>You’ve set your starting point. Next, choose the services you want to offer.</p>'+
        '<button type="button" class="c-btn">See my progress →</button>';
      document.body.append(dialog);
      dialog.addEventListener('close', () => {
        dialog.remove();
        const done = document.querySelector('.hs-done:has(.f00-badge)');
        if (done) done.open = true;
        if (!reduced) fly({x:innerWidth/2, y:innerHeight/2});
        document.querySelector('[data-cx=todayPeriod][data-id=today]')?.focus({preventScroll:true});
      }, {once:true});
      dialog.querySelector('button').onclick = () => dialog.close();
      dialog.showModal();
      host().buzz?.([20,60,30]);
    }));
  }
  /* The lit candle travels from the ceremony to the 00 badge on My Road, by their real places on the screen. */
  function fly(from) {
    const badge = document.querySelector('#stage .f00-badge');
    if (!badge) return;
    const land = () => { badge.classList.add('is-landed'); setTimeout(() => badge.classList.remove('is-landed'), 1600); };
    const still = host().reduceMotion || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const target = badge.querySelector('.f00-badge-flame') || badge, t = target.getBoundingClientRect();
    if (still || !from || typeof document.body.animate !== 'function') return land();
    const to = { x: t.left + t.width / 2, y: t.top + t.height / 2 };
    const flyer = document.createElement('div');
    flyer.className = 'f00-flyer'; flyer.setAttribute('aria-hidden', 'true'); flyer.innerHTML = FLAME(true, 40);
    flyer.style.left = from.x + 'px'; flyer.style.top = from.y + 'px';
    document.body.appendChild(flyer);
    const dx = to.x - from.x, dy = to.y - from.y, lift = Math.min(160, Math.abs(dy) * .35 + 60);
    const anim = flyer.animate([
      { transform: 'translate(-50%,-50%) translate(0,0) scale(1.5)', opacity: 0 },
      { transform: 'translate(-50%,-50%) translate(' + dx * .45 + 'px,' + (dy * .45 - lift) + 'px) scale(1.15)', opacity: 1, offset: .45 },
      { transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px) scale(.55)', opacity: 1 }
    ], { duration: 1100, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' });
    const done = () => { flyer.remove(); land(); };
    anim.onfinish = done; anim.oncancel = done;
  }

  /* ---------- her state: one-tap list ---------- */
  function statesSheet() {
    const g = host().guide(), current = facts(g).region;
    const states = (window.MMModel && window.MMModel.STATES) || [];
    const sheet = ui.sheet('Choose your state', '<label class="f00-field is-find"><span>Find your state</span><input name="f00-find" type="search" autocomplete="off" placeholder="Type to find it"></label>' +
      '<ul class="f00-states">' + states.map(s => '<li><button type="button" class="f00-state-row' + (s === current ? ' is-on' : '') + '" data-f00-pick="' + esc(s) + '" aria-pressed="' + (s === current) + '"><span>' + esc(s) + '</span>' + (s === current ? TICK : '') + '</button></li>').join('') + '</ul>', 'tall');
    sheet.classList.add('f00-states-sheet');
    const find = sheet.querySelector('[name=f00-find]');
    find.addEventListener('input', () => {
      const q = find.value.trim().toLowerCase();
      sheet.querySelectorAll('.f00-states li').forEach(li => { li.hidden = !!q && li.textContent.toLowerCase().indexOf(q) < 0; });
    });
    sheet.addEventListener('click', e => {
      const b = e.target.closest('[data-f00-pick]'); if (!b || sheet._closeRequested) return;
      sheet._closeRequested = true;
      const name = b.dataset.f00Pick;
      change(p => ui.G.setFoundation(p, ui.K, 'region', name));
      host().closeThen(sheet, () => { redraw(); flow && flow.page && flow.page.querySelector('[data-f00-states]')?.focus({ preventScroll: true }); });
    });
    requestAnimationFrame(() => sheet.querySelector('.f00-state-row.is-on')?.scrollIntoView({ block: 'center' }));
  }

  /* ---------- taps inside the flow ---------- */
  function onClick(e) {
    if (!flow) return;
    const t = e.target.closest('button'); if (!t || t.disabled || !flow.layer.contains(t)) return;
    const d = t.dataset, f = () => facts(host().guide());
    if ('f00Exit' in d) { commitTyped(); host().close(); return; }
    // What she typed is saved before any other tap is handled (a phone may not blur the box first).
    if (!('f00Next' in d || 'f00Back' in d || 'f00Jump' in d || 'f00Road' in d || 'f00Complete' in d)) commitTyped();
    if ('f00Complete' in d) { complete(); return; }
    if ('f00Next' in d) { next(); return; }
    if ('f00Back' in d) { previous(); return; }
    if ('f00Jump' in d) { commitTyped(); flow.only = false; const k = Number(d.f00Jump); if (k !== flow.at) { if (flow.at >= 0) flow.trail.push(flow.at); go(k, ORDER.indexOf(k) < ORDER.indexOf(flow.at), flow.from); } return; }
    if ('f00Edit' in d) { flow.trail = []; go(Number(d.f00Edit), false, 'reveal'); return; }
    if ('f00States' in d) { statesSheet(); return; }
    if ('f00Practice' in d) {
      const input = flow.page.querySelector('[name=f00-practice]'); if (input) input.value = '';
      change(p => ui.G.setBlank(p, ui.K, 'practice_name', '')); pass(2, true); flow.typed = false; redraw(); return;
    }
    if ('f00Role' in d) { const team = f().team; change(p => ui.G.setPlanningProfile(p, d.f00Role, team || 'unsure')); redraw(); return; }
    if ('f00Region' in d) { change(p => ui.G.setFoundation(p, ui.K, 'region', 'undecided')); redraw(); return; }
    if ('f00Space' in d) { space(d.f00Space); redraw(); return; }
    if ('f00Strategy' in d) { change(p => ui.G.setFoundation(p, ui.K, 'strategy', d.f00Strategy)); redraw(); return; }
    if ('f00Amount' in d) {
      const v = d.f00Amount;
      if (v === 'custom') { flow.custom = true; redraw(); flow.page.querySelector('[name=f00-capital]')?.focus(); return; }
      flow.custom = false;
      if (v === 'unsure') { change(p => ui.G.setCapital(p, null)); pass(7, true); }
      else { change(p => ui.G.setCapital(p, Number(v))); pass(7, false); }
      redraw(); return;
    }
    if ('f00Priority' in d) { change(p => ui.G.setFoundation(p, ui.K, 'priority', d.f00Priority)); redraw(); return; }
    if ('f00Date' in d) {
      const v = d.f00Date, today = asOf();
      if (v === 'pick') { flow.pickDate = true; redraw(); flow.page.querySelector('[name=f00-date]')?.focus(); return; }
      flow.pickDate = false;
      if (v === 'exploring') { change(p => ui.G.setBlank(p, ui.K, 'opening_date', '')); pass(8, true); }
      else {
        const day = { d30: ui.G.addDays(today, 30), d60: ui.G.addDays(today, 60), d90: ui.G.addDays(today, 90), m6: addMonths(today, 6) }[v];
        if (day) { change(p => ui.G.setBlank(p, ui.K, 'opening_date', day)); pass(8, false); }
      }
      redraw(); return;
    }
  }
  /* Her space: a kind of space (the dec:space-type decision), already open (her stage), or still exploring. */
  function space(v) {
    const g = host().guide(), f = facts(g), today = asOf();
    const appOperating = field(g, 'stage').from === 'app';   // she said Already open here; the assessment's answer stays
    if (v === 'open') { change(p => ui.G.setFoundation(p, ui.K, 'stage', 'operating')); pass(5, false); return; }
    if (v === 'exploring') {
      change(p => { let q = p; if (f.dec && f.dec.status === 'made') q = ui.G.reopenDecision(q, 'dec:space-type', today); if (appOperating) q = ui.G.setFoundation(q, ui.K, 'stage', ''); return q; });
      pass(5, true); return;
    }
    change(p => { let q = appOperating ? ui.G.setFoundation(p, ui.K, 'stage', '') : p; return ui.G.choose(q, ui.K, 'dec:space-type', v, today); });
    pass(5, false);
  }
  function onInput(e) {
    if (!flow || !flow.page || !flow.page.contains(e.target)) return;
    const n = e.target.name;
    if (n === 'f00-name' || n === 'f00-practice') {
      const typed = !!e.target.value.trim();
      if (typed !== flow.typed) { flow.typed = typed; const b = flow.page.querySelector('[data-f00-next]'); if (b) b.disabled = !(typed || (n === 'f00-practice' && facts(host().guide()).done.practice)); }
    }
    if (n === 'f00-capital') {
      const b = flow.page.querySelector('[data-f00-next]'), f = facts(host().guide());
      if (b) b.disabled = !((e.target.value.replace(/[^0-9]/g, '') !== '' || f.capital !== null || f.passed.has(7)));
    }
  }
  function onChange(e) {
    if (!flow || !flow.page || !flow.page.contains(e.target)) return;
    if (e.target.name === 'f00-capital') {
      // Saved now; drawn again on her next tap (redrawing here would pull the button she is tapping from under her finger).
      commitTyped();
      const f = facts(host().guide()), b = flow.page.querySelector('[data-f00-next]'); if (b) b.disabled = !f.done.budget;
    }
    if (e.target.name === 'f00-date') {
      const v = e.target.value;
      if (ui.G.isDate(v) && v >= asOf()) { change(p => ui.G.setBlank(p, ui.K, 'opening_date', v)); pass(8, false); redraw(); }
    }
  }
  function onKey(e) {
    if (!flow || e.key !== 'Enter' || !e.target.matches || !e.target.matches('.f00-field input')) return;
    e.preventDefault();
    const b = flow.page.querySelector('[data-f00-next]');
    if (e.target.name === 'f00-capital') { commitTyped(); redraw(); return; }
    if (b && !b.disabled) next();
  }

  /* ---------- Ember's loading screen ---------- */
  /* A tablet with her plan filling in: four lines tick in, then the 00 candle lights. Drawn here, no picture to load. */
  const ROWS = [[52, 92, .5], [70, 76, .9], [88, 100, 1.3], [106, 64, 1.7]];
  const TABLET = '<svg viewBox="0 0 220 170" aria-hidden="true"><g transform="rotate(-4 110 80)">' +
    '<rect x="22" y="14" width="176" height="132" rx="16" fill="#3b1424"/><rect x="22" y="14" width="176" height="132" rx="16" fill="none" stroke="#ffffff" stroke-opacity=".14"/>' +
    '<rect x="32" y="24" width="156" height="112" rx="9" fill="#fffaf3"/>' +
    '<text x="44" y="42" font-family="Cormorant Garamond, Georgia, serif" font-weight="600" font-size="15" fill="#541e32">My plan</text>' +
    ROWS.map(([y, w, d]) => '<circle cx="48" cy="' + y + '" r="5.5" fill="none" stroke="#e3cfb6" stroke-width="1.5"/>' +
      '<g class="f00-t-tick" style="animation-delay:' + (d + .35) + 's"><circle cx="48" cy="' + y + '" r="5.5" fill="#d4a35a"/><path d="M45.4 ' + y + 'l1.8 1.9 3.4-3.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<rect x="60" y="' + (y - 3) + '" width="' + w + '" height="6" rx="3" fill="#f1e4d4"/>' +
      '<rect class="f00-t-bar" style="animation-delay:' + d + 's" x="60" y="' + (y - 3) + '" width="' + w + '" height="6" rx="3" fill="#541e32" fill-opacity=".78"/>').join('') +
    '<rect x="160" y="44" width="12" height="16" rx="3" fill="#f3e6d3" stroke="#e3cfb6"/><rect x="165.4" y="40" width="1.2" height="4" fill="#8c7b74"/>' +
    '<g class="f00-t-flame"><ellipse cx="166" cy="36" rx="7" ry="7" fill="#e6a954" opacity=".3"/><path d="M166 29.5c1.9 2.5 2.8 4.4 2.8 6.2 0 1.6-1.2 2.8-2.8 2.8s-2.8-1.2-2.8-2.8c0-1.8.9-3.7 2.8-6.2z" fill="#e6a954"/></g>' +
    '</g></svg>';
  /* Ember's arms, drawn over Ember: one points at her plan, one waves. */
  const ARMS = '<svg class="f00-intro-arms" viewBox="0 0 220 170" aria-hidden="true">' +
    '<path d="M47 157Q64 152 75 133" fill="none" stroke="#f0a560" stroke-width="6" stroke-linecap="round"/><circle cx="76.5" cy="131" r="5" fill="#f6b872" stroke="#e08a45" stroke-width="1.2"/>' +
    '<g class="f00-intro-wave"><path d="M2 156Q-10 150-11 135" fill="none" stroke="#f0a560" stroke-width="6" stroke-linecap="round"/><circle cx="-11" cy="132" r="5" fill="#f6b872" stroke="#e08a45" stroke-width="1.2"/></g></svg>';
  function intro(then) {
    const mine = flow, still = host().reduceMotion || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const name = host().firstName().trim();
    flow.at = -3; flow.from = '';
    flow.layer.classList.add('is-intro');
    flow.page = host().swap(flow.body, '<div class="f00-page f00-intro" data-f00-scene="intro" role="status">' +
      '<div class="f00-intro-art">' + TABLET + '<img class="f00-intro-ember" src="/images/ember/thoughtful.webp" width="112" height="112" alt="">' + ARMS + '</div>' +
      '<h2>' + (name ? 'Hi, ' + esc(name) + '. ' : '') + 'Ember is getting your plan ready.</h2>' +
      '<p class="f00-lead">Eight short questions, one at a time. About two minutes.</p>' +
      '<span class="f00-intro-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>', false);
    const page = flow.page;
    let gone = false;
    const done = () => {
      if (gone) return; gone = true; clearTimeout(timer); page.removeEventListener('click', done);
      if (flow !== mine || !mine.layer.isConnected) return;
      mine.layer.classList.remove('is-intro'); then();
    };
    const timer = setTimeout(done, still ? 1400 : 3200);
    page.addEventListener('click', done);
  }

  /* Open the flow: at the summary ('reveal'), at one question (0 to 7), or where she left off. */
  function open(where) {
    if (flow && flow.layer.isConnected) return;
    const h = host(), g = h.guide(), f = facts(g);
    const layer = h.openFlow('My Foundation', 'Candle 00 · My Foundation');
    layer.classList.add('f00-flow');
    const top = layer.querySelector('.c-flow-top');
    top.querySelector('.c-x')?.remove();
    top.insertAdjacentHTML('beforeend', '<button type="button" class="f00-exit" data-f00-exit>Save &amp; exit</button>');
    flow = { layer, body: layer.querySelector('.c-flow-body'), at: 0, from: '', trail: [], walk: where === 'walk', guided: !isLit() && !record().met, only: typeof where === 'number', fresh: new Set(SCENES.map((s, i) => f.done[s.id] ? i : -1).filter(i => i >= 0)) };
    layer.addEventListener('click', onClick);
    layer.addEventListener('input', onInput);
    layer.addEventListener('change', onChange);
    layer.addEventListener('keydown', onKey);
    const mine = flow;
    new MutationObserver((_, o) => { if (!layer.isConnected || layer.classList.contains('is-closing')) { o.disconnect(); if (flow === mine) { mine.dispose && mine.dispose(); flow = null; } } }).observe(layers(), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    // A number opens that question; 'resume' the first one still open; nothing at all, the summary once Candle 00 is
    // lit. With all five answered every way in lands on the summary.
    // 'walk' starts at the first question and shows all five in order, then the summary and the ceremony.
    // Ember's loading screen comes first on a walk-through, and the first time she opens Candle 00 on this device.
    if (where === 'walk') return intro(() => go(ORDER[0], false));
    const k = typeof where === 'number' ? where : flow.guided ? ORDER[0] : firstOpen(f);
    const start = () => { if (where === 'reveal' || k < 0 || (where === undefined && isLit())) reveal(false); else go(k, false); };
    if (!isLit() && !record().met && where !== 'reveal' && typeof where !== 'number') { keepRecord({ ...record(), met: true }); return intro(start); }
    start();
  }
  const layers = () => document.getElementById('layers') || document.body;

  /* ---------- Today and My Road ---------- */
  /* One count for every place that shows it (Today's card, the dial, My Profile): done is Candle 00 lit, answered
     counts the questions with an answer, including the ones she passed with "Still deciding" on this device. */
  const progress = g => ({ done: isLit(), answered: facts(g || host().guide()).count, total: TOTAL });
  ui.foundation00Progress = g => host() ? progress(g) : { done: false, answered: 0, total: TOTAL };
  /* Today's one card on her first day, until Candle 00 is lit (her own picks and anything dated today come first). */
  ui.foundation00Card = g => {
    if (!host()) return '';
    const p = progress(g);
    if (p.done || (g.today && g.today.queue || []).some(c => c.kind !== 'task')) return '';
    const fresh = !record().met;
    const f = facts(g), k = firstOpen(f), all = !fresh && p.answered === TOTAL;
    const started = !fresh && p.answered > 0;
    const title = all ? 'Review my foundation' : started ? 'Continue my foundation' : 'Build my foundation';
    const sub = all ? 'Check your answers before lighting your first candle.' : started ? 'Next: ' + SCENES[k].label.toLowerCase() + '.' : 'Answer five questions to shape your opening plan.';
    const meter = '<span class="f00-meter" aria-hidden="true">' + ORDER.map(i => '<i' + (!fresh && f.done[SCENES[i].id] ? ' class="is-done"' : '') + '></i>').join('') + '</span>';
    return '<section class="tc-deck" aria-label="Your foundation"><article class="tc-card fl-card fl-hero f00-card" data-state="foundation">' +
      '<header><span class="tc-status is-f00">' + FLAME(false, 14) + ' Up next · 00 Foundation</span><span class="tc-pos">' + (fresh ? 0 : p.answered) + ' of ' + TOTAL + '</span></header>' +
      '<div class="tc-body"><div class="tc-text"><h2>' + esc(title) + '</h2><p>' + esc(sub) + '</p></div><img class="tc-photo" src="/images/vision-candle.webp" alt=""></div>' + meter +
      '<div class="tc-actions"><button type="button" class="cx-button primary fl-primary" data-cx="foundation00" data-id="">' + esc(started ? title : 'Let’s get started') + ' →</button></div></article></section>';
  };
  /* A small line at the top of My Road's dial: Candle 00 before the seven. */
  /* Build 180 (Lu, December 9: "lets just focus the card just being the candle"): Candle 00 is the first of the big
     candles on My Road's card, drawn like the seven: its flame, its name and a thin bar. How many of the five she has
     answered is in its spoken label, not on the card. o.current: it is the candle she is on. o.finish: its moment of
     lighting is playing (home-stairs.js ui.homeStairs.finish: a class, a style and the check), so the ceremony's
     flight lands on it, a check draws and it folds into Completed. */
  ui.foundation00Badge = (g, o = {}) => {
    if (!host()) return '';
    const p = progress(g), lit = p.done, started = !lit && p.answered > 0, pct = lit ? 100 : Math.round(100 * p.answered / TOTAL), fin = o.finish, current = o.current;
    return '<button type="button" class="hs-pillar f00-badge' + (lit ? ' is-lit is-done' : '') + (started ? ' is-started' : '') + (current ? ' is-current' : '') + (fin ? fin.cls : '') + '" data-candle="foundation" data-cx="foundation00Badge" data-id="" aria-label="Candle 00, My Foundation, ' + esc(fin ? 'just lit' : lit ? 'set' : p.answered + ' of ' + TOTAL + ' answered') + '"' + (current ? ' aria-current="step"' : '') + (fin ? fin.style : '') + '>' +
      '<span class="hs-flame f00-badge-flame">' + FLAME(lit || started, 18) + '</span><strong>Foundation</strong><span class="hs-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' + (fin ? fin.check : '') + '</button>';
  };
  /* data-id: '' (the summary once lit, else the first open question), 'resume', 'reveal', 'walk' (every question in
     order, then the ceremony, even when lit) or a question number 0-7 (that question alone: Save returns her to the
     screen she came from, as My Menu's practice name does). */
  ui.actions.foundation00 = id => open(id === 'reveal' || id === 'resume' || id === 'walk' ? id : /^[0-7]$/.test(id || '') ? Number(id) : undefined);
  ui.actions.foundation00Badge = () => { if (isLit() && ui.actions.foundation) ui.actions.foundation(); else open(); };
  ui.foundation00 = { open, isLit, facts: g => facts(g || host().guide()), scenes: SCENES.map(s => s.id), room };   // room: the drawing of a kind of space, shared with Module 06 of the program (Build 305)
})(window.MMConnected);
