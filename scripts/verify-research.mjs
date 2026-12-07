// Opens research sources in a real browser and looks for the words they are recorded as showing.
// This is the check behind the publication rule in docs/contracts/knowledge-library.md.
//
// Check a file (a draft in design/research/ or the library):
//   PW=/path/to/node_modules node scripts/verify-research.mjs [file] [--out report.json] [--text folder]
//
// Run the monthly audit of the library and the vendor ledger:
//   PW=/path/to/node_modules node scripts/verify-research.mjs --audit knowledge/research/audits/2026-12.json
//
//   file    defaults to knowledge/research/library.json.
//   PW      a folder that holds playwright-core (it is not a dependency of this repository).
//   --text  also saves what each page showed, as plain text, for a person to read. Keep it out of the repository.
//   --previous prior-audit.json compares catalog links against the last successful discovery snapshot.
//
// A source is { id, url, shows: ["words expected on the page", ...] }. A menu price is checked for
// "$<amount>" on its page. Nothing is ever written back to the research: read the report, then
// change the records by hand. Each page is opened once, however many records stand on it.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { auditIndex, auditEvents, observationKey, priceEvidence } from './audit.mjs';
import { mergeMonitorPages, monitoringReport } from './knowledge-operations.mjs';

const args = process.argv.slice(2), valueOf = flag => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : ''; };
const out = valueOf('--out'), textDir = valueOf('--text'), auditOut = valueOf('--audit'), previousFile = valueOf('--previous');
const taken = ['--out', '--text', '--audit', '--previous'].map(f => args.indexOf(f)).filter(i => i >= 0).map(i => i + 1);
const file = args.find((a, i) => !a.startsWith('--') && !taken.includes(i)) || new URL('../knowledge/research/library.json', import.meta.url);
if (!process.env.PW) { console.error('Set PW to a node_modules folder that holds playwright-core.'); process.exit(2); }
const { chromium, request } = createRequire(process.env.PW.replace(/[\\/]$/, '') + '/')('playwright-core');
if (textDir) mkdirSync(textDir, { recursive: true });
const today = new Date().toISOString().slice(0, 10);

