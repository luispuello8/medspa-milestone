// Build 104: Money's sections start folded. Checks that read rows inside a section, and are not about folding, start
// with every section open as if she had tapped Open all. The fold itself is checked in to-open-items.cjs.
const KEYS = ['services', 'business', 'space', 'digital', 'vendors', 'owned', 'mine', 'other'];
module.exports = function openMoneyFolds(page) {
  const open = {};
  ['setup', 'monthly'].forEach(pane => KEYS.forEach(k => { open[pane + '-' + k] = true; }));
  open['monthly-consumables'] = true;
  return page.addInitScript(value => {
    try { if (!localStorage.getItem('mm-money-folds-v2')) localStorage.setItem('mm-money-folds-v2', value); } catch {}
  }, JSON.stringify(open));
};
