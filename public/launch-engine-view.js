/* Small, accessible views over the shared canonical plan; no recommendation rules. */
(function (root) {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
  const human = value => String(value || '').replace(/[_:-]/g, ' ');
  const button = (label, action, value = '') => `<button type="button" class="linkbtn" data-action="${esc(action)}" data-value="${esc(value)}">${esc(label)}</button>`;
  const sourceLink = row => {
    const url = row.url || row.body?.url;
    return /^https:\/\//.test(url || '') ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(row.title || row.authority || 'Official resource')} ↗</a>` : '';
  };
  function rows(value) {
    return Array.isArray(value) ? value : Array.isArray(value?.domains) ? value.domains : Array.isArray(value?.items) ? value.items : [];
  }
  function coverage(plan, options = {}) {
    if (!plan) return '';
    const list = rows(plan.coverage);
    const location = plan.context?.state || plan.context?.profile?.state || 'Your intended state';
    const incomplete = !list.length || list.some(row => row.level !== 'researched' || row.stale || row.status === 'not_researched');
    const label = incomplete ? 'State requirements still need confirmation' : 'State research available — confirm your situation';
    const detail = 'Your plan organizes business decisions and the questions to take to the right people. It does not establish permission to offer a service.';
    const domains = list.map(row => `<li><strong>${esc(row.title || human(row.domain))}</strong><span>${esc(row.stale ? 'Research needs updating' : row.level === 'researched' ? 'Sourced research available' : row.level === 'partial' ? 'Partly researched' : 'Not researched for this situation')}</span></li>`).join('');
    const html = `<summary><span class="engine-scope-icon" aria-hidden="true">i</span><span><strong>${esc(label)}</strong><small>${esc(location)}</small></span></summary><div class="engine-disclosure-body"><p>${esc(detail)}</p>${domains ? `<ul class="engine-coverage-list">${domains}</ul>` : '<p>State and service-specific rules have not been researched in this pilot.</p>'}<p class="muted">Prepared ${esc(plan.asOf)}. Missing research is an open question, never a green light.</p>${button('Open my confirmation questions', 'nav', 'documents')}</div>`;
    return `<details class="engine-coverage ${options.compact ? 'is-compact' : 'panel'}">${html}</details>`;
  }
  function questionCard(question, label = '') {
    const confirmation = question.confirmation || {};
    const who = Array.isArray(question.askWho) ? question.askWho : [question.askWho || 'Appropriate adviser or authority'];
    const choices = [['not_yet', 'I still need an answer'], ['confirmed', 'I received and recorded an answer'], ['concern_found', 'An issue needs follow-up']];
    const status = question.confirmed ? 'Answer recorded for this situation' : confirmation.outcome === 'concern_found' ? 'Follow-up needed' : 'Open question';
    return `<details class="engine-question" data-disclosure="question:${esc(question.key)}"><summary><span><small>${esc(status)}</small><strong>${esc(label || question.text || question.title)}</strong></span></summary><div class="engine-disclosure-body"><p>${esc(question.why)}</p><p class="engine-adviser"><strong>Ask:</strong> ${esc(who.join(' · '))}</p>${(question.resources || []).map(sourceLink).filter(Boolean).map(link => `<p>${link}</p>`).join('')}<form class="form-stack" data-form="engine-confirmation" data-id="${esc(question.key)}"><label class="field">Where this stands<select name="outcome">${choices.map(([value, label]) => `<option value="${value}"${confirmation.outcome === value ? ' selected' : ''}>${label}</option>`).join('')}</select></label><label class="field">Who helped you confirm it<select name="askedWho"><option value="">Choose the type of reviewer</option>${who.map(label => `<option value="${esc(label)}"${confirmation.askedWho === label ? ' selected' : ''}>${esc(label)}</option>`).join('')}</select></label><label class="field">Date of the answer<input type="date" name="date" value="${esc(confirmation.date || '')}"></label><p class="muted">This records your due diligence for the current state, services and setup. New circumstances may reopen the question. Keep professional records outside this app.</p><button type="submit" class="btn secondary">Save my review</button></form></div></details>`;
  }
  function questions(plan, options = {}) {
    if (!plan) return '';
    let list = (plan.dueDiligence || []).filter(question => !options.itemKey || (question.itemKeys || []).includes(options.itemKey));
    if (!list.length) return '';
    list = list.slice().sort((a, b) => Number(a.confirmed) - Number(b.confirmed));
    const groups = Array.from(list.reduce((all, question) => {
      const key = question.questionId || question.text;
      if (!all.has(key)) all.set(key, []);
      all.get(key).push(question); return all;
    }, new Map()).values());
    const pending = groups.filter(group => group.some(question => !question.confirmed)).length;
    const visible = options.limit ? groups.slice(0, options.limit) : groups;
    const contextLabel = question => {
      if (question.contextLabel) return question.contextLabel;
      const context = question.context || {}, parts = [];
      const serviceIds = Array.isArray(context.service) ? context.service : [context.service];
      for (const id of serviceIds.filter(Boolean)) parts.push((plan.context?.services || []).find(service => service.id === id)?.title || human(id));
      if (context.asset) parts.push(plan.items.find(item => item.key === context.asset || item.assetId === context.asset || item.ref.id === context.asset)?.title || human(context.asset));
      if (context.vendor) parts.push(plan.items.find(item => item.key === context.vendor || item.techId === context.vendor || item.supplierId === context.vendor)?.title || human(context.vendor));
      return parts.join(' · ') || 'Your current practice';
    };
    const groupCard = group => group.length === 1 ? questionCard(group[0]) : `<details class="engine-question engine-question-group" data-disclosure="topic:${esc(group[0].questionId || group[0].text)}"><summary><span><small>${group.filter(question => !question.confirmed).length} situations to review</small><strong>${esc(group[0].text)}</strong></span></summary><div class="engine-disclosure-body"><p class="muted">Keep each answer with the service, item or provider it covers.</p>${group.map(question => questionCard(question, contextLabel(question))).join('')}</div></details>`;
    if (options.progressive) {
      const recommended = groups.find(group => group.some(question => !question.confirmed && (question.itemKeys || []).includes(plan.firstPriority?.itemKey))) || groups.find(group => group.some(question => !question.confirmed)) || groups[0];
      const others = groups.filter(group => group !== recommended);
      return `<section class="panel engine-confirmations engine-meeting-start" aria-label="Questions for outside confirmation"><p class="eyebrow">Your next conversation</p><h2>${pending ? 'Start here.' : 'Your answers, kept together.'}</h2><p>${pending ? `${pending} topics still need an answer. Begin with this one.` : 'You have recorded an answer for each current topic. Keep professional confirmation records with your advisers.'}</p>${groupCard(recommended)}${others.length ? `<details class="engine-topic-library" data-disclosure="other-topics"><summary><span><strong>Browse your other questions</strong><small>${others.length} topics · Open only what you need</small></span></summary><div class="engine-disclosure-body">${others.map(groupCard).join('')}</div></details>` : ''}</section>`;
    }
    return `<section class="panel engine-confirmations" aria-label="Questions for outside confirmation"><p class="eyebrow">Your meeting companion</p><h2>${options.itemKey ? 'Questions to carry into this decision' : 'Keep the answers that move you forward.'}</h2><p>${pending} ${pending === 1 ? 'topic has' : 'topics have'} open questions. Start with the one relevant to your next decision.</p>${visible.map(groupCard).join('')}${visible.length < groups.length ? button(`View all ${groups.length} topics`, 'nav', 'documents') : ''}</section>`;
  }
  function task(plan, itemKey) {
    const item = plan?.items?.find(row => row.key === itemKey);
    if (!item) return '';
      const dependencies = (item.dependencies || []).map(dep => typeof dep === 'string' ? dep : dep.title || plan.items.find(row => row.key === dep.key)?.title || dep.ref || dep.id).filter(Boolean);
    return `<div class="engine-task-context">${item.attention?.reviewNeeded ? '<p class="engine-review-note">Your earlier progress is preserved. This step needs another look because its context or guidance changed.</p>' : ''}${item.doneWhen ? `<p><strong>A useful finish:</strong> ${esc(item.doneWhen)}</p>` : ''}${dependencies.length ? `<p class="muted">Connected preparation: ${esc(dependencies.map(human).join(' · '))}. You can explore this decision while gathering answers.</p>` : ''}</div>` + questions(plan, { itemKey, limit: 3 });
  }
  function warnings(plan) {
    if (!plan?.warnings?.length) return '';
    return `<section class="panel engine-warnings"><h2>Something to confirm before committing</h2>${plan.warnings.map(warning => `<article><h3>${esc(warning.headline || warning.title)}</h3><p>${esc(warning.summary || warning.body?.summary)}</p>${(warning.sources || []).map(sourceLink).join(' · ')}</article>`).join('')}</section>`;
  }
  function costForm(line, options = {}) {
    const id = options.id ?? line?.id ?? '', plan = options.plan, work = options.work || {};
    const all = (root.MMKnowledge.snapshot || root.MMKnowledge).records.filter(record => record.library === 'costs');
    const optionsList = all.map(record => [record.body.slot, record.body.label || record.title]);
    const slot = options.slot ?? line?.slot ?? optionsList[0]?.[0] ?? '';
    const label = line?.label || '', cadence = line?.cadence || 'monthly', amount = line?.amount ?? '';
    const comparisons = work.engine?.costComparisons || {}, current = comparisons[line?.comparisonKey];
    const mode = work.softwareMode === 'itemized' ? 'itemized' : 'aggregate';
    const software = slot === 'slot:software' && cadence !== 'one_time';
    const related = (plan?.costs?.lines || []).filter(row => (row.id.startsWith('expense:') || row.id.startsWith('legacy:') && root.MMEngineAdapter.slots[row.id.slice(7)]) && row.id !== id && row.basis !== 'actual' && !row.committed && (!row.comparisonKey || comparisons[row.comparisonKey]?.baseId === row.id) && (!line?.comparisonKey || row.comparisonKey !== line.comparisonKey));
    const relationOptions = [['separate','A separate expense — add it to my budget']];
    if (current) relationOptions.push(['group:' + line.comparisonKey,'Keep in this quote comparison']);
    for (const row of related) relationOptions.push(['compare:' + row.id,'Another quote for: ' + (row.label || row.slot)]);
    const selectOptions = (choices, selected) => choices.map(([value,title]) => `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(title)}</option>`).join('');
    if (slot && !optionsList.some(row => row[0] === slot)) optionsList.push([slot,label || human(slot)]);
    return `<form class="form-stack engine-cost-form" data-form="engine-cost" data-id="${esc(id)}">
      <label class="field">Cost category<select name="slot"${id.startsWith('legacy:') ? ' disabled' : ''}>${selectOptions(optionsList,slot)}</select>${id.startsWith('legacy:') ? `<input type="hidden" name="slot" value="${esc(slot)}">` : ''}</label>
      <label class="field">What is this expense?<input name="label" value="${esc(label)}" maxlength="100" placeholder="For example: second treatment room"${id.startsWith('legacy:') ? ' readonly' : ''} required></label>
      <label class="field">How does this fit your budget?<select name="relation">${selectOptions(relationOptions,current ? 'group:' + line.comparisonKey : 'separate')}</select></label>
      <div data-quote-choice${current ? '' : ' hidden'}><label class="field">Which quote should count?<select name="useQuote">${selectOptions([['keep','Keep my current choice'],['this','Use this quote'],['none','I have not chosen yet']],'keep')}</select></label><p class="muted">These are alternatives for the same expense. Keep every quote; only the one you choose counts.</p></div>
      <label class="field">Amount per bill or purchase ($)<input name="amount" type="number" min="0" max="9999999" step="0.01" value="${esc(amount)}" placeholder="Leave blank until you know"></label>
      <label class="field">How is it charged?<select name="cadence">${selectOptions([['one_time','One-time opening expense'],['monthly','Every month'],['quarterly','Every three months'],['annual','Once a year'],['per_use','Per pack or use — my own purchasing estimate']],cadence)}</select></label>
      <label class="field">Packs / units per month, only for a per-pack or per-use estimate<input name="volume" type="number" min="0" max="100000" step="0.01" value="${esc(line?.volume ?? '')}" placeholder="Leave blank if not applicable"></label>
      <label class="field">Where the amount comes from<select name="basis">${selectOptions([['unknown','I still need a quote'],['her_estimate','My estimate'],['quote','A written quote'],['actual','An actual bill or purchase']],line?.basis || 'unknown')}</select></label>
      <fieldset data-software-coverage${software && !id.startsWith('legacy:') ? '' : ' hidden'}><legend>Software cost coverage</legend><label class="field">Is this already in your ${mode === 'aggregate' ? 'combined software total' : 'itemized tools'}?<select name="softwareCoverage">${selectOptions([['unsure','I need to check — keep this open'],['included','Yes — already included'],['additional','No — this is an additional bill']],line?.softwareBasis === mode ? line?.softwareCoverage || 'unsure' : 'unsure')}</select></label><p class="muted">Keep the bill here either way. Count it again only if it is additional. Changing your cost method asks you to review this choice.</p><input type="hidden" name="softwareBasis" value="${mode}"></fieldset>
      <label class="field">Next payment or purchase date (optional)<input type="date" name="date" value="${esc(line?.date || '')}"></label>
      <label class="engine-check"><input type="checkbox" name="committed" value="yes"${line?.committed ? ' checked' : ''}> This is a purchase or continuing obligation I have accepted.</label>
      <p class="muted">Different items are separate expenses. Competing quotes for one item belong together. Use your own figures and include shared charges once.</p><p data-cost-error role="alert" hidden></p>
      <button type="submit" class="btn secondary">Save this expense</button>${id.startsWith('expense:') ? button('Remove this entry','engine-remove-cost',id) : ''}</form>`;
  }
  function extraCosts(plan, work = {}) {
    if (!plan) return '';
    const lines = plan.costs.lines, comparisons = work.engine?.costComparisons || {};
    const cadenceLabels = {monthly:' / month',quarterly:' / quarter',annual:' / year',one_time:' once',per_use:' / pack or use'};
    const amount = line => Number.isFinite(line.amount) ? '$' + line.amount.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}) + (cadenceLabels[line.cadence] || '') : 'Amount still needed';
    const groupCards = Object.entries(comparisons).map(([key,choice]) => {
      const members = lines.filter(line => line.id === choice.baseId || line.comparisonKey === key);
      if (!members.length) return '';
      const chosen = members.find(line => line.id === choice.selectedId), base = members.find(line => line.id === choice.baseId) || members[0];
      return `<details class="cost-disclosure" data-disclosure="cost-group:${esc(key)}"><summary><span>${esc(base.label || base.slot)}</span><small>${members.length} options · ${chosen ? 'Choice recorded' : 'Choose a quote'}</small></summary><div class="engine-disclosure-body"><p>These options are for the same expense. Only your chosen quote contributes to the budget.</p><form class="form-stack" data-form="engine-comparison" data-id="${esc(key)}"><label class="field">Quote to use in my budget<select name="selectedId"><option value="">I have not chosen yet</option>${members.map(line => `<option value="${esc(line.id)}"${line.id === choice.selectedId ? ' selected' : ''}>${esc(line.label || line.slot)} — ${esc(amount(line))}</option>`).join('')}</select></label><button type="submit" class="btn secondary">Save my quote choice</button><p data-cost-error role="alert" hidden></p></form>${members.map(line => `<details class="cost-disclosure" data-disclosure="cost-line:${esc(line.id)}"><summary><span>${esc(line.label || line.slot)}</span><small>${esc(line.id === choice.selectedId ? line.budgetCoverage === 'review' ? 'Coverage needs review' : line.budgetCoverage === 'included' ? 'Included elsewhere' : 'Chosen for budget' : 'Saved alternative')}</small></summary>${costForm(line,{plan,work})}</details>`).join('')}</div></details>`;
    }).join('');
    const saved = lines.filter(line => line.id.startsWith('expense:') && line.included === false && !line.comparisonKey);
    const retained = saved.map(line => `<details class="cost-disclosure" data-disclosure="cost-line:${esc(line.id)}"><summary><span>${esc(line.label || line.slot)}</span><small>${esc(line.budgetCoverage === 'review' ? 'Review needed' : line.budgetCoverage === 'included' ? 'Already included' : 'Saved, not counted')}</small></summary><div class="engine-disclosure-body"><p>${esc(line.excludedReason || line.retainedReason || 'This saved amount is outside the current total.')}</p><p>${esc(amount(line))}</p>${costForm(line,{plan,work})}</div></details>`).join('');
    return `<section class="panel engine-extra-costs" id="cost-comparisons"><h2>Your quotes and expenses</h2><p>Keep alternatives together and separate expenses distinct.</p>${groupCards}${retained}<details data-disclosure="cost-add"><summary>Add another expense or quote</summary><div class="engine-disclosure-body">${costForm(null,{plan,work})}</div></details></section>`;
  }
  root.MMEngineView = { coverage, questions, task, warnings, costForm, extraCosts, sourceLink };
})(typeof window === 'object' ? window : globalThis);
