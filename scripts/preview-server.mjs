/* Development-only static server. Mirrors Cloudflare's extensionless HTML
   routes; it does not emulate authentication, mail delivery or payment APIs. */
import http from 'node:http';
import {readFile, stat, realpath} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {reviewResponse} from './review-preview.mjs';
import {handleGuides, isGuidePath} from '../server/guides.mjs';

const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg',
  '.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.pdf':'application/pdf','.mp4':'video/mp4'};
const port = Number(process.env.PORT || 4173);
// MM_ASK=1 shows the "Ask Luis a question" box on guides here, with no questions. Its form cannot send: every /api/ path is off in this preview.
const ASK = process.env.MM_ASK ? { siteKey: 'preview', asked: async () => [] } : null;
const server = http.createServer(async (request, response) => {
  if (!['GET','HEAD'].includes(request.method)) { response.writeHead(405);response.end('Local preview is read only.');return; }
  try {
    const previewUrl = new URL(request.url, 'http://preview.local');
    const pathname = decodeURIComponent(previewUrl.pathname);
    if (pathname === '/__review' || pathname.startsWith('/__review/')) {
      const review = await reviewResponse(pathname, previewUrl.search);
      if (!review) { response.writeHead(404);response.end('Review screen not found');return; }
      response.writeHead(200,{'Content-Type':review.type,'Cache-Control':'no-store'});
      response.end(request.method==='HEAD'?undefined:review.body);return;
    }
    // The Decision Library pages come from the Worker's own guide routes; ?preview=1 shows drafts here too.
    if (isGuidePath(pathname)) {
      const env = { PLAN_ORIGIN: 'http://preview.local', ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } };
      const res = await handleGuides(new Request(previewUrl), env, previewUrl, undefined, undefined, ASK);
      const headers = Object.fromEntries(res.headers); headers['Cache-Control'] = 'no-store';
      response.writeHead(res.status, headers); response.end(request.method==='HEAD'?undefined:Buffer.from(await res.arrayBuffer())); return;
    }
    if (pathname.startsWith('/api/')) { response.writeHead(503,{'Content-Type':'application/json'});response.end('{"error":"Online services are not configured in the local preview."}');return; }
    const requested = path.resolve(publicRoot, '.' + pathname);
    if (requested !== publicRoot.replace(/\/$/,'') && !requested.startsWith(publicRoot)) { response.writeHead(404);response.end('Not found');return; }
    const candidates = path.extname(requested) ? [requested] : [requested + '.html',path.join(requested,'index.html')];
    let found;
    for (const candidate of candidates) {
      try { const canonical = await realpath(candidate);if(canonical.startsWith(publicRoot) && (await stat(canonical)).isFile()){found=canonical;break;} }catch{}
    }
    if (!found) { response.writeHead(404);response.end('Not found');return; }
    const bytes = await readFile(found);
    // A phone's video player asks for a film in pieces. Answer a byte range for .mp4 so a film plays on a phone on the same Wi-Fi.
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
    if (range && path.extname(found) === '.mp4' && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, bytes.length - Number(range[2])), end = range[1] && range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
      if (start > end || start >= bytes.length) { response.writeHead(416,{'Content-Range':'bytes */' + bytes.length});response.end();return; }
      response.writeHead(206,{'Content-Type':'video/mp4','Cache-Control':'no-store','Accept-Ranges':'bytes','Content-Range':'bytes ' + start + '-' + end + '/' + bytes.length,'Content-Length':end - start + 1});
      response.end(request.method==='HEAD'?undefined:bytes.subarray(start, end + 1));return;
    }
    response.writeHead(200,{'Content-Type':types[path.extname(found)] || 'application/octet-stream','Cache-Control':'no-store','Content-Length':bytes.length});
    response.end(request.method==='HEAD'?undefined:bytes);
  } catch { response.writeHead(400);response.end('Invalid preview request'); }
});
server.listen(port,'0.0.0.0',()=>console.log(`Medspa Milestone preview on port ${port}`));
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(()=>process.exit(0)));
