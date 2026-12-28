/* ============================================================
   js/lobby-slingshot.js — cổng "Xác minh trường" kiểu ná bắn ở trang chủ học sinh (index.html), 25/12/2026.
   Ý tưởng theo video mẫu người dùng gửi (Xác minh OTP bằng ná): chưa xác minh mã thì cổng phủ CẢ trang.
   Bản 4: "ná" là con chuột voxel (Blender), đạn là một phím vàng; 32 ký tự của mã (giống apps/src/75-roster-codes.gs:
   không có I, O, 0, 1) nằm trong bàn phím; 6 ô mã là 6 hồng tâm đung đưa. Em kéo phím đạn để nhắm, thả tay là phím bay
   vào hồng tâm đang chờ. Chạm thẳng vào phím cũng bắn luôn; gõ bàn phím thật vẫn được.
   Đủ 6 ký tự thì js/lobby-roster.js tự hỏi máy chủ như cũ (rosterBySchoolCode, Apps Script đệm sẵn, 0 Firebase).
   Đúng mã → hộp "Xác minh thành công": chọn Lớp, rồi Tên, bấm "Vào hệ thống" là chọn sẵn ở bước 1 và nhớ trên máy
   (EduLobbyRoster.pick). Lần sau mở trang không phải nhập lại.
   Chỉ dựng giao diện và ghi vào ô #classCode; không gọi mạng. Máy giảm chuyển động: viên đạn tới ô ngay, không bay.
   ============================================================ */
