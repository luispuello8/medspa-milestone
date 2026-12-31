/* The Decision Library pages (Build 207): one template for every guide, the library index, the editorial
   status page (test only), the sitemap and the feed /start reads. Same look as /start: cream page, plum
   buttons, Cormorant Garamond headings, Plus Jakarta Sans text. The CSS is public/guides.css; the small
   script for demos, printing and tracking is public/guides.js.

   Build 275: the library index follows the approved design (docs/mockups/pricing-and-library): a first screen
   with a picture, the newest guide large, picture cards for the rest, the app in a plum band, then every topic.
   Only real guides are drawn. A guide with no card picture borrows its topic's picture (content/guides/topics.json,
   "art"). In a preview every link keeps ?preview=1, so a draft can be opened from the index.

   Build 346: every guide is one of five kinds (content/guides/pillars.json): Transformation, The Part Nobody Talks
   About, Real life, How-to, Money. The library sorts by kind, a guide names its kind above its title, and the kind
   decides the ending (finalCta). The filled button on the blog is Luis's free call (/luis#book opens the calendar).
   SOCIAL is where Luis posts: the icons at the top of every guide and in the footer read it. */
import { SITE, esc, picture } from './guides-core.mjs';

const V = '364';
const UMAMI = '0af066f7-8ec1-4a0a-946f-abbe90c6469d';
/* Where Luis posts. These are the accounts his OpusClip posts to (checked 2026-12-29). To change one, change it here. */
export const SOCIAL = [
  { id: 'instagram', name: 'Instagram', url: 'https://www.instagram.com/medspa_milestone', icon: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/>' },
  { id: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com/@medspa_milestone', icon: '<path d="M14.2 3.5v10.9a3.7 3.7 0 1 1-3.7-3.7"/><path d="M14.2 3.5c.4 2.7 2.1 4.4 4.8 4.7"/>' },
  { id: 'youtube', name: 'YouTube Shorts', url: 'https://www.youtube.com/channel/UCntx2b_N5gUIkkE3Nzt4_vA/shorts', icon: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.2 9.3v5.4l4.6-2.7z" fill="currentColor" stroke="none"/>' }
];
const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: 'Medspa Milestone', url: SITE + '/', logo: SITE + '/images/medspa-milestone-logo.png', sameAs: SOCIAL.map(x => x.url.replace(/\/shorts$/, '')) };
const CALL = 'Book my free 15-minute call';
const FALLBACK_SOCIAL = { url: SITE + '/images/social/start-1200x630.png', w: 1200, h: 630, alt: 'Medspa Milestone: before you sign a lease, make a real plan.' };

export const fmtDay = iso => new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' });
const fmtWhen = iso => new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET';
const startHref = (src, place) => '/start?src=' + encodeURIComponent(src) + (place ? '&amp;at=' + place : '');
/* The free call: the homepage opens its calendar when the address ends in #book (public/luis-files/fit-call.js). */
const callHref = (src, place) => '/luis?src=' + encodeURIComponent(src) + '&amp;at=' + place + '#book';
const pillarOf = (a, data) => (data.pillars || {})[a.pillar] || { name: '', end: 'plan' };
const dot = p => p.dot ? '<i class="g-dot" style="background:' + esc(p.dot) + '" aria-hidden="true"></i>' : '';
function socialLinks(place) {
  return '<ul class="g-social" aria-label="Follow Luis">' + SOCIAL.map(x => '<li><a href="' + x.url + '" target="_blank" rel="me noopener" aria-label="Luis on ' + x.name + '" data-guide-social="' + x.id + '" data-place="' + place + '">' +
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + x.icon + '</svg></a></li>').join('') + '</ul>';
}
/* What the demo inside a guide lets her do, said on its card. */
const DEMO_LINES = { 'suite-compare': 'Compare two suites on your numbers', 'suite-tour': 'Try the suite tour questions', 'facial-basket': 'Price one shelf for two facials', 'app-steps': 'Tap through the app', 'rent-cover': 'Count your visits to cover rent', 'lease-exit': 'Price leaving early', 'left-over': 'See what is left of your savings', 'my-line': 'A one-minute exercise', 'count-back': 'Count back from your opening day', 'ten-check': 'Answer 10 honest questions', 'month-bills': 'Add up your month', 'machine-payback': 'See when a machine pays for itself' };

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

/* q is "?preview=1" in a preview and "" otherwise; current is "guides" on the library index; quiet leaves the button out. */
function top(src, q = '', current = '', quiet = false) {
  return '<a class="g-skip" href="#main">Skip to the guide' + (current === 'guides' ? 's' : '') + '</a>\n<header class="g-top"><div class="g-top-in">' +
    '<a class="g-logo" href="/luis" aria-label="Medspa Milestone home"><img src="/images/medspa-milestone-logo-clear.png" width="230" height="166" alt="Medspa Milestone"></a>' +
    '<nav class="g-nav" aria-label="Main"><a href="/guides' + q + '"' + (current === 'guides' ? ' aria-current="page"' : '') + '>Blog</a><a href="' + startHref(src, 'nav') + '" data-guide-cta="nav">App</a><a href="/pricing" data-guide-cta="pricing">Pricing</a></nav>' +
    (quiet ? '' : '<a class="g-buy" href="' + callHref(src, 'header') + '" data-guide-cta="call-header">Book my free call</a>') + '</div></header>\n';
}

/* The ending, by kind (pillars.json, "end"):
   question  one question to think about. No button, no pitch (The Part Nobody Talks About).
   call      the free call (Transformation, Real life).
   plan      the free call, then the app (How-to, Money). */
function finalCta(a, pillar) {
  const src = a.cta.src, line = a.cta.line, open = '<section class="g-final' + (pillar.end === 'question' ? ' g-ask' : '') + '" aria-labelledby="g-final-title"><div class="g-final-in">';
  if (pillar.end === 'question') return open + '<p class="g-final-eyebrow">One question to think about</p><h2 id="g-final-title">' + esc(line) + '</h2></div></section>\n';
  const call = '<a class="g-final-btn" href="' + callHref(src, 'final') + '" data-guide-cta="call-final">' + CALL + '</a>';
  if (pillar.end === 'call') return open + '<p class="g-final-eyebrow">Medspa Milestone</p><h2 id="g-final-title">' + esc(line || 'Stuck putting the pieces together?') + '</h2>' +
    '<p class="g-final-sub">If you have an idea for your business but you’re struggling to put the pieces together, let’s spend 15 minutes talking through it.</p>' +
    '<div class="g-final-two">' + call + '</div><p class="g-final-fine">Free · 15 minutes · With Luis</p></div></section>\n';
  return open + '<p class="g-final-eyebrow">Medspa Milestone</p><h2 id="g-final-title">' + esc(line || 'One decision down. What about the rest?') + '</h2>' +
    '<p class="g-final-sub">Talk it through with Luis for 15 minutes, free. Or bring your services, your menu and what opening really costs together in the app.</p>' +
    '<div class="g-final-two">' + call + '<a class="g-final-alt" href="' + startHref(src, 'final') + '" data-guide-cta="final">Build my opening plan · $89</a></div>' +
    '<p class="g-final-fine">The app: one payment · 12 months of access · No subscription</p></div></section>\n';
}

/* counts: false leaves out the guide script and the visitor counter (the page an email link opens). */
function foot(q = '', counts = true) {
  return '<footer class="g-foot"><div class="g-foot-in"><p>Medspa Milestone offers planning guidance, not legal, medical, or tax advice. Always confirm requirements with your state licensing board and qualified professionals.</p>' +
    '<div class="g-foot-links">' + socialLinks('footer') + '<a href="mailto:support@medspamilestone.com">support@medspamilestone.com</a><nav aria-label="Policies"><a href="/guides' + q + '">Blog</a><a href="/pricing">Pricing</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refund">Refunds</a></nav></div></div></footer>\n' +
    (counts ? '<script src="/guides.js?v=' + V + '" defer></script>\n<script src="/mm-analytics.js?v=3" data-site="' + UMAMI + '" defer></script>\n' : '');
}

function socialOf(a, data) {
  const m = a.socialImage && data.media[a.socialImage];
  if (m) { const v = (m.variants || []).find(x => x.w === 1200) || { file: m.file }; return { url: SITE + '/' + v.file, w: 1200, h: Math.round(1200 * m.height / m.width), alt: m.alt }; }
  if (a.social) return { url: SITE + '/' + a.social, w: 1200, h: 630, alt: a.headline };
  return FALLBACK_SOCIAL;
}

/* ---------- one guide ---------- */
export function articlePage(a, data, { preview = false, related = [], now = Date.now(), next = false, ask = null } = {}) {
  const q = preview ? '?preview=1' : '', pillar = pillarOf(a, data);
  const canonical = SITE + '/guides/' + a.slug, topic = data.topics[a.category] || { name: a.category }, author = data.authors[a.author] || { name: a.author };
  const social = socialOf(a, data), hero = a.heroImage && data.media[a.heroImage];
  const published = a.publishAt, modified = a.updated || a.publishAt.slice(0, 10);
  const images = [hero ? SITE + '/' + ((hero.variants || []).slice(-1)[0]?.file || hero.file) : null, social.url].filter(Boolean);
  // Build 351: a reader's question that Luis answered is printed on the page too, so it joins the FAQ data.
  const faq = [...(a.faq || []), ...((ask && ask.list) || []).filter(x => isQuestion(x.question)).map(x => ({ q: x.question, a: x.answer }))];
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    ORG,
    { '@type': 'WebSite', '@id': SITE + '/#site', name: 'Medspa Milestone', url: SITE + '/', publisher: { '@id': SITE + '/#org' } },
    { '@type': 'Article', '@id': canonical + '#article', headline: a.headline, description: a.description, image: images, datePublished: published, dateModified: a.updated ? a.updated + 'T12:00:00-05:00' : published,
      author: { '@type': 'Person', name: author.name, jobTitle: author.role, ...(author.url ? { url: SITE + author.url } : {}), worksFor: { '@id': SITE + '/#org' } }, publisher: { '@id': SITE + '/#org' }, mainEntityOfPage: canonical, isPartOf: { '@id': SITE + '/#site' }, articleSection: topic.name, inLanguage: 'en-US',
      ...(a.reviewer && data.authors[a.reviewer] ? { reviewedBy: { '@type': 'Person', name: data.authors[a.reviewer].name } } : {}) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Decision Library', item: SITE + '/guides' },
      { '@type': 'ListItem', position: 2, name: a.headline, item: canonical }] },
    /* Build 350: the "Common questions" printed on the page, as FAQ data. Only with two or more. */
    ...(faq.length > 1 ? [{ '@type': 'FAQPage', '@id': canonical + '#faq', mainEntity: faq.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }] : []),
    // Build 354: an approved film is described for search. A film still in review is never named here.
    ...(a.films || []).filter(f => f.status === 'approved').map(f => ({ '@type': 'VideoObject', '@id': canonical + '#' + f.id, name: f.title, description: f.caption, thumbnailUrl: [SITE + '/' + f.poster],
      uploadDate: (f.published || a.publishAt.slice(0, 10)) + 'T12:00:00-05:00', duration: 'PT' + f.seconds + 'S', contentUrl: SITE + '/' + f.file }))
  ] };
  const robots = preview ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';
  const extra = '<meta property="article:published_time" content="' + esc(published) + '">\n' + (a.updated ? '<meta property="article:modified_time" content="' + esc(a.updated) + '">\n' : '') + '<meta property="article:section" content="' + esc(topic.name) + '">\n' + (hero ? '<link rel="preload" as="image" href="/' + esc((hero.variants || []).slice(-1)[0]?.file || hero.file) + '">\n' : '');
  let h = head({ title: a.seoTitle + ' | Medspa Milestone', description: a.description, canonical, robots, og: { title: a.socialTitle || a.headline, description: a.socialDescription || a.description, image: social }, jsonld, type: 'article', extra });
  h += '<body class="g">\n';
  if (preview) h += '<div class="g-preview" role="note"><b>Preview</b> · ' + esc(a.status) + (a.approval ? ' · approved by ' + esc(a.approval.by) : ' · not approved') + ' · ' + (a.status === 'approved' && Date.parse(a.publishAt) <= now ? 'live' : 'publishes ' + esc(fmtWhen(a.publishAt))) + ' · <a href="/guides/editorial">Editorial status</a></div>\n';
  h += top(a.cta.src, q, '', pillar.end === 'question');
  h += '<main id="main"><article class="g-article' + (a.toc.length ? '' : ' is-plain') + '" data-guide="' + esc(a.slug) + '" data-src="' + esc(a.cta.src) + '">\n';
  h += '<header class="g-hero"><nav class="g-crumbs" aria-label="Breadcrumb"><ol><li><a href="/guides' + q + '">Decision Library</a></li><li><a href="/guides' + q + '#topic-' + esc(a.category) + '">' + esc(topic.name) + '</a></li></ol></nav>';
  // Above the title: the kind (a link to its shelf in the library), the guide's number when it is a decision guide, and its own line.
  h += '<p class="g-kicker">' + [pillar.name ? '<a href="/guides' + q + '#pillar-' + esc(a.pillar) + '">' + dot(pillar) + esc(pillar.name) + '</a>' : '', ...[pillar.story ? '' : 'Decision guide ' + String(a.number || '').padStart(3, '0'), a.kicker].filter(x => x && !/ 000$/.test(x)).map(esc)].filter(Boolean).join(' · ') + '</p>';
  h += '<h1>' + esc(a.headline) + '</h1><p class="g-dek">' + esc(a.dek) + '</p>';
  h += '<div class="g-by">' + (author.photo ? '<img src="/' + esc(author.photo) + '" width="44" height="44" alt="" decoding="async">' : '') + '<div><p class="g-by-name">' + (author.url ? '<a href="' + esc(author.url) + '">' + esc(author.name) + '</a>' : esc(author.name)) + '</p><p class="g-by-meta">' + esc(author.role) + ' · <time datetime="' + esc(published) + '">' + esc(fmtDay(published)) + '</time>' + (a.updated ? ' · Updated <time datetime="' + esc(a.updated) + '">' + esc(fmtDay(a.updated + 'T12:00:00-05:00')) + '</time>' : '') + ' · ' + a.minutes + ' min read</p></div>' + socialLinks('top') + '</div>';
  if (hero) h += '<figure class="g-hero-img">' + picture(hero, '', true) + (hero.caption ? '<figcaption>' + esc(hero.caption) + '</figcaption>' : '') + '</figure>';
  h += '</header>\n';
  // A story with no headings has no list of them, and its words sit in the middle of the page.
  h += '<div class="g-layout">' + (a.toc.length ? '<nav class="g-toc" aria-label="In this guide"><details open><summary>In this guide</summary><ol>' + a.toc.map(t => '<li><a href="#' + t.id + '">' + esc(t.text) + '</a></li>').join('') + '</ol></details></nav>' : '');
  h += '<div class="g-body">\n' + a.html + '\n</div></div>\n';
  if (ask) h += askBlock(a, data, ask) + clubBlock(a, data, ask);
  h += sourcesBlock(a);
  if (related.length) h += '<section class="g-related" aria-labelledby="g-rel-title"><h2 id="g-rel-title">' + (next ? 'Read next' : pillar.story ? 'Keep reading' : 'Your next decision') + '</h2><div class="g-cards">' + related.map(r => card(r, data, 'related', q)).join('') + '</div></section>\n';
  h += '</article>\n' + finalCta(a, pillar) + '</main>\n' + foot(q) + (ask ? '<script src="/guides-ask.js?v=' + V + '" defer></script>\n' : '') + '</body>\n</html>\n';
  return h;
}

