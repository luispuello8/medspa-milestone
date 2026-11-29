(function (root) {
  "use strict";

  const esc = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));

  // An example deliberately leaves jurisdiction and professional role unresolved.
  const starter = () => ({
    blocker: "unsure", stage: "planning", services: ["skin"], region: "undecided",
    role: "unsure", foundation: "new", location: "looking", team: "solo", owned: [],
    suppliers: "new", digital: [], email: "unsure", budget: "unsure", target: ""
  });

  function button(label, action, value = "", kind = "primary") {
    const className = kind === "link" ? "linkbtn" : kind === "secondary" ? "btn secondary" : "btn";
    return `<button type="button" class="${className}" data-action="${esc(action)}" data-value="${esc(value)}">${esc(label)}</button>`;
  }

  const icons = {
    business: "M4 7h16v13H4z M8 7V4h8v3 M4 12h16",
    location: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z M9 10h6m-3-3v6",
    room: "M4 5v14m0-8h16v8m-16-3h16",
    suppliers: "m3 7 9-4 9 4-9 4-9-4m0 0v10l9 4 9-4V7M12 11v10",
    digital: "M3 4h18v13H3z M1 21h22m-13-4v4m4-4v4",
    costs: "M3 5h18v15H3z M3 10h18m-6 5h3",
    opening: "M5 2h10l4 4v16H5z M15 2v5h4M8 11h8m-8 4h8",
    check: "m5 12 4 4L19 6",
    chevron: "m8 10 4 4 4-4",
    email: "M3 5h18v14H3z m0-14 9 8 9-8",
    globe: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3c4 4 4 14 0 18-4-4-4-14 0-18"
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.business}"/></svg>`;
  }

  function milestones(answers, plan, work, model) {
    if (model.roadmap) return model.roadmap(answers, plan, work, 3);
    const task = model.next(plan, work);
    const step = model.welcome(answers, plan, work).next;
    return task && step ? [{ task, step, available: true, eligible: true, blockedBy: [], status: "current" }] : [];
  }

  function path(context, welcome, completedAssessment = false) {
    const all = milestones(context.a, context.p, context.w, context.M);
    const steps = completedAssessment && !context.sample ? all.slice(0,1) : all;
    if (!steps.length) {
      if (welcome.guideExhausted) {
        return `<div class="welcome-finished">${icon("check")}<h2>Your wider plan is ready to explore.</h2><p>Your remaining decisions are in the full plan, including cost planning for when you are ready. They stay open until you review them.</p>${button("Explore my full plan", "guide-explore")}</div>`;
      }
      return `<div class="welcome-finished">${icon("check")}<h2>Your recorded steps are up to date.</h2><p>You can review your decisions and any outside confirmations in your full plan.</p>${button("Review my plan", "guide-explore")}</div>`;
    }

    return `<ol class="welcome-path" aria-label="Your recommended roadmap">${steps.map((row, index) => {
      const current = index === 0;
      const step = row.step;
      const blockedBy = row.blockedBy || [];
      const reason = step.why || (current && welcome.next ? welcome.next.why : "");
      if (current) {
        // Finishing the assessment delivers a plan. Clarifying an undecided
        // answer belongs to a task the owner deliberately chooses afterwards.
        const action = completedAssessment
          ? context.sample ? button("Explore this example", "guide-explore") : button("Open my action plan", "guide-explore")
          : button(step.primaryLabel || welcome.primaryLabel || "Start this step", "guide-task", row.task.id);
        const explanation = completedAssessment && row.task.id === "region"
          ? "Your state is still open. Explore your plan now and choose a location when you are ready."
          : completedAssessment && row.task.id === "services"
            ? "Your services are still open. Explore your plan now and add your choices when you are ready."
            : reason;
        return `<li class="welcome-path-step is-next"><span class="path-node">${icon(row.task.area)}</span><div class="path-current"><span class="path-label">${completedAssessment ? "Your first priority" : "Start here"}</span><h2>${esc(step.title)}</h2>${explanation ? `<p class="path-reason">${esc(explanation)}</p>` : ""}${action}<span class="path-caption">${completedAssessment ? "Your plan is ready. No more questions to get started." : "One useful step. The rest is here when you need it."}</span></div></li>`;
      }
      return `<li class="welcome-path-step is-upcoming"><span class="path-node">${icon(row.task.area)}</span><details class="path-preview"><summary><span><span class="path-label">${index === 1 ? "Next" : "Then"}</span><strong>${esc(step.title)}</strong></span>${icon("chevron")}</summary><div class="path-detail"><p>${esc(reason || step.action)}</p>${blockedBy.length ? `<p class="path-dependency">First, ${esc(blockedBy.map(item => item.title).join(" and "))}.</p>` : ""}${button(blockedBy.length ? "See what this involves" : "Choose this step", "guide-task", row.task.id, "link")}</div></details></li>`;
    }).join("")}</ol>`;
  }

  function assets(welcome) {
    if (!welcome.assets.length) return "";
    const chip = item => `<span class="welcome-chip">${icon("check")}${esc(item)}</span>`;
    return `<section class="welcome-assets" aria-label="What you already have"><h2>Already in place</h2><div class="welcome-chips">${welcome.assets.slice(0, 3).map(chip).join("")}</div>${welcome.assets.length > 3 ? `<details class="welcome-more"><summary>See ${welcome.assets.length - 3} more</summary><div class="welcome-chips">${welcome.assets.slice(3).map(chip).join("")}</div></details>` : ""}</section>`;
  }

  function recognition(context, welcome) {
    if (context.sample) return "Explore a sample skincare practice, then build a plan around your own decisions.";
    if (context.a.stage === "operating") return "Your plan builds on the practice you already have. Here is where to focus next.";
    if (welcome.assets.length) return "Your plan builds on the progress you shared. Start with one clear priority.";
    if (context.a.region === "undecided" || (context.a.services || []).includes("unsure")) {
      return "You can start while some details are still undecided. Your plan keeps those decisions open.";
    }
    return "Your choices are organized into a clear path. Here is the first step to focus on.";
  }

  function review(context, welcome) {
    const profile = [welcome.stage, welcome.location, welcome.services].filter(Boolean);
    return `<details class="welcome-review"><summary><span>${icon("check")}What your plan is based on</span>${icon("chevron")}</summary><div class="welcome-review-content"><p>${esc(context.sample ? "This example has its own answers. Your personal progress stays separate." : welcome.recognition || welcome.scopeNote)}</p><p class="welcome-profile-line">${profile.map(esc).join('<span aria-hidden="true"> · </span>')}</p>${assets(welcome)}</div></details>`;
  }

  function technology(context) {
    const { a, M, V } = context;
    const digital = Array.isArray(a.digital) ? a.digital : [];
    const items = [];

    if (digital.includes("email")) {
      items.push({ icon: "email", title: "Your email service", state: "Already in place", detail: "Keep it in your plan and review any remaining setup." });
    } else if (a.email === "google" || a.email === "microsoft") {
      items.push({ icon: "email", title: a.email === "google" ? "Google Workspace" : "Microsoft 365", state: "Option to compare", detail: "Based on the service you know. Confirm the plan and requirements." });
    } else {
      items.push({ icon: "email", title: "Business email", state: "Decision to make", detail: "Compare your needs before choosing a provider." });
    }

    if (digital.includes("booking")) {
      const named = a.platform && a.platform !== "unsure" && a.platform !== "other";
      items.push({ icon: "digital", title: named ? M.label("platform", a.platform) : "Your booking system", state: "Already in use", detail: "Start with what you have. Review its exact plan and remaining needs." });
    } else {
      const names = V ? V.relevant(a, "software").slice(0, 3).map(item => item.name) : [];
      items.push({ icon: "digital", title: "Booking and practice tools", state: "Options to compare", detail: names.length ? `${names.join(", ")}. Confirm suitability and exact capabilities before choosing.` : "Choose after clarifying the jobs your system needs to do." });
    }

    items.push(digital.includes("domain")
      ? { icon: "globe", title: "Your domain", state: "Already in place", detail: "Keep your existing domain in the plan." }
      : { icon: "globe", title: "Your domain and website", state: "Decision to make", detail: "Confirm what you need before buying hosting or another subscription." });

    return `<details class="welcome-tools"><summary><span>${icon("digital")}Your technology starting point</span>${icon("chevron")}</summary><div class="welcome-tool-list">${items.map(item => `<div class="welcome-tool"><span class="welcome-tool-icon">${icon(item.icon)}</span><div><span class="tool-state">${esc(item.state)}</span><h3>${esc(item.title)}</h3><p>${esc(item.detail)}</p></div></div>`).join("")}</div><p class="welcome-tool-note">This records your choices and comparison options. It does not connect to these services.</p>${button("Review my technology", "nav", "digital", "link")}</details>`;
  }

  function options(context, returning) {
    if (context.sample) {
      return `<div class="welcome-options sample-options">${button(context.hasPersonalProgress ? "Return to my answers or plan" : "Make my own plan", context.hasPersonalProgress ? "return-personal" : "personalize", "", "secondary")}${button("Explore the full example", "guide-explore", "", "link")}<p class="welcome-storage">${context.hasPersonalProgress ? "Your own answers are kept separately." : "You can personalize your own plan whenever you are ready."}</p></div>`;
    }

    if(!returning){return `<section class="welcome-save lean-save" id="welcome-save-slot"><div><h2>Keep your personalized plan.</h2><p>${context.email?"Get a private email link to reopen your plan on another device.":"Download your report and keep exploring. You can also save online when the service is available."}</p></div>${context.email?`<div id="welcome-inline-access"></div>`:""}${context.email?button("Continue without email","guide-explore","","link"):""}<p class="welcome-storage">${context.storageAvailable===false?"Browser storage is unavailable. Download your report before leaving.":"Without online saving, your progress stays in this browser."}</p><div class="welcome-utilities">${button("Download my report","download","","link")}${button("Edit my answers","edit","","link")}</div></section>`;}
    const save = context.email
      ? `<div class="welcome-save"><span class="welcome-save-icon">${icon("email")}</span><div><h2>Keep your plan close.</h2><p>Save it with your email so you can return later.</p>${button("Save my free plan", "guide-email", "", "secondary")}</div></div>`
      : "";
    return `<div class="welcome-options">${save}<div class="welcome-utilities">${button("View my full plan", "guide-explore", "", "link")}${button("Edit my answers", "edit", "", "link")}${button("Download my plan", "download", "", "link")}</div><p class="welcome-storage">${context.storageAvailable === false ? "This browser cannot keep your progress. Download a copy before leaving." : "Your work is kept in this browser. No payment is needed to explore."}</p></div>`;
  }

  function practiceMirror(context, welcome) {
    const a=context.a, M=context.M;
    const selected=(a.services||[]).filter(x=>x!=="unsure");
    const resources=(a.owned||[]).length, tools=(a.digital||[]).length;
    const services=selected.length?M.label("services",selected):"Services still to choose";
    const stage=M.label("stage",a.stage);
    const stat=(n,label)=>`<div class="mirror-stat"><strong>${esc(n)}</strong><span>${esc(label)}</span></div>`;
    return `<section class="practice-mirror" aria-label="Your practice snapshot"><p class="eyebrow">Your practice snapshot</p><h2>${esc(services)}</h2><p class="mirror-stage">${esc(stage)} · ${esc(welcome.location)}</p><div class="mirror-stats">${stat(selected.length,"Services selected")}${stat(resources,"Items already owned")}${stat(tools,"Tools in place")}</div><p class="mirror-note">${esc(resources?"Your purchasing plan starts with what you already own.":"Your purchasing plan will help you identify what you need.")}</p></section>`;
  }
  function screen(context, returning) {
    const welcome = context.M.welcome(context.a, context.p, context.w);
    const sample = context.sample;
    const title = sample ? "See your next step take shape." : returning && context.firstName ? "Welcome, "+context.firstName+"." : welcome.title || "Your practice is coming together.";

    return `<section class="frame welcome-frame ${returning ? "guide-frame" : "summary-frame"}" aria-label="${sample ? "Example practice roadmap" : "Your personalized starting plan"}">
      ${!sample ? `<div class="welcome-restart">${button("Start over", "reset", "", "link")}</div>` : ""}
      ${sample ? `<div class="welcome-kicker">${icon("business")}<span>Example practice</span></div>` : returning ? `<div class="guide-mark"><img src="/favicon.svg" alt=""><span aria-hidden="true"></span></div>` : `<div class="welcome-complete">${context.stair}<span>Your starting plan is ready</span></div>`}
      ${sample || returning ? `<p class="eyebrow">${sample ? "Explore at your own pace" : "Your next useful step"}</p>` : ""}
      <h1 tabindex="-1">${esc(title)}</h1>
      <p class="welcome-lead">${esc(recognition(context, welcome))}</p>
      ${context.notice ? `<p class="notice welcome-notice" role="status">${esc(context.notice)}</p>` : ""}
      <section class="welcome-section" aria-label="Where to begin">${path(context, welcome, !returning)}</section>
      ${options(context, returning)}
      ${root.MMEngineView && context.p.canonical ? root.MMEngineView.coverage(context.p.canonical, {compact:true}) : ""}
      ${!sample && !returning ? practiceMirror(context, welcome) : ""}
      ${review(context, welcome)}
      ${technology(context)}
    </section>`;
  }

  root.MMOnboarding = {
    starter,
    summary: context => screen(context, false),
    guide: context => screen(context, true),
    milestones
  };
})(window);
