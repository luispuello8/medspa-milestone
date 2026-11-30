// Opens every source in a research file in a real browser and looks for the words it is said to show.
// This is the check behind the publication rule in docs/contracts/knowledge-library.md.
//
// Usage:  PW=/path/to/node_modules node scripts/verify-research.mjs [file] [--out report.json]
//   file  defaults to knowledge/research/library.json. A draft in design/research/ works the same way.
//   PW    a folder that holds playwright-core (it is not a dependency of this repository).
//
// A source is { id, url, shows: ["words expected on the page", ...] }. A menu price is checked for
// "$<amount>" on its page. Nothing is written back: read the report, then set readOn by hand.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const args = process.argv.slice(2), outAt = args.indexOf('--out');
const out = outAt >= 0 ? args[outAt + 1] : '';
const file = args.find((a, i) => !a.startsWith('--') && i !== outAt + 1) || new URL('../knowledge/research/library.json', import.meta.url);
if (!process.env.PW) { console.error('Set PW to a node_modules folder that holds playwright-core.'); process.exit(2); }
const { chromium } = createRequire(process.env.PW.replace(/[\\/]$/, '') + '/')('playwright-core');
const research = JSON.parse(readFileSync(file, 'utf8'));

const flat = s => String(s).replace(/[®™]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const pages = [];
for (const s of research.sources || []) pages.push({ id: s.id, url: s.url, want: (s.shows || s.expect || []).map(String) });
for (const m of research.menuPrices || research.marketObservations || []) pages.push({ id: m.id, url: m.source, want: ['$' + m.amount], price: m.amount });

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge', headless: true, args: ['--disable-blink-features=AutomationControlled'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
const results = [];
async function visit(pg) {
  const page = await context.newPage(), r = { id: pg.id, url: pg.url, status: null, movedTo: '', found: [], missing: [], error: '' };
  try {
    const response = await page.goto(pg.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    r.status = response ? response.status() : null;
    await page.waitForTimeout(3500);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)).catch(() => {});
    await page.waitForTimeout(1500);
    if (page.url().replace(/\/$/, '') !== pg.url.replace(/\/$/, '')) r.movedTo = page.url();
    const text = flat(await page.evaluate(() => (document.body ? document.body.innerText : '')));
    for (const w of pg.want) {
      // A price must not be the start of a longer number: "$95" is not found in "$950".
      const hit = pg.price !== undefined ? new RegExp('\\$\\s?' + String(pg.price).replace('.', '\\.') + '(?![\\d,]*\\d{3}|\\.\\d\\d[1-9])').test(text.replace(/,/g, '')) : text.includes(flat(w));
      (hit ? r.found : r.missing).push(w);
    }
    if (!pg.want.length) r.error = 'nothing to look for: add what the page should show';
  } catch (e) { r.error = String(e.message).split('\n')[0]; }
  await page.close(); results.push(r);
}
const queue = pages.slice();
await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await visit(queue.shift()); }));
await browser.close();
results.sort((a, b) => pages.findIndex(p => p.id === a.id) - pages.findIndex(p => p.id === b.id));
const bad = results.filter(r => r.error || r.missing.length || r.movedTo);
for (const r of results) console.log((r.error || r.missing.length ? 'CHECK ' : r.movedTo ? 'MOVED ' : 'ok    ') + r.id + (r.error ? '  ' + r.error : '') + (r.missing.length ? '  not found: ' + r.missing.join(' | ') : '') + (r.movedTo ? '  now at ' + r.movedTo : ''));
console.log(results.length + ' pages, ' + (results.length - bad.length) + ' as recorded, ' + bad.length + ' to look at. Checked ' + new Date().toISOString().slice(0, 10) + '.');
if (out) writeFileSync(out, JSON.stringify({ file: String(file), checkedOn: new Date().toISOString().slice(0, 10), results }, null, 2) + '\n');
