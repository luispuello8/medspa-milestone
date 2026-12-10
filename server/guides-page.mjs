/* The Decision Library pages (Build 207): one template for every guide, the library index, the editorial
   status page (test only), the sitemap and the feed /start reads. Same look as /start: cream page, plum
   buttons, Cormorant Garamond headings, Plus Jakarta Sans text. The CSS is public/guides.css; the small
   script for demos, printing and tracking is public/guides.js. */
import { SITE, esc, picture } from './guides-core.mjs';

const V = '207';
const UMAMI = '0af066f7-8ec1-4a0a-946f-abbe90c6469d';
const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: 'Medspa Milestone', url: SITE + '/', logo: SITE + '/images/medspa-milestone-logo.png' };
const FALLBACK_SOCIAL = { url: SITE + '/images/social/start-1200x630.png', w: 1200, h: 630, alt: 'Medspa Milestone: before you sign a lease, make a real plan.' };

export const fmtDay = iso => new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' });
const fmtWhen = iso => new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET';
const startHref = (src, place) => '/start?src=' + encodeURIComponent(src) + (place ? '&amp;at=' + place : '');

function head({ title, description, canonical, robots, og, jsonld, type = 'website', extra = '' }) {
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(title) + '</title>\n<meta name="description" content="' + esc(description) + '">\n' +
    '<meta name="robots" content="' + robots + '">\n<link rel="canonical" href="' + esc(canonical) + '">\n' +
    '<meta name="theme-color" content="#FCFBF9">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n' +
    '<meta property="og:type" content="' + type + '">\n<meta property="og:site_name" content="Medspa Milestone">\n<meta property="og:url" content="' + esc(canonical) + '">\n' +
    '<meta property="og:title" content="' + esc(og.title) + '">\n<meta property="og:description" content="' + esc(og.description) + '">\n' +
    '<meta property="og:image" content="' + esc(og.image.url) + '">\n<meta property="og:image:width" content="' + og.image.w + '">\n<meta property="og:image:height" content="' + og.image.h + '">\n<meta property="og:image:alt" content="' + esc(og.image.alt) + '">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n' + extra +
    '<script type="application/ld+json">' + JSON.stringify(jsonld).replace(/</g, '\\u003c') + '</script>\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap" rel="stylesheet">\n' +
    '<link rel="stylesheet" href="/guides.css?v=' + V + '">\n</head>\n';
}

function top(src) {
  return '<a class="g-skip" href="#main">Skip to the guide</a>\n<header class="g-top"><div class="g-top-in">' +
    '<a class="g-logo" href="/guides" aria-label="Medspa Milestone Decision Library"><img src="/images/medspa-milestone-logo-clear.png" width="230" height="166" alt="Medspa Milestone"></a>' +
    '<a class="g-top-lib" href="/guides">Decision Library</a>' +
    '<a class="g-buy" href="' + startHref(src, 'header') + '" data-guide-cta="header">Build my plan · $89</a></div></header>\n';
}

function finalCta(src, line) {
  return '<section class="g-final" aria-labelledby="g-final-title"><div class="g-final-in">' +
    '<p class="g-final-eyebrow">Medspa Milestone</p><h2 id="g-final-title">' + esc(line || 'One decision down. What about the rest?') + '</h2>' +
    '<p class="g-final-sub">Your services, your menu, what each visit leaves you and what opening really costs, brought together before you spend.</p>' +
    '<a class="g-final-btn" href="' + startHref(src, 'final') + '" data-guide-cta="final">Build my opening plan · $89</a>' +
    '<p class="g-final-fine">One payment · 12 months of access · No subscription</p></div></section>\n';
}

function foot() {
  return '<footer class="g-foot"><div class="g-foot-in"><p>Medspa Milestone offers planning guidance, not legal, medical, or tax advice. Always confirm requirements with your state licensing board and qualified professionals.</p>' +
    '<div class="g-foot-links"><a href="mailto:support@medspamilestone.com">support@medspamilestone.com</a><nav aria-label="Policies"><a href="/guides">Guides</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refund">Refunds</a></nav></div></div></footer>\n' +
    '<script src="/guides.js?v=' + V + '" defer></script>\n<script src="/mm-analytics.js?v=3" data-site="' + UMAMI + '" defer></script>\n';
}

