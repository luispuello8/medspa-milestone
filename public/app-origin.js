/* The product lives on the app address. The marketing site only leads to it.
   On the marketing site every link into the product leaves for the app, so the assessment
   never opens over the landing page there. Anywhere else (the app itself, staging, a local
   preview) this is empty and nothing changes. The server sends the same paths to the same
   place (APP_ORIGIN in wrangler.jsonc), for bookmarks and typed addresses. */
(function (w) {
  'use strict';
  var host = (w.location && w.location.hostname) || '';
  var origin = /^(www\.)?medspamilestone\.com$/.test(host) ? 'https://app.medspamilestone.com' : '';
  w.MMAppOrigin = origin;
  if (!origin || !w.document) return;
  function point() {
    w.document.querySelectorAll('a[href^="/assessment"]').forEach(function (a) { a.setAttribute('href', origin + a.getAttribute('href')); });
  }
  if (w.document.readyState === 'loading') w.document.addEventListener('DOMContentLoaded', point); else point();
})(typeof window !== 'undefined' ? window : globalThis);
