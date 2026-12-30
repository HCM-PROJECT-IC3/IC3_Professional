// Chụp ảnh nền 12 chế độ trận đấu từ cảnh 3D (scripts/canh-tran.js) ra img/tran3d/*.webp. Trong trận chỉ tải 1 ảnh của chế độ đang chơi.
// Kèm ảnh thẻ chọn chế độ (the-*.webp) và tranh 26 chủ đề lễ, hội (dip-*.webp): máy không có card hình cũng xem được.
// Chạy lại khi sửa cảnh hoặc góc máy (S3.TRAN trong js/arena/san3d/s3-tran.js): node scripts/chup-tranh-tran.mjs [tên ảnh,tên ảnh | the | dip | nen]   (cần Chrome)
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep, RA = path.join(GOC, 'img', 'tran3d'), loc = (process.argv[2] || '').split(',').filter(Boolean);
const puppeteer = (await import(pathToFileURL(createRequire(path.join(GOC, 'tests/e2e/package.json')).resolve('puppeteer-core')))).default;
const { startServer } = await import(pathToFileURL(path.join(GOC, 'tests/e2e/server.mjs')));
const { server, base } = await startServer(GOC);
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 300000, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
fs.mkdirSync(RA, { recursive: true });
let tong = 0;
try {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.error(e.message)); p.on('console', (m) => { if (m.type() === 'error') console.error(m.text().slice(0, 400)); });
  await p.goto(base + 'robots.txt');
  await p.setContent('<body></body>');
  for (const f of ['js/vendor/three-san.min.js', 'js/arena/arena-ban-core.js', 'js/arena/arena-viet-core.js', ...['nen', 'khi', 'dau', 'nguoi', 'cay', 'canh', 'anh', 'tran'].map((x) => `js/arena/san3d/s3-${x}.js`), 'scripts/canh-tran.js']) await p.addScriptTag({ url: base + f });
  await p.evaluate(async () => { for (const c of [{ buoi: 'sang', troi: 'nang' }, { buoi: 'chieu', troi: 'nang' }, { buoi: 'sang', troi: 'may' }]) await window.EduSan3D.napTroi(c); });
  const cd = await p.evaluate(() => Object.keys(window.EduSan3D.TRAN)), dip = await p.evaluate(() => window.DIPS);
  const thieu = await p.evaluate(() => window.EduArenaVietCore.THEMES.map((t) => t.id).filter((x) => !window.DIPS.includes(x))); if (thieu.length) throw new Error('Chủ đề chưa có cảnh: ' + thieu);
  for (const [nhom, id, w, h, q] of [...cd.map((x) => ['nen', x, 2400, 465, .80]), ...cd.map((x) => ['the', 'the-' + x, 660, 300, .80]), ...dip.map((x) => ['dip', 'dip-' + x, 2000, 300, .74])]) {
    if (loc.length && !loc.includes(id) && !loc.includes(nhom)) continue;
    try {
      // chụp to gấp đôi rồi thu lại: lá, dây, lưới không răng cưa
      const url = await p.evaluate(async (nhom, m, w, h, q) => { const a = await (nhom === 'nen' ? window.chupTran(m, 4800, 930) : nhom === 'the' ? window.chupThe(m.slice(4)) : window.chupDip(m.slice(4), window.EduArenaVietCore.byId(m.slice(4)).name)), i = new Image(); i.src = a; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, w, h); return c.toDataURL('image/webp', q); }, nhom, id, w, h, q);
      const d = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(RA, id + '.webp'), d); tong += d.length; console.log(id, Math.round(d.length / 1024) + ' KB');
    } catch (e) { console.error(id, 'LỖI', e.message.slice(0, 300)); process.exitCode = 1; }
  }
} finally { await b.close(); server.close(); }
console.log('tổng', Math.round(tong / 1024), 'KB');
