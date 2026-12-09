/* Walk helpers for Build 165: My Milestone retired into My Road (Today's second view), and the fifth tab is My Suite
   (Safety, Inventory, Suppliers). Walks reach a milestone's steps through the candle dial instead of the old tab. */

// My Road: the Today tab, then its My Road view.
async function road(page) {
  await page.locator('nav [data-v=today]').click();
  const view = page.locator('[data-cx=todayPeriod][data-id=journey]');
  if (await view.getAttribute('aria-pressed') !== 'true') await view.click();
  await page.locator('.hs-dial').waitFor();
}

// One candle on My Road (business, space, vendors, digital, or services, menu, money). Returns its steps section.
async function chapter(page, id) {
  await road(page);
  if (!await page.locator('.hs-pillar[data-id="' + id + '"]').count())
    await page.locator('.hs-window [data-cx=homeWindow]:not([aria-pressed=true])').click();
  const candle = page.locator('.hs-pillar[data-id="' + id + '"]');
  if (await candle.getAttribute('aria-pressed') !== 'true') await candle.click();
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

// My Suite, on one of its parts (safety, inventory, suppliers) or where it was left.
async function suite(page, pane) {
  await page.locator('nav [data-v=suite]').click();
  if (pane) {
    const pill = page.locator('[data-cx=suitePane][data-id=' + pane + ']');
    if (await pill.getAttribute('aria-pressed') !== 'true') await pill.click();
  }
  await page.locator('#stage [data-suite-pane' + (pane ? '="' + pane + '"' : '') + ']').waitFor();
}

module.exports = {road, chapter, step, suite};
