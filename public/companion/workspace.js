/* Today's workspace (Claude, Build 238; the finalized MVP direction of December 12, approved by the founder).
   Four cards under Today's task card, in place of the week strip and the My Suite card:

     Inventory    what lasts: room essentials, treatment equipment, content creation   (inventory.js, scope "durable")
     Supplies     the products her treatments use, as a checklist                      (inventory.js, scope "supplies")
     Vendors      her supplier accounts, one status each                               (today-drawers.js)
     My Calendar  her week                                                             (today.js, the week sheet)

   Each card opens a place that already existed and says one real thing about it, or nothing at all: a count is read
   from her plan each time and is never a made-up zero. This file saves nothing.
   To add or change a card: one entry in `cards` below. The counts come from ui.suiteCounts (my-suite.js). */
(function (ui) {
  'use strict';
  const {esc} = ui;
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const ICON = {
    inventory: svg('M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8'),
    supplies: svg('M10 3h4 M12 3v3 M9 6h6l1.5 3v11a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V9z M7.5 13h9'),
    vendors: svg('M4 10l1.5-5h13L20 10 M4 10h16 M5 10v9h14v-9 M10 19v-5h4v5'),
    calendar: svg('M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z M4 10.5h16 M8 4v4 M16 4v4')
  };
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  // What each card says. '' leaves the line out.
  ui.workspaceCards = g => {
    const s = ui.suiteCounts ? ui.suiteCounts(g) : {items: {have: 0, total: 0}, supplies: {have: 0, total: 0}};
    const names = ui.supplierNames ? ui.supplierNames(g) : [];
    const open = names.filter(name => ui.supplierAccount(g, ui.supplierTarget(name)) === 'yes').length;
    const need = Math.max(0, s.items.total - s.items.have), stock = Math.max(0, s.supplies.total - s.supplies.have);
    const dated = ui.G.todayAgenda(g, g.desk.weekOf, g.desk.weekEnd).days.reduce((n, d) => n + d.items.length, 0);
    return [
      ['inventory', 'Inventory', s.items.total ? (need ? need + ' still needed' : 'All in hand ✓') : '', 'todayInventory'],
      ['supplies', 'Supplies', s.supplies.total ? (stock ? stock + ' to stock' : 'All stocked ✓') : 'None picked yet', 'todaySupplies'],
      ['vendors', 'Vendors', names.length ? (open === names.length ? 'All open ✓' : open + ' of ' + names.length + ' open') : 'None yet', 'todaySuppliers'],
      ['calendar', 'My Calendar', dated ? plural(dated, 'thing', 'things') + ' this week' : 'Nothing this week', 'todayWeek']
    ];
  };
  ui.todayWorkspace = g => '<section class="tw-work" aria-label="Your workspace"><p class="tw-label">Your workspace</p><div class="tw-grid">' +
    ui.workspaceCards(g).map(([key, label, say, action]) =>
      '<button type="button" class="tw-card" data-cx="' + action + '" data-id="" data-work="' + key + '" aria-label="' + esc(label + (say ? ', ' + say : '')) + '">' +
      '<span class="tw-icon">' + ICON[key] + '</span><strong>' + label + '</strong>' + (say ? '<small>' + esc(say) + '</small>' : '') + '</button>').join('') + '</div></section>';
})(window.MMConnected);
