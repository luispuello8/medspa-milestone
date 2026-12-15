/* Walk helpers for Build 165: My Milestone retired into My Road (Today's second view), and the fifth tab is My Suite
   (the Opening Binder since Build 241). Walks reach a milestone's steps through the candle dial instead of the old tab. */

// My Road: the Today tab, then its My Road view.
async function road(page) {
  await page.locator('nav [data-v=today]').click();
  const view = page.locator('[data-cx=todayPeriod][data-id=journey]');
  if (await view.getAttribute('aria-pressed') !== 'true') await view.click();
  await page.locator('.hs-dial').waitFor();
}

/* A candle on the card (Build 181): one of the two tiles while it is the candle she is on or the next one, a chip under
   Completed once it is lit. Completed is opened when the candle is there. The locator is empty for a candle further on. */
async function candle(page, id) {
  const chip = page.locator('.hs-dial .hs-done-chip[data-id="' + id + '"]');
  if (await chip.count() && !await page.locator('.hs-dial .hs-done[open]').count()) {
    await page.locator('.hs-dial .hs-done > summary').click();
    await chip.waitFor();
  }
  return page.locator('.hs-dial :is(.hs-pillar, .hs-done-chip)[data-id="' + id + '"]');
}

/* Show one candle's steps under the card: a tap on its tile or chip, or, for a candle further on (not on the card), the
   way other screens send her there (ui.openRoad). */
async function show(page, id) {
  const tile = await candle(page, id);
  if (await tile.count()) { if (await tile.getAttribute('aria-pressed') !== 'true') await tile.click(); }
  else await page.evaluate(id => MMConnected.openRoad(id), id);
  await page.locator('.mr-chapter[data-chapter="' + id + '"]').waitFor();
}

// One candle on My Road (business, space, vendors, digital, or services, menu, money). Returns its steps section.
async function chapter(page, id) {
  await road(page);
  await show(page, id);
  const section = page.locator('.mr-chapter[data-chapter="' + id + '"]');
  await section.waitFor();
  return section;
}

// The button that opens a step's task sheet, in its candle, with Optional or Done unfolded if the step sits there.
async function step(page, id, tile) {
  const section = await chapter(page, tile);
  await section.evaluate((el, stepId) => {
    for (const fold of el.querySelectorAll('details.mr-fold'))
      if (fold.querySelector('[data-v="' + CSS.escape(stepId) + '"]')) fold.open = true;
  }, id);
  return section.locator('[data-act=week-item][data-v="' + id + '"]');
}

/* My Suite is the Opening Binder (Build 241): a chapter (safety, records and the rest) is a fold on the page. Inventory
   and Vendors are Today's sheets (Build 238), opened the way an older link opens them (my-suite.js, suiteOpen). */
async function suite(page, pane) {
  if (pane === 'inventory' || pane === 'suppliers') {
    await page.evaluate(id => MMConnected.actions.suiteOpen(id), pane);
    await page.locator('dialog[open], [role=dialog]').last().waitFor();
    return;
  }
  await page.locator('nav [data-v=suite]').click();
  await page.locator('#stage [data-binder]').waitFor();
  if (!pane) return;
  const part = page.locator('#stage details.bn-part[data-binder-part=' + pane + ']');
  await part.waitFor();
  if (!await part.evaluate(el => el.open)) await part.locator('> summary').click();
}

module.exports = {road, candle, show, chapter, step, suite};
