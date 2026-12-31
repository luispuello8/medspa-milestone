/* The Decision Library pipeline (Build 207). docs/marketing/publishing-workflow.md explains the steps.

   npm run guides:compile   read content/guides, run every check, write server/guides-data.mjs
   npm run guides:check     the same checks; fails if a guide approved for publishing has an error, or if
                            server/guides-data.mjs is out of date
   npm run guides:media     resize every image in content/media/originals to WebP copies in public/images/guides
                            (metadata stripped) and draw each guide's 1200 x 630 share card. Needs a browser:
                            PLAYWRIGHT_MODULE=<folder>/node_modules/playwright-core, Edge or Chrome installed.
   npm run guides:cards     draw only the share cards (Build 350). Run it for every new guide, then compile.
   npm run guides:sources   ask each source page whether it still answers (network). Writes
                            content/guides/source-status.json. A refusal or a timeout is "check by hand",
                            never proof that a fact is wrong. */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseArticle, renderBody, checkArticle, linkIndex, minutes, isLive, faqOf } from '../server/guides-core.mjs';
import { demos } from '../server/guides-demos.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(ROOT, ...p);
const readJson = (f, d) => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d;
const OUT = at('server', 'guides-data.mjs');
const WIDTHS = [480, 640, 800, 1200, 1600, 1920];
const ROUTES = ['/', '/start', '/luis', '/pricing', '/guides', '/privacy', '/terms', '/refund', '/assessment'];

