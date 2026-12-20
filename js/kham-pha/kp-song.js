/* ============================================================
   js/kham-pha/kp-song.js — phần "sống" của cảnh Khám phá máy tính: máy bật, khởi động, tắt; quạt quay rồi chậm dần;
   gõ phím thật thì phím trong cảnh lún xuống và chữ hiện trên màn hình; chạy tự động đường đi của phím A;
   thí nghiệm ngắt điện (RAM mất, SSD còn); đồng hồ treo tường chạy giờ thật.
   Nạp SAU kp-core.js, TRƯỚC kp-app.js. Chuyển động chỉ chạy ở chặng đang xem, dừng khi tab ẩn,
   và đứng yên khi máy đặt "giảm chuyển động". 0 mạng, 0 Firebase, không lưu chữ em gõ.
     EduKhamPhaSong.gan({ tg, cuon, may })   gắn vào cảnh đã dựng, trả { khung(f), chang(id), state() }
     EduKhamPhaSong.theRam()                 HTML ô thí nghiệm trên thẻ chặng RAM
   ============================================================ */
(function (global) {
  'use strict';
  const C3 = global.EduCanh3D, K = global.EduKhamPha;
  if (!C3 || !K) return;
  const CHU = [...'BAITAP01'];
  const theRam = () => {
    const o = CHU.map((c) => `<i>${c}</i>`).join('');
    return `<div class="kp-thu" data-thu="ram"><div class="kp-thu-hang"><b>RAM</b><span class="kp-o is-ram" aria-hidden="true">${o}</span></div>
      <div class="kp-thu-hang"><b>SSD</b><span class="kp-o" aria-hidden="true">${o}</span></div>
      <div class="kp-thu-duoi"><button type="button" class="kp-btn is-phu" data-ngat>Thử ngắt điện</button><p aria-live="polite">Tệp BAITAP01 đang mở: RAM và SSD đều có.</p></div></div>`;
  };

  function gan({ tg, cuon, may }) {
    const yen = C3.reduced, man = tg.querySelector('.kp-man'), go = tg.querySelector('.kp-go');
    const S = { f: 0, id: '', dien: null, tatTay: false, moMoi: false, hen: 0, chu: '', chuLuc: 0, tu: 0, ram: 'day' };

    // ── Quạt: quay bằng Web Animations, đổi playbackRate từ từ nên tắt máy là quạt chậm dần như quạt thật ──
    const quat = yen() ? [] : [...tg.querySelectorAll('.kp-canhquat')].filter((e) => e.animate && !e.closest('.is-luoi, .is-lt'))
      .map((e) => { const a = e.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 900, iterations: Infinity }); a.pause(); return a; });
    const Q = { v: 0, dich: 0, raf: 0, t: 0 };
    const apQuat = () => quat.forEach((a) => { if (Q.v > 0) { a.playbackRate = Q.v; if (a.playState !== 'running') a.play(); } else a.pause(); });
    function quatChay(t) {
      const dt = Q.t ? Math.min(0.05, (t - Q.t) / 1000) : 0.016; Q.t = t;
      Q.v += (Q.dich - Q.v) * (1 - Math.exp(-dt * 1.6));
      const xong = Math.abs(Q.dich - Q.v) < 0.02;
      if (xong) Q.v = Q.dich;
      apQuat();
      Q.raf = xong ? 0 : requestAnimationFrame(quatChay);
    }
    function datQuat() {
      if (document.hidden) { cancelAnimationFrame(Q.raf); Q.raf = 0; quat.forEach((a) => a.pause()); return; }
      const thay = ['mo', 'phim', 'hien', 'kiemtra'].includes(S.id); // các chặng nhìn thấy quạt
      if (S.moMoi && Q.v === 0) Q.v = 1; // vừa tắt máy để mở nắp: quạt còn đà
      S.moMoi = false;
      Q.dich = S.dien && thay ? 1 : 0;
      apQuat();
      if (!Q.raf && Q.v !== Q.dich) { Q.t = 0; Q.raf = requestAnimationFrame(quatChay); }
    }

    // ── Nguồn điện: tat → khoi (dòng kiểm tra phần cứng) → chay ──
    function datDien(bat, ngay) {
      clearTimeout(S.hen);
      if (S.dien === bat) return;
      S.dien = bat;
      if (!bat) tg.dataset.may = 'tat';
      else if (ngay || yen()) tg.dataset.may = 'chay';
      else { tg.dataset.may = 'khoi'; S.hen = setTimeout(() => { tg.dataset.may = 'chay'; }, 2100); }
      const n = document.querySelector('[data-nguon]');
      if (n) n.textContent = bat ? 'Tắt máy' : 'Bật máy';
      datQuat();
    }

    // ── Gõ phím ──
    const choc = (el, lop, ms) => { el.classList.add(lop); clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove(lop), ms); };
    function nhanPhim(ma) {
      const p = tg.querySelector(`.kp-banphim [data-ma="${CSS.escape(ma)}"]`);
      if (p) choc(p, 'is-nhan', 150);
    }
    function goPhim(ma, chu) {
      if (ma) nhanPhim(ma);
      if (S.id === 'phim') { if (ma === 'KeyA') chayPhimA(); return; }
      if (tg.dataset.may !== 'chay') return;
      S.chu = K.goChu(S.chu, chu); S.chuLuc = Date.now(); go.textContent = S.chu;
      tg.querySelectorAll('.kp-loa').forEach((l) => choc(l, 'is-rung', 110));
    }
    const goDuoc = () => ['tong', 'vaora', 'phim'].includes(S.id);
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || !goDuoc() || document.querySelector('dialog[open]')) return;
      if (e.key === ' ') { // phím cách vẫn cuộn trang, trừ khi em đang gõ dở
        if (e.target.closest('button, a, input') || !S.chu || Date.now() - S.chuLuc > 3000) return;
        e.preventDefault();
      } else if (e.key !== 'Backspace' && [...e.key].length !== 1) return;
      goPhim(e.code, e.key);
    });
    // Bấm chuột hoặc chạm vào phím trong cảnh
    tg.addEventListener('click', (e) => {
      const p = e.target.closest('.kp-banphim [data-ma]');
      if (!p || !goDuoc()) return;
      const ma = p.dataset.ma, c = p.textContent;
      goPhim(ma, ma === 'Space' ? ' ' : ma === 'Backspace' ? 'Backspace' : c.length === 1 ? c.toLowerCase() : '');
    });

    // ── Chạy tự động một lần bấm phím A: cuộn đều từ chặng "Em gõ phím A" tới "Chữ a hiện lên màn hình" ──
    function dungTu() { if (!S.tu) return; cancelAnimationFrame(S.tu); S.tu = 0; cuon.style.scrollSnapType = ''; }
    function chayPhimA() {
      if (S.tu) return;
      const dau = K.CHUONG.findIndex((c) => c.id === 'phim');
      nhanPhim('KeyA');
      if (yen()) { may().den(dau + 1); return; }
      cuon.style.scrollSnapType = 'none';
      let t0 = 0;
      const buoc = (t) => {
        if (!t0) t0 = t;
        const u = Math.min(1, (t - t0) / 7500);
        cuon.scrollTop = (dau + u) * cuon.clientHeight;
        if (u < 1) S.tu = requestAnimationFrame(buoc); else dungTu();
      };
      S.tu = requestAnimationFrame(buoc);
    }
    // Em cuộn, chạm hoặc bấm phím mũi tên: trả quyền cuộn lại cho em
    ['wheel', 'touchstart', 'pointerdown'].forEach((t) => global.addEventListener(t, dungTu, { passive: true }));
    global.addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End|Escape)/.test(e.key)) dungTu(); });

    // ── Thí nghiệm ngắt điện: RAM trống dần, SSD giữ nguyên; cấp điện lại thì RAM vẫn trống, mở tệp mới chép từ SSD lên ──
    function datRam(tt, noi, nut) {
      S.ram = tt; tg.dataset.ram = tt;
      const t = document.querySelector('[data-thu="ram"]');
      if (!t) return;
      t.dataset.tt = tt; t.querySelector('p').textContent = noi; t.querySelector('[data-ngat]').textContent = nut;
    }
    function bamRam() {
      if (S.ram === 'day') datRam('trong', 'Mất điện: RAM trống, SSD vẫn giữ tệp.', 'Cấp điện lại');
      else if (S.ram === 'trong') datRam('lai', 'Có điện nhưng RAM vẫn trống. Phải mở lại tệp.', 'Mở lại tệp');
      else datRam('day', 'Máy chép tệp từ SSD lên RAM để làm tiếp.', 'Thử ngắt điện');
    }

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-go-a]')) chayPhimA();
      else if (e.target.closest('[data-ngat]')) bamRam();
      else if (e.target.closest('[data-nguon]')) { S.tatTay = !!S.dien; datDien(!S.dien); }
    });

    // ── Đồng hồ treo tường và đồng hồ trên thanh tác vụ ──
    const kimG = tg.querySelector('.kp-gio'), kimP = tg.querySelector('.kp-phut'), so = tg.querySelector('.kp-dongho-so');
    function gio() {
      const d = new Date(), g = d.getHours(), p = d.getMinutes();
      kimG.setAttribute('transform', `rotate(${(g % 12) * 30 + p / 2} 65 65)`); kimP.setAttribute('transform', `rotate(${p * 6} 65 65)`);
      so.textContent = `${String(g).padStart(2, '0')}:${String(p).padStart(2, '0')}`;
    }
    gio(); setInterval(() => { if (!document.hidden) gio(); }, 20000);
    document.addEventListener('visibilitychange', () => { tg.classList.toggle('is-nghi', document.hidden); if (!document.hidden) gio(); datQuat(); });

    // Dây cáp đổi màu cam theo khối cam (số đoạn trong K.DUONG)
    const day = [...tg.querySelectorAll('[data-day]')], DOAN = { usb: [0, 1.5], usb2: [1.5, 2], man: [6.5, 7.6] };
    const nDoan = K.DUONG.length - 1;
    let dayCu = null;

    tg.dataset.ram = 'day';
    datDien(false);
    S.hen = setTimeout(() => { if (K.coDien(S.f) && !S.tatTay) datDien(true); }, 700); // vào trang: máy tối, rồi khởi động

    return {
      khung(f) {
        const truoc = K.coDien(S.f), nay = K.coDien(f); S.f = f;
        if (truoc !== nay) { S.tatTay = false; if (!nay && S.dien) S.moMoi = true; datDien(nay, f > 5); }
        const w = K.duong(f), kh = w.hien ? w.u.toFixed(2) : '';
        if (kh === dayCu) return;
        dayCu = kh;
        day.forEach((d) => {
          const [a, b] = DOAN[d.dataset.day], u = w.hien ? Math.min(1, Math.max(0, (w.u * nDoan - a) / (b - a))) : 0;
          d.style.strokeDasharray = `${u} 2`; d.style.opacity = u > 0 ? 1 : 0;
        });
      },
      chang(id) { S.id = id; tg.dataset.chang = id; if (id !== 'ram' && S.ram !== 'day') datRam('day', 'Tệp BAITAP01 đang mở: RAM và SSD đều có.', 'Thử ngắt điện'); datQuat(); },
      state: () => ({ dien: S.dien, chu: S.chu, ram: S.ram, quat: Q.v, tu: !!S.tu }),
    };
  }

  global.EduKhamPhaSong = { gan, theRam };
})(window);
