/* Presentation only. MMGuide supplies opening eligibility, contribution and break-even. */
(function (root) {
  "use strict";

  function render(visit, esc, currency, hasVision) {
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
      return '<li><div><strong>' + esc(item.name) + '</strong><span>' + amount(item.perVisit) +
        ' per visit' + (item.visits > 1 ? ' · series of ' + esc(item.visits) : '') +
        '</span>' + (number(item.supplies) ? '<span>Supplies ' + amount(item.supplies) + '</span>' : '') +
        '</div><div class="om-contribution"><strong>' + amount(item.leaves) +
        '</strong><span>' + (number(item.leaves) ? 'toward fixed costs' : 'supply cost per visit') + '</span></div></li>';
    }

    function fieldsToCheck() {
      const entries = (visit.sharpen || []).filter(item => item.label && item.kind !== 'mix');
      return entries.length ? '<div class="om-gaps"><strong>What to fill in</strong><ul>' +
        entries.map(item => '<li>' + esc(item.label) + '</li>').join('') + '</ul></div>' : '';
    }

    const reasons = {considering: 'Considering', later: 'For later', unpriced: 'Price needed', 'missing-product': 'Review product'};
    const outside = visit.excluded || [];
    const exclusions = outside.length ? '<details class="om-outside"><summary>Outside this projection (' + outside.length +
      ')</summary><ul>' + outside.map(item => '<li><span>' + esc(item.name) + '</span><small>' +
      esc(reasons[item.reason] || 'Review in My Menu') + '</small></li>').join('') + '</ul></details>' : '';
    const ready = visit.state === 'ready';
    const fixed = number(visit.fixedMonthly) ? '<p class="om-basis">' + amount(visit.fixedMonthly) + ' in known fixed costs per month</p>' : '';
    const body = ready ? breakEven() + fixed + '<ul class="om-treatments">' + visit.treatments.map(treatment).join('') +
      '</ul>' + fieldsToCheck() : '<p class="om-message">' + esc(visit.message) + '</p>' +
        (visit.state === 'incomplete' ? fieldsToCheck() : '');
    return '<section class="om-projection" aria-labelledby="om-heading"><header><p class="om-origin">From My Menu</p>' +
      '<h2 id="om-heading">Opening break-even</h2></header><div class="om-body">' + body +
      (ready || visit.state === 'incomplete' ? exclusions : '') +
      menuLink + '</div></section>';
  }

  root.MMOpeningMoney = {render};
})(typeof window === 'undefined' ? globalThis : window);