const flat = s => String(s).replace(/[®™]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
/* A price must stand alone: "$95" is not found in "$950". Booking pages that print "$9560 min"
   for $95 and 60 minutes are read as such only when the minutes are known. */
const priceShown = priceEvidence;

async function openPages(pages) {
  // Read only the registered public URL. Render its HTML locally without executing vendor code,
  // loading subresources, sending cookies or following redirects. A moved source needs review.
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge', headless: true });
  const context = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: 'block' });
  await context.route('**/*', route => route.abort());
  const results = new Map();
  async function visit(pg) {
    const r = { id: pg.id, url: pg.url, status: null, movedTo: '', found: [], missing: [], foundKeys: [], missingKeys: [], error: '', scoped: {}, catalogs: {}, jsonLd: [] };
    if (!pg.url.startsWith('https://')) { r.error = 'HTTPS source required'; results.set(pg.url, r); return; }
    const client = await request.newContext({
      ...(process.env.PW_PROXY ? { proxy: { server: process.env.PW_PROXY } } : {})
    });
    const page = await context.newPage();
    try {
      const response = await client.get(pg.url, { timeout: 20000, maxRedirects: 0 });
      r.status = response.status();
      const headers = response.headers();
      if (r.status >= 300 && r.status < 400 && headers.location) {
        r.movedTo = new URL(headers.location, pg.url).href;
        return;
      }
      if (pg.asset) {
        if (!/^image\//.test(headers['content-type'] || '')) r.error = 'No image at the registered URL.';
        return;
      }
      if (r.status !== 200) return;
      if (!/text\/html|application\/xhtml/.test(headers['content-type'] || '')) {
        r.error = 'Non-HTML source requires manual review.';
        return;
      }
      const html = await response.body();
      await page.route(pg.url, route => route.fulfill({
        status: 200, body: html, contentType: 'text/html',
        headers: { 'content-security-policy': "default-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'" }
      }), {times: 1});
      await page.goto(pg.url, {waitUntil: 'domcontentloaded'});
      const strip = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/[/?#]+$/, '');
      if (strip(page.url().split('?')[0]) !== strip(pg.url.split('?')[0])) r.movedTo = page.url();
      const raw = await page.evaluate(() => (document.body ? document.body.innerText : ''));
      if (textDir) writeFileSync(textDir + '/' + String(pg.id).replace(/[^a-z0-9-]/gi, '_') + '.txt', raw);
      const text = flat(raw);
      if ((pg.structured || []).length) {
        r.jsonLd = await page.evaluate(() => Array.from(document.querySelectorAll('script[type="application/ld+json"]')).slice(0,40).map(n => (n.textContent||'').slice(0,250000)));
      }
      // Only configured selectors and same-origin catalog links. Browser results are proposals.
      for (const w of pg.watches || []) {
        try {
          r.scoped[w.id] = await page.evaluate(({ selector }) => {
            const nodes = document.querySelectorAll(selector);
            // `collapsed` is everything in the scope, shown or not: an answer inside a closed FAQ row is on the page but not in innerText.
            return { count: nodes.length, text: nodes.length === 1 ? (nodes[0].innerText || '').slice(0, 120000) : '', collapsed: nodes.length === 1 ? (nodes[0].textContent || '').slice(0, 400000) : '' };
          }, { selector: w.selector });
        } catch (e) { r.scoped[w.id] = { count: 0, error: 'Selector did not resolve' }; }
      }
      for (const d of pg.discoveries || []) {
        try {
          r.catalogs[d.id] = await page.evaluate(({ selector, pathPrefixes, maxLinks }) => {
            const scope = document.querySelectorAll(selector);
            if (scope.length !== 1) return { links: [], truncated: true };
            const found = new Map();
            for (const a of scope[0].querySelectorAll('a[href]')) {
              try {
                const u = new URL(a.href, location.href);
                if (u.origin !== location.origin || !pathPrefixes.some(p => u.pathname.startsWith(p))) continue;
                u.hash = ''; u.search = '';
                const key = u.href.replace(/\/$/, ''), label = (a.innerText || a.getAttribute('aria-label') || '').trim().replace(/\s+/g,' ').slice(0,160);
                if (label && !found.has(key)) found.set(key, { url: key, label });
              } catch (_) {}
            }
            const links = Array.from(found.values()).sort((a,b)=>a.url.localeCompare(b.url));
            return { links: links.slice(0, maxLinks), truncated: links.length > maxLinks };
          }, { selector: d.selector, pathPrefixes: d.pathPrefixes, maxLinks: d.maxLinks || 300 });
        } catch (e) { r.catalogs[d.id] = { links: [], truncated: true }; }
      }
      for (const w of pg.wants) {
        const yes = w.price !== undefined ? priceShown(text, w) : text.includes(flat(w.text));
        (yes ? r.found : r.missing).push(w.text);
        (yes ? r.foundKeys : r.missingKeys).push(observationKey(w));
      }
    } catch (e) { r.error = String(e.message).split('\n')[0]; }
    finally { await page.close(); await client.dispose(); results.set(pg.url, r); }
  }
  const queue = pages.slice();
  await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await visit(queue.shift()); }));
  await browser.close();
  return results;
}

