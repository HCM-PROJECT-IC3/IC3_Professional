/* ============================================================
   js/y2k.js — phong cách "cắt dán Y2K" dùng chung (trang chủ, vào bài, kết quả, Đấu trường).
     nen(el, kieu)          nền giấy chuyển động chậm sau phần tử el: 'co' (ô cờ lượn sóng) | 'tia' (tia giấy)
                            kieu = { k, a, b, ta, tb } hoặc tên trong NEN; trả { doi(kieu), dung() }
     giay(chu, opt)         1 mảnh giấy xé có chữ → chuỗi HTML. opt: { mau, nho, r, tre }
     hinh(ten, opt)         hình dán SVG tự vẽ: sao, hoa, dia (đĩa mềm), chuot (con trỏ) → chuỗi HTML
     ketQua(pct, dung, tong) màn Kết quả: chọn nền + dán các mảnh giấy cạnh đĩa điểm
     vaoBai(phu)            chữ "Vào bài" lướt qua khoảng 1 giây khi mở bài; không chặn bấm
   Quy ước: đang đọc câu hỏi thì KHÔNG có nền động. Màu đỏ chỉ dành cho "sai" nên mảnh giấy không dùng đỏ.
   Nhẹ máy: nền vẽ 12 hình/giây trên canvas nhỏ rồi phóng to; khuất màn hình hoặc chuyển tab thì ngừng vẽ.
   Máy đặt "giảm chuyển động": chỉ vẽ 1 hình tĩnh. Không mạng, không lưu gì.
   ============================================================ */
