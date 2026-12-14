/* Presentation only. Selection and prioritization belong to MMGuide. */
(function (root) {
  "use strict";
  function nudge(host, id, text) {
    if (host.recall("ember:" + id)) return "";
    return (
      // Build 256 (the founder: "too big here, I need this way smaller"): a slim tip, small Ember, a quiet × to dismiss.
      '<aside class="ember-note ember-note--slim"><img src="/images/ember/default.svg" alt=""><p>' +
      host.esc(text) +
      '</p><button type="button" class="mmv-text ember-note-x" data-v-action="dismiss-tip" data-v-id="' +
      host.esc(id) +
      '" aria-label="Dismiss this tip">×</button></aside>'
    );
  }
  function shortfall(facts, money) {
    if (facts.estimated > 0 && facts.overWithEstimates > 0) {
      return "With your estimates, opening costs are " + money(facts.overWithEstimates) + " over your budget.";
    }
    return "Known opening costs are " + money(facts.over) + " over your budget.";
  }

  function transition(host, summary, guide) {
    const { e, money, source, action } = root.MMCompanionUI.create(host);
    const step = summary.step;
    let title = "", detail = "", link = "";
    if (step) {
      const f = step.facts;
      switch (step.reason) {
        case "quote-needed":
        case "quote-expired": {
          const renewal = step.reason === "quote-expired";
          title = "Request " + (renewal ? "an updated " : "a ") + f.name + " quote from " + f.vendor + ".";
          if (f.estimate != null) detail = f.title + " · Your estimate is " + money(f.estimate) + ".";
          const group = guide.vision.preferences.find(group => group.need === step.resolve.need);
          const brand = group?.brands.find(brand => brand.systems.some(model => model.id === step.resolve.product));
          link = source(brand?.source, "Visit " + f.vendor);
          break;
        }
        case "model-stretches":
          title = "Review how " + f.name + " fits your budget.";
          detail = "With this model, known opening costs would be " + money(f.over) + " over your budget.";
          link = action("See model details", "model-detail", step.resolve.need + "|" + step.resolve.product, {text:true});
          break;
        case "budget-shortfall":
          title = "Review your opening budget.";
          detail = shortfall(f, money);
          link = action("View my money", "view-money", "", {text:true});
          break;
        case "no-budget":
          title = "Set an opening budget to see how your choices fit.";
          link = action("View my money", "view-money", "", {text:true});
          break;
      }
    }
    const questions = summary.unresolved.filter(item => summary.mustShow.includes(item.id) && item.id !== step?.id);
    const scopes = questions.filter(item => item.reason === "scope-unconfirmed");
    const budget = questions.find(item => item.reason === "budget-shortfall");
    const nextStep = title ? '<section class="mmc-step"><h2>One next step</h2><p>' + e(title) +
      '</p>' + (detail ? '<p class="mmc-detail">' + e(detail) + '</p>' : '') + link + '</section>' : "";
    const scopeList = scopes.length ? '<section class="mmc-pending"><h2>Does your license cover ' +
      (scopes.length === 1 ? 'this service' : 'these services') + ' in your state?</h2><ul>' +
      scopes.map(item => '<li>' + e(item.facts.name) + '</li>').join('') + '</ul></section>' : "";
    const budgetNote = budget ? '<section class="mmc-pending"><h2>Opening budget</h2><p>' +
      e(shortfall(budget.facts, money)) + '</p></section>' : "";
    return nextStep + scopeList + budgetNote;
  }
  // Store first-use guidance with device preferences, outside the founder's plan.
  function learned(host, key) {
    return String(host.recall("setup:hints") || "").split(" ").includes(key);
  }
  function learn(host, key) {
    if (!learned(host, key)) {
      host.keep("setup:hints", [host.recall("setup:hints"), key].filter(Boolean).join(" "));
    }
  }
  function controlHint(host, key, copy, button, anchor) {
    if (!button || !anchor || !host.canWrite() || learned(host, key)) return;
    const hint = document.createElement("p");
    hint.className = "mm-control-hint";
    const message = document.createElement("span");
    message.id = "mm-hint-" + key;
    message.textContent = copy;
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.textContent = "Got it";
    dismiss.setAttribute("aria-label", "Dismiss tip: " + copy);
    dismiss.onclick = () => {
      learn(host, key);
      button.removeAttribute("aria-describedby");
      hint.remove();
      button.focus({ preventScroll: true });
    };
    hint.append(message, dismiss);
    button.setAttribute("aria-describedby", message.id);
    anchor.before(hint);
  }
  root.MMEmber = { nudge, transition, learned, learn, controlHint };
})(window);
