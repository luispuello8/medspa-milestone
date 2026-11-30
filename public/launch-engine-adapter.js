/* Bridge the existing eight-screen assessment to the versioned launch engine.
   buildSnapshot is shared by the browser and Worker and has no clock or DOM. */
(function (root) {
  'use strict';
  const B = root.MMModel;
  const E = root.MMEngine;
  if (!B || !E) throw new Error('Load the launch model and engine before the adapter.');
  const clone = value => JSON.parse(JSON.stringify(value));
  const areas = { equipment: 'room', technology: 'digital', finances: 'costs' };
  const challenge = { room: 'equipment', digital: 'technology', costs: 'finances' };
  const slots = {
    deposit: 'location-deposit', professional: 'professional-advice', rent: 'rent',
    utilities: 'utilities', software: 'software', insurance: 'insurance', cleaning: 'cleaning',
    staff: 'staff', 'skin-stock': 'skincare-restock', 'micro-device': 'micro-device',
    'micro-packs': 'micro-consumables', 'micro-service': 'micro-maintenance',
    'energy-device': 'energy-device', 'energy-supply': 'energy-supply',
    'inject-stock': 'inject-stock', 'body-supply': 'body-supply'
  };
  const costNames = {
    'energy-device': 'Energy equipment quote', 'energy-supply': 'Energy equipment ongoing costs',
    'inject-stock': 'Authorized supplier replenishment', 'body-supply': 'Body-treatment operating costs',
    'micro-device': 'Microneedling device', 'micro-packs': 'Compatible supply packs',
    'micro-service': 'Microneedling device maintenance', 'skin-stock': 'Skincare replenishment'
  };
  const capabilityId = id => 'cap:' + ({ charting: 'clinical_records', sms: 'messaging' }[id] || id);
  function knowledge() { return root.MMKnowledge.snapshot || root.MMKnowledge; }
  function day() { return new Date().toISOString().slice(0, 10); }
  function money(value) {
    return value !== '' && value != null && Number.isFinite(Number(value)) && Number(value) >= 0
      ? Number(value) : null;
  }
  function progress(work = {}) {
    const source = work.engine || {};
    const confirmations = {};
    for (const [key, entry] of Object.entries(source.confirmations || {})) {
      confirmations[key] = { outcome: entry.outcome,
        ...(entry.askedWho ? { askedWho: entry.askedWho } : {}), ...(entry.date ? { date: entry.date } : {}) };
    }
    return {
      items: clone(source.items || {}), confirmations,
      costLines: clone(source.costLines || []), costComparisons: clone(source.costComparisons || {}),
      acknowledgements: clone(source.acknowledgements || []),
      ...(source.customProducts !== undefined ? {customProducts:clone(source.customProducts)} : {})
    };
  }
  function profile(answers, work = {}, options = {}) {
    const assets = [];
    for (const id of ['chair', 'light', 'stool', 'trolley', 'storage', 'linens']) {
      const saved = work.purchases?.[id];
      const status = saved?.status || ((answers.owned || []).includes(id) ? 'owned' : 'planned');
      if (['owned', 'ordered', 'received'].includes(status)) {
        assets.push({ id: 'asset:' + id, equipmentId: 'eq:' + id,
          label: B.label('owned', id), status: status === 'received' ? 'owned' : status });
      }
    }
    if ((answers.services || []).includes('micro') && answers.microDevice === 'owned') {
      assets.push({ id: 'asset:micro-device', equipmentId: 'eq:micro-device',
        label: 'Existing microneedling device — exact model to confirm', status: 'owned' });
    }
    const subscriptions = [];
    const knownPlatform = ['ar', 'gg', 'square'].includes(answers.platform);
    const hasPlatform = (answers.digital || []).includes('booking');
    const platformSlot = work.softwareEntries?.practice ? 'practice' : work.softwareEntries?.booking ? 'booking' : 'practice';
    if (hasPlatform) {
      subscriptions.push({ id: 'subscription:' + platformSlot,
        ...(knownPlatform ? { techId: 'tech:' + answers.platform } : {}),
        label: knownPlatform ? B.label('platform', answers.platform) : 'Existing practice software',
        confirmedCaps: (work.softwareEntries?.[platformSlot]?.features || []).map(capabilityId) });
    }
    for (const [id, entry] of Object.entries(work.softwareEntries || {})) {
      if (id === platformSlot && hasPlatform) continue;
      if (!B.validSubscription(entry)) continue;
      subscriptions.push({ id: 'subscription:' + id,
        ...(id === 'booking' && hasPlatform && knownPlatform ? { techId: 'tech:' + answers.platform } : {}),
        label: B.softwareSlots.find(row => row[0] === id)?.[1] || 'Software',
        confirmedCaps: (entry.features || []).map(capabilityId) });
    }
    for (const id of ['domain', 'email', 'website', 'payments']) {
      if (!(answers.digital || []).includes(id) || subscriptions.some(entry => entry.id === 'subscription:' + id)) continue;
      subscriptions.push({ id: 'subscription:' + id, label: B.label('digital', id), confirmedCaps: [] });
    }
    return {
      id: options.profileId || 'practice',
      state: answers.region === 'undecided' ? undefined : answers.region,
      role: answers.role === 'unsure' ? undefined : answers.role, stage: answers.stage,
      services: (answers.services || ['unsure']).map(id => 'svc:' + (id === 'devices' ? 'laser' : id)),
      biggestChallenge: challenge[answers.blocker] || answers.blocker,
      answers: B.compatibleAnswers(clone(answers)), locationId: 'location:' + (answers.location || 'unknown'),
      assets, subscriptions, suppliersInUse: [],
      suppliersConsidering: Object.entries(work.vendors || {}).filter(([, row]) => row.status !== 'skip')
        .map(([id]) => 'sup:' + id).filter(id => knowledge().records.some(record => record.id === id)),
      completedMilestones: [],
      skippedEquipment: ['chair', 'light', 'stool', 'trolley', 'storage', 'linens'].filter(id => work.purchases?.[id]?.status === 'skip').map(id => 'eq:' + id)
    };
  }
  function legacyCostLine(row, work) {
    const saved = work.costs?.[row.id] || {};
    const subscription = row.unit === 'subscription';
    const purchase = row.unit === 'purchase';
    const slot = subscription ? 'software' : purchase ? row.id.slice(9) : slots[row.id] || row.id;
    const pack = row.unit === 'pack';
    return {
      id: 'legacy:' + row.id, instanceId: 'legacy:' + row.id, slot: 'slot:' + slot,
      ...(subscription && row.slot ? { itemKey: 'subscription:subscription:' + row.slot } : {}),
      label: row.title, amount: pack ? money(row.amount) : row.known ? money(row.bill ?? row.total) : null,
      cadence: row.group === 'startup' ? 'one_time' : pack ? 'per_use' : row.cadence || 'monthly',
      kind: row.group === 'startup' ? 'opening' : 'recurring',
      basis: purchase && row.known || row.status === 'actual' ? 'actual' : row.status === 'quote' ? 'quote' : row.known ? 'her_estimate' : 'unknown',
      ...(pack ? { volume: money(row.quantity) } : {}),
      active: true, selected: true,
      committed: purchase && row.known || saved.committed === true,
      ...(row.due ? { date: row.due } : {})
    };
  }
  function costLines(answers, legacy, work) {
    const rows = B.costRows(answers, legacy, work);
    const lines = rows.map(row => legacyCostLine(row, work));
    const active = new Set(rows.map(row => row.id));
    for (const [id, saved] of Object.entries(work.purchases || {})) {
      if (saved.status !== 'owned' || money(saved.cost) === null || active.has('purchase-' + id)) continue;
      // An explicitly recorded paid amount remains spending when its item becomes owned.
      // Merely declaring an owned item, with no amount, never invents a new purchase cost.
      lines.push({ id: 'legacy:purchase-' + id, instanceId: 'legacy:purchase-' + id,
        slot: 'slot:' + id, label: B.label('owned', id) + ' — recorded purchase',
        amount: money(saved.cost), cadence: 'one_time', kind: 'opening', basis: 'actual',
        active: false, selected: true, committed: false, ...(saved.date ? { date: saved.date } : {}) });
    }
    // Changing a service does not erase a quote, recorded spending or a commitment.
    for (const [id, saved] of Object.entries(work.costs || {})) {
      if (id === 'software' && work.softwareMode === 'itemized') continue;
      if (active.has(id) || !slots[id] || money(saved.amount) === null) continue;
      const opening = ['deposit', 'professional', 'micro-device', 'energy-device'].includes(id);
      lines.push({ id: 'legacy:' + id, instanceId: 'legacy:' + id, slot: 'slot:' + slots[id],
        label: costNames[id] || id, amount: money(saved.amount),
        kind: opening ? 'opening' : 'recurring',
        cadence: opening ? 'one_time' : id === 'micro-packs' ? 'per_use' : ['monthly', 'quarterly', 'annual'].includes(saved.cadence) ? saved.cadence : 'monthly',
        ...(id === 'micro-packs' ? { volume: money(saved.quantity) } : {}),
        basis: saved.status === 'actual' ? 'actual' : saved.status === 'quote' ? 'quote' : 'her_estimate',
        active: false, selected: true, committed: saved.committed === true,
        ...(saved.due ? { date: saved.due } : {}) });
    }
    const saved = progress(work), all = lines.concat(saved.costLines);
    // An explicit comparison may include a built-in row. Keep its original amount
    // in place and bind it to the selected quote instead of copying the expense.
    for (const [key, choice] of Object.entries(saved.costComparisons)) {
      all.filter(line => line.id === choice.baseId || line.comparisonKey === key).forEach(line => {
        line.comparisonKey = key;
        line.selected = line.id === choice.selectedId;
      });
    }
    const mode = work.softwareMode === 'itemized' ? 'itemized' : 'aggregate';
    const softwareBase = lines.filter(line => line.slot === 'slot:software' && line.kind === 'recurring');
    for (const line of all) {
      if (!line.id.startsWith('expense:') || line.slot !== 'slot:software' || line.kind !== 'recurring') continue;
      const source = saved.costLines.find(row => row.id === line.id);
      // A quote explicitly replacing the entire aggregate is already mutually
      // exclusive with that total. Revisit coverage if the owner switches methods.
      if (mode === 'aggregate' && saved.costComparisons[line.comparisonKey]?.baseId === 'legacy:software') continue;
      if (source.softwareCoverage === 'additional' && source.softwareBasis === mode) continue;
      if (source.softwareCoverage === 'included' && source.softwareBasis === mode && softwareBase.some(row => row.amount !== null)) {
        line.budgetCoverage = 'included';
        line.coverageReason = 'Already included in your ' + (mode === 'aggregate' ? 'combined software total.' : 'itemized software amounts.');
      } else {
        line.budgetCoverage = 'review';
        line.coverageReason = source.softwareBasis && source.softwareBasis !== mode
          ? 'Your software cost method changed. Confirm whether this bill is included in the new amounts.'
          : source.softwareCoverage === 'included' ? 'Enter the software amount that covers this bill, or mark it as additional.'
          : 'Confirm whether this software bill is already included in your other software amounts.';
      }
    }
    return all;
  }
  function input(answers, legacy, work, options) {
    if (!options || !/^\d{4}-\d{2}-\d{2}$/.test(options.asOf || '')) throw new Error('A report date is required.');
    return { profile: profile(answers, work, options), progress: { ...progress(work), costLines: costLines(answers, legacy, work) },
      snapshot: knowledge(), asOf: options.asOf, ...(options.previous ? { previous: options.previous } : {}) };
  }
  function canonical(answers, legacy, work = {}, options = {}) {
    const args = input(answers, legacy, work, options);
    // One migration preserves the meaning of existing self-reported preparation.
    // It never manufactures an external confirmation from a legacy checkbox.
    // A legacy done mark counts whenever the item has no newer progress record, so progress for steps that were
    // not in the plan on the day of migration is never lost. Un-ticking writes an explicit record, which wins.
    {
      const current = E.buildPlan(args);
      for (const item of current.items) {
        const old = work.tasks?.[item.legacyId];
        if (old?.done && !old.needsReview && !args.progress.items[item.key] && !['region', 'services'].includes(item.legacyId)) {
          args.progress.items[item.key] = { state: 'done', materialVersion: item.ref.materialVersion,
            contextKey: item.contextKey };
        }
      }
    }
    return E.buildPlan(args);
  }
  function buildSnapshot(snapshot, options) {
    if (!snapshot?.answers || !B.ready(snapshot.answers)) throw new Error('Assessment incomplete');
    return canonical(snapshot.answers, B.build(snapshot.answers), snapshot.work || {}, options);
  }
  function prepareWork(answers, work, options = {}) {
    if (!B.ready(answers)) return false;
    const engine = progress(work);
    let changed = work.engine?.migrated !== true;
    if (changed) {
      const current = canonical(answers, B.build(answers), work, { asOf: options.asOf || day() });
      for (const item of current.items) {
        const old = work.tasks?.[item.legacyId];
        if (old?.done && !old.needsReview && !['region', 'services'].includes(item.legacyId)) {
          engine.items[item.key] = { state: 'done', materialVersion: item.ref.materialVersion, contextKey: item.contextKey };
        }
      }
      work.engine = { v: 1, migrated: true, ...engine };
    }
    return changed;
  }
  function setTaskState(plan, work, legacyId, done) {
    const item = plan?.canonical?.items.find(row => row.legacyId === legacyId);
    if (!item) return;
    work.engine = { v: 1, migrated: true, ...progress(work) };
    work.engine.items[item.key] = { state: done ? 'done' : 'in_progress',
      materialVersion: item.ref.materialVersion, contextKey: item.contextKey };
  }
  function safeProgress(work = {}) {
    const source = progress(work), items = {}, confirmations = {};
    for (const [key, entry] of Object.entries(source.items)) {
      items[key] = { state: entry.state, materialVersion: entry.materialVersion, contextKey: entry.contextKey,
        ...(entry.needsReview === true ? { needsReview: true } : {}) };
    }
    for (const [key, entry] of Object.entries(source.confirmations)) {
      confirmations[key] = { outcome: entry.outcome, askedWho: entry.askedWho, date: entry.date };
    }
    return { v: 1, migrated: work.engine?.migrated === true, items, confirmations,
      costLines: source.costLines, costComparisons: source.costComparisons, acknowledgements: source.acknowledgements,
      ...(source.customProducts !== undefined ? {customProducts:source.customProducts.map(product => {
        // Removing a financial line does not erase the owner's product. Unlink
        // the deleted expense in the exported snapshot and allow a later choice.
        if (!product.costLineId || source.costLines.some(line => line.id === product.costLineId)) return product;
        const retained = { ...product }; delete retained.costLineId; return retained;
      })} : {}) };
  }
  function priorityItem(plan) {
    const first = plan.firstPriority;
    return first?.item || plan.items.find(item => item.key === (first?.key || first?.itemKey || first)) || first;
  }
  function taskFromItem(item, legacy) {
    const prior = legacy.tasks.find(task => task.id === item.legacyId);
    const resource = (item.resources || []).find(row => row.url || row.body?.url);
    return { ...(prior || {}), id: item.legacyId || item.key, engineKey: item.key,
      area: item.legacyId === 'opening' || item.legacyId === 'documents' ? 'opening' : areas[item.area] || item.area,
      title: item.title, why: item.summary || prior?.why || '', how: item.action || prior?.how || '',
      unlock: item.doneWhen || prior?.unlock || '',
      link: resource?.url || resource?.body?.url || '',
      linkLabel: resource?.title || 'Open the official resource', canonical: item };
  }
  function build(answers, work = {}, options = {}) {
    const legacy = B.build(answers);
    const result = canonical(answers, legacy, work, { asOf: options.asOf || day(), ...options });
    const milestones = result.items.filter(item => item.kind === 'milestone' || item.ref?.id?.startsWith('ms:'));
    const tasks = milestones.map(item => taskFromItem(item, legacy));
    const first = priorityItem(result);
    const firstTask = tasks.find(task => task.engineKey === first?.key);
    if (firstTask && result.firstPriority?.why) firstTask.why = result.firstPriority.why;
    const items = legacy.items.map(item => {
      const shared = result.items.find(row => row.ref.id === 'eq:' + item.id);
      return shared ? { ...item, title: shared.title, why: shared.summary, engineKey: shared.key } : item;
    });
    return { ...legacy, tasks, items, canonical: result,
      first: first?.legacyId || first?.key || tasks[0]?.id,
      engineProfile: profile(answers, work, options), engineAnswers: clone(answers) };
  }
  function priorityTasks(plan, work = {}) {
    if (!plan.canonical) return B.priorityTasks(plan, work);
    const first = priorityItem(plan.canonical);
    const rows = plan.tasks.filter(task => {
      const item = task.canonical;
      return item && item.status !== 'not_applicable' && (item.status !== 'in_place' || item.attention?.reviewNeeded);
    });
    const order = [first?.key, ...(plan.canonical.priorityOrder || plan.canonical.snapshot.roadmap || plan.canonical.snapshot.nextUp || [])].filter(Boolean);
    const rank = task => order.includes(task.engineKey) ? order.indexOf(task.engineKey) : task.canonical.status === 'later' ? 100 : 50;
    return rows.sort((a, b) => rank(a) - rank(b));
  }
  function next(plan, work) {
    if (plan.canonical && !plan.canonical.firstPriority) return null;
    return priorityTasks(plan, work)[0] || null;
  }
  function taskReadiness(answers, plan, work, id) {
    if (!plan.canonical) return B.taskReadiness(answers, plan, work, id);
    const task = plan.tasks.find(row => row.id === id), item = task?.canonical;
    if (!item) return { available: false, eligible: false, done: false, blockedBy: [] };
    const done = item.status === 'in_place' && !item.attention?.reviewNeeded;
    // Research remains available. These are preparation dependencies, not permission gates.
    return { available: !done, eligible: !done, done, blockedBy: [] };
  }
  function guidedStep(task) {
    return task ? { id: task.id, title: task.title, action: task.how, why: task.why,
      primaryLabel: task.id === 'region' ? 'Choose my state' : task.id === 'services' ? 'Choose my services' : 'Start this step' } : null;
  }
  function welcome(answers, plan, work) {
    const base = B.welcome(answers, plan, work);
    if (!plan.canonical) return base;
    const step = guidedStep(next(plan, work));
    const pending = priorityTasks(plan, work);
    return { ...base, next: step, primaryLabel: step?.primaryLabel || 'Review my plan',
      complete: pending.length === 0, guideExhausted: !step && pending.length > 0 };
  }
  function roadmap(answers, plan, work, limit = 3) {
    if (!plan.canonical) return B.roadmap(answers, plan, work, limit);
    if (!plan.canonical.firstPriority) return [];
    return priorityTasks(plan, work).slice(0, limit).map((task, index) => ({ task, step: guidedStep(task),
      ...taskReadiness(answers, plan, work, task.id), status: index === 0 ? 'current' : 'upcoming' }));
  }
  function costRows(answers, plan, work = {}) {
    if (!plan.canonical) return B.costRows(answers, plan, work);
    const original = B.costRows(answers, plan, work);
    const byId = new Map(original.map(row => ['legacy:' + row.id, row]));
    const result = plan.canonical.costs;
    return (result.lines || []).filter(line => line.included !== false).map(line => {
      const rawId = line.id.startsWith('legacy:') ? line.id.slice(7) : '';
      const old = byId.get(line.id) || (rawId.startsWith('purchase-') ? { id: rawId, unit: 'purchase', title: line.label } :
        slots[rawId] ? { id: rawId, unit: rawId === 'micro-packs' ? 'pack' : 'amount', title: line.label,
          quantity: work.costs?.[rawId]?.quantity ?? '', due: work.costs?.[rawId]?.due || '' } : null);
      const opening = line.kind === 'opening' || line.cadence === 'one_time';
      const known = line.known === true;
      return { ...(old || {}), id: old?.id || line.id, engineId: old ? null : line.id,
        engineSlot: line.slot, engineItemKey: line.itemKey || '', title: line.label || old?.title || line.slot,
        group: opening ? 'startup' : 'monthly', unit: old?.unit || 'engine',
        known, total: opening ? line.total ?? line.amount : line.monthlyEquivalent ?? line.monthly ?? line.total,
        bill: line.bill, amount: line.amount ?? '', cadence: line.cadence,
        status: line.basis === 'actual' ? 'actual' : line.basis === 'quote' ? 'quote' : 'estimate',
        committed: line.committed === true, due: old?.due || line.date || '', canonical: line };
    });
  }
  function costSummary(rows) { return B.costSummary(rows); }
  function report(answers, plan, work) {
    return plan.canonical && root.MMReport ? root.MMReport.sections(plan.canonical) : B.report(answers, plan, work);
  }
  function scenario(answers, work, enabled, owned) {
    const result = B.scenario(answers, work, enabled, owned);
    const before = build(answers, work), after = build(result.answers, work);
    return { ...result, current: costSummary(costRows(answers, before, work)),
      proposed: costSummary(costRows(result.answers, after, work)) };
  }
  function insights(answers, plan, work) {
    if (!plan.canonical) return B.insights(answers, plan, work);
    const result = B.insights(answers, plan, work).filter(item =>
      !item.title.includes('recorded opening amounts exceed') && !item.title.includes('unpriced items'));
    const totals = plan.canonical.costs, unknown = totals.opening.unknown + totals.recurring.unknown;
    if (unknown) result.unshift({ title: 'Your budget still has ' + unknown + ' unpriced items.',
      detail: 'Fill in the quotes you receive. The current totals include only your recorded amounts.', target: 'costs' });
    const ceiling = { under5: 5000, '5to15': 15000, '15to40': 40000 }[answers.budget];
    if (ceiling && totals.opening.known > ceiling) result.unshift({ title: 'Your recorded opening amounts exceed your budget range.',
      detail: 'Review your current choices and the remaining quotes before committing.', target: 'costs' });
    return result;
  }
  function vendorRows(answers, kind) {
    const snapshot = knowledge(), services = (answers.services || []).map(id => 'svc:' + (id === 'devices' ? 'laser' : id));
    const families = snapshot.records.filter(record => record.library === 'services' && services.includes(record.id)).map(record => record.body.family);
    const library = kind === 'software' ? 'technology' : kind === 'supplier' ? 'suppliers' : 'equipment';
    if (library === 'equipment') return []; // No model-level equipment endorsements in this pilot.
    if (library === 'suppliers' && !services.includes('svc:skin')) return [];
    return snapshot.records.filter(record => record.library === library && record.status === 'published' && record.reviewBy >= day() &&
      (!(record.body.fit?.families?.length) || families.length > 0 && families.every(family => record.body.fit.families.includes(family))) &&
      (!(record.body.fit?.roles?.length) || record.body.fit.roles.includes(answers.role))).map(record => ({
      id: record.id.split(':')[1], name: record.title, kind,
      source: record.body.url || record.sources[0]?.url, checked: record.verifiedAt || snapshot.createdAt || '',
      summary: record.body.summary || 'Compare the exact product, tier and workflow against your business needs.',
      price: 'Use a current written quote. No vendor price is assumed in your costs.',
      check: (record.body.questions || []).map(id => snapshot.records.find(row => row.id === id)?.body.text).filter(Boolean),
      reason: record.id === 'tech:' + answers.platform ? 'Review your existing platform first.' : 'A sourced research option to compare.',
      for: answers.services || []
    })).sort((a, b) => Number(b.id === answers.platform) - Number(a.id === answers.platform) || a.name.localeCompare(b.name));
  }
  const api = { buildSnapshot, canonical, profile, progress, prepareWork, setTaskState, safeProgress,
    costLines, priorityItem, slots, legacyModel: B };
  root.MMEngineAdapter = api;
  root.MMModel = { ...B, build, canonical, next, priorityTasks, taskReadiness, welcome, roadmap,
    costRows, costSummary, report, scenario, insights };
  if (root.MMVendor) {
    const prior = root.MMVendor;
    root.MMVendor = { ...prior, relevant: vendorRows };
  }
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window === 'object' ? window : globalThis);
