/* Build 252: one start card, in the same place, on every tab (Lu, December 13: "it should be consistent where its on the
   menu with nice cover picture consistent across the app not at the top", "my suite ... should have that same feel like
   create your service", "buttons not consistent on the layout its all over the place"). Screen only: no engine change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('My Menu: the start card sits on her menu, where her first treatment goes, and the banner above it is gone', () => {
  const menu = read('../public/companion/treatment-menu.js');
  assert.equal((menu.match(/host\.startCard\(\{id:'tm-start-title'/g) || []).length, 2, 'no services yet, and services but no treatment');
  assert.ok(menu.includes("<div class=\"tm-sheet\">'+plate(host.canWrite())+filters+cats+(startHere || quickAdd)+"), 'the card takes the Add a service row place on the menu');
  assert.ok(menu.includes('data-v-action="menu-add-service" data-v-id="'), 'its button opens the same Add a service sheet');
  assert.ok(menu.includes("|| host.startCard)return view;"), 'no "Your vision is saved. Now price it." banner above the menu');
  assert.ok(menu.includes('else if(!counts && !startHere)hint='), 'no second note under the menu while the card is there');
  assert.ok(read('../public/companion/ember-tour.js').includes("text:'Tap Start a service.'"), 'the tour names the button she sees');
});

test('My Suite: the menu chapter holds the same card until her first service has a price and a time', () => {
  const suite = read('../public/companion/suite-binder.js'), money = read('../public/companion/money-ledger.js');
  assert.ok(suite.includes("const start=p.id==='menu'?menuStart(g):'';"));
  assert.ok(suite.includes("then:'Then it fills this page of your binder.'"));
  assert.ok(money.includes("ui.serviceStartCard=(g,o)=>ui.G.profits(g,{}).state==='none'?serviceCard(g,o):'';"), 'one rule for when the card shows');
});

test('the card lays itself out by its own width and keeps the brand fonts wherever it sits', () => {
  const css = read('../public/companion/start-card.css');
  assert.match(css, /container-type:inline-size/);
  assert.match(css, /@container \(min-width:560px\)\{\.mm-start-in\{display:grid/);
  assert.match(css, /font-family:'Plus Jakarta Sans'/);
  assert.match(css, /\.mm-start h2\{margin:6px 0 8px;font:600 30px\/1\.08 'Cormorant Garamond'/);
  assert.ok(read('../public/companion.js').includes('<div class="mm-start-in">'));
});

test('Money rows: one layout at every width, the button under the amount on the same edge, every button the same size', () => {
  const css = read('../public/companion/money-ledger.css'), at = css.indexOf('/* Build 252 (Lu, December 13: "buttons not consistent');
  assert.ok(at > 0);
  const block = css.slice(at);
  assert.match(block, /\.ml-card \.ml-row\{grid-template-columns:48px minmax\(0,1fr\) auto;align-items:start\}/);
  assert.match(block, /\.ml-card \.ml-row>b\{grid-row:1;grid-column:3;/);
  assert.match(block, /\.ml-card \.ml-meta\{grid-row:2;grid-column:2 \/ 4\}/);
  assert.match(block, /\.ml-acts \.cx-button\{display:inline-flex;align-items:center;justify-content:center;min-width:104px;min-height:38px/);
  assert.match(block, /@media\(min-width:700px\)\{\.ml-money:not\(\.pc-wallet\) \.ml-card \.ml-row\{grid-template-columns:56px minmax\(0,1fr\) auto;/, 'no four-column row on a computer');
});

test('Build 252 loads fresh and ships on engine 1.8.54', () => {
  const page = read('../public/companion.html');
  for (const f of ['start-card.css', 'money-ledger.js', 'money-ledger.css', 'treatment-menu.js', 'suite-binder.js', 'ember-tour.js', 'companion.js'])
    assert.ok(Number((page.match(new RegExp('/' + f.replace(/[.]/g, '[.]') + '[?]v=(\\d+)')) || [])[1]) >= 252, f + ' loads fresh');
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 252);
  assert.ok(b && b.engine === '1.8.54');
  for (const f of ['../public/companion/treatment-menu.js', '../public/companion/suite-binder.js', '../public/companion/start-card.css']) assert.ok(!read(f).includes('\u2014'), f + ' has no em dash');
});

test('Build 253: the next step of her opening plan (Today) is the same start card, and the tour names its button', () => {
  const plan = read('../public/companion/connected-milestone.js');
  assert.ok(plan.includes("return '<div class=\"le-next le-start\">'+ui.host.startCard({id:'le-next-'+next.id,art,eyebrow:'Your opening plan',title:cta,text:why,step:{services:1,menu:2,money:3}[next.id],button:go})+'</div>';"));
  assert.ok(plan.includes("ui.host.startButton('Start a service','data-cx=\"homeChapter\" data-id=\"services\"')"), 'the same + Start a service, same action as before');
  const tour = read('../public/companion/ember-tour.js');
  assert.ok(!tour.includes('Tap Start your Vision.') && !tour.includes('Tap Choose my services.'), 'the tour names the button she sees');
  assert.match(read('../public/companion/start-card.css'), /\.le-next\.le-start,\.cx-page \.le-next\.le-start\{padding:0;border:0;/);
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 253);
  assert.ok(b && b.engine === '1.8.54');
});
