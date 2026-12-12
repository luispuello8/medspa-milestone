// The shared research library: knowledge/research/library.json.
// One place for brands, products, what they are sold as, what they are for, what works with what,
// and what practices charge. Records point at each other by id. Nothing is copied into a service
// or a candle.
//
// validateLibrary(library, context) checks the records and the publication rules.
// joinLibrary(library)              flattens the published records into what the engine reads.
// See docs/contracts/knowledge-library.md.

export const SCHEMA = 'library-2';
export const STATUS = ['draft', 'published', 'held'];
export const BRAND_KINDS = ['skincare', 'device', 'supplies', 'software'];
export const PRODUCT_KINDS = ['line', 'bundle', 'kit', 'sample', 'training', 'program', 'device', 'consumable', 'accessory', 'item'];
/* An individual product she would stock (an item) says what it is, what it is for, and which approach it serves.
   It is published only with a published price (the founder, December 1, 2026), or, for professional-only skincare,
   when the maker's page says the price shows after a professional logs in (the founder, December 2, 2026). */
export const CATEGORIES = ['cleanser', 'exfoliant', 'mask', 'serum', 'moisturiser', 'spf', 'treatment', 'tool', 'kit', 'consumable', 'program', 'activator'];
/* Where she can find an item while browsing. Its category first; a product can carry more than one (a mask that is an enzyme). */
export const TAGS = CATEGORIES.concat(['enzyme']);
/* What a product is for on the skin, the way a provider shops (the founder, December 12, 2026: "a provider works in these
   focuses, acne, hydration, brightening, not by cleansers"). One or two, the leading one first; "general" (any skin) stands
   alone. "barrier" joined in library 20: it is set only where the maker's own name or line names the skin barrier. */
export const FOCUS = ['general', 'acne', 'hydration', 'aging', 'brightening', 'barrier'];
/* Where she uses it: in the treatment room (backbar), sold to clients (retail), or both. Optional; the app reads a missing one as backbar. */
export const USAGE_ROLES = ['backbar', 'retail', 'both'];
/* What a number is. A retail price is never a professional cost, a promotion is never the
   regular price, and an account-only or quote-only price has no number at all. */
export const PRICE_KINDS = ['regular', 'retail', 'wholesale', 'promo', 'financing', 'account', 'quote'];
export const NO_NUMBER = ['account', 'quote'];
/* Why a brand or product is shown for a service. Neither says it suits a client or a license. */
export const LINKS = ['explore', 'system'];
/* How two products stand to each other. "includes" and "pack-of" exist so the same thing is
   never counted twice: a case is its units, a kit is its parts. */
export const RELATIONS = ['fits', 'requires', 'includes', 'pack-of', 'alternative', 'sold-with'];
/* "requires": the maker's directions name the other product as part of using this one (a mask and its activator).
   "sold-with": the maker sells the two together, and its page does not say whether one needs the other. */
export const ART = ['skincare', 'kit', 'micro', 'hydro', 'led', 'supply', 'education', 'facial', 'device', 'consultation', 'body'];
export const RIGHTS = ['own', 'reviewed', 'reference'];
/* What a picture is of. A representative picture is never offered as the exact product. */
export const ASSET_TYPES = ['brand_mark', 'product_thumbnail', 'exact_model_thumbnail', 'vendor_bundle_art', 'representative_service'];
const SHOWN_AS_OFFER = ['sample', 'bundle', 'kit', 'training', 'program', 'line', 'consumable', 'accessory', 'item'];
const KIND_ART = { line: 'skincare', bundle: 'kit', kit: 'kit', sample: 'kit', training: 'education', program: 'education', device: 'device', consumable: 'supply', accessory: 'supply', item: 'skincare' };

const isDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z'));
const isUrl = v => typeof v === 'string' && /^https:\/\/[^\s/@]+(?:\/[^\s]*)?$/.test(v);
const arr = v => (Array.isArray(v) ? v : []);
const key = (v, prefix) => typeof v === 'string' && new RegExp('^' + prefix + ':[a-z0-9][a-z0-9-]{0,50}$').test(v);
const said = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const whole = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const CLAIMS = /\b(compliant|approved|certified|cleared|guaranteed|best|leading|cheapest)\b/i;

