/* Connected action toasts with one-tap Undo (the founder's brief, December 4, "Polish layer").
   ui.undoable(message, write) runs one engine write on her plan, then shows a dark pill above the bottom bar:
   "<message> · Undo". Undo puts back the plan exactly as it was before that write, but only while nothing else
   has changed it since (a later change is never thrown away). One toast at a time; it leaves after 4 seconds,
   and waits while the pointer or focus is on it. Screens that stay open (search) listen for "mm:plan". */
(function (root) {
  'use strict';
  const ui = root.MMConnected;
  if (!ui) return;
  let box = null, timer = 0, left = 4000, started = 0;

  function holder() {
    if (box && box.isConnected) return box;
    box = document.createElement('div');
    box.className = 'mm-toast-holder';
    box.setAttribute('aria-live', 'polite');
    box.setAttribute('role', 'status');
    document.body.appendChild(box);
    box.addEventListener('mouseenter', pause); box.addEventListener('mouseleave', resume);
    box.addEventListener('focusin', pause); box.addEventListener('focusout', resume);
    return box;
  }
  /* One place for every toast (Build 174, the founder's go-ahead on the audit ideas): 16 px above the bottom bar,
     clear of the header and its profile picture (the plain toast used to sit on top of them). While a sheet is open the
     bar is hidden and the sheet's own buttons are at the bottom, so a toast shows at the top, over the backdrop.
     The plain toast (host.toast, a .c-toast) is placed here too, and only one toast shows at a time. */
  function spot() {
    if (document.documentElement.classList.contains('has-layer')) return {top: true};
    const nav = document.querySelector('.c-nav'), r = nav && nav.getBoundingClientRect();
    return {bottom: r && r.height && r.top > window.innerHeight / 2 ? Math.max(16, window.innerHeight - r.top + 16) : 24};
  }
  function place() {
    const s = spot(), el = holder();
    el.style.top = s.top ? 'calc(8px + env(safe-area-inset-top, 0px))' : 'auto';
    el.style.bottom = s.top ? 'auto' : s.bottom + 'px';
  }
  function placePlain(t) {
    const s = spot();
    t.classList.toggle('is-low', !s.top);
    t.style.bottom = s.top ? '' : s.bottom + 'px';
  }
  new MutationObserver(list => {
    for (const m of list) for (const n of m.addedNodes) if (n.classList && n.classList.contains('c-toast')) { hide(); placePlain(n); }
  }).observe(document.body, {childList: true});
  // A toast said just before a sheet closes (or opens) moves with it: to the bar once the sheet is gone.
  let layered = document.documentElement.classList.contains('has-layer');
  new MutationObserver(() => {
    const now = document.documentElement.classList.contains('has-layer');
    if (now === layered) return;
    layered = now;
    if (box && box.firstChild) place();
    for (const t of document.querySelectorAll('.c-toast')) placePlain(t);
  }).observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
  function hide() { clearTimeout(timer); timer = 0; if (box) box.innerHTML = ''; }
  function pause() { if (!timer) return; clearTimeout(timer); timer = 0; left = Math.max(800, left - (Date.now() - started)); }
  function resume() { if (timer || !box || !box.firstChild) return; started = Date.now(); timer = setTimeout(hide, left); }

  ui.toastUndo = (message, undo) => {
    const el = holder();
    for (const plain of document.querySelectorAll('.c-toast')) plain.remove();
    place();
    clearTimeout(timer);
    el.innerHTML = '<div class="mm-toast"><span>' + ui.esc(message) + '</span>' + (undo ? '<button type="button">Undo</button>' : '') + '</div>';
    const button = el.querySelector('button');
    if (button) button.addEventListener('click', () => { hide(); undo(); });
    left = 4000; started = Date.now(); timer = setTimeout(hide, left);
  };

  ui.undoable = (message, write) => {
    const host = ui.host;
    if (!host || !host.canWrite()) return false;
    let before = null, after = null;
    host.change(p => { before = p; after = write(p); return after; });
    if (!after || after === before) return false;
    /* Saving can hand back a fresh copy (the opening inventory sync, Build 124), so Undo compares against the plan as saved. */
    let saved = after;
    host.change(p => { saved = p; return null; }, true);
    ui.toastUndo(message, () => {
      let undone = false;
      host.change(p => { if (p !== saved) return p; undone = true; return before; });
      if (undone) { host.refresh(); document.dispatchEvent(new CustomEvent('mm:plan')); }
    });
    return true;
  };
  window.addEventListener('resize', () => { if (box && box.firstChild) place(); for (const t of document.querySelectorAll('.c-toast')) placePlain(t); });
})(window);
