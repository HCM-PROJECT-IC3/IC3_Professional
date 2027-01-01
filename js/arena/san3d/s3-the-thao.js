/* ============================================================
   js/arena/san3d/s3-the-thao.js — hình 3D của 4 môn: bóng rổ, nhảy dây (sân trường), sút phạt đền, chạy vượt rào (sân trường; sân bóng mini và đường chạy chuyển vào trong sân 12/2026).
   Nạp SAU s3-nguoi.js, s3-cay.js, s3-canh.js. Luật ở js/arena/arena-tt-core.js, file này chỉ đọc trạng thái P mà vẽ. 0 mạng, 0 Firebase.
     EduSan3D.theThao(o) → Promise<V>   o: { khung, mon, canh, em, ban, yen, cham(ly) }; V cùng cách gọi với EduSan3D.cau3: khung(dt, P), goc, chieu, dien, no, rung, co, bo
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D, K = global.EduArenaTTCore, BC = global.EduArenaBanCore;
  if (!T || !S3 || !K) return;
  const PI = Math.PI, kep = (v, a, b) => Math.max(a, Math.min(b, v)), RO = K.RO, SUT = K.SUT, CHAY = K.CHAY, V3 = (x, y, z) => new T.Vector3(x, y, z);

  // ── Dáng của từng môn: khớp → góc (rad) ──
  const DANG = {
    omBong: { y: -.05, hong: [.10, 0, 0], nguc: [.06, 0, 0], dau: [-.16, 0, 0], dui1: [-.38, 0, .06], dui2: [-.38, 0, -.06], goi1: [.60, 0, 0], goi2: [.60, 0, 0], ban1: [-.26, 0, 0], ban2: [-.26, 0, 0], vaiT: [-.62, 0, -.16], vaiP: [-.62, 0, .16], khuyuT: [-1.25, 0, -.16], khuyuP: [-1.25, 0, .16] },
    layDa: { y: -.11, hong: [.06, 0, 0], nguc: [-.04, 0, 0], dau: [-.24, 0, 0], dui1: [-.62, 0, .06], dui2: [-.62, 0, -.06], goi1: [1.02, 0, 0], goi2: [1.02, 0, 0], ban1: [-.42, 0, 0], ban2: [-.42, 0, 0], vaiT: [-1.75, 0, -.10], vaiP: [-1.75, 0, .10], khuyuT: [-1.35, 0, -.16], khuyuP: [-1.35, 0, .16] },
    nem: { y: 0, hong: [-.06, 0, 0], nguc: [-.06, 0, 0], dau: [-.30, 0, 0], dui1: [.06, 0, .03], dui2: [.10, 0, -.03], goi1: [.10, 0, 0], goi2: [.16, 0, 0], ban1: [.40, 0, 0], ban2: [.40, 0, 0], vaiT: [-2.45, 0, .06], vaiP: [-2.72, 0, 0], khuyuT: [-.42, 0, 0], khuyuP: [-.12, 0, 0] },
    choNhay: { y: -.03, hong: [.05, 0, 0], dau: [-.05, 0, 0], dui1: [-.24, 0, .03], dui2: [-.24, 0, -.03], goi1: [.38, 0, 0], goi2: [.38, 0, 0], ban1: [-.16, 0, 0], ban2: [-.16, 0, 0], vaiT: [-.25, 0, .22], vaiP: [-.25, 0, -.22], khuyuT: [-1.15, 0, 0], khuyuP: [-1.15, 0, 0] },
    nhay: { y: 0, hong: [.06, 0, 0], dau: [-.10, 0, 0], dui1: [-.62, 0, .04], dui2: [-.62, 0, -.04], goi1: [1.12, 0, 0], goi2: [1.12, 0, 0], ban1: [.30, 0, 0], ban2: [.30, 0, 0], vaiT: [-.45, 0, .62], vaiP: [-.45, 0, -.62], khuyuT: [-.95, 0, 0], khuyuP: [-.95, 0, 0] },
    thuMon: { y: -.10, hong: [.26, 0, 0], nguc: [.10, 0, 0], dau: [-.34, 0, 0], dui1: [-.66, 0, .24], dui2: [-.66, 0, -.24], goi1: [.92, 0, 0], goi2: [.92, 0, 0], ban1: [-.30, 0, 0], ban2: [-.30, 0, 0], vaiT: [-.70, 0, .66], vaiP: [-.70, 0, -.66], khuyuT: [-.75, 0, 0], khuyuP: [-.75, 0, 0] },
    bayNguoi: { y: 0, dau: [-.10, 0, 0], dui1: [-.18, 0, .10], dui2: [.10, 0, -.14], goi1: [.36, 0, 0], goi2: [.62, 0, 0], ban1: [.35, 0, 0], ban2: [.35, 0, 0], vaiT: [-2.86, 0, -.06], vaiP: [-2.86, 0, .06], khuyuT: [-.12, 0, 0], khuyuP: [-.12, 0, 0] },
    vuotRao: { y: 0, hong: [.22, 0, 0], nguc: [.16, 0, 0], dau: [-.26, 0, 0], dui1: [-1.42, 0, .04], goi1: [.52, 0, 0], ban1: [-.10, 0, 0], dui2: [.42, 0, -.22], goi2: [1.45, 0, 0], ban2: [.35, 0, 0], vaiT: [.55, 0, .22], khuyuT: [-1.10, 0, 0], vaiP: [-1.35, 0, -.10], khuyuP: [-.80, 0, 0] },
    xuatPhat: { y: -.09, hong: [.42, 0, 0], nguc: [.14, 0, 0], dau: [-.42, 0, 0], dui1: [-.95, 0, 0], goi1: [1.05, 0, 0], ban1: [-.40, 0, 0], dui2: [.05, 0, 0], goi2: [.72, 0, 0], ban2: [.12, 0, 0], vaiT: [.62, 0, .12], khuyuT: [-1.25, 0, 0], vaiP: [-.95, 0, -.08], khuyuP: [-1.20, 0, 0] },
  };
  const taoDang = (n, ten, nhanh) => { n.tu = 'rieng'; n.dangR = DANG[ten] || ten; n.nhanh = nhanh || 14; };

  // ── Bóng ──
  function matBong(ve) { const w = 512, h = 256, c = S3.khungVe(w, h), g = c.getContext('2d'), im = g.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = i / w * PI * 2, b = (j + .5) / h * PI, m = ve(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)), k = (j * w + i) * 4; im.data[k] = m[0]; im.data[k + 1] = m[1]; im.data[k + 2] = m[2]; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  function quaBong(r, ro) {
    const P5 = (1 + Math.sqrt(5)) / 2, d = Math.hypot(1, P5), dinh = []; [-1, 1].forEach((a) => [-1, 1].forEach((b) => dinh.push([0, a / d, b * P5 / d], [a / d, b * P5 / d, 0], [b * P5 / d, 0, a / d])));
    const t = ro ? matBong((x, y, z) => (Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.hypot(z, y * .55) - .74)) < .022 ? [44, 32, 28] : [214, 110, 44])) : matBong((x, y, z) => { const s = dinh.map((q) => q[0] * x + q[1] * y + q[2] * z).sort((a, b) => b - a); return s[0] > .935 ? [38, 42, 48] : s[0] - s[1] < .022 ? [150, 156, 160] : [242, 242, 236]; });
    const m = new T.Mesh(new T.SphereGeometry(r, 28, 20), new T.MeshStandardMaterial({ map: t, roughness: ro ? .72 : .45 })); m.castShadow = true; return m;
  }
  /** Lưới sợi: ô thoi hoặc ô vuông trên nền trong suốt. */
  function anhLuoi(nx, ny, cheo, m) { const w = 512, h = Math.round(512 * ny / nx), c = S3.khungVe(w, h), g = c.getContext('2d'); g.strokeStyle = m || 'rgba(246,246,240,.95)'; g.lineWidth = cheo ? 7 : 3; for (let i = -ny; i <= nx + ny; i++) { const x = i * w / nx; g.beginPath(); if (cheo) { g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x, 0); g.lineTo(x - h, h); } else { g.moveTo(x, 0); g.lineTo(x, h); } g.stroke(); } if (!cheo) for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(0, j * h / ny); g.lineTo(w, j * h / ny); g.stroke(); } const t = new T.CanvasTexture(c); t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return t; }
  const vlLuoi = (t) => new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false });

  // ── Cột bóng rổ. Gốc: chân cột ở (0, 0, 0), mặt bảng quay về +z ──
  function cotRo(nhom, lo, z, gon) {
    lo.hop('son', 0, 0, z - 1.35, 1.0, .20, 1.1, '#3a5a70'); lo.tru('son', 0, .2, z - 1.25, .075, .065, 2.35, '#2d6478', 14); lo.thanh('son', [0, 2.5, z - 1.25], [0, 2.9, z - .10], .055, '#2d6478', 10); lo.thanh('son', [0, 1.9, z - 1.25], [0, 2.7, z - .30], .035, '#2d6478', 8); lo.hop('vai', 0, .3, z - 1.25, .24, 1.35, .24, '#c9792e');
    const y1 = RO.bangY[0], h = RO.bangY[1] - y1, w = RO.bangW * 2; lo.bo('son', 0, y1, z - .045, w, h, .05, '#f5f3ec', .02); const vien = (x, y, a, b, m) => lo.hop('son', x, y, z - .012, a, b, .012, m);
    [[0, y1, w, .05], [0, y1 + h - .05, w, .05]].forEach((q) => vien(...q, '#2b5d8a')); [-1, 1].forEach((s) => vien(s * (w / 2 - .025), y1, .05, h, '#2b5d8a')); [[0, 2.66, .46, .03], [0, 2.98, .46, .03]].forEach((q) => vien(...q, '#d2692c')); [-1, 1].forEach((s) => vien(s * .215, 2.66, .03, .35, '#d2692c'));
    lo.hop('son', 0, RO.rim[1] - .05, z + .06, .16, .06, .16, '#d2562c'); lo.hinh('son', new T.TorusGeometry(RO.r + .012, .013, 8, 36), S3.mt(0, RO.rim[1], z + .40, PI / 2), '#e0602a');
    const m = new T.Mesh(new T.CylinderGeometry(RO.r + .005, RO.r * .66, .40, 24, 4, true), vlLuoi(anhLuoi(12, 4, true))); m.geometry.translate(0, -.20, 0); m.position.set(0, RO.rim[1], z + .40); if (!gon) m.renderOrder = 1; nhom.add(m); return m;
  }
  S3.cotRo = cotRo;
  /** Khung thành: hai cột, xà, lưới. Mặt trước ở z, lưới lùi về -z. */
  function khungThanh(nhom, lo, z, w, h, sau) {
    const r = .045, d = sau || .95; [-1, 1].forEach((s) => { lo.tru('son', s * w, 0, z, r, r, h, '#f7f6f0', 14); lo.thanh('sat', [s * w, .03, z], [s * w, .03, z - d], .02, '#dfe3e4', 8); lo.thanh('sat', [s * w, h, z], [s * w, h - .06, z - d * .42], .02, '#dfe3e4', 8); lo.thanh('sat', [s * w, h - .06, z - d * .42], [s * w, .03, z - d], .02, '#dfe3e4', 8); });
    lo.thanh('son', [-w - r, h, z], [w + r, h, z], r, '#f7f6f0', 14); lo.thanh('sat', [-w, .03, z - d], [w, .03, z - d], .02, '#dfe3e4', 8);
    const tam = (p, nx, ny) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new T.Mesh(g, vlLuoi(anhLuoi(nx, ny, false, 'rgba(250,250,246,.75)'))); nhom.add(m); return m; };
    const s = d * .42, y2 = h - .06, sau2 = tam([[-w, 0, z - d], [w, 0, z - d], [w, y2, z - s], [-w, y2, z - s]], 34, 16); tam([[-w, y2, z - s], [w, y2, z - s], [w, h, z], [-w, h, z]], 34, 4); [-1, 1].forEach((k) => tam([[k * w, 0, z], [k * w, 0, z - d], [k * w, y2, z - s], [k * w, h, z]], 8, 16)); return sau2;
  }
  S3.khungThanh = khungThanh;
  /** Rào thấp để nhảy qua, gốc giữa chân rào. */
  function raoThap(lo, x, z, w) { const b = w || .98; [-1, 1].forEach((s) => { lo.hop('son', x + s * (b / 2 - .03), 0, z, .05, .44, .05, '#e9e6da'); lo.hop('son', x + s * (b / 2 - .03), 0, z + .12, .06, .04, .36, '#e9e6da'); }); for (let i = 0; i < 6; i++) lo.hop('son', x - b / 2 + (i + .5) * b / 6, .33, z, b / 6, .13, .035, i % 2 ? '#f6f4ea' : '#2f6f9e'); }
  S3.raoThap = raoThap;

  /** Dải đồi, xóm cây xa mờ trong sương, che đường chân trời phẳng. */
  function dai(nhom, L, z, cao, m, ro, pa) { const W = -z * 1.5, N = 120, p = [], c = [], ix = [], a = new T.Color(m).lerp(new T.Color(L.suong), 1 - ro); for (let i = 0; i <= N; i++) { const x = -W + i * 2 * W / N, h = cao * (.55 + .26 * Math.sin(x / cao * .5 + pa) + .14 * Math.sin(x / cao * 1.7 + pa * 2) + .06 * Math.sin(x / cao * 5.3)); p.push(x, -1, z, x, h, z); c.push(a.r, a.g, a.b, a.r * .9, a.g * .9, a.b * .9); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); const x = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide })); nhom.add(x); return x; }

  // ── Tường trường (12/2026 kiểu hiện đại, như s3-canh.js): tường trắng chân xám, có thể có cổng (cổng = 0 thì liền một dải), mái phẳng. Quay mặt về +z, gốc ở mép tường ──
  function tuongTruong(nhom, lo, x0, x1, cong, cayHat, mua) {
    const V = '#f5f3ee', doan = (a, b) => { if (b - a < .3) return; lo.hop('tuong', (a + b) / 2, 0, 0, b - a, 1.75, .22, V); lo.hop('sat', (a + b) / 2, 1.75, 0, b - a + .06, .06, .30, '#3d4247'); lo.hop('tuong', (a + b) / 2, 0, .06, b - a, .42, .22, '#4b5056'); const n = Math.max(1, Math.round((b - a) / 3.4)); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; lo.hop('tuong', x, 0, .02, .32, 1.85, .34, '#e0dcd3'); } };
    if (!cong) doan(x0, x1); else {
      doan(x0, cong - 2.2); doan(cong + 2.2, x1); [-1, 1].forEach((s) => { lo.hop('tuong', cong + s * 2.05, 0, 0, .62, 3.0, .62, '#f5f3ee'); lo.hop('tuong', cong + s * 2.05, 0, 0, .66, .42, .66, '#4b5056'); lo.hop('go', cong + s * 2.05, .7, .315, .3, 1.9, .02, '#b98552'); lo.g = lo.g0.clone().multiply(S3.mt(cong + s * 1.72, 0, -.05, 0, s * .9 + (s > 0 ? PI : 0), 0)); for (let i = 0; i < 9; i++) lo.hop('sat', .08 + i * .17, .08, 0, .026, 1.75, .026, '#3d4247'); [.12, 1.0, 1.72].forEach((y) => lo.hop('sat', .78, y, 0, 1.5, .05, .04, '#3d4247')); lo.g = lo.g0.clone(); });
      lo.hop('tuong', cong, 3.0, 0, 4.9, .62, .30, '#f5f3ee'); lo.hop('sat', cong, 3.62, 0, 5.8, .1, 1.5, '#3d4247'); lo.hop('son', cong, 3.615, 0, 5.6, .01, 1.3, '#b98552');
    }
    // dãy lớp phía trong, mái phẳng
    const g = lo.g0; lo.g = g.clone().multiply(S3.mt(0, 0, -9)); dayLop(lo, x0, x1); lo.g = g.clone();
    void cayHat; void mua; void nhom;
  }
  /** Dãy lớp một tầng kiểu hiện đại chạy dọc trục x của lo.g: tường trắng, cửa kính lớn khung nhôm, lam gỗ, mái phẳng; mặt quay về +z (mép trước ở z = -0.2). */
  function dayLop(lo, a, b) {
    const cx = (a + b) / 2, w = b - a; lo.hop('tuong', cx, 0, -2, w, 3.3, 3.6, '#f5f3ee'); lo.hop('tuong', cx, 0, -.19, w, .4, .04, '#4b5056');
    for (let i = 0; i < w / 3 - .5; i++) { const x = a + 1.8 + i * 3; lo.hop('son', x, .5, -.18, 1.9, 2.4, .05, '#2f3b44'); lo.hop('sat', x, .5, -.16, 1.98, .05, .06, '#3d4247'); lo.hop('sat', x, 2.88, -.16, 1.98, .05, .06, '#3d4247'); [-.97, 0, .97].forEach((d) => lo.hop('sat', x + d, .5, -.16, .04, 2.4, .06, '#3d4247')); for (let k = 0; k < 5; k++) lo.hop('go', x + 1.2 + k * .15, .42, -.16, .06, 2.8, .06, '#b98552'); }
    lo.hop('maiT', cx, 3.3, -1.8, w + .8, .26, 4.2, '#f5f3ee'); lo.hop('maiN', cx, 3.3, .3, w + .8, .3, .08, '#3d4247'); lo.hop('maiS', cx, 3.29, -.1, w + .7, .01, .6, '#b98552');
  }

  const CANH = {
    // Bóng rổ, nhảy dây: ngay trong sân trường, sau lưng là dãy lớp
    truong(F, mon) {
      const { lo, nhom, L, c, co } = F, d = S3.canhSan({ canh: c, mo: { lop: 1, tin: 1, tv: 1, tt: 1, bt: 1 }, xay: [], L, khongLuoi: 1 }); d.nhom.position.z = -13.4; L.vang = d.vang; L.vang.x -= 13.4; nhom.add(d.nhom); d.co.forEach((x) => { S3.layCo(x, 1.2, 1); co.push(x); }); S3.boLa();
      const vach = (x, z, w, dd, m) => lo.hop('son', x, .012, z, w, .010, dd, m || '#f4f4ee');
      if (mon === 'ro') {
        lo.hop('son', 0, -.012, -1.0, 9.4, .016, 8.6, '#3b6f8c'); lo.hop('son', 0, .002, -2.7, 2.9, .012, 4.2, '#b8683a'); [-1, 1].forEach((s) => { vach(s * 1.45, -2.7, .06, 4.2); vach(s * 4.6, -1.0, .06, 8.2); }); vach(0, -.6, 2.96, .06); vach(0, -5.1, 9.26, .06); vach(0, 3.1, 9.26, .06);
        const q = (cx, cz, r, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + .5) / n, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (Math.abs(x) < 4.6) lo.hop('son', x, .012, z, .06, .010, Math.abs(a1 - a0) * r / n + .03, '#f4f4ee', [0, -a, 0]); } }; q(0, RO.rim[2], RO.vong3, .02, PI - .02, 60); q(0, -.6, 1.2, 0, PI, 26);
        F.luoiRo = cotRo(nhom, lo, RO.bang); S3.chauCay && [-1, 1].forEach((s) => S3.chauCay(lo, s * 4.9, 0, -5.3, 7 + s, 'cau', nhom));
      } else {
        lo.hop('son', 0, -.012, 0, 6.2, .016, 3.4, '#4a7f6c'); [-1, 1].forEach((s) => { vach(0, s * 1.6, 6.0, .05); vach(s * 3.0, 0, .05, 3.2); lo.hinh('son', new T.CylinderGeometry(.42, .42, .01, 30), S3.mt(s * 1.95, .004, 0), '#d9a441'); }); lo.hinh('son', new T.CylinderGeometry(.46, .46, .01, 32), S3.mt(0, .004, 0), '#e9e3cf');
        lo.hop('go', 3.9, .36, -2.4, 2.4, .05, .36, '#c49a6a'); [-1, 1].forEach((s) => lo.hop('son', 3.9 + s, 0, -2.4, .06, .36, .3, '#5b6268')); for (let i = 0; i < 3; i++) lo.bo('vai', 3.2 + i * .6, .41, -2.4, .34, .40, .22, ['#2f6f9e', '#b5452f', '#3d7a52'][i], .06);
      }
    },
    // Sút phạt đền: sân bóng mini trải cỏ nhân tạo ngay trong sân trường, sau khung thành là dãy lớp (12/2026, trước ở ngoài cổng)
    bai({ lo, nhom, L, c, F }) {
      const d = S3.canhSan({ canh: c, mo: { lop: 1, tin: 1, tv: 1, tt: 1, bt: 1 }, xay: [], L, khongLuoi: 1 }); d.nhom.position.z = -13.4; L.vang = d.vang; L.vang.x -= 13.4; nhom.add(d.nhom); d.co.forEach((x) => { S3.layCo(x, 1.2, 1); F.co.push(x); }); S3.boLa();
      lo.hop('son', 0, -.012, -2.4, 11.2, .016, 11.6, '#4f8a5a'); lo.hinh('dat', new T.CylinderGeometry(1.0, 1.0, .01, 34), S3.mt(0, .006, .25), '#c39a66'); { const m = S3.mt(0, .005, SUT.z + .2); m.scale(V3(1, 1, .42)); lo.hinh('dat', new T.CylinderGeometry(2.3, 2.3, .01, 40), m, '#c39a66'); }
      const v = (x, z, w, d) => lo.hop('son', x, .006, z, w, .008, d, '#f1f1e8'); v(0, SUT.z, 10.4, .09); v(0, 2.6, 9.6, .09); [-1, 1].forEach((s) => { v(s * 4.8, (SUT.z + 2.6) / 2, .09, 2.6 - SUT.z); v(s * 3.2, SUT.z + 1.0, .09, 2.0); }); v(0, SUT.z + 2.0, 6.5, .09); lo.hinh('son', new T.CylinderGeometry(.11, .11, .012, 20), S3.mt(0, .008, 0), '#ffffff');
      F.luoiGon = khungThanh(nhom, lo, SUT.z, SUT.w, SUT.h); S3.boLa();
      // sau lưng người sút: tường rào trường (không có cổng), cây phượng, cây bàng
      lo.g0 = S3.mt(0, 0, 15, 0, PI, 0); lo.g = lo.g0.clone(); tuongTruong(nhom, lo, -24, 24, 0); lo.g0 = new T.Matrix4(); lo.g = new T.Matrix4();
      S3.cayTo(nhom, lo, -9, 12.4, { kieu: 'phuong', mua: c.mua, cao: 7.4, rong: 3.8, hat: 12, than: .26 }); S3.cayTo(nhom, lo, 10.5, 12.6, { kieu: 'bang', mua: c.mua, cao: 7.2, rong: 3.4, hat: 4, than: .26 });
      // bảng tỉ số, cờ góc, hàng ghế cổ động
      const t = S3.bien(3.0, .6, 'SÂN BÓNG LỚP EM', '#2b5d43', '#f6efd2'); t.position.set(-6.6, 1.55, -10.4); nhom.add(t); [-1, 1].forEach((s) => lo.tru('go', -6.6 + s * 1.3, 0, -10.45, .05, .05, 1.9, '#8a6a4a', 8)); [-1, 1].forEach((s) => { lo.tru('son', s * 7.4, 0, SUT.z, .018, .018, 1.3, '#e9b23a', 8); lo.tam('vai', [s * 7.4, .98, SUT.z], [.34, 0, 0], [0, .28, 0], '#d2692c', 1, 1); });
      [-1, 1].forEach((s) => { lo.hop('go', s * 6.1, .36, -3, .34, .05, 3.2, '#c49a6a'); [-1.3, 1.3].forEach((z) => lo.hop('son', s * 6.1, 0, -3 + z, .3, .36, .06, '#5b6268')); });
      if (L.dem) [[-5.6, -5], [5.6, -5], [-5.6, 3], [5.6, 3]].forEach(([x, z]) => { lo.tru('son', x, 0, z, .06, .045, 4.8, '#6b7378', 10); lo.hop('sang', x - Math.sign(x) * .2, 4.75, z, .5, .05, .6, '#fff2cf'); const d = new T.PointLight('#ffe9c4', 60, 18, 1.6); d.position.set(x * .9, 4.6, z); nhom.add(d); });
    },
    // Chạy vượt rào: đường chạy trong sân trường, giữa tường rào và dãy lớp (12/2026, trước là đường ngoài cổng); một khúc dài 60 m dựng một lần rồi lặp lại
    duong({ lo, nhom, L, c, F }) {
      const kh = new T.Group(), D = CHAY.dai, W = CHAY.lan * 1.5; S3.boLa();
      lo.tam('san', [-5.2, 0, 0], [10.4, 0, 0], [0, 0, -D], '#ffffff', 4, 24); lo.hop('son', 0, .002, -D / 2, W * 2 + .1, .008, D, '#b4603c'); [-1, 1].forEach((s) => { lo.hop('via', s * 5.3, 0, -D / 2, .26, .16, D, '#ffffff'); [-1.5, -.5].forEach((k) => lo.hop('son', s * k * CHAY.lan, .010, -D / 2, .06, .006, D, '#f4f2e8')); });
      for (let i = 0; i < 6; i++) lo.hop('son', 0, .010, -i * 10 - 10, W * 2, .006, .05, '#e8cdb8'); lo.hop('son', 0, .011, -.25, W * 2 + .1, .008, .16, '#ffffff'); [-1, 1].forEach((s) => lo.hop('son', s * 2.95, .006, -D / 2, .05, .006, D, '#d9d5c8'));
      // trái: lối lát gạch, tường rào trường, cây phượng cây bàng; phải: sân lát gạch, cây bàng, dãy lớp quay mặt ra đường chạy
      lo.tam('san', [-9.2, .13, 0], [3.8, 0, 0], [0, 0, -D], '#ffffff', 2, 20); lo.g0 = S3.mt(-9.2, 0, -D / 2, 0, PI / 2, 0); lo.g = lo.g0.clone(); tuongTruong(kh, lo, -D / 2, D / 2, 0); lo.g0 = new T.Matrix4(); lo.g = new T.Matrix4();
      [[-6.6, -9, 'phuong', 12], [-6.7, -25, 'bang', 4], [-6.6, -44, 'phuong', 14]].forEach(([x, z, k, h]) => { lo.hop('tuong', x, .1, z, 1.3, .22, 1.3, '#c9c6bf'); S3.cayTo(kh, lo, x, z, { kieu: k, mua: c.mua, cao: 6.4, rong: 2.9, hat: h, than: .2 }); });
      lo.tam('san', [5.4, .02, 0], [4.4, 0, 0], [0, 0, -D], '#ffffff', 3, 24); lo.g = S3.mt(9.4, 0, 0, 0, -PI / 2, 0); dayLop(lo, -D, 0); lo.g = new T.Matrix4();
      [[7.6, -12, 'bang', 5], [7.6, -36, 'phuong', 13], [7.6, -54, 'bang', 6]].forEach(([x, z, k, h]) => { lo.hop('tuong', x, .02, z, 1.3, .22, 1.3, '#c9c6bf'); S3.cayTo(kh, lo, x, z, { kieu: k, mua: c.mua, cao: 6.0, rong: 2.6, hat: h, than: .2 }); });
      [-13, -38].forEach((z) => { lo.tru('son', 5.75, 0, z, .055, .045, 4.4, '#5d7480', 10); lo.thanh('son', [5.75, 4.35, z], [4.7, 4.6, z], .035, '#5d7480', 8); lo.hop(L.dem ? 'sang' : 'son', 4.6, 4.54, z, .5, .07, .2, L.dem ? '#fff0c8' : '#e9e6da'); });
      lo.xong(kh); S3.xongLa(kh, c.mua); F.khuc = [1, 0, -1, -2].map((i) => { const g = i === 1 ? kh : kh.clone(true); g.position.z = i * D; nhom.add(g); return g; });
      F.xa = [dai(nhom, L, -240, 24, '#5d7f7a', .34, 1), dai(nhom, L, -150, 8, '#4f7746', .42, 4)];
      // cổng vạch cuối chặng: băng-rôn vải căng giữa hai cột tre
      const vach = (chu, m) => { const g = new T.Group(), l2 = new S3.Lo(); [-1, 1].forEach((s) => l2.tru('go', s * 4.1, 0, 0, .07, .055, 3.5, '#b99a58', 10)); l2.hop('son', 0, .014, 0, 8, .008, .34, '#ffffff'); for (let i = 0; i < 16; i++) l2.hop('son', -3.75 + i * .5, .018, i % 2 ? .085 : -.085, .25, .008, .17, '#26282c'); l2.xong(g); const bb = S3.bien(8.0, .74, chu, m, '#fff4d6', { hai: true, bong: true }); bb.position.y = 3.0; g.add(bb); g.position.z = -D; nhom.add(g); return g; };
      F.vach = [vach('HẾT CHẶNG', '#2b5d8a'), vach('VỀ ĐÍCH', '#a8341f')];
      if (L.dem) { const d = new T.PointLight('#ffe3b4', 40, 22, 1.4); nhom.add(d); F.denTheo = d; }
    },
  };
  const NEN = { ro: 'truong', day: 'truong', sut: 'bai', chay: 'duong' };
  /* Học sinh đứng cổ động / cầm dây (12/2026): lấy từ bộ 10 dáng khác tóc, màu da, quần áo; đổi theo ngày và môn,
     không trùng kiểu tóc với bạn đấu → không còn hai bạn giống hệt nhau */
  const DA_DANG = ['xoan.c.hoodie', 're.a.khoac', 'bob.d.vay', 'dinh.b.daban', 'dai.b.truot', 'ngan.c.codo', 'kim.a.congnghe', 'bim.d.thamhiem', 're.d.theduc', 'bob.b.hoodie', 'kiem.b.theduc', 'tien.a.khoac'];
  const chonBan = (mon, tocTranh) => { const d = new Date(), h = (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) * 7 + mon.length * 13 + mon.charCodeAt(0); const ds = DA_DANG.filter((l) => l.split('.')[0] !== tocTranh); return (i) => ds[(h + i * 3) % ds.length]; };
  const XEM = { ro: [['bim.a.vay', -5.6, -2.6, 1.2], ['dinh.b.dongphuc', 5.7, -2.4, -1.2]], day: [['xoan.b.theduc', 3.5, -2.36, 0, 1], ['tien.a.vay', 4.1, -2.36, 0, 1]], sut: [['bim.a.vay', -6.0, -4, PI / 2, 1], ['dinh.b.dongphuc', -6.0, -2.4, PI / 2, 1], ['duoi.c.theduc', 6.0, -3.4, -PI / 2, 1]], chay: [['bim.a.vay', -4.5, -CHAY.dai - 1.4, 1.0], ['kiem.b.dongphuc', 4.5, -CHAY.dai - 1.6, -1.0]] };

  S3.theThao = async function (o) {
    const k = o.khung, mon = o.mon, cv = document.createElement('canvas'); cv.className = 'cl-3d'; cv.setAttribute('aria-hidden', 'true');
    const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.outputColorSpace = T.SRGBColorSpace;
    // Chơi ngoài trời theo buổi thật, nhưng mưa thì tạnh: không ai ra sân lúc mưa
    const c = Object.assign({ mua: 'he', buoi: 'sang' }, o.canh, { troi: o.canh && o.canh.troi === 'may' ? 'may' : 'nang' }), L = S3.sang(c); let khe = null; await S3.napTroi(c); S3.demNay = !!L.dem;
    const sc = new T.Scene(), troi = S3.troi(ren, L), nhom = new T.Group(), lo = new S3.Lo(), co = [], F = { lo, nhom, L, c, co }; F.F = F; sc.background = troi.nen; sc.environment = troi.env; sc.environmentIntensity = L.moi; sc.fog = new T.FogExp2(L.suong, mon === 'chay' ? .0105 : L.mu * .8); sc.add(nhom);
    CANH[NEN[mon]](F, mon); lo.xong(nhom); if (mon !== 'chay') S3.xongLa(nhom, c.mua);
    if (mon === 'ro' || mon === 'day') { if (L.dem) [[-4.6, 1.6], [4.6, 1.6], [0, -4.4]].forEach(([x, z]) => { const d = new T.PointLight('#ffe9c4', 46, 16, 1.6); d.position.set(x, 4.4, z); nhom.add(d); }); }
    const mt = new T.DirectionalLight(L.nang, L.dem ? 1.1 : L.luc); mt.castShadow = true; mt.shadow.mapSize.set(1536, 1536); Object.assign(mt.shadow.camera, { left: -8, right: 8, top: 9, bottom: -9, near: .5, far: 46 }); mt.shadow.bias = -.0004; mt.shadow.normalBias = .03; mt.shadow.radius = 2;
    sc.add(mt, mt.target, new T.HemisphereLight(L.troi, L.dat, L.dem ? 1.6 : 1)); S3.chung.uUot.value = 0;

    // ── Người ──
    const nguoi = {}, them = (id, look, hat, net) => { const n = S3.nguoi(Object.assign({}, look, { tay: 'khong' }), { hat, net }); nguoi[id] = n; sc.add(n.goc); return n; };
    them('em', o.em, 3); them('ban', o.ban, 8); const chon = chonBan(mon, BC.norm(o.ban).toc), ban2 = BC.norm(chon(0)); if (mon === 'day' || mon === 'chay') them('ban2', ban2, 14, .85);
    const xem = XEM[mon].map(([l, x, z, q, ngoi], i) => { const n = S3.nguoi(BC.norm(chon(i + 1) || l), { hat: i + 21, net: .55, cao: .95 + ((i * 37) % 9) / 100 }); if (ngoi) { n.tu = 'ngoi'; n.ngoi = .27; } n.goc.position.set(x, 0, z); n.quay(q, true); for (let j = 0; j < 20; j++) n.khung(.05); sc.add(n.goc); return n; });

    // ── Đồ chơi được ──
    const bong = mon === 'ro' ? quaBong(RO.bong, true) : mon === 'sut' ? quaBong(.115, false) : null; if (bong) sc.add(bong);
    const phang = (geo, m, op) => { const x = new T.Mesh(geo, new T.MeshBasicMaterial({ color: m, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false })); x.visible = false; x.renderOrder = 3; sc.add(x); return x; };
    const vongDat = phang(new T.TorusGeometry(.44, .022, 4, 44), '#ffffff', .9); vongDat.rotation.x = -PI / 2;
    const tam = mon === 'sut' ? [phang(new T.TorusGeometry(.20, .026, 6, 36), '#ffcf3a', 1), phang(new T.CircleGeometry(.05, 16), '#ffcf3a', 1), phang(new T.CircleGeometry(.20, 28), '#1e1c16', .35)] : [];
    const tia = []; for (let i = 0; i < 10; i++) { const m = phang(new T.PlaneGeometry(.045, .26), '#fff3c4', 0); m.material.side = T.DoubleSide; tia.push(m); } let noT = 9, noM = 1; const noP = V3(0, 0, 0);
    // dây nhảy: ống mềm, tính lại đỉnh mỗi khung hình
    let day = null; if (mon === 'day') { const N = 44, M = 6, g = new T.BufferGeometry(), ix = []; g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((N + 1) * M * 3), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array((N + 1) * M * 3), 3)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; ix.push(a, b, a + M, b, b + M, a + M); } g.setIndex(ix); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#d8562c', roughness: .6 })); m.castShadow = true; m.frustumCulled = false; sc.add(m); day = { N, M, g, m }; }
    function datDay(A, B, th) {
      const { N, M, g } = day, p = g.attributes.position, n = g.attributes.normal, cy = K.caoDay(th) - (A.y + B.y) / 2, cz = Math.sin(th) * .96 - (A.z + B.z) / 2, q = (u) => { const s = 1 - Math.pow(Math.abs(2 * u - 1), 2.5); return [A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u + cy * s, A.z + (B.z - A.z) * u + cz * s]; };
      for (let i = 0; i <= N; i++) { const a = q(i / N), b = q(Math.min(1, i / N + .01)), c0 = q(Math.max(0, i / N - .01)), t = V3(b[0] - c0[0], b[1] - c0[1], b[2] - c0[2]).normalize(), e1 = V3(0, 0, 1).cross(t).normalize(), e2 = t.clone().cross(e1); for (let j = 0; j < M; j++) { const w = j / M * PI * 2, x = Math.cos(w), y = Math.sin(w), nx = e1.x * x + e2.x * y, ny = e1.y * x + e2.y * y, nz = e1.z * x + e2.z * y; p.setXYZ(i * M + j, a[0] + nx * .013, Math.max(.014, a[1] + ny * .013), a[2] + nz * .013); n.setXYZ(i * M + j, nx, ny, nz); } } p.needsUpdate = n.needsUpdate = true;
    }
    // rào và thùng: dựng sẵn vài cái rồi dùng lại cho mọi chặng
    const kho = { rao: [], thung: [] }; if (mon === 'chay') { const lam = (loai) => { const g = new T.Group(), l = new S3.Lo(); if (loai === 'rao') raoThap(l, 0, 0, 1.08); else { l.bo('go', 0, 0, 0, 1.0, .62, .62, '#c79a62', .02); [-1, 1].forEach((s) => { l.hop('go', s * .44, .0, .32, .08, .62, .03, '#8a6438'); }); l.hop('go', 0, .27, .32, 1.0, .08, .03, '#8a6438'); l.bo('go', .04, .62, 0, .82, .50, .54, '#d8ae74', .02); l.hop('go', .04, .83, .28, .82, .07, .02, '#8a6438'); } l.xong(g); return g; }; ['rao', 'thung'].forEach((x) => { const g = lam(x); for (let i = 0; i < 9; i++) { const q = i ? g.clone(true) : g; q.visible = false; sc.add(q); kho[x].push(q); } }); }
    let khoP = null;

    const cam = new T.PerspectiveCamera(40, 2, .15, 700), vt = V3(0, 0, 0), nhin = V3(0, 0, 0), _a = V3(0, 0, 0), _b = V3(0, 0, 0), _h = V3(0, 0, 0), _k = V3(0, 0, 0);
    const V = { nguoi, w: 0, h: 0, muc: Math.min(1, S3.mucNho()), kieu: 'cho', ngay: true, rungT: 0, tg: 0, ba: true }; let bo = false, so = 0, tb = 0, cuPha = '', fov = 40;
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!bo && o.cham) o.cham('mat'); }); k.insertBefore(cv, k.firstChild);
    V.co = () => { const w = k.clientWidth, h = k.clientHeight; if (!w || !h) return; ren.setPixelRatio([Math.min(1.5, global.devicePixelRatio || 1), 1, .7][V.muc]); ren.setSize(w, h, false); cam.aspect = w / h; V.w = w; V.h = h; V.ngay = true; };
    V.goc = (g) => { V.kieu = g; }; V.chieu = (x, y, z) => { _a.set(x, y, z).project(cam); return { x: (_a.x + 1) / 2 * V.w, y: (1 - _a.y) / 2 * V.h }; };
    V.dien = (ai, kieu, ms) => { if (nguoi[ai]) nguoi[ai].dien(kieu, ms); }; V.voTay = () => { if (V.muc < 2) xem.forEach((n, i) => n.dien(i % 2 ? 'vay' : 'mung', 1500)); };
    V.no = (x, y, z, m) => { noP.set(x, y, z); noT = 0; noM = m || 1; }; V.rung = (r) => { V.rungT = o.yen ? 0 : r; }; V.tat = () => { V.ngay = true; };

    /** Máy quay của từng môn: [vị trí, nhìn vào, góc mở]. cho: bảng chọn ở bên trái, hoi: câu hỏi ở bên phải, choi: chừa cả khung cho sân. */
    function mayQuay(dt, P) {
      const hep = V.w / V.h < 1, e = P.em, q = V.kieu, lac = q === 'cho' && !o.yen ? Math.sin(V.tg * .22) * .5 : 0, ben = hep ? 0 : q === 'cho' ? 1 : q === 'hoi' ? -1 : 0, thap = hep && q !== 'choi' ? -1.25 : 0; fov = hep ? 54 : 38;
      if (mon === 'ro') { if (q === 'choi') { _a.set(e.x * .55, 2.85, e.z + (hep ? 6.4 : 5.4)); _b.set(e.x * .3, hep ? 1.35 : 1.42, RO.rim[2] + 1); fov = hep ? 56 : 42; } else { _a.set(lac + ben * -.8, 2.0, hep ? 7.4 : 5.6); _b.set(-ben * 1.35, 1.35 + thap, -2); } }
      else if (mon === 'day') { if (q === 'choi') { if (hep) { _a.set(5.2, 1.65, 6.9); _b.set(.45, 1.15, 0); } else { _a.set(.5, 1.75, 5.0); _b.set(0, .88, 0); } } /* màn dọc: đứng chếch, dây ngắn lại theo phối cảnh nên lại gần được */ else { _a.set(lac, 1.7, hep ? 8.6 : 6.0); _b.set(-ben * 1.5, .95 + thap, 0); } }
      else if (mon === 'sut') {
        if (q === 'choi') { if (/thu|2$/.test(P.phase)) { _a.set(e.x * .3, 1.98, SUT.z - (hep ? 3.4 : 2.3)); _b.set(e.x * .12, hep ? .5 : .75, .4); fov = hep ? 66 : 56; } else { _a.set(.45, 2.15, hep ? 5.8 : 4.5); _b.set(0, hep ? .1 : .30, SUT.z); } }
        else { _a.set(lac - ben * .3, 1.75, -4.4 - (hep ? 1.6 : 0)); _b.set(ben * 1.25, .85 + thap, 1); fov = hep ? 56 : 42; } // nhìn mặt em, sau lưng là cổng trường
      } else if (q === 'choi') { _a.set(e.x * .6, hep ? 3.3 : 2.75, e.z + (hep ? 5.6 : 4.7)); _b.set(e.x * .55, hep ? .5 : .85, e.z - 5); fov = hep ? 60 : 46; } else { _a.set(lac + .6, 1.5, e.z - (hep ? 7.2 : 5.4)); _b.set(ben * 1.3, .85 + thap, e.z); fov = hep ? 56 : 42; }
      const m = V.ngay ? 1 : 1 - Math.exp(-dt * (q === 'choi' ? 6 : 3)); if (mon === 'chay' && q === 'choi' && !V.ngay) { vt.z = _a.z; nhin.z = _b.z; } vt.lerp(_a, m); nhin.lerp(_b, m); V.fov = V.ngay ? fov : V.fov + (fov - V.fov) * m; V.ngay = false;
      cam.position.copy(vt); if (V.rungT > 0) { V.rungT -= dt; const r = V.rungT * .3; cam.position.x += Math.sin(V.tg * 83) * r; cam.position.y += Math.sin(V.tg * 97) * r; }
      cam.lookAt(nhin); cam.fov = V.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    /** Điểm giữa lòng bàn tay (mét, theo cảnh). ben: 'P' | 'T'. */
    const tay = (n, ben, ra) => { n.goc.updateMatrixWorld(true); return n.xs[S3.XUONG['khuyu' + ben]].localToWorld(ra.set(ben === 'P' ? -.012 : .012, -.205, .03)); };
    const buocChan = (n, v, dt) => { n.v += (v - n.v) * (1 - Math.exp(-dt * 12)); n.ph += v * dt / (v > 5 ? 2.2 : v > 3 ? 1.5 : 1.05) * PI * 2; };

    const VE = {
      ro(P, dt) {
        const cho = V.kieu !== 'choi', cu = V.nemT || (V.nemT = {});
        [['em', P.em], ['ban', P.ban]].forEach(([id, s]) => {
          const n = nguoi[id], v = Math.hypot(s.vx, s.vz), co = P.phase === id && !P.bong, nap = id === 'em' && P.nap; if (P.bong && P.bong.ai === id && P.bong.t < .1) cu[id] = .62; cu[id] = Math.max(0, (cu[id] || 0) - dt);
          if (v > .5) { n.tu = 'di'; buocChan(n, v, dt); } else if (cu[id] > 0) taoDang(n, 'nem', 26); else if (nap) taoDang(n, 'layDa', 16); else if (co) taoDang(n, 'omBong', 12); else n.tu = 'dung';
          const nhay = cu[id] > 0 ? Math.sin(kep((.62 - cu[id]) / .42, 0, 1) * PI) * .17 : 0; n.goc.position.set(s.x, nhay, s.z); n.quay(cho ? (id === 'em' ? 0 : -.5) : v > .5 ? Math.atan2(s.vx, s.vz) : Math.atan2(RO.rim[0] - s.x, RO.rim[2] - s.z)); n.khung(dt);
        });
        const b = P.bong; if (b) { bong.position.set(b.x, b.y, b.z); bong.rotation.x += dt * 7; } else {
          const n = nguoi[P.phase], s = P[P.phase], v = Math.hypot(s.vx, s.vz); if (v > .5) { V.dap = (V.dap || 0) + dt * 6.4; const d = Math.atan2(s.vx, s.vz); bong.position.set(s.x + Math.sin(d - .9) * .36, RO.bong + Math.abs(Math.sin(V.dap)) * .58, s.z + Math.cos(d - .9) * .36); bong.rotation.x += dt * 9; } else { tay(n, 'P', _h); tay(n, 'T', _k); _h.add(_k).multiplyScalar(.5); const q = n.gocQuay; bong.position.set(_h.x + Math.sin(q) * .05, _h.y + .03, _h.z + Math.cos(q) * .05); }
        }
        if (F.luoiRo) { V.lac = Math.max(0, (V.lac || 0) - dt * 1.7); if (b && b.vao && b.y > 2.0 && b.y < 2.5) V.lac = 1; F.luoiRo.scale.set(1 + .10 * V.lac * Math.sin(V.tg * 24), 1 + .16 * V.lac * Math.cos(V.tg * 22), 1 + .10 * V.lac * Math.sin(V.tg * 24)); }
        vongDat.visible = !cho && P.phase === 'em' && !P.bong; if (vongDat.visible) { vongDat.position.set(P.em.x, .03, P.em.z); vongDat.material.color.set(K.xaRo(P.em.x, P.em.z) > RO.vong3 ? '#ffcf3a' : '#ffffff'); }
      },
      day(P, dt) {
        const n = nguoi.em, th = P.cho0 ? (o.yen || V.kieu === 'hoi' ? .5 : (V.thC = (V.thC || 0) + dt * 2.6)) : P.th, len = P.cho0 && V.kieu === 'cho' && !o.yen ? Math.max(0, .26 - (Math.sin((th % (PI * 2) - PI) * .5) * .9) ** 2) : P.em.y;
        n.goc.position.set(0, len, 0); n.quay(0); if (P.vap > 0) n.tu = 'dung'; else taoDang(n, len > .02 ? 'nhay' : 'choNhay', 18); n.khung(dt);
        [['ban', -1], ['ban2', 1]].forEach(([id, s]) => { const m = nguoi[id]; m.goc.position.set(s * 2.05, 0, 0); m.quay(-s * PI / 2); taoDang(m, { hong: [.03, 0, 0], nguc: [.04, 0, 0], dau: [-.04, 0, 0], dui1: [-.16, 0, .05], dui2: [.10, 0, -.05], goi1: [.20, 0, 0], goi2: [.12, 0, 0], vaiT: [.05, 0, .12], khuyuT: [-.3, 0, 0], vaiP: [-.82 - Math.cos(th) * .34, 0, -.10 - s * Math.sin(th) * .30], khuyuP: [-.72 - Math.cos(th) * .18, 0, 0] }, 40); m.khung(dt); });
        datDay(tay(nguoi.ban, 'P', _h).clone(), tay(nguoi.ban2, 'P', _k), th);
      },
      sut(P, dt) {
        const cho = V.kieu !== 'choi', dau = P.phase, thu = /thu|2$/.test(dau), b = P.bong, e = P.em, em = nguoi.em, ban = nguoi.ban, moi = dau !== cuPha; if (moi && (dau === 'thu' || dau === 'ngam')) { V.ngay = true; em.lam = ban.lam = null; } /* đổi vai: bỏ động tác còn dở (mừng, tiếc) của lượt trước */
        const nga = (n, s, bay, y, quay) => { n.goc.position.y += Math.abs(bay) * .10; n.goc.rotation.z = -bay * 1.18 * (quay ? -1 : 1); void s; void y; };
        if (!thu) {
          const da = dau === 'chaySut', u = dau === 'ngam' ? 0 : 1; em.lechX = (em.lechX === undefined ? -.5 : em.lechX) + ((u ? -.13 : -.5) - (em.lechX === undefined ? -.5 : em.lechX)) * Math.min(1, dt * 9); em.goc.position.set(cho ? 0 : em.lechX, 0, cho ? .5 : e.z); em.goc.rotation.z = 0;
          if (da) { em.tu = 'di'; buocChan(em, 3.2, dt); if (P.t > .12 && !em.lam) { em.dien('da', 620); em.lam.t = .10; } } else em.tu = 'dung'; em.quay(cho ? PI : PI + (dau === 'ngam' ? kep(-P.ngam.x * .10, -.25, .25) : 0)); em.khung(dt);
          ban.goc.position.set(P.tm.x, P.tm.y, P.tm.z); ban.quay(0); if (cho) ban.tu = 'dung'; else taoDang(ban, P.tm.bay ? 'bayNguoi' : 'thuMon', 20); ban.khung(dt); if (dau !== 'nghi1' || P.t < .7) V.bayC = P.tm.bay || 0; else V.bayC *= .9; nga(ban, 0, V.bayC, 0, false);
        } else {
          em.goc.position.set(e.x, e.y || 0, e.z); em.quay(0); if (moi) { em.gocQuay = 0; ban.gocQuay = PI; } taoDang(em, e.bay || P.lao ? 'bayNguoi' : 'thuMon', 24); em.khung(dt); if (dau === 'nghi2' && P.t > .9) V.bayE = (V.bayE || 0) * .9; else V.bayE = e.bay || 0; nga(em, 0, V.bayE, 0, false);
          ban.goc.position.set(-.13, 0, P.ban.z); ban.goc.rotation.z = 0; ban.quay(PI); if (dau === 'thu' && P.ban.vz) { ban.tu = 'di'; buocChan(ban, 3.2, dt); if (P.t > 1.13 && !ban.lam) { ban.dien('da', 620); ban.lam.t = .10; } } else ban.tu = 'dung'; ban.khung(dt);
        }
        bong.position.set(b.x, b.y, b.z); if (/bay|nghi/.test(dau)) bong.rotation.x -= dt * (dau.startsWith('bay') ? 16 : 5);
        const hien = !cho && (dau === 'ngam' || (thu && P.lo && dau !== 'nghi2')), d = dau === 'ngam' ? P.tam || P.ngam : P.dich; tam.forEach((m) => { m.visible = !!(hien && d); if (m.visible) { m.position.set(d.x, d.y, dau === 'ngam' ? SUT.z + .02 : SUT.z + .5); m.rotation.y = dau === 'ngam' ? 0 : PI; } });
        F.luoiGon.material.opacity = thu && !cho ? .22 : 1; cuPha = dau; // đứng sau khung thành thì lưới mờ đi cho thấy bóng
      },
      chay(P, dt) {
        const cho = V.kieu !== 'choi', e = P.em, em = nguoi.em; em.goc.position.set(e.x, e.y, e.z); em.goc.rotation.z = 0;
        if (cho || P.xong) { if (cho && !P.xong) taoDang(em, 'xuatPhat', 10); else em.tu = 'dung'; em.quay(PI); } else { if (e.y > .02) taoDang(em, 'vuotRao', 22); else { em.tu = 'di'; buocChan(em, P.v, dt); } em.quay(PI + kep(-e.vx * .10, -.4, .4)); } em.khung(dt);
        [['ban', P.d1, 1], ['ban2', P.d2, -1]].forEach(([id, d, s], i) => { const n = nguoi[id], z = -(d - P.goc), v = V.dcu && dt > 0 ? Math.max(0, (d - V.dcu[i]) / dt) : 0; n.goc.visible = Math.abs(z - e.z) < 70; n.goc.position.set(s * 2.95, 0, z); n.quay(PI); if (v > .4 && v < 20) { n.tu = 'di'; buocChan(n, v, dt); } else if (cho) taoDang(n, 'xuatPhat', 10); else n.tu = 'dung'; n.khung(dt); }); V.dcu = [P.d1, P.d2];
        if (khoP !== P.ds) { khoP = P.ds; const dem = { rao: 0, thung: 0 }; kho.rao.concat(kho.thung).forEach((g) => { g.visible = false; }); P.ds.forEach((x) => { x.g = null; }); V.dem2 = dem; }
        const can = { rao: 0, thung: 0 }; kho.rao.concat(kho.thung).forEach((g) => { g.visible = false; }); for (const x of P.ds) { if (x.z < P.s - 5 || x.z > P.s + 46) continue; const g = kho[x.loai][can[x.loai]++]; if (!g) continue; g.visible = true; x.nga = x.do ? Math.min(1, (x.nga || 0) + dt * 5) : 0; g.position.set(x.l * CHAY.lan, 0, -x.z - x.nga * (x.loai === 'thung' ? .5 : .1)); g.rotation.x = x.loai === 'rao' ? -x.nga * 1.45 : -x.nga * .3; }
        F.xa.forEach((x) => { x.position.z = e.z; }); F.vach[0].visible = P.goc < CHAY.dai * (CHAY.chang - 1); F.vach[1].visible = !F.vach[0].visible; if (F.denTheo) F.denTheo.position.set(0, 4.6, e.z - 3);
      },
    };
    V.khung = (dt, P) => {
      if (bo || !V.w) return; V.tg += dt; const thuc = P.thuc || dt;
      if (V.kieu !== 'hoi') { V.dau = (V.dau || 0) + 1; if (V.dau > 4) { V.ch = (V.ch || 0) + (thuc > .11 ? 1 : -V.ch || 0); if (V.ch >= 8 && o.cham) { o.cham('cham'); return; } } }
      if (V.kieu === 'choi' && thuc < .3) { so++; if (so > 20) tb += thuc; if (so === 90) { const m = tb / 70; so = 0; tb = 0; if (m > .031) { if (V.muc < 2) { V.muc++; V.co(); if (V.muc === 2) { xem.forEach((n) => { n.goc.visible = false; }); mt.castShadow = false; } } else if (m > .066 && o.cham) { o.cham('cham'); return; } } } }
      S3.denHien(L.vang); S3.chung.uGio.value = o.yen ? 0 : V.tg * 1.2; VE[mon](P, dt);
      V.dem = (V.dem || 0) + 1; if (V.dem % 2 && V.muc < 2 && (mon !== 'chay' || P.s > 25)) { xem.forEach((n) => n.khung(dt * 2)); if (!o.yen) co.forEach((x) => S3.layCo(x, V.tg, 1.1)); }
      const tz = mon === 'chay' ? P.em.z - 4 : mon === 'ro' ? -1.4 : mon === 'sut' ? -3 : 0; mt.target.position.set(0, 0, tz); mt.position.copy(L.huong).multiplyScalar(22); mt.position.z += tz;
      noT += dt; const u = noT / .26; tia.forEach((m, i) => { m.visible = u < 1 && !o.yen; if (!m.visible) return; const a = i * PI / 5, d = (.12 + .42 * u) * noM; m.position.set(noP.x + Math.cos(a) * d, noP.y + Math.sin(a) * d, noP.z); m.rotation.set(0, 0, a - PI / 2); m.scale.set(noM, noM * (1 - u * .6), 1); m.material.opacity = (1 - u) * .95; });
      mayQuay(dt, P); ren.toneMappingExposure = L.phoi; ren.render(sc, cam); S3.chinhMau(ren.domElement, S3.dep()); if (S3.dep()) { if (!khe) khe = S3.khe(ren); khe.ve(sc, cam); }
    };
    V.thongTin = () => ({ tam: ren.info.render.triangles, goi: ren.info.render.calls, muc: V.muc });
    V.bo = () => { if (bo) return; bo = true; Object.values(nguoi).concat(xem).forEach((n) => n.bo()); sc.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.map && m.material.map.isCanvasTexture && !m.material.alphaTest) m.material.map.dispose(); }); mt.shadow.dispose(); troi.bo(); if (khe) khe.bo(); ren.dispose(); const e = ren.getContext().getExtension('WEBGL_lose_context'); if (e) e.loseContext(); cv.remove(); };
    V.co(); await Promise.all(S3.cho); await S3.dichSan(ren, sc, cam);
    return V;
  };
})(window);
