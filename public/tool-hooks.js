/* Playful one-time illustration: more companies pop in, hook onto the apps already listed, then fade away.
   The six tiles are the complete static content; without JavaScript or with reduced motion nothing animates. */
(function () {
  'use strict';
  var box = document.querySelector('.tool-chaos');
  var cloud = box && box.querySelector('.tool-cloud');
  var question = box && box.querySelector('.tool-question');
  if (!box || !cloud || !question || !window.IntersectionObserver || !box.animate) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var tiles = Array.prototype.slice.call(cloud.querySelectorAll('.tool-tile'));
  var byName = function (n) { return tiles.filter(function (t) { return (t.querySelector('strong') || {}).textContent === n; })[0]; };
  var NS = 'http://www.w3.org/2000/svg';
  var newcomers = [
    { name: 'Vagaro', logo: '<img src="/images/brands/vagaro.png" alt="">', target: 'GlossGenius' },
    { name: 'Mangomint', logo: '<img src="/images/brands/mangomint.png" alt="">', target: 'Aesthetic Record' },
    { name: 'Squarespace', logo: '<svg viewBox="0 0 24 24"><path fill="#111" d="M22.655 8.719c-1.802-1.801-4.726-1.801-6.564 0l-7.351 7.35c-.45.45-.45 1.2 0 1.65.45.449 1.2.449 1.65 0l7.351-7.351c.899-.899 2.362-.899 3.264 0 .9.9.9 2.364 0 3.264l-7.239 7.239c.9.899 2.362.899 3.263 0l5.589-5.589c1.836-1.838 1.836-4.763.037-6.563zm-2.475 2.437c-.451-.45-1.201-.45-1.65 0l-7.354 7.389c-.9.899-2.361.899-3.262 0-.45-.45-1.2-.45-1.65 0s-.45 1.2 0 1.649c1.801 1.801 4.726 1.801 6.564 0l7.351-7.35c.449-.487.449-1.239.001-1.688zm-2.439-7.35c-1.801-1.801-4.726-1.801-6.564 0l-7.351 7.351c-.45.449-.45 1.199 0 1.649s1.2.45 1.65 0l7.395-7.351c.9-.899 2.371-.899 3.27 0 .451.45 1.201.45 1.65 0 .421-.487.421-1.199-.029-1.649h-.021zm-2.475 2.437c-.45-.45-1.2-.45-1.65 0l-7.351 7.389c-.899.9-2.363.9-3.265 0-.9-.899-.9-2.363 0-3.264l7.239-7.239c-.9-.9-2.362-.9-3.263 0L1.35 8.719c-1.8 1.8-1.8 4.725 0 6.563 1.801 1.801 4.725 1.801 6.564 0l7.35-7.351c.451-.488.451-1.238 0-1.688h.002z"/></svg>', target: 'GoDaddy' },
    { name: 'Wix', logo: '<svg viewBox="0 0 24 24"><path fill="#111" d="m0 7.354 2.113 9.292h.801a1.54 1.54 0 0 0 1.506-1.218l1.351-6.34a.171.171 0 0 1 .167-.137c.08 0 .15.058.167.137l1.352 6.34a1.54 1.54 0 0 0 1.506 1.218h.805l2.113-9.292h-.565c-.62 0-1.159.43-1.296 1.035l-1.26 5.545-1.106-5.176a1.76 1.76 0 0 0-2.19-1.324c-.639.176-1.113.716-1.251 1.365l-1.094 5.127-1.26-5.537A1.33 1.33 0 0 0 .563 7.354H0zm13.992 0a.951.951 0 0 0-.951.95v8.342h.635a.952.952 0 0 0 .951-.95V7.353h-.635zm1.778 0 3.158 4.66-3.14 4.632h1.325c.368 0 .712-.181.918-.486l1.756-2.59a.12.12 0 0 1 .197 0l1.754 2.59c.206.305.55.486.918.486h1.326l-3.14-4.632L24 7.354h-1.326c-.368 0-.712.181-.918.486l-1.772 2.617a.12.12 0 0 1-.197 0L18.014 7.84a1.108 1.108 0 0 0-.918-.486H15.77z"/></svg>', target: 'GoDaddy' }
  ];

  function tween(ms, step, then) {
    var t0 = performance.now();
    (function frame(now) { var k = Math.min(1, (now - t0) / ms); step(k); if (k < 1) requestAnimationFrame(frame); else if (then) then(); })(t0);
  }
  function play() {
    tiles.forEach(function (t, i) {
      t.animate([{ translate: '0 -46px', opacity: 0 }, { translate: '0 4px', opacity: 1, offset: 0.75 }, { translate: '0 0', opacity: 1 }],
        { duration: 560, delay: i * 120, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
    });
    setTimeout(arrive, tiles.length * 120 + 560 + 600);
  }
  function arrive() {
    var layer = document.createElement('div'); layer.className = 'tool-newcomers'; layer.setAttribute('aria-hidden', 'true');
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tool-lines');
    box.appendChild(svg); box.appendChild(layer); box.classList.add('is-crowded');
    var b = box.getBoundingClientRect(), q = question.getBoundingClientRect();

    var chips = newcomers.map(function (n, i) {
      var c = document.createElement('span'); c.className = 'tool-newcomer'; c.innerHTML = '<span class="tool-newcomer-logo">' + n.logo + '</span>' + n.name;
      layer.appendChild(c);
      c.animate([{ opacity: 0, transform: 'translateY(14px) scale(.6)' }, { opacity: 1, transform: 'translateY(-3px) scale(1.05)', offset: .7 }, { opacity: 1, transform: 'none' }],
        { duration: 420, delay: i * 180, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
      return c;
    });
    // Sit over the question, but never below the bottom of the box (chips wrap to two rows on phones).
    layer.style.top = Math.max(0, Math.min(q.top - b.top - 6, b.height - layer.offsetHeight - 14)) + 'px';
    setTimeout(function () {
      var bb = box.getBoundingClientRect();
      var paths = newcomers.map(function (n, i) {
        var t = byName(n.target), cr = chips[i].getBoundingClientRect(), tr = t.getBoundingClientRect();
        var sx = cr.left - bb.left + cr.width / 2, sy = cr.top - bb.top + 1;
        var ex = tr.left - bb.left + tr.width * (0.3 + 0.13 * i), ey = tr.bottom - bb.top - 3;
        var cy = (sy + ey) / 2;
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M' + sx + ' ' + sy + ' C' + sx + ' ' + (cy + 10) + ' ' + ex + ' ' + (cy + 18) + ' ' + ex + ' ' + (ey + 7) + ' L' + ex + ' ' + ey + ' q0 -5 3.5 -5 q3 0 3.3 3.2');
        svg.appendChild(p);
        var len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        return { p: p, len: len, tile: t };
      });
      tween(700, function (k) { var e = 1 - Math.pow(1 - k, 2); paths.forEach(function (o) { o.p.style.strokeDashoffset = (o.len * (1 - e)).toFixed(1); }); }, function () {
        paths.forEach(function (o, i) {
          o.tile.animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 2px' }, { translate: '0 0' }], { duration: 520, delay: i * 90, easing: 'ease-out' });
        });
        setTimeout(function () {
          [layer, svg].forEach(function (el) { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: 'ease-in', fill: 'forwards' }); });
          box.classList.remove('is-crowded');
          setTimeout(function () { layer.remove(); svg.remove(); }, 700);
        }, 2400);
      });
    }, newcomers.length * 180 + 420);
  }
  var io = new IntersectionObserver(function (entries) {
    if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); play(); }
  }, { threshold: 0.5 });
  io.observe(box);
})();
