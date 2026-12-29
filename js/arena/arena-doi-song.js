/* ============================================================
   js/arena/arena-doi-song.js — Đời sống sân trường: các bạn lúc nào cũng có việc (đi lại, đá cầu, lò cò, rồng rắn, trò chuyện, chào thầy cô,
   nhặt lá), và chuyện của Mia: em dắt bạn mới đi quanh trường, mỗi chuyện được một tấm bưu thiếp Việt – Anh.
   Nạp SAU arena-doi-song-core.js, TRƯỚC arena-san.js (arena-san.js gọi EduArenaDoiSong.tao(ctx) rồi truocVe / bat mỗi lần vẽ sân).
   Chạy cả ở tranh vẽ (2D, WAAPI trên transform) và cảnh 3D (s3-may.js diDuong). 0 mạng, 0 Firebase: lưu ở p.ds của hồ sơ biệt danh.
   Nhẹ máy: một nhịp 220 ms lo hết, mỗi lúc nhiều nhất 6 người bước (điện thoại 4, máy chậm 3; có rồng rắn 7-8; cảnh 3D 9); nghỉ hẳn khi ẩn trang, mở hộp thoại,
   tham quan trường, máy đặt giảm chuyển động. Nhịp tay chân có số lần đếm trước, không chạy vô hạn.
   ============================================================ */
