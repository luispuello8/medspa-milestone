/* Search: one box that finds every place a thing touches her plan (the founder, December 4, with a mockup).
   The engine finds (G.search, engine/parts/search.js); this file only draws and routes.
   Phone: a full screen sheet with the box at the top. Wider screens: a box and a dropdown in the middle of the page.
   Open it with the search button in the header (and on Today's top strip), "/" or Ctrl/Cmd+K.
   Each row opens the exact place (a service, a Money row, a step, a Service Safety item, a menu item); a row may
   also carry one quick button: + Add service, or + This week. */
(function (root) {
  'use strict';
  const ui = root.MMConnected;
  if (!ui) return;
  const esc = s => ui.esc(s);
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
  let layer = null, opener = null, last = null, query = '';

  ui.searchButton = () => '<button type="button" class="ms-open" data-cx="search" aria-label="Search your plan" title="Search">' + ICON + '</button>';

  const phone = () => window.matchMedia('(max-width: 699px)').matches;
  const marked = (text, q) => {
    const words = String(q || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 2);
    let html = esc(text);
    if (!words.length) return html;
    const lower = String(text).toLowerCase();
    // Mark the first place each of her words starts a word in the title.
    const spans = [];
    words.forEach(w => { const re = new RegExp('(^|[^a-z0-9])' + w.replace(/[^a-z0-9]/g, ''), 'g'); const m = re.exec(lower); if (m) spans.push([m.index + m[1].length, m.index + m[1].length + w.length]); });
    if (!spans.length) return html;
    spans.sort((a, b) => a[0] - b[0]);
    let out = '', at = 0;
    spans.forEach(([a, b]) => { if (a < at) return; out += esc(text.slice(at, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>'; at = b; });
    return out + esc(text.slice(at));
  };
  const short = q => q.kind === 'add-service' ? '+ Add' : q.on ? '✓ Week' : '+ Week';
  const quickName = (q, r) => q.kind === 'add-service' ? 'Add ' + r.title + ' to your services' : (q.on ? 'On this week. Remove: ' : 'Add to this week: ') + r.title;

  function row(r, i) {
    const pill = (r.badge && r.chapter !== 'safety' ? esc(r.badge) + ' · ' : '') + esc(r.path[0]) + (r.path[1] && r.path[1] !== r.path[0] ? ' → ' + esc(r.path[1]) : '');
    const thumb = '<span class="ms-thumb">' + (r.image ? '<img src="' + esc(r.image) + '" alt="" loading="lazy" decoding="async">' : '') + (r.badge ? '<b class="ms-c-' + esc(r.chapter) + '">' + esc(r.badge) + '</b>' : '') + '</span>';
    const go = r.quick ? '' : '<span class="ms-go" aria-hidden="true"><span class="ms-go-label">' + esc(r.action.label) + '</span><span class="ms-chev">›</span></span>';
    const quick = r.quick ? '<button type="button" class="ms-quick' + (r.quick.kind === 'this-week' ? ' ms-week' : '') + (r.quick.on ? ' on' : '') + '" data-ms-quick="' + i + '" aria-pressed="' + (r.quick.kind === 'this-week' ? String(!!r.quick.on) : 'false') + '" aria-label="' + esc(quickName(r.quick, r)) + '"><span class="ms-q-long">' + esc(r.quick.label) + '</span><span class="ms-q-short" aria-hidden="true">' + esc(short(r.quick)) + '</span></button>' : '';
    return '<li class="ms-row">' +
      '<button type="button" class="ms-main" data-ms-go="' + i + '">' + thumb +
        '<span class="ms-text"><strong>' + marked(r.title, query) + '</strong><span class="ms-path ms-c-' + esc(r.chapter) + '">' + pill + '</span>' + (r.preview ? '<small>' + esc(r.preview) + '</small>' : '') + '</span>' + go +
      '</button>' + quick + '</li>';
  }

  function paint() {
    if (!layer) return;
    const g = ui.guide(), s = g.search || {}, copy = s.copy || {};
    last = ui.G.search(g, { query: query, limit: 6 });
    const list = layer.querySelector('.ms-list'), status = layer.querySelector('.ms-status'), hints = layer.querySelector('.ms-hints');
    const has = last.results.length > 0, typed = query.trim().length > 0;
    list.innerHTML = last.results.map(row).join('');
    list.hidden = !has;
    layer.querySelector('.ms-none').hidden = !(typed && !has);
    layer.querySelector('.ms-clear').hidden = !typed;
    layer.classList.toggle('has-results', has);
    hints.hidden = phone() && typed && has;
    status.textContent = typed ? (has ? last.results.length + (last.results.length === 1 ? ' result' : ' results') : (copy.none || '')) : '';
  }

  function hintsHtml(g) {
    const s = g.search || {}, copy = s.copy || {};
    return '<span>' + esc(copy.hintsLabel || 'Try searching:') + '</span>' + (s.hints || []).map(h => '<button type="button" data-ms-hint="' + esc(h) + '">"' + esc(h) + '"</button>').join('<i aria-hidden="true">·</i>');
  }

  function open() {
    if (layer) { layer.querySelector('input').focus(); return; }
    const g = ui.guide(), copy = (g.search || {}).copy || {};
    opener = document.activeElement;
    query = '';
    layer = document.createElement('div');
    layer.className = 'ms-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', 'Search your plan');
    layer.innerHTML = '<div class="ms-scrim" data-ms-close></div><div class="ms-panel">' +
      '<form class="ms-bar" role="search">' + ICON +
        '<input type="search" name="q" placeholder="' + esc(copy.placeholder || 'Search') + '" aria-label="Search your plan" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" maxlength="80">' +
        '<button type="button" class="ms-clear" aria-label="Clear search" hidden>×</button>' +
        '<button type="button" class="ms-cancel" data-ms-close>Cancel</button>' +
      '</form>' +
      '<p class="ms-status" role="status" aria-live="polite"></p>' +
      '<div class="ms-drop"><ul class="ms-list" hidden></ul><p class="ms-none" hidden>' + esc(copy.none || '') + '</p>' +
      '<div class="ms-hints">' + hintsHtml(g) + '</div></div></div>';
    document.body.appendChild(layer);
    document.documentElement.classList.add('ms-is-open');
    const input = layer.querySelector('input');
    input.addEventListener('input', () => { query = input.value; paint(); });
    layer.querySelector('form').addEventListener('submit', e => { e.preventDefault(); input.blur(); if (last && last.results[0]) go(0); });
    layer.querySelector('.ms-clear').addEventListener('click', () => { input.value = ''; query = ''; paint(); input.focus(); });
    layer.addEventListener('click', onClick);
    layer.addEventListener('keydown', onKey);
    requestAnimationFrame(() => layer && layer.classList.add('is-in'));
    paint();
    input.focus({ preventScroll: true });
  }

  function close(restore) {
    if (!layer) return;
    const gone = layer;
    layer = null; last = null;
    document.documentElement.classList.remove('ms-is-open');
    gone.remove();
    if (restore !== false && opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }

  function onClick(e) {
    const t = e.target.closest('[data-ms-close],[data-ms-go],[data-ms-quick],[data-ms-hint]');
    if (!t) return;
    if (t.hasAttribute('data-ms-close')) { close(); return; }
    if (t.dataset.msHint) { const input = layer.querySelector('input'); input.value = t.dataset.msHint; query = input.value; paint(); input.focus(); return; }
    if (t.dataset.msGo) { go(+t.dataset.msGo); return; }
    if (t.dataset.msQuick) quick(+t.dataset.msQuick);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const rows = Array.from(layer.querySelectorAll('.ms-main'));
    const input = layer.querySelector('input');
    const at = rows.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (rows[Math.min(rows.length - 1, at + 1)] || rows[0])?.focus(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); if (at <= 0) input.focus(); else rows[at - 1].focus(); return; }
    if (e.key === 'Tab') {
      // Focus stays inside the search while it is open.
      const all = Array.from(layer.querySelectorAll('input,button:not([hidden])')).filter(el => el.offsetParent !== null);
      if (!all.length) return;
      if (e.shiftKey && document.activeElement === all[0]) { e.preventDefault(); all[all.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === all[all.length - 1]) { e.preventDefault(); all[0].focus(); }
    }
  }

  /* Where each row goes. */
  function go(i) {
    const r = last && last.results[i];
    if (!r) return;
    const a = r.action, host = ui.host;
    close(false);
    if (a.kind === 'open-service') { host.openServices({ serviceId: a.id }); return; }
    if (a.kind === 'view-cost') { ui.showMoneyRow(a.pane, a.id); return; }
    if (a.kind === 'open-menu') { host.keep('menu:return', a.id); host.showTab('myMenu'); return; }
    if (a.kind === 'open-step') {
      ui.openLaunchTile(a.tile); host.refresh();
      if (root.MMWeekDesk && root.MMWeekDesk.detail) root.MMWeekDesk.detail(host, a.id);
      return;
    }
    if (a.kind === 'check-rules') {
      ui.actions.pane('safety');
      host.showTab('milestone', () => {
        const target = document.querySelector('[data-cx="safetyItem"][data-id="' + CSS.escape(a.id) + '"]');
        if (target) target.scrollIntoView({ block: 'center' });
        ui.actions.safetyItem(a.id);
      });
      return;
    }
    if (a.kind === 'open-tab') {
      if (a.tab === 'money') { ui.showMoneyRow(a.pane || 'setup', ''); return; }
      if (a.tab === 'milestone') { ui.actions.pane(a.pane || 'roadmap'); host.showTab('milestone'); return; }
      if (a.tab === 'services') { host.openServices(); return; }
      host.showTab(a.tab);
    }
  }

  function quick(i) {
    const r = last && last.results[i];
    if (!r || !r.quick || !ui.host.canWrite()) return;
    const q = r.quick, host = ui.host;
    if (q.kind === 'add-service') {
      // It joins her vision the way the plus on its card does, and she sees where it landed.
      host.change(p => ui.G.setIntent(p, ui.K, q.id, 'open', host.today()));
      close(false);
      host.openServices({ serviceId: q.id });
      return;
    }
    if (q.kind === 'this-week') {
      ui.actions.week(q.id);
      paint();
      const button = layer && layer.querySelector('[data-ms-quick="' + i + '"]');
      if (button) button.focus();
      const status = layer && layer.querySelector('.ms-status');
      if (status) status.textContent = (q.on ? 'Removed from this week: ' : 'Added to this week: ') + r.title;
    }
  }

  ui.actions.search = () => open();
  document.addEventListener('keydown', e => {
    if (layer || e.defaultPrevented || !ui.host) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K'))) {
      if (document.querySelector('.c-layer.is-open')) return;
      e.preventDefault(); open();
    }
  });
  window.addEventListener('resize', () => { if (layer) paint(); });
})(window);