if (auditOut) {
  const library = JSON.parse(readFileSync(new URL('../knowledge/research/library.json', import.meta.url), 'utf8'));
  const ledger = JSON.parse(readFileSync(new URL('../knowledge/research/vendor-ledger.json', import.meta.url), 'utf8'));
  const index = auditIndex(library, ledger), startedAt = new Date().toISOString();
  const config = JSON.parse(readFileSync(new URL('../knowledge/research/monitoring.json', import.meta.url), 'utf8'));
  const previous = previousFile ? JSON.parse(readFileSync(previousFile, 'utf8')) : {};
  const run = { runId: 'audit-' + startedAt, today };
  const combined = mergeMonitorPages(index, config);
  console.log('Opening ' + index.length + ' pages for ' + index.reduce((n, r) => n + r.records.length, 0) + ' records.');
  const pages = await openPages(combined.map((r, i) => ({ id: 'page-' + (i + 1), url: r.url, wants: r.wants, asset: r.asset === true, watches: r.watches, discoveries: r.discoveries, structured: r.structured })));
  const result = auditEvents(index, pages, run);
  const monitoring = monitoringReport(config, pages, previous.monitoring || {}, run);
  mkdirSync(dirname(auditOut), { recursive: true });
  writeFileSync(auditOut, JSON.stringify({ runId: run.runId, startedAt, finishedAt: new Date().toISOString(), baselineRelease: library.id, ledgerCheckedOn: ledger.checkedOn, pages: combined.length, canonicalPages: index.length, summary: result.summary, toReview: result.toReview, monitoring,
    note: 'Proposals only. "unchanged" means the recorded words are still on the page, not that a person has confirmed the claim. Nothing in the library, the ledger or any saved plan was changed by this run.', events: result.events }, null, 2) + '\n');
  console.log(JSON.stringify(result.summary) + '  ' + result.toReview + ' published records to review. Written to ' + auditOut);
  for (const e of result.events.filter(x => x.recordStatus === 'published' && ['changed', 'moved', 'blocked'].includes(x.status))) console.log(e.status.toUpperCase().padEnd(8) + e.recordId + '  ' + e.sourceUrl + (e.candidateObservation ? '  ' + JSON.stringify(e.candidateObservation) : '') + (e.status === 'blocked' ? '  ' + e.note : ''));
} else {
  const research = JSON.parse(readFileSync(file, 'utf8')), pages = [];
  for (const s of research.sources || []) pages.push({ id: s.id, url: s.url, wants: (s.shows || s.expect || []).map(text => ({ text: String(text), sourceId: s.id })) });
  // A draft may name a menu price's page by the id of one of its sources.
  const urlOf = new Map((research.sources || []).map(x => [x.id, x.url]));
  for (const m of research.menuPrices || research.marketObservations || []) pages.push({ id: m.id, url: urlOf.get(m.source) || m.source, wants: [{ text: '$' + m.amount, price: m.amount, minutes: m.minutes || m.durationMinutes || 0, label: m.label || '', basis: 'menu', recordId: m.id }] });
  // The same address may be listed more than once: open it once and answer for each listing.
  const byUrl = new Map(); pages.forEach(p => { if (!byUrl.has(p.url)) byUrl.set(p.url, { id: p.id, url: p.url, wants: [] }); p.wants.forEach(w => { if (!byUrl.get(p.url).wants.some(x => observationKey(x) === observationKey(w))) byUrl.get(p.url).wants.push(w); }); });
  const opened = await openPages([...byUrl.values()]);
  const results = pages.map(p => { const r = opened.get(p.url), mine = p.wants.map(w => w.text); return { id: p.id, url: p.url, status: r.status, movedTo: r.movedTo, error: r.error || (!mine.length ? 'nothing to look for: add what the page should show' : !r.movedTo && r.status !== 200 ? 'page not read (HTTP ' + r.status + '): nothing on it was checked' : ''), found: p.wants.filter(w => r.foundKeys.includes(observationKey(w))).map(w => w.text), missing: p.wants.filter(w => r.missingKeys.includes(observationKey(w))).map(w => w.text) }; });
  const bad = results.filter(r => r.error || r.missing.length || r.movedTo);
  for (const r of results) console.log((r.error || r.missing.length ? 'CHECK ' : r.movedTo ? 'MOVED ' : 'ok    ') + r.id + (r.error ? '  ' + r.error : '') + (r.missing.length ? '  not found: ' + r.missing.join(' | ') : '') + (r.movedTo ? '  now at ' + r.movedTo : ''));
  console.log(results.length + ' listings on ' + byUrl.size + ' pages, ' + (results.length - bad.length) + ' as recorded, ' + bad.length + ' to look at. Checked ' + today + '.');
  if (out) writeFileSync(out, JSON.stringify({ file: String(file), checkedOn: today, results }, null, 2) + '\n');
}