function socialOf(a, data) {
  const m = a.socialImage && data.media[a.socialImage];
  if (m) { const v = (m.variants || []).find(x => x.w === 1200) || { file: m.file }; return { url: SITE + '/' + v.file, w: 1200, h: Math.round(1200 * m.height / m.width), alt: m.alt }; }
  if (a.social) return { url: SITE + '/' + a.social, w: 1200, h: 630, alt: a.headline };
  return FALLBACK_SOCIAL;
}

/* ---------- one guide ---------- */
export function articlePage(a, data, { preview = false, related = [], now = Date.now() } = {}) {
  const canonical = SITE + '/guides/' + a.slug, topic = data.topics[a.category] || { name: a.category }, author = data.authors[a.author] || { name: a.author };
  const social = socialOf(a, data), hero = a.heroImage && data.media[a.heroImage];
  const published = a.publishAt, modified = a.updated || a.publishAt.slice(0, 10);
  const images = [hero ? SITE + '/' + ((hero.variants || []).slice(-1)[0]?.file || hero.file) : null, social.url].filter(Boolean);
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    ORG,
    { '@type': 'WebSite', '@id': SITE + '/#site', name: 'Medspa Milestone', url: SITE + '/', publisher: { '@id': SITE + '/#org' } },
    { '@type': 'Article', '@id': canonical + '#article', headline: a.headline, description: a.description, image: images, datePublished: published, dateModified: a.updated ? a.updated + 'T12:00:00-05:00' : published,
      author: { '@type': 'Person', name: author.name, jobTitle: author.role, worksFor: { '@id': SITE + '/#org' } }, publisher: { '@id': SITE + '/#org' }, mainEntityOfPage: canonical, isPartOf: { '@id': SITE + '/#site' }, articleSection: topic.name, inLanguage: 'en-US',
      ...(a.reviewer && data.authors[a.reviewer] ? { reviewedBy: { '@type': 'Person', name: data.authors[a.reviewer].name } } : {}) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Decision Library', item: SITE + '/guides' },
      { '@type': 'ListItem', position: 2, name: a.headline, item: canonical }] }
  ] };
  const robots = preview ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';
  const extra = '<meta property="article:published_time" content="' + esc(published) + '">\n' + (a.updated ? '<meta property="article:modified_time" content="' + esc(a.updated) + '">\n' : '') + '<meta property="article:section" content="' + esc(topic.name) + '">\n' + (hero ? '<link rel="preload" as="image" href="/' + esc((hero.variants || []).slice(-1)[0]?.file || hero.file) + '">\n' : '');
  let h = head({ title: a.seoTitle + ' | Medspa Milestone', description: a.description, canonical, robots, og: { title: a.socialTitle || a.headline, description: a.socialDescription || a.description, image: social }, jsonld, type: 'article', extra });
  h += '<body class="g">\n';
  if (preview) h += '<div class="g-preview" role="note"><b>Preview</b> · ' + esc(a.status) + (a.approval ? ' · approved by ' + esc(a.approval.by) : ' · not approved') + ' · ' + (a.status === 'approved' && Date.parse(a.publishAt) <= now ? 'live' : 'publishes ' + esc(fmtWhen(a.publishAt))) + ' · <a href="/guides/editorial">Editorial status</a></div>\n';
  h += top(a.cta.src);
  h += '<main id="main"><article class="g-article" data-guide="' + esc(a.slug) + '" data-src="' + esc(a.cta.src) + '">\n';
  h += '<header class="g-hero"><nav class="g-crumbs" aria-label="Breadcrumb"><ol><li><a href="/guides">Decision Library</a></li><li><a href="/guides#topic-' + esc(a.category) + '">' + esc(topic.name) + '</a></li></ol></nav>';
  h += '<p class="g-kicker">' + esc(['Decision guide ' + String(a.number || '').padStart(3, '0'), a.kicker].filter(x => x && !/ 000$/.test(x)).join(' · ')) + '</p>';
  h += '<h1>' + esc(a.headline) + '</h1><p class="g-dek">' + esc(a.dek) + '</p>';
  h += '<div class="g-by">' + (author.photo ? '<img src="/' + esc(author.photo) + '" width="44" height="44" alt="" decoding="async">' : '') + '<div><p class="g-by-name">' + esc(author.name) + '</p><p class="g-by-meta">' + esc(author.role) + ' · <time datetime="' + esc(published) + '">' + esc(fmtDay(published)) + '</time>' + (a.updated ? ' · Updated <time datetime="' + esc(a.updated) + '">' + esc(fmtDay(a.updated + 'T12:00:00-05:00')) + '</time>' : '') + ' · ' + a.minutes + ' min read</p></div></div>';
  if (hero) h += '<figure class="g-hero-img">' + picture(hero, '', true) + (hero.caption ? '<figcaption>' + esc(hero.caption) + '</figcaption>' : '') + '</figure>';
  h += '</header>\n';
  h += '<div class="g-layout"><nav class="g-toc" aria-label="In this guide"><details open><summary>In this guide</summary><ol>' + a.toc.map(t => '<li><a href="#' + t.id + '">' + esc(t.text) + '</a></li>').join('') + '</ol></details></nav>';
  h += '<div class="g-body">\n' + a.html + '\n</div></div>\n';
  h += sourcesBlock(a);
  if (related.length) h += '<section class="g-related" aria-labelledby="g-rel-title"><h2 id="g-rel-title">Your next decision</h2><div class="g-cards">' + related.map(r => card(r, data, 'related')).join('') + '</div></section>\n';
  h += '</article>\n' + finalCta(a.cta.src, a.cta.line) + '</main>\n' + foot() + '</body>\n</html>\n';
  return h;
}

