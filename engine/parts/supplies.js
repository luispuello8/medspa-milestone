/* Part: supplies. Everyday supplies for the treatment room, as a short checklist of suggestions.
   Contract: docs/contracts/supplies.md and docs/contracts/engine-parts.md, "supplies". The founder approved the
   saved ticks for the test site on December 12, 2026 ("for now": plan format 16, engine 1.8.52).

   WHAT THIS IS, AND IS NOT
     A suggestion is a generic thing a treatment room uses up (cotton rounds, gloves). She can tick "in hand" or set a
     suggestion aside. That is all.
     It is NOT an inventory record: no price, no quantity, no vendor, no date, and no line in Money. The products she
     chose in Services, and a supply she added herself, are inventory records already (engine/parts/inventory.js,
     group `products`) and are never copied here. A suggestion is never a rule: nothing here says she has to have it.

   WHAT IT GIVES
     guide.supplyList   { rows[], hidden[], covered[], total, have }
       rows     the suggestions on her list, in the order below: { id, name, group, art, have }
                  id     'sup:<key>', fixed for good: it is what her plan keeps
                  name   the plain name
                  group  'essentials' or 'cleaning'
                  art    its picture, a path under /images/ (generic drawings, never a brand's photo)
                  have   true when she ticked it
       hidden   the suggestions she set aside, same shape, so a screen can offer them back. `have` is the tick a
                suggestion comes back with: setting one aside does not untick it
       covered  ids left out because a product of her own has the same name (see below). Not shown, not counted
       total    how many are on her list;  have  how many of those she ticked

   WHAT IT SAVES (plan.ext.supplies), optional
     have:   ['sup:cotton-rounds', ...]   ids she ticked
     hidden: ['sup:gauze', ...]           ids she set aside
   Ids from the list below only, in the list's order, no repeats. Nothing here is her own words, so the slice is part
   of her online copy as it is.

   HER OWN PRODUCT WINS
     When a product record of hers (inventory group `products`) is named like a suggestion ("Cotton rounds", or one
     of the other names below), the suggestion steps aside: one row, hers, with its own quantity and price. Only an
     exact name counts, after case and punctuation: two different products are never merged. Her tick on the
     suggestion stays in her plan and shows again if she removes her product.

   WRITING
     G.setSupplyHave(plan, K, id, true|false)     tick or untick a suggestion on her list
     G.setSupplyHidden(plan, K, id, true|false)   set a suggestion aside, or bring it back
   A write with an unknown id, or with anything but true or false, changes nothing. A suggestion that is set aside
   cannot be ticked.

   WHERE THE LIST COMES FROM
     ChatGPT's visual supplies library (design/research/visual-supplies-library-2026-12-12.json, PR #100): its
     `essentials` and `cleaning` rows, which it marked as removable suggestions. Names and pictures are its own; a test
     holds them equal to that file. Its three "review if relevant" rows (masks, eyewear, sharps container) are left
     out: whether she needs those depends on her services and her state, which is Service Safety's subject.
     The other names (ALSO) are from ChatGPT's checklist candidate (design/supplies/everyday-supplies.js).

   To extend: add a row below (a new key; never reuse or rename one, her plan keeps it). To retire a row, remove it:
   `clean` drops its id from every plan the next time that plan is saved. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const ROWS = [
    ['disposable-headbands', 'Disposable headbands', 'essentials', 'industry/supplies/disposable-headbands.webp'],
    ['facial-sponges', 'Facial sponges', 'essentials', 'industry/supplies/facial-sponges.webp'],
    ['cotton-rounds', 'Cotton rounds', 'essentials', 'industry/supplies/cotton-rounds.webp'],
    ['facial-tissues', 'Facial tissues', 'essentials', 'items/supply-facial-tissues.svg'],
    ['disposable-bed-covers', 'Disposable bed covers', 'essentials', 'industry/supplies/disposable-bed-covers.webp'],
    ['disposable-applicators', 'Disposable applicators', 'essentials', 'industry/supplies/applicator-brushes.webp'],
    ['cotton-swabs', 'Cotton swabs', 'essentials', 'items/supply-cotton-swabs.svg'],
    ['gauze', 'Gauze pads', 'essentials', 'industry/supplies/gauze-pads.webp'],
    ['surface-disinfectant', 'Surface disinfectant', 'cleaning', 'industry/supplies/surface-cleaning-supplies.webp'],
    ['hand-soap', 'Hand soap', 'cleaning', 'items/supply-hand-soap.svg'],
    ['disposable-gloves', 'Disposable gloves', 'cleaning', 'industry/supplies/examination-gloves.webp'],
    ['paper-towels', 'Paper towels', 'cleaning', 'items/supply-paper-towels.svg'],
    ['trash-bags', 'Trash bags', 'cleaning', 'items/supply-trash-bags.svg'],
    ['laundry-detergent', 'Laundry detergent', 'cleaning', 'items/supply-laundry-detergent.svg']
  ].map(([key, name, group, art]) => ({ id: 'sup:' + key, name, group, art }));
  const KNOWN = new Set(ROWS.map(r => r.id));

  /* Other names for the same thing. A product of hers with one of these names covers the suggestion. */
  const ALSO = {
    'sup:disposable-headbands': ['disposable headband', 'single use headbands'],
    'sup:facial-sponges': ['facial sponge'],
    'sup:cotton-rounds': ['cotton round', 'round cotton pads'],
    'sup:facial-tissues': ['facial tissue', 'tissues'],
    'sup:disposable-bed-covers': ['disposable bed cover', 'disposable bed sheets'],
    'sup:disposable-applicators': ['disposable applicator', 'single use applicators'],
    'sup:cotton-swabs': ['cotton swab', 'cotton tipped swabs'],
    'sup:gauze': ['gauze', 'gauze pad'],
    'sup:surface-disinfectant': ['surface disinfectants'],
    'sup:hand-soap': ['hand soaps'],
    'sup:disposable-gloves': ['single use gloves', 'examination gloves', 'disposable examination gloves'],
    'sup:paper-towels': ['paper towel'],
    'sup:trash-bags': ['trash bag', 'bin liners'],
    'sup:laundry-detergent': ['laundry detergents']
  };
  // A name as it is compared: small letters, no apostrophes, anything else that is not a letter or digit is a space.
  const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const BY_NAME = new Map();
  ROWS.forEach(r => [r.name].concat(ALSO[r.id]).forEach(n => BY_NAME.set(norm(n), r.id)));

  /* The ids in `value` that are on the list above, once each, in the list's own order. */
  const idsOf = (value, t) => { const set = new Set(t.arr(value).filter(id => typeof id === 'string' && KNOWN.has(id))); return ROWS.map(r => r.id).filter(id => set.has(id)); };

  function clean(raw, t) {
    const r = t.obj(raw), have = idsOf(r.have, t), hidden = idsOf(r.hidden, t), out = {};
    if (have.length) out.have = have;
    if (hidden.length) out.hidden = hidden;
    return Object.keys(out).length ? out : null;
  }

  function read(c, guide, t) {
    const kept = clean(c.ext.supplies, t) || {}, have = new Set(kept.have || []), hidden = new Set(kept.hidden || []);
    // Her own product with the same name is the record that counts (inventory part, group `products`).
    const records = t.obj(t.obj(guide.openingInventory).records), covered = new Set();
    Object.keys(records).forEach(key => { const item = t.obj(records[key]), id = item.group === 'products' ? BY_NAME.get(norm(item.name)) : ''; if (id) covered.add(id); });
    const row = r => ({ id: r.id, name: r.name, group: r.group, art: r.art, have: have.has(r.id) });
    const open = ROWS.filter(r => !covered.has(r.id)), rows = open.filter(r => !hidden.has(r.id)).map(row);
    guide.supplyList = { rows: rows, hidden: open.filter(r => hidden.has(r.id)).map(row), covered: ROWS.filter(r => covered.has(r.id)).map(r => r.id),
      total: rows.length, have: rows.filter(r => r.have).length };
  }

  const without = (list, id) => (list || []).filter(x => x !== id);

  G.extend({
    id: 'supplies', needs: ['inventory'], gives: ['supplyList'], clean: clean, read: read,
    // Fixed ids only: nothing here is her own words.
    share(slice, t) { return clean(slice, t); },
    commands: {
      setSupplyHave(ctx, id, on) {
        if (!KNOWN.has(id) || typeof on !== 'boolean' || (ctx.slice.hidden || []).indexOf(id) >= 0) return;
        ctx.slice.have = on ? without(ctx.slice.have, id).concat(id) : without(ctx.slice.have, id);
      },
      setSupplyHidden(ctx, id, hidden) {
        if (!KNOWN.has(id) || typeof hidden !== 'boolean') return;
        ctx.slice.hidden = hidden ? without(ctx.slice.hidden, id).concat(id) : without(ctx.slice.hidden, id);
      }
    }
  });
});
