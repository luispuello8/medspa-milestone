// The shared research library: knowledge/research/library.json.
// One place for brands, products, what they are for, what works with what, and what practices
// charge. Records point at each other by id. Nothing is copied into a service or a candle.
//
// validateLibrary(library, context) checks the records and the publication rules.
// joinLibrary(library)              flattens the published records into what the engine reads.
// See docs/contracts/knowledge-library.md.

export const STATUS = ['draft', 'published', 'held'];
export const BRAND_KINDS = ['skincare', 'device', 'supplies', 'software'];
export const PRODUCT_KINDS = ['line', 'bundle', 'kit', 'sample', 'training', 'program', 'device', 'consumable', 'accessory'];
/* What a number is. A retail price is never a professional cost, a promotion is never the
   regular price, and an account-only or quote-only price has no number at all. */
export const PRICE_KINDS = ['regular', 'retail', 'wholesale', 'promo', 'financing', 'account', 'quote'];
export const NO_NUMBER = ['account', 'quote'];
export const RELATIONS = ['explore', 'system'];
const OFFER_KINDS = ['sample', 'bundle', 'kit', 'training', 'program'];

const isDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z'));
const isUrl = v => typeof v === 'string' && /^https:\/\/[^\s/@]+(?:\/[^\s]*)?$/.test(v);
const arr = v => (Array.isArray(v) ? v : []);
const key = (v, prefix) => typeof v === 'string' && new RegExp('^' + prefix + ':[a-z][a-z0-9-]{0,50}$').test(v);
const said = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const CLAIMS = /\b(compliant|approved|certified|cleared|guaranteed|best|leading|cheapest)\b/i;

