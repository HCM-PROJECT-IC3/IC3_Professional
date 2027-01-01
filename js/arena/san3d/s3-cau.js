/* ============================================================
   js/arena/san3d/s3-cau.js — Sân cầu lông 3D: 4 sân (nhà đa năng, sân trường, bãi biển, sân đình đêm hội), vợt, quả cầu, vòng canh nhịp, máy quay.
   Nạp SAU s3-nguoi.js, s3-cay.js, s3-canh.js. Luật và vị trí do js/arena/arena-cau.js giữ, file này chỉ đọc lại mà vẽ. 0 mạng, 0 Firebase.
     EduSan3D.cau3(o) → Promise<V>   o: { khung, san: id sân, canh: mùa/buổi/trời, em: bộ đồ, ban: bộ đồ bạn, yen, cham(): máy quá chậm }
       V.khung(dt, P)      vẽ một khung hình theo trạng thái P (xem arena-cau.js)
       V.danh(ai, kieu, con) vung vợt, chạm cầu sau con giây      V.dien(ai, kieu, ms)  mừng, tiếc
       V.no(x, y, z, manh) vệt chạm cầu; V.rung(k) rung máy       V.goc(kieu) 'choi' | 'hoi' | 'cho'
       V.chieu(x, y, z) → { x, y } trong khung (px)                V.co() đổi cỡ, V.bo() dọn hết
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D, K = global.EduArenaCauCore, BC = global.EduArenaBanCore;
  if (!T || !S3 || !K) return;
  const PI = Math.PI, kep = (v, a, b) => Math.max(a, Math.min(b, v)), D = K.DAI, R = K.RONG;

  // ── Mặt sân: thảm và vạch ──
  function thamSan(lo, m, vien, day) {
    const y = day || 0; lo.hop('son', 0, y - .02, 0, R * 2 + 1.7, .026, D * 2 + 1.9, vien); lo.hop('son', 0, y, 0, R * 2 + .5, .010, D * 2 + .5, m);
    const v = (x, z, w, d) => lo.hop('son', x, y + .006, z, w, .009, d, '#f4f4ee'), b = .05;
    [-1, 1].forEach((s) => { v(s * R, 0, b, D * 2 + b); v(s * (R - .30), 0, b, D * 2); v(0, s * D, R * 2, b); v(0, s * (D - .55), R * 2, b); v(0, s * K.GIAO, R * 2, b); v(0, s * (K.GIAO + D) / 2, b, D - K.GIAO); });
  }
  function luoi(nhom, lo) {
    const c = S3.khungVe(1024, 170), g = c.getContext('2d'); g.strokeStyle = 'rgba(28,34,38,.92)'; g.lineWidth = 2.4;
    for (let x = 0; x <= 1024; x += 13) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 170); g.stroke(); } for (let y = 0; y <= 170; y += 13) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
    const t = new T.CanvasTexture(c); t.anisotropy = 8; const cao = .76, w = R * 2 + .5, m = new T.Mesh(new T.PlaneGeometry(w, cao), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false })); m.position.set(0, K.LUOI - cao / 2, 0); nhom.add(m);
    lo.hop('son', 0, K.LUOI - .055, 0, w, .06, .022, '#f6f5ef'); [-1, 1].forEach((s) => { lo.tru('sat', s * w / 2, 0, 0, .030, .026, K.LUOI + .03, '#d5d9da', 12); lo.hop('son', s * (w / 2 + .05), 0, 0, .34, .07, .46, '#2d4a63'); });
  }
  function khan(lo, x, z, n, quay) { lo.g = S3.mt(x, 0, z, 0, quay, 0); lo.hop('go', 0, .36, 0, n * .62, .045, .34, '#c49a6a'); [-1, 1].forEach((s) => lo.hop('son', s * n * .25, 0, 0, .06, .36, .30, '#5b6268')); lo.g = new T.Matrix4(); }
  function dayCo(lo, a, b, n, vong) { const M = ['#b92a20', '#e0b23a', '#2f6f9e', '#3d7a52'], d = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(PI * t) * vong, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n; i++) { const p = d(i / n), q = d((i + 1) / n); lo.thanh('tron', p, q, .008, '#d8d2c2', 4); const h = new T.Shape(); h.moveTo(0, 0); h.lineTo(.24, 0); h.lineTo(.12, -.32); h.closePath(); lo.hinh('tron', new T.ShapeGeometry(h), S3.mt(p[0], p[1], p[2]), M[i % 4]); } }
  /** Đồi, đảo đá xa mờ dần theo sương. */
  function doi(nhom, L, z, cao, m, ro, hat, vom) {
    const q = S3.ngau(hat), W = -z * 1.4, N = 150, p = [], c = [], ix = [], a = new T.Color(m).lerp(new T.Color(L.suong), 1 - ro), b = a.clone().multiplyScalar(.82), dinh = Array.from({ length: 11 }, (_, i) => [-W + (i + q() * .7) * 2 * W / 11, (.4 + q() * .6) * cao, (.3 + q() * .4) * cao]), pa = q() * 6;
    for (let i = 0; i <= N; i++) { const x = -W + i * 2 * W / N; const h = vom ? Math.max(-1, ...dinh.map(([dx, dh, dr]) => { const t = Math.abs(x - dx) / dr; return t < 1 ? dh * Math.pow(1 - Math.pow(t, 2.6), .55) : -1; })) : cao * (.55 + .3 * Math.sin(x / cao * .7 + pa) + .15 * Math.sin(x / cao * 1.9)); p.push(x, -1, z, x, h, z); c.push(a.r, a.g, a.b, b.r, b.g, b.b); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); nhom.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide })));
  }

  // ── Bốn sân. canh(): mùa, buổi, trời; dung(F): dựng cảnh ──
  const SANG = { buoi: 'sang', troi: 'nang' };
  const SAN = {
    nha: { canh: () => SANG, trongNha: 1, dung({ lo, nhom }) {
      lo.tam('ban', [-11, -.03, 15], [22, 0, 0], [0, 0, -26], '#b98a58', 22, 26, (s, t, v) => .86 + .16 * ((Math.floor(v.x * 3.1) * 7 + Math.floor(v.z * .7) * 3 + 90) % 5) / 5);
      thamSan(lo, '#2f7a60', '#2b5d7e');
      // tường (12/2026 kiểu hiện đại): chân ốp gỗ tối cao quá đầu để quả cầu trắng nổi lên, trên sơn trắng; dải cửa kính cao có trời sáng
      const tuong = (ax, az, u) => { lo.tam('go', [ax, -.03, az], u, [0, 2.72, 0], '#b98552', 8, 2, (s, t) => .8 + .2 * t); lo.tam('tuongT', [ax, 2.69, az], u, [0, 3.6, 0], '#f2f1ec', 8, 4); };
      tuong(-11, -10.6, [22, 0, 0]); tuong(-11, 15, [0, 0, -25.6]); tuong(11, -10.6, [0, 0, 25.6]);
      lo.hop('sat', 0, 2.66, -10.55, 22, .06, .06, '#3d4247');
      for (let i = 0; i < 6; i++) { const x = -8.4 + i * 3.36; lo.hop('sat', x, 3.3, -10.58, 3.0, 1.9, .06, '#3d4247'); lo.hop('sang', x, 3.35, -10.54, 2.9, 1.8, .02, '#cfe6f2'); [-.5, .5].forEach((a) => lo.hop('sat', x + a, 3.35, -10.52, .04, 1.8, .03, '#3d4247')); }
      [-1, 1].forEach((s) => { for (let i = 0; i < 5; i++) { const z = -7.5 + i * 4.2; lo.hop('sang', s * 10.93, 3.5, z, .02, 1.3, 2.2, '#cfe6f2'); lo.hop('sat', s * 10.92, 3.42, z, .05, .07, 2.4, '#3d4247'); lo.hop('sat', s * 10.92, 4.8, z, .05, .07, 2.4, '#3d4247'); } });
      for (let i = 0; i < 6; i++) { const z = -9 + i * 4; lo.thanh('son', [-11, 5.2, z], [0, 6.6, z], .07, '#3d4247', 6); lo.thanh('son', [11, 5.2, z], [0, 6.6, z], .07, '#3d4247', 6); lo.thanh('son', [-11, 5.2, z], [11, 5.2, z], .05, '#3d4247', 6); }
      const tran = new S3.Lo(); tran.tam('tron', [-11.2, 5.2, 15], [11.2, 1.45, 0], [0, 0, -26], '#eef0ee', 4, 4); tran.tam('tron', [0, 6.65, 15], [11.2, -1.45, 0], [0, 0, -26], '#eef0ee', 4, 4); tran.xong(nhom, { khongBong: 1 });
      const b = S3.bien(6.4, .72, 'KHỎE ĐỂ HỌC TỐT', '#a53a2b', '#fff2d0'); b.position.set(-6.4, 1.75, -10.5); b.scale.setScalar(.7); nhom.add(b);
      [-1, 1].forEach((s) => { khan(lo, s * 4.55, -1.9, 5, PI / 2); lo.hop('son', s * 7.6, -.03, -9.6, 2.6, .8, .5, '#7d5a40'); for (let i = 0; i < 6; i++) lo.cau('son', s * 7.6 - 1 + i * .4, .95, -9.6, .13, .13, .13, ['#c86a35', '#e8e4d8', '#3f6f9e'][i % 3]); });
      dayCo(lo, [-10.8, 5.0, -8], [10.8, 5.0, -8], 40, .5);
    } },
    san: { la: 1, canh: (c) => Object.assign({ mua: 'he', buoi: 'sang' }, c, { troi: c && c.troi === 'may' ? 'may' : 'nang' }), dung({ lo, nhom, L, c, co }) {
      const d = S3.canhSan({ canh: c, mo: { lop: 1, tin: 1, tv: 1, tt: 1, bt: 1 }, xay: [], L, khongLuoi: 1 }); d.nhom.position.z = -13.4; L.vang = d.vang; L.vang.x -= 13.4; nhom.add(d.nhom); d.co.forEach((x) => { S3.layCo(x, 1.2, 1); co.push(x); });
      S3.boLa(); thamSan(lo, '#33756a', '#8a4a35', .012); [-1, 1].forEach((s) => khan(lo, s * 4.55, -1.9, 5, PI / 2));
      if (L.dem) [[-5.4, -4.2], [5.4, -4.2], [-5.4, 4.6], [5.4, 4.6]].forEach(([x, z]) => { // tối: bật bốn cột đèn sân
        const s = -Math.sign(x); lo.tru('son', x, 0, z, .06, .045, 4.6, '#6b7378', 10); lo.hop('son', x + s * .16, 4.5, z, .5, .1, .7, '#3a4046'); lo.hop('sang', x + s * .16, 4.47, z, .42, .03, .6, '#fff2cf');
        const d2 = new T.PointLight('#ffe9c4', 52, 17, 1.6); d2.position.set(x + s * .5, 4.3, z); nhom.add(d2);
      });
    } },
    bien: { la: 1, canh: () => ({ buoi: 'chieu', troi: 'nang' }), dung(F) { const { lo, nhom, L } = F;
      const b = new T.PlaneGeometry(90, 50, 90, 50); b.rotateX(-PI / 2); b.translate(0, 0, 11); const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), xa = Math.max(0, Math.abs(z) - D - 1) + Math.max(0, Math.abs(x) - R - 1); p.setY(i, z < -8 ? -.02 + (z + 8) * .06 : -.02 + Math.min(1, xa) * .05 * Math.sin(x * 1.7 + z) * Math.sin(z * 1.3)); } b.computeVertexNormals(); lo.hinh('dat', b, null, '#dfc08c');
      F.nuoc = S3.nuoc(L, { rong: 900, dai: 420, song: 2.6, nong: '#3f9a9c', sau: '#17596b', xa: .0032, soi: 768 }); F.nuoc.hinh.position.set(0, -.22, -221); nhom.add(F.nuoc.hinh);
      for (let k = 0; k < 3; k++) { const q = [], ix = [], z0 = -11.4 - k * 1.6; for (let i = 0; i <= 160; i++) { const x = -60 + i * .75, z = z0 + .35 * Math.sin(x * .4 + k * 2) + .12 * Math.sin(x * 1.7); q.push(x, -.20, z, x, -.20, z - .14 - .16 * Math.abs(Math.sin(x * .8 + k))); if (i < 160) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q, 3)); g.setIndex(ix); nhom.add(new T.Mesh(g, new T.MeshBasicMaterial({ color: '#f3efe2', transparent: true, opacity: .7, side: T.DoubleSide }))); }
      doi(nhom, L, -330, 52, '#6d7f86', .40, 5, 1); doi(nhom, L, -210, 30, '#4d6a62', .66, 9, 1);
      S3.boLa(); [[-7.4, -5, 4.2, 1], [-9.6, -1.5, 5.2, 2], [7.8, -6, 4.8, 3], [10.2, -2.4, 4.0, 4], [-12.5, -7, 5.4, 5], [13, -7.2, 5, 6]].forEach(([x, z, h, s]) => S3.cau(lo, x, z, h, s + 50));
      thamSan(lo, '#c98f4e', '#b5733a', .012); [-1, 1].forEach((s) => { khan(lo, s * 4.55, -1.9, 5, PI / 2); lo.tru('son', s * 5.6, 0, -5.4, .05, .04, 3.2, '#a98a5a', 8); }); dayCo(lo, [-5.6, 3.1, -5.4], [5.6, 3.1, -5.4], 26, .5);
      // thúng chai úp trên cát, dù che
      const thung = S3.mt(-6.6, -.02, -3); thung.scale(new T.Vector3(1, .5, 1)); lo.hinh('tron', new T.SphereGeometry(1, 18, 8, 0, PI * 2, 0, PI / 2), thung, '#7a5a38'); lo.tru('son', 6.4, 0, -3.6, .035, .03, 2.3, '#e9e2cf', 8); lo.hinh('tron', new T.CylinderGeometry(.03, 1.5, .55, 10, 1, true), S3.mt(6.4, 2.25, -3.6), '#c8503a');
    } },
    dinh: { la: 1, canh: () => ({ buoi: 'toi', troi: 'nang' }), dung({ lo, nhom, L }) {
      lo.tam('hien', [-30, -.012, 22], [60, 0, 0], [0, 0, -34], '#ffe9cf', 30, 17); lo.tam('co', [-90, -.04, 40], [180, 0, 0], [0, 0, -140], '#ffffff', 6, 6);
      const z = -13.5; lo.hop('tuong', 0, 0, z, 19, .62, 7, '#a3978a'); for (let i = 0; i < 3; i++) lo.hop('tuong', 0, 0, z + 3.7 + i * .32, 6 - i * .1, .5 - i * .16, .34, '#b0a596'); lo.hop('tuong', 0, .62, z - 1.4, 16, 2.7, 3, '#d9b776');
      for (let i = 0; i <= 8; i++) { const x = -7.6 + i * 1.9; lo.tru('son', x, .62, z + 2.4, .15, .14, 2.7, '#8a3a24', 14); if (i < 8) { lo.hop('son', x + .95, .62, z + .14, 1.6, 2.3, .06, i % 2 ? '#7a3c26' : '#6d3421'); lo.hop('sang', x + .95, 1.7, z + .18, 1.1, .7, .02, '#e8a94e'); } }
      S3.mai(lo, -9.4, 9.4, 3.35, z + 4.0, 5.9, z, z - 4.0, { buoc: .26 });
      const b = S3.bien(3.2, .62, 'SÂN ĐÌNH LÀNG', '#7b2a1c', '#f0cf7a'); b.position.set(0, 2.9, z + 2.6); nhom.add(b);
      // hai hàng đèn lồng
      const long = (x, y, zz, m) => { lo.cau('sang', x, y, zz, .19, .17, .19, m); lo.tru('son', x, y + .15, zz, .07, .07, .05, '#3a2418', 10); lo.tru('son', x, y - .21, zz, .07, .07, .05, '#3a2418', 10); lo.thanh('tron', [x, y - .20, zz], [x, y - .42, zz], .010, '#d8342a', 4); };
      [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) lo.tru('son', s * 5.5, 0, -7 + i * 4.6, .05, .045, 3.5, '#6d4a30', 8); for (let i = 0; i < 9; i++) long(s * 5.5, 3.1 - .22 * Math.sin((i % 3) / 3 * PI), -7 + i * 1.7, ['#ff8a4a', '#ffc65a', '#ff6a52'][i % 3]); lo.thanh('tron', [s * 5.5, 3.42, -7], [s * 5.5, 3.42, 6.8], .010, '#2c211a', 4); });
      for (let i = 0; i < 9; i++) long(-4.4 + i * 1.1, 3.3 - .28 * Math.sin(i / 8 * PI), -7, ['#ffc65a', '#ff8a4a', '#ff6a52'][i % 3]); lo.thanh('tron', [-5.5, 3.5, -7], [5.5, 3.5, -7], .010, '#2c211a', 4);
      [[-4.4, 3.4, -3.6], [4.4, 3.4, -3.6], [-4, 3.8, 4.4], [4, 3.8, 4.4]].forEach(([x, y, zz]) => { const l = new T.PointLight('#ffc98a', 26, 15, 1.7); l.position.set(x, y, zz); nhom.add(l); });
      S3.boLa(); S3.cayTo(nhom, lo, -12.5, -10, { kieu: 'bang', mua: 'thu', cao: 9, rong: 5, hat: 6, than: .5 }); S3.tre(lo, 14, -14, 14, 9, 22); S3.tre(lo, -20, -16, 12, 9, 23); [[11, -12, 8, 41], [-8, -20, 8.6, 42], [8, -21, 9, 43]].forEach(([x, zz, h, s]) => S3.cau(lo, x, zz, h, s));
      thamSan(lo, '#2c5f8c', '#8d2f24', .004); [-1, 1].forEach((s) => khan(lo, s * 4.55, -1.9, 5, PI / 2)); doi(nhom, L, -190, 18, '#1a2538', .7, 4);
    } },
  };

  // ── Vợt, quả cầu ──
  function votCau(m) {
    const lo = new S3.Lo(), g = new T.Group(); lo.tru('tron', 0, -.02, 0, .0145, .0125, .15, '#2a2a2e', 10); lo.tru('sat', 0, .13, 0, .0042, .0042, .19, '#cfd5d8', 8);
    const k = S3.mt(0, .435, 0); k.scale(new T.Vector3(.86, 1.08, 1)); lo.hinh('nhua2', new T.TorusGeometry(.112, .0075, 8, 34), k, m); lo.xong(g);
    const c = S3.khungVe(128, 128), x = c.getContext('2d'); x.strokeStyle = 'rgba(250,250,244,.9)'; x.lineWidth = 1.6; for (let i = 6; i < 128; i += 9) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); }
    const l = new T.Mesh(new T.CircleGeometry(.11, 26), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, side: T.DoubleSide, depthWrite: false })); l.scale.set(.86, 1.08, 1); l.position.y = .435; g.add(l); return g;
  }
  /** To gấp ba cầu thật cho dễ nhìn từ xa. Đầu cầu hướng xuống (-y). */
  function quaCau() {
    const lo = new S3.Lo(), g = new T.Group(); lo.cau('tron', 0, -.036, 0, .030, .034, .030, '#f2e7cf'); lo.tru('tron', 0, -.028, 0, .031, .031, .012, '#3d7a52', 14);
    for (let i = 0; i < 12; i++) { const h = new T.Shape(); h.moveTo(-.006, 0); h.lineTo(-.019, .115); h.quadraticCurveTo(0, .142, .019, .115); h.lineTo(.006, 0); const m = new T.Matrix4().makeRotationY(i * PI / 6).multiply(S3.mt(0, -.014, .026, .30)); lo.hinh('tron', new T.ShapeGeometry(h), m, i % 2 ? '#ffffff' : '#ecefee'); }
    lo.xong(g, { khongBong: 1 }); g.scale.setScalar(1.5); return g;
  }
  const TREN = { dap: 'dap', tat: 'ngang', bong: 'bong', nho: 'nho', nang: 'thap', luoi: 'thap', day: 'thap', giaocao: 'thap', giaongan: 'thap', lao: 'lao' };
  const KHAN = ['tien.a.giaolinh', 'xoan.c.hoodie', 'dai.d.truot', 'dinh.b.thamhiem', 'kim.a.congnghe', 'kiem.b.khoac']; /* khán giả: khác tóc, da, áo (12/2026: trước cùng đồng phục nên nhìn xa giống nhau) */

  S3.cau3 = async function (o) {
    const k = o.khung, cv = document.createElement('canvas'); cv.className = 'cl-3d'; cv.setAttribute('aria-hidden', 'true');
    const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.outputColorSpace = T.SRGBColorSpace;
    const S = SAN[o.san] || SAN.nha, c = S.canh(o.canh), L = S3.sang(c); await S3.napTroi(c); S3.demNay = !!L.dem;
    const sc = new T.Scene(), troi = S3.troi(ren, L), nhom = new T.Group(), lo = new S3.Lo(), co = []; sc.background = troi.nen; sc.environment = troi.env; sc.environmentIntensity = L.moi * (S.trongNha ? .9 : 1); sc.fog = new T.FogExp2(L.suong, S.trongNha ? .002 : L.mu * .8); sc.add(nhom);
    const F0 = { lo, nhom, L, c, co }; S.dung(F0); const nuocB = F0.nuoc; let khe = null; luoi(nhom, lo); lo.xong(nhom); if (S.la) S3.xongLa(nhom, c.mua || 'he');
    const mt = new T.DirectionalLight(S.trongNha ? '#fff1d8' : L.nang, S.trongNha ? 2.3 : L.dem ? 1.1 : L.luc); mt.castShadow = true; mt.shadow.mapSize.set(1536, 1536); Object.assign(mt.shadow.camera, { left: -7.5, right: 7.5, top: 8, bottom: -8, near: .5, far: 40 }); mt.shadow.bias = -.0004; mt.shadow.normalBias = .03; mt.shadow.radius = 2;
    if (S.trongNha) mt.position.set(-3.4, 11, 4); else mt.position.copy(L.huong).multiplyScalar(20);
    sc.add(mt, mt.target, new T.HemisphereLight(L.troi, S.trongNha ? '#a58a66' : L.dat, L.dem ? 1.6 : S.trongNha ? 1.35 : 1)); S3.chung.uUot.value = 0;

    // ── Người chơi, khán giả, trọng tài ──
    const nguoi = {}, tao = (id, look, mv, hat) => { const n = S3.nguoi(Object.assign({}, look, { tay: 'khong' }), { hat }), v = votCau(mv); v.position.set(-.012, -.205, .03); v.rotation.set(PI - .55, 0, 0); n.xs[S3.XUONG.khuyuP].add(v); n.tu = 'thu'; n.quay(id === 'em' ? PI : 0, true); nguoi[id] = n; sc.add(n.goc); };
    tao('em', o.em, '#d2482f', 3); tao('ban', o.ban, '#2f6fa8', 8);
    const xem = KHAN.map((l, i) => { const s = i % 2 ? 1 : -1, n = S3.nguoi(BC.norm(l), { hat: i + 21, net: .55, cao: .95 + ((i * 37) % 9) / 100 }); n.tu = 'ngoi'; n.ngoi = .27; n.goc.position.set(s * 4.52, 0, -3.0 + Math.floor(i / 2) * 1.05); n.quay(-s * PI / 2, true); for (let j = 0; j < 20; j++) n.khung(.05); sc.add(n.goc); return n; });
    { const n = S3.nguoi(null, { lon: 'tt', hat: 31, net: .7 }); n.goc.position.set(-R - .95, 0, -.25); n.quay(PI * .42, true); for (let j = 0; j < 20; j++) n.khung(.05); nguoi.tai = n; sc.add(n.goc); }

    // ── Quả cầu, vệt bay, vòng canh nhịp, chỗ rơi ──
    const q = quaCau(); sc.add(q);
    const phang = (geo, m, op) => { const x = new T.Mesh(geo, new T.MeshBasicMaterial({ color: m, transparent: true, opacity: op, depthWrite: false })); x.rotation.x = -PI / 2; x.visible = false; x.renderOrder = 2; sc.add(x); return x; };
    const bong = phang(new T.CircleGeometry(.10, 20), '#101418', .42), roi = phang(new T.TorusGeometry(.20, .022, 4, 34), '#ffd95a', .95), roi2 = phang(new T.TorusGeometry(.20, .016, 4, 34), '#ffd95a', .7), trongV = phang(new T.TorusGeometry(.62, .020, 4, 48), '#ffffff', .9), ngoaiV = phang(new T.TorusGeometry(.62, .030, 4, 48), '#ffffff', .95);
    const NV = 16, vet = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, depthWrite: false }), NV), cu = [], mx = new T.Matrix4(); vet.frustumCulled = false; vet.count = 0; sc.add(vet);
    const tia = []; for (let i = 0; i < 10; i++) { const m = new T.Mesh(new T.PlaneGeometry(.035, .22), new T.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); m.visible = false; sc.add(m); tia.push(m); } let noT = 9, noM = 1; const noP = new T.Vector3();

    const cam = new T.PerspectiveCamera(40, 2, .15, 700), vt = new T.Vector3(), tam = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), XUONG_DUOI = new T.Vector3(0, -1, 0), qd = new T.Quaternion();
    const V = { nguoi, w: 0, h: 0, muc: Math.min(1, S3.mucNho()), kieu: 'cho', ngay: true, rungT: 0, tg: 0, ba: true };
    let bo = false, so = 0, tb = 0;
    const mau = (m, c) => { if (m.userData.mau !== c) { m.userData.mau = c; m.color.set(c); } }; /* chỉ đổi màu khi khác màu cũ: khỏi đọc chuỗi màu mỗi hình */
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!bo && o.cham) o.cham('mat'); });
    k.insertBefore(cv, k.firstChild);
    V.co = () => { const w = k.clientWidth, h = k.clientHeight; if (!w || !h) return; ren.setPixelRatio([Math.min(1.5, global.devicePixelRatio || 1), 1, .7][V.muc]); ren.setSize(w, h, false); cam.aspect = w / h; V.w = w; V.h = h; V.ngay = true; };
    V.goc = (g) => { V.kieu = g; };
    V.chieu = (x, y, z) => { _a.set(x, y, z).project(cam); return { x: (_a.x + 1) / 2 * V.w, y: (1 - _a.y) / 2 * V.h }; };
    V.danh = (ai, kieu, con) => { const n = nguoi[ai]; n.dien(TREN[kieu] || 'bong', kieu === 'lao' ? 900 : 560); n.lam.t = kep(.22 - con, 0, .2); };
    V.dien = (ai, kieu, ms) => { if (nguoi[ai]) nguoi[ai].dien(kieu, ms); };
    V.voTay = (ai) => { if (V.muc < 2) xem.forEach((n, i) => { if ((i % 2 === 0) === (ai === 'em')) n.dien(i % 3 ? 'vay' : 'mung', 1500); }); };
    V.no = (x, y, z, m) => { noP.set(x, y, z); noT = 0; noM = m || 1; }; V.rung = (r) => { V.rungT = o.yen ? 0 : r; };

    /** Máy quay: sau lưng em (choi), lùi cao và lệch cho bảng câu hỏi (hoi), đi vòng quanh sân (cho). */
    function mayQuay(dt, P) {
      const hep = V.w / V.h < 1, e = P.em; let fov = hep ? 56 : 38;
      if (V.kieu === 'cho') { const a = -.62 + (o.yen ? 0 : Math.sin(V.tg * .10) * .34); _a.set(Math.sin(a) * 11.6, 5.6, Math.cos(a) * 11.6); _b.set(hep ? 0 : -1.9, .3, hep ? 2.4 : 0); fov = hep ? 58 : 40; }
      else if (V.kieu === 'hoi') { _a.set(hep ? 0 : 1.6, hep ? 6.4 : 4.6, hep ? 13 : 11.6); _b.set(hep ? 0 : 2.7, hep ? -1.8 : .7, 0); }
      else { _a.set(e.x * .5, hep ? 4.9 : 3.55, (hep ? 11.0 : 8.9) + (e.z - 3) * .5); _b.set(e.x * .36 + (P.cau.hien ? P.cau.x * .10 : 0), hep ? .2 : .72, -.9); }
      const m = V.ngay ? 1 : 1 - Math.exp(-dt * (V.kieu === 'choi' ? 5 : 3)); vt.lerp(_a, m); tam.lerp(_b, m); V.ngay = false;
      cam.position.copy(vt); if (V.rungT > 0) { V.rungT -= dt; const r = V.rungT * .28; cam.position.x += Math.sin(V.tg * 83) * r; cam.position.y += Math.sin(V.tg * 97) * r; }
      cam.lookAt(tam); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    function datNguoi(n, s, dt, huong) {
      const v = Math.hypot(s.vx, s.vz); n.goc.position.set(s.x, s.y || 0, s.z); n.v += (v - n.v) * (1 - Math.exp(-dt * 12));
      if (v > .55 && !(s.nga > 0)) { n.tu = 'di'; n.ph += v * dt / (v > 3 ? 1.5 : 1.05) * PI * 2; } else n.tu = 'thu';
      // vẫn nhìn về lưới, chỉ xoay một phần theo hướng chạy
      const lech = v > .55 ? kep(Math.atan2(s.vx, Math.abs(s.vz) + .6), -.95, .95) : 0; n.quay(huong + (huong ? -lech : lech) * .62); n.khung(dt);
    }
    V.khung = (dt, P) => {
      if (bo || !V.w) return; V.tg += dt; const thuc = P.thuc || dt;
      // đo tốc độ khi đang chơi: chậm thì bớt nét, bớt bóng, bớt khán giả; vẫn chậm thì báo ra ngoài
      // Rất chậm (dưới 9 hình/giây, máy không có card đồ họa): đổi sang tranh ngay từ màn chọn, không chờ từng mức
      if (V.kieu !== 'hoi') { V.dau = (V.dau || 0) + 1; if (V.dau > 4) { V.ch = (V.ch || 0) + (thuc > .11 ? 1 : -V.ch || 0); if (V.ch >= 8 && o.cham) { o.cham('cham'); return; } } }
      if (V.kieu === 'choi' && thuc < .3) { so++; if (so > 20) tb += thuc; if (so === 90) { const m = tb / 70; so = 0; tb = 0; if (m > .031) { if (V.muc < 2) { V.muc++; V.co(); if (V.muc === 1 && mt.shadow.map) { mt.shadow.mapSize.set(1024, 1024); mt.shadow.map.dispose(); mt.shadow.map = null; } if (V.muc === 2) { xem.forEach((n) => { n.goc.visible = false; }); mt.castShadow = false; } } else if (m > .066 && o.cham) { o.cham('cham'); return; } } } }
      S3.denHien(L.vang); S3.chung.uGio.value = o.yen ? 0 : V.tg * 1.2; datNguoi(nguoi.em, P.em, dt, PI); datNguoi(nguoi.ban, P.ban, dt, 0);
      V.dem = (V.dem || 0) + 1; if (V.dem % 2 && V.muc < 2) { xem.forEach((n) => n.khung(dt * 2)); nguoi.tai.khung(dt * 2); if (!o.yen) co.forEach((x) => S3.layCo(x, V.tg, 1.1)); }
      const C = P.cau; q.visible = bong.visible = !!C.hien;
      if (C.hien) {
        q.position.set(C.x, C.y, C.z); _d.set(C.vx || 0, C.vy === undefined ? -1 : C.vy, C.vz || 0); if (_d.lengthSq() > .001) { qd.setFromUnitVectors(XUONG_DUOI, _d.normalize()); q.quaternion.slerp(qd, C.bay ? 1 - Math.exp(-dt * 18) : 1); }
        bong.position.set(C.x, .024, C.z); bong.scale.setScalar(1 + C.y * .22); bong.material.opacity = kep(.5 - C.y * .06, .16, .5);
        if (C.bay && dt > 0) { cu.unshift([C.x, C.y, C.z]); if (cu.length > NV) cu.length = NV; } else if (!C.bay) cu.length = 0;
      } else cu.length = 0;
      mau(vet.material, C.manh ? '#ffb52e' : C.toc > 16 ? '#ffe2a0' : '#ffffff'); vet.count = o.yen ? 0 : cu.length; cu.forEach((p, i) => { const s = (C.manh ? .075 : .050) * (1 - i / NV); mx.makeScale(s, s, s); mx.setPosition(p[0], p[1], p[2]); vet.setMatrixAt(i, mx); }); vet.instanceMatrix.needsUpdate = true;
      const r = P.roi; roi.visible = roi2.visible = !!r; if (r) { roi.position.set(r.x, .026, r.z); roi2.position.set(r.x, .027, r.z); roi2.scale.setScalar(1 + kep(r.t, 0, 1.6) * 1.7); const m = r.ngoai ? '#e9eef0' : '#ffd95a'; mau(roi.material, m); mau(roi2.material, m); }
      const v = P.vong; trongV.visible = ngoaiV.visible = !!v; if (v) { trongV.position.set(P.em.x, .030, P.em.z); ngoaiV.position.set(P.em.x, .032, P.em.z); ngoaiV.scale.setScalar(Math.max(.72, 1 + v.con * 2.1)); mau(ngoaiV.material, v.chat === 'dep' ? '#ffcf3a' : v.chat === 'tot' ? '#9fe0b4' : '#ffffff'); mau(trongV.material, v.chat === 'dep' ? '#ffcf3a' : '#ffffff'); }
      noT += dt; const u = noT / .26; tia.forEach((m, i) => { m.visible = u < 1 && !o.yen; if (!m.visible) return; const a = i * PI / 5, d = (.12 + .42 * u) * noM; m.position.set(noP.x + Math.cos(a) * d, noP.y + Math.sin(a) * d, noP.z); m.rotation.set(0, 0, a - PI / 2); m.scale.set(noM, noM * (1 - u * .6), 1); m.material.opacity = (1 - u) * .95; });
      mayQuay(dt, P); ren.toneMappingExposure = L.phoi; if (nuocB) { nuocB.khung(dt); if (S3.dep()) nuocB.soi(ren, sc, cam, 2); else nuocB.thoiSoi(); } ren.render(sc, cam); S3.chinhMau(ren.domElement, S3.dep()); if (S3.dep()) { if (!khe) khe = S3.khe(ren); khe.ve(sc, cam); }
    };
    V.thongTin = () => ({ tam: ren.info.render.triangles, goi: ren.info.render.calls, muc: V.muc });
    V.bo = () => { if (bo) return; bo = true; Object.values(nguoi).concat(xem).forEach((n) => n.bo()); sc.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.map && m.material.map.isCanvasTexture && !m.material.alphaTest) m.material.map.dispose(); }); mt.shadow.dispose(); troi.bo(); if (khe) khe.bo(); if (nuocB) nuocB.bo(); ren.dispose(); const e = ren.getContext().getExtension('WEBGL_lose_context'); if (e) e.loseContext(); cv.remove(); };
    V.co(); await Promise.all(S3.cho); await S3.dichSan(ren, sc, cam);
    return V;
  };
})(window);
