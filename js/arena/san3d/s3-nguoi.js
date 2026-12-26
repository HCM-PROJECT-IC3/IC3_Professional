/* ============================================================
   js/arena/san3d/s3-nguoi.js — người trong Sân trường 3D: học sinh theo bộ đồ ở Tủ đồ, thầy cô và cô bác quanh trường.
   Mỗi người một lưới liền có xương (da, quần áo, tóc là màu theo đỉnh), mắt là khối riêng có mí chớp. Chất từng đỉnh (chat): 0 vải, 1 da, 2 tóc.
     EduSan3D.nguoi(look, o)   → { goc, dung(tu), khung(dt), ... }    look: bộ đồ của EduArenaBanCore; o.lon: kiểu người lớn
   Tỉ lệ hoạt hình nhẹ: trẻ chín tuổi cao 1,34 m, đầu bằng 1/5 thân; người lớn cao 1,56 tới 1,68 m.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3 || !S3.Dau) return;
  const { DY, em, tronMau, huong, matDau, veMat } = S3.Dau; // đầu, tóc, chất liệu: s3-dau.js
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

  function Luoi(ct) { this.p = []; this.c = []; this.i = []; this.si = []; this.sw = []; this.u = []; this.h = []; this.loai = 0; this.ct = ct || 1; }
  const _c = new T.Color();
  /** Lưới tham số: fn(u, v) → [x, y, z]; w(x, y, z, u, v) → [[xương, trọng số], ...]; mau: màu hoặc hàm(u, v). vong: khép kín theo u. */
  Luoi.prototype.mat = function (nu, nv, vong, fn, w, mau, o) {
    if (this.ct < 1) { nu = Math.max(Math.min(nu, 5), Math.round(nu * this.ct)); nv = Math.max(Math.min(nv, 4), Math.round(nv * this.ct)); } // người đứng xa: lưới thưa hơn
    const goc = this.p.length / 3, cu = vong ? nu : nu + 1; o = o || {};
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cu; i++) {
      const u = i / nu, v = j / nv, q = fn(u, v); this.p.push(q[0], q[1], q[2]);
      _c.set(typeof mau === 'function' ? mau(u, v, q) : mau); this.c.push(_c.r, _c.g, _c.b);
      const ww = typeof w === 'number' ? [[w, 1]] : w(q[0], q[1], q[2], u, v); let t = 0; for (const k of ww) t += k[1];
      for (let k = 0; k < 4; k++) { this.si.push(ww[k] ? ww[k][0] : 0); this.sw.push(ww[k] ? ww[k][1] / t : 0); }
      const uu = o.uv ? o.uv(q) : [0, 0]; this.u.push(uu[0], uu[1]); this.h.push(this.loai);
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
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(mt); this.p.push(v.x, v.y, v.z); this.c.push(r, g, b); this.si.push(w, 0, 0, 0); this.sw.push(1, 0, 0, 0); this.u.push(0, 0); this.h.push(this.loai); }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(goc + geo.index.getX(i)); else for (let i = 0; i < a.count; i++) this.i.push(goc + i);
    return this;
  };
  Luoi.prototype.hop = function (x, y, z, w, h, d, b, mau, r) { r = r || []; const m = S3.mt(x, y, z, r[0], r[1], r[2]); m.scale(new T.Vector3(w, h, d)); return this.hinh(new T.BoxGeometry(1, 1, 1).toNonIndexed(), m, b, mau); };
  Luoi.prototype.geo = function () {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('chat', new T.Float32BufferAttribute(this.h, 1));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals();
    return g;
  };

  /** Tối góc: dưới cằm, nách, trong ống tay, dưới gấu váy. Khối ăn vào nhau, không như búp bê ghép. */
  function toiGoc(g) {
    for (let i = 0; i < g.h.length; i++) {
      const x = Math.abs(g.p[i * 3]), y = g.p[i * 3 + 1], z = g.p[i * 3 + 2], da = g.h[i] === 1; if (g.h[i] === 2) continue; let k = 1;
      if (da && x < .06) k *= 1 - .34 * em(1.085, 1.05, y) * em(.97, 1.03, y); // cổ dưới cằm
      if (y > .70 && y < 1.0) k *= 1 - .38 * Math.exp(-(((x - .113) / .012) ** 2)) * em(1.0, .93, y) * em(.70, .84, y); // nách, mạn sườn
      if (da && x > .12) k *= 1 - .30 * em(.77, .85, y); // tay trong ống tay áo
      if (y > .36 && y < .66) k *= 1 - .30 * em(.034, .008, x) * (Math.abs(z) < .09 ? 1 : 0); // giữa hai chân
      if (da && x < .11) k *= 1 - .34 * em(.33, .44, y); // chân dưới gấu váy, quần đùi
      g.c[i * 3] *= k; g.c[i * 3 + 1] *= k * (da ? .97 : 1); g.c[i * 3 + 2] *= k * (da ? .95 : 1);
    }
  }

  // ── Dựng một người ──
  function nguoi(look, o) {
    o = o || {};
    const k = o.lon ? LON[o.lon] || LON.tin : null, lon = !!k, L = k ? { toc: k.toc, da: k.da, mat: k.mat || 'khong', dau: k.dau || 'khong', tay: 'khong', ao: 'lon' } : look;
    const da = DA[L.da] || DA.b, nu = k ? !!k.nu : NU.includes(L.toc), g = new Luoi(o.net), q = S3.ngau((o.hat || 3) * 131 + 7), toc = k && k.bac ? '#a9a59c' : TOC[L.toc] || TOC.ngan;
    const than = (x, y) => { const t = em(.70, .84, y), v = em(.985, 1.03, y); return [[B.hong, 1 - t], [B.nguc, t]].concat(v > 0 && y > 1.03 ? [[B.dau, v * .25]] : []); };
    const tayW = (s) => { const a = s > 0 ? B.vaiT : B.vaiP, b = a + 1; return (x, y) => { const t = em(.83, .77, y), n = em(.955, 1.02, y) * .45; return [[a, (1 - t) * (1 - n)], [b, t], [B.nguc, n]]; }; };
    const chanW = (s) => { const a = s > 0 ? B.dui1 : B.dui2; return (x, y) => { const t = em(.395, .315, y), f = em(.085, .05, y), h = em(.60, .70, y); return [[a, (1 - t) * (1 - h * .8)], [a + 1, t * (1 - f)], [a + 2, f], [B.hong, h * .8]]; }; };
    const nhan = (m, b) => { const c1 = m, c2 = tronMau(m, '#000000', b || .12); return (u, v) => (Math.sin(u * 41 + v * 23) * Math.sin(v * 31 + u * 7) > .35 ? tronMau(c1, c2, .12) : c1); }; // sắc vải; nếp nhăn do vật liệu vẽ (s3-dau.js)
    const rong = lon ? (nu ? 1.02 : 1.10) : 1;

    // đầu, cổ, tai
    const uv = (p) => { const x = p[0], y = p[1] - DY, z = p[2]; return z > .012 ? [x / .2 + .5, y / .26 + .5] : [.012, .98]; };
    const mat = new Luoi(o.net);
    mat.mat(56, 48, true, (u, v) => { const d = huong(u * Math.PI * 2, v * Math.PI), p = matDau(d[0], d[1], d[2], lon); return [p[0], p[1] + DY, p[2] + .006]; }, B.dau, '#ffffff', { uv });
    g.loai = 1;
    g.ong([[1.11, .037, .040, 0, -.006], [1.06, .036, .038, 0, -.008], [1.02, .046, .043, 0, -.01], [.99, .075, .05, 0, -.01]], 14, (x, y) => [[B.dau, em(1.04, 1.09, y)], [B.nguc, 1 - em(1.04, 1.09, y)]], tronMau(da, '#7a3a26', .10));
    // tai: vành ngoài, lòng tai lõm, dái tai
    [-1, 1].forEach((s) => { g.mat(16, 9, true, (u, v) => { const a = u * Math.PI * 2, r = Math.sin(v * Math.PI / 2), x = v < .72 ? -.0035 * Math.cos(v / .72 * Math.PI / 2) : .0052 * Math.sin((v - .72) / .28 * Math.PI); return [s * (.0800 + x + .0035 * Math.sin(a) * -r), DY - .014 + Math.cos(a) * .0225 * r - (Math.cos(a) < 0 ? 0 : 0), -.006 - Math.sin(a) * .0135 * r]; }, B.dau, (u, v) => tronMau(da, '#a33a28', v < .6 ? .36 : .16), { lat: s > 0 }); g.cau(s * .0785, DY - .014, -.007, .0065, .0215, .0125, B.dau, tronMau(da, '#c2604c', .16), 10); });
    g.loai = 0;

    // tay: da trần phần dưới ống tay
    const taiDa = (s) => {
      g.loai = 1;
      g.ong([[.93, .030, .031, s * .135, -.004], [.86, .028, .029, s * .141, -.005], [.80, .0250, .027, s * .146, -.007], [.765, .0278, .0268, s * .147, -.003], [.72, .0245, .0240, s * .149, .000], [.665, .0180, .0198, s * .150, .004], [.645, .0165, .019, s * .150, .005]], 10, tayW(s), da, { min: 3 });
      // bàn tay hơi khum: lòng bàn tay, bốn ngón cong dần, ngón cái
      const H = s > 0 ? B.khuyuT : B.khuyuP, m2 = tronMau(da, '#c2604c', .10);
      g.ong([[.654, .0150, .0180, s * .150, .005], [.634, .0140, .0225, s * .1505, .007], [.612, .0130, .0262, s * .150, .010], [.594, .0115, .0258, s * .149, .012], [.584, .0060, .0200, s * .148, .012]], 14, H, da, { vuong: .85 });
      [[.0215, .031], [.0325, .037], [.0010, .034], [-.0100, .026]].forEach((n, i) => { const z = [.0300, .0180, .0060, -.0055][i], dl = [.034, .039, .036, .029][i], cong = .35 + i * .06, P = (t) => [s * (.1495 - Math.sin(t * cong * 2.1) * dl * .52), .594 - Math.sin(t * 1.25) / Math.sin(1.25) * dl, z + .003 * t * (1 - i)]; g.mat(8, 7, true, (u, v) => { const a = u * Math.PI * 2, p = P(v), r = .0064 * (v > .86 ? Math.sqrt(Math.max(0, 1 - ((v - .86) / .14) ** 2)) * .9 : 1 - .12 * v) + .0003 * Math.sin(v * 19); return [p[0] + Math.sin(a) * r, p[1], p[2] + Math.cos(a) * r]; }, H, (u, v) => (v > .8 ? m2 : da)); });
      g.mat(9, 7, true, (u, v) => { const a = u * Math.PI * 2, r = (.0082 - .0018 * v) * (v > .84 ? Math.sqrt(Math.max(0, 1 - ((v - .84) / .16) ** 2)) : 1), b = v * .046; return [s * (.1455 - .010 * v) + Math.sin(a) * r, .630 - b * .86, .022 + b * .42 + Math.cos(a) * r]; }, H, (u, v) => (v > .8 ? m2 : da));
      g.loai = 0;
    };
    const chanDa = (s) => { g.loai = 1; g.ong([[.60, .040, .044, s * .058, -.004], [.50, .044, .047, s * .060, .000], [.42, .042, .045, s * .060, .005], [.355, .0372, .0425, s * .060, .009], [.315, .0340, .0365, s * .060, .002], [.25, .0390, .0445, s * .061, -.012], [.19, .0335, .0375, s * .060, -.012], [.14, .0265, .030, s * .060, -.012], [.075, .0235, .028, s * .060, -.012], [.045, .026, .032, s * .060, -.008]], 16, chanW(s), da, { min: 3 }); g.loai = 0; };
    const ongTay = (s, y, m, r) => { r = r || 1; const d = [[1.004, .002, .002, s * .078, -.007], [1.014, .018, .028, s * .081, -.007], [1.004, .033, .038, s * .097, -.006], [.980, .0385, .043, s * .113, -.005], [.955, .0390, .043, s * .123, -.005]]; const n = Math.max(2, Math.round((.955 - y) / .05)); for (let i = 1; i <= n; i++) { const t = i / n, yy = .955 + (y - .955) * t, duoi = em(.80, .64, yy); d.push([yy, (.0400 - duoi * .0120) * (y > .8 ? 1 + t * .08 : r), (.0430 - duoi * .0130) * (y > .8 ? 1 + t * .08 : r), s * (.127 + .022 * em(.955, .80, yy)), -.005 + duoi * .009]); } d.push([y + .004, .028, .030, d[d.length - 1][3], d[d.length - 1][4]]); g.ong(d, 20, tayW(s), typeof m === 'function' ? m : nhan(m), { min: 2, f: (a, v) => 1 + .022 * Math.sin(a * 3 + v * 17) }); };
    /** Thân áo từ vai xuống gấu. */
    const zT = (y) => { const d = aoDs; if (!d) return .09; for (let i = 0; i < d.length - 1; i++) if (y <= d[i][0] && y >= d[i + 1][0]) { const f = (d[i][0] - y) / (d[i][0] - d[i + 1][0] || 1); return d[i][2] + d[i][4] + (d[i + 1][2] + d[i + 1][4] - d[i][2] - d[i][4]) * f; } const c = d[d.length - 2]; return c[2] + c[4]; };
    let aoDs = null;
    const thanAo = (m, gau, o2) => { o2 = o2 || {}; const no = (o2.no || 1) * rong, xoe = o2.xoe || 0;
      const d = [[1.048, .046, .046, 0, -.008], [1.032, .061, .052, 0, -.008], [1.016, .086, .060, 0, -.007], [.990, .106, .071, 0, -.004], [.92, .115 * no, .084 * no, 0, .001], [.85, .109 * no, .080 * no, 0, .002], [.775, .106 * no, .078 * no, 0, .001]];
      if (nu && lon) { d[4][2] += .014; d[4][4] += .008; d[6][1] -= .010; d[6][2] -= .006; }
      const n = Math.max(1, Math.round((.775 - gau) / .06)); for (let i = 1; i <= n; i++) { const t = i / n, y = .775 + (gau - .775) * t; d.push([y, (.110 + xoe * t + (nu && lon ? .010 : .004) * em(.77, .66, y)) * no, (.082 + xoe * .8 * t + .004 * em(.77, .66, y)) * no, 0, .001]); }
      aoDs = d.slice(); d.push([gau + .006, d[d.length - 1][1] * .86, d[d.length - 1][2] * .86, 0, .001]);
      g.ong(d, o2.min || 30, (x, y) => than(x, y), typeof m === 'function' ? m : nhan(m, .16), { min: 2, vuong: .92, f: (a, v) => 1 + (.010 * Math.sin(a * 5 + v * 9) + .008 * Math.sin(a * 9 - v * 21)) * em(.25, .9, v), dy: o2.co ? (a, v) => -.024 * Math.pow(Math.max(0, Math.cos(a)), 1.6) * (1 - em(0, .16, v)) : null }); }; /* co: cổ áo sơ mi khoét chữ V phía trước, thấy cổ */
    const quanDai = (m, r, eo, chan) => { r = r || 1; eo = eo || 1; g.ong([[.765, .088 * rong * eo, .064, 0, 0], [.72, .099 * rong * eo, .074, 0, 0], [.66, .108 * rong * eo, .082 * eo, 0, 0], [.632, .104 * eo, .080 * eo, 0, 0], [.612, .078, .066, 0, 0]], 20, (x, y) => [[B.hong, 1], [x > 0 ? B.dui1 : B.dui2, Math.abs(x) * 5 * em(.70, .58, y)]], m);
      [-1, 1].forEach((s) => g.ong([[.668, .050 * eo, .072 * eo, s * .052, 0], [.625, .060 * eo, .077 * eo, s * .055, 0], [.58, .062, .073, s * .058, 0], [.50, .058 * r, .064 * r, s * .061, .001], [.36, .050 * r, .054 * r, s * .062, .004], [.22, .047 * r, .052 * r, s * .062, -.006], [.10, .046 * r, .052 * r, s * .062, -.008], [.052, .047 * r, .054 * r, s * .062, -.006], [.058, .034, .038, s * .062, -.008]], chan ? 20 : 14, chanW(s), chan ? chan(s) : nhan(m, .2), { f: (a, v) => 1 + .022 * Math.sin(a * 2 + v * 26) * em(.3, .9, v) })); };
    const quanDui = (m, dai) => { g.ong([[.765, .090, .066, 0, 0], [.72, .100, .075, 0, 0], [.66, .110, .084, 0, 0], [.632, .108, .083, 0, 0], [.612, .080, .068, 0, 0]], 20, (x, y) => [[B.hong, 1], [x > 0 ? B.dui1 : B.dui2, Math.abs(x) * 5 * em(.70, .58, y)]], m);
      [-1, 1].forEach((s) => g.ong([[.668, .052, .074, s * .053, 0], [.625, .063, .080, s * .056, 0], [.58, .068, .079, s * .060, 0], [.50, .070, .076, s * .064, .001], [dai, .072, .077, s * .066, .003], [dai + .006, .050, .055, s * .064, .003]], 16, chanW(s), nhan(m, .2), { f: (a, v) => 1 + .02 * Math.sin(a * 3 + v * 11) })); };
    const vay = (m, gau, x2, xep) => g.ong([[.792, .109 * rong, .086 * rong, 0, .004], [.765, .112 * rong, .089 * rong, 0, .003], [.72, .118 * rong, .096 * rong, 0, .002], [.64, .131 * rong, .107 * rong, 0, 0], [(.64 + gau) / 2, .128 + x2 * .5, .106 + x2 * .5, 0, 0], [gau, .134 + x2, .114 + x2, 0, 0], [gau + .008, .118 + x2, .100 + x2, 0, 0]], xep ? 72 : 30,
      (x, y) => { const t = em(.70, .53, y) * .97, s = em(-.055, .055, x); // váy đi theo đùi: nhấc gối thì vải trùm lên gối, chân không đâm qua váy
        return [[B.hong, 1 - t], [B.dui1, t * s], [B.dui2, t * (1 - s)]]; }, (u, v) => { const c = typeof m === 'function' ? m(u, v) : m; return xep && Math.cos(u * Math.PI * 2 * 18) < -.1 ? tronMau(c, '#000000', .30) : c; }, { min: 4, f: (a, v) => 1 + (xep ? .040 * Math.cos(a * 18) : .028 * Math.sin(a * 6 + 1)) * em(.12, .8, v) });
    /** Tà áo dài trước, sau. */
    const ta = (m, gau) => [1, -1].forEach((s) => g.mat(14, 14, false, (u, v) => { const a = (u - .5) * 2.75, y = .80 + (gau - .80) * v, r = (.110 + .016 * em(0, .25, v)) * rong + .022 * v; return [Math.sin(a) * r * (1.02), y, s * (Math.cos(a) * (.087 + .014 * em(0, .25, v) + .030 * v) * rong + .006 * Math.sin(u * 14 + v * 4) * v)]; }, (x, y) => { const t = em(.62, .2, y) * .55, p = em(-.06, .06, x); return [[B.hong, 1 - t], [B.dui1, t * p], [B.dui2, t * (1 - p)]]; }, nhan(m, .10), { lat: s < 0 }));
    const giay = (s, kieu) => { const w = s > 0 ? B.ban1 : B.ban2, M = { the: ['#eceae4', '#c9c6be'], den: ['#24201f', '#14110f'], dep: ['#6b4a34', '#2d211a'], xd: ['#3f5f86', '#e9e7e0'], hong: ['#b98478', '#5d4038'] }[kieu] || ['#24201f', '#14110f'];
      const bx = (u, v, y0, y1, k2) => { const a = u * Math.PI * 2, z = Math.cos(a), x = Math.sin(a); return [s * .062 + x * .0375 * k2 * (z > 0 ? 1.04 : .88), y0 + (y1 - y0) * v, .030 + z * .092 * k2]; };
      g.mat(20, 2, true, (u, v) => bx(u, v, .016, 0, 1.03), w, M[1]);
      if (kieu === 'dep') { g.loai = 1; g.ong([[.05, .026, .036, s * .062, -.015], [.028, .030, .080, s * .062, .022], [.016, .030, .084, s * .062, .028]], 14, w, da); g.loai = 0; g.ong([[.052, .030, .018, s * .062, .052], [.036, .036, .030, s * .062, .054], [.016, .038, .034, s * .062, .054]], 12, w, M[0]); g.ong([[.066, .030, .035, s * .062, -.016], [.054, .031, .036, s * .062, -.016]], 12, w, M[0], { min: 1 }); return; }
      g.mat(20, 8, true, (u, v) => { const p = bx(u, 0, 0, 0, 1 - .10 * v), a = u * Math.PI * 2, z = Math.cos(a), h = z > 0 ? .050 - .026 * em(.1, 1, z) : .060, t = Math.sin(v * Math.PI / 2); const r = Math.cos(v * Math.PI / 2 * .96); return [s * .062 + (p[0] - s * .062) * (.30 + .70 * r), .014 + h * t, .030 + (p[2] - .030) * (.36 + .64 * r) - .026 * (1 - r)]; }, w, (u, v) => (kieu === 'the' && v > .55 ? M[1] : M[0]));
      if (kieu !== 'hong') g.ong([[.135, .0285, .0325, s * .060, -.013], [.075, .0275, .032, s * .060, -.012], [.05, .029, .034, s * .060, -.010]], 12, chanW(s), kieu === 'den' && !lon ? '#eeeae2' : '#e7e3da');
    };
    /** Cổ áo sơ mi bẻ, khăn quàng đỏ. */
    const coAo = (m, kin) => { if (!kin) [-1, 1].forEach((s) => g.mat(16, 5, false, (u, v) => { const a = s * (.05 + u * 1.45), ro = .0505 + .031 * v * (1 - .45 * u), dai = u < .2 ? .030 + .022 * u / .2 : .014 + .038 * (1 - (u - .2) / .8) ** 1.3; return [Math.sin(a) * ro * 1.05, 1.050 - .006 * Math.cos(a) - dai * v, -.008 + Math.cos(a) * ro * (1 + .06 * v)]; }, than, tronMau(m, '#ffffff', .05), { lat: s > 0 })); return g.ong([[1.066, .043, .042, 0, -.010], [1.062, .048, .047, 0, -.010], [1.036, .060, .054, 0, -.007], [1.038, .052, .046, 0, -.007]], 20, (x, y) => than(x, y), m, { min: 2, dy: (a, v) => -(.016 * v + .022) * Math.pow(Math.max(0, Math.cos(a)), 1.6) }); };
    const khan = () => {
      g.ong([[1.054, .054, .051, 0, -.008], [1.046, .065, .059, 0, -.006], [1.032, .071, .064, 0, -.005], [1.025, .065, .059, 0, -.005]], 24, B.nguc, '#c22a22', { min: 2, dy: (a, v) => -.024 * Math.pow(Math.max(0, Math.cos(a)), 1.6) - .004, f: (a, v) => 1 + .16 * Math.pow(Math.max(0, Math.cos(a)), 2) * v }); /* khăn gấp dẹt nằm trên cổ áo */
      g.cau(0, 1.004, zT(1.004) + .012, .0115, .0125, .010, B.nguc, '#b3241d', 9);
      [-1, 1].forEach((s) => g.mat(3, 7, false, (u, v) => [s * (.006 + .030 * v) + (u - .5) * (.014 + .030 * v), 1.000 - .098 * v - Math.abs(u - .5) * .02 * v, zT(1.000 - .098 * v) + .009 + .004 * Math.sin(v * 6 + s)], B.nguc, (u, v) => (v > .5 ? '#c22a22' : '#b3241d')));
      g.mat(8, 5, false, (u, v) => [(u - .5) * .168 * (1 - v), 1.034 - .115 * v, -zT(1.034 - .115 * v) - .012 + .05 * Math.abs(u - .5) * (1 - v)], B.nguc, '#c22a22', { lat: true });
    };
    const cuc = (n, y1, y2, z, m) => { for (let i = 0; i < n; i++) g.cau(0, y1 + (y2 - y1) * i / (n - 1), zT(y1 + (y2 - y1) * i / (n - 1)) + .0068, .0042, .0042, .0024, B.nguc, m || '#f7f5ee', 6); };
    const nep = (m, y1, y2, z, b) => g.mat(2, 8, false, (u, v) => [(u - .5) * (b || .020), y1 + (y2 - y1) * v, zT(y1 + (y2 - y1) * v) + .0052], (x, y) => than(x, y), m);
    const sao = (x, y, z, r, m) => { const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? r * .39 : r; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } return g.hinh(new T.ShapeGeometry(h), S3.mt(x, y, z), B.nguc, m); };

    /** Mặt cắt thân áo ở độ cao y: [bán kính ngang, bán kính trước sau, lệch z]; dưới gấu thì nở dần (áo choàng). */
    const vo = (y) => { const d = aoDs || [[1.05, .05, .05, 0, -.008], [.775, .106, .078, 0, .001]]; for (let i = 0; i < d.length - 1; i++) if (y <= d[i][0] && y >= d[i + 1][0]) { const f = (d[i][0] - y) / (d[i][0] - d[i + 1][0] || 1); return [d[i][1] + (d[i + 1][1] - d[i][1]) * f, d[i][2] + (d[i + 1][2] - d[i][2]) * f, d[i][4] + (d[i + 1][4] - d[i][4]) * f]; } if (y > d[0][0]) return [d[0][1], d[0][2], d[0][4]]; const c = d[d.length - 1], t = Math.min(1, (c[0] - y) / .6); return [c[1] + .07 * t, c[2] + .07 * t, c[4]]; };
    /** Mảnh vải dán trên thân áo: góc a (0 = trước ngực, PI = sau lưng), độ cao y, phồng k. */
    const manh = (fa, fy, m, nu2, nv2, k, w) => g.mat(nu2 || 10, nv2 || 8, false, (u, v) => { const a = fa(u, v), y = fy(u, v), r = vo(y), kk = typeof k === 'function' ? k(u, v) : k || 1.03; return [Math.sin(a) * r[0] * kk, y, Math.cos(a) * r[1] * kk + r[2]]; }, w || than, m);
    /** Vòng vải quanh thân (đai, viền lông, gấu tua). */
    const dai = (y0, y1, m, k, w) => g.ong([[y0, vo(y0)[0] * k, vo(y0)[1] * k, 0, vo(y0)[2]], [(y0 + y1) / 2, vo((y0 + y1) / 2)[0] * (k + .015), vo((y0 + y1) / 2)[1] * (k + .015), 0, vo((y0 + y1) / 2)[2]], [y1, vo(y1)[0] * k, vo(y1)[1] * k, 0, vo(y1)[2]]], 30, w || than, m, { min: 1 });
    const vongTay = (s, y, m, r) => g.ong([[y + .030, .036 * r, .039 * r, s * .149, .0035], [y + .002, .038 * r, .041 * r, s * .149, .0038]], 18, tayW(s), m, { min: 1 });
    /** Vạt áo chéo kiểu áo giao lĩnh (yukata, ninja): dải vải từ cổ chéo xuống eo. */
    const giao = (m, rong2) => [1, -1].forEach((s) => manh((u, v) => s * (.42 - .50 * v) + (u - .5) * (rong2 || .16), (u, v) => 1.042 - .262 * v, m, 4, 10, 1.035 + (s > 0 ? .004 : 0)));
    const A = L.ao, DEN = '#24201f', XANH = '#22365c';
    [-1, 1].forEach(taiDa);
    if (k) {
      const dai = k.dai || k.duoi === 'aodai';
      if (k.duoi === 'aodai') { thanAo(k.ao, .72, { no: .93 }); ta(k.ao, .17); [-1, 1].forEach((s) => ongTay(s, .66, k.ao, .88)); quanDai(k.q, 1.08, .88); g.ong([[1.082, .040, .040, 0, -.008], [1.040, .046, .046, 0, -.008]], 18, than, k.ao, { min: 1 }); }
      else { thanAo(k.ao, k.duoi === 'vay' ? .74 : .655, { no: nu ? .96 : 1.04, co: 1 }); [-1, 1].forEach((s) => ongTay(s, dai ? .665 : .845, k.ao)); coAo(k.ao, k.khan); nep(tronMau(k.ao, '#ffffff', .05), 1.0, .68, .087 * (nu ? .98 : 1.04)); cuc(5, .985, .72, .0885 * (nu ? .98 : 1.04), tronMau(k.ao, '#fff8e8', .6)); }
      if (k.duoi === 'vay') { [-1, 1].forEach(chanDa); vay(k.q, .36, .012); } else if (k.duoi === 'quan') quanDai(k.q);
      if (k.khan) khan();
      if (k.tapde) { g.mat(12, 12, false, (u, v) => { const a = (u - .5) * 2.1, y = .95 - .50 * v; return [Math.sin(a) * (v < .25 ? .07 + .18 * v : .118), y, zT(y) + .008 - (1 - Math.cos(a)) * .075 + (y < .66 ? .012 : 0)]; }, (x, y) => than(x, y), '#ece7da'); }
      if (k.tui) { [-1, 1].forEach((s) => g.hop(s * .052, .925, zT(.925) - .003, .048, .05, .008, B.nguc, tronMau(k.ao, '#000000', .16), [-.05])); g.ong([[.792, .112, .086, 0, .001], [.762, .114, .088, 0, .001]], 22, B.hong, '#2a211b', { min: 1 }); g.hop(0, .777, .089, .03, .026, .008, B.hong, '#b9a15c'); [-1, 1].forEach((s) => g.hop(s * .105, 1.012, -.004, .05, .010, .034, B.nguc, '#2b3a4c', [0, 0, -s * .35])); }
      [-1, 1].forEach((s) => giay(s, ['banhmi', 'laocong', 'cantin', 'ongba', 'phuhuynh'].includes(o.lon) ? 'dep' : nu ? 'hong' : 'den'));
    } else if (A === 'dongphuc') { const mq = XANH; [-1, 1].forEach(chanDa); quanDui(mq, .40); thanAo('#f1f1ec', .655, { co: 1 }); [-1, 1].forEach((s) => ongTay(s, .845, '#f1f1ec')); coAo('#f4f4ef', 1); nep('#f7f7f3', 1.0, .67, .088); cuc(5, .98, .70, .0895, '#d8dbdc'); g.hop(.074, .915, zT(.915) - .012, .040, .05, .004, B.nguc, '#e3e5e4', [-.05, .3]); khan(); [-1, 1].forEach((s) => giay(s, 'dep')); }
    else if (A === 'vay') { [-1, 1].forEach(chanDa); vay(XANH, .40, .030, true); thanAo('#f1f1ec', .735, { co: 1 }); [-1, 1].forEach((s) => ongTay(s, .845, '#f1f1ec')); coAo('#f4f4ef', 1); nep('#f7f7f3', 1.0, .78, .088); cuc(4, .98, .80, .0895, '#d8dbdc'); khan(); [-1, 1].forEach((s) => giay(s, 'den')); }
    else if (A === 'theduc') { const XD = '#2f66a6', BO = (u) => (Math.cos(u * Math.PI * 40) > 0 ? '#24528a' : '#1f4a7e'); /* bo chun gân ở gấu áo, cổ tay, cổ chân như đồ thể dục thật */
      quanDai('#274f86', 1.06, 1, (s) => (u, v, q) => (q[1] < .088 ? BO(u) : Math.abs(u - (s > 0 ? .25 : .75)) < .03 && q[1] < .62 ? '#e8ebe8' : '#274f86')); thanAo(XD, .64, { no: 1.05 });
      { const h = aoDs[aoDs.length - 1]; g.ong([[.64 + .042, h[1] * 1.075, h[2] * 1.075, 0, h[4]], [.64 + .004, h[1] * 1.06, h[2] * 1.06, 0, h[4]], [.64 - .001, h[1] * 1.0, h[2] * 1.0, 0, h[4]]], 40, (x, y) => than(x, y), BO, { min: 2 }); }
      [-1, 1].forEach((s) => { ongTay(s, .66, (u) => (Math.abs(u - (s > 0 ? .25 : .75)) < .03 ? '#eef0ee' : XD), 1.06); g.ong([[.66 + .036, .0335, .0360, s * .149, .0035], [.66 + .004, .0318, .0340, s * .149, .0038], [.66 - .001, .026, .028, s * .149, .0038]], 20, tayW(s), BO, { min: 2 }); });
      g.ong([[1.075, .046, .046, 0, -.008], [1.035, .056, .053, 0, -.007]], 20, than, (u, v, q) => (q[1] > 1.068 ? '#eef0ee' : '#2b5f9c'), { min: 4 }); nep('#c4cad0', 1.03, .65, .0905, .007); [-1, 1].forEach((s) => giay(s, 'the')); }
    else if (A === 'daban' || A === 'codo') { [-1, 1].forEach(chanDa); quanDui(A === 'codo' ? '#34404e' : '#20262e', .41); thanAo(A === 'codo' ? '#c8291f' : (u, v, q2) => ([-.066, 0, .066].some((x) => Math.abs(q2[0] - x) < .0165) && q2[1] < .99 ? '#2c7d4c' : '#eef0ec'), .645, { no: 1.05, min: A === 'codo' ? 30 : 64 }); [-1, 1].forEach((s) => ongTay(s, .84, A === 'codo' ? '#c8291f' : '#2c7d4c'));
      if (A === 'codo') sao(0, .895, zT(.895) + .004, .038, '#f3c22e');
      [-1, 1].forEach((s) => giay(s, 'the')); }
    else if (A === 'baba') { quanDai(DEN, 1.18); thanAo('#6f4634', .60, { xoe: .012 }); [-1, 1].forEach((s) => ongTay(s, .665, '#6f4634', 1.05)); nep('#7b5040', .995, .61, .0905); cuc(5, .97, .66, .0925, '#d8b987'); [-1, 1].forEach((s) => giay(s, 'dep')); }
    else if (A === 'hoodie') { quanDai('#38557c', 1.02); thanAo('#98a3ac', .625, { no: 1.12 }); [-1, 1].forEach((s) => ongTay(s, .66, '#98a3ac', 1.16)); g.ong([[1.085, .062, .058, 0, -.030], [1.060, .078, .070, 0, -.030], [1.020, .080, .070, 0, -.028], [.985, .05, .035, 0, -.06]], 20, B.nguc, '#89949e', { dy: (a, v) => -.045 * em(.2, 1, Math.cos(a)) }); g.mat(10, 5, false, (u, v) => [(u - .5) * (.12 + .04 * v), .775 - .085 * v, zT(.775 - .085 * v) + .006 - .03 * (u - .5) ** 2 * 4], than, '#8b969f'); [-.018, .018].forEach((x) => g.ong([[1.01, .0028, .0028, x, zT(1.01) + .02], [.93, .0028, .0028, x, zT(.93) + .004]], 6, B.nguc, '#eceae4', { min: 2 })); [-1, 1].forEach((s) => giay(s, 'xd')); }
    else if (A === 'thuythu') { /* đồng phục thủy thủ kiểu phim hoạt hình học đường: cổ vuông xanh viền trắng, nơ đỏ */ const NV = '#22365c', VT = (u, v) => (v > .80 && v < .88) || (u > .06 && u < .11) || (u > .89 && u < .94) ? '#f4f4ef' : NV;
      [-1, 1].forEach(chanDa); if (nu) vay(NV, .40, .030, true); else quanDui(NV, .40); thanAo('#f4f4ef', nu ? .735 : .655, { co: 1 }); [-1, 1].forEach((s) => { ongTay(s, .845, '#f4f4ef'); });
      manh((u) => Math.PI + (u - .5) * 1.9, (u, v) => 1.046 - .150 * v, VT, 12, 6, 1.045);
      [1, -1].forEach((s) => manh((u, v) => s * ((.40 - .36 * v) + u * (.95 - .80 * v)), (u, v) => 1.040 - .128 * v, (u, v) => (u > .78 && u < .86 ? '#f4f4ef' : NV), 8, 6, 1.045));
      [-1, 1].forEach((s) => g.cau(s * .020, .905, zT(.905) + .012, .021, .012, .008, B.nguc, '#c8281e', 8)); g.cau(0, .905, zT(.905) + .016, .009, .009, .007, B.nguc, '#a91f18', 7);
      [-1, 1].forEach((s) => g.mat(3, 6, false, (u, v) => [s * (.004 + .016 * v) + (u - .5) * .014, .900 - .060 * v, zT(.900 - .060 * v) + .012], B.nguc, '#c8281e'));
      [-1, 1].forEach((s) => giay(s, 'den')); }
    else if (A === 'vest') { /* đồng phục vest học đường: áo khoác xanh than, sơ mi trắng, cà vạt đỏ, váy kẻ ô hoặc quần xám */ const VE = '#283a5e', KE = (u, v) => (Math.abs((u * 24) % 1 - .5) < .07 || Math.abs((v * 5) % 1 - .5) < .07 ? '#a8343c' : (Math.floor(u * 24) + Math.floor(v * 5)) % 2 ? '#4a3a52' : '#5c4a64');
      [-1, 1].forEach(chanDa); if (nu) vay(KE, .40, .030, true); else quanDai('#4a4e58'); thanAo(VE, nu ? .70 : .64, { co: 1, no: 1.06 }); [-1, 1].forEach((s) => ongTay(s, .665, VE, 1.04)); coAo('#f4f4ef');
      manh((u, v) => (u - .5) * (.62 - .56 * v), (u, v) => 1.036 - .170 * v, '#f4f4ef', 6, 6, 1.012); nep('#b8323a', 1.016, .845, 0, .020); g.cau(0, 1.018, zT(1.018) + .010, .010, .008, .006, B.nguc, '#9c2830', 6);
      [1, -1].forEach((s) => manh((u, v) => s * ((.30 - .26 * v) + u * .16), (u, v) => 1.036 - .170 * v, tronMau(VE, '#000000', .18), 4, 6, 1.022)); cuc(2, .815, .745, .09, '#d8c48a'); g.hop(.064, .925, zT(.925) + .002, .036, .040, .004, B.nguc, '#d8c48a', [-.05, .3]);
      [-1, 1].forEach((s) => giay(s, 'den')); }
    else if (A === 'yukata') { /* áo yukata lễ hội mùa hè: nền chàm, hoa trắng hồng, đai vàng thắt nơ sau lưng, ống tay rộng */ const YM = '#2d4a7a';
      thanAo(YM, .72, { no: .98 }); ta(YM, .10); [-1, 1].forEach((s) => ongTay(s, .70, YM, 1.55)); quanDai('#27406a', 1.12, .9); giao('#e8e4da', .10);
      for (let i = 0; i < 26; i++) { const a = (q() - .5) * 1.9 + (i % 2 ? Math.PI : 0), y = .20 + q() * .78, r = vo(y); g.cau(Math.sin(a) * r[0] * 1.04, y, Math.cos(a) * r[1] * 1.04 + r[2], .011, .011, .004, y > .77 ? B.nguc : B.hong, i % 3 ? '#f2efe6' : '#e9a3b8', 6); }
      dai(.805, .725, '#e0a33a', 1.07); g.cau(0, .77, -vo(.77)[1] * 1.08 - .02, .050, .030, .022, B.hong, '#d0902c', 8); [-1, 1].forEach((s) => g.cau(s * .045, .77, -vo(.77)[1] * 1.08 - .018, .034, .028, .016, B.hong, '#e0a33a', 8));
      [-1, 1].forEach((s) => giay(s, 'dep')); }
    else if (A === 'lan') { /* đồ múa lân Trung thu: đỏ thắm, tua vàng ở gấu áo và cổ tay */ const DO = '#c8281e', TUA = (u) => (Math.sin(u * 140) > 0 ? '#f2c230' : '#d9a21e');
      quanDai(DO, 1.15, 1, (s) => (u, v, q2) => (Math.abs(u - (s > 0 ? .25 : .75)) < .045 ? '#f2c230' : DO)); thanAo(DO, .64, { no: 1.06 }); [-1, 1].forEach((s) => { ongTay(s, .70, DO, 1.15); vongTay(s, .70, TUA, 1.12); });
      dai(.70, .60, TUA, 1.10); dai(.80, .745, '#f2c230', 1.05); cuc(4, .97, .82, .09, '#f2c230'); g.ong([[1.080, .046, .046, 0, -.008], [1.040, .058, .055, 0, -.007]], 20, than, '#f2c230', { min: 1 }); sao(0, .885, zT(.885) + .004, .030, '#f2c230');
      [-1, 1].forEach((s) => giay(s, 'den')); }
    else if (A === 'noel') { /* đồ Giáng sinh: đỏ, viền lông trắng, đai đen khoá vàng, ủng đen */ const DO = '#c8281e', LONG = '#f4f1ea';
      quanDai(DO, 1.12); thanAo(DO, .60, { no: 1.06, xoe: .010 }); [-1, 1].forEach((s) => { ongTay(s, .665, DO, 1.08); vongTay(s, .665, LONG, 1.22); });
      dai(.645, .595, LONG, 1.14); dai(.790, .745, '#1d1a1a', 1.05); g.hop(0, .767, zT(.767) + .010, .040, .036, .008, B.hong, '#e0b23a'); g.hop(0, .767, zT(.767) + .014, .022, .018, .006, B.hong, '#1d1a1a');
      g.ong([[1.084, .052, .052, 0, -.008], [1.060, .066, .062, 0, -.007], [1.034, .064, .060, 0, -.007]], 20, than, LONG, { min: 1 }); nep(LONG, 1.0, .60, 0, .018);
      [-1, 1].forEach((s) => giay(s, 'den')); }
    else if (A === 'ninja') { /* đồ ninja kiểu phim hoạt hình: xanh đen, vạt chéo, đai đỏ, quấn ống chân, khăn đỏ bay sau lưng */ const NJ = '#2a2f3d', VQ = '#3c4356';
      quanDai(NJ, 1.10, 1, () => (u, v, q2) => (q2[1] < .32 && q2[1] > .07 && Math.sin(q2[1] * 150 + u * 3) > .2 ? VQ : NJ)); thanAo(NJ, .64); [-1, 1].forEach((s) => { ongTay(s, .665, NJ, 1.02); vongTay(s, .70, VQ, 1.04); }); giao(VQ, .12);
      dai(.795, .735, '#b8323a', 1.06); g.mat(3, 6, false, (u, v) => [-.07 + (u - .5) * .03, .77 - .16 * v, vo(.77)[1] * .9 + .01], B.hong, '#b8323a');
      g.ong([[1.090, .052, .052, 0, -.010], [1.070, .068, .064, 0, -.008], [1.045, .070, .066, 0, -.008]], 22, than, '#b8323a', { min: 1 });
      [-1, 1].forEach((s) => g.mat(3, 10, false, (u, v) => [s * (.020 + .030 * v) + (u - .5) * .028, 1.055 - .25 * v, -vo(1.0)[1] - .020 - .07 * v * v], B.nguc, '#b8323a'));
      [-1, 1].forEach((s) => giay(s, 'den')); }
    else if (A === 'phep') { /* áo choàng phép thuật: áo tím, áo choàng dài sau lưng, khuy vàng, ngôi sao */ const TI = '#3d3566', CH2 = '#4b3a8c';
      quanDai('#2a2540', 1.06); thanAo(TI, .66, { co: 1 }); [-1, 1].forEach((s) => ongTay(s, .665, TI, 1.25)); coAo('#efe9da', 1); sao(0, .885, zT(.885) + .004, .030, '#f2c230');
      manh((u) => Math.PI + (u - .5) * 3.3, (u, v) => 1.050 - .82 * v, (u, v) => (v > .97 ? '#f2c230' : CH2), 22, 34, (u, v) => 1.10 + .05 * v);
      [-1, 1].forEach((s) => g.cau(s * .052, 1.03, zT(1.03) + .004, .010, .010, .007, B.nguc, '#f2c230', 7));
      [-1, 1].forEach((s) => giay(s, 'den')); }
    else { const do1 = A === 'aodaido', m = do1 ? '#b92a22' : '#f0efe9'; thanAo(m, .72, { no: .95 }); ta(m, .16); [-1, 1].forEach((s) => ongTay(s, .655, m, .9)); quanDai(do1 ? '#eadfc8' : '#f3f2ec', 1.08, .88); g.ong([[1.084, .041, .041, 0, -.008], [1.04, .048, .048, 0, -.008]], 18, than, m, { min: 1 }); if (do1) { for (let i = 0; i < 22; i++) { const a = (q() - .5) * 1.7, y = .22 + q() * .74, r = .1 + (y < .7 ? .02 : 0); g.cau(Math.sin(a) * r, y, Math.cos(a) * (y < .72 ? .105 : .090), .0075, .0075, .0025, y > .77 ? B.nguc : B.hong, '#e2b23c', 6); } g.ong([[1.112, .066, .070, 0, 0], [1.10, .066, .070, 0, 0]], 4, B.dau, da, { min: 1 }); } [-1, 1].forEach((s) => giay(s, 'hong')); }

    // ── Tóc (s3-dau.js) ──
    const M = DY, rad = Math.PI / 180, dk = L.dau;
    S3.Dau.toc(g, L, { B, mau: toc, lon, hat: o.hat, non: ['luoi', 'tai', 'non', 'bh', 'ketbv', 'len', 'noel', 'phuthuy'].includes(dk) });

    // ── Kính, đồ đội đầu ──
    if (L.mat !== 'khong') { g.loai = 3; /* chất 3: gọng kính, không có viền mực (s3-dau.js vlVien) */ const tim = L.mat === 'tim', m = L.mat === 'ram' ? '#15110f' : tim ? '#c8325c' : '#2b2a2e', TIM = tim ? (() => { const h = new T.Shape(); h.moveTo(0, -.024); h.bezierCurveTo(-.034, -.002, -.024, .026, 0, .011); h.bezierCurveTo(.024, .026, .034, -.002, 0, -.024); return h; })() : null; [-1, 1].forEach((s) => { if (tim) g.hinh(new T.ShapeGeometry(TIM, 10), S3.mt(s * .0335, M - .002, .1022, 0, s * .20), B.dau, '#e0577a'); else g.hinh(new T.TorusGeometry(.0235, .0019, 8, 30), S3.mt(s * .0335, M - .004, .1015, 0, s * .20), B.dau, m); if (L.mat === 'ram') g.hinh(new T.CircleGeometry(.023, 22), S3.mt(s * .0335, M - .004, .1012, 0, s * .20), B.dau, '#17191d'); const a = new T.Vector3(s * .0565, M + .001, .0965), b = new T.Vector3(s * .086, M + .000, .002), d = b.clone().sub(a), h = d.length(); g.hinh(new T.CylinderGeometry(.0014, .0014, h, 5), new T.Matrix4().compose(a.add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)), B.dau, m); }); g.hinh(new T.CylinderGeometry(.0016, .0016, .021, 6), S3.mt(0, M + .000, .1055, 0, 0, Math.PI / 2), B.dau, m); g.loai = 0; }
    const vanh = (ds, m, w) => g.ong(ds, 30, B.dau, m, w);
    if (dk === 'non') { // nón lá: chóp lá cọ, vành tre, quai lụa
      g.mat(48, 12, true, (u, v) => { const a = u * Math.PI * 2, r = .004 + .205 * v; return [Math.sin(a) * r, M + .186 - .140 * v + .0012 * Math.sin(a * 40), .002 + Math.cos(a) * r]; }, B.dau, (u, v) => tronMau('#e6d8b4', '#b99f6c', (Math.abs((v * 12) % 1 - .5) < .14 ? .55 : .08) + (Math.sin(u * 250) > .5 ? .12 : 0)));
      g.mat(48, 4, true, (u, v) => { const a = u * Math.PI * 2, r = .208 - .120 * v; return [Math.sin(a) * r, M + .046 + .050 * v, .002 + Math.cos(a) * r]; }, B.dau, '#a08a5e');
      [-1, 1].forEach((s) => g.ong([[M + .055, .004, .009, s * .088, .012], [M - .05, .003, .008, s * .074, .020], [M - .118, .003, .007, s * .020, .030]], 6, B.dau, '#b86a78'));
    } else if (dk === 'luoi' || dk === 'ketbv') { const m = dk === 'luoi' ? '#2f5f96' : '#33465c'; g.mat(34, 10, true, (u, v) => { const a = u * Math.PI * 2, pol = v * 78 * rad, d = huong(a, pol), p = matDau(d[0], d[1], d[2], false); return [p[0] * 1.12 + d[0] * .006, p[1] + M + .012 + d[1] * .012, p[2] * 1.10 + .006]; }, B.dau, (u, v) => (dk === 'ketbv' && v > .82 ? '#1f2a37' : m)); g.mat(16, 4, false, (u, v) => { const a = (u - .5) * 2.0, r = .098 + .066 * v * Math.cos(a * .72); return [Math.sin(a) * r * .92, M + .046 - .026 * v * Math.cos(a), .006 + Math.cos(a) * r]; }, B.dau, dk === 'luoi' ? '#264f7e' : '#181d24', { lat: true }); if (dk === 'ketbv') g.cau(0, M + .062, .103, .012, .014, .005, B.dau, '#d3b04a', 8); }
    else if (dk === 'tai') vanh([[M + .138, .004, .004, 0, 0], [M + .134, .060, .066, 0, 0], [M + .108, .090, .100, 0, .002], [M + .052, .097, .110, 0, .004], [M + .046, .100, .112, 0, .004], [M + .020, .150, .160, 0, .006], [M + .016, .150, .160, 0, .006], [M + .042, .098, .108, 0, .004]], '#77804f', { f: (a, v) => 1 + .014 * Math.sin(a * 5) * v });
    else if (dk === 'bh') { vanh([[M + .146, .004, .004, 0, -.004], [M + .140, .052, .058, 0, -.004], [M + .105, .098, .112, 0, -.004], [M + .040, .113, .128, 0, -.002], [M + .000, .110, .124, 0, -.004], [M + .004, .096, .106, 0, -.004]], '#b23a2e', { dy: (a, v) => (Math.cos(a) > .2 ? .030 * Math.cos(a) * v : 0) }); g.mat(12, 3, false, (u, v) => { const a = (u - .5) * 1.8, r = .120 + .040 * v; return [Math.sin(a) * r, M + .048 - .010 * v, Math.cos(a) * r]; }, B.dau, '#1c1b1d', { lat: true }); }
    else if (dk === 'bang') vanh([[M + .060, .0865, .1035, 0, .004], [M + .056, .0905, .1075, 0, .004], [M + .036, .0925, .1095, 0, .005], [M + .032, .088, .105, 0, .005]], '#b92a22', { min: 2 });
    else if (dk === 'hoa') [[.074, .052, .050, '#f1efe6'], [.084, .034, .036, '#e7c0c8'], [.064, .070, .058, '#f1efe6']].forEach(([x, y, z, m]) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.cau(x + .004, M + y + Math.sin(a) * .0085, z + Math.cos(a) * .0085, .0035, .0075, .0075, B.dau, m, 7); } g.cau(x + .008, M + y, z, .004, .0045, .0045, B.dau, '#e0b23a', 6); });
    else if (dk === 'len') { /* mũ len đỏ, gấu lật màu kem, quả bông trên chóp */ g.mat(34, 10, true, (u, v) => { const a = u * Math.PI * 2, pol = v * 84 * rad, d = huong(a, pol), p = matDau(d[0], d[1], d[2], false); return [p[0] * 1.10 + d[0] * .008, p[1] + M + .010 + d[1] * .016, p[2] * 1.09 + .004]; }, B.dau, (u, v) => (v > .80 ? '#e6dccb' : Math.sin(u * 72) > .4 ? '#b8402f' : '#c94a3a')); const t = matDau(0, 1, 0, false); g.cau(0, t[1] + M + .038, .004, .030, .028, .030, B.dau, '#f4efe4', 10); }
    else if (dk === 'no') { const x = .074, y = M + .066, z = .042; [-1, 1].forEach((k) => g.cau(x + .004, y + .004, z + k * .032, .013, .026, .032, B.dau, '#e9799c', 8)); g.cau(x + .010, y + .004, z, .013, .015, .015, B.dau, '#d0507a', 7); }
    else if (dk === 'noel') { /* mũ Noel: chóp đỏ gập xuống, viền lông trắng, quả bông */ const t = (v) => [.060 * v * v, -.050 * v * v * v, -.030 * v * v]; g.mat(24, 10, true, (u, v) => { const a = u * Math.PI * 2, r = .092 * (1 - v) + .006, o2 = t(v); return [Math.sin(a) * r + o2[0], M + .066 + .19 * v + o2[1], Math.cos(a) * r * 1.08 + o2[2]]; }, B.dau, '#c8281e'); g.hinh(new T.TorusGeometry(.090, .018, 8, 28), S3.mt(0, M + .064, .002, Math.PI / 2, 0, 0).multiply(new T.Matrix4().makeScale(1, 1.08, 1)), B.dau, '#f4f1ea'); const e2 = t(1); g.cau(e2[0], M + .256 + e2[1], e2[2], .024, .024, .024, B.dau, '#f4f1ea', 9); }
    else if (dk === 'meo') { /* băng đô tai mèo */ g.hinh(new T.TorusGeometry(.112, .0055, 6, 26, Math.PI), S3.mt(0, M + .016, -.004), B.dau, '#2b2320'); [-1, 1].forEach((s) => { g.hinh(new T.CylinderGeometry(0, .034, .060, 4), S3.mt(s * .066, M + .118, -.006, 0, Math.PI / 4, -s * .42), B.dau, '#2b2320'); g.hinh(new T.CylinderGeometry(0, .020, .040, 4), S3.mt(s * .068, M + .114, .010, 0, Math.PI / 4, -s * .42), B.dau, '#e9a3b8'); }); }
    else if (dk === 'vm') { /* vương miện vàng, đá đỏ phía trước */ const Y0 = M + .092; g.hinh(new T.CylinderGeometry(.078, .074, .030, 20, 1, true), S3.mt(0, Y0, .004), B.dau, '#e0b23a'); for (let i = 0; i < 7; i++) { const a = (i - 3) * .52; g.hinh(new T.CylinderGeometry(0, .014, .040, 4), S3.mt(Math.sin(a) * .077, Y0 + .033, .004 + Math.cos(a) * .077), B.dau, '#e8bf45'); g.cau(Math.sin(a) * .077, Y0 + .055, .004 + Math.cos(a) * .077, .006, .006, .006, B.dau, '#f6e6a0', 6); } g.cau(0, Y0, .084, .011, .011, .006, B.dau, '#c8281e', 8); }
    else if (dk === 'phuthuy') { /* mũ phù thủy: vành rộng, chóp nhọn hơi gập, đai vàng */ g.hinh(new T.CylinderGeometry(.200, .200, .010, 32), S3.mt(0, M + .070, .004), B.dau, '#2f2850'); g.mat(24, 24, true, (u, v) => { const a = u * Math.PI * 2, r = .100 * (1 - v) + .004; return [Math.sin(a) * r - .070 * v * v * v, M + .072 + .26 * v - .04 * v * v * v, Math.cos(a) * r + .004 - .040 * v * v]; }, B.dau, (u, v) => (v < .09 ? '#e0b23a' : '#3d3566')); }
    else if (dk === 'nghe') { g.hinh(new T.TorusGeometry(.108, .0065, 8, 28, Math.PI), S3.mt(0, M + .012, 0), B.dau, '#26282c'); [-1, 1].forEach((s) => { g.hinh(new T.CylinderGeometry(.030, .030, .020, 18), S3.mt(s * .098, M - .004, 0, 0, 0, Math.PI / 2), B.dau, '#2c2f34'); g.hinh(new T.CylinderGeometry(.023, .023, .022, 18), S3.mt(s * .100, M - .004, 0, 0, 0, Math.PI / 2), B.dau, '#9aa2a8'); }); }

    // ── Ba lô, đồ cầm tay ──
    if (o.cap) { const m = o.mauCap || ['#2f5f96', '#9a3440', '#3c7358'][(o.hat || 0) % 3]; g.mat(22, 14, true, (u, v) => { const a = u * Math.PI * 2, f = v * Math.PI, e = .55, x = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e, z = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e, r = Math.pow(Math.sin(f), .38); return [x * .108 * r, .865 + Math.cos(f) * .150, -.150 + z * .060 * r]; }, B.nguc, (u, v) => (v > .60 && v < .64 ? tronMau(m, '#000000', .45) : m)); g.hop(0, .80, -.213, .150, .105, .022, B.nguc, tronMau(m, '#000000', .14)); g.hop(0, .842, -.225, .132, .006, .004, B.nguc, '#c9c4b8'); [-1, 1].forEach((s) => g.mat(3, 14, false, (u, v) => { const a = v * Math.PI * 1.02; return [s * (.072 + .012 * Math.sin(a)) + (u - .5) * .026, .925 + Math.cos(a) * .112, -.006 + Math.sin(a) * .098 - .012]; }, B.nguc, tronMau(m, '#000000', .30))); }
    const cam = k ? k.cam : L.tay === 'khong' ? null : L.tay, HT = B.khuyuT, tx = .150, ty = .585, tz = .03;
    if (cam === 'sach') { g.hop(tx, ty + .010, tz + .014, .030, .170, .125, HT, '#9c3328'); g.hop(tx, ty + .012, tz + .018, .024, .160, .122, HT, '#eae3d2'); }
    if (cam === 'may') { g.hop(tx + .004, ty + .030, tz + .020, .018, .155, .22, HT, '#4c545c'); }
    if (cam === 'bmi') g.mat(14, 10, true, (u, v) => { const a = u * 6.2832, f = v * Math.PI, r = Math.sin(f) ** .6; return [tx + Math.sin(a) * .024 * r, ty + .020 + Math.cos(a) * .022 * r, tz + .03 - Math.cos(f) * .105]; }, HT, (u, v) => (Math.sin(v * 26) > .7 && u > .25 && u < .85 ? '#e6bd7c' : '#b8752f'));
    if (cam === 'bong') { g.hinh(new T.CylinderGeometry(.004, .004, .19, 6), S3.mt(tx, ty + .05, tz + .03, .3), HT, '#e9e2cf'); for (let i = 0; i < 9; i++) g.cau(tx + (q() - .5) * .07, ty + .185 + (q() - .5) * .08, tz + .070 + (q() - .5) * .07, .048, .044, .046, HT, i % 3 ? '#e9a9bb' : '#f0c0cd', 9); }
    if (cam === 'cc') { g.hinh(new T.CylinderGeometry(.004, .004, .30, 6), S3.mt(tx, ty + .10, tz + .04, .25), HT, '#c9a66a'); for (let i = 0; i < 4; i++) { const h = new T.Shape(); h.moveTo(0, 0); h.lineTo(.085, .010); h.lineTo(.042, .056); h.closePath(); g.hinh(new T.ShapeGeometry(h), S3.mt(tx, ty + .245, tz + .086, 0, .25, i * Math.PI / 2), HT, ['#c8402f', '#e0b23a', '#3a78a8', '#4a8a5c'][i]); } }
    if (cam === 'co') { g.hinh(new T.CylinderGeometry(.0045, .0045, .44, 6), S3.mt(tx, ty + .14, tz + .05, .22), HT, '#c9a66a'); g.mat(8, 4, false, (u, v) => [tx + .004 + u * .19, ty + .345 - v * .125 + .006 * Math.sin(u * 5), tz + .098 + .012 * Math.sin(u * 6)], HT, '#c8241c'); const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? .0133 : .034; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } g.hinh(new T.ShapeGeometry(h), S3.mt(tx + .098, ty + .285, tz + .1125), HT, '#f3c22e'); }
    if (cam === 'bohoa') { g.hinh(new T.CylinderGeometry(.062, .010, .20, 12, 1, true), S3.mt(tx, ty + .06, tz + .06, .22), HT, '#f2e6cc'); [[0, 0, 0, '#f4efe4'], [-.034, -.008, .010, '#e0577a'], [.034, -.006, .008, '#ffd23f'], [0, .006, -.030, '#e9799c'], [0, -.010, .036, '#e0577a'], [-.022, .010, -.020, '#ffd23f']].forEach(([a, b, c, m]) => g.cau(tx + a, ty + .17 + b, tz + .085 + c, .030, .027, .030, HT, m, 9)); [-1, 1].forEach((k) => g.cau(tx + k * .045, ty + .145, tz + .07, .022, .010, .014, HT, '#3b8156', 6)); }
    if (cam === 'vot') { const R = .3, cs = Math.cos(R), sn = Math.sin(R), di = (d) => [ty + d * cs, tz + .05 + d * sn]; let [y, z] = di(.07); g.hinh(new T.CylinderGeometry(.009, .010, .16, 8), S3.mt(tx, y, z, R), HT, '#2f6f9e'); [y, z] = di(.20); g.hinh(new T.CylinderGeometry(.0035, .0035, .10, 6), S3.mt(tx, y, z, R), HT, '#c9ced1'); const [cy, cz] = di(.34); g.hinh(new T.TorusGeometry(.064, .0055, 6, 30).scale(1, 1.32, 1), S3.mt(tx, cy, cz, R), HT, '#d63a2f'); for (let i = -2; i <= 2; i++) { const a = i * .022, hv = .084 * Math.sqrt(1 - (a / .064) ** 2), b = i * .028, hn = .064 * Math.sqrt(1 - (b / .084) ** 2); g.hinh(new T.CylinderGeometry(.0011, .0011, hv * 2, 3), S3.mt(tx + a, cy, cz, R), HT, '#eef0ec'); g.hinh(new T.CylinderGeometry(.0011, .0011, hn * 2, 3), S3.mt(tx, cy + b * cs, cz + b * sn, R, 0, Math.PI / 2), HT, '#eef0ec'); } }
    if (cam === 'longden') { /* đèn ông sao Trung thu: cán tre, sao đỏ hai mặt, nến sáng; ngả sẵn ra trước để khi tay cầm giơ lên, cán đứng thẳng, sao quay ra ngoài */ const R = .92, di = (d) => [ty + d * Math.cos(R), tz + .05 + d * Math.sin(R)]; let [y, z] = di(.18); g.hinh(new T.CylinderGeometry(.0045, .0045, .36, 6), S3.mt(tx, y, z, R), HT, '#c9a66a'); const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r2 = i % 2 ? .034 : .080; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r2, Math.sin(a) * r2); } [y, z] = di(.40); [.012, -.012].forEach((dz) => g.hinh(new T.ShapeGeometry(h), S3.mt(tx, y - dz * Math.sin(R), z + dz * Math.cos(R), R), HT, dz > 0 ? '#d8342a' : '#b82a22')); g.cau(tx, y, z, .018, .018, .018, HT, '#ffd23f', 7); }
    if (cam === 'lixi') { g.hop(tx, ty + .03, tz + .07, .012, .110, .072, HT, '#c8281e', [.2]); g.hop(tx + .007, ty + .045, tz + .07, .004, .030, .030, HT, '#e0b23a', [.2]); }
    if (cam === 'hopqua') { g.hop(tx - .02, ty + .04, tz + .09, .110, .100, .110, HT, '#2f7fc4'); g.hop(tx - .02, ty + .04, tz + .09, .114, .104, .024, HT, '#f2c230'); g.hop(tx - .02, ty + .04, tz + .09, .024, .104, .114, HT, '#f2c230'); [-1, 1].forEach((k2) => g.cau(tx - .02 + k2 * .020, ty + .100, tz + .09, .020, .014, .010, HT, '#f2c230', 7)); }
    if (cam === 'dua') { /* đũa phép: cán đen, sao vàng ở đầu, ngả sẵn như đèn ông sao */ const R = .92, di = (d) => [ty + d * Math.cos(R), tz + .05 + d * Math.sin(R)]; let [y, z] = di(.12); g.hinh(new T.CylinderGeometry(.004, .006, .24, 6), S3.mt(tx, y, z, R), HT, '#2b2320'); const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r2 = i % 2 ? .014 : .036; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r2, Math.sin(a) * r2); } [y, z] = di(.255); [.004, -.004].forEach((dz) => g.hinh(new T.ShapeGeometry(h), S3.mt(tx, y - dz * Math.sin(R), z + dz * Math.cos(R), R), HT, '#f2c230')); }
    if (cam === 'banh') g.cau(tx + .02, ty + .015, tz + .06, .095, .095, .095, HT, '#e8e6df', 18);
    if (cam === 'bh') { g.mat(22, 8, true, (u, v) => { const d = huong(u * 6.2832, v * 1.75); return [tx + .02 + d[0] * .115, ty - .055 + d[1] * .105, tz + .05 + d[2] * .125]; }, HT, '#3d6a8a'); }
    if (cam === 'quat') { /* quạt giấy xoè nan, ngả sẵn như đèn ông sao: khi tay giơ lên mặt quạt quay ra ngoài */ const R = .92, di = (d) => [ty + d * Math.cos(R), tz + .05 + d * Math.sin(R)]; let [y, z] = di(.05); g.hinh(new T.CylinderGeometry(.006, .006, .10, 6), S3.mt(tx, y, z, R), HT, '#9a7a48'); [y, z] = di(.08); g.mat(18, 4, true, (u, v) => { const a = (u - .5) * 2.3, r = .025 + .105 * v, X = Math.sin(a) * r, Yf = Math.cos(a) * r; return [tx + X, y + Yf * Math.cos(R), z + Yf * Math.sin(R)]; }, HT, (u) => (Math.sin(u * 60) > 0 ? '#d3bb84' : '#bfa56c')); }
    if (cam === 'choi') { g.hinh(new T.CylinderGeometry(.010, .012, 1.05, 8), S3.mt(tx - .01, ty - .10, tz + .14, -.30), HT, '#b08a50'); g.mat(18, 5, true, (u, v) => { const a = u * 6.2832, r = .016 + .085 * v; return [tx - .01 + Math.sin(a) * r * 1.25, ty - .52 - .20 * v, tz + .272 + .070 * v + Math.cos(a) * r * .5]; }, HT, (u) => (Math.sin(u * 90) > 0 ? '#9a7440' : '#7d5c30')); }

    // ── Ghép xương ──
    const ti = lon ? (nu ? 1.205 : 1.275) : (o.cao || 1), dauNho = lon ? .85 : 1.17, CH = lon ? 1 : .96, HH = .66; /* người lớn cao chừng bảy đầu; học sinh dáng thiếu niên anime (26/12/2026, theo video mẫu): đầu 1.17 (trước 1.42 chibi), chân dài 96%: cao gần như cũ nên nhãn tên, cửa, ghế không phải dời */
    const SX = lon ? 1 : .90, NK = lon ? 0 : .016; /* học sinh: thân, tay chân thon 90%, cổ dài thêm như nhân vật anime */
    const ha = (y) => (y < HH ? y * CH : y - HH * (1 - CH)); /* nén phần dưới hông, phần trên hạ xuống theo: liền mạch ở hông, bàn chân vẫn chạm đất */
    const fix = (L2) => { for (let i = 0; i < L2.p.length / 3; i++) { let w = 0; for (let j = 0; j < 4; j++) if (L2.si[i * 4 + j] === B.dau) w += L2.sw[i * 4 + j]; if (w > 0) { const s = 1 + (dauNho - 1) * w; L2.p[i * 3] *= s; L2.p[i * 3 + 1] = 1.055 + (L2.p[i * 3 + 1] - 1.055) * s + NK * w; L2.p[i * 3 + 2] *= s; } if (w < 1 && SX !== 1) { const s = 1 + (SX - 1) * (1 - w); L2.p[i * 3] *= s; L2.p[i * 3 + 2] *= s; } } };
    fix(g); fix(mat);
    if (CH !== 1) [g, mat].forEach((L2) => { for (let i = 1; i < L2.p.length; i += 3) L2.p[i] = ha(L2.p[i]); });
    const YX = XUONG.map((x, i) => ha(x[3]) + (i === B.dau ? NK : 0)), XX = XUONG.map((x) => x[2] * SX), ZX = XUONG.map((x) => x[4] * SX); /* xương nén cùng lưới; mắt gắn theo xương đầu nên không phải dời */
    const goc = new T.Group(), xs = XUONG.map(() => new T.Bone());
    XUONG.forEach((x, i) => { const c = x[1]; if (c < 0) { xs[i].position.set(XX[i], YX[i], ZX[i]); goc.add(xs[i]); } else { xs[i].position.set(XX[i] - XX[c], YX[i] - YX[c], ZX[i] - ZX[c]); xs[c].add(xs[i]); } });
    goc.updateMatrixWorld(true);
    const khung = new T.Skeleton(xs), tx2 = veMat(da, { lon, nu, hat: (o.hat || 1) + 11, bac: k && k.bac, gia: k && k.bac }), mat2 = S3.Dau.doiMat(da, { lon, nu }); toiGoc(g);
    { const e = new T.Group(); e.position.z = .004; e.scale.setScalar(dauNho); mat2.goc.position.y -= XUONG[B.dau][3]; e.add(mat2.goc); xs[B.dau].add(e); }
    const than3 = new T.SkinnedMesh(g.geo(), S3.Dau.vlNguoi()), mat3 = new T.SkinnedMesh(mat.geo(), S3.Dau.vlMat(tx2));
    [than3, mat3].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; goc.add(m); m.bind(khung, new T.Matrix4()); });
    [than3, mat3].forEach((m) => { const v3 = new T.SkinnedMesh(m.geometry, S3.Dau.vlVien()); v3.frustumCulled = false; goc.add(v3); v3.bind(khung, new T.Matrix4()); }); /* viền mực quanh người: nhìn như người giấy cắt dán, cả lớp da mặt (quả cầu kín) để có nét cằm, má; dùng chung lưới và khung xương */
    mat3.castShadow = !lon;
    goc.scale.setScalar(ti); goc.rotation.order = 'YXZ';
    return new Nguoi(goc, xs, tx2, { ti, chopMi: mat2.chop, hat: o.hat || 1, cam, lon, cao: 1.34 * ti * (lon ? .975 : .935), bu: HH * (CH - .84), nu, dai: lon ? k.duoi === 'aodai' : /^aodai/.test(L.ao) });
  }

  // ── Cử động: mọi dáng tính bằng góc khớp, đổi dáng thì trôi mềm sang dáng mới ──
  const N = XUONG.length;
  // một mảng góc dùng chung cho mọi người: khung() chạy lần lượt, không tạo mảng mới mỗi khung hình nên trình duyệt ít phải dọn rác (bớt khựng)
  const MEM = [1, .82, .58, .70, .48, .70, .48, 1, 1, 1, 1, 1, 1], EB = new Float32Array(N); /* độ cứng từng khớp: thân dẫn, đầu và tay theo trễ, cẳng tay trễ nhất; chân giữ cứng để không trượt */
  const A = new Float32Array(N * 3), R = (b, x, y, z) => { const i = B[b] * 3; A[i] += x || 0; A[i + 1] += y || 0; A[i + 2] += z || 0; };
  const bam = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, CAM_NHE = { sach: 1, may: 1, bh: 1 };
  S3.XUONG = B;
  /* Động tác Blender: 1 tệp tĩnh nhỏ, tải một lần khi mở cảnh 3D (không gọi Firebase). Chưa tải xong hoặc thiếu tệp thì các động tác này bỏ qua. */
  let DB = {}, FPSB = 30;
  S3.dongBlender = () => Object.keys(DB);
  if (global.fetch) global.fetch('data/dong-tac-blender.json').then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j || !j.dong || String(j.xuong) !== XUONG.map((x) => x[0]).join()) return; FPSB = j.fps || 30; DB = j.dong;
  }).catch(() => {});
  // Cú vợt (tay phải): khớp → [lấy đà, chạm cầu, thu vợt], góc (rad). y: người thấp xuống (m)
  const VOT = {
    dap: { hong: [[-.10, -.45, 0], [.14, .30, 0], [.26, .50, 0]], nguc: [[-.24, -.45, 0], [.20, .28, 0], [.40, .40, 0]], dau: [[-.30, .3, 0], [-.10, -.2, 0], [-.2, -.3, 0]], vaiP: [[-2.05, 0, -.75], [-2.85, 0, -.12], [-.75, 0, .42]], khuyuP: [[-2.05, 0, 0], [-.08, 0, 0], [-.45, 0, 0]], vaiT: [[-1.5, 0, .35], [-.4, 0, .3], [.2, 0, .3]], dui2: [[.2, 0, 0], [-.1, 0, 0], [-.4, 0, 0]] },
    bong: { hong: [[-.08, -.40, 0], [.02, .22, 0], [.10, .36, 0]], nguc: [[-.20, -.40, 0], [-.02, .20, 0], [.14, .32, 0]], dau: [[-.34, .2, 0], [-.28, 0, 0], [-.2, -.1, 0]], vaiP: [[-1.95, 0, -.70], [-2.95, 0, -.10], [-1.60, 0, .45]], khuyuP: [[-1.90, 0, 0], [-.10, 0, 0], [-.60, 0, 0]], vaiT: [[-1.4, 0, .4], [-.6, 0, .4], [0, 0, .3]] },
    nho: { nguc: [[-.10, -.22, 0], [0, .10, 0], [.05, .15, 0]], dau: [[-.25, 0, 0], [-.15, 0, 0], [-.1, 0, 0]], vaiP: [[-1.9, 0, -.55], [-2.45, 0, -.10], [-2.0, 0, .05]], khuyuP: [[-1.5, 0, 0], [-.35, 0, 0], [-.45, 0, 0]] },
    ngang: { hong: [[0, -.50, 0], [0, .30, 0], [0, .55, 0]], nguc: [[0, -.45, 0], [.05, .30, 0], [.1, .5, 0]], vaiP: [[-.75, 0, -1.15], [-1.35, 0, -.45], [-1.5, 0, .65]], khuyuP: [[-1.2, 0, 0], [-.12, 0, 0], [-.7, 0, 0]] },
    thap: { hong: [[.12, -.25, 0], [.22, .10, 0], [.05, .2, 0]], nguc: [[.16, -.2, 0], [.14, .1, 0], [-.05, .15, 0]], dui1: [[-.35, 0, 0], [-.55, 0, 0], [-.2, 0, 0]], goi1: [[.4, 0, 0], [.6, 0, 0], [.3, 0, 0]], vaiP: [[.55, 0, -.30], [-.62, 0, -.14], [-2.2, 0, .22]], khuyuP: [[-.35, 0, 0], [-.05, 0, 0], [-.55, 0, 0]], y: [-.05, -.09, 0] },
    lao: { hong: [[.35, 0, 0], [1.02, 0, 0], [1.10, 0, 0]], nguc: [[.10, 0, 0], [.18, 0, 0], [.20, 0, 0]], dau: [[-.3, 0, 0], [-.75, 0, 0], [-.6, 0, 0]], vaiP: [[-1.2, 0, -.2], [-2.35, 0, -.05], [-2.2, 0, .1]], khuyuP: [[-.7, 0, 0], [-.04, 0, 0], [-.3, 0, 0]], vaiT: [[-.9, 0, .4], [-1.6, 0, .5], [-1.9, 0, .3]], dui1: [[-.6, 0, 0], [-1.35, 0, .1], [-1.5, 0, .1]], goi1: [[.7, 0, 0], [1.5, 0, 0], [1.7, 0, 0]], dui2: [[.2, 0, 0], [.35, 0, 0], [.2, 0, 0]], goi2: [[.4, 0, 0], [.25, 0, 0], [.5, 0, 0]], y: [-.10, -.36, -.38] },
  };
  function Nguoi(goc, xs, tex, o) { Object.assign(this, o); this.goc = goc; this.xs = xs; this.tex = tex; this.tu = 'dung'; this.ph = 0; this.v = 0; this.t = o.hat * 1.7; this.gocQuay = 0; this.muon = 0; this.r = new Float32Array(N * 3); this.vr = new Float32Array(N * 3); this.y = 0; this.xx = 0; this.lan = 0; this.liec = .4 + (o.hat % 5) * .5; this.nd = [.02, 0]; this.buocX = 0; this.chop = 1 + o.hat % 4; this.lam = null; this.doc = false; }
  Nguoi.prototype = {
    /** Một động tác ngắn chồng lên dáng đang có: 'vay' (vẫy tay), 'da' (đá cầu), 'noi' (nói chuyện), 'quet'. */
    dien(kieu, ms) { this.lam = { kieu, t: 0, dai: DB[kieu] ? (DB[kieu].khung - 1) / FPSB : (ms || 1400) / 1000 }; },
    khung(dt) {
      this.t += dt; const t = this.t, a = A; A.fill(0);
      let y = 0, x = 0; const tho = Math.sin(t * 1.5), nd = this.liecMat(dt);
      let lech = this.muon - this.gocQuay; lech = Math.atan2(Math.sin(lech), Math.cos(lech));
      if (this.tu === 'dung') {
        // đứng thật: dồn trọng tâm sang một chân, vai và hông lệch nhau, thở, thỉnh thoảng nhìn quanh
        const s = Math.sin(t * .23 + this.hat), l = s > 0 ? 1 : -1, m = em(.05, .5, Math.abs(s)) * (this.dai ? .22 : 1); // mặc áo dài đứng khép chân, đầu gối không đẩy vạt áo
        R('hong', 0, l * .05 * m, l * .045 * m); R('nguc', .02 + tho * .010, -l * .06 * m, -l * .06 * m); x = l * .012 * m; y = -.004 * m;
        R(l > 0 ? 'dui2' : 'dui1', -.16 * m, 0, l * -.04 * m); R(l > 0 ? 'goi2' : 'goi1', .26 * m); R(l > 0 ? 'ban2' : 'ban1', -.10 * m);
        R(l > 0 ? 'dui1' : 'dui2', .01, 0, -l * .05 * m);
        R('dau', nd[0], nd[1] * .78, l * .03 * m); R('nguc', 0, nd[1] * .22, 0); // liếc: đầu đi phần lớn, ngực theo một chút
        { const sg = t * .52 + this.hat; R('hong', 0, 0, Math.sin(sg) * .014); R('nguc', 0, 0, -Math.sin(sg - .7) * .020); R('dau', 0, 0, Math.sin(sg - 1.4) * .026); } /* đung đưa chữ S: hông, ngực, đầu lệch pha nhau */
        { const c = (t * .085 + this.hat * .37) % 1, ng = em(.0, .05, c) * em(.20, .14, c), ch = this.nu && !this.cam && !this.lon ? em(.50, .56, c) * em(.74, .68, c) : 0, s2 = this.hat % 2 ? 1 : -1; /* lúc dễ thương: nghiêng đầu; bạn nữ chắp tay rụt rè */
          if (ng) { R('dau', -.04 * ng, 0, s2 * .17 * ng); R('nguc', 0, 0, -s2 * .035 * ng); }
          if (ch) { R('vaiT', -.34 * ch, 0, -.22 * ch); R('khuyuT', -.78 * ch, 0, -.30 * ch); R('vaiP', -.34 * ch, 0, .22 * ch); R('khuyuP', -.78 * ch, 0, .30 * ch); R('dau', .07 * ch, 0, s2 * .06 * ch); } }
        // xoay tại chỗ thì nhấc chân bước theo, không trượt cả người trên mặt sân
        const kx = this.lam ? 0 : em(.30, .75, Math.abs(lech)); if (kx > 0) { this.buocX += dt * 10; const s = Math.sin(this.buocX), c1 = Math.max(0, s) * kx, c2 = Math.max(0, -s) * kx; R('dui1', -.30 * c1); R('goi1', .58 * c1); R('ban1', -.12 * c1); R('dui2', -.30 * c2); R('goi2', .58 * c2); R('ban2', -.12 * c2); y -= .010 * kx; } else this.buocX = 0;
        { const lu = Math.sin(t * .61 + this.hat * 2) * .012; R('vaiT', .06 + tho * .012 + lu, -.10, .125 + l * .02 * m); R('vaiP', .06 + tho * .012 - lu, .10, -.125 + l * .02 * m); R('khuyuT', -.30 - (l > 0 ? .06 : 0) * m); R('khuyuP', -.30 - (l < 0 ? .06 : 0) * m); } /* tay thả lỏng: khuỷu hơi gập, cánh tay hơi xa thân, lòng bàn tay quay vào đùi */
      } else if (this.tu === 'di') {
        const v = this.v, c = em(2.4, 5.2, v), b = .40 + .30 * c, p = this.ph, sn = Math.sin(p), co = Math.cos(p), k = Math.min(1, v / .9);
        R('dui1', (-sn * b - .10 * c) * k); R('dui2', (sn * b - .10 * c) * k);
        R('goi1', (.12 + (.62 + .75 * c) * Math.max(0, co * .85 - sn * .25) ** 1.2) * k); R('goi2', (.12 + (.62 + .75 * c) * Math.max(0, -co * .85 + sn * .25) ** 1.2) * k);
        R('ban1', (.10 * sn - .18 * Math.max(0, co)) * k); R('ban2', (-.10 * sn - .18 * Math.max(0, -co)) * k);
        R('vaiT', sn * (.42 + .28 * c) * k, 0, .09); R('vaiP', -sn * (.42 + .28 * c) * k, 0, -.09); R('khuyuT', -(.22 + 1.05 * c + .16 * Math.max(0, -sn)) * k); R('khuyuP', -(.22 + 1.05 * c + .16 * Math.max(0, sn)) * k);
        R('hong', .03 + .05 * c, sn * .10 * k, co * .030 * k); R('nguc', .05 + .10 * c, -sn * .17 * k, -co * .035 * k); R('dau', -.05 - .10 * c, sn * .06 * k, 0);
        y = ((1 - Math.cos(p * 2)) * .5 - .5) * (.018 + .030 * c) * k - .010 * k;
      } else if (this.tu === 'ngoi') { // ngồi trên thành bồn cây, ghế nhựa
        y = -((this.ngoi || .30) + (this.bu || 0)); /* chân dài hơn dáng chibi cũ: hạ hông thêm để vẫn ngồi đúng mặt ghế */ R('hong', -.04); R('dui1', -1.48, -.10, 0); R('dui2', -1.48, .10, 0); R('goi1', 1.42); R('goi2', 1.36); R('nguc', .16 + tho * .012); R('dau', this.doc ? .34 : .03 + nd[0], this.doc ? 0 : nd[1] * .85);
        if (this.doc) { R('vaiT', -.62, 0, -.10); R('vaiP', -.62, 0, .10); R('khuyuT', -1.10, 0, -.30); R('khuyuP', -1.10, 0, .30); } else if (this.go) { const g = Math.max(0, Math.sin(t * .7 + this.hat)) * .05; R('vaiT', -.58, 0, .02); R('vaiP', -.58, 0, -.02); R('khuyuT', -.98 + Math.sin(t * 9) * g, 0, -.10); R('khuyuP', -.98 + Math.sin(t * 8 + 1) * g, 0, .10); } else { R('vaiT', -.42, 0, .04); R('vaiP', -.42, 0, -.04); R('khuyuT', -.72); R('khuyuP', -.72); }
      } else if (this.tu === 'xom') { // ngồi xổm chơi ô ăn quan, một tay rải sỏi
        y = -.455; const r = em(.2, .9, Math.sin(t * .9 + this.hat) * .5 + .5); R('hong', .34); R('dui1', -2.28, -.30, .10); R('dui2', -2.28, .30, -.10); R('goi1', 2.36); R('goi2', 2.36); R('ban1', -.44); R('ban2', -.44); R('nguc', .34 + tho * .01); R('dau', .10, Math.sin(t * .45) * .16);
        R('vaiP', -1.05 - .22 * r, 0, -.10 + .18 * Math.sin(t * .9)); R('khuyuP', -.45 + .30 * r); R('vaiT', -.92, 0, .22); R('khuyuT', -1.45, 0, -.35);
      }
      else if (this.tu === 'keo') { // kéo co: ngả hẳn người ra sau, hai tay ghì dây, chân trước đạp đất
        const g = (this.luc || 0) * .16; y = -.085 - g * .3; R('hong', -.40 - g); R('dui1', -.34); R('goi1', .30); R('ban1', .40); R('dui2', .12); R('goi2', .62); R('ban2', -.10); R('nguc', .10 + tho * .01); R('dau', .22, 0, 0);
        R('vaiT', -.92 + g, 0, -.10); R('khuyuT', -.34 - g * 2); R('vaiP', -.80 + g, 0, .10); R('khuyuP', -.62 - g * 2);
      } else if (this.tu === 'cau') { // cầm cần câu bằng hai tay, mắt nhìn phao
        R('hong', 0, 0, .02); R('dui1', -.04, 0, .03); R('dui2', .03, 0, -.03); R('nguc', .05 + tho * .012); R('dau', .12 + nd[0] * .4, nd[1] * .30); R('vaiT', -.50, 0, -.14); R('khuyuT', -1.02); R('vaiP', -.40, 0, .12); R('khuyuP', -.92);
      }
      else if (this.tu === 'thu') { // cầu lông: chùng gối, vợt giơ trước ngực, nhún nhẹ
        const nh = (1 - Math.cos(t * 10.4)) * .25; /* nhún đều, không gãy nhịp ở đáy */ y = -.055 - nh * .018; R('hong', .16); R('nguc', .10); R('dau', -.20); R('dui1', -.42, 0, .13); R('dui2', -.42, 0, -.13); R('goi1', .62); R('goi2', .62); R('ban1', -.26); R('ban2', -.26);
        R('vaiT', -.55, 0, .42); R('khuyuT', -.95); R('vaiP', -.70, 0, -.28); R('khuyuP', -1.25);
      }
      else if (this.tu === 'rieng' && this.dangR) { for (const b in this.dangR) if (b === 'y') y = this.dangR.y; else R(b, ...this.dangR[b]); } // dáng riêng của từng môn thể thao (s3-the-thao.js)
      const L = this.lam;
      if (L) {
        L.t += dt; const u = L.t / L.dai, k = em(0, .18, u) * em(1, .80, u), i = B.vaiP * 3, j = B.khuyuP * 3;
        if (L.kieu === 'vay') { const kv = em(.10, .26, u) * em(1, .80, u); a[i] += (-1.25 - a[i]) * k; a[i + 1] *= 1 - k; a[i + 2] += (-.65 - a[i + 2]) * k; a[j] += (-1.45 - a[j]) * k; a[j + 2] += Math.sin(L.t * 11) * .36 * kv; R('nguc', 0, .06 * k, -.03 * k); R('dau', 0, 0, -.06 * k); } // bắp tay chếch ra trước, cẳng tay dựng đứng, bàn tay lắc qua lại từ khuỷu
        else if (L.kieu === 'da') { R('dui2', -1.05 * k, 0, 0); R('goi2', .62 * em(0, .3, u) * em(.7, .35, u)); R('nguc', -.10 * k); R('vaiT', .1, 0, .75 * k); R('vaiP', .1, 0, -.75 * k); }
        else if (L.kieu === 'noi') { a[i] += (-.55 + Math.sin(L.t * 3.1) * .16 - a[i]) * k; a[j] += (-1.15 + Math.sin(L.t * 4.3) * .25 - a[j]) * k; R('dau', Math.sin(L.t * 3.7) * .05 * k, 0, Math.sin(L.t * 2.1) * .05 * k); }
        else if (L.kieu === 'quet') { const s = Math.sin(L.t * 3.4); R('hong', .16 * k, s * .14 * k); R('nguc', .22 * k, s * .22 * k); R('vaiT', -.45 * k, 0, (-.10 + s * .24) * k); R('khuyuT', -.10 * k); R('vaiP', -.85 * k, 0, .35 * k); R('khuyuP', -.60 * k); R('dau', .16 * k, -s * .12 * k); }
        else if (L.kieu === 'mung') { const s = Math.sin(L.t * 12) * .12; a[B.vaiT * 3] *= 1 - k; a[i] *= 1 - k; R('vaiT', 0, 0, (2.55 + s) * k); R('vaiP', 0, 0, (-2.55 - s) * k); a[B.khuyuT * 3] += (-.18 - a[B.khuyuT * 3]) * k; a[j] += (-.18 - a[j]) * k; R('dau', -.16 * k); R('dui1', -.10 * k); R('dui2', -.10 * k); R('goi1', .22 * k); R('goi2', .22 * k); }
        else if (L.kieu === 'so') { const o = B.khuyuT * 3; R('nguc', .16 * k); R('dau', .20 * k, Math.sin(L.t * 9) * .16 * k); a[B.vaiT * 3] += (-2.15 - a[B.vaiT * 3]) * k; a[i] += (-2.15 - a[i]) * k; R('vaiT', 0, 0, .10 * k); R('vaiP', 0, 0, -.10 * k); a[o] += (-1.95 - a[o]) * k; a[j] += (-1.95 - a[j]) * k; }
        else if (L.kieu === 'trung') { R('hong', -.16 * k); R('nguc', -.14 * k, Math.sin(L.t * 20) * .10 * k); R('dau', .20 * k); R('vaiT', -.70 * k, 0, .55 * k); R('vaiP', -.70 * k, 0, -.55 * k); R('khuyuT', -.60 * k); R('khuyuP', -.60 * k); R('dui2', .30 * k); R('goi2', .25 * k); }
        else if (L.kieu === 'nem') { const g = em(0, .35, u), h = em(.35, .55, u); R('hong', .10 * h * k, (.35 * g - .75 * h) * k); R('nguc', (-.10 * g + .22 * h) * k, (.25 * g - .45 * h) * k); a[i] += ((-2.7 * g + 1.9 * h) - a[i]) * k; a[j] += ((-1.2 * g + .95 * h) - a[j]) * k; R('vaiT', -.5 * g * k, 0, .2 * k); R('dui1', -.28 * h * k); R('dui2', .22 * h * k); }
        else if (DB[L.kieu]) { /* động tác dựng bằng Blender (scripts/blender/dong-tac.py): đường cong lấy mẫu 30 khung/giây, nội suy giữa hai khung; this.giay = 12: giữ mỗi tư thế 1/12 giây như phim cắt giấy */
          const D = DB[L.kieu], f = Math.min(D.khung - 1.001, (this.giay ? Math.floor(L.t * this.giay) / this.giay : L.t) * FPSB), f0 = f | 0, r2 = f - f0, g0 = D.goc[f0], g1 = D.goc[f0 + 1];
          for (let q = 0; q < g0.length; q++) a[q] += g0[q] + (g1[q] - g0[q]) * r2;
          y += D.y[f0] + (D.y[f0 + 1] - D.y[f0]) * r2;
        }
        else if (VOT[L.kieu]) { // vung vợt: lấy đà → chạm cầu (đúng .22 giây) → thu vợt
          const V = VOT[L.kieu], p = L.t, g = em(0, .10, p), c = em(.10, .22, p), th = em(.22, .40, p), kh = em(L.dai, L.dai - .16, p);
          for (const ten in V) {
            const v = V[ten], q = B[ten] * 3;
            if (ten === 'y') { y += (v[0] * g * (1 - c) + v[1] * c * (1 - th) + v[2] * th) * kh; continue; }
            const la = ten.charCodeAt(ten.length - 1) === 80 ? g * kh : 0; // tay cầm vợt thay hẳn dáng đang có, các khớp khác cộng thêm
            for (let n = 0; n < 3; n++) { const m = v[0][n] * g * (1 - c) + v[1][n] * c * (1 - th) + v[2][n] * th; a[q + n] = la ? a[q + n] * (1 - la) + m * la : a[q + n] + m * kh; }
          }
        }
        if (u >= 1) this.lam = null;
      }
      if (this.cam && !this.doc && (!L || L.kieu !== 'quet') && this.tu !== 'xom') { const i = B.khuyuT * 3; if (CAM_NHE[this.cam]) { if (this.cam === 'bh') a[i] -= .15; else if (this.tu !== 'di') { a[i] -= .30; } } else if (this.cam === 'choi') { R('vaiT', -.34, 0, -.04); R('khuyuT', -.25); } else if (this.tu !== 'ngoi') { a[i] -= .95; R('vaiT', -.10); } else a[i] -= .35; }
      // trôi mềm
      // lò xo tắt dần (không nảy): khớp tăng tốc rồi hãm êm khi đổi dáng, không giật ở đầu động tác như cách đuổi theo đơn thuần
      const w = this.lam && VOT[this.lam.kieu] ? 72 : this.lam && DB[this.lam.kieu] ? 38 : this.tu === 'rieng' ? (this.nhanh || 14) * 1.8 : this.tu === 'di' ? 34 : 15, r = this.r, vr = this.vr;
      if (!this.moi) { r.set(a); vr.fill(0); this.moi = true; this.yy = y; this.xx = x; }
      else if (dt > 0) { const deu = (this.lam && VOT[this.lam.kieu]) || this.tu === 'rieng'; for (let b = 0; b < N; b++) EB[b] = deu ? w : w * MEM[b]; for (let i = 0; i < a.length; i++) { const w = EB[(i / 3) | 0], e = Math.exp(-w * dt), d = r[i] - a[i], v = vr[i], j = (v + w * d) * dt; r[i] = a[i] + (d + j) * e; vr[i] = (v - w * j) * e; } }
      if (this.giay && this.lam && DB[this.lam.kieu]) { r.set(a); vr.fill(0); this.yy = y; this.xx = x; } /* kiểu phim giấy: tư thế nhảy nấc, không trôi mềm qua lò xo */
      else { const m = 1 - Math.exp(-dt * w * .6); this.yy += (y - this.yy) * m; this.xx += (x - this.xx) * m; }
      for (let i = 0; i < N; i++) this.xs[i].rotation.set(this.r[i * 3], this.r[i * 3 + 1], this.r[i * 3 + 2]);
      this.xs[0].position.y = XUONG[0][3] + this.yy; this.xs[0].position.x = this.xx;
      let d = this.muon - this.gocQuay; d = Math.atan2(Math.sin(d), Math.cos(d)); this.gocQuay += d * (1 - Math.exp(-dt * 9)); this.goc.rotation.y = this.gocQuay;
      this.chop -= dt; { const c = this.chop, k = c > 0 ? 0 : c > -.07 ? -c / .07 : c > -.10 ? 1 : c > -.19 ? 1 - (-.10 - c) / .09 : 0; if (c < -.19) this.chop = 2 + ((t * 7.3 + this.hat) % 3.6); if (k !== this.mi) { this.mi = k; this.chopMi(k); } } // mí hạ nhanh, mở chậm
    },
    /** Hướng nhìn lúc rảnh: liếc sang một chỗ, giữ yên 1,6 tới 5 giây rồi mới liếc chỗ khác; đôi khi nhìn thẳng. Liếc xa thì chớp mắt theo. */
    liecMat(dt) {
      this.liec -= dt; if (this.liec > 0) return this.nd;
      const n = ++this.lan + this.hat * 17, h1 = bam(n), h2 = bam(n * 3.7), h3 = bam(n * 7.3), yaw = h2 < .35 ? 0 : (h3 * 2 - 1) * .42;
      if (Math.abs(yaw - this.nd[1]) > .3 && this.chop > .15) this.chop = 0;
      this.nd = [.02 + (h1 - .5) * .10, yaw]; this.liec = 1.6 + h1 * 3.4; return this.nd;
    },
    quay(goc, ngay) { this.muon = goc; if (ngay) this.gocQuay = goc; },
    bo() { this.goc.traverse((m) => { if (m.isSkinnedMesh) { m.geometry.dispose(); if (m.material.map) m.material.dispose(); m.skeleton.dispose(); } }); this.tex.dispose(); if (this.goc.parent) this.goc.parent.remove(this.goc); },
  };
  S3.nguoi = nguoi;
})(window);
