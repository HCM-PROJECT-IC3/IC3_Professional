/* ============================================================
   js/arena/san3d/s3-phong.js — 4 phòng của "Tham quan phòng" dựng bằng 3D thật (js/arena/arena-tq.js gọi).
   Nạp SAU s3-nguoi.js, s3-cay.js, s3-canh.js, s3-anh.js. Toạ độ giống bản CSS 3D: 100 đơn vị = 1 mét, tường cuối ở z = -8 m.
     EduSan3D.phong(o) → Promise<{ dung() }>
       o: { khung (hộp .tq-canh), id, ctx, canh (mùa, buổi, trời), vung, cam() → [x, y, z, quay, cúi], P() px, tam() → [x, y] tâm nhìn (phần của khung), yen, sanSang(), cham() }
   Nắng qua cửa sổ song sắt, ánh sáng dội lại từ chính căn phòng, bóng đổ và bóng chân đồ vật. 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const PI = Math.PI, CAO = 3.4, HO = 'Arial, "Helvetica Neue", sans-serif', N = (s) => global.EduArenaBanCore.norm(s);
  const GO = '#b98552', GO2 = '#8f5f3a', GO3 = '#6d4529', SAT = '#5b6268';
  const chuTay = '"Segoe Print", "Comic Sans MS", "Bradley Hand", cursive';
  const V2 = (ds, s) => ds.map(([a, b]) => new T.Vector2(a * (s || 1), b * (s || 1)));

  /** Tấm chữ đặt trong phòng. ry: quay quanh trục đứng, rx: ngả. */
  function tam(F, x, y, z, w, h, ve, o) {
    o = o || {}; const m = S3.tamVe(w, h, ve, { px: o.px || 260, sang: o.sang, nham: o.nham || .8, trong: o.trong });
    m.position.set(x, y, z); m.rotation.order = 'YXZ'; m.rotation.set(o.rx || 0, o.ry || 0, 0); m.receiveShadow = !o.sang; F.nhom.add(m); return m;
  }
  /** Viết chữ tự xuống dòng; trả về y cuối. */
  function dong(g, chu, x, y, rong, cao) {
    let d = ''; String(chu).split(' ').forEach((t) => { const k = d ? d + ' ' + t : t; if (g.measureText(k).width > rong && d) { g.fillText(d, x, y); y += cao; d = t; } else d = k; }); g.fillText(d, x, y); return y + cao;
  }
  const co = (g, px, dam) => { g.font = `${dam || 400} ${px}px ${HO}`; };
  const giay = (g, W, H, mau, hat) => { const q = S3.ngau(hat || 3); g.fillStyle = mau || '#f5f1e6'; g.fillRect(0, 0, W, H); for (let i = 0; i < 240; i++) { g.globalAlpha = .035 * q(); g.fillStyle = q() > .5 ? '#fff' : '#6a5638'; g.fillRect(q() * W, q() * H, q() * W * .3, 1 + q() * 3); } g.globalAlpha = 1; };

  // ══ VỎ PHÒNG: tường dày, cửa sổ song sắt cánh chớp xanh, nền gạch men, trần có quạt và đèn tuýp ══
  const CUA = [2.9, .6, -1.8, -4.2, -6.6];
  function vo(o) {
    const nhom = new T.Group(), lo = new S3.Lo(), F = { nhom, lo, quat: [], bong: [], nguoi: [], co: [], L: o.L }, tuong = o.tuong, chan = o.chan, S = 4.4, dem = o.L.dem;
    const goc = (s, t, v) => { const k = (d) => Math.exp(-Math.max(0, d) * 2.2); return 1 - .26 * k(v.y) - .24 * k(CAO - v.y); };
    lo.tam('gach', [-5, 0, S], [10, 0, 0], [0, 0, -8 - S], o.san || '#d9d3c6', 2, 2);
    lo.tam('tuongT', [-5, CAO, -8], [10, 0, 0], [0, 0, 8 + S], '#f3f1ea', 20, 20, (s, t) => 1 - .22 * Math.exp(-Math.min(s, 1 - s) * 14) - .20 * Math.exp(-t * 14));
    const manh = (a, u, nu) => { lo.tam('tuongT', a, u, [0, CAO, 0], tuong, nu, 12, goc); };
    manh([-5, 0, -8], [10, 0, 0], 16); manh([5, 0, -8], [0, 0, 8 + S], 16); manh([5, 0, S], [-10, 0, 0], 8);
    // tường trái có cửa sổ: khối dày 0,22 m nên thành cửa sổ bắt nắng
    const rg = 1.7, y1 = .95, y2 = 2.55; let z0 = S;
    CUA.concat([null]).forEach((z) => { const za = z === null ? -8 : z + rg / 2; lo.hop('tuongT', -5.11, 0, (z0 + za) / 2, .22, CAO, z0 - za, tuong); if (z !== null) { lo.hop('tuongT', -5.11, 0, z, .22, y1, rg, tuong); lo.hop('tuongT', -5.11, y2, z, .22, CAO - y2, rg, tuong); z0 = z - rg / 2; } });
    CUA.forEach((z) => {
      const X = -5.06, x = '#3f6f5f';
      [[y1, .07], [y2 - .07, .07], [1.98, .05]].forEach(([y, h]) => lo.bo('son', X, y, z, .10, h, rg, x, .01)); [-1, 0, 1].forEach((s) => lo.bo('son', X, y1, z + s * (rg / 2 - .035), .10, y2 - y1, .06, x, .01));
      for (let i = 1; i < 14; i++) lo.thanh('sat', [X - .02, y1, z - rg / 2 + i * rg / 14], [X - .02, y2, z - rg / 2 + i * rg / 14], .007, '#4b5257', 6);
      [1.3, 1.65, 2.28].forEach((y) => lo.thanh('sat', [X - .02, y, z - rg / 2], [X - .02, y, z + rg / 2], .006, '#4b5257', 5));
      lo.bo('tuongT', -4.96, y1 - .05, z, .16, .05, rg + .12, '#e9e4d6', .01);
      // cánh chớp mở ra ngoài
      [-1, 1].forEach((s) => { lo.tai(-5.60, 0, z + s * (rg / 2 + .12), s * .30); lo.hop('son', 0, y1 + .03, 0, .80, y2 - y1 - .06, .012, '#35604f'); for (let k = 0; k < 20; k++) lo.hop('son', 0, y1 + .10 + k * .073, 0, .70, .045, .035, '#4b806c', [.5, 0, 0]); lo.tai(); });
    });
    // chân tường sơn dầu, chỉ ngang
    const cc = o.caoChan || .95, cm = (a, u) => lo.tam('son', a, u, [0, cc, 0], chan, 12, 4, (s, t) => .80 + .20 * Math.min(1, t * 3));
    cm([-5, 0, -7.994], [10, 0, 0]); cm([4.994, 0, -8], [0, 0, 8 + S]); cm([-4.994, 0, S], [0, 0, -8 - S]);
    lo.hop('son', 0, cc, -7.99, 10, .03, .02, GO3); lo.hop('son', 4.99, cc, -1.8, .02, .03, 8 + S, GO3); lo.hop('son', -4.99, cc - .001, -1.8, .02, .03, 8 + S, GO3);
    lo.hop('son', 0, 0, -7.985, 10, .10, .03, '#6f4a35'); lo.hop('son', 4.985, 0, -1.8, .03, .10, 8 + S, '#6f4a35'); lo.hop('son', -4.985, 0, -1.8, .03, .10, 8 + S, '#6f4a35');
    // dầm trần, đèn tuýp, quạt trần
    [-2.2, -5.4].forEach((z) => lo.hop('tuongT', 0, CAO - .22, z, 10, .24, .22, '#e9e5da'));
    [[-2.6, -1.0], [2.6, -1.0], [-2.6, -3.8], [2.6, -3.8], [-2.6, -6.6], [2.6, -6.6]].forEach(([x, z]) => { lo.bo('nhua2', x, CAO - .075, z, 1.26, .05, .09, '#eceae4', .01); lo.hinh(dem ? 'sang' : 'nhua2', new T.CylinderGeometry(.015, .015, 1.18, 10), S3.mt(x, CAO - .10, z, 0, 0, PI / 2), dem ? '#ffffff' : '#fbfbf6'); });
    [[-2.5, -3.0], [2.5, -3.0], [-2.5, .2], [2.5, .2]].forEach(([x, z], k) => {
      lo.tru('nhua2', x, CAO - .08, z, .05, .08, .08, '#e7e4db', 16); lo.tru('nhua2', x, CAO - .52, z, .013, .013, .46, '#e7e4db', 8); lo.hinh('nhua2', new T.CylinderGeometry(.10, .13, .13, 22), S3.mt(x, CAO - .58, z), '#e7e4db');
      const q = new T.Group(), l = new S3.Lo(); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; l.hinh('nhua2', new T.BoxGeometry(.50, .006, .13), S3.mt(Math.cos(a) * .42, 0, -Math.sin(a) * .42, .18, a, 0), '#dfe3e0'); l.hop('sat', Math.cos(a) * .15, -.004, -Math.sin(a) * .15, .16, .008, .04, '#9ba0a0', [0, a, 0]); } l.xong(q, { khongBong: true }); q.children.forEach((m) => { m.matrixAutoUpdate = true; }); q.position.set(x, CAO - .62, z); q.userData.v = 4.4 + k * .4; nhom.add(q); F.quat.push(q);
    });
    // cửa ra vào hai cánh bên phải
    const zc = .9; lo.bo('son', 4.97, 0, zc, .09, 2.36, 1.62, '#2f5a4b', .012); [-1, 1].forEach((s) => { lo.bo('son', 4.945, .03, zc + s * .375, .06, 2.24, .72, '#447a67', .012); [.16, .98].forEach((y, i) => lo.bo('son', 4.915, y, zc + s * .375, .02, i ? 1.16 : .68, .54, '#3a6b5a', .01)); }); lo.cau('sat', 4.89, 1.06, zc + .08, .022, .05, .022, '#c9b36a');
    // ổ điện, dây đi nổi trên tường cuối
    lo.bo('nhua2', 4.3, 1.22, -7.985, .13, .13, .03, '#f3f1ea', .008); lo.hop('nhua2', 4.3, 1.35, -7.99, .022, 2.05, .014, '#f0ede4');
    // bên ngoài: sân, cây bàng, bụi dâm bụt
    S3.boLa(); lo.tam('san', [-30, -.35, 14], [25, 0, 0], [0, 0, -34], '#ffffff', 1, 1); lo.hop('tuong', -17, -.35, -4, .25, 2.0, 34, '#eadcb4');
    [[-13.6, .4, 31], [-12.8, -7.4, 33]].forEach(([x, z, h], i) => S3.cayTo(nhom, lo, x, z, { kieu: i ? 'phuong' : 'bang', mua: o.mua, cao: 5.6, rong: 2.5, hat: h, than: .16, day: .8 }));
    for (let i = 0; i < 8; i++) S3.bui(-7.6 - (i % 2) * .5, .15, 3.4 - i * 1.7, .62, 34, 60 + i);
    for (let i = 0; i < 4; i++) S3.bui(-18.6, 1.9, 6 - i * 5, 1.9, 40, 80 + i);
    return F;
  }
  /** Bóng chân đồ vật trên sàn (ánh sáng bị che ở sát sàn), vẽ chung vào một tấm. */
  function bongChan(F) {
    const px = 100, c = S3.khungVe(1000, 1240), g = c.getContext('2d'), XA = 5000;
    g.shadowColor = '#1d140c'; g.shadowOffsetX = XA; g.fillStyle = '#000';
    const o = (x, z, w, d, dam, mo) => { g.globalAlpha = dam; g.shadowBlur = mo; g.fillRect((x + 5 - w / 2) * px - XA, (z + 8 - d / 2) * px, w * px, d * px); };
    [[0, -8.1, 10.4, .4], [-5.1, -2, .4, 12.6], [5.1, -2, .4, 12.6]].forEach((b) => o(...b, .62, 70)); F.bong.forEach((b) => o(b[0], b[1], b[2], b[3], b[4] || .55, b[5] || 26));
    const t = new T.CanvasTexture(c), m = new T.Mesh(new T.PlaneGeometry(10, 12.4), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -PI / 2; m.position.set(0, .0025, -1.8); m.renderOrder = 1; F.nhom.add(m);
  }
  function nguoi(F, look, x, z, o) {
    o = o || {}; const n = S3.nguoi(look ? N(look) : null, { lon: o.lon, hat: F.nguoi.length * 3 + 2, cao: o.lon ? 1 : 1.02 }); n.tu = o.ngoi !== undefined ? 'ngoi' : 'dung'; n.ngoi = o.ngoi || 0; n.doc = !!o.doc; n.go = !!o.go; n.goc.position.set(x, o.y || 0, z); n.quay(o.quay === undefined ? 0 : o.quay, true); F.nhom.add(n.goc); F.nguoi.push(n); if (!o.ngoi) F.bong.push([x, z, .34, .28, .5, 22]); return n;
  }

  // ── Đồ dùng chung ──
  /** Ghế gỗ khung sắt của trường: mặt ngồi ở 0,42 m, lưng ghế ở phía +z. */
  function ghe(F, x, z, mau, ry) {
    const l = F.lo; l.tai(x, 0, z, ry || 0); [-1, 1].forEach((s) => { l.thanh('sat', [s * .165, 0, -.16], [s * .155, .405, -.14], .011, SAT, 8); l.thanh('sat', [s * .17, 0, .19], [s * .16, .41, .155], .011, SAT, 8); l.thanh('sat', [s * .16, .41, .155], [s * .155, .80, .205], .011, SAT, 8); l.thanh('sat', [s * .158, .395, -.145], [s * .16, .395, .155], .010, SAT, 8); l.thanh('sat', [s * .167, .13, -.152], [s * .168, .13, .182], .008, SAT, 6); });
    l.bo('ban', 0, .41, 0, .37, .020, .37, mau, .008); l.bo('ban', 0, .60, .196, .36, .17, .016, mau, .006, [.12, 0, 0]); l.tai(); F.bong.push([x, z, .38, .38, .42, 24]);
  }
  function dongHo(F, x, y, z) {
    F.lo.hinh('nhua2', new T.CylinderGeometry(.17, .17, .04, 34), S3.mt(x, y, z + .02, PI / 2), '#8f2d22');
    tam(F, x, y, z + .042, .30, .30, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#fbfaf5'; g.beginPath(); g.arc(W / 2, H / 2, W * .48, 0, 7); g.fill(); g.fillStyle = '#26282b'; co(g, W * .12, 700); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i < 13; i++) { const a = i * PI / 6; g.fillText(i, W / 2 + Math.sin(a) * W * .38, H / 2 - Math.cos(a) * W * .38); } g.lineCap = 'round'; [[.22, -2.2, .04], [.32, 1.05, .025]].forEach(([r, a, d]) => { g.lineWidth = W * d; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.sin(a) * W * r, H / 2 - Math.cos(a) * W * r); g.stroke(); }); }, { px: 600, trong: true });
  }
  function coTreo(F, x, y, z, w) { // cờ treo phẳng trên bảng
    tam(F, x, y, z, w, w * 2 / 3, (g, W, H) => { g.fillStyle = '#c4201a'; g.fillRect(0, 0, W, H); const q = S3.ngau(2); for (let i = 0; i < 30; i++) { g.globalAlpha = .06; g.fillStyle = q() > .5 ? '#000' : '#ff8070'; g.fillRect(q() * W, 0, W * .03, H); } g.globalAlpha = 1; g.fillStyle = '#f2c52c'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = H * (i % 2 ? .115 : .30); g[i ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } g.fill(); });
  }
  const khungGo = (lo, x, y, z, w, h, ry, mau, r) => { const d = r || .045; lo.tai(x, y, z, ry || 0); [-1, 1].forEach((s) => { lo.bo('ban', 0, s * (h / 2 + d / 2) - d / 2, 0, w + d * 2, d, .035, mau || GO2, .008); lo.bo('ban', s * (w / 2 + d / 2), -h / 2, 0, d, h, .035, mau || GO2, .008); }); lo.hop('ban', 0, -h / 2, -.010, w, h, .006, mau || GO2); lo.tai(); };
  const tieuDe = (F, chu, y, w, h, nen, mau) => { const m = S3.bien(w, h, chu, nen, mau, { px: 220 }); m.position.set(0, y, -7.965); F.nhom.add(m); F.lo.bo('nhua2', 0, y - h / 2 - .01, -7.985, w + .03, h + .02, .03, '#8d2a20', .006); };
  const SACH = ['#8f3b2f', '#31587a', '#446f52', '#b08a44', '#5b4b6b', '#c9bda0', '#2f3d4b', '#a3653f', '#6f8a8c', '#7c2f3e'];

  // ══ PHÒNG TIN HỌC ══
  const VAI = '#c4c9cd', DEN = '#22252a';
  function manHinh(F, w, h, ve) { const c = S3.khungVe(w * 1600 | 0, h * 1600 | 0), g = c.getContext('2d'); ve(g, c.width, c.height); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({ color: '#16181b', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: F.L.dem ? .72 : .92, roughness: .32 }); }
  function mayTinh(F, x, y, z, vl) {
    const lo = F.lo;
    lo.bo('nhua2', x, y, z - .05, .24, .014, .17, DEN, .005); lo.bo('nhua2', x, y + .01, z - .07, .055, .17, .022, DEN, .006); lo.bo('nhua2', x, y + .135, z - .028, .565, .365, .032, DEN, .010); lo.bo('nhua2', x, y + .19, z - .058, .34, .22, .04, '#1b1d21', .014);
    const m = new T.Mesh(new T.PlaneGeometry(.525, .315), vl); m.position.set(x, y + .328, z - .0105); F.nhom.add(m); lo.cau('sang', x + .255, y + .150, z - .011, .0028, .0028, .001, '#77e08a');
    // bàn phím: từng phím
    lo.bo('nhua2', x, y, z + .20, .445, .016, .145, '#2a2d32', .005, [.035, 0, 0]);
    for (let r = 0; r < 5; r++) { const n = [15, 15, 14, 13, 8][r], R = [0, 0, .01, .02, 0][r]; let px = x - .210 + R; for (let k = 0; k < n; k++) { const w = r === 4 ? (k === 3 ? .145 : .030) : (.420 - R * 2) / n - .004; lo.bo('nhua2', px + w / 2, y + .015 + (2 - r) * .0009, z + .148 + r * .0262, w, .007, .0215, (r === 0 || k === 0 || k === n - 1) ? '#3c4047' : '#494e56', .0025); px += w + .004; } }
    // chuột trên tấm lót, dây chuột
    lo.hop('vai', x + .325, y, z + .205, .20, .004, .17, '#34506b'); lo.cau('nhua2', x + .325, y + .006, z + .21, .030, .026, .050, '#2c3036'); lo.bo('nhua2', x + .325, y + .027, z + .180, .007, .008, .016, '#7a8088', .003);
    lo.hinh('nhua2', new T.TubeGeometry(new T.CatmullRomCurve3([[x + .325, y + .012, z + .162], [x + .34, y + .006, z + .09], [x + .30, y + .006, z + .02], [x + .33, y + .01, z - .12]].map((p) => new T.Vector3(...p))), 18, .0024, 5), null, '#1e2023');
    // thân máy: ổ đĩa, nút nguồn, khe thoáng
    const tx = x + .455; lo.bo('nhua2', tx, y, z - .05, .165, .385, .40, VAI, .008); lo.bo('nhua2', tx, y + .008, z + .152, .150, .368, .012, '#2d3136', .006); [.315, .268].forEach((h) => lo.bo('nhua2', tx, y + h, z + .159, .132, .036, .006, '#3c4148', .003)); lo.bo('nhua2', tx, y + .215, z + .159, .05, .010, .006, '#0f1113', .002); lo.hinh('sat', new T.CylinderGeometry(.013, .013, .008, 18), S3.mt(tx + .045, y + .24, z + .161, PI / 2), '#b9bec2'); lo.cau('sang', tx + .045, y + .212, z + .162, .004, .004, .002, '#69d684'); for (let i = 0; i < 9; i++) lo.hop('nhua2', tx, y + .04 + i * .015, z + .158, .10, .005, .003, '#0f1113');
  }
  function phongTin(o) {
    const F = vo({ L: o.L, mua: o.mua, tuong: '#e9dfc4', chan: '#7f9fae', san: '#d8d3c8' }), lo = F.lo, c = o.ctx;
    // bảng trắng khung nhôm, khay bút, máy chiếu
    khungGo(lo, 0, 2.0, -7.965, 4.4, 1.5, 0, '#b9bfc3', .035); lo.bo('sat', 0, 1.20, -7.93, 4.3, .018, .09, '#b9bfc3', .004); [['#1f4f9a', -.3], ['#b3261e', -.1], ['#23262a', .1]].forEach(([m, x]) => lo.hinh('nhua2', new T.CylinderGeometry(.009, .009, .13, 10), S3.mt(x, 1.228, -7.92, 0, 0, PI / 2), m)); lo.bo('nhua2', .62, 1.218, -7.92, .15, .035, .05, '#31588a', .008);
    tam(F, 0, 2.0, -7.955, 4.4, 1.5, (g, W, H) => { giay(g, W, H, '#f4f5f3', 5); g.fillStyle = '#1f4f7a'; g.textAlign = 'center'; co(g, H * .135, 600); g.fillText('Việc hôm nay', W / 2, H * .27); co(g, H * .30, 700); g.fillText(`Đúng ${c.goal || 10} câu`, W / 2, H * .60); co(g, H * .115, 400); g.fillStyle = '#33465a'; g.fillText(`Đã đúng: ${Math.min(c.correct || 0, c.goal || 10)}`, W / 2, H * .83); }, { px: 300, nham: .35 });
    dongHo(F, 3.4, 2.72, -7.98); coTreo(F, 0, 3.02, -7.97, .60);
    lo.tru('nhua2', 0, 3.0, -4.3, .012, .012, .40, '#d9d6cd', 8); lo.bo('nhua2', 0, 2.90, -4.3, .34, .11, .27, '#eceae3', .02); lo.hinh('nhua2', new T.CylinderGeometry(.035, .035, .03, 20), S3.mt(.08, 2.955, -4.44, PI / 2), '#23262a');
    // bàn giáo viên
    lo.bo('ban', -3.3, .74, -6.8, 1.8, .032, .78, GO, .008); lo.bo('ban', -3.3, .06, -6.44, 1.70, .68, .022, GO2, .006); [-1, 1].forEach((s) => lo.bo('ban', -3.3 + s * .85, 0, -6.8, .03, .74, .70, GO2, .006)); F.bong.push([-3.3, -6.8, 1.8, .78, .75, 34]);
    const nen = manHinh(F, .525, .315, (g, W, H) => { g.fillStyle = '#23577f'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f6d97'; g.beginPath(); g.moveTo(0, H * .72); g.bezierCurveTo(W * .3, H * .48, W * .6, H * .9, W, H * .58); g.lineTo(W, H); g.lineTo(0, H); g.fill(); ['#e9b949', '#e6ecef', '#4f9c6a', '#d9705a'].forEach((m, i) => { g.fillStyle = m; g.fillRect(W * .035, H * (.07 + i * .17), W * .055, H * .085); g.fillStyle = '#eaf1f5'; g.fillRect(W * .030, H * (.165 + i * .17), W * .065, H * .012); }); g.fillStyle = '#15202b'; g.fillRect(0, H * .93, W, H * .07); for (let i = 0; i < 7; i++) { g.fillStyle = ['#4aa3e0', '#e6ecef', '#e9b949', '#4f9c6a'][i % 4]; g.fillRect(W * (.36 + i * .042), H * .945, W * .022, H * .038); } });
    const cau = manHinh(F, .525, .315, (g, W, H) => { g.fillStyle = '#f7f9fa'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f5f96'; g.fillRect(0, 0, W, H * .10); g.fillStyle = '#fff'; co(g, H * .055, 600); g.fillText('Luyện tập · Câu 1', W * .03, H * .070); g.fillStyle = '#1d2936'; co(g, H * .098, 700); g.fillText('Thiết bị nào là thiết bị vào?', W * .05, H * .27); ['A. Màn hình', 'B. Bàn phím', 'C. Loa', 'D. Máy in'].forEach((t, i) => { const x = W * (.05 + (i % 2) * .46), y = H * (.38 + (i >> 1) * .27), d = i === 1; g.fillStyle = d ? '#d9eedf' : '#fff'; g.strokeStyle = d ? '#1f7a43' : '#a9b6c2'; g.lineWidth = H * .008; g.beginPath(); g.rect(x, y, W * .43, H * .21); g.fill(); g.stroke(); g.fillStyle = '#1d2936'; co(g, H * .082, 600); g.fillText(t, x + W * .025, y + H * .13); }); });
    mayTinh(F, -3.6, .772, -6.80, nen); nguoi(F, null, -2.5, -7.25, { lon: 'tin', quay: .25 });
    // hai dãy, hai hàng bàn máy
    const vai = ['ngan.b.dongphuc', 'bim.a.vay', 're.c.dongphuc.khong.kinh', 'duoi.b.vay', 'dinh.c.theduc', 'bob.a.dongphuc']; let k = 0;
    [-2.6, -4.4].forEach((z, hang) => [-2.6, 2.6].forEach((x, cot) => {
      lo.bo('ban', x, .715, z, 3.6, .026, .70, GO, .007); [-1.775, 0, 1.775].forEach((d) => lo.bo('ban', x + d, 0, z, .026, .715, .62, GO2, .005)); lo.bo('ban', x, .25, z - .30, 3.5, .46, .016, GO2, .004); F.bong.push([x, z, 3.6, .68, .72, 36]);
      [-1.2, 0, 1.2].forEach((dx) => {
        const em = !hang && !cot && !dx; mayTinh(F, x + dx, .741, z - .16, em ? cau : nen); const coEm = !em && ((hang * 2 + cot + Math.round(dx / 1.2) + 5) % 2 === 0) && k < vai.length;
        ghe(F, x + dx, z + (em ? .74 : .60), em ? '#d8a03c' : GO); if (coEm) nguoi(F, vai[k++], x + dx, z + .56, { ngoi: .17, quay: PI, go: 1 });
      });
    }));
    // nội quy, điều hoà, tủ điện
    khungGo(lo, 4.965, 1.8, -3.0, 2.0, 2.36, -PI / 2, '#a5763f', .04);
    tam(F, 4.94, 1.8, -3.0, 2.0, 2.36, (g, W, H) => { giay(g, W, H, '#f7f4ea', 7); g.fillStyle = '#b02a20'; co(g, W * .078, 700); g.textAlign = 'center'; g.fillText('NỘI QUY PHÒNG MÁY', W / 2, H * .11); g.fillRect(W * .30, H * .135, W * .40, H * .004); g.textAlign = 'left'; g.fillStyle = '#25303b'; let y = H * .22; ['1. Không mang đồ ăn, nước uống vào phòng.', '2. Ngồi thẳng, mắt cách màn hình 50 đến 70 cm.', '3. Không tự ý tháo, cắm dây.', '4. Học xong tắt máy: Start, rồi Shut down.'].forEach((t) => { co(g, W * .064, 500); y = dong(g, t, W * .08, y, W * .86, H * .062) + H * .035; }); }, { ry: -PI / 2, px: 300 });
    lo.bo('nhua2', 4.88, 2.66, -5.8, .22, .29, .94, '#f0efea', .03); lo.hop('nhua2', 4.80, 2.70, -5.8, .10, .02, .84, '#3a3f44'); lo.bo('sat', 4.94, 1.55, -6.9, .12, .42, .30, '#a9afb2', .01);
    S3.chauCay(lo, 4.45, 0, -7.45, 91); F.bong.push([4.45, -7.45, .36, .36]);
    return F;
  }

  // ══ THƯ VIỆN ══
  function keSach(F, x, z, ry, rong, hat) {
    const lo = F.lo, q = S3.ngau(hat), d = .30; lo.tai(x, 0, z, ry || 0);
    [-1, 1].forEach((s) => lo.bo('ban', s * (rong / 2 - .015), 0, 0, .03, 2.26, d, GO2, .005)); lo.hop('ban', 0, .05, -d / 2 + .006, rong - .04, 2.18, .01, GO3); lo.bo('ban', 0, 2.25, 0, rong + .05, .035, d + .04, GO2, .008); lo.bo('ban', 0, 0, .01, rong - .04, .08, d - .03, GO2, .004);
    for (let r = 0; r < 5; r++) {
      const y = .08 + r * .435; if (r) lo.bo('ban', 0, y - .024, 0, rong - .05, .024, d - .02, GO, .004);
      let px = -rong / 2 + .045, mau = SACH[(hat + r * 3) % SACH.length], con = 4; const het = rong / 2 - .05;
      while (px < het) {
        const w = .014 + q() * .030, h = .22 + q() * .13, s = .16 + q() * .07; if (--con < 0) { mau = SACH[q() * SACH.length | 0]; con = q() * 7 | 0; } if (q() < .05) { px += .05 + q() * .10; continue; } if (px + w > het) break;
        const ng = q() < .07 ? -.16 : 0; lo.hop('son', px + w / 2 + (ng ? .02 : 0), y, d / 2 - .035 - s / 2 - q() * .02, w, h, s, mau, [0, 0, ng]); if (!ng && q() < .6 && w > .018) lo.hop('son', px + w / 2, y + .035, d / 2 - .030, w * .86, .030, .004, '#e8e2d2'); if (!ng && q() < .35 && w > .022) lo.hop('son', px + w / 2, y + h * .72, d / 2 - .030, w * .7, .008, .003, '#d3b566'); px += w + .0015 + (ng ? .05 : 0);
      }
    }
    lo.tai();
  }
  function quaDat() {
    const c = S3.khungVe(512, 256), g = c.getContext('2d'), q = S3.ngau(77); g.fillStyle = '#4f87a6'; g.fillRect(0, 0, 512, 256);
    [['#b9a86a', 360, 92, 92, 44], ['#8aa05f', 400, 130, 46, 34], ['#c6b277', 268, 130, 42, 56], ['#9fae6b', 276, 78, 38, 22], ['#a5b36f', 100, 84, 58, 36], ['#8da760', 146, 166, 30, 46], ['#c8b27c', 436, 180, 30, 18], ['#eef1ee', 256, 252, 260, 14], ['#eef1ee', 256, 3, 260, 8]].forEach(([m, x, y, a, b]) => { g.fillStyle = m; for (let i = 0; i < 46; i++) { g.beginPath(); g.ellipse(x + (q() - .5) * a * 1.3, y + (q() - .5) * b * 1.3, a * .22 * (q() + .3), b * .24 * (q() + .3), q() * 3, 0, 7); g.fill(); } });
    g.strokeStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 42.7, 0); g.lineTo(i * 42.7, 256); g.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.SphereGeometry(.125, 34, 24), new T.MeshStandardMaterial({ map: t, roughness: .35 })); m.castShadow = true; return m;
  }
  function phongTv(o) {
    const F = vo({ L: o.L, mua: o.mua, tuong: '#efe3c4', chan: '#a9b48e', san: '#cfc3ae' }), lo = F.lo;
    [-3.6, -1.2, 1.2, 3.6].forEach((x, i) => { keSach(F, x, -7.74, 0, 2.22, 11 + i * 7); F.bong.push([x, -7.74, 2.2, .36, .8, 34]); lo.bo('nhua2', x, 2.34, -7.60, .62, .18, .015, '#f4f1e6', .004); tam(F, x, 2.43, -7.59, .58, .15, (g, W, H) => { g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f5a3f'; co(g, H * .74, 700); g.textAlign = 'center'; g.fillText(`Bài ${i + 1}`, W / 2, H * .77); }, { px: 400 }); });
    [-3.0, -5.4].forEach((z, i) => { keSach(F, -4.80, z, PI / 2, .72, 41 + i * 5); F.bong.push([-4.8, z, .36, .8, .8, 30]); });
    tieuDe(F, 'THƯ VIỆN TRƯỜNG EM', 2.92, 3.2, .36, '#2f5f48', '#f4e7c0');
    // bàn đọc
    const ban = (x, z) => { lo.bo('ban', x, .72, z, 2.1, .034, 1.1, GO, .010); [-.95, .95].forEach((a) => [-.46, .46].forEach((b) => lo.bo('ban', x + a, 0, z + b, .06, .72, .06, GO2, .006))); lo.hop('ban', x, .63, z + .44, 1.86, .09, .022, GO2); lo.hop('ban', x, .63, z - .44, 1.86, .09, .022, GO2); F.bong.push([x, z, 2.1, 1.1, .62, 60]); };
    ban(-2.0, -3.8); ban(2.1, -3.8); [-.6, .6].forEach((d) => { ghe(F, -2.0 + d, -2.94, d < 0 ? GO : '#d8a03c'); ghe(F, 2.1 + d, -2.94, GO); ghe(F, -2.0 + d, -4.72, GO, PI); ghe(F, 2.1 + d, -4.72, GO, PI); });
    nguoi(F, 'bim.a.vay.khong.kinh', -1.4, -4.66, { ngoi: .17, quay: 0, doc: 1 }); nguoi(F, 'ngan.b.dongphuc', 2.7, -4.66, { ngoi: .17, quay: .1, doc: 1 }); nguoi(F, 're.c.dongphuc.khong.khong.sach', 3.9, -6.9, { quay: PI - .5 });
    // Sổ tay câu sai: quyển vở mở, hai trang cong
    const sy = .757; lo.bo('vai', -2.0, sy, -3.8, .90, .010, .62, '#2f5b41', .004);
    const trang = (s, ve) => { const m = tam(F, 0, 0, 0, .425, .58, ve, { px: 900, nham: .9 }); m.geometry.dispose(); const g = new T.PlaneGeometry(.425, .58, 14, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = s < 0 ? (.2125 - p.getX(i)) / .425 : (p.getX(i) + .2125) / .425; p.setZ(i, .030 * Math.sin(Math.min(1, u * 1.9 + .12) * PI * .5) * (1 - u * .72) + .004); } g.computeVertexNormals(); m.geometry = g; m.rotation.set(-PI / 2, 0, 0); m.position.set(-2.0 + s * .2145, sy + .010, -3.8); m.castShadow = true; };
    const ke = (g, W, H, h) => { giay(g, W, H, '#f7f3e6', h); g.strokeStyle = '#b9cbd8'; g.lineWidth = W * .0022; for (let y = H * .16; y < H * .96; y += H * .046) { g.beginPath(); g.moveTo(W * .04, y); g.lineTo(W * .96, y); g.stroke(); } g.strokeStyle = '#d99a94'; g.beginPath(); g.moveTo(W * .10, 0); g.lineTo(W * .10, H); g.stroke(); };
    const the = (g, x, y, w, h, chu, dung, W) => { g.save(); g.shadowColor = 'rgba(40,30,15,.35)'; g.shadowBlur = W * .012; g.shadowOffsetY = W * .006; g.fillStyle = dung ? '#dcefe0' : '#fffdf6'; g.fillRect(x, y, w, h); g.restore(); g.fillStyle = dung ? '#1c6a3a' : '#26303a'; g.font = `600 ${W * .058}px ${chuTay}`; dong(g, chu, x + w * .06, y + h * .40, w * .88, W * .074); };
    trang(-1, (g, W, H) => { ke(g, W, H, 4); g.fillStyle = '#23633f'; g.font = `700 ${W * .088}px ${chuTay}`; g.fillText('Sổ tay câu sai', W * .13, H * .105); the(g, W * .13, H * .20, W * .78, H * .24, 'Thiết bị nào là thiết bị vào?', 0, W); the(g, W * .13, H * .52, W * .78, H * .24, 'Tệp .xlsx mở bằng phần mềm nào?', 0, W); });
    trang(1, (g, W, H) => { ke(g, W, H, 9); g.fillStyle = '#23633f'; g.font = `700 ${W * .075}px ${chuTay}`; g.fillText('Bài 1: Phần cứng', W * .13, H * .105); the(g, W * .13, H * .20, W * .78, H * .24, 'Đáp án: Bàn phím', 1, W); the(g, W * .13, H * .52, W * .78, H * .24, 'Ổ cứng lưu gì?', 0, W); });
    lo.hinh('son', new T.CylinderGeometry(.0045, .0045, .16, 7), S3.mt(-1.47, sy + .006, -3.72, PI / 2, 0, .5), '#d9a12e'); lo.bo('nhua2', -2.62, sy, -3.95, .075, .022, .035, '#f0eee6', .006);
    // bốn hộp ôn bằng bìa cứng, thẻ xếp bên trong
    ['Hôm nay', '1 ngày', '3 ngày', '7 ngày'].forEach((t, i) => {
      const x = 1.44 + i * .44, z = -3.92, m = ['#8e8676', '#3c6c92', '#4c7f5c', '#b9793a'][i], w = .38, d = .34, h = .20, e = .012; lo.bo('vai', x, sy, z, w, e, d, m, .003); [-1, 1].forEach((s) => { lo.bo('vai', x + s * (w / 2 - e / 2), sy, z, e, h, d, m, .003); lo.bo('vai', x, sy, z + s * (d / 2 - e / 2), w, h - (s > 0 ? .03 : 0), e, m, .003); });
      const q = S3.ngau(30 + i); for (let k = 0; k < [11, 8, 6, 4][i]; k++) lo.hop('vai', x + (q() - .5) * .01, sy + .012, z - .13 + k * .022, w - .05, .205 + q() * .02, .003, q() < .3 ? '#f0dfae' : '#f7f4ea', [-.10, 0, 0]);
      tam(F, x, sy + .085, z + d / 2 + .002, .32, .10, (g, W, H) => { g.fillStyle = '#f8f5ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#26303a'; co(g, H * .60, 700); g.textAlign = 'center'; g.fillText(t, W / 2, H * .70); }, { px: 700 });
    });
    // quầy thủ thư, quả địa cầu
    lo.bo('ban', 3.3, 1.02, -1.7, 2.06, .035, .70, GO, .010); lo.bo('ban', 3.3, 0, -1.40, 1.98, 1.02, .03, GO2, .006); [-1, 1].forEach((s) => lo.bo('ban', 3.3 + s * .98, 0, -1.7, .03, 1.02, .62, GO2, .006)); for (let i = 0; i < 4; i++) lo.bo('ban', 2.56 + i * .49, .14, -1.382, .42, .74, .012, GO, .006); F.bong.push([3.3, -1.7, 2.06, .7, .8, 36]); nguoi(F, null, 3.35, -2.25, { lon: 'thuthu', quay: -.35 });
    lo.bo('vai', 2.62, 1.055, -1.66, .32, .13, .24, '#a5763f', .006); lo.bo('son', 3.95, 1.055, -1.68, .24, .05, .17, '#31587a', .006); lo.bo('son', 3.96, 1.105, -1.69, .22, .035, .16, '#8f3b2f', .006);
    lo.tru('son', 1.13, .757, -3.44, .075, .06, .018, GO3, 22); lo.thanh('sat', [1.13, .77, -3.44], [1.13, .86, -3.44], .006, '#b8a15a', 8);
    const dc = quaDat(); dc.position.set(1.13, .985, -3.44); dc.rotation.set(.1, -2.1, .41); F.nhom.add(dc); lo.hinh('sat', new T.TorusGeometry(.140, .005, 8, 40, PI * 1.1), S3.mt(1.13, .985, -3.44, 0, 0, -PI / 2 - .2), '#b8a15a');
    khungGo(lo, 4.965, 1.96, -4.3, 1.7, .9, -PI / 2, '#a5763f', .04); tam(F, 4.94, 1.96, -4.3, 1.7, .9, (g, W, H) => { giay(g, W, H, '#f5efdd', 2); g.fillStyle = '#2f5a3f'; g.textAlign = 'center'; co(g, H * .20, 700); g.fillText('THƯ VIỆN', W / 2, H * .36); g.fillStyle = '#33302a'; co(g, H * .115, 500); g.fillText('Đọc và ôn trong yên lặng.', W / 2, H * .62); }, { ry: -PI / 2 });
    S3.chauCay(lo, -4.75, .99, -1.2, 97); S3.chauCay(lo, 4.7, 0, -5.9, 95); F.bong.push([4.7, -5.9, .36, .36]);
    return F;
  }

  // ══ PHÒNG TRUYỀN THỐNG ══
  function matTrong(g, W) {
    const c = W / 2, vong = (r, d) => { g.lineWidth = W * d; g.beginPath(); g.arc(c, c, W * r, 0, 7); g.stroke(); };
    g.fillStyle = '#7d6a40'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); g.strokeStyle = '#4a3d22'; [.47, .40, .385, .29, .275, .17, .155].forEach((r) => vong(r, .006));
    g.fillStyle = '#c2a868'; g.beginPath(); for (let i = 0; i < 28; i++) { const a = i * PI / 14, r = W * (i % 2 ? .045 : .145); g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill();
    g.fillStyle = '#43381f'; for (let i = 0; i < 18; i++) { const a = i * PI / 9; g.save(); g.translate(c + Math.cos(a) * W * .337, c + Math.sin(a) * W * .337); g.rotate(a + PI / 2); g.beginPath(); g.moveTo(-W * .045, 0); g.lineTo(-W * .01, -W * .012); g.lineTo(W * .045, -W * .004); g.lineTo(W * .008, W * .010); g.lineTo(-W * .012, W * .028); g.lineTo(-W * .008, W * .006); g.fill(); g.restore(); }
    for (let i = 0; i < 60; i++) { const a = i * PI / 30; g.fillRect(c + Math.cos(a) * W * .435 - 2, c + Math.sin(a) * W * .435 - 2, W * .009, W * .009); } for (let i = 0; i < 36; i++) { const a = i * PI / 18; g.beginPath(); g.arc(c + Math.cos(a) * W * .222, c + Math.sin(a) * W * .222, W * .013, 0, 7); g.stroke(); }
  }
  function phongTt(o) {
    const F = vo({ L: o.L, mua: o.mua, tuong: '#efe0bd', chan: '#9a6a45', san: '#cbbda6' }), lo = F.lo, v = o.vung, MAU = ['#2f6f9f', '#3f7f58', '#b9722e', '#74508a', '#a53a2e', '#2f807d', '#566575'];
    // thảm đỏ, viền vàng
    lo.hop('vai', 0, 0, -4.2, 3.6, .012, 6.8, '#8c2a20'); [-1, 1].forEach((s) => lo.hop('vai', s * 1.68, .0125, -4.2, .05, .002, 6.6, '#c79a45'));
    tieuDe(F, 'HÀNH TRÌNH IC3', 3.02, 5.6, .42, '#8c231b', '#f2cf72');
    const bang = (x, y, z, w, h, so, ten, mau, ry, toi) => {
      khungGo(lo, x, y, z, w, h, ry, toi ? '#4a2f1e' : '#8a5a34', .04); const k = .026;
      tam(F, x + Math.sin(ry || 0) * k, y, z + Math.cos(ry || 0) * k, w, h, (g, W, H) => {
        giay(g, W, H, toi ? '#2a2622' : '#f6f0df', so + 3); g.fillStyle = mau; g.fillRect(0, 0, W, H * .12);
        // phù hiệu tròn mạ đồng, số vùng
        const cx = W / 2, cy = H * .41, r = W * .25; g.fillStyle = '#8a6427'; g.beginPath(); g.arc(cx, cy + r * .05, r * 1.06, 0, 7); g.fill(); g.fillStyle = '#c39a4c'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.fillStyle = mau; g.beginPath(); g.arc(cx, cy, r * .80, 0, 7); g.fill(); g.fillStyle = '#fbf6e6'; g.textAlign = 'center'; co(g, r * 1.05, 700); g.fillText(so, cx, cy + r * .37);
        g.fillStyle = toi ? '#f3e6c2' : '#2b2721'; co(g, W * .094, 700); dong(g, ten, cx, H * .755, W * .90, W * .113);
      }, { ry, px: 420 });
    };
    v.slice(0, 7).forEach((r, i) => bang(-3.9 + i * 1.3, 1.86, -7.965, 1.12, 1.5, i + 1, r.name, MAU[i], 0)); bang(4.965, 1.86, -6.0, 1.3, 1.5, v.length + 1, 'Trùm cuối', '#b58a2e', -PI / 2, 1);
    // đèn rọi bảng
    for (let i = 0; i < 7; i++) { const x = -3.9 + i * 1.3; lo.thanh('sat', [x, 2.72, -7.97], [x, 2.76, -7.74], .007, '#b8a15a', 6); lo.hinh('sat', new T.CylinderGeometry(.018, .035, .10, 14), S3.mt(x, 2.74, -7.72, .9), '#b8a15a'); }
    // hai tủ kính: đế gỗ, kỷ vật
    const sao = (x, y, z, r) => { const g = new T.ExtrudeGeometry(S3.saoGeo(r), { depth: r * .20, bevelEnabled: true, bevelSize: r * .07, bevelThickness: r * .10, bevelSegments: 2 }); lo.hinh('sat', g, S3.mt(x, y, z, -.12), '#d8a53c'); lo.bo('ban', x, y - r - .035, z, r * 1.3, .035, r * .8, GO3, .004); };
    [-2.0, 2.0].forEach((x, k) => {
      const z = -4.2, W = 1.7, D = .72; lo.bo('ban', x, .06, z, W, .74, D, GO2, .010); lo.bo('ban', x, 0, z, W - .08, .06, D - .08, GO3, .004); [-1, 1].forEach((s) => lo.bo('ban', x + s * W / 4, .14, z + D / 2, W / 2 - .10, .56, .016, GO, .008)); lo.bo('ban', x, .80, z, W + .05, .035, D + .05, GO2, .010); lo.hop('vai', x, .835, z, W - .06, .006, D - .06, '#7a2a24'); F.bong.push([x, z, W, D, .85, 40]);
      const y = .842, t = y + .84; [-1, 1].forEach((a) => [-1, 1].forEach((b) => lo.bo('sat', x + a * (W / 2 - .012), y, z + b * (D / 2 - .012), .018, .84, .018, '#b7a06a', .003))); [-1, 1].forEach((b) => { lo.bo('sat', x, t, z + b * (D / 2 - .012), W, .018, .018, '#b7a06a', .003); lo.bo('sat', x + b * (W / 2 - .012), t, z, .018, .018, D, '#b7a06a', .003); lo.hop('kinhT', x, y, z + b * (D / 2 - .006), W - .04, .84, .004); lo.hop('kinhT', x + b * (W / 2 - .006), y, z, .004, .84, D - .04); }); lo.hop('kinhT', x, t + .012, z, W - .03, .004, D - .03);
      if (!k) [0, 1, 2].forEach((i) => sao(x - .58 + i * .25, y + .135, z + .05, .095));
      else [[-.55, 1], [-.28, .78]].forEach(([d, s]) => { // cúp thi đua
        lo.bo('ban', x + d, y, z + .02, .12 * s, .05 * s, .12 * s, GO3, .005); lo.hinh('sat', new T.LatheGeometry(V2([[.045, 0], [.012, .03], [.012, .10], [.055, .15], [.078, .23], [.082, .29], [.074, .29], [.066, .22], [.002, .16]], s), 28), S3.mt(x + d, y + .05 * s, z + .02), '#c99b3a'); [-1, 1].forEach((a) => lo.hinh('sat', new T.TorusGeometry(.040 * s, .006 * s, 8, 20), S3.mt(x + d + a * .095 * s, y + .27 * s, z + .02), '#c99b3a'));
      });
      // rương xu gỗ đai đồng, hé nắp; xu bên trong
      const rx = x + .44, rz = z; lo.bo('ban', rx, y, rz, .46, .20, .30, '#8c5730', .006); for (let i = 0; i < 2; i++) lo.bo('sat', rx + (i ? .14 : -.14), y - .001, rz, .035, .206, .308, '#a8873f', .003); lo.hinh('tron', new T.CylinderGeometry(.15, .15, .46, 22, 1, false, 0, PI), S3.mt(rx, y + .326, rz - .069, -1.0, 0, PI / 2), '#8c5730'); lo.bo('sat', rx, y + .13, rz + .152, .06, .07, .012, '#c9a24a', .004);
      const q = S3.ngau(60 + k); for (let i = 0; i < 40; i++) lo.hinh('sat', new T.CylinderGeometry(.020, .020, .004, 14), S3.mt(rx + (q() - .5) * .38, y + .200 + q() * .022, rz + .02 + (q() - .5) * .22, q() * .7, 0, q() * .7), '#d9ab42'); for (let i = 0; i < 5; i++) lo.hinh('sat', new T.CylinderGeometry(.020, .020, .004, 14), S3.mt(rx - .30 + q() * .05, y + .004 + i * .0045, rz + .20 + q() * .012), '#d9ab42');
      lo.bo('son', x - .02, y, z + .16, .20, .022, .15, '#6f2a2a', .004, [0, .3, 0]); // sổ lưu niệm
    });
    // trống đồng trên giá, giữa hai tủ
    { const x = 0, z = -6.6, m = '#8a7446'; lo.bo('ban', x, 0, z, 1.0, .40, .8, GO3, .012); F.bong.push([x, z, 1, .8, .8, 34]); lo.hinh('sat', new T.LatheGeometry(V2([[.40, 0], [.38, .04], [.30, .20], [.30, .30], [.37, .42], [.40, .50], [.40, .53], [0, .535]]), 48), S3.mt(x, .40, z), m); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .8; lo.hinh('sat', new T.TorusGeometry(.05, .010, 6, 16), S3.mt(x + Math.cos(a) * .35, .75, z + Math.sin(a) * .35, 0, -a), m); } tam(F, x, .937, z, .79, .79, matTrong, { px: 700, trong: true, nham: .45, rx: -PI / 2 }); }
    // cờ Tổ quốc trên cán, thầy giữ phòng
    { const x = 4.62, z = -5.0; lo.tru('ban', x, 0, z, .20, .16, .10, GO3, 24); lo.tru('sat', x, .1, z, .018, .015, 2.55, '#c9b36a', 12); lo.cau('sat', x, 2.70, z, .035, .05, .035, '#d3ab48'); const c = S3.laCo(1.35, .9); c.position.set(x - .02, 2.16, z + .66); c.rotation.y = -PI / 2; F.nhom.add(c); F.co.push(c); F.bong.push([x, z, .4, .4]); }
    nguoi(F, null, 3.4, -3.3, { lon: 'tt', quay: -.45 }); nguoi(F, 'duoi.a.aodai', -.95, -5.35, { quay: PI + .35 }); nguoi(F, 'dinh.c.dongphuc', .55, -5.2, { quay: PI - .3 });
    // cờ thi đua treo tường trái
    [-3.0, -5.4].forEach((z, i) => tam(F, -4.97, 2.0, z, .62, .86, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#a3241b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H * .80); g.lineTo(W / 2, H * .97); g.lineTo(0, H * .80); g.closePath(); g.fill(); g.strokeStyle = '#d8ab42'; g.lineWidth = W * .05; g.stroke(); g.fillStyle = '#f0cd68'; g.textAlign = 'center'; co(g, W * .11, 700); ['ĐƠN VỊ', 'TIÊN TIẾN', i ? 'XUẤT SẮC' : 'NĂM HỌC'].forEach((t, k) => g.fillText(t, W / 2, H * (.22 + k * .13))); }, { ry: PI / 2, trong: true, px: 400 }));
    S3.chauCay(lo, -4.5, 0, -7.35, 93); F.bong.push([-4.5, -7.35, .36, .36]);
    return F;
  }

  // ══ LỚP HỌC ══
  function bangDen(g, W, H) {
    const q = S3.ngau(12); g.fillStyle = '#23483a'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { g.globalAlpha = .018 + q() * .03; g.strokeStyle = '#e6efe6'; g.lineWidth = H * (.04 + q() * .09); g.beginPath(); const x = q() * W, y = q() * H; g.moveTo(x, y); g.quadraticCurveTo(x + W * .07, y - H * .10 * (q() - .5), x + W * (.08 + q() * .12), y + H * .08 * (q() - .5)); g.stroke(); } // vết lau bảng
    g.globalAlpha = .93; g.fillStyle = '#f3f2ea'; g.textAlign = 'center';
    const phan = (t, y, s) => { g.font = `400 ${s}px ${chuTay}`; g.fillText(t, W / 2, y); };
    phan('Mã phòng', H * .26, H * .13); g.font = `700 ${H * .33}px "Courier New", monospace`; g.fillText('4 H 7 K 9 M', W / 2, H * .60); g.strokeStyle = '#eec65c'; g.lineWidth = H * .012; g.beginPath(); g.moveTo(W * .27, H * .68); g.quadraticCurveTo(W * .5, H * .715, W * .73, H * .675); g.stroke(); phan('Không có số 0, 1 và chữ O, I, L', H * .85, H * .095);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9000; i++) { g.globalAlpha = .25 * q(); g.fillRect(q() * W, q() * H, 2, 2); } // hạt phấn
    g.globalCompositeOperation = 'destination-over'; g.globalAlpha = 1; g.fillStyle = '#23483a'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  }
  function phongLop(o) {
    const F = vo({ L: o.L, mua: o.mua, tuong: '#efdca4', chan: '#8fae97', san: '#d3c8b5' }), lo = F.lo;
    tieuDe(F, 'DẠY TỐT, HỌC TỐT', 3.06, 3.8, .34, '#a3241b', '#f4d27a');
    khungGo(lo, 0, 1.98, -7.965, 4.7, 1.6, 0, '#9a6a3e', .05); lo.bo('ban', 0, 1.10, -7.92, 4.7, .022, .11, '#9a6a3e', .005); [-1.4, -1.28, .9].forEach((x, i) => lo.hinh('vai', new T.CylinderGeometry(.006, .006, .07, 8), S3.mt(x, 1.13, -7.9, 0, i, PI / 2), ['#f4f2ea', '#f0c6b8', '#f4f2ea'][i])); lo.bo('vai', 1.6, 1.122, -7.91, .15, .05, .06, '#9a6a3e', .006); lo.bo('vai', -.4, 1.124, -7.89, .17, .03, .11, '#c9bfa8', .012);
    tam(F, 0, 1.98, -7.952, 4.7, 1.6, bangDen, { px: 300, nham: .88 }); dongHo(F, 3.4, 2.72, -7.98);
    // bục giảng, bàn cô, khăn trải và lọ hoa
    lo.bo('ban', 0, 0, -7.0, 7.6, .14, 1.5, '#a5754a', .012); F.bong.push([0, -7, 7.6, 1.5, .8, 34]);
    lo.bo('ban', -2.8, .14, -6.9, 1.46, .72, .60, GO2, .010); lo.bo('vai', -2.8, .855, -6.9, 1.56, .014, .70, '#e7e2d2', .006); lo.hop('vai', -2.8, .60, -6.555, 1.56, .262, .008, '#e7e2d2'); lo.hop('vai', -2.8, .60, -6.550, 1.56, .03, .008, '#a3473a'); lo.hop('vai', -2.8, .68, -6.550, 1.56, .012, .008, '#a3473a');
    lo.hinh('nhua2', new T.LatheGeometry(V2([[.035, 0], [.055, .05], [.050, .10], [.026, .15], [.034, .18]]), 22), S3.mt(-3.25, .869, -6.85), '#dfe6e6'); { const q = S3.ngau(19); for (let i = 0; i < 9; i++) { const a = q() * 6.28, r = .03 + q() * .07, h = 1.17 + q() * .09, x = -3.25 + Math.cos(a) * r, z = -6.85 + Math.sin(a) * r; lo.thanh('tron', [-3.25, 1.02, -6.85], [x, h, z], .003, '#5d7d42', 4); lo.cau('vai', x, h, z, .026, .022, .026, ['#b63a35', '#d98a94', '#e6c25a'][i % 3]); lo.cau('tron', (x - 3.25) / 2, h - .05, (z - 6.85) / 2, .03, .008, .014, '#5d7d42'); } }
    lo.bo('son', -2.55, .869, -6.88, .30, .03, .21, '#31587a', .004); lo.bo('son', -2.54, .899, -6.87, .28, .022, .20, '#b08a44', .004); nguoi(F, null, -1.75, -7.05, { lon: 'chunhiem', y: .14, quay: .25 });
    // năm điều Bác Hồ dạy, góc học tập
    const ap = (x, y, z, w, h, ry, ve) => { khungGo(lo, x, y, z, w, h, ry, '#a5763f', .03); tam(F, x + Math.sin(ry) * .024, y, z + Math.cos(ry) * .024, w, h, ve, { ry, px: 420 }); };
    ap(-3.55, 1.98, -7.965, 1.5, 1.15, 0, (g, W, H) => { giay(g, W, H, '#f5edd4', 6); g.fillStyle = '#a3241b'; g.fillRect(0, 0, W, H * .22); g.fillStyle = '#f4d27a'; g.textAlign = 'center'; co(g, H * .085, 700); g.fillText('5 ĐIỀU BÁC HỒ DẠY', W / 2, H * .10); g.fillText('THIẾU NIÊN, NHI ĐỒNG', W / 2, H * .19); g.fillStyle = '#3a2c1c'; g.textAlign = 'left'; ['1. Yêu Tổ quốc, yêu đồng bào.', '2. Học tập tốt, lao động tốt.', '3. Đoàn kết tốt, kỷ luật tốt.', '4. Giữ gìn vệ sinh thật tốt.', '5. Khiêm tốn, thật thà, dũng cảm.'].forEach((t, i) => { co(g, H * .068, 600); g.fillText(t, W * .06, H * (.36 + i * .135)); }); });
    ap(4.965, 1.9, -4.0, 1.9, 1.2, -PI / 2, (g, W, H) => { giay(g, W, H, '#dfe7d6', 9); g.fillStyle = '#2f5a3f'; g.textAlign = 'center'; co(g, H * .11, 700); g.fillText('GÓC HỌC TẬP', W / 2, H * .14); const q = S3.ngau(5); for (let i = 0; i < 8; i++) { const x = W * (.05 + (i % 4) * .235), y = H * (.22 + (i >> 2) * .37), w = W * .20, h = H * .32; g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((q() - .5) * .08); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = ['#fffdf4', '#fbf2d6', '#eef4fa'][i % 3]; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; g.strokeStyle = '#8ea1b5'; g.lineWidth = 1.5; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(-w * .4, -h * .30 + k * h * .095); g.lineTo(w * (.1 + q() * .3), -h * .30 + k * h * .095); g.stroke(); } g.fillStyle = '#b3261e'; g.font = `700 ${h * .2}px ${chuTay}`; g.fillText([10, 9, 10, 8][i % 4], w * .32, -h * .30); g.restore(); } });
    // bàn ghế liền nhau
    const hs = { '-5.6|-1': 'bob.a.vay', '-5.6|1': 'ngan.b.dongphuc', '-4|-1': 'bim.b.vay', '-4|1': 'dinh.c.dongphuc', '-2.4|1': 'duoi.a.vay.khong.kinh' }, hs2 = { '-5.6|1': 'xoan.c.dongphuc', '-4|-1': 're.a.dongphuc', '-2.4|1': 'ngan.c.theduc' };
    [-5.6, -4, -2.4].forEach((z, r) => [-2.3, 2.3].forEach((x) => {
      const em = r === 2 && x < 0, W = 1.56, s = x < 0 ? -1 : 1, q = S3.ngau(r * 7 + s + 20), a = hs[z + '|' + s], b = hs2[z + '|' + s];
      lo.bo('ban', x, .69, z, W, .030, .48, '#c08f5c', .008); lo.hop('ban', x, .50, z - .02, W - .10, .016, .36, GO2);
      [-1, 1].forEach((k) => { const cx = x + k * (W / 2 - .05); lo.bo('ban', cx, 0, z - .18, .045, .69, .05, GO2, .006); lo.bo('ban', cx, 0, z + .18, .045, .69, .05, GO2, .006); lo.bo('ban', cx, .10, z + .20, .04, .045, .62, GO2, .006); lo.bo('ban', cx, 0, z + .56, .045, .40, .22, GO2, .006); });
      lo.hop('ban', x, .48, z - .205, W - .10, .21, .014, GO2); lo.bo('ban', x, .40, z + .56, W, .028, .28, '#c08f5c', .008); F.bong.push([x, z, W, .48, .6, 40], [x, z + .56, W, .28, .6, 34]);
      if (a) nguoi(F, a, x - .36, z + .56, { ngoi: .19, quay: PI, go: 1 }); if (b) nguoi(F, b, x + .38, z + .56, { ngoi: .19, quay: PI + (q() - .5) * .5, go: 1 });
      if (!em) [-.36, .38].forEach((d, i) => { lo.bo('vai', x + d, .72, z + .02, .30, .010, .21, '#f4f1e6', .003, [0, (q() - .5) * .3, 0]); lo.hinh('son', new T.CylinderGeometry(.004, .004, .14, 6), S3.mt(x + d + .06, .735, z + .03, PI / 2, 0, .6 + q()), i ? '#1f4f9a' : '#26303a'); if (q() < .6) lo.bo('son', x + d + .22, .72, z - .12, .19, .03, .05, SACH[(r * 3 + i) % 10], .008); });
      // cặp sách treo cạnh bàn
      const cx = x + s * (W / 2 + .07); lo.bo('vai', cx, .22, z + .04, .12, .34, .30, ['#31587a', '#8f3b2f', '#4a3d5c'][r], .04); lo.bo('vai', cx + s * .066, .26, z + .04, .04, .17, .22, ['#27475f', '#743026', '#3a3049'][r], .015); [-.02, .09].forEach((k) => lo.thanh('vai', [cx, .55, z + k], [cx - s * .05, .70, z + k], .008, '#26303a', 5));
    }));
    // máy tính bảng của em trên giá
    const bx = -2.3, by = .72, bz = -2.46; lo.bo('nhua2', bx, by + .012, bz, .405, .272, .011, '#22252a', .006, [-.30, 0, 0]); lo.bo('nhua2', bx, by, bz - .03, .20, .13, .012, '#3a3f45', .005, [.42, 0, 0]);
    const vlm = manHinh(F, .385, .250, (g, W, H) => { g.fillStyle = '#f7f9fa'; g.fillRect(0, 0, W, H); g.fillStyle = '#a3372c'; g.fillRect(0, 0, W, H * .13); g.fillStyle = '#fff'; co(g, H * .075, 700); g.fillText('Vào lớp', W * .05, H * .092); const oNhap = (n, t, y) => { g.fillStyle = '#4b5866'; co(g, H * .066, 600); g.fillText(n, W * .07, y); g.strokeStyle = '#8e9dab'; g.lineWidth = H * .007; g.fillStyle = '#fff'; g.fillRect(W * .07, y + H * .028, W * .86, H * .125); g.strokeRect(W * .07, y + H * .028, W * .86, H * .125); g.fillStyle = '#1d2936'; co(g, H * .078, 600); g.fillText(t, W * .10, y + H * .115); }; oNhap('Họ và tên', 'Nguyễn Văn An', H * .23); oNhap('Mã phòng', '4H7K9M', H * .49); g.fillStyle = '#1f7a43'; g.fillRect(W * .07, H * .75, W * .86, H * .16); g.fillStyle = '#fff'; g.textAlign = 'center'; co(g, H * .085, 700); g.fillText('Vào phòng', W / 2, H * .86); });
    const mb = new T.Mesh(new T.PlaneGeometry(.385, .250), vlm); mb.position.set(bx, by + .012 + .136, bz); mb.rotation.x = -.30; mb.translateZ(.0062); F.nhom.add(mb);
    lo.bo('vai', bx + .50, by, -2.38, .30, .010, .21, '#f4f1e6', .003, [0, -.2, 0]); lo.bo('son', bx - .50, by, -2.44, .20, .035, .06, '#b08a44', .010); S3.chauCay(lo, 4.5, 0, -7.4, 93); F.bong.push([4.5, -7.4, .36, .36]);
    return F;
  }
  const DUNG = { tin: phongTin, tv: phongTv, tt: phongTt, lop: phongLop };

  // ══ VÒNG VẼ ══
  S3.phong = async function (o) {
    const P = S3.phuVe(), ren = P.ren, cv = P.cv; if (P.ban) throw new Error('bộ vẽ đang bận'); P.ban = true;
    const L = S3.sang(o.canh); S3.demNay = !!L.dem; let het = false, raf = 0, sc, F, env, tr, mt;
    const cam = new T.PerspectiveCamera(50, 1, .08, 120); let w = 0, h = 0, muc = 0, so = 0, tb = 0;
    function doCo() { w = o.khung.clientWidth; h = o.khung.clientHeight; if (!w || !h) return; ren.setPixelRatio([Math.min(1.5, global.devicePixelRatio || 1), 1, .75][muc]); ren.setSize(w, h, false); }
    function bo() {
      if (het) return; het = true; cancelAnimationFrame(raf); global.removeEventListener('resize', doCo); if (cv.parentNode) cv.parentNode.removeChild(cv); cv.className = '';
      if (sc) sc.traverse((m) => { if (m.geometry) m.geometry.dispose(); const k = m.material && (m.material.map || m.material.emissiveMap); if (k && k.isCanvasTexture && !m.material.alphaTest) k.dispose(); });
      if (F) F.nguoi.forEach((n) => n.bo()); if (tr) tr.bo(); if (env) env.dispose(); if (mt) mt.shadow.dispose(); ren.shadowMap.autoUpdate = true; P.ban = false;
    }
    function datCam() { const c = o.cam(), p = o.P(), t = o.tam(); cam.position.set(c[0] / 100, c[1] / 100, c[2] / 100); cam.rotation.set(-c[4] * PI / 180, -c[3] * PI / 180, 0, 'YXZ'); cam.aspect = w / h; cam.fov = 2 * Math.atan(h / 2 / p) * 180 / PI; cam.setViewOffset(w, h, (.5 - t[0]) * w, (.5 - t[1]) * h, w, h); }
    const moc = [performance.now()], ghi = () => moc.push(performance.now());
    try {
      const mua = o.canh ? o.canh.mua : 'he'; F = DUNG[o.id]({ L, mua, ctx: o.ctx || {}, vung: o.vung }); bongChan(F); ghi(); F.lo.xong(F.nhom); S3.xongLa(F.nhom, mua); ghi();
      sc = new T.Scene(); tr = S3.troi(ren, L, true); sc.background = tr.nen; sc.add(F.nhom);
      const xam = L.xam, dem = L.dem; mt = new T.DirectionalLight(dem ? '#8fb0e6' : xam ? '#e8eef0' : '#ffe6c0', dem ? .5 : xam ? 1.2 : 6.4); mt.castShadow = true; mt.shadow.mapSize.set(2048, 2048); Object.assign(mt.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 34 }); mt.shadow.bias = -.0003; mt.shadow.normalBias = .02; mt.shadow.radius = 3; mt.target.position.set(-.5, .4, -3.4); mt.position.set(-.5, .4, -3.4).add(new T.Vector3(-.80, .52, .30).normalize().multiplyScalar(17)); sc.add(mt, mt.target);
      const ban = new T.HemisphereLight(dem ? '#fff4e0' : '#eef3f6', '#b8a68c', dem ? .7 : 1.5); sc.add(ban); [[-2.6, -1.4], [2.6, -1.4], [-2.6, -5.4], [2.6, -5.4]].forEach(([x, z]) => { const p = new T.PointLight(dem ? '#fff0d8' : '#fff8ec', dem ? 9 : 3.4, 0, 2); p.position.set(x, CAO - .55, z); sc.add(p); });
      ghi(); await Promise.all(S3.cho); ghi(); if (het) return { dung: bo };
      // ánh sáng dội: chụp chính căn phòng từ giữa phòng rồi dùng làm ánh sáng môi trường
      ren.shadowMap.autoUpdate = true; const pm = new T.PMREMGenerator(ren), tho = new T.MeshLambertMaterial({ vertexColors: true }); sc.overrideMaterial = tho; F.nguoi.forEach((n) => { n.goc.visible = false; }); // một vật liệu thô là đủ, đỡ phải biên dịch lại mọi vật liệu
      env = pm.fromScene(sc, .02, .1, 100, { position: new T.Vector3(.2, 1.7, -3.0) }); pm.dispose(); tho.dispose(); sc.overrideMaterial = null; F.nguoi.forEach((n) => { n.goc.visible = true; }); sc.environment = env.texture; sc.environmentIntensity = dem ? .9 : 1.0; ban.intensity *= .42; ghi();
      F.nguoi.forEach((n) => { for (let i = 0; i < 30; i++) n.khung(.05); });
      doCo(); global.addEventListener('resize', doCo); datCam(); if (ren.compileAsync) await ren.compileAsync(sc, cam); if (het) return { dung: bo };
      ghi(); cv.className = 'tq-3d'; o.khung.insertBefore(cv, o.khung.firstChild);
    } catch (e) { bo(); throw e; }
    let t0 = performance.now(), t1 = 0, dem2 = 0, dau = true;
    const kh = (t) => {
      if (het) return; raf = requestAnimationFrame(kh); if (document.hidden || !w) { t0 = t; if (!w) doCo(); return; } const thuc = (t - t0) / 1000, dt = Math.max(0, Math.min(.05, thuc)); t0 = t; t1 += dt; dem2++;
      if (dem2 > 30 && thuc < .25) { tb += thuc; if (++so === 70) { const k = tb / so; so = 0; tb = 0; if (k > .032) { if (muc < 2) { muc++; doCo(); } else if (k > .065) { bo(); if (o.cham) o.cham(); return; } } } }
      if (!o.yen) { F.quat.forEach((q) => { q.rotation.y += dt * q.userData.v; }); F.nguoi.forEach((n) => n.khung(dt)); if (dem2 % 2) F.co.forEach((c) => S3.layCo(c, t1 * .35, .35)); } else if (dau) F.co.forEach((c) => S3.layCo(c, 1.1, .35));
      datCam(); ren.shadowMap.autoUpdate = false; if (dau || dem2 % 6 === 0) ren.shadowMap.needsUpdate = true; ren.toneMappingExposure = L.dem ? 1.1 : 1.2; ren.render(sc, cam); if (dau) { dau = false; if (o.sanSang) o.sanSang(); }
    };
    raf = requestAnimationFrame(kh);
    return { dung: bo, thongTin: () => ({ tam: ren.info.render.triangles, goi: ren.info.render.calls, muc, moc: moc.slice(1).map((m, i) => Math.round(m - moc[i])) }) };
  };
})(window);