(function () {
  'use strict';
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = () => window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const byVi = (a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true, sensitivity: 'base' });

  let gate, input, stage, ball, bands, chips = [], aimed = -1, flying = false, built = false;
  /* Chuột 3D (js/lobby-chuot3d.js + three.js của Đấu trường): chỉ máy có card hình thật, không giảm chuyển động.
     ?3d=0 tắt, ?3d=1 bật ép (thử). Chưa nạp xong hoặc không đủ điều kiện: ảnh phẳng img/lobby/chuot-vox.webp như cũ. */
  let m3 = null, nap3 = false;
  const coGpu = () => {
    try {
      const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'), ten = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '', bo = g && g.getExtension('WEBGL_lose_context');
      if (bo) bo.loseContext();
      return !!g && !/swiftshader|llvmpipe|software|basic render/i.test(ten) && !(navigator.deviceMemory && navigator.deviceMemory < 3);
    } catch (e) { return false; }
  };
  /** Hệ số phóng của khối cổng (CSS zoom do vua() đặt): toạ độ màn hình ÷ hệ số = px bên trong khối. */
  const heSo = (el) => { const w = el && el.offsetWidth; return w ? (el.getBoundingClientRect().width / w) || 1 : 1; };

  /* ── Vừa màn: khối cổng dựng ở cỡ chuẩn, rồi phóng/thu cả khối (CSS zoom) cho vừa chiều cao màn.
     Màn cao: to ra (tối đa ×1,45). Màn thấp / hiện thêm dòng báo lỗi, nút "Quay lại trường": thu lại (máy tính ≥ ×0,8)
     để hàng phím cuối không rơi khỏi màn. Điện thoại (≤ 760px): không thu (chữ ≥ 14px), dài quá thì cuộn như cũ. ── */
  let vuaHen = 0;
  function vua() {
    vuaHen = 0;
    if (!gate || !document.body.classList.contains('ss-full')) return;
    const box = gate.querySelector('.gate-box'); if (!box) return;
    box.style.zoom = '';
    const cs = getComputedStyle(gate), cao = gate.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const h = box.offsetHeight; if (!h || !cao) return;
    const hep = innerWidth <= 760;
    const z = Math.max(hep ? 1 : 0.8, Math.min(hep ? 1.15 : 1.45, cao / h));
    if (Math.abs(z - 1) > 0.01) box.style.zoom = z.toFixed(3);
    gate.style.setProperty('--z', Math.abs(z - 1) > 0.01 ? z.toFixed(3) : 1); /* cảnh hai bên co theo bề rộng khối đã phóng */
    if (m3) m3.thuc(400); /* đang nghỉ mà khối đổi cỡ: vẽ lại vài khung cho phím đạn về đúng chỗ */
  }
  const henVua = () => { if (!vuaHen) vuaHen = requestAnimationFrame(vua); };

  /* ── Hồng tâm chuyển động mượt: mỗi đĩa lắc theo tổng vài sóng sin lệch nhịp (liên tục, không đổi chiều đột ngột),
     chỉ đổi transform. Mép đĩa (bóng đặc) lệch theo góc xoay → thấy độ dày. Đĩa đang chờ phóng to dần (không nhảy).
     Trúng: đĩa lật một vòng rồi nảy nhẹ. Chỉ chạy khi cổng hiện, tab mở, máy không giảm chuyển động.
     Em để yên 30 giây thì đĩa và chuột 3D đứng nghỉ, chạm / rê chuột / gõ phím là chạy tiếp. Máy chậm (js/nhip-may.js):
     chỉ chạy 1,2 giây sau mỗi lần em bấm, nên lúc đọc và nghĩ máy không phải vẽ gì. ── */
  const tam = { raf: 0, on: false, s: [], t: 0, toi: 0 };
  const NGHI_MS = 30000, NGAN_MS = 1200;
  const chamMay = () => !!(window.EduNhip && window.EduNhip.cham);
  /** Cho hồng tâm + chuột 3D chạy thêm một lúc. nhe = chỉ rê chuột: máy chậm thì bỏ qua. */
  function thuc(nhe) {
    if (!tam.on || (nhe && chamMay())) return;
    const ms = chamMay() ? NGAN_MS : NGHI_MS;
    tam.toi = performance.now() + ms;
    if (!tam.raf) { tam.t0 = 0; tam.raf = requestAnimationFrame(tamVe); }
    if (m3) m3.thuc(ms);
  }
  const deoRa = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); /* easeOutBack */
  function tamTrung(i) { const o = tam.s[i]; if (o) o.trung = performance.now(); thuc(); }
  function tamVe(now) {
    tam.raf = 0; if (!tam.on) return;
    /* chỉ đung đưa: 30 khung/giây; đang lật vì trúng: đủ nhịp */
    if (tam.t0 && now - tam.t0 < 30 && !tam.s.some((o) => o && o.trung)) { tam.raf = requestAnimationFrame(tamVe); return; }
    const dt = Math.max(0, Math.min(0.05, ((now - (tam.t0 || now)) / 1000))); tam.t0 = now;
    tam.t += dt;                                    /* đồng hồ riêng: nghỉ rồi chạy tiếp thì đĩa đi tiếp từ chỗ cũ, không giật */
    const t = tam.t, spans = gate.querySelectorAll('.gate-slots.ss-tam span');
    spans.forEach((el, i) => {
      const o = tam.s[i] || (tam.s[i] = { k: 1, trung: 0, v: 1, ph: i * 1.7 }), p = i * 1.7;
      const cho = el.classList.contains('ss-cho'), a = 1 - Math.exp(-dt * 6); /* đổi dần, không theo số khung hình/giây */
      o.k += ((cho ? 1.1 : 1) - o.k) * a;           /* phóng to dần */
      o.v += ((cho ? 1.5 : 1) - o.v) * a;           /* nhanh dần khi thành đĩa đang chờ */
      o.ph += dt * 1.15 * o.v;                      /* cộng dồn pha: đổi tốc độ không làm đĩa giật */
      let ry = 24 * Math.sin(o.ph) + 6 * Math.sin(t * 2.3 + p * 1.3);
      const rx = 5 * Math.sin(t * 0.9 + p * 0.7), ty = 3 * Math.sin(t * 1.6 + p), tx = 1.5 * Math.sin(t * 0.7 + p * 2);
      let sc = o.k;
      if (o.trung) {
        const u = Math.min(1, (now - o.trung) / 650);
        ry += -360 * (1 - deoRa(u)); sc *= 1 + 0.25 * Math.sin(Math.PI * u) * (1 - u);
        if (u >= 1) o.trung = 0;
      }
      el.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      const m = -Math.sin(ry * Math.PI / 180) * 6;
      el.style.boxShadow = `${m.toFixed(1)}px 1px 0 var(--mep), ${(m * 0.4 + 3).toFixed(1)}px 5px 0 rgba(30, 60, 90, .18)`;
    });
    if (now < tam.toi) tam.raf = requestAnimationFrame(tamVe);
  }
  function tamChay(bat) {
    const slots = gate && gate.querySelector('.gate-slots.ss-tam'); if (!slots) return;
    bat = bat && !reduced() && !document.hidden;
    slots.classList.toggle('ss-js', bat);
    if (bat && !tam.on) { tam.on = true; thuc(); }
    if (!bat && tam.on) { tam.on = false; if (tam.raf) cancelAnimationFrame(tam.raf); tam.raf = 0; slots.querySelectorAll('span').forEach((el) => { el.style.transform = ''; el.style.boxShadow = ''; }); }
  }

  function bat3D() {
    if (nap3 || !window.EduLazyLoad) return;
    const q = /[?&]3d=([01])/.exec(location.search);
    if (q ? q[1] !== '1' : (reduced() || !coGpu())) return;
    nap3 = true;
    window.EduLazyLoad.loadScripts(['js/vendor/three-san.min.js', 'js/lobby-chuot3d.js']).then(() => {
      if (!window.EduChuot3D || !stage) return;
      m3 = window.EduChuot3D.mount(stage.querySelector('.ss-aim'), ball);
      if (m3 && document.body.classList.contains('ss-full') && !document.hidden) { m3.start(); thuc(); }
    }).catch(() => { /* không nạp được: giữ ảnh phẳng */ });
  }

  /* "Cái ná" là một con chuột máy tính kiểu voxel + giấy cắt, dựng bằng Blender (scripts/blender/chuot-vox.py → img/lobby/chuot-vox.webp, 9 KB).
     Dây cao su móc vào hai chốt vàng ở đầu chuột; phím đạn nằm giữa hai chốt. Toạ độ theo khung 160×200 (script in ra). */
  const TIP_L = '36.5 26.6', TIP_R = '123.5 26.6', REST = [80, 25];
  const BAND0 = `M${TIP_L} L${REST[0]} ${REST[1]} L${TIP_R}`;
  const SLING = `<img class="ss-sling" src="img/lobby/chuot-vox.webp" alt="" width="480" height="600" draggable="false" decoding="async">
  <svg class="ss-bands" viewBox="0 0 160 200" aria-hidden="true"><path d="${BAND0}" fill="none" stroke="#34404f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  /* Cảnh giấy cắt hai bên cổng (chỉ hiện ở màn ≥1100px). Trái: đồi, trường mái bằng có cờ, cây. Phải: đồi, bia trên giá gỗ, bụi cây.
     Mây trôi chậm hai bên. Màu lấy từ biến CSS để đổi theo giao diện sáng/tối. */
  const CANH = `<svg class="ss-may ss-may-1" viewBox="0 0 120 44"><path d="M14 40 Q0 40 2 28 Q4 18 16 20 Q18 6 34 6 Q46 6 50 16 Q58 4 74 8 Q88 12 86 24 Q100 20 108 28 Q116 40 102 40 Z"/></svg>
  <svg class="ss-may ss-may-2" viewBox="0 0 120 44"><path d="M14 40 Q0 40 2 28 Q4 18 16 20 Q18 6 34 6 Q46 6 50 16 Q58 4 74 8 Q88 12 86 24 Q100 20 108 28 Q116 40 102 40 Z"/></svg>
  <svg class="ss-ben ss-trai" viewBox="0 0 400 420" preserveAspectRatio="xMinYMax meet">
    <path class="c-doi2" d="M-10 420 L-10 300 Q120 240 260 300 Q340 340 396 420 Z"/>
    <g class="ss-co"><rect class="c-cot" x="236" y="110" width="5" height="120" rx="2"/><path class="c-co" d="M241 114 L290 120 L286 138 L241 140 Z"/><path class="c-sao" d="M262 121 l2.6 5.4 5.8 .6 -4.4 3.8 1.4 5.6 -5.4 -3 -5.4 3 1.4 -5.6 -4.4 -3.8 5.8 -.6 Z"/></g>
    <rect class="c-tuong" x="70" y="200" width="200" height="120" rx="6"/>
    <rect class="c-mai" x="60" y="190" width="220" height="16" rx="5"/>
    <rect class="c-bang" x="110" y="214" width="120" height="16" rx="4"/>
    <g class="c-kinh"><rect x="88" y="242" width="34" height="26" rx="4"/><rect x="134" y="242" width="34" height="26" rx="4"/><rect x="218" y="242" width="34" height="26" rx="4"/><rect x="88" y="280" width="34" height="26" rx="4"/><rect x="218" y="280" width="34" height="26" rx="4"/></g>
    <rect class="c-cua" x="174" y="270" width="36" height="50" rx="4"/>
    <rect class="c-than" x="322" y="270" width="10" height="60" rx="3"/><circle class="c-la" cx="327" cy="252" r="32"/><circle class="c-la2" cx="312" cy="262" r="16"/>
    <path class="c-doi" d="M-10 420 L-10 330 Q90 300 190 320 Q330 346 380 420 Z"/>
    <circle class="c-hoa" cx="60" cy="350" r="7"/><circle class="c-hoa2" cx="96" cy="344" r="6"/><circle class="c-hoa" cx="360" cy="380" r="6"/>
  </svg>
  <svg class="ss-ben ss-phai" viewBox="0 0 400 420" preserveAspectRatio="xMaxYMax meet">
    <path class="c-doi2" d="M4 420 Q60 340 150 300 Q280 250 410 300 L410 420 Z"/>
    <path class="c-go" d="M180 230 L150 352 M260 230 L290 352 M220 240 L220 352" stroke-width="10" stroke-linecap="round" fill="none"/>
    <g class="ss-bia-to"><circle class="c-bia1" cx="220" cy="200" r="80"/><circle class="c-bia2" cx="220" cy="200" r="60"/><circle class="c-bia1" cx="220" cy="200" r="40"/><circle class="c-bia2" cx="220" cy="200" r="20"/>
      <g class="ss-dinh"><circle cx="210" cy="192" r="9"/><circle cx="236" cy="208" r="9"/><circle cx="196" cy="226" r="9"/><circle cx="246" cy="168" r="9"/><circle cx="180" cy="170" r="9"/><circle cx="222" cy="240" r="9"/></g></g>
    <path class="c-doi" d="M20 420 Q70 346 220 340 Q320 350 410 320 L410 420 Z"/>
    <circle class="c-la" cx="70" cy="352" r="26"/><circle class="c-la2" cx="104" cy="360" r="18"/>
    <circle class="c-hoa2" cx="330" cy="370" r="7"/><circle class="c-hoa" cx="360" cy="356" r="6"/>
  </svg>`;

  function build() {
    if (built) return true;
    gate = $('codeGate'); input = $('classCode');
    const form = gate && gate.querySelector('.gate-form');
    if (!gate || !input || !form) return false;
    built = true;
    gate.classList.add('ss-on');
    const sub = $('codeGateSub');
    if (!sub) { const p = document.createElement('p'); p.className = 'gate-sub ss-sub'; p.id = 'codeGateSub'; gate.querySelector('.gate-intro')?.appendChild(p); }
    $('codeGateSub').textContent = 'Kéo phím trên con chuột để nhắm từng chữ của mã trường, thả tay là phím bay vào hồng tâm. Chạm vào phím hoặc gõ bàn phím cũng được.';
    /* Thay câu dài bằng 3 bước có hình (câu cũ vẫn còn cho máy đọc màn hình, ẩn bằng CSS) */
    const cach = document.createElement('ol');
    cach.className = 'ss-cach'; cach.setAttribute('aria-hidden', 'true');
    cach.innerHTML = '<li style="--c:#e8664f"><i class="fa-solid fa-hand-pointer"></i>Kéo phím</li><li style="--c:#2f7fc4"><i class="fa-solid fa-crosshairs"></i>Nhắm chữ</li><li style="--c:#3f9a62"><i class="fa-solid fa-paper-plane"></i>Thả tay</li>';
    gate.querySelector('.gate-intro')?.appendChild(cach);
    /* Cảnh hai bên (màn rộng): trường giấy cắt bên trái, bia bên phải — mỗi chữ bắn trúng cắm một viên đạn lên bia */
    const canh = document.createElement('div');
    canh.className = 'ss-canh'; canh.setAttribute('aria-hidden', 'true');
    canh.innerHTML = CANH;
    gate.insertBefore(canh, gate.firstChild);
    gate.querySelector('.gate-slots')?.classList.add('ss-tam'); /* 6 ô mã thành 6 hồng tâm đung đưa (CSS) */
    // Sân bắn: con chuột (ná) + bàn phím 32 chữ; phím Xoá và Enter (nút Xác nhận cũ) nằm ngay trên bàn phím
    stage = document.createElement('div');
    stage.className = 'ss-stage';
    stage.innerHTML = `<div class="ss-aim" aria-hidden="true">${SLING}<button type="button" class="ss-ball" id="ssBall" aria-label="Phím đạn: kéo để nhắm, thả để nhập"><span></span></button><span class="ss-goiy">Kéo xuống<br>rồi thả!</span></div>
      <div class="ss-kb"><div class="ss-kb-top"><span class="ss-led" aria-hidden="true"><i></i><i></i><i></i></span><a class="ss-teacher" href="login.html">Thầy cô đăng nhập ở đây</a></div>
        <div class="ss-kb-body"><div class="ss-keys" role="group" aria-label="Chạm vào phím để nhập mã">${[...ALPHA].map((c, i) => `<button type="button" class="ss-key" data-i="${i}">${c}</button>`).join('')}</div>
        <div class="ss-kb-fn"><button type="button" class="ss-del" id="ssDel"><i class="fa-solid fa-delete-left" aria-hidden="true"></i> Xoá</button></div></div></div>`;
    gate.querySelector('.gate-box').appendChild(stage);
    const go = $('codeGateGo'); if (go) stage.querySelector('.ss-kb-fn').appendChild(go);
    /* Bia đếm số chữ đã có: n viên đạn cắm trên bia (gõ phím, dán, xoá đều cập nhật) */
    let truoc = 0;
    const dem = () => { const n = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').length; if (n === truoc + 1) tamTrung(n - 1); truoc = n; gate.querySelectorAll('.ss-dinh circle').forEach((c, i) => c.classList.toggle('is-on', i < n)); if (n) gate.classList.add('ss-da-ban');
      gate.querySelectorAll('.gate-slots span').forEach((t, i) => t.classList.toggle('ss-cho', i === Math.min(n, 5) && n < 6)); }; /* hồng tâm đang chờ phím */
    input.addEventListener('input', dem); dem();
    /* nội dung thẻ đổi (dòng báo lỗi, nút "Quay lại trường") → tính lại cho vừa màn */
    new MutationObserver(henVua).observe(form, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    addEventListener('resize', henVua);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(henVua);
    ball = $('ssBall'); bands = stage.querySelector('.ss-bands path');
    chips = [...stage.querySelectorAll('.ss-key')];
    $('ssDel').addEventListener('click', () => { input.value = input.value.slice(0, -1); input.dispatchEvent(new Event('input', { bubbles: true })); });
    stage.querySelector('.ss-keys').addEventListener('click', (e) => { const k = e.target.closest('.ss-key'); if (k) { aim(+k.dataset.i); shoot(); } });
    dragBall();
    ['pointerdown', 'keydown'].forEach((ev) => gate.addEventListener(ev, () => thuc(), { passive: true }));
    gate.addEventListener('pointermove', () => thuc(true), { passive: true });
    if (window.EduNhip) window.EduNhip.khiCham(() => { tam.toi = 0; if (m3) m3.thuc(0); });
    aim(Math.floor(ALPHA.length / 2));
    return true;
  }

  function aim(i) {
    aimed = Math.max(0, Math.min(ALPHA.length - 1, i));
    chips.forEach((c, k) => c.classList.toggle('is-aim', k === aimed));
    ball.querySelector('span').textContent = ALPHA[aimed];
  }

  /** Kéo phím đạn: hướng kéo (xuống dưới, sang trái/phải) chọn chữ ở hàng bên dưới; dây cao su căng theo. */
  function dragBall() {
    let start = null;
    const R = 70;
    const keysBox = () => stage.querySelector('.ss-keys').getBoundingClientRect();
    const pull = (dx, dy) => {
      const d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
      dx *= k; dy *= k;
      const zf = heSo(ball.offsetParent); ball.style.transform = `translate(${dx / zf}px, ${dy / zf}px)`; /* khối đang phóng/thu: đổi px màn hình → px trong khối */
      const aimBox = stage.querySelector('.ss-aim').getBoundingClientRect(), sc = 160 / aimBox.width;
      bands.setAttribute('d', `M${TIP_L} L${REST[0] + dx * sc} ${REST[1] + dy * sc} L${TIP_R}`);
      if (m3) m3.pull(dx / R, dy / R);
      // điểm nhắm trong hàng chữ: dx ∈ [-R, R] → trái..phải, dy ∈ [0, R] → hàng trên..dưới
      const kb = keysBox(), x = kb.left + ((dx / R + 1) / 2) * kb.width, y = kb.top + Math.max(0, dy / R) * kb.height;
      let best = aimed, bd = Infinity;
      chips.forEach((c, i) => { const r = c.getBoundingClientRect(), dd = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); if (dd < bd) { bd = dd; best = i; } });
      aim(best);
      return d;
    };
    const reset = () => { ball.style.transform = ''; bands.setAttribute('d', BAND0); };
    ball.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY, d: 0 }; ball.setPointerCapture(e.pointerId); ball.classList.add('is-pull'); gate.classList.add('ss-da-ban'); e.preventDefault(); });
    ball.addEventListener('pointermove', (e) => { if (start) start.d = pull(e.clientX - start.x, e.clientY - start.y); });
    const up = () => { if (!start) return; const far = start.d > 14; start = null; ball.classList.remove('is-pull'); reset(); if (m3) m3.release(far); if (far) shoot(); };
    ball.addEventListener('pointerup', up);
    ball.addEventListener('pointercancel', () => { start = null; ball.classList.remove('is-pull'); reset(); if (m3) m3.release(false); });
    // Bàn phím trên phím đạn: ← → nhắm, Enter / Space bắn
    ball.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); aim(aimed + (e.key === 'ArrowLeft' ? -1 : 1)); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shoot(); }
    });
  }

  /** Bắn chữ đang nhắm: phím đạn bay vòng cung, xoay một vòng rồi cắm vào hồng tâm đang chờ, tới nơi thì điền chữ (lobby-roster.js tự kiểm khi đủ 6).
   *  Chạm nhanh nhiều chữ trong lúc đạn đang bay: các phát xếp hàng bay lần lượt, không mất chữ nào. */
  const hang = [];
  function shoot() {
    if (aimed < 0) return;
    if (m3 && !ball.classList.contains('is-pull')) m3.kick(); /* chạm phím / Enter: chuột vẫn giật nhẹ như vừa bắn */
    hang.push(aimed);
    if (!flying) next();
  }
  function next() {
    const i = hang.shift();
    if (i === undefined) { flying = false; ball.classList.remove('is-empty'); aim(aimed); return; }
    const clean = () => input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean().length >= 6) input.value = '';
    const ch = ALPHA[i], slots = gate.querySelectorAll('.gate-slots span'), slot = slots[Math.min(clean().length, 5)];
    ball.querySelector('span').textContent = ch;
    const put = () => {
      input.value = (clean() + ch).slice(0, 6);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (slot) { slot.classList.remove('is-hit'); void slot.offsetWidth; slot.classList.add('is-hit'); }
      gate.classList.add('ss-da-ban');
      const bia = gate.querySelector('.ss-bia-to'); if (bia) { bia.classList.remove('is-rung'); void bia.getBoundingClientRect(); bia.classList.add('is-rung'); }
      chips[i].classList.remove('is-shot'); void chips[i].offsetWidth; chips[i].classList.add('is-shot');
    };
    if (reduced() || !slot || !ball.animate) { put(); next(); return; }
    const a = ball.getBoundingClientRect(), b = slot.getBoundingClientRect();
    const fly = document.createElement('span');
    fly.className = 'ss-fly'; fly.textContent = ch;
    fly.style.left = a.left + 'px'; fly.style.top = a.top + 'px'; fly.style.width = a.width + 'px'; fly.style.height = a.height + 'px';
    document.body.appendChild(fly);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    flying = true; ball.classList.add('is-empty');
    fly.animate([
      { transform: 'perspective(600px) translate3d(0, 0, 0) scale(1) rotateX(0) rotateY(0) rotate(0)' }, /* lộn vòng 3D trên đường bay */
      { transform: `perspective(600px) translate3d(${dx * .5}px, ${dy * .62 - 40}px, 80px) scale(.95) rotateX(200deg) rotateY(120deg) rotate(90deg)`, offset: .55 },
      { transform: `perspective(600px) translate3d(${dx}px, ${dy}px, 0) scale(.62) rotateX(360deg) rotateY(360deg) rotate(${(i % 3) * 6 - 6}deg)` },
    ], { duration: hang.length ? 260 : 420, easing: 'cubic-bezier(.3,.6,.4,1)' }).onfinish = () => { fly.remove(); put(); next(); };
  }

  // ── Hộp "Xác minh thành công": chọn Lớp, rồi Tên, rồi "Vào hệ thống" ──
  /* Hộp "Xác minh thành công" (25/12/2026 bản 2): 3 bước ngắn cho vui, đỡ rối giữa 17 lớp một lúc —
     Khối (thẻ to, mỗi khối một màu) › Lớp (bia tròn, bấm là "trúng bia" rồi tự sang bước sau) › Tên (thẻ có chữ cái đầu).
     Chọn xong tên: "Chào em!" + giấy màu, nút Vào hệ thống sáng lên. Thanh bước trên cùng bấm được để quay lại. */
  const KHOI_MAU = ['#e8664f', '#3f9a62', '#2f7fc4', '#8a5cc8', '#d99a1e', '#d0548c', '#2a9d9a'];
  const gradeOf = (c) => { const m = String(c).match(/\d+/); return m ? m[0] : '?'; };
  const tenGoi = (n) => { const w = String(n).trim().split(/\s+/); return w[w.length - 1] || n; }; /* Trần Bình → Bình, như cô gọi em */
  const mauTen = (n) => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return KHOI_MAU[h % KHOI_MAU.length]; };
  function success(d) {
    const students = d.students || [], school = students[0] && students[0].school;
    const classes = [...new Set(students.map((s) => s.className).filter(Boolean))].sort(byVi);
    const grades = [...new Set(classes.map(gradeOf))].sort(byVi);
    const me = window.EduLobbyRoster && window.EduLobbyRoster.readMe();
    let cls = classes.length === 1 ? classes[0] : (me && me.s === school && classes.includes(me.c) ? me.c : ''), name = '';
    /* ít lớp (≤ 6) hoặc chỉ 1 khối: bỏ bước Khối */
    const coKhoi = grades.length > 1 && classes.length > 6;
    let khoi = cls ? gradeOf(cls) : (coKhoi ? '' : grades[0] || '');
    const box = document.createElement('div');
    box.className = 'ss-ok';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'ssOkT');
    const mauK = (g) => KHOI_MAU[Math.max(0, grades.indexOf(g)) % KHOI_MAU.length];
    let vuaChon = '', lan = 0;
    const draw = () => {
      const buoc = !khoi ? 'khoi' : !cls ? 'lop' : !name ? 'ten' : 'xong';
      const names = cls ? students.filter((s) => s.className === cls).map((s) => s.name).sort((a, b) => byVi(tenGoi(a), tenGoi(b)) || byVi(a, b)) : []; /* theo tên gọi như sổ điểm danh: An, Bình, Châu… */
      const ds3 = [coKhoi && ['khoi', 'Khối', khoi], classes.length > 1 && ['lop', 'Lớp', cls], ['ten', 'Tên', name && tenGoi(name)]].filter(Boolean);
      const thu = ds3.findIndex((x) => x[0] === buoc);
      const pill = ([k, label, val], i) => `<button type="button" class="ss-step${k === buoc ? ' is-on' : ''}${val ? ' is-done' : ''}" data-back="${k}"${val ? '' : ' disabled'}${k === buoc ? ' aria-current="step"' : ''}><i>${val ? '✓' : i + 1}</i><span>${label}${val ? `<b>${esc(val)}</b>` : ''}</span></button>`;
      const steps = `<nav class="ss-steps" aria-label="Các bước">${ds3.map(pill).join('<span class="ss-step-noi" aria-hidden="true"></span>')}</nav>`;
      const dem = thu >= 0 ? `<span class="ss-ok-dem">Bước ${thu + 1}/${ds3.length}</span>` : '';
      let body = '';
      if (buoc === 'khoi') {
        body = `<p class="ss-ok-h">${dem}Em học khối mấy?</p><div class="ss-khoi">${grades.map((g) => { const n = classes.filter((c) => gradeOf(c) === g).length;
          return `<button type="button" data-k="${esc(g)}" style="--m:${mauK(g)}"><b>${esc(g)}</b><span>Khối ${esc(g)}</span><small>${n} lớp</small></button>`; }).join('')}</div>`;
      } else if (buoc === 'lop') {
        const ds = classes.filter((c) => gradeOf(c) === khoi || !coKhoi);
        body = `<p class="ss-ok-h">${dem}Bấm vào lớp của em${coKhoi ? ` <small>· Khối ${esc(khoi)}</small>` : ""}</p><div class="ss-bia" style="--m:${mauK(khoi)}">${ds.map((c) => `<button type="button" data-c="${esc(c)}"${c === vuaChon ? ' class="is-trung"' : ''}><span>${esc(c)}</span></button>`).join('')}</div>`;
      } else if (buoc === 'ten') {
        const tim = names.length > 12 ? `<label class="ss-tim"><span class="sr-only">Tìm tên</span><input type="search" data-tim placeholder="Gõ tên em để tìm nhanh" autocomplete="off" spellcheck="false"></label>` : '';
        body = `<p class="ss-ok-h">${dem}Em là ai trong lớp ${esc(cls)}?</p>${tim}<div class="ss-ten">${names.map((n) => `<button type="button" data-n="${esc(n)}" style="--m:${mauTen(n)}"><i aria-hidden="true">${esc(tenGoi(n).charAt(0).toUpperCase())}</i><span>${esc(n)}</span></button>`).join('')}</div>`;
      } else {
        body = `<div class="ss-chao" style="--m:${mauTen(name)}"><span class="ss-chao-av" aria-hidden="true">${esc(tenGoi(name).charAt(0).toUpperCase())}</span>
          <p class="ss-chao-t">Chào <b>${esc(tenGoi(name))}</b>!</p><p class="ss-chao-s">${esc(name)} · Lớp ${esc(cls)}</p>
          <span class="ss-giay" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i};--x:${(i * 37 + 7) % 96}%;--d:${(i * 73) % 9 * 70}ms;--r:${(i * 151) % 360}deg;--s:${.8 + (i * 29) % 5 / 10}"></i>`).join('')}</span></div>`;
      }
      box.innerHTML = `<div class="ss-ok-card ss-b-${buoc}${lan++ ? ' is-lai' : ''}">
        <div class="ss-ok-dau"><span class="ss-ok-tick" aria-hidden="true"><i class="fa-solid fa-check"></i></span>
        <h2 id="ssOkT">Xác minh thành công</h2></div>
        ${steps}<div class="ss-ok-body" aria-live="polite">${body}</div>
        <div class="ss-ok-nut">${buoc === 'xong' ? '<button type="button" class="ss-ok-go" data-go>Vào hệ thống <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button><button type="button" class="ss-ok-later" data-back="ten">Không phải em</button>' : '<button type="button" class="ss-ok-later" data-later>Chọn sau</button>'}</div>
      </div>`;
      /* Con trỏ đặt vào hộp (không vào ô đầu: viền focus trông như đã chọn sẵn "Khối 3"); bàn phím: Tab là tới ô đầu.
         Bước Xong: con trỏ ở nút Vào hệ thống (Enter là vào). Bước Tên có ô tìm: con trỏ vào ô tìm (gõ luôn). */
      const card = box.querySelector('.ss-ok-card'); card.tabIndex = -1;
      const dich = box.querySelector('[data-go]') || (!coarse() && box.querySelector('[data-tim]')) || card;
      dich.focus({ preventScroll: true });
    };
    const close = () => { box.remove(); document.removeEventListener('keydown', esc_); document.getElementById('studentName')?.focus({ preventScroll: true }); };
    const esc_ = (e) => { if (e.key === 'Escape') close(); };
    let ban = false;
    /* ô tìm tên (lớp > 12 em): gõ không dấu cũng được; còn 1 tên thì Enter là chọn */
    const bo = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
    box.addEventListener('input', (e) => {
      if (!e.target.matches('[data-tim]')) return;
      const q = bo(e.target.value.trim());
      box.querySelectorAll('.ss-ten [data-n]').forEach((b) => { b.hidden = !!q && !bo(b.dataset.n).includes(q); });
    });
    box.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.matches('[data-tim]')) return;
      const con = [...box.querySelectorAll('.ss-ten [data-n]')].filter((b) => !b.hidden);
      if (con.length === 1) { e.preventDefault(); con[0].click(); }
    });
    box.addEventListener('click', (e) => {
      if (ban) return;
      const k = e.target.closest('[data-k]'), c = e.target.closest('[data-c]'), n = e.target.closest('[data-n]'), back = e.target.closest('[data-back]');
      if (k) { khoi = k.dataset.k; cls = ''; name = ''; draw(); return; }
      if (c) {
        /* "trúng bia": bia rung + vòng toả ra, rồi mới sang bước Tên */
        vuaChon = c.dataset.c; c.classList.add('is-trung');
        const go = () => { ban = false; cls = vuaChon; name = ''; draw(); };
        if (reduced()) go(); else { ban = true; setTimeout(go, 380); }
        return;
      }
      if (n) { name = n.dataset.n; draw(); return; }
      if (back && !back.disabled) {
        const b = back.dataset.back;
        if (b === 'khoi') { khoi = ''; cls = ''; name = ''; }
        else if (b === 'lop') { cls = ''; name = ''; if (!coKhoi) khoi = grades[0] || ''; }
        else name = '';
        draw(); return;
      }
      if (e.target.closest('[data-go]') && name) { if (window.EduLobbyRoster) window.EduLobbyRoster.pick(school, cls, name); close(); return; }
      if (e.target.closest('[data-later]')) close();
    });
    document.addEventListener('keydown', esc_);
    document.body.appendChild(box);
    draw();
  }

  function bad(d) {
    if (!gate) return;
    const box = gate.querySelector('.gate-code');
    if (d && d.notFound) { const sai = input.value; setTimeout(() => { if (input.value.length === 6 && input.value === sai) { /* em đã gõ mã khác trong lúc chờ: không xoá nhầm */ input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); $('classCodeStatus').textContent = 'Mã chưa đúng, em nhập lại từ đầu nhé.'; $('classCodeStatus').classList.add('is-error'); } }, 900); }
    if (box) box.classList.add('is-bad');
  }

  /** Cổng phủ cả trang khi đang khoá (body.needs-school-code); mở khoá thì trả trang về như cũ. */
  let home = null; /* chỗ cũ của khung trong .lobby-card: khung phủ trang thì dời ra <body> (tránh khung cha có backdrop-filter giữ position:fixed) */
  function sync() {
    const lobby = $('lobby');
    /* chỉ phủ khi đang ở sảnh: đang làm bài / xem kết quả (#lobby display:none, quiz-engine.js) thì không che */
    const on = document.body.classList.contains('needs-school-code') && !(lobby && lobby.style.display === 'none');
    document.body.classList.toggle('ss-full', on);
    const g = $('codeGate');
    if (g && on && g.parentNode !== document.body) { home = { p: g.parentNode, n: g.nextSibling }; document.body.appendChild(g); }
    else if (g && !on && home && g.parentNode === document.body) { home.p.insertBefore(g, home.n); home = null; }
    if (on && build()) bat3D();
    if (m3) { if (on && !document.hidden) m3.start(); else m3.stop(); }
    if (built) { tamChay(on); if (on) henVua(); }
    if (on && build() && !coarse()) setTimeout(() => { if (document.body.classList.contains('ss-full') && document.activeElement !== input) input.focus({ preventScroll: true }); }, 60);
  }

  function init() {
    if (!$('codeGate')) return;
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if ($('lobby')) new MutationObserver(sync).observe($('lobby'), { attributes: true, attributeFilter: ['style'] });
    sync();
    document.addEventListener('visibilitychange', () => { if (built) tamChay(document.body.classList.contains('ss-full')); if (m3) { if (!document.hidden && document.body.classList.contains('ss-full')) m3.start(); else m3.stop(); } });
    document.addEventListener('edu:code-ok', (e) => { if (e.detail && e.detail.students && e.detail.students.length) success(e.detail); });
    document.addEventListener('edu:code-bad', (e) => bad(e.detail));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
