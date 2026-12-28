/* ============================================================
   js/tro-giup/ram.js — robot "Ram": hình 3D dựng bằng Blender (scripts/blender/robot-ram.py), kết xuất sẵn 60 khung
   → img/ram/ram.webp (10 cột × 6 hàng). Trang chỉ đổi khung nền: máy không có card hình vẫn chạy, không cần WebGL.
     EduRam.dung(el) → { lam(ten, lặp), el }     ten: vay · noi · nghi · vui · chi
   Đứng yên thì Ram nhìn theo con trỏ và chớp mắt; em rời tay 40 giây thì Ram đứng im hẳn (không hoạt hình chạy mãi).
   Máy bật giảm chuyển động: chỉ có ảnh đứng yên. Tấm 60 khung tải sau khi trang đã rảnh; trước đó là ảnh ram-yen.webp (9 KB).
   ============================================================ */
(function (global) {
  'use strict';
  // động tác: [khung đầu, số khung, khung/giây] — bảng do scripts/blender/ghep-ram.py in ra
  const DT = { nhin: [0, 9], chop: [9, 3, 14], vay: [12, 12, 12], noi: [24, 8, 9], nghi: [32, 8, 8], vui: [40, 14, 15], chi: [54, 6, 12] };
  const COT = 10, HANG = 6, THANG = 4, IM = 40000;
  const yen = () => !!(global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let san = null, cham = Date.now(), tro = null, hen = 0;
  const bay = new Set();

  /** Nạp tấm khung 1 lần cho mọi Ram trên trang. */
  function nap() {
    if (san) return san;
    san = new Promise((ok) => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => { san = null; ok(false); }; i.src = 'img/ram/ram.webp'; });
    return san;
  }
  const ranh = (f) => (global.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 900));

  function dung(cho) {
    const el = document.createElement('span');
    el.className = 'ram'; el.setAttribute('aria-hidden', 'true');
    cho.appendChild(el);
    const o = { el, co: false, ban: 0, khung: -1 };
    const ve = (k) => { if (k === o.khung) return; o.khung = k; el.style.backgroundPosition = `${(k % COT) * 100 / (COT - 1)}% ${Math.floor(k / COT) * 100 / (HANG - 1)}%`; };
    const thay = () => el.isConnected && !!el.offsetParent || (el.isConnected && el.getClientRects().length > 0);
    o.nhin = () => {
      if (!o.co || o.ban || !thay()) return;
      let k = THANG;
      if (tro) { const r = el.getBoundingClientRect(), u = (tro.x - r.left - r.width / 2) / Math.max(260, innerWidth * .38); k = THANG + Math.round(Math.max(-1, Math.min(1, u)) * 4); }
      ve(k);
    };
    /** Diễn 1 động tác. lap: số lần lặp. "chi" giữ tay 1,6 giây rồi mới hạ. */
    o.lam = (ten, lap) => {
      const d = DT[ten];
      if (!d || yen()) return;
      if (!o.co) { o.cho = [ten, lap]; return; } // tấm khung chưa về: diễn ngay khi có
      clearTimeout(o.ban);
      const n = d[1] * (lap || 1), nhip = 1000 / d[2]; let i = 0;
      const buoc = () => {
        if (i >= n) { o.ban = ten === 'chi' && i === n ? setTimeout(() => { o.ban = 0; o.nhin(); }, 1600) : 0; if (!o.ban) o.nhin(); return; }
        if (thay()) ve(d[0] + (i % d[1]));
        i++; o.ban = setTimeout(buoc, nhip);
      };
      buoc();
    };
    if (!yen()) ranh(() => nap().then((ok) => {
      if (!ok) return;
      o.co = true; el.classList.add('is-song'); ve(THANG); bay.add(o); henChop();
      if (o.cho) { o.lam(...o.cho); o.cho = null; }
    }));
    return o;
  }

  // Chớp mắt: 1 bộ hẹn giờ cho mọi Ram, chỉ chạy khi em còn dùng máy
  let chopHen = 0;
  function henChop() {
    if (chopHen || document.hidden || Date.now() - cham > IM) return;
    chopHen = setTimeout(() => {
      chopHen = 0;
      bay.forEach((o) => { if (!o.el.isConnected) bay.delete(o); else if (!o.ban && o.khung === THANG) o.lam('chop'); });
      if (bay.size) henChop();
    }, 2600 + Math.random() * 2600);
  }
  const dong = (e) => {
    cham = Date.now();
    if (!bay.size) return;
    if (e.clientX !== undefined) tro = { x: e.clientX };
    henChop();
    if (!hen) hen = requestAnimationFrame(() => { hen = 0; bay.forEach((o) => o.nhin()); });
  };
  addEventListener('pointermove', dong, { passive: true });
  addEventListener('pointerdown', dong, { passive: true });
  addEventListener('keydown', () => { cham = Date.now(); henChop(); });
  document.addEventListener('visibilitychange', henChop);

  global.EduRam = { dung, DT };
})(window);