export function build({ today = new Date().toISOString().slice(0, 10), now = Date.now() } = {}) {
  const dir = at('content', 'guides');
  const files = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.md')).sort() : [];
  const articles = files.map(f => parseArticle(readFileSync(path.join(dir, f), 'utf8'), 'content/guides/' + f));
  const topics = readJson(path.join(dir, 'topics.json'), {}), authors = readJson(path.join(dir, 'authors.json'), {});
  const pillars = readJson(path.join(dir, 'pillars.json'), {});
  const media = readJson(at('content', 'media', 'manifest.json'), {}), videos = readJson(at('content', 'media', 'videos.json'), {}), qa = readJson(path.join(dir, 'qa.json'), {});
  const sourceStatus = readJson(path.join(dir, 'source-status.json'), {});
  const rendered = {};
  for (const a of articles) if (!a.error) {
    const r = rendered[a.slug] = renderBody(a, { media, demos, videos });
    // Build 354: a film in a guide needs its file, its picture, its words and a known status. An approved film needs a recorded yes.
    for (const id of r.videos) {
      const v = videos[id];
      for (const f of [v.file, v.poster]) if (!f || !existsSync(at('public', f))) r.problems.push('Video "' + id + '": ' + (f || 'a file') + ' is missing in public/.');
      if (!['review', 'approved'].includes(v.status)) r.problems.push('Video "' + id + '" needs status review or approved.');
      if (v.status === 'approved' && !(v.approval && v.approval.by && v.approval.date)) r.problems.push('Video "' + id + '" is approved with no approval on record.');
      if (!v.title || !v.caption || !(v.read || []).length) r.problems.push('Video "' + id + '" needs a title, a caption and its words to read.');
    }
  }
  const slugs = new Set(articles.map(a => a.slug));
  const lib = {
    articles, topics, pillars, authors, media, rendered, today,
    fileOk: f => !!f && existsSync(at('public', f)),
    localOk: href => { const p = href.split(/[?#]/)[0]; return ROUTES.includes(p) || (p.startsWith('/guides/') && slugs.has(p.slice(8))) || existsSync(at('public', p)); }
  };
  const report = {};
  for (const a of articles) {
    const r = checkArticle(a, lib);
    for (const s of a.sources || []) {
      const st = sourceStatus[s.url];
      if (st && !st.ok) r.warnings.push({ area: 'citations', msg: 'Source "' + s.id + '" did not answer on ' + st.checked + ' (' + st.result + '). Check it by hand.' });
    }
    if (!a.error && !(a.sources || []).length) r.warnings.push({ area: 'citations', msg: 'No external citations.' });
    report[a.slug || a.file] = r;
  }
  const good = articles.filter(a => !a.error);
  const links = linkIndex(good, rendered);
  for (const slug of links.orphans) if (good.length > 1 && report[slug]) report[slug].warnings.push({ area: 'orphan', msg: 'No other guide links here yet. See the suggestions below.' });
  const data = {
    builtAt: new Date(now).toISOString(),
    topics, pillars, authors,
    media: Object.fromEntries(Object.entries(media).map(([id, m]) => [id, { file: m.file, width: m.width, height: m.height, variants: m.variants || [], alt: m.alt, caption: m.caption, decorative: !!m.decorative, approved: m.approved === true }])),
    articles: good.map(a => {
      const r = rendered[a.slug];
      const social = existsSync(at('public', 'images', 'guides', 'social', a.slug + '.jpg')) ? 'images/guides/social/' + a.slug + '.jpg' : null;
      const { body, file, keywords, searchIntent, ...rest } = a;
      return { ...rest, html: r.html, toc: r.toc, cites: r.cites, figures: r.figures, words: r.words, minutes: minutes(r.words), faq: faqOf(body), social, qa: qa[a.slug] || null,
        // Build 354: what the page needs to describe an approved film to search engines.
        films: r.videos.map(id => { const v = videos[id]; return { id, title: v.title, caption: v.caption, file: v.file, poster: v.poster, seconds: v.seconds, status: v.status, published: v.published || null }; }) };
    }),
    links,
    report: Object.fromEntries(Object.entries(report).map(([k, v]) => [k, v]))
  };
  return { data, report, articles };
}

function write(data) {
  return '/* Generated by `npm run guides:compile` from content/guides. Do not edit by hand. */\nexport const GUIDES = ' + JSON.stringify(data, null, 1) + ';\n';
}
const sameButTime = (a, b) => a.replace(/"builtAt": "[^"]*"/, '') === b.replace(/"builtAt": "[^"]*"/, '');

function print(report, articles) {
  let blocking = 0;
  for (const a of articles) {
    const r = report[a.slug || a.file], approved = a.status === 'approved';
    const tag = (a.slug || a.file) + ' (' + (a.status || 'no status') + ')';
    console.log('\n' + tag + ': ' + r.errors.length + ' errors, ' + r.warnings.length + ' warnings');
    for (const e of r.errors) console.log('  ' + (approved ? 'ERROR' : 'error') + ' [' + e.area + '] ' + e.msg);
    for (const w of r.warnings) console.log('  warn  [' + w.area + '] ' + w.msg);
    if (approved || a.error) blocking += r.errors.length;
  }
  return blocking;
}

async function media() {
  const require = createRequire(import.meta.url);
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  const file = at('content', 'media', 'manifest.json'), manifest = readJson(file, {});
  mkdirSync(at('public', 'images', 'guides', 'social'), { recursive: true });
  for (const [id, m] of Object.entries(manifest)) {
    const src = at(m.original), ext = path.extname(src).slice(1).toLowerCase().replace('jpg', 'jpeg');
    if (!existsSync(src)) { console.log('missing original for ' + id + ': ' + m.original); continue; }
    const url = 'data:image/' + ext + ';base64,' + readFileSync(src).toString('base64');
    // Draw onto a canvas and encode WebP: the copy carries no EXIF, GPS or camera data.
    const out = await page.evaluate(async ({ url, widths }) => {
      const img = new Image(); img.src = url; await img.decode();
      const W = img.naturalWidth, H = img.naturalHeight, list = widths.filter(w => w < W); list.push(W);
      return { W, H, copies: [...new Set(list)].map(w => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(H * w / W); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return { w, data: c.toDataURL('image/webp', 0.82).split(',')[1] }; }) };
    }, { url, widths: WIDTHS });
    m.width = out.W; m.height = out.H; m.variants = [];
    for (const c of out.copies) {
      const rel = 'images/guides/' + id + '-' + c.w + '.webp';
      writeFileSync(at('public', rel), Buffer.from(c.data, 'base64'));
      m.variants.push({ w: c.w, file: rel, bytes: statSync(at('public', rel)).size });
    }
    m.file = m.variants[m.variants.length - 1].file;
    console.log(id + ': ' + m.variants.map(v => v.w + 'w ' + Math.round(v.bytes / 1024) + ' KB').join(', '));
  }
  writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
  await cards(browser);
  await browser.close();
}

// Share cards, 1200 x 630, for guides without their own social image. Build 350: `npm run guides:cards` draws only
// these (no picture is resized), a draft gets none, and a card promises a tool only when the guide has one.
async function cards(browser) {
  const { articles } = build();
  const logo = 'data:image/png;base64,' + readFileSync(at('public', 'images', 'medspa-milestone-logo-clear.png')).toString('base64');
  const ember = 'data:image/svg+xml;base64,' + readFileSync(at('public', 'images', 'ember', 'default.svg')).toString('base64');
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const a of articles) {
    if (a.error || a.socialImage || a.status === 'draft') continue;
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    await card.setContent('<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Plus+Jakarta+Sans:wght@600;700&display=block" rel="stylesheet"><style>' +
      'body{margin:0;width:1200px;height:630px;background:#FCFBF9;font-family:"Plus Jakarta Sans";color:#141112;position:relative;overflow:hidden}' +
      '.edge{position:absolute;inset:0 auto 0 0;width:14px;background:#541E32}.glow{position:absolute;right:-120px;top:-140px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,rgba(198,161,107,.28),rgba(198,161,107,0) 70%)}' +
      '.in{position:absolute;left:84px;right:84px;top:64px;bottom:60px;display:flex;flex-direction:column}.logo{height:92px;width:auto;align-self:flex-start;margin:-14px 0 0 -10px}' +
      '.k{margin-top:34px;font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#541E32}' +
      'h1{margin:16px 0 0;font-family:"Cormorant Garamond";font-weight:600;font-size:' + ((a.socialTitle || a.headline).length > 60 ? 64 : 76) + 'px;line-height:1.04;max-width:900px}' +
      '.bot{margin-top:auto}.f{display:flex;align-items:center;justify-content:space-between;font-size:22px;color:#5F585B}.f b{color:#541E32}.line{height:2px;width:120px;background:#C6A16B;margin:0 0 22px}' +
      '.ember{position:absolute;right:84px;top:58px;width:84px;height:84px;border-radius:50%;box-shadow:0 0 0 4px rgba(198,161,107,.35)}</style></head><body><div class="edge"></div><div class="glow"></div><img class="ember" src="' + ember + '"><div class="in"><img class="logo" src="' + logo + '">' +
      '<div class="k">The Decision Library · ' + String(a.number || '').padStart(3, '0') + '</div><h1>' + esc(a.socialTitle || a.headline) + '</h1><div class="bot"><div class="line"></div><div class="f"><span>' + esc(a.kicker || '') + (a.demo && a.demo !== 'app-steps' ? ' · Free guide with a tool for your own numbers' : ' · Free guide') + '</span><b>medspamilestone.com</b></div></div></div></body></html>', { waitUntil: 'networkidle' });
    await card.evaluate(() => document.fonts.ready);
    const out = at('public', 'images', 'guides', 'social', a.slug + '.jpg');
    await card.screenshot({ path: out, type: 'jpeg', quality: 86 });
    console.log('share card: ' + path.relative(ROOT, out) + ' ' + Math.round(statSync(out).size / 1024) + ' KB');
  }
  await card.close();
}

async function sources() {
  const { articles } = build(), file = at('content', 'guides', 'source-status.json'), status = readJson(file, {});
  const today = new Date().toISOString().slice(0, 10);
  const urls = [...new Set(articles.flatMap(a => (a.sources || []).map(s => s.url)))];
  for (const url of urls) {
    let result = '', ok = false;
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
      const r = await fetch(url, { redirect: 'follow', signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MedspaMilestoneLinkCheck/1.0)' } });
      clearTimeout(t);
      ok = r.ok; result = r.status + (r.redirected ? ' after redirect to ' + r.url : '');
      if (r.status === 403 || r.status === 429) result += ' (the site refuses automated checks; check by hand)';
    } catch (e) { result = e.name === 'AbortError' ? 'timed out' : 'no answer'; }
    status[url] = { checked: today, ok, result };
    console.log((ok ? 'ok    ' : 'check ') + url + ' ' + result);
  }
  writeFileSync(file, JSON.stringify(status, null, 2) + '\n');
}

const cmd = process.argv[2] || 'compile';
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (cmd === 'media') await media();
  else if (cmd === 'cards') {
    const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
    const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
    await cards(browser);
    await browser.close();
  }
  else if (cmd === 'sources') await sources();
  else {
    const { data, report, articles } = build();
    const blocking = print(report, articles);
    const live = data.articles.filter(a => isLive(a)).length;
    console.log('\n' + data.articles.length + ' guides, ' + live + ' live now. Orphans: ' + (data.links.orphans.join(', ') || 'none') + '.');
    if (cmd === 'check') {
      const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
      if (!sameButTime(current, write(data))) { console.log('server/guides-data.mjs is out of date. Run npm run guides:compile.'); process.exit(1); }
      if (blocking) { console.log(blocking + ' error(s) block publication.'); process.exit(1); }
      console.log('Guides check passed.');
    } else {
      writeFileSync(OUT, write(data));
      console.log('Wrote server/guides-data.mjs.' + (blocking ? ' ' + blocking + ' error(s) block publication.' : ''));
      if (blocking) process.exit(1);
    }
  }
}