/* ---------- Build 351: "Ask Luis a question" at the end of a guide ----------
   ask = { siteKey, list } comes from the Worker only where the service is open (server/guide-questions.mjs). list holds the
   questions Luis has answered: first name, question, answer. An email is never printed. Every value is escaped. */
const paras = s => String(s).split(/\n{2,}/).map(p => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('');
/* Build 357: a guide may open the box with one question from Luis ("ask" in the guide's record). She can answer it or ask her own,
   so what she sends is not always a question. Words that end in a question mark read as "asked"; anything else as "wrote". */
const isQuestion = s => /\?\s*$/.test(String(s || ''));
function askBlock(a, data, ask) {
  const starter = typeof a.ask === 'string' ? a.ask.trim() : '';
  const author = data.authors[a.author] || { name: a.author }, first = esc(String(author.name || 'Luis').split(' ')[0]);
  const face = author.photo ? '<img src="/' + esc(author.photo) + '" width="40" height="40" alt="" loading="lazy" decoding="async">' : '<span aria-hidden="true">' + first.slice(0, 1) + '</span>';
  const asked = (ask.list || []).map(x => '<li class="g-qb-qa"><p class="g-qb-who">' + esc(x.name) + (isQuestion(x.question) ? ' asked' : ' wrote') + '</p><p class="g-qb-q">' + esc(x.question) + '</p>' +
    '<div class="g-qb-a">' + face + '<div><p class="g-qb-by">' + first + ' answered</p>' + paras(x.answer) + '</div></div></li>').join('');
  return '<section class="g-qb" id="ask" aria-labelledby="g-qb-title">' +
    (asked ? '<h2 class="g-qb-h" id="g-qb-asked">' + ((ask.list || []).every(x => isQuestion(x.question)) ? 'Questions from readers' : 'From readers') + '</h2><ul class="g-qb-list" aria-labelledby="g-qb-asked">' + asked + '</ul>' : '') +
    '<div class="g-qb-card">' + (starter
      ? '<p class="g-qb-eyebrow">' + first + ' asks</p><h2 id="g-qb-title">' + esc(starter) + '</h2><p class="g-qb-sub">Tell me below, or ask me your own question. I read every one.</p>'
      : '<h2 id="g-qb-title">Have a question about this?</h2><p class="g-qb-sub">Ask me. I read every one.' + (asked ? '' : ' Be the first to ask.') + '</p>') +
    '<form class="g-qb-form" id="ask-form" novalidate data-sitekey="' + esc(ask.siteKey) + '">' +
    '<label for="ask-q">' + (starter ? 'Your answer or question' : 'Your question') + '</label><textarea id="ask-q" name="question" rows="3" maxlength="600" required></textarea>' +
    '<label for="ask-name">First name</label><input id="ask-name" name="name" type="text" autocomplete="given-name" autocapitalize="words" maxlength="40" required>' +
    '<label for="ask-email">Email, so I can answer you</label><input id="ask-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254" required>' +
    '<div class="g-qb-trap" aria-hidden="true"><label for="ask-note2">Leave this empty</label><input id="ask-note2" name="note2" type="text" tabindex="-1" autocomplete="off"></div>' +
    '<label class="g-qb-tick" for="ask-join"><input type="checkbox" id="ask-join" name="join"><span><b>Join The Future Founders Club.</b> ' + first + '’s new guides by email. Unsubscribe any time.</span></label>' +
    '<div class="g-qb-check" id="ask-check"></div>' +
    '<button class="g-qb-btn" type="submit">' + (starter ? 'Send it to ' + first : 'Send my question') + '</button>' +
    '<p class="g-qb-status" id="ask-status" role="status"></p>' +
    '<p class="g-qb-fine">Your email is never shown. If I answer, your first name and ' + (starter ? 'your words' : 'your question') + ' show here. <a href="/privacy">Privacy</a></p></form>' +
    '<div class="g-qb-done" id="ask-done" hidden tabindex="-1"><span class="g-qb-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 6 8-6"/></svg></span>' +
    '<h3>One more step.</h3><p>Tap the link we just emailed you. That is how we know you are a real person.</p><p class="g-qb-fine">No email? Look in your spam folder. The link works for 7 days.</p></div>' +
    '</div></section>\n';
}

/* ---------- Build 357: The Future Founders Club invitation, under the question box ----------
   It shows only where the question box does: the same service sends the email she taps. One field, her email.
   She is on the list only after her own tap from her inbox. The words are Luis's (2026-12-30). */
function clubBlock(a, data, ask) {
  const author = data.authors[a.author] || { name: a.author }, first = esc(String(author.name || 'Luis').split(' ')[0]);
  return '<section class="g-club" id="club" aria-labelledby="g-club-title"><div class="g-club-card">' +
    '<p class="g-club-eyebrow">By Medspa Milestone</p><h2 id="g-club-title">The Future Founders Club</h2>' +
    '<p class="g-club-text">For the woman who knows she wants something of her own, even if she hasn’t figured out how to get there yet.</p>' +
    '<form class="g-club-form" id="club-form" novalidate data-sitekey="' + esc(ask.siteKey) + '">' +
    '<label class="g-club-label" for="club-email">Your email</label><input id="club-email" name="email" type="email" placeholder="Your email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254" required>' +
    '<div class="g-qb-trap" aria-hidden="true"><label for="club-note2">Leave this empty</label><input id="club-note2" name="note2" type="text" tabindex="-1" autocomplete="off"></div>' +
    '<div class="g-qb-check" id="club-check"></div>' +
    '<button class="g-club-btn" type="submit">Join the Club <span aria-hidden="true">→</span></button>' +
    '<p class="g-qb-status g-club-status" id="club-status" role="status"></p>' +
    '<p class="g-club-fine">' + first + '’s new guides by email. Unsubscribe any time. <a href="/privacy">Privacy</a></p></form>' +
    '<div class="g-club-done" id="club-done" hidden tabindex="-1"><h3>One more step.</h3><p>Tap the link we just emailed you. Then you are in.</p><p class="g-club-fine">No email? Look in your spam folder. The link works for 7 days.</p></div>' +
    '</div></section>\n';
}

/* The page an email link opens: /guides/question#c=TOKEN (a reader confirms), #j=TOKEN (she joins the Club) or #r=TOKEN (Luis answers).
   The token sits after the #, so it is never sent in a page request. Nothing changes until a button is tapped.
   No visitor counting on this page. public/guides-ask.js fills it in. */
export function questionPage() {
  let h = head({ title: 'Your question | Medspa Milestone', description: 'The question you asked on a Medspa Milestone guide.', canonical: SITE + '/guides/question', robots: 'noindex, nofollow',
    og: { title: 'Your question', description: 'The question you asked on a Medspa Milestone guide.', image: FALLBACK_SOCIAL }, jsonld: { '@context': 'https://schema.org', '@graph': [ORG] } });
  h += '<body class="g">\n' + top('guide-question', '', '', true) + '<main id="main" class="g-qp"><div class="g-qp-card">' +
    '<p class="g-qp-eyebrow" id="qp-eyebrow">Ask Luis</p><h1 id="qp-title" tabindex="-1">One moment.</h1><p class="g-qp-text" id="qp-text"></p>' +
    '<div id="qp-confirm" hidden><button class="g-qb-btn" id="qp-yes" type="button">Yes, send it to Luis</button></div>' +
    '<div id="qp-review" hidden><blockquote class="g-qp-quote" id="qr-question"></blockquote>' +
    '<dl class="g-qp-facts"><div id="qr-starter-row" hidden><dt>You asked</dt><dd id="qr-starter"></dd></div><div><dt>Guide</dt><dd id="qr-guide"></dd></div><div><dt>Email</dt><dd id="qr-email"></dd></div><div><dt>Founders Club</dt><dd id="qr-join"></dd></div></dl>' +
    '<label for="qr-answer">Your answer</label><textarea id="qr-answer" rows="6" maxlength="1500"></textarea>' +
    '<p class="g-qb-fine" id="qr-note">Your answer shows on the guide with their first name. They get it by email too.</p>' +
    '<button class="g-qb-btn" id="qr-post" type="button">Post my answer</button><button class="g-qp-quiet" id="qr-hide" type="button">Don’t show this question</button></div>' +
    '<p class="g-qb-status" id="qp-status" role="status"></p>' +
    '<p class="g-qp-back" id="qp-back" hidden><a id="qp-back-link" href="/guides">Back to the guide</a></p>' +
    '<noscript><p class="g-qp-text">This page needs JavaScript. Turn it on, then open your link again.</p></noscript>' +
    '</div></main>\n' + foot('', false) + '<script src="/guides-ask.js?v=' + V + '" defer></script>\n</body>\n</html>\n';
  return h;
}

function sourcesBlock(a) {
  const cited = a.cites.map(id => a.sources.find(s => s.id === id)).filter(Boolean), more = a.sources.filter(s => !a.cites.includes(s.id));
  const li = (s, n) => '<li id="source-' + esc(s.id) + '">' + (n ? '<span class="g-src-n">' + n + '</span>' : '') + '<div><a href="' + esc(s.url) + '" rel="' + (s.rel === 'sponsored' ? 'sponsored noopener' : 'noopener') + '" target="_blank">' + esc(s.title) + '</a><span class="g-src-pub">' + esc(s.publisher) + ' · checked ' + esc(fmtDay(s.verified + 'T12:00:00-05:00')) + '</span></div></li>';
  return '<section class="g-sources" id="sources" aria-labelledby="g-src-title"><h2 id="g-src-title">' + (a.sources.length ? 'Sources and how we checked' : 'Good to know') + '</h2>' +
    (cited.length || more.length ? '<ol class="g-src-list">' + cited.map((s, i) => li(s, i + 1)).join('') + more.map(s => li(s, 0)).join('') + '</ol>' : '') +
    '<p class="g-method">' + esc(a.method || 'This guide is general business planning information for independent estheticians and nurse practitioners in the United States. Licensing, facility and lease rules vary by state, city and service. Confirm them with the authorities and qualified professionals.') + '</p>' +
    '<p class="g-method">Medspa Milestone does not accept payment to rank products, brands or rental spaces.</p></section>\n';
}

function card(a, data, place, q = '') {
  const kind = pillarOf(a, data).name || (data.topics[a.category] || { name: '' }).name, img = a.cardImage && data.media[a.cardImage];
  return '<a class="g-card" href="/guides/' + esc(a.slug) + q + '" data-rel-guide="' + esc(a.slug) + '" data-place="' + place + '">' +
    (img ? '<span class="g-card-img">' + picture(img, '', false) + '</span>' : '') +
    '<span class="g-card-k">' + esc(place === 'library' ? (a.kicker || kind) : kind + (a.kicker ? ' · ' + a.kicker : '')) + '</span><span class="g-card-t">' + esc(a.headline) + '</span><span class="g-card-d">' + esc(a.dek) + '</span><span class="g-card-m">' + a.minutes + ' min read</span></a>';
}

/* ---------- the library ---------- */
/* A guide's picture on the library page: its own card picture, else its topic's picture, else a plain panel. */
function art(a, data, eager = false) {
  const img = a.cardImage && data.media[a.cardImage], topic = data.topics[a.category] || {};
  if (img) return picture(img, '', eager);
  return topic.art ? '<img src="/' + esc(topic.art) + '" width="512" height="512" alt=""' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">' : '';
}
const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];

