/* The Decision Library core (Build 207). Pure functions, no file or network access, so the compiler
   (scripts/guides.mjs), the Worker and the tests share one set of rules.

   An article is one file in content/guides/<slug>.md: a JSON publishing record between "---json" and "---",
   then the body in a small markdown subset (docs/marketing/publishing-workflow.md lists every block).
   parseArticle() reads it, checkLibrary() runs the publishing gate (errors block publication, warnings ask for
   review), linkIndex() builds the incoming and outgoing link index and the related-guide suggestions, and
   renderBody() turns the body into HTML once, at compile time. */

export const SITE = 'https://medspamilestone.com';
export const STATUSES = ['draft', 'review', 'approved'];
export const DEMOS = ['suite-tour', 'suite-compare', 'app-steps', 'facial-basket', 'rent-cover', 'lease-exit', 'left-over', 'my-line', 'count-back', 'ten-check', 'month-bills', 'machine-payback'];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SRC = /^guide-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const WHEN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/;
const EM = /—/;

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const isLive = (a, now = Date.now()) => a.status === 'approved' && !!a.approval && Date.parse(a.publishAt) <= now;

/* ---------- reading a file ---------- */
export function parseArticle(text, file = '') {
  const src = String(text).replace(/\r\n/g, '\n').replace(/^﻿/, '');
  const m = src.match(/^---json\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { file, error: 'The file must start with ---json, the publishing record, then --- and the body.' };
  let meta;
  try { meta = JSON.parse(m[1]); } catch (e) { return { file, error: 'The publishing record is not valid JSON: ' + e.message }; }
  return { file, ...meta, body: m[2].trim() + '\n' };
}

/* ---------- the body: a small markdown subset ---------- */
// Blocks: ## and ### headings, paragraphs, - lists, 1. lists, - [ ] checklists, | tables |, > pull quotes,
// and fenced blocks ":::name args" ... ":::" (answer, ember, numbers, compare, checklist, note, figure, demo, video, next).
export function parseBody(body) {
  const lines = String(body).replace(/\r\n/g, '\n').split('\n'), out = [];
  let i = 0;
  const para = [];
  const flush = () => { if (para.length) { out.push({ t: 'p', text: para.join(' ') }); para.length = 0; } };
  while (i < lines.length) {
    const line = lines[i], trim = line.trim();
    if (!trim) { flush(); i++; continue; }
    let m;
    if ((m = trim.match(/^:::\s*([a-z]+)\s*(.*)$/)) && m[1]) {
      flush();
      const inner = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ':::') inner.push(lines[i++]);
      if (i >= lines.length) out.push({ t: 'error', text: 'A ":::' + m[1] + '" block is not closed with ":::".' });
      i++;
      out.push({ t: 'block', name: m[1], args: m[2].trim(), inner: inner.join('\n').trim(), kids: ['answer', 'ember', 'checklist', 'note'].includes(m[1]) ? parseBody(inner.join('\n')) : null });
      continue;
    }
    if ((m = trim.match(/^(#{2,3})\s+(.+)$/))) { flush(); out.push({ t: 'h' + m[1].length, text: m[2].trim() }); i++; continue; }
    if (trim.startsWith('|')) {
      flush();
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i++].trim());
      const cells = r => r.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      const body = rows.filter(r => !/^\|[\s:|-]+\|$/.test(r)).map(cells);
      out.push({ t: 'table', head: body[0] || [], rows: body.slice(1) });
      continue;
    }
    if (/^>\s?/.test(trim)) {
      flush();
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) q.push(lines[i++].trim().replace(/^>\s?/, ''));
      out.push({ t: 'quote', text: q.join(' ') });
      continue;
    }
    if (/^- \[[ x]\]\s+/.test(trim)) {
      flush();
      const items = [];
      while (i < lines.length && /^- \[[ x]\]\s+/.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^- \[[ x]\]\s+/, ''));
      out.push({ t: 'check', items });
      continue;
    }
    if (/^[-*]\s+/.test(trim)) {
      flush();
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^[-*]\s+/, ''));
      out.push({ t: 'ul', items });
      continue;
    }
    if (/^\d+\.\s+/.test(trim)) {
      flush();
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^\d+\.\s+/, ''));
      out.push({ t: 'ol', items });
      continue;
    }
    para.push(trim);
    i++;
  }
  flush();
  return out;
}

