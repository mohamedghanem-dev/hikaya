import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const dist = process.argv[2]; const types = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.mp3':'audio/mpeg','.json':'application/json','.webmanifest':'application/json','.txt':'text/plain' };
http.createServer((req, res) => {
  if (req.url.startsWith('/rest/v1/')) {
    const u = req.url.replace('/rest/v1', '');
    const p = http.request({ host: '127.0.0.1', port: 3300, path: u, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    req.pipe(p); return;
  }
  if (req.url.startsWith('/auth/v1/') || req.url.startsWith('/storage/v1/')) { res.writeHead(501); res.end('not available in local test'); return; }
  let f = path.join(dist, decodeURIComponent(req.url.split('?')[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dist, 'index.html');
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(4000);
