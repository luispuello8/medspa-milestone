/* Build 251: the start card (Lu, December 13: "tie it together if they dont have a service nice + button nice gui saying
   start a service", then "needs to feel on brand nice gui"). My Menu and Profits, before she has anything to show there,
   use one card built by the shell: a picture, a title, one sentence, the three steps from a service to her profit and one
   filled button. Screen only: no engine change. The browser walk lives in the handoff (Build 251). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('the shell builds the start card once and gives it to every tab', () => {
  const shell = read('../public/companion.js');
  assert.match(shell, /function startCard\(o\)/);
  assert.match(shell, /\['Service', 'Price & time', 'Profit'\]/, 'the three steps from a service to her profit');
  assert.match(shell, /esc: esc, startCard: startCard, startButton: startButton,/, 'host.startCard and host.startButton');
  // My Menu before she chooses her services: the card, and + Start a service opens Services.
  assert.match(shell, /tab === 'myMenu' && !current\.vision\.saved\) stage\.innerHTML = '<section class="cx-page mm-start-page"><h1>My Menu<\/h1>' \+ startCard\(/);
  assert.ok(shell.includes("title: 'Start with your services'") && shell.includes("startButton('Start a service', 'data-act=\"tab\" data-v=\"services\"')"));
  assert.ok(!shell.includes('Choose your opening services to start your menu.'), 'the plain page is gone');
});

test('Profits with nothing to count shows the same card: Start a service, or Set price and time for a service with no price', () => {
  const screen = read('../public/companion/money-ledger.js');
  assert.ok(screen.includes("if(pf.state==='none')return startCard(g);"));
  for (const piece of ['ui.host.startCard({', "ui.host.startButton('Start a service','data-cx=\"startService\"')", "'Start your first service'", "'Finish your first service'",
    'data-cx="fixInMenu"', 'Set price and time', 'ui.actions.startService=', "ui.host.showTab('services')", '.mm-menu-receipt .mm-lux', '[data-v-action="menu-add-service"]'])
    assert.ok(screen.includes(piece), 'Profits has ' + piece);
  assert.ok(!screen.includes('Your menu is where prices start'), 'the plain box is gone');
});

test('one stylesheet for the card, loaded fresh, and no em dash in what she reads', () => {
  assert.ok(existsSync(new URL('../public/companion/start-card.css', import.meta.url)));
  const page = read('../public/companion.html');
  for (const f of ['start-card.css', 'money-ledger.js', 'money-ledger.css', 'companion.js'])
    assert.ok(Number((page.match(new RegExp('/' + f.replace(/[.]/g, '[.]') + '[?]v=(\\d+)')) || [])[1]) >= 251, 'the page loads ' + f + ' fresh');
  for (const f of ['../public/companion/start-card.css', '../public/companion/money-ledger.js', '../public/companion.js']) assert.ok(!read(f).includes('\u2014'), f + ' has no em dash');
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 251);
  assert.ok(b && b.engine === '1.8.54', 'Build 251 is a screen build on engine 1.8.54');
});
