// Giai đoạn 0 (KE-HOACH.md): xuất sân trường 3D (dựng bằng code trong js/arena/san3d) ra tệp .glb để mở trong Blender.
// Chạy:  cd scripts/blender && npm install   (một lần, cài three 0.187 có GLTFExporter, cùng bản với js/vendor/three-san.min.js)
//        node scripts/blender/xuat-san.mjs [--anh]
//   --anh  giữ cả tranh dán (biển phòng, gạch...), ghi ra san-anh.glb, cong-anh.glb (giai đoạn 5 chụp ảnh tham quan từ đây);
//          mặc định bỏ tranh, chỉ giữ màu đỉnh, tệp nhỏ và mở nhanh.
// Ra (chỉ dùng lúc làm, không đưa lên web, đã bỏ qua trong .gitignore):
//   scripts/blender/ra/san.glb, cong.glb   hai khu của sân: sân trong và cổng ra phố
//   scripts/blender/ra/may-mau.json         góc máy mẫu (vị trí, điểm nhìn, góc nhìn) để so cảnh web với cảnh Blender
//   scripts/blender/ra/web-mau.webp         ảnh cảnh web chụp từ góc máy mẫu
// Sau đó: blender -b -P scripts/blender/nhap-san.py
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
const DAY = path.dirname(fileURLToPath(import.meta.url)), GOC = path.resolve(DAY, '..', '..') + path.sep, RA = path.join(DAY, 'ra');
const coAnh = process.argv.includes('--anh');
const tepXuat = path.join(DAY, 'node_modules/three/examples/jsm/exporters/GLTFExporter.js');
if (!fs.existsSync(tepXuat)) { console.error('Thiếu three: chạy "npm install" trong scripts/blender trước.'); process.exit(1); }
const puppeteer = (await import(pathToFileURL(createRequire(path.join(GOC, 'tests/e2e/package.json')).resolve('puppeteer-core')))).default;
const { startServer } = await import(pathToFileURL(path.join(GOC, 'tests/e2e/server.mjs')));
const { server, base } = await startServer(GOC);
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.error('lỗi trang:', e.message));
  p.on('console', (m) => { if (/^lớp thiếu|^THREE.GLTFExporter/.test(m.text())) console.log(m.text().slice(0, 200)); });
  await p.goto(base + 'robots.txt');
  await p.setContent('<body></body>');
  for (const f of ['js/vendor/three-san.min.js', 'js/arena/arena-ban-core.js', ...['nen', 'dau', 'nguoi', 'cay', 'canh', 'anh'].map((x) => `js/arena/san3d/s3-${x}.js`)]) await p.addScriptTag({ url: base + f });
  // GLTFExporter là mô-đun ES nhập từ 'three': trỏ 'three' sang bản đã nạp (window.THREE) để cùng một bộ lớp.
  await p.evaluate(async (ma) => {
    /* three-san.min.js là bản rút gọn, thiếu vài lớp exporter có nhập (CompressedTexture...): tên thiếu thành lớp rỗng, sân không dùng tới */
    const SO = { NearestFilter: 1003, NearestMipmapNearestFilter: 1004, NearestMipmapLinearFilter: 1005, LinearMipmapNearestFilter: 1007, MirroredRepeatWrapping: 1002, InterpolateDiscrete: 2300, InterpolateLinear: 2301 }; /* hằng số của three 0.187 */
    const can = (ma.match(/import\s*\{([^}]*)\}\s*from\s*'three'/) || [, ''])[1].split(',').map((s) => s.trim()).filter(Boolean);
    const ten = [...new Set([...Object.keys(window.THREE), ...can])].filter((k) => /^[A-Za-z_$][\w$]*$/.test(k));
    const vo = URL.createObjectURL(new Blob([`const T = window.THREE;\n${ten.map((k) => `export const ${k} = T.${k} !== undefined ? T.${k} : ${k in SO ? SO[k] : `class ${k} {}`};`).join('\n')}`], { type: 'text/javascript' }));
    console.log('lớp thiếu trong three-san:', can.filter((k) => window.THREE[k] === undefined).join(', '));
    const m = URL.createObjectURL(new Blob([ma.replace(/from\s+'three'/g, `from '${vo}'`)], { type: 'text/javascript' }));
    window.GLTFExporter = (await import(m)).GLTFExporter;
  }, fs.readFileSync(tepXuat, 'utf8'));

  fs.mkdirSync(RA, { recursive: true });
  const CANH = { mua: 'he', buoi: 'sang', troi: 'nang', dip: '' };
  const MAY = { mat: [0, 3.5, 25.5], nhin: [0, 3.5, 0], goc: 35, w: 1040, h: 520 }; // cùng góc với ảnh sân trang chủ (scripts/chup-tranh-san.mjs)
  // chụp cảnh web trước khi xuất
  const anh = await p.evaluate((canh, may) => window.EduSan3D.anhSan(canh, may), CANH, MAY);
  fs.writeFileSync(path.join(RA, 'web-mau.webp'), Buffer.from(anh.anh.split(',')[1], 'base64'));
  for (const khu of ['san', 'cong']) {
    const kq = await p.evaluate(async (khu, canh, may, coAnh) => {
      const S3 = window.EduSan3D, T = window.THREE, L = S3.sang(canh);
      const D = (khu === 'san' ? S3.canhSan : S3.canhCong)({ canh, mo: { lop: 1, tin: 1, tv: 1, tt: 1, bt: 1 }, xay: [], L });
      await Promise.all(S3.cho || []);
      const sc = new T.Scene(); D.nhom.name = khu === 'san' ? 'SanTrong' : 'CongTruong'; sc.add(D.nhom);
      const dem = { luoi: 0, nhom: 0, dinh: 0 };
      sc.traverse((o) => {
        if (o.isMesh) { dem.luoi++; dem.dinh += o.geometry.attributes.position.count * (o.isInstancedMesh ? o.count : 1); if (o.isInstancedMesh) dem.nhom++; }
        /* vật liệu dùng chung với cảnh web (S3 nhớ sẵn): bỏ tranh trên BẢN SAO, không đụng bản gốc */
        /* --anh: vẫn bỏ tranh chưa có ảnh và bản đồ pháp tuyến (exporter lật nó bằng lớp mà three-san không có; Blender không cần) */
        if (o.material) { const bo = (m) => { const c = m.clone(); Object.keys(c).filter((k) => k === 'map' || /Map$/.test(k)).forEach((k) => { const t = c[k]; if (t && (!coAnh || k === 'normalMap' || !t.image || !t.image.width)) c[k] = null; }); return c; }; o.material = Array.isArray(o.material) ? o.material.map(bo) : bo(o.material); }
      });
      if (khu === 'san') { const cam = new T.PerspectiveCamera(may.goc, may.w / may.h, .2, 420); cam.name = 'MayMau'; cam.position.set(...may.mat); cam.lookAt(...may.nhin); sc.add(cam); }
      sc.updateMatrixWorld(true);
      const buf = await new window.GLTFExporter().parseAsync(sc, { binary: true, onlyVisible: true, maxTextureSize: 1024 });
      const u8 = new Uint8Array(buf); let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
      return { glb: btoa(s), dem };
    }, khu, CANH, MAY, coAnh);
    const d = Buffer.from(kq.glb, 'base64'); fs.writeFileSync(path.join(RA, khu + (coAnh ? '-anh' : '') + '.glb'), d);
    console.log(`${khu}.glb  ${Math.round(d.length / 1024)} KB  ·  ${kq.dem.luoi} lưới (${kq.dem.nhom} lưới nhân bản), ${kq.dem.dinh} đỉnh`);
  }
  // mốc cửa phòng (chân cửa, toạ độ web, Y lên) cho các chặng tham quan ở giai đoạn 1; cùng số với scripts/chup-tranh-san.mjs
  const moc = await p.evaluate(() => { const X = window.EduSan3D.X; return Object.fromEntries(Object.entries({ lop: 145, tin: 375, tv: 905, tt: 1135, bt: 548 }).map(([k, x]) => [k, [+X(x).toFixed(3), 0, 1.1]])); });
  fs.writeFileSync(path.join(RA, 'may-mau.json'), JSON.stringify({ canh: CANH, ...MAY, moc }, null, 1));
  console.log(`Xong: scripts/blender/ra/  (${coAnh ? 'san-anh.glb, cong-anh.glb' : 'san.glb, cong.glb'}, web-mau.webp, may-mau.json)`);
} finally { await b.close(); server.close(); }
