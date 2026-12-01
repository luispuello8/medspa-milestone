/* Presentation of MMGuide's planning contract. A preview and its Save use the same engine change. */
(function (root) {
  "use strict";
  const currency = (value) =>
    value == null ? "Investment undecided" : root.MMCompanionUI.money(value);
  const facts = [
    ["actualPaid", "Actually paid"],
    ["quoted", "Supplier quotes"],
    ["verifiedListed", "Verified listed prices"],
    ["estimated", "Your estimates"],
    ["committed", "Future lease payments"],
    ["unknown", "Unpriced items"],
  ];
  const balance = [
    ["left", "Left after known costs"],
    ["leftAfterEstimates", "Left after your estimates"],
  ];
  const note = (mood, words) =>
    '<div class="ember-note"><img alt="" src="/images/ember/' +
    mood +
    '.webp"><p>' +
    words +
    "</p></div>";
  function fitLabel(f) {
    if (!f) return "";
    const reasons = {
      outside: "Planned outside opening costs",
      "recorded-item": "Compare with recorded item",
      "expired-quote": "Renew supplier quote",
      unconfirmed: "Confirm listed price",
      within: "Fits known budget",
      over: "Stretches known budget",
      quote: "Supplier quote needed",
      lease: "Check lease payments",
      partial: "Only partly priced",
      stale: "Recheck listed price",
      "no-budget": "Budget undecided",
    };
    return (
      '<small class="ember-fit fit-' +
      f.state +
      '">' +
      (reasons[f.reason] || "Confirm cost") +
      "</small>"
    );
  }
  function fitDetail(fit) {
    const label = fitLabel(fit);
    if (fit?.reason === "over") {
      return label + note("thoughtful", "With this model, known opening costs would be " +
        currency(fit.over) + " over your budget. You can keep it in your vision.");
    }
    if (fit?.reason === "quote") {
      return label + note("attention", "Ask the supplier for a quote. You can keep exploring while you wait.");
    }
    return label;
  }
  function button(host, label, act, id = "") {
    return (
      '<button type="button" class="mmv-button" data-act="' +
      act +
      '" data-v="' +
      host.esc(id) +
      '">' +
      host.esc(label) +
      "</button>"
    );
  }
  function lease(host, c) {
    return (
      "<p><strong>" +
      host.esc(c.need.name || c.need.title) +
      "</strong><br>" +
      currency(c.monthly) +
      " × " +
      host.esc(c.months) +
      " months. " +
      currency(c.payments) +
      " in future payments. " +
      currency(c.total) +
      " including the first payment. " +
      (c.need.committed
        ? "Order recorded. Confirm the advertised terms against your agreement."
        : "Planned lease at advertised terms. No order recorded.") +
      "</p>"
    );
  }
  function overview(host, guide) {
    const b = guide.money;
    const labels = facts
      .map(([key, title]) => {
        const value =
          key === "unknown"
            ? String(b.kinds.unknown)
            : currency(b[key] ?? b.kinds[key]);
        return "<div><dt>" + title + "</dt><dd>" + value + "</dd></div>";
      })
      .join("");
    const edit = (n) => button(host, n.name || n.title, "plan-cost", n.id);
    const lines = [
      ...guide.shop.planning.filter((n) => !n.reconcile),
      ...b.estimates.filter((n) => !n.plan),
      ...b.estimatesOutside.filter((n) => !n.plan),
    ];
    const relief =
      b.left < 0 || b.leftAfterEstimates < 0 ? host.relief() : null;
    return (
      '<section class="c-card vm-card"><h2>Your opening investment</h2><dl class="vm-kinds">' +
      labels +
      "</dl>" +
      (b.listedToCheck
        ? "<p>Listed amounts to recheck · " +
          currency(b.listedToCheck) +
          " provisionally included in known costs.</p>"
        : "") +
      (b.spentAtList
        ? "<p>Also counted in known costs · " +
          currency(b.ordersAtList) +
          " in orders at their listed value. Payment still needs confirmation.</p>"
        : "") +
      balance
        .map(
          ([key, label]) =>
            '<p class="vm-balance">' +
            label +
            "<strong>" +
            currency(b[key]) +
            "</strong></p>",
        )
        .join("") +
      (b.estimatesOutside.length
        ? "<p>Set aside for later · " +
          currency(b.estimatedOutside) +
          " in estimates outside opening costs.</p>"
        : "") +
      b.commitments.map((c) => lease(host, c)).join("") +
      "</section>" +
      (lines.length
        ? '<section class="c-card vm-card"><h2>Equipment you’re planning</h2>' +
          lines.map(edit).join("") +
          "</section>"
        : "") +
      (guide.shop.reconcile.length
        ? '<section class="c-card vm-card"><h2>Match your earlier entries</h2>' +
          guide.shop.reconcile
            .map((r) => button(host, r.subject.name, "plan-match", r.id))
            .join("") +
          "</section>"
        : "") +
      (relief
        ? '<section class="c-card vm-card"><h2>Keep the vision within reach</h2>' +
          note(
            "thoughtful",
            (relief.over
              ? "Known costs are " +
                currency(relief.over) +
                " over your investment. "
              : "Known costs fit within your investment. ") +
              "Including your estimates, the gap is " +
              currency(relief.overWithEstimates) +
              ".",
          ) +
          "<p>You can keep every choice. Covering today’s known costs would take " +
          currency(relief.toCoverKnown) +
          ".</p>" +
          button(host, "Review investment", "plan-capital") +
          button(host, "Compare equipment", "tab", "build") +
          relief.later
            .map((o) =>
              button(
                host,
                "Explore moving " +
                  o.name +
                  " to later · frees " +
                  currency(o.frees),
                "plan-later",
                o.service,
              ),
            )
            .join("") +
          "</section>"
        : "")
    );
  }
  function preview(host, title, change, done) {
    const look = host.preview(change),
      snapshot = host.revision(),
      e = host.esc;
    const fields = [
      ...facts,
      ["ordersAtList", "Orders at listed value"],
      ["listedToCheck", "Listed amounts to recheck"],
      ...balance,
      ["monthly", "Monthly plan"],
      ["estimatedOutside", "Estimates outside opening"],
    ];
    const important = ([key]) =>
      balance.some(([b]) => b === key) ||
      JSON.stringify(look.before[key]) !== JSON.stringify(look.after[key]);
    const table = (list) =>
      '<table class="vm-table"><thead><tr><th>Impact</th><th>Now</th><th>With change</th></tr></thead><tbody>' +
      list
        .map(([key, label]) => {
          const display = (v) =>
            key === "unknown" ? String(v.length) : currency(v);
          return (
            '<tr><th scope="row">' +
            label +
            "</th><td>" +
            display(look.before[key]) +
            "</td><td>" +
            display(look.after[key]) +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table>";
    const unresolved = [
      ...look.after.notResearched,
      ...look.unresolved.requirements,
      ...look.unresolved.unknown,
    ];
    const sheet = host.openSheet(
      "Preview change",
      '<div class="vm-card"><p class="mmv-kicker">Preview change</p><h2>' +
        e(title) +
        "</h2>" +
        table(fields.filter(important)) +
        '<details class="vm-breakdown"><summary>Full breakdown</summary>' +
        table(fields.filter((x) => !important(x))) +
        "</details>" +
        (unresolved.length
          ? "<p>Still to confirm · " +
            unresolved.map((x) => e(x.title)).join(", ") +
            "</p>"
          : "") +
        '<button class="mmv-primary" type="button" data-confirm-cost>Save this change</button> ' +
        button(host, "Keep as is", "close") +
        "</div>",
      true,
    );
    sheet
      .querySelector("[data-confirm-cost]")
      .addEventListener("click", function () {
        if (snapshot !== host.revision() || !host.canWrite()) {
          host.toast("Your plan changed. Reload to review the latest amounts.");
          return;
        }
        this.disabled = true;
        host.change(change);
        host.closeThen(sheet, () => {
          host.refresh();
          if (done) done();
        });
      });
  }
  const amountField = (label, name, value, required = false) =>
    "<label>" +
    label +
    '<input name="' +
    name +
    '" type="number" inputmode="decimal" min="0" max="10000000" step=".01" value="' +
    (value == null ? "" : value) +
    '"' +
    (required ? " required" : "") +
    "></label>";
  function investment(host, onSave) {
    const b = host.guide().money;
    const sheet = host.openSheet(
      "Available investment",
      '<form class="vm-card vm-form"><h2>What can you invest?</h2>' +
        amountField("Available investment ($)", "capital", b.capital) +
        '<button class="mmv-primary">Preview investment</button>' +
        button(host, "Cancel", "close") +
        "</form>",
    );
    sheet.querySelector("form").onsubmit = (ev) => {
      ev.preventDefault();
      const value = ev.target.elements.capital.value;
      preview(
        host,
        "Update available investment",
        (p) => host.G.setCapital(p, value === "" ? null : Number(value)),
        () => host.closeThen(sheet, () => { if (onSave) onSave(); }),
      );
    };
  }
  function planning(host, id, onSave) {
    const get = () => {
      const shop = host.guide().shop;
      return [...shop.planning, ...shop.needs].find((n) => n.id === id);
    };
    const n = get();
    if (!n) return;
    const b = n.buy || {},
      e = host.esc;
    // An ownership, quote or order belongs to its item. Exploring a replacement must preserve it.
    if (n.fromAnswers || b.status === "owned") {
      host.openSheet(
        n.title,
        '<div class="vm-card"><h2>' +
          e(n.name || n.title) +
          "</h2><p>Already yours. No new purchase is counted for this item.</p>" +
          button(host, "Done", "close") +
          "</div>",
      );
      return;
    }
    const protectedItem =
      n.committed ||
      n.fromAnswers ||
      b.status === "owned" ||
      b.quote != null ||
      b.paid != null;
    const productField =
      n.plan && !protectedItem
        ? '<label>Equipment or supplier model<input maxlength="80" name="model" value="' +
          e(b.name || "") +
          '" placeholder="Your own equipment"></label>'
        : "";
    const quote =
      !n.committed && b.status !== "owned" && !n.fromAnswers
        ? "<fieldset><legend>Supplier quote</legend>" +
          amountField("Quoted total ($)", "quote", b.quote) +
          '<label>Valid through<input type="date" name="until" value="' +
          e(b.validUntil || "") +
          '"></label></fieldset>'
        : "";
    const sheet = host.openSheet(
      n.title,
      '<form class="vm-card vm-form"><p class="mmv-kicker">Equipment planning</p><h2>' +
        e(n.name || n.title) +
        "</h2>" +
        (n.plan ? note("thoughtful", e(n.why)) : "") +
        (n.quoteExpired
          ? note(
              "attention",
              "This quote expired. Ask the supplier for a current amount.",
            )
          : "") +
        (n.cost.lease ? lease(host, { ...n.cost.lease, need: n }) : "") +
        productField +
        (n.plan && !protectedItem
          ? '<label class="vm-check"><input type="checkbox" name="owned"> I already own this equipment</label>'
          : "") +
        amountField("Your preliminary estimate ($)", "estimate", b.estimate) +
        quote +
        '<button class="mmv-primary">Preview changes</button>' +
        (n.plan && n.intent && n.intent !== "open"
          ? '<button class="mmv-button" type="submit" value="open">Preview opening with this</button>'
          : "") +
        button(host, "Cancel", "close") +
        "</form>",
      true,
    );
    const form = sheet.querySelector("form"),
      owns = form.elements.owned;
    if (owns)
      owns.onchange = () => {
        form.querySelector("fieldset").disabled = owns.checked;
        form.elements.model.required = owns.checked;
      };
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const f = form.elements,
        patch = {},
        number = (el) => (el.value === "" ? null : Number(el.value));
      if (number(f.estimate) !== (b.estimate ?? null))
        patch.estimate = number(f.estimate);
      if (
        f.model &&
        f.model.value.trim() &&
        f.model.value.trim() !== (b.name || "")
      ) {
        patch.product = "other";
        patch.name = f.model.value.trim();
      }
      if (owns?.checked) patch.status = "owned";
      if (f.quote && !owns?.checked) {
        if (f.quote.value !== "" && number(f.quote) !== b.quote)
          patch.quote = number(f.quote);
        if (b.quote != null && f.quote.value === "") {
          host.toast(
            "Keep the recorded quote or enter an updated supplier amount.",
          );
          return;
        }
        if (f.until.value && f.quote.value === "") {
          host.toast("Add the supplier quote before its expiration date.");
          return;
        }
        if (f.until.value !== (b.validUntil || ""))
          patch.validUntil = f.until.value;
      }
      const include = ev.submitter?.value === "open";
      if (!include && !Object.keys(patch).length) {
        host.toast("Your entries are already saved.");
        return;
      }
      const change = (p) => {
        if (include)
          p = host.G[
            n.subject.kind === "treatment" ? "setTreatmentIntent" : "setIntent"
          ](p, host.knowledge, n.subject.id, "open", host.today());
        // MMGuide invalidates an old item's quote when its model changes. Apply a new quote to the new item.
        const { product, name, ...amounts } = patch;
        if (product)
          p = host.G.setBuy(
            p,
            host.knowledge,
            id,
            { product, name },
            host.today(),
          );
        return Object.keys(amounts).length
          ? host.G.setBuy(p, host.knowledge, id, amounts, host.today())
          : p;
      };
      preview(
        host,
        include
          ? "Open with " + n.subject.name
          : patch.name || n.name || n.title,
        change,
        () =>
          host.closeThen(sheet, () => {
            host.refresh();
            if (onSave) onSave();
          }),
      );
    };
  }
  function match(host, id) {
    const r = host.guide().shop.reconcile.find((x) => x.id === id);
    if (!r) return;
    const e = host.esc;
    const sheet = host.openSheet(
      "Match your earlier entry",
      '<div class="vm-card"><h2>' +
        e(r.subject.name) +
        "</h2><p>Place your saved entry on the researched item it belongs to.</p>" +
        r.options
          .map(
            (o) =>
              '<button type="button" class="mmv-button" data-match="' +
              e(o.need) +
              '" ' +
              (o.occupied ? "disabled" : "") +
              ">" +
              e(o.title) +
              (o.occupied ? " · Already has an entry" : "") +
              "</button>",
          )
          .join("") +
        (!r.stands
          ? '<button type="button" class="mmv-button" data-aside>Keep entry aside</button>'
          : "") +
        "</div>",
    );
    sheet.onclick = (ev) => {
      const b = ev.target.closest("[data-match],[data-aside]");
      if (!b || b.disabled) return;
      preview(
        host,
        b.textContent,
        (p) =>
          host.G.reconcile(
            p,
            host.knowledge,
            id,
            b.dataset.match ? { to: b.dataset.match } : { aside: true },
            host.today(),
          ),
        () => host.close(),
      );
    };
  }
  root.MMVisionMoney = {
    fitLabel,
    fitDetail,
    overview,
    planning,
    investment,
    preview,
    match,
    lease,
    note,
  };
})(window);