/* context: { ledgerIds: Set, services: Set, treatments: Map(treatmentId -> serviceId), needs: Set } */
export function validateLibrary(lib, context) {
  const errors = [], push = (id, message) => errors.push((id || 'library') + ': ' + message);
  if (!lib || lib.schemaVersion !== 'library-1') return { valid: false, errors: ['library: schemaVersion must be library-1'] };
  if (!/^\d{4}-\d\d-\d\d\.library\.\d+$/.test(lib.id || '')) push('', 'id must look like 2026-11-30.library.1');
  const ctx = context || { ledgerIds: new Set(), services: new Set(), treatments: new Map(), needs: new Set() };
  const seen = new Set(), unique = id => { if (seen.has(id)) { push(id, 'duplicate id'); return false; } seen.add(id); return true; };
  const status = r => { if (!STATUS.includes(r.status)) push(r.id, 'status must be draft, published or held'); return r.status === 'published'; };
  const words = (r, fields) => fields.forEach(([name, max]) => { if (r[name] !== undefined) { if (!said(r[name], max)) push(r.id, name + ' must be text of at most ' + max); else { if (/—/.test(r[name])) push(r.id, name + ' uses an em dash'); if (CLAIMS.test(r[name])) push(r.id, name + ' makes a claim we do not make'); } } });

  const sources = new Map();
  arr(lib.sources).forEach(s => {
    if (!s || !key(s.id, 'src') || !unique(s.id)) { push(s && s.id, 'invalid source id'); return; }
    if (!isUrl(s.url)) push(s.id, 'an https address is required');
    if (s.readOn !== undefined && !isDate(s.readOn)) push(s.id, 'readOn must be a date');
    if (s.shows !== undefined && (!Array.isArray(s.shows) || s.shows.some(x => !said(x, 120)))) push(s.id, 'shows must be a list of short quotes');
    sources.set(s.id, s);
  });
  /* The publication rule: a published record stands on at least one page we read ourselves,
     on a known day, and that page showed something we wrote down. */
  const cited = (r, publishing) => {
    const list = arr(r.sources);
    list.forEach(id => { if (!sources.has(id)) push(r.id, 'unknown source ' + id); });
    if (!publishing) return;
    if (!list.some(id => { const s = sources.get(id); return s && isDate(s.readOn) && arr(s.shows).length > 0; })) push(r.id, 'published without a source that was read and quoted');
  };
  const ledger = (r, ids) => arr(ids).forEach(id => { if (!/^MMV-\d{3}$/.test(id) || !ctx.ledgerIds.has(id)) push(r.id, 'unknown ledger record ' + id); });

  const brands = new Map();
  arr(lib.brands).forEach(b => {
    if (!b || !key(b.id, 'brand') || !unique(b.id)) { push(b && b.id, 'invalid brand id'); return; }
    brands.set(b.id, b); const live = status(b);
    if (!said(b.name, 40)) push(b.id, 'name required');
    if (!BRAND_KINDS.includes(b.kind)) push(b.id, 'unknown kind');
    if (live && !said(b.account, 200)) push(b.id, 'a published brand says how ordering works');
    words(b, [['account', 200]]); ledger(b, b.ledger); cited(b, live);
  });

  const products = new Map(), ledgerOwner = new Map();
  arr(lib.products).forEach(p => {
    if (!p || !key(p.id, 'prod') || !unique(p.id)) { push(p && p.id, 'invalid product id'); return; }
    products.set(p.id, p); const live = status(p);
    if (!brands.has(p.brand)) push(p.id, 'unknown brand');
    else if (live && brands.get(p.brand).status !== 'published') push(p.id, 'published under a brand that is not');
    if (!said(p.name, 60)) push(p.id, 'name required');
    if (!PRODUCT_KINDS.includes(p.kind)) push(p.id, 'unknown kind');
    words(p, [['note', 220], ['package', 160]]);
    if (p.ledger !== undefined) {
      ledger(p, [p.ledger]);
      // One product, one ledger record: the same thing is never entered twice.
      if (ledgerOwner.has(p.ledger)) push(p.id, 'ledger record ' + p.ledger + ' already belongs to ' + ledgerOwner.get(p.ledger)); else ledgerOwner.set(p.ledger, p.id);
      if (arr(p.prices).some(x => x && typeof x.amount === 'number')) push(p.id, 'its price lives in the ledger record, not here');
    }
    arr(p.prices).forEach((x, i) => {
      const at = p.id + ' price ' + (i + 1);
      if (!x || !PRICE_KINDS.includes(x.kind)) { push(at, 'unknown price kind'); return; }
      if (NO_NUMBER.includes(x.kind)) { if (x.amount !== null && x.amount !== undefined) push(at, 'an ' + x.kind + ' price has no number'); }
      else if (!(typeof x.amount === 'number' && x.amount > 0)) push(at, 'a number above zero is required. Unknown is left out, never written as zero');
      if (typeof x.amount === 'number') {
        if (!said(x.basis, 80)) push(at, 'a number needs the words that say what it is');
        if (!['once', 'month', 'year'].includes(x.per)) push(at, 'a number needs once, month or year');
      }
      if (!sources.has(x.source)) push(at, 'a source is required'); else if (live && !isDate(sources.get(x.source).readOn)) push(at, 'its source has not been read');
      if (x.kind === 'promo' && !isDate(x.endsOn) && !said(x.terms, 200)) push(at, 'a promotion needs an end date or its terms');
      if (x.kind === 'financing' && !said(x.terms, 200)) push(at, 'financing needs its terms. A deposit or a monthly payment is never the price');
      if (x.seller !== undefined && !brands.has(x.seller)) push(at, 'unknown seller');
      if (x.terms !== undefined) words({ id: at, terms: x.terms }, [['terms', 200]]);
    });
    cited(p, live);
  });

  arr(lib.links).forEach((l, i) => {
    const at = 'link ' + (i + 1), subject = l && (brands.get(l.subject) || products.get(l.subject));
    if (!subject) { push(at, 'unknown subject'); return; }
    if (!RELATIONS.includes(l.relation)) push(at, 'unknown relation');
    if (!ctx.services.has(l.service)) push(at, 'unknown service ' + l.service);
    if (l.need !== undefined && !ctx.needs.has(l.need)) push(at, 'unknown need ' + l.need);
    if (brands.has(l.subject) && l.need === undefined) push(at, 'a brand link names the need it answers');
    arr(l.treatments).forEach(t => { if (ctx.treatments.get(t) !== l.service) push(at, 'treatment ' + t + ' is not in service ' + l.service); });
  });

  arr(lib.compat).forEach((c, i) => {
    const at = 'compat ' + (i + 1);
    if (!c || !products.has(c.system) || !products.has(c.uses)) { push(at, 'both sides must be products in the library'); return; }
    if (products.get(c.system).kind !== 'device') push(at, 'the system must be a device');
    if (!['consumable', 'accessory', 'kit'].includes(products.get(c.uses).kind)) push(at, 'the other side must be a consumable, accessory or kit');
    if (!sources.has(c.source) || !isDate(sources.get(c.source).readOn)) push(at, 'what fits what is only recorded from a page that was read');
  });

  arr(lib.uses).forEach(u => {
    if (!u || !key(u.id, 'use') || !unique(u.id)) { push(u && u.id, 'invalid use id'); return; }
    status(u); if (!ctx.needs.has(u.need)) push(u.id, 'unknown need');
    if (!said(u.name, 80) || !said(u.note, 200)) push(u.id, 'name and note required');
    words(u, [['name', 80], ['note', 200]]);
    if (/\$\s?\d/.test(String(u.name) + ' ' + String(u.note))) push(u.id, 'no cost per treatment is stated without verified usage');
    if (u.source !== undefined && !sources.has(u.source)) push(u.id, 'unknown source');
  });

  arr(lib.menuPrices).forEach(e => {
    if (!e || !key(e.id, 'price') || !unique(e.id)) { push(e && e.id, 'invalid price id'); return; }
    const live = status(e);
    if (!ctx.services.has(e.service)) push(e.id, 'unknown service');
    if (e.treatment !== undefined && ctx.treatments.get(e.treatment) !== e.service) push(e.id, 'treatment is not in its service');
    if (!(typeof e.amount === 'number' && e.amount > 0)) push(e.id, 'a published single-visit price above zero is required');
    if (!said(e.label, 60) || !said(e.basis, 60) || !said(e.practice, 60) || !said(e.city, 40) || !/^[A-Z]{2}$/.test(e.state || '')) push(e.id, 'label, basis, practice, city and state are required');
    if (e.minutes !== undefined && !(Number.isInteger(e.minutes) && e.minutes >= 5 && e.minutes <= 600)) push(e.id, 'minutes out of range');
    if (e.membership === true || e.promo === true) { if (live) push(e.id, 'a member or promotional price is not published as a menu price'); }
    if (!isUrl(e.source)) push(e.id, 'the practice page is required');
    if (live && !isDate(e.readOn)) push(e.id, 'published without the day it was read');
  });
  return { valid: errors.length === 0, errors };
}