function sourcesBlock(a) {
  const cited = a.cites.map(id => a.sources.find(s => s.id === id)).filter(Boolean), more = a.sources.filter(s => !a.cites.includes(s.id));
  const li = (s, n) => '<li id="source-' + esc(s.id) + '">' + (n ? '<span class="g-src-n">' + n + '</span>' : '') + '<div><a href="' + esc(s.url) + '" rel="' + (s.rel === 'sponsored' ? 'sponsored noopener' : 'noopener') + '" target="_blank">' + esc(s.title) + '</a><span class="g-src-pub">' + esc(s.publisher) + ' · checked ' + esc(fmtDay(s.verified + 'T12:00:00-05:00')) + '</span></div></li>';
  return '<section class="g-sources" id="sources" aria-labelledby="g-src-title"><h2 id="g-src-title">Sources and how we checked</h2>' +
    (cited.length || more.length ? '<ol class="g-src-list">' + cited.map((s, i) => li(s, i + 1)).join('') + more.map(s => li(s, 0)).join('') + '</ol>' : '') +
    '<p class="g-method">' + esc(a.method || 'This guide is general business planning information for independent estheticians and nurse practitioners in the United States. Licensing, facility and lease rules vary by state, city and service. Confirm them with the authorities and qualified professionals.') + '</p>' +
    '<p class="g-method">Medspa Milestone does not accept payment to rank products, brands or rental spaces.</p></section>\n';
}

function card(a, data, place) {
  const topic = data.topics[a.category] || { name: '' }, img = a.cardImage && data.media[a.cardImage];
  return '<a class="g-card" href="/guides/' + esc(a.slug) + '" data-rel-guide="' + esc(a.slug) + '" data-place="' + place + '">' +
    (img ? '<span class="g-card-img">' + picture(img, '', false) + '</span>' : '') +
    '<span class="g-card-k">' + esc(place === 'library' ? (a.kicker || topic.name) : topic.name + (a.kicker ? ' · ' + a.kicker : '')) + '</span><span class="g-card-t">' + esc(a.headline) + '</span><span class="g-card-d">' + esc(a.dek) + '</span><span class="g-card-m">' + a.minutes + ' min read</span></a>';
}