(function (global) {
  'use strict';

  const NEN = { // a, b: nền sáng · ta, tb: nền tối
    tim: { k: 'co', a: '#724eba', b: '#bad2de', ta: '#3b2c70', tb: '#241d47' },
    xanh: { k: 'tia', a: '#2a42ae', b: '#7ea2d2', ta: '#1b2a6e', tb: '#2c4596' },
    bang: { k: 'co', a: '#7ea2d2', b: '#dfeaf0', ta: '#22386f', tb: '#17244c' },
    vang: { k: 'tia', a: '#e0a93c', b: '#f3e2b4', ta: '#4d3a12', tb: '#6b521c' },
  };
  const MAU = { muc: ['#1e1c16', '#f7f3e4'], vang: ['#eaba36', '#1e1c16'], xanh: ['#2a42ae', '#ffffff'], nga: ['#eeead6', '#2a42ae'], la: ['#2f7d3b', '#ffffff'] };
  const giam = () => { try { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const toi = () => document.documentElement.getAttribute('data-theme') === 'dark' || (document.body && document.body.getAttribute('data-theme') === 'dark');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ── Nền ──
  function ve(g, w, h, kieu, t) {
    const d = toi();
    g.fillStyle = d ? kieu.tb : kieu.b; g.fillRect(0, 0, w, h);
    g.fillStyle = d ? kieu.ta : kieu.a; g.beginPath();
    if (kieu.k === 'co') {
      const n = 38, C = Math.ceil(w / n) + 3, R = Math.ceil(h / n) + 3;
      const q = (i, j) => [(i - 1) * n + Math.sin(j * .75 + t * .8) * 9 + Math.sin(i * .5 + t * .5) * 4, (j - 1) * n + Math.sin(i * .7 + t * .7) * 9];
      for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) {
        if ((i + j) % 2) continue;
        const p = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)];
        g.moveTo(p[0][0], p[0][1]); for (let m = 1; m < 4; m++) g.lineTo(p[m][0], p[m][1]);
        g.closePath();
      }
    } else {
      const N = 26, L = Math.hypot(w, h), x = w * .3, y = h * .42;
      for (let i = 0; i < N; i++) {
        const z = (i + t * .16) / N * Math.PI * 2;
        const net = (s, u) => { const e = z + u + Math.sin(s * 3 + i) * .01; g.lineTo(x + Math.cos(e) * L * s / 5, y + Math.sin(e) * L * s / 5); };
        g.moveTo(x, y);
        for (let s = 1; s < 6; s++) net(s, -.06);
        for (let s = 5; s > 0; s--) net(s, .06);
      }
    }
    g.fill();
  }

  const dsNen = new Set();
  let khung = 0, cuoi = 0;
  function vong(n) {
    khung = 0;
    if (n - cuoi > 82) {
      cuoi = n;
      dsNen.forEach((o) => { if (!o.cv.isConnected) o.dung(); else if (o.hien) o.ve(n / 1000); });
    }
    chay();
  }
  function chay() {
    if (khung || giam() || document.hidden) return;
    for (const o of dsNen) if (o.hien) { khung = requestAnimationFrame(vong); return; }
  }
  document.addEventListener('visibilitychange', chay);

  function nen(el, kieu) {
    if (!el) return null;
    if (el._y2k) { el._y2k.doi(kieu); return el._y2k; }
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    if (!g) return null;
    cv.className = 'y2k-nen'; cv.setAttribute('aria-hidden', 'true');
    el.classList.add('co-y2k');
    el.prepend(cv);
    let k = NEN[kieu] || kieu || NEN.tim;
    const o = { cv, hien: false,
      ve(t) { ve(g, cv.width, cv.height, k, t); },
      doi(m) { k = NEN[m] || m || k; o.ve(performance.now() / 1000); },
      dung() { io.disconnect(); ro.disconnect(); mo.disconnect(); dsNen.delete(o); cv.remove(); el.classList.remove('co-y2k'); delete el._y2k; } };
    const co = () => { // canvas nhỏ (tối đa 640px ngang) phóng to bằng CSS
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      const s = Math.min(1, 640 / Math.max(w, h));
      cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
      o.ve(performance.now() / 1000);
    };
    const ro = new ResizeObserver(co); ro.observe(cv);
    const io = new IntersectionObserver((e) => { o.hien = e[e.length - 1].isIntersecting; chay(); }); io.observe(cv);
    const mo = new MutationObserver(() => o.ve(performance.now() / 1000));
    [document.documentElement, document.body].forEach((x) => mo.observe(x, { attributes: true, attributeFilter: ['data-theme'] }));
    dsNen.add(o); el._y2k = o; co();
    return o;
  }

  // ── Giấy xé: mép tính từ chữ nên cùng một chữ luôn ra cùng một mép ──
  function mep(s) {
    let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 2147483647;
    const r = () => (x = (x * 16807) % 2147483647) / 2147483647, p = [], n = 14;
    for (let i = 0; i < n; i++) p.push([i / n * 100, r() * 5]);
    for (let i = 0; i < 4; i++) p.push([100 - r() * 1.4, i / 4 * 100]);
    for (let i = n; i > 0; i--) p.push([i / n * 100, 100 - r() * 5]);
    for (let i = 4; i > 0; i--) p.push([r() * 1.4, i / 4 * 100]);
    return 'polygon(' + p.map((q) => `${q[0].toFixed(1)}% ${q[1].toFixed(1)}%`).join(',') + ')';
  }
  function giay(chu, opt) {
    const o = opt || {}, m = MAU[o.mau] || MAU.muc;
    return `<span class="y2k-giay${o.nho ? ' is-nho' : ''}" style="--nen:${m[0]};--chu:${m[1]};--r:${o.r || 0}deg;--tre:${o.tre || 0}ms;--mep:${mep(String(chu))}"><b>${esc(chu)}</b></span>`;
  }

  const VIEN = 'stroke="#f7f3e4" stroke-width="5" stroke-linejoin="round" paint-order="stroke"';
  const HINH = {
    sao: (c) => `<path d="M50 4Q55 45 96 50Q55 55 50 96Q45 55 4 50Q45 45 50 4Z" fill="${c || '#eaba36'}" ${VIEN}/>`,
    hoa: (c) => [0, 72, 144, 216, 288].map((a) => `<path d="M50 50C24 36 28 6 44 8L50 14L56 8C72 6 76 36 50 50Z" fill="${c || '#d25a8a'}" ${VIEN} transform="rotate(${a} 50 50)"/>`).join('') + '<circle cx="50" cy="50" r="10" fill="#eaba36"/>',
    dia: () => `<path d="M6 6H84L96 18V96H6Z" fill="#2a42ae" ${VIEN}/><path d="M26 6H74V36H26Z" fill="#bad2de"/><path d="M58 11H67V31H58Z" fill="#2a42ae"/><path d="M20 52H82V96H20Z" fill="#eeead6"/><path d="M28 64H74M28 76H74" stroke="#724eba" stroke-width="4"/>`,
    chuot: () => `<path d="M22 6L22 82L39 66L51 94L65 88L53 60L79 60Z" fill="#1e1c16" ${VIEN}/>`,
  };
  const hinh = (ten, opt) => { const o = opt || {}; return `<span class="y2k-hinh" style="--r:${o.r || 0}deg;--tre:${o.tre || 0}ms;${o.css || ''}"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${HINH[ten](o.mau)}</svg></span>`; };

  // ── Màn Kết quả ──
  function ketQua(pct, dung, tong) {
    const man = document.getElementById('result'), o = document.getElementById('resultSlips');
    if (!man || !o) return;
    const con = tong - dung;
    const [kieu, to, phu, mau] = dung === tong ? ['xanh', 'Đúng hết', 'không sai câu nào', 'vang']
      : pct >= 90 ? ['xanh', 'Rất tốt', `còn ${con} câu cần xem lại`, 'vang']
        : pct >= 70 ? ['bang', 'Khá', `xem lại ${con} câu`, 'vang']
          : pct >= 50 ? ['vang', 'Đạt', `luyện lại ${con} câu`, 'xanh']
            : ['tim', 'Ôn lại', `${con} câu chưa đúng`, 'xanh'];
    nen(man, kieu);
    o.innerHTML = giay(`Đúng ${dung}/${tong} câu`, { mau: 'muc', nho: 1, r: -2, tre: 120 }) + giay(to, { mau, r: 2, tre: 300 }) + giay(phu, { mau: 'nga', nho: 1, r: -1, tre: 520 })
      + (pct >= 70 ? hinh('sao', { tre: 650, r: 8, css: 'right:2%;top:0' }) + hinh('hoa', { tre: 750, css: 'left:-.42em;top:30%' }) : hinh('dia', { tre: 650, r: 8, css: 'right:4%;top:0' }));
    o.classList.remove('is-dan'); void o.offsetWidth; o.classList.add('is-dan');
  }

  // ── Lớp chữ lướt qua lúc vào bài (pointer-events: none → bấm được ngay) ──
  function vaoBai(phu) {
    if (giam()) return;
    document.querySelectorAll('.y2k-man').forEach((x) => x.remove());
    const m = document.createElement('div');
    m.className = 'y2k-man'; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = `<div class="y2k-man-chu is-dan">${giay('Vào bài', { mau: 'vang', r: -3 })}${phu ? giay(phu, { mau: 'muc', nho: 1, r: 1, tre: 140 }) : ''}</div>`;
    document.body.appendChild(m);
    const n = nen(m, 'xanh');
    setTimeout(() => m.classList.add('is-ra'), 850);
    setTimeout(() => { if (n) n.dung(); m.remove(); }, 1200);
  }

  // Ôn luyện: bấm "Kiểm tra đáp án" mà đúng → dán 1 mảnh "Đúng rồi" rồi tự gỡ. Sai thì chỉ giữ phần giải thích, không hiệu ứng.
  global.addEventListener('edu:answer-checked', (e) => {
    if (giam() || !e.detail || e.detail.status !== 'correct') return;
    const b = document.querySelector('#qCheckResult .q-check-banner'); if (!b) return;
    document.querySelectorAll('.y2k-dau').forEach((x) => x.remove());
    requestAnimationFrame(() => {
      const r = b.getBoundingClientRect(); if (!r.width) return;
      const s = document.createElement('div');
      s.className = 'y2k-dau is-dan'; s.setAttribute('aria-hidden', 'true');
      s.style.left = Math.min(innerWidth - 90, r.right - 70) + 'px'; s.style.top = Math.max(60, r.top - 6) + 'px';
      s.innerHTML = giay('Đúng rồi', { mau: 'la', r: -5 }) + hinh('sao', { tre: 120, css: 'right:-1.6rem;top:-1.6rem' });
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1300);
    });
  });

  global.EduY2K = { nen, giay, hinh, mep, ketQua, vaoBai, NEN };
})(window);
