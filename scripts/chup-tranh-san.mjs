// Chụp ảnh sân trường và nhân vật từ cảnh 3D (js/arena/san3d) cho trang chủ: img/san-truong/*.webp.
// Trang chủ chỉ tải 1 ảnh sân (theo mùa, buổi, sự kiện) và 1 ảnh nhân vật, không tải bộ 3D.
// Chạy lại khi sửa cảnh 3D: node scripts/chup-tranh-san.mjs [lọc tên]   (cần Chrome; tự in ra vị trí cửa phòng cho arena-entry.js)
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep, RA = path.join(GOC, 'img', 'san-truong'), loc = process.argv[2] || '';
const puppeteer = (await import(pathToFileURL(createRequire(path.join(GOC, 'tests/e2e/package.json')).resolve('puppeteer-core')))).default;
const { startServer } = await import(pathToFileURL(path.join(GOC, 'tests/e2e/server.mjs')));
const { server, base } = await startServer(GOC);
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
p.on('pageerror', (e) => console.error(e.message));
await p.goto(base + 'robots.txt');
await p.setContent('<body></body>');
for (const f of ['js/vendor/three-san.min.js', 'js/arena/arena-ban-core.js', ...['nen', 'khi', 'dau', 'nguoi', 'cay', 'canh', 'anh'].map((x) => `js/arena/san3d/s3-${x}.js`)]) await p.addScriptTag({ url: base + f });
fs.mkdirSync(RA, { recursive: true });
const ghi = (ten, url) => { const d = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(RA, ten + '.webp'), d); return d.length; };
const viec = [];
const NGUOI = [{ lon: 'tpt', x: 2.1, z: 2.2, quay: -.6 }, { look: 'bim.a.vay', x: 1.2, z: 2.9, quay: 1.2, dien: 'vay' }, { look: 'ngan.b.dongphuc', x: -6.4, z: 3.4, quay: 1.5, tu: 'di', v: 3.6 }, { look: 'dinh.c.khoac.luoi.khong.banh', x: -4.6, z: 4.6, quay: .9, tu: 'di', v: 3.2 },
  { look: 'bob.b.dongphuc.khong.kinh', x: 6.9, z: 3.0, quay: .5 }, { look: 'duoi.a.congnghe.lencn', x: 7.7, z: 3.4, quay: -.9, dien: 'noi' }, { look: 're.a.truot', x: -11.6, z: 2.2, quay: -2.5, tu: 'di', v: 1.3 }, { look: 'dai.c.vay.khong.khong.sach', x: 11.9, z: 2.0, quay: 2.6, tu: 'di', v: 1.2 },
  { look: 'xoan.c.dongphuc', x: -8.3, z: 6.2, tu: 'xom', quay: 1.2 }, { look: 'dai.a.vay', x: -7.1, z: 6.3, tu: 'xom', quay: -1.4 }, { lon: 'laocong', x: 13.4, z: 4.6, quay: -.7 }];
for (const buoi of ['sang', 'chieu', 'toi']) {
  for (const mua of ['xuan', 'he', 'thu', 'dong']) { viec.push([`${mua}-${buoi}`, { mua, buoi, troi: 'nang', dip: '' }]); viec.push([`${mua}-${buoi}-xam`, { mua, buoi, troi: 'may', dip: '' }]); }
  for (const [sk, mua] of Object.entries({ tetduong: 'dong', tet: 'xuan', phunu: 'xuan', doan: 'xuan', thongnhat: 'xuan', bacho: 'he', thieunhi: 'he', quockhanh: 'thu', khaigiang: 'thu', trungthu: 'thu', phunuvn: 'thu', nhagiao: 'dong', giangsinh: 'dong' })) viec.push([`sk-${sk}-${buoi}`, { mua, buoi, troi: 'nang', dip: '', sk }]);
}
let tong = 0, diem = null;
for (const [ten, canh] of viec) {
  if (loc && !ten.includes(loc)) continue;
  const r = await p.evaluate(async (c, nguoi) => { const S3 = window.EduSan3D, X = S3.X; await S3.napTroi(c); return S3.anhSan(c, { w: 1040, h: 520, mat: [0, 3.5, 25.5], nhin: [0, 3.5, 0], goc: 35, net: .76, nguoi, diem: [145, 375, 905, 1135, 548].flatMap((x) => [[X(x), x === 548 ? 2.2 : 3.0, -.35], [X(x), 0, 1.1]]) }); }, canh, NGUOI);
  const n = ghi(ten, r.anh); tong += n; diem = r.diem; console.log(ten, Math.round(n / 1024) + ' KB');
}
if (!loc || loc === 'em') for (const toc of ['dinh', 'ngan', 're', 'xoan', 'bob', 'bim', 'duoi', 'dai']) for (const da of 'abc') for (const mat of ['khong', 'kinh']) {
  const a = await p.evaluate((l) => window.EduSan3D.chanDung(window.EduArenaBanCore.norm(l)), { toc, da, mat, ao: ['bob', 'bim', 'duoi', 'dai'].includes(toc) ? 'vay' : 'dongphuc' });
  tong += ghi(`em-${toc}-${da}-${mat}`, a);
}
console.log('tổng', Math.round(tong / 1024), 'KB');
if (diem) console.log('cửa phòng lop, tin, tv, tt, bt (biển, chân; phần của ảnh 2:1):', JSON.stringify(diem.map((d) => d.map((v) => +v.toFixed(4)))));
await b.close(); server.close();
