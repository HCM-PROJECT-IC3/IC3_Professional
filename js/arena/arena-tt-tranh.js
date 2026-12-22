/* ============================================================
   js/arena/arena-tt-tranh.js — 4 môn thể thao vẽ bằng tranh phối cảnh, cho máy không có WebGL hoặc quá chậm. Nạp khi cần từ arena-the-thao.js.
   Cùng cách gọi với EduSan3D.theThao: khung, goc, chieu, dien, voTay, no, rung, tat, co, bo. Người là tranh nhân vật có sẵn (arena-ban-art.js).
   ============================================================ */
(function (global) {
  'use strict';
  const K = global.EduArenaTTCore, B = global.EduArenaBan, BC = global.EduArenaBanCore, kep = (v, a, b) => Math.max(a, Math.min(b, v)), RO = K.RO, SUT = K.SUT, CHAY = K.CHAY, V2 = 6.2832;
  global.EduArenaTTTranh = async function (o) {
    const k = o.khung, mon = o.mon, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'cl-3d'; cv.setAttribute('aria-hidden', 'true'); k.prepend(cv);
    const V = { w: 0, h: 0, ba: false, kieu: 'cho', muc: 0 }, nguoi = {}; let no = null, bo = false, tg = 0, cam = null, chan = 0;
    const tao = (id, look) => { const e = document.createElement('div'); e.className = 'cl-nguoi'; k.appendChild(e); nguoi[id] = { e, look: Object.assign({}, look, { tay: 'khong' }), lung: null, het: 0 }; };
    tao('ban', o.ban); if (mon === 'day' || mon === 'chay') tao('ban2', BC.norm(mon === 'day' ? 'bim.a.theduc' : 'xoan.b.theduc')); tao('em', o.em);
    /** Máy quay: [x, y, z, hướng nhìn (1 về -z, -1 về +z), cúi xuống (rad), lệch ngang (m)]. */
    function dich(P) {
      const hep = V.w / V.h < 1, e = P ? P.em : { x: 0, z: 0 }, q = V.kieu, ben = hep ? 0 : q === 'cho' ? 1 : q === 'hoi' ? -1 : 0, xa = hep ? 1.8 : 0;
      if (mon === 'ro') return q === 'choi' ? [e.x * .5, 2.7, e.z + 4.8 + xa, 1, .10, 0] : [0, 2.4, 6.6 + xa, 1, hep ? .34 : .10, ben * -1.5];
      if (mon === 'day') return q === 'choi' ? [0, 1.7, 5.4 + xa, 1, .15, 0] : [0, 1.9, 6.6 + xa, 1, hep ? .38 : .14, ben * -1.6];
      if (mon === 'sut') { const thu = P && /thu|2$/.test(P.phase); return q === 'choi' ? (thu ? [e.x * .3, 2.5, SUT.z - 4.2 - xa, -1, .20, 0] : [0, 2.3, 5.4 + xa, 1, .15, 0]) : [0, 2.0, 5.6 + xa, 1, hep ? .34 : .14, ben * -1.4]; }
      return q === 'choi' ? [e.x * .6, 2.9, e.z + 5.0 + xa * .5, 1, .22, 0] : [0, 2.4, e.z + 6.0 + xa, 1, hep ? .40 : .2, ben * -1.5];
    }
    const chieu = (x, y, z) => { const c = cam, f = V.h * (V.w / V.h < 1 ? .92 : 1.35), cu = Math.cos(c[4]), si = Math.sin(c[4]), dy = y - c[1], dz = (c[2] - z) * c[3], s = dz * cu - dy * si, u = dy * cu + dz * si, t = Math.max(.25, s); return { x: V.w / 2 + ((x - c[0]) * c[3] - c[5]) / t * f, y: V.h * .5 - u / t * f, s: f / t, sau: s < .25 }; };
    V.chieu = (x, y, z) => { if (!cam) cam = dich(null); const p = chieu(x, y, z); return { x: p.x, y: p.y }; };
    V.co = () => { const w = k.clientWidth, h = k.clientHeight; if (!w || !h) return; V.w = w; V.h = h; cv.width = w; cv.height = h; cam = null; }; V.goc = (x) => { V.kieu = x; }; V.tat = () => { cam = null; };
    V.dien = (ai, kieu, ms) => { if (nguoi[ai]) { nguoi[ai].dang = kieu === 'mung' ? 'mung' : 'buon'; nguoi[ai].het = (ms || 900) / 1000; } }; V.voTay = V.rung = () => {}; V.no = (x, y, z, r) => { no = { x, y, z, r, t: 0 }; };
    const da = (ds, mau) => { const q = ds.map((p) => chieu(...p)); if (q.every((p) => p.sau)) return; g.beginPath(); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.y)); g.closePath(); g.fillStyle = mau; g.fill(); };
    const o4 = (x1, x2, z1, z2, mau) => { const c = cam[2], gan = cam[3] > 0 ? Math.min(Math.max(z1, z2), c - .6) : 0; if (cam[3] > 0) { const a = Math.min(z1, z2); if (a > gan) return; da([[x1, 0, a], [x2, 0, a], [x2, 0, gan], [x1, 0, gan]], mau); } else { const a = Math.max(Math.min(z1, z2), c + .6), b = Math.max(z1, z2); if (a > b) return; da([[x1, 0, a], [x2, 0, a], [x2, 0, b], [x1, 0, b]], mau); } };
    const net = (ds, mau, day) => { g.beginPath(); ds.forEach((p, i) => { const q = chieu(...p); g[i ? 'lineTo' : 'moveTo'](q.x, q.y); }); g.strokeStyle = mau; g.lineWidth = day; g.lineJoin = 'round'; g.stroke(); };
    const tron = (x, y, z, r, mau, vien) => { const p = chieu(x, y, z); if (p.sau) return; g.beginPath(); g.arc(p.x, p.y, Math.max(2, r * p.s), 0, V2); g.fillStyle = mau; g.fill(); if (vien) { g.strokeStyle = vien; g.lineWidth = 2; g.stroke(); } };
    const bongDat = (x, z, r) => { const p = chieu(x, 0, z); if (p.sau) return; g.beginPath(); g.ellipse(p.x, p.y, r * p.s, r * p.s * .32, 0, 0, V2); g.fillStyle = 'rgba(16,20,24,.3)'; g.fill(); };
    const vongDat = (x, z, r, mau, day) => { const p = chieu(x, .01, z); g.beginPath(); g.ellipse(p.x, p.y, r * p.s, r * p.s * .32, 0, 0, V2); g.strokeStyle = mau; g.lineWidth = day; g.stroke(); };
    function nen(dat, xa) { const ct = chieu(cam[0], 0, cam[2] - 60 * cam[3]).y; g.fillStyle = '#bfdcee'; g.fillRect(0, 0, V.w, V.h); g.fillStyle = xa; g.fillRect(0, ct - V.h * .05, V.w, V.h * .06); g.fillStyle = dat; g.fillRect(0, ct, V.w, V.h - ct); }
    /** Dãy lớp mái ngói phía sau, z: chỗ đặt. */
    function lop(z) { const W = 13; da([[-W, 0, z], [W, 0, z], [W, 3.1, z], [-W, 3.1, z]], '#e3b866'); da([[-W, 0, z], [W, 0, z], [W, .5, z], [-W, .5, z]], '#9c6446'); for (let i = 0; i < 8; i++) da([[-11.6 + i * 3.1, .8, z], [-10.2 + i * 3.1, .8, z], [-10.2 + i * 3.1, 2.3, z], [-11.6 + i * 3.1, 2.3, z]], '#3f7363'); da([[-W - .6, 3.0, z], [W + .6, 3.0, z], [W, 4.7, z], [-W, 4.7, z]], '#9c4f36'); }
    function cay(x, z, h, m) { const p = chieu(x, 0, z), q = chieu(x, h * .55, z); if (p.sau) return; g.strokeStyle = '#7a5a3e'; g.lineWidth = Math.max(2, .22 * p.s); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); [[0, .8, .30], [-.22, .62, .22], [.24, .64, .23]].forEach(([a, b, r]) => { const t = chieu(x + a * h, b * h, z); g.beginPath(); g.arc(t.x, t.y, r * h * t.s, 0, V2); g.fillStyle = m || '#5f8f4a'; g.fill(); }); }
    function datNguoi(id, x, y, z, lung, dang, chay, nga) {
      const n = nguoi[id], p = chieu(x, y, z), an = p.sau || p.s > V.h * 1.6; n.e.style.display = an ? 'none' : ''; if (an) return; if (n.lung !== lung) { n.lung = lung; n.e.innerHTML = B.svg(n.look, { that: true, lat: lung }); n.e.classList.toggle('is-lung', lung); }
      const d = n.het > 0 ? n.dang : dang || ''; if (n.cu !== d) { n.cu = d; n.e.dataset.dang = d; } n.e.classList.toggle('is-di', !!chay); n.e.style.zIndex = String(Math.round(p.s)); bongDat(x, z, .3);
      n.e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${(nga || 0).toFixed(2)}rad) scale(${(1.42 * p.s / 117).toFixed(3)}) translate(-50%,-100%)`;
    }
    const VE = {
      ro(P) {
        const cho = V.kieu !== 'choi'; nen('#c9bba4', '#7f9f78'); lop(-13); cay(-7, -9, 6); cay(7.4, -9, 6.4, '#a8583c'); o4(-4.6, 4.6, 3.1, -5.1, '#3b6f8c'); o4(-1.45, 1.45, -.6, -4.8, '#b8683a'); const cung = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI, x = Math.cos(a) * RO.vong3; cung.push([x, 0, RO.rim[2] + Math.sin(a) * RO.vong3]); } net(cung.filter((p) => p[2] < cam[2] - .6), '#f4f4ee', 4);
        da([[-.06, 0, -5.8], [.06, 0, -5.8], [.06, 2.9, -5.6], [-.06, 2.9, -5.6]], '#2d6478'); const [y1, y2] = RO.bangY, w = RO.bangW, z = RO.bang; da([[-w, y1, z], [w, y1, z], [w, y2, z], [-w, y2, z]], '#f5f3ec'); net([[-w, y1, z], [w, y1, z], [w, y2, z], [-w, y2, z], [-w, y1, z]], '#2b5d8a', 4); net([[-.22, 2.67, z], [.22, 2.67, z], [.22, 3.0, z], [-.22, 3.0, z], [-.22, 2.67, z]], '#d2692c', 3);
        const e = P.em, b = P.ban, c = (id, s) => Math.hypot(s.vx, s.vz) > .5; datNguoi('ban', b.x, 0, b.z, !cho, P.phase === 'ban' && !P.bong ? 'mung' : '', c('ban', b)); const q = P.bong, ve = () => { const s = q || { x: P[P.phase].x + .12, y: 1.05, z: P[P.phase].z - .2 }; bongDat(s.x, s.z, .1); tron(s.x, s.y, s.z, RO.bong, '#d66e2c', '#2c201c'); };
        const vanh = () => { const r = RO.r, [x, y, z2] = RO.rim, p = chieu(x, y, z2); for (let i = -3; i <= 3; i++) net([[x + i * r / 3, y, z2], [x + i * r / 4.6, y - .38, z2]], '#f6f6f0', 2); g.beginPath(); g.ellipse(p.x, p.y, r * p.s, r * p.s * .28, 0, 0, V2); g.strokeStyle = '#e0602a'; g.lineWidth = 4; g.stroke(); };
        if (!q || q.z > RO.rim[2]) { vanh(); ve(); } else { ve(); vanh(); } if (!cho && P.phase === 'em' && !q) vongDat(e.x, e.z, .44, K.xaRo(e.x, e.z) > RO.vong3 ? '#ffcf3a' : '#fff', 4); datNguoi('em', e.x, 0, e.z, !cho, P.nap ? 'mung' : '', c('em', e));
      },
      day(P) {
        nen('#c9bba4', '#7f9f78'); lop(-13); cay(-7, -9, 6); cay(7.4, -9, 6.4, '#a8583c'); o4(-3.1, 3.1, 1.7, -1.7, '#4a7f6c'); const th = P.cho0 ? .5 : P.th, y = K.caoDay(th), z = Math.sin(th) * .96, ds = []; for (let i = 0; i <= 24; i++) { const u = i / 24, s = 1 - Math.pow(Math.abs(2 * u - 1), 2.5); ds.push([-1.85 + 3.7 * u, .85 + (y - .85) * s, z * s]); }
        if (z <= 0) net(ds, '#d8562c', 5); datNguoi('ban', -2.05, 0, 0, false); datNguoi('ban2', 2.05, 0, 0, false); datNguoi('em', 0, P.em.y, .02, false, P.em.y > .02 ? 'mung' : ''); if (z > 0) net(ds, '#d8562c', 5);
      },
      sut(P) {
        const cho = V.kieu !== 'choi', thu = !cho && /thu|2$/.test(P.phase), e = P.em, b = P.bong; nen('#8fae5c', '#5c7f4c'); if (thu) { lop(15); cay(-7, 12, 6, '#a8583c'); cay(8, 12, 6); } else [-13, -9, -5, 5, 9, 13].forEach((x, i) => cay(x, -16 - i % 2, 6 + i % 3, '#5d8a48')); o4(-1, 1, 1.2, -.8, '#c39a66'); const v = (x1, x2, z1, z2) => o4(x1, x2, z1, z2, '#f1f1e8'); v(-6, 6, SUT.z + .05, SUT.z - .05); v(-3.2, 3.2, SUT.z + 2.05, SUT.z + 1.95);
        const W = SUT.w, H = SUT.h, Z = SUT.z, khung = () => { g.globalAlpha = .55; for (let i = 0; i <= 14; i++) net([[-W + i * W / 7, 0, Z - .95], [-W + i * W / 7, H, Z - .3]], '#f6f6f0', 1); for (let j = 0; j <= 6; j++) net([[-W, j * H / 6, Z - .95 + j * .11], [W, j * H / 6, Z - .95 + j * .11]], '#f6f6f0', 1); g.globalAlpha = 1; net([[-W, 0, Z], [-W, H, Z], [W, H, Z], [W, 0, Z]], '#f7f6f0', 7); };
        const bong = () => { bongDat(b.x, b.z, .1); tron(b.x, b.y, b.z, .115, '#f4f4ee', '#26282c'); }, tam = (q, z) => { const p = chieu(q.x, q.y, z), r = .2 * p.s; g.beginPath(); g.arc(p.x, p.y, r, 0, V2); g.strokeStyle = '#ffcf3a'; g.lineWidth = 5; g.stroke(); g.beginPath(); g.arc(p.x, p.y, 4, 0, V2); g.fillStyle = '#ffcf3a'; g.fill(); };
        if (!thu) { khung(); datNguoi('ban', P.tm.x, P.tm.y, P.tm.z, false, P.tm.bay ? 'mung' : '', false, (P.tm.bay || 0) * 1.1); if (!cho && P.phase === 'ngam') tam(P.tam || P.ngam, Z); bong(); datNguoi('em', cho ? 0 : P.phase === 'ngam' ? -.5 : -.13, 0, e.z, !cho, '', P.phase === 'chaySut'); } else { datNguoi('ban', -.13, 0, P.ban.z, false, '', !!P.ban.vz); if (P.lo && P.phase !== 'nghi2') tam(P.dich, Z + .5); bong(); datNguoi('em', e.x, e.y || 0, e.z, true, P.lao ? 'mung' : '', Math.abs(e.vx) > .5, -(e.bay || 0) * 1.1); }
      },
      chay(P) {
        const cho = V.kieu !== 'choi', e = P.em; nen('#93b061', '#5c7f4c'); const z0 = e.z + 4, z1 = e.z - 60; o4(-9, -5.4, z0, z1, '#c9bba4'); o4(-5.4, 5.4, z0, z1, '#8d8a82'); const W = CHAY.lan * 1.5; o4(-W, W, z0, z1, '#b4603c'); [-1.5, -.5, .5, 1.5].forEach((q) => o4(q * CHAY.lan - .03, q * CHAY.lan + .03, z0, z1, '#f4f2e8'));
        da([[-9, 0, Math.min(z0, cam[2] - .8)], [-9, 0, z1], [-9, 1.8, z1], [-9, 1.8, Math.min(z0, cam[2] - .8)]], '#e6bd6c'); for (let i = 6; i >= 0; i--) { const z = -Math.floor(-e.z / 9) * 9 - i * 9; cay(-6.8, z, 5.4, i % 2 ? '#a8583c' : '#5f8f4a'); cay(7.4, z - 4, 5.8); }
        const D = CHAY.dai; if (D + e.z < 55) { net([[-4.1, 0, -D], [-4.1, 3.4, -D], [4.1, 3.4, -D], [4.1, 0, -D]], '#b99a58', 7); da([[-4, 2.6, -D], [4, 2.6, -D], [4, 3.3, -D], [-4, 3.3, -D]], P.goc < D * 4 ? '#2b5d8a' : '#a8341f'); o4(-4, 4, -D + .15, -D - .15, '#fff'); }
        P.ds.filter((x) => x.z > P.s - 3 && x.z < P.s + 42).sort((a, b) => b.z - a.z).forEach((x) => { const c = x.l * CHAY.lan, z = -x.z, h = x.loai === 'rao' ? .46 : 1.1; if (x.do) { o4(c - .5, c + .5, z - .5, z, '#2f6f9e'); return; } if (x.loai === 'rao') { [-.5, .5].forEach((s) => net([[c + s, 0, z], [c + s, h, z]], '#e9e6da', 5)); da([[c - .54, .32, z], [c + .54, .32, z], [c + .54, h, z], [c - .54, h, z]], '#f6f4ea'); [-.36, 0, .36].forEach((s) => da([[c + s - .09, .32, z], [c + s + .09, .32, z], [c + s + .09, h, z], [c + s - .09, h, z]], '#2f6f9e')); } else { da([[c - .5, 0, z], [c + .5, 0, z], [c + .5, h, z], [c - .5, h, z]], '#c79a62'); net([[c - .5, 0, z], [c + .5, 0, z], [c + .5, h, z], [c - .5, h, z], [c - .5, 0, z], [c + .5, h, z]], '#8a6438', 4); } });
        const chay = !cho && !P.xong; datNguoi('ban', 2.95, 0, -(P.d1 - P.goc), true, '', chay); datNguoi('ban2', -2.95, 0, -(P.d2 - P.goc), true, '', chay); datNguoi('em', e.x, e.y, e.z, true, e.y > .02 ? 'mung' : '', chay);
      },
    };
    V.khung = (dt, P) => {
      if (bo || !V.w) return; tg += dt; chan += dt; const c = dich(P); if (!cam || cam[3] !== c[3] || mon === 'chay') cam = c; else { const m = 1 - Math.exp(-dt * 5); cam = cam.map((v, i) => (i === 3 ? v : v + (c[i] - v) * m)); }
      Object.values(nguoi).forEach((n) => { if (n.het > 0) n.het -= dt; }); g.lineCap = 'round'; VE[mon](P);
      if (no) { no.t += dt; if (no.t > .25) no = null; else { const p = chieu(no.x, no.y, no.z); g.strokeStyle = '#fff3c4'; g.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = i * .785, r = (.12 + no.t * 1.6) * no.r * p.s; g.beginPath(); g.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.lineTo(p.x + Math.cos(a) * r * 1.4, p.y + Math.sin(a) * r * 1.4); g.stroke(); } } }
      void kep; void tg; void chan;
    };
    V.thongTin = () => ({ muc: 0 }); V.bo = () => { bo = true; cv.remove(); Object.values(nguoi).forEach((n) => n.e.remove()); }; V.co(); return V;
  };
})(window);
