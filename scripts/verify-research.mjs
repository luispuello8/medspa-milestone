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
//
// A source is { id, url, shows: ["words expected on the page", ...] }. A menu price is checked for
// "$<amount>" on its page. Nothing is ever written back to the research: read the report, then
// change the records by hand. Each page is opened once, however many records stand on it.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { auditIndex, auditEvents } from './audit.mjs';

const args = process.argv.slice(2), valueOf = flag => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : ''; };
const out = valueOf('--out'), textDir = valueOf('--text'), auditOut = valueOf('--audit');
const taken = ['--out', '--text', '--audit'].map(f => args.indexOf(f)).filter(i => i >= 0).map(i => i + 1);
const file = args.find((a, i) => !a.startsWith('--') && !taken.includes(i)) || new URL('../knowledge/research/library.json', import.meta.url);
if (!process.env.PW) { console.error('Set PW to a node_modules folder that holds playwright-core.'); process.exit(2); }
const { chromium } = createRequire(process.env.PW.replace(/[\\/]$/, '') + '/')('playwright-core');
if (textDir) mkdirSync(textDir, { recursive: true });
const today = new Date().toISOString().slice(0, 10);

const flat = s => String(s).replace(/[®™]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
/* A price must stand alone: "$95" is not found in "$950". Booking pages that print "$9560 min"
   for $95 and 60 minutes are read as such only when the minutes are known. */
const priceShown = (text, w) => new RegExp('\\$\\s?' + String(w.price).replace('.', '\\.') + '(?:\\.00)?(?:(?![\\d.])' + (w.minutes ? '|' + w.minutes + '\\s?min' : '') + ')').test(text.replace(/(\d),(?=\d{3})/g, '$1'));

async function openPages(pages) {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge', headless: true, args: ['--disable-blink-features=AutomationControlled'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
  const results = new Map();
  async function visit(pg) {
    const r = { id: pg.id, url: pg.url, status: null, movedTo: '', found: [], missing: [], error: '' };
    if (pg.asset) {
      // A picture is only asked for, never opened as a page.
      try { const res = await context.request.get(pg.url, { timeout: 30000 }); r.status = res.status(); if (!/^image\//.test(res.headers()['content-type'] || '')) r.error = 'Not an image any more.'; } catch (e) { r.error = String(e.message).split('\n')[0]; }
      results.set(pg.url, r); return;
    }
    const page = await context.newPage();
    try {
      const response = await page.goto(pg.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      r.status = response ? response.status() : null;
      await page.waitForTimeout(3500);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)).catch(() => {});
      await page.waitForTimeout(1500);
      const strip = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/[/?#]+$/, '');
      if (strip(page.url().split('?')[0]) !== strip(pg.url.split('?')[0])) r.movedTo = page.url();
      const raw = await page.evaluate(() => (document.body ? document.body.innerText : ''));
      if (textDir) writeFileSync(textDir + '/' + String(pg.id).replace(/[^a-z0-9-]/gi, '_') + '.txt', raw);
      const text = flat(raw);
      for (const w of pg.wants) (w.price !== undefined ? priceShown(text, w) : text.includes(flat(w.text))) ? r.found.push(w.text) : r.missing.push(w.text);
    } catch (e) { r.error = String(e.message).split('\n')[0]; }
    await page.close(); results.set(pg.url, r);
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
  console.log('Opening ' + index.length + ' pages for ' + index.reduce((n, r) => n + r.records.length, 0) + ' records.');
  const pages = await openPages(index.map((r, i) => ({ id: 'page-' + (i + 1), url: r.url, wants: r.wants, asset: r.asset === true })));
  const result = auditEvents(index, pages, { runId: 'audit-' + today, today });
  mkdirSync(dirname(auditOut), { recursive: true });
  writeFileSync(auditOut, JSON.stringify({ runId: 'audit-' + today, startedAt, finishedAt: new Date().toISOString(), baselineRelease: library.id, ledgerCheckedOn: ledger.checkedOn, pages: index.length, summary: result.summary, toReview: result.toReview,
    note: 'Proposals only. "unchanged" means the recorded words are still on the page, not that a person has confirmed the claim. Nothing in the library, the ledger or any saved plan was changed by this run.', events: result.events }, null, 2) + '\n');
  console.log(JSON.stringify(result.summary) + '  ' + result.toReview + ' published records to review. Written to ' + auditOut);
  for (const e of result.events.filter(x => x.recordStatus === 'published' && ['changed', 'moved', 'blocked'].includes(x.status))) console.log(e.status.toUpperCase().padEnd(8) + e.recordId + '  ' + e.sourceUrl + (e.candidateObservation ? '  ' + JSON.stringify(e.candidateObservation) : '') + (e.status === 'blocked' ? '  ' + e.note : ''));
} else {
  const research = JSON.parse(readFileSync(file, 'utf8')), pages = [];
  for (const s of research.sources || []) pages.push({ id: s.id, url: s.url, wants: (s.shows || s.expect || []).map(text => ({ text: String(text) })) });
  // A draft may name a menu price's page by the id of one of its sources.
  const urlOf = new Map((research.sources || []).map(x => [x.id, x.url]));
  for (const m of research.menuPrices || research.marketObservations || []) pages.push({ id: m.id, url: urlOf.get(m.source) || m.source, wants: [{ text: '$' + m.amount, price: m.amount, minutes: m.minutes || m.durationMinutes || 0 }] });
  // The same address may be listed more than once: open it once and answer for each listing.
  const byUrl = new Map(); pages.forEach(p => { if (!byUrl.has(p.url)) byUrl.set(p.url, { id: p.id, url: p.url, wants: [] }); p.wants.forEach(w => { if (!byUrl.get(p.url).wants.some(x => x.text === w.text && x.minutes === w.minutes)) byUrl.get(p.url).wants.push(w); }); });
  const opened = await openPages([...byUrl.values()]);
  const results = pages.map(p => { const r = opened.get(p.url), mine = p.wants.map(w => w.text); return { id: p.id, url: p.url, status: r.status, movedTo: r.movedTo, error: r.error || (!mine.length ? 'nothing to look for: add what the page should show' : ''), found: mine.filter(t => r.found.includes(t)), missing: mine.filter(t => r.missing.includes(t)) }; });
  const bad = results.filter(r => r.error || r.missing.length || r.movedTo);
  for (const r of results) console.log((r.error || r.missing.length ? 'CHECK ' : r.movedTo ? 'MOVED ' : 'ok    ') + r.id + (r.error ? '  ' + r.error : '') + (r.missing.length ? '  not found: ' + r.missing.join(' | ') : '') + (r.movedTo ? '  now at ' + r.movedTo : ''));
  console.log(results.length + ' listings on ' + byUrl.size + ' pages, ' + (results.length - bad.length) + ' as recorded, ' + bad.length + ' to look at. Checked ' + today + '.');
  if (out) writeFileSync(out, JSON.stringify({ file: String(file), checkedOn: today, results }, null, 2) + '\n');
}
