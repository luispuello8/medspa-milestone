/* The build label: a thin line at the top of every application screen that says which
   environment and which build this is. It reads /build.json, which the deploy writes.
   No label is shown where there is no build.json (the local preview, the marketing site). */
(function (w, d) {
  'use strict';
  if (!w.fetch || !d || w.self !== w.top) return;
  function when(iso) { try { return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
  function show(b) {
    var host = w.location.hostname, wrong = (/^app\./.test(host) && b.environment !== 'app') || (/^test\./.test(host) && b.environment !== 'test');
    var a = d.createElement('a');
    a.className = 'mm-build is-' + (wrong ? 'wrong' : b.environment);
    a.href = '/build';
    a.setAttribute('aria-label', b.label + ' environment, build ' + b.build + '. Open the build details.');
    a.textContent = wrong ? 'This build label does not match this address. Tap for details.' : b.label + ' · Build ' + b.build + (b.review === 'internal' ? ' · Internal' : '') + ' · ' + when(b.deployedAt);
    var s = d.createElement('style');
    s.textContent = '.mm-build{display:block;position:relative;z-index:7;padding:5px 12px;font:600 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;text-align:center;text-decoration:none;color:#fffdf9!important;background:#35332e}' +
      '.mm-build.is-app{color:#6b675f!important;background:#f3ecdf}.mm-build.is-wrong{background:#8a2f2f;text-transform:none;letter-spacing:0}.mm-build:focus-visible{outline:2px solid #b8975a;outline-offset:-2px}@media print{.mm-build{display:none}}' +
      /* The companion pins its header to the top of the page. Under a label it starts below the label instead. */
      '.mm-build~.c-app{position:relative}';
    d.head.appendChild(s);
    d.body.insertBefore(a, d.body.firstChild);
    w.MMBuild = b;
    if (!wrong && b.environment === 'test') d.dispatchEvent(new Event('mm-test-build'));
  }
  function start() {
    w.fetch('/build.json', { cache: 'no-store' }).then(function (r) { return r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null; })
      .then(function (b) { if (b && b.build && b.environment) show(b); }).catch(function () {});
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