export function indexPage(list, data, { preview = false } = {}) {
  const q = preview ? '?preview=1' : '';
  const canonical = SITE + '/guides', desc = 'Free, sourced guides for estheticians and nurse practitioners opening their own practice: suites, equipment, skincare lines, pricing and opening costs.';
  const jsonld = { '@context': 'https://schema.org', '@graph': [ORG,
    { '@type': 'CollectionPage', '@id': canonical + '#page', url: canonical, name: 'The Decision Library | Medspa Milestone', description: desc, isPartOf: { '@type': 'WebSite', '@id': SITE + '/#site', name: 'Medspa Milestone', url: SITE + '/' },
      mainEntity: { '@type': 'ItemList', itemListElement: list.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/guides/' + a.slug, name: a.headline })) } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Decision Library', item: canonical }] }] };
  const topicOf = a => data.topics[a.category] || { name: '' };
  const href = a => '/guides/' + esc(a.slug) + q;
  const meta = (a, short) => '<p class="g-meta"><span>' + a.minutes + ' min read</span>' + (a.demo && DEMO_LINES[a.demo] ? '<span class="g-try">' + (short ? 'Try it' : esc(DEMO_LINES[a.demo])) + '</span>' : '') + '</p>';
  let h = head({ title: 'The Decision Library | Medspa Milestone', description: desc, canonical, robots: preview ? 'noindex, nofollow' : list.length ? 'index, follow, max-image-preview:large' : 'noindex, follow', og: { title: 'The Decision Library', description: desc, image: FALLBACK_SOCIAL }, jsonld,
    extra: '<link rel="preload" as="image" href="/images/hero.jpg">\n' });
  h += '<body class="g g-index">\n' + (preview ? '<div class="g-preview" role="note"><b>Preview</b> · drafts are shown · <a href="/guides/editorial">Editorial status</a></div>\n' : '') + top('guide-library', q, 'guides');
  h += '<main id="main">\n';

  // First screen: the name, the promise and a warm picture.
  h += '<header class="g-lib-hero"><div class="g-wrap"><div><p class="g-eyebrow">Medspa Milestone · Free guides</p><h1>The Decision Library</h1>' +
    '<p class="g-lib-lead">Make the big decisions before they become expensive mistakes.</p>' +
    '<p class="g-lib-facts"><span>Sources you can check</span><span>Try it on your own numbers</span><span>Free to read</span></p></div>' +
    '<figure><img src="/images/hero.jpg" width="591" height="420" alt="A calm reception desk with the Medspa Milestone sign, and a treatment bed behind it." fetchpriority="high" decoding="async"></figure></div></header>\n';

  // Build 346: the five kinds of guides, a row she can swipe on a phone. Shown once two kinds have a guide.
  const pillars = Object.entries(data.pillars || {}), kindOf = a => pillarOf(a, data).name || topicOf(a).name;
  if (pillars.filter(([id]) => list.some(a => a.pillar === id)).length > 1) h += '<nav class="g-topics" aria-label="Kinds of guides"><div class="g-wrap"><a href="#main" aria-current="true">All guides</a>' + pillars.map(([id, p]) => '<a href="#pillar-' + id + '">' + esc(p.name) + '</a>').join('') + '</div></nav>\n';

  // The newest guide, large.
  const [first, ...rest] = list;
  if (first) {
    const pic = art(first, data, true);
    h += '<section class="g-lead" aria-label="The newest guide"><div class="g-wrap"><a class="g-lead-card" href="' + href(first) + '" data-rel-guide="' + esc(first.slug) + '" data-place="library-lead">' +
      '<span class="g-lead-art' + (pic ? '' : ' is-plain') + '">' + pic + '<span class="g-new">Newest guide</span></span>' +
      '<div class="g-lead-body"><p class="g-kick">' + esc([kindOf(first), first.kicker].filter(Boolean).join(' · ')) + '</p><h2>' + esc(first.headline) + '</h2><p class="g-lead-dek">' + esc(first.dek) + '</p>' + meta(first, false) + '<span class="g-btn">Read the guide</span></div></a></div></section>\n';
  }

  // Build 276: no guide yet. Say so plainly and offer the app's sample numbers.
  if (!first) h += '<section class="g-lead" aria-labelledby="g-soon-title"><div class="g-wrap"><div class="g-soon"><p class="g-kick">Coming soon</p><h2 id="g-soon-title">The first guide is on its way.</h2>' +
    '<p>Each guide is checked against its sources before it goes up. Until then, see the app work on sample numbers.</p>' +
    '<a class="g-btn" href="/start?src=guide-library&amp;at=soon#try" data-guide-cta="soon">Try the app</a></div></div></section>\n';

  // Build 346: a shelf for each kind. A kind with a guide lists them; the others say the first one is on the way.
  // (The class is "g-pillar g-door": it borrows the look of a topic door and is counted apart from the topics.)
  if (first && pillars.length) h += '<section class="g-doors g-pillars" aria-labelledby="g-pillars-title"><div class="g-wrap"><div class="g-doors-head"><h2 id="g-pillars-title">' + (NUMBER_WORDS[pillars.length] || pillars.length) + ' kinds of guides</h2><p>The dream, the truth about it, and what to do next.</p></div><ul>' + pillars.map(([id, p]) => {
    const these = list.filter(a => a.pillar === id);
    return '<li class="g-pillar g-door' + (these.length ? '' : ' is-empty') + '" id="pillar-' + id + '"><h3>' + dot(p) + esc(p.name) + '</h3><p>' + esc(p.line || '') + '</p>' +
      (these.length ? '<ul>' + these.map(a => '<li><a href="' + href(a) + '" data-rel-guide="' + esc(a.slug) + '" data-place="library-pillar">' + esc(a.headline) + '<span>' + a.minutes + ' min read</span></a></li>').join('') + '</ul>' : '<p class="g-door-soon">' + esc(p.soon || 'On the way') + '</p>') + '</li>';
  }).join('') + '</ul></div></section>\n';

  // The next guides: picture cards, three across on a wide screen, thumbnail rows on a phone.
  if (rest.length) h += '<section class="g-more" aria-labelledby="g-more-title"><div class="g-wrap"><h2 id="g-more-title">More guides</h2><div class="g-grid">' + rest.slice(0, 6).map(a => {
    const pic = art(a, data);
    return '<a class="g-guide" href="' + href(a) + '" data-rel-guide="' + esc(a.slug) + '" data-place="library"><span class="g-guide-art' + (pic ? '' : ' is-plain') + '">' + pic + '</span><div class="g-guide-body"><p class="g-kick">' + esc(kindOf(a)) + '</p><h3>' + esc(a.headline) + '</h3><p class="g-line">' + esc(a.dek) + '</p>' + meta(a, true) + '</div></a>';
  }).join('') + '</div></div></section>\n';

  // The app, between the guides.
  h += '<section class="g-bridge" aria-labelledby="g-bridge-title"><div class="g-wrap"><div class="g-bridge-card"><div class="g-bridge-words"><p class="g-eyebrow">From the guides to your own plan</p><h2 id="g-bridge-title">Every decision, in one opening plan.</h2>' +
    '<p>Your services, your menu, what each visit leaves you and what opening really costs, brought together before you spend.</p>' +
    '<a class="g-btn gold" href="' + startHref('guide-library', 'final') + '" data-guide-cta="final">Build my opening plan · $89</a><p class="g-bridge-fine">One payment · 12 months of access · No subscription</p></div>' +
    '<span class="g-bridge-shot"><img src="/images/start/app-today.webp?v=245" width="600" height="1298" alt="The Today screen of the app: where would you like to start, three small steps, each with Start." loading="lazy" decoding="async"></span></div></div></section>\n';

  // Every topic the library covers. A topic with guides lists them; the others say a guide is on the way.
  const all = Object.entries(data.topics), order = [...all.filter(([id]) => list.some(a => a.category === id)), ...all.filter(([id]) => !list.some(a => a.category === id))];
  h += '<section class="g-doors" aria-labelledby="g-doors-title"><div class="g-wrap"><div class="g-doors-head"><h2 id="g-doors-title">' + (NUMBER_WORDS[all.length] || all.length) + ' decisions before you open</h2><p>One guide at a time. Each one is checked against its sources before it goes up.</p></div><ul>' + order.map(([id, t]) => {
    const these = list.filter(a => a.category === id);
    return '<li class="g-door' + (these.length ? '' : ' is-empty') + '" id="topic-' + id + '"><h3>' + esc(t.name) + '</h3><p>' + esc(t.line || '') + '</p>' +
      (these.length ? '<ul>' + these.map(a => '<li><a href="' + href(a) + '" data-rel-guide="' + esc(a.slug) + '" data-place="library-topic">' + esc(a.headline) + '<span>' + a.minutes + ' min read</span></a></li>').join('') + '</ul>' : '<p class="g-door-soon">Guide on the way</p>') + '</li>';
  }).join('') + '</ul></div></section>\n';

  h += '</main>\n' + foot(q) + '</body>\n</html>\n';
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
    [url(SITE + '/luis'), url(SITE + '/start'), url(SITE + '/pricing'), ...(list.length ? [url(SITE + '/guides', newest)] : []),
      ...list.map(a => url(SITE + '/guides/' + a.slug, a.updated || a.publishAt.slice(0, 10), [a.heroImage, ...a.figures].filter(Boolean).map(id => data.media[id]).filter(m => m && m.approved === true).map(m => SITE + '/' + ((m.variants || []).slice(-1)[0]?.file || m.file))))].join('\n') + '\n</urlset>\n';
}

export function feed(list, data, preview = false) {
  return { guides: list.map(a => ({ slug: a.slug, url: '/guides/' + a.slug, headline: a.headline, dek: a.dek, topic: (data.topics[a.category] || {}).name || '', kicker: a.kicker || '', minutes: a.minutes, draft: preview && !(a.status === 'approved') ? true : undefined })) };
}
