/* ============================================================
   js/arena/san3d/s3-cay.js — cây trong Sân trường 3D: bàng, phượng, cau, chuối, tre, cỏ, chậu cây.
   Tán cây = vài trăm chùm lá (tấm mỏng có ảnh lá vẽ từng chiếc, gân và mép), pháp tuyến hướng ra ngoài tán nên sáng tối như khối lá thật;
   gió lay trong vertex shader. Thân cây uốn tự nhiên, vỏ là ảnh chụp.
   ============================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, S3 = global.EduSan3D;
  if (!T || !S3) return;
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // ── Ảnh lá: vẽ từng chiếc, có gân, nửa sáng nửa tối ──
  function la(g, x, y, goc, dai, rong, m, o) {
    o = o || {}; g.save(); g.translate(x, y); g.rotate(goc);
    const hinh = (s) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(dai * .25, s * rong * .30, dai * (o.bau ? .62 : .45), s * rong * (o.bau ? .72 : .6), dai * .93, s * rong * (o.bau ? .28 : .10)); g.quadraticCurveTo(dai * 1.0, 0, dai, 0); g.closePath(); };
    hinh(1); g.fillStyle = m[0]; g.fill(); hinh(-1); g.fillStyle = m[1]; g.fill();
    g.strokeStyle = m[2]; g.lineWidth = Math.max(1, rong * .045); g.beginPath(); g.moveTo(0, 0); g.lineTo(dai * .97, 0); g.stroke();
    g.lineWidth = Math.max(.6, rong * .018); g.globalAlpha = .6; for (let i = 1; i < 7; i++) { const t = i / 7.5; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(dai * t, 0); g.lineTo(dai * (t + .14), s * rong * .30 * Math.sin(Math.PI * Math.min(.95, t + .1))); g.stroke(); }); }
    g.restore();
  }
  const pha = (m, k) => { const c = new T.Color(m); c.offsetHSL((k - .5) * .025, (k - .5) * .06, (k - .5) * .09); return '#' + c.getHexString(); };
  const MAU = { // [sáng, tối, gân]
    bang: { xuan: ['#6f8a3c', '#587230', '#93a567'], he: ['#41602f', '#334e26', '#6b8350'], thu: ['#8f8a36', '#7a6a2b', '#c9b06a'], dong: ['#a8482a', '#87341f', '#d79060'] },
    phuong: { xuan: ['#647f3d', '#526b32', '#8a9c63'], he: ['#48682f', '#3a5527', '#70874f'], thu: ['#75883d', '#64742f', '#a9ac6c'], dong: ['#7f8246', '#6b6d38', '#aaa574'] },
  };
  const anhLa = {};
  function chum(loai, mua) {
    const khoa = loai + mua; if (anhLa[khoa]) return anhLa[khoa];
    const W = 512, c = S3.khungVe(W, W), g = c.getContext('2d'), q = S3.ngau(loai.length * 31 + mua.length), m = (MAU[loai] && MAU[loai][mua]) || MAU.bang.he;
    const mq = (k) => m.map((x) => pha(x, k));
    if (loai === 'bang') { // chùm lá bàng: lá to bầu dục xoè quanh đầu cành
      [[256, 262, 1], [120, 150, .62], [392, 140, .62], [130, 392, .60], [396, 384, .62]].forEach(([x, y, s], k) => { const n = 11; for (let v = 0; v < 2; v++) for (let i = 0; i < n; i++) la(g, x, y, i / n * 6.283 + v * .35 + k, (205 - v * 60) * s * (.82 + q() * .3), 108 * s * (.85 + q() * .3), mq(v ? .62 + q() * .4 : .15 + q() * .4), { bau: 1 }); });
    } else if (loai === 'phuong' || loai === 'hoaphuong') { // lá kép lông chim mịn, mùa hè xen chùm hoa đỏ
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + q(), x0 = 256 + Math.cos(a) * 20, y0 = 256 + Math.sin(a) * 20, n = 13, D = 205 + q() * 40, cong = (q() - .5) * .8; const mm = mq(q());
        for (let i = 0; i < n; i++) { const t = (i + 1) / n, aa = a + cong * t, x = x0 + Math.cos(aa) * D * t, y = y0 + Math.sin(aa) * D * t; [-1, 1].forEach((s) => { const b = aa + s * 1.15, l = 66 * Math.sin(Math.PI * Math.min(.94, t * .8 + .14)); g.strokeStyle = mm[0]; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); for (let j = 1; j < 9; j++) { const u = j / 9, xx = x + Math.cos(b) * l * u, yy = y + Math.sin(b) * l * u; g.fillStyle = mm[j % 2]; [-1, 1].forEach((h) => { g.save(); g.translate(xx, yy); g.rotate(b + h * 1.25); g.beginPath(); g.ellipse(6.5, 0, 7, 2.9, 0, 0, 7); g.fill(); g.restore(); }); } }); } }
      if (loai === 'hoaphuong') for (let k = 0; k < 21; k++) { const x = 256 + (q() - .5) * 360, y = 256 + (q() - .5) * 360, r = 22 + q() * 14; for (let i = 0; i < 5; i++) { const a = i * 1.2566 + k; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ['#c9311c', '#dd4526', '#b32616'][(i + k) % 3]; g.beginPath(); g.ellipse(r * .58, 0, r * .52, r * .34, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#f0b9a0'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    } else if (loai === 'hoadao' || loai === 'hoamai') { g.strokeStyle = '#4e382c'; g.lineWidth = 5; for (let k = 0; k < 6; k++) { const a = k * 1.05; g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 90, 256 + Math.cos(a + .3) * 235, 256 + Math.sin(a + .3) * 235); g.stroke(); }
      for (let k = 0; k < 62; k++) { const a = q() * 6.283, d = Math.sqrt(q()) * 235, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, r = 15 + q() * 9; if (k % 6 === 0) { la(g, x, y, a, 36, 15, ['#7f9d47', '#6a8938', '#a9bd78']); continue; } for (let i = 0; i < 5; i++) { const b = i * 1.2566 + k; g.fillStyle = (loai === 'hoadao' ? ['#e78aa4', '#f0a9ba', '#d9708f'] : ['#eebd35', '#f5cf57', '#dfa626'])[(i + k) % 3]; g.beginPath(); g.ellipse(x + Math.cos(b) * r * .55, y + Math.sin(b) * r * .55, r * .5, r * .42, b, 0, 7); g.fill(); } g.fillStyle = loai === 'hoadao' ? '#a83a55' : '#b5762a'; g.beginPath(); g.arc(x, y, r * .2, 0, 7); g.fill(); }
    } else if (loai === 'bui') { for (let k = 0; k < 120; k++) { const a = q() * 6.283, d = Math.sqrt(q()) * 185; la(g, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, a + (q() - .5) * 1.4, 62 + q() * 26, 28, mq(q())); } }
    else if (loai === 'tre') { for (let k = 0; k < 74; k++) { const x = 60 + q() * 390, y = 40 + q() * 330; la(g, x, y, 1.1 + (q() - .5) * 1.5, 96 + q() * 46, 17, ['#68813f', '#546b33', '#8d9c62'].map((x2) => pha(x2, q()))); } }
    else if (loai === 'co') { for (let k = 0; k < 60; k++) { const x = 256 + (q() - .5) * 250, h = 190 + q() * 290, d = (q() - .5) * 230; g.fillStyle = pha(['#7f9a45', '#69853a', '#8f9c52'][k % 3], q()); g.beginPath(); g.moveTo(x - 7, 512); g.quadraticCurveTo(x - 2, 512 - h * .6, x + d, 512 - h); g.quadraticCurveTo(x + 8, 512 - h * .55, x + 7, 512); g.fill(); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const v = S3.phu(new T.MeshStandardMaterial({ map: t, alphaTest: .42, roughness: .72, side: T.DoubleSide, vertexColors: true }), '', { la: true });
    return (anhLa[khoa] = v);
  }

  /** Gộp các tấm lá: mỗi tấm có tâm, hướng, cỡ; phap: pháp tuyến từ tâm tán. */
  function TanLa() { this.p = []; this.n = []; this.u = []; this.c = []; this.l = []; this.i = []; }
  TanLa.prototype.tam = function (tam, q, w, h, goc, k, lay, uon) {
    const b = this.p.length / 3, v = V(0, 0, 0), n = V(0, 0, 0), nu = uon ? 4 : 1;
    for (let j = 0; j <= nu; j++) for (let i = 0; i < 2; i++) {
      const s = j / nu; v.set((i - .5) * w, (s - (uon ? 0 : .5)) * h, uon ? uon * s * s * h : 0).applyQuaternion(q).add(tam);
      n.copy(v).sub(goc).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.u.push(i, s); this.c.push(k[0], k[1], k[2]); this.l.push(uon ? lay * s : lay);
    }
    for (let j = 0; j < nu; j++) { const a = b + j * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  };
  TanLa.prototype.luoi = function (vl) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('phap', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('lay', new T.Float32BufferAttribute(this.l, 1)); g.setIndex(this.i);
    const m = new T.Mesh(g, vl); m.castShadow = true; m.receiveShadow = true; return m;
  };

  const ongCong = (lo, ten, ds, r1, r2, mau, n) => { const cu = new T.CatmullRomCurve3(ds.map((d) => V(...d))), so = n || 10, g = new T.TubeGeometry(cu, ds.length * 4, 1, so, false), pos = g.attributes.position, uv = g.attributes.uv, L = cu.getLength(), v = V(0, 0, 0), seg = ds.length * 4;
    for (let i = 0; i <= seg; i++) { const t = i / seg, tam = cu.getPointAt(t), r = (r1 + (r2 - r1) * t) * (1 + .55 * Math.exp(-t * 14)); for (let j = 0; j <= so; j++) { const k = i * (so + 1) + j; v.fromBufferAttribute(pos, k).sub(tam).multiplyScalar(r * (1 + .07 * Math.sin(j * 2.1 + i * .6))).add(tam); pos.setXYZ(k, v.x, v.y, v.z); uv.setXY(k, j / so * Math.max(.45, r * 6.28), t * L); } }
    g.computeVertexNormals(); g.userData.met = true; lo.hinh(ten, g, null, mau); return cu; };
  S3.ongCong = ongCong;

  /** Cây tán rộng. kieu 'bang': cành mọc thành tầng ngang; 'phuong': tán ô xoè. o: cao, rong, hat, mua. */
  S3.cayTo = function (cha, lo, x, z, o) {
    const q = S3.ngau(o.hat || 1), cao = o.cao || 6.6, R = o.rong || 3.4, bang = o.kieu === 'bang', mua = o.mua || 'he', day = o.day || 1;
    const nga = (q() - .5) * .5, A = new TanLa(), H = !bang && mua === 'he' ? new TanLa() : null, th = cao * (bang ? .92 : .56), r0 = o.than || .21;
    const tru = [[x, -.05, z], [x + nga * .2, th * .3, z + .05], [x + nga * .55, th * .65, z - .04], [x + nga, th, z]];
    ongCong(lo, 'vo', tru, r0, bang ? .05 : .13, '#ffffff', 12);
    const tang = bang ? [[.50, 1], [.66, .88], [.81, .68], [.95, .42]] : [[1, 1]];
    tang.forEach(([cy, cr], k) => {
      const y0 = bang ? cao * cy * .92 : th, n = bang ? 6 - (k > 1 ? 1 : 0) : 7, tam = V(x + nga * cy, (bang ? y0 - 1.2 : y0 - .6), z);
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + k * .7 + q() * .5, d = R * cr * (.72 + q() * .34), len = bang ? .25 + q() * .25 : cao * (.30 + q() * .12), b = [x + nga * (bang ? cy : 1), y0, z], e = [b[0] + Math.cos(a) * d, y0 + len, z + Math.sin(a) * d * .92], g = [b[0] + Math.cos(a + .15) * d * .5, y0 + len * (bang ? .55 : .78), z + Math.sin(a + .15) * d * .48];
        ongCong(lo, 'vo', [b, g, e], bang ? .062 - k * .010 : .085, .012, '#f2ebe2', 6);
        const co = o.la || 1, so = Math.round((bang ? 34 : 50) * day * (bang ? cr * .5 + .5 : 1));
        for (let j = 0; j < so; j++) {
          const t = bang ? .28 + q() * .80 : .30 + q() * .78, rr = (bang ? .72 : 1.15) * co, px = b[0] + (e[0] - b[0]) * t + (q() - .5) * rr * 1.5, pz = b[2] + (e[2] - b[2]) * t + (q() - .5) * rr * 1.5;
          const h2 = Math.hypot(px - b[0], pz - b[2]) / R, py = bang ? y0 + len * t + (q() - .35) * .38 : y0 + len * Math.sin(Math.min(1.45, t * 1.35)) * 1.02 - h2 * h2 * .50 + (q() - .5) * .42;
          const qt = new T.Quaternion().setFromEuler(new T.Euler(-1.571 + (q() - .5) * (bang ? 1.0 : 1.3), 0, q() * 6.283)), s = (bang ? .58 + q() * .26 : .78 + q() * .36) * co, sau = Math.max(.50, Math.min(1.12, .64 + (py - y0 + .3) * (bang ? .55 : .30) + q() * .22));
          (H && q() < .52 ? H : A).tam(V(px, py, pz), qt, s, s, tam, [sau * (.92 + q() * .16), sau, sau * .9], .6 + h2 * .7);
          if (j % 2 === 0) { const q2 = new T.Quaternion().setFromEuler(new T.Euler((q() - .5) * .9, q() * 6.283, 0)); (H && q() < .5 ? H : A).tam(V(px, py - .05, pz), q2, s * .85, s * .72, tam, [sau * .86, sau * .9, sau * .82], .7 + h2 * .6); }
        }
      }
    });
    if (bang || !H || A.p.length) cha.add(A.luoi(chum(o.kieu, mua)));
    if (H) cha.add(H.luoi(chum('hoaphuong', mua)));
    return { goc: [x + nga, th, z] };
  };
  /** Lá dài của cau, dừa, chuối: dải cong rủ, xẻ thuỳ. */
  const laDai = {};
  function vlLaDai(kieu) {
    if (laDai[kieu]) return laDai[kieu];
    const c = S3.khungVe(128, 512), g = c.getContext('2d'), q = S3.ngau(9);
    if (kieu === 'chuoi') { g.fillStyle = '#66863f'; g.beginPath(); g.moveTo(64, 512); g.bezierCurveTo(-18, 420, 2, 120, 64, 0); g.fill(); g.fillStyle = '#557333'; g.beginPath(); g.moveTo(64, 512); g.bezierCurveTo(146, 420, 126, 120, 64, 0); g.fill(); g.strokeStyle = '#6f8c47'; g.lineWidth = 1; for (let i = 0; i < 60; i++) { const y = 30 + i * 8; g.beginPath(); g.moveTo(64, y); g.lineTo(4, y - 22); g.moveTo(64, y); g.lineTo(124, y - 22); g.stroke(); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { const y = 60 + q() * 380, s = q() > .5 ? 1 : -1; g.beginPath(); g.moveTo(64 + s * 12, y); g.lineTo(64 + s * 70, y - 34); g.lineTo(64 + s * 70, y - 26); g.fill(); } g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#c5cf8c'; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 12); g.stroke(); }
    else { for (let i = 0; i < 46; i++) { const y = 500 - i * 10.6, l = 62 * Math.sin(Math.PI * Math.min(.96, i / 46 * .85 + .12)); [-1, 1].forEach((s) => { g.fillStyle = pha(s > 0 ? '#4e6b30' : '#5c7a39', q()); g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * l * .6, y - 18, 64 + s * l, y - 34); g.quadraticCurveTo(64 + s * l * .55, y - 8, 64, y + 7); g.fill(); }); } g.strokeStyle = '#97a860'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 10); g.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return (laDai[kieu] = S3.phu(new T.MeshStandardMaterial({ map: t, alphaTest: .4, roughness: .6, side: T.DoubleSide, vertexColors: true }), '', { la: true }));
  }
  const nhoLa = { dua: null, chuoi: null };
  S3.boLa = () => { nhoLa.dua = new TanLa(); nhoLa.chuoi = new TanLa(); nhoLa.bui = new TanLa(); nhoLa.tre = new TanLa(); nhoLa.co = new TanLa(); };
  S3.xongLa = (cha, mua) => { if (nhoLa.dua.p.length) cha.add(nhoLa.dua.luoi(vlLaDai('dua'))); if (nhoLa.chuoi.p.length) cha.add(nhoLa.chuoi.luoi(vlLaDai('chuoi'))); [['bui', mua], ['tre', 'he'], ['co', mua]].forEach(([k, m]) => { if (nhoLa[k].p.length) { const l = nhoLa[k].luoi(chum(k, m)); l.castShadow = k !== 'co'; cha.add(l); } }); };
  /** Tàu lá xoè quanh ngọn. */
  function ngon(tan, x, y, z, n, dai, rong, q, dung) {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + q() * .4, ng = (dung || .75) + q() * .55, d = V(Math.cos(a), 0, Math.sin(a)), b = tan.p.length / 3, so = 7, L = dai * (.85 + q() * .3), ngang = V(-Math.sin(a), 0, Math.cos(a)), k = .72 + q() * .4; let p = V(x, y, z), g = ng;
      for (let j = 0; j <= so; j++) { const t = j / so; for (let s = 0; s < 2; s++) { const w = (s - .5) * rong; tan.p.push(p.x + ngang.x * w, p.y - Math.abs(w) * .25, p.z + ngang.z * w); tan.n.push(d.x * .35, .9, d.z * .35); tan.u.push(s, t); tan.c.push(k, k, k * .92); tan.l.push(t * 1.5); } p = p.clone().add(V(d.x * Math.cos(g), Math.sin(g), d.z * Math.cos(g)).multiplyScalar(L / so)); g -= (ng + .9) / so * (.7 + t); }
      for (let j = 0; j < so; j++) { const c = b + j * 2; tan.i.push(c, c + 1, c + 3, c, c + 3, c + 2); }
    }
  }
  S3.cau = (lo, x, z, cao, hat) => { const q = S3.ngau(hat), n = (q() - .5) * .5; ongCong(lo, 'vo', [[x, 0, z], [x + n * .3, cao * .5, z], [x + n, cao, z]], .095, .065, '#e8e2d4', 8); lo.tru('tron', x + n, cao - .05, z, .075, .05, .75, '#7d9a4c', 8); ngon(nhoLa.dua, x + n, cao + .62, z, 9, 1.75, .74, q, .9); };
  S3.chuoi = (lo, x, z, hat, s) => { const q = S3.ngau(hat), h = (s || 1) * (1.7 + q() * .6); lo.tru('tron', x, 0, z, .13, .09, h, '#8d9a58', 9, [0, 0, (q() - .5) * .1]); ngon(nhoLa.chuoi, x, h, z, 8, 2.0 * (s || 1), .62, q, 1.15); };
  S3.bui = (x, y, z, r, n, hat, loai) => { const q = S3.ngau(hat), tam = V(x, y - r * .6, z), t = nhoLa[loai || 'bui']; for (let i = 0; i < n; i++) { const a = q() * 6.283, f = Math.acos(1 - q() * 1.25), rr = r * (.55 + q() * .45), p = V(x + Math.sin(f) * Math.cos(a) * rr, y + Math.cos(f) * rr * .85, z + Math.sin(f) * Math.sin(a) * rr), s = r * (.62 + q() * .3), k = .62 + q() * .4 + .18 * Math.cos(f); t.tam(p, new T.Quaternion().setFromEuler(new T.Euler((q() - .5) * 1.5, q() * 6.283, q() * 6.283)), s, s, tam, [k, k, k * .9], .4); } };
  S3.tre = (lo, x, z, n, cao, hat) => { const q = S3.ngau(hat); for (let i = 0; i < n; i++) { const px = x + (q() - .5) * 1.5, pz = z + (q() - .5) * 1.1, h = cao * (.75 + q() * .4), nx = (q() - .5) * 2.4, nz = (q() - .5) * 1.4; ongCong(lo, 'tron', [[px, 0, pz], [px + nx * .12, h * .5, pz + nz * .12], [px + nx * .55, h * .88, pz + nz * .55], [px + nx, h, pz + nz]], .042, .012, ['#8a9a50', '#a3a25c', '#788b46'][i % 3], 6); for (let j = 0; j < 9; j++) { const t = .38 + q() * .62, f = nx * t * t, gz = nz * t * t, k = .68 + q() * .4; nhoLa.tre.tam(V(px + f + (q() - .5) * .7, h * t, pz + gz + (q() - .5) * .7), new T.Quaternion().setFromEuler(new T.Euler((q() - .5) * .6, q() * 6.283, (q() - .5) * .6)), 1.0, 1.0, V(px, h * t - .8, pz), [k, k, k * .9], 1); } } };
  S3.co = (x, z, hat, s) => { const q = S3.ngau(hat), k0 = s || 1; for (let i = 0; i < 4; i++) { const k = .62 + q() * .4; nhoLa.co.tam(V(x + (q() - .5) * .12, -.01, z + (q() - .5) * .1), new T.Quaternion().setFromEuler(new T.Euler(0, i * .8 + q(), 0)), .30 * k0, .22 * k0, V(x, -.7, z), [k, k, k * .85], .35, .25); } };
  S3.chauCay = (lo, x, y, z, hat, loai, cha) => { const q = S3.ngau(hat); lo.hinh('tron', new T.CylinderGeometry(.17, .115, .26, 16), S3.mt(x, y + .13, z), '#a4553a'); lo.hinh('tron', new T.TorusGeometry(.170, .018, 6, 18), S3.mt(x, y + .26, z, Math.PI / 2), '#b5654a'); lo.tru('tron', x, y + .235, z, .150, .150, .01, '#3d2d22', 12);
    if (loai === 'hoadao' || loai === 'hoamai') { const A = new TanLa(), tam = V(x, y + .6, z); [0, 1, 2, 3, 4].forEach((i) => { const a = i * 1.3 + q(), e = [x + Math.cos(a) * .34, y + 1.02 + q() * .34, z + Math.sin(a) * .28]; ongCong(lo, 'vo', [[x, y + .25, z], [x + Math.cos(a) * .08, y + .6, z + Math.sin(a) * .06], e], .022, .006, '#8d7a6a', 5); }); for (let i = 0; i < 26; i++) { const a = q() * 6.283, r = Math.sqrt(q()) * .46, s = .34 + q() * .2; A.tam(V(x + Math.cos(a) * r, y + .72 + q() * .72, z + Math.sin(a) * r * .8), new T.Quaternion().setFromEuler(new T.Euler((q() - .5) * 1.4, q() * 6.283, q() * 6)), s, s, tam, [1, 1, 1], .4); } cha.add(A.luoi(chum(loai, 'xuan'))); }
    else { ngon(nhoLa.dua, x, y + .25, z, 9, .62, .24, q, 1.2); S3.bui(x, y + .36, z, .15, 8, hat + 5); } };
})(window);
