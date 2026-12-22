/* ============================================================
   js/arena/arena-cau-tranh.js — Sân cầu lông vẽ bằng tranh phối cảnh, cho máy không có WebGL hoặc quá chậm. Nạp khi cần từ arena-cau.js.
   Cùng cách gọi với EduSan3D.cau3: khung, danh, dien, voTay, no, rung, goc, chieu, co, bo. Người là tranh nhân vật có sẵn (arena-ban-art.js).
   ============================================================ */
(function (global) {
  'use strict';
  const K = global.EduArenaCauCore, B = global.EduArenaBan, kep = (v, a, b) => Math.max(a, Math.min(b, v));
  const MAU = { // trời, xa, đất, viền, thảm
    nha: ['#ecd7a6', '#5e8b7c', '#b98a58', '#2b5d7e', '#2f7a60'], san: ['#bfdcee', '#d9b776', '#c9bba4', '#8a4a35', '#33756a'],
    bien: ['#f0cfa0', '#2b7f8f', '#dfc08c', '#b5733a', '#c98f4e'], dinh: ['#18243c', '#5b3322', '#6d5a48', '#8d2f24', '#2c5f8c'],
  };
  const DANG = { dap: 'cao', tat: 'cao', bong: 'cao', nho: 'cao', nang: 'thap', luoi: 'thap', day: 'thap', giaocao: 'thap', giaongan: 'thap', lao: 'lao', thap: 'thap' };
  const VOT = '<svg class="cl-vot" viewBox="0 0 30 70" aria-hidden="true"><path d="M15 34v32" stroke="#33363b" stroke-width="3.500" stroke-linecap="round"/><ellipse cx="15" cy="18" rx="11" ry="15" fill="#ffffff66" stroke="MAU" stroke-width="3"/><path d="M8 8v20M15 4v28M22 8v20M5 13h20M4 20h22M7 27h16" stroke="#ffffff" stroke-width=".9"/></svg>';

  global.EduArenaCauTranh = async function (o) {
    const k = o.khung, cv = document.createElement('canvas'), g = cv.getContext('2d'), m = MAU[o.san] || MAU.nha; cv.className = 'cl-3d'; cv.setAttribute('aria-hidden', 'true'); k.prepend(cv);
    const nguoi = {}, tao = (id, look, mau) => { const e = document.createElement('div'); e.className = 'cl-nguoi' + (id === 'em' ? ' is-lung' : ''); e.innerHTML = B.svg(Object.assign({}, look, { tay: 'khong' }), { that: true, lat: id === 'em' }) + VOT.replace('MAU', mau); k.appendChild(e); nguoi[id] = { e, het: 0 }; };
    tao('ban', o.ban, '#2f6fa8'); tao('em', o.em, '#d2482f');
    const V = { w: 0, h: 0, ba: false, kieu: 'cho', cam: null, nguoi, muc: 0 }, cu = []; let no = null, bo = false;
    const dich = () => { const hep = V.w / V.h < 1; return V.kieu === 'hoi' ? [hep ? 0 : 1.6, hep ? 6.4 : 4.6, hep ? 13 : 11.6, hep ? 0 : 1.1, hep ? .32 : .32] : V.kieu === 'cho' ? [hep ? 0 : -1.5, 5.2, 12.6, 0, .38] : [0, hep ? 5.2 : 4.4, hep ? 12.6 : 10.8, 0, .32]; };
    /** Máy quay cúi xuống một góc cố định, luôn nhìn thẳng về phía lưới. */
    const chieu = (x, y, z) => { const c = V.cam, f = V.h * (V.w / V.h < 1 ? .95 : 1.42), cu2 = Math.cos(c[4]), si = Math.sin(c[4]), dy = y - c[1], dz = c[2] - z, s = Math.max(.3, dz * cu2 - dy * si), u = dy * cu2 + dz * si; return { x: V.w / 2 + (x - c[0] - c[3]) / s * f, y: V.h * .5 - u / s * f, s: f / s }; };
    V.chieu = (x, y, z) => { const p = chieu(x, y, z); return { x: p.x, y: p.y }; };
    V.co = () => { const w = k.clientWidth, h = k.clientHeight; if (!w || !h) return; V.w = w; V.h = h; cv.width = w; cv.height = h; V.cam = dich(); };
    V.goc = (x) => { V.kieu = x; if (V.w) V.cam = dich(); };
    V.danh = (ai, kieu) => { const n = nguoi[ai]; n.dang = DANG[kieu] || 'cao'; n.het = .42; }; V.dien = (ai, kieu, ms) => { nguoi[ai].dang = kieu === 'mung' ? 'mung' : 'buon'; nguoi[ai].het = (ms || 900) / 1000; };
    V.voTay = V.rung = () => {}; V.no = (x, y, z, r) => { no = { x, y, z, r, t: 0 }; };
    const da = (ds, mau) => { g.beginPath(); ds.forEach(([x, y, z], i) => { const p = chieu(x, y, z); g[i ? 'lineTo' : 'moveTo'](p.x, p.y); }); g.closePath(); g.fillStyle = mau; g.fill(); };
    const o4 = (x1, x2, z1, z2, mau) => da([[x1, 0, z1], [x2, 0, z1], [x2, 0, z2], [x1, 0, z2]], mau);
    const vong = (x, z, r, mau, day) => { const p = chieu(x, .02, z), q = chieu(x, .02, z - r), a = Math.abs(p.y - q.y); g.beginPath(); g.ellipse(p.x, p.y, r * p.s, Math.max(1, a), 0, 0, 6.29); if (day) { g.strokeStyle = mau; g.lineWidth = day; g.stroke(); } else { g.fillStyle = mau; g.fill(); } };
    function canh() {
      const w = V.w, h = V.h, ct = chieu(0, 0, -11).y; g.fillStyle = m[0]; g.fillRect(0, 0, w, h); g.fillStyle = m[1];
      if (o.san === 'bien') g.fillRect(0, ct - h * .09, w, h * .1); else da([[-11, 0, -11], [11, 0, -11], [11, o.san === 'nha' ? 1.5 : 2.6, -11], [-11, o.san === 'nha' ? 1.5 : 2.6, -11]], m[1]);
      if (o.san === 'san' || o.san === 'dinh') { da([[-12, 2.5, -10.6], [12, 2.5, -10.6], [10.6, 4.3, -11.6], [-10.6, 4.3, -11.6]], '#9c4f36'); for (let i = 0; i < 6; i++) da([[-9 + i * 3.4, 0, -10.9], [-7.8 + i * 3.4, 0, -10.9], [-7.8 + i * 3.4, 1.9, -10.9], [-9 + i * 3.4, 1.9, -10.9]], o.san === 'dinh' ? '#e8a94e' : '#3f7363'); }
      if (o.san === 'nha') for (let i = 0; i < 6; i++) da([[-9.4 + i * 3.4, 2.5, -10.9], [-7.4 + i * 3.4, 2.5, -10.9], [-7.4 + i * 3.4, 3.9, -10.9], [-9.4 + i * 3.4, 3.9, -10.9]], '#cfe6f2');
      g.fillStyle = m[2]; g.fillRect(0, ct, w, h - ct); const R = K.RONG, D = K.DAI, b = .035; o4(-R - .85, R + .85, -D - .95, Math.min(D + .95, 8), m[3]); o4(-R - .25, R + .25, -D - .25, D + .25, m[4]);
      [-1, 1].forEach((s) => { o4(s * R - b, s * R + b, -D, D, '#fff'); o4(-R, R, s * D - b, s * D + b, '#fff'); o4(-R, R, s * K.GIAO - b, s * K.GIAO + b, '#fff'); o4(-b, b, s * K.GIAO, s * D, '#fff'); });
    }
    function luoi() { const R = K.RONG + .25, L = K.LUOI; g.strokeStyle = 'rgba(28,34,38,.5)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= 48; i++) { const x = -R + i * 2 * R / 48, a = chieu(x, L, 0), b = chieu(x, L - .76, 0); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } for (let i = 1; i < 8; i++) { const a = chieu(-R, L - i * .095, 0), b = chieu(R, L - i * .095, 0); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke(); da([[-R, L, 0], [R, L, 0], [R, L - .07, 0], [-R, L - .07, 0]], '#fff'); [-1, 1].forEach((s) => da([[s * R - .03, 0, 0], [s * R + .03, 0, 0], [s * R + .03, L, 0], [s * R - .03, L, 0]], '#d5d9da')); }
    function datNguoi(id, s, dt) { const n = nguoi[id], p = chieu(s.x, s.y || 0, s.z), cao = 1.42 * p.s; if (n.het > 0) { n.het -= dt; if (n.het <= 0) n.dang = ''; } if (n.cu !== n.dang) { n.cu = n.dang; n.e.dataset.dang = n.dang || ''; } n.e.classList.toggle('is-di', Math.hypot(s.vx, s.vz) > .6); n.e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${(cao / 117).toFixed(3)}) translate(-50%,-100%)`; const b = chieu(s.x, 0, s.z); g.fillStyle = 'rgba(16,20,24,.3)'; g.beginPath(); g.ellipse(b.x, b.y, .3 * b.s, .1 * b.s, 0, 0, 6.29); g.fill(); }
    V.khung = (dt, P) => {
      if (bo || !V.w) return; canh(); const C = P.cau; let q = null;
      if (P.roi) { vong(P.roi.x, P.roi.z, .2, P.roi.ngoai ? '#ffffff' : '#ffd95a', 3); vong(P.roi.x, P.roi.z, .2 * (1 + kep(P.roi.t, 0, 1.6) * 1.7), P.roi.ngoai ? '#ffffff' : '#ffd95a', 2); }
      if (P.vong) { const c = P.vong.chat === 'dep' ? '#ffcf3a' : '#ffffff'; vong(P.em.x, P.em.z, .62, c, 3); vong(P.em.x, P.em.z, .62 * Math.max(.72, 1 + P.vong.con * 2.1), c, 4); }
      datNguoi('ban', P.ban, dt); const veCau = () => { if (!C.hien) { cu.length = 0; return; } q = chieu(C.x, C.y, C.z); g.fillStyle = 'rgba(16,20,24,.35)'; const b = chieu(C.x, 0, C.z); g.beginPath(); g.ellipse(b.x, b.y, .1 * b.s, .04 * b.s, 0, 0, 6.29); g.fill(); if (C.bay) cu.unshift([q.x, q.y]); else cu.length = 0; if (cu.length > 12) cu.length = 12; g.fillStyle = C.manh ? '#ffb52e' : 'rgba(255,255,255,.65)'; cu.forEach((p, i) => { g.beginPath(); g.arc(p[0], p[1], .045 * q.s * (1 - i / 12), 0, 6.29); g.fill(); }); g.fillStyle = '#fff'; g.strokeStyle = '#3a4048'; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x, q.y, Math.max(5, .085 * q.s), 0, 6.29); g.fill(); g.stroke(); };
      if (C.z < 0) { veCau(); luoi(); } else { luoi(); veCau(); } datNguoi('em', P.em, dt);
      if (no) { no.t += dt; if (no.t > .25) no = null; else { const p = chieu(no.x, no.y, no.z); g.strokeStyle = '#fff3c4'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * .785, r = (.12 + no.t * 1.6) * no.r * p.s; g.beginPath(); g.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.lineTo(p.x + Math.cos(a) * r * 1.4, p.y + Math.sin(a) * r * 1.4); g.stroke(); } } }
    };
    V.thongTin = () => ({ muc: 0 }); V.bo = () => { bo = true; cv.remove(); Object.values(nguoi).forEach((n) => n.e.remove()); }; V.co(); return V;
  };
})(window);
