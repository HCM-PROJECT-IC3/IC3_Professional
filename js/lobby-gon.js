/* ============================================================
   js/lobby-gon.js — sảnh index.html gọn cho học sinh (25/12/2026).
   Ít chữ, ít ô, ít chỗ dễ nhầm:
     • Thẻ "Em là ai": chọn xong Tên (hoặc máy nhớ sẵn) thì Trường / Lớp / Tên gộp thành 1 thẻ
       "Trần Bình · Lớp 4A6 · TH Phong Phú 2  [Không phải em]" — ẩn các ô chọn đi.
     • Chương trình + Cấp độ tự chọn theo lớp (quiz-engine.js applyClassGradeDefaults) → chỉ còn 1 dòng
       "Spark LV2 · theo lớp 4  [Đổi]"; bấm Đổi mới hiện 2 ô chọn.
     • Bài học chỉ làm kiểu Ôn luyện → ẩn cặp nút Ôn luyện / Kiểm tra (nút Kiểm tra mờ dễ làm em bấm thử).
   Chỉ ẩn / hiện, không đổi giá trị nào của form → quy tắc bật nút Bắt đầu vẫn ở quiz-engine.js. 0 mạng.
   ============================================================ */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const txt = (sel) => (sel && sel.selectedIndex >= 0 && sel.value ? sel.options[sel.selectedIndex].text.trim() : '');

  // ── 1. Thẻ "Em là ai" ──
  function theEm() {
    const col = document.querySelector('#lobby .lobby-col-1'), s = $('studentSchool'), c = $('studentClass'), n = $('studentName');
    if (!col || !c || !n) return;
    let card = $('meCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'meCard';
      card.className = 'me-card';
      card.setAttribute('role', 'status');
      card.innerHTML = '<span class="me-card-av" aria-hidden="true"></span><span class="me-card-t"><b></b><small></small></span>'
        + '<button type="button" class="code-change me-card-doi">Không phải em</button>';
      $('lobbyStep1')?.after(card);
      card.querySelector('button').addEventListener('click', () => {
        if (window.EduLobbyRoster?.forgetMe) window.EduLobbyRoster.forgetMe();
        else { n.value = ''; n.dispatchEvent(new Event('change', { bubbles: true })); }
        setTimeout(() => { (c.closest('.form-group')?.querySelector('.ui-select-btn, [role="combobox"], button') || c).focus?.(); }, 80);
      });
    }
    const on = !!(n.value && c.value);
    col.classList.toggle('is-gon', on);
    card.hidden = !on;
    if (!on) return;
    const ten = n.value.trim();
    const goc = ten.split(/\s+/).pop() || ten; // chữ cái đầu của TÊN (Trần Bình → B), giống cách cô gọi em
    card.querySelector('.me-card-av').textContent = goc.charAt(0).toUpperCase();
    card.querySelector('b').textContent = ten;
    card.querySelector('small').innerHTML = `Lớp ${esc(c.value)}${s && s.value ? ' · ' + esc(s.value) : ''}`;
  }

  // ── 2. Chương trình + Cấp độ: 1 dòng tóm tắt ──
  let ctMo = false;
  function chuongTrinh() {
    const cat = $('categorySelect'), lv = $('levelSelect'), row = cat && cat.closest('.form-row'), col = document.querySelector('#lobby .lobby-col-2');
    if (!row || !lv || !col) return;
    let line = $('lobbyCt');
    if (!line) {
      line = document.createElement('div');
      line.id = 'lobbyCt';
      line.className = 'lobby-ct';
      line.innerHTML = '<span class="lobby-ct-t"><b></b><small></small></span><button type="button" class="code-change" aria-expanded="false">Đổi</button>';
      row.before(line);
      line.querySelector('button').addEventListener('click', () => {
        ctMo = !ctMo; chuongTrinh();
        if (ctMo) setTimeout(() => (row.querySelector('.ui-select-btn, [role="combobox"]') || cat).focus?.(), 30);
      });
    }
    // Đề giáo viên soạn (?de=) đã ẩn hẳn hàng này → không cần dòng tóm tắt
    const de = row.hasAttribute('hidden');
    line.hidden = de;
    col.classList.toggle('ct-gon', !de && !ctMo);
    row.classList.toggle('gon-an', !de && !ctMo);
    if (de) return;
    const c = txt(cat), l = txt(lv);
    const cot = c.split(/[\s(]/)[0];
    line.querySelector('b').textContent = l && cot && l.toLowerCase().startsWith(cot.toLowerCase()) ? l : [c, l].filter(Boolean).join(' · ');
    const g = parseInt(($('studentClass')?.value || '').match(/\d+/)?.[0], 10);
    line.querySelector('small').textContent = g ? `Chọn sẵn theo lớp ${g}` : 'Chương trình và cấp độ';
    const b = line.querySelector('button');
    b.textContent = ctMo ? 'Xong' : 'Đổi';
    b.setAttribute('aria-expanded', String(ctMo));
    b.setAttribute('aria-label', ctMo ? 'Thu gọn chọn chương trình' : 'Đổi chương trình hoặc cấp độ');
  }

  // ── 3. Cách làm bài: Bài học chỉ có Ôn luyện → ẩn cặp nút ──
  function cachLam() {
    const test = $('examModeTestBtn'), col = document.querySelector('#lobby .lobby-col-3');
    if (!test || !col) return;
    col.classList.toggle('mode-gon', test.disabled);
    $('examModeToggle')?.closest('.form-group')?.classList.toggle('gon-an', test.disabled);
  }

  // ── 4. Chế độ "nhanh" (25/12/2026 bản 3): biết em là ai rồi thì trang chỉ còn 1 việc chính —
  //    khung lớn "Bài em sắp làm · [Bắt đầu]" (bỏ dòng chào: tên đã ở thẻ em bên cạnh), thẻ em nhỏ bên cạnh. Chọn bài / chương trình / Kiểm tra
  //    ít dùng → gom vào nút "Chọn bài khác" (mở ra ngay dưới khung chính). Đề giáo viên giao (?de=) giữ bố cục cũ.
  let chon = false;
  function nhanh() {
    const card = document.querySelector('#lobby .lobby-card'), col3 = document.querySelector('#lobby .lobby-col-3'), btn = $('btnStart');
    if (!card || !col3 || !btn) return;
    const de = !!document.querySelector('.custom-exam-banner');
    const n = $('studentName')?.value || '', mt = $('minitestSelect');
    const on = !!(n && $('studentClass')?.value) && !de;
    const coBai = !mt || !!mt.value;
    const mo = on && (chon || !coBai);
    card.classList.toggle('is-nhanh', on);
    // Chưa biết em là ai (đang xác minh / chọn lớp, tên): ẩn nhóm Luyện thêm — em làm xong việc chính trước, không bị kéo đi chỗ khác
    document.body.classList.toggle('chua-biet-em', !(n && $('studentClass')?.value));
    card.classList.toggle('is-chon', mo);
    let doi = $('lobbyDoiBai');
    if (!doi) {
      doi = document.createElement('button'); doi.type = 'button'; doi.id = 'lobbyDoiBai'; doi.className = 'lobby-doi-bai';
      doi.setAttribute('aria-controls', 'minitestGroup');
      btn.after(doi);
      doi.addEventListener('click', () => {
        chon = !chon; nhanh();
        if (chon) {
          const c2 = document.querySelector('#lobby .lobby-col-2');
          c2?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
          c2?.querySelector('#mtModeToggle .is-active, #mtModeToggle button')?.focus({ preventScroll: true });
        } else btn.focus({ preventScroll: true });
      });
    }
    doi.hidden = !on;
    doi.innerHTML = mo ? '<i class="fa-solid fa-chevron-up" aria-hidden="true"></i> Thu gọn' : '<i class="fa-solid fa-list" aria-hidden="true"></i> Chọn bài khác';
    doi.setAttribute('aria-expanded', String(mo));
    // Ôn luyện / Kiểm tra: chỉ hiện khi mở "Chọn bài khác" (đang Kiểm tra thì giữ hiện để em thấy rõ)
    const test = document.querySelector('#examModeToggle .is-active')?.dataset.examMode === 'test';
    $('examModeToggle')?.closest('.form-group')?.classList.toggle('nhanh-an', on && !mo && !test);
  }

  // ── 5. Luyện thêm (25/12/2026 bản 4): Thử thách / Góc học tập / Đấu trường / Thêm không nằm giữa màn nữa —
  //    màn rộng (có thanh trái) dời vào nhóm "Luyện thêm" ở thanh trái; màn hẹp để ở cuối trang như cũ.
  function placeExtras() {
    const ex = $('lobbyExtras'), side = $('lobbySideHoc'), home = document.querySelector('#lobby .lobby-col-more');
    if (!ex || !side || !home) return;
    const mq = window.matchMedia('(min-width: 1100px)');
    const put = () => {
      if (mq.matches && ex.parentNode !== side) { side.appendChild(ex); document.body.classList.add('hoc-o-ben'); }
      else if (!mq.matches && ex.parentNode === side) { home.appendChild(ex); document.body.classList.remove('hoc-o-ben'); }
    };
    put();
    mq.addEventListener ? mq.addEventListener('change', put) : mq.addListener(put);
  }

  // ── 6. Máy đã nhớ em: index.html che khung (.dang-mo) cho tới khi trang bài dựng xong. Khung yên 120 ms là hiện, tối đa 2,5 giây.
  function moKhung() {
    const goc = document.documentElement, card = document.querySelector('#lobby .lobby-card');
    if (!goc.classList.contains('dang-mo') || !card) return;
    let hen = 0;
    const mo = () => { clearTimeout(hen); clearTimeout(tran); mat.disconnect(); goc.classList.remove('dang-mo'); };
    const tran = setTimeout(mo, 2500);
    const xem = () => { clearTimeout(hen); if (document.querySelector('#lobby .lobby-card.is-nhanh, .custom-exam-banner')) hen = setTimeout(mo, 120); };
    const mat = new MutationObserver(xem);
    mat.observe(card, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    xem();
  }

  function all() { theEm(); chuongTrinh(); cachLam(); nhanh(); }
  function init() {
    if (!$('studentName') || !$('lobby')) return;
    ['studentSchool', 'studentClass', 'studentName', 'categorySelect', 'levelSelect', 'minitestSelect'].forEach((id) => $(id)?.addEventListener('change', () => setTimeout(all, 0)));
    // Lớp / Tên được đổ lại (đổi mã, nhớ sẵn) và nút Kiểm tra bị khoá / mở bằng code → theo dõi thuộc tính
    ['studentClass', 'studentName', 'levelSelect'].forEach((id) => { const el = $(id); if (el) new MutationObserver(() => setTimeout(all, 0)).observe(el, { childList: true, attributes: true, attributeFilter: ['disabled'] }); });
    const t = $('examModeTestBtn'); if (t) new MutationObserver(cachLam).observe(t, { attributes: true, attributeFilter: ['disabled'] });
    document.addEventListener('edu:code-ok', () => setTimeout(all, 0));
    $('examModeToggle')?.addEventListener('click', () => setTimeout(nhanh, 0));
    // đổi học sinh (Không phải em) → thu gọn lại cho em sau
    $('studentName')?.addEventListener('change', () => { if (!$('studentName').value) chon = false; });
    placeExtras();
    moKhung();
    all();
    setTimeout(all, 400); // lobby-roster chọn sẵn Lớp/Tên đã nhớ sau khi tải xong
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
