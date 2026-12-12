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

  // Capture only known screen names. Never copy plan text, a URL or a founder identifier.
  function reportView() {
    const active = key => document.querySelector('[data-cx="'+key+'"][aria-pressed=true]')?.dataset.id;
    const parts = [document.querySelector('.c-nav [aria-current=page]')?.textContent.trim() || 'Companion'];
    const tab = document.querySelector('.c-nav [aria-current=page]')?.dataset.v;
    if (tab === 'suite') {
      const pane = active('suitePane');
      parts.push({inventory:'Inventory',safety:'Safety',suppliers:'Suppliers',binder:'Binder'}[pane]);
      if (pane === 'binder') {
        const titles = {overview:'Practice overview',menu:'Service menu',money:'Financial plan',room:'Room & suppliers',records:'Records & safety',kit:'Founder field kit'};
        const expanded = Array.from(document.querySelectorAll('[data-binder-part][open]'), el=>titles[el.dataset.binderPart]);
        if (expanded.length) parts.push('Open sections: '+expanded.join(', '));
      }
    } else if (tab === 'money') {
      const pane = active('moneyPane');
      parts.push({setup:'To open',monthly:'Monthly',profits:'Profits'}[pane]);
      if (pane === 'profits') parts.push({day:'Day',week:'Week',month:'Month'}[active('profitPeriod')]);
    } else if (tab === 'today' && active('todayPeriod') === 'journey') parts.push('My Road');
    return parts.filter(Boolean).join(' › ');
  }

  function reportBug() {
    const build = window.MMBuild;
    const screen = reportView();
    const viewport = window.visualViewport;
    const context = 'Build ' + build.build + ' · ' + screen + ' · ' + innerWidth + ' × ' + innerHeight +
      (viewport ? ' · zoom ' + viewport.scale.toFixed(2) + '×' : '');
    const observed = new Date().toISOString();
    const visible = viewport ? ' · visible ' + Math.round(viewport.width) + ' × ' + Math.round(viewport.height) + ' · top offset ' + Math.round(viewport.offsetTop) : '';
    const sheet = MMConnected.sheet('Report a bug', '<form class="mm-bug-form"><p></p>' +
      '<label>What happened?<textarea name="description" rows="3" required maxlength="2000" placeholder="Describe what went wrong. Leave out private details."></textarea></label>' +
      '<label>What did you tap? (optional)<textarea name="lastTap" rows="1" maxlength="250"></textarea></label>' +
      '<label>What did you expect? (optional)<textarea name="expected" rows="1" maxlength="350"></textarea></label>' +
      '<button class="cx-button primary" type="submit">Copy report</button>' +
      (navigator.share ? '<button type="button" class="cx-button" data-share>Share report</button>' : '') +
      '<span role="status" aria-live="polite"></span></form>', 'compact');
    const form = sheet.querySelector('form'), status = form.querySelector('[role=status]');
    form.querySelector('p').textContent = context;
    const report = () => {
      const tap = form.elements.lastTap.value.trim(), expected = form.elements.expected.value.trim();
      return ['Medspa Milestone bug report', context + visible, 'Reported ' + observed,
        tap && 'I tapped: ' + tap, expected && 'I expected: ' + expected,
        'What happened: ' + form.elements.description.value.trim()].filter(Boolean).join('\n');
    };
    const valid = () => {
      form.elements.description.setCustomValidity(form.elements.description.value.trim() ? '' : 'Describe what happened.');
      return form.reportValidity();
    };
    form.oninput = () => {
      form.elements.description.setCustomValidity('');
      status.textContent = '';
      form.querySelector('[data-report-text]')?.remove();
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (!valid()) return;
      const text = report();
      try {
        await navigator.clipboard.writeText(text);
        if (text !== report()) return;
        form.querySelector('[data-report-text]')?.remove();
        status.textContent = 'Copied. Paste the report into your tester chat.';
      } catch {
        if (text !== report()) return;
        let output = form.querySelector('[data-report-text]');
        if (!output) {
          output = document.createElement('textarea'); output.readOnly = true;
          output.dataset.reportText = ''; output.setAttribute('aria-label','Bug report to copy');
          form.append(output);
        }
        output.value = text; output.focus(); output.select();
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
