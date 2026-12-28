/* ============================================================
   js/tro-giup/tro-giup.js — khung "Hỏi Ram": hỏi cách làm bài, bài hôm nay, các mục trên trang (28/12/2026).
     • Trang chủ: nằm sẵn trong #lobbyHoi. • Lúc làm bài: nút "Hỏi Ram" cạnh thanh tiến độ, mở khung bên phải
       (màn rộng: phần câu hỏi tự thu lại nhường chỗ; điện thoại: khung trượt lên từ dưới).
   Câu trả lời: js/tro-giup/tro-giup-core.js — soạn sẵn, tìm ngay trên máy. Không AI, không mạng, không nói đáp án.
   ============================================================ */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const T = window.EduTroGiup;
  if (!T) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = (el) => (window.EduRam && el ? window.EduRam.dung(el) : { lam() {} }); // robot 3D, js/tro-giup/ram.js
  const S = () => { try { return State; } catch (e) { return null; } }; // js/quiz-engine.js
  const dangLam = () => { const e = $('exam'); return !!e && getComputedStyle(e).display !== 'none'; };

  function tinhHuong() {
    const p = window.EduBaiHomNay && window.EduBaiHomNay.xem(), chon = window.EduLobbyBai && window.EduLobbyBai.dangChon();
    const thieu = $('btnStart')?.disabled ? ($('startHint')?.textContent || '').trim() : '';
    const c = {
      noi: 'sanh', ten: !!($('studentName')?.value && $('studentClass')?.value), thieu,
      bai: p ? { vua: p.vua, nay: p.nay, toi: p.toi } : null, nguon: p ? p.nguon : '', lop: p ? p.lop : '', dangLam: chon ? chon.b : null, k: chon ? chon.k : '', tuChon: !!(p && p.nay && chon && !chon.k),
      tra: p ? p.rows.filter((r) => r.bai).map((r) => p.ta({ bai: r.bai })) : [],
    };
    const s = S();
    if (dangLam() && s && s.questions && s.questions.length) {
      c.noi = 'bai'; c.kt = s.examMode === 'test';
      c.loai = (s.questions[s.current] || {}).type;
      const so = (id) => parseInt($(id)?.textContent, 10) || 0;
      c.q = { i: s.current + 1, n: s.questions.length, xong: so('legendAnswered'), co: so('legendFlagged') };
    }
    return c;
  }

  // Hai hình bấm được: xem Ram làm mẫu cách vào bài ôn / bài kiểm tra (js/tro-giup/lam-mau.js)
  const MAN = (trong) => `<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="3" y="3" width="58" height="36" rx="5" fill="#fff" stroke="#2b3648" stroke-width="3"/><path d="M24 46h16" stroke="#2b3648" stroke-width="4" stroke-linecap="round"/>${trong}</svg>`;
  const MAU = [['on', 'Bài ôn luyện', MAN('<path d="M12 14h26M12 22h18M12 30h22" stroke="#b7c3cf" stroke-width="4" stroke-linecap="round"/><path d="M41 23l5 5 9-11" fill="none" stroke="#2f8a52" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')],
    ['thi', 'Bài kiểm tra', MAN('<path d="M12 14h18M12 22h14M12 30h16" stroke="#b7c3cf" stroke-width="4" stroke-linecap="round"/><circle cx="45" cy="21" r="10" fill="#fbe3c4" stroke="#c9680f" stroke-width="3"/><path d="M45 15v6l4 3" fill="none" stroke="#c9680f" stroke-width="3" stroke-linecap="round"/>')]];
  function lamMau(ten) {
    if (!window.EduLamMau) return;
    const s = $('lobby') && !dangLam();
    window.EduLamMau.mo(ten, { xong: s ? () => chi($(ten === 'thi' ? 'lobbyDoiBai' : 'btnStart')) : null });
  }

  /** Dựng 1 khung hỏi đáp trong el. dong = khung lúc làm bài (có nút đóng). Ram luôn đứng cạnh các câu gợi ý. */
  function khung(el, dong) {
    el.classList.add('tg');
    el.innerHTML = `${dong ? '<header class="tg-dau"><h2>Hỏi Ram</h2><button type="button" class="tg-dong" aria-label="Đóng khung hỏi"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></header>'
      : `<div class="tg-mau"><h2>Xem Ram làm mẫu</h2>${MAU.map(([id, chu, hinh]) => `<button type="button" data-mau="${id}">${hinh}<span>${chu}</span></button>`).join('')}</div>`}
      <div class="tg-log" role="log" aria-live="polite" tabindex="0" aria-label="Câu hỏi và trả lời"></div>
      <div class="tg-duoi"><button type="button" class="tg-ram" aria-label="Bấm vào Ram để nghe lời nhắc"></button><div class="tg-goi" role="group" aria-label="Câu hỏi gợi ý"></div></div>
      <form class="tg-gui"><input type="text" maxlength="120" autocomplete="off" placeholder="Gõ câu em muốn hỏi" aria-label="Câu em muốn hỏi"><button type="submit">Hỏi</button></form>`;
    const log = el.querySelector('.tg-log'), goi = el.querySelector('.tg-goi'), o = el.querySelector('input');
    const mat = R(el.querySelector('.tg-ram')); let nhac = 0;
    let daHoi = false, cu = '';
    const veGoi = (ds) => { goi.innerHTML = ds.map((x) => `<button type="button">${esc(x)}</button>`).join(''); };
    const them = (html, lop) => { const d = document.createElement('div'); d.className = lop; d.innerHTML = html; log.appendChild(d); while (log.children.length > 24) log.firstChild.remove(); return d; };
    function moDau(ep) {
      if (daHoi && !ep) return;
      const c = tinhHuong(), k = T.chao(c) + T.goiY(c).join();
      if (k === cu && !ep) return;
      cu = k; daHoi = false; el.classList.remove('da-hoi'); log.innerHTML = '';
      them(`<p>${esc(T.chao(c))}</p>`, 'tg-tl'); mat.lam('vay'); veGoi(T.goiY(c));
    }
    function hoi(chu) {
      const q = String(chu || '').trim();
      if (!q) return;
      const c = tinhHuong(), r = T.traLoi(q, c);
      daHoi = true; el.classList.add('da-hoi');
      const h = them(esc(q), 'tg-hoi');
      const dong1 = r.t.filter((x) => !x.startsWith('• ')), y = r.t.filter((x) => x.startsWith('• '));
      let html = '', daY = false;
      r.t.forEach((x) => { if (x.startsWith('• ')) { if (!daY) { daY = true; html += `<ul>${y.map((z) => `<li>${esc(z.slice(2))}</li>`).join('')}</ul>`; } } else html += `<p>${esc(x)}</p>`; });
      if (!dong1.length && !y.length) return;
      if (r.lam && c.noi === 'sanh') html += `<button type="button" class="tg-lam" ${r.lam.chon ? `data-chon="${r.lam.chon}"` : `data-bam="${r.lam.bam}"`}>${esc(r.lam.chu)}</button>`;
      if (r.mau && window.EduLamMau && window.EduLamMau.co(r.mau)) html += `<button type="button" class="tg-lam" data-mau="${r.mau}">Xem Ram làm mẫu</button>`;
      them(html, 'tg-tl');
      veGoi(r.goi.concat(T.goiY(c)).filter((x, i, a) => a.indexOf(x) === i && x !== q).slice(0, 2));
      mat.lam(r.id === 'khong-hieu' ? 'nghi' : r.id === 'cam-on' ? 'vui' : 'noi', 2);
      log.scrollTop = Math.max(0, h.offsetTop - 8); // thấy câu hỏi rồi đọc xuống
    }
    goi.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { hoi(b.textContent); if (!goi.contains(document.activeElement)) goi.querySelector('button')?.focus({ preventScroll: true }); } });
    el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); hoi(o.value); o.value = ''; });
    // Phím tắt của màn làm bài (mũi tên, F, Enter) không chạy khi em đang gõ trong khung
    el.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
    log.addEventListener('click', (e) => {
      const b = e.target.closest('.tg-lam');
      if (!b || b.dataset.mau) return;
      if (b.dataset.chon) { document.querySelector(`#lobbyLoTrinh [data-the="${b.dataset.chon}"]`)?.click(); chi($('btnStart')); } else chi($(b.dataset.bam));
    });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-mau]'); if (b) lamMau(b.dataset.mau); });
    el.querySelector('.tg-ram').addEventListener('click', () => { // lời nhắc thay lời cũ, không dồn thành đống
      log.querySelector('.is-nhac')?.remove();
      them(`<p>${esc(T.NHAC[nhac++ % T.NHAC.length])}</p>`, 'tg-tl is-nhac'); log.scrollTop = log.scrollHeight; mat.lam('vui');
    });
    o.addEventListener('input', () => { if (o.value.length === 1) mat.lam('nghi'); }); // em bắt đầu gõ: Ram lắng nghe
    return { moDau, hoi, o };
  }
  /** Chỉ chỗ cần bấm: đưa vào màn, viền sáng 2 giây. */
  function chi(n) {
    if (!n) return;
    n.scrollIntoView({ block: 'nearest' }); n.focus({ preventScroll: true });
    n.classList.add('tg-chi'); setTimeout(() => n.classList.remove('tg-chi'), 2200);
  }

  // ── Trang chủ ──
  const nha = $('lobbyHoi');
  if (nha) {
    const k = khung(nha), moi = () => setTimeout(() => k.moDau(), 150);
    k.moDau(true);
    window.addEventListener('edu:bai-hom-nay', moi);
    $('studentName')?.addEventListener('change', () => setTimeout(() => k.moDau(true), 150)); // đổi em khác → xoá chuyện cũ
    document.querySelector('#lobby .lobby-card')?.addEventListener('change', moi); // đổi lớp, đổi bài, tick cam kết → lời mở đầu theo việc đang thiếu
    $('examModeToggle')?.addEventListener('click', moi);
    document.addEventListener('edu:code-ok', moi);
    setTimeout(moi, 700);
  }

  // ── Cổng Xác minh trường (js/lobby-slingshot.js phủ cả trang): Ram đứng trên mái trường, bên phải là bảng 3 bước vào học ──
  let cong = null;
  function dungCong() {
    const gate = $('codeGate'), o = $('classCode');
    if (cong || !gate || !o || !document.body.classList.contains('ss-full')) return;
    const ram = document.createElement('div'), bang = document.createElement('div');
    ram.className = 'ss-ram';
    ram.innerHTML = '<div class="ss-loi"><b>Ram</b><div aria-live="polite"></div><div class="ss-loi-goi" role="group" aria-label="Hỏi Ram"></div></div>';
    bang.className = 'ss-bang';
    bang.innerHTML = '<ol aria-label="Ba bước vào học"><li class="is-nay">Nhập mã trường<small></small></li><li>Chọn lớp và tên em</li><li>Làm bài hôm nay</li></ol>';
    gate.append(ram, bang);
    const loi = ram.querySelector('[aria-live]'), goi = ram.querySelector('.ss-loi-goi'), r = R(ram), nay = bang.querySelector('li');
    const noi = (ds, hoi) => { loi.innerHTML = ds.map((x) => `<p>${esc(x)}</p>`).join(''); goi.innerHTML = hoi.map((x) => `<button type="button">${esc(x)}</button>`).join(''); };
    const so = () => o.value.toUpperCase().replace(/[^A-Z0-9]/g, '').length;
    let n = -1, sai = false;
    const ve = () => {
      const m = so(); if (m === n) return;
      const len = m > n && n >= 0, giu = sai && m === 0; n = m; // giu: cổng vừa xoá 6 ô vì sai mã → để yên câu báo sai cho em đọc
      if (m > 0) sai = false;
      nay.style.setProperty('--n', n); nay.querySelector('small').textContent = `Đã có ${n} trên 6 chữ`;
      if (giu) return;
      noi([T.chao({ noi: 'cong', n })], T.goiY({ noi: 'cong' }));
      if (len) r.lam(n >= 6 ? 'nghi' : 'noi');
    };
    ve(); r.lam('vay');
    o.addEventListener('input', ve);
    document.addEventListener('edu:code-bad', (e) => { const d = e.detail || {}; sai = !!d.notFound; noi([sai ? T.chao({ noi: 'cong', n: 0, sai: true }) : d.msg || 'Chưa kiểm tra được mã. Em thử lại nhé.'], ['Em không có mã', 'Mã trường là gì?']); r.lam('nghi'); });
    document.addEventListener('edu:code-ok', () => r.lam('vui'));
    goi.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const t = T.traLoi(b.textContent, { noi: 'cong', n }); noi(t.t, t.goi.filter((x) => !/Bắt đầu|tên em/.test(x)).concat(T.goiY({ noi: 'cong' })).filter((x, i, a) => a.indexOf(x) === i && x !== b.textContent).slice(0, 2)); r.lam(t.id === 'cach-nhap' ? 'chi' : 'noi'); goi.querySelector('button')?.focus({ preventScroll: true }); });
    ram.addEventListener('click', (e) => { if (e.target.closest('.ram')) r.lam('vui'); });
    cong = r;
  }
  dungCong(); setTimeout(dungCong, 400);
  if ($('codeGate')) new MutationObserver(dungCong).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // ── Lúc làm bài ──
  const exam = $('exam'), dock = $('a11yFabDock');
  if (exam && dock) {
    const nut = document.createElement('button');
    nut.type = 'button'; nut.id = 'tgNut'; nut.className = 'tg-nut'; nut.setAttribute('aria-expanded', 'false'); nut.setAttribute('aria-controls', 'tgBai');
    nut.innerHTML = `<span class="tg-mat"><img src="img/ram/ram-mat.webp" alt="" width="30" height="30" decoding="async"></span><span class="tg-chu">Hỏi Ram</span>`;
    dock.before(nut);
    const hop = document.createElement('aside');
    hop.id = 'tgBai'; hop.className = 'tg-bai'; hop.hidden = true; hop.setAttribute('aria-label', 'Hỏi Ram cách làm bài');
    exam.appendChild(hop);
    let k = null;
    const mo = (on) => {
      if (on && !k) { k = khung(hop, true); hop.querySelector('.tg-dong').addEventListener('click', () => { mo(false); nut.focus(); }); }
      hop.hidden = !on; exam.classList.toggle('tg-mo', on); nut.setAttribute('aria-expanded', String(on));
      if (on) { k.moDau(true); hop.querySelector('.tg-goi button')?.focus({ preventScroll: true }); }
    };
    nut.addEventListener('click', () => mo(hop.hidden));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !hop.hidden && hop.contains(document.activeElement)) { mo(false); nut.focus(); } });
    // Nộp bài / về trang chủ → đóng khung
    new MutationObserver(() => { if (!hop.hidden && !dangLam()) mo(false); }).observe(exam, { attributes: true, attributeFilter: ['style'] });
  }
})();
