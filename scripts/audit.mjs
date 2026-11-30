// The monthly research audit, without the browser: what to look for, and what a run found.
//
// auditIndex(library, ledger)                 one row per page, with the words and prices recorded
//                                             from it and every record that stands on it.
// auditEvents(index, pages, run)              one event per record and page: unchanged, changed,
//                                             moved, blocked, stale or not_checked.
//
// An audit proposes. It never edits the library, the ledger, or anything a customer saved.
// "unchanged" means the words we recorded are still on the page. It does not mean a person has
// confirmed the claim: a matching number alone does not establish that it belongs to the product.
// scripts/verify-research.mjs --audit opens the pages and calls these.

export const STATUSES = ['unchanged', 'changed', 'moved', 'blocked', 'stale', 'not_checked'];
export const REVIEW_DAYS = 31;

const arr = v => (Array.isArray(v) ? v : []);
const days = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
const money = n => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
export const observationKey = w => JSON.stringify([w.recordId||'',w.sourceId||'',w.text,w.price??null,w.minutes??null]);

export function auditIndex(library, ledger) {
  const rows = new Map();
  const row = url => { if (!rows.has(url)) rows.set(url, { url, readOn: '', triedOn: '', wants: [], records: [] }); return rows.get(url); };
  const stand = (r, id, what) => {
    const existing = r.records.find(x => x.id === id);
    if (!existing) r.records.push(Object.assign({ id }, what));
    else {
      existing.sources = [...new Set([...arr(existing.sources), ...arr(what.sources)])];
      existing.readOn = existing.readOn && what.readOn ? (existing.readOn < what.readOn ? existing.readOn : what.readOn) : '';
      if (what.severity === 'high') existing.severity = 'high';
    }
  };
  const want = (r, w) => { if (!r.wants.some(x => observationKey(x) === observationKey(w))) r.wants.push(w); };

  const sourceRow = new Map(), sourceDates = new Map();
  arr(library.sources).forEach(s => {
    const r = row(s.url); sourceRow.set(s.id, r); sourceDates.set(s.id, s.readOn || '');
    if (s.readOn && s.readOn > r.readOn) r.readOn = s.readOn;
    if (s.triedOn && s.triedOn > r.triedOn) r.triedOn = s.triedOn;
    arr(s.shows).forEach(text => want(r, { text, sourceId: s.id }));
  });
  const published = x => x.status === 'published';
  const cite = (record, kind, severity, ids) => arr(ids).forEach(id => { const r = sourceRow.get(id); if (r) stand(r, record.id, { kind, status: record.status, severity, sources: [id], readOn: sourceDates.get(id) || '' }); });
  arr(library.brands).forEach(b => cite(b, 'brand', 'normal', b.sources));
  arr(library.products).forEach(p => { cite(p, 'product', 'normal', p.sources); if (p.yield) cite(p, 'product', 'high', [p.yield.source]); });
  arr(library.offers).forEach(o => cite(o, 'offer', 'high', [o.source]));
  // What fits what is the costliest thing to get wrong.
  arr(library.relations).forEach((c, i) => cite({ id: c.kind + ':' + c.from + '>' + c.to, status: 'published' }, 'relation', 'high', [c.source]));
  arr(library.uses).forEach(u => cite(u, 'use', 'normal', u.source ? [u.source] : []));
  // A reference to a company's own picture is followed so a broken one is known before anyone asks to use it.
  arr(library.assets).forEach(m => { if (m.referenceUrl) { const r = row(m.referenceUrl); r.asset = true; if (m.readOn && m.readOn > r.readOn) r.readOn = m.readOn; stand(r, m.id, { kind: 'asset', status: m.status, severity: 'low', sources: [], readOn: m.readOn || '' }); } });
  arr(library.menuPrices).forEach(e => {
    const r = row(e.source); if (e.readOn && e.readOn > r.readOn) r.readOn = e.readOn;
    const w = { text: money(e.amount), price: e.amount, recordId: e.id, label: e.label || '', basis: 'menu' }; if (e.minutes) w.minutes = e.minutes;
    if (published(e)) want(r, w);
    stand(r, e.id, { kind: 'menu-price', status: e.status, severity: 'normal', sources: [], price: e.amount, readOn: e.readOn || '' });
  });
  arr(ledger && ledger.records).forEach(x => {
    if (!x.source) return; const r = row(x.source), on = (x.check && x.check.checkedOn) || ledger.checkedOn || '';
    if (on > r.readOn) r.readOn = on;
    const seen = x.check && x.check.result === 'price_and_product_on_page';
    // A regular price is the one that must hold. A promotional price is expected to change.
    const amount = typeof x.regular === 'number' ? x.regular : typeof x.upfront === 'number' && !/promot/i.test(x.basis || '') ? x.upfront : null;
    if (seen && amount !== null) want(r, { text: money(amount), price: amount, recordId: x.id });
    stand(r, x.id, { kind: 'ledger', status: 'published', severity: amount !== null ? 'high' : 'normal', sources: [], price: amount, readOn: on });
  });
  return [...rows.values()];
}

/* pages: Map or object of url -> { status, movedTo, error, found: [text], missing: [text] }.
   run: { runId, today }. A page that was not opened in this run is absent from `pages`. */
