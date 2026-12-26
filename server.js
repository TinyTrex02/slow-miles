// Tiny static server. Also lists whatever is in music/ and stories/ so files can just be dropped in.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 5178;
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.woff2':'font/woff2', '.woff':'font/woff',
  '.mp3':'audio/mpeg', '.m4a':'audio/mp4', '.ogg':'audio/ogg', '.wav':'audio/wav', '.txt':'text/plain' };
const audio = /\.(mp3|m4a|ogg|wav)$/i;
http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/api/library') {
    const list = d => { try { return fs.readdirSync(path.join(root, d)).filter(f => audio.test(f)).sort(); } catch { return []; } };
    res.writeHead(200, { 'content-type':'application/json', 'cache-control':'no-store' });
    res.end(JSON.stringify({ music: list('music'), stories: list('stories') }));
    return;
  }
  const file = path.join(root, p === '/' ? 'index.html' : p);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end('Not found'); return; }
  const size = fs.statSync(file).size;
  const head = { 'content-type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'accept-ranges':'bytes', 'cache-control':'no-cache' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    const start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
    const end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (start > end) { res.writeHead(416, { 'content-range': `bytes */${size}` }).end(); return; }
    res.writeHead(206, { ...head, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else { res.writeHead(200, { ...head, 'content-length': size }); fs.createReadStream(file).pipe(res); }
}).listen(port, '127.0.0.1', () => console.log(`Slow Miles is running at http://localhost:${port}`));