/* context: { ledgerIds: Set, services: Set, treatments: Map(treatmentId -> serviceId), needs: Set } */
export function validateLibrary(lib, context) {
  const errors = [], push = (id, message) => errors.push((id || 'library') + ': ' + message);
  if (!lib || lib.schemaVersion !== SCHEMA) return { valid: false, errors: ['library: schemaVersion must be ' + SCHEMA] };
  if (!/^\d{4}-\d\d-\d\d\.library\.\d+$/.test(lib.id || '')) push('', 'id must look like 2026-11-30.library.1');
  const ctx = context || { ledgerIds: new Set(), services: new Set(), treatments: new Map(), needs: new Set() };
  const seen = new Set(), unique = id => { if (seen.has(id)) { push(id, 'duplicate id'); return false; } seen.add(id); return true; };
  const status = r => { if (!STATUS.includes(r.status)) push(r.id, 'status must be draft, published or held'); return r.status === 'published'; };
  /* Which approach a brand, product or machine serves, as the guide declares them for its services. */
  const approachesOk = (r, list) => { if (!Array.isArray(list) || !list.length) { push(r.id, 'approaches must be a nonempty list'); return; } list.forEach(a => { if (!(ctx.approaches ? ctx.approaches.has(a) : true) || typeof a !== 'string') push(r.id, 'unknown approach ' + a); }); };
  const focusOk = (r, list) => {
    if (!Array.isArray(list) || list.some(f => !FOCUS.includes(f))) push(r.id, 'focus must be from ' + FOCUS.join(', '));
    else if (list.length > 2 || new Set(list).size !== list.length) push(r.id, 'focus is one or two different ones, the leading one first');
    else if (list.length > 1 && list.includes('general')) push(r.id, 'general stands alone as a focus');
  };
  const words = (r, fields) => fields.forEach(([name, max]) => { if (r[name] !== undefined) { if (!said(r[name], max)) push(r.id, name + ' must be text of at most ' + max); else { if (/—/.test(r[name])) push(r.id, name + ' uses an em dash'); if (CLAIMS.test(r[name])) push(r.id, name + ' makes a claim we do not make'); } } });

  const sources = new Map();
  arr(lib.sources).forEach(s => {
    if (!s || !key(s.id, 'src') || !unique(s.id)) { push(s && s.id, 'invalid source id'); return; }
    if (!isUrl(s.url)) push(s.id, 'an https address is required');
    if (s.readOn !== undefined && !isDate(s.readOn)) push(s.id, 'readOn must be a date');
    if (s.triedOn !== undefined && !isDate(s.triedOn)) push(s.id, 'triedOn must be a date');
    if (s.shows !== undefined && (!Array.isArray(s.shows) || s.shows.some(x => !said(x, 160)))) push(s.id, 'shows must be a list of short quotes');
    sources.set(s.id, s);
  });
  const read = id => { const s = sources.get(id); return !!s && isDate(s.readOn) && arr(s.shows).length > 0; };
  /* The publication rule: a published record stands on at least one page we read ourselves,
     on a known day, and that page showed something we wrote down. */
  const cited = (r, publishing) => {
    const list = arr(r.sources);
    list.forEach(id => { if (!sources.has(id)) push(r.id, 'unknown source ' + id); });
    if (publishing && !list.some(read)) push(r.id, 'published without a source that was read and quoted');
  };
  const ledger = (r, ids) => arr(ids).forEach(id => { if (!/^MMV-\d{3}$/.test(id) || !ctx.ledgerIds.has(id)) push(r.id, 'unknown ledger record ' + id); });

  const brands = new Map();
  arr(lib.brands).forEach(b => {
    if (!b || !key(b.id, 'brand') || !unique(b.id)) { push(b && b.id, 'invalid brand id'); return; }
    brands.set(b.id, b); const live = status(b);
    if (!said(b.name, 40)) push(b.id, 'name required');
    if (!BRAND_KINDS.includes(b.kind)) push(b.id, 'unknown kind');
    if (live && !said(b.account, 200)) push(b.id, 'a published brand says how ordering works');
    words(b, [['account', 200], ['orderingHint', 60]]); ledger(b, b.ledger); cited(b, live);
    if (b.approaches !== undefined) approachesOk(b, b.approaches);
    if (b.focus !== undefined) focusOk(b, b.focus);
  });

  const products = new Map(), ledgerOwner = new Map(), items = new Set(), priced = new Set(), loginPriced = new Set();
  arr(lib.products).forEach(p => {
    if (!p || !key(p.id, 'prod') || !unique(p.id)) { push(p && p.id, 'invalid product id'); return; }
    products.set(p.id, p); const live = status(p);
    if (!brands.has(p.brand)) push(p.id, 'unknown brand');
    else if (live && brands.get(p.brand).status !== 'published') push(p.id, 'published under a brand that is not');
    if (!said(p.name, 60)) push(p.id, 'name required');
    if (p.nanoSource && (p.kind !== 'device' || !p.ledger || !sources.has(p.nanoSource))) push(p.id, 'nanoinfusion needs a device, ledger record and verified source');
    if (!PRODUCT_KINDS.includes(p.kind)) push(p.id, 'unknown kind');
    if (p.prices !== undefined) push(p.id, 'a product has no price of its own. A price belongs to an offer');
    words(p, [['note', 220], ['package', 200], ['sku', 40], ['for', 110], ['summary', 80]]);
    if (p.usageRole !== undefined && !USAGE_ROLES.includes(p.usageRole)) push(p.id, 'usageRole must be backbar, retail or both');
    if (p.category !== undefined && !CATEGORIES.includes(p.category)) push(p.id, 'unknown category');
    if (p.tags !== undefined) {
      if (!Array.isArray(p.tags) || !p.tags.length || p.tags.some(t => !TAGS.includes(t)) || new Set(p.tags).size !== p.tags.length) push(p.id, 'tags must be a list of different tags from ' + TAGS.join(', '));
      else if (p.category !== undefined && p.tags[0] !== p.category) push(p.id, 'its tags start with its category');
    }
    if (p.approaches !== undefined) approachesOk(p, p.approaches);
    if (p.focus !== undefined) focusOk(p, p.focus);
    if (p.kind === 'item') { if (!CATEGORIES.includes(p.category)) push(p.id, 'an item needs a category'); if (!said(p.for, 110)) push(p.id, 'an item says what it is for'); if (p.approaches === undefined) push(p.id, 'an item says which approach it serves'); if (live) items.add(p.id); }
    if (p.ledger !== undefined) {
      ledger(p, [p.ledger]);
      // One product, one ledger record: the same thing is never entered twice.
      if (ledgerOwner.has(p.ledger)) push(p.id, 'ledger record ' + p.ledger + ' already belongs to ' + ledgerOwner.get(p.ledger)); else ledgerOwner.set(p.ledger, p.id);
    }
    /* How much is in one unit, and how many units come together. Neither is a number of treatments. */
    if (p.quantity !== undefined && !(p.quantity && typeof p.quantity.amount === 'number' && p.quantity.amount > 0 && said(p.quantity.unit, 20))) push(p.id, 'quantity needs an amount and a unit');
    if (p.pack !== undefined && !(p.pack && whole(p.pack.count, 1, 10000) && said(p.pack.unit, 40))) push(p.id, 'pack needs a count and what is counted');
    /* How many treatments someone says it gives. Kept apart from the pack, and never used in arithmetic. */
    if (p.yield !== undefined) {
      const y = p.yield || {};
      if (!whole(y.treatments, 1, 100000)) push(p.id, 'yield needs a whole number of treatments');
      if (!['vendor-stated', 'founder-observed'].includes(y.basis)) push(p.id, 'yield must say whether the vendor stated it or a founder observed it');
      if (!read(y.source)) push(p.id, 'a yield is only recorded from a page that was read');
    }
    cited(p, live);
  });

  /* An offer is one way to buy one product: who sells it, which variant, in which market, at what price.
     The product exists once. Each time a price is read again it is added, so the list is the history. */
  arr(lib.offers).forEach(o => {
    if (!o || !key(o.id, 'offer') || !unique(o.id)) { push(o && o.id, 'invalid offer id'); return; }
    const live = status(o), product = products.get(o.product);
    if (!product) { push(o.id, 'unknown product'); return; }
    if (live && product.status !== 'published') push(o.id, 'published for a product that is not');
    if (product.ledger !== undefined && arr(o.prices).some(x => x && typeof x.amount === 'number')) push(o.id, 'its price lives in the ledger record, not here');
    if (!brands.has(o.seller)) push(o.id, 'unknown seller');
    if (!/^[A-Z]{2}$/.test(o.market || '')) push(o.id, 'market must be a two-letter country, such as US');
    if (!sources.has(o.source)) push(o.id, 'a source is required'); else if (live && !read(o.source)) push(o.id, 'published without a source that was read and quoted');
    if (o.variant !== undefined) words(o, [['variant', 80]]);
    if (o.availability !== undefined && !['listed', 'sold-out', 'unknown'].includes(o.availability)) push(o.id, 'availability must be listed, sold-out or unknown');
    if (!arr(o.prices).length) push(o.id, 'at least one price entry is required, even when it has no number');
    if (live && arr(o.prices).some(x => x && typeof x.amount === 'number' && x.amount > 0)) priced.add(o.product);
    /* The maker shows the price only after a professional logs in: read as such, on a page that says so. */
    if (live && read(o.source) && arr(o.prices).some(x => x && x.kind === 'account')) loginPriced.add(o.product);
    arr(o.prices).forEach((x, i) => {
      const at = o.id + ' price ' + (i + 1);
      if (!x || !PRICE_KINDS.includes(x.kind)) { push(at, 'unknown price kind'); return; }
      if (!isDate(x.readOn)) push(at, 'the day it was read is required');
      if (NO_NUMBER.includes(x.kind)) { if (x.amount !== null && x.amount !== undefined) push(at, 'an ' + x.kind + ' price has no number'); }
      else if (!(typeof x.amount === 'number' && x.amount > 0)) push(at, 'a number above zero is required. Unknown is left out, never written as zero');
      if (typeof x.amount === 'number') {
        if (!said(x.basis, 80)) push(at, 'a number needs the words that say what it is');
        if (!['once', 'month', 'year'].includes(x.per)) push(at, 'a number needs once, month or year');
      }
      if (x.kind === 'promo' && !isDate(x.endsOn) && !said(x.terms, 200)) push(at, 'a promotion needs an end date or its terms');
      if (x.kind === 'financing' && !said(x.terms, 200)) push(at, 'financing needs its terms. A deposit or a monthly payment is never the price');
      if (x.terms !== undefined) words({ id: at, terms: x.terms }, [['terms', 200]]);
    });
  });

  /* The founder's rule of December 1, 2026: an individual product with no published price is not published.
     December 2, 2026: professional-only skincare is published when the maker identifies it and hides the price behind a login. */
  items.forEach(id => { if (!priced.has(id) && !loginPriced.has(id)) push(id, 'a published item needs a published price, or a page that says the price shows after a professional logs in; hold it until one is read'); });

  arr(lib.links).forEach((l, i) => {
    const at = 'link ' + (i + 1), isBrand = l && brands.has(l.subject);
    if (!l || (!isBrand && !products.has(l.subject))) { push(at, 'unknown subject'); return; }
    if (!LINKS.includes(l.relation)) push(at, 'unknown relation');
    if (!ctx.services.has(l.service)) push(at, 'unknown service ' + l.service);
    if (l.need !== undefined && !ctx.needs.has(l.need)) push(at, 'unknown need ' + l.need);
    arr(l.treatments).forEach(t => { if (ctx.treatments.get(t) !== l.service) push(at, 'treatment ' + t + ' is not in service ' + l.service); });
    /* A brand answers a need (her skincare line, her device). Without one it must name the treatments it is for. */
    if (isBrand && l.need === undefined && !arr(l.treatments).length) push(at, 'a brand link names a need, or the treatments it is for');
    if (l.relation === 'system' && l.need === undefined) push(at, 'a system link names the need it answers');
  });

  arr(lib.relations).forEach((c, i) => {
    const at = 'relation ' + (i + 1);
    if (!c || !products.has(c.from) || !products.has(c.to) || c.from === c.to) { push(at, 'both sides must be different products in the library'); return; }
    if (!RELATIONS.includes(c.kind)) { push(at, 'unknown kind'); return; }
    if (!read(c.source)) push(at, 'what goes with what is only recorded from a page that was read');
    const from = products.get(c.from), to = products.get(c.to);
    if (c.kind === 'fits' && (from.kind !== 'device' || !['consumable', 'accessory', 'kit'].includes(to.kind))) push(at, 'fits runs from a device to a consumable, accessory or kit');
    if (c.kind === 'pack-of' && !whole(c.count, 2, 10000)) push(at, 'pack-of needs how many units are in the pack');
    if ((c.kind === 'requires' || c.kind === 'sold-with') && !said(c.note, 200)) push(at, c.kind + ' says in a note what the maker says');
    if (c.note !== undefined) words({ id: at, note: c.note }, [['note', 200]]);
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
    if (e.minutes !== undefined && !whole(e.minutes, 5, 600)) push(e.id, 'minutes out of range');
    words(e, [['note', 120], ['basis', 60]]);
    if (live && (e.membership === true || e.promo === true || e.from === true || e.deposit === true)) push(e.id, 'a member, promotional, deposit or "from" price is not published as a menu price');
    if (!isUrl(e.source)) push(e.id, 'the practice page is required');
    if (live && !isDate(e.readOn)) push(e.id, 'published without the day it was read');
  });

  /* Pictures. `art` names one of our own drawings for every service, treatment and kind of product,
     so no card is ever empty. A company's mark is passed on with its rights, never as ours. */
  const art = lib.art || {};
  Object.entries(art.services || {}).forEach(([id, k]) => { if (!ctx.services.has(id) || !ART.includes(k)) push('art', 'unknown service or drawing: ' + id); });
  Object.entries(art.treatments || {}).forEach(([id, k]) => { if (!ctx.treatments.has(id) || !ART.includes(k)) push('art', 'unknown treatment or drawing: ' + id); });
  /* An asset is a picture of one subject: a brand, a product, a ledger record, a service or a treatment.
     It is published only as a file in this repository whose use someone has reviewed. A reference to
     a company's own file is kept as held or draft, for the audit, and never reaches a customer. */
  arr(lib.assets).forEach(m => {
    if (!m || !key(m.id, 'asset') || !unique(m.id)) { push(m && m.id, 'invalid asset id'); return; }
    const live = status(m);
    if (!(brands.has(m.subject) || products.has(m.subject) || ctx.ledgerIds.has(m.subject) || ctx.services.has(m.subject) || ctx.treatments.has(m.subject))) push(m.id, 'its subject is not a brand, product, ledger record, service or treatment');
    if (!ASSET_TYPES.includes(m.type)) push(m.id, 'unknown type');
    if (m.type === 'brand_mark' && !brands.has(m.subject)) push(m.id, 'a mark belongs to a brand');
    if (!RIGHTS.includes(m.rights)) push(m.id, 'rights must be own, reviewed or reference');
    if (m.path !== undefined && !/^public\/images\/[A-Za-z0-9/_.-]+$/.test(m.path)) push(m.id, 'a local picture lives under public/images/');
    if (m.referenceUrl !== undefined && !isUrl(m.referenceUrl)) push(m.id, 'referenceUrl must be an https address');
    if (m.path === undefined && m.referenceUrl === undefined) push(m.id, 'a local path or a reference address is required');
    if (live) {
      if (m.rights === 'reference') push(m.id, 'a picture nobody has reviewed is not published');
      if (m.path === undefined) push(m.id, 'a published picture is a file in the repository, never an address on another site');
      if (!said(m.alt, 120)) push(m.id, 'a published picture says what it shows');
    }
    words(m, [['alt', 120], ['label', 60]]);
  });
  return { valid: errors.length === 0, errors };
}