export function auditEvents(index, pages, run) {
  const get = url => (pages instanceof Map ? pages.get(url) : pages[url]) || null, events = [];
  index.forEach(row => {
    const page = get(row.url);
    row.records.forEach(rec => {
      const verified = rec.readOn || null, due = !verified || days(verified, run.today) > REVIEW_DAYS;
      const mine = row.wants.filter(w => (w.recordId ? w.recordId === rec.id : rec.sources.includes(w.sourceId)));
      const event = { eventId: run.runId + '|' + rec.id + '|' + row.url, recordId: rec.id, recordKind: rec.kind, recordStatus: rec.status, sourceUrl: row.url,
        attemptedAt: page ? run.today : null, lastVerifiedAt: verified, status: 'not_checked', field: rec.kind === 'asset' ? 'asset' : mine.some(w => w.price !== undefined) ? 'price' : 'evidence',
        previousObservation: mine.map(w => w.text), candidateObservation: null, note: '', severity: rec.severity,
        reviewDisposition: 'pending', reviewedBy: null, reviewedAt: null, publishedRelease: null };
      if (!page) { event.status = due ? 'stale' : 'not_checked'; event.note = due ? 'Not opened in this run, and last read more than ' + REVIEW_DAYS + ' days ago or never.' : 'Not opened in this run.'; }
      else if (page.error || (page.status && page.status >= 400)) { event.status = 'blocked'; event.note = page.error || 'The page answered ' + page.status + '. One failed request is not proof that anything changed.'; }
      else if (page.movedTo) { event.status = 'moved'; event.candidateObservation = { movedTo: page.movedTo }; event.note = /login|signin|sign-in|account/i.test(page.movedTo) ? 'The address now leads to a sign-in page.' : 'The address now leads somewhere else.'; }
      else if (!mine.length) { event.status = 'not_checked'; event.note = rec.status === 'published' ? 'The page loads. Nothing was recorded from it to compare.' : 'Not published, so nothing is expected of the page.'; }
      else {
        const found = w => Array.isArray(page.foundKeys) ? page.foundKeys.includes(observationKey(w)) : arr(page.found).includes(w.text);
        const missing = w => Array.isArray(page.missingKeys) ? page.missingKeys.includes(observationKey(w)) : arr(page.missing).includes(w.text);
        const gone = mine.filter(missing);
        if (gone.length) { event.status = 'changed'; event.candidateObservation = { noLongerShown: gone.map(w => w.text) }; event.note = 'Recorded words or price are no longer on the page. A person needs to read it before anything is updated.'; }
        else if (mine.every(found)) { event.status = 'unchanged'; event.note = 'The recorded words are still on the page. This is not a review of the claim.'; }
        else { event.status = 'not_checked'; event.note = 'The browser did not report every expected observation. No verification date is advanced.'; }
      }
      // A record that is not published has nothing at stake: note it, do not raise it.
      if (rec.status !== 'published' && (event.status === 'changed' || event.status === 'moved' || event.status === 'blocked')) event.severity = 'low';
      events.push(event);
    });
  });
  const summary = Object.fromEntries(STATUSES.map(s => [s, events.filter(e => e.status === s).length]));
  return { summary, toReview: events.filter(e => e.recordStatus === 'published' && ['changed', 'moved', 'blocked', 'stale'].includes(e.status)).length, events };
}

// Conservative presence evidence, not a semantic product-price confirmation.
// A published single-visit menu amount must not be matched to a "from" amount.
export function priceEvidence(raw,w){
  const flat=x=>String(x??'').replace(/[®™]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
  const t=flat(raw).replace(/(\d),(?=\d{3})/g,'$1'), amount=Number(w.price);
  if(!Number.isFinite(amount)||amount<=0)return false;
  const pattern=String(amount).replace('.','\\.');
  const cents=Number.isInteger(amount)?'(?:\\.00)?':String(amount).split('.')[1]?.length===1?'0?':'';
  const compressed=w.minutes?'(?:'+w.minutes+'\\s?min(?:ute)?s?\\b)':'(?!)';
  const re=new RegExp('\\$\\s*'+pattern+cents+'(?:(?![\\d.+])|'+compressed+')','g');
  const label=flat(w.label);
  for(const m of t.matchAll(re)){
    if(w.basis==='menu'){
      const before=t.slice(Math.max(0,m.index-1500),m.index);
      if(label&&!before.includes(label))continue;
      if(/(?:from|starting at|as low as)\s*$/.test(before))continue;
      if(/^\s*\+/.test(t.slice(m.index+m[0].length)))continue;
      if(w.minutes){
        // "One 30-minute session" is a length too, and a practice may print it a sentence after the price. The next price ends the search.
        const after=t.slice(m.index,Math.min(t.length,m.index+m[0].length+200));
        const next=after.slice(m[0].length).search(/\$/);
        const window=next<0?after:after.slice(0,m[0].length+next);
        // 90 minutes may be printed as "90 min" or as "1 hr 30 min".
        const hrs=Math.floor(w.minutes/60),rest=w.minutes%60;
        const length='(?:'+w.minutes+'[\\s-]?min(?:ute)?s?\\b'+(hrs?'|'+hrs+'\\s?h(?:r|our)s?\\b'+(rest?'\\s?'+rest+'\\s?min(?:ute)?s?\\b':'(?!\\s?\\d)'):'')+')';
        if(!new RegExp('(?:^|[^\\d])'+length).test(window)&&!new RegExp(w.minutes+'\\s?min(?:ute)?s?\\b$').test(m[0])){
          // Some menus print the duration immediately before the price.
          if(!new RegExp('(?:^|[^\\d])'+length+'[^$]{0,60}$').test(before.slice(-90)))continue;
        }
      }
    }
    return true;
  }
  return false;
}
