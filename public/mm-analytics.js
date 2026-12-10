/* Medspa Milestone visitor counts (Umami Cloud, no cookies, no personal details).
 *
 * Turn it on: put the Umami "Website ID" in data-site on the script tag:
 *   <script src="/mm-analytics.js?v=1" data-site="PASTE-ID-HERE" defer></script>
 * Counts on medspamilestone.com and every subdomain (www, app, test), one Umami website.
 * Umami shows the hostname, so filter by it to see the site, the app or test alone.
 * Empty data-site, or any other address (localhost, workers.dev), sends nothing.
 *
 * What it records:
 *   - every page visit, with the video it came from (?src=reel01 etc., remembered for the visit)
 *   - "cta-click" when she taps a sign-up button (data-bridge-cta, data-buy, or any data-track="name")
 *   - anything a page reports with window.mmTrack('email-signup') or mmTrack('checkout-start')
 *   - every event carries device (phone / tablet / desktop by screen width, Build 199)
 * Funnel events (docs/funnel-tracking.md): demo-use, mini-plan-open (cta-click), mini-plan-sent, checkout-start,
 *   purchase, onboarding-start, plan-saved.
 * Never send names, emails, notes or what she typed. Only button names, the src tag and the device.
 */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof location === 'undefined') return;
  var me = document.currentScript;
  var site = me && (me.getAttribute('data-site') || '').trim();
  var host = location.hostname;
  var queue = [];
  window.mmTrack = function (name, data) { queue.push([name, data]); };
  if (!site || !/(^|\.)medspamilestone\.com$/.test(host)) return;

  var KEY = 'mm-src';
  var src = '';
  try {
    var p = new URLSearchParams(location.search);
    src = (p.get('src') || p.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
    if (src) sessionStorage.setItem(KEY, src); else src = sessionStorage.getItem(KEY) || '';
  } catch (e) {}
  src = src || 'direct';
  var device = 'desktop';
  try { device = matchMedia('(max-width:639px)').matches ? 'phone' : matchMedia('(max-width:1023px)').matches ? 'tablet' : 'desktop'; } catch (e) {}

  function send(name, data) {
    var d = { src: src, device: device, host: host, page: location.pathname };
    if (data) for (var k in data) if (Object.prototype.hasOwnProperty.call(data, k)) d[k] = String(data[k]).slice(0, 60);
    if (window.umami && window.umami.track) window.umami.track(name, d); else queue.push([name, data]);
  }
  window.mmTrack = send;

  var s = document.createElement('script');
  s.defer = true;
  s.src = 'https://cloud.umami.is/script.js';
  s.setAttribute('data-website-id', site);
  s.onload = function () {
    try { if (window.umami.identify) window.umami.identify({ src: src, device: device }); } catch (e) {}
    var q = queue; queue = [];
    q.forEach(function (e) { send(e[0], e[1]); });
  };
  document.head.appendChild(s);

  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest && ev.target.closest('[data-track],[data-bridge-cta],[data-buy]');
    if (!el) return;
    var label = el.getAttribute('data-track') || (el.hasAttribute('data-buy') ? 'start-buy' : 'get-my-plan');
    send('cta-click', { button: label });
  }, true);
})();
