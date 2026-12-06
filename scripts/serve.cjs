// Serves dist/ on this computer so the AI count can load its model.
//   npm run serve                 -> http://127.0.0.1:8080/park.ai/  (the same /park.ai/ path as GitHub Pages)
//   HOST=0.0.0.0 npm run serve    -> also reachable from a phone on the same Wi-Fi (see MORNING.md)
// (The AI count cannot run from a page opened as a file.)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const dist = path.join(__dirname, '../dist'), port = Number(process.env.PORT) || 8080, host = process.env.HOST || '127.0.0.1', base = '/park.ai/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/' || p === '/park.ai') { res.writeHead(302, { location: base }); return res.end(); }
  if (!p.startsWith(base)) { res.writeHead(404); return res.end('not found'); }
  let f = path.join(dist, path.normalize(p.slice(base.length) || 'index.html'));
  if (f === dist + path.sep) f = path.join(dist, 'index.html');
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(port, host, () => {
  console.log(`Park.AI: http://127.0.0.1:${port}${base}`);
  if (host === '0.0.0.0') for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`  on a phone on the same Wi-Fi: http://${a.address}:${port}${base}`);
});
