/* Medspa Milestone — deterministic launch companion. No I/O or ambient clock. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MMEngine = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  var VERSION = '1.2.0';
  var AREAS = ['business', 'location', 'suppliers', 'equipment', 'technology', 'finances'];
  var LIBRARIES = { services: 'svc', milestones: 'ms', equipment: 'eq', suppliers: 'sup', technology: 'tech', costs: 'cost', questions: 'q', resources: 'res', warnings: 'warn', coverage: 'cov' };
  var STATES = ['in_place', 'ready_to_explore', 'confirm_before_committing', 'later', 'not_applicable'];
  var PROGRESS = ['not_started', 'exploring', 'decided', 'committed', 'done', 'skipped'];
  var CORE_DOMAINS = ['professional_scope', 'establishment_licensing', 'business_tax_registration'];
  var FORBIDDEN_KEYS = ['__proto__', 'prototype', 'constructor'];
  var CADENCES = ['one_time', 'monthly', 'quarterly', 'annual', 'per_use', 'per_renewal'];
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o || {}, k); };
  var array = function (v) { return Array.isArray(v) ? v : []; };
  var unique = function (v) { return Array.from(new Set(v)).sort(); };
  var string = function (v) { return typeof v === 'string' ? v : ''; };
  var copy = function (v) { return JSON.parse(JSON.stringify(v)); };
  var compare = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };
  var round = function (v) { return Math.round((v + Number.EPSILON) * 100) / 100; };
  function dateValid(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    var y = Number(v.slice(0, 4)), m = Number(v.slice(5, 7)), d = Number(v.slice(8));
    var leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
    return y >= 1900 && m >= 1 && m <= 12 && d >= 1 && d <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }
  function safeUrl(v) { return typeof v === 'string' && /^https:\/\/[^\s/]+(?:\/[^\s]*)?$/.test(v) && !/^https:\/\/[^/]*@/.test(v); }
  function canonicalStringify(value) {
    function clean(v) {
      if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
      if (typeof v === 'number') { if (!Number.isFinite(v)) throw new TypeError('Non-finite number'); return v; }
      if (Array.isArray(v)) return v.map(function (x) { return x === undefined ? null : clean(x); });
      if (v && typeof v === 'object') {
        var o = Object.create(null);
        Object.keys(v).sort().forEach(function (k) { if (FORBIDDEN_KEYS.indexOf(k) >= 0) throw new TypeError('Unsafe key'); if (v[k] !== undefined) o[k] = clean(v[k]); });
        return o;
      }
      throw new TypeError('Only JSON values are supported');
    }
    return JSON.stringify(clean(value));
  }

  /* SHA-256 over UTF-8; deliberately synchronous for identical browser/Worker output. */
  function sha256(text) {
    var bytes = [], i, n;
    for (i = 0; i < text.length; i++) {
      n = text.charCodeAt(i);
      if (n >= 0xd800 && n <= 0xdbff) {
        var next = text.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) { n = 0x10000 + ((n - 0xd800) << 10) + next - 0xdc00; i++; } else n = 0xfffd;
      } else if (n >= 0xdc00 && n <= 0xdfff) n = 0xfffd;
      if (n < 0x80) bytes.push(n);
      else if (n < 0x800) bytes.push(0xc0 | n >>> 6, 0x80 | n & 63);
      else if (n < 0x10000) bytes.push(0xe0 | n >>> 12, 0x80 | n >>> 6 & 63, 0x80 | n & 63);
      else bytes.push(0xf0 | n >>> 18, 0x80 | n >>> 12 & 63, 0x80 | n >>> 6 & 63, 0x80 | n & 63);
    }
    var bits = bytes.length * 8;
    bytes.push(128); while (bytes.length % 64 !== 56) bytes.push(0);
    var high = Math.floor(bits / 0x100000000), low = bits >>> 0;
    for (i = 3; i >= 0; i--) bytes.push(high >>> (i * 8) & 255);
    for (i = 3; i >= 0; i--) bytes.push(low >>> (i * 8) & 255);
    var h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var k = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    function rotr(x, a) { return x >>> a | x << (32 - a); }
    for (var pos = 0; pos < bytes.length; pos += 64) {
      var w = [];
      for (i = 0; i < 16; i++) w[i] = bytes[pos + i * 4] << 24 | bytes[pos + i * 4 + 1] << 16 | bytes[pos + i * 4 + 2] << 8 | bytes[pos + i * 4 + 3];
      for (i = 16; i < 64; i++) { var x = w[i - 15], y = w[i - 2]; w[i] = ((rotr(x, 7) ^ rotr(x, 18) ^ x >>> 3) + w[i - 16] + (rotr(y, 17) ^ rotr(y, 19) ^ y >>> 10) + w[i - 7]) | 0; }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (i = 0; i < 64; i++) {
        var t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + k[i] + w[i]) | 0;
        var t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a,b,c,d,e,f,g,hh].forEach(function (v, j) { h[j] = (h[j] + v) | 0; });
    }
    return h.map(function (v) { return (v >>> 0).toString(16).padStart(8, '0'); }).join('');
  }

  function EngineInputError(errors) { this.name = 'EngineInputError'; this.message = errors.join('; '); this.errors = errors; if (Error.captureStackTrace) Error.captureStackTrace(this, EngineInputError); }
  EngineInputError.prototype = Object.create(Error.prototype);
  EngineInputError.prototype.constructor = EngineInputError;
  function serviceIds(profile) { return unique(array(profile.services).map(function (x) { return typeof x === 'string' ? x : x && x.id; }).filter(Boolean)); }
  function factValue(profile, name) {
    var v = (profile.answers || {})[name];
    if (v && typeof v === 'object' && !Array.isArray(v)) return v.certainty === 'unsure' ? undefined : v.value;
    return v;
  }
  function known(v) { return v !== undefined && v !== null && v !== '' && v !== 'undecided' && v !== 'unsure' && v !== 'unknown'; }
  function isReference(v) { return typeof v === 'string' && /^(svc|ms|eq|sup|tech|cost|q|res|warn|cov|cap|slot|supcat):[a-z0-9]/.test(v); }
  function conditionsValid(c, errors, path) {
    if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).length !== 1) { errors.push(path + ': invalid condition'); return; }
    var key = Object.keys(c)[0], v = c[key];
    if (key === 'all' || key === 'any') { if (!Array.isArray(v)) errors.push(path + ': condition list required'); else v.forEach(function (x, i) { conditionsValid(x, errors, path + '.' + i); }); }
    else if (key === 'not') conditionsValid(v, errors, path + '.not');
    else if (key === 'always') { if (v !== true) errors.push(path + ': always must be true'); }
    else if (key === 'answer') { var op = v && own(v,'contains') ? 'contains' : 'is'; if (!v || typeof v.q !== 'string' || !own(v,op) || own(v,'contains') && own(v,'is') || !['string','number','boolean'].includes(typeof v[op])) errors.push(path + ': invalid answer condition'); }
    else if (['state','role','stage','service','serviceFamily','owns','uses','done'].includes(key)) { if (!Array.isArray(v) || !v.length || v.some(function (x) { return typeof x !== 'string'; })) errors.push(path + ': expected nonempty string array'); }
    else errors.push(path + ': unknown condition ' + key);
  }
  function validateProfile(profile) {
    var errors = [];
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return {valid:false,errors:['Profile must be an object']};
    try { canonicalStringify(profile); } catch (e) { errors.push('Profile must contain safe JSON'); }
    ['state','role','stage','locationId','id','biggestChallenge'].forEach(function (k) { if (profile[k] !== undefined && (typeof profile[k] !== 'string' || profile[k].length > 160)) errors.push('Invalid profile ' + k); });
    ['services','assets','subscriptions','suppliersInUse','suppliersConsidering','completedMilestones'].forEach(function (k) { if (profile[k] !== undefined && (!Array.isArray(profile[k]) || profile[k].length > 250)) errors.push('Invalid profile ' + k); });
    if (profile.answers !== undefined && (!profile.answers || typeof profile.answers !== 'object' || Array.isArray(profile.answers))) errors.push('Invalid profile answers');
    array(profile.services).forEach(function (s) { if (typeof (typeof s === 'string' ? s : s && s.id) !== 'string') errors.push('Invalid service ID'); });
    array(profile.assets).forEach(function (a) { if (!a || typeof a.id !== 'string' || typeof a.equipmentId !== 'string' || !['owned','leased','ordered'].includes(a.status)) errors.push('Invalid asset'); });
    array(profile.subscriptions).forEach(function (s) { if (!s || typeof s.id !== 'string' || (s.confirmedCaps !== undefined && (!Array.isArray(s.confirmedCaps) || s.confirmedCaps.some(function (cap) { return typeof cap !== 'string' || !cap.startsWith('cap:'); })))) errors.push('Invalid subscription'); });
    ['assets','subscriptions'].forEach(function (k) { var ids = array(profile[k]).map(function (row) { return row && row.id; }); if (unique(ids).length !== ids.length) errors.push('Duplicate profile ' + k + ' ID'); });
    return {valid:errors.length === 0,errors:errors};
  }
  function validateSnapshot(snapshot) {
    var errors = [];
    if (!snapshot || typeof snapshot !== 'object' || !Array.isArray(snapshot.records) || typeof snapshot.id !== 'string') return {valid:false,errors:['Snapshot requires id and records']};
    if (snapshot.schemaVersion !== '1.1') errors.push('Unsupported snapshot schemaVersion');
    try { canonicalStringify(snapshot); } catch (e) { errors.push('Snapshot must contain safe JSON'); }
    var ids = Object.create(null), published = Object.create(null);
    snapshot.records.forEach(function (r) {
      if (!r || !own(LIBRARIES,r.library) || typeof r.id !== 'string' || !r.id.startsWith(LIBRARIES[r.library] + ':') || !r.body || typeof r.body !== 'object' || Array.isArray(r.body)) { errors.push('Invalid knowledge record'); return; }
      if (ids[r.id]) errors.push('Duplicate record ' + r.id); ids[r.id] = r;
      if (!Number.isInteger(r.version) || r.version < 1 || !string(r.title)) errors.push(r.id + ': title/version required');
      if (!['draft','in_review','published','retired'].includes(r.status)) errors.push(r.id + ': invalid status');
      if (!dateValid(r.reviewBy)) errors.push(r.id + ': valid reviewBy required');
      if (r.materialVersion !== undefined && (!Number.isInteger(r.materialVersion) || r.materialVersion < 1)) errors.push(r.id + ': invalid materialVersion');
      if (r.status === 'published') published[r.id] = r;
      if (r.body.appliesWhen) conditionsValid(r.body.appliesWhen, errors, r.id);
      array(r.body.variants).forEach(function (v) { if (!v || !v.when) errors.push(r.id + ': variant condition required'); else conditionsValid(v.when,errors,r.id + '.variant'); ['title','summary','action','doneWhen'].forEach(function (k) { if (v && v[k] !== undefined && typeof v[k] !== 'string') errors.push(r.id + ': variant text must be a string'); }); });
      array(r.body.needs).forEach(function (need) { if (!need || typeof need.ref !== 'string') errors.push(r.id + ': invalid need'); if (need && need.when) conditionsValid(need.when, errors, r.id + '.needs'); });
      if (!Array.isArray(r.sources)) errors.push(r.id + ': sources array required');
      array(r.sources).forEach(function (s) { if (!s || !safeUrl(s.url) || !string(s.title) || !string(s.publisher) || !dateValid(s.retrievedAt)) errors.push(r.id + ': invalid source'); });
      var factual = r.library === 'warnings' || (r.library === 'coverage' && ['researched','partial'].includes(r.body.level)) || (r.library === 'costs' && r.body.amount !== undefined) || ['suppliers','technology'].includes(r.library);
      if (r.status === 'published' && factual && (!array(r.sources).length || !dateValid(r.verifiedAt))) errors.push(r.id + ': published facts need sources and verification date');
      if (r.library === 'milestones' && !AREAS.includes(r.body.area)) errors.push(r.id + ': invalid area');
      if (r.library === 'costs' && (!string(r.body.slot) || !CADENCES.includes(r.body.cadence) || !['opening','recurring'].includes(r.body.kind))) errors.push(r.id + ': invalid cost definition');
      if (r.library === 'costs' && r.body.amount !== undefined && (!Number.isFinite(r.body.amount) || r.body.amount < 0)) errors.push(r.id + ': invalid reference amount');
      if (r.library === 'coverage' && r.body.state === '*' && r.body.level !== 'not_researched') errors.push(r.id + ': wildcard coverage cannot imply research');
      if (r.library === 'coverage' && (!string(r.body.state) || !string(r.body.domain) || !['researched','partial','not_researched'].includes(r.body.level))) errors.push(r.id + ': invalid coverage scope');
      if (r.library === 'questions' && (!string(r.body.text) || !['before_commit','helpful'].includes(r.body.importance) || r.body.scope && (!Array.isArray(r.body.scope) || r.body.scope.some(function (k) { return !['state','role','service','location','asset','vendor'].includes(k); })))) errors.push(r.id + ': invalid question');
      if (r.library === 'technology' && array(r.body.capabilities).some(function (c) { return !c || !string(c.cap).startsWith('cap:') || !['included','available','add_on','higher_tier','not_available','unknown'].includes(c.availability) || c.sourceIndex !== undefined && (!Number.isInteger(c.sourceIndex) || c.sourceIndex < 0 || c.sourceIndex >= array(r.sources).length); })) errors.push(r.id + ': invalid capability evidence');
      ['url'].forEach(function (k) { if (r.body[k] !== undefined && !safeUrl(r.body[k])) errors.push(r.id + ': unsafe URL'); });
    });
    var costSlots = new Set(Object.values(published).filter(function (r) { return r.library === 'costs'; }).map(function (r) { return r.body.slot; }));
    Object.values(published).forEach(function (r) {
      var b = r.body, refs = [];
      array(b.needs).forEach(function (x) { refs.push(x && x.ref); });
      ['questions','confirmBeforeCommit','resources','confirmWith','reviewed'].forEach(function (k) { refs = refs.concat(array(b[k])); });
      ['ownedChecks','consumables'].forEach(function (k) { refs = refs.concat(array(b[k]).filter(isReference)); });
      array(b.after).forEach(function (x) { refs.push(typeof x === 'string' ? x : x && (x.ref || x.ms)); });
      refs.forEach(function (id) { if (typeof id !== 'string') errors.push(r.id + ': invalid reference'); else if (/^(cap:|supcat:)/.test(id)) return; else if (id.startsWith('slot:')) { if (!costSlots.has(id)) errors.push(r.id + ': missing cost slot ' + id); } else if (!published[id]) errors.push(r.id + ': missing published reference ' + id); });
      array(b.costSlots).forEach(function (id) { if (!costSlots.has(id)) errors.push(r.id + ': missing cost slot ' + id); });
    });
    var visited = new Set(), active = new Set();
    function visit(id) {
      if (active.has(id)) { errors.push('Dependency cycle at ' + id); return; }
      if (visited.has(id) || !published[id]) return;
      active.add(id); array(published[id].body.after).forEach(function (x) { visit(typeof x === 'string' ? x : x && (x.ref || x.ms)); }); active.delete(id); visited.add(id);
    }
    Object.keys(published).forEach(visit);
    return {valid:errors.length === 0,errors:unique(errors)};
  }
  function evaluateCondition(condition, context) {
    var ctx = context && context.profile ? context : {profile:context || {}}, p = ctx.profile || {}, w = ctx.progress || {}, index = ctx.index || {};
    if (!condition) return 'yes';
    if (condition.always === true) return 'yes';
    if (condition.all) { var all = condition.all.map(function (c) { return evaluateCondition(c, ctx); }); return all.includes('no') ? 'no' : all.includes('unknown') ? 'unknown' : 'yes'; }
    if (condition.any) { var any = condition.any.map(function (c) { return evaluateCondition(c, ctx); }); return any.includes('yes') ? 'yes' : any.includes('unknown') ? 'unknown' : 'no'; }
    if (condition.not) { var not = evaluateCondition(condition.not, ctx); return not === 'unknown' ? not : not === 'yes' ? 'no' : 'yes'; }
    var key = Object.keys(condition)[0], expected = condition[key], actual;
    if (['state','role','stage'].includes(key)) return !known(p[key]) ? 'unknown' : expected.includes(p[key]) ? 'yes' : 'no';
    if (key === 'answer') { actual = factValue(p, expected.q); if (!known(actual)) return 'unknown'; if (own(expected,'contains')) return Array.isArray(actual) ? actual.includes(expected.contains) ? 'yes' : 'no' : 'unknown'; return actual === expected.is ? 'yes' : 'no'; }
    if (key === 'service' || key === 'serviceFamily') {
      actual = serviceIds(p).filter(function (s) { return s !== 'svc:unsure'; });
      if (!actual.length) return p.servicesKnown === true ? 'no' : 'unknown';
      if (key === 'serviceFamily') { actual = actual.map(function (s) { return index[s] && index[s].body.family; }); if (actual.every(function (x) { return !x; })) return 'unknown'; }
    } else if (key === 'owns') { if (!Array.isArray(p.assets)) return 'unknown'; actual = p.assets.filter(function (a) { return ['owned','leased'].includes(a.status); }).map(function (a) { return a.equipmentId; }); }
    else if (key === 'uses') { if (!Array.isArray(p.subscriptions)) return 'unknown'; actual = p.subscriptions.map(function (s) { return s.techId; }); }
    else if (key === 'done') {
      actual = array(p.completedMilestones).concat(array(ctx.satisfiedIds));
      if (expected.some(function (id) { return actual.includes(id); })) return 'yes';
      var priorDone = expected.some(function (id) { return w.items && w.items[id] && w.items[id].state === 'done'; });
      // A historical checkbox alone cannot prove that the current requirement is done.
      if (priorDone || !w.items && !Array.isArray(p.completedMilestones)) return 'unknown';
    }
    else return 'unknown';
    return expected.some(function (v) { return actual.includes(v); }) ? 'yes' : actual.some(function (v) { return !known(v); }) ? 'unknown' : 'no';
  }

  function scopedContext(scope, context) {
    var out = Object.create(null);
    unique(scope).forEach(function (key) { var v = context[key]; out[key] = v === undefined || v === null || v === '' ? 'unknown' : Array.isArray(v) ? unique(v) : v; });
    return out;
  }
  function assetContext(profile, assetId) {
    var assets = array(profile.assets).filter(function (a) { return !assetId || a.id === assetId; });
    if (!assets.length) return assetId || undefined;
    return assets.map(function (a) { return canonicalStringify({id:a.id,equipmentId:a.equipmentId,model:a.model || null,status:a.status}); }).sort();
  }
  function vendorContext(profile, item) {
    if (item.supplierId) return item.supplierId;
    if (item.subscriptionId) { var s = array(profile.subscriptions).find(function (x) { return x.id === item.subscriptionId; }); return s ? canonicalStringify({id:s.id,techId:s.techId || null,tier:s.tier || null}) : item.techId; }
    if (item.techId) return item.techId;
    var vendors = array(profile.subscriptions).map(function (s) { return canonicalStringify({id:s.id,techId:s.techId || null,tier:s.tier || null}); }).concat(array(profile.suppliersInUse),array(profile.suppliersConsidering));
    return vendors.length ? unique(vendors) : undefined;
  }
  function confirmationKey(question, context) {
    var b = question.body || question, id = question.id || b.id;
    var scope = Array.isArray(b.scope) ? b.scope : ['state','role','service','location','asset','vendor'];
    return id + '@' + sha256(canonicalStringify({version:question.materialVersion || question.version || 1,context:scopedContext(scope, context || {})}));
  }
  function itemContextKey(profile, item, body) {
    var b = body || {}, scope = Array.isArray(b.contextScope) ? b.contextScope : ['state','role','service','location','asset','vendor'];
    return sha256(canonicalStringify({ref:item.ref && item.ref.id,context:scopedContext(scope, {state:profile.state,role:profile.role,service:array(item.services).length ? item.services : serviceIds(profile),location:profile.locationId || factValue(profile, 'location_id'),asset:assetContext(profile,item.assetId),vendor:vendorContext(profile,item)}),requirements:unique(array(item.requirementKeys)),warningVersions:array(item.warningVersions)}));
  }

  function summarizeCosts(lines, asOf) {
    if (!dateValid(asOf)) throw new EngineInputError(['A valid asOf date is required']);
    var out = [], opening = {known:0,knownCount:0,unknown:0,unknownIds:[],complete:false}, recurring = {known:0,monthly:0,knownCount:0,unknown:0,unknownIds:[],complete:false};
    array(lines).forEach(function (raw) {
      if (!raw || !string(raw.id) || !CADENCES.includes(raw.cadence) || !['opening','recurring'].includes(raw.kind)) throw new EngineInputError(['Invalid cost line']);
      if (raw.amount !== null && raw.amount !== undefined && (!Number.isFinite(raw.amount) || raw.amount < 0)) throw new EngineInputError(['Cost amount must be a nonnegative number or null']);
      if (raw.quantity !== undefined && (!Number.isFinite(raw.quantity) || raw.quantity < 0)) throw new EngineInputError(['Invalid cost quantity']);
      if (raw.volume !== undefined && raw.volume !== null && (!Number.isFinite(raw.volume) || raw.volume < 0)) throw new EngineInputError(['Invalid expected volume']);
      if (raw.expires !== undefined && raw.expires !== null && !dateValid(raw.expires)) throw new EngineInputError(['Invalid cost expiry date']);
      if (raw.date !== undefined && raw.date !== null && !dateValid(raw.date)) throw new EngineInputError(['Invalid cost date']);
      var expired = !!raw.expires && raw.expires < asOf && raw.basis !== 'actual' && !raw.committed;
      var hasAmount = Number.isFinite(raw.amount) && !expired && !raw.stale;
      var bill = hasAmount ? round(raw.amount * (raw.quantity === undefined ? 1 : raw.quantity)) : null;
      if (bill !== null && !Number.isFinite(bill)) throw new EngineInputError(['Calculated cost is outside the supported range']);
      var total = bill, monthly = null, exact = null, included = raw.included !== false;
      if (raw.kind === 'recurring') {
        if (raw.cadence === 'per_use') monthly = hasAmount && Number.isFinite(raw.volume) ? round(bill * raw.volume) : null;
        else if (raw.cadence === 'per_renewal' || raw.cadence === 'one_time') monthly = null;
        else { exact = hasAmount ? bill / (raw.cadence === 'annual' ? 12 : raw.cadence === 'quarterly' ? 3 : 1) : null; monthly = exact === null ? null : round(exact); }
        total = monthly;
      }
      if (total !== null && !Number.isFinite(total)) throw new EngineInputError(['Calculated cost is outside the supported range']);
      var line = Object.assign({}, copy(raw), {label:raw.label || raw.id,recordedAmount:Number.isFinite(raw.amount) ? raw.amount : null,amount:hasAmount ? raw.amount : null,bill:bill,total:total,monthlyEquivalent:monthly,known:total !== null,included:included,expired:expired});
      out.push(line);
      if (!included) return;
      var target = raw.kind === 'opening' ? opening : recurring;
      if (total === null) { target.unknown++; target.unknownIds.push(raw.id); }
      else { target.known += exact !== null ? exact : total; target.knownCount++; }
    });
    [opening, recurring].forEach(function (s) { s.known = round(s.known); s.unknownIds.sort(); s.complete = s.unknown === 0 && s.knownCount > 0; });
    recurring.monthly = recurring.known;
    return {opening:opening,recurring:recurring,lines:out.sort(function (a,b) { return compare(a.id,b.id); }),note:'Partial planning figures for the modeled expenses. Unknown amounts are not zero; monthly equivalents do not describe cash due dates.'};
  }

  function buildPlan(input) {
    input = input || {};
    var profile = input.profile || {}, progress = input.progress || {}, snapshot = input.snapshot || {}, asOf = input.asOf;
    var errors = validateProfile(profile).errors.concat(validateSnapshot(snapshot).errors);
    if (!dateValid(asOf)) errors.push('A valid asOf date is required');
    try { canonicalStringify(progress); } catch (e) { errors.push('Progress must contain safe JSON'); }
    if (!progress || typeof progress !== 'object' || Array.isArray(progress)) errors.push('Progress must be an object');
    ['items','confirmations'].forEach(function (k) { if (progress[k] !== undefined && (!progress[k] || typeof progress[k] !== 'object' || Array.isArray(progress[k]))) errors.push('Invalid progress ' + k); });
    ['costLines','acknowledgements'].forEach(function (k) { if (progress[k] !== undefined && !Array.isArray(progress[k])) errors.push('Invalid progress ' + k); });
    Object.keys(progress.items || {}).forEach(function (key) { var entry = progress.items[key]; if (!entry || typeof entry !== 'object' || Array.isArray(entry)) errors.push('Invalid item progress'); });
    array(progress.costLines).forEach(function (line) { if (!line || typeof line !== 'object' || Array.isArray(line)) errors.push('Invalid cost line'); });
    if (errors.length) throw new EngineInputError(errors);
    var records = snapshot.records.filter(function (r) { return r.status === 'published'; }).slice().sort(function (a,b) { return compare(a.id,b.id); });
    var index = Object.create(null), trace = [], itemMap = Object.create(null), neededCaps = new Set(), neededSlots = new Set(), expanded = new Set();
    records.forEach(function (r) { index[r.id] = r; });
    var ids = serviceIds(profile), activeServices = ids.filter(function (s) { return s !== 'svc:unsure'; });
    var ctx = {profile:profile,progress:progress,index:index};
    var context = {state:profile.state || null,role:profile.role || null,stage:profile.stage || null,services:ids.map(function (id) { var rec = index[id]; var answer = array(profile.services).find(function (s) { return s && s.id === id; }); return {id:id,title:rec ? rec.title : 'Service to explore',status:answer && answer.status || 'planned',supported:!!rec && rec.body.support === 'supported'}; })};
    function note(rule, target, outcome, detail) { trace.push({rule:rule,target:target,outcome:outcome,detail:detail || ''}); }
    function fresh(r) { return !!r && r.reviewBy >= asOf; }
    function resourceList(refs, types) {
      return records.filter(function (r) {
        if (r.library !== 'resources' || r.body.linkHealth && r.body.linkHealth.status === 'broken') return false;
        if (r.body.state && r.body.state !== profile.state) return false;
        if (array(r.body.roles).length && (!profile.role || !r.body.roles.includes(profile.role))) return false;
        return array(refs).includes(r.id) || array(types).some(function (t) { return array(r.body.types).includes(t); });
      }).map(function (r) { return {id:r.id,title:r.title,authority:r.body.authority || r.title,url:r.body.url,whatToAsk:r.body.whatToAsk || '',checkedOn:r.verifiedAt || '',stale:!fresh(r)}; });
    }
    function fits(r, serviceList) {
      var fit = r.body.fit || {}, families = unique((serviceList || activeServices).map(function (id) { return index[id] && index[id].body.family; }).filter(Boolean));
      if (array(fit.families).length && (!families.length || !families.every(function (f) { return fit.families.includes(f); }))) return false;
      if (array(fit.roles).length && (!known(profile.role) || !fit.roles.includes(profile.role))) return false;
      return true;
    }
    function create(r, serviceList, options) {
      options = options || {};
      var b = Object.assign({},r.body || {}), key = options.key || r.id;
      if (itemMap[key]) { itemMap[key].services = unique(itemMap[key].services.concat(serviceList || [])); return itemMap[key]; }
      var variant = array(b.variants).find(function (v) { return evaluateCondition(v.when,ctx) === 'yes'; });
      if (variant) ['title','summary','action','doneWhen'].forEach(function (k) { if (typeof variant[k] === 'string') b[k] = variant[k]; });
      var kind = options.kind || (r.library === 'equipment' ? 'equipment' : r.library === 'suppliers' ? 'supplier_account' : 'milestone');
      var item = {key:key,legacyId:b.legacyId || null,kind:kind,area:b.area || (r.library === 'equipment' ? 'equipment' : r.library === 'suppliers' ? 'suppliers' : 'technology'),ref:{id:r.id,version:r.version,materialVersion:r.materialVersion || r.version},title:r.title,summary:b.summary || b.purpose || '',action:b.action || b.summary || b.purpose || '',doneWhen:b.doneWhen || 'You have recorded your decision and any remaining questions.',status:'ready_to_explore',progress:'not_started',attention:{reviewNeeded:false,confirmationNeeded:false,warning:false},services:unique(serviceList || []),commitment:b.commitment || (r.library === 'equipment' ? 'costly' : r.library === 'suppliers' ? 'reversible' : 'none'),openConfirmations:[],warningIds:[],resources:resourceList(b.resources,b.resourceTypes),costSlots:unique(array(b.costSlots)),notes:[],reasons:[{rule:'R-NEED',records:[r.id],facts:serviceList && serviceList.length ? ['services'] : ['stage'],text:serviceList && serviceList.length ? 'Included for the services you selected.' : 'A general preparation step for your launch.'}],dependencies:array(b.after).map(function (d) { return {key:typeof d === 'string' ? d : d.ref || d.ms,strict:!!d.strict}; }),coverageDomains:array(b.coverageDomains).slice(),assetId:options.assetId || null,supplierId:options.supplierId || null,techId:options.techId || null};
      if (options.owned) item.owned = true;
      if (b.title) item.title = b.title;
      if (variant) item.reasons.push({rule:'R-EXISTING-CONTEXT',records:[r.id],facts:['answers'],text:'The wording reflects the preparation you reported. It does not mark a requirement complete.'});
      array(b.consumables).filter(function (x) { return !isReference(x); }).forEach(function (text) { item.notes.push({kind:'consumable',text:text}); });
      if (options.owned) array(b.ownedChecks).filter(function (x) { return !isReference(x); }).forEach(function (text) { item.notes.push({kind:'owned_check',text:text}); });
      if (!fresh(r)) item.notes.push({kind:'stale',text:'This guidance is due for review. Confirm current details before relying on it.'});
      itemMap[key] = item;
      return item;
    }
    function expand(ref, serviceList, parent) {
      if (ref.startsWith('cap:')) { neededCaps.add(ref); return; }
      if (ref.startsWith('slot:')) { neededSlots.add(ref); return; }
      if (ref.startsWith('supcat:')) {
        var candidates = records.filter(function (r) { return r.library === 'suppliers' && array(r.body.categories).includes(ref) && fits(r,serviceList); });
        if (!candidates.length) { note('R-SUPPLIER-GAP',ref,'unknown','No reviewed supplier candidates in this category.'); return; }
        var anchor = parent || candidates[0], choice = create(anchor,serviceList,{key:'supchoice:' + ref.slice(7),kind:'supplier_choice'});
        choice.area = 'suppliers'; choice.title = 'Compare suppliers for your services'; choice.commitment = 'none'; choice.costSlots = []; choice.dependencies = [];
        choice.action = 'Compare current account requirements, opening-order commitments, support and ongoing supplies before choosing.';
        choice.candidates = candidates.map(function (r) { return {id:r.id,title:r.title,url:r.body.url,why:'Serves a supplier category in your selected plan.',needsConfirmation:true,stale:!fresh(r),sources:copy(r.sources),checkedOn:r.verifiedAt || ''}; });
        return;
      }
      var r = index[ref];
      if (!r) { note('R-MISSING',ref,'unknown','No published record is available.'); return; }
      if (r.library === 'questions') return;
      var stamp = ref + '|' + serviceList.join(',');
      if (expanded.has(stamp)) return; expanded.add(stamp);
      if (r.library === 'equipment') {
        var assets = array(profile.assets).filter(function (a) { return a.equipmentId === ref; });
        if (!assets.length) create(r,serviceList);
        assets.forEach(function (a) { var item = create(r,serviceList,{key:ref + '@' + a.id,assetId:a.id,owned:['owned','leased'].includes(a.status)}); if (a.status === 'ordered') item.initialProgress = 'committed'; });
        array(r.body.consumables).filter(isReference).forEach(function (id) { expand(id,serviceList,r); });
      } else if (r.library === 'milestones') create(r,serviceList);
      else if (r.library === 'suppliers') create(r,serviceList,{key:'acct:' + ref.slice(4),supplierId:ref,owned:array(profile.suppliersInUse).includes(ref)});
    }
    function hasCondition(c, names) { return !!c && (names.some(function (name) { return own(c,name); }) || array(c.all || c.any).some(function (part) { return hasCondition(part,names); }) || hasCondition(c.not,names)); }
    records.filter(function (r) { return r.library === 'milestones'; }).forEach(function (r) {
      var result = evaluateCondition(r.body.appliesWhen,ctx), clarifies = r.body.clarifies;
      if (clarifies === 'state' && known(profile.state) || clarifies === 'services' && activeServices.length) result = 'no';
      // Unknown services invite a menu decision; they do not imply every specialty.
      var serviceUnknown = result === 'unknown' && !activeServices.length && hasCondition(r.body.appliesWhen,['service','serviceFamily']);
      if (result !== 'no' && !serviceUnknown) { var item = create(r,[]); if (result === 'unknown') item.notes.push({kind:'may_apply',text:'This step may apply; a detail is still unknown.'}); }
      note('R-UNIVERSAL',r.id,result === 'yes' ? 'applied' : result === 'no' ? 'skipped' : 'unknown');
    });
    ids.forEach(function (id) {
      var r = index[id];
      if (!r || r.body.support !== 'supported') {
        var rec = r || {id:id,version:1,title:'Your additional service',body:{summary:'Detailed guidance for this service is not yet researched.'}};
        var item = create(rec,[id],{key:'svcnotice:' + id.slice(4),kind:'service_notice'});
        item.area = 'business'; item.title = r ? r.title + ': confirm specialist requirements' : 'Service guidance not yet researched'; item.commitment = 'none';
        item.action = 'Use the general launch plan while confirming service-specific requirements with the appropriate professionals and suppliers.';
        item.coverageDomains = ['professional_scope'];
        return;
      }
      array(r.body.needs).forEach(function (need) { var result = evaluateCondition(need.when,ctx); if (result !== 'no') expand(need.ref,[id],r); note('R-SERVICE-EXPAND',need.ref,result === 'yes' ? 'applied' : result === 'no' ? 'skipped' : 'unknown',id); });
    });
    unique(array(profile.suppliersInUse).concat(array(profile.suppliersConsidering))).forEach(function (id) { expand(id,activeServices,index[id]); });

    /* Existing tools are recognized, but only exact capabilities she confirmed cover needs. */
    var covered = new Set();
    array(profile.subscriptions).forEach(function (s) {
      array(s.confirmedCaps).forEach(function (cap) { covered.add(cap); });
      var r = index[s.techId] || {id:'tech:customer-reported',library:'technology',version:1,materialVersion:1,title:s.label || 'Existing software',reviewBy:asOf,body:{summary:'A tool you already use; its exact product and plan still need confirmation.',costSlots:records.some(function (r) { return r.library === 'costs' && r.body.slot === 'slot:software'; }) ? ['slot:software'] : []}};
      var item = create(r,activeServices,{key:'subscription:' + s.id,kind:'existing_technology',techId:s.techId,owned:true});
      item.subscriptionId = s.id;
      item.commitment = 'none'; item.title = s.label || r.title;
      item.notes.push({kind:'confirm_plan_tier',text:'You report using this tool. Only capabilities you explicitly confirmed are treated as covered.'});
    });
    var gaps = Array.from(neededCaps).filter(function (cap) { return !covered.has(cap); }).sort();
    if (gaps.length) {
      var techs = records.filter(function (r) { return r.library === 'technology' && fits(r); }).map(function (r) {
        var caps = array(r.body.capabilities).filter(function (entry) { return gaps.includes(entry.cap) && ['included','available','add_on','higher_tier'].includes(entry.availability) && fresh(r); });
        return {id:r.id,title:r.title,url:r.body.url,coversGaps:caps.length,capabilities:caps.map(function (c) { return c.cap; }),needsConfirmation:true,stale:!fresh(r),sources:copy(r.sources),checkedOn:r.verifiedAt || '',why:caps.length ? 'Lists capabilities to compare against your remaining needs; confirm the exact plan and conditions.' : 'Current capability coverage still needs confirmation.'};
      }).filter(function (r) { return r.coversGaps > 0; }).sort(function (a,b) { return b.coversGaps - a.coversGaps || compare(a.id,b.id); });
      var anchorTech = index[techs[0] && techs[0].id] || {id:'tech:unresolved',version:1,title:'Review your remaining technology needs',body:{}};
      var techChoice = create(anchorTech,activeServices,{key:'techchoice:practice',kind:'technology_choice'});
      techChoice.title = 'Review your remaining technology needs'; techChoice.area = 'technology'; techChoice.commitment = 'none'; techChoice.costSlots = []; techChoice.candidates = techs; techChoice.gaps = gaps;
      techChoice.action = 'Confirm what your current plan includes, then compare options for the capabilities still missing.';
    }

    var items = Object.values(itemMap);
    function matches(selector, item) {
      if (selector === item.key || selector === item.ref.id) return true;
      if (selector === 'svc:*') return item.services.length > 0;
      if (selector.startsWith('svc:')) return item.services.includes(selector);
      if (selector === 'eq:*') return item.kind === 'equipment';
      if (selector.startsWith('eq:category:')) return item.kind === 'equipment' && index[item.ref.id] && index[item.ref.id].body.category === selector.slice(12);
      return false;
    }
    var diligence = Object.create(null);
    items.forEach(function (item) {
      var rec = index[item.ref.id], b = rec && rec.body || {};
      var explicit = array(b.questions).concat(array(b.confirmBeforeCommit), item.owned ? array(b.ownedChecks) : []);
      ids.forEach(function (id) { var s = index[id]; if (s && item.services.includes(id)) array(s.body.needs).filter(function (n) { return n.ref.startsWith('q:') && evaluateCondition(n.when,ctx) !== 'no'; }).forEach(function (n) { explicit.push(n.ref); }); });
      var questions = records.filter(function (r) { return r.library === 'questions' && (explicit.includes(r.id) || array(r.body.attachTo).some(function (s) { return matches(s,item); })); });
      questions.forEach(function (q) {
        var applicable = evaluateCondition(q.body.appliesWhen,ctx); if (applicable === 'no') return;
        var scope = Array.isArray(q.body.scope) ? q.body.scope : ['state','role','service','location','asset','vendor'];
        var contexts = scope.includes('service') ? (item.services.length ? item.services : activeServices.length ? activeServices : [null]) : [null];
        contexts.forEach(function (service) {
          var qc = {state:profile.state,role:profile.role,service:service,location:profile.locationId || factValue(profile,'location_id'),asset:assetContext(profile,item.assetId || (item.kind === 'equipment' ? item.key : undefined)),vendor:vendorContext(profile,item)};
          var key = confirmationKey(q,qc), record = (progress.confirmations || {})[key];
          var confirmed = !!record && record.outcome === 'confirmed' && !!string(record.askedWho).trim() && dateValid(record.date) && record.date <= asOf;
          if (!diligence[key]) {
            var names = {state:profile.state || 'your intended state',role:profile.role || 'your professional background',service:service && index[service] ? index[service].title : 'your intended services',item:item.title,supplier:item.supplierId && index[item.supplierId] ? index[item.supplierId].title : 'your selected supplier'};
            var labels = [];
            if (scope.includes('service')) labels.push(names.service);
            if (scope.includes('asset') && item.kind === 'equipment') {
              var asset = array(profile.assets).find(function (a) { return a.id === item.assetId; });
              var peers = array(profile.assets).filter(function (a) { return a.equipmentId === item.ref.id; }).sort(function (a,b) { return compare(a.id,b.id); });
              labels.push(asset && (asset.label || asset.model) || item.title + (peers.length > 1 ? ' (item ' + (peers.findIndex(function (a) { return a.id === item.assetId; }) + 1) + ')' : ''));
            }
            if (scope.includes('vendor')) {
              if (item.supplierId) labels.push(names.supplier);
              else if (item.subscriptionId || item.techId) labels.push(item.title);
              else array(profile.subscriptions).forEach(function (s) { labels.push(s.label || index[s.techId] && index[s.techId].title || 'Existing software'); });
            }
            diligence[key] = {key:key,questionId:q.id,version:q.version,materialVersion:q.materialVersion || q.version,text:string(q.body.text).replace(/\{(\w+)\}/g,function (all,name) { return names[name] || 'the relevant detail'; }),why:q.body.why || '',area:q.body.area || item.area,askWho:array(q.body.askWho).slice(),resources:resourceList(q.body.resources,q.body.resourceTypes),itemKeys:[],context:scopedContext(scope,qc),contextLabel:unique(labels).join(' · ') || 'Your current practice',confirmation:record ? copy(record) : null,confirmed:confirmed,importance:q.body.importance || 'helpful',mayApply:applicable === 'unknown',stale:!fresh(q),sources:copy(q.sources),checkedOn:q.verifiedAt || ''};
          }
          diligence[key].itemKeys = unique(diligence[key].itemKeys.concat(item.key));
          (item.requirementKeys || (item.requirementKeys = [])).push(key);
          if (q.body.importance === 'before_commit' && !confirmed) item.openConfirmations.push(key);
        });
      });
    });

    function hasStateCondition(c) { return !!c && (own(c,'state') || array(c.all || c.any).some(hasStateCondition) || hasStateCondition(c.not)); }
    var warnings = [];
    records.filter(function (r) { return r.library === 'warnings'; }).forEach(function (r) {
      if (!known(profile.state) && hasStateCondition(r.body.appliesWhen)) { note('R-WARNING-LOCATION',r.id,'unknown','Specify location to determine relevant state research.'); return; }
      var result = evaluateCondition(r.body.appliesWhen,ctx); if (result === 'no') return;
      var affected = items.filter(function (item) { return array(r.body.affects).some(function (s) { return matches(s,item); }); });
      if (!affected.length) return;
      var warning = {id:r.id,version:r.version,materialVersion:r.materialVersion || r.version,severity:r.body.severity,domain:r.body.domain,headline:r.body.headline || r.title,summary:r.body.summary,sources:copy(r.sources),checkedOn:r.verifiedAt || '',standing:r.body.standing || 'current',stale:!fresh(r),mayApply:result === 'unknown',items:affected.map(function (i) { return i.key; }),actionItem:r.body.actionItem || null};
      warnings.push(warning);
      affected.forEach(function (i) { i.warningIds.push(r.id); i.coverageDomains.push(r.body.domain); (i.warningVersions || (i.warningVersions = [])).push({id:r.id,materialVersion:r.materialVersion || r.version}); });
    });
    var domains = unique(CORE_DOMAINS.concat(items.reduce(function (all,item) { return all.concat(item.coverageDomains); },[]),activeServices.reduce(function (all,id) { return all.concat(index[id] ? array(index[id].body.coverageDomains) : []); },[])));
    var coverage = domains.map(function (domain) {
      var candidates = records.filter(function (r) { return r.library === 'coverage' && r.body.domain === domain && (r.body.state === profile.state || r.body.state === '*' && r.body.level === 'not_researched') && (!array(r.body.roles).length || array(r.body.roles).includes(profile.role)); });
      var selected = candidates.map(function (r) {
        var level = r.body.level;
        var serviceScoped = domain !== 'business_tax_registration';
        if (level === 'researched' && serviceScoped && (!activeServices.length || !activeServices.every(function (s) { return array(r.body.services).includes(s); }))) level = 'partial';
        if (level === 'researched' && ['professional_scope','controlled_substances','practice_ownership'].includes(domain) && (!known(profile.role) || !array(r.body.roles).includes(profile.role))) level = 'partial';
        if (level === 'researched' && (!array(r.body.reviewed).length || array(r.body.reviewed).some(function (id) { return !fresh(index[id]); }))) level = 'partial';
        if (!fresh(r)) level = level === 'researched' ? 'partial' : 'not_researched';
        return {record:r,level:level};
      }).sort(function (a,b) { return ['researched','partial','not_researched'].indexOf(a.level) - ['researched','partial','not_researched'].indexOf(b.level) || compare(a.record.id,b.record.id); })[0];
      var level = selected ? selected.level : 'not_researched', title = domain.replace(/_/g,' '), state = profile.state || 'your intended state';
      return {domain:domain,level:level,state:profile.state || null,services:activeServices.slice(),reviewedOn:selected ? selected.record.verifiedAt || '' : null,gaps:selected ? selected.record.body.gaps || (level !== 'researched' ? 'Some relevant services or requirements remain unresearched.' : '') : 'State-specific requirements have not been researched for this plan.',text:level === 'not_researched' ? 'We have not researched ' + title + ' for ' + state + '. Use the questions and official directories to confirm your situation.' : 'We reviewed selected ' + title + ' sources for ' + state + '. Confirm the details that apply to your practice.',sources:selected ? copy(selected.record.sources) : []};
    });

    items.forEach(function (item) {
      var rec = index[item.ref.id], b = rec && rec.body || {}, saved = (progress.items || {})[item.key] || {};
      item.contextKey = itemContextKey(profile,item,b);
      item.requirementKeys = unique(array(item.requirementKeys));
      var initialDone = array(profile.completedMilestones).includes(item.ref.id) || array(profile.completedMilestones).includes(item.legacyId);
      var savedState = saved.state === 'in_progress' ? 'exploring' : saved.state === 'todo' ? 'not_started' : saved.state;
      item.progress = PROGRESS.includes(savedState) ? savedState : initialDone ? 'done' : item.initialProgress || 'not_started';
      var unscopedCompletion = savedState === 'done' && (saved.materialVersion === undefined || saved.contextKey === undefined);
      var changed = unscopedCompletion || (saved.materialVersion !== undefined && saved.materialVersion !== item.ref.materialVersion) || (saved.contextKey !== undefined && saved.contextKey !== item.contextKey) || !!saved.needsReview;
      item.attention.reviewNeeded = changed;
      item.attention.confirmationNeeded = item.openConfirmations.length > 0;
      item.attention.warning = item.warningIds.length > 0;
      item.openConfirmations = unique(item.openConfirmations);
      item.warningIds = unique(item.warningIds); item.coverageDomains = unique(item.coverageDomains);
      if (changed) item.notes.push({kind:'review',text:'Your previous work is preserved. Review this step for the updated requirements or circumstances.'});
      if (item.owned) item.notes.push({kind:'owned',text:'Already in your plan. Confirm suitability; existing payments and running costs still belong in your overhead.'});
      item.currentlySatisfied = (item.owned || item.progress === 'done') && !changed;
    });
    items.forEach(function (item) {
      var rec = index[item.ref.id], b = rec && rec.body || {};
      var unmet = item.dependencies.filter(function (d) { var target = itemMap[d.key]; return !target || !target.currentlySatisfied; });
      item.unmetDependencies = unmet.map(function (d) { return d.key; });
      if (item.owned || item.progress === 'done') item.status = 'in_place';
      else if (unmet.some(function (d) { return d.strict; }) || b.deferred && !(profile.biggestChallenge === 'finances' && item.area === 'finances') || b.tier === 'upgrade') item.status = 'later';
      else if (item.commitment !== 'none' && (item.openConfirmations.length || item.warningIds.length || unmet.length || item.attention.reviewNeeded)) item.status = 'confirm_before_committing';
      else item.status = 'ready_to_explore';
      if (item.status === 'confirm_before_committing') item.reasons.push({rule:'R-COMMITMENT',records:[item.ref.id],facts:[],text:'You can research this now. Record the relevant checks before making a commitment.'});
    });

    var costs = assembleCosts(profile,progress,records,items,neededSlots,asOf);
    var milestones = items.filter(function (item) { var r = index[item.ref.id]; return item.kind === 'milestone' && item.progress !== 'skipped' && (!item.currentlySatisfied || item.attention.reviewNeeded) && item.status !== 'later' && !(r && r.body.deferred && profile.biggestChallenge !== 'finances'); });
    function rank(item) {
      var b = index[item.ref.id] && index[item.ref.id].body || {};
      if (b.clarifies === 'state' && !known(profile.state) || b.clarifies === 'services' && !activeServices.length) return -1000;
      return (item.area === profile.biggestChallenge ? -100 : 0) + (b.priority || 50) - Math.min(Number(b.leadDays) || 0,30) / 100;
    }
    milestones.sort(function (a,b) { return rank(a) - rank(b) || compare(a.key,b.key); });
    var roadmap = milestones.map(function (item) { return item.key; });
    items.filter(function (item) { return item.kind === 'milestone' && !roadmap.includes(item.key); }).sort(function (a,b) { return Number(a.status === 'later') - Number(b.status === 'later') || rank(a) - rank(b) || compare(a.key,b.key); }).forEach(function (item) { roadmap.push(item.key); });
    var first = milestones[0] || null;
    var firstWhy = first ? (first.area === profile.biggestChallenge ? 'You chose this area as your biggest challenge. ' : '') + (first.summary || first.reasons[0].text) + (first.unmetDependencies.length ? ' You can prepare this step now while recording its outstanding prerequisites.' : '') : '';
    items.sort(function (a,b) { return AREAS.indexOf(a.area) - AREAS.indexOf(b.area) || compare(a.key,b.key); });
    var due = Object.values(diligence).sort(function (a,b) { return compare(a.key,b.key); });
    var inPlace = items.filter(function (i) { return i.owned || i.progress === 'done'; }).map(function (i) { return i.key; });
    var archivedProgress = Object.keys(progress.items || {}).filter(function (key) { return !itemMap[key]; }).sort().map(function (key) { return {key:key,progress:copy(progress.items[key]),reason:'This item is outside the current plan. Its recorded work is retained.'}; });
    var plan = {schemaVersion:'1.1',engineVersion:VERSION,snapshotId:snapshot.id,profileId:profile.id || 'local',asOf:asOf,hash:'',planVersion:1,context:context,snapshot:{headline:profile.stage === 'open_adding_services' || profile.stage === 'operating' ? 'Build on the practice you have.' : 'Your practice is taking shape.',recognition:inPlace.length ? 'Your existing resources and recorded progress are part of this plan. Start with one useful next decision.' : 'Your selected services and priorities give us a starting point. Work through the next decision at your own pace.',inPlace:inPlace,nextUp:milestones.slice(1,4).map(function (i) { return i.key; }),openConfirmations:due.filter(function (q) { return q.importance === 'before_commit' && !q.confirmed; }).length,highWarnings:warnings.filter(function (w) { return w.severity === 'high'; }).map(function (w) { return w.id; }),coverageStrip:coverage.map(function (c) { return {domain:c.domain,level:c.level}; })},firstPriority:first ? {itemKey:first.key,legacyId:first.legacyId,why:firstWhy} : null,items:items,dueDiligence:due,warnings:warnings,coverage:coverage,costs:costs,trace:trace,archivedProgress:archivedProgress};
    var hashable = copy(plan); delete hashable.hash; delete hashable.planVersion; delete hashable.asOf; delete hashable.trace;
    plan.snapshot.roadmap = roadmap;
    hashable.snapshot.roadmap = roadmap.slice();
    plan.hash = sha256(canonicalStringify(hashable));
    var previous = input.previous;
    plan.planVersion = previous && Number.isInteger(previous.planVersion) ? previous.planVersion + (previous.hash === plan.hash ? 0 : 1) : 1;
    plan.changes = comparePlans(previous,plan);
    return plan;
  }

  function assembleCosts(profile, progress, records, items, neededSlots, asOf) {
    var definitions = records.filter(function (r) { return r.library === 'costs'; });
    var activeKeys = new Set(items.map(function (i) { return i.key; }));
    var raw = array(progress.costLines).map(function (x) { return copy(x); }).sort(function (a,b) { return compare(a.id,b.id); });
    var duplicateIds = new Set();
    raw.forEach(function (line) { if (duplicateIds.has(line.id)) throw new EngineInputError(['Duplicate cost line ID']); duplicateIds.add(line.id); });
    raw.forEach(function (line) {
      // A generic equipment need becomes an instance when she records the actual
      // asset. Preserve that expense only when this exact record has one target;
      // matching a cost category is not enough to infer which device she meant.
      if (line.itemKey && !activeKeys.has(line.itemKey) && line.active !== false) {
        var targets = items.filter(function (item) { return item.kind === 'equipment' && item.ref.id === line.itemKey && item.assetId; });
        if (targets.length === 1) {
          line.originalItemKey = line.itemKey;
          line.itemKey = targets[0].key;
          line.bindingReason = 'The same equipment need now has one recorded asset instance.';
        } else if (targets.length > 1) {
          line.bindingNeedsReview = true;
          line.bindingReason = 'Choose which asset this expense belongs to; multiple instances are now recorded.';
        }
      }
      var removed = line.active === false || line.itemKey && !activeKeys.has(line.itemKey);
      line.obligation = !!line.committed;
      var recordedSpend = line.kind === 'opening' && line.basis === 'actual';
      line.included = (!removed || line.obligation || recordedSpend) && line.selected !== false;
      if (removed) line.retainedReason = line.included ? 'Recorded opening spending or an explicit ongoing commitment remains after the plan changed.' : 'Retained as history; it is not included in the current planning total.';
      if (line.comparisonKey) line.included = line.included && line.selected === true;
    });
    var selectedGroups = Object.create(null);
    raw.forEach(function (line) { if (line.comparisonKey && line.included) { if (selectedGroups[line.comparisonKey]) throw new EngineInputError(['Choose only one option in comparison group ' + line.comparisonKey]); selectedGroups[line.comparisonKey] = line.id; } });
    var byInstance = Object.create(null), rank = {actual:0,quote:1,official_fee:2,vendor_list_price:2,her_estimate:3,unknown:4};
    raw.filter(function (l) { return l.included; }).forEach(function (l) { var key = l.instanceId || l.id; (byInstance[key] || (byInstance[key] = [])).push(l); });
    function unavailable(line) { return !Number.isFinite(line.amount) || line.stale || line.expires && line.expires < asOf && line.basis !== 'actual' && !line.committed; }
    Object.values(byInstance).forEach(function (rows) { rows.sort(function (a,b) { return Number(!!unavailable(a)) - Number(!!unavailable(b)) || (rank[a.basis] === undefined ? 4 : rank[a.basis]) - (rank[b.basis] === undefined ? 4 : rank[b.basis]) || compare(b.date || '',a.date || '') || compare(a.id,b.id); }); rows.slice(1).forEach(function (r) { r.included = false; r.excludedReason = 'Another amount was selected for this same cost instance.'; }); });
    var unresolvedGroups = unique(raw.filter(function (l) { return l.comparisonKey && l.active !== false && !raw.some(function (other) { return other.comparisonKey === l.comparisonKey && other.included; }); }).map(function (l) { return l.comparisonKey; }));
    unresolvedGroups.forEach(function (group) { var first = raw.find(function (l) { return l.comparisonKey === group; }); raw.push({id:'unselected:' + group,slot:first.slot,itemKey:first.itemKey,label:'Choose a cost option: ' + (first.label || group),amount:null,cadence:first.cadence,kind:first.kind,basis:'unknown',included:true}); });
    // Coverage is a recorded budgeting choice, not evidence that a bill is zero.
    // Retain the entered amount and show a separate unknown until overlap is resolved.
    raw.slice().forEach(function (line) {
      if (!line.included || !['included','review'].includes(line.budgetCoverage)) return;
      line.included = false;
      line.excludedReason = line.coverageReason;
      if (line.budgetCoverage === 'review') raw.push({id:'coverage:' + line.id,slot:line.slot,itemKey:line.itemKey,
        label:'Review software coverage: ' + (line.label || 'saved bill'),amount:null,cadence:line.cadence,
        kind:line.kind,basis:'unknown',included:true,coverageFor:line.id,reviewReason:line.coverageReason});
    });
    var requirements = [];
    items.forEach(function (item) { item.costSlots.forEach(function (slot) { requirements.push({slot:slot,item:item}); }); });
    Array.from(neededSlots).forEach(function (slot) { if (!requirements.some(function (r) { return r.slot === slot; })) requirements.push({slot:slot,item:null}); });
    definitions.filter(function (r) { return r.body.required === true && r.body.appliesWhen && evaluateCondition(r.body.appliesWhen,{profile:profile,progress:progress}) !== 'no'; }).forEach(function (r) { if (!requirements.some(function (x) { return x.slot === r.body.slot; })) requirements.push({slot:r.body.slot,item:null}); });
    // One slot denotes one modeled need unless distinct assets/accounts identify
    // separate cost instances. A milestone can mention an asset without buying it twice.
    requirements = unique(requirements.map(function (r) { return r.slot; })).reduce(function (out,slot) {
      var def = definitions.find(function (d) { return d.body.slot === slot; });
      var relevant = requirements.filter(function (r) { return r.slot === slot; });
      var targets = def && def.body.itemRef ? items.filter(function (i) { return i.ref.id === def.body.itemRef; }) : [];
      if (!targets.length) targets = relevant.map(function (r) { return r.item; }).filter(function (i) { return i && (i.kind === 'equipment' || i.kind === 'existing_technology' || i.kind === 'supplier_account' && i.owned); });
      if (targets.length) targets.forEach(function (item) { out.push({slot:slot,item:item}); });
      else out.push(relevant[0]);
      return out;
    },[]);
    var generated = new Set();
    requirements.forEach(function (req) {
      var definition = definitions.find(function (d) { return d.body.slot === req.slot && evaluateCondition(d.body.appliesWhen,{profile:profile,progress:progress}) !== 'no'; });
      if (!definition) return;
      var b = definition.body, item = req.item;
      if (item && item.owned && b.kind === 'opening') return;
      if (item && b.kind === 'opening' && array(profile.skippedEquipment).indexOf(item.ref.id) >= 0) return;
      var key = req.slot + '|' + (item ? item.key : 'general');
      if (generated.has(key)) return; generated.add(key);
      var matched = raw.some(function (l) { return l.slot === req.slot && l.included && (!l.itemKey || !item || l.itemKey === item.key); });
      if (matched) return;
      var usable = Number.isFinite(b.amount) && definition.reviewBy >= asOf && (!b.expires || b.expires >= asOf) && evaluateCondition(b.appliesWhen,{profile:profile,progress:progress}) === 'yes';
      raw.push({id:'slot:' + key,slot:req.slot,itemKey:item ? item.key : null,label:b.label || definition.title,amount:usable ? b.amount : null,cadence:b.cadence,kind:b.kind,basis:usable ? b.basis || 'official_fee' : 'unknown',included:true,source:usable && definition.sources[0] ? definition.sources[0].url : null,checkedOn:definition.verifiedAt || null,stale:Number.isFinite(b.amount) && definition.reviewBy < asOf});
    });
    return summarizeCosts(raw,asOf);
  }

  function comparePlans(previous, plan) {
    if (!previous) return {fromVersion:null,reason:'initial',added:[],removed:[],statusChanged:[],newWarnings:[],updatedWarnings:[],costsChanged:false};
    var before = Object.create(null); array(previous.items).forEach(function (i) { before[i.key] = i; });
    var after = Object.create(null); plan.items.forEach(function (i) { after[i.key] = i; });
    return {fromVersion:previous.planVersion,reason:previous.snapshotId !== plan.snapshotId ? 'knowledge' : previous.asOf !== plan.asOf ? 'context_or_time' : 'profile_or_progress',added:plan.items.filter(function (i) { return !before[i.key]; }).map(function (i) { return i.key; }),removed:Object.keys(before).filter(function (key) { return !after[key]; }).sort(),statusChanged:plan.items.filter(function (i) { return before[i.key] && (before[i.key].status !== i.status || before[i.key].contextKey !== i.contextKey || before[i.key].ref.materialVersion !== i.ref.materialVersion); }).map(function (i) { return {key:i.key,from:before[i.key].status,to:i.status,reviewNeeded:i.attention.reviewNeeded}; }),newWarnings:plan.warnings.filter(function (w) { return !array(previous.warnings).some(function (old) { return old.id === w.id; }); }).map(function (w) { return w.id; }),updatedWarnings:plan.warnings.filter(function (w) { return array(previous.warnings).some(function (old) { return old.id === w.id && old.materialVersion !== w.materialVersion; }); }).map(function (w) { return w.id; }),costsChanged:canonicalStringify(previous.costs || {}) !== canonicalStringify(plan.costs)};
  }
  function checkCommitment(plan, itemKey, progress) {
    var item = array(plan.items).find(function (i) { return i.key === itemKey; });
    if (!item) throw new EngineInputError(['Unknown plan item']);
    var questions = array(plan.dueDiligence).filter(function (q) { return item.openConfirmations.includes(q.key); });
    var warnings = array(plan.warnings).filter(function (w) { return item.warningIds.includes(w.id); });
    var coverage = array(plan.coverage).filter(function (c) { return item.coverageDomains.includes(c.domain) && c.level !== 'researched'; });
    var fingerprint = sha256(canonicalStringify({item:itemKey,context:item.contextKey,materialVersion:item.ref.materialVersion,questions:questions.map(function (q) { return q.key; }).sort(),warnings:warnings.map(function (w) { return {id:w.id,materialVersion:w.materialVersion,stale:w.stale}; }),coverage:coverage.map(function (c) { return {domain:c.domain,level:c.level}; }),dependencies:item.unmetDependencies}));
    var acknowledged = array(progress && progress.acknowledgements).some(function (a) { return a.itemKey === itemKey && a.fingerprint === fingerprint; });
    var open = questions.length > 0 || warnings.length > 0 || coverage.length > 0 || item.unmetDependencies.length > 0 || item.attention.reviewNeeded;
    return {requiresPrompt:!acknowledged && open,itemKey:itemKey,openConfirmations:questions,warnings:warnings,coverage:coverage,unmetDependencies:item.unmetDependencies.slice(),fingerprint:fingerprint,acknowledged:acknowledged};
  }

  return {VERSION:VERSION,AREAS:AREAS.slice(),LIBRARIES:Object.keys(LIBRARIES),STATUSES:STATES.slice(),EngineInputError:EngineInputError,validateProfile:validateProfile,validateSnapshot:validateSnapshot,evaluateCondition:evaluateCondition,confirmationKey:confirmationKey,itemContextKey:itemContextKey,summarizeCosts:summarizeCosts,buildPlan:buildPlan,checkCommitment:checkCommitment,canonicalStringify:canonicalStringify,sha256:sha256};
});
