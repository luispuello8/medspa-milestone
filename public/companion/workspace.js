/* Today's workspace (Claude, Build 238; the finalized MVP direction of December 12, approved by the founder).
   Cards under Today's task card, in place of the week strip and the My Suite card. Four at first; three since Build 273
   (the founder, December 14: "Supplies and inventory should be all in the same space so we can have one box left"):

     Inventory & Supplies   one sheet with two sides (inventory.js, openStock): what lasts, and the products her
                            treatments use as a checklist
     Vendors      her supplier accounts, one status each                               (today-drawers.js)
     My Calendar  her week                                                             (today.js, the week sheet)

   Each card opens a place that already existed and says one real thing about it, or nothing at all: a count is read
   from her plan each time and is never a made-up zero. This file saves nothing.
   To add or change a card: one entry in `cards` below. The counts come from ui.suiteCounts (my-suite.js).
   Build 239: the pictures are ChatGPT's four illustrations (public/images/items/workspace-*.svg, PR #106) and the
   lines for an empty place are its words (design/research/workspace-copy-mapping-238.json). */
(function (ui) {
  'use strict';
  const {esc} = ui;
  // The whole picture shows in the card: it carries its own soft background. The words beside it name the card.
  const picture = key => '<img src="/images/items/workspace-' + key + '.svg" alt="" width="44" height="44" decoding="async">';
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  // What each card says. '' leaves the line out.
  ui.workspaceCards = g => {
    const s = ui.suiteCounts ? ui.suiteCounts(g) : {items: {have: 0, total: 0}, supplies: {have: 0, total: 0}};
    const names = ui.supplierNames ? ui.supplierNames(g) : [];
    const open = names.filter(name => ui.supplierAccount(g, ui.supplierTarget(name)) === 'yes').length;
    // Both lists together: what lasts and what her treatments use. A count of her own lists, never a demand.
    const have = s.items.have + s.supplies.have, total = s.items.total + s.supplies.total;
    const dated = (ui.focusAgenda || ui.G.todayAgenda)(g, g.desk.weekOf, g.desk.weekEnd).days.reduce((n, d) => n + d.items.length, 0);
    return [
      ['inventory', 'Inventory &amp; Supplies', total ? (have < total ? have + ' of ' + total + ' in hand' : 'All in hand ✓') : 'Choose your products', 'todayInventory'],
      ['vendors', 'Vendors', names.length ? (open === names.length ? 'All open ✓' : open + ' of ' + names.length + ' open') : 'No vendors yet', 'todaySuppliers'],
      ['calendar', 'My Calendar', dated ? plural(dated, 'thing', 'things') + ' this week' : 'No dates this week', 'todayWeek']
    ];
  };
  ui.todayWorkspace = g => (ui.businessResume?.(g) || '') + (ui.domainResume?.(g) || '') + '<section class="tw-work" aria-label="Your workspace"><p class="tw-label">Your workspace</p><div class="tw-grid">' +
    ui.workspaceCards(g).map(([key, label, say, action]) =>
      '<button type="button" class="tw-card" data-cx="' + action + '" data-id="" data-work="' + key + '" aria-label="' + esc(label.replace('&amp;', 'and') + (say ? ', ' + say : '')) + '">' +
      '<span class="tw-icon">' + picture(key) + '</span><strong>' + label + '</strong>' + (say ? '<small>' + esc(say) + '</small>' : '') + '</button>').join('') + '</div></section>';
})(window.MMConnected);
