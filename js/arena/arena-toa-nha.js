/* ============================================================
   js/arena/arena-toa-nha.js — Tham quan toà nhà học 4 tầng: tự đi, xoay máy đủ vòng, thang bộ, thang máy, sơ đồ tầng, chỉ đường, sơ đồ chỗ ngồi, xem thiết bị.
     EduArenaToaNha.mo({ phong, xong })   phong: mã phòng muốn tới ngay (vd '3a'); xong(): gọi khi em về sân trường
   Mặt bằng và tìm đường: arena-toa-nha-core.js. Hình: san3d/s3-toa-nha.js, nạp khi mở. Máy không vẽ được 3D thì dùng sơ đồ phẳng, vẫn xem được mọi phòng.
   Lưu trên máy em (profile.toaNha): chỗ ngồi, kiểu xếp bàn, phòng đã tới. 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduArena && global.EduArena.api, K = global.EduToaNha, BC = global.EduArenaBanCore; if (!A || !K || !BC) return;
  const esc = A.esc, PI = Math.PI, kep = (v, a, b) => Math.max(a, Math.min(b, v)), goc = (a) => Math.atan2(Math.sin(a), Math.cos(a)), H = K.H;
  const reduced = () => { try { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }, chamTay = () => global.matchMedia('(pointer: coarse)').matches, hep = () => global.innerWidth < 760;
  const VONG = ['sanh', 'cantin', 'nhaan', 'thuvien', 'thethao', '3a', 'ngoaingu', 'tin1', 'stem', 'khoahoc', 'hoitruong', 'vuon'];
  const BAN = [{ lon: 'chunhiem' }, { look: 'xoan.c.hoodie' }, { look: 'dinh.b.dongphuc' }, { look: 'bob.d.vay' }];
  let d = null, G = null, luot = 0;
  const $ = (t) => d.querySelector(`[data-tn-${t}]`);
  const luu = () => { const p = A.profile(); if (!p.toaNha || typeof p.toaNha !== 'object') p.toaNha = {}; const x = p.toaNha; if (!Array.isArray(x.da)) x.da = []; if (!x.xep || typeof x.xep !== 'object') x.xep = {}; return x; };

  // ── Khung ──
  const khungHtml = () => `<div class="tn-canh" data-tn-canh></div>
    <div class="tn-dau"><div class="tn-o" data-tn-o role="status" aria-live="polite"></div><div class="tn-nho-bd" data-tn-nho aria-hidden="true"></div></div>
    <div class="tn-goc"><button type="button" data-lam="sodo" aria-keyshortcuts="M">Sơ đồ <kbd>M</kbd></button><button type="button" class="is-ra" data-lam="thoat">Về sân trường</button></div>
    <div class="tn-may" role="group" aria-label="Góc nhìn"><button type="button" data-lam="tren" aria-pressed="false" aria-keyshortcuts="V">Nhìn từ trên <kbd>V</kbd></button><button type="button" data-lam="gan" aria-label="Lại gần">+</button><button type="button" data-lam="xa" aria-label="Lùi ra">−</button></div>
    <p class="tn-duong" data-tn-duong hidden></p>
    <div class="tn-viec" data-tn-viec><button type="button" class="is-chinh" data-lam="viec" data-tn-nut hidden></button><button type="button" data-lam="ra" data-tn-ra hidden>Ra khỏi phòng <kbd>R</kbd></button></div>
    <div class="tn-dia" data-tn-dia hidden aria-hidden="true"><i></i></div>
    <p class="tn-meo" data-tn-meo></p>
    <section class="tn-the" data-tn-the hidden></section>
    <section class="tn-bang" data-tn-bang hidden aria-label="Sơ đồ toà nhà"></section>
    <p class="tn-tai" data-tn-tai><span>Đang mở cửa toà nhà</span><i><b></b></i></p>`;
  function mo(o) {
    if (G) dongNgay();
    if (!d) {
      d = document.createElement('dialog'); d.id = 'arToaNha'; d.className = 'tn'; d.setAttribute('aria-label', 'Tham quan toà nhà học'); document.body.appendChild(d);
      d.addEventListener('cancel', (e) => { e.preventDefault(); lui(); }); d.addEventListener('click', bam); d.addEventListener('pointerdown', xuong); d.addEventListener('pointermove', keo); ['pointerup', 'pointercancel'].forEach((t) => d.addEventListener(t, nhac)); d.addEventListener('wheel', lan, { passive: false }); d.addEventListener('input', (e) => { if (e.target.matches('[data-tn-tim]')) veTim(e.target.value); });
      d.addEventListener('contextmenu', (e) => { if (!e.target.closest('input')) e.preventDefault(); });
    }
    d.className = 'tn'; d.innerHTML = khungHtml(); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); document.documentElement.classList.add('tq-mo');
    const L = luu(); Object.keys(L.xep).forEach((id) => { if (!K.datXep(id, L.xep[id])) delete L.xep[id]; });
    G = { xong: (o && o.xong) || null, V: null, phim: new Set(), tay: null, keo: null, ngon: new Map(), raf: 0, t0: 0, viec: null, dan: null, buoc: [], tm: null, vong: -1, sd: { tang: 1, chon: '' }, trang: {}, tuKeo: 9, dem: 0, chay: false, muonTren: false,
      P: { x: 0, z: 15.2, y: 0, q: PI, v: 0, cho: K.SAN, ngoi: null, trongMay: false, may: { y: 0, cua: 0, huong: 0 }, ban: BAN.map(() => ({ x: 0, z: 0, tang: 0, q: 0, v: 0, ds: null, nghi: 0 })), ngayQ: true } };
    const ph = o && K.phong(o.phong); if (ph) { const c = K.truocCua(ph.id); Object.assign(G.P, { x: c.x, z: c.z, y: (c.tang - 1) * H, q: ph.ben === 'N' ? 0 : ph.ben === 'D' ? PI / 2 : PI }); G.P.may.y = G.P.y; }
    capNhatCho(true); dung(); G.raf = requestAnimationFrame(chay); d.focus();
    return true;
  }
  function dongNgay() { if (!G) return null; cancelAnimationFrame(G.raf); if (G.V) G.V.bo(); const x = G; G = null; luot++; if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } d.innerHTML = ''; document.documentElement.classList.remove('tq-mo'); return x; }
  function dong() { const x = dongNgay(); if (x && x.xong) x.xong(); }
  /** Esc: đóng lớp trên cùng trước, hết lớp thì về sân trường. */
  function lui() { if (!G) return; if (!$('the').hidden) dongThe(); else if (!$('bang').hidden && !G.phang) dongBang(); else if (G.dan || G.buoc.length) thoiDi(); else dong(); }

  function dung() {
    const me = G, so = ++luot, SAN = global.EduArenaSan, ba = SAN && SAN.co3D && SAN.co3D(); if (!ba) { phang(); return; }
    const thanh = (v) => { const b = d.querySelector('.tn-tai b'); if (b) b.style.width = Math.round(v * 100) + '%'; };
    SAN.tai3D(['nen', 'nguoi', 'toa-nha']).then((S3) => (G === me && so === luot ? S3.toaNha({ khung: $('canh'), canh: SAN.canhNay ? SAN.canhNay() : null, em: BC.lookOf(A.profile(), A.nickName()), ban: BAN.map((b) => (b.lon ? b : { look: BC.norm(b.look) })), tien: thanh, yen: reduced(), cham: () => { if (G === me && so === luot) phang(); } }) : null))
      .then((V) => { if (!V) return; if (G !== me || so !== luot) { V.bo(); return; } G.V = V; V.yaw = G.P.q + PI; $('tai').hidden = true; $('dia').hidden = !chamTay(); meo(); datCham(); thaBan(); veNho(); const L = luu(); if (!L.da.length) G.hienMeo = 14; })
      .catch((e) => { console.warn('[Toà nhà]', e && e.message); if (G === me && so === luot) phang(); });
  }
  const meo = () => { const m = $('meo'); m.innerHTML = chamTay() ? 'Đĩa bên trái: đi. Kéo cảnh: xoay. Hai ngón: lại gần, lùi ra. Chạm sàn: đi tới đó.' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> hoặc mũi tên: đi. Kéo chuột: xoay. Lăn chuột: gần, xa. Bấm sàn: đi tới đó.'; m.hidden = false; G.hienMeo = 9; };
  /** Máy không vẽ được 3D: sơ đồ phẳng chiếm cả màn, bấm phòng là tới. */
  function phang() { if (G.V) { G.V.bo(); G.V = null; } G.phang = true; d.classList.add('is-phang'); $('tai').hidden = $('meo').hidden = true; $('dia').hidden = true; moBang(G.P.cho.id !== 'san' ? G.P.cho.id : 'sanh'); }

  // ── Chỗ đang đứng ──
  function capNhatCho(ngay) {
    const P = G.P, c = K.oDau(P.x, P.z, P.y); if (!ngay && c.id === P.cho.id && c.tang === P.cho.tang) return; const tangCu = P.cho.tang, cu = P.cho; P.cho = c;
    const L = luu(), moi = K.phong(c.id) && !L.da.includes(c.id); if (moi) { L.da.push(c.id); A.save(); }
    const o = $('o'); o.innerHTML = `<b>Tầng ${c.tang}</b><span>${esc(c.ten.replace(/ tầng \d$/, ''))}</span>`; const tr = K.phong(c.id) && !c.ho; $('ra').hidden = !tr; if (G.V && tangCu !== c.tang) { thaBan(); if (G.dan) tinhDan(); veNho(); }
    if (G.V && (ngay || cu.id !== c.id)) { datCham(); if (K.phong(c.id) && !ngay && !G.buoc.length && G.vong < 0) baoPhong(c); }
    if (!$('bang').hidden && !G.phang) veEm();
  }
  function baoPhong(c) { const m = $('meo'); m.textContent = c.chu; m.hidden = false; G.hienMeo = 6; }
  const datCham = () => { if (!G.V) return; const c = G.P.cho; G.tb = K.phong(c.id) ? K.thietBi(c.id) : []; G.ghe = K.phong(c.id) ? K.ghe(c.id) : []; G.V.datCham(G.tb, c.tang); };
  /** Bốn người trong tầng: đi lại giữa các phòng, tới nơi thì nói chuyện, vẫy tay. */
  function thaBan() { const t = G.P.cho.tang, ds = K.cuaTang(t).filter((p) => p.loai !== 'wc'); G.P.ban.forEach((b, i) => { const p = ds[(i * 3 + 1) % ds.length], c = K.truocCua(p.id, i % 2 === 1); Object.assign(b, { x: c.x, z: c.z, tang: t, v: 0, ds: null, nghi: .4 + i * .7, q: i * 1.7 }); }); }
  function buocBan(dt) {
    const P = G.P; P.ban.forEach((b, i) => {
      if (!b.tang) return; if (b.ds) { const [x, z] = b.ds[b.i], dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz), gan = Math.hypot(P.x - b.x, P.z - b.z) < .9 && dx * (P.x - b.x) + dz * (P.z - b.z) > 0; b.v += ((gan ? 0 : 1.35) - b.v) * Math.min(1, dt * 6); if (l < .12) { if (++b.i >= b.ds.length) { b.ds = null; b.v = 0; b.nghi = 1.8 + (i * 7 + G.dem) % 3; if (G.V) G.V.ban[i].dien(['noi', 'vay', 'noi', 'mung'][(i + G.dem++) % 4], 1700); } return; } b.x += dx / l * b.v * dt; b.z += dz / l * b.v * dt; b.q = Math.atan2(dx, dz); return; }
      b.v = 0; b.nghi -= dt; if (b.nghi > 0) return; const ds = K.cuaTang(b.tang).filter((p) => p.loai !== 'wc'), p = ds[Math.floor(Math.random() * ds.length)], c = K.truocCua(p.id, Math.random() < .3); b.ds = K.trongTang(b.tang, b.x, b.z, c.x, c.z); b.i = 1; b.nghi = 1; if (!b.ds || b.ds.length < 2) b.ds = null;
    });
  }

  // ── Đi lại ──
  const toi = () => ({ x: G.P.x, z: G.P.z, tang: K.tangCua(G.P.y) });
  const trenThang = () => G.P.cho.id === 'thang' && G.P.z < K.THANG.chan;
  function dungDay() { const P = G.P; if (!P.ngoi) return; P.ngoi = null; const g = K.gan(K.tangCua(P.y), P.x, P.z); if (g) { P.x = g[0]; P.z = g[1]; } }
  function thoiDi() { G.buoc = []; G.dan = null; G.vong = -1; if (G.V) G.V.datDuong(null); $('duong').hidden = true; }
  /** Đổi đường tìm được thành các bước tự đi. */
  function lapBuoc(kq, cb) { const r = []; kq.doan.forEach((s) => { r.push({ k: 'di', ds: s.ds.slice(1) }); if (s.roi === 'may') r.push({ k: 'may', den: s.den }); else if (s.roi) r.push({ k: 'di', ds: K.buocThang(s.roi === 'len'), thang: 1 }); }); r.push({ k: 'cb', cb }); return r; }
  function tinhDan() { const D = G.dan; if (!D || G.P.trongMay || trenThang()) return; D.kq = K.duong(toi(), D, D.cach); D.x0 = G.P.x; D.z0 = G.P.z; D.luc = 0; veDan(); }
  function veDan() {
    const D = G.dan, el = $('duong'); if (!D || !D.kq) { el.hidden = true; if (G.V) G.V.datDuong(null); return; } const s = D.kq.doan[0], t = K.tangCua(G.P.y); if (G.V) G.V.datDuong(s.ds, s.tang, s.ds[s.ds.length - 1]);
    const ke = s.roi === 'may' ? `Tới thang máy, bấm tầng ${s.den}` : s.roi === 'len' ? 'Tới thang bộ, đi lên' : s.roi === 'xuong' ? 'Tới thang bộ, đi xuống' : 'Theo vạch cam'; el.innerHTML = `<span><b>${esc(D.ten)}${D.tang !== t ? `, tầng ${D.tang}` : ''}</b>${ke}. Còn ${Math.max(1, Math.round(D.kq.dai))} mét</span><button type="button" data-lam="thoidi">Thôi</button>`; el.hidden = false; if (hep()) $('meo').hidden = true;
  }
  /** Tới một chỗ. tu: true thì tự đi, false thì chỉ vẽ đường cho em đi. */
  function toiCho(den, ten, tu, cach, cb) {
    if (G.P.trongMay) return false; dungDay(); if (trenThang()) { G.P.y = Math.round(G.P.y / H) * H; const g = [-2.8, -2.55]; G.P.x = g[0]; G.P.z = g[1]; }
    const kq = K.duong(toi(), den, cach); if (!kq) { A.toast('Chưa tìm được đường tới đó.'); return false; } G.dan = Object.assign({ ten, cach: kq.cach, kq, luc: 0, x0: G.P.x, z0: G.P.z }, den); G.buoc = tu ? lapBuoc(kq, cb) : []; veDan(); return true;
  }
  function toiPhong(id, tu, cach) {
    const p = K.phong(id), c = id === 'san' ? K.truocCua('san') : K.truocCua(id); if (!c) return; const ten = p ? p.ten : 'Sân trước toà nhà';
    if (G.phang) { Object.assign(G.P, { x: c.x, z: c.z, y: (c.tang - 1) * H }); capNhatCho(); moBang(id); return; }
    if (toiCho(c, ten, tu, cach, () => toiNoi(p))) { dongThe(); if (hep()) dongBang(); if (chamTay() || hep()) $('meo').hidden = true; d.focus(); }
  }
  function toiNoi(p) { thoiDanGiuVong(); if (p) { A.sfx('sparkle'); if (G.vong >= 0) theVong(); else baoPhong(p); } }
  const thoiDanGiuVong = () => { const v = G.vong; thoiDi(); G.vong = v; };
  function vaoMay(den) { const P = G.P, t = K.tangCua(P.y); if (P.trongMay || G.tm) return; dungDay(); dongThe(); if (den === t) return; G.tm = { pha: Math.abs(P.may.y - P.y) > .02 ? 'goi' : 'mo', den, t: 0 }; G.P.v = 0; }
  /** Thang máy: gọi tới, mở cửa, em bước vào, đóng cửa, chạy, mở cửa, em bước ra. */
  function buocMay(dt) {
    const m = G.tm, P = G.P, M = P.may; if (!m) { M.cua += (0 - M.cua) * Math.min(1, dt * 4); M.huong = 0; return false; } m.t += dt;
    const nang = (y) => { const e = y - M.y, v = Math.min(3.2, Math.max(.5, Math.abs(e) * 2.2)); M.huong = Math.sign(e); if (Math.abs(e) <= v * dt) { M.y = y; M.huong = 0; return true; } M.y += Math.sign(e) * v * dt; return false; }, sang = (p) => { m.pha = p; m.t = 0; };
    const buoc = (z) => { const e = z - P.z; P.q = e < 0 ? PI : 0; P.v = 1.7; P.x += (K.MAY.x - P.x) * Math.min(1, dt * 6); if (Math.abs(e) <= 1.7 * dt) { P.z = z; P.v = 0; return true; } P.z += Math.sign(e) * 1.7 * dt; return false; };
    if (m.pha === 'goi') { P.v = 0; if (nang(P.y)) sang('mo'); } else if (m.pha === 'mo') { P.v = 0; if (m.t < dt * 1.5) A.sfx('click'); M.cua = Math.min(1, M.cua + dt * 1.8); if (M.cua >= 1) sang('vao'); } else if (m.pha === 'vao') { if (P.z < -1.6) P.trongMay = true; if (buoc(K.MAY.z)) { P.trongMay = true; P.q = 0; sang('dong'); } }
    else if (m.pha === 'dong') { M.cua = Math.max(0, M.cua - dt * 1.8); if (M.cua <= 0) sang('chay'); } else if (m.pha === 'chay') { const x = nang((m.den - 1) * H); P.y = M.y; if (x) { P.y = M.y; A.sfx('match'); sang('mo2'); } } else if (m.pha === 'mo2') { M.cua = Math.min(1, M.cua + dt * 1.8); if (M.cua >= 1) sang('ra'); } else if (m.pha === 'ra') { if (P.z > -1.75) P.trongMay = false; if (buoc(K.CHO_MAY[1])) { P.trongMay = false; G.tm = null; capNhatCho(); if (G.dan && !G.buoc.length) tinhDan(); return false; } }
    return true;
  }
  function theoBuoc(dt) {
    const P = G.P, b = G.buoc[0]; if (!b) return false; if (b.k === 'cb') { G.buoc.shift(); P.v = 0; if (b.cb) b.cb(); else thoiDi(); return true; } if (b.k === 'may') { G.buoc.shift(); vaoMay(b.den); return true; }
    if (!b.ds.length) { G.buoc.shift(); if (G.dan && !G.P.trongMay) G.dan.luc = 9; return true; } const [x, z] = b.ds[0], dx = x - P.x, dz = z - P.z, l = Math.hypot(dx, dz); if (l < .14) { b.ds.shift(); b.ket = 0; return true; }
    const v = b.thang ? 2.1 : 3.1, n = Math.min(l, v * dt), di = K.di(P, dx / l * n, dz / l * n); P.v += (v - P.v) * Math.min(1, dt * 8); P.q = Math.atan2(dx, dz); b.ket = di < n * .3 ? (b.ket || 0) + dt : 0; if (b.ket > 1.2) { const D = G.dan; if (D && !b.lai) { b.lai = 1; D.kq = K.duong(toi(), D, D.cach); if (D.kq) { const cb = G.buoc[G.buoc.length - 1].cb; G.buoc = lapBuoc(D.kq, cb); G.buoc[0].lai = 1; } } else { G.buoc = []; P.v = 0; } } return true;
  }
  function buoc(dt) {
    const P = G.P, V = G.V; if (buocMay(dt)) { if (P.trongMay) { const e = goc(0 - V.yaw); V.yaw += e * Math.min(1, dt * 4); } return; }
    let x = 0, z = 0; const f = G.phim; if (f.has('L')) x--; if (f.has('R')) x++; if (f.has('U')) z--; if (f.has('D')) z++; if (G.tay) { x = G.tay.x; z = G.tay.y; } const l = Math.hypot(x, z); G.tuKeo += dt;
    if (f.has('Q')) { V.yaw += dt * 1.9; G.tuKeo = 0; } if (f.has('E')) { V.yaw -= dt * 1.9; G.tuKeo = 0; }
    if ((l > .12 || G.buoc.length || G.tuKeo < .1) && V.mo > .001) V.mo = Math.min(V.mo, .5);
    if (l > .12) {
      if (G.buoc.length) { G.buoc = []; if (G.vong >= 0) G.vong = -1; } dungDay(); const m = Math.min(1, l), v = (G.chay || (G.tay && l > .95) ? 4.1 : 2.4) * (trenThang() ? .7 : 1) * m, s = Math.sin(V.yaw), c = Math.cos(V.yaw), dx = (x * c + z * s) / l, dz = (-x * s + z * c) / l, di = K.di(P, dx * v * dt, dz * v * dt); P.q = Math.atan2(dx, dz); P.v += ((di / Math.max(dt, .001) > .3 ? v : .3) - P.v) * Math.min(1, dt * 10);
      if (G.tuKeo > .9) { const e = goc(P.q + PI - V.yaw); if (Math.abs(e) < 2.3) V.yaw += e * Math.min(1, dt * 1.15); } /* máy quay theo sau lưng, trừ lúc em đi lùi */
    } else if (theoBuoc(dt)) { if (G.tuKeo > 1.4) { const e = goc(P.q + PI - V.yaw); V.yaw += e * Math.min(1, dt * 2.4); } } else { P.v += (0 - P.v) * Math.min(1, dt * 12); if (P.v < .05) P.v = 0; if (P.ngoi && G.tuKeo > 1.2) V.yaw += goc(P.q + PI - V.yaw) * Math.min(1, dt * 2.6); }
  }

  // ── Việc làm được ở chỗ đang đứng ──
  function timViec() {
    const P = G.P, t = K.tangCua(P.y); if (P.trongMay || G.tm || G.buoc.length) return null; if (P.ngoi) return { k: 'dung', chu: 'Đứng dậy' };
    if (P.z > K.SAU + 7.4) return { k: 'thoat', chu: 'Ra sân trường' };
    if (Math.hypot(P.x - K.CHO_MAY[0], P.z - K.CHO_MAY[1]) < .95) return { k: 'may', chu: 'Vào thang máy' };
    let tot = null, bd = 1.05; (G.tb || []).forEach((x) => { const l = Math.min(Math.hypot(P.x - x.dx, P.z - x.dz), Math.hypot(P.x - x.x, P.z - x.z) - .2) + (x.y > 2.4 ? .45 : 0); if (l < bd) { bd = l; tot = { k: 'tb', tb: x, chu: `Xem ${x.ten.charAt(0).toLowerCase() + x.ten.slice(1)}` }; } }); (G.ghe || []).forEach((g) => { const l = Math.hypot(P.x - g.x, P.z - g.z) + .15; if (l < Math.min(bd, .75)) { bd = l; tot = { k: 'ngoi', ghe: g, chu: `Ngồi chỗ số ${g.so}` }; } }); void t; return tot;
  }
  function lamViec() { const v = G.viec; if (!v) return; A.sfx('click'); if (v.k === 'may') theMay(); else if (v.k === 'tb') theTB(v.tb); else if (v.k === 'ngoi') ngoi(v.ghe); else if (v.k === 'dung') dungDay(); else if (v.k === 'thoat') dong(); }
  function ngoi(g) { const P = G.P; P.x = g.x; P.z = g.z; P.q = g.q; P.v = 0; P.ngoi = g; }
  function raPhong() { const p = K.phong(G.P.cho.id); if (!p || p.ho) return; const c = K.truocCua(p.id, true); if (p.cua.length > 1) { /* phòng nhiều cửa: ra cửa gần nhất */ let bd = 1e9; p.cua.forEach((u) => { const [x, z] = K.raNgoai(p, u, -.9); const l = Math.hypot(x - G.P.x, z - G.P.z); if (l < bd) { bd = l; c.x = x; c.z = z; } }); } dongThe(); toiCho(c, 'Lối ra', true, '', () => thoiDi()); }

  // ── Thẻ nhỏ: thiết bị, thang máy, chặng tham quan ──
  function the(html, cls) { const e = $('the'); e.className = 'tn-the ' + (cls || ''); e.innerHTML = html; e.hidden = false; $('viec').hidden = true; const b = e.querySelector('.is-chinh, button'); if (b) b.focus({ preventScroll: true }); return e; }
  function dongThe() { const e = $('the'); if (e.hidden) return; const trong = e.contains(document.activeElement); e.hidden = true; e.innerHTML = ''; $('viec').hidden = false; if (trong) d.focus(); }
  const nutDong = '<button type="button" class="tn-x" data-lam="dongthe" aria-label="Đóng">Đóng</button>';
  function theTB(t) { G.tbNay = t; if (G.P && G.V) { G.P.q = Math.atan2(t.x - G.P.x, t.z - G.P.z); } the(`<h2>${esc(t.ten)}</h2><p class="tn-nhom">${esc(t.nhom)}</p><p>${esc(t.chu)}</p><div class="tn-hang">${t.thu && G.V ? `<button type="button" class="is-chinh" data-lam="thu">${esc(t.thu)}</button>` : ''}${nutDong}</div>`); }
  function thu() {
    const t = G.tbNay, V = G.V; if (!t || !V) return; if (t.k === 'bangTin') { dongThe(); moBang(); return; } if (t.k === 'bangTT') { G.trang[t.ph] = (G.trang[t.ph] || 0) + 1; V.sangTrang(t.ph, G.trang[t.ph]); A.sfx('flip'); return; }
    if (t.k === 'robot' || t.k === 'saBan') { V.chayRobot(t.mon, G.P.cho.tang); A.sfx('go'); } else if (t.k === 'mayIn3D') { V.in3D(t.mon, G.P.cho.tang); A.sfx('click'); } else { A.sfx({ loa: 'win', dan: 'sparkle', trong: 'boom', trongDoi: 'boom' }[t.k] || 'click'); }
  }
  function theMay() { const t = K.tangCua(G.P.y), y = [4, 3, 2, 1]; the(`<h2>Thang máy</h2><p>Em đang ở tầng ${t}. Chọn tầng muốn tới.</p><div class="tn-tang-may">${y.map((i) => `<button type="button" data-tang-may="${i}" ${i === t ? 'disabled' : ''}><b>${i}</b><span>${esc(K.cuaTang(i).filter((p) => !p.ho && p.loai !== 'wc').slice(0, 5).map((p) => p.gon).join(', '))}</span></button>`).join('')}</div><div class="tn-hang">${nutDong}</div>`, 'is-may'); }
  function theVong() { const p = K.phong(VONG[G.vong]), cuoi = G.vong >= VONG.length - 1; the(`<p class="tn-nhom">Chặng ${G.vong + 1}/${VONG.length}, tầng ${p.tang}</p><h2>${esc(p.ten)}</h2><p>${esc(p.chu)}</p><div class="tn-hang"><button type="button" class="is-chinh" data-lam="vongtiep">${cuoi ? 'Xong' : `Đi tiếp tới ${esc(K.phong(VONG[G.vong + 1]).gon)}`}</button><button type="button" data-lam="vongthoi">Dừng ở đây</button></div>`); }
  function vongTiep() { G.vong++; if (G.vong >= VONG.length) { G.vong = -1; dongThe(); thoiDi(); A.toast('Em đã đi hết một vòng toà nhà.'); return; } const v = G.vong; dongBang(); toiPhong(VONG[v], true); G.vong = v; }

  // ── Bảng sơ đồ ──
  function moBang(id) { const c = G.P.cho; G.sd.chon = id || (K.phong(c.id) ? c.id : ''); G.sd.tang = id && K.phong(id) ? K.phong(id).tang : c.tang; dongThe(); const b = $('bang'); b.hidden = false; d.classList.add('co-bang'); veBang(); if (G.V && !hep()) G.V.co(); const f = b.querySelector('[aria-selected="true"]'); if (f) f.focus({ preventScroll: true }); }
  function dongBang() { if (G.phang) return; const b = $('bang'); if (b.hidden) return; b.hidden = true; b.innerHTML = ''; d.classList.remove('co-bang'); if (G.V) G.V.co(); d.focus(); }
  const emSd = () => (K.tangCua(G.P.y) === G.sd.tang ? { x: G.P.x, z: G.P.z, q: G.P.q } : null);
  function veBang() {
    const s = G.sd, L = luu(), n = K.PHONG.length; $('bang').innerHTML = `<div class="tn-bd-dau"><h2>Sơ đồ toà nhà</h2><button type="button" data-lam="${G.phang ? 'thoat' : 'dongbang'}">${G.phang ? 'Về sân trường' : 'Đóng'}</button></div>
      <label class="tn-tim">Tìm phòng<input type="search" data-tn-tim placeholder="vd: can tin, 5A, y tế" autocomplete="off"></label><div class="tn-kq" data-tn-kq hidden></div>
      <div class="tn-tab" role="tablist" aria-label="Chọn tầng">${[1, 2, 3, 4].map((t) => `<button type="button" role="tab" aria-selected="${t === s.tang}" data-tang="${t}">Tầng ${t}</button>`).join('')}</div>
      <div class="tn-cuon" tabindex="0" role="group" aria-label="Sơ đồ tầng ${s.tang}, cuộn ngang được">${K.svg(s.tang, { em: emSd(), chon: s.chon, duong: G.dan && G.dan.kq })}</div>
      <div class="tn-ds">${K.cuaTang(s.tang).filter((p) => p.loai !== 'wc').map((p) => `<button type="button" data-ph="${p.id}" aria-pressed="${p.id === s.chon}" style="--m:${p.mau}">${esc(p.gon)}</button>`).join('')}</div>
      <div data-tn-ruot></div><p class="tn-da">Em đã tới ${L.da.filter((x) => K.phong(x)).length}/${n} phòng.${G.phang ? ' Máy này xem bằng sơ đồ phẳng.' : ''} ${G.phang ? '' : '<button type="button" data-lam="vong">Dẫn em đi một vòng</button>'}</p>`; vePhong();
  }
  function veEm() { const c = $('bang').querySelector('.tn-cuon'); if (c) c.innerHTML = K.svg(G.sd.tang, { em: emSd(), chon: G.sd.chon, duong: G.dan && G.dan.kq }); }
  function veTim(chu) { const k = $('kq'), ds = chu.trim() ? K.tim(chu).slice(0, 8) : []; k.hidden = !chu.trim(); k.innerHTML = ds.length ? ds.map((p) => `<button type="button" data-ph="${p.id}">${esc(p.ten)}<small>Tầng ${p.tang}</small></button>`).join('') : '<p>Không có phòng tên này.</p>'; }
  function vePhong() {
    const e = $('ruot'), p = K.phong(G.sd.chon); if (!e) return; if (!p) { e.innerHTML = '<p class="tn-goi-y">Bấm vào một phòng để xem và tìm đường tới đó.</p>'; return; }
    const L = luu(), day = G.P.cho.id === p.id, khac = p.tang !== K.tangCua(G.P.y), tb = K.thietBi(p.id), gh = K.ghe(p.id), cho = L.ghe && L.ghe.ph === p.id ? L.ghe.so : 0, cach = G.sd.cach || (Math.abs(p.tang - K.tangCua(G.P.y)) > 1 ? 'may' : 'bo');
    e.innerHTML = `<div class="tn-phong" style="--m:${p.mau}"><h3>${esc(p.ten)}</h3><p>${esc(p.chu)}</p>${day && !G.phang ? '<p class="tn-day">Em đang ở đây.</p>' : ''}
      ${khac && !G.phang ? `<div class="tn-cach" role="radiogroup" aria-label="Lên bằng gì">${[['bo', 'Thang bộ'], ['may', 'Thang máy']].map(([k, t]) => `<button type="button" role="radio" aria-checked="${cach === k}" data-cach="${k}">${t}</button>`).join('')}</div>` : ''}
      <div class="tn-hang">${G.phang ? (day ? '' : `<button type="button" class="is-chinh" data-di="${p.id}">Tới phòng này</button>`) : day ? '<button type="button" data-lam="ra2">Chỉ lối ra</button>' : `<button type="button" class="is-chinh" data-di="${p.id}">Đưa em tới</button><button type="button" data-chi="${p.id}">Chỉ đường, em tự đi</button>`}</div>
      ${gh.length ? `<h4>Sơ đồ chỗ ngồi, ${gh.length} chỗ</h4>${p.loai === 'lop' ? `<div class="tn-cach" role="radiogroup" aria-label="Kiểu xếp bàn">${Object.keys(K.KIEU).map((k) => `<button type="button" role="radio" aria-checked="${K.kieuXep(p.id) === k}" data-xep="${k}">${K.KIEU[k]}</button>`).join('')}</div>` : ''}${K.svgLop(p.id, cho)}<p class="tn-goi-y" data-tn-ghe role="status">${cho ? `Chỗ của em: số ${cho}. Bấm số khác để đổi.` : 'Bấm vào một số để chọn chỗ của em.'}</p>` : ''}
      ${tb.length ? `<h4>Có gì trong phòng</h4><div class="tn-tb">${tb.map((t) => `<button type="button" data-tb="${t.id}"><b>${esc(t.ten)}</b><small>${esc(t.nhom)}</small></button>`).join('')}</div>` : ''}</div>`;
  }
  function chonGhe(so) {
    const p = K.phong(G.sd.chon), g = p && K.ghe(p.id)[so - 1]; if (!g) return; const L = luu(); L.ghe = { ph: p.id, so }; A.save(); A.sfx('click'); vePhong(); const el = $('ruot').querySelector(`[data-ghe="${so}"]`); if (el) el.focus({ preventScroll: true });
    if (G.phang) return; if (toiCho({ x: g.x, z: g.z, tang: p.tang }, `Chỗ số ${so}, ${p.ten}`, true, G.sd.cach, () => { thoiDi(); ngoi(g); })) { if (hep()) dongBang(); else $('ghe').textContent = `Đang tới chỗ số ${so}.`; }
  }
  function xepBan(k) { const p = K.phong(G.sd.chon); if (!p || !K.datXep(p.id, k)) return; const L = luu(); L.xep[p.id] = k; if (L.ghe && L.ghe.ph === p.id && L.ghe.so > K.ghe(p.id).length) delete L.ghe; A.save(); dungDay(); if (G.V) { G.V.xepBan(p.id); if (G.P.cho.id === p.id) { const g = K.gan(p.tang, G.P.x, G.P.z); if (g) { G.P.x = g[0]; G.P.z = g[1]; } datCham(); } } vePhong(); const el = $('ruot').querySelector(`[data-xep="${k}"]`); if (el) el.focus({ preventScroll: true }); }

  // ── Bản đồ nhỏ ở góc (màn rộng) ──
  function veNho() { const e = $('nho'); if (!e || hep()) return; e.innerHTML = K.svg(G.P.cho.tang, { nho: true, em: { x: 0, z: 0, q: 0 }, duong: G.dan && G.dan.kq }); G.emNho = e.querySelector('.tn-em'); }
  function dongNho() { if (G.emNho) { const P = G.P; G.emNho.setAttribute('transform', `translate(${P.x.toFixed(1)} ${P.z.toFixed(1)}) rotate(${(180 - P.q * 180 / PI).toFixed(0)})`); } }

  // ── Vòng vẽ ──
  function chay(t) {
    const me = G; if (!me) return; G.raf = requestAnimationFrame(chay); const thuc = Math.min(.25, Math.max(0, (t - (G.t0 || t)) / 1000)); G.t0 = t; if (!G.V || document.hidden) return; if (!$('bang').hidden && hep()) return; /* bảng che kín: nghỉ vẽ */
    const dt = Math.min(.05, thuc); buoc(dt); buocBan(dt); G.P.thuc = thuc; G.V.khung(dt, G.P); G.nhip = (G.nhip || 0) + dt; if (G.nhip < .12) return; const nh = G.nhip; G.nhip = 0;
    capNhatCho(); dongNho(); if (G.hienMeo > 0) { G.hienMeo -= nh; if (G.hienMeo <= 0) $('meo').hidden = true; }
    const v = timViec(), n = $('nut'); if ((v && v.chu) !== (G.viec && G.viec.chu)) { n.hidden = !v; n.innerHTML = v ? `${esc(v.chu)} <kbd>Enter</kbd>` : ''; } G.viec = v;
    const D = G.dan; if (D) { D.luc += nh; if (!G.buoc.length && !G.P.trongMay && !G.tm && Math.hypot(G.P.x - D.x, G.P.z - D.z) < .9 && K.tangCua(G.P.y) === D.tang) { const p = K.phong(G.P.cho.id); toiNoi(p); } else if (D.luc > .6 && Math.hypot(G.P.x - D.x0, G.P.z - D.z0) > .5) { tinhDan(); veNhoDuong(); } }
  }
  const veNhoDuong = () => { if (G.emNho) { veNho(); dongNho(); } };

  // ── Bấm, kéo, phím ──
  function bam(e) {
    if (!G) return; const q = (s) => e.target.closest(s); let b;
    if ((b = q('[data-tang-may]'))) { vaoMay(+b.dataset.tangMay); return; } if ((b = q('[data-di]'))) { G.vong = -1; toiPhong(b.dataset.di, true, G.sd.cach); G.sd.cach = ''; return; } if ((b = q('[data-chi]'))) { G.vong = -1; toiPhong(b.dataset.chi, false, G.sd.cach); G.sd.cach = ''; return; }
    if ((b = q('[data-cach]'))) { G.sd.cach = b.dataset.cach; vePhong(); $('ruot').querySelector(`[data-cach="${G.sd.cach}"]`).focus({ preventScroll: true }); return; } if ((b = q('[data-xep]'))) { xepBan(b.dataset.xep); return; } if ((b = q('[data-ghe]'))) { chonGhe(+b.dataset.ghe); return; }
    if ((b = q('[data-tb]'))) { const t = K.thietBi(G.sd.chon).find((x) => x.id === b.dataset.tb); if (t) xemTB(t); return; } if ((b = q('[data-tang]'))) { G.sd.tang = +b.dataset.tang; if (K.phong(G.sd.chon) && K.phong(G.sd.chon).tang !== G.sd.tang) G.sd.chon = ''; veBang(); $('bang').querySelector('[aria-selected="true"]').focus({ preventScroll: true }); return; }
    if ((b = q('[data-ph]'))) { const p = K.phong(b.dataset.ph); G.sd.chon = p.id; G.sd.tang = p.tang; G.sd.cach = ''; A.sfx('click'); veBang(); const r = $('ruot'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); return; }
    if (!(b = q('[data-lam]'))) return; const x = b.dataset.lam; if (x === 'viec') { lamViec(); return; } A.sfx('click');
    if (x === 'thoat') dong(); else if (x === 'sodo') { if ($('bang').hidden) moBang(); else dongBang(); } else if (x === 'dongbang') dongBang(); else if (x === 'tren') nhinTren(); else if (x === 'gan') phongTo(-1); else if (x === 'xa') phongTo(1); else if (x === 'ra' || x === 'ra2') { if (hep()) dongBang(); raPhong(); } else if (x === 'thoidi') { thoiDi(); d.focus(); } else if (x === 'dongthe') dongThe(); else if (x === 'thu') thu(); else if (x === 'vong') { G.vong = -1; vongTiep(); } else if (x === 'vongtiep') vongTiep(); else if (x === 'vongthoi') { dongThe(); thoiDi(); }
  }
  /** Xem một thiết bị từ bảng: ở cùng phòng thì đi tới nó, khác phòng thì hiện thẻ. */
  function xemTB(t) { if (!G.phang && G.P.cho.id === t.ph && toiCho({ x: t.dx, z: t.dz, tang: K.phong(t.ph).tang }, t.ten, true, '', () => { thoiDi(); theTB(t); })) { if (hep()) dongBang(); return; } if (hep() && !G.phang) dongBang(); theTB(t); }
  function nhinTren() { if (!G.V) return; G.V.tren = !G.V.tren; const b = d.querySelector('[data-lam="tren"]'); b.setAttribute('aria-pressed', G.V.tren); b.firstChild.textContent = G.V.tren ? 'Nhìn sau lưng ' : 'Nhìn từ trên '; }
  function phongTo(k) { if (G.V) G.V.xa = kep(G.V.xa + k * .7, 1.3, 7.5); }
  function lan(e) { if (!G || !G.V || !e.target.closest('.tn-canh')) return; e.preventDefault(); phongTo(kep(e.deltaY / 100, -1, 1)); }
  const trongCanh = (e) => e.target.closest('.tn-canh');
  function xuong(e) {
    if (!G || !G.V) return; if (e.target.closest('[data-tn-dia]')) { const r = $('dia').getBoundingClientRect(); G.tay = { id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, R: r.width / 2, x: 0, y: 0 }; datDia(e); e.preventDefault(); return; }
    if (!trongCanh(e)) return; G.ngon.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, xa: 0 }); if (d.setPointerCapture) try { $('canh').setPointerCapture(e.pointerId); } catch (x) { /* con trỏ đã nhả */ } if (document.activeElement !== d) d.focus();
  }
  function datDia(e) { const t = G.tay, dx = (e.clientX - t.cx) / t.R, dy = (e.clientY - t.cy) / t.R, l = Math.max(1, Math.hypot(dx, dy)); t.x = dx / l; t.y = dy / l; $('dia').firstChild.style.transform = `translate(${(t.x * t.R * .55).toFixed(0)}px, ${(t.y * t.R * .55).toFixed(0)}px)`; }
  function keo(e) {
    if (!G || !G.V) return; if (G.tay && G.tay.id === e.pointerId) { datDia(e); return; } const n = G.ngon.get(e.pointerId); if (!n) return; const dx = e.clientX - n.x, dy = e.clientY - n.y;
    if (G.ngon.size === 2) { const o = [...G.ngon.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(n.x - o.x, n.y - o.y), b = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (a > 10) G.V.xa = kep(G.V.xa * a / b, 1.3, 7.5); o.xa = n.xa = 99; }
    n.x = e.clientX; n.y = e.clientY; n.xa += Math.abs(dx) + Math.abs(dy); if (n.xa < 7) return; G.tuKeo = 0; G.V.yaw -= dx * .0062; if (G.ngon.size < 2) G.V.doc = kep(G.V.doc + dy * .0042, -.32, 1.3);
  }
  function nhac(e) {
    if (!G) return; if (G.tay && G.tay.id === e.pointerId) { G.tay = null; $('dia').firstChild.style.transform = ''; return; } const n = G.ngon.get(e.pointerId); if (!n) return; G.ngon.delete(e.pointerId); if (e.type === 'pointercancel' || n.xa >= 7 || !G.V) return;
    /* chạm nhẹ: trúng chấm thì xem thiết bị, trúng sàn thì đi tới */
    const r = $('canh').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, P = G.P, y0 = (P.cho.tang - 1) * H; if (!$('the').hidden) { dongThe(); return; } if (P.trongMay || G.tm || trenThang()) return; let tot = null, bd = 30; (G.tb || []).forEach((t) => { const p = G.V.chieu(t.x, y0 + Math.min(2.5, t.y + .55), t.z), l = Math.hypot(p.x - x, p.y - y); if (p.truoc && l < bd) { bd = l; tot = t; } });
    if (tot) { xemTB(tot); return; } const s = G.V.dam(x, y, y0); if (!s || s.xa > 26) return; const ds = K.trongTang(P.cho.tang, P.x, P.z, s.x, s.z); if (!ds) return; const c = ds[ds.length - 1]; if (Math.hypot(c[0] - s.x, c[1] - s.z) > 1.6) return; dungDay(); const D = G.dan; if (G.vong >= 0) thoiDi(); G.buoc = [{ k: 'di', ds: ds.slice(1) }, { k: 'cb', cb: () => { if (D && G.dan === D) tinhDan(); } }];
  }
  const PHIM = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', KeyA: 'L', KeyD: 'R', KeyW: 'U', KeyS: 'D', KeyQ: 'Q', KeyE: 'E' };
  document.addEventListener('keydown', (e) => {
    if (!G || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Escape') return; const go = e.target.closest && e.target.closest('input, textarea, select'), tab = e.target.closest && e.target.closest('.tn-tab'); if (go) { e.stopPropagation(); return; }
    if (tab && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); const t = kep(G.sd.tang + (e.key === 'ArrowRight' ? 1 : -1), 1, K.TANG), b = tab.querySelector(`[data-tang="${t}"]`); if (b) b.click(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-ghe]')) { e.preventDefault(); chonGhe(+e.target.closest('[data-ghe]').dataset.ghe); return; } if (!G.V) return; G.chay = e.shiftKey;
    const trongBang = e.target.closest && e.target.closest('.tn-bang, .tn-the'), p = PHIM[e.code]; if (p && !(trongBang && /^Arrow/.test(e.code))) { e.preventDefault(); e.stopPropagation(); G.phim.add(p); return; } if (e.repeat) return;
    if (e.code === 'KeyM') { e.preventDefault(); e.stopPropagation(); if ($('bang').hidden) moBang(); else dongBang(); } else if (e.code === 'KeyV') { e.stopPropagation(); nhinTren(); } else if (e.code === 'KeyR') { e.stopPropagation(); if (!$('ra').hidden) raPhong(); } else if ((e.key === 'Enter' || e.key === ' ') && !(e.target.closest && e.target.closest('button, [role="button"]'))) { e.preventDefault(); e.stopPropagation(); lamViec(); } else if (/^Key[C]$|^Digit/.test(e.code)) e.stopPropagation();
  }, true);
  document.addEventListener('keyup', (e) => { if (!G) return; G.chay = e.shiftKey; if (PHIM[e.code]) G.phim.delete(PHIM[e.code]); }, true);
  global.addEventListener('blur', () => { if (G) { G.phim.clear(); G.tay = null; } });
  global.addEventListener('resize', () => { if (!G) return; if (G.V) G.V.co(); if (hep()) { const n = $('nho'); if (n) n.innerHTML = ''; G.emNho = null; } else if (G.V && !G.emNho) veNho(); });
  global.EduArenaToaNha = { mo, dong, state: () => G, toiPhong: (id, tu, cach) => G && toiPhong(id, tu, cach) };
})(window);
