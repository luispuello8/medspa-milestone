/* The filter standard (Build 164, Lu: "we have to standardize menu").

   Every category row in the app ([data-category-filter]) follows one rule:
   - At most three pills show, each with its whole name. Nothing is cut off and the row never scrolls sideways.
   - The chosen pill always shows. When it sits past the ones that fit, it takes the last place.
   - When any choice is left out, a sliders button sits at the end of the row. It opens a small list of every
     choice, with its count when the screen gives one (data-count on the pill), and a tick on the chosen one.
   - A second row marked data-filter-into="<aria-label of the first row>" (a status filter such as All / Have it /
     Still need) moves inside that list, so a view has one row. Its title is its data-filter-title.

   Screens keep drawing their rows as before; this file only hides pills, adds the button and opens the list.
   Choosing from the list clicks the screen's own pill, so every screen keeps its own handler.
   Rows that draw their own filter button (Services, .fd-type-options) are left as they are. */
(function () {
  'use strict';
  const MAX = 3, ICON_ROOM = 44;
  const ICON = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/></svg>';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const pills = rail => Array.from(rail.children).filter(el => el.tagName === 'BUTTON' && !el.classList.contains('cf-more'));
  const pressed = b => b.getAttribute('aria-pressed') === 'true';
  const name = b => (b.dataset.filterName || b.textContent).trim().replace(/\s+/g, ' ');
  const scope = el => el.closest('.c-layer') || document.getElementById('stage') || document;
  const skip = rail => rail.classList.contains('fd-type-options') || rail.hasAttribute('data-filter-into');
  function extraFor(rail) {
    const label = rail.getAttribute('aria-label');
    return label ? Array.from(scope(rail).querySelectorAll('[data-filter-into]')).find(el => el.getAttribute('data-filter-into') === label) || null : null;
  }

  function layout(rail) {
    const all = pills(rail), extra = extraFor(rail);
    if (all.length < 2 && !extra) return;
    const width = rail.clientWidth;
    if (!width) return;   // not laid out yet; the size watcher calls again once it is
    const extraOn = !!extra && pills(extra).findIndex(pressed) > 0;
    const sign = width + '|' + all.map(b => name(b) + (pressed(b) ? '*' : '')).join(',') + '|' + (extra ? (extraOn ? 'on' : 'off') : '');
    if (rail.dataset.cf === sign) return;
    rail.dataset.cf = sign;
    for (const b of all) b.hidden = false;
    const style = getComputedStyle(rail), gap = parseFloat(style.columnGap) || 8;
    const room = width - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    const sizes = all.map(b => b.getBoundingClientRect().width);
    const span = list => list.reduce((t, i) => t + sizes[i], 0) + gap * Math.max(0, list.length - 1);
    const chosen = Math.max(0, all.findIndex(pressed));
    let show = all.map((_, i) => i);
    const fold = !!extra || all.length > MAX || span(show) > room + 0.5;
    if (fold) {
      for (let k = Math.min(MAX, all.length); k >= 1; k--) {
        show = all.map((_, i) => i).slice(0, k);
        if (!show.includes(chosen)) show[k - 1] = chosen;
        if (span(show) + gap + ICON_ROOM <= room + 0.5) break;
      }
    }
    const needed = !!extra || show.length < all.length;
    all.forEach((b, i) => { b.hidden = !show.includes(i); });
    let more = rail.querySelector(':scope > .cf-more');
    if (needed) {
      if (!more) {
        more = document.createElement('button');
        more.type = 'button'; more.className = 'cf-more'; more.innerHTML = ICON;
        more.setAttribute('aria-haspopup', 'dialog'); more.setAttribute('aria-expanded', 'false');
      }
      if (rail.lastElementChild !== more) rail.append(more);
      const hidden = all.length - show.length;
      more.setAttribute('aria-label', (rail.dataset.filterTitle || rail.getAttribute('aria-label') || 'Filter') +
        (hidden ? ': ' + hidden + ' more' : '') + (extraOn ? ', filtered' : ''));
      more.classList.toggle('is-on', extraOn);
    } else if (more) more.remove();
    rail.classList.toggle('cf-row', needed);
  }

  /* The list a sliders button opens. */
  let open = null;
  function close(focusBack) {
    if (!open) return;
    const {pop, button} = open;
    open = null;
    pop.remove();
    button.setAttribute('aria-expanded', 'false');
    if (focusBack && button.isConnected) button.focus({preventScroll: true});
  }
  function section(rail, title) {
    return '<div class="cf-section" role="group" aria-label="' + esc(title) + '">' + (open && open.extra ? '<p class="cf-title">' + esc(title) + '</p>' : '') +
      pills(rail).map((b, i) => '<button type="button" class="cf-option" data-cf-i="' + i + '" aria-pressed="' + pressed(b) + '"><span>' + esc(name(b)) + '</span>' +
        (b.dataset.count != null ? '<small>' + esc(b.dataset.count) + '</small>' : '<small></small>') + '<i aria-hidden="true">' + (pressed(b) ? '✓' : '') + '</i></button>').join('') + '</div>';
  }
  function chips(extra) {
    const title = extra.dataset.filterTitle || extra.getAttribute('aria-label') || 'Filter';
    return '<div class="cf-section" data-cf-extra role="group" aria-label="' + esc(title) + '"><p class="cf-title">' + esc(title) + '</p><div class="cf-chips">' +
      pills(extra).map((b, i) => '<button type="button" data-cf-i="' + i + '" aria-pressed="' + pressed(b) + '">' + esc(name(b)) + '</button>').join('') + '</div></div>';
  }
  function place(pop, button) {
    const r = button.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, edge = 12;
    const left = Math.max(edge, Math.min(r.right - w, innerWidth - w - edge));
    const below = r.bottom + 8, above = r.top - 8 - h;
    pop.style.left = left + 'px';
    pop.style.top = (below + h <= innerHeight - edge || above < edge ? Math.max(edge, Math.min(below, innerHeight - h - edge)) : above) + 'px';
  }
  function show(button) {
    if (open && open.button === button) { close(true); return; }
    close();
    const rail = button.parentElement, extra = extraFor(rail);
    const label = rail.getAttribute('aria-label') || '';
    const pop = document.createElement('div');
    pop.className = 'cf-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', rail.dataset.filterTitle || label || 'Choices');
    open = {pop, button, rail, extra, label, layer: scope(rail), at: Date.now()};
    pop.innerHTML = section(rail, rail.dataset.filterTitle || label || 'Show') + (extra ? chips(extra) : '');
    document.body.append(pop);
    place(pop, button);
    button.setAttribute('aria-expanded', 'true');
    (pop.querySelector('.cf-option[aria-pressed=true]') || pop.querySelector('button'))?.focus({preventScroll: true});
    pop.addEventListener('click', event => {
      const option = event.target.closest('button[data-cf-i]');
      if (!option || !open) return;
      const fromExtra = !!option.closest('[data-cf-extra]');
      const target = pills(fromExtra ? open.extra : open.rail)[Number(option.dataset.cfI)];
      const {layer} = open;
      close();
      if (target && !pressed(target)) target.click();
      /* Focus goes to the chosen pill (or back to the button for the second filter). Some screens redraw a moment
         later, so it is placed again while focus has fallen to the page. */
      const refocus = () => {
        const row = Array.from(layer.querySelectorAll('[data-category-filter]')).find(el => el.getAttribute('aria-label') === label);
        const active = document.activeElement;
        if (!row || (active && active !== document.body && active.isConnected && row.contains(active))) return;
        if (active && active !== document.body && active.isConnected && !active.closest('.cf-pop')) return;
        const focus = fromExtra ? row.querySelector(':scope > .cf-more') : row.querySelector(':scope > button[aria-pressed=true]:not([hidden])');
        (focus || row.querySelector(':scope > .cf-more'))?.focus({preventScroll: true});
      };
      requestAnimationFrame(refocus); setTimeout(refocus, 120); setTimeout(refocus, 320);
    });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest?.('.cf-more');
    if (button) { event.preventDefault(); show(button); }
  });
  document.addEventListener('pointerdown', event => {
    if (open && !open.pop.contains(event.target) && !open.button.contains(event.target)) close();
  }, true);
  document.addEventListener('keydown', event => { if (open && event.key === 'Escape') { event.stopPropagation(); close(true); } }, true);
  addEventListener('scroll', event => { if (open && Date.now() - open.at > 250 && !open.pop.contains(event.target)) close(); }, true);
  addEventListener('resize', () => close());

  /* Lay out every row now and after each redraw. A row watched for size is laid out again when it first appears
     inside a sheet, on rotation, and once the fonts have loaded. */
  const watched = new WeakSet();
  const sizes = 'ResizeObserver' in window ? new ResizeObserver(entries => { for (const e of entries) if (e.target.isConnected) layout(e.target); }) : null;
  function sweep() {
    for (const rail of document.querySelectorAll('[data-category-filter]')) {
      if (skip(rail)) continue;
      layout(rail);
      if (sizes && !watched.has(rail)) { watched.add(rail); sizes.observe(rail); }
    }
    if (open && (!open.rail.isConnected || !open.button.isConnected)) close();
  }
  function start() {
    sweep();
    new MutationObserver(sweep).observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed']});
    document.fonts?.ready.then(() => { for (const rail of document.querySelectorAll('[data-cf]')) delete rail.dataset.cf; sweep(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.MMFilterStandard = {layout, sweep};
})();