/* ---------- the library ---------- */
export function indexPage(list, data, { preview = false } = {}) {
  const canonical = SITE + '/guides', desc = 'Free, sourced guides for estheticians and nurse practitioners opening their own practice: suites, equipment, skincare lines, pricing and opening costs.';
  const jsonld = { '@context': 'https://schema.org', '@graph': [ORG,
    { '@type': 'CollectionPage', '@id': canonical + '#page', url: canonical, name: 'The Decision Library | Medspa Milestone', description: desc, isPartOf: { '@type': 'WebSite', '@id': SITE + '/#site', name: 'Medspa Milestone', url: SITE + '/' },
      mainEntity: { '@type': 'ItemList', itemListElement: list.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/guides/' + a.slug, name: a.headline })) } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Decision Library', item: canonical }] }] };
  let h = head({ title: 'The Decision Library | Medspa Milestone', description: desc, canonical, robots: preview ? 'noindex, nofollow' : 'index, follow, max-image-preview:large', og: { title: 'The Decision Library', description: desc, image: FALLBACK_SOCIAL }, jsonld });
  h += '<body class="g g-index">\n' + (preview ? '<div class="g-preview" role="note"><b>Preview</b> · drafts are shown · <a href="/guides/editorial">Editorial status</a></div>\n' : '') + top('guide-library');
  h += '<main id="main"><header class="g-lib-hero"><p class="g-kicker">Medspa Milestone</p><h1>The Decision Library</h1><p class="g-dek">Make the big decisions before they become expensive mistakes. Free guides for estheticians and NPs opening their own practice, each with a way to try it on your own numbers.</p></header>';
  const topics = Object.entries(data.topics).filter(([id]) => list.some(a => a.category === id));
  if (topics.length > 1) h += '<nav class="g-topics" aria-label="Topics">' + topics.map(([id, t]) => '<a href="#topic-' + id + '">' + esc(t.name) + '</a>').join('') + '</nav>';
  for (const [id, t] of topics) {
    const these = list.filter(a => a.category === id);
    h += '<section class="g-hub" id="topic-' + id + '" aria-labelledby="h-' + id + '"><div class="g-hub-head"><h2 id="h-' + id + '">' + esc(t.name) + '</h2><p>' + esc(t.line || '') + '</p></div><div class="g-cards">' + these.map(a => card(a, data, 'library')).join('') + '</div></section>';
  }
  h += finalCta('guide-library', 'Every decision, in one opening plan.') + '</main>\n' + foot() + '</body>\n</html>\n';
  return h;
}