(function (global) {
  'use strict';
  const D = global.EduArenaDoiSongCore;
  if (!D) return;
  const OAQ = D.OAQ, NHIP = 220, rng = Math.random, chon = (ds) => ds[Math.floor(rng() * ds.length)];
  const CAU_SVG = '<svg viewBox="-8 -12 16 20" width="15" height="19" aria-hidden="true"><path d="M-1 2L-6-9l4 2 2-4 2 4 4-2L1 2z" fill="#d8483a" stroke="#6b3a2c" stroke-width=".8" stroke-linejoin="round"/><path d="M0 2V-7M-1 2l-3-7M1 2l3-7" stroke="#f3d27a" stroke-width=".9"/><ellipse cy="3" rx="4" ry="1.700" fill="#3a78a8" stroke="#33414d" stroke-width=".8"/><ellipse cy="5" rx="3.400" ry="1.400" fill="#f3d27a" stroke="#33414d" stroke-width=".7"/></svg>';
  /* Sáu món rác: vỏ hộp sữa, giấy vo, vỏ bánh, chai nhựa, que kem, túi giấy (phẳng, tự vẽ) */
  const RAC_SVG = ['<path d="M-6-14h12V0H-6z" fill="#f4f1e6"/><path d="M-6-9h12v5H-6z" fill="#3a78a8"/><path d="M2-14l3-5" fill="none"/>', '<path d="M-8-2l2-7 6-2 7 4 1 6-7 2z" fill="#fffdf6"/><path d="M-4-6l5 2 4-3" fill="none"/>', '<path d="M-10-7l3 1 2-3h10l2 3 3-1v8l-3-1-2 2H-5l-2-2-3 1z" fill="#e3a93a"/><path d="M-3-6h6" fill="none"/>', '<path d="M-12-6h15l4 2h5v3H7L3 1h-15z" fill="#bfe0e6"/><path d="M12-5h3v4h-3z" fill="#c0503c"/>', '<path d="M-9-3L8-7l1 3-17 4z" fill="#d9b684"/>', '<path d="M-7-13h13l2 14H-9z" fill="#c79a63"/><path d="M-7-13l3 3 3-3 3 3 4-3" fill="none"/>']
    .map((v) => `<svg viewBox="-16 -20 32 24" width="32" height="24" aria-hidden="true"><g stroke="#4a3a2a" stroke-width="1.200" stroke-linejoin="round" stroke-linecap="round">${v}</g></svg>`);
  const CHO_RAC = { san: [[232, 398], [392, 356], [556, 398], [700, 352], [930, 398], [1126, 408]], cong: [] };

  function tao(c) {
    const { A, B, esc } = c, S = () => c.S();
    const p = () => A.profile(), homNay = () => A.today(), nay = () => D.nay(p(), homNay());
    let me = null, hen = 0, gio = 0, truoc = 0, ds = [], viec = [], cho = {}, cham = 0, rac = [], tui = [], rongNay = null, nhacLuc = 0, trongLuc = 40000, cauO = null;

    // ── NGƯỜI: đặt chỗ, đi theo đường, dừng, đi tiếp ──
    const el2 = (w) => (w.el && w.el.isConnected ? w.el : (w.el = c.nguoiEl(w.id)));
    const tf = (x, y) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translateY(-100%) scale(${c.tiLe(y).toFixed(3)})`;
    function datCho(w) { if (c.ba()) return; const e = el2(w); if (!e) return; e.style.left = '0'; e.style.top = '0'; e.style.transform = tf(w.a.x, w.a.y); e.style.zIndex = Math.round(w.a.y); }
    const quay = (w, x) => { const phai = x > w.a.x; if (w.phai !== phai || c.ba()) { w.phai = phai; c.quayVe(w.id, phai); } };
    /** Chân tay đánh n nhịp (đếm trước, hết quãng đường là thôi). */
    function buocChan(w, ms, chay) { const e = el2(w); if (!e) return; const n = chay ? 190 : 260; e.style.setProperty('--nhip', Math.max(2, Math.ceil(ms / n))); e.style.setProperty('--nhip-ms', n + 'ms'); e.classList.add('is-di'); }
    /** Đi theo chuỗi điểm (tính từ chỗ đang đứng). toc: đơn vị tranh / giây. Trả hàm hỏi "tới nơi chưa". */
    function diTheo(w, diem, toc) {
      dungLai(w); const d = [[w.a.x, w.a.y]].concat(diem), L = D.dai(d), t = toc || w.toc; if (L < 3) return () => true;
      const ms = L / t * 1000, moc = []; let s = 0; d.forEach((q, i) => { if (i) s += D.dai([d[i - 1], q]); moc.push(s / L); });
      w.duong = { d, moc, ms, t0: gio, toc: t }; w.i = 0; w.a.luot = 1; const o = w.duong;
      if (c.ba()) { const M = c.M3C(), E = global.EduSan3D; if (!M || !M.diDuong(w.id, diem.map(([x, y]) => [E.X(x), E.Z(y)]), () => {}, t / 78 * 1.02)) { w.duong = null; w.a.luot = 0; return () => true; } o.han = gio + ms * 3 + 6000; }
      else { const e = el2(w); if (!e || !e.animate) { w.a.x = d[d.length - 1][0]; w.a.y = d[d.length - 1][1]; w.duong = null; w.a.luot = 0; datCho(w); return () => true; }
        w.an = e.animate(d.map((q, i) => ({ transform: tf(q[0], q[1]), offset: Math.min(1, moc[i]) })), { duration: ms, easing: 'linear', fill: 'forwards' }); buocChan(w, ms, t > 105); quay(w, d[1][0]); }
      return () => w.duong !== o;
    }
    const den = (w, x, y, toc) => diTheo(w, D.duong(me.khu, [w.a.x, w.a.y], [x, y]).slice(1), toc);
    /** Chỗ đang đứng thật (đang đi thì tính theo đồng hồ của chuyển động) → a.x, a.y; tới nơi thì chốt. */
    function capNhat(w) {
      const o = w.duong; if (!o) return;
      if (c.ba()) { const M = c.M3C(), v = M && M.viTriNv(w.id); if (!v) return; const E = global.EduSan3D; w.a.x = E.ngX(v[0]); w.a.y = E.ngY(v[1]); if (!v[2] || gio > o.han) { w.duong = null; w.a.luot = 0; } return; }
      const t = w.an ? Math.min(1, (w.an.currentTime || 0) / o.ms) : 1; let i = 1; while (i < o.moc.length - 1 && o.moc[i] < t) i++;
      const u = (t - o.moc[i - 1]) / (o.moc[i] - o.moc[i - 1] || 1), a = o.d[i - 1], b = o.d[i]; w.a.x = a[0] + (b[0] - a[0]) * u; w.a.y = a[1] + (b[1] - a[1]) * u;
      const e = el2(w); if (e) e.style.zIndex = Math.round(w.a.y);
      if (Math.abs(b[0] - a[0]) > 8 && w.i !== i) { w.i = i; quay(w, w.a.x + b[0] - a[0]); }
      if (t >= 1) dungLai(w);
    }
    function dungLai(w) { const e = el2(w); if (w.an) { const an = w.an; w.an = null; datCho(w); an.cancel(); } if (e) e.classList.remove('is-di'); w.duong = null; w.a.luot = 0; w.nghiDi = false; }
    /** Tạm dừng giữa đường (em tới gần, đang nói chuyện, mở hộp thoại) rồi đi tiếp. */
    function tamDung(w, on) {
      if (!w.duong || !!w.nghiDi === on) return; w.nghiDi = on; w.a.luot = on ? 0 : 1;
      if (c.ba()) { const M = c.M3C(); if (M) M.dungDi(w.id, on); return; }
      const e = el2(w); if (w.an) { if (on) w.an.pause(); else w.an.play(); } if (!e) return;
      if (on) e.classList.remove('is-di'); else { buocChan(w, w.duong.ms - (w.an ? w.an.currentTime || 0 : 0), w.duong.toc > 105); const d = w.duong.d, i = Math.max(1, w.i); if (d[i]) quay(w, d[i][0]); }
    }
    // ── CỬ CHỈ ──
    const lac = (w, sel, goc, ms, n) => { const e = el2(w), t = e && e.querySelector(sel); if (t && t.animate) t.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${goc}deg)`, offset: .4 }, { transform: 'rotate(0)' }], { duration: ms, iterations: n || 1, easing: 'ease-in-out' }); };
    function cu(w, kieu) {
      if (c.ba()) { const M = c.M3C(); if (!M) return; const co = global.EduSan3D.dongBlender ? global.EduSan3D.dongBlender() : [], K = { nhay: co.includes('nhay') ? 'nhay' : 'mung', chao: co.includes('chao') ? 'chao' : 'vay', cui: 'so', rai: 'noi', nhat: 'so', cuoi: 'mung', quet: 'quet', vay: 'vay', da: 'da' }; M.dien(w.id, K[kieu] || 'noi', kieu === 'quet' ? 3200 : 1100); return; }
      const e = el2(w), h = e && e.querySelector('.sn-than > svg'); if (!h || !h.animate) return;
      if (kieu === 'nhay') h.animate([{ transform: 'scale(1.05,.93)' }, { transform: 'translateY(-17px) scale(.98,1.04)', offset: .45 }, { transform: 'scale(1.05,.93)', offset: .92 }, { transform: 'none' }], { duration: 430, easing: 'ease-out' });
      else if (kieu === 'chao') h.animate([{ transform: 'none' }, { transform: 'rotate(11deg) scale(1,.97)', offset: .35 }, { transform: 'rotate(11deg) scale(1,.97)', offset: .65 }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
      else if (kieu === 'nhat' || kieu === 'cui') { h.animate([{ transform: 'none' }, { transform: 'rotate(16deg) scale(1.03,.86)', offset: .4 }, { transform: 'rotate(16deg) scale(1.03,.86)', offset: .6 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' }); lac(w, '.arm-l', -46, 900); }
      else if (kieu === 'rai') { lac(w, '.arm-r', -62, 420, 3); h.animate([{ transform: 'none' }, { transform: 'rotate(7deg)', offset: .3 }, { transform: 'rotate(7deg)', offset: .8 }, { transform: 'none' }], { duration: 1300 }); }
      else if (kieu === 'cuoi') { lac(w, '.arm-r', -150, 620, 2); lac(w, '.arm-l', 150, 620, 2); cu(w, 'nhay'); }
      else if (kieu === 'da') lac(w, '.leg-r', -38, 360);
      else if (kieu === 'quet') lac(w, '.arm-r', 14, 760, 4);
      else c.vay(w.id);
    }
    const noi = (w, chu, ms) => { if (!me.loi.hidden && me.loiAi === w.id) return; if (me.dat.querySelectorAll('.sn-ban .sn-mieng').length > 2) return; c.mieng(w.id, chu, ms || 2300); };

    // ── VIỆC: mỗi việc là một kịch bản; yield số (ms) = chờ, yield [hàm…] = chờ mọi hàm trả true ──
    const tai = (w) => [w.a.x, w.a.y], xa = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.6);
    const biChiem = (tru) => ds.filter((w) => w !== tru).map((w) => (w.duong ? w.duong.d[w.duong.d.length - 1] : tai(w))).concat([[me.x, me.y], [me.x - 62, me.y + 16], [me.x + 62, me.y + 16], [me.x, me.y + 40]], /* chừa chỗ quanh em, không ai đứng che trước mặt */ c.KHU[me.khu].ai.filter((a) => !a.song).map((a) => [c.viTri(a), a.y]), rongNay ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => D.vong(rongNay.tam, i * D.CHU_VI / 8)) : [] /* chừa sân cho hàng rồng rắn */);
    const HD = {
      *dao(w) { // dạo tới một chỗ khác rồi làm một việc nhỏ
        let q = D.choTrong(me.khu, biChiem(w), rng, tai(w)); for (let i = 0; q && i < 6 && Math.abs(q[0] - me.x) < 130 && q[1] > me.y + 12; i++) q = D.choTrong(me.khu, biChiem(w), rng, tai(w)); /* không đứng giữa máy quay và em */ if (!q) { yield 800; return; }
        yield [den(w, q[0], q[1])];
        const k = rng(); cu(w, k < .3 ? 'vay' : k < .55 ? 'nhay' : k < .8 ? 'nhat' : 'cuoi'); yield 900 + rng() * 900;
      },
      *chuyen(a, b) { // sang chỗ bạn, hỏi một câu, bạn đáp, vẫy tay rồi đi cùng nhau một quãng
        const h = a.a.x < b.a.x ? -1 : 1; yield [den(a, b.a.x + h * 50, Math.max(D.Y_MIN + 8, b.a.y))];
        quay(a, b.a.x); quay(b, a.a.x); const [x, y] = chon(D.TRO_CHUYEN); noi(a, x, 2400); cu(a, 'rai'); yield 1900; noi(b, y, 2400); cu(b, 'rai'); yield 2200;
        const q = D.choTrong(me.khu, biChiem(a), rng, tai(b)); if (!q) return; const t1 = den(b, q[0], q[1]); yield 420; yield [t1, den(a, q[0] + h * 46, Math.min(D.Y_MAX, q[1] + 4))];
      },
      *chaothay(w) { // học trò tới chào, thầy cô chào lại
        const t = chon(c.KHU[me.khu].ai.filter((a) => a.lon && !a.song && !(me.dl && me.dl[a.id] && me.dl[a.id].tt !== 'nha') && c.viTri(a) > D.MEP[me.khu][0] && c.viTri(a) < D.MEP[me.khu][1])); if (!t) return;
        const x = c.viTri(t), h = w.a.x < x ? -1 : 1, y = Math.max(D.Y_MIN + 10, t.y + 14); yield [den(w, x + h * 56, y)]; quay(w, x);
        const [hoi, dap] = chon(D.THAY_TRO), ten = t.ten.split(' ')[0].toLowerCase(), hoa = ten[0].toUpperCase() + ten.slice(1); noi(w, hoi.replace('{ai}', ten).replace('{Ai}', hoa), 2000); cu(w, 'chao'); yield 1300;
        c.quayVe(t.id, w.a.x > x); if (me.loi.hidden || me.loiAi !== t.id) c.mieng(t.id, /^(bác|cô b|ông)/i.test(t.ten) && me.khu === 'cong' ? dap.replace(/\bem\b/g, 'cháu').replace(/^Em\b/, 'Cháu') : dap, 1900); yield 1500;
      },
      *cau(a, b, n) { // đá cầu: quả cầu bay qua lại, đếm từng nhịp
        const q = D.choTrong(me.khu, biChiem(a).filter((t) => xa(t, tai(b)) > 5), rng, null); if (!q) return; const x1 = Math.min(1130, Math.max(me.khu === 'san' ? 60 : 260, q[0])), y = Math.max(350, q[1]);
        if (D.cat(me.khu, [x1, y], [x1 + 96, y])) return;
        yield [den(a, x1, y), den(b, x1 + 96, y)]; quay(a, b.a.x); quay(b, a.a.x); let tu = a, nh = b;
        noi(a, 'Mình đá trước nhé.', 1500); yield 900;
        for (let i = 0; i < (n || 5); i++) {
          if (tu.duong || nh.duong) break;
          yield [bay(tu, nh)]; if (i === 1) noi(nh, 'Hai.', 900); if (i === 3) noi(nh, 'Bốn rồi.', 1200); [tu, nh] = [nh, tu]; yield 60;
        }
        catCau(); cu(tu, 'cuoi'); noi(nh, chon(['Hay quá.', 'Được năm quả.', 'Chơi lượt nữa nhé.']), 1700); yield 1400;
      },
      *loco(a, b) { // lò cò: nhảy từng ô, bạn kia chờ tới lượt
        const O = [[781, 378], [772, 390], [784, 402], [768, 412]]; yield [den(a, 742, 372), den(b, 722, 398)];
        for (const [w, k] of [[a, b], [b, a]]) {
          yield [den(w, 748, 378)]; quay(k, 780); for (const o of O.concat(O.slice(0, 3).reverse())) { const t = diTheo(w, [o], 62); cu(w, 'nhay'); yield [t]; yield 90; }
          cu(k, 'cuoi'); noi(k, chon(['Không chạm vạch, giỏi quá.', 'Tới mình nhé.', 'Đứng một chân lâu ghê.']), 1700); yield [den(w, 726, 384 + rng() * 18)];
        }
      },
      *oaq(a, b) { // hai bạn đứng hai đầu bàn, thay nhau rải quân
        yield [den(a, 418, 408), den(b, 526, 406)]; quay(a, 470); quay(b, 470);
        for (let i = 0; i < 4; i++) { const w = i % 2 ? b : a; cu(w, 'rai'); noi(w, ['Rải từ ô này.', 'Mình ăn được ba quân.', 'Tính kỹ rồi đi nhé.', 'Hết quan, tàn dân.'][i], 1600); yield 1650; }
        cu(b, 'cuoi'); yield 700;
      },
      *duoi(a, b) { // đuổi bắt một vòng
        noi(a, 'Đuổi mình này.', 1300); yield 500; let q = D.choTrong(me.khu, biChiem(a), rng, tai(a)); if (!q) return; let t = den(a, q[0], q[1], 128); yield 500; yield [t, den(b, q[0] - 40, q[1], 128)];
        q = D.choTrong(me.khu, biChiem(a), rng, tai(a)); if (q) { t = den(a, q[0], q[1], 120); yield 350; yield [t, den(b, q[0] + (b.a.x < q[0] ? -36 : 36), q[1], 132)]; } noi(b, 'Bắt được rồi nhé.', 1500); cu(a, 'cuoi'); yield 1200;
      },
      *quet(w) { // cô lao công quét dọc lối ngoài
        const y = 408, x = me.quetX = me.quetX > 150 ? 44 : 190; yield [den(w, x, y, 46)]; quay(w, x + 60); cu(w, 'quet'); if (rng() < .35) noi(w, chon(['Em đi vòng bên này cho khỏi bụi nhé.', 'Lá bàng rụng đẹp mà quét mỏi tay.']), 2600);
        for (let i = 0; i < 4; i++) { yield 760; c.bui(w.a.x + 28 + i * 3, w.a.y + 1); }
      },
      *rong(thay, hang) { // rồng rắn lên mây; em có thể nối vào đuôi hàng
        const R = D.RONG, tam = rongNay.tam, V = c.ba() ? 98 : 62, GIAN = 46; yield [den(thay, tam[0], tam[1])].concat(hang.map((w, i) => { const q = D.vong(tam, -i * GIAN); return den(w, q[0], q[1], 96); }));
        rongNay.pha = 'di'; const lap = (tu, toi) => hang.map((w, i) => { const ds2 = []; for (let s = tu + 16; s < toi; s += 16) ds2.push(D.vong(tam, s - i * GIAN)); ds2.push(D.vong(tam, toi - i * GIAN)); return diTheo(w, ds2, V); });
        const nua = D.CHU_VI * .98, dao = () => diTheo(thay, [[tam[0] - 38, tam[1]], [tam[0] + 38, tam[1] + 5], [tam[0] - 30, tam[1] + 2], [tam[0], tam[1]]], 34); /* thầy thuốc "đi chơi" loanh quanh giữa vòng */ let w8 = lap(0, nua), i = 0; dao();
        for (const h of R.hat) { noi(hang[i % 2 ? hang.length - 1 : 0], h, 2100); i++; yield 2150; } yield w8;
        quay(thay, hang[0].a.x); noi(thay, R.vang, 2000); yield 1500; w8 = lap(nua, nua * 2); dao();
        for (const [ai, h] of R.doi) { noi(ai === 'thay' ? thay : hang[0], h, 1900); yield 1950; } yield w8;
        rongNay.pha = 'duoi'; const cuoi = hang[hang.length - 1], q = D.choTrong(me.khu, biChiem(cuoi), rng, tai(cuoi)); hang.slice(0, -1).forEach((w) => cu(w, 'cuoi')); if (q) { const t = den(cuoi, q[0], q[1], 132); yield 300; yield [t, den(thay, q[0] + (thay.a.x < q[0] ? -44 : 44), q[1], 122)]; } noi(cuoi, 'Suýt nữa thì bị bắt.', 1700); cu(cuoi, 'cuoi');
        const co = rongNay.em; rongNay.pha = 'het'; if (co) { c.cuChi('mung'); xongViec('rong'); } yield 1200;
      },
    };
    /** Quả cầu bay từ chân bạn này sang chân bạn kia. Trả hàm hỏi "tới chưa". */
    function bay(tu, nh) {
      let xong = false; const hanBay = gio + 2600;
      if (c.ba()) { const M = c.M3C(); if (M && M.C.cau) { M.C.cau.g.visible = true; M.C.cau.o = tu.id; M.daCau(tu.id, nh.id, () => { xong = true; }); } else xong = true; return () => xong || gio > hanBay; }
      const b = me.dat.querySelector('.sn-bong'); if (!b || !b.animate) return () => true; cu(tu, 'da');
      const h = nh.a.x > tu.a.x ? 1 : -1, x1 = tu.a.x + h * 22, x2 = nh.a.x - h * 22, y1 = tu.a.y - 2, y2 = nh.a.y - 2; b.style.visibility = 'visible'; b.style.left = x1 + 'px'; b.style.top = y1 + 'px'; b.style.zIndex = Math.round(Math.max(y1, y2)) + 1;
      cauO = b.animate([{ translate: '0 0' }, { translate: `${x2 - x1}px ${y2 - y1}px` }], { duration: 900, delay: 130, easing: 'linear', fill: 'forwards' });
      const hinh = b.querySelector('svg'); if (hinh) hinh.animate([{ transform: 'translateY(0)', easing: 'ease-out' }, { transform: `translateY(-86px) rotate(${h * 170}deg)`, easing: 'ease-in' }, { transform: `translateY(0) rotate(${h * 360}deg)` }], { duration: 900, delay: 130 });
      cauO.onfinish = () => { b.style.left = x2 + 'px'; b.style.top = y2 + 'px'; if (cauO) cauO.cancel(); cauO = null; xong = true; }; return () => xong || gio > hanBay;
    }
    function catCau() { const b = me && me.dat.querySelector('.sn-bong'); if (b) b.style.visibility = 'hidden'; const M = c.M3C(); if (M && M.C.cau && !M.C.cau.bay) M.C.cau.g.visible = false; }
    function batDau(ten, nguoi, thamSo) { const v = { ten, nguoi, gen: HD[ten](...(thamSo || nguoi)), cho: null, den: 0 }; nguoi.forEach((w) => { w.viec = v; w.a.ban = 1; }); viec.push(v); return v; }
    /** Số người đang bước và sắp bước: hàng rồng rắn giữ chỗ cả nhóm, cặp đang đi thì tính cả bạn chưa kịp bước. */
    const CAP_DI = ['chuyen', 'duoi'], dangBuoc = () => ds.filter((w) => w.duong || (w.viec && (w.viec.ten === 'rong' || (CAP_DI.includes(w.viec.ten) && w.viec.nguoi.some((x) => x.duong))))).length;
    /** Trần số người bước cùng lúc. Có hàng rồng rắn (5 người) thì vẫn chừa chỗ cho bạn khác, không bắt cả sân đứng nhìn. */
    let ket = false; /* có nhóm đang chờ chỗ: ai tới sau không được chen trước */
    const tran = () => { const it = me.hep || cham > 6; return c.ba() ? 9 : rongNay ? (it ? 7 : 8) : me.hep ? 4 : it ? 3 : 6; };
    function chayViec(v) {
      if (v.nguoi.some((w) => w.giu > gio)) return; /* em đang hỏi chuyện một bạn trong nhóm: cả nhóm chờ */
      if (v.den > gio || (v.cho && !v.cho.every((f) => f()))) return;
      /* chặng sau của một việc cũng phải còn chỗ mới đi: không thì nhiều nhóm cùng bước một lúc, vượt trần */
      if (v.ten !== 'rong' && (!v.chay || v.ten === 'loco' || CAP_DI.includes(v.ten)) && !v.nguoi.some((w) => w.duong) && (ket || dangBuoc() + (v.chay && v.ten === 'loco' ? 1 : v.nguoi.length) > tran())) { ket = true; return; }
      v.cho = null; v.chay = true;
      let r; try { r = v.gen.next(); } catch (e) { console.warn('[Đời sống sân trường]', v.ten, e && e.message); r = { done: true }; }
      if (r.done) { viec = viec.filter((x) => x !== v); v.nguoi.forEach((w) => { w.viec = null; w.a.ban = 0; w.nghi = gio + 250 + rng() * 900; w.cu = v.ten; }); if (v.ten === 'rong') { rongNay = null; nutRong(); } return; }
      if (typeof r.value === 'number') v.den = gio + r.value; else v.cho = r.value;
    }
    /** Người rảnh thì có việc ngay; việc nhóm luân phiên (rút hết túi mới lặp lại) để mỗi lúc một khác. */
    const NHOM = { san: ['cau', 'loco', 'chuyen', 'rong', 'oaq', 'duoi', 'chuyen', 'cau'], cong: ['chuyen', 'cau', 'duoi', 'chuyen'] };
    function phanViec() {
      const hs = ds.filter((w) => !w.viec && !w.a.lon && w.giu <= gio), ranh = hs.filter((w) => w.nghi <= gio).sort((a, b) => a.nghi - b.nghi), /* ai chờ lâu nhất đi trước */ buoc = dangBuoc(), con = ket ? 0 : tran() - buoc;
      ds.forEach((w) => { if (w.a.lon && !w.viec && w.nghi <= gio && con > 0) batDau('quet', [w]); });
      if (!ranh.length || con <= 0) return;
      if (gio > (me.nhomLuc || 0) && hs.length >= 2 && !(rongNay && con < 2)) {
        if (con < 2) return; /* chờ đủ chỗ cho hai bạn */
        if (!tui.length) tui = NHOM[me.khu].slice().sort(() => rng() - .5);
        const t = tui[tui.length - 1], can = t === 'rong' ? 5 : 2;
        if (viec.some((v) => v.ten === t && t !== 'chuyen') || (t === 'rong' && (hs.length < 5 || buoc > 2)) || (t === 'oaq' && xa([me.x, me.y], [470, 404]) < 60)) { tui.unshift(tui.pop()); me.nhomLuc = gio + 1200; }
        else { tui.pop(); me.nhomLuc = gio + (t === 'rong' ? 9000 : 4200); if (t === 'rong') { batRong(hs); return; } const a = ranh[0], b = hs.filter((w) => w !== a).sort((x, y) => xa(tai(x), tai(a)) - xa(tai(y), tai(a)))[0]; if (b) { batDau(t, [a, b]); return; } void can; }
      }
      const w = ranh[0]; batDau(rng() < .26 && w.cu !== 'chaothay' ? 'chaothay' : 'dao', [w]);
    }
    function batRong(hs, emVao) {
      if (rongNay) { if (emVao) vaoHang(); return true; }
      const ds2 = hs.slice().sort((a, b) => Math.abs(a.a.x - 560) - Math.abs(b.a.x - 560)); if (ds2.length < 4) return false;
      const thay = ds2.find((w) => w.id !== 'mia') || ds2[0], hang = ds2.filter((w) => w !== thay).sort((a, b) => (emVao ? (b.id === 'mia') - (a.id === 'mia') : 0)).slice(0, 4), T = [[474, 380], [660, 384]]; rongNay = { tam: emVao || xa([me.x, me.y], T[0]) >= xa([me.x, me.y], T[1]) ? T[0] : T[1], pha: 'xep', em: !!emVao, duoi: hang.length * 46, cuoi: hang[hang.length - 1], vet: [] };
      batDau('rong', [thay].concat(hang), [thay, hang]); nutRong(); return true;
    }
    /** Em nối vào đuôi hàng, đi cùng cho hết bài hát; bấm phím đi hoặc bấm ra sân là rời hàng. */
    function vaoHang() { if (!rongNay || rongNay.pha === 'duoi' || rongNay.pha === 'het') return; rongNay.em = true; c.dong(); nutRong(); emTheo(); }
    function emTheo() {
      const r = rongNay; if (!r || !r.em || r.pha === 'duoi' || r.pha === 'het') return; const T = S(); if (T.phim || (T.dich && !T.dich.rong)) { r.em = false; A.toast('Em đã rời hàng. Muốn chơi tiếp thì lại gần hàng rồi bấm Vào hàng.'); nutRong(); return; }
      /* đi đúng vết chân bạn cuối hàng, cách một quãng tay */ const v = r.vet, d = tai(r.cuoi); let q = D.vong(r.tam, -r.duoi); if (r.pha === 'di') { if (!v.length || xa(v[v.length - 1], d) > 5) v.push(d); let L = 0, i = v.length - 1; while (i > 0 && L < 44) { L += xa(v[i], v[i - 1]); i--; } if (L >= 44) q = v[i]; } if (xa(q, [T.x, T.y]) < 5) return;
      T.dich = { x: q[0], y: q[1], rong: 1, toc: r.pha === 'xep' ? 170 : c.ba() ? 62 : 84 }; T.daDi = true; c.chay();
    }
    /** Nút "Vào hàng" nổi ngay trên hàng rồng rắn. */
    function nutRong() { const b = me && me.khung.querySelector('.sn-vaohang'); if (b) b.hidden = !rongNay || me.ban || xa([me.x, me.y], rongNay.tam) > 330 || rongNay.em || rongNay.pha === 'duoi' || rongNay.pha === 'het' || !!me.bay; }

    // ── NHỊP ──
    const nghiHet = () => !me.khung.isConnected || c.box.offsetParent === null || document.hidden || !!me.bay || !!me.chieu || A.role() !== 'san' || !!document.querySelector('dialog[open]') || (c.ba() && !c.M3C());
    function nhip() {
      const T = S(); if (T !== me) { tat(); return; }
      const n = performance.now(), dt = n - truoc; truoc = n; const nghi = nghiHet();
      if (nghi !== !!me.dsNghi) { me.dsNghi = nghi; ds.forEach((w) => tamDung(w, nghi)); if (!nghi) return; }
      if (nghi) return;
      gio += Math.min(dt, 700); cham = dt > NHIP * 1.7 ? Math.min(12, cham + 1) : Math.max(0, cham - .5);
      const noiVoi = !me.loi.hidden && me.loiAi;
      ds.forEach((w) => {
        capNhat(w); if (noiVoi === w.id) { w.giu = gio + 900; w.xemXong = true; }
        const g = xa([me.x, me.y], tai(w)); if (g > 150) w.xemXong = false;
        /* em đi tới gần thì bạn đang dạo dừng lại, quay sang chờ em một lúc rồi đi tiếp (em đứng yên thì các bạn cứ đi qua, không bật nút liên tục) */
        if (w.duong && !w.nghiDi && !w.xemXong && g < 74 && me.em.classList.contains('is-di') && !(rongNay && rongNay.em) && (!w.viec || w.viec.ten !== 'rong')) { w.giu = gio + 2600; w.xemXong = true; }
        const giu = w.giu > gio; if (giu && w.duong && !w.nghiDi) { quay(w, me.x); if (c.M3C()) c.M3C().nhinEm(w.id); }
        tamDung(w, giu);
      });
      ket = false; viec.slice().forEach(chayViec); phanViec(); emTheo(); nutRong(); nhatRac(); veDau();
      if (gio > trongLuc) { trongLuc = gio + 80000 + rng() * 40000; if (!nay().buoc || nay().buoc.viec !== 'trong') (me.khu === 'san' ? c.danhTrong : c.loaPhuong)(() => {}); }
      if (gio - nhacLuc > 440) { nhacLuc = gio; if (!me.em.classList.contains('is-di')) c.ganDay(); }
    }
    function tat() { clearInterval(hen); hen = 0; ds.forEach((w) => { if (w.an) { w.an.cancel(); w.an = null; } w.duong = null; w.a.luot = 0; w.a.ban = 0; }); ds = []; viec = []; rongNay = null; rac = []; cauO = null; }
    /** Trước khi vẽ sân: các bạn giữ chỗ đang đứng nếu vẽ lại cùng khu, không thì về chỗ đầu. */
    function truocVe(khu, giuCho) { ds.forEach((w) => { if (w.duong) capNhat(w); cho[me.khu + w.id] = [w.a.x, w.a.y]; }); c.KHU[khu].ai.forEach((a) => { if (!a.song) return; if (a.x00 === undefined) { a.x00 = a.x; a.y00 = a.y; } const v = giuCho && cho[khu + a.id]; a.x = v ? v[0] : a.x00; a.y = v ? v[1] : a.y00; a.luot = 0; }); }
    function bat() {
      tat(); me = S(); gio = 0; truoc = performance.now(); trongLuc = 40000; nhacLuc = 0; tui = [];
      ds = c.KHU[me.khu].ai.filter((a) => a.song).map((a, i) => ({ a, id: a.id, toc: a.lon ? 46 : 64 + (i * 7) % 20, viec: null, duong: null, nghi: 150 + i * 260, giu: 0, i: 0 })); ds.forEach((w) => { w.phai = !w.a.trai; datCho(w); });
      catCau(); veChuyen(); c.ganDay(); if (c.reduced()) return; me.khung.insertAdjacentHTML('beforeend', '<button type="button" class="sn-vaohang" data-vaohang hidden>Vào hàng rồng rắn</button>'); hen = setInterval(nhip, NHIP);
    }

    // ══ CHUYỆN CỦA MIA ══
    const tenAi = (id) => { const a = c.KHU.san.ai.concat(c.KHU.cong.ai).find((x) => x.id === id); return a ? a.ten : ''; };
    /** Người của bước đang làm trong khu này (để gắn dấu). */
    const canGap = () => { const v = nay(), b = v.buoc; return b && !v.nghi && b.ai && (b.khu || me.khu) === me.khu && c.KHU[me.khu].ai.some((a) => a.id === b.ai) ? b.ai : ''; };
    function veChuyen() {
      const v = nay(), cu2 = me.khung.querySelector('.sn-chuyen'); if (cu2) cu2.remove();
      const chu = !v.c ? 'Sổ bưu thiếp 8/8' : v.nghi ? 'Mai Mia kể tiếp' : v.buoc.ngan + (v.buoc.can ? ` ${v.dem}/${v.buoc.can}` : '');
      me.khung.insertAdjacentHTML('beforeend', `<button type="button" class="sn-chuyen" data-chuyen title="Mở sổ bưu thiếp"><b>Chuyện của Mia${v.c ? ` ${v.i + 1}/${v.so}` : ''}</b><span>${esc(chu)}</span></button>`);
      me.dat.querySelectorAll('.sn-hoi').forEach((x) => x.remove()); const g = canGap(), e = g && c.nguoiEl(g); if (e) e.insertAdjacentHTML('beforeend', `<span class="sn-hoi">${g === 'mia' ? 'Mia tìm bạn' : 'Hỏi ở đây'}</span>`);
      /* chỗ đánh trống chỉ có khi chuyện cần; sáu món rác cũng vậy */
      const b = v.nghi ? null : v.buoc; me.cho = me.cho.filter((x) => x.id !== 'trongt'); if (b && b.viec === 'trong' && me.khu === 'san') me.cho.push({ id: 'trongt', x: b.cho[0], y: b.cho[1], nhan: 'Đánh trống', chu: 'Đánh trống', di: danhTrong });
      me.dat.querySelectorAll('.sn-rac').forEach((x) => x.remove()); rac = [];
      if (b && b.viec === 'rac' && CHO_RAC[me.khu].length) { const da = (p().ds.rac || []); CHO_RAC[me.khu].forEach(([x, y], i) => { if (da.includes(i)) return; const el = document.createElement('i'); el.className = 'sn-rac'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = RAC_SVG[i]; el.style.cssText = `left:${x}px;top:${y}px;z-index:${y - 4};--s:${c.tiLe(y).toFixed(2)}`; me.dat.appendChild(el); rac.push({ el, x, y, i }); }); }
    }
    let dauTruoc = '';
    function veDau() { const b = nay().buoc, k = b ? b.ai + b.ngan : ''; if (k !== dauTruoc) { dauTruoc = k; veChuyen(); } }
    function nhatRac() {
      if (!rac.length) return; const r = rac.find((q) => xa([me.x, me.y], [q.x, q.y]) < 42); if (!r) return;
      rac = rac.filter((x) => x !== r); r.el.remove(); const d = p().ds; d.rac = (d.rac || []).concat(r.i); const k = D.dem(p(), homNay()); A.sfx('coin'); A.save(); if (!k) return;
      if (k.du) { d.rac = []; D.tien(p(), homNay()); A.save(); A.toast('Sạch sân rồi. Em báo cô lao công nhé.'); }
      veChuyen();
    }
    function danhTrong() { c.dong(); c.quayVe('tpt', true); c.danhTrong(() => {}); c.cuChi('mung'); setTimeout(() => xongViec('trong'), 1900); }
    /** Xong một việc của chuyện (đánh trống, ván ô ăn quan, rồng rắn). */
    function xongViec(ten) { const v = nay(); if (!v.buoc || v.nghi || v.buoc.viec !== ten) return; buocToi(); }
    function buocToi() {
      const r = D.tien(p(), homNay()); if (!r) return; A.save();
      if (r.xongChuyen) { A.refreshWallet(); A.sfx('win'); moThe(r.the, r.xu); }
      if (S() === me) { veChuyen(); const b = nay().buoc, m = ds.find((w) => w.id === 'mia'); if (!r.xongChuyen && m && b && !m.viec && me.khu === (b.khu || 'san')) { const a = b.ai && b.ai !== 'mia' && c.KHU[me.khu].ai.find((x) => x.id === b.ai), q = b.cho || (a && [c.viTri(a) + (c.viTri(a) > 640 ? -84 : 84), Math.max(346, a.y + 20)]); if (q) batDau('mia', [m], [m, q]); } } /* Mia đi trước tới chỗ cần tới, chờ em ở đó một lúc */
    }
    HD.mia = function* (w, q) { yield [den(w, q[0], q[1], 92)]; for (let i = 0; i < 4; i++) { cu(w, i % 2 ? 'vay' : 'nhay'); if (i === 1) noi(w, 'Mình ở đây này.', 1600); yield 2600; } };
    /** Em hỏi chuyện a: đúng người của bước đang làm thì kể tiếp chuyện. Trả true nếu đã nói. */
    function hoi(a) {
      const v = nay(), b = v.buoc;
      if (!b || v.nghi || b.ai !== a.id) return false;
      if (b.loai === 'noi') c.noi(a.id, b.chu, [[b.nut, () => { c.dong(); const cu3 = v.c.id; buocToi(); const n = nay().buoc; if (cu3 !== 'rong' || !n || n.viec !== 'rong') { if (n && n.khu === 'cong' && me.khu === 'san') c.sang('cong'); return; } batRong(ds.filter((w) => !w.a.lon).map((w) => { boViec(w); return w; }), true); }], ['Để sau', c.dong]]);
      else if (b.loai === 'chon') { const hoiLai = (dap) => c.noi(a.id, dap || b.chu, b.chon.map((x) => [x[0], () => { if (!x[1]) { hoiLai(x[2]); return; } if (c.M3C()) c.M3C().dienEm('chao'); c.noi(a.id, x[2], [['Dạ', () => { c.dong(); buocToi(); }]]); }])); hoiLai(''); }
      return true;
    }
    /** Rút một bạn khỏi việc đang làm (em rủ cả nhóm chơi). */
    function boViec(w) { const v = w.viec; if (!v) return; viec = viec.filter((x) => x !== v); v.nguoi.forEach((x) => { x.viec = null; x.a.ban = 0; dungLai(x); }); if (v.ten === 'rong') rongNay = null; if (v.ten === 'cau') catCau(); }
    const loiMia = () => { const v = nay(); return !v.c ? 'Mình gửi hết tám tấm bưu thiếp về lớp cũ rồi. Các bạn ấy hỏi mãi về ô ăn quan. Chơi rồng rắn tiếp nhé?' : v.nghi ? 'Hôm nay đi nhiều nơi vui quá. Mai bạn dắt mình đi tiếp nhé. Giờ mình tập hát đồng dao đã.' : v.buoc.ai === 'mia' ? v.buoc.chu : `Mình đang chờ bạn: ${v.buoc.ngan.charAt(0).toLowerCase() + v.buoc.ngan.slice(1)}.`; };

    // ── Bưu thiếp ──
    const nguoiSvg = (v, x, y, w, h) => v.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
    const bn = (look, x, y, k, o) => nguoiSvg(B.svg(look, Object.assign({ that: true }, o)), x, y, 64 * k, 104 * k), lon = (v, x, y, k) => nguoiSvg(B.lon(v, 'that'), x, y, 64 * k, 132 * k), R = (x, y, w, h, f, s) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${s ? ` stroke="#3a2a1e" stroke-width="${s}"` : ''}/>`, E = (x, y, a, b, f, s) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${s ? ` stroke="#3a2a1e" stroke-width="${s}"` : ''}/>`;
    const MIA = c.KHU.san.ai.find((a) => a.id === 'mia').ve, LAN = c.KHU.san.ai.find((a) => a.id === 'lan').ve, chu = (x, y, t, s, f, w) => `<text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="${s}" font-weight="${w || 700}" fill="${f}" text-anchor="middle">${t}</text>`;
    const nen = (t, d) => R(0, 0, 400, 220, t) + R(0, 158, 400, 62, d);
    const HINH = {
      chao: (em) => nen('#bfe3ea', '#d8c7a8') + R(30, 40, 340, 118, '#f6f2e8', 2) + R(150, 66, 100, 92, '#a9c7d0', 2) + lon('tpt', 172, 42, 1.12) + bn(em, 70, 78, 1.1) + bn(MIA, 268, 78, 1.1),
      trong: () => nen('#f3dfae', '#d1b487') + R(96, 150, 118, 10, '#7a4a28', 2) + R(104, 96, 9, 58, '#7a4a28', 2) + R(197, 96, 9, 58, '#7a4a28', 2) + `<path d="M104 62q51-16 102 0 14 38 0 78-51 16-102 0-14-40 0-78z" fill="#b3342a" stroke="#3a2a1e" stroke-width="2.500"/><path d="M99 84q56 14 112 0M99 118q56 14 112 0" stroke="#f2c14f" stroke-width="5" fill="none"/>` + E(155, 60, 50, 13, '#f7ecd2', 2.5) + bn(MIA, 248, 62, 1.24) + `<path d="M40 70q-12 18 0 38M26 60q-18 28 0 58" stroke="#3a2a1e" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      oaq: () => R(0, 0, 400, 220, '#cdbd9f') + `<g transform="translate(200 128)" fill="none" stroke="#fffdf6" stroke-width="4"><path d="M-120-40H120V40H-120zM-72-40V40M-24-40V40M24-40V40M72-40V40M-120 0H120M-120-40q-44 40 0 80M120-40q44 40 0 80"/></g>` + [[-96, -20], [-48, -20], [0, -20], [48, -20], [96, -20], [-96, 20], [-48, 20], [48, 20], [96, 20]].map(([x, y], i) => [0, 1, 2, 3, 4].slice(0, 3 + i % 3).map((k) => E(200 + x - 12 + (k % 3) * 12, 128 + y - 5 + Math.floor(k / 3) * 11, 5, 4, k % 2 ? '#6d6a62' : '#8d887c', 1)).join('')).join('') + E(62, 128, 10, 13, '#b3342a', 2) + E(338, 128, 10, 13, '#b3342a', 2) + bn(LAN, 40, 0, .86) + bn(MIA, 300, 0, .86),
      sach: (em) => nen('#d7ead0', '#cdb893') + R(302, 92, 54, 70, '#4c8a72', 2.5) + R(296, 84, 66, 12, '#3d7360', 2.5) + chu(329, 134, 'RÁC', 17, '#fffdf6') + lon('laocong', 40, 38, 1.16) + bn(em, 132, 72, 1.14) + bn(MIA, 212, 72, 1.14) + [[118, 196], [206, 204], [268, 192], [350, 198], [26, 202]].map(([x, y]) => `<path d="M${x} ${y}q8-10 20-4-6 10-20 4z" fill="#d08a2e" stroke="#7a4a1c" stroke-width="1.500"/>`).join(''),
      rong: (em) => nen('#f8e2c4', '#c9bba3') + [[70, 40], [306, 30]].map(([x, y]) => E(x, y, 40, 11, '#fffdf6') + E(x - 12, y - 8, 17, 12, '#fffdf6') + E(x + 12, y - 5, 15, 10, '#fffdf6')).join('') + [c.KHU.san.ai.find((a) => a.id === 'vy').ve, LAN, c.KHU.san.ai.find((a) => a.id === 'nam').ve, MIA, em].map((v, i) => bn(v, 24 + i * 70, 66 + (i % 2) * 8, 1.18)).join(''),
      aodai: () => nen('#e8dcec', '#d8c7a8') + R(228, 26, 132, 132, '#f6f2e8', 2) + chu(294, 74, 'KHAI', 26, '#b3342a', 800) + chu(294, 108, 'GIẢNG', 26, '#b3342a', 800) + lon('chunhiem', 92, 12, 1.42) + `<g stroke="#2f5e3d" stroke-width="3" fill="none"><path d="M36 190V140M52 192V148M22 192v-38"/></g>` + E(36, 134, 11, 11, '#e6b13a', 2) + E(52, 144, 9, 9, '#d8483a', 2) + E(22, 150, 9, 9, '#fffdf6', 2),
      banhmi: () => nen('#fbe7b4', '#c9bba3') + lon('banhmi', 26, 24, 1.3) + `<g transform="translate(250 116) rotate(-12)"><path d="M-118 10q-10-40 40-46h156q50 6 40 46-10 26-60 26h-116q-50 0-60-26z" fill="#d99a4a" stroke="#6b3a1c" stroke-width="3.500"/><path d="M-108 8q108-22 216 0-6 20-54 22h-108q-48-2-54-22z" fill="#f6e3b8" stroke="#6b3a1c" stroke-width="2.500"/><path d="M-96 6q12-14 24 0 12-14 24 0 12-14 24 0 12-14 24 0 12-14 24 0 12-14 24 0 12-14 24 0 12-14 24 0" stroke="#4c8a3c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-78 14h52M-6 14h50M62 14h24" stroke="#c0503c" stroke-width="7" stroke-linecap="round"/><path d="M-60-30l14 12M-20-34l14 12M22-34l14 12M62-30l12 12" stroke="#a86a2c" stroke-width="3.500" stroke-linecap="round"/></g>`,
      thay: (em) => nen('#bfe3ea', '#d8c7a8') + R(26, 40, 22, 122, '#fbfaf6', 2) + R(352, 40, 22, 122, '#fbfaf6', 2) + R(14, 22, 372, 40, '#b3342a', 2.5) + chu(200, 49, 'TIÊN HỌC LỄ, HẬU HỌC VĂN', 20, '#ffe28a', 800) + lon('tt', 164, 62, 1.08) + bn(em, 84, 88, 1.06) + bn(MIA, 246, 88, 1.06),
    };
    const theHinh = (id) => `<svg class="ds-hinh" viewBox="0 0 400 220" role="img" aria-label="${esc(D.CHUYEN.find((x) => x.id === id).ten)}">${HINH[id](c.myLook())}</svg>`;
    function moThe(t, xu) {
      const d = c.hop('arThe', 'Bưu thiếp mới'); d.classList.add('ds-the-hop'); global.document.getElementById('arTheT').textContent = xu ? 'Bưu thiếp mới' : 'Bưu thiếp';
      d.querySelector('.sn-ruot').innerHTML = `<article class="ds-the">${theHinh(t.id)}<div class="ds-chu"><h3>${esc(t.ten)}</h3><p>${esc(t.the.vi)}</p><p lang="en">${esc(t.the.en)}</p></div></article>
        <div class="sn-nut"><button type="button" class="ar-btn ar-btn-play" data-dong>${xu ? `Cất vào sổ, nhận ${xu} xu` : 'Đóng'}</button><button type="button" class="ar-btn ar-btn-ghost" data-luu>Lưu ảnh gửi bạn bè</button></div>`;
      d.querySelector('[data-luu]').onclick = () => luuAnh(t); c.mo(d); const f = d.querySelector('.sn-nut [data-dong]'); if (f) f.focus();
    }
    const ngat = (t, n) => t.split(' ').reduce((a, w) => { if ((a[a.length - 1] + ' ' + w).length > n) a.push(w); else a[a.length - 1] = (a[a.length - 1] + ' ' + w).trim(); return a; }, ['']);
    /** Tấm bưu thiếp thành ảnh PNG, làm ngay trên máy em (không gửi đi đâu, không có tên em trên ảnh). */
    function luuAnh(t) {
      const dong2 = (ds2, y, f, s) => ds2.map((x, i) => `<text x="60" y="${y + i * (s + 10)}" font-family="Segoe UI, Arial, sans-serif" font-size="${s}" fill="${f}">${esc(x)}</text>`).join('');
      const vi = ngat(t.the.vi, 62), en = ngat(t.the.en, 66), y1 = 684, y2 = y1 + vi.length * 38 + 16, H = y2 + en.length * 36 + 26;
      const v = `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="${H}" viewBox="0 0 1040 ${H}"><style>.np-mouth-o,.np-tears,.bn-sau{display:none}</style><rect width="1040" height="${H}" fill="#fffdf6"/><svg x="40" y="40" width="960" height="528" viewBox="0 0 400 220">${HINH[t.id](c.myLook())}</svg><text x="60" y="632" font-family="Segoe UI, Arial, sans-serif" font-size="36" font-weight="700" fill="#2b1f12">${esc(t.ten)}</text>${dong2(vi, y1, '#2b1f12', 28)}${dong2(en, y2, '#2a5f7c', 26)}</svg>`;
      const im = new Image(), url = URL.createObjectURL(new Blob([v], { type: 'image/svg+xml' })), loi = () => { URL.revokeObjectURL(url); A.toast('Máy này chưa lưu được ảnh. Em chụp màn hình tấm thiếp nhé.'); };
      im.onload = () => { try { const cv = document.createElement('canvas'); cv.width = 1040; cv.height = H; cv.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(url); cv.toBlob((b) => { if (!b) { loi(); return; } const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = `buu-thiep-${t.id}.png`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 4000); A.toast('Đã lưu ảnh bưu thiếp vào máy.'); }, 'image/png'); } catch (e) { loi(); } }; im.onerror = loi; im.src = url;
    }
    function moSo() {
      const d = c.hop('arSoThe', 'Sổ bưu thiếp'), v = nay(), co = p().ds.the; document.getElementById('arSoTheT').textContent = `Sổ bưu thiếp ${co.length}/${D.CHUYEN.length}`;
      d.querySelector('.sn-ruot').innerHTML = `<p class="ds-dan">${!v.c ? 'Em đã dắt Mia đi khắp trường. Tấm nào cũng có chữ Việt và chữ Anh, em lưu ảnh gửi bạn bè ở xa được.' : v.nghi ? 'Hôm nay em đã kể xong hai chuyện. Mai Mia lại chờ em ở sân.' : `<b>Tiếp theo:</b> ${esc(v.buoc.ngan)}.`}</p>${v.c && !v.nghi && v.buoc.ai ? `<div class="sn-nut ds-toi"><button type="button" class="ar-btn ar-btn-play" data-toi>Tới chỗ ${esc(tenAi(v.buoc.ai).replace(/^(Cô|Thầy|Bác)(?= )/, (m) => m.toLowerCase()))}</button></div>` : ''}
        <div class="ds-luoi">${D.CHUYEN.map((x) => (co.includes(x.id) ? `<button type="button" data-the="${x.id}">${theHinh(x.id)}<b>${esc(x.ten)}</b></button>` : `<div class="ds-chua"><i></i><b>${esc(x.ten)}</b></div>`)).join('')}</div>`;
      d.querySelector('.sn-ruot').onclick = (e) => { const t = e.target.closest('[data-the]'); if (t) { A.sfx('click'); d.close(); moThe(D.CHUYEN.find((x) => x.id === t.dataset.the)); return; } if (e.target.closest('[data-toi]')) { A.sfx('click'); d.close(); toiNguoi(v.buoc); } };
      c.mo(d);
    }
    function toiNguoi(b) { const khu = b.khu || (c.KHU[me.khu].ai.some((a) => a.id === b.ai) ? me.khu : 'san'), di = () => { const a = c.KHU[S().khu].ai.find((x) => x.id === b.ai), w = ds.find((x) => x.id === b.ai); if (!a) return; if (w) w.giu = gio + 9000; const x = c.viTri(a); c.di(x + (S().x < x ? -62 : 62), Math.max(a.y + 6, 312), () => c.hoi(a)); }; if (khu !== me.khu) c.sang(khu, di); else di(); }

    // ══ Ô ĂN QUAN ══ ván thật với Lan: bấm một ô của em, chọn chiều rải. Không có câu hỏi, không tính giờ.
    function moOaq() {
      c.dong(); const d = c.hop('arOaq', 'Ô ăn quan với Lan'), ruot = d.querySelector('.sn-ruot'); let b = OAQ.moi(), chonO = 0, ban = false, luot = 0, tin = 'Em đi trước. Bấm một ô ở hàng dưới, rồi chọn chiều rải.'; const lan = ++moOaq.lan;
      const con = () => d.open && lan === moOaq.lan, cho2 = (ms) => new Promise((r) => setTimeout(r, c.reduced() ? 60 : ms));
      const soi = (n) => (n ? `<span class="oq-soi" aria-hidden="true">${Array.from({ length: Math.min(n, 12) }, (_, i) => `<i style="--x:${[0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2][i]};--y:${Math.floor(i / 3)}"></i>`).join('')}</span>` : '');
      const o = (i) => { const q = OAQ.laQuan(i), cua = i >= 1 && i <= 5, duoc = !ban && !b.het && b.luot === 0 && cua && b.dan[i] > 0, n = OAQ.diem(b, i); return `<button type="button" class="oq-o${q ? ' is-quan' : ''}${cua ? ' is-em' : ''}${chonO && chonO === i ? ' is-chon' : ''}" data-o="${i}" style="grid-area:o${i}"${duoc ? '' : ' disabled'} aria-label="${q ? 'Ô quan' : cua ? 'Ô của em' : 'Ô của Lan'}, ${n} điểm">${q && b.quan[i] ? '<span class="oq-q" aria-hidden="true"></span>' : ''}${soi(b.dan[i])}<b>${n || ''}</b></button>`; };
      const ve = (sang) => {
        ruot.innerHTML = `<div class="oq-diem"><span class="${!b.het && b.luot === 1 ? 'is-luot' : ''}"><small>Lan</small><b>${b.an[1]}</b></span><p role="status">${esc(tin)}</p><span class="${!b.het && b.luot === 0 ? 'is-luot' : ''}"><small>Em</small><b>${b.an[0]}</b></span></div>
          <div class="oq-ban">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(o).join('')}</div>
          <div class="oq-huong"${chonO ? '' : ' data-an'}><button type="button" class="ar-btn ar-btn-play" data-c="-1"${chonO ? '' : ' disabled'}>← Rải sang trái</button><button type="button" class="ar-btn ar-btn-play" data-c="1"${chonO ? '' : ' disabled'}>Rải sang phải →</button></div>
          <details class="oq-luat"><summary>Luật chơi</summary><p>Mỗi lượt bốc hết quân ở một ô bên mình, rải mỗi ô một quân. Hết quân mà ô kế tiếp còn quân thì bốc lên rải tiếp. Ô kế tiếp trống, ô sau đó có quân thì ăn ô sau. Gặp ô quan hoặc hai ô trống liền nhau thì hết lượt. Quan tính 10 điểm, mỗi quân nhỏ 1 điểm. Hết cả hai quan thì đếm điểm. Luật mỗi nơi có thể khác một chút.</p></details>
          <div class="sn-nut">${b.het ? '<button type="button" class="ar-btn ar-btn-play" data-lai>Chơi ván nữa</button>' : luot >= 6 ? '<button type="button" class="ar-btn ar-btn-ghost" data-ket>Đếm điểm luôn</button>' : ''}<button type="button" class="ar-btn ar-btn-ghost" data-dong>Nghỉ, ra sân</button></div>`;
        if (sang !== undefined) { const e = ruot.querySelector(`[data-o="${sang}"]`); if (e) e.classList.add('is-sang'); }
      };
      const hetVan = () => { const [e, l] = b.an, xu = D.oaqXu(p(), homNay()); tin = (e > l ? `Em thắng ${e} – ${l}. Lan khen em tính giỏi.` : e < l ? `Lan được ${l}, em được ${e}. Ván sau em thử nhìn trước hai nước.` : `Hoà ${e} đều. Hai bạn ngang sức.`) + (xu ? ` Em được ${xu} xu.` : ''); A.save(); A.refreshWallet(); A.sfx(e >= l ? 'win' : 'correct'); ve(); const n = nay().buoc; if (n && n.viec === 'oaq' && !nay().nghi) d.addEventListener('close', () => xongViec('oaq'), { once: true }); const t = ruot.querySelector('[data-lai]'); if (t) t.focus(); };
      const di = async (i, ch) => {
        ban = true; chonO = 0; const ai = b.luot ? 'Lan' : 'Em', r = OAQ.rai(b, i, ch), t = { dan: b.dan.slice(), quan: Object.assign({}, b.quan), an: b.an.slice(), luot: b.luot, het: false }; b = t; luot++;
        for (const s of r.buoc) {
          if (!con()) return;
          if (s.loai === 'boc') { b.dan[s.o] = 0; tin = `${ai} bốc ${s.dan} quân.`; } else if (s.loai === 'rai') b.dan[s.o]++; else if (s.loai === 'an') { b.an[t.luot] += s.dan + s.quan * OAQ.QUAN; b.dan[s.o] = 0; if (s.quan) b.quan[s.o] = 0; tin = `${ai} ăn ${s.quan ? 'quan' : s.dan + ' quân'}.`; A.sfx('correct'); }
          ve(s.o); await cho2(s.loai === 'rai' ? 190 : s.loai === 'an' ? 620 : 380);
        }
        if (!con()) return; b = r.ban; ban = false; const vay2 = r.buoc.some((s) => s.loai === 'vay');
        if (b.het) { hetVan(); return; }
        if (b.luot === 1) { tin = (vay2 ? 'Hàng của Lan trống, Lan bỏ ra 5 quân. ' : '') + 'Tới lượt Lan.'; ban = true; ve(); await cho2(800); if (!con()) return; const m = OAQ.may(b, rng); if (m) di(m.o, m.c); return; }
        tin = (vay2 ? 'Hàng của em trống nên em bỏ ra 5 quân. ' : '') + 'Tới lượt em. Chọn một ô ở hàng dưới.'; ve(); const f = ruot.querySelector('.oq-o:not(:disabled)'); if (f) f.focus();
      };
      ruot.onclick = (e) => {
        const x = e.target.closest('[data-o]'), h = e.target.closest('[data-c]');
        if (x && !x.disabled) { chonO = +x.dataset.o; A.sfx('click'); tin = `Ô này có ${b.dan[chonO]} quân. Em rải sang bên nào?`; ve(); ruot.querySelector('[data-c="1"]').focus(); return; }
        if (h && chonO) { di(chonO, +h.dataset.c); return; }
        if (e.target.closest('[data-lai]')) { b = OAQ.moi(); luot = 0; tin = 'Ván mới, em đi trước.'; ve(); return; }
        if (e.target.closest('[data-ket]') && !ban) { b = OAQ.ketSom(b); hetVan(); }
      };
      ve(); c.mo(d); const f = ruot.querySelector('.oq-o:not(:disabled)'); if (f) f.focus();
    }
    moOaq.lan = 0;

    /** 3D, mỗi khung: rác và nút "Vào hàng" nằm đúng chỗ trên cảnh. */
    function khung3() { const M = c.M3C(), E3 = global.EduSan3D; if (!M || !me) return; rac.forEach((r) => { const q = M.chieu(E3.X(r.x), .02, E3.Z(r.y)), q2 = M.chieu(E3.X(r.x), .22, E3.Z(r.y)), an = q.sau || q.x < -30 || q.x > M.w + 30, k = an ? 'an' : `${q.x.toFixed(0)} ${q.y.toFixed(0)}`; if (r.k === k) return; r.k = k; r.el.style.display = an ? 'none' : ''; if (!an) r.el.style.cssText = `left:${q.x.toFixed(1)}px;top:${q.y.toFixed(1)}px;z-index:${Math.round(600 - q.d * 12)};--s:${Math.max(.5, Math.min(2.4, (q.y - q2.y) / 18)).toFixed(2)}`; }); }
    c.box.addEventListener('click', (e) => { if (!me || S() !== me) return; const v = e.target.closest('[data-vaohang]'), t = e.target.closest('[data-chuyen]'); if (!v && !t) return; e.stopPropagation(); A.sfx('click'); if (v) vaoHang(); else moSo(); }, true);
    return { truocVe, bat, tat, hoi, trongHang: () => !!(rongNay && rongNay.em), loiMia, moOaq, moSo, khung3, veChuyen, giu: (id, ms) => { const w = ds.find((x) => x.id === id); if (w) w.giu = gio + ms; }, xem: () => ({ gio, ds, viec, rong: rongNay, rac, cham }), batRong: (em) => batRong(ds.filter((w) => !w.a.lon).map((w) => { boViec(w); return w; }), em) };
  }
  global.EduArenaDoiSong = { tao, CAU_SVG };
})(window);
