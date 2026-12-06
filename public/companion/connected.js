/* Shared presentation and sheet controls for the connected companion screens. */
(function (root) {
  'use strict';
  const actions = Object.create(null);
  const screens = Object.create(null);
  let host;
  const ui = root.MMConnected = {
    actions, screens,
    get host() { return host; },
    get G() { return host.G; },
    get K() { return host.knowledge; },
    guide: () => host.guide(),
    esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    date: value => value ? new Date(value + 'T12:00:00Z').toLocaleDateString('en-US', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}) : '',
    setSafetyStatus(plan, id, status) {
      const prior = plan.comply?.[id] || {};
      return ui.G.setComply(plan, ui.K, id, status, prior.renews, prior.note);
    },
    link: (url, label) => /^https?:\/\//i.test(url || '') ? '<a href="' + ui.esc(url) + '" target="_blank" rel="noopener noreferrer">' + ui.esc(label || 'View source') + '</a>' : '',
    button(label, action, id = '', cls = '') {
      return '<button type="button" class="cx-button ' + cls + '" data-cx="' + action + '" data-id="' + ui.esc(id) + '">' + ui.esc(label) + '</button>';
    },
    page: html => '<article class="cx-page">' + html + '</article>',
    sheet(title, body) {
      return host.openSheet(title, '<div class="cx-sheet"><div class="cx-sheet-head"><h2>' + ui.esc(title) + '</h2><button type="button" class="cx-close" aria-label="Close" data-act="close">×</button></div>' + body + '</div>', true);
    },
    form(title, body, label, save) {
      const sheet = ui.sheet(title, '<form>' + body + '<button type="submit" class="cx-button primary wide">' + ui.esc(label) + '</button></form>');
      sheet.querySelector('form').onsubmit = event => {
        event.preventDefault();
        if (sheet._closeRequested || !host.canWrite()) return;
        if (save(new FormData(event.currentTarget), sheet) === false) return;
        sheet._closeRequested = true;
        host.closeThen(sheet, () => host.refresh());
      };
      return sheet;
    },
    field(label, name, value = '', attrs = 'type="number" min="0" max="1000000" step="0.01"') {
      return '<label class="cx-field"><span>' + ui.esc(label) + '</span><input name="' + ui.esc(name) + '" ' + attrs + ' value="' + ui.esc(value) + '"></label>';
    },
    select(label, name, choices, value) {
      return '<label class="cx-field"><span>' + ui.esc(label) + '</span><select name="' + name + '">' + choices.map(([id, text]) => '<option value="' + ui.esc(id) + '"' + (id === value ? ' selected' : '') + '>' + ui.esc(text) + '</option>').join('') + '</select></label>';
    },
    header(h, guide, tab) {
      host = h;
      const pill = document.querySelector(".cx-pill");
      if (pill) { pill.textContent = tab === "milestone" ? "Edit Foundation" : "Foundation " + guide.foundation.answered + "/" + guide.foundation.total; pill.hidden = false; }
    },
  };
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button[data-cx]');
    if (button && host && actions[button.dataset.cx]) actions[button.dataset.cx](button.dataset.id, button);
  });
  actions.tab = id => host.showTab(id);
})(window);

