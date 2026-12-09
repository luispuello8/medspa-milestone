/* Retain keyboard focus and reveal the chosen category after a screen redraws. */
(function () {
  'use strict';
  document.addEventListener('click', function (event) {
    const button = event.target.closest('[data-category-filter] > button');
    if (!button || button.classList.contains('cf-more')) return;
    const label = button.parentElement.getAttribute('aria-label');
    const layer = button.closest('.c-layer') || document.getElementById('stage');
    const wasFocused = document.activeElement === button;
    requestAnimationFrame(function () {
      const rail = Array.from(layer.querySelectorAll('[data-category-filter]')).find(el => el.getAttribute('aria-label') === label);
      const selected = rail?.querySelector('[aria-pressed="true"]');
      if (!selected) return;
      if (wasFocused && !button.isConnected) selected.focus({preventScroll:true});
      const bounds = rail.getBoundingClientRect(), item = selected.getBoundingClientRect();
      if (item.left < bounds.left) rail.scrollLeft += item.left - bounds.left - 2;
      if (item.right > bounds.right) rail.scrollLeft += item.right - bounds.right + 2;
    });
  }, true);

  function reportBug() {
    const build = window.MMBuild;
    const screen = document.querySelector('.c-nav [aria-current=page]')?.textContent.trim() || 'Companion';
    const viewport = window.visualViewport;
    const context = 'Build ' + build.build + ' · ' + screen + ' · ' + innerWidth + ' × ' + innerHeight +
      (viewport ? ' · zoom ' + viewport.scale.toFixed(2) + '×' : '');
    const sheet = MMConnected.sheet('Report a bug', '<form class="mm-bug-form"><p></p>' +
      '<label>What happened?<textarea name="description" rows="3" required maxlength="2000" placeholder="What did you tap, and what happened next?"></textarea></label>' +
      '<button class="cx-button primary" type="submit">Copy report</button>' +
      (navigator.share ? '<button type="button" class="cx-button" data-share>Share report</button>' : '') +
      '<span role="status" aria-live="polite"></span></form>', 'compact');
    const form = sheet.querySelector('form'), status = form.querySelector('[role=status]');
    form.querySelector('p').textContent = context;
    const report = () => 'Medspa Milestone bug report\n' + context + '\n\n' + form.elements.description.value.trim();
    const valid = () => {
      form.elements.description.setCustomValidity(form.elements.description.value.trim() ? '' : 'Describe what happened.');
      return form.reportValidity();
    };
    form.oninput = () => { form.elements.description.setCustomValidity(''); status.textContent = ''; };
    form.onsubmit = async event => {
      event.preventDefault();
      if (!valid()) return;
      try {
        await navigator.clipboard.writeText(report());
        status.textContent = 'Copied. Paste the report into your tester chat.';
      } catch {
        let output = form.querySelector('[data-report-text]');
        if (!output) {
          output = document.createElement('textarea'); output.readOnly = true;
          output.dataset.reportText = ''; output.setAttribute('aria-label','Bug report to copy');
          form.append(output);
        }
        output.value = report(); output.focus(); output.select();
        status.textContent = 'Select Copy to copy this report.';
      }
    };
    form.querySelector('[data-share]')?.addEventListener('click', async () => {
      if (!valid()) return;
      try { await navigator.share({title:'Medspa Milestone bug report', text:report()}); }
      catch (error) { if (error.name !== 'AbortError') status.textContent = 'Sharing is unavailable. Use Copy report.'; }
    });
  }
  // build-info reads the environment from this deployment's build.json.
  document.addEventListener('mm-test-build', function () {
    const badge = document.querySelector('.mm-build.is-test');
    if (!badge || !window.MMConnected || badge.parentElement.classList.contains('mm-test-tools')) return;
    const bar = document.createElement('div'), button = document.createElement('button');
    bar.className = 'mm-test-tools'; button.type = 'button'; button.textContent = 'Report a bug';
    button.addEventListener('click', reportBug);
    badge.before(bar); bar.append(badge, button);
  });
})();
