/* A slim inventory for the owner's own use: what she has, how many, and where it is.
   Pure functions; the workspace saves the list and keeps photos on the device.
   Not clinical inventory: no lot numbers, expiry tracking or client records. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MMInventory = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  var KINDS = [['machine', 'Machine'], ['product', 'Skincare product'], ['supply', 'Supply'], ['furniture', 'Furniture']];
  var MAX_ITEMS = 300, MAX_QTY = 9999;
  var arr = function (v) { return Array.isArray(v) ? v : []; };
  function clean(value, max) { return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : ''; }
  function count(value, fallback) { var n = Math.round(Number(value)); return Number.isFinite(n) && String(value).trim() !== '' ? Math.min(MAX_QTY, Math.max(0, n)) : fallback; }
  function isDate(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T12:00:00Z')); }
  function validKind(k) { return KINDS.some(function (x) { return x[0] === k; }); }
  function validId(id) { return typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,40}$/.test(id); }

  /* Keep only well-formed items. Anything malformed is dropped, never trusted. */
  function normalize(list) {
    var seen = Object.create(null);
    return arr(list).slice(0, MAX_ITEMS).map(function (raw) {
      var r = raw && typeof raw === 'object' ? raw : {}, name = clean(r.name, 60);
      if (!validId(r.id) || seen[r.id] || !name) return null;
      seen[r.id] = true;
      var item = { id: r.id, name: name, kind: validKind(r.kind) ? r.kind : 'supply', qty: count(r.qty, 1), where: clean(r.where, 60), photo: r.photo === true };
      var low = count(r.low, 0); if (low > 0) item.low = low;
      if (isDate(r.expiry)) item.expiry = r.expiry;
      if (isDate(r.added)) item.added = r.added;
      return item;
    }).filter(Boolean);
  }
  function add(list, input, id, asOf) {
    var items = normalize(list), name = clean(input && input.name, 60);
    if (!name || !validId(id) || items.length >= MAX_ITEMS || items.some(function (i) { return i.id === id; })) return items;
    var item = { id: id, name: name, kind: validKind(input.kind) ? input.kind : 'supply', qty: count(input.qty, 1), where: clean(input.where, 60), photo: input.photo === true };
    var low = count(input.low, 0); if (low > 0) item.low = low;
    if (isDate(asOf)) item.added = asOf;
    return items.concat([item]);
  }
  function update(list, id, changes) {
    return normalize(list).map(function (i) {
      if (i.id !== id) return i;
      var c = changes || {}, out = Object.assign({}, i);
      if (c.name !== undefined && clean(c.name, 60)) out.name = clean(c.name, 60);
      if (c.kind !== undefined && validKind(c.kind)) out.kind = c.kind;
      if (c.where !== undefined) out.where = clean(c.where, 60);
      if (c.expiry !== undefined) { if (isDate(c.expiry)) out.expiry = c.expiry; else delete out.expiry; }
      if (c.qty !== undefined) out.qty = count(c.qty, out.qty);
      if (c.low !== undefined) { var low = count(c.low, 0); if (low > 0) out.low = low; else delete out.low; }
      if (c.photo !== undefined) out.photo = c.photo === true;
      return out;
    });
  }
  function adjust(list, id, delta) {
    var d = Math.round(Number(delta));
    if (!Number.isFinite(d)) return normalize(list);
    return normalize(list).map(function (i) { return i.id === id ? Object.assign({}, i, { qty: Math.min(MAX_QTY, Math.max(0, i.qty + d)) }) : i; });
  }
  function remove(list, id) { return normalize(list).filter(function (i) { return i.id !== id; }); }
  function isLow(item) { return !!item.low && item.qty <= item.low; }
  function summary(list) {
    var items = normalize(list);
    return {
      items: items, count: items.length, low: items.filter(isLow),
      groups: KINDS.map(function (k) { return { kind: k[0], label: k[1], items: items.filter(function (i) { return i.kind === k[0]; }) }; }).filter(function (g) { return g.items.length; })
    };
  }
  return { KINDS: KINDS.map(function (k) { return k.slice(); }), normalize: normalize, add: add, update: update, adjust: adjust, remove: remove, isLow: isLow, summary: summary };
});
