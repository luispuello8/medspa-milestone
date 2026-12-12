/* The Founder Field Kit, Linen collection: drawing and export (Claude, Build 237; Build 239).

   Draws one resource (a spec from MMFieldKit.build, public/field-kit/linen-layouts.js) on a canvas in the approved
   Linen look, and saves it as a PNG or a PDF. What she previews is the file she gets. Nothing here reads or writes her
   plan. Her logo comes from her device (MMDeviceLogo) as a picture address the screen passes in; it never leaves it.

     MMFieldKitRender.draw(spec, { logoUrl, scale }) -> Promise<canvas[]>  one canvas per page (a long menu runs on).
                                                        The array has `.overflow`: true when her words do not fit
                                                        the card or post at a readable size. The screen then asks
                                                        her to shorten them and does not save a file.
     MMFieldKitRender.png(canvas)                    -> Promise<Blob>
     MMFieldKitRender.pdf(canvases, layout)          -> Uint8Array  one page per canvas, at the layout's paper size
     MMFieldKitRender.qr(url)                        -> matrix or null (the app's own encoder in launch-pdf.js;
                                                        a link over 106 characters does not fit)
     MMFieldKitRender.sizes                          -> { document, card, landscape, social }: { w, h, pt: [w, h] }
     MMFieldKitRender.tone(id), .palette(spec)       -> the page colours, also used by the small tiles

   Three layouts, one look:
     document   US Letter. Service menu, price list, hours, policy.
     card       5 x 7 in, or 7 x 5 in ('landscape'). Welcome, thank-you, contact, QR cards, gift certificate.
     social     1080 x 1080. Coming soon, books are open, soft opening, meet your provider.

   Build 239, from ChatGPT's review (docs/field-kit-237-qa-review.md) and its eight reference designs
   (design/field-kit/samples/reference-layouts.json):
     - a QR code is drawn on a light panel with four clear modules on every side, so it scans on any page colour;
     - a card or post tries smaller (still readable) words before it reports that they do not fit; nothing is cut;
     - a long link or word is broken to the line, a treatment name wraps instead of being shortened, and a long
       policy section runs on to the next page;
     - cards draw an italic line under the title and a closing line; the gift certificate leads with its value;
       hours and the price list use the compact page top.

   To extend: a new resource is one line in linen-layouts.js (`defs`) with its words; it draws here by its layout.
   A new look is a second `T` below. Keep sizes in the base pixels of `sizes`; `scale` only sharpens the file. */
