/* The Founder Field Kit, Linen collection: drawing and export (Claude, Build 237).

   Draws one resource (a spec from MMFieldKit.build, public/field-kit/linen-layouts.js) on a canvas in the approved
   Linen look, and saves it as a PNG or a PDF. What she previews is the file she gets. Nothing here reads or writes her
   plan. Her logo comes from her device (MMDeviceLogo) as a picture address the screen passes in; it never leaves it.

     MMFieldKitRender.draw(spec, { logoUrl, scale }) -> Promise<canvas[]>  one canvas per page (a long menu runs on)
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

   To extend: a new resource is one line in linen-layouts.js (`defs`) with its words; it draws here by its layout.
   A new look is a second `T` below. Keep sizes in the base pixels of `sizes`; `scale` only sharpens the file. */
(function (root) {
  'use strict';
  var T = { ivory: '#F8F3EA', rose: '#E8D9D1', deep: '#552B33', ink: '#352C27', muted: '#766A5F', rule: '#DDD4C6', frame: '#BFA88A', gold: '#A98665', wine: '#7A3A41' };
  var SIZES = { document: { w: 1224, h: 1584, pt: [612, 792] }, card: { w: 900, h: 1260, pt: [360, 504] }, landscape: { w: 1260, h: 900, pt: [504, 360] }, social: { w: 1080, h: 1080, pt: [540, 540] } };
  var DARK = ['business-contact', 'books-are-open', 'thank-you', 'soft-opening'], ROSE = ['coming-soon', 'meet-provider', 'gift-certificate'];
  var SPLIT = ['books-are-open', 'coming-soon', 'soft-opening'];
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
    return { tone: t, bg: bg, text: t === 'rose' ? accent : T.ink, soft: T.muted, accent: accent, frame: T.frame, rule: T.rule, number: T.gold };
  }

  /* Text helpers. Spaced capitals are drawn letter by letter, so they look the same in every browser. */
  function spacedWidth(ctx, text, track) { var w = 0; for (var i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + (i < text.length - 1 ? track : 0); return w; }
  function spaced(ctx, text, cx, y, track, align) {
    var w = spacedWidth(ctx, text, track), x = align === 'left' ? cx : cx - w / 2;
    ctx.textAlign = 'left';
    for (var i = 0; i < text.length; i++) { ctx.fillText(text[i], x, y); x += ctx.measureText(text[i]).width + track; }
  }
  function wrap(ctx, text, max) {
    var out = [], line = '';
    String(text || '').split(/\s+/).filter(Boolean).forEach(function (word) {
      var next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > max) { out.push(line); line = word; } else line = next;
    });
    if (line) out.push(line);
    return out;
  }
  // The largest size from `px` down to `min` at which the text fits `max` wide.
  function fit(ctx, text, max, px, min, font) { var size = px; for (; size > min; size -= 2) { ctx.font = font(size); if (ctx.measureText(text).width <= max) break; } ctx.font = font(size); return size; }
  var initials = function (name) { return str(name).replace(/\[[^\]]*\]/g, '').split(/\s+/).map(function (w) { return (w.match(/[A-Za-z0-9]/) || [''])[0]; }).filter(Boolean).slice(0, 2).join('').toUpperCase(); };
  var nice = function (text) { return String(text || '').replace(/(\w)'(\w)/g, '$1\u2019$2'); };
  var shown = function (text) { return /^https:\/\//i.test(text) ? bare(text) : nice(text); };
  var bare = function (url) { return str(url).replace(/^https?:\/\//i, '').replace(/\/$/, ''); };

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
  function qrDraw(ctx, matrix, cx, top, size, color) {
    var n = matrix.length, cell = size / n; ctx.fillStyle = color;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (matrix[r][c]) ctx.fillRect(cx - size / 2 + c * cell, top + r * cell, Math.ceil(cell), Math.ceil(cell));
  }
  function qr(url) { try { return root.MMPdf && url ? root.MMPdf.qrMatrix(url) : null; } catch (e) { return null; } }

  /* DOCUMENT. Rows (a menu, a price list, hours) run onto more pages when they do not fit; a policy is numbered. */
  function documentPages(make, spec, p, logo) {
    var S = SIZES.document, W = S.w, H = S.h, L = 150, R = W - 150, pages = [], ctx, y, limit = spec.closing ? H - 300 : H - 150;
    var title = nice(spec.title), rows = list(spec.rows), tight = rows.length > 7, rowH = tight ? 66 : 84, nameSize = tight ? 32 : 38, priceSize = tight ? 28 : 32;
    function page() {
      var first = !pages.length;
      ctx = make(W, H); pages.push(ctx.canvas); frame(ctx, W, H, p); header(ctx, W, 116, spec, p, logo);
      ctx.fillStyle = p.text; ctx.textAlign = 'center';
      if (first) {
        fit(ctx, title, R - L, 92, 54, function (px) { return serif(px); }); ctx.fillText(title, W / 2, 452);
        if (spec.subtitle) { ctx.fillStyle = p.soft; ctx.font = serif(36, true); ctx.fillText(nice(spec.subtitle), W / 2, 518); }
      } else { fit(ctx, title, R - L, 46, 30, function (px) { return serif(px); }); ctx.fillText(title, W / 2, 340); }
      var rule = first ? 574.5 : 380.5;
      ctx.strokeStyle = p.rule; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L - 10, rule); ctx.lineTo(R + 10, rule); ctx.stroke();
      y = first ? 600 : 400;
      footer(ctx, W, H, spec, p);
    }
    page();
    var group = null;
    rows.forEach(function (row) {
      var name = nice(str(row.name || row.day)), right = str(row.price || row.hours), mid = str(row.duration), head = str(row.group);
      ctx.font = figures(priceSize); var rightW = ctx.measureText(right).width;
      ctx.font = sans(tight ? 19 : 21); var midW = mid ? ctx.measureText(mid).width : 0;
      var midX = mid ? Math.min(770, R - rightW - 28 - midW) : R - rightW - 10, room = midX - L - 24;
      // A name that does not fit at a readable size takes a second line.
      var size = nameSize, lines = [name];
      for (; size > nameSize - 8; size -= 2) { ctx.font = serif(size); if (ctx.measureText(name).width <= room) break; }
      ctx.font = serif(size);
      if (ctx.measureText(name).width > room) { lines = wrap(ctx, name, room).slice(0, 2); if (wrap(ctx, name, room).length > 2) lines[1] = lines[1].replace(/\s*\S*$/, '') + '…'; }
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
      ctx.font = sans(24); var lines = wrap(ctx, text, R - L - 80 - 120), need = (head ? 64 : 0) + lines.length * 38 + 70;
      if (y + need > limit && y > 640) page();
      y += 30; n += 1;
      if (head) {
        ctx.textAlign = 'left'; ctx.fillStyle = p.number; ctx.font = figures(38); ctx.fillText(String(n).padStart(2, '0'), L - 2, y + 44);
        ctx.fillStyle = p.text; fit(ctx, head, R - L - 80, 42, 28, function (px) { return serif(px); }); ctx.fillText(head, L + 80, y + 44); y += 64;
      }
      ctx.fillStyle = p.soft; ctx.font = sans(24); ctx.textAlign = 'left';
      lines.forEach(function (line) { y += 38; ctx.fillText(line, L + 80, y); });
      y += 40;
    });
    if (spec.closing) {
      ctx.textAlign = 'center'; ctx.fillStyle = p.accent; ctx.font = serif(42, true); ctx.fillText(nice(spec.closing), W / 2, H - 212);
      if (spec.closingLink) { ctx.fillStyle = p.soft; ctx.font = sans(22); ctx.fillText(bare(spec.closingLink), W / 2, H - 164); }
    }
    return pages;
  }

  /* CARD (5 x 7 in, or 7 x 5 in). The words sit in the middle of the space under her name; a QR sits under them. */
  function cardPage(make, spec, p, logo, landscape) {
    var S = landscape ? SIZES.landscape : SIZES.card, W = S.w, H = S.h, ctx = make(W, H), max = W - 240;
    frame(ctx, W, H, p);
    var top = header(ctx, W, landscape ? 86 : 110, spec, p, logo) + 40, bottom = H - (spec.demo ? 110 : 80);
    var matrix = spec.qrUrl ? qr(spec.qrUrl) : null, blocks = [];
    var title = nice(spec.title), titleSize = fit(ctx, title, max, landscape ? 84 : 78, 44, function (px) { return serif(px); });
    blocks.push({ h: titleSize * 1.1, draw: function (y) { ctx.fillStyle = p.tone === 'dark' ? p.text : p.accent; ctx.textAlign = 'center'; ctx.font = serif(titleSize); ctx.fillText(title, W / 2, y + titleSize * 0.86); } });
    if (landscape) blocks.push({ h: 46, draw: function (y) { ctx.strokeStyle = p.rule; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W / 2 - 300, y + 22.5); ctx.lineTo(W / 2 + 300, y + 22.5); ctx.stroke(); } });
    list(spec.body).forEach(function (pair) {
      var head = str(pair[0]), text = str(pair[1]); if (!head && !text) return;
      if (head) blocks.push({ h: 44, draw: function (y) { ctx.fillStyle = p.accent; ctx.font = sans(15, 700); spaced(ctx, head.toUpperCase(), W / 2, y + 34, 3.5); } });
      ctx.font = sans(27);
      wrap(ctx, shown(text), max).forEach(function (line) { blocks.push({ h: 42, draw: function (y) { ctx.fillStyle = p.tone === 'dark' ? p.text : p.soft; ctx.textAlign = 'center'; ctx.font = sans(27); ctx.fillText(line, W / 2, y + 30); } }); });
      blocks.push({ h: 10, draw: function () {} });
    });
    if (matrix) {
      var size = landscape ? 220 : 300;
      blocks.push({ h: size + 44, draw: function (y) { qrDraw(ctx, matrix, W / 2, y + 30, size, T.ink); } });
      blocks.push({ h: 46, draw: function (y) { ctx.fillStyle = p.soft; ctx.textAlign = 'center'; fit(ctx, bare(spec.qrUrl), max, 22, 14, function (px) { return sans(px); }); ctx.fillText(bare(spec.qrUrl), W / 2, y + 36); } });
    }
    var total = blocks.reduce(function (sum, b) { return sum + b.h; }, 0), y = top + Math.max(0, (bottom - top - total) / 2);
    blocks.forEach(function (b) { b.draw(y); y += b.h; });
    footer(ctx, W, H, spec, p);
    return [ctx.canvas];
  }

  /* SOCIAL (1080 x 1080). An arch, a small line above, the words large, one line under. */
  function socialPage(make, spec, p, logo) {
    var S = SIZES.social, W = S.w, H = S.h, ctx = make(W, H), max = 760;
    frame(ctx, W, H, p); header(ctx, W, 116, spec, p, logo);
    ctx.strokeStyle = p.frame; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(108, 872); ctx.lineTo(108, 610); ctx.ellipse(540, 610, 432, 188, 0, Math.PI, Math.PI * 2); ctx.lineTo(972, 872); ctx.stroke();
    var ink = p.tone === 'dark' ? p.text : p.accent, words = nice(str(spec.title)).split(/\s+/), blocks = [];
    var split = SPLIT.indexOf(spec.id) >= 0 && words.length > 1, lines = split ? [[words.slice(0, -1).join(' '), false], [words[words.length - 1], true]] : [[nice(spec.title), false]];
    if (spec.eyebrow) blocks.push({ h: 58, draw: function (y) { ctx.fillStyle = ink; ctx.font = sans(21, 600); spaced(ctx, spec.eyebrow.toUpperCase(), W / 2, y + 26, 6); } });
    lines.forEach(function (line) {
      var size = fit(ctx, line[0], max, 132, 56, function (px) { return serif(px, line[1]); });
      blocks.push({ h: size * 0.98, draw: function (y) { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = serif(size, line[1]); ctx.fillText(line[0], W / 2, y + size * 0.78); } });
    });
    blocks.push({ h: 34, draw: function () {} });
    list(spec.body).forEach(function (pair) {
      var head = str(pair[0]), text = str(pair[1]); if (!head && !text) return;
      if (head) blocks.push({ h: 40, draw: function (y) { ctx.fillStyle = ink; ctx.font = sans(16, 700); spaced(ctx, head.toUpperCase(), W / 2, y + 28, 4); } });
      ctx.font = sans(30);
      wrap(ctx, shown(text), max).forEach(function (line) { blocks.push({ h: 44, draw: function (y) { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = sans(30); ctx.fillText(line, W / 2, y + 32); } }); });
    });
    var total = blocks.reduce(function (sum, b) { return sum + b.h; }, 0), y = 440 + Math.max(0, (880 - 440 - total) / 2);
    blocks.forEach(function (b) { b.draw(y); y += b.h; });
    footer(ctx, W, H, spec, p);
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
      return spec.layout === 'document' ? documentPages(make, spec, p, logo) : spec.layout === 'social' ? socialPage(make, spec, p, logo) : cardPage(make, spec, p, logo, spec.layout === 'landscape');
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
