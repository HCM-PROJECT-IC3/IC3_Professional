// Máy chủ tĩnh tối giản cho kiểm thử E2E — phục vụ cả repo như GitHub Pages (không cần http-server).
// Chỉ đọc file trong ROOT, chặn ../, không ghi gì. Cổng 0 = hệ điều hành tự chọn cổng trống.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import duongDan from '../../scripts/duong-dan.js';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.xlsx': 'application/octet-stream',
  '.docx': 'application/octet-stream', '.pptx': 'application/octet-stream', '.pdf': 'application/pdf',
};

/** goSri: gỡ mã băm của Firebase SDK vì bộ kiểm thử thay bằng bản giả. Xem thử (scripts/xem-thu.mjs) thì giữ. */
export function startServer(root, { cong = 0, goSri = true } = {}) {
  const ROOT = path.resolve(root);
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (rel.endsWith('/')) rel += 'index.html';
    if (!path.join(ROOT, rel).startsWith(ROOT) || rel.split('/').some((x) => x.startsWith('.'))) { res.writeHead(403).end(); return; }
    let file = duongDan.tep(ROOT, rel);
    fs.stat(file, (err, st) => {
      if (!err && st.isDirectory()) { file = path.join(file, 'index.html'); }
      fs.readFile(file, (e, buf) => {
        if (e) { res.writeHead(404, { 'content-type': 'text/plain' }).end('404'); return; }
        // Bộ kiểm thử thay Firebase SDK bằng bản giả nên mã băm (SRI) không khớp: gỡ ở đây. scripts/check-architecture.js (R4) kiểm SRI trong mã nguồn.
        if (goSri && path.extname(file).toLowerCase() === '.html') buf = Buffer.from(buf.toString('utf8').replace(/ integrity="sha384-[^"]+" crossorigin="anonymous"/g, ''));
        res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(buf);
      });
    });
  });
  return new Promise((ok, hong) => server.once('error', hong).listen(cong, '127.0.0.1', () => ok({ server, base: `http://127.0.0.1:${server.address().port}/` })));
}
