/* Builds knowledge/assets/assets.json: for every record in the vendor ledger, the product
   photo and site mark that the company's own page publishes (og:image and its icon).
   Images are linked from the company's site, never copied into this repository.
   Run: node scripts/harvest-assets.mjs   (network; a page that blocks us is recorded as missing) */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const ledger = JSON.parse(readFileSync(new URL('../knowledge/research/vendor-ledger.json', import.meta.url), 'utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const today = new Date().toISOString().slice(0, 10);

async function get(url, ms = 15000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,image/*,*/*' }, redirect: 'follow', signal: ctl.signal }); }
  finally { clearTimeout(t); }
}
function meta(html, names) {
  for (const n of names) {
    const a = html.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + n + '["\'][^>]*content=["\']([^"\']+)["\']', 'i')) || html.match(new RegExp('<meta[^>]+content=["\']([^"\']+)["\'][^>]*(?:property|name)=["\']' + n + '["\']', 'i'));
    if (a) return a[1].replace(/&amp;/g, '&');
  }
  return '';
}
function icon(html) {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]);
  const pick = rel => { const l = links.find(x => new RegExp('rel=["\'][^"\']*' + rel, 'i').test(x)); const h = l && l.match(/href=["\']([^"\']+)["\']/i); return h ? h[1].replace(/&amp;/g, '&') : ''; };
  return pick('apple-touch-icon') || pick('icon');
}
const abs = (u, base) => { try { const x = new URL(u, base); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
async function isImage(url) {
  if (!url) return false;
  try { const r = await get(url, 12000); const type = r.headers.get('content-type') || ''; return r.ok && /^image\//.test(type); } catch { return false; }
}

const out = { retrievedAt: today, note: 'Images are linked from each company\'s own site and shown beside a link to that page. Product photos and marks belong to their owners. Written permission or a partner program is required before customer release.', records: {}, vendors: {} };
const pages = new Map();
async function page(url) {
  if (pages.has(url)) return pages.get(url);
  let html = '';
  try { const r = await get(url); if (r.ok) html = await r.text(); } catch { /* blocked or slow: recorded as missing */ }
  pages.set(url, html); return html;
}
const queue = ledger.records.slice();
async function worker() {
  for (;;) {
    const r = queue.shift(); if (!r) return;
    const html = await page(r.source);
    const photo = abs(meta(html, ['og:image:secure_url', 'og:image', 'twitter:image']), r.source);
    const mark = abs(icon(html) || '/favicon.ico', r.source);
    const rec = { page: r.source };
    if (await isImage(photo)) rec.photo = photo;
    out.records[r.id] = rec;
    if (!out.vendors[r.vendor] && await isImage(mark)) out.vendors[r.vendor] = { mark, from: new URL(r.source).origin };
    console.log(r.id, rec.photo ? 'photo' : 'no photo', '|', r.vendor);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
mkdirSync(new URL('../knowledge/assets/', import.meta.url), { recursive: true });
const sorted = { ...out, records: Object.fromEntries(Object.entries(out.records).sort()), vendors: Object.fromEntries(Object.entries(out.vendors).sort()) };
writeFileSync(new URL('../knowledge/assets/assets.json', import.meta.url), JSON.stringify(sorted, null, 1) + '\n');
console.log('photos', Object.values(out.records).filter(x => x.photo).length, 'of', ledger.records.length, '| vendor marks', Object.keys(out.vendors).length);
