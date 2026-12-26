/* ============================================================
   js/arena/san3d/s3-dau.js — phần đầu và chất liệu của nhân vật 3D: hộp sọ, khuôn mặt, mắt vẽ anime dán lên mặt (chớp bằng đổi tranh), tóc từng lọn, da / tóc / vải.
   Nạp SAU s3-nen.js, TRƯỚC s3-nguoi.js (js/arena/arena-san.js tự thêm khi cần phần 'nguoi'). 0 mạng, 0 Firebase.
     S3.Dau.mat(da)            hình đầu theo hướng nhìn            S3.Dau.veMat(da, o)     tranh da mặt: má hồng, môi, lông mày
     S3.Dau.doiMat(da, o)      { goc, chop(k) } hai mắt, mí        S3.Dau.toc(g, L, o)     dựng tóc vào lưới người
     S3.Dau.vlNguoi, vlMat     vật liệu; thuộc tính đỉnh chat: 0 vải, 1 da, 2 tóc
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const PI = Math.PI, DY = 1.162, rad = PI / 180; // DY: độ cao tâm đầu
  const em = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const tronMau = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, t))).getHexString();
  const gs = (x, y, x0, y0, sx, sy) => Math.exp(-(((x - x0) / sx) ** 2) - (((y - y0) / sy) ** 2));
  const huong = (az, pol) => [Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)];
  const MX = .0335, MY = -.004, HAM = .22, HMU = 2.0, CAM = .111; // HAM, HMU, CAM: độ thon má, cằm học sinh (26/12, lần 2: mặt người thật, má bầu, cằm tròn nhỏ) // mắt: lệch ngang, độ cao so với tâm đầu, bán kính

  // ── Hộp sọ: trán tròn, má phính, cằm nhỏ, mũi tẹt nhẹ, hốc mắt ôm lấy nhãn cầu ──
  function matDau(x, y, z, lon) {
    const d = Math.max(0, -y), ham = lon ? 1 - .27 * Math.pow(d, 2.1) : 1 - HAM * Math.pow(d, HMU) + .045 * Math.sin(Math.min(1, d * 1.25) * PI); /* học sinh (26/12/2026): mặt anime thon, cằm nhọn V-line */
    let X = .0815 * x * ham, Y = (y > 0 ? .112 : lon ? .114 : CAM) * y, Z = .093 * z * (z < 0 ? 1.05 : 1 - .10 * d * d);
    if (z > 0) {
      const f = em(.12, .6, z);
      const mui = lon ? .80 : .70; /* người lớn: mũi cao hơn, má phẳng, cằm rõ; học sinh: mũi nhỏ thật, có sống mũi và cánh mũi */
      Z += f * (.0140 * mui * gs(X, Y, 0, -.030, .0088, .0085) + .0045 * mui * mui * (gs(X, Y, .0085, -.033, .005, .005) + gs(X, Y, -.0085, -.033, .005, .005)) + .0050 * mui * gs(X, Y, 0, -.012, .0075, .020) // mũi, cánh mũi, sống mũi
        - (lon ? .0030 : 0) * (gs(X, Y, MX * (lon ? 1 : 1.10), MY, lon ? .0172 : .0200, lon ? .0150 : .0230) + gs(X, Y, -MX * (lon ? 1 : 1.10), MY, lon ? .0172 : .0200, lon ? .0150 : .0230)) // hốc mắt: gần phẳng vì mắt vẽ dán lên mặt (26/12/2026)
        + .0030 * (gs(X, Y, .034, .026, .020, .008) + gs(X, Y, -.034, .026, .020, .008)) // gờ mày
        + (lon ? .0012 : .0024) * (gs(X, Y, .043, -.036, .018, .016) + gs(X, Y, -.043, -.036, .018, .016)) // má
        + (lon ? .35 : .42) * (.0042 * gs(X, Y, 0, -.0545, .015, .0045) + .0040 * gs(X, Y, 0, -.0630, .012, .0045) - .0022 * gs(X, Y, 0, -.0588, .020, .0018)) // hai môi, khe miệng (học sinh: gần phẳng, miệng là nét vẽ như anime)
        - .0022 * gs(X, Y, 0, -.071, .016, .005) + (lon ? .0072 * gs(X, Y, 0, -.085, .017, .012) : .0060 * gs(X, Y, 0, -.091, .015, .012))); // rãnh cằm, cằm (học sinh: chóp cằm nhỏ, nhọn)
    }
    return [X, Y, Z];
  }

  /** Tranh da mặt (1 khung 512): sắc da đổi theo vùng, má, chóp mũi ửng hồng, môi, lông mày. Mắt vẽ riêng (tranhMat) trên mảnh dán. */
  function veMat(da, o) {
    const W = 512, c = S3.khungVe(W, W), g = c.getContext('2d'), q = S3.ngau(o.hat || 5);
    const toi = tronMau(da, '#7a3422', .36), hong = tronMau(da, o.lon ? '#d8543f' : '#ea6a72', .50), sang = tronMau(da, '#fff1de', .40);
    const px = (x) => W / 2 + x / .2 * W, py = (y) => W / 2 - y / .26 * W;
    g.fillStyle = da; g.fillRect(0, 0, W, W);
    const vet = (x, y, rx, ry, m, a) => { g.save(); g.translate(px(x), py(y)); g.scale(rx / .2 * W, ry / .26 * W); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, m); r.addColorStop(.5, m + '80'); r.addColorStop(1, m + '00'); g.globalAlpha = a; g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    vet(0, .058, .058, .036, sang, .45); vet(0, -.012, .007, .024, sang, .35); vet(0, -.084, .020, .014, sang, .25);
    [-1, 1].forEach((s) => {
      vet(s * .050, -.036, .030, .022, hong, o.lon ? .26 : .70);  vet(s * .0082, -.0375, .0052, .0034, tronMau(da, '#4a1c12', .55), o.lon ? .30 : .18); /* lỗ mũi: học sinh thoáng nhẹ */
      vet(s * .078, -.02, .018, .07, toi, o.lon ? .22 : .10); vet(s * .024, -.057, .006, .008, toi, o.lon ? .28 : .10); vet(s * .011, -.014, .004, .018, toi, o.lon ? 0 : .12); /* hai bên sống mũi tối nhẹ: mũi có khối */
    });
    vet(0, -.029, .011, .009, hong, .34); vet(0, -.041, .014, .005, toi, o.lon ? .34 : .24); vet(0, -.072, .016, .004, toi, o.lon ? .30 : .16); vet(0, -.104, .05, .014, toi, o.lon ? .42 : .10); /* bóng cằm: học sinh nhạt (da nâu không còn sẫm như đeo khẩu trang) */
    for (let i = 0; i < (o.lon ? 420 : 120); i++) { g.globalAlpha = (o.lon ? .035 : .018) * q(); g.fillStyle = q() > .5 ? toi : sang; g.beginPath(); g.arc(q() * W, q() * W, 1 + q() * 2.4, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.lineCap = 'round';
    // lông mày: bản dày, nhiều sợi đi theo chiều mày
    const my = o.bac ? '#8d8880' : '#21140f';
    if (!o.lon) [-1, 1].forEach((s) => { g.globalAlpha = .40; g.strokeStyle = tronMau(my, da, .25); g.lineWidth = o.nu ? 6 : 8; g.beginPath(); g.moveTo(px(s * .0160), py(.0252)); g.quadraticCurveTo(px(s * .0340), py(.0322), px(s * .0545), py(.0260)); g.stroke(); g.globalAlpha = 1; }); /* học sinh (26/12/2026): nền mày mềm, sợi vẽ đè bên dưới cho giống mày thật */
    [-1, 1].forEach((s) => {
      for (let i = 0; i < 46; i++) { const t = i / 45, day = (o.lon ? (o.nu ? 2.6 : 4.2) : (o.nu ? 1.7 : 2.4)) * (1 - Math.pow(Math.abs(t - .35) / .75, 2)); for (let k = -1; k <= 1; k++) { const bx = px(s * (.0150 + t * .0365)), by = py((o.lon ? .0290 : .0262) + Math.sin(t * 2.3) * .0062 - t * .0040) + k * day * .8; g.globalAlpha = (o.lon ? .55 : .42) * (1 - .5 * Math.abs(k)) * (t > .85 ? (1 - t) / .15 : 1); g.strokeStyle = my; g.lineWidth = 1.7; g.beginPath(); g.moveTo(bx, by + 1.2); g.lineTo(bx + s * 7, by - 2.4 + t * 5); g.stroke(); } }
    });
    g.globalAlpha = 1;
    // miệng: nét cười mỉm
    const mw = px(o.lon ? .0185 : .0175) - px(0), mx = px(0), m0 = py(-.0588);
    { const moi = tronMau(da, o.lon ? '#b8524a' : '#d8505c', o.lon ? .50 : .72), my2 = py(-.0548), md = py(-.0632);
      g.fillStyle = moi; g.globalAlpha = .95; g.beginPath(); g.moveTo(mx - mw * 1.05, m0); g.bezierCurveTo(mx - mw * .6, my2 - 2, mx - mw * .22, my2 - 5, mx, my2 - 1); g.bezierCurveTo(mx + mw * .22, my2 - 5, mx + mw * .6, my2 - 2, mx + mw * 1.05, m0); g.closePath(); g.fill(); /* môi trên: hình cánh cung nhỏ */
      g.beginPath(); g.moveTo(mx - mw * .95, m0); g.bezierCurveTo(mx - mw * .55, md + 2, mx + mw * .55, md + 2, mx + mw * .95, m0); g.closePath(); g.fill();
      g.globalAlpha = .30; g.fillStyle = '#fff2ee'; g.beginPath(); g.ellipse(mx, (m0 + md) / 2 + 1, mw * .32, 2.2, 0, 0, 7); g.fill(); /* ánh môi dưới */
      g.globalAlpha = .75; g.strokeStyle = tronMau(da, '#6e2620', .62); g.lineWidth = 2.2; g.beginPath(); g.moveTo(mx - mw * 1.12, m0 - 5); g.quadraticCurveTo(mx, m0 + 4, mx + mw * 1.12, m0 - 5); g.stroke(); g.globalAlpha = .35; [-1, 1].forEach((s) => { g.beginPath(); g.arc(mx + s * mw * 1.16, m0 - 6, 2.4, 0, 7); g.fillStyle = tronMau(da, '#7a3a30', .4); g.fill(); }); g.globalAlpha = 1; } /* 26/12/2026: môi hồng có khối, khoé hơi cong lên: mỉm cười hiền */
    if (o.gia) { g.globalAlpha = .40; g.strokeStyle = toi; g.lineWidth = 2.6; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(px(s * .018), py(-.034)); g.quadraticCurveTo(px(s * .034), py(-.050), px(s * .031), py(-.068)); g.stroke(); [0, 1, 2].forEach((k) => { g.beginPath(); g.moveTo(px(s * .058), py(MY + .006 - k * .005)); g.lineTo(px(s * .067), py(MY + .012 - k * .010)); g.stroke(); }); }); [.058, .068].forEach((y) => { g.beginPath(); g.moveTo(px(-.036), py(y)); g.quadraticCurveTo(px(0), py(y + .004), px(.036), py(y)); g.stroke(); }); g.globalAlpha = 1; }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  // ── Mắt (26/12/2026, làm lại): vẽ phẳng kiểu anime, dán sát da mặt như mô hình game anime. Không còn nhãn cầu lồi, mí 3D: hết nhìn trợn, lồi như búp bê ──
  const EX = .0360, EY = -.0035, SZ = .066, KX = 512; /* tâm mắt, cạnh ô tranh một mắt (đơn vị đầu), cạnh tranh px */
  const KIEU_MAT = { /* hw nửa bề ngang, tr đỉnh mí trên, du mép mí dưới, ix iy bán kính tròng, ca nâng khoé ngoài, mi bản mi trên, canh: có đuôi mi */
    /* 26/12/2026: mắt người thật mà dễ thương: hạnh nhân, tròng tròn nâu đen to vừa, mi trên che nhẹ đỉnh tròng (mắt hiền, không trợn), nét mi mảnh */
    nu: { hw: .0212, tr: .0184, du: -.0118, ix: .0120, iy: .0122, ca: .0014, mi: 11, canh: 1 },
    nam: { hw: .0204, tr: .0166, du: -.0110, ix: .0114, iy: .0116, ca: .0018, mi: 10, canh: 0 },
    lonnu: { hw: .0182, tr: .0136, du: -.0094, ix: .0094, iy: .0096, ca: .0012, mi: 8, canh: 1 },
    lonnam: { hw: .0178, tr: .0120, du: -.0086, ix: .0090, iy: .0092, ca: .0016, mi: 7, canh: 0 },
  };
  const anhMat = {}, vlMatVe = {};
  /** Tranh một mắt (khoé ngoài bên phải, mắt trái lật gương). kh: 0 mở, 1 khép hờ, 2 nhắm. */
  function tranhMat(kieu, kh) {
    const key = kieu + kh; if (anhMat[key]) return anhMat[key];
    const K = KIEU_MAT[kieu], c = S3.khungVe(KX, KX), g = c.getContext('2d'), P = KX / SZ;
    const X = (x) => KX / 2 + x * P, Y = (y) => KX / 2 - y * P;
    g.clearRect(0, 0, KX, KX); g.lineCap = 'round'; g.lineJoin = 'round';
    const mep = '#1d110c';
    const tr = kh === 0 ? K.tr : K.du + (K.tr - K.du) * .38, I = [-K.hw, -.0006], O = [K.hw, K.ca];
    /* mép mí trên, mí dưới: đường cong bậc ba qua khoé trong I, khoé ngoài O */
    const tren = [I, [-K.hw * .52, tr * 1.04], [K.hw * .50, tr * 1.10], O], duoi = [O, [K.hw * .62, K.du * 1.02], [-K.hw * .45, K.du * .92], I];
    const bez = (B, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * B[0][k] + 3 * u * u * t * B[1][k] + 3 * u * t * t * B[2][k] + t * t * t * B[3][k]); };
    const duong = (B) => { g.moveTo(X(B[0][0]), Y(B[0][1])); g.bezierCurveTo(X(B[1][0]), Y(B[1][1]), X(B[2][0]), Y(B[2][1]), X(B[3][0]), Y(B[3][1])); };
    const day = (B, w0, w1, lech) => { /* nét mực đổi bề dày dọc đường cong, dày về phía khoé ngoài; lech: phần nằm dưới đường cong */ const n = 40, A = [], Bn = [], h = lech === undefined ? .3 : lech;
      for (let i = 0; i <= n; i++) { const t = i / n, p = bez(B, t), q2 = bez(B, Math.min(1, t + .01)), q1 = bez(B, Math.max(0, t - .01)), dx = q2[0] - q1[0], dy = q2[1] - q1[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        const w = (w0 + (w1 - w0) * Math.pow(t, 1.4)) * Math.min(1, t * 6 + .25) * Math.min(1, (1 - t) * 10 + .30);
        A.push([X(p[0]) + nx * w * (1 - h), Y(p[1]) - ny * w * (1 - h)]); Bn.push([X(p[0]) - nx * w * h, Y(p[1]) + ny * w * h]); }
      g.beginPath(); A.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); for (let i = Bn.length - 1; i >= 0; i--) g.lineTo(Bn[i][0], Bn[i][1]); g.closePath(); g.fill(); };
    if (kh < 2) {
      /* khe mắt: lòng trắng, bóng mí đổ xuống, tròng bầu dục */
      g.save(); g.beginPath(); duong(tren); g.bezierCurveTo(X(duoi[1][0]), Y(duoi[1][1]), X(duoi[2][0]), Y(duoi[2][1]), X(I[0]), Y(I[1])); g.closePath(); g.clip();
      g.fillStyle = '#f5f0ea'; g.fillRect(0, 0, KX, KX);
      { const lt = g.createRadialGradient(X(0), Y(.001), K.hw * P * .35, X(0), Y(.001), K.hw * P * 1.05); lt.addColorStop(0, 'rgba(190,150,140,0)'); lt.addColorStop(1, 'rgba(190,150,140,.55)'); g.fillStyle = lt; g.fillRect(0, 0, KX, KX); } /* lòng trắng tròn khối: tối dần về hai khoé như nhãn cầu thật */
      const cx = X(-.0004), cy = Y(.80 * tr + .0012 - K.iy), rx = K.ix * P, ry = K.iy * P; /* đỉnh tròng nấp dưới mí trên một chút */
      const tg = g.createRadialGradient(cx, cy, rx * .30, cx, cy, rx); tg.addColorStop(0, '#2a160c'); tg.addColorStop(.42, '#5a3420'); tg.addColorStop(.78, '#46281a'); tg.addColorStop(1, '#1e100a');
      g.fillStyle = tg; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(150,100,62,.30)'; g.lineWidth = 1.4; for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * rx * .42, cy + Math.sin(a) * ry * .42); g.lineTo(cx + Math.cos(a + .08) * rx * .82, cy + Math.sin(a + .08) * ry * .82); g.stroke(); } /* vân tròng mảnh */
      g.fillStyle = 'rgba(16,8,4,.95)'; g.beginPath(); g.ellipse(cx, cy, rx * .36, ry * .36, 0, 0, 7); g.fill(); /* con ngươi tròn */
      g.fillStyle = 'rgba(196,140,92,.30)'; g.beginPath(); g.ellipse(cx, cy + ry * .52, rx * .58, ry * .26, 0, 0, 7); g.fill(); /* đáy tròng hứng sáng, nâu ấm */
      const bg = g.createLinearGradient(0, Y(tr * 1.06), 0, Y(tr * 1.06) + ry * .85); bg.addColorStop(0, 'rgba(80,52,52,.48)'); bg.addColorStop(1, 'rgba(80,52,52,0)'); g.fillStyle = bg; g.fillRect(0, 0, KX, KX); /* bóng mi trên đổ xuống */
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx + rx * .30, cy - ry * .34, rx * .20, ry * .19, 0, 0, 7); g.fill(); /* đốm sáng (cửa sổ phản chiếu) */
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(cx - rx * .30, cy + ry * .30, rx * .08, ry * .08, 0, 0, 7); g.fill(); /* đốm sáng nhỏ */
      g.restore();
      /* mí dưới: nét mảnh chỉ ở nửa ngoài */
      g.strokeStyle = 'rgba(90,50,40,.42)'; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i <= 20; i++) { const p = bez(duoi, i / 20 * .5); g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1])); } g.stroke();
      /* mi trên: bản mực dày, thon về khoé trong */
      g.fillStyle = mep; day(tren, K.mi * .45 + 2, K.mi * (K.canh ? 1.5 : 1.25), .22);
      if (K.canh) { g.beginPath(); g.moveTo(X(O[0] - .0030), Y(O[1] + .0030)); g.quadraticCurveTo(X(O[0] + .0028), Y(O[1] + .0020), X(O[0] + .0046), Y(O[1] + .0046)); g.quadraticCurveTo(X(O[0] + .0012), Y(O[1] - .0004), X(O[0] - .0010), Y(O[1] - .0010)); g.closePath(); g.fill(); } /* đuôi mi hất nhẹ */
      else { g.beginPath(); g.moveTo(X(O[0] - .0024), Y(O[1] + .0022)); g.quadraticCurveTo(X(O[0] + .0018), Y(O[1] + .0012), X(O[0] + .0022), Y(O[1] - .0004)); g.lineTo(X(O[0] - .0008), Y(O[1] - .0010)); g.closePath(); g.fill(); }
      if (kh === 0) { /* nếp mí đôi */ g.strokeStyle = 'rgba(110,60,46,.62)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) { const t = .22 + i / 20 * .66, p = bez(tren, t); g[i ? 'lineTo' : 'moveTo'](X(p[0] + .0006), Y(p[1] + .0040 + .0010 * Math.sin(t * PI))); } g.stroke(); }
    } else {
      /* nhắm: một nét cong xuống, thon hai đầu */
      const nham = [I, [-K.hw * .45, K.du * .40], [K.hw * .45, K.du * .42], [O[0], O[1] - .0010]];
      g.fillStyle = mep; day(nham, 6, K.mi * 1.10, .5);
      if (K.canh) { g.beginPath(); g.moveTo(X(O[0] - .0020), Y(O[1] - .0004)); g.quadraticCurveTo(X(O[0] + .0024), Y(O[1] + .0004), X(O[0] + .0036), Y(O[1] + .0030)); g.lineTo(X(O[0] - .0006), Y(O[1] - .0022)); g.closePath(); g.fill(); }
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return (anhMat[key] = t);
  }
  const khoMat = {};
  /** Hai mảnh da mỏng phủ đúng chỗ mắt, uốn theo mặt; tranh mắt dán lên. */
  function manhMat(lon) {
    if (khoMat[lon]) return khoMat[lon]; const p = [], u = [], c = [], ix = [], na = 26, np = 22;
    [-1, 1].forEach((s) => { const g0 = p.length / 3;
      for (let j = 0; j <= np; j++) for (let i = 0; i <= na; i++) {
        const az = s * (.04 + i / na * 1.0), pol = 1.30 + j / np * .62, d = huong(az, pol), q = matDau(d[0], d[1], d[2], lon);
        p.push(q[0] + d[0] * .0007, q[1] + DY + d[1] * .0007, q[2] + .006 + d[2] * .0007); u.push(.5 + s * (q[0] - s * EX) / SZ, .5 + (q[1] - EY) / SZ); c.push(1, 1, 1);
      }
      for (let j = 0; j < np; j++) for (let i = 0; i < na; i++) { const a = g0 + j * (na + 1) + i, b = a + na + 1; if (s > 0) ix.push(a, a + 1, b + 1, a, b + 1, b); else ix.push(a, b + 1, a + 1, a, b, b + 1); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return (khoMat[lon] = g);
  }
  function vlMatVeOf(kieu, kh) {
    const key = kieu + kh; if (vlMatVe[key]) return vlMatVe[key];
    const m = vlMat(tranhMat(kieu, kh)); m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.emissiveIntensity = .18; m.side = T.DoubleSide;
    return (vlMatVe[key] = m);
  }
  function doiMat(da, o) {
    const kieu = (o.lon ? 'lon' : '') + (o.nu ? 'nu' : 'nam'), goc = new T.Group(), v = [0, 1, 2].map((k) => vlMatVeOf(kieu, k));
    const m = new T.Mesh(manhMat(!!o.lon), v[0]); m.renderOrder = 2; m.receiveShadow = true; goc.add(m);
    return { goc, chop: (k) => { m.material = v[k < .3 ? 0 : k < .8 ? 1 : 2]; } };
  }

  // ── Vật liệu: một lưới, ba chất. Da có ánh hồng ở ranh sáng tối, tóc có vòng sáng theo sợi, vải có nếp và lông tơ ở rìa ──
  const DINH = (s, chatCung) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${chatCung ? '' : 'attribute float chat;'} varying float vCh; varying vec3 vBd;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvCh=${chatCung || 'chat'}; vBd=position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vCh; varying vec3 vBd;
      float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
      float nep(vec3 p){ float a=p.x*11.+p.z*8., w=n2(vec2(a,p.y*7.))*2.2; return n2(vec2(a*.9+w,p.y*21.+w*1.6))*.62+n2(vec2(a*2.1-w,p.y*39.+3.))*.24; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float laToc=smoothstep(1.4,1.6,vCh), laDa=smoothstep(.4,.6,vCh)*(1.-laToc), laVai=1.-smoothstep(.4,.6,vCh);
      float goc0=atan(vBd.x,vBd.z), min0=laToc*(1.-smoothstep(.12,.55,fwidth(vBd.x*380.)+fwidth(vBd.z*380.))); float soiT=mix(.5,n2(vec2(goc0*34.,vBd.y*7.)),min0*.85); /* tóc anime (26/12/2026): mảng trơn, bớt nhiễu sợi */
      { float cao=laVai*nep(vBd)*.0045; /* nếp vải nhẹ lại khi tô cel (26/12/2026), không loang */ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec2 dh=vec2(dFdx(cao),dFdy(cao)); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2); normal=normalize(abs(dt)*normal-gr*faceDirection); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,vCh>1.5?.50:.52,step(.5,vCh));')
      .replace('#include <opaque_fragment>', `{ vec3 V=normalize(vViewPosition); float nv=clamp(dot(normal,V),0.,1.), ven=pow(1.-nv,3.); vec3 xq=reflectedLight.indirectDiffuse;
      #if NUM_DIR_LIGHTS > 0
      { /* cel shading (26/12/2026, theo video mẫu người dùng gửi): ánh nắng chia hai mảng sáng / tối, ranh gọn; mảng tối có màu riêng
           (da ngả hồng cam, vải ngả lam tím, tóc ngả lam) thay vì xám đục. Bóng đổ vẫn giữ (đã nằm trong directDiffuse). */
        vec3 Lc0=directionalLights[0].color; float r0=dot(reflectedLight.directDiffuse,vec3(.33))/max(.0005,dot(diffuseColor.rgb*Lc0,vec3(.33)))*PI;
        float sang0=mix(smoothstep(-.02,.92,r0),smoothstep(-.20,.64,r0),laDa); /* 26/12/2026 (nhìn như người thật, dễ thương): sáng chuyển mềm như phim hoạt hình 3D, không chia mảng cel; da quấn sáng rộng như da thật xuyên sáng */ /* da: ngưỡng thấp, mép mềm → mặt sáng sạch, chỉ phía khuất mới tối (như mặt nhân vật hoạt hình) */ /* 2 bậc + một vệt sáng nhỏ ở chỗ hứng nắng thẳng */
        #ifdef MAT_MAT
        sang0=mix(.64,1.,sang0); /* mặt (26/12/2026): gần như luôn sáng như mặt nhân vật anime, chỉ tối nhẹ khi đứng trong bóng */
        #endif
        vec3 nhuom=laDa*vec3(1.08,.84,.80)+laVai*vec3(.93,.95,1.05)+laToc*vec3(.90,.93,1.07);
        vec3 toi0=xq*mix(nhuom,vec3(1.),sang0)*1.05, nang0=diffuseColor.rgb*Lc0*RECIPROCAL_PI*.92*sang0;
        outgoingLight=toi0+nang0+reflectedLight.directSpecular*.55+reflectedLight.indirectSpecular*.6+totalEmissiveRadiance;
      }
      #endif
      outgoingLight+=xq*ven*(laDa*vec3(.75,.42,.32)+laVai*.42+laToc*.22);
      { float sk=clamp(dot(xq,vec3(.33))*2.2,0.,1.); outgoingLight+=sk*pow(1.-nv,2.4)*(laDa*vec3(.26,.18,.15)+laVai*vec3(.15,.17,.21)+laToc*vec3(.035,.04,.05)); } /* viền sáng mềm quanh dáng người (26/12/2026): tách khỏi nền như ảnh hoạt hình 3D; theo sáng trời nên ban đêm dịu */
      #if NUM_DIR_LIGHTS > 0
        vec3 Ld=directionalLights[0].direction, Lc=directionalLights[0].color; float nl=dot(normal,Ld), co=smoothstep(.0,.10,dot(reflectedLight.directDiffuse,vec3(.33))/max(.001,dot(diffuseColor.rgb*Lc,vec3(.33))));
        outgoingLight+=laDa*diffuseColor.rgb*Lc*vec3(.13,.030,.014)*smoothstep(-.45,.10,nl)*(1.-smoothstep(.10,.75,nl));
        vec3 truc=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), t0=normalize(truc-normal*dot(truc,normal)+1e-4), H=normalize(Ld+V);
        float a1=dot(normalize(t0+normal*(soiT-.5)*.42),H), a2=dot(normalize(t0+normal*((soiT-.5)*.5-.18)),H);
        outgoingLight+=laToc*co*Lc*(vec3(.075,.070,.066)*pow(max(0.,1.-a1*a1),36.)+vec3(.020,.013,.007)*pow(max(0.,1.-a2*a2),14.))*smoothstep(-.1,.5,nl); /* vòng bóng tóc: dải sáng gọn kiểu hoạt hình (26/12/2026) */
      #endif
      }\n#include <opaque_fragment>`); };
  let mNg = null;
  function vlNguoi() { if (!mNg) { mNg = new T.MeshStandardMaterial({ roughness: .84, vertexColors: true, side: T.DoubleSide }); mNg.onBeforeCompile = (s) => DINH(s); mNg.customProgramCacheKey = () => 's3nguoi4'; } return mNg; }
  function vlMat(map) { const m = new T.MeshStandardMaterial({ map, roughness: .52, vertexColors: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .16 }); /* mặt tự sáng nhẹ: cảnh đêm, góc khuất vẫn thấy rõ nét mặt, không tối sầm */ m.onBeforeCompile = (s) => { DINH(s, '1.'); s.fragmentShader = '#define MAT_MAT\n' + s.fragmentShader; }; m.customProgramCacheKey = () => 's3mat5'; return m; }

  // ══ TÓC ══ lớp nền ôm sọ, rồi từng lọn dày có ngọn nhọn xếp chồng lên
  const NEN = { dinh: [57, 66, 104, .0080], ngan: [58, 68, 120, .0125], re: [56, 69, 120, .0130], xoan: [60, 70, 112, .0140], bob: [58, 88, 116, .0130], bim: [57, 80, 138, .0105], duoi: [55, 77, 138, .0100], dai: [58, 88, 114, .0130] };
  function toc(g, L, o) {
    const k = L.toc, K0 = NEN[k] || NEN.ngan, q = S3.ngau((o.hat || 3) * 31 + 5), non = o.non, mau0 = o.mau, B = o.B, lon = o.lon;
    g.loai = 2;
    const mau = (u, v, l) => { const s = Math.sin(u * 57 + (l || 0) * 9) * .5 + Math.sin(u * 23 + 2) * .5; return tronMau(tronMau(mau0, '#5a3a28', .06 + s * (lon ? .05 : .012) + (l || 0) * (lon ? .12 : .04)), v < .5 ? '#000000' : '#c89a6e', v < .5 ? .16 * (1 - v * 2) : .10 * (v * 2 - 1)); }; /* chân tóc sẫm, ngọn hơi nhạt như tóc thật */
    const bien = (az) => { const a = Math.abs(az), t1 = em(.55, 1.15, a), t2 = em(1.20, 1.80, a); let p = K0[0] + (K0[1] - K0[0]) * t1; p += (K0[2] - p) * t2; if (k === 'dinh' || k === 're') p += 1.6 * Math.sin(az * 31); return p * rad; };
    // điểm trên da đầu theo hướng (az, pol), nhô ra h
    const tren = (az, pol, h) => { const d = huong(az, pol), p = matDau(d[0], d[1], d[2] > 0 ? d[2] * .999 : d[2], false); return [p[0] + d[0] * h, p[1] + DY + d[1] * h, p[2] + .006 + d[2] * h]; };
    g.mat(60, 16, true, (u, v) => { let az = u * PI * 2; if (az > PI) az -= PI * 2; const pol = Math.max(.001, v * bien(az)); let day = K0[3] * (1 - .80 * Math.pow(v, 4)); if (non) day *= .42; return tren(az, pol, day); }, B.dau, (u, v) => tronMau(mau(u, v), '#000000', .22));
    /** Lọn theo đường P(t) trên sọ: bản rộng w, dày d, phình ở giữa rồi vuốt nhọn. */
    const lonToc = (P, N, w, d, ww, l, nv, goc) => { const M = nv || 8, C = [], X = [], Y = []; for (let i = 0; i <= M; i++) { C.push(P(i / M)); Y.push(N(i / M)); }
      for (let i = 0; i <= M; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(M, i + 1)], t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), n = new T.Vector3(...Y[i]); X.push(t.cross(n).normalize()); }
      const be = (t) => Math.max(.02, (goc === undefined ? .55 : goc) + (1 - (goc === undefined ? .55 : goc)) * em(0, .35, t)) * (.50 + .50 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), .75)) * Math.sqrt(1 - .85 * em(.9, 1, t)); /* ngọn tóc cắt bằng, mềm như tóc thật, không nhọn hoắt */
      g.mat(8, M, true, (u, v) => { const i = Math.round(v * M), a = u * PI * 2, b = be(v), x = X[i], n = Y[i]; const s = Math.cos(a) * w * b, h = Math.sin(a) * d * (.35 + .65 * b); return [C[i][0] + x.x * s + n[0] * h, C[i][1] + x.y * s + n[1] * h, C[i][2] + x.z * s + n[2] * h]; }, ww, (u, v) => mau(u + l, v, l)); };
    /** Lọn đi từ (az0, pol0) tới (az1, pol1) (độ), ngọn vểnh ra venh. */
    const vuot = (a0, p0, a1, p1, w, d, venh, day) => { const l = q(), D = (t) => [(a0 + (a1 - a0) * (t * t * .45 + t * .55)) * rad, (p0 + (p1 - p0) * t) * rad]; lonToc((t) => { const e = D(t); return tren(e[0], e[1], (day === undefined ? K0[3] : day) + venh * t * t * t); }, (t) => huong(...D(t)), w, d, B.dau, l); };
    const xoay = non ? 0 : 1;
    if (xoay) {
      if (k === 'dinh') { // tóc ngắn dựng: lọn nhỏ toả từ xoáy, hàng trước vểnh lên
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 360 + q() * 8, tr = Math.cos(a * rad); vuot(a, 8 + q() * 10, a + 14, (tr > .3 ? 44 : 60) + q() * 10, .0125, .0062, tr > .3 ? .005 + q() * .004 : .002 + q() * .002); }
        for (let i = 0; i < 15; i++) { const a = -66 + i * 9.4 + q() * 4; vuot(a - 8, 34 + q() * 6, a + 8, 60 + q() * 5, .0098, .0060, .007 + q() * .005); }
        for (let i = 0; i < 20; i++) { const a = 74 + i * 11 + q() * 4; vuot(a, 46, a + 4, 74 + 24 * Math.max(0, -Math.cos(a * rad)) + q() * 6, .0125, .0050, .002, .006); }
      } else if (k === 'ngan' || k === 'xoan') {
        if (k === 'ngan') { for (let i = 0; i < 20; i++) { const a = i * 18 + q() * 8; vuot(a, 5, a + 22, 60, .0190, .0066, .001); }
          for (let i = 0; i < 9; i++) { const a = -46 + i * 11.5; vuot(a - 20, 16 + q() * 6, a + 5 + q() * 5, 65 + q() * 7 - Math.abs(i - 4) * .4, .0150, .0066, .006); }
          for (let i = 0; i < 18; i++) { const a = 62 + i * 14 + q() * 5; vuot(a, 40, a + 4, 84 + 26 * Math.max(0, -Math.cos(a * rad)) + q() * 5, .0160, .0056, .002, .010); } }
        else for (let i = 0; i < 185; i++) { const y = 1 - i / 185 * 1.42, a = i * 2.39996, az = Math.atan2(Math.sin(a), Math.cos(a)), pol = Math.acos(Math.max(-1, y)); if (pol > bien(az) + .06) continue; const c = tren(az, pol, .010 + q() * .010), r = .0095 + q() * .0065, n = huong(az, pol), x0 = q() * 6; // tóc xoăn: búi nhỏ cuộn
          g.mat(8, 6, true, (u, v) => { const e = huong(u * PI * 2, v * PI), f = r * (1 + .24 * Math.sin(u * 19 + v * 9 + x0)); return [c[0] + e[0] * f + n[0] * .002, c[1] + e[1] * f, c[2] + e[2] * f]; }, B.dau, (u, v) => mau(u, v, q())); }
      } else if (k === 're') { // rẽ ngôi bên phải
        const ng = 26;
        for (let i = 0; i < 9; i++) { const p0 = 4 + i * 5.4; vuot(ng - i * .4, p0, -62 + i * 5, 72 - i * 1.6, .0150, .0074, .004); vuot(ng + 2, p0, 84 - i * 3, 70 - i * 1.2, .0130, .0060, .002); }
        for (let i = 0; i < 19; i++) { const a = 62 + i * 13.2 + q() * 4; vuot(a - 5, 14, a + 5, 84 + 26 * Math.max(0, -Math.cos(a * rad)) + q() * 4, .0185, .0058, .001, .011); }
      } else { // các kiểu tóc nữ: mái thưa chẻ lọn, hai bên ôm mặt
        const mai = k === 'duoi' ? 0 : 1, keo = k === 'duoi' || k === 'bim';
        for (let i = 0; i < 22; i++) { const a = i * 16.4 + q() * 5; vuot(a, 4, a + (keo ? 0 : 5), keo ? 78 + 40 * Math.max(0, -Math.cos(a * rad)) : 92 - 30 * Math.max(0, Math.cos(a * rad)) ** 3, .0190, .0052, 0, .0098); }
        if (mai) { for (let i = 0; i < 11; i++) { const a = -50 + i * 10, x = Math.abs(i - 5); vuot(a * .55 + 3, 14, a + (i % 2 ? 2 : -2), 62 + x * 1.6 + q() * 3, .0150, .0060, .004); } for (let i = 0; i < 9; i++) { const a = -40 + i * 10 + q() * 3; vuot(a * .55 + 2, 18, a + 1, 60 + q() * 3, .0110, .0044, .005); } /* 26/12: mái ngắn tới mày, không che mắt */ } /* mái hai lớp: lọn dài ngắn không đều, vài sợi lơ thơ */
        else for (let i = 0; i < 6; i++) { vuot(14 - i, 16 + i * 6, -58 + i * 6, 70 - i * 2, .0135, .0066, .005); if (i < 4) vuot(16, 16 + i * 6, 62 - i * 5, 66 - i * 3, .0125, .0060, .004); }
        [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) vuot(s * (30 + i * 9), 30, s * (66 + i * 7), 96 + (keo ? 6 : 14) - i * 7, .0085, .0048, .006, .009); }); // tóc mai
      }
    }
    /** Lọn dài thả xuống lưng, vai. */
    const tha = (a, tu, dai, w, d, om, ww) => { const l = q(), s = Math.sin(a), c = Math.cos(a), y0 = DY + tu, lac = (q() - .5) * .012; const r = (t) => 1 - om * Math.pow(t, 2.2) + .035 * Math.sin(t * 5 + l * 6);
      lonToc((t) => [s * .0905 * r(t) * (.80 + .20 * em(0, .30, t)) + lac * t, y0 - dai * t, .002 + c * .1005 * r(t) * (.84 + .16 * em(0, .30, t)) - (c < 0 ? .016 * Math.sin(t * 2.2) : 0)], () => [s, .05, c], w, d, ww, l, 12, .85); };
    const wT = (x, y) => { const t = em(1.06, .93, y); return [[B.dau, 1 - t * .85], [B.nguc, t * .85]]; };
    if (k === 'bob') { for (let v = 0; v < 2; v++) for (let i = 0; i < 25; i++) { const a = 1.10 + (i + v * .5) / 24.5 * (PI * 2 - 2.2); tha(a, .030 - v * .01, .108 + q() * .010 + v * .004, .0170, .0078 - v * .002, .16, B.dau); } }
    if (k === 'dai') { const D = lon ? .285 : .245; for (let v = 0; v < 2; v++) for (let i = 0; i < 27; i++) { const a = 1.08 + (i + v * .5) / 26.5 * (PI * 2 - 2.16); tha(a, .030 - v * .012, D * (.90 + .14 * Math.sin(i * 1.7) ** 2) + (Math.cos(a) < 0 ? .02 : 0), .0170, .0078 - v * .002, .16, wT); } }
    /** Đuôi tóc, bím: vài lọn bện vào nhau quanh một trục cong. */
    const duoi = (x, y, z, dx, dz, dai, r, no) => { const ww = (a, yy) => { const t = em(y - .04, y - dai, yy) * .55; return [[B.dau, 1 - t], [B.nguc, t]]; };
      const tr = (t) => [x + dx * Math.sin(t * 1.6), y - dai * t, z + dz * Math.sin(t * 1.9)], R = (t) => r * (.38 + .62 * em(0, .28, t)) * (1 - .52 * t);
      for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2 + .3, l = q(), dl = .84 + q() * .20, xo = 1.15 + q() * .3; lonToc((t) => { const c = tr(t * dl), e = a + t * xo, k2 = R(t) * (.64 + .10 * Math.sin(i * 2.3)); return [c[0] + Math.sin(e) * k2, c[1], c[2] + Math.cos(e) * k2]; }, (t) => [Math.sin(a + t * xo), .1, Math.cos(a + t * xo)], r * .40, r * .28, ww, l, 10, .5); } /* nhiều lọn mảnh, dài ngắn khác nhau, xoắn nhẹ như tóc buộc thật */
      g.loai = 0; g.hinh(new T.TorusGeometry(r * .50, r * .26, 8, 18), S3.mt(x, y + .002, z, PI / 2 - .3), B.dau, no || '#b8322a'); g.loai = 2; };
    if (k === 'bim') [-1, 1].forEach((s) => duoi(s * .087, DY - .034, -.026, s * .026, .014, .160, .0265));
    if (k === 'duoi') { if (non) duoi(0, DY - .055, -.092, 0, -.020, .20, .027, '#2c2523'); else duoi(0, DY + .034, -.110, 0, -.040, lon ? .25 : .225, .034, lon ? '#3a3232' : '#b8322a'); }
    g.loai = 0;
  }

  /* viền người giấy: vỏ lộn ngược đẩy ra theo pháp tuyến, nét dày gần như đều trên màn hình (xa thì đẩy nhiều hơn), màu là màu chỗ đó pha sẫm như nét bút chì màu */
  let mVien = null;
  function vlVien() {
    if (!mVien) {
      mVien = new T.MeshBasicMaterial({ vertexColors: true, color: '#4a3226', side: T.BackSide });
      mVien.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float chat;').replace('#include <project_vertex>', '#include <project_vertex>\n  { vec3 nV = normalize(normalMatrix * objectNormal); mvPosition.xyz += nV * (chat > 1.5 ? -.004 : max(.0016, .0009 * min(-mvPosition.z, 9.))); gl_Position = projectionMatrix * mvPosition; }'); }; /* tóc (chat 2) và gọng kính (chat 3) thu vào trong: không bị viền đen chen khe, kính không thành vòng đen dày. 26/12/2026: nét mảnh còn ~một nửa, gọn như hoạt hình 3D hiện nay */
      mVien.customProgramCacheKey = () => 's3vien2';
    }
    return mVien;
  }
  S3.Dau = { DY, MY, em, tronMau, huong, matDau, veMat, doiMat, toc, vlNguoi, vlMat, vlVien };
})(window);