/* Flatten the published records into the shapes the engine reads. Drafts and held records stay out. */
export function joinLibrary(lib) {
  const live = r => !!r && r.status === 'published';
  const sources = new Map(arr(lib.sources).map(s => [s.id, s]));
  const first = r => arr(r.sources).map(id => sources.get(id)).find(s => s && s.readOn) || null;
  const brandById = new Map(arr(lib.brands).map(b => [b.id, b]));
  const productById = new Map(arr(lib.products).map(p => [p.id, p]));
  const relations = arr(lib.relations).filter(c => live(productById.get(c.from)) && live(productById.get(c.to)));
  const linksOf = new Map();
  arr(lib.links).forEach(l => { if (!linksOf.has(l.subject)) linksOf.set(l.subject, []); linksOf.get(l.subject).push(l); });

  /* The price a professional would see, if we ever read one. Latest reading wins. A retail,
     promotional or financing number is recorded and is not offered as her cost. */
  const priceOf = p => {
    const offers = arr(lib.offers).filter(o => live(o) && o.product === p.id);
    const all = offers.flatMap(o => arr(o.prices).map(x => Object.assign({ offer: o }, x))).sort((a, b) => (a.readOn < b.readOn ? 1 : a.readOn > b.readOn ? -1 : 0));
    const shown = all.find(x => typeof x.amount === 'number' && (x.kind === 'regular' || x.kind === 'wholesale')) || null, any = all[0] || null;
    /* A retail number is a reference price: shown as retail, never as what she would pay. */
    const retail = !shown ? all.find(x => typeof x.amount === 'number' && x.kind === 'retail') || null : null;
    const out = { priceKind: shown ? shown.kind : retail ? 'retail' : any ? any.kind : 'unknown', availability: offers.some(o => o.availability === 'sold-out') ? 'sold-out' : '' };
    const use = shown || retail;
    if (use) { out.amount = use.amount; out.per = use.per; out.basis = use.basis; out.offerId = use.offer.id; out.priceReadOn = use.readOn; }
    return out;
  };
  const describe = p => {
    const src = first(p), out = Object.assign({ id: p.id, name: p.name, kind: p.kind, art: KIND_ART[p.kind] || 'kit', note: p.note || '' }, priceOf(p));
    if (p.package) out.package = p.package;
    if (p.category) out.category = p.category;
    if (p.tags) out.tags = p.tags.slice(); else if (p.category) out.tags = [p.category];
    if (p.for) out.for = p.for;
    /* Library 20: one plain line of our own for the card (the maker's line stays in `for`), and where she uses it. */
    if (p.summary) out.summary = p.summary;
    if (p.usageRole) out.usageRole = p.usageRole;
    if (p.approaches) out.approaches = p.approaches.slice();
    if (p.focus) out.focus = p.focus.slice();
    if (p.pack) out.pack = { count: p.pack.count, unit: p.pack.unit };
    if (p.quantity) out.quantity = { amount: p.quantity.amount, unit: p.quantity.unit };
    /* What the vendor says, passed on as words. Nothing is divided by it. */
    if (p.yield) out.yield = { treatments: p.yield.treatments, basis: p.yield.basis };
    if (p.ledger) out.ledger = p.ledger;
    if (src) { out.source = src.url; out.checkedOn = src.readOn; }
    const parts = relations.filter(c => c.kind === 'includes' && c.from === p.id).map(c => productById.get(c.to).name);
    if (parts.length) out.includes = parts;
    const packs = relations.filter(c => c.kind === 'pack-of' && c.to === p.id).map(c => ({ name: productById.get(c.from).name, count: c.count }));
    if (packs.length) out.packs = packs;
    /* What the maker says goes with it, both ways: the activator a mask needs, the mask an activator is for, a set of the two. */
    const named = (c, id) => ({ id: id, name: productById.get(id).name, note: c.note || '' });
    const requires = relations.filter(c => c.kind === 'requires' && c.from === p.id).map(c => named(c, c.to));
    const requiredBy = relations.filter(c => c.kind === 'requires' && c.to === p.id).map(c => named(c, c.from));
    const soldWith = relations.filter(c => c.kind === 'sold-with' && (c.from === p.id || c.to === p.id)).map(c => named(c, c.from === p.id ? c.to : c.from));
    if (requires.length) out.requires = requires;
    if (requiredBy.length) out.requiredBy = requiredBy;
    if (soldWith.length) out.soldWith = soldWith;
    return out;
  };

  /* A brand is listed once for each thing it answers: a need (her skincare line, her device), or,
     where there is no need, the treatment it is for. Several services can share one entry. */
  const supplyIds = new Set(relations.filter(c => c.kind === 'fits').map(c => c.to));
  const packIds = new Set(relations.filter(c => c.kind === 'pack-of').map(c => c.from));
  const brands = [], at = new Map();
  arr(lib.links).filter(l => brandById.has(l.subject) && live(brandById.get(l.subject))).forEach(l => {
    const b = brandById.get(l.subject), keys = l.need ? [l.need] : arr(l.treatments);
    keys.forEach(k => {
      let entry = at.get(b.id + '|' + k);
      if (!entry) {
        const src = first(b);
        entry = { id: b.id, name: b.name, kind: b.kind, key: k, need: l.need || '', relation: l.relation, services: [], treatments: [], account: b.account, source: src.url, checkedOn: src.readOn, ledger: arr(b.ledger).slice(), approaches: arr(b.approaches).slice(), focus: arr(b.focus).slice(), art: b.kind === 'skincare' ? 'skincare' : b.kind === 'device' ? 'device' : 'supply', offers: [] };
        if (b.orderingHint) entry.orderingHint = b.orderingHint;
        at.set(b.id + '|' + k, entry); brands.push(entry);
      }
      if (!entry.services.includes(l.service)) entry.services.push(l.service);
      (l.need ? arr(l.treatments) : [k]).forEach(t => { if (!entry.treatments.includes(t)) entry.treatments.push(t); });
    });
  });
  brands.forEach(entry => {
    entry.offers = arr(lib.products).filter(p => live(p) && p.brand === entry.id && SHOWN_AS_OFFER.includes(p.kind) && !supplyIds.has(p.id) && !packIds.has(p.id)).map(p => {
      const links = linksOf.get(p.id) || [], here = links.filter(l => entry.services.includes(l.service));
      if (links.length && !here.length) return null;
      return Object.assign(describe(p), { treatments: here.reduce((list, l) => list.concat(arr(l.treatments)), []).filter((t, i, all) => all.indexOf(t) === i) });
    }).filter(Boolean);
  });

  /* What each exact model uses. Only what a page says fits that model: nothing carries over to another. */
  const systemSupplies = {};
  relations.filter(c => c.kind === 'fits').forEach(c => {
    const system = productById.get(c.from); if (!system.ledger) return;
    const item = Object.assign(describe(productById.get(c.to)), { perVisit: c.perVisit === true, source: sources.get(c.source).url, checkedOn: sources.get(c.source).readOn });
    (systemSupplies[system.ledger] = systemSupplies[system.ledger] || []).push(item);
  });

  const practices = [];
  const menuPrices = arr(lib.menuPrices).filter(live).map(e => {
    // The same practice counts once in any range, however many of its menu lines we read.
    let p = practices.indexOf(e.practice.toLowerCase()); if (p < 0) p = practices.push(e.practice.toLowerCase()) - 1;
    const out = { id: e.id, service: e.service, label: e.label, basis: e.basis, city: e.city, state: e.state, amount: e.amount, source: e.source, checkedOn: e.readOn, p: p };
    if (e.treatment) out.treatment = e.treatment; if (e.minutes) out.minutes = e.minutes; if (e.note) out.note = e.note;
    return out;
  });

  /* Pictures by subject. A picture of a product that is a ledger record is also found by that record's id. */
  const images = {};
  arr(lib.assets).filter(live).forEach(m => {
    const item = { src: '/' + m.path.replace(/^public\//, ''), alt: m.alt, kind: m.type, label: m.label || (m.type === 'representative_service' ? 'Representative illustration' : ''), rights: m.rights };
    const subjects = [m.subject]; const p = productById.get(m.subject); if (p && p.ledger) subjects.push(p.ledger);
    subjects.forEach(sub => { (images[sub] = images[sub] || []).push(item); });
  });
  return {
    libraryId: lib.id,
    nanoSources: Object.fromEntries(lib.products.filter(p => live(p) && p.ledger && p.nanoSource).map(p => [p.ledger, sources.get(p.nanoSource).url])),
    images,
    brands,
    systemSupplies,
    consumables: arr(lib.uses).filter(live).map(u => { const out = { id: u.id, need: u.need, name: u.name, note: u.note }; if (u.source && sources.get(u.source)) out.source = sources.get(u.source).url; return out; }),
    menuPrices,
    art: { services: Object.assign({}, (lib.art || {}).services), treatments: Object.assign({}, (lib.art || {}).treatments) }
  };
}
