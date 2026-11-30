/* Adds checked room items (lighting, stool, trolley, closed storage, linens) to the vendor ledger.
   For each product it reads the store's own product data and the product page, and records the item
   only when the listed price and the product name are both on that page.
   Run: node scripts/research-room-items.mjs   (network; safe to run again, existing sources are skipped) */
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../knowledge/research/vendor-ledger.json', import.meta.url);
const ledger = JSON.parse(readFileSync(file, 'utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const BASE = 'https://www.spaandequipment.com/products/';
const today = new Date().toISOString().slice(0, 10);

/* What we say about each item comes from its listed name only. Nothing else is claimed. */
const ITEMS = [
  ['Task lighting', 'round-5x-diopter-magnifying-lamp', 'Round 5x magnifying lamp', '5x diopter magnification'],
  ['Task lighting', 'moda-led-touch-control-brightening-adjustment-system-magnifying-lamp', 'Moda LED magnifying lamp', 'LED; touch brightness control'],
  ['Task lighting', 'sage-5x-diopter-led-magnifying-lamp', 'Sage 5x LED magnifying lamp', 'LED; 5x diopter magnification'],
  ['Practitioner stools', 'econo-hydraulic-stool', 'Econo hydraulic stool', 'Hydraulic height adjustment'],
  ['Practitioner stools', 'lago-pro-stool', 'Lago Pro stool', 'Practitioner stool'],
  ['Practitioner stools', 'esthetician-saddle-stool', 'Esthetician saddle stool', 'Saddle seat'],
  ['Storage trolleys', 'salon-tray-cart-trolley-steel-removable', 'Steel tray cart', 'Steel; removable trays'],
  ['Storage trolleys', 'stainless-steel-salon-tray-on-wheels', 'Stainless steel tray on wheels', 'Stainless steel; on wheels'],
  ['Storage trolleys', 'moda-wooden-spa-trolley-cart-additional-colors-available', 'Moda wooden spa trolley', 'Wood; more than one colour'],
  ['Closed storage', 'pro-single-drawer-cart', 'Pro single drawer cart', 'One closed drawer; on wheels'],
  ['Closed storage', 'pro-double-drawer-cart', 'Pro double drawer cart', 'Two closed drawers; on wheels'],
  ['Linens and covers', 'skinact-microfiber-towels-10-count', 'Microfiber towels, 10 count', '10 towels per pack'],
  ['Linens and covers', 'skinact-portable-massage-bed-cover-3-sets', 'Bed cover, 3 sets', '3 cover sets'],
  ['Linens and covers', 'skinact-portable-massage-bed-cover-5-sets', 'Bed cover, 5 sets', '5 cover sets']
];
const VERIFY = { 'Task lighting': 'Confirm the mount (floor stand or clamp), bulb type and delivered price', 'Practitioner stools': 'Confirm height range, weight rating and delivered price', 'Storage trolleys': 'Confirm dimensions, wheel locks and delivered price', 'Closed storage': 'Confirm dimensions, that surfaces wipe clean, and delivered price', 'Linens and covers': 'Confirm size against your bed and how many sets a full day needs' };

async function get(url) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
  try { return await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: ctl.signal }); } finally { clearTimeout(t); }
}
let next = Math.max(...ledger.records.map(r => Number(r.id.slice(4)))) + 1, added = 0;
for (const [category, handle, name, capability] of ITEMS) {
  const source = BASE + handle;
  if (ledger.records.some(r => r.source === source)) { console.log('have', name); continue; }
  try {
    const data = await (await get(source + '.js')).json();
    const price = data.price / 100, compare = data.compare_at_price ? data.compare_at_price / 100 : null;
    const html = await (await get(source)).text();
    const shown = html.includes('$' + price.toFixed(2)) || html.includes('$' + price.toLocaleString('en-US', { minimumFractionDigits: 2 })) || html.includes('"price":' + data.price) || html.includes('"price":"' + price.toFixed(2) + '"');
    const named = html.toLowerCase().includes(String(data.title).toLowerCase().slice(0, 18));
    if (!data.available && data.available !== undefined) { console.log('skip (not available)', name); continue; }
    if (!shown || !named || !(price > 0)) { console.log('skip (price or name not on page)', name, price); continue; }
    ledger.records.push({
      id: 'MMV-' + String(next++).padStart(3, '0'), category, vendor: 'SkinAct / Spa & Equipment', product: name,
      fit: 'Solo treatment room', capability, upfront: compare && compare > price ? price : price, monthly: null, regular: compare && compare > price ? compare : null,
      basis: compare && compare > price ? 'Promotional cash price' : 'Listed cash price', otherCosts: 'Shipping and tax', verifyFirst: VERIFY[category],
      recorded: 'Listed as "' + data.title + '". Official price observed; checked ' + today + '.', source,
      check: { result: 'price_and_product_on_page', checkedOn: today, detail: 'upfront:yes' }
    });
    added++; console.log('added', name, price);
  } catch (e) { console.log('skip (could not read page)', name, String(e.message).slice(0, 60)); }
}
if (added) {
  ledger.additions = (ledger.additions || []).concat([{ on: today, what: added + ' room items from the supplier\'s own product pages (scripts/research-room-items.mjs)' }]);
  writeFileSync(file, JSON.stringify(ledger, null, 2) + '\n');
}
console.log('added', added, '| ledger now', ledger.records.length);
