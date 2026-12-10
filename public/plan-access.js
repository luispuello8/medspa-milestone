/* Optional saved-plan service. The personal plan remains usable without email. */
(function () {
  "use strict";
  const box = document.getElementById("plan-access");
  if (!box || !window.MMPlanBridge) return;
  const bridge = window.MMPlanBridge;
  const match = location.hash.match(/^#access=([a-f0-9]{64})$/);
  let token = match ? match[1] : "";
  let revision = null, planId = null, accessMode = "free-preview";
  let testCheckout = false, followUp = { available: false, subscribed: false };
  let siteKey = "", widget = null, challenge = "", busy = false, accessState = "loading";
  let claimComplete = false, claimedTarget = "results";
  let buyer = null, attaching = false;   // Build 197: a paid purchase on this browser (from /welcome)
  if (token) history.replaceState(null, "", location.pathname + location.search);

  async function api(path, method = "GET", data) {
    const response = await fetch("/api/plan/" + path, {
      method, credentials: "same-origin", cache: "no-store",
      headers: method === "GET" ? {} : { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || "We couldn’t complete that request. Please try again.");
    return result;
  }
  async function buyApi(path, data) {
    const response = await fetch("/api/buy/" + path, {
      method: data === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store",
      headers: data === undefined ? {} : { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Error(result.error || "We couldn’t complete that request. Please try again.");
    return result;
  }
  function message(text) {
    const element = box.querySelector("[data-message]");
    if (element) element.textContent = text;
  }
  function disabled(value) {
    busy = value;
    box.querySelectorAll("button").forEach(button => { button.disabled = value; });
  }
  const home = box.parentNode;
  function beforeRender() {
    if (box.parentNode !== home) { clearChallenge(); home.insertBefore(box, home.querySelector(".launch-footer")); }
  }
  function sync() {
    const sample = bridge.isSample();
    const main = document.getElementById("app");
    const claiming = accessState === "claim";
    if (main) main.hidden = claiming && !sample;
    box.classList.toggle("claim-screen", claiming);
    box.hidden = accessState === "loading" || accessState === "unavailable" || bridge.phase() === "reveal" || (sample && !claiming);
    const slot = document.getElementById("welcome-inline-access");
    const inline = !!slot && (accessState === "guest" || accessState === "buyer") && bridge.phase() === "result" && !sample;
    if (accessState === "buyer") setTimeout(attach, 0);
    if (inline && box.parentNode !== slot) { clearChallenge(); slot.appendChild(box); }
    else if (!inline && box.parentNode !== home) beforeRender();
    box.classList.toggle("inline-plan-access", inline);
    if(inline){const details=box.querySelector("details");if(details)details.open=true;}
    if (accessState === "guest") {
      const send = box.querySelector("button[value=request]");
      if (send) send.hidden = sample || bridge.phase() === "assessment";
    }
  }
  function shell(content) {
    box.innerHTML = '<div class="plan-access-inner">' + content + '<p class="muted" role="status" data-message></p></div>';
    sync();
  }
  function clearChallenge() {
    if (widget !== null && window.turnstile) window.turnstile.remove(widget);
    widget = null;
    challenge = "";
  }
  function focusLocalPlan() {
    const heading = document.getElementById("app")?.querySelector("h1");
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }
  function restore(result, targetView) {
    if (!bridge.restore(result.snapshot, targetView)) throw Error("Return to your own plan before opening this saved version.");
    revision = result.revision;
    planId = result.planId;
    accessMode = result.access;
    testCheckout = result.testCheckout === true;
    followUp = result.followUp || { available: false, subscribed: false };
    sessionView();
    message("Your saved plan is open.");
    focusLocalPlan();
  }
  function guestView() {
    accessState = "guest";
    clearChallenge();
    shell('<details><summary>Save or reopen your plan</summary><p>Get a private email link to return to your practice plan.</p><p class="muted">Your assessment, supported task progress, purchase amounts and cost records can be saved online. Notes, custom tasks and supplier or provider names stay in this browser. Saving does not subscribe you to marketing emails.</p><form><label class="field">First name (optional)<input name="firstName" type="text" maxlength="60" autocomplete="given-name"></label><label class="field">Email address<input type="email" name="email" required maxlength="254" autocomplete="email"></label><div data-challenge></div><div class="actions"><button type="submit" name="mode" value="request" class="btn">Send my plan link &amp; open plan</button><button type="submit" name="mode" value="reopen" class="btn secondary">Reopen saved plan</button></div></form></details>');
    const details = box.querySelector("details");
    const nameInput=box.querySelector("[name=firstName]");if(nameInput)nameInput.value=bridge.firstName?.()||"";
    details.addEventListener("toggle", () => { if (details.open && !box.classList.contains("inline-plan-access")) loadChallenge(); });
    box.querySelector("form").addEventListener("focusin", loadChallenge);
    box.querySelector("form").addEventListener("submit", async event => {
      event.preventDefault();
      if (busy || bridge.isSample()) return;
      const mode = event.submitter?.value || "request";
      const fields = new FormData(event.currentTarget);
      const email = fields.get("email");
      if(mode==="request")bridge.setFirstName?.(fields.get("firstName"));
      const snapshot = mode === "request" ? bridge.snapshot() : undefined;
      if (mode === "request" && !snapshot) { message("Finish your assessment to save your personal plan."); return; }
      if (!challenge) { loadChallenge(); message("Complete the verification first."); return; }
      disabled(true);
      try {
        const result = await api(mode, "POST", { email, snapshot, challenge });
        message(result.message);
        if (mode === "request" && JSON.stringify(bridge.snapshot()) === JSON.stringify(snapshot)) {
          const details = box.querySelector("details");
          if (details) details.open = false;
          bridge.openGuide(true);
        }
      } catch (error) { message(error.message); }
      finally {
        challenge = "";
        if (widget !== null && window.turnstile) window.turnstile.reset(widget);
        disabled(false);
      }
    });
  }
  function loadChallenge() {
    if (widget !== null || bridge.isSample()) return;
    function mount() {
      if (!window.turnstile || !box.querySelector("[data-challenge]") || widget !== null || bridge.isSample()) return;
      widget = window.turnstile.render(box.querySelector("[data-challenge]"), {
        sitekey: siteKey, action: "save_plan",
        callback: value => { challenge = value; },
        "expired-callback": () => { challenge = ""; },
        "error-callback": () => { challenge = ""; message("Verification is unavailable. Please refresh and try again."); }
      });
    }
    if (window.turnstile) { mount(); return; }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = mount;
    script.onerror = () => message("Verification is unavailable. Your plan is still available in this browser.");
    document.head.appendChild(script);
  }
  /* Build 197: she paid on /start. Her plan saves to her account by itself as soon as her answers are complete. */
  function buyerView() {
    accessState = "buyer";
    clearChallenge();
    const until = new Date(buyer.accessUntil).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    shell('<p class="eyebrow">Your Medspa Milestone plan</p><p><strong>Paid. Access until ' + until + '.</strong></p><p class="muted">' +
      (buyer.hasPlan ? 'Opening your saved plan…' : 'Finish your answers and your plan saves to your account automatically.') + '</p>');
  }
  async function attach() {
    if (accessState !== "buyer" || attaching || busy || bridge.isSample()) return;
    const snapshot = buyer.hasPlan ? null : bridge.snapshot();
    if (!buyer.hasPlan && (!snapshot || bridge.phase() === "assessment")) return;
    attaching = true;
    try {
      await buyApi("attach", buyer.hasPlan ? {} : { snapshot });
      const result = await api("current");
      if (!bridge.snapshot()) restore(result, "results");
      else { revision = result.revision; planId = result.planId; accessMode = result.access; followUp = result.followUp || followUp; sessionView(); }
      message(buyer.hasPlan ? "Your saved plan is open." : "Saved to your account. Your 12 months start today.");
      if (!buyer.hasPlan && window.mmTrack) window.mmTrack("plan-saved", {});
      buyer = null;
    } catch (error) { message(error.message); }
    finally { attaching = false; }
  }
  function sessionView() {
    accessState = "session";
    clearChallenge();
    const explanation = accessMode === "free-saved"
      ? "Your assessment plan is saved online. Further edits stay in this browser until online editing is enabled for your account."
      : accessMode === "paid-test"
        ? "Test workspace access is enabled. Use Save to keep supported changes online."
        : "Save supported changes here, or reopen the version already saved online.";
    shell('<details><summary>Your saved workspace</summary><p>' + explanation + ' Notes, custom tasks and supplier or provider names stay in this browser.</p><div class="actions">' +
      (accessMode === "free-saved" ? "" : '<button class="btn secondary" data-save>Save supported changes</button>') +
      (testCheckout && accessMode === "free-saved" ? '<button class="btn secondary" data-checkout>Test checkout (no real charge)</button>' : "") +
      '<button class="btn secondary" data-open>Reopen saved version</button><button class="linkbtn" data-out>Sign out</button></div>' +
      (followUp.available ? '<div class="follow-up-pref"><p><strong>Optional launch guidance (test)</strong><br>' +
        (followUp.subscribed ? 'You have opted in. You can stop at any time.' : 'Get up to three relevant follow-up emails. This is separate from your saved plan.') + '</p>' +
        (followUp.subscribed || followUp.canSubscribe ? '<button class="btn secondary" data-follow-up>' + (followUp.subscribed ? 'Stop optional emails' : 'Opt in to test emails') + '</button>' : '') + '</div>' : '') + '</details>');
    const prefButton = box.querySelector("[data-follow-up]");
    if (prefButton) prefButton.onclick = async () => {
      if (busy || bridge.isSample()) return;
      const enabled = !followUp.subscribed;
      disabled(true);
      try {
        followUp = await api("follow-up", "POST", { enabled });
        sessionView();
        const details = box.querySelector("details");
        if (details) details.open = true;
        message(enabled ? "Optional test follow-ups enabled." : "Optional follow-ups turned off.");
      } catch (error) { message(error.message); }
      finally { disabled(false); }
    };
    const saveButton = box.querySelector("[data-save]");
    if (saveButton) saveButton.onclick = async () => {
      if (busy || bridge.isSample()) return;
      if (revision === null || !planId) { message("Open your saved version before saving changes to it."); return; }
      const snapshot = bridge.snapshot();
      if (!snapshot) { message("Finish your assessment first."); return; }
      disabled(true);
      try {
        const result = await api("current", "PUT", { planId, revision, snapshot });
        revision = result.revision;
        message("Supported changes saved online.");
      } catch (error) { message(error.message); }
      finally { disabled(false); }
    };
    const testButton = box.querySelector("[data-checkout]");
    if (testButton) testButton.onclick = async () => {
      if (busy || bridge.isSample() || !confirm("Open Stripe test checkout? This is a sandbox, not a real purchase.")) return;
      disabled(true);
      try {
        const result = await api("test-checkout", "POST", {});
        if (!result.testOnly || new URL(result.url).origin !== "https://checkout.stripe.com") throw Error("Unexpected checkout response.");
        location.assign(result.url);
      } catch (error) { message(error.message); disabled(false); }
    };
    box.querySelector("[data-open]").onclick = async () => {
      if (busy || bridge.isSample() || !confirm("Reopening replaces your plan on this browser, including notes and custom tasks. Download your current report first if needed. Continue?")) return;
      disabled(true);
      try { restore(await api("current")); }
      catch (error) { message(error.message); }
      finally { disabled(false); }
    };
    box.querySelector("[data-out]").onclick = async () => {
      if (busy || bridge.isSample() || !confirm("Sign out and clear your plan on this browser? Notes and custom tasks stored only here will be lost.")) return;
      disabled(true);
      try {
        await api("logout", "POST", {});
        revision = null; planId = null; accessMode = "free-preview";
        bridge.clear();
        guestView();
      } catch (error) { message(error.message); }
      finally { disabled(false); }
    };
  }
  function claimView() {
    accessState = "claim";
    shell('<p class="eyebrow">Your private practice plan</p><h2>Welcome back.</h2><p>Your saved plan is ready to open. You can pick up from there.</p>' +
      (bridge.isSample() ? '<p class="muted">You are exploring an example. Opening your saved plan returns you to your own workspace.</p>' : '') +
      '<div class="form-stack"><button class="btn" data-claim>Open my saved plan</button><button class="linkbtn" data-local>Continue with this browser’s plan</button></div>');
    box.querySelector("[data-claim]").onclick = async () => {
      if (busy) return;
      if (!claimComplete && !confirm("Opening this saved version replaces your personal plan on this browser, including notes and custom tasks. Continue?")) return;
      if (bridge.isSample() && (!bridge.leaveSample || !bridge.leaveSample())) {
        message("Return to your own plan before opening this saved version.");
        return;
      }
      disabled(true);
      try {
        if (!claimComplete) {
          const claimed = await api("claim", "POST", { token });
          claimComplete = true;
          claimedTarget = claimed.targetView;
          token = "";
        }
        restore(await api("current"), claimedTarget);
      } catch (error) {
        const button = box.querySelector("[data-claim]");
        if (claimComplete && button) button.textContent = "Try opening my plan again";
        message(claimComplete ? "Your link was verified, but your plan could not load. Try again; your work here has not been replaced." : error.message);
      } finally { disabled(false); }
    };
    box.querySelector("[data-local]").onclick = async () => {
      if (busy) return;
      disabled(true);
      token = "";
      claimComplete = false;
      // Leaving a link must never restore or clear the owner's local work.
      // Reveal it immediately, then recover only the optional access controls.
      accessState = "loading";
      sync();
      focusLocalPlan();
      try {
        const result = await api("current");
        accessMode = result.access;
        testCheckout = result.testCheckout === true;
        followUp = result.followUp || { available: false, subscribed: false };
        sessionView();
      } catch { guestView(); }
      finally {
        disabled(false);
        bridge.refresh();
        focusLocalPlan();
      }
    };
  }
  window.MMPlanAccess = {
    canRequest: () => accessState === "guest" && !bridge.isSample() && bridge.phase() !== "assessment",
    openRequest: () => {
      if (accessState !== "guest" || bridge.isSample() || bridge.phase() === "assessment") return;
      box.hidden = false;
      const details = box.querySelector("details");
      if (details) details.open = true;
      loadChallenge();
      const input = box.querySelector("input[name=firstName]");
      if (input) input.focus();
      box.scrollIntoView({ block: "center" });
    },
    beforeRender,
    sync
  };
  (async () => {
    try {
      const status = await api("status");
      if (!status.available || !status.siteKey) { accessState = "unavailable"; sync(); return; }
      siteKey = status.siteKey;
      if (token) { claimView(); return; }
      try {
        const result = await api("current");
        accessMode = result.access;
        testCheckout = result.testCheckout === true;
        followUp = result.followUp || { available: false, subscribed: false };
        // Signed in on a browser with no plan yet (a new phone): bring her saved plan here.
        if (!bridge.snapshot() && !bridge.isSample()) { try { restore(result, "results"); } catch { sessionView(); } } else sessionView();
      } catch {
        try { buyer = await buyApi("me"); } catch { buyer = null; }
        if (buyer && buyer.state === "paid") buyerView(); else { buyer = null; guestView(); }
      }
      bridge.refresh();
      if (accessState === "buyer") attach();
      if(/[?&]save=1(?:&|$)/.test(location.search) && accessState==='guest')window.MMPlanAccess.openRequest();
    } catch {
      accessState = "unavailable";
      sync();
      /* The browser-local plan stays available when the optional service is offline. */
    }
  })();
})();