(function (root) {
  'use strict';
  var T = { ivory: '#F8F3EA', rose: '#E8D9D1', deep: '#552B33', ink: '#352C27', muted: '#766A5F', rule: '#DDD4C6', frame: '#BFA88A', gold: '#A98665', wine: '#7A3A41', panel: '#FFFDF9' };
  var SIZES = { document: { w: 1224, h: 1584, pt: [612, 792] }, card: { w: 900, h: 1260, pt: [360, 504] }, landscape: { w: 1260, h: 900, pt: [504, 360] }, social: { w: 1080, h: 1080, pt: [540, 540] } };
  var DARK = ['business-contact', 'books-are-open', 'thank-you', 'soft-opening'], ROSE = ['coming-soon', 'meet-provider', 'gift-certificate'];
  var SPLIT = ['books-are-open', 'coming-soon'], COMPACT = ['business-hours', 'price-list'];
  var SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif', SANS = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
  var serif = function (px, italic) { return (italic ? 'italic ' : '') + '500 ' + px + 'px ' + SERIF; };
  // Prices, hours and numbers: Cormorant's own figures are old-style (a 1 reads as an I), so these use lining figures.
  var figures = function (px) { return px + 'px "Times New Roman", Times, "Liberation Serif", "Noto Serif", serif'; };
  var sans = function (px, weight) { return (weight || 400) + ' ' + px + 'px ' + SANS; };
  var list = function (v) { return Array.isArray(v) ? v : []; }, str = function (v) { return typeof v === 'string' ? v.trim() : ''; };

  /* Colour: her own accent is used only where it stays easy to read on the page (WCAG contrast). */
  function lum(hex) { var n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function tone(id) { return DARK.indexOf(id) >= 0 ? 'dark' : ROSE.indexOf(id) >= 0 ? 'rose' : 'ivory'; }
  function palette(spec) {
    var t = tone(spec.id), colors = list(spec.colors).filter(function (c) { return /^#[0-9a-f]{6}$/i.test(c); });
    if (t === 'dark') {
      var deep = colors.filter(function (c) { return contrast(c, T.ivory) >= 7; }).sort(function (a, b) { return lum(a) - lum(b); })[0] || T.deep;
      return { tone: t, bg: deep, text: T.ivory, soft: T.ivory, accent: T.ivory, frame: T.gold, rule: T.gold, number: T.gold };
    }
    var bg = t === 'rose' ? T.rose : T.ivory;
    var accent = colors.filter(function (c) { return contrast(c, bg) >= 4.5; })[0] || T.wine;
    return { tone: t, bg: bg, text: t === 'rose' ? accent : T.ink, soft: T.muted, accent: accent, frame: T.frame, rule: t === 'rose' ? T.frame : T.rule, number: T.gold };
  }

  /* Text helpers. Spaced capitals are drawn letter by letter, so they look the same in every browser. */
  function spacedWidth(ctx, text, track) { var w = 0; for (var i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + (i < text.length - 1 ? track : 0); return w; }
  function spaced(ctx, text, cx, y, track, align) {
    var w = spacedWidth(ctx, text, track), x = align === 'left' ? cx : cx - w / 2;
    ctx.textAlign = 'left';
    for (var i = 0; i < text.length; i++) { ctx.fillText(text[i], x, y); x += ctx.measureText(text[i]).width + track; }
  }
  // Lines that fit `max` wide. A word wider than the line (a long link) is broken to fit: nothing runs off the page.
  function wrap(ctx, text, max) {
    var out = [], line = '';
    String(text || '').split(/\s+/).filter(Boolean).forEach(function (word) {
      while (word.length > 1 && ctx.measureText(word).width > max) {
        var n = word.length; while (n > 1 && ctx.measureText(word.slice(0, n)).width > max) n -= 1;
        if (line) { out.push(line); line = ''; }
        out.push(word.slice(0, n)); word = word.slice(n);
      }
      var next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > max) { out.push(line); line = word; } else line = next;
    });
    if (line) out.push(line);
    return out;
  }
  // The largest size from `px` down to `min` at which the text fits `max` wide.
  function fit(ctx, text, max, px, min, font) { var size = px; for (; size > min; size -= 2) { ctx.font = font(size); if (ctx.measureText(text).width <= max) break; } ctx.font = font(size); return size; }
  var initials = function (name) { return str(name).replace(/\[[^\]]*\]/g, '').split(/\s+/).map(function (w) { return (w.match(/[A-Za-z0-9]/) || [''])[0]; }).filter(Boolean).slice(0, 2).join('').toUpperCase(); };
  var nice = function (text) { return String(text || '').replace(/(\w)'(\w)/g, '$1’$2'); };
  var bare = function (url) { return str(url).replace(/^https?:\/\//i, '').replace(/\/$/, ''); };
  var shown = function (text) { return /^https:\/\//i.test(text) ? bare(text) : nice(text); };
  var sum = function (blocks) { return blocks.reduce(function (n, b) { return n + b.h; }, 0); };

  function frame(ctx, W, H, p) {
    ctx.fillStyle = p.bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = p.frame; ctx.lineWidth = 1.5; ctx.strokeRect(38.5, 38.5, W - 77, H - 77);
  }
  /* Her logo when her device has one, else an oval with her initials; then her practice name in spaced capitals. */
  function header(ctx, W, top, spec, p, logo) {
    var cy = top + 50, name = str(spec.practice).toUpperCase();
    if (logo) {
      var k = Math.min(190 / logo.width, 104 / logo.height), w = logo.width * k, h = logo.height * k;
      ctx.drawImage(logo, W / 2 - w / 2, cy - h / 2, w, h);
    } else {
      ctx.strokeStyle = p.accent; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(W / 2, cy, 38, 50, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = p.accent; ctx.textAlign = 'center'; ctx.font = serif(34); ctx.fillText(initials(spec.practice), W / 2, cy + 11);
    }
    ctx.fillStyle = p.accent;
    var size = 21, track = 6;
    for (; size > 13; size -= 1) { ctx.font = sans(size, 600); track = size * 0.28; if (spacedWidth(ctx, name, track) <= W - 220) break; }
    ctx.font = sans(size, 600); spaced(ctx, name, W / 2, cy + 88, track);
    return cy + 88;
  }
  function footer(ctx, W, H, spec, p) {
    if (!spec.demo) return;
    ctx.fillStyle = p.soft; ctx.font = sans(11, 700); spaced(ctx, 'DESIGN SAMPLE  /  FICTIONAL BUSINESS', W / 2, H - 70, 2.2);
  }
  /* A QR code with its quiet zone: a light panel `size` wide, four clear modules on every side, whole pixels per
     module. Drawn the same way as the QR codes in the app's other PDFs (launch-pdf.js). Returns the panel's width. */
  function qrCell(matrix, size) { return Math.max(1, Math.floor(size / (matrix.length + 8))); }
  function qrDraw(ctx, matrix, cx, top, size) {
    var n = matrix.length, cell = qrCell(matrix, size), side = cell * (n + 8), x0 = Math.round(cx - side / 2), y0 = Math.round(top);
    ctx.fillStyle = T.panel; ctx.fillRect(x0, y0, side, side);
    ctx.fillStyle = T.ink;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (matrix[r][c]) ctx.fillRect(x0 + (c + 4) * cell, y0 + (r + 4) * cell, cell, cell);
    return side;
  }
  function qr(url) { try { return root.MMPdf && url ? root.MMPdf.qrMatrix(url) : null; } catch (e) { return null; } }

  /* DOCUMENT. Rows (a menu, a price list, hours) run onto more pages when they do not fit; a policy is numbered and
     runs on line by line. Hours and the price list use the compact top of ChatGPT's reference designs. */
  function documentPages(make, spec, p, logo) {
    var S = SIZES.document, W = S.w, H = S.h, L = 150, R = W - 150, pages = [], ctx, y;
    var limit = spec.closing ? H - 300 : spec.closingLink ? H - 230 : H - 150, compact = COMPACT.indexOf(spec.id) >= 0;
    var title = nice(spec.title), rows = list(spec.rows), hours = rows.length && !rows[0].name, tight = rows.length > 7;
    var rowH = tight ? 66 : hours ? 96 : 84, nameSize = tight ? 32 : 38, priceSize = tight ? 28 : 32;
    function page() {
      var first = !pages.length;
      ctx = make(W, H); pages.push(ctx.canvas); frame(ctx, W, H, p); header(ctx, W, 116, spec, p, logo);
      ctx.fillStyle = p.text; ctx.textAlign = 'center';
      var rule;
      if (first && compact) {
        fit(ctx, title, R - L, 74, 48, function (px) { return serif(px); }); ctx.fillText(title, W / 2, 372);
        if (spec.subtitle) { ctx.fillStyle = p.soft; ctx.font = serif(31, true); ctx.fillText(nice(spec.subtitle), W / 2, 422); }
        rule = 462.5; y = 474;
      } else if (first) {
        fit(ctx, title, R - L, 92, 54, function (px) { return serif(px); }); ctx.fillText(title, W / 2, 452);
        if (spec.subtitle) { ctx.fillStyle = p.soft; ctx.font = serif(36, true); ctx.fillText(nice(spec.subtitle), W / 2, 518); }
        rule = 574.5; y = 600;
      } else { fit(ctx, title, R - L, 46, 30, function (px) { return serif(px); }); ctx.fillText(title, W / 2, 340); rule = 380.5; y = 400; }
      ctx.strokeStyle = p.rule; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L - 10, rule); ctx.lineTo(R + 10, rule); ctx.stroke();
      footer(ctx, W, H, spec, p);
    }
    page();
    var group = null;
    rows.forEach(function (row) {
      var name = nice(str(row.name || row.day)), right = str(row.price || row.hours), mid = str(row.duration), head = str(row.group);
      ctx.font = figures(priceSize); var rightW = ctx.measureText(right).width;
      ctx.font = sans(tight ? 19 : 21); var midW = mid ? ctx.measureText(mid).width : 0;
      var midX = mid ? Math.min(770, R - rightW - 28 - midW) : R - rightW - 10, room = Math.max(220, midX - L - 24);
      // A name that does not fit at a readable size takes more lines. It is never shortened.
      var size = nameSize, lines = [name];
      for (; size > nameSize - 8; size -= 2) { ctx.font = serif(size); if (ctx.measureText(name).width <= room) break; }
      ctx.font = serif(size);
      if (ctx.measureText(name).width > room) lines = wrap(ctx, name, room);
      var h = rowH + (lines.length - 1) * (size + 4), newGroup = head !== group;
      if (y + (newGroup && head ? 62 : 0) + h > limit) { page(); newGroup = true; }
      if (newGroup && head) { y += 30; ctx.fillStyle = p.accent; ctx.font = sans(16, 700); spaced(ctx, head.toUpperCase(), L, y + 14, 4, 'left'); y += 32; }
      group = head;
      var base = y + rowH - 26;
      ctx.fillStyle = p.text; ctx.textAlign = 'right'; ctx.font = figures(priceSize); ctx.fillText(right, R, base);
      if (mid) { ctx.fillStyle = p.soft; ctx.font = sans(tight ? 19 : 21); ctx.textAlign = 'left'; ctx.fillText(mid, midX, base - 1); }
      ctx.fillStyle = p.text; ctx.textAlign = 'left'; ctx.font = serif(size);
      lines.forEach(function (line, i) { ctx.fillText(line, L, base + i * (size + 4)); });
      ctx.strokeStyle = p.rule; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L, y + h + 0.5); ctx.lineTo(R, y + h + 0.5); ctx.stroke();
      y += h;
    });
    var n = 0;
    list(spec.body).forEach(function (pair) {
      var head = nice(str(pair[0])), text = nice(str(pair[1]));
      ctx.font = sans(24); var lines = wrap(ctx, text, R - L - 80 - 120);
      // A heading stays with at least its first two lines.
      if (y + 30 + (head ? 64 : 0) + Math.min(lines.length, 2) * 38 > limit && y > 640) page();
      y += 30; n += 1;
      if (head) {
        ctx.textAlign = 'left'; ctx.fillStyle = p.number; ctx.font = figures(38); ctx.fillText(String(n).padStart(2, '0'), L - 2, y + 44);
        ctx.fillStyle = p.text; fit(ctx, head, R - L - 80, 42, 28, function (px) { return serif(px); }); ctx.fillText(head, L + 80, y + 44); y += 64;
      }
      lines.forEach(function (line) {
        if (y + 38 > limit) { page(); y += 20; }   // a long section runs on to the next page
        y += 38; ctx.fillStyle = p.soft; ctx.font = sans(24); ctx.textAlign = 'left'; ctx.fillText(line, L + 80, y);
      });
      y += 40;
    });
    ctx.textAlign = 'center';
    if (spec.closing) { ctx.fillStyle = p.accent; ctx.font = serif(42, true); ctx.fillText(nice(spec.closing), W / 2, H - 212); }
    if (spec.closingLink) { ctx.fillStyle = p.soft; fit(ctx, bare(spec.closingLink), R - L, 22, 14, function (px) { return sans(px); }); ctx.fillText(bare(spec.closingLink), W / 2, H - 164); }
    return pages;
  }

  /* CARD (5 x 7 in, or 7 x 5 in). The words sit in the middle of the space under her name: the title, an italic line,
     a rule, the body, a QR code on its panel with its link, a closing line. */
  function cardPage(make, spec, p, logo, landscape) {
    var S = landscape ? SIZES.landscape : SIZES.card, W = S.w, H = S.h, ctx = make(W, H), max = W - 240;
    frame(ctx, W, H, p);
    var top = header(ctx, W, landscape ? 86 : 110, spec, p, logo) + 36, bottom = H - (spec.demo ? 108 : 78);
    var ink = p.tone === 'dark' ? p.text : p.accent, soft = p.tone === 'dark' ? p.text : p.soft;
    var matrix = spec.qrUrl ? qr(spec.qrUrl) : null, gift = spec.id === 'gift-certificate', title = nice(spec.title);
    var body = list(spec.body).filter(function (pair) { return str(pair[0]) || str(pair[1]); });
    var text = function (px, color, line, lineH) { return { h: lineH, draw: function (y) { ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.font = sans(px); ctx.fillText(line, W / 2, y + lineH * 0.72); } }; };
    var caps = function (word) { return { h: 44, draw: function (y) { ctx.fillStyle = ink; ctx.font = sans(15, 700); spaced(ctx, word.toUpperCase(), W / 2, y + 34, 3.5); } }; };
    var rule = function () { return { h: 50, draw: function (y) {
      var half = Math.min(300, max / 2); ctx.strokeStyle = p.rule; ctx.fillStyle = p.rule; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(W / 2 - half, y + 24.5); ctx.lineTo(W / 2 + half, y + 24.5); ctx.stroke();
      if (landscape) [-half, half].forEach(function (dx) { ctx.beginPath(); ctx.arc(W / 2 + dx, y + 24.5, 3, 0, Math.PI * 2); ctx.fill(); });
    } }; };
    var gap = function (h) { return { h: h, draw: function () {} }; };
    function build(px) {
      var blocks = [], lineH = Math.round(px * 1.56);
      var titleSize = fit(ctx, title, max, landscape ? 84 : 78, 44, function (s) { return serif(s); });
      blocks.push({ h: titleSize * 1.1, draw: function (y) { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = serif(titleSize); ctx.fillText(title, W / 2, y + titleSize * 0.86); } });
      if (spec.subtitle) {
        ctx.font = serif(px + 9, true);
        wrap(ctx, nice(spec.subtitle), max).forEach(function (line) { blocks.push({ h: px + 22, draw: function (y) { ctx.fillStyle = soft; ctx.textAlign = 'center'; ctx.font = serif(px + 9, true); ctx.fillText(line, W / 2, y + px + 8); } }); });
      }
      if (gift) {
        // The gift certificate leads with its value; then her reference and her own terms.
        var value = str((body[0] || [])[1]), ref = str((body[1] || [])[1]), terms = str((body[2] || [])[1]);
        blocks.push(caps(str((body[0] || [])[0]) || 'Gift certificate'));
        var number = /^[\s$€£¥\d.,]+$/.test(value), valueFont = function (s) { return number ? figures(s) : serif(s); };
        var valueSize = fit(ctx, value, max, 76, 40, valueFont);
        blocks.push({ h: valueSize * 1.2, draw: function (y) { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = valueFont(valueSize); ctx.fillText(value, W / 2, y + valueSize * 0.92); } });
        blocks.push(rule());
        if (ref) blocks.push(text(px - 3, soft, (str(body[1][0]) || 'Reference') + '  ' + ref, lineH));
        ctx.font = sans(px - 2);   // her terms stay readable in print: never under 19 px (7.6 pt)
        wrap(ctx, nice(terms), max + 120).forEach(function (line) { blocks.push(text(px - 2, soft, line, Math.round((px - 2) * 1.5))); });
      } else {
        if (body.length && (landscape || spec.subtitle)) blocks.push(rule());
        body.forEach(function (pair) {
          var head = str(pair[0]), words = str(pair[1]);
          if (head) blocks.push(caps(head));
          ctx.font = sans(px);
          wrap(ctx, shown(words), max).forEach(function (line) { blocks.push(text(px, soft, line, lineH)); });
          blocks.push(gap(10));
        });
      }
      if (matrix) {
        var side = qrCell(matrix, landscape ? 240 : 400) * (matrix.length + 8);
        blocks.push({ h: side + 40, draw: function (y) { qrDraw(ctx, matrix, W / 2, y + 22, landscape ? 240 : 400); } });
        ctx.font = sans(px - 6);
        wrap(ctx, bare(spec.qrUrl), max).forEach(function (line) { blocks.push(text(px - 6, soft, line, Math.round((px - 6) * 1.5))); });
      }
      if (spec.closing) {
        blocks.push(gap(26)); ctx.font = serif(px + 9, true);
        wrap(ctx, nice(spec.closing), max).forEach(function (line) { blocks.push({ h: px + 24, draw: function (y) { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = serif(px + 9, true); ctx.fillText(line, W / 2, y + px + 8); } }); });
      }
      return blocks;
    }
    // Smaller words are tried before the card reports that her words do not fit. 21 px is 8.4 pt in print.
    var sizes = [27, 24, 21], blocks, fits = false;
    for (var i = 0; i < sizes.length && !fits; i++) { blocks = build(sizes[i]); fits = sum(blocks) <= bottom - top; }
    var y = top + Math.max(0, (bottom - top - sum(blocks)) / 2);
    blocks.forEach(function (b) { b.draw(y); y += b.h; });
    footer(ctx, W, H, spec, p);
    ctx.canvas.overflow = !fits;
    return [ctx.canvas];
  }

  /* SOCIAL (1080 x 1080). An arch, a small line above, the words large, the details under. */
  function socialPage(make, spec, p, logo) {
    var S = SIZES.social, W = S.w, H = S.h, ctx = make(W, H), max = 760, top = 440, bottom = 880;
    frame(ctx, W, H, p); header(ctx, W, 116, spec, p, logo);
    ctx.strokeStyle = p.frame; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(108, 872); ctx.lineTo(108, 610); ctx.ellipse(540, 610, 432, 188, 0, Math.PI, Math.PI * 2); ctx.lineTo(972, 872); ctx.stroke();
    var ink = p.tone === 'dark' ? p.text : p.accent, words = nice(str(spec.title)).split(/\s+/);
    var split = SPLIT.indexOf(spec.id) >= 0 && words.length > 1, lines = split ? [[words.slice(0, -1).join(' '), false], [words[words.length - 1], true]] : [[nice(spec.title), false]];
    function build(px, k) {
      var blocks = [], lineH = Math.round(px * 1.47);
      if (spec.eyebrow) blocks.push({ h: 58, draw: function (y) { ctx.fillStyle = ink; ctx.font = sans(21, 600); spaced(ctx, spec.eyebrow.toUpperCase(), W / 2, y + 26, 6); } });
      lines.forEach(function (line) {
        var size = fit(ctx, line[0], max, Math.round((split ? 132 : 112) * k), 56, function (s) { return serif(s, line[1]); });
        blocks.push({ h: size * 0.98, draw: function (y) { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = serif(size, line[1]); ctx.fillText(line[0], W / 2, y + size * 0.78); } });
      });
      blocks.push({ h: 34, draw: function () {} });
      list(spec.body).forEach(function (pair) {
        var head = str(pair[0]), text = str(pair[1]); if (!head && !text) return;
        if (head) blocks.push({ h: 40, draw: function (y) { ctx.fillStyle = ink; ctx.font = sans(16, 700); spaced(ctx, head.toUpperCase(), W / 2, y + 28, 4); } });
        ctx.font = sans(px);
        wrap(ctx, shown(text), max).forEach(function (line) { blocks.push({ h: lineH, draw: function (y) { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = sans(px); ctx.fillText(line, W / 2, y + lineH * 0.73); } }); });
      });
      return blocks;
    }
    // Smaller words first, then a smaller headline, before the post reports that her words do not fit.
    var tries = [[30, 1], [26, 1], [23, 1], [23, 0.8]], blocks, fits = false;
    for (var i = 0; i < tries.length && !fits; i++) { blocks = build(tries[i][0], tries[i][1]); fits = sum(blocks) <= bottom - top; }
    var y = top + Math.max(0, (bottom - top - sum(blocks)) / 2);
    blocks.forEach(function (b) { b.draw(y); y += b.h; });
    footer(ctx, W, H, spec, p);
    ctx.canvas.overflow = !fits;
    return [ctx.canvas];
  }

  function loadImage(url) { return new Promise(function (ok) { if (!url) return ok(null); var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = url; }); }
  function fonts() {
    var f = root.document && root.document.fonts; if (!f || !f.load) return Promise.resolve();
    return Promise.all([serif(40), serif(40, true), figures(32), sans(20, 400), sans(20, 600), sans(20, 700)].map(function (font) { return f.load(font).catch(function () {}); }));
  }
  function draw(spec, opts) {
    var o = opts || {}, scale = o.scale || 2;
    return Promise.all([loadImage(o.logoUrl), fonts()]).then(function (got) {
      var make = function (w, h) { var c = root.document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale); var ctx = c.getContext('2d'); ctx.scale(scale, scale); ctx.textBaseline = 'alphabetic'; return ctx; };
      var p = palette(spec), logo = got[0];
      var pages = spec.layout === 'document' ? documentPages(make, spec, p, logo) : spec.layout === 'social' ? socialPage(make, spec, p, logo) : cardPage(make, spec, p, logo, spec.layout === 'landscape');
      pages.overflow = pages.some(function (c) { return c.overflow === true; });
      return pages;
    });
  }
  function png(canvas) { return new Promise(function (ok, bad) { canvas.toBlob(function (blob) { if (blob) ok(blob); else bad(new Error('encode')); }, 'image/png'); }); }

  /* A small PDF: each canvas is one page, placed edge to edge as a JPEG. */
  function pdf(canvases, layout) {
    var size = (SIZES[layout] || SIZES.document).pt, parts = [], offsets = [], length = 0;
    var bytes = function (s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; };
    var put = function (chunk) { var a = typeof chunk === 'string' ? bytes(chunk) : chunk; parts.push(a); length += a.length; };
    var object = function (n, body, stream) { offsets[n] = length; put(n + ' 0 obj\n' + body + '\n'); if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); };
    var pages = list(canvases), count = pages.length, kids = pages.map(function (_, i) { return (3 + i * 3) + ' 0 R'; }).join(' ');
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, '<< /Type /Pages /Kids [' + kids + '] /Count ' + count + ' >>');
    pages.forEach(function (canvas, i) {
      var page = 3 + i * 3, jpeg = bytes(atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1])), draw = 'q ' + size[0] + ' 0 0 ' + size[1] + ' 0 0 cm /Im0 Do Q';
      object(page, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + size[0] + ' ' + size[1] + '] /Resources << /XObject << /Im0 ' + (page + 2) + ' 0 R >> >> /Contents ' + (page + 1) + ' 0 R >>');
      object(page + 1, '<< /Length ' + draw.length + ' >>', draw);
      object(page + 2, '<< /Type /XObject /Subtype /Image /Width ' + canvas.width + ' /Height ' + canvas.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>', jpeg);
    });
    var total = 3 + count * 3, start = length, xref = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var n = 1; n < total; n++) xref += String(offsets[n]).padStart(10, '0') + ' 00000 n \n';
    put(xref + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
    var out = new Uint8Array(length), at = 0; parts.forEach(function (a) { out.set(a, at); at += a.length; });
    return out;
  }

  var api = { draw: draw, png: png, pdf: pdf, qr: qr, sizes: SIZES, tone: tone, palette: palette, theme: T };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MMFieldKitRender = api;
})(typeof globalThis === 'object' ? globalThis : this);
