/* The Decision Library routes (Build 207). The Worker answers /guides, /guides/<slug>, /guides/feed.json,
   /guides/editorial (test only) and /sitemap.xml from server/guides-data.mjs, which `npm run guides:compile`
   writes from content/guides. A guide is public only when its status is "approved", the founder's approval is
   recorded and its publishAt time has passed, so a guide approved for Monday 9:00 PM ET goes live at 9:00 PM
   with no deploy that evening. ?preview=1 shows drafts, on test only, never on the website.
   /guides/feed.json says library: true, which tells /start and /pricing that this host has the library.
   Build 351: where the Worker passes `ask` (the forms are open), a guide ends with "Ask Luis a question" and
   /guides/question is the page an email link opens. Without it, neither exists. See server/guide-questions.mjs. */
import { GUIDES } from './guides-data.mjs';
import { SITE, isLive, openLinks } from './guides-core.mjs';
import { articlePage, indexPage, editorialPage, questionPage, sitemap, feed } from './guides-page.mjs';

const html = (body, cache, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' } });
const LIVE_CACHE = 'public, max-age=300';
const NO_STORE = 'no-store';

export const GUIDE_PATHS = ['/guides', '/guides/*', '/sitemap.xml'];
export const isGuidePath = path => path === '/sitemap.xml' || path === '/guides' || path.startsWith('/guides/');

async function notFound(req, env) {
  let body = '<!doctype html><title>Page not found</title><h1>This page isn\'t here.</h1><p><a href="/guides">The Decision Library</a></p>';
  try { const r = await env.ASSETS.fetch(new Request(new URL('/404.html', req.url))); if (r.ok) body = await r.text(); } catch (e) {}
  return html(body, NO_STORE, 404);
}

/* Build 354: a film still in review is compiled between two marks. The website drops it whole; test and the local preview show it. */
export const reviewFilms = (html, production) => production ? html.replace(/<!--g-video-review-->[\s\S]*?<!--\/g-video-review-->/g, '') : html;

export async function handleGuides(req, env, url, data = GUIDES, now = Date.now(), ask = null) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const path = url.pathname, production = env.PLAN_ORIGIN === SITE;
  const preview = !production && url.searchParams.get('preview') === '1';
  const shown = data.articles.filter(a => preview || isLive(a, now)).sort((x, y) => y.publishAt.localeCompare(x.publishAt));
  if (path === '/sitemap.xml') return new Response(sitemap(data.articles.filter(a => isLive(a, now)).sort((x, y) => y.publishAt.localeCompare(x.publishAt)), data), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': LIVE_CACHE } });
  if (path === '/guides/feed.json') return new Response(JSON.stringify({ library: true, ...feed(shown.slice(0, 6), data, preview) }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': preview ? NO_STORE : LIVE_CACHE } });
  if (path === '/guides/') return Response.redirect(new URL('/guides' + url.search, url).href, 301);
  // Build 276: the library is a page even before the first guide is live, so a Guides link never lands on "not found".
  // With no guide it says the first one is on its way, asks search engines to wait (noindex) and stays out of the sitemap.
  if (path === '/guides') return html(indexPage(shown, data, { preview }), preview ? NO_STORE : LIVE_CACHE);
  if (path === '/guides/editorial') return production ? notFound(req, env) : html(editorialPage(data, now), NO_STORE);
  if (path === '/guides/question') return ask ? html(questionPage(), NO_STORE) : notFound(req, env);
  const m = path.match(/^\/guides\/([a-z0-9-]+)\/?$/);
  if (!m) return notFound(req, env);
  if (path.endsWith('/')) return Response.redirect(new URL('/guides/' + m[1] + url.search, url).href, 301);
  const a = data.articles.find(x => x.slug === m[1]);
  if (!a) {
    const moved = data.articles.find(x => (x.previousSlugs || []).includes(m[1]));
    if (moved && (preview || isLive(moved, now))) return Response.redirect(new URL('/guides/' + moved.slug + url.search, url).href, 301);
    return notFound(req, env);
  }
  if (!preview && !isLive(a, now)) return notFound(req, env);
  const pool = data.articles.filter(x => x !== a && (preview || isLive(x, now)));
  // Build 346: a story can name the chapter that follows it ("next"). Once that chapter is open it leads the cards.
  const next = a.next ? pool.find(x => x.slug === a.next) : null;
  const related = [next, ...(data.links.related[a.slug] || []).map(s => pool.find(x => x.slug === s)).filter(x => x && x !== next)].filter(Boolean).slice(0, 3);
  const text = reviewFilms(openLinks(a.html, s => pool.some(x => x.slug === s), preview), production);
  // Build 351: the question box and the answered questions. A draft takes none. If the list cannot be read, the guide shows without the box.
  let box = null;
  if (ask && a.status !== 'draft') { try { box = { siteKey: ask.siteKey, list: await ask.asked(a.slug) }; } catch (e) { box = null; } }
  return html(articlePage({ ...a, html: text }, data, { preview, related, now, next: !!next, ask: box }), preview ? NO_STORE : LIVE_CACHE);
}
