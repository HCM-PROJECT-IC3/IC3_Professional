/* ============================================================
   js/arena/san3d/s3-nguoi.js — người trong Sân trường 3D: học sinh theo bộ đồ ở Tủ đồ, thầy cô và cô bác quanh trường.
   Mỗi người một lưới liền có xương (da, quần áo, tóc là màu theo đỉnh), khuôn mặt vẽ riêng có hai khung: mở mắt, chớp mắt.
     EduSan3D.nguoi(look, o)   → { goc, dung(tu), khung(dt), ... }    look: bộ đồ của EduArenaBanCore; o.lon: kiểu người lớn
   Tỉ lệ thật: trẻ chín tuổi cao 1,30 m, đầu bằng 1/6 thân; người lớn cao 1,56 tới 1,68 m.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const DA = { a: '#e9bd9c', b: '#dcab85', c: '#c48f68', d: '#9c6a48' };
  const TOC = { dinh: '#1d1613', ngan: '#1a1412', re: '#211815', xoan: '#231915', bob: '#1b1412', bim: '#1c1512', duoi: '#201713', dai: '#1a1311' };
  const NU = ['bob', 'bim', 'duoi', 'dai'];
  const LON = {
    tpt: { toc: 'duoi', da: 'b', ao: '#f2f3f1', duoi: 'vay', q: '#27406a', khan: 1, nu: 1 },
    chunhiem: { toc: 'dai', da: 'a', ao: '#a9c6dc', duoi: 'aodai', q: '#f3f1ea', nu: 1 },
    tin: { toc: 're', da: 'b', mat: 'kinh', ao: '#c3d6e4', duoi: 'quan', q: '#2c3744', cam: 'may' },
    thuthu: { toc: 'bob', da: 'a', mat: 'kinh', ao: '#4c7a58', duoi: 'vay', q: '#5b4338', cam: 'sach', nu: 1 },
    tt: { toc: 'ngan', da: 'c', ao: '#eeefec', duoi: 'quan', q: '#453830' },
    baove: { toc: 'dinh', da: 'c', dau: 'ketbv', ao: '#5f7896', duoi: 'quan', q: '#26303f', tui: 1 },
    banhmi: { toc: 'duoi', da: 'c', dau: 'non', ao: '#7d4b3a', duoi: 'quan', q: '#231f1e', dai: 1, nu: 1 },
    cantin: { toc: 'bob', da: 'b', ao: '#c98c8d', duoi: 'quan', q: '#343f4b', tapde: 1, nu: 1 },
    laocong: { toc: 'duoi', da: 'c', dau: 'non', ao: '#4b7d90', duoi: 'quan', q: '#33302e', cam: 'choi', dai: 1, nu: 1 },
    phuhuynh: { toc: 'duoi', da: 'b', ao: '#bf9c86', duoi: 'quan', q: '#2f3a46', nu: 1, cam: 'bh' },
    ongba: { toc: 'ngan', da: 'c', bac: 1, ao: '#d9d2c0', duoi: 'quan', q: '#46403a', cam: 'quat', dai: 1 },
  };
  // xương: tên → [cha, khớp (x, y, z) ở dáng đứng]
  const XUONG = [['hong', -1, 0, .66, 0], ['nguc', 0, 0, .78, 0], ['dau', 1, 0, 1.055, -.004], ['vaiT', 1, .128, .985, -.004], ['khuyuT', 3, .146, .80, -.006], ['vaiP', 1, -.128, .985, -.004], ['khuyuP', 5, -.146, .80, -.006],
    ['dui1', 0, .056, .645, 0], ['goi1', 7, .06, .355, .004], ['ban1', 8, .06, .062, -.012], ['dui2', 0, -.056, .645, 0], ['goi2', 10, -.06, .355, .004], ['ban2', 11, -.06, .062, -.012]];
  const B = {}; XUONG.forEach((x, i) => { B[x[0]] = i; });
  const em = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const tronMau = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();

  function Luoi() { this.p = []; this.c = []; this.i = []; this.si = []; this.sw = []; this.u = []; }
  const _c = new T.Color();
  /** Lưới tham số: fn(u, v) → [x, y, z]; w(x, y, z, u, v) → [[xương, trọng số], ...]; mau: màu hoặc hàm(u, v). vong: khép kín theo u. */
  Luoi.prototype.mat = function (nu, nv, vong, fn, w, mau, o) {
    const goc = this.p.length / 3, cu = vong ? nu : nu + 1; o = o || {};
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cu; i++) {
      const u = i / nu, v = j / nv, q = fn(u, v); this.p.push(q[0], q[1], q[2]);
      _c.set(typeof mau === 'function' ? mau(u, v, q) : mau); this.c.push(_c.r, _c.g, _c.b);
      const ww = typeof w === 'number' ? [[w, 1]] : w(q[0], q[1], q[2], u, v); let t = 0; for (const k of ww) t += k[1];
      for (let k = 0; k < 4; k++) { this.si.push(ww[k] ? ww[k][0] : 0); this.sw.push(ww[k] ? ww[k][1] / t : 0); }
      const uu = o.uv ? o.uv(q) : [0, 0]; this.u.push(uu[0], uu[1]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = goc + j * cu + i, b = goc + j * cu + (vong ? (i + 1) % nu : i + 1), c = b + cu, d = a + cu;
      if (o.lat) this.i.push(a, b, c, a, c, d); else this.i.push(a, c, b, a, d, c);
    }
    return this;
  };
  /** Ống theo vòng ngang từ trên xuống: vong = [[y, rx, rz, cx, cz], ...]; f(góc, v) nhân bán kính. */
  Luoi.prototype.ong = function (ds, n, w, mau, o) {
    o = o || {}; const m = o.min || 2, N = (ds.length - 1) * m;
    const lay = (v) => { const t = v * (ds.length - 1), i = Math.min(ds.length - 2, Math.floor(t)), f = t - i, a = ds[Math.max(0, i - 1)], b = ds[i], c = ds[i + 1], d = ds[Math.min(ds.length - 1, i + 2)];
      return [0, 1, 2, 3, 4].map((k) => { const p0 = a[k] || 0, p1 = b[k] || 0, p2 = c[k] || 0, p3 = d[k] || 0; return k === 0 ? p1 + (p2 - p1) * f : .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); }); };
    const e = o.vuong || 1;
    this.mat(n, N, true, (u, v) => { const r = lay(v), g = u * Math.PI * 2, k = o.f ? o.f(g, v) : 1, s = Math.sin(g), c = Math.cos(g);
      return [r[3] + Math.sign(s) * Math.pow(Math.abs(s), e) * Math.max(.0005, r[1]) * k, r[0] + (o.dy ? o.dy(g, v) : 0), r[4] + Math.sign(c) * Math.pow(Math.abs(c), e) * Math.max(.0005, r[2]) * k]; }, w, mau, o);
    return this;
  };
  Luoi.prototype.cau = function (x, y, z, rx, ry, rz, w, mau, n) { n = n || 10; return this.mat(n, Math.max(6, n - 2), true, (u, v) => { const g = u * Math.PI * 2, f = v * Math.PI; return [x + Math.sin(f) * Math.sin(g) * rx, y + Math.cos(f) * ry, z + Math.sin(f) * Math.cos(g) * rz]; }, w, mau); };
  /** Hình three.js bất kỳ gắn cứng vào một xương. */
  Luoi.prototype.hinh = function (geo, mt, w, mau) {
    const goc = this.p.length / 3, v = new T.Vector3(), a = geo.attributes.position; _c.set(mau); const r = _c.r, g = _c.g, b = _c.b;
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(mt); this.p.push(v.x, v.y, v.z); this.c.push(r, g, b); this.si.push(w, 0, 0, 0); this.sw.push(1, 0, 0, 0); this.u.push(0, 0); }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(goc + geo.index.getX(i)); else for (let i = 0; i < a.count; i++) this.i.push(goc + i);
    return this;
  };
  Luoi.prototype.hop = function (x, y, z, w, h, d, b, mau, r) { r = r || []; const m = S3.mt(x, y, z, r[0], r[1], r[2]); m.scale(new T.Vector3(w, h, d)); return this.hinh(new T.BoxGeometry(1, 1, 1).toNonIndexed(), m, b, mau); };
  Luoi.prototype.geo = function () {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals();
    return g;
  };

  // ── Khuôn đầu: hộp sọ, hàm thon, gò má, sống mũi, hốc mắt ──
  const DY = 1.162; // tâm đầu
  const gs = (x, y, x0, y0, sx, sy) => Math.exp(-(((x - x0) / sx) ** 2) - (((y - y0) / sy) ** 2));
  function matDau(x, y, z, lon) { // (x, y, z) véc tơ đơn vị, z ra trước
    const d = Math.max(0, -y), ham = 1 - (lon ? .26 : .20) * Math.pow(d, 1.5);
    let X = .079 * x * ham, Y = .112 * y, Z = .093 * z * (z < 0 ? 1.05 : 1 - .05 * d);
    if (z > 0) {
      const f = em(.15, .7, z);
      Z += f * (.0155 * gs(X, Y, 0, -.020, .0095, .010) + .0075 * gs(X, Y, 0, .002, .0075, .022) // mũi
        - .0060 * (gs(X, Y, .031, .012, .017, .012) + gs(X, Y, -.031, .012, .017, .012)) // hốc mắt
        + .0030 * (gs(X, Y, .043, -.026, .018, .018) + gs(X, Y, -.043, -.026, .018, .018)) // má
        + .0048 * gs(X, Y, 0, -.052, .018, .008) - .0026 * gs(X, Y, 0, -.067, .022, .006) + .0055 * gs(X, Y, 0, -.088, .020, .014)); // môi, rãnh cằm, cằm
    }
    return [X, Y, Z];
  }
  const huong = (az, pol) => [Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)];

  /** Mặt: hai khung cạnh nhau (mở mắt, nhắm mắt); phần ngoài khuôn mặt là màu da trơn. */
  function veMat(da, o) {
    const W = 256, c = S3.khungVe(W * 2, W), g = c.getContext('2d'), q = S3.ngau(o.hat || 5);
    const toi = tronMau(da, '#7a3a26', .34), hong = tronMau(da, '#d2604c', .42), sang = tronMau(da, '#fff3e2', .35);
    const px = (x) => W / 2 + x / .2 * W, py = (y) => W / 2 - y / .26 * W;
    for (let k = 0; k < 2; k++) {
      g.save(); g.translate(k * W, 0); g.beginPath(); g.rect(0, 0, W, W); g.clip();
      g.fillStyle = da; g.fillRect(0, 0, W, W);
      const vet = (x, y, rx, ry, m, a) => { g.save(); g.translate(px(x), py(y)); g.scale(rx / .2 * W, ry / .26 * W); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, m); r.addColorStop(1, m.slice(0, 7) + '00'); g.globalAlpha = a; g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
      vet(0, .062, .055, .035, sang, .35);
      [-1, 1].forEach((s) => { vet(s * .045, -.028, .026, .024, hong, o.lon ? .26 : .46); vet(s * .031, .013, .023, .016, toi, .30); vet(s * .0075, -.030, .006, .005, toi, .55); vet(s * .070, -.02, .016, .06, toi, .22); });
      vet(0, -.030, .016, .006, toi, .28); vet(0, -.014, .006, .016, sang, .35); vet(0, -.066, .020, .006, toi, .28); vet(0, -.100, .05, .014, toi, .40);
      for (let i = 0; i < 260; i++) { g.globalAlpha = .05 * q(); g.fillStyle = q() > .5 ? toi : sang; g.fillRect(q() * W, q() * W, 2, 2); }
      g.globalAlpha = 1;
      [-1, 1].forEach((s) => {
        const X = px(s * .031), Y = py(.011), rx = (o.lon ? .0145 : .0160) / .2 * W, ry = (o.lon ? .0058 : .0074) / .26 * W * (o.nu ? 1.06 : 1);
        if (k === 0) {
          g.save(); g.beginPath(); g.moveTo(X - rx, Y + ry * .15); g.quadraticCurveTo(X - rx * .2, Y - ry * 1.75, X + rx, Y + ry * (s > 0 ? -.1 : .15)); g.quadraticCurveTo(X + rx * .1, Y + ry * 1.35, X - rx, Y + ry * .15); g.closePath();
          g.fillStyle = '#e9e4dd'; g.fill(); g.clip();
          const mx = X - s * .4, r = ry * 1.12; g.fillStyle = '#2a1710'; g.beginPath(); g.arc(mx, Y - ry * .08, r, 0, 7); g.fill();
          g.fillStyle = '#4a2c1c'; g.beginPath(); g.arc(mx, Y + ry * .22, r * .62, 0, 7); g.fill(); g.fillStyle = '#0c0605'; g.beginPath(); g.arc(mx, Y - ry * .05, r * .48, 0, 7); g.fill();
          g.fillStyle = 'rgba(40,20,12,.42)'; g.fillRect(X - rx, Y - ry * 1.7, rx * 2, ry * .95);
          g.fillStyle = '#ffffff'; g.beginPath(); g.arc(mx - r * .32, Y - ry * .42, r * .20, 0, 7); g.fill(); g.restore();
          g.strokeStyle = '#1c100c'; g.lineCap = 'round'; g.lineWidth = o.nu ? 2.6 : 1.9; g.beginPath(); g.moveTo(X - rx * 1.02, Y + ry * .18); g.quadraticCurveTo(X - rx * .2, Y - ry * 1.85, X + rx * 1.04, Y - ry * .05); g.stroke();
          g.globalAlpha = .42; g.lineWidth = 1.1; g.strokeStyle = toi; g.beginPath(); g.moveTo(X - rx * .9, Y - ry * .95); g.quadraticCurveTo(X, Y - ry * 2.35, X + rx * .9, Y - ry * .95); g.stroke();
          g.beginPath(); g.moveTo(X - rx * .7, Y + ry * 1.05); g.quadraticCurveTo(X, Y + ry * 1.6, X + rx * .7, Y + ry * 1.0); g.stroke(); g.globalAlpha = 1;
        } else { g.strokeStyle = '#1c100c'; g.lineCap = 'round'; g.lineWidth = 2.1; g.beginPath(); g.moveTo(X - rx, Y + ry * .2); g.quadraticCurveTo(X, Y + ry * 1.15, X + rx, Y + ry * .2); g.stroke(); }
        // lông mày: nhiều sợi ngắn
        g.strokeStyle = o.bac ? '#8d8880' : '#2a1c16'; g.lineWidth = 1.2; g.globalAlpha = .62;
        for (let i = 0; i < 17; i++) { const t = i / 16, bx = px(s * (.0165 + t * .031)), by = py(.0325 + Math.sin(t * 2.5) * .0048 - t * .0015); g.beginPath(); g.moveTo(bx, by + 1.4); g.lineTo(bx + s * 3.4, by - 1.6 + t * 2); g.stroke(); }
        g.globalAlpha = 1;
      });
      // môi khép, hơi mỉm
      const mx = px(0), my = py(-.054), mw = .0205 / .2 * W; g.fillStyle = tronMau(da, '#b0463c', o.nu && o.lon ? .62 : .46);
      g.beginPath(); g.moveTo(mx - mw, my - 1); g.quadraticCurveTo(mx - mw * .4, my - 4.4, mx, my - 2.8); g.quadraticCurveTo(mx + mw * .4, my - 4.4, mx + mw, my - 1); g.quadraticCurveTo(mx, my + 6.6, mx - mw, my - 1); g.fill();
      g.strokeStyle = tronMau(da, '#4a1c14', .74); g.lineWidth = 1.4; g.beginPath(); g.moveTo(mx - mw * 1.06, my - 1.8); g.quadraticCurveTo(mx, my + 1.9, mx + mw * 1.06, my - 1.8); g.stroke();
      if (o.gia) { g.globalAlpha = .34; g.strokeStyle = toi; g.lineWidth = 1.4; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(px(s * .018), py(-.026)); g.quadraticCurveTo(px(s * .032), py(-.044), px(s * .030), py(-.062)); g.stroke(); }); [.062, .071].forEach((y) => { g.beginPath(); g.moveTo(px(-.035), py(y)); g.quadraticCurveTo(px(0), py(y + .003), px(.035), py(y)); g.stroke(); }); g.globalAlpha = 1; }
      g.restore();
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  // ── Dựng một người ──
  function nguoi(look, o) {
    o = o || {};
    const k = o.lon ? LON[o.lon] || LON.tin : null, lon = !!k, L = k ? { toc: k.toc, da: k.da, mat: k.mat || 'khong', dau: k.dau || 'khong', tay: 'khong', ao: 'lon' } : look;
    const da = DA[L.da] || DA.b, nu = k ? !!k.nu : NU.includes(L.toc), g = new Luoi(), q = S3.ngau((o.hat || 3) * 131 + 7), toc = k && k.bac ? '#a9a59c' : TOC[L.toc] || TOC.ngan;
    const than = (x, y) => { const t = em(.70, .84, y), v = em(.985, 1.03, y); return [[B.hong, 1 - t], [B.nguc, t]].concat(v > 0 && y > 1.03 ? [[B.dau, v * .25]] : []); };
    const tayW = (s) => { const a = s > 0 ? B.vaiT : B.vaiP, b = a + 1; return (x, y) => { const t = em(.83, .77, y), n = em(.955, 1.02, y) * .45; return [[a, (1 - t) * (1 - n)], [b, t], [B.nguc, n]]; }; };
    const chanW = (s) => { const a = s > 0 ? B.dui1 : B.dui2; return (x, y) => { const t = em(.395, .315, y), f = em(.085, .05, y), h = em(.60, .70, y); return [[a, (1 - t) * (1 - h * .8)], [a + 1, t * (1 - f)], [a + 2, f], [B.hong, h * .8]]; }; };
    const nhan = (m, b) => { const c1 = m, c2 = tronMau(m, '#000000', b || .12); return (u, v) => (Math.sin(u * 41 + v * 23) * Math.sin(v * 31 + u * 7) > .35 ? tronMau(c1, c2, .5) : c1); }; // nếp vải sáng tối
    const rong = lon ? (nu ? 1.02 : 1.10) : 1;

    // đầu, cổ, tai
    const uv = (p) => { const x = p[0], y = p[1] - DY, z = p[2]; return z > .012 ? [(x / .2 + .5) * .5, y / .26 + .5] : [.012, .98]; };
    const mat = new Luoi();
    mat.mat(40, 34, true, (u, v) => { const d = huong(u * Math.PI * 2, v * Math.PI), p = matDau(d[0], d[1], d[2], lon); return [p[0], p[1] + DY, p[2] + .006]; }, B.dau, '#ffffff', { uv });
    g.ong([[1.11, .037, .040, 0, -.006], [1.06, .036, .038, 0, -.008], [1.02, .046, .043, 0, -.01], [.99, .075, .05, 0, -.01]], 14, (x, y) => [[B.dau, em(1.04, 1.09, y)], [B.nguc, 1 - em(1.04, 1.09, y)]], tronMau(da, '#7a3a26', .10));
    [-1, 1].forEach((s) => { g.cau(s * .080, DY - .004, -.006, .009, .024, .014, B.dau, tronMau(da, '#c2604c', .18), 9); });

    // tay: da trần phần dưới ống tay
    const taiDa = (s) => {
      g.ong([[.93, .030, .031, s * .135, -.004], [.86, .028, .029, s * .141, -.005], [.80, .0255, .027, s * .146, -.006], [.74, .0255, .026, s * .148, -.002], [.665, .0185, .020, s * .150, .004], [.645, .0165, .019, s * .150, .005]], 10, tayW(s), da, { min: 3 });
      // bàn tay hơi khum: lòng bàn, ngón, ngón cái
      g.ong([[.650, .0145, .018, s * .150, .005], [.628, .0135, .025, s * .151, .007], [.600, .0130, .026, s * .150, .010], [.578, .0110, .023, s * .147, .013], [.557, .0085, .017, s * .143, .016], [.548, .002, .006, s * .141, .017]], 10, s > 0 ? B.khuyuT : B.khuyuP, da, { f: (a, v) => (v > .55 ? 1 - .10 * Math.abs(Math.sin(Math.cos(a) * 6)) : 1) });
      g.ong([[.634, .006, .007, s * .146, .027], [.612, .0066, .0072, s * .142, .036], [.594, .0055, .006, s * .140, .039], [.588, .001, .001, s * .140, .039]], 7, s > 0 ? B.khuyuT : B.khuyuP, da);
    };
    const chanDa = (s) => g.ong([[.62, .062, .066, s * .058, -.002], [.52, .054, .057, s * .060, .002], [.42, .042, .045, s * .060, .005], [.355, .0375, .041, s * .060, .006], [.31, .0355, .038, s * .060, .000], [.235, .0385, .042, s * .061, -.011], [.14, .027, .031, s * .060, -.013], [.075, .0235, .028, s * .060, -.012], [.045, .026, .032, s * .060, -.008]], 12, chanW(s), da);
    const ongTay = (s, y, m, r) => { r = r || 1; const d = [[1.013, .020, .026, s * .086, -.007], [.998, .036, .038, s * .106, -.006], [.972, .0395, .042, s * .121, -.005], [.955, .040, .043, s * .127, -.005]]; const n = Math.max(2, Math.round((.955 - y) / .05)); for (let i = 1; i <= n; i++) { const t = i / n, yy = .955 + (y - .955) * t, duoi = em(.80, .64, yy); d.push([yy, (.0425 - duoi * .0135) * (y > .8 ? 1 + t * .08 : r), (.0445 - duoi * .0135) * (y > .8 ? 1 + t * .08 : r), s * (.127 + .022 * em(.955, .80, yy)), -.005 + duoi * .009]); } d.push([y + .004, .028, .030, d[d.length - 1][3], d[d.length - 1][4]]); g.ong(d, 20, tayW(s), typeof m === 'function' ? m : nhan(m), { min: 2, f: (a, v) => 1 + .022 * Math.sin(a * 3 + v * 17) }); };
    /** Thân áo từ vai xuống gấu. */
    const zT = (y) => { const d = aoDs; if (!d) return .09; for (let i = 0; i < d.length - 1; i++) if (y <= d[i][0] && y >= d[i + 1][0]) { const f = (d[i][0] - y) / (d[i][0] - d[i + 1][0] || 1); return d[i][2] + d[i][4] + (d[i + 1][2] + d[i + 1][4] - d[i][2] - d[i][4]) * f; } const c = d[d.length - 2]; return c[2] + c[4]; };
    let aoDs = null;
    const thanAo = (m, gau, o2) => { o2 = o2 || {}; const no = (o2.no || 1) * rong, xoe = o2.xoe || 0;
      const d = [[1.048, .046, .046, 0, -.008], [1.032, .064, .052, 0, -.008], [1.014, .100, .062, 0, -.007], [.982, .118, .075, 0, -.003], [.92, .121 * no, .084 * no, 0, .001], [.85, .113 * no, .081 * no, 0, .002], [.775, .106 * no, .078 * no, 0, .001]];
      if (nu && lon) { d[4][2] += .014; d[4][4] += .008; d[6][1] -= .010; d[6][2] -= .006; }
      const n = Math.max(1, Math.round((.775 - gau) / .06)); for (let i = 1; i <= n; i++) { const t = i / n, y = .775 + (gau - .775) * t; d.push([y, (.110 + xoe * t + (nu && lon ? .010 : .004) * em(.77, .66, y)) * no, (.082 + xoe * .8 * t + .004 * em(.77, .66, y)) * no, 0, .001]); }
      aoDs = d.slice(); d.push([gau + .006, d[d.length - 1][1] * .86, d[d.length - 1][2] * .86, 0, .001]);
      g.ong(d, o2.min || 30, (x, y) => than(x, y), typeof m === 'function' ? m : nhan(m, .16), { min: 2, vuong: .92, f: (a, v) => 1 + (.010 * Math.sin(a * 5 + v * 9) + .008 * Math.sin(a * 9 - v * 21)) * em(.25, .9, v) }); };
    const quanDai = (m, r, eo) => { r = r || 1; eo = eo || 1; g.ong([[.765, .088 * rong * eo, .064, 0, 0], [.72, .099 * rong * eo, .074, 0, 0], [.66, .108 * rong * eo, .082 * eo, 0, 0], [.632, .104 * eo, .080 * eo, 0, 0], [.612, .078, .066, 0, 0]], 20, (x, y) => [[B.hong, 1], [x > 0 ? B.dui1 : B.dui2, Math.abs(x) * 5 * em(.70, .58, y)]], m);
      [-1, 1].forEach((s) => g.ong([[.668, .050 * eo, .072 * eo, s * .052, 0], [.625, .060 * eo, .077 * eo, s * .055, 0], [.58, .062, .073, s * .058, 0], [.50, .058 * r, .064 * r, s * .061, .001], [.36, .050 * r, .054 * r, s * .062, .004], [.22, .047 * r, .052 * r, s * .062, -.006], [.10, .046 * r, .052 * r, s * .062, -.008], [.052, .047 * r, .054 * r, s * .062, -.006], [.058, .034, .038, s * .062, -.008]], 14, chanW(s), nhan(m, .2), { f: (a, v) => 1 + .022 * Math.sin(a * 2 + v * 26) * em(.3, .9, v) })); };
    const quanDui = (m, dai) => { g.ong([[.765, .090, .066, 0, 0], [.72, .100, .075, 0, 0], [.66, .110, .084, 0, 0], [.632, .108, .083, 0, 0], [.612, .080, .068, 0, 0]], 20, (x, y) => [[B.hong, 1], [x > 0 ? B.dui1 : B.dui2, Math.abs(x) * 5 * em(.70, .58, y)]], m);
      [-1, 1].forEach((s) => g.ong([[.668, .052, .074, s * .053, 0], [.625, .063, .080, s * .056, 0], [.58, .068, .079, s * .060, 0], [.50, .070, .076, s * .064, .001], [dai, .072, .077, s * .066, .003], [dai + .006, .050, .055, s * .064, .003]], 16, chanW(s), nhan(m, .2), { f: (a, v) => 1 + .02 * Math.sin(a * 3 + v * 11) })); };
    const vay = (m, gau, x2, xep) => g.ong([[.792, .109 * rong, .086 * rong, 0, .004], [.765, .112 * rong, .089 * rong, 0, .003], [.72, .118 * rong, .096 * rong, 0, .002], [.64, .131 * rong, .107 * rong, 0, 0], [(.64 + gau) / 2, .128 + x2 * .5, .106 + x2 * .5, 0, 0], [gau, .134 + x2, .114 + x2, 0, 0], [gau + .008, .118 + x2, .100 + x2, 0, 0]], xep ? 72 : 30,
      (x, y) => { const t = em(.66, gau, y) * .78, s = em(-.07, .07, x); return [[B.hong, 1 - t], [B.dui1, t * s], [B.dui2, t * (1 - s)]]; }, (u, v) => (xep && Math.cos(u * Math.PI * 2 * 18) < -.1 ? tronMau(m, '#000000', .30) : m), { min: 4, f: (a, v) => 1 + (xep ? .040 * Math.cos(a * 18) : .028 * Math.sin(a * 6 + 1)) * em(.12, .8, v) });
    /** Tà áo dài trước, sau. */
    const ta = (m, gau) => [1, -1].forEach((s) => g.mat(14, 14, false, (u, v) => { const a = (u - .5) * 2.75, y = .80 + (gau - .80) * v, r = (.110 + .016 * em(0, .25, v)) * rong + .022 * v; return [Math.sin(a) * r * (1.02), y, s * (Math.cos(a) * (.087 + .014 * em(0, .25, v) + .030 * v) * rong + .006 * Math.sin(u * 14 + v * 4) * v)]; }, (x, y) => { const t = em(.62, .2, y) * .55, p = em(-.06, .06, x); return [[B.hong, 1 - t], [B.dui1, t * p], [B.dui2, t * (1 - p)]]; }, nhan(m, .10), { lat: s < 0 }));
    const giay = (s, kieu) => { const w = s > 0 ? B.ban1 : B.ban2, M = { the: ['#eceae4', '#c9c6be'], den: ['#24201f', '#14110f'], dep: ['#6b4a34', '#2d211a'], xd: ['#3f5f86', '#e9e7e0'], hong: ['#b98478', '#5d4038'] }[kieu] || ['#24201f', '#14110f'];
      const bx = (u, v, y0, y1, k2) => { const a = u * Math.PI * 2, z = Math.cos(a), x = Math.sin(a); return [s * .062 + x * .0375 * k2 * (z > 0 ? 1.04 : .88), y0 + (y1 - y0) * v, .030 + z * .092 * k2]; };
      g.mat(20, 2, true, (u, v) => bx(u, v, .016, 0, 1.03), w, M[1]);
      if (kieu === 'dep') { g.ong([[.05, .026, .036, s * .062, -.015], [.028, .030, .080, s * .062, .022], [.016, .030, .084, s * .062, .028]], 14, w, da); g.ong([[.052, .030, .018, s * .062, .052], [.036, .036, .030, s * .062, .054], [.016, .038, .034, s * .062, .054]], 12, w, M[0]); g.ong([[.066, .030, .035, s * .062, -.016], [.054, .031, .036, s * .062, -.016]], 12, w, M[0], { min: 1 }); return; }
      g.mat(20, 8, true, (u, v) => { const p = bx(u, 0, 0, 0, 1 - .10 * v), a = u * Math.PI * 2, z = Math.cos(a), h = z > 0 ? .050 - .026 * em(.1, 1, z) : .060, t = Math.sin(v * Math.PI / 2); const r = Math.cos(v * Math.PI / 2 * .96); return [s * .062 + (p[0] - s * .062) * (.30 + .70 * r), .014 + h * t, .030 + (p[2] - .030) * (.36 + .64 * r) - .026 * (1 - r)]; }, w, (u, v) => (kieu === 'the' && v > .55 ? M[1] : M[0]));
      if (kieu !== 'hong') g.ong([[.135, .0285, .0325, s * .060, -.013], [.075, .0275, .032, s * .060, -.012], [.05, .029, .034, s * .060, -.010]], 12, chanW(s), kieu === 'den' && !lon ? '#eeeae2' : '#e7e3da');
    };
    /** Cổ áo sơ mi bẻ, khăn quàng đỏ. */
    const coAo = (m) => g.ong([[1.066, .043, .042, 0, -.010], [1.062, .048, .047, 0, -.010], [1.036, .060, .054, 0, -.007], [1.038, .052, .046, 0, -.007]], 20, (x, y) => than(x, y), m, { min: 2, dy: (a, v) => -.016 * em(.75, 1, Math.cos(a)) * v });
    const khan = () => {
      g.ong([[1.058, .052, .050, 0, -.008], [1.050, .065, .059, 0, -.006], [1.032, .070, .063, 0, -.005], [1.026, .060, .055, 0, -.005]], 22, B.nguc, '#c22a22', { min: 2, dy: (a, v) => -.020 * em(.3, 1, Math.cos(a)) - .004 });
      g.cau(0, 1.004, zT(1.004) + .012, .0115, .0125, .010, B.nguc, '#b3241d', 9);
      [-1, 1].forEach((s) => g.mat(3, 7, false, (u, v) => [s * (.006 + .030 * v) + (u - .5) * (.014 + .030 * v), 1.000 - .098 * v - Math.abs(u - .5) * .02 * v, zT(1.000 - .098 * v) + .009 + .004 * Math.sin(v * 6 + s)], B.nguc, (u, v) => (v > .5 ? '#c22a22' : '#b3241d')));
      g.mat(8, 5, false, (u, v) => [(u - .5) * .168 * (1 - v), 1.034 - .115 * v, -zT(1.034 - .115 * v) - .012 + .05 * Math.abs(u - .5) * (1 - v)], B.nguc, '#c22a22', { lat: true });
    };
    const cuc = (n, y1, y2, z, m) => { for (let i = 0; i < n; i++) g.cau(0, y1 + (y2 - y1) * i / (n - 1), zT(y1 + (y2 - y1) * i / (n - 1)) + .0045, .0042, .0042, .0024, B.nguc, m || '#f7f5ee', 6); };
    const nep = (m, y1, y2, z) => g.mat(2, 8, false, (u, v) => [(u - .5) * .020, y1 + (y2 - y1) * v, zT(y1 + (y2 - y1) * v) + .003], (x, y) => than(x, y), m);
    const sao = (x, y, z, r, m) => { const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? r * .39 : r; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } return g.hinh(new T.ShapeGeometry(h), S3.mt(x, y, z), B.nguc, m); };

    const A = L.ao, DEN = '#24201f', XANH = '#22365c';
    [-1, 1].forEach(taiDa);
    if (k) {
      const dai = k.dai || k.duoi === 'aodai';
      if (k.duoi === 'aodai') { thanAo(k.ao, .72, { no: .93 }); ta(k.ao, .17); [-1, 1].forEach((s) => ongTay(s, .66, k.ao, .88)); quanDai(k.q, 1.08, .88); g.ong([[1.082, .040, .040, 0, -.008], [1.040, .046, .046, 0, -.008]], 18, than, k.ao, { min: 1 }); }
      else { thanAo(k.ao, k.duoi === 'vay' ? .74 : .655, { no: nu ? .96 : 1.04 }); [-1, 1].forEach((s) => ongTay(s, dai ? .665 : .845, k.ao)); coAo(k.ao); nep(tronMau(k.ao, '#ffffff', .05), 1.0, .68, .087 * (nu ? .98 : 1.04)); cuc(5, .985, .72, .0885 * (nu ? .98 : 1.04), tronMau(k.ao, '#fff8e8', .6)); }
      if (k.duoi === 'vay') { [-1, 1].forEach(chanDa); vay(k.q, .36, .012); } else if (k.duoi === 'quan') quanDai(k.q);
      if (k.khan) khan();
      if (k.tapde) { g.mat(12, 12, false, (u, v) => { const a = (u - .5) * 2.1, y = .95 - .50 * v; return [Math.sin(a) * (v < .25 ? .07 + .18 * v : .118), y, zT(y) + .008 - (1 - Math.cos(a)) * .075 + (y < .66 ? .012 : 0)]; }, (x, y) => than(x, y), '#ece7da'); }
      if (k.tui) { [-1, 1].forEach((s) => g.hop(s * .052, .925, zT(.925) - .003, .048, .05, .008, B.nguc, tronMau(k.ao, '#000000', .16), [-.05])); g.ong([[.792, .112, .086, 0, .001], [.762, .114, .088, 0, .001]], 22, B.hong, '#2a211b', { min: 1 }); g.hop(0, .777, .089, .03, .026, .008, B.hong, '#b9a15c'); [-1, 1].forEach((s) => g.hop(s * .105, 1.012, -.004, .05, .010, .034, B.nguc, '#2b3a4c', [0, 0, -s * .35])); }
      [-1, 1].forEach((s) => giay(s, ['banhmi', 'laocong', 'cantin', 'ongba', 'phuhuynh'].includes(o.lon) ? 'dep' : nu ? 'hong' : 'den'));
    } else if (A === 'dongphuc') { const mq = XANH; [-1, 1].forEach(chanDa); quanDui(mq, .40); thanAo('#f1f1ec', .655); [-1, 1].forEach((s) => ongTay(s, .845, '#f1f1ec')); coAo('#f4f4ef'); nep('#f7f7f3', 1.0, .67, .088); cuc(5, .98, .70, .0895, '#d8dbdc'); g.hop(.050, .925, zT(.925) - .004, .045, .05, .004, B.nguc, '#e3e5e4', [-.05, .3]); khan(); [-1, 1].forEach((s) => giay(s, 'dep')); }
    else if (A === 'vay') { [-1, 1].forEach(chanDa); vay(XANH, .40, .030, true); thanAo('#f1f1ec', .735); [-1, 1].forEach((s) => ongTay(s, .845, '#f1f1ec')); coAo('#f4f4ef'); nep('#f7f7f3', 1.0, .78, .088); cuc(4, .98, .80, .0895, '#d8dbdc'); khan(); [-1, 1].forEach((s) => giay(s, 'den')); }
    else if (A === 'theduc') { quanDai('#274f86', 1.06); thanAo('#2f66a6', .64, { no: 1.05 }); [-1, 1].forEach((s) => { ongTay(s, .66, (u) => (Math.abs(u - (s > 0 ? .25 : .75)) < .03 ? '#eef0ee' : '#2f66a6'), 1.06); }); g.ong([[1.075, .046, .046, 0, -.008], [1.035, .056, .053, 0, -.007]], 20, than, '#e9ecea', { min: 2 }); nep('#e9ecea', 1.03, .65, .0905); [-1, 1].forEach((s) => giay(s, 'the')); }
    else if (A === 'daban' || A === 'codo') { [-1, 1].forEach(chanDa); quanDui(A === 'codo' ? '#34404e' : '#20262e', .41); thanAo(A === 'codo' ? '#c8291f' : (u, v, q2) => ([-.066, 0, .066].some((x) => Math.abs(q2[0] - x) < .0165) && q2[1] < .99 ? '#2c7d4c' : '#eef0ec'), .645, { no: 1.05, min: A === 'codo' ? 30 : 64 }); [-1, 1].forEach((s) => ongTay(s, .84, A === 'codo' ? '#c8291f' : '#2c7d4c'));
      if (A === 'codo') sao(0, .895, zT(.895) + .004, .038, '#f3c22e');
      [-1, 1].forEach((s) => giay(s, 'the')); }
    else if (A === 'baba') { quanDai(DEN, 1.18); thanAo('#6f4634', .60, { xoe: .012 }); [-1, 1].forEach((s) => ongTay(s, .665, '#6f4634', 1.05)); nep('#7b5040', .995, .61, .0905); cuc(5, .97, .66, .0925, '#d8b987'); [-1, 1].forEach((s) => giay(s, 'dep')); }
    else if (A === 'hoodie') { quanDai('#38557c', 1.02); thanAo('#98a3ac', .625, { no: 1.12 }); [-1, 1].forEach((s) => ongTay(s, .66, '#98a3ac', 1.16)); g.ong([[1.085, .062, .058, 0, -.030], [1.060, .078, .070, 0, -.030], [1.020, .080, .070, 0, -.028], [.985, .05, .035, 0, -.06]], 20, B.nguc, '#89949e', { dy: (a, v) => -.045 * em(.2, 1, Math.cos(a)) }); g.mat(10, 5, false, (u, v) => [(u - .5) * (.12 + .04 * v), .775 - .085 * v, zT(.775 - .085 * v) + .006 - .03 * (u - .5) ** 2 * 4], than, '#8b969f'); [-.018, .018].forEach((x) => g.ong([[1.01, .0028, .0028, x, zT(1.01) + .02], [.93, .0028, .0028, x, zT(.93) + .004]], 6, B.nguc, '#eceae4', { min: 2 })); [-1, 1].forEach((s) => giay(s, 'xd')); }
    else { const do1 = A === 'aodaido', m = do1 ? '#b92a22' : '#f0efe9'; thanAo(m, .72, { no: .95 }); ta(m, .16); [-1, 1].forEach((s) => ongTay(s, .655, m, .9)); quanDai(do1 ? '#eadfc8' : '#f3f2ec', 1.08, .88); g.ong([[1.084, .041, .041, 0, -.008], [1.04, .048, .048, 0, -.008]], 18, than, m, { min: 1 }); if (do1) { for (let i = 0; i < 22; i++) { const a = (q() - .5) * 1.7, y = .22 + q() * .74, r = .1 + (y < .7 ? .02 : 0); g.cau(Math.sin(a) * r, y, Math.cos(a) * (y < .72 ? .105 : .090), .0075, .0075, .0025, y > .77 ? B.nguc : B.hong, '#e2b23c', 6); } g.ong([[1.112, .066, .070, 0, 0], [1.10, .066, .070, 0, 0]], 4, B.dau, da, { min: 1 }); } [-1, 1].forEach((s) => giay(s, 'hong')); }

    // ── Tóc: chỏm tóc dày có sợi, đường chân tóc riêng từng kiểu ──
    const M = DY, dk = L.dau, biNon = ['luoi', 'tai', 'non', 'bh', 'ketbv'].includes(dk);
    const soi = (az, v) => .0016 * Math.sin(az * 47 + v * 3) + .0012 * Math.sin(az * 83 + v * 9);
    const KT = { dinh: [58, 74, 103, .0085, 0], ngan: [80, 86, 112, .014, 0], re: [64, 84, 112, .015, 0], xoan: [66, 84, 112, .024, 0], bob: [80, 96, 110, .016, .085], bim: [63, 84, 114, .0105, 0], duoi: [61, 80, 112, .010, 0], dai: [64, 92, 112, .015, .30] }[L.toc] || [70, 84, 110, .014, 0];
    const rad = Math.PI / 180, mauToc = (u, v) => { const s = Math.sin(u * 290) * .5 + Math.sin(u * 163 + 2) * .5; return tronMau(toc, '#6a4a38', Math.max(0, .10 + s * .13 + (v < .4 ? .05 : 0))); };
    const bien = (az) => { const a = Math.abs(az), t1 = em(.55, 1.15, a), t2 = em(1.35, 1.95, a); let p = KT[0] + (KT[1] - KT[0]) * t1; p += (KT[2] - p) * t2; if (L.toc === 'ngan' || L.toc === 'bob') p += 2.6 * Math.sin(az * 17) * (1 - t1); if (L.toc === 're') p -= 9 * em(.5, -.2, Math.abs(az - .42)) ; if (L.toc === 'dinh') p += 1.2 * Math.sin(az * 31); return p * rad; };
    g.mat(84, 20, true, (u, v) => {
      let az = u * Math.PI * 2; if (az > Math.PI) az -= Math.PI * 2;
      const mep = bien(az), pol = Math.max(.001, v * mep), d = huong(az, pol), p = matDau(d[0], d[1], d[2] > 0 ? d[2] * .999 : d[2], false);
      let day = KT[3] * (1 - .72 * Math.pow(v, 5)); if (biNon) day *= .45;
      if (L.toc === 'xoan' && !biNon) day += .008 * Math.sin(az * 9 + v * 14) * Math.sin(v * 17 + az * 4) * (1 - v * .4);
      if (L.toc === 'dinh' && !biNon) day += .004 * Math.max(0, 1 - v * 1.6) + .0015 * Math.sin(az * 61 + v * 40);
      if (L.toc === 're' && !biNon) day += .010 * em(.0, .8, d[0] < .03 ? .5 - d[0] : 0) * (1 - v) - .006 * Math.exp(-((d[0] - .34) ** 2) / .0016) * (d[2] > -.3 ? 1 : 0);
      day += soi(az, v) * em(0, .3, v);
      return [p[0] + d[0] * day, p[1] + M + d[1] * day, p[2] + .006 + d[2] * day];
    }, B.dau, mauToc);
    if (KT[4]) { // tóc xoã: rèm tóc từ ngang tai rơi xuống, ôm gáy
      const dai = KT[4], cat = L.toc === 'bob' ? 1.02 : 1.0;
      g.mat(46, 14, false, (u, v) => { const az = cat + u * (Math.PI * 2 - cat * 2), s = Math.sin(az), c = Math.cos(az), cuoi = 1 - (L.toc === 'bob' ? .10 : .22) * Math.pow(v, 2), r = 1 + .02 * Math.sin(az * 23) + .012 * Math.sin(az * 41 + v * 5);
        return [s * .0935 * cuoi * r, M + .010 - v * (.105 + dai * .62) - .010 * Math.sin(az * 13) * v, .004 + c * .104 * cuoi * r - (c < 0 ? .012 * Math.sin(v * 2.4) * (dai > .2 ? 1.6 : .4) : 0)]; },
      (x, y) => { const t = em(1.06, .93, y); return [[B.dau, 1 - t * .85], [B.nguc, t * .85]]; }, mauToc, { lat: false });
    }
    const duoi = (x, y, z, dx, dz, dai, r, no) => { const d = []; for (let i = 0; i <= 7; i++) { const t = i / 7; d.push([y - dai * t, r * (t < .12 ? .62 : Math.sin(Math.min(1, t * 1.25 + .18) * Math.PI * .86) * .95 + .12), r * .9 * (t < .12 ? .62 : Math.sin(Math.min(1, t * 1.25 + .18) * Math.PI * .86) * .95 + .12), x + dx * Math.sin(t * 1.6), z + dz * Math.sin(t * 1.9)]); } d.push([y - dai - .006, .002, .002, d[7][3], d[7][4]]); g.ong(d, 14, (a, yy) => { const t = em(y - .04, y - dai, yy) * .55; return [[B.dau, 1 - t], [B.nguc, t]]; }, (u, v) => mauToc(u * .6, v), { min: 2, f: (a, v) => 1 + .06 * Math.sin(a * 5) }); g.ong([[y + .010, r * .50, r * .50, x, z], [y, r * .78, r * .78, x, z], [y - .012, r * .56, r * .56, x + dx * .05, z]], 10, B.dau, no || '#b8322a', { min: 2 }); };
    if (L.toc === 'bim') [-1, 1].forEach((s) => duoi(s * .086, M - .030, -.022, s * .022, .012, .150, .0235));
    if (L.toc === 'duoi') { if (dk === 'non' || dk === 'ketbv') duoi(0, M - .055, -.088, 0, -.018, .20, .024, '#2c2523'); else duoi(0, M + .030, -.104, 0, -.034, lon ? .25 : .215, .030, lon ? '#3a3232' : '#b8322a'); }

    // ── Kính, đồ đội đầu ──
    if (L.mat !== 'khong') { const m = L.mat === 'ram' ? '#15110f' : '#2b2a2e'; [-1, 1].forEach((s) => { g.hinh(new T.TorusGeometry(.0185, .0018, 6, 22), S3.mt(s * .0305, M + .009, .0965, 0, s * .16), B.dau, m); if (L.mat === 'ram') g.hinh(new T.CircleGeometry(.018, 18), S3.mt(s * .0305, M + .009, .0962, 0, s * .16), B.dau, '#17191d'); const a = new T.Vector3(s * .049, M + .011, .0945), b = new T.Vector3(s * .083, M + .008, .004), d = b.clone().sub(a), h = d.length(); g.hinh(new T.CylinderGeometry(.0014, .0014, h, 5), new T.Matrix4().compose(a.add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)), B.dau, m); }); g.hinh(new T.CylinderGeometry(.0015, .0015, .022, 5), S3.mt(0, M + .012, .099, 0, 0, Math.PI / 2), B.dau, m); }
    const vanh = (ds, m, w) => g.ong(ds, 30, B.dau, m, w);
    if (dk === 'non') { // nón lá: chóp lá cọ, vành tre, quai lụa
      g.mat(48, 12, true, (u, v) => { const a = u * Math.PI * 2, r = .004 + .205 * v; return [Math.sin(a) * r, M + .186 - .140 * v + .0012 * Math.sin(a * 40), .002 + Math.cos(a) * r]; }, B.dau, (u, v) => tronMau('#e6d8b4', '#b99f6c', (Math.abs((v * 12) % 1 - .5) < .14 ? .55 : .08) + (Math.sin(u * 250) > .5 ? .12 : 0)));
      g.mat(48, 4, true, (u, v) => { const a = u * Math.PI * 2, r = .208 - .120 * v; return [Math.sin(a) * r, M + .046 + .050 * v, .002 + Math.cos(a) * r]; }, B.dau, '#a08a5e');
      [-1, 1].forEach((s) => g.ong([[M + .055, .004, .009, s * .088, .012], [M - .05, .003, .008, s * .074, .020], [M - .118, .003, .007, s * .020, .030]], 6, B.dau, '#b86a78'));
    } else if (dk === 'luoi' || dk === 'ketbv') { const m = dk === 'luoi' ? '#2f5f96' : '#33465c'; g.mat(34, 10, true, (u, v) => { const a = u * Math.PI * 2, pol = v * 78 * rad, d = huong(a, pol), p = matDau(d[0], d[1], d[2], false); return [p[0] * 1.12 + d[0] * .006, p[1] + M + .012 + d[1] * .012, p[2] * 1.10 + .006]; }, B.dau, (u, v) => (dk === 'ketbv' && v > .82 ? '#1f2a37' : m)); g.mat(16, 4, false, (u, v) => { const a = (u - .5) * 2.0, r = .098 + .066 * v * Math.cos(a * .72); return [Math.sin(a) * r * .92, M + .032 - .022 * v * Math.cos(a), .006 + Math.cos(a) * r]; }, B.dau, dk === 'luoi' ? '#264f7e' : '#181d24', { lat: true }); if (dk === 'ketbv') g.cau(0, M + .062, .103, .012, .014, .005, B.dau, '#d3b04a', 8); }
    else if (dk === 'tai') vanh([[M + .138, .004, .004, 0, 0], [M + .134, .060, .066, 0, 0], [M + .108, .090, .100, 0, .002], [M + .052, .097, .110, 0, .004], [M + .046, .100, .112, 0, .004], [M + .020, .150, .160, 0, .006], [M + .016, .150, .160, 0, .006], [M + .042, .098, .108, 0, .004]], '#77804f', { f: (a, v) => 1 + .014 * Math.sin(a * 5) * v });
    else if (dk === 'bh') { vanh([[M + .146, .004, .004, 0, -.004], [M + .140, .052, .058, 0, -.004], [M + .105, .098, .112, 0, -.004], [M + .040, .113, .128, 0, -.002], [M + .000, .110, .124, 0, -.004], [M + .004, .096, .106, 0, -.004]], '#b23a2e', { dy: (a, v) => (Math.cos(a) > .2 ? .030 * Math.cos(a) * v : 0) }); g.mat(12, 3, false, (u, v) => { const a = (u - .5) * 1.8, r = .120 + .040 * v; return [Math.sin(a) * r, M + .048 - .010 * v, Math.cos(a) * r]; }, B.dau, '#1c1b1d', { lat: true }); }
    else if (dk === 'bang') vanh([[M + .060, .0865, .1035, 0, .004], [M + .056, .0905, .1075, 0, .004], [M + .036, .0925, .1095, 0, .005], [M + .032, .088, .105, 0, .005]], '#b92a22', { min: 2 });
    else if (dk === 'hoa') [[.074, .052, .050, '#f1efe6'], [.084, .034, .036, '#e7c0c8'], [.064, .070, .058, '#f1efe6']].forEach(([x, y, z, m]) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.cau(x + .004, M + y + Math.sin(a) * .0085, z + Math.cos(a) * .0085, .0035, .0075, .0075, B.dau, m, 7); } g.cau(x + .008, M + y, z, .004, .0045, .0045, B.dau, '#e0b23a', 6); });
    else if (dk === 'nghe') { g.hinh(new T.TorusGeometry(.108, .0065, 8, 28, Math.PI), S3.mt(0, M + .012, 0), B.dau, '#26282c'); [-1, 1].forEach((s) => { g.hinh(new T.CylinderGeometry(.030, .030, .020, 18), S3.mt(s * .098, M - .004, 0, 0, 0, Math.PI / 2), B.dau, '#2c2f34'); g.hinh(new T.CylinderGeometry(.023, .023, .022, 18), S3.mt(s * .100, M - .004, 0, 0, 0, Math.PI / 2), B.dau, '#9aa2a8'); }); }

    // ── Ba lô, đồ cầm tay ──
    if (o.cap) { const m = o.mauCap || ['#2f5f96', '#9a3440', '#3c7358'][(o.hat || 0) % 3]; g.mat(22, 14, true, (u, v) => { const a = u * Math.PI * 2, f = v * Math.PI, e = .55, x = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e, z = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e, r = Math.pow(Math.sin(f), .38); return [x * .108 * r, .865 + Math.cos(f) * .150, -.150 + z * .060 * r]; }, B.nguc, (u, v) => (v > .60 && v < .64 ? tronMau(m, '#000000', .45) : m)); g.hop(0, .80, -.213, .150, .105, .022, B.nguc, tronMau(m, '#000000', .14)); g.hop(0, .842, -.225, .132, .006, .004, B.nguc, '#c9c4b8'); [-1, 1].forEach((s) => g.mat(3, 14, false, (u, v) => { const a = v * Math.PI * 1.02; return [s * (.072 + .012 * Math.sin(a)) + (u - .5) * .026, .925 + Math.cos(a) * .112, -.006 + Math.sin(a) * .098 - .012]; }, B.nguc, tronMau(m, '#000000', .30))); }
    const cam = k ? k.cam : L.tay, HT = B.khuyuT, tx = .150, ty = .585, tz = .03;
    if (cam === 'sach') { g.hop(tx, ty + .010, tz + .014, .030, .170, .125, HT, '#9c3328'); g.hop(tx, ty + .012, tz + .018, .024, .160, .122, HT, '#eae3d2'); }
    if (cam === 'may') { g.hop(tx + .004, ty + .030, tz + .020, .018, .155, .22, HT, '#4c545c'); }
    if (cam === 'bmi') g.mat(14, 10, true, (u, v) => { const a = u * 6.2832, f = v * Math.PI, r = Math.sin(f) ** .6; return [tx + Math.sin(a) * .024 * r, ty + .020 + Math.cos(a) * .022 * r, tz + .03 - Math.cos(f) * .105]; }, HT, (u, v) => (Math.sin(v * 26) > .7 && u > .25 && u < .85 ? '#e6bd7c' : '#b8752f'));
    if (cam === 'bong') { g.hinh(new T.CylinderGeometry(.004, .004, .19, 6), S3.mt(tx, ty + .05, tz + .03, .3), HT, '#e9e2cf'); for (let i = 0; i < 9; i++) g.cau(tx + (q() - .5) * .07, ty + .185 + (q() - .5) * .08, tz + .070 + (q() - .5) * .07, .048, .044, .046, HT, i % 3 ? '#e9a9bb' : '#f0c0cd', 9); }
    if (cam === 'cc') { g.hinh(new T.CylinderGeometry(.004, .004, .30, 6), S3.mt(tx, ty + .10, tz + .04, .25), HT, '#c9a66a'); for (let i = 0; i < 4; i++) { const h = new T.Shape(); h.moveTo(0, 0); h.lineTo(.085, .010); h.lineTo(.042, .056); h.closePath(); g.hinh(new T.ShapeGeometry(h), S3.mt(tx, ty + .245, tz + .086, 0, .25, i * Math.PI / 2), HT, ['#c8402f', '#e0b23a', '#3a78a8', '#4a8a5c'][i]); } }
    if (cam === 'co') { g.hinh(new T.CylinderGeometry(.0045, .0045, .44, 6), S3.mt(tx, ty + .14, tz + .05, .22), HT, '#c9a66a'); g.mat(8, 4, false, (u, v) => [tx + .004 + u * .19, ty + .345 - v * .125 + .006 * Math.sin(u * 5), tz + .098 + .012 * Math.sin(u * 6)], HT, '#c8241c'); const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? .0133 : .034; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } g.hinh(new T.ShapeGeometry(h), S3.mt(tx + .098, ty + .285, tz + .1125), HT, '#f3c22e'); }
    if (cam === 'banh') g.cau(tx + .02, ty + .015, tz + .06, .095, .095, .095, HT, '#e8e6df', 18);
    if (cam === 'bh') { g.mat(22, 8, true, (u, v) => { const d = huong(u * 6.2832, v * 1.75); return [tx + .02 + d[0] * .115, ty - .055 + d[1] * .105, tz + .05 + d[2] * .125]; }, HT, '#3d6a8a'); }
    if (cam === 'quat') { g.hinh(new T.CylinderGeometry(.006, .006, .16, 6), S3.mt(tx, ty + .03, tz + .07, 1.2), HT, '#9a7a48'); g.mat(16, 4, true, (u, v) => { const a = u * 6.2832; return [tx + Math.sin(a) * .115 * v, ty + .11 + Math.cos(a) * .10 * v, tz + .175 + .02 * Math.cos(a) * v]; }, HT, (u) => (Math.sin(u * 120) > 0 ? '#d3bb84' : '#bfa56c')); }
    if (cam === 'choi') { g.hinh(new T.CylinderGeometry(.010, .012, 1.05, 8), S3.mt(tx - .01, ty - .10, tz + .14, -.30), HT, '#b08a50'); g.mat(18, 5, true, (u, v) => { const a = u * 6.2832, r = .016 + .085 * v; return [tx - .01 + Math.sin(a) * r * 1.25, ty - .52 - .20 * v, tz + .272 + .070 * v + Math.cos(a) * r * .5]; }, HT, (u) => (Math.sin(u * 90) > 0 ? '#9a7440' : '#7d5c30')); }

    // ── Ghép xương ──
    const ti = lon ? (nu ? 1.205 : 1.275) : (o.cao || 1), dauNho = lon ? .865 : 1;
    const fix = (L2) => { if (!lon) return; for (let i = 0; i < L2.p.length / 3; i++) { let w = 0; for (let j = 0; j < 4; j++) if (L2.si[i * 4 + j] === B.dau) w += L2.sw[i * 4 + j]; if (w > 0) { const s = 1 + (dauNho - 1) * w; L2.p[i * 3] *= s; L2.p[i * 3 + 1] = 1.055 + (L2.p[i * 3 + 1] - 1.055) * s; L2.p[i * 3 + 2] *= s; } } };
    fix(g); fix(mat);
    const goc = new T.Group(), xs = XUONG.map(() => new T.Bone());
    XUONG.forEach((x, i) => { const c = x[1]; if (c < 0) { xs[i].position.set(x[2], x[3], x[4]); goc.add(xs[i]); } else { xs[i].position.set(x[2] - XUONG[c][2], x[3] - XUONG[c][3], x[4] - XUONG[c][4]); xs[c].add(xs[i]); } });
    goc.updateMatrixWorld(true);
    const khung = new T.Skeleton(xs), tx2 = veMat(da, { lon, nu, hat: (o.hat || 1) + 11, bac: k && k.bac, gia: k && k.bac });
    const than3 = new T.SkinnedMesh(g.geo(), S3.vl('vai')), mat3 = new T.SkinnedMesh(mat.geo(), new T.MeshStandardMaterial({ map: tx2, roughness: .62, vertexColors: true }));
    [than3, mat3].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; goc.add(m); m.bind(khung, new T.Matrix4()); });
    mat3.castShadow = !lon;
    goc.scale.setScalar(ti); goc.rotation.order = 'YXZ';
    return new Nguoi(goc, xs, tx2, { ti, hat: o.hat || 1, cam, lon, cao: 1.30 * ti * (lon ? .985 : 1), dai: lon ? k.duoi === 'aodai' : /^aodai/.test(L.ao) });
  }

  // ── Cử động: mọi dáng tính bằng góc khớp, đổi dáng thì trôi mềm sang dáng mới ──
  const N = XUONG.length;
  function Nguoi(goc, xs, tex, o) { Object.assign(this, o); this.goc = goc; this.xs = xs; this.tex = tex; this.tu = 'dung'; this.ph = 0; this.v = 0; this.t = o.hat * 1.7; this.gocQuay = 0; this.muon = 0; this.r = new Float32Array(N * 3); this.y = 0; this.chop = 1 + o.hat % 4; this.lam = null; this.doc = false; }
  Nguoi.prototype = {
    /** Một động tác ngắn chồng lên dáng đang có: 'vay' (vẫy tay), 'da' (đá cầu), 'noi' (nói chuyện), 'quet'. */
    dien(kieu, ms) { this.lam = { kieu, t: 0, dai: (ms || 1400) / 1000 }; },
    khung(dt) {
      this.t += dt; const t = this.t, a = new Float32Array(N * 3), R = (b, x, y, z) => { const i = B[b] * 3; a[i] += x || 0; a[i + 1] += y || 0; a[i + 2] += z || 0; };
      let y = 0, x = 0; const tho = Math.sin(t * 1.5);
      if (this.tu === 'dung') {
        // đứng thật: dồn trọng tâm sang một chân, vai và hông lệch nhau, thở, thỉnh thoảng nhìn quanh
        const s = Math.sin(t * .23 + this.hat), l = s > 0 ? 1 : -1, m = em(.05, .5, Math.abs(s)) * (this.dai ? .22 : 1); // mặc áo dài đứng khép chân, đầu gối không đẩy vạt áo
        R('hong', 0, l * .05 * m, l * .045 * m); R('nguc', .02 + tho * .010, -l * .06 * m, -l * .06 * m); x = l * .012 * m; y = -.004 * m;
        R(l > 0 ? 'dui2' : 'dui1', -.16 * m, 0, l * -.04 * m); R(l > 0 ? 'goi2' : 'goi1', .26 * m); R(l > 0 ? 'ban2' : 'ban1', -.10 * m);
        R(l > 0 ? 'dui1' : 'dui2', .01, 0, -l * .05 * m);
        R('dau', .02 + Math.sin(t * .37 + this.hat) * .05, Math.sin(t * .29 + this.hat * 2) * .30 * em(.2, .9, Math.abs(Math.sin(t * .11 + this.hat))), l * .03 * m);
        R('vaiT', .05 + tho * .012, 0, .085); R('vaiP', .05 + tho * .012, 0, -.085); R('khuyuT', -.20); R('khuyuP', -.20);
      } else if (this.tu === 'di') {
        const v = this.v, c = em(2.4, 5.2, v), b = .40 + .30 * c, p = this.ph, sn = Math.sin(p), co = Math.cos(p), k = Math.min(1, v / .9);
        R('dui1', (-sn * b - .10 * c) * k); R('dui2', (sn * b - .10 * c) * k);
        R('goi1', (.12 + (.62 + .75 * c) * Math.max(0, co * .85 - sn * .25) ** 1.2) * k); R('goi2', (.12 + (.62 + .75 * c) * Math.max(0, -co * .85 + sn * .25) ** 1.2) * k);
        R('ban1', (.10 * sn - .18 * Math.max(0, co)) * k); R('ban2', (-.10 * sn - .18 * Math.max(0, -co)) * k);
        R('vaiT', sn * (.42 + .28 * c) * k, 0, .09); R('vaiP', -sn * (.42 + .28 * c) * k, 0, -.09); R('khuyuT', -(.22 + 1.05 * c + .16 * Math.max(0, -sn)) * k); R('khuyuP', -(.22 + 1.05 * c + .16 * Math.max(0, sn)) * k);
        R('hong', .03 + .05 * c, sn * .10 * k, co * .030 * k); R('nguc', .05 + .10 * c, -sn * .17 * k, -co * .035 * k); R('dau', -.05 - .10 * c, sn * .06 * k, 0);
        y = ((1 - Math.cos(p * 2)) * .5 - .5) * (.018 + .030 * c) * k - .010 * k;
      } else if (this.tu === 'ngoi') { // ngồi trên thành bồn cây, ghế nhựa
        y = -(this.ngoi || .30); R('hong', -.04); R('dui1', -1.48, -.10, 0); R('dui2', -1.48, .10, 0); R('goi1', 1.42); R('goi2', 1.36); R('nguc', .16 + tho * .012); R('dau', this.doc ? .34 : .05, this.doc ? 0 : Math.sin(t * .31 + this.hat) * .3);
        if (this.doc) { R('vaiT', -.62, 0, -.10); R('vaiP', -.62, 0, .10); R('khuyuT', -1.10, 0, -.30); R('khuyuP', -1.10, 0, .30); } else if (this.go) { const g = Math.max(0, Math.sin(t * .7 + this.hat)) * .05; R('vaiT', -.58, 0, .02); R('vaiP', -.58, 0, -.02); R('khuyuT', -.98 + Math.sin(t * 9) * g, 0, -.10); R('khuyuP', -.98 + Math.sin(t * 8 + 1) * g, 0, .10); } else { R('vaiT', -.42, 0, .04); R('vaiP', -.42, 0, -.04); R('khuyuT', -.72); R('khuyuP', -.72); }
      } else if (this.tu === 'xom') { // ngồi xổm chơi ô ăn quan, một tay rải sỏi
        y = -.455; const r = em(.2, .9, Math.sin(t * .9 + this.hat) * .5 + .5); R('hong', .34); R('dui1', -2.28, -.30, .10); R('dui2', -2.28, .30, -.10); R('goi1', 2.36); R('goi2', 2.36); R('ban1', -.44); R('ban2', -.44); R('nguc', .34 + tho * .01); R('dau', .10, Math.sin(t * .45) * .16);
        R('vaiP', -1.05 - .22 * r, 0, -.10 + .18 * Math.sin(t * .9)); R('khuyuP', -.45 + .30 * r); R('vaiT', -.92, 0, .22); R('khuyuT', -1.45, 0, -.35);
      }
      else if (this.tu === 'keo') { // kéo co: ngả hẳn người ra sau, hai tay ghì dây, chân trước đạp đất
        const g = (this.luc || 0) * .16; y = -.085 - g * .3; R('hong', -.40 - g); R('dui1', -.34); R('goi1', .30); R('ban1', .40); R('dui2', .12); R('goi2', .62); R('ban2', -.10); R('nguc', .10 + tho * .01); R('dau', .22, 0, 0);
        R('vaiT', -.92 + g, 0, -.10); R('khuyuT', -.34 - g * 2); R('vaiP', -.80 + g, 0, .10); R('khuyuP', -.62 - g * 2);
      } else if (this.tu === 'cau') { // cầm cần câu bằng hai tay, mắt nhìn phao
        R('hong', 0, 0, .02); R('dui1', -.04, 0, .03); R('dui2', .03, 0, -.03); R('nguc', .05 + tho * .012); R('dau', .12 + Math.sin(t * .4) * .03, Math.sin(t * .23 + this.hat) * .12); R('vaiT', -.50, 0, -.14); R('khuyuT', -1.02); R('vaiP', -.40, 0, .12); R('khuyuP', -.92);
      }
      const L = this.lam;
      if (L) {
        L.t += dt; const u = L.t / L.dai, k = em(0, .18, u) * em(1, .80, u), i = B.vaiP * 3, j = B.khuyuP * 3;
        if (L.kieu === 'vay') { a[i] += (-.25 - a[i]) * k; a[i + 2] += (-2.45 - a[i + 2]) * k; a[j] += (-.25 - a[j]) * k; a[j + 2] += (.45 + Math.sin(L.t * 11) * .38) * k; R('dau', 0, 0, -.06 * k); }
        else if (L.kieu === 'da') { R('dui2', -1.05 * k, 0, 0); R('goi2', .62 * em(0, .3, u) * em(.7, .35, u)); R('nguc', -.10 * k); R('vaiT', .1, 0, .75 * k); R('vaiP', .1, 0, -.75 * k); }
        else if (L.kieu === 'noi') { a[i] += (-.55 + Math.sin(L.t * 3.1) * .16 - a[i]) * k; a[j] += (-1.15 + Math.sin(L.t * 4.3) * .25 - a[j]) * k; R('dau', Math.sin(L.t * 3.7) * .05 * k, 0, Math.sin(L.t * 2.1) * .05 * k); }
        else if (L.kieu === 'quet') { const s = Math.sin(L.t * 3.4); R('hong', .16 * k, s * .14 * k); R('nguc', .22 * k, s * .22 * k); R('vaiT', -.45 * k, 0, (-.10 + s * .24) * k); R('khuyuT', -.10 * k); R('vaiP', -.85 * k, 0, .35 * k); R('khuyuP', -.60 * k); R('dau', .16 * k, -s * .12 * k); }
        else if (L.kieu === 'mung') { const s = Math.sin(L.t * 12) * .12; a[B.vaiT * 3] *= 1 - k; a[i] *= 1 - k; R('vaiT', 0, 0, (2.55 + s) * k); R('vaiP', 0, 0, (-2.55 - s) * k); a[B.khuyuT * 3] += (-.18 - a[B.khuyuT * 3]) * k; a[j] += (-.18 - a[j]) * k; R('dau', -.16 * k); R('dui1', -.10 * k); R('dui2', -.10 * k); R('goi1', .22 * k); R('goi2', .22 * k); }
        else if (L.kieu === 'so') { const o = B.khuyuT * 3; R('nguc', .16 * k); R('dau', .20 * k, Math.sin(L.t * 9) * .16 * k); a[B.vaiT * 3] += (-2.15 - a[B.vaiT * 3]) * k; a[i] += (-2.15 - a[i]) * k; R('vaiT', 0, 0, .10 * k); R('vaiP', 0, 0, -.10 * k); a[o] += (-1.95 - a[o]) * k; a[j] += (-1.95 - a[j]) * k; }
        else if (L.kieu === 'trung') { R('hong', -.16 * k); R('nguc', -.14 * k, Math.sin(L.t * 20) * .10 * k); R('dau', .20 * k); R('vaiT', -.70 * k, 0, .55 * k); R('vaiP', -.70 * k, 0, -.55 * k); R('khuyuT', -.60 * k); R('khuyuP', -.60 * k); R('dui2', .30 * k); R('goi2', .25 * k); }
        else if (L.kieu === 'nem') { const g = em(0, .35, u), h = em(.35, .55, u); R('hong', .10 * h * k, (.35 * g - .75 * h) * k); R('nguc', (-.10 * g + .22 * h) * k, (.25 * g - .45 * h) * k); a[i] += ((-2.7 * g + 1.9 * h) - a[i]) * k; a[j] += ((-1.2 * g + .95 * h) - a[j]) * k; R('vaiT', -.5 * g * k, 0, .2 * k); R('dui1', -.28 * h * k); R('dui2', .22 * h * k); }
        if (u >= 1) this.lam = null;
      }
      if (this.cam && !this.doc && (!L || L.kieu !== 'quet') && this.tu !== 'xom') { const i = B.khuyuT * 3; if (['sach', 'may', 'bh'].includes(this.cam)) { if (this.cam === 'bh') a[i] -= .15; else if (this.tu !== 'di') { a[i] -= .30; } } else if (this.cam === 'choi') { R('vaiT', -.34, 0, -.04); R('khuyuT', -.25); } else if (this.tu !== 'ngoi') { a[i] -= .95; R('vaiT', -.10); } else a[i] -= .35; }
      // trôi mềm
      const m = 1 - Math.exp(-dt * (this.tu === 'di' ? 16 : 9)); for (let i = 0; i < a.length; i++) this.r[i] += (a[i] - this.r[i]) * (this.moi ? m : 1); this.moi = true;
      this.yy = (this.yy === undefined ? y : this.yy + (y - this.yy) * m);
      for (let i = 0; i < N; i++) this.xs[i].rotation.set(this.r[i * 3], this.r[i * 3 + 1], this.r[i * 3 + 2]);
      this.xs[0].position.y = XUONG[0][3] + this.yy; this.xs[0].position.x = x;
      let d = this.muon - this.gocQuay; d = Math.atan2(Math.sin(d), Math.cos(d)); this.gocQuay += d * (1 - Math.exp(-dt * 9)); this.goc.rotation.y = this.gocQuay;
      this.chop -= dt; if (this.chop < 0) { this.tex.offset.x = .5; if (this.chop < -.12) { this.tex.offset.x = 0; this.chop = 2 + ((t * 7.3 + this.hat) % 3.6); } }
    },
    quay(goc, ngay) { this.muon = goc; if (ngay) this.gocQuay = goc; },
    bo() { this.goc.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); this.tex.dispose(); if (this.goc.parent) this.goc.parent.remove(this.goc); },
  };
  S3.nguoi = nguoi;
})(window);
