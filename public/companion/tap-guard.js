/* One guard for ghost taps (audit, Build 170).
   A quick double tap on a phone lands twice in the same spot. When the first tap redraws the screen (+ Today becomes
   "Slot 1 ✓", Now moves a task up, a sheet's Done closes the sheet and uncovers the tab bar), the second tap hits
   whatever is drawn there now and undoes or opens something she never asked for.
   Rule: a second tap within WINDOW ms and RADIUS px of the last one is ignored when it lands on a different control.
   On a touch screen that is any quick second tap; with a mouse it is the second click of a double-click (the browser
   counts it: click detail 2 or more), so a single click is always hers. Tapping the same control again while it is
   still there (a stepper, a toggle) goes through, and so do keyboard presses (detail 0), clicks from scripts (not
   trusted) and the click a label passes on to its own input.
   It listens on window in the capture phase, so it runs before every other click handler on the page. */
(function (root) {
  'use strict';
  const WINDOW = 500, RADIUS = 36;
  const CONTROL = 'button,a[href],summary,label,input,select,textarea,[role=button],[data-act],[data-cx]';
  let last = null, pointer = 'mouse';
  const controlOf = target => (target && target.closest ? target.closest(CONTROL) : null) || target;
  const related = (a, b) => a === b || a.contains?.(b) || b.contains?.(a) || a.control === b || b.control === a;
  root.addEventListener('pointerdown', event => { pointer = event.pointerType || 'mouse'; }, true);
  root.addEventListener('click', event => {
    if (!event.isTrusted || !event.detail) return;
    const now = event.timeStamp, el = controlOf(event.target), quick = pointer !== 'mouse' || event.detail > 1;
    if (quick && last && now - last.at < WINDOW && Math.hypot(event.clientX - last.x, event.clientY - last.y) <= RADIUS && !related(el, last.el)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    last = { at: now, x: event.clientX, y: event.clientY, el };
  }, true);
  root.MMTapGuard = { WINDOW, RADIUS };
})(window);