/* ---------- editorial status (test only) ---------- */
const AREAS = [
  ['sources', 'Research and source verification', ['sources', 'freshness']],
  ['copy', 'Founder-voice article', ['copy', 'body']],
  ['images', 'Image processing and SEO', ['images']],
  ['links', 'Internal linking', ['links', 'orphan']],
  ['citations', 'External citations', ['citations']],
  ['metadata', 'Metadata and structured data', ['record', 'metadata']],
  ['demo', 'Application demo validation', ['demo']],
  ['qa', 'Mobile and performance testing', ['qa']],
  ['conversion', 'Conversion tracking', ['conversion']]
];
export function editorialPage(data, now = Date.now()) {
  const rows = data.articles.slice().sort((x, y) => x.publishAt.localeCompare(y.publishAt));
  let h = head({ title: 'Editorial status | Decision Library', description: 'Publishing checks for each guide.', canonical: SITE + '/guides', robots: 'noindex, nofollow', og: { title: 'Editorial status', description: 'Publishing checks', image: FALLBACK_SOCIAL }, jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Editorial status' } });
  h += '<body class="g g-ed">\n<main id="main" class="g-ed-in"><p class="g-kicker">Medspa Milestone · test only</p><h1>Editorial status</h1><p class="g-dek">Every guide passes these checks before it can publish. Red blocks publication. Amber needs a look. Built ' + esc(fmtWhen(data.builtAt)) + '.</p>';
  for (const a of rows) {
    const r = data.report[a.slug] || { errors: [], warnings: [] };
    const live = a.status === 'approved' && a.approval && Date.parse(a.publishAt) <= now;
    const items = AREAS.map(([key, label, areas]) => {
      const e = r.errors.filter(x => areas.includes(x.area)), w = r.warnings.filter(x => areas.includes(x.area));
      const pending = key === 'qa' && !a.qa;
      const state = e.length ? 'block' : pending ? 'wait' : w.length ? 'look' : 'pass';
      const word = { block: 'Blocked', wait: 'Pending', look: 'Review', pass: 'Pass' }[state];
      const notes = [...e, ...w].map(x => '<li>' + esc(x.msg) + '</li>').join('') + (pending ? '<li>Run the browser check: tests/browser/guides.cjs.</li>' : '') + (key === 'qa' && a.qa ? '<li>' + esc(a.qa.summary) + '</li>' : '');
      return { state, html: '<li class="ed-row ' + state + '"><details' + (state === 'block' ? ' open' : '') + '><summary><span class="ed-dot" aria-hidden="true"></span><span class="ed-name">' + label + '</span><span class="ed-word">' + word + '</span></summary>' + (notes ? '<ul class="ed-notes">' + notes + '</ul>' : '') + '</details></li>' };
    });
    const passed = items.filter(x => x.state === 'pass' || x.state === 'look').length, blocked = items.some(x => x.state === 'block');
    const ready = !blocked && items.every(x => x.state !== 'wait');
    const sug = (data.links.suggestions[a.slug] || []);
    h += '<section class="ed-card"><div class="ed-head"><p class="ed-num">' + esc(a.id) + ' · ' + esc(a.kicker || '') + '</p><h2>' + esc(a.headline) + '</h2><p class="ed-meta">' + esc(a.status) + ' · ' + (live ? 'live since ' : 'publishes ') + esc(fmtWhen(a.publishAt)) + ' · owner ' + esc(a.owner || 'ChatGPT') + ' · <a href="/guides/' + esc(a.slug) + '?preview=1">Open the preview</a></p></div>';
    h += '<ul class="ed-list">' + items.map(x => x.html).join('') + '</ul>';
    h += '<div class="ed-ready"><span>Publication readiness</span><b>' + (blocked ? 'Fix the blocked checks' : ready ? 'Ready for founder approval' : 'Awaiting checks') + '</b></div><div class="ed-bar"><i style="width:' + Math.round(passed / items.length * 100) + '%"></i></div>';
    h += '<p class="ed-approve' + (a.approval ? ' ok' : '') + '">' + (a.approval ? 'Approved by ' + esc(a.approval.by) + ' on ' + esc(a.approval.date) : 'Founder approval required') + '</p>';
    h += '<details class="ed-more"><summary>Links and related guides</summary><p>Links out: ' + esc((data.links.out[a.slug] || []).join(', ') || 'none') + '. Links in: ' + esc((data.links.in[a.slug] || []).join(', ') || 'none yet') + '.</p>' + (sug.length ? '<p>Older guides that could link here: ' + sug.map(s => esc(s.from) + ' (' + esc(s.why) + ')').join('; ') + '.</p>' : '') + '</details></section>';
  }
  h += '</main>\n<script src="/guides.js?v=' + V + '" defer></script>\n</body>\n</html>\n';
  return h;
}

/* ---------- sitemap and feed ---------- */
export function sitemap(list, data) {
  const url = (loc, lastmod, imgs = []) => '<url><loc>' + esc(loc) + '</loc>' + (lastmod ? '<lastmod>' + lastmod + '</lastmod>' : '') + imgs.map(i => '<image:image><image:loc>' + esc(i) + '</image:loc></image:image>').join('') + '</url>';
  const newest = list.map(a => (a.updated || a.publishAt.slice(0, 10))).sort().pop();
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    [url(SITE + '/'), url(SITE + '/start'), ...(list.length ? [url(SITE + '/guides', newest)] : []),
      ...list.map(a => url(SITE + '/guides/' + a.slug, a.updated || a.publishAt.slice(0, 10), [a.heroImage, ...a.figures].filter(Boolean).map(id => data.media[id]).filter(Boolean).map(m => SITE + '/' + ((m.variants || []).slice(-1)[0]?.file || m.file))))].join('\n') + '\n</urlset>\n';
}

export function feed(list, data, preview = false) {
  return { guides: list.map(a => ({ slug: a.slug, url: '/guides/' + a.slug, headline: a.headline, dek: a.dek, topic: (data.topics[a.category] || {}).name || '', kicker: a.kicker || '', minutes: a.minutes, draft: preview && !(a.status === 'approved') ? true : undefined })) };
}
