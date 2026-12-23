/* Build 275: the one list of hosts that sell. /start and /pricing both read it, so a host is added in one place.
   Only hosts listed here open a checkout. Build 296: the website joined the app on the real $89 link, so a buy button
   there goes straight to payment. Stripe returns her to /welcome on the app, whichever site she bought from.
   Everywhere else the buttons keep opening the free start.

   The Stripe link's client_reference_id carries, in its allowed characters: src__practice_visits_device,
   e.g. reel01__solo_10-20-10_p (weekly visits in tenths). The server reads it from the signed webhook
   (server/purchase.mjs, parseRef), so the purchase remembers where she came from and what she picked. A page with
   no practice picked sends src__na_na_device: the server keeps the source and the device and leaves the rest empty. */
(function () {
  var LIVE_BUY = "https://buy.stripe.com/bJebJ12PH7BDa765II1Nu00"; var STRIPE_LINKS = { "test.medspamilestone.com": "https://buy.stripe.com/test_cNi7sEcMw9A0a0XeFb83C00", "app.medspamilestone.com": LIVE_BUY, "medspamilestone.com": LIVE_BUY, "www.medspamilestone.com": LIVE_BUY };
  var link = STRIPE_LINKS[location.hostname] || "";

  function device() {
    return window.matchMedia("(max-width:639px)").matches ? "p" : window.matchMedia("(max-width:1023px)").matches ? "t" : "d";
  }

  /* Where she came from: ?src= when it is a plain short word, else the page's own name. */
  function source(fallback) {
    var src = new URLSearchParams(location.search).get("src");
    return src && /^[a-z0-9_-]{1,40}$/i.test(src) ? src.toLowerCase() : fallback;
  }

  /* Point every [data-buy] button at the checkout, or at the free start on a host that does not sell.
     ref(src) is the page's own reference text; a page without one sends the source and the device. */
  function wire(src, ref) {
    document.querySelectorAll("[data-buy]").forEach(function (a) {
      if (!link) { a.href = "/assessment?src=" + encodeURIComponent(src); return; }
      a.href = link;
      a.addEventListener("click", function () {
        var text = ref ? ref(src) : src.replace(/_/g, "-") + "__na_na_" + device();
        var u = new URL(link); u.searchParams.set("client_reference_id", text.slice(0, 200)); a.href = u.toString();
        if (window.mmTrack) window.mmTrack("checkout-start", { button: a.getAttribute("data-track") || "buy" });
      });
    });
  }

  window.MMBuy = { link: link, device: device, source: source, wire: wire };
})();
