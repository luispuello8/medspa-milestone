/* Presentation only. MMGuide supplies opening eligibility, contribution and break-even. */
(function (root) {
  "use strict";

  function render(visit, esc, currency, hasVision, inline = false, nextStep = '', estimates = {}) {
    const menuLink = hasVision
      ? '<button type="button" class="om-link" data-act="tab" data-v="myMenu">Open My Menu</button>'
      : '<button type="button" class="om-link" data-act="tab" data-v="services">Choose opening services</button>';
    const number = value => typeof value === "number" && Number.isFinite(value);
    const amount = value => number(value) ? currency(value) : "Amount needed";

    function breakEven() {
      if (visit.mix) {
        const weekly = visit.mix.breakEvenPerWeek;
        const average = number(visit.mix.perVisit)
          ? '<p class="om-basis">Your expected visits average ' + amount(visit.mix.perVisit) + ' in revenue per visit.</p>' : '';
        return (number(weekly)
          ? result(weekly, weekly === 1 ? 'visit per week' : 'visits per week', 'With your expected mix of visits')
          : visit.fixedMonthly > 0 && number(visit.mix.leaves) && visit.mix.leaves <= 0
            ? '<p class="om-note">At these prices, your expected visits leave nothing toward monthly fixed costs.</p>'
            : '<p class="om-note">Your expected mix does not yet give a break-even figure.</p>') + average;
      }
      if (!visit.range) {
        if (visit.fixedMonthly === 0) return '<p class="om-note">You have entered $0 in fixed monthly costs.</p>';
        if (visit.fixedMonthly > 0 && visit.treatments.length && visit.treatments.every(item => number(item.leaves) && item.leaves <= 0)) {
          return '<p class="om-note">At these prices, none of your opening treatments leaves money toward monthly fixed costs.</p>';
        }
        return '<p class="om-note">Your break-even range will appear once there are enough cost details.</p>';
      }
      const bounds = [visit.range.low, visit.range.high].filter(Boolean);
      const counts = bounds.map(item => item.visitsPerWeek).filter(number).sort((a, b) => a - b);
      if (!counts.length) return '<p class="om-note">The current treatment margins do not cover your fixed costs.</p>';
      const last = counts[counts.length - 1];
      const unbounded = visit.fixedMonthly > 0 && visit.treatments.some(item => number(item.leaves) && item.leaves <= 0);
      const displayed = unbounded ? "From " + counts[0] : last === counts[0] ? String(last) : counts[0] + "–" + last;
      const basis = unbounded ? "Some treatments leave nothing toward fixed costs." : "Based on the treatments with known supply costs";
      const seen = new Set();
      const examples = [visit.range.high, visit.range.low].filter(Boolean).flatMap(bound => {
        const item = visit.treatments.find(row => row.id === bound.treatmentId);
        if (!item || seen.has(item.id)) return [];
        seen.add(item.id);
        const weekly = bound.visitsPerWeek;
        const detail = number(weekly) ? esc(weekly) + (weekly === 1 ? ' visit a week' : ' visits a week') :
          number(item.leaves) && item.leaves <= 0 ? 'Cannot cover fixed costs on its own' : '';
        if (!detail) return [];
        return ['<li><strong>' + esc(item.name) + '</strong><span>' + detail + '</span></li>'];
      });
      const explanation = examples.length ? '<details class="om-why"><summary>How this range works</summary>' +
        '<p>If every visit were the same treatment, here is what it would take to cover your known fixed costs.</p><ul>' +
        examples.join('') + '</ul></details>' : '';
      return result(displayed, last === 1 && !unbounded ? "visit per week" : "visits per week", basis) + explanation;
    }

    function result(value, units, caption) {
      return '<div class="om-result"><p><strong>' + esc(value) + '</strong> ' + esc(units) + '</p><small>' + esc(caption) + '</small></div>';
    }

    function treatment(item) {
      const estimate = estimates?.[item.id];
      if ((inline || estimate) && !number(item.supplies)) {
        const preview = estimate ? '<p class="om-preview"><strong>'+amount(estimate.afterProducts)+
          ' after estimated skincare</strong><span>'+amount(estimate.amount)+' per facial for skincare only. Device supplies and disposables are extra.</span>'+
          '<a target="_blank" rel="noopener noreferrer" href="'+esc(estimate.sourceUrl)+'">'+esc(estimate.label)+'</a> · '+esc(estimate.checkedOn)+'</p>' : '';
        return '<li class="om-missing"><div><strong>'+esc(item.name)+'</strong><span>' +amount(item.perVisit)+' price</span></div>'+preview+(inline ?
          '<form class="om-supply" data-offer="'+esc(item.id)+'"><label>Supply cost per visit ($)<input type="number" name="supply" min="0" max="100000" step=".01" inputmode="decimal" placeholder="Your total" required aria-label="'+esc('Supply cost per visit for '+item.name)+'"></label><button>Save</button></form>' : '')+'</li>';
      }
      if (number(item.leaves)) {
        const unit = item.serviceId === 'skin' ? 'facial' : 'visit';
        const price = amount(item.perVisit);
        const series = item.visits > 1 ? ' · series of ' + esc(item.visits) : '';
        const contribution = '<strong>' + amount(item.leaves) + '</strong>';
        const explanation = item.leaves < 0
          ? 'Supplies exceed the ' + price + ' visit price. Contribution toward fixed costs is ' + contribution + '.'
          : 'Each ' + price + ' ' + unit + ' leaves ' + contribution + ' toward your fixed costs.';
        return '<li class="om-known"><div><strong>' + esc(item.name) + '</strong><span>' + price + ' price · ' +
          amount(item.supplies) + ' supplies per visit' + series + '</span></div><p class="om-contribution" data-result-for="' +
          esc(item.id) + '" tabindex="-1">' + explanation + '</p></li>';
      }
      return '<li><div><strong>' + esc(item.name) + '</strong><span>' + amount(item.perVisit) +
        ' price' + (item.visits > 1 ? ' · series of ' + esc(item.visits) : '') +
        '</span>' + (number(item.supplies) ? '<span>− ' + amount(item.supplies) + ' supplies</span>' : '<button class="om-link" data-act="opening-visits" data-offer="'+esc(item.id)+'">Missing supply cost · + Add to sharpen</button>') +
        '</div><div class="om-contribution" data-result-for="'+esc(item.id)+'" tabindex="-1" aria-label="'+esc(item.name+' · '+amount(item.leaves)+' toward fixed costs')+'"><strong>' + amount(item.leaves) +
        '</strong><span>' + (number(item.leaves) ? 'toward fixed costs' : 'supply cost per visit') + '</span></div></li>';
    }

    function fieldsToCheck() {
      const entries = (visit.sharpen || []).filter(item => item.label && item.kind !== 'mix');
      return entries.length ? '<div class="om-gaps"><strong>What to fill in</strong><ul>' +
        entries.map(item => '<li>' + esc(item.kind === 'supply-cost' ? 'Supply cost for ' + item.label : item.kind === 'no-margin' ? 'Review price and supplies for ' + item.label : item.label) + '</li>').join('') + '</ul></div>' : '';
    }

    const reasons = {considering: 'Considering', later: 'For later', draft: 'Draft', 'not-in-vision': 'Outside your vision', unpriced: 'Price or duration needed', 'missing-product': 'Review product'};
    const outside = visit.excluded || [];
    const exclusions = outside.length ? '<details class="om-outside"><summary>Outside this projection (' + outside.length +
      ')</summary><ul>' + outside.map(item => '<li><span>' + esc(item.name) + '</span><small>' +
      esc(reasons[item.reason] || 'Review in My Menu') + '</small></li>').join('') + '</ul></details>' : '';
    const ready = visit.state === 'ready';
    const fixed = number(visit.fixedMonthly) ? '<p class="om-basis">' + amount(visit.fixedMonthly) + ' in known fixed costs per month' +
      (visit.fixedComplete === false ? '. Your break-even may rise as you add the remaining bills.' : '') + '</p>' : '';
    const rows = visit.treatments || [];
    const ordered = [...rows.filter(item => number(item.leaves)), ...rows.filter(item => !number(item.leaves))];
    const mixButton = '<button type="button" class="om-edit" data-act="opening-visits">Edit visit mix and supply costs</button>';
    const body = ready ? '<ul class="om-treatments">' + ordered.map(treatment).join('') +
      '</ul>'+nextStep+'<details class="om-overhead"'+(visit.range || visit.mix ? ' open' : '')+'><summary>Weekly break-even</summary>'+breakEven()+fixed+fieldsToCheck()+mixButton+'</details>' : '<p class="om-message">' + esc(visit.state === 'editing' ? 'Menu unlocked — lock your opening menu to refresh projections' : visit.message) + '</p>' +
        (visit.state === 'incomplete' ? nextStep + fieldsToCheck() : '');
    return '<section class="om-projection" aria-labelledby="om-heading"><header><p class="om-origin">From My Menu</p>' +
      '<h2 id="om-heading" tabindex="-1">What each visit leaves</h2></header><div class="om-body">' + body +
      (ready || visit.state === 'incomplete' ? exclusions : '') +
      '<div class="om-actions">' + menuLink + '</div></div></section>';
  }

  function edit(host) {
    const g = host.guide(), visit = g.money.visit;
    if (!host.canWrite() || visit.state !== 'ready') return;
    const entries = host.openingVisitEntries();
    const excluded = new Set(visit.excluded.map(item => item.id));
    const offers = g.vision.offerings.filter(item => !excluded.has(item.id));
    function field(name, label, value, max, step) {
      return '<label>' + label + '<input type="number" min="0" max="' + max + '" step="' + step +
        '" inputmode="' + (step === 1 ? 'numeric' : 'decimal') + '" name="' + name + '" value="' + host.esc(value ?? '') + '"></label>';
    }
    const rows = offers.map(item => {
      const treatment = visit.treatments.find(row => row.id === item.id);
      const addon = item.kind === 'enhancement';
      const series = item.kind === 'package' || treatment?.visits > 1;
      return '<fieldset><legend>' + host.esc(item.label) + '</legend>' +
        field('sales:' + item.id, addon ? 'Add-ons sold' : series ? 'Packages sold' : 'Visits', entries.sales[item.id], 9999, 1) +
        field('cost:' + item.id, addon ? 'Supply cost per add-on ($)' : 'Supply cost per visit ($)', entries.supplies[item.id] ?? treatment?.supplies, 100000, 0.01) + '</fieldset>';
    }).join('');
    const sheet = host.openSheet('Visit mix and supply costs', '<form class="om-inputs"><h2>Visit mix and supply costs</h2>' +
      '<p>Leave sales blank for the range. Enter the visits or packages you expect for a personal estimate.</p><label>My expected sales per <select name="period"><option value="week"'+(entries.period==='week'?' selected':'')+'>Week</option><option value="month"'+(entries.period!=='week'?' selected':'')+'>Month</option></select></label>' +
      rows + '<button class="mmv-primary" type="submit">Save my numbers</button><button type="button" class="om-link" data-act="close">Cancel</button></form>', true);
    sheet.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const inputs = event.currentTarget.elements;
      const updates = offers.map(item => {
        const sales = inputs.namedItem('sales:' + item.id), cost = inputs.namedItem('cost:' + item.id);
        const row = {id: item.id};
        if (sales.value !== sales.defaultValue) row.sales = sales.valueAsNumber || 0;
        if (cost.value !== cost.defaultValue) row.cost = cost.value;
        return row;
      }).filter(row => 'sales' in row || 'cost' in row);
      if (updates.length || entries.period!==inputs.period.value) host.saveOpeningVisitEntries(updates,inputs.period.value);
      host.closeThen(sheet, host.refresh);
    };
  }

  root.MMOpeningMoney = {render, edit};
})(typeof window === 'undefined' ? globalThis : window);
