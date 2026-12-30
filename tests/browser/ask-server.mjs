/* Walk-only server for "Ask Luis a question" (Build 351).
   It runs the real Worker (server/plan-worker.mjs) on this computer with a throwaway in-memory database, so a browser can
   go through the whole path: ask, confirm, answer, see it on the guide, leave the club.
   Two outside services are replaced: the human check passes for the walk's own token only, and emails are kept in a
   list (GET /__mail) and never sent. GET /__rows shows the saved questions. Nothing here touches the test site, the
   app, the website or a real inbox.  Run: PORT=4351 node tests/browser/ask-server.mjs */
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../../server/plan-worker.mjs';

const ORIGIN = 'https://ask.walk', port = Number(process.env.PORT || 4351);
const publicRoot = fileURLToPath(new URL('../../public/', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

const db = new DatabaseSync(':memory:');
const dir = new URL('../../server/migrations/', import.meta.url);
for (const file of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(file, dir), 'utf8'));
const DB = { prepare(sql) { return { bind(...args) { return {
  first: () => db.prepare(sql).get(...args) ?? null,
  all: () => ({ results: db.prepare(sql).all(...args) }),
  run: () => ({ meta: db.prepare(sql).run(...args) }) }; } }; } };

async function asset(pathname) {
  const wanted = path.resolve(publicRoot, '.' + decodeURIComponent(pathname));
  if (!wanted.startsWith(publicRoot)) return null;
  for (const file of path.extname(wanted) ? [wanted] : [wanted + '.html', path.join(wanted, 'index.html')]) {
    try { if ((await stat(file)).isFile()) return { bytes: await readFile(file), type: types[path.extname(file)] || 'application/octet-stream' }; } catch {}
  }
  return null;
}
const env = { DB, PLAN_ORIGIN: ORIGIN, RESEND_API_KEY: 'walk', PLAN_FROM_EMAIL: 'Medspa Milestone <hello@ask.walk>', SUPPORT_EMAIL: 'inbox@ask.walk', RATE_PEPPER: 'walk', TURNSTILE_SECRET: 'walk', TURNSTILE_SITE_KEY: 'walk-site-key',
  ASSETS: { fetch: async req => { const a = await asset(new URL(req.url).pathname); return a ? new Response(a.bytes, { headers: { 'Content-Type': a.type } }) : new Response('Not found', { status: 404 }); } } };

const mail = [];
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
  { // Build 357: the real service answers with the action the form asked for. Here the walk's token names it.
    const action = { 'walk-pass': 'guide_question', 'walk-pass-club': 'club_join' }[new URLSearchParams(init.body).get('response')];
    return Response.json({ success: !!action, hostname: new URL(ORIGIN).hostname, action });
  }
  if (url === 'https://api.resend.com/emails') { const p = JSON.parse(init.body); mail.push({ to: p.to, replyTo: p.reply_to, subject: p.subject, text: p.text, html: p.html }); return Response.json({ id: 'walk-' + mail.length }); }
  throw new Error('The walk server makes no outside calls: ' + url);
};

http.createServer(async (req, res) => {
  try {
    const local = 'http://' + req.headers.host, url = new URL(req.url, ORIGIN), p = url.pathname;
    const send = (status, type, body) => { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };
    if (p === '/__mail') return send(200, 'application/json', JSON.stringify(mail.map(m => ({ ...m, text: m.text.split(ORIGIN).join(local), html: m.html.split(ORIGIN).join(local) }))));
    if (p === '/__rows') return send(200, 'application/json', JSON.stringify(db.prepare('SELECT slug,name,email,question,answer,status,list_consent,consent_at,unsubscribed_at,answer_sent_at FROM guide_questions ORDER BY created_at').all()));
    if (p.startsWith('/api/') || p === '/guides' || p.startsWith('/guides/')) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string' && !['host', 'connection', 'content-length'].includes(k)) headers.set(k, k === 'origin' && v === local ? ORIGIN : v);
      const out = await worker.fetch(new Request(url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), env, { waitUntil() {} });
      const h = Object.fromEntries(out.headers); h['cache-control'] = 'no-store';
      res.writeHead(out.status, h); return res.end(Buffer.from(await out.arrayBuffer()));
    }
    const a = await asset(p);
    return a ? send(200, a.type, a.bytes) : send(404, 'text/plain', 'Not found');
  } catch (e) { res.writeHead(500); res.end('walk server: ' + (e && e.message)); }
}).listen(port, '127.0.0.1', () => console.log('Ask walk server on port ' + port));
