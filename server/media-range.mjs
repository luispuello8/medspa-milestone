// Build 345 (December 29, 2026): Ruby's video on the homepage, answered in pieces.
// A phone asks for a video a piece at a time (a "Range" request). iPhones do not play a video from a server that answers
// such a request with the whole file, and Cloudflare's file store does exactly that. So these few files reach the Worker
// first (run_worker_first in the wrangler files), and the Worker cuts the piece that was asked for.
// The file's own type, tag and cache rule are passed on as the store gives them. Nothing is logged or kept.
export const MEDIA_PATHS = ["/luis-files/ruby-suite.mp4", "/luis-files/ruby-suite.webm"];
// Build 355: the 20-second films inside guides (public/videos/guides/<slug>.mp4) take the same path, for the same reason.
export const GUIDE_FILM = /^\/videos\/guides\/[a-z0-9-]+\.mp4$/;
export const isMediaPath = path => MEDIA_PATHS.includes(path) || GUIDE_FILM.test(path);

/* One range, as phones send it: "bytes=0-1", "bytes=500-", "bytes=-500".
   Returns {start, end}, "none" when the piece is outside the file, or null when the whole file is the right answer. */
export function readRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || "").trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start, end;
  if (m[1] === "") {
    const last = Number(m[2]);
    if (!last) return "none";
    start = Math.max(0, size - last); end = size - 1;
  } else {
    start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return "none";
  return { start, end };
}

export async function handleMedia(req, env) {
  if (req.method !== "GET" && req.method !== "HEAD") return env.ASSETS.fetch(req);
  const asked = req.headers.get("Range");
  if (!asked) {
    // The whole file: the store's own answer, plus the word that pieces can be asked for.
    const whole = await env.ASSETS.fetch(req), headers = new Headers(whole.headers);
    headers.set("Accept-Ranges", "bytes");
    return new Response(whole.body, { status: whole.status, headers });
  }
  const file = await env.ASSETS.fetch(new Request(req.url, { method: "GET" }));
  if (file.status !== 200) return file;
  const bytes = await file.arrayBuffer(), size = bytes.byteLength, tag = file.headers.get("ETag");
  const headers = new Headers();
  for (const name of ["Content-Type", "ETag", "Cache-Control", "Last-Modified"]) { const value = file.headers.get(name); if (value) headers.set(name, value); }
  headers.set("Accept-Ranges", "bytes");
  const onlyIf = req.headers.get("If-Range");
  const range = onlyIf && onlyIf !== tag ? null : readRange(asked, size);
  if (range === "none") { headers.set("Content-Range", "bytes */" + size); return new Response(null, { status: 416, headers }); }
  if (!range) { headers.set("Content-Length", String(size)); return new Response(req.method === "HEAD" ? null : bytes, { status: 200, headers }); }
  headers.set("Content-Range", "bytes " + range.start + "-" + range.end + "/" + size);
  headers.set("Content-Length", String(range.end - range.start + 1));
  return new Response(req.method === "HEAD" ? null : bytes.slice(range.start, range.end + 1), { status: 206, headers });
}
