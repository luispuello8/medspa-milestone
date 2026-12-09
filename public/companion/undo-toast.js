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
  // It sits 16 px above the floating bottom bar, never on it.
  function place() {
    const nav = document.querySelector('.c-nav'), r = nav && nav.getBoundingClientRect();
    const bottom = r && r.height ? Math.max(16, window.innerHeight - r.top + 16) : 24;
    holder().style.bottom = bottom + 'px';
  }
  function hide() { clearTimeout(timer); timer = 0; if (box) box.innerHTML = ''; }
  function pause() { if (!timer) return; clearTimeout(timer); timer = 0; left = Math.max(800, left - (Date.now() - started)); }
  function resume() { if (timer || !box || !box.firstChild) return; started = Date.now(); timer = setTimeout(hide, left); }

  ui.toastUndo = (message, undo) => {
    const el = holder();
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
  window.addEventListener('resize', () => { if (box && box.firstChild) place(); });
})(window);