export const slugify = s => String(s).toLowerCase().replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export const startLink = (src, place, hash = '') => '/start?src=' + encodeURIComponent(src || 'guide-library') + '&amp;at=' + place + esc(hash);

/* A link to a guide that is not open yet is plain text until its time comes (Build 291), so a guide can point to
   tonight's or next week's guide today. In a preview every link works and stays in the preview. */
export const openLinks = (html, isOpen, preview) => html.replace(/<a class="g-link" href="(\/guides\/[a-z0-9-]+)(#[^"]*)?" data-guide-link="([a-z0-9-]+)">(.*?)<\/a>/g, (m, path, hash, slug, label) =>
  !isOpen(slug) ? label : preview ? '<a class="g-link" href="' + path + '?preview=1' + (hash || '') + '" data-guide-link="' + slug + '">' + label + '</a>' : m);

/* Inline: **bold**, *italic*, [text](https://...), [text](guide:slug), [text](/start), and [^source-id]. */
export function inline(text, ctx) {
  let s = esc(text);
  s = s.replace(/\[\^([a-z0-9-]+)\]/g, (_, id) => {
    const n = ctx.cite(id);
    return n ? '<sup class="g-cite"><a href="#source-' + id + '" aria-label="Source ' + n + '">' + n + '</a></sup>' : '';
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const raw = href.replace(/&amp;/g, '&');
    if (raw.startsWith('guide:')) {
      const target = raw.slice(6).split('#');
      ctx.link(target[0]);
      return '<a class="g-link" href="/guides/' + esc(target[0]) + (target[1] ? '#' + esc(target[1]) : '') + '" data-guide-link="' + esc(target[0]) + '">' + label + '</a>';
    }
    // Build 291: a link to the landing page inside the text says which guide sent her, like the buttons do.
    if (/^\/start(#[a-z-]+)?$/.test(raw)) { ctx.local('/start'); return '<a class="g-link" href="' + startLink(ctx.src, 'text', raw.slice(6)) + '" data-guide-cta="text">' + label + '</a>'; }
    if (raw.startsWith('/') && !raw.startsWith('//')) { ctx.local(raw); return '<a class="g-link" href="' + esc(raw) + '">' + label + '</a>'; }
    if (raw.startsWith('#')) return '<a class="g-link" href="' + esc(raw) + '">' + label + '</a>';
    if (!/^https:\/\//.test(raw)) { ctx.problem('Link "' + raw + '" must start with https://, /, # or guide:'); return label; }
    const rel = ctx.rel(raw);
    return '<a class="g-link g-ext" href="' + esc(raw) + '" rel="' + rel + '" target="_blank">' + label + '</a>';
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s;
}

/* ---------- rendering the body once, at compile time ---------- */
export function renderBody(article, { media = {}, demos = {}, videos = {} } = {}) {
  const cites = [], links = new Set(), locals = new Set(), problems = [], toc = [], figures = [], demosUsed = [], videosUsed = [];
  const srcById = Object.fromEntries((article.sources || []).map(s => [s.id, s]));
  const ctx = {
    src: article.cta && article.cta.src,
    cite: id => { if (!srcById[id]) { problems.push('Citation [^' + id + '] has no source with that id.'); return 0; } if (!cites.includes(id)) cites.push(id); return cites.indexOf(id) + 1; },
    link: slug => links.add(slug),
    local: href => locals.add(href),
    problem: p => problems.push(p),
    rel: url => {
      const s = (article.sources || []).find(x => x.url === url);
      return s && s.rel === 'sponsored' ? 'sponsored noopener' : s && s.rel === 'ugc' ? 'ugc noopener' : 'noopener';
    }
  };
  const used = new Set();
  const anchor = text => { let id = slugify(text.replace(/\*|\[|\]|\(.*?\)/g, '')) || 'section'; let n = 2; const base = id; while (used.has(id)) id = base + '-' + n++; used.add(id); return id; };
  const pic = (asset, cls, eager) => {
    const a = media[asset];
    if (!a) { problems.push('Image "' + asset + '" is not in content/media/manifest.json.'); return ''; }
    figures.push(asset);
    return picture(a, cls, eager);
  };
  ctx.pic = pic;   // Build 287: a demo can place pictures from the manifest (app-steps)
  const html = blocks => blocks.map(b => {
    switch (b.t) {
      case 'error': problems.push(b.text); return '';
      case 'p': return '<p>' + inline(b.text, ctx) + '</p>';
      case 'h2': { const id = anchor(b.text); toc.push({ id, text: b.text.replace(/\*\*/g, '') }); return '<h2 id="' + id + '">' + inline(b.text, ctx) + '</h2>'; }
      case 'h3': {
        const id = anchor(b.text), n = b.text.match(/^(\d+)\.\s+(.*)$/);
        return n ? '<h3 id="' + id + '" class="g-q"><span class="g-qn" aria-hidden="true">' + n[1].padStart(2, '0') + '</span><span>' + inline(n[2], ctx) + '</span></h3>' : '<h3 id="' + id + '">' + inline(b.text, ctx) + '</h3>';
      }
      case 'ul': return '<ul class="g-ul">' + b.items.map(x => '<li>' + inline(x, ctx) + '</li>').join('') + '</ul>';
      case 'ol': return '<ol class="g-ol">' + b.items.map(x => '<li>' + inline(x, ctx) + '</li>').join('') + '</ol>';
      case 'check': return '<ul class="g-check">' + b.items.map(x => '<li>' + inline(x, ctx) + '</li>').join('') + '</ul>';
      case 'quote': return '<blockquote class="g-pull"><p>' + inline(b.text, ctx) + '</p></blockquote>';
      case 'table': return table(b.head, b.rows, '', ctx);
      case 'block': return block(b);
      default: return '';
    }
  }).join('\n');
  function table(head, rows, cls, c) {
    // Build 287: a table of sentences, not numbers. Its cells wrap, and on a phone each row becomes a card.
    if (rows.some(r => r.slice(1).some(cell => cell.replace(/\[\^[^\]]+\]/g, '').length > 26))) {
      return '<div class="g-table-wrap words' + (cls ? ' ' + cls : '') + '"><table class="g-table"><thead><tr>' + head.map(h => '<th scope="col">' + inline(h, c) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + r.map((cell, k) => k === 0 ? '<th scope="row">' + inline(cell, c) + '</th>' : '<td data-k="' + esc(head[k] || '') + '"><span>' + inline(cell, c) + '</span></td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    }
    return '<div class="g-table-wrap' + (cls ? ' ' + cls : '') + '"><table class="g-table"><thead><tr>' + head.map(h => '<th scope="col">' + inline(h, c) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map((cell, k) => k === 0 ? '<th scope="row">' + inline(cell, c) + '</th>' : '<td>' + inline(cell, c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  function block(b) {
    switch (b.name) {
      case 'answer': return '<div class="g-answer"><p class="g-label">The short answer</p>' + html(b.kids) + '</div>';
      case 'ember': return '<aside class="g-ember" aria-label="Ember\'s take"><img src="/images/ember/thoughtful.svg" width="44" height="44" alt="" loading="lazy" decoding="async"><div><p class="g-label">Ember\'s take</p>' + html(b.kids) + '</div></aside>';
      case 'note': return '<div class="g-note">' + html(b.kids) + '</div>';
      case 'checklist': {
        const id = 'checklist';
        return '<section class="g-share" id="' + id + '" aria-label="' + esc(b.args || 'Checklist') + '"><p class="g-share-brand">Medspa Milestone</p><h2 class="g-share-title">' + inline(b.args || 'Checklist', ctx) + '</h2>' + html(b.kids) + '<p class="g-share-foot">Make the big decisions before they become expensive mistakes. · medspamilestone.com</p><button type="button" class="g-print" data-print>Print or save this checklist</button></section>';
      }
      case 'numbers': {
        const rows = b.inner.split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);
        const cap = rows.filter(r => r[0] === 'note').map(r => r.slice(1).join(' | '));
        const cells = rows.filter(r => r[0] !== 'note');
        return '<figure class="g-numbers"><div class="g-num-row">' + cells.map((r, k) => '<div class="g-num' + (r[3] === 'key' ? ' key' : '') + '"><p class="g-num-k">' + inline(r[0], ctx) + '</p><p class="g-num-v">' + esc(r[1] || '') + '</p><p class="g-num-l">' + inline(r[2] || '', ctx) + '</p></div>').join('') + '</div>' + (cap.length ? '<figcaption>' + cap.map(x => inline(x, ctx)).join(' ') + '</figcaption>' : '') + '</figure>';
      }
      case 'compare': {
        const sub = parseBody(b.inner), t = sub.find(x => x.t === 'table'), rest = sub.filter(x => x.t !== 'table');
        if (!t) { problems.push(':::compare needs a table.'); return ''; }
        return '<figure class="g-compare">' + (b.args ? '<p class="g-label">' + inline(b.args, ctx) + '</p>' : '') + table(t.head, t.rows, 'last-total', ctx) + (rest.length ? '<figcaption>' + html(rest) + '</figcaption>' : '') + '</figure>';
      }
      case 'figure': {
        const [asset, ...cap] = b.args.split(/\s+/);
        // Build 359: a wide photo takes the width of the column and keeps its place while it loads, so the words under it never jump.
        const shape = media[asset], wide = shape && shape.width > shape.height;
        // Build 360: a photo Luis has not approved travels like a film in review: test shows it with a tag, the website drops it.
        const held = shape && shape.approved !== true, fig = '<figure class="g-figure' + (wide ? ' is-wide" style="--w:' + Number(shape.width) + 'px' : '') + '">' + pic(asset, '', false) + (b.inner || media[asset]?.caption ? '<figcaption>' + (held ? '<span class="g-video-tag">Review photo. Not on the website.</span> ' : '') + inline(b.inner || media[asset].caption, ctx) + '</figcaption>' : '') + '</figure>';
        return held ? '<!--g-video-review-->' + fig + '<!--/g-video-review-->' : fig;
      }
      // Build 291: a small look at the real app, in the middle of a guide. ":::app <picture> [#section of /start]",
      // then "title | ...", the text, and "button | ...".
      case 'app': {
        const [asset, hash = ''] = b.args.split(/\s+/), ls = b.inner.split('\n').map(x => x.trim()).filter(Boolean);
        const part = k => { const l = ls.find(x => x.startsWith(k + ' |')); return l ? l.slice(k.length + 2).trim() : ''; };
        if (!part('title') || !part('button')) problems.push(':::app needs a title and a button.');
        if (hash && !/^#[a-z-]+$/.test(hash)) problems.push(':::app section "' + hash + '" must look like #numbers.');
        ctx.local('/start');
        return '<aside class="g-app" aria-label="From the app"><div class="g-app-pic">' + pic(asset, '', false) + '</div><div class="g-app-text"><p class="g-label">From the app</p><p class="g-app-title">' + inline(part('title'), ctx) + '</p>' +
          ls.filter(x => !/^(title|button) \|/.test(x)).map(x => '<p>' + inline(x, ctx) + '</p>').join('') + '<a class="g-btn" href="' + startLink(ctx.src, 'app', hash) + '" data-guide-cta="app">' + esc(part('button')) + '</a></div></aside>';
      }
      // Build 354: one short film inside a guide. ":::video <id>", with the film's facts in content/media/videos.json.
      // It never plays by itself, and "Read the video" says everything it shows, so the guide works without it.
      // A film that is not approved is wrapped in review marks: the website drops it, a preview shows it (server/guides.mjs).
      case 'video': {
        const id = b.args.split(/\s+/)[0], v = videos[id];
        if (!v) { problems.push('Video "' + id + '" is not in content/media/videos.json.'); return ''; }
        if (videosUsed.includes(id)) { problems.push('Video "' + id + '" is used twice.'); return ''; }
        // Build 359: a film block left open would swallow the words under it. Say so instead.
        if (b.inner) { problems.push(':::video ' + id + ' takes no lines inside. Close it with ::: on the next line.'); return ''; }
        videosUsed.push(id);
        const review = v.status !== 'approved';
        const rows = (v.read || []).map(r => '<li><span class="g-video-at">' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></li>').join('');
        const fig = '<figure class="g-video' + (review ? ' is-review' : '') + '" data-video="' + esc(id) + '">' +
          '<video controls playsinline preload="none" width="' + Number(v.width) + '" height="' + Number(v.height) + '" poster="/' + esc(v.poster) + '" aria-label="' + esc(v.title) + '"><source src="/' + esc(v.file) + '" type="video/mp4"></video>' +
          '<p class="g-video-off" hidden>This video can’t play right now. Everything it shows is written below.</p>' +
          '<figcaption>' + (review ? '<span class="g-video-tag">Review cut. Not on the website.</span> ' : '') + esc(v.caption) + '</figcaption>' +
          '<details class="g-video-read"><summary>Read the video</summary><ol>' + rows + '</ol>' + (v.note ? '<p>' + esc(v.note) + '</p>' : '') + '</details></figure>';
        return review ? '<!--g-video-review-->' + fig + '<!--/g-video-review-->' : fig;
      }
      // Build 359: "Where are you right now?" She taps the line that fits her and lands on one guide.
      // Rows: what she says | guide:slug | where it takes her. A row whose guide is not open yet is hidden by the page.
      case 'next': {
        const rows = b.inner.split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);
        if (rows.length < 2 || rows.some(r => !/^guide:[a-z0-9-]+$/.test(r[1] || '') || !r[2])) { problems.push(':::next needs two or more rows: what she says | guide:slug | where it takes her.'); return ''; }
        const title = b.args || 'Where are you right now?';
        return '<nav class="g-next" aria-label="' + esc(title) + '"><p class="g-label">Your next step</p><p class="g-next-title">' + inline(title, ctx) + '</p><ul>' +
          rows.map(r => '<li><span class="g-next-say">' + inline(r[0], ctx) + '</span><span class="g-next-go">' + inline('[' + r[2] + '](' + r[1] + ')', ctx) + '</span></li>').join('') + '</ul></nav>';
      }
      case 'demo': {
        const id = b.args.split(/\s+/)[0];
        if (!DEMOS.includes(id)) { problems.push('Demo "' + id + '" is not one of: ' + DEMOS.join(', ') + '.'); return ''; }
        demosUsed.push(id);
        const d = demos[id];
        return d ? d(b.inner, ctx) : '<div class="g-demo" data-demo="' + id + '"></div>';
      }
      default: problems.push('Unknown block ":::' + b.name + '".'); return '';
    }
  }
  const out = html(parseBody(article.body || ''));
  return { html: out, toc, cites, links: [...links], locals: [...locals], problems, figures, demos: demosUsed, videos: videosUsed, words: wordCount(article.body) };
}

/* Build 350. The questions a guide answers under "Common questions", as plain text, for the page's FAQ data.
   Only what is printed on the page: a paragraph under that heading that opens with a bold question. */
const plainText = s => String(s).replace(/\[\^[^\]]+\]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|__/g, '').replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
export function faqOf(body) {
  const out = []; let on = false;
  for (const b of parseBody(body)) {
    if (b.t === 'h2') { on = /^common questions$/i.test(b.text.trim()); continue; }
    const m = on && b.t === 'p' && b.text.match(/^\*\*(.+?\?)\*\*\s+(.+)$/);
    if (m) out.push({ q: plainText(m[1]), a: plainText(m[2]) });
  }
  return out;
}

export function wordCount(body) { return (String(body || '').replace(/:::[a-z]+.*$/gm, '').replace(/[|#>*\[\]()-]/g, ' ').match(/[A-Za-z0-9$][\w$,.'’]*/g) || []).length; }

/* <picture> with WebP srcset, intrinsic size and lazy loading below the fold. */
export function picture(a, cls = '', eager = false) {
  const v = (a.variants || []).slice().sort((x, y) => x.w - y.w);
  const largest = v[v.length - 1];
  const src = largest ? largest.file : a.file;
  const w = largest ? largest.w : a.width, h = largest ? Math.round(largest.w * a.height / a.width) : a.height;
  const srcset = v.map(x => x.file + ' ' + x.w + 'w').join(', ');
  return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="/' + esc(src) + '"' + (srcset ? ' srcset="' + esc(srcset.split(', ').map(x => '/' + x).join(', ')) + '" sizes="(min-width: 760px) 680px, calc(100vw - 40px)"' : '') +
    ' width="' + w + '" height="' + h + '" alt="' + esc(a.decorative ? '' : a.alt) + '"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
}

/* ---------- the publishing gate ---------- */
const REQUIRED = ['id', 'slug', 'status', 'headline', 'seoTitle', 'description', 'dek', 'category', 'pillar', 'author', 'publishAt', 'searchIntent', 'cta', 'sources'];

export function checkArticle(a, lib) {
  const errors = [], warnings = [], live = a.status === 'approved';
  const err = (area, msg) => errors.push({ area, msg }), warn = (area, msg) => warnings.push({ area, msg });
  if (a.error) { err('record', a.error); return { errors, warnings }; }
  for (const k of REQUIRED) if (a[k] === undefined || a[k] === null || a[k] === '') err('record', 'Missing "' + k + '".');
  if (['editorial', 'feed', 'feed-json'].includes(a.slug)) err('record', 'The slug "' + a.slug + '" is reserved for a library page.');
  if (a.slug && !SLUG.test(a.slug)) err('record', 'Slug "' + a.slug + '" must be lowercase words joined by hyphens.');
  if (a.file && a.slug && !a.file.replace(/\\/g, '/').endsWith('/' + a.slug + '.md')) err('record', 'The file name must be ' + a.slug + '.md.');
  if (a.status && !STATUSES.includes(a.status)) err('record', 'Status must be one of: ' + STATUSES.join(', ') + '.');
  if (a.publishAt && !WHEN.test(a.publishAt)) err('record', 'publishAt needs a date, time and offset, like 2026-12-14T21:00:00-05:00.');
  if (a.updated && !DAY.test(a.updated)) err('record', '"updated" must be a date like 2026-12-20.');
  if (a.updated && a.publishAt && a.updated < a.publishAt.slice(0, 10)) err('record', '"updated" cannot be before the publish date.');
  if (live && !(a.approval && a.approval.by && DAY.test(a.approval.date || ''))) err('approval', 'An approved guide needs approval.by and approval.date from the founder.');
  if (!live && a.approval) warn('approval', 'Approval is filled in but status is "' + a.status + '".');
  if (a.category && !lib.topics[a.category]) err('record', 'Category "' + a.category + '" is not in content/guides/topics.json.');
  // Build 346: every guide is one of the five kinds (content/guides/pillars.json). The kind decides how the page ends:
  // "plan" offers the free call and the app, "call" offers the free call, "question" leaves one question and sells nothing.
  const pillar = (lib.pillars || {})[a.pillar] || {};
  if (a.pillar && !(lib.pillars || {})[a.pillar]) err('record', 'Pillar "' + a.pillar + '" is not in content/guides/pillars.json.');
  if (a.next && (a.next === a.slug || !lib.articles.some(x => x.slug === a.next))) err('links', 'next "' + a.next + '" is not another guide.');
  if (pillar.end === 'question' && !/\?$/.test(String((a.cta && a.cta.line) || '').trim())) err('conversion', 'A post in "' + pillar.name + '" ends with one question. Put it in cta.line.');
  // Build 357: "ask" is the one question from Luis that opens the box at the end of the guide. A guide may go without one.
  if (a.ask != null && (typeof a.ask !== 'string' || !/\?$/.test(a.ask.trim()) || a.ask.trim().length > 90)) err('conversion', '"ask" is one short question for the reader: 90 letters at most, ending in a question mark.');
  if (a.author && !lib.authors[a.author]) err('record', 'Author "' + a.author + '" is not in content/guides/authors.json.');
  if (a.reviewer && !lib.authors[a.reviewer]) err('record', 'Reviewer "' + a.reviewer + '" is not in content/guides/authors.json.');
  // Search fields
  if (a.seoTitle && (a.seoTitle.length > 65)) warn('metadata', 'SEO title is ' + a.seoTitle.length + ' characters. Google usually shows about 60.');
  if (a.description && (a.description.length < 70 || a.description.length > 160)) warn('metadata', 'Meta description is ' + a.description.length + ' characters. Aim for 70 to 160.');
  if (a.cta && !SRC.test(a.cta.src || '')) err('conversion', 'cta.src must look like guide-suite-rental.');
  const dupSrc = lib.articles.filter(x => x !== a && x.cta && a.cta && x.cta.src === a.cta.src);
  if (dupSrc.length) err('conversion', 'cta.src "' + a.cta.src + '" is also used by ' + dupSrc.map(x => x.slug).join(', ') + '.');
  if (lib.articles.filter(x => x.slug === a.slug).length > 1) err('record', 'Another guide uses the slug "' + a.slug + '".');
  if (lib.articles.filter(x => x.id === a.id).length > 1) err('record', 'Another guide uses the id "' + a.id + '".');
  for (const old of a.previousSlugs || []) if (lib.articles.some(x => x.slug === old)) err('record', 'previousSlugs "' + old + '" is the slug of a live guide.');
  // Copy
  const copy = JSON.stringify([a.headline, a.seoTitle, a.description, a.dek, a.kicker, a.body, a.cta, a.ask]);
  if (EM.test(copy)) err('copy', 'An em dash is in the copy. Use a comma, a period or "to".');
  // Sources
  const sources = a.sources || [];
  const ids = new Set();
  for (const s of sources) {
    const at = 'Source "' + (s.id || '?') + '"';
    if (!s.id || ids.has(s.id)) err('sources', at + ' needs a unique id.');
    ids.add(s.id);
    if (!/^https:\/\//.test(s.url || '')) err('sources', at + ' needs an https url.');
    if (!s.title || !s.publisher) err('sources', at + ' needs a title and publisher.');
    if (!['government', 'vendor', 'professional', 'research', 'news', 'other'].includes(s.type)) err('sources', at + ' type must be government, vendor, professional, research, news or other.');
    if (!DAY.test(s.verified || '')) err('sources', at + ' needs the date it was checked (verified).');
    if (!s.claim) warn('sources', at + ' should say which claim it supports.');
    if (s.status !== 'verified') (live ? err : warn)('sources', at + ' is "' + (s.status || 'unverified') + '": ' + (s.note || 'check it against the page before publishing.'));
    if (s.verified && daysBetween(s.verified, lib.today) > 180) warn('freshness', at + ' was checked ' + s.verified + '. Check it again.');
  }
  if (!sources.length) warn('sources', 'No sources. Material price, law or vendor claims need one.');
  // Body
  const r = lib.rendered[a.slug];
  if (r) {
    for (const p of r.problems) err('body', p);
    for (const s of sources) if (!r.cites.includes(s.id) && !s.listOnly) warn('sources', 'Source "' + s.id + '" is never cited in the body.');
    // A story (pillars.json, "story") may be short and run without headings. A guide may not.
    if (!r.toc.length && !pillar.story) err('body', 'The body needs at least one ## heading.');
    if (r.words < 600 && !pillar.story) warn('body', 'Only ' + r.words + ' words. A guide should fully answer the question.');
    for (const slug of r.links) {
      const t = lib.articles.find(x => x.slug === slug);
      if (!t) err('links', 'Links to guide "' + slug + '", which does not exist.');
      else if (live && !(t.status === 'approved' && t.publishAt <= a.publishAt)) warn('links', 'Links to "' + slug + '", which opens later. It stays plain text until then.');
    }
    for (const href of r.locals) if (!lib.localOk(href)) err('links', 'Link "' + href + '" is not a page on this site.');
    if (a.demo && !r.demos.includes(a.demo)) warn('demo', 'Record names demo "' + a.demo + '" but the body has no :::demo ' + a.demo + ' block.');
    for (const d of r.demos) if (!DEMOS.includes(d)) err('demo', 'Unknown demo "' + d + '".');
    if (pillar.end === 'question' && (a.demo || r.demos.length || /data-guide-cta=/.test(r.html))) err('conversion', 'A post in "' + pillar.name + '" sells nothing: take out the app demo and the links to the app.');
  }
  // Images
  const imgs = [a.heroImage, a.socialImage, ...(r ? r.figures : [])].filter(Boolean);
  for (const id of imgs) {
    const m = lib.media[id];
    if (!m) { err('images', 'Image "' + id + '" is not in the manifest.'); continue; }
    if (!m.decorative && !(m.alt && m.alt.length >= 10)) err('images', 'Image "' + id + '" needs alt text that describes it.');
    if (m.alt && m.alt.length > 140) warn('images', 'Alt text for "' + id + '" is long. Describe the picture, do not stuff keywords.');
    if (!['owned', 'licensed', 'authorized'].includes(m.rights)) err('images', 'Image "' + id + '" needs rights: owned, licensed or authorized.');
    if (live && m.approved !== true) {
      if (id !== a.heroImage && r && r.html.includes('<!--g-video-review--><figure class="g-figure')) warn('images', 'Photo "' + id + '" is in review. Test shows it, the website drops it.');
      else err('images', 'Image "' + id + '" is not approved for use yet.');
    }
    if (!(m.variants || []).length) warn('images', 'Image "' + id + '" has no resized copies. Run npm run guides:media.');
    if (!lib.fileOk(m.file)) err('images', 'Image file "' + m.file + '" is missing.');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) err('images', 'Image id "' + id + '" must be lowercase words joined by hyphens.');
  }
  if (!a.heroImage) warn('images', 'No hero photo yet. The page uses the typographic header.');
  if (a.demo && !DEMOS.includes(a.demo)) err('demo', 'Demo "' + a.demo + '" is not one we have.');
  return { errors, warnings };
}

export function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }

/* ---------- links: index, orphans, related guides ---------- */
export function linkIndex(articles, rendered) {
  const out = {}, inc = {};
  for (const a of articles) { out[a.slug] = (rendered[a.slug]?.links || []).filter(s => s !== a.slug); inc[a.slug] = []; }
  for (const a of articles) for (const t of out[a.slug]) if (inc[t]) inc[t].push(a.slug);
  const related = {}, suggestions = {};
  for (const a of articles) {
    const scored = articles.filter(b => b !== a).map(b => ({ slug: b.slug, score: relScore(a, b), why: relWhy(a, b) })).filter(x => x.score > 0).sort((x, y) => y.score - x.score || x.slug.localeCompare(y.slug));
    const manual = (a.related || []).filter(s => articles.some(b => b.slug === s));
    related[a.slug] = [...manual, ...scored.map(x => x.slug).filter(s => !manual.includes(s))];
    // Older guides that should link to this one and do not yet.
    suggestions[a.slug] = scored.filter(x => !out[x.slug]?.includes(a.slug)).slice(0, 5).map(x => ({ from: x.slug, why: x.why }));
  }
  return { out, in: inc, related, suggestions, orphans: articles.filter(a => !inc[a.slug].length).map(a => a.slug) };
}
const overlap = (x = [], y = []) => x.filter(v => y.includes(v));
function relScore(a, b) {
  return (a.category === b.category ? 3 : 0) + overlap(a.brands, b.brands).length * 3 + overlap(a.services, b.services).length * 2 + overlap(a.tags, b.tags).length + (a.milestone && a.milestone === b.milestone ? 2 : 0) + (JOURNEY.indexOf(b.journey) === JOURNEY.indexOf(a.journey) + 1 ? 1 : 0);
}
function relWhy(a, b) {
  const w = [];
  if (a.category === b.category) w.push('same topic');
  const br = overlap(a.brands, b.brands); if (br.length) w.push('both cover ' + br.join(', '));
  const sv = overlap(a.services, b.services); if (sv.length) w.push('same service: ' + sv.join(', '));
  if (a.milestone && a.milestone === b.milestone) w.push('same app milestone');
  return w.join('; ') || 'shared tags';
}
export const JOURNEY = ['dream', 'compare', 'decide', 'open', 'grow'];

/* Reading time at 230 words a minute. */
export const minutes = words => Math.max(1, Math.round(words / 230));
