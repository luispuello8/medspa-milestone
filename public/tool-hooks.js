/* Playful one-time illustration: more companies swim up under the box, hook its bottom edge,
   stretch it as they pull, and get pulled in to join the pile as a row of icons under the question.
   Without JavaScript the six tiles stand alone; with reduced motion the extra row simply appears. */
(function () {
  'use strict';
  var box = document.querySelector('.tool-chaos');
  var cloud = box && box.querySelector('.tool-cloud');
  var question = box && box.querySelector('.tool-question');
  if (!box || !cloud || !question) return;
  var tiles = Array.prototype.slice.call(cloud.querySelectorAll('.tool-tile'));
  var NS = 'http://www.w3.org/2000/svg';
  var logos = [
    /* Vagaro */ "<img src=\"/images/brands/vagaro.png\" alt=\"\">",
    /* Mangomint */ "<img src=\"/images/brands/mangomint.png\" alt=\"\">",
    /* Squarespace */ "<svg viewBox=\"0 0 24 24\"><path fill=\"#111\" d=\"M22.655 8.719c-1.802-1.801-4.726-1.801-6.564 0l-7.351 7.35c-.45.45-.45 1.2 0 1.65.45.449 1.2.449 1.65 0l7.351-7.351c.899-.899 2.362-.899 3.264 0 .9.9.9 2.364 0 3.264l-7.239 7.239c.9.899 2.362.899 3.263 0l5.589-5.589c1.836-1.838 1.836-4.763.037-6.563zm-2.475 2.437c-.451-.45-1.201-.45-1.65 0l-7.354 7.389c-.9.899-2.361.899-3.262 0-.45-.45-1.2-.45-1.65 0s-.45 1.2 0 1.649c1.801 1.801 4.726 1.801 6.564 0l7.351-7.35c.449-.487.449-1.239.001-1.688zm-2.439-7.35c-1.801-1.801-4.726-1.801-6.564 0l-7.351 7.351c-.45.449-.45 1.199 0 1.649s1.2.45 1.65 0l7.395-7.351c.9-.899 2.371-.899 3.27 0 .451.45 1.201.45 1.65 0 .421-.487.421-1.199-.029-1.649h-.021zm-2.475 2.437c-.45-.45-1.2-.45-1.65 0l-7.351 7.389c-.899.9-2.363.9-3.265 0-.9-.899-.9-2.363 0-3.264l7.239-7.239c-.9-.9-2.362-.9-3.263 0L1.35 8.719c-1.8 1.8-1.8 4.725 0 6.563 1.801 1.801 4.725 1.801 6.564 0l7.35-7.351c.451-.488.451-1.238 0-1.688h.002z\"/></svg>",
    /* Wix */ "<svg viewBox=\"0 0 24 24\"><path fill=\"#111\" d=\"m0 7.354 2.113 9.292h.801a1.54 1.54 0 0 0 1.506-1.218l1.351-6.34a.171.171 0 0 1 .167-.137c.08 0 .15.058.167.137l1.352 6.34a1.54 1.54 0 0 0 1.506 1.218h.805l2.113-9.292h-.565c-.62 0-1.159.43-1.296 1.035l-1.26 5.545-1.106-5.176a1.76 1.76 0 0 0-2.19-1.324c-.639.176-1.113.716-1.251 1.365l-1.094 5.127-1.26-5.537A1.33 1.33 0 0 0 .563 7.354H0zm13.992 0a.951.951 0 0 0-.951.95v8.342h.635a.952.952 0 0 0 .951-.95V7.353h-.635zm1.778 0 3.158 4.66-3.14 4.632h1.325c.368 0 .712-.181.918-.486l1.756-2.59a.12.12 0 0 1 .197 0l1.754 2.59c.206.305.55.486.918.486h1.326l-3.14-4.632L24 7.354h-1.326c-.368 0-.712.181-.918.486l-1.772 2.617a.12.12 0 0 1-.197 0L18.014 7.84a1.108 1.108 0 0 0-.918-.486H15.77z\"/></svg>",
  ];
  function addRow(visible) {
    var row = document.createElement('div'); row.className = 'tool-more'; row.setAttribute('aria-hidden', 'true');
    row.innerHTML = logos.map(function (html) { return '<span class="tool-fish">' + html + '</span>'; }).join('');
    if (!visible) row.classList.add('is-waiting');
    question.insertAdjacentElement('afterend', row);
    return row;
  }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.IntersectionObserver || !box.animate) { addRow(true); return; }

  function ease(k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function back(k) { var c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
  function tween(ms, step, then) {
    var t0 = performance.now();
    (function frame(now) { var k = Math.min(1, (now - t0) / ms); step(k); if (k < 1) requestAnimationFrame(frame); else if (then) then(); })(t0);
  }
  function play() {
    tiles.forEach(function (t, i) {
      t.animate([{ translate: '0 -46px', opacity: 0 }, { translate: '0 4px', opacity: 1, offset: 0.75 }, { translate: '0 0', opacity: 1 }],
        { duration: 560, delay: i * 120, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
    });
    setTimeout(makeRoom, tiles.length * 120 + 560 + 300);
  }
  function makeRoom() {
    // The box grows smoothly to make room for the row the newcomers will join.
    var row = addRow(false), full = row.offsetHeight;
    row.style.height = '0px';
    tween(450, function (k) { row.style.height = (full * ease(k)).toFixed(1) + 'px'; }, function () { row.style.height = ''; swim(row); });
  }
  function swim(row) {
    var slots = Array.prototype.slice.call(row.children);
    var W = box.clientWidth, H = box.offsetHeight, cs = getComputedStyle(box);
    var radius = parseFloat(cs.borderBottomLeftRadius) || 16;
    // An elastic copy of the bottom edge that stretches toward the hooks.
    var edge = document.createElementNS(NS, 'svg'); edge.setAttribute('class', 'tool-edge'); edge.setAttribute('aria-hidden', 'true');
    edge.setAttribute('width', W); edge.setAttribute('height', 60); edge.setAttribute('viewBox', '0 0 ' + W + ' 60'); edge.style.top = (H - 4) + 'px';
    var skin = document.createElementNS(NS, 'path'); skin.setAttribute('fill', cs.backgroundColor);
    var rim = document.createElementNS(NS, 'path'); rim.setAttribute('fill', 'none'); rim.setAttribute('stroke', cs.borderBottomColor); rim.setAttribute('stroke-width', '1');
    edge.appendChild(skin); edge.appendChild(rim);
    var lines = document.createElementNS(NS, 'svg'); lines.setAttribute('class', 'tool-lines'); lines.setAttribute('aria-hidden', 'true');
    box.appendChild(lines); box.appendChild(edge);
    var fish = logos.map(function (html, i) {
      var el = document.createElement('span'); el.className = 'tool-fish'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = html; box.appendChild(el);
      var line = document.createElementNS(NS, 'path'); lines.appendChild(line);
      var hx = radius + 24 + (W - 2 * radius - 48) * (i + .5) / logos.length;
      return { el: el, line: line, hx: hx, x: hx + (i % 2 ? 16 : -16), y: H + 44 + (i % 2) * 12, phase: i * 1.7, reach: 0, scale: 1 };
    });
    var depth = fish.map(function () { return 0; }), swimming = true, alive = true, t0 = performance.now();

    function edgePath() {
      // The box's bottom edge from corner to corner, dipping toward each hook.
      var d = 'M' + radius + ' 3', prev = radius, prevDepth = 0;
      fish.forEach(function (f, i) {
        var mid = (prev + f.hx) / 2;
        d += ' C' + mid + ' ' + (3 + prevDepth) + ' ' + mid + ' ' + (3 + depth[i]) + ' ' + f.hx + ' ' + (3 + depth[i]);
        prev = f.hx; prevDepth = depth[i];
      });
      var end = W - radius, m2 = (prev + end) / 2;
      d += ' C' + m2 + ' ' + (3 + prevDepth) + ' ' + m2 + ' 3 ' + end + ' 3';
      return d;
    }
    function frame(now) {
      if (!alive) return;
      var t = (now - t0) / 1000;
      fish.forEach(function (f, i) {
        var bob = swimming ? Math.sin(t * 2.4 + f.phase) * 5 : 0, sway = swimming ? Math.sin(t * 1.6 + f.phase) * 9 : 0;
        var x = f.x + sway, y = f.y + bob, tilt = swimming ? Math.sin(t * 2 + f.phase) * 9 : 0;
        f.el.style.transform = 'translate(' + (x - 17).toFixed(1) + 'px,' + (y - 17).toFixed(1) + 'px) rotate(' + tilt.toFixed(1) + 'deg) scale(' + f.scale.toFixed(2) + ')';
        if (f.reach > 0) {
          var top = y - 17, ey = H - 1 + depth[i], tip = top + (ey - top) * f.reach;
          var tx = x + (f.hx - x) * f.reach;
          f.line.setAttribute('d', 'M' + x.toFixed(1) + ' ' + top.toFixed(1) + ' L' + tx.toFixed(1) + ' ' + tip.toFixed(1) + (f.reach > .98 ? ' q0 -6 4 -6 q3 0 3.4 3.4' : ''));
        } else f.line.setAttribute('d', '');
      });
      var curve = edgePath(); rim.setAttribute('d', curve); skin.setAttribute('d', curve + ' L' + (W - radius) + ' 0 L' + radius + ' 0 Z');
      requestAnimationFrame(frame);
    }
    fish.forEach(function (f, i) { f.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: i * 150, fill: 'backwards' }); });
    requestAnimationFrame(frame);

    setTimeout(function () {
      tween(500, function (k) { fish.forEach(function (f) { f.reach = ease(k); }); }, function () {       // cast lines up to the edge
        swimming = false;
        fish.forEach(function (f) { f.x0 = f.x; f.y0 = f.y; });
        tween(850, function (k) {                                                                              // pull: the edge stretches
          var e = ease(k);
          fish.forEach(function (f, i) { depth[i] = 38 * e; f.y = f.y0 + 12 * e; f.x = f.x0 + (f.hx - f.x0) * e; });
        }, function () {
          fish.forEach(function (f) { f.y1 = f.y; f.reach = 0; });
          var br = box.getBoundingClientRect();
          var spots = slots.map(function (s) { var r = s.getBoundingClientRect(); return { x: r.left - br.left - box.clientLeft + r.width / 2, y: r.top - br.top - box.clientTop + r.height / 2 }; });
          tween(700, function (k) {                                                                            // snap back, pulling them into the row
            var e = back(k), m = ease(k);
            fish.forEach(function (f, i) { depth[i] = 38 * Math.max(0, 1 - e); f.y = f.y1 + (spots[i].y - f.y1) * m; f.x = f.hx + (spots[i].x - f.hx) * m; });
          }, function () {
            row.classList.remove('is-waiting');                                                                // they stay as part of the pile
            alive = false; fish.forEach(function (f) { f.el.remove(); }); edge.remove(); lines.remove();
          });
        });
      });
    }, 1700);
  }
  var io = new IntersectionObserver(function (entries) {
    if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); play(); }
  }, { threshold: 0.5 });
  io.observe(box);
})();
