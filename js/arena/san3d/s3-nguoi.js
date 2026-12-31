/* ============================================================
   js/arena/san3d/s3-nguoi.js — người trong Sân trường 3D: học sinh theo bộ đồ ở Tủ đồ, thầy cô và cô bác quanh trường.
   Mỗi người một lưới liền có xương (da, quần áo, tóc là màu theo đỉnh), nét mặt là mảnh riêng vẽ bằng shader (s3-dau.js). Chất từng đỉnh (chat): 0 vải, 1 da, 2 tóc.
     EduSan3D.nguoi(look, o)   → { goc, dung(tu), khung(dt), ... }    look: bộ đồ của EduArenaBanCore; o.lon: kiểu người lớn
   Tỉ lệ gần người thật (31/12/2026): học sinh đầu bằng chừng 1/4,5 thân, giày vừa chân; người lớn cao 1,6 tới 1,75 m, đầu bằng chừng 1/5.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3 || !S3.Dau) return;
  const { DY, em, tronMau, docMau, huong, matDau, veMat } = S3.Dau; // đầu, tóc, chất liệu: s3-dau.js
  const DA = { a: '#f3d3c0', b: '#e9c3a8', c: '#d3a68c', d: '#ad826b' };
  const TOC = { dinh: '#1e1512', ngan: '#2a1a14', re: '#38211a', xoan: '#251813', bob: '#33201a', bim: '#26170f', duoi: '#3c241a', dai: '#1d1311', kim: '#dccaa6', khoi: '#4c6690', kiem: '#17151d', tien: '#231720' };
  const NU = ['bob', 'bim', 'duoi', 'dai', 'kim', 'tien'], TOC_MAU = { kim: 4, khoi: 5 };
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
    ongba: { toc: 're', da: 'c', bac: 1, ao: '#d9d2c0', duoi: 'quan', q: '#46403a', cam: 'quat', dai: 1 },
  };
  // xương: tên → [cha, khớp (x, y, z) ở dáng đứng]
  const XUONG = [['hong', -1, 0, .66, 0], ['nguc', 0, 0, .78, 0], ['dau', 1, 0, 1.055, -.004], ['vaiT', 1, .128, .985, -.004], ['khuyuT', 3, .146, .80, -.006], ['vaiP', 1, -.128, .985, -.004], ['khuyuP', 5, -.146, .80, -.006],
    ['dui1', 0, .056, .645, 0], ['goi1', 7, .06, .355, .004], ['ban1', 8, .06, .062, -.012], ['dui2', 0, -.056, .645, 0], ['goi2', 10, -.06, .355, .004], ['ban2', 11, -.06, .062, -.012]];
  const B = {}; XUONG.forEach((x, i) => { B[x[0]] = i; });
  /* xương phụ chạy bằng lò xo (28/12/2026), nối sau 13 xương chính nên động tác Blender và các dáng cũ không đổi: tóc 3 nhánh x 2 khớp, đuôi khăn quàng, gấu váy / tà áo */
  const PHU = ['tocT1', 'tocT2', 'tocP1', 'tocP2', 'tocS1', 'tocS2', 'khan', 'vay']; PHU.forEach((x, i) => { B[x] = XUONG.length + i; });

  function Luoi(ct) { this.p = []; this.c = []; this.i = []; this.si = []; this.sw = []; this.u = []; this.h = []; this.loai = 0; this.ct = ct || 1; this.j = []; } /* j: bảng tam giác thưa cho người ở xa, dùng chung bộ đỉnh với i */
  const _c = new T.Color();
  /** Lưới tham số: fn(u, v) → [x, y, z]; w(x, y, z, u, v) → [[xương, trọng số], ...]; mau: màu hoặc hàm(u, v). vong: khép kín theo u. */
  Luoi.prototype.mat = function (nu, nv, vong, fn, w, mau, o) {
    if (this.ct < 1) { nu = Math.max(Math.min(nu, 5), Math.round(nu * this.ct)); nv = Math.max(Math.min(nv, 4), Math.round(nv * this.ct)); } // người đứng xa: lưới thưa hơn
    const goc = this.p.length / 3, cu = vong ? nu : nu + 1; o = o || {};
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cu; i++) {
      const u = i / nu, v = j / nv, q = fn(u, v); this.p.push(q[0], q[1], q[2]);
      const mm = docMau(typeof mau === 'function' ? mau(u, v, q) : mau); this.c.push(mm.r, mm.g, mm.b);
      const ww = typeof w === 'number' ? [[w, 1]] : w(q[0], q[1], q[2], u, v); let t = 0; for (const k of ww) t += k[1];
      for (let k = 0; k < 4; k++) { this.si.push(ww[k] ? ww[k][0] : 0); this.sw.push(ww[k] ? ww[k][1] / t : 0); }
      const uu = o.uv ? o.uv(q) : o.uv2 ? o.uv2(u, v) : [0, 9]; this.u.push(uu[0], uu[1]); this.h.push(this.loai);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = goc + j * cu + i, b = goc + j * cu + (vong ? (i + 1) % nu : i + 1), c = b + cu, d = a + cu;
      if (o.lat) this.i.push(a, b, c, a, c, d); else this.i.push(a, c, b, a, d, c);
    }
    /* bản xa: bỏ cách một đỉnh ở hướng đủ dày (từ 8 ô), khoảng 1/4 số tam giác */
    const bu = nu >= 8 ? 2 : 1, bv = nv >= 8 ? 2 : 1;
    for (let j = 0; j < nv; j += bv) for (let i = 0; i < nu; i += bu) {
      const i2 = Math.min(nu, i + bu) % cu, j2 = Math.min(nv, j + bv), a = goc + j * cu + i, b = goc + j * cu + i2, c = goc + j2 * cu + i2, d = goc + j2 * cu + i;
      if (o.lat) this.j.push(a, b, c, a, c, d); else this.j.push(a, c, b, a, d, c);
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
    const n = geo.index ? geo.index.count : a.count; for (let i = 0; i < n; i++) { const k = goc + (geo.index ? geo.index.getX(i) : i); this.i.push(k); this.j.push(k); }
    return this;
  };
  Luoi.prototype.hop = function (x, y, z, w, h, d, b, mau, r) { r = r || []; const m = S3.mt(x, y, z, r[0], r[1], r[2]); m.scale(new T.Vector3(w, h, d)); return this.hinh(new T.BoxGeometry(1, 1, 1).toNonIndexed(), m, b, mau); };
  Luoi.prototype.geo = function () {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('chat', new T.Float32BufferAttribute(this.h, 1));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals();
    const x = g.userData.xa = new T.BufferGeometry(); for (const k in g.attributes) x.setAttribute(k, g.attributes[k]); x.setIndex(this.j);
    return g;
  };

  /** Tối góc: dưới cằm, nách, trong ống tay, dưới gấu váy. Khối ăn vào nhau, không như búp bê ghép. */
  function toiGoc(g) {
    for (let i = 0; i < g.h.length; i++) {
      const x = Math.abs(g.p[i * 3]), y = g.p[i * 3 + 1], z = g.p[i * 3 + 2], da = g.h[i] === 1; if (g.h[i] >= 2 && g.h[i] < 3) continue; let k = 1;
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
    const da = DA[L.da] || DA.b, sacToc = (m) => { let h = 7; for (const c of [L.toc, L.da, k ? o.lon : ''].join('')) h = (h * 31 + c.charCodeAt(0)) % 997; return k && k.bac || TOC_MAU[L.toc] ? m : tronMau(tronMau(m, '#0c0a0b', .28), h % 2 ? '#0c0a0b' : '#4a3020', (h % 7) / 7 * .34); }, /* tóc đen là chính, mỗi người đen hoặc nâu một chút khác nhau */ nu = k ? !!k.nu : NU.includes(L.toc), g = new Luoi(o.net), q = S3.ngau((o.hat || 3) * 131 + 7), toc = k && k.bac ? '#a9a59c' : sacToc(TOC[L.toc] || TOC.ngan);
    const than = (x, y) => { const t = em(.70, .84, y), v = em(.985, 1.03, y); return [[B.hong, 1 - t], [B.nguc, t]].concat(v > 0 && y > 1.03 ? [[B.dau, v * .25]] : []); };
    const tayW = (s) => { const a = s > 0 ? B.vaiT : B.vaiP, b = a + 1; return (x, y) => { const t = em(.83, .77, y), n = em(.955, 1.02, y) * .45; return [[a, (1 - t) * (1 - n)], [b, t], [B.nguc, n]]; }; };
    const chanW = (s) => { const a = s > 0 ? B.dui1 : B.dui2; return (x, y) => { const t = em(.395, .315, y), f = em(.085, .05, y), h = em(.60, .70, y); return [[a, (1 - t) * (1 - h * .8)], [a + 1, t * (1 - f)], [a + 2, f], [B.hong, h * .8]]; }; };
    const nhan = (m, b) => { const c1 = m, c2 = tronMau(m, '#000000', b || .12); return (u, v) => (Math.sin(u * 41 + v * 23) * Math.sin(v * 31 + u * 7) > .35 ? tronMau(c1, c2, .12) : c1); }; // sắc vải; nếp nhăn do vật liệu vẽ (s3-dau.js)
    const rong = lon ? (nu ? 1.02 : 1.10) : 1;

    /* nét riêng: cùng một người thì ở sân, trong toà nhà, trên ảnh đều một khuôn mặt. Em (o.toi) thay áo không đổi mặt */
    const E0 = !k && global.EduArenaSan && global.EduArenaSan.emLook ? global.EduArenaSan.emLook() : null, laEm = o.toi || (E0 && ['toc', 'da', 'ao', 'dau'].every((i) => E0[i] === L[i]));
    const G = S3.Dau.guong(k ? o.lon : L.toc, k ? '' : [L.toc, L.da, laEm ? '' : L.ao, laEm ? '' : L.dau].join('|'), !laEm);
    // đầu, cổ, tai
    const uv = (p) => { const x = p[0], y = p[1] - DY, z = p[2]; return [(z > .012 ? x : x < 0 ? -.097 : .097) / .2 + .5, y / .26 + .5]; }; /* hai bên, sau đầu: lấy mép tranh da, không có vệt nối bên má */
    const mat = new Luoi(o.net);
    mat.mat(64, 58, true, (u, v) => { const a0 = u * Math.PI * 2, p0 = v * Math.PI, d = huong(a0 - .52 * Math.sin(a0), p0 + .16 * Math.sin(p0 * 2)), p = matDau(d[0], d[1], d[2], lon, G); /* ô lưới dồn về mặt trước: mũi, môi có đủ điểm để thành khối */ return [p[0], p[1] + DY, p[2] + .006]; }, B.dau, '#ffffff', { uv });
    g.loai = 1;
    g.ong([[1.11, .037, .040, 0, -.006], [1.06, .036, .038, 0, -.008], [1.02, .046, .043, 0, -.01], [.99, .075, .05, 0, -.01]], 14, (x, y) => [[B.dau, em(1.04, 1.09, y)], [B.nguc, 1 - em(1.04, 1.09, y)]], tronMau(da, '#7a3a26', .10));
    const dT = huong(Math.PI / 2, Math.acos(lon ? -.12 : -.32)), TX = (lon ? .0800 : ['bob', 'dai', 'kim', 'tien'].includes(L.toc) ? .0725 : .0805) * matDau(dT[0], dT[1], dT[2], lon, G)[0] / matDau(dT[0], dT[1], dT[2], lon)[0], TY = lon ? .014 : .030; /* học sinh: tai từ mày tới chóp mũi */
    // tai: vành ngoài, lòng tai lõm, dái tai
    { const LX = [[0, .80, -.004], [.14, .98, .0010], [.24, 1.02, .0044], [.34, .95, .0066], [.43, .84, .0056], [.52, .74, .0038], [.62, .60, .0040], [.70, .50, .0037], [.80, .38, .0030], [.90, .20, .0023], [1, .01, .0020]]; /* mặt cắt từ gốc sau tai ra vành cuộn, xuống rãnh, gờ trong, lòng tai: [v, bán kính, nhô ra] */
      const cat = (v) => { let i = 0; while (i < LX.length - 2 && v > LX[i + 1][0]) i++; const f = em(0, 1, (v - LX[i][0]) / (LX[i + 1][0] - LX[i][0])); return [LX[i][1] + (LX[i + 1][1] - LX[i][1]) * f, LX[i][2] + (LX[i + 1][2] - LX[i][2]) * f]; };
      [-1, 1].forEach((s) => g.mat(26, 20, true, (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), [r, x] = cat(v), duoi = em(-.1, -1, c), vo = 1 - duoi * .8; /* dái tai: vành phẳng dần, thuôn nhỏ */
        const y = c * (c > 0 ? .0245 : .0205 * (.7 + .3 * G.thuy)) * r * G.taiTo - .0022 * em(.45, .9, v), z = sn * .0168 * r * G.taiTo * (1 - .10 * duoi * (2 - G.thuy)) + .0042 * em(.40, .85, v); return [s * (TX + .0014 + x * 1.45 * (x > 0 ? vo * .8 + .2 : 1) + Math.max(0, -z) * .30 * G.venh * em(1, .1, v) - .0045 * duoi * em(1, .3, v)), DY - TY + y * .985 - z * .17, -.0065 + z * .985 + y * -.17]; }, B.dau, (u, v) => { const c = Math.cos(u * Math.PI * 2), ran = Math.exp(-(((v - .53) / .07) ** 2)), long = em(.60, .97, v); return tronMau(tronMau(da, '#ffd9c4', .10 * Math.exp(-(((v - .33) / .10) ** 2))), '#a03c2c', .08 + .40 * ran * em(-.7, .3, c) + .55 * long); }, { lat: s > 0 })); }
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
    /** Tà áo dài đi theo chân: trên gối bám đùi, dưới gối bám cẳng chân (ngồi thì tà gập ở gối và rủ xuống, không chìa ra). Giữ 4 xương nặng nhất. */
    const theoChan = (x, y) => { const t = em(.72, .56, y) * .96, p = em(-.05, .05, x), h = .16 * em(.60, .25, y), e = 1 - h, c = em(.375, .305, y) * .92, d = t * e * (1 - c), q = t * e * c;
      const w = [[B.hong, (1 - t) * e], [B.dui1, d * p], [B.dui2, d * (1 - p)], [B.goi1, q * p], [B.goi2, q * (1 - p)], [B.vay, h]].sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, b) => a + b[1], 0); return w.map((k) => [k[0], k[1] / s]); };
    const vay = (m, gau, x2, xep, trong) => g.ong([[.792, .109 * rong, .086 * rong, 0, .004], [.765, .112 * rong, .089 * rong, 0, .003], [.72, .118 * rong, .096 * rong, 0, .002], [.64, .131 * rong, .107 * rong, 0, 0], [(.64 + gau) / 2, .128 + x2 * .5, .106 + x2 * .5, 0, 0], [gau, .134 + x2, .114 + x2, 0, 0], [gau + .008, .118 + x2, .100 + x2, 0, 0]], xep ? 72 : 30,
      (x, y) => { if (trong) return theoChan(x, y); /* váy lót dưới tà: đi y như tà để không đâm xuyên ra */ const t = em(.70, .53, y) * .99, s = em(-.042, .042, x); // váy đi theo đùi: nhấc gối thì vải trùm lên gối, chân không đâm qua váy
        const h = .14 * em(.70, gau, y), e = 1 - h; return [[B.hong, (1 - t) * e], [B.dui1, t * s * e], [B.dui2, t * (1 - s) * e], [B.vay, h]]; }, (u, v) => { const c = typeof m === 'function' ? m(u, v) : m; return xep && Math.cos(u * Math.PI * 2 * 18) < -.1 ? tronMau(c, '#000000', .30) : c; }, { min: 4, f: (a, v) => (trong ? .93 : 1) + (xep ? .040 * Math.cos(a * 18) : .028 * Math.sin(a * 6 + 1)) * em(.12, .8, v) });
    /** Tà áo dài trước, sau. */
    const ta = (m, gau) => [1, -1].forEach((s) => g.mat(14, 14, false, (u, v) => { const a = (u - .5) * 2.75, y = .80 + (gau - .80) * v, r = (.110 + .016 * em(0, .25, v)) * rong + .022 * v; return [Math.sin(a) * r * (1.02), y, s * (Math.cos(a) * (.090 + .022 * em(0, .25, v) + .030 * v) * rong + .006 * Math.sin(u * 14 + v * 4) * v)]; }, theoChan, typeof m === 'function' ? m : nhan(m, .10), { lat: s < 0 }));
    /** Hoa năm cánh khâu nổi trên vải: vị trí, cỡ, xương, màu cánh, nhụy; dz: phía trước (1) hay sau (-1). */
    const hoaVai = (X, y, Z, r, W2, m, nhuy, dz) => { for (let j = 0; j < 5; j++) { const b = j * 1.2566 + X * 40; g.cau(X + Math.cos(b) * r, y + Math.sin(b) * r, Z, r * .86, r * .86, .0022, W2, m, 6); } g.cau(X, y, Z + dz * .0016, r * .48, r * .48, .0022, W2, nhuy, 5); };
    const laVai = (X, y, Z, g0, l0, W2, m, dz) => g.mat(4, 5, false, (u, t) => { const l = l0 * t, w2 = (u - .5) * l0 * .28 * Math.sin(Math.min(1, t * 1.05) * Math.PI); return [X + Math.sin(g0) * l + Math.cos(g0) * w2, y - Math.cos(g0) * l + Math.sin(g0) * w2, Z + dz * .002]; }, W2, m);
    /** Rải hoạ tiết lên hai tà (trước, sau): n chỗ, từ v1 tới v2 dọc tà; ve(X, y, Z, W2, s, i). Vị trí, xương đi theo đúng mặt tà của ta(). */
    const theuTa = (n, gau, v1, v2, ve) => { for (let i = 0; i < n; i++) { const s = i % 2 ? -1 : 1, v = v1 + (i * .618 % 1) * (v2 - v1), a = ((i * .382 % 1) - .5) * 1.9, y = .80 + (gau - .80) * v, k0 = em(0, .25, v), X = Math.sin(a) * ((.110 + .016 * k0) * rong + .022 * v) * 1.02, Z = s * (Math.cos(a) * (.090 + .022 * k0 + .030 * v) * rong + .006 * Math.sin((a / 2.75 + .5) * 14 + v * 4) * v + .003); ve(X, y, Z, () => theoChan(X, y), s, i); } };
    /** Giày: đế dày, mũi tròn to như giày nhân vật game. M: [thân, đế, mũi, vạch đế]. */
    const giay = (s, kieu, mauHai) => { const w = s > 0 ? B.ban1 : B.ban2, M = { the: ['#f1efe9', '#d6d3cb', '#2f66a6', '#2f66a6'], den: ['#2b2a35', '#e9e6df', '#3b3a48', '#8e8a96'], dep: ['#6b4a34', '#2d211a'], xd: ['#3f74b4', '#f1efe9', '#f1efe9', '#e2a63a'], hong: ['#c98a80', '#f0e6df', '#dba79d', '#a9675c'], cn: ['#1d2440', '#141a30', '#2c3764', '#35d6f0'], van: ['#1f8f86', '#f4efe2', '#f4efe2', '#ff7a45'], bot: ['#8a5a38', '#3b2a20', '#75492c', '#d8b26a'], do: ['#c4383a', '#f4efe2', '#f4efe2', '#7d1f26'] }[kieu] || ['#2b2a35', '#e9e6df', '#3b3a48', '#8e8a96'];
      const to = lon ? 1.08 : 1.24, de = lon ? .020 : .036, dz = lon ? 1 : 1.16, cx = s * .062;
      const bx = (u, v, y0, y1, k2) => { const a = u * Math.PI * 2, z = Math.cos(a), x = Math.sin(a); return [cx + x * .0375 * to * k2 * (z > 0 ? 1.04 : .90), y0 + (y1 - y0) * v, .034 + z * .092 * dz * k2]; };
      if (kieu === 'dep') { g.mat(20, 2, true, (u, v) => bx(u, v, .020, 0, .96), w, M[1]); g.loai = 1; g.ong([[.05, .026, .036, cx, -.015], [.028, .034, .080, cx, .022], [.018, .036, .088, cx, .028]], 14, w, da); g.loai = 0; g.ong([[.054, .032, .018, cx, .052], [.036, .040, .032, cx, .054], [.018, .043, .036, cx, .054]], 12, w, M[0]); g.ong([[.066, .030, .035, cx, -.016], [.054, .031, .036, cx, -.016]], 12, w, M[0], { min: 1 }); return; }
      if (kieu === 'hai' || kieu === 'theu') { /* hài vải cổ phong: đế mỏng, mũi hơi cong lên; 'hai' có thêm ống ủng viền chỉ vàng */ const m0 = mauHai || '#33567e', vien = '#d9b45a', cong2 = (z) => .016 * Math.pow(Math.max(0, z), 5);
        g.mat(24, 2, true, (u, v) => { const p = bx(u, v, .018, 0, .97); return [p[0], p[1] + cong2(Math.cos(u * Math.PI * 2)), p[2]]; }, w, '#f1ece0');
        g.mat(26, 10, true, (u, v) => { const p = bx(u, 0, 0, 0, .96), z = Math.cos(u * Math.PI * 2), h = (z > 0 ? .070 - .034 * em(.05, 1, z) : .074) * (lon ? .92 : 1.06), t = Math.sin(v * Math.PI / 2), r = Math.cos(v * Math.PI / 2 * .96); return [cx + (p[0] - cx) * (.34 + .66 * r), .016 + h * t + cong2(z) * r, .034 + (p[2] - .034) * (.40 + .60 * r) - .026 * (1 - r)]; }, w, (u, v) => (v < .12 ? vien : Math.cos(u * Math.PI * 2) > .72 && v > .30 && v < .52 ? tronMau(m0, '#ffffff', .45) : m0));
        if (kieu === 'hai') g.ong([[.215, .0400, .0440, s * .061, -.013], [.205, .0410, .0450, s * .061, -.013], [.14, .0355, .0400, s * .060, -.012], [.09, .0330, .0390, s * .060, -.011], [.055, .0350, .0430, s * .061, -.006]], 18, chanW(s), (u, v, q2) => (q2[1] > .196 ? vien : m0), { min: 3 }); return; }
      g.mat(24, 6, true, (u, v) => { const p = bx(u, v, de, 0, 1.05 + .03 * Math.sin(v * Math.PI)); return [p[0], p[1] + (Math.cos(u * Math.PI * 2) > .55 ? .010 * (Math.cos(u * Math.PI * 2) - .55) * (v > .5 ? v : .2) : 0), p[2]]; }, w, (u, v) => (v > .22 && v < .55 ? M[3] : M[1]));
      g.mat(24, 10, true, (u, v) => { const p = bx(u, 0, 0, 0, 1 - .06 * v), a = u * Math.PI * 2, z = Math.cos(a), h = (z > 0 ? .058 - .022 * em(.1, 1, z) : .066) * (lon ? .92 : 1.18), t = Math.sin(v * Math.PI / 2), r = Math.cos(v * Math.PI / 2 * .96); return [cx + (p[0] - cx) * (.34 + .66 * r), de - .003 + h * t, .034 + (p[2] - .034) * (.40 + .60 * r) - .026 * (1 - r)]; }, w, (u, v) => { const z = Math.cos(u * Math.PI * 2); return z > .60 && v < .42 ? M[2] : z > .1 && v > .62 ? tronMau(M[0], '#ffffff', .30) : z < -.75 && v < .7 ? M[2] : M[0]; });
      if (!lon && kieu !== 'hong') [0, 1].forEach((n) => g.hop(cx, de + .052 + n * .012, .058 - n * .020, .034, .005, .010, w, n ? M[3] : M[1], [.5]));
      if (kieu !== 'hong') g.ong([[.150, .0295, .0335, s * .060, -.013], [.095, .0285, .033, s * .060, -.012], [.06, .031, .036, s * .060, -.010]], 14, chanW(s), kieu === 'cn' ? '#1a2038' : (u, v) => (!lon && v < .16 ? M[3] : '#eeeae2'), { min: 3 });
    };
    /** Quần ống rộng kiểu đồ phố, gấu lật; mau: màu hoặc hàm(u, v, q). */
    const quanRong = (m, gauM, tui) => { g.ong([[.765, .092, .068, 0, 0], [.72, .103, .077, 0, 0], [.66, .113, .086, 0, 0], [.632, .110, .084, 0, 0], [.612, .080, .068, 0, 0]], 22, (x, y) => [[B.hong, 1], [x > 0 ? B.dui1 : B.dui2, Math.abs(x) * 5 * em(.70, .58, y)]], typeof m === 'function' ? m(0) : nhan(m, .2));
      [-1, 1].forEach((s) => { g.ong([[.668, .052, .074, s * .054, 0], [.625, .063, .080, s * .057, 0], [.56, .067, .078, s * .062, 0], [.46, .066, .073, s * .066, .001], [.34, .066, .072, s * .068, .003], [.22, .070, .078, s * .070, .002], [.11, .075, .087, s * .071, .003], [.070, .076, .090, s * .071, .004], [.076, .046, .052, s * .068, 0]], typeof m === 'function' ? 32 : 20, chanW(s), typeof m === 'function' ? m(s) : nhan(m, .2), { min: typeof m === 'function' ? 5 : 2, f: (a, v) => 1 + .026 * Math.sin(a * 2 + v * 22) * em(.3, .8, v) });
        if (gauM) g.ong([[.118, .0785, .0905, s * .071, .003], [.114, .0830, .0955, s * .071, .003], [.074, .0835, .0970, s * .071, .004], [.068, .0770, .0905, s * .071, .004]], 22, chanW(s), gauM, { min: 1 });
        if (tui) { g.hop(s * .131, .470, .004, .020, .098, .090, s > 0 ? B.dui1 : B.dui2, tui[0], [0, 0, s * .03]); g.hop(s * .135, .512, .004, .020, .026, .096, s > 0 ? B.dui1 : B.dui2, tui[1], [0, 0, s * .03]); } }); };
    /** Cổ áo sơ mi bẻ, khăn quàng đỏ. */
    const coAo = (m, kin) => { if (!kin) [-1, 1].forEach((s) => g.mat(16, 5, false, (u, v) => { const a = s * (.05 + u * 1.45), ro = .0505 + .031 * v * (1 - .45 * u), dai = u < .2 ? .030 + .022 * u / .2 : .014 + .038 * (1 - (u - .2) / .8) ** 1.3; return [Math.sin(a) * ro * 1.05, 1.050 - .006 * Math.cos(a) - dai * v, -.008 + Math.cos(a) * ro * (1 + .06 * v)]; }, than, tronMau(m, '#ffffff', .05), { lat: s < 0 })); /* mặt vải quay ra ngoài: quay vào thì cổ áo tự đổ bóng lên mình, xám một mảng */ return g.ong([[1.066, .043, .042, 0, -.010], [1.062, .048, .047, 0, -.010], [1.036, .060, .054, 0, -.007], [1.038, .052, .046, 0, -.007]], 20, (x, y) => than(x, y), m, { min: 2, dy: (a, v) => -(.016 * v + .022) * Math.pow(Math.max(0, Math.cos(a)), 1.6) }); };
    const khan = () => {
      g.ong([[1.060, .058, .056, 0, -.008], [1.055, .070, .066, 0, -.006], [1.040, .078, .072, 0, -.005], [1.026, .068, .062, 0, -.005]], 40, B.nguc, '#c22a22', { min: 3, dy: (a, v) => -.024 * Math.pow(Math.max(0, Math.cos(a)), 1.6) - .004, f: (a, v) => 1 + .16 * Math.pow(Math.max(0, Math.cos(a)), 2) * v }); /* khăn gấp dẹt nằm trên cổ áo */
      g.cau(0, 1.004, zT(1.004) + .012, .0115, .0125, .010, B.nguc, '#b3241d', 9);
      [-1, 1].forEach((s) => g.mat(3, 7, false, (u, v) => [s * (.006 + .030 * v) + (u - .5) * (.014 + .030 * v), 1.000 - .098 * v - Math.abs(u - .5) * .02 * v, zT(1.000 - .098 * v) + .009 + .004 * Math.sin(v * 6 + s)], B.khan, (u, v) => (v > .5 ? '#c22a22' : '#b3241d')));
      manh((u, v) => Math.PI + (u - .5) * 2.05 * (1 - v), (u, v) => 1.040 - .135 * v, (u, v) => (v > .90 || Math.abs(u - .5) > .44 ? '#b3241d' : '#c22a22'), 14, 9, (u, v) => 1.10 + .03 * Math.sin(v * 3), B.nguc); /* tam giác sau lưng: ôm theo lưng áo, không lún vào vải */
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
      const tayDai = k.dai || k.duoi === 'aodai';
      if (k.duoi === 'aodai') { thanAo(k.ao, .72, { no: .93 }); ta(k.ao, .17); theuTa(14, .17, .50, .92, (X, y, Z, W2, s, i) => { hoaVai(X, y, Z, .0085, W2, '#ffffff', '#e9d08a', s); if (i % 2) laVai(X, y - .006, Z, .7 * s, .028, W2, '#7fa9c4', s); }); [-1, 1].forEach((s) => ongTay(s, .66, k.ao, .88)); quanDai(k.q, 1.08, .88); g.ong([[1.082, .040, .040, 0, -.008], [1.040, .046, .046, 0, -.008]], 18, than, k.ao, { min: 1 }); }
      else { thanAo(k.ao, k.duoi === 'vay' ? .74 : .655, { no: nu ? .96 : 1.04, co: 1 }); [-1, 1].forEach((s) => ongTay(s, tayDai ? .665 : .845, k.ao)); coAo(k.ao, k.khan); nep(tronMau(k.ao, '#ffffff', .05), 1.0, .68, .087 * (nu ? .98 : 1.04)); cuc(5, .985, .72, .0885 * (nu ? .98 : 1.04), tronMau(k.ao, '#fff8e8', .6)); }
      if (k.duoi === 'vay') { [-1, 1].forEach(chanDa); vay(k.q, .36, .012); } else if (k.duoi === 'quan') quanDai(k.q);
      if (k.khan) khan();
      if (k.tapde) { /* tạp dề: yếm trên hẹp, dưới rộng, quai cổ, dây eo, túi trước */ const TD = '#f0ebde', VD = '#c98c8d', rg = (v) => .62 + 1.25 * em(.20, .36, v); manh((u, v) => (u - .5) * rg(v), (u, v) => .955 - .50 * v, (u, v) => (v > .95 || (v < .05) ? VD : TD), 22, 26, (u, v) => 1.135, (x, y) => (y > .66 ? than(x, y) : [[B.hong, .62], [B.dui1, .38 * em(-.05, .05, x)], [B.dui2, .38 * em(.05, -.05, x)]]));
        manh((u) => (u - .5) * .62, (u, v) => .665 - .085 * v, (u, v) => (v < .14 ? VD : '#e6dfcd'), 10, 6, 1.165, B.hong); dai(.782, .762, VD, 1.15); [-1, 1].forEach((s) => manh((u, v) => s * (.26 + .16 * v) + (u - .5) * .09, (u, v) => .945 + .090 * v, VD, 3, 6, 1.07)); }
      if (k.tui) { [-1, 1].forEach((s) => g.hop(s * .052, .925, zT(.925) - .003, .048, .05, .008, B.nguc, tronMau(k.ao, '#000000', .16), [-.05])); g.ong([[.792, .112, .086, 0, .001], [.762, .114, .088, 0, .001]], 22, B.hong, '#2a211b', { min: 1 }); g.hop(0, .777, .089, .03, .026, .008, B.hong, '#b9a15c'); [-1, 1].forEach((s) => g.hop(s * .105, 1.012, -.004, .05, .010, .034, B.nguc, '#2b3a4c', [0, 0, -s * .35])); }
      [-1, 1].forEach((s) => giay(s, ['banhmi', 'laocong', 'cantin', 'ongba', 'phuhuynh'].includes(o.lon) ? 'dep' : nu ? 'theu' : 'den', { tpt: '#2c3a5c', chunhiem: '#e9e2d2', thuthu: '#6b4a34' }[o.lon]));
    } else if (A === 'dongphuc') { const mq = XANH; [-1, 1].forEach(chanDa); quanDui(mq, .40); thanAo('#f1f1ec', .655, { co: 1 }); [-1, 1].forEach((s) => ongTay(s, .845, '#f1f1ec')); coAo('#f4f4ef', 1); nep('#f7f7f3', 1.0, .67, .088); cuc(5, .98, .70, .0895, '#d8dbdc'); g.hop(.074, .915, zT(.915) - .012, .040, .05, .004, B.nguc, '#e3e5e4', [-.05, .3]); khan(); [-1, 1].forEach((s) => giay(s, 'the')); }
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
    else if (A === 'hoodie') { quanRong('#3f659c', '#8fb0d6'); thanAo('#98a3ac', .625, { no: 1.12 }); [-1, 1].forEach((s) => ongTay(s, .66, '#98a3ac', 1.16)); g.ong([[1.085, .062, .058, 0, -.030], [1.060, .078, .070, 0, -.030], [1.020, .080, .070, 0, -.028], [.985, .05, .035, 0, -.06]], 20, B.nguc, '#89949e', { dy: (a, v) => -.045 * em(.2, 1, Math.cos(a)) }); g.mat(10, 5, false, (u, v) => [(u - .5) * (.12 + .04 * v), .775 - .085 * v, zT(.775 - .085 * v) + .006 - .03 * (u - .5) ** 2 * 4], than, '#8b969f'); [-.018, .018].forEach((x) => g.ong([[1.01, .0028, .0028, x, zT(1.01) + .02], [.93, .0028, .0028, x, zT(.93) + .004]], 6, B.nguc, '#eceae4', { min: 2 })); [-1, 1].forEach((s) => giay(s, 'xd')); }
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
      theuTa(18, .10, .16, .92, (X, y, Z, W2, s, i) => hoaVai(X, y, Z, .0105, W2, i % 3 ? '#f2efe6' : '#e9a3b8', '#e0a33a', s)); /* hoa anh đào rải khắp tà */
      for (let i = 0; i < 6; i++) { const a = [-.95, .80, -.55, 2.4, 3.3, 4.0][i], y = [.94, .92, .86, .93, .87, .94][i], r = vo(y); g.cau(Math.sin(a) * r[0] * 1.03, y, Math.cos(a) * r[1] * 1.03 + r[2], .012, .012, .004, B.nguc, i % 2 ? '#f2efe6' : '#e9a3b8', 7); }
      dai(.812, .722, '#e0a33a', 1.27); dai(.774, .760, '#b8323a', 1.30); g.cau(0, .77, -vo(.77)[1] * 1.27 - .012, .050, .030, .022, B.hong, '#d0902c', 8); [-1, 1].forEach((s) => g.cau(s * .045, .77, -vo(.77)[1] * 1.27 - .010, .034, .028, .016, B.hong, '#e0a33a', 8));
      [-1, 1].forEach((s) => giay(s, 'dep')); }
    else if (A === 'giaolinh') { /* áo giao lĩnh cổ phong: vạt chéo, tay thụng, tà dài nhiều lớp, đai lưng, ngọc bội */ const NEN2 = nu ? '#f8e9ee' : '#e4edf5', M1 = nu ? '#d79ab0' : '#5f8fb8', M2 = nu ? '#a8647e' : '#33567e', VANG = '#d9b45a';
      quanDai(tronMau(M1, '#ffffff', .35), 1.02, .9); vay((u, v) => tronMau(M1, NEN2, .75 * (1 - em(.15, .95, v))), .115, .010, false, true); thanAo(NEN2, .72, { no: 1.0 }); ta((u, v) => (v > .965 ? VANG : v > .90 ? M1 : tronMau(NEN2, M1, .62 * em(.45, .92, v))), .15);
      theuTa(16, .15, .60, .87, (X, y, Z, W2, s) => { if (nu) hoaVai(X, y, Z, .0072, W2, '#fff6f4', VANG, s); else [-1, 0, 1].forEach((j) => laVai(X, y, Z, j * .62 + s * .5, .036, W2, M2, s)); }); /* thêu ở gấu tà: hoa mai (nữ), lá trúc (nam) */
      [-1, 1].forEach((s) => { ongTay(s, .845, NEN2, 1.1); g.ong([[.862, .0415, .0445, s * .140, -.005], [.80, .046, .052, s * .146, -.006], [.74, .055, .068, s * .149, -.010], [.69, .064, .086, s * .150, -.018], [.655, .069, .098, s * .150, -.024], [.650, .066, .094, s * .150, -.024], [.70, .046, .060, s * .150, -.012]], 22, tayW(s), (u, v, q2) => (q2[1] < .682 ? M1 : q2[1] < .690 ? VANG : NEN2), { min: 3, f: (a, v) => 1 + .05 * Math.sin(a * 3 + v * 5) * em(.2, .7, v) }); });
      giao(M1, .17); giao(tronMau(NEN2, '#ffffff', .6), .055); dai(.812, .722, M2, 1.27); dai(.776, .756, VANG, 1.30); g.mat(3, 12, false, (u, v) => [.030 + (u - .5) * .026 + .008 * Math.sin(v * 4), .750 - .36 * v, zT(.75) + .030 + .026 * v + .006 * Math.sin(v * 7)], (x, y) => { const h = .5 * em(.74, .40, y); return [[B.hong, 1 - h], [B.vay, h]]; }, (u, v) => (v > .94 ? VANG : M1));
      g.hinh(new T.TorusGeometry(.0125, .0045, 8, 18), S3.mt(-.052, .672, zT(.70) + .022), B.hong, '#9fd3b4'); g.hop(-.052, .706, zT(.70) + .021, .0035, .042, .003, B.hong, '#b8323a'); g.hop(-.052, .632, zT(.70) + .023, .009, .050, .005, B.hong, '#b8323a');
      [-1, 1].forEach((s) => giay(s, 'hai', nu ? '#c98aa0' : M2)); }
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
    else if (A === 'congnghe') { /* đồ phố công nghệ (28/12/2026, theo mẫu người dùng gửi, áo dài kín cho học sinh): áo thun xanh đen, áo hộp có vạch xanh sáng, quần jean ống rộng vẩy sơn, đai và dây xích */ const N1 = '#1c2442', N2 = '#121830', XS = '#35d6f0', XI = '#c6ced8';
      quanRong((s) => (u, v, q2) => { const y = q2[1]; return tronMau('#3a5f98', '#7fa3cf', .55 * Math.exp(-(((u - (s > 0 ? .06 : .94)) / .09) ** 2)) * em(.70, .3, y) + .08 * Math.sin(u * 40 + v * 30)); }, '#8fb0d6', ['#34568c', '#27426e']);
      const son = (s, a0, y0, r, h) => g.mat(20, 2, true, (u, v) => { const t = u * Math.PI * 2, k2 = r * v * (1 + .42 * Math.sin(t * 5 + h) + .22 * Math.sin(t * 9 + h * 2)), a = a0 + Math.cos(t) * k2 / .078, y = y0 + Math.sin(t) * k2, R1 = .0715 + .010 * em(.34, .10, y); return [s * (.068 + .003 * em(.34, .1, y)) + Math.sin(a) * R1 * 1.045, y, .003 + Math.cos(a) * R1 * 1.17]; }, chanW(s), '#2fb8f0', { lat: true });
      [[1, .25, .205, .034, 1], [1, .75, .165, .024, 3], [1, -.35, .160, .020, 2], [-1, -.20, .190, .036, 4], [-1, .45, .155, .022, 5], [-1, -.85, .225, .020, 1], [1, .55, .500, .017, 6], [1, .15, .475, .010, 2], [-1, -.40, .420, .012, 3]].forEach((x) => son(...x));
      thanAo(N1, .640, { no: 1.07 }); [-1, 1].forEach((s) => { ongTay(s, .845, N1); vongTay(s, .845, XS, 1.12); vongTay(s, .655, N2, .92); g.hop(s * .184, .672, .004, .008, .022, .026, s > 0 ? B.khuyuT : B.khuyuP, XS); });
      const V2 = (u, v) => { const x = Math.abs(u - .5) * 2, k2 = .34 + .30 * em(.35, .55, v); return Math.abs(x - k2) < .05 && v > .22 && v < .86 ? XS : Math.abs(v - .86) < .035 && x < .66 ? XS : v > .94 || x > .93 ? N2 : v < .10 && x < .5 ? N2 : N1; };
      manh((u) => (u - .5) * 2.9, (u, v) => 1.000 - .230 * v, V2, 44, 34, 1.085); manh((u) => Math.PI + (u - .5) * 2.9, (u, v) => 1.000 - .230 * v, (u, v) => { const x = Math.abs(u - .5), r = Math.hypot((x - .22) * 1.5, v - .34); return x < .035 && Math.sin(v * 48) > -.3 ? XS : Math.abs(r - .13) < .03 || r < .045 ? XS : Math.abs(x - .30) < .02 && v > .55 && v < .85 ? XS : v > .94 ? N2 : N1; }, 44, 34, 1.085);
      [-1, 1].forEach((s) => { g.mat(4, 14, false, (u, v) => { const a = v * Math.PI; return [s * .066 + (u - .5) * .034, .985 + Math.sin(a) * .052, -.004 + Math.cos(a) * .074]; }, B.nguc, N2, { lat: s < 0 }); g.hop(s * .066, .962, zT(.962) + .012, .030, .018, .010, B.nguc, XI); g.hop(s * .050, .762, zT(.762) + .012, .026, .020, .010, B.nguc, N2); });
      dai(.715, .640, '#161a28', 1.05); g.hop(0, .698, zT(.698) + .012, .034, .026, .008, B.hong, XI); g.ong([[1.082, .044, .044, 0, -.008], [1.060, .046, .046, 0, -.008]], 18, than, N2, { min: 1 }); g.hop(0, 1.071, .040, .012, .012, .006, B.nguc, XS);
      for (let i = 0; i < 13; i++) { const t = i / 12; g.cau(-.045 - .062 * t, .688 - .115 * Math.sin(t * Math.PI) , zT(.70) + .018 - .050 * t * t, .0062, .0072, .0050, B.hong, i % 2 ? XI : '#98a3b0', 6); }
      [-1, 1].forEach((s) => giay(s, 'cn')); }
    else if (A === 'truot') { /* đồ trượt ván: áo thun rộng ngoài áo sọc dài tay, quần túi hộp */ const CAM = '#ff7a45', KEM = '#f4efe2', NG = '#1f8f86';
      quanRong('#cdb78c', '#e5d6b4', ['#bfa777', '#a98f60']); [-1, 1].forEach((s) => { ongTay(s, .662, (u, v) => (Math.sin(v * 62) > .1 ? NG : KEM), 1.02); }); thanAo(CAM, .610, { no: 1.14 }); dai(.872, .838, KEM, 1.045); dai(.838, .806, NG, 1.045); [-1, 1].forEach((s) => g.ong([[.990, .034, .040, s * .102, -.005], [.955, .044, .049, s * .122, -.005], [.90, .048, .052, s * .134, -.005], [.835, .051, .055, s * .143, -.004], [.840, .036, .040, s * .143, -.004]], 20, tayW(s), CAM));
      g.ong([[1.066, .046, .045, 0, -.009], [1.044, .056, .053, 0, -.008]], 20, than, KEM, { min: 1 }); sao(0, .935, zT(.935) + .006, .024, KEM); [-1, 1].forEach((s) => giay(s, 'van')); }
    else if (A === 'khoac') { /* áo khoác bóng chày: thân đỏ mận, tay kem, bo chun sọc, chữ H trước ngực */ const MA = '#a3303f', KEM = '#f2ead8', NV = '#27355c', BO = (u, v, q2) => (Math.abs((q2[1] * 90) % 1 - .5) < .22 ? KEM : NV);
      quanRong('#3c5c92', '#8fb0d6'); thanAo(MA, .650, { no: 1.10 }); [-1, 1].forEach((s) => { ongTay(s, .665, KEM, 1.20); g.ong([[.700, .0345, .0370, s * .149, .0035], [.662, .0325, .0350, s * .149, .0038]], 18, tayW(s), BO, { min: 5 }); });
      { const h = aoDs[aoDs.length - 1]; g.ong([[.697, h[1] * 1.085, h[2] * 1.085, 0, h[4]], [.640, h[1] * 1.05, h[2] * 1.05, 0, h[4]]], 34, than, BO, { min: 6 }); } g.ong([[1.078, .050, .049, 0, -.008], [1.040, .064, .060, 0, -.007]], 22, than, BO, { min: 5 }); manh((u, v) => (u - .5) * (.42 - .30 * v), (u, v) => 1.034 - .10 * v, KEM, 5, 5, 1.03);
      nep(KEM, .935, .70, 0, .008); cuc(4, .915, .74, 0, KEM); [[-.016, 0, .009, .052], [.016, 0, .009, .052], [0, 0, .030, .010]].forEach(([x, y, w2, h2]) => g.hop(.058 + x, .915 + y, zT(.915) - .004 - x * .35, w2, h2, .008, B.nguc, '#f2c84b', [0, .32])); [-1, 1].forEach((s) => giay(s, 'do')); }
    else if (A === 'thamhiem') { /* đồ thám hiểm: áo xanh ngọc, áo ghi-lê túi hộp, khăn cam, ủng da */ const GL = '#b99a5b', G2 = '#9c7f45', NG = '#2b8a82';
      quanRong('#56663f', '#74865a', ['#495735', '#3b472a']); thanAo(NG, .660); [-1, 1].forEach((s) => ongTay(s, .845, NG)); manh((u, v) => .24 + .06 * v + u * (Math.PI * 2 - .48 - .12 * v), (u, v) => .990 - .345 * v, (u, v) => (v > .93 || u < .03 || u > .97 ? G2 : GL), 44, 14, 1.095);
      [-1, 1].forEach((s) => { g.hop(s * .060, .925, zT(.925) + .006, .046, .044, .014, B.nguc, G2, [-.05, s * .3]); g.hop(s * .060, .945, zT(.945) + .010, .050, .014, .014, B.nguc, GL, [-.05, s * .3]); g.hop(s * .064, .775, zT(.775) + .004, .054, .058, .018, B.nguc, G2, [0, s * .3]); g.hop(s * .064, .800, zT(.80) + .008, .058, .016, .018, B.nguc, GL, [0, s * .3]); });
      g.ong([[1.070, .056, .053, 0, -.008], [1.050, .074, .070, 0, -.005], [1.022, .072, .070, 0, -.004]], 24, B.nguc, '#ff7a45', { min: 2, dy: (a, v) => -.030 * v * Math.pow(Math.max(0, Math.cos(a)), 1.4) }); dai(.704, .672, '#5b3b28', 1.10); g.hop(0, .688, zT(.684) + .016, .032, .026, .008, B.hong, '#e2b84c'); [-1, 1].forEach((s) => giay(s, 'bot')); }
    else { const do1 = A === 'aodaido', m = do1 ? '#b92a22' : '#f0efe9'; thanAo(m, .72, { no: .95 }); ta(m, .16); [-1, 1].forEach((s) => ongTay(s, .655, m, .9)); quanDai(do1 ? '#eadfc8' : '#f3f2ec', 1.08, .88); g.ong([[1.084, .041, .041, 0, -.008], [1.04, .048, .048, 0, -.008]], 18, than, m, { min: 1 }); theuTa(do1 ? 20 : 14, .16, do1 ? .10 : .52, .92, (X, y, Z, W2, s, i) => { if (do1) hoaVai(X, y, Z, .0088, W2, '#e9bf4a', '#fff0b8', s); else { hoaVai(X, y, Z, .0085, W2, '#eeb4c4', '#e0b95a', s); if (i % 2) laVai(X, y - .006, Z, .7 * s, .028, W2, '#86b39a', s); } }); /* áo dài: Tết thêu mai vàng, trắng thêu sen hồng */
      if (do1) { g.ong([[1.112, .066, .070, 0, 0], [1.10, .066, .070, 0, 0]], 4, B.dau, da, { min: 1 }); } [-1, 1].forEach((s) => giay(s, 'theu', do1 ? '#b92a22' : '#e9e2d2')); }

    // ── Tóc (s3-dau.js) ──
    const M = DY, rad = Math.PI / 180, dk = L.dau;
    const treo = S3.Dau.toc(g, L, { B, G, mau: toc, lon, hat: o.hat, non: ['luoi', 'tai', 'non', 'bh', 'ketbv', 'len', 'lencn', 'noel', 'phuthuy'].includes(dk) });

    // ── Kính, đồ đội đầu ──
    if (L.mat !== 'khong') { g.loai = 3; /* chất 3: gọng kính */ const GX = .0345, GR = .0235, GY = M + (lon ? -.006 : -.0170); const tim = L.mat === 'tim', m = L.mat === 'ram' ? '#15110f' : tim ? '#c8325c' : '#2b2a2e', TIM = tim ? (() => { const h = new T.Shape(); h.moveTo(0, -.024); h.bezierCurveTo(-.034, -.002, -.024, .026, 0, .011); h.bezierCurveTo(.024, .026, .034, -.002, 0, -.024); return h; })() : null; [-1, 1].forEach((s) => { if (tim) g.hinh(new T.ShapeGeometry(TIM, 10), S3.mt(s * GX, GY + .002, .1022, 0, s * .20), B.dau, '#e0577a'); else g.hinh(new T.TorusGeometry(GR, .0019, 8, 30), S3.mt(s * GX, GY, .1015, 0, s * .20), B.dau, m); if (L.mat === 'ram') g.hinh(new T.CircleGeometry(GR - .0005, 22), S3.mt(s * GX, GY, .1012, 0, s * .20), B.dau, '#17191d'); const a = new T.Vector3(s * (GX + GR - .0005 + (lon ? 0 : .003)), GY + .005, lon ? .0965 : .0935), b = new T.Vector3(s * (lon ? .086 : ['bob', 'dai', 'kim', 'tien'].includes(L.toc) ? .083 : .094), GY + .004, .002), d = b.clone().sub(a), h = d.length(); g.hinh(new T.CylinderGeometry(.0014, .0014, h, 5), new T.Matrix4().compose(a.add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)), B.dau, m); }); g.hinh(new T.CylinderGeometry(.0016, .0016, (GX - GR) * 2 + .002, 6), S3.mt(0, GY + .004, .1055, 0, 0, Math.PI / 2), B.dau, m); g.loai = 0; }
    const vanh = (ds, m, w) => g.ong(ds, 30, B.dau, m, w);
    if (dk === 'non') { // nón lá: chóp lá cọ, vành tre, quai lụa
      g.mat(48, 12, true, (u, v) => { const a = u * Math.PI * 2, r = .004 + .205 * v; return [Math.sin(a) * r, M + .186 - .140 * v + .0012 * Math.sin(a * 40), .002 + Math.cos(a) * r]; }, B.dau, (u, v) => tronMau('#e6d8b4', '#b99f6c', (Math.abs((v * 12) % 1 - .5) < .14 ? .55 : .08) + (Math.sin(u * 250) > .5 ? .12 : 0)));
      g.mat(48, 4, true, (u, v) => { const a = u * Math.PI * 2, r = .208 - .120 * v; return [Math.sin(a) * r, M + .046 + .050 * v, .002 + Math.cos(a) * r]; }, B.dau, '#a08a5e');
      [-1, 1].forEach((s) => g.ong([[M + .055, .004, .009, s * .088, .012], [M - .05, .003, .008, s * .074, .020], [M - .118, .003, .007, s * .020, .030]], 6, B.dau, '#b86a78'));
    } else if (dk === 'luoi' || dk === 'ketbv') { const m = dk === 'luoi' ? '#2f5f96' : '#33465c'; g.mat(34, 10, true, (u, v) => { const a = u * Math.PI * 2, pol = v * 78 * rad, d = huong(a, pol), p = matDau(d[0], d[1], d[2], false); return [p[0] * 1.12 + d[0] * .006, p[1] + M + .012 + d[1] * .012, p[2] * 1.10 + .006]; }, B.dau, (u, v) => (dk === 'ketbv' && v > .82 ? '#1f2a37' : m)); g.mat(16, 4, false, (u, v) => { const a = (u - .5) * 2.0, r = .098 + .084 * v * Math.cos(a * .72); return [Math.sin(a) * r * .92, M + .046 - .026 * v * Math.cos(a), .006 + Math.cos(a) * r]; }, B.dau, dk === 'luoi' ? '#264f7e' : '#181d24', { lat: true }); if (dk === 'ketbv') g.cau(0, M + .062, .103, .012, .014, .005, B.dau, '#d3b04a', 8); }
    else if (dk === 'tai') vanh([[M + .138, .004, .004, 0, 0], [M + .134, .060, .066, 0, 0], [M + .108, .090, .100, 0, .002], [M + .052, .097, .110, 0, .004], [M + .046, .100, .112, 0, .004], [M + .020, .150, .160, 0, .006], [M + .016, .150, .160, 0, .006], [M + .042, .098, .108, 0, .004]], '#77804f', { f: (a, v) => 1 + .014 * Math.sin(a * 5) * v });
    else if (dk === 'bh') { vanh([[M + .146, .004, .004, 0, -.004], [M + .140, .052, .058, 0, -.004], [M + .105, .098, .112, 0, -.004], [M + .040, .113, .128, 0, -.002], [M + .000, .110, .124, 0, -.004], [M + .004, .096, .106, 0, -.004]], '#b23a2e', { dy: (a, v) => (Math.cos(a) > .2 ? .030 * Math.cos(a) * v : 0) }); g.mat(12, 3, false, (u, v) => { const a = (u - .5) * 1.8, r = .120 + .040 * v; return [Math.sin(a) * r, M + .048 - .010 * v, Math.cos(a) * r]; }, B.dau, '#1c1b1d', { lat: true }); }
    else if (dk === 'bang') vanh([[M + .060, .0920, .1100, 0, .004], [M + .056, .0970, .1150, 0, .004], [M + .036, .0990, .1165, 0, .005], [M + .032, .0930, .1110, 0, .005]], '#b92a22', { min: 2 });
    else if (dk === 'hoa') [[.074, .052, .050, '#f1efe6'], [.084, .034, .036, '#e7c0c8'], [.064, .070, .058, '#f1efe6']].forEach(([x, y, z, m]) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.cau(x + .004, M + y + Math.sin(a) * .0085, z + Math.cos(a) * .0085, .0035, .0075, .0075, B.dau, m, 7); } g.cau(x + .008, M + y, z, .004, .0045, .0045, B.dau, '#e0b23a', 6); });
    else if (dk === 'len') { /* mũ len đỏ, gấu lật màu kem, quả bông trên chóp */ g.mat(34, 10, true, (u, v) => { const a = u * Math.PI * 2, pol = v * 84 * rad, d = huong(a, pol), p = matDau(d[0], d[1], d[2], false); return [p[0] * 1.10 + d[0] * .008, p[1] + M + .010 + d[1] * .016, p[2] * 1.09 + .004]; }, B.dau, (u, v) => (v > .80 ? '#e6dccb' : Math.sin(u * 72) > .4 ? '#b8402f' : '#c94a3a')); const t = matDau(0, 1, 0, false); g.cau(0, t[1] + M + .038, .004, .030, .028, .030, B.dau, '#f4efe4', 10); }
    else if (dk === 'lencn') { /* mũ len gân to, gấu lật, ba miếng vá xanh sáng */ const N1 = '#24305c', XS = '#35d6f0'; g.mat(80, 16, true, (u, v) => { const a = u * Math.PI * 2, pol = v * 82 * rad, d = huong(a, pol), p = matDau(d[0], d[1], d[2], false), r = 1.13 + .012 * Math.cos(a * 26); return [p[0] * r + d[0] * .006, p[1] * 1.16 + M + .016 + d[1] * .014, p[2] * (r - .02) + .002 - .012 * (1 - v)]; }, B.dau, (u) => (Math.cos(u * Math.PI * 52) > -.1 ? N1 : '#1b2447'));
      g.ong([[M + .076, .1010, .1090, 0, .002], [M + .070, .1090, .1170, 0, .003], [M + .030, .1110, .1200, 0, .004], [M + .022, .1030, .1120, 0, .004]], 80, B.dau, (u) => (Math.cos(u * Math.PI * 52) > -.1 ? '#2b3a6e' : '#1f2a52'), { min: 2, f: (a) => 1 + .012 * Math.cos(a * 26) });
      [[0, .056, .016], [.95, .036, .034], [-.95, .036, .034]].forEach(([a, w2, h2], i) => { const x = Math.sin(a) * .1125, z = .004 + Math.cos(a) * .1215; g.hop(x, M + .049, z, w2 + .010, h2 + .008, .006, B.dau, '#161d3a', [0, a]); g.hop(x + Math.sin(a) * .003, M + .049, z + Math.cos(a) * .003, w2, h2, .006, B.dau, XS, [0, a]); if (i) g.hop(x + Math.sin(a) * .006, M + .049, z + Math.cos(a) * .006, w2 * .55, h2 * .55, .006, B.dau, '#161d3a', [0, a]); }); }
    else if (dk === 'no') { const x = .074, y = M + .066, z = .042; [-1, 1].forEach((k) => g.cau(x + .004, y + .004, z + k * .032, .013, .026, .032, B.dau, '#e9799c', 8)); g.cau(x + .010, y + .004, z, .013, .015, .015, B.dau, '#d0507a', 7); }
    else if (dk === 'noel') { /* mũ Noel: chóp đỏ gập xuống, viền lông trắng, quả bông */ const t = (v) => [.060 * v * v, -.050 * v * v * v, -.030 * v * v]; g.mat(24, 10, true, (u, v) => { const a = u * Math.PI * 2, r = .092 * (1 - v) + .006, o2 = t(v); return [Math.sin(a) * r + o2[0], M + .066 + .19 * v + o2[1], Math.cos(a) * r * 1.08 + o2[2]]; }, B.dau, '#c8281e'); g.hinh(new T.TorusGeometry(.090, .018, 8, 28), S3.mt(0, M + .064, .002, Math.PI / 2, 0, 0).multiply(new T.Matrix4().makeScale(1, 1.08, 1)), B.dau, '#f4f1ea'); const e2 = t(1); g.cau(e2[0], M + .256 + e2[1], e2[2], .024, .024, .024, B.dau, '#f4f1ea', 9); }
    else if (dk === 'meo') { /* băng đô tai mèo */ g.hinh(new T.TorusGeometry(.103, .0055, 6, 26, Math.PI), S3.mt(0, M + .016, -.004), B.dau, '#2b2320'); [-1, 1].forEach((s) => { g.hinh(new T.CylinderGeometry(0, .034, .060, 4), S3.mt(s * .066, M + .118, -.006, 0, Math.PI / 4, -s * .42), B.dau, '#2b2320'); g.hinh(new T.CylinderGeometry(0, .020, .040, 4), S3.mt(s * .068, M + .114, .010, 0, Math.PI / 4, -s * .42), B.dau, '#e9a3b8'); }); }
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
    const ti = lon ? (nu ? 1.205 : 1.275) : (o.cao || 1), dauNho = lon ? 1.13 : 1.38, CH = lon ? 1 : .96, HH = .66; /* người lớn cao chừng bảy đầu; học sinh dáng thiếu niên anime (26/12/2026, theo video mẫu): đầu 1.17 (trước 1.42 chibi), chân dài 96%: cao gần như cũ nên nhãn tên, cửa, ghế không phải dời */
    const SX = lon ? 1 : .86, NK = lon ? .014 : .010; /* học sinh: thân, tay chân thon 90%, cổ dài thêm như nhân vật anime */
    const TH = lon ? 1 : .86, ha = (y) => (y < HH ? y * CH : HH * CH + (Math.min(y, 1.055) - HH) * TH + Math.max(0, y - 1.055)); /* học sinh: thân ngắn lại 86%, chân trông dài ra */ /* nén phần dưới hông, phần trên hạ xuống theo: liền mạch ở hông, bàn chân vẫn chạm đất */
    const treoDau = treo.cha === 'dau';
    const fix = (L2) => { for (let i = 0; i < L2.p.length / 3; i++) { let w = 0; for (let j = 0; j < 4; j++) if (L2.si[i * 4 + j] === B.dau || (treoDau && L2.si[i * 4 + j] >= B.tocT1 && L2.si[i * 4 + j] <= B.tocS2)) w += L2.sw[i * 4 + j]; if (w > 0) { const s = 1 + (dauNho - 1) * w; L2.p[i * 3] *= s; L2.p[i * 3 + 1] = 1.055 + (L2.p[i * 3 + 1] - 1.055) * s + NK * w; L2.p[i * 3 + 2] *= s; } if (w < 1 && SX !== 1) { const s = 1 + (SX - 1) * (1 - w); L2.p[i * 3] *= s; L2.p[i * 3 + 2] *= s; } } };
    fix(g); fix(mat);
    if (CH !== 1) [g, mat].forEach((L2) => { for (let i = 1; i < L2.p.length; i += 3) L2.p[i] = ha(L2.p[i]); });
    const YX = XUONG.map((x, i) => ha(x[3]) + (i === B.dau ? NK : 0)), XX = XUONG.map((x) => x[2] * SX), ZX = XUONG.map((x) => x[4] * SX); /* xương nén cùng lưới; mắt gắn theo xương đầu nên không phải dời */
    const goc = new T.Group(), xs = XUONG.map(() => new T.Bone());
    XUONG.forEach((x, i) => { const c = x[1]; if (c < 0) { xs[i].position.set(XX[i], YX[i], ZX[i]); goc.add(xs[i]); } else { xs[i].position.set(XX[i] - XX[c], YX[i] - YX[c], ZX[i] - ZX[c]); xs[c].add(xs[i]); } });
    { /* xương phụ: chỗ treo biến đổi y như lưới (phóng đầu, thon thân, nén chân) */
      const dat = (ten, cha, p) => { const w = cha === 'dau' ? 1 : 0, k1 = w ? dauNho : SX, c = B[cha], q3 = [p[0] * k1, ha(w ? 1.055 + (p[1] - 1.055) * dauNho + NK : p[1]), p[2] * k1], b = new T.Bone(); b.userData.p = q3; const e = xs[c].userData.p || [XX[c], YX[c], ZX[c]]; b.position.set(q3[0] - e[0], q3[1] - e[1], q3[2] - e[2]); xs[B[ten]] = b; xs[c].add(b); };
      ['T', 'P', 'S'].forEach((n) => { const d = treo.diem[n] || [0, 1.06, 0, .95]; dat('toc' + n + '1', treo.cha, d); const c = B['toc' + n + '1'], p = xs[c].userData.p, b = new T.Bone(), y2 = ha(treoDau ? 1.055 + (d[3] - 1.055) * dauNho + NK : d[3]); b.position.set(0, y2 - p[1], 0); xs[c + 1] = b; xs[c].add(b); });
      dat('khan', 'nguc', [0, 1.004, .07]); dat('vay', 'hong', [0, .74, 0]); }
    goc.updateMatrixWorld(true);
    const rieng0 = lon ? G.net || { may: 1, mieng: 1.08 } : (global.EduArenaBanCore && global.EduArenaBanCore.NET[G.goc || L.toc]) || {}, xe = G.xe || 0, rieng = lon ? rieng0 : Object.assign({}, rieng0, { mo: (1 + ((rieng0.mo || 1) - 1) * 1.8) * (1 - .05 * Math.abs(xe)), xech: (rieng0.xech || 0) * 1.5 + .4 * xe, may: (rieng0.may || 1) * (1 + .12 * xe) }), khung = new T.Skeleton(xs), tx2 = veMat(da, { lon, nu, G, net: lon ? null : rieng, mai: lon ? 0 : ['luoi', 'tai', 'non', 'bh', 'ketbv', 'len', 'lencn', 'noel', 'phuthuy'].includes(dk) ? .016 : S3.Dau.MAI[L.toc] || .02, hat: (o.hat || 1) + 11, bac: k && k.bac, gia: k && k.bac }), mat2 = S3.Dau.doiMat(da, { lon, nu, G, net: rieng, mauToc: toc, bac: k && k.bac, hat: o.hat || 1, trong: TOC_MAU[L.toc] || (A === 'congnghe' ? 4 : 0), sup: lon ? 0 : A === 'congnghe' || dk === 'lencn' ? .07 : 0 }); toiGoc(g);
    { const e = new T.Group(); e.position.z = .004; e.scale.setScalar(dauNho); mat2.goc.position.y -= XUONG[B.dau][3]; e.add(mat2.goc); xs[B.dau].add(e); }
    const than3 = new T.SkinnedMesh(g.geo(), S3.Dau.vlNguoi()), mat3 = new T.SkinnedMesh(mat.geo(), S3.Dau.vlMat(tx2));
    [than3, mat3].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; goc.add(m); m.bind(khung, new T.Matrix4()); });
    mat3.castShadow = !lon;
    const luoi = goc.children.filter((m) => m.isSkinnedMesh).map((m) => ({ m, gan: m.geometry, xa: m.geometry.userData.xa }));
    goc.scale.setScalar(ti); goc.rotation.order = 'YXZ';
    return new Nguoi(goc, xs, tx2, { ti, tl: xs[0].position.y / XUONG[0][3], /* chân dài bằng mấy phần cỡ chuẩn (học sinh .96) */ luoi, chopMi: mat2.chop, nm: mat2, treo: Object.keys(treo.diem), treoDau, rieng, hat: o.hat || 1, cam, lon, cao: 1.34 * ti * (lon ? 1.03 : 1.06), bu: HH * (CH - .84), nu, dai: lon ? k.duoi === 'aodai' : /^aodai/.test(L.ao) });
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
  /* ── Dáng đi (01/2027) ── Chu kỳ bước của người thật: gót chạm trước, cả bàn chân đứng yên trên sàn, nhấc gót, đẩy mũi, đưa chân qua sát đất.
     Vẽ đường đi của mắt cá trước rồi mới tính ngược góc háng và gối, nên bàn chân đang chống không trượt trên mặt sân. */
  const DUI = .29, CANG = .293, HANG = .645, CO_CHAN = .062, GOT = .048, UC = .080;
  /** Mắt cá khi bàn chân nghiêng góc g quanh gót (g < 0) hoặc quanh ức bàn chân (g > 0); n: chỗ mắt cá nếu đặt phẳng. → ghi vào o: [trước sau, cao, góc bàn chân] */
  function datChan(o, n, g) { const s = Math.sin(g), k = Math.cos(g), d = g > 0 ? UC : -GOT; o[0] = n + d - d * k + CO_CHAN * s; o[1] = CO_CHAN * k + d * s; o[2] = g; }
  const _m0 = [0, 0, 0], _m1 = [0, 0, 0];
  /** u: 0..1 tính từ lúc gót chạm đất, L: một chu kỳ đi được bao xa, c: 0 đi, 1 chạy. */
  function quyDao(o, u, L, c) {
    const D = .62 - .26 * c, s0 = D * (.40 - .05 * c), gm = -.34 * (1 - .85 * c), gd = 1.02;
    if (u < D) { const w = u / D, a = Math.max(0, 1 - w / .17), b = Math.max(0, (w - .54) / .46); datChan(o, L * (s0 - u), a > 0 ? gm * a * a : gd * Math.pow(b, 1.9)); return; }
    datChan(_m0, L * (s0 - D), gd); datChan(_m1, L * s0, gm);
    const w = (u - D) / (1 - D), w2 = w * w, w3 = w2 * w, v1 = -L * (1 - D), v0 = v1 * .15;
    o[0] = _m0[0] * (2 * w3 - 3 * w2 + 1) + v0 * (w3 - 2 * w2 + w) + _m1[0] * (3 * w2 - 2 * w3) + v1 * (w3 - w2);
    const e = w2 * (3 - 2 * w); o[1] = _m0[1] * (1 - e) + _m1[1] * e + (.010 + .19 * c) * Math.sin(Math.PI * Math.pow(w, .72)) + .034 * Math.pow(Math.sin(Math.PI * Math.min(1, w * 1.08)), 1.3); /* mũi giày qua sát đất mà không quẹt */
    const h = em(0, .66, w); o[2] = gd * (1 - h) + gm * em(.45, .96, w) + .22 * Math.sin(Math.PI * Math.min(1, w * 2.4)) * (1 - w);
  }
  const _q = [0, 0, 0];
  /** Hông phải hạ bao nhiêu để hai chân vừa tới đất. */
  const haHong = (L, c) => { let m = 0; const T2 = (DUI + CANG) * .994, D = .62 - .26 * c; for (const u of [0, .03, D * .9, D - .02]) { quyDao(_q, u, L, c); const z = Math.min(Math.abs(_q[0]), T2 * .9); m = Math.max(m, HANG - _q[1] - Math.sqrt(T2 * T2 - z * z)); } return m; };
  function Nguoi(goc, xs, tex, o) { Object.assign(this, o); this.goc = goc; this.xs = xs; this.tex = tex; this.tu = 'dung'; this.ph = 0; this.v = 0; this.t = o.hat * 1.7; this.gocQuay = 0; this.muon = 0; this.r = new Float32Array(N * 3); this.vr = new Float32Array(N * 3); this.y = 0; this.xx = 0; this.lan = 0; this.liec = .4 + (o.hat % 5) * .5; this.nd = [.02, 0]; this.buocX = 0; this.chop = 1 + o.hat % 4; this.lam = null; this.doc = false; this.lx = new Float32Array(32); this.net2 = [0, .3, 0, 0, 0, 0]; this.toi = [0, 0, 0]; }
  Nguoi.prototype = {
    /** Một động tác ngắn chồng lên dáng đang có: 'vay' (vẫy tay), 'da' (đá cầu), 'noi' (nói chuyện), 'quet'. */
    dien(kieu, ms) { this.lam = { kieu, t: 0, dai: DB[kieu] ? (DB[kieu].khung - 1) / FPSB : (ms || 1400) / 1000 }; },
    khung(dt) {
      this.t += dt; const t = this.t, a = A; A.fill(0);
      let y = 0, x = 0; const tho = Math.sin(t * 1.5), nd = this.liecMat(dt);
      let lech = this.muon - this.gocQuay; lech = Math.atan2(Math.sin(lech), Math.cos(lech));
      if (this.tu === 'dung') {
        // đứng thật: dồn trọng tâm sang một chân, vai và hông lệch nhau, thở, thỉnh thoảng nhìn quanh
        const s = Math.sin(t * .34 + this.hat), l = s > 0 ? 1 : -1, m = em(.05, .5, Math.abs(s)) * (this.dai ? .22 : 1); // mặc áo dài đứng khép chân, đầu gối không đẩy vạt áo
        R('hong', 0, l * .07 * m, l * .070 * m); R('nguc', .015 + tho * .016, -l * .08 * m, -l * .095 * m); x = l * .020 * m; y = -.005 * m + tho * .0012;
        R(l > 0 ? 'dui2' : 'dui1', -.16 * m, 0, l * -.04 * m); R(l > 0 ? 'goi2' : 'goi1', .26 * m); R(l > 0 ? 'ban2' : 'ban1', -.10 * m);
        R(l > 0 ? 'dui1' : 'dui2', .01, 0, -l * .075 * m); { const g = this.lon ? .02 : this.dai ? .01 : .065; R('dui1', 0, 0, g); R('dui2', 0, 0, -g); R('ban1', 0, 0, -g); R('ban2', 0, 0, g); } /* chân mở như nhân vật game, bàn chân vẫn phẳng */
        R('dau', nd[0], nd[1] * .78, l * .03 * m); R('nguc', 0, nd[1] * .22, 0); // liếc: đầu đi phần lớn, ngực theo một chút
        { const sg = t * .52 + this.hat; R('hong', 0, Math.sin(sg * .7) * .020, Math.sin(sg) * .018); R('nguc', 0, 0, -Math.sin(sg - .7) * .026); R('dau', Math.sin(sg * 1.3) * .012, 0, Math.sin(sg - 1.4) * .034); if (!this.lon) { R('nguc', -.022); R('dau', -.012); } } /* đung đưa chữ S: hông, ngực, đầu lệch pha nhau */
        { const c = (t * .085 + this.hat * .37) % 1, ng = em(.0, .05, c) * em(.20, .14, c), ch = this.nu && !this.cam && !this.lon ? em(.50, .56, c) * em(.74, .68, c) : 0, s2 = this.hat % 2 ? 1 : -1; /* lúc dễ thương: nghiêng đầu; bạn nữ chắp tay */
          /* giữa hai lúc đó, mỗi bạn tự làm một việc nhỏ (nhún chân, siết tay cổ vũ, kiễng gót nhìn, gật gù): lượt sau khác lượt trước nên không lặp như máy */
          this.hung = 0; if (!this.lon && !this.lam && !this.tinh) { const lg = Math.floor(t * .085 + this.hat * .37), viec = Math.floor(bam(lg * 5.3 + this.hat * 11) * 4), e = em(.24, .27, c) * em(.44, .40, c), e2 = em(.78, .81, c) * em(.97, .93, c), v2 = (viec + 1 + Math.floor(bam(lg + this.hat * 3) * 3)) % 4;
            [[viec, e], [v2, e2]].forEach(([vc, k]) => { if (k <= 0) return; this.hung = Math.max(this.hung, k);
              if (vc === 0) { const nh = Math.abs(Math.sin(t * 6.2)); y += (.026 * nh - .012) * k; R('dui1', -.16 * (1 - nh) * k); R('dui2', -.16 * (1 - nh) * k); R('goi1', .30 * (1 - nh) * k); R('goi2', .30 * (1 - nh) * k); R('ban1', (-.14 * (1 - nh) + .16 * nh) * k); R('ban2', (-.14 * (1 - nh) + .16 * nh) * k); R('vaiT', 0, 0, .14 * nh * k); R('vaiP', 0, 0, -.14 * nh * k); R('dau', 0, 0, Math.sin(t * 3.1) * .09 * k); }
              else if (vc === 1 && !this.cam) { const g3 = Math.sin(t * 9) * .10; R('vaiP', -.62 * k, 0, .06 * k); R('khuyuP', (-1.62 + g3) * k); R('vaiT', -.18 * k, 0, .05 * k); R('khuyuT', -.55 * k); R('nguc', -.03 * k, .06 * k, 0); R('dau', (-.04 + g3 * .25) * k, 0, -.05 * k); y += .004 * Math.sin(t * 9) * k; }
              else if (vc === 2) { const g3 = em(-.4, .6, Math.sin(t * 1.9)); y += .020 * g3 * k; R('ban1', .30 * g3 * k); R('ban2', .30 * g3 * k); R('hong', .02 * g3 * k); R('dau', -.09 * g3 * k, .10 * Math.sin(t * .9) * k, 0); R('vaiT', .16 * g3 * k); R('vaiP', .16 * g3 * k); }
              else { const g3 = Math.sin(t * 4.6); R('dau', (.05 + .06 * g3) * k, 0, .05 * Math.sin(t * 2.3) * k); R('nguc', 0, 0, .03 * Math.sin(t * 2.3) * k); R('hong', 0, 0, -.025 * Math.sin(t * 2.3) * k); y -= .005 * Math.max(0, g3) * k; } }); }
          const gy = !this.nu && !this.cam && !this.lon && !this.lam && !this.tinh ? em(.52, .57, c) * em(.72, .67, c) : 0; if (gy) { const i = B.vaiP * 3, j = B.khuyuP * 3; a[i] += .18 * gy; a[i + 2] -= .62 * gy; a[j] += .10 * gy; a[j + 2] += 1.45 * gy; R('dau', -.05 * gy, .06 * gy, -.06 * gy); R('nguc', 0, 0, .05 * gy); this.nguong = gy; } else this.nguong = 0; /* bạn nam: thỉnh thoảng chống tay lên hông */
          if (ng) { R('dau', -.04 * ng, 0, s2 * .17 * ng); R('nguc', 0, 0, -s2 * .035 * ng); }
          if (ch) { R('vaiT', -.34 * ch, 0, -.22 * ch); R('khuyuT', -.78 * ch, 0, -.30 * ch); R('vaiP', -.34 * ch, 0, .22 * ch); R('khuyuP', -.78 * ch, 0, .30 * ch); R('dau', .07 * ch, 0, s2 * .06 * ch); } }
        // xoay tại chỗ thì nhấc chân bước theo, không trượt cả người trên mặt sân
        const kx = this.lam ? 0 : em(.30, .75, Math.abs(lech)); if (kx > 0) { this.buocX += dt * 10; const s = Math.sin(this.buocX), c1 = Math.max(0, s) * kx, c2 = Math.max(0, -s) * kx; R('dui1', -.30 * c1); R('goi1', .58 * c1); R('ban1', -.12 * c1); R('dui2', -.30 * c2); R('goi2', .58 * c2); R('ban2', -.12 * c2); y -= .010 * kx; } else this.buocX = 0;
        { const lu = Math.sin(t * .61 + this.hat * 2) * .012; const xt = this.lon ? .125 : .165; R('vaiT', .06 + tho * .012 + lu, -.10, xt + l * .02 * m); R('vaiP', .06 + tho * .012 - lu, .10, -xt + l * .02 * m); R('khuyuT', -.30 - (l > 0 ? .06 : 0) * m); R('khuyuP', -.30 - (l < 0 ? .06 : 0) * m); } /* tay thả lỏng: khuỷu hơi gập, cánh tay hơi xa thân, lòng bàn tay quay vào đùi */
      } else if (this.tu === 'di') {
        const v = this.v, c = em(2.4, 5.2, v), b = .40 + .30 * c, p = this.ph, nuD = this.nu ? 1 : 0, L = this.sai(c) / this.tl, sn = Math.sin(p), co = Math.cos(p), k = Math.min(1, v / .9);
        R('dui1', (-sn * b - .10 * c) * k, 0, this.lon || this.dai ? 0 : .035); R('dui2', (sn * b - .10 * c) * k, 0, this.lon || this.dai ? 0 : -.035);
        R('goi1', (.12 + (.62 + .75 * c) * Math.max(0, co * .85 - sn * .25) ** 1.2) * k); R('goi2', (.12 + (.62 + .75 * c) * Math.max(0, -co * .85 + sn * .25) ** 1.2) * k);
        R('ban1', (.10 * sn - .18 * Math.max(0, co)) * k); R('ban2', (-.10 * sn - .18 * Math.max(0, -co)) * k);
        /* tay đánh ngược chân, chậm sau hông một nhịp; tay ra trước thì khuỷu gập thêm và hơi khép vào thân */
        const sa = Math.sin(p - .22), t1 = Math.max(0, -Math.sin(p - .55)), t2 = Math.max(0, Math.sin(p - .55)), ta = .36 + .30 * c;
        R('vaiT', (sa * ta - .04) * k, 0, .10 - .07 * t1); R('vaiP', (-sa * ta - .04) * k, 0, -.10 + .07 * t2); R('khuyuT', -(.20 + 1.05 * c + .34 * t1 * (1 - c * .5)) * k); R('khuyuP', -(.20 + 1.05 * c + .34 * t2 * (1 - c * .5)) * k);
        /* hông đưa theo chân bước và nghiêng về chân trụ, vai xoay ngược lại, đầu giữ thẳng nhìn trước */
        const xo = -(.13 + .05 * nuD) * sn * k, ng = (.040 + .028 * nuD) * Math.sin(p - 1.13) * k, vai = (.09 + .06 * c) * sn * k;
        R('hong', .02 + .08 * c, xo, ng); R('nguc', .025 + .11 * c, vai - xo, -ng * 1.3); R('dau', -.03 - .13 * c - .014 * Math.cos(p * 2) * k, -vai * .85, ng * .25);
        { const u = p / (Math.PI * 2) - .25, D = .62 - .26 * c, h = haHong(L, c); x = .015 * (1 - c * .6) * Math.sin(p - 1.89) * k;
          y = -(.004 + h * (.57 + .43 * Math.cos((u - .05) * Math.PI * 4))) * (1 - c) - (.030 + h * .5 + .032 * Math.cos((u - D / 2) * Math.PI * 4)) * c; y *= this.tl; }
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
        if (L.kieu === 'vay') { const kv = em(.10, .26, u) * em(1, .80, u); a[i] += (-1.25 - a[i]) * k; a[i + 1] *= 1 - k; a[i + 2] += ((this.lon ? -.65 : -1.12) - a[i + 2]) * k; a[j] += (-1.45 - a[j]) * k; a[j + 2] += Math.sin(L.t * 11) * .36 * kv; R('nguc', 0, .06 * k, -.03 * k); R('dau', 0, 0, -.06 * k); } // bắp tay chếch ra trước, cẳng tay dựng đứng, bàn tay lắc qua lại từ khuỷu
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
      if (!/^(ngoi|xom|thu|keo)$/.test(this.tu)) y -= XUONG[0][3] * (1 - this.tl); /* chân học sinh ngắn hơn cỡ chuẩn: hạ hông theo, bàn chân chạm đất chứ không lơ lửng */
      // lò xo tắt dần (không nảy): khớp tăng tốc rồi hãm êm khi đổi dáng, không giật ở đầu động tác như cách đuổi theo đơn thuần
      const w = this.lam && VOT[this.lam.kieu] ? 72 : this.lam && DB[this.lam.kieu] ? 38 : this.tu === 'rieng' ? (this.nhanh || 14) * 1.8 : this.tu === 'di' ? 34 : 15, r = this.r, vr = this.vr;
      if (!this.moi) { r.set(a); vr.fill(0); this.moi = true; this.yy = y; this.xx = x; }
      else if (dt > 0) { const deu = (this.lam && VOT[this.lam.kieu]) || this.tu === 'rieng'; for (let b = 0; b < N; b++) EB[b] = deu ? w : w * MEM[b]; for (let i = 0; i < a.length; i++) { const w = EB[(i / 3) | 0], e = Math.exp(-w * dt), d = r[i] - a[i], v = vr[i], j = (v + w * d) * dt; r[i] = a[i] + (d + j) * e; vr[i] = (v - w * j) * e; } }
      if (this.giay && this.lam && DB[this.lam.kieu]) { r.set(a); vr.fill(0); this.yy = y; this.xx = x; } /* kiểu phim giấy: tư thế nhảy nấc, không trôi mềm qua lò xo */
      else { const m = 1 - Math.exp(-dt * w * .6); this.yy += (y - this.yy) * m; this.xx += (x - this.xx) * m; }
      this.buocDat(dt, y, x);
      for (let i = 0; i < N; i++) this.xs[i].rotation.set(this.r[i * 3], this.r[i * 3 + 1], this.r[i * 3 + 2]);
      this.xs[0].position.y = XUONG[0][3] + this.yy; this.xs[0].position.x = this.xx;
      let d = this.muon - this.gocQuay; d = Math.atan2(Math.sin(d), Math.cos(d)); this.gocQuay += d * (1 - Math.exp(-dt * 9)); this.goc.rotation.y = this.gocQuay;
      this.chop -= dt; { const c = this.chop, k0 = c > 0 ? 0 : c > -.075 ? -c / .075 : c > -.135 ? 1 : c > -.30 ? 1 - (-.135 - c) / .165 : 0, k = k0 * k0 * (3 - 2 * k0); if (c < -.30) { const h = (t * 7.3 + this.hat) % 3.6; this.chop = h < .6 && !this.kep ? .10 : 1.8 + h; this.kep = this.chop < 1; } this.mi = k; } // mí hạ nhanh, nghỉ, mở chậm; đôi khi chớp hai cái liền
      this.netMat(dt); this.loXo(dt);
    },
    /** Một chu kỳ bước (2π của ph) đi được bao xa: đo từ quãng đường thật để chân khớp với sàn, mỗi nơi gọi có nhịp riêng; đứng tại chỗ thì lấy cỡ thường. */
    sai(c) {
      const P = this.goc.position, dp = this.ph - this.phC, d = Math.hypot(P.x - this.pX, P.z - this.pZ), n = this.goc.scale.x || 1; this.phC = this.ph; this.pX = P.x; this.pZ = P.z;
      if (!this.Lb) this.Lb = (1.05 + .55 * c) / n;
      if (dp > .004 && dp < 2 && d > .001 && d < .8) this.Lb += (Math.max(.55, Math.min(2.3, d / dp * Math.PI * 2 / n)) - this.Lb) * .25;
      return this.Lb;
    },
    /** Sau lò xo: khoá bàn chân vào chỗ đã đặt, tính ngược góc háng, gối, cổ chân từ vị trí hông thật. Vào nhịp đi trong khoảng 1/5 giây. */
    buocDat(dt, y, x) {
      /* hông xoay kéo cả chân sang ngang: bù lại trong 'ngang' để bàn chân đi thẳng */
      const L = this.lam, tuDo = this.tu !== 'di' || (L && (DB[L.kieu] || VOT[L.kieu] || /^(da|mung|so|trung|nem)$/.test(L.kieu)));
      this.kd = dt > 0 ? Math.max(0, Math.min(1, (this.kd || 0) + (tuDo ? -dt / .12 : dt / .18))) : this.kd || 0;
      if (tuDo || !this.kd || !this.Lb) return;
      const r = this.r, vr = this.vr, k = this.kd * this.kd * (3 - 2 * this.kd), c = em(2.4, 5.2, this.v), h = B.hong * 3, T2 = DUI + CANG; this.yy += (y - this.yy) * k; this.xx += (x - this.xx) * k;
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1, D = (i ? B.dui2 : B.dui1) * 3, u0 = this.ph / (Math.PI * 2) - .25 + i * .5, u = u0 - Math.floor(u0); quyDao(_q, u, this.Lb / this.tl, c);
        const hz = -s * .056 * Math.sin(r[h + 1]), hy = (XUONG[0][3] + this.yy) / this.tl - .015 + s * .056 * Math.sin(r[h + 2]), z = _q[0] - hz, cao = hy - _q[1], d = Math.min(T2 * .9985, Math.hypot(z, cao)), g = Math.atan2(-z, cao);
        const cb = Math.max(-1, Math.min(1, (d * d - DUI * DUI - CANG * CANG) / (2 * DUI * CANG))), be = Math.acos(cb), al = g - Math.atan2(CANG * Math.sin(be), DUI + CANG * cb);
        const ngang = (s * (this.nu ? .036 : .046) - s * .056 - this.xx / this.tl - Math.sin(r[h + 1]) * z + CANG * Math.sin(be) * Math.sin(s * .06 - r[h + 1])) / d, dat = (j, v) => { r[j] += (v - r[j]) * k; vr[j] *= 1 - k; };
        const du = al + .0138, go = be - .0684; dat(D, du - r[h]); dat(D + 1, -r[h + 1] + s * .06); dat(D + 2, ngang - r[h + 2]); dat(D + 3, go); dat(D + 6, _q[2] - du - go); dat(D + 8, -ngang);
      }
    },
    /** Nét mặt: vui, há miệng, mắt cười, nhướn mày theo động tác; mắt liếc trước, đầu quay theo sau. */
    netMat(dt) {
      const L = this.lam, t = this.t, n = this.net2, r = this.r, K = L && L.kieu; const Rg = this.rieng || {}, song = em(.35, .85, Math.sin(t * .33 + this.hat * 1.9)), nen = this.tu === 'cau' ? 0 : Rg.ha || 0; let vui = (this.lon ? .72 : .74) + .20 * song, ha = this.doc ? 0 : nen * (this.tinh ? 1 : .40 + .60 * song), hip = 0, may = .5 * song, ly = 0; /* lúc nào cũng tươi: khoé miệng cong sẵn, thỉnh thoảng cười hé */
      if (K) { const u = L.t / L.dai, e = em(0, .12, u) * em(1, .86, u);
        if (K === 'noi') { ha = e * (.10 + .55 * Math.abs(Math.sin(L.t * 8.7) * Math.sin(L.t * 3.9 + 1))); vui = .55; may = 1.2 * Math.sin(L.t * 2.3); }
        else if (K === 'mung') { vui = 1; ha = .9 * e; hip = e > .5 ? 1 : 0; may = 2; }
        else if (K === 'vay') { vui = 1; ha = .55 * e; may = 1.6 * e; }
        else if (K === 'so' || K === 'trung') { vui = .1; ha = .35 * e; may = 2.2 * e; }
        else if (K === 'quet') { ly = -3; } else if (VOT[K]) { vui = .4; ha = .3 * e; } else { vui = .9; ha = .32 * e; may = e; } }
      else if (this.tu === 'di' && this.v > 2.6) { vui = .75; ha = .28; } else if (this.tu === 'keo') { vui = .15; ha = .22; may = -1.2; } else if (this.nguong) { vui = 1; ha = Math.max(ha, .3); } else if (this.hung > .3) { vui = 1; ha = Math.max(ha, .42 * this.hung); may = 1.6 * this.hung; }
      if (this.doc) ly = -4.5;
      const i = B.dau * 3, j = B.nguc * 3, dich = this.tu === 'dung' || this.tu === 'ngoi' ? this.nd[1] - r[i + 1] - r[j + 1] * .5 : 0, vi = Math.floor(t * 1.4 + this.hat), kep = (v, m) => Math.max(-m, Math.min(m, v));
      const lx = kep(dich * 14, 4.2) + (bam(vi) - .5) * .9, m = dt > 0 ? 1 - Math.exp(-dt * 10) : 0, m2 = dt > 0 ? 1 - Math.exp(-dt * 30) : 0; ly += (bam(vi + 31) - .5) * .6;
      n[1] += (vui - n[1]) * m; n[2] += (ha - n[2]) * Math.min(1, m * 1.8); n[3] += (hip - n[3]) * m; n[0] += (lx - n[0]) * m2; n[4] += (ly - n[4]) * m2; n[5] += (may - n[5]) * m;
      const N4 = this.nm.net; N4.set(Math.max(this.mi || 0, n[3], this.nm.sup), n[3], n[1], n[2]); this.nm.liec.set(n[0], n[4], n[5]);
    },
    /** Tóc, đuôi khăn, gấu váy: lò xo tắt dần. Góc tuyệt đối trễ sau thân người, gió do tự đi tới, vung ra khi xoay người. */
    loXo(dt) {
      const X = this.lx, r = this.r, P = this.goc.position, kep = (v, m) => Math.max(-m, Math.min(m, v)), h = B.hong * 3, n = B.nguc * 3, d = B.dau * 3, g = this.goc.rotation.y;
      const pn = r[h] + r[n], rn = r[h + 2] + r[n + 2], yn = g + r[h + 1] + r[n + 1], pd = pn + r[d], rd = rn + r[d + 2], yd = yn + r[d + 1]; let dau = false;
      if (!this.lxMo) { this.lxMo = dau = true; X[0] = P.x; X[1] = P.z; X[2] = yn; X[3] = yd; }
      if (dt > 0) { let dx = P.x - X[0], dz = P.z - X[1]; if (dx * dx + dz * dz > .6) dx = dz = 0; const m = 1 - Math.exp(-dt * 12), s = Math.sin(g), c = Math.cos(g), q = (v) => Math.atan2(Math.sin(v), Math.cos(v)); X[4] += (kep((dx * s + dz * c) / dt, 6) - X[4]) * m; X[5] += (kep((dx * c - dz * s) / dt, 4) - X[5]) * m; X[6] += (kep(q(yn - X[2]) / dt, 7) - X[6]) * m; X[7] += (kep(q(yd - X[3]) / dt, 7) - X[7]) * m; }
      X[0] = P.x; X[1] = P.z; X[2] = yn; X[3] = yd;
      const vt = X[4], vn = X[5], gio = Math.sin(this.t * 1.1 + this.hat) * .018 + Math.sin(this.t * 2.7 + this.hat * 3) * .008, b = Math.min(5, Math.ceil(dt / .012)), e = dt / (b || 1);
      const nay = (o, dich, k, tat) => { if (dau) { X[o] = dich; X[o + 1] = 0; return X[o]; } for (let i = 0; i < b; i++) { X[o + 1] += ((dich - X[o]) * k * k - 2 * tat * k * X[o + 1]) * e; X[o] += X[o + 1] * e; } return X[o]; };
      const mem = (v, lo, hi) => (v >= 0 ? hi * Math.tanh(v / hi) : -lo * Math.tanh(-v / lo)), pc = this.treoDau ? pd : pn, rc = this.treoDau ? rd : rn, w = this.treoDau ? X[7] : X[6];
      for (const ten of this.treo) { const S = ten === 'S', ben = ten === 'T' ? 1 : ten === 'P' ? -1 : 0, o = ten === 'T' ? 8 : ten === 'P' ? 12 : 16, i = B['toc' + ten + '1'];
        const gx = pc * .30 + .050 * vt - ben * .022 * w + gio, gz = rc * .30 - .045 * vn + (S ? .040 * w : 0) + gio * .7, ax = nay(o, gx, 15, .42), az = nay(o + 2, gz, 15, .42);
        const lx = mem(ax - pc, S ? .05 : .22, S ? .60 : .30), lz = mem(az - rc, ben > 0 ? .05 : .30, ben < 0 ? .05 : .30); this.xs[i].rotation.set(lx, 0, lz);
        this.xs[i + 1].rotation.set(mem(X[o + 1] * -.055 + lx * .35, S ? .05 : .18, .32), 0, mem(X[o + 3] * -.055 + lz * .35, ben > 0 ? .05 : .22, ben < 0 ? .05 : .22)); } /* khớp dưới trễ thêm theo tốc độ khớp trên: đuôi tóc uốn sóng */
      { const ax = nay(20, pn * .2 + .02 * vt + gio, 13, .38), az = nay(22, rn * .2 - .05 * vn + .05 * X[6] + gio * 1.4, 13, .38); this.xs[B.khan].rotation.set(mem(ax - pn, .50, .02), 0, mem(az - rn, .32, .32)); }
      { const yen = this.tu === 'ngoi' || this.tu === 'xom' ? 0 : 1, ax = nay(24, r[h] * .3 + .040 * vt + gio * .8, 11, .36), az = nay(26, r[h + 2] * .3 - .05 * vn + gio, 11, .36); this.xs[B.vay].rotation.set(mem(ax - r[h], .20, .26) * yen, mem(-X[6] * .05, .30, .30) * yen, mem(az - r[h + 2], .20, .20) * yen); }
    },
    /** Hướng nhìn lúc rảnh: liếc sang một chỗ, giữ yên 1,6 tới 5 giây rồi mới liếc chỗ khác; đôi khi nhìn thẳng. Liếc xa thì chớp mắt theo. */
    liecMat(dt) {
      this.liec -= dt; if (this.liec > 0) return this.nd;
      const n = ++this.lan + this.hat * 17, h1 = bam(n), h2 = bam(n * 3.7), h3 = bam(n * 7.3), yaw = h2 < .35 ? 0 : (h3 * 2 - 1) * .42;
      if (Math.abs(yaw - this.nd[1]) > .3 && this.chop > .15) this.chop = 0;
      this.nd = [.02 + (h1 - .5) * .10, yaw]; this.liec = 1.6 + h1 * 3.4; return this.nd;
    },
    quay(goc, ngay) { this.muon = goc; if (ngay) this.gocQuay = goc; },
    /** Ở xa thì dùng lưới thưa: cùng dáng, cùng màu, khoảng 1/4 số tam giác. */
    coBong(on) { if (this.coBongDo === on) return; this.coBongDo = on; this.luoi.forEach((l) => { if (l.bong === undefined) l.bong = l.m.castShadow; l.m.castShadow = on && l.bong; }); },
    nhe(on) { on = !!on; if (on === !!this.thua) return; this.thua = on; this.luoi.forEach((l) => { l.m.geometry = on ? l.xa : l.gan; }); },
    /** Khung nhỏ (điện thoại): bỏ hai lớp viền mực, ở cỡ đó viền mỏng hơn một điểm ảnh mà tốn bằng vẽ thêm một người. */
    boVien(on) { on = !!on; if (on === !!this.khongVien) return; this.khongVien = on; this.hienLuoi(); },
    hienLuoi() { this.luoi.forEach((l, i) => { l.m.visible = !this.khuat && !(this.khongVien && i > 1); }); },
    /** Ngoài khung hình thì không vẽ (lưới có xương phải tắt cắt khung của three.js vì khối bao không theo động tác). */
    khuatDi(on) { on = !!on; if (on === !!this.khuat) return; this.khuat = on; this.hienLuoi(); this.nm.goc.visible = !on; },
    bo() { this.luoi.forEach((l) => { l.gan.dispose(); l.xa.dispose(); }); this.goc.traverse((m) => { if (m.isSkinnedMesh) { m.geometry.dispose(); if (m.material.map) m.material.dispose(); m.skeleton.dispose(); } }); this.tex.dispose(); this.nm.bo(); if (this.goc.parent) this.goc.parent.remove(this.goc); },
  };
  S3.nguoi = nguoi;
})(window);
