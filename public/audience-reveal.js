/* Cinematic one-time reveal for the "Made for" banner. The banner is complete without JavaScript;
   the hidden starting state is only applied here, and never with reduced motion. */
(function () {
  'use strict';
  var banner = document.querySelector('.audience-banner');
  if (!banner || !window.IntersectionObserver) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  banner.classList.add('is-armed');
  var io = new IntersectionObserver(function (entries) {
    if (!entries.some(function (e) { return e.isIntersecting; })) return;
    io.disconnect();
    banner.classList.add('is-revealed');
  }, { threshold: 0.35 });
  io.observe(banner);
})();