/* Flatten the published records into the shapes the engine reads. Drafts and held records stay out. */
export function joinLibrary(lib) {
  const live = r => r && r.status === 'published';
  const sources = new Map(arr(lib.sources).map(s => [s.id, s]));
  const first = r => arr(r.sources).map(id => sources.get(id)).find(s => s && s.readOn) || null;
  const brandById = new Map(arr(lib.brands).map(b => [b.id, b]));
  const productLinks = new Map();
  arr(lib.links).forEach(l => { if (String(l.subject).startsWith('prod:')) { if (!productLinks.has(l.subject)) productLinks.set(l.subject, []); productLinks.get(l.subject).push(l); } });

  const offer = (p, service) => {
    const links = productLinks.get(p.id) || [], here = links.filter(l => l.service === service);
    if (links.length && !here.length) return null;
    const shown = arr(p.prices).find(x => typeof x.amount === 'number' && (x.kind === 'regular' || x.kind === 'wholesale')) || null, any = arr(p.prices)[0] || null;
    const src = shown ? sources.get(shown.source) : first(p);
    const out = { id: p.id, name: p.name, kind: p.kind, priceKind: shown ? shown.kind : any ? any.kind : 'unknown', note: p.note || '', treatments: here.reduce((list, l) => list.concat(arr(l.treatments)), []) };
    if (shown) { out.amount = shown.amount; out.per = shown.per; out.basis = shown.basis; }
    if (p.ledger) out.ledger = p.ledger;
    if (src) out.source = src.url;
    return out;
  };

  const brands = [];
  arr(lib.links).filter(l => l.relation === 'explore' && brandById.has(l.subject) && live(brandById.get(l.subject))).forEach(l => {
    const b = brandById.get(l.subject), src = first(b);
    const entry = { id: b.id, name: b.name, kind: b.kind, service: l.service, need: l.need, treatments: arr(l.treatments).slice(), account: b.account, source: src.url, checkedOn: src.readOn,
      offers: arr(lib.products).filter(p => live(p) && p.brand === b.id && OFFER_KINDS.includes(p.kind)).map(p => offer(p, l.service)).filter(Boolean) };
    if (arr(b.ledger).length) entry.ledger = b.ledger[0];
    brands.push(entry);
  });

  const productById = new Map(arr(lib.products).map(p => [p.id, p]));
  const systemSupplies = {};
  arr(lib.compat).forEach(c => {
    const system = productById.get(c.system), uses = productById.get(c.uses);
    if (!live(system) || !live(uses) || !system.ledger) return;
    const any = arr(uses.prices)[0] || null, shown = arr(uses.prices).find(x => typeof x.amount === 'number') || null;
    const item = { id: uses.id, name: uses.name, note: uses.note || '', package: uses.package || '', perVisit: c.perVisit === true, priceKind: shown ? shown.kind : any ? any.kind : 'unknown', source: sources.get(c.source).url, checkedOn: sources.get(c.source).readOn };
    if (shown) { item.amount = shown.amount; item.per = shown.per; item.basis = shown.basis; }
    (systemSupplies[system.ledger] = systemSupplies[system.ledger] || []).push(item);
  });

  return {
    libraryId: lib.id,
    brands,
    systemSupplies,
    consumables: arr(lib.uses).filter(live).map(u => { const out = { id: u.id, need: u.need, name: u.name, note: u.note }; if (u.source && sources.get(u.source)) out.source = sources.get(u.source).url; return out; }),
    menuPrices: arr(lib.menuPrices).filter(live).map(e => { const out = { id: e.id, service: e.service, label: e.label, basis: e.basis, city: e.city, state: e.state, amount: e.amount, source: e.source, checkedOn: e.readOn }; if (e.treatment) out.treatment = e.treatment; if (e.minutes) out.minutes = e.minutes; return out; })
  };
}
