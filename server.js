// Máy chủ nhỏ chạy trên máy bạn: phục vụ trang + lưu kết quả vào winners.json
// Chạy: node server.js   (hoặc bấm start.bat) rồi mở http://localhost:8080
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8080;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
};

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  // Lưu kết quả: chỉ ghi đúng một file cố định winners.json
  if (req.method === 'POST' && url.pathname === '/save-winners') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 5e6) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (!Array.isArray(data)) throw new Error('not array');
        fs.writeFileSync(path.join(ROOT, 'winners.json'), JSON.stringify(data, null, 2), 'utf8');
        res.writeHead(200); res.end('ok');
      } catch (e) { res.writeHead(400); res.end('bad request'); }
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }

  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  const type = MIME[path.extname(file).toLowerCase()];
  if (!file.startsWith(ROOT + path.sep) || !type) { res.writeHead(404); return res.end('Not found'); }

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const total = st.size;
    let start = 0, end = total - 1, code = 200;
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (m && (m[1] !== '' || m[2] !== '')) {
      if (m[1] === '') { start = Math.max(0, total - Number(m[2])); }
      else { start = Number(m[1]); if (m[2] !== '') end = Math.min(Number(m[2]), total - 1); }
      if (start > end || start >= total) { res.writeHead(416, { 'Content-Range': `bytes */${total}` }); return res.end(); }
      code = 206;
    }
    const headers = { 'Content-Type': type, 'Content-Length': end - start + 1, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
    if (code === 206) headers['Content-Range'] = `bytes ${start}-${end}/${total}`;
    res.writeHead(code, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file, { start, end }).pipe(res);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Mo trinh duyet: http://localhost:${PORT}`);
});
