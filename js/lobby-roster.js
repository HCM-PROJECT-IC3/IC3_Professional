/* ============================================================
   js/lobby-roster.js
   Đổ 3 select "Trường / Lớp / Họ và tên" ở form "Bắt đầu làm bài"
   (index.html) bằng danh sách roster THẬT — cùng 1 nguồn dữ liệu (gốc)
   với trang quản trị "Quản lý danh sách học sinh"
   (roster-manager.html, collection Firestore "students_roster").

   Điều phối đào tạo nạp/chỉnh danh sách ở roster-manager.html (nút
   "Nạp từ Excel" hoặc "Thêm học sinh") — KHÔNG có nút nạp Excel
   nào ở trang công khai index.html nữa, để tránh lộ thao tác quản trị
   ra màn hình học sinh làm bài.

   NGUỒN DỮ LIỆU: file tĩnh data/roster/students-active.json —
   KHÔNG gọi Firestore trực tiếp nữa. Lý do (xem thêm PR mô tả): mỗi
   lần index.html được tải/tải lại trước đây tốn 1 lượt đọc Firestore
   × số học sinh "Đang học" trong roster, dễ chạm trần 50.000 lượt
   đọc/ngày của gói Spark chỉ sau ~100 lượt mở trang với roster 500 em.
   Đổi sang file JSON tĩnh loại bỏ hẳn giới hạn đọc đó (phục vụ qua CDN
   của GitHub Pages, scale vô hạn, không tốn quota).

   File data/roster/students-active.json được cập nhật từ
   roster-manager.html — nút "Cập nhật cho học sinh" tự đẩy file này
   lên GitHub qua API (xem js/github-publish.js), KHÔNG cần Điều phối
   đào tạo tải file/commit/push tay nữa. Nút "Xuất JSON (thủ công)"
   vẫn còn để dự phòng khi không dùng được token GitHub.

   Luồng chọn: Trường → Lớp (lọc theo Trường) → Họ và tên (lọc theo
   Trường + Lớp).
   ============================================================ */
(function () {
  'use strict';

  const ROSTER_JSON_URL = 'data/roster/students-active.json';

  let allStudents = []; // [{ school, className, name }]
  let codeMode = false;  // đang ở chế độ mã lớp / mã trường (initCodeMode)

  // ── Tiện ích ──────────────────────────────────────────────
  function byVietnamese(a, b) {
    return String(a).localeCompare(String(b), 'vi');
  }

  // Escape đầy đủ (không chỉ dấu ") trước khi nội suy vào innerHTML — values
  // đến từ data/roster/students-active.json, do Điều phối đào tạo NHẬP/NẠP
  // TỪ EXCEL ở roster-manager.html (tên trường/lớp/học sinh), nên vẫn là dữ
  // liệu "người dùng nhập" theo nghĩa rộng: 1 ô Excel chứa "<img
  // src=x onerror=...>" (gõ nhầm/dán nhầm, hoặc file Excel từ nguồn không
  // tin cậy) trước đây sẽ chạy thẳng trong trình duyệt của MỌI học sinh mở
  // trang chọn bài — chỉ escape dấu " là không đủ.
  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fillSelect(sel, values, placeholder) {
    const current = sel.value;
    sel.innerHTML = `<option value="">${escHtml(placeholder)}</option>` +
      values.map((v) => `<option value="${escHtml(v)}">${escHtml(v)}</option>`).join('');
    if (values.includes(current)) sel.value = current;
  }

  // 11/2026: chỉ hiện khi CẦN (lỗi / đang dùng bản lưu trên máy) — "Đã nạp N học sinh" không hiện nữa.
  // retry=true → kèm nút "Thử lại" chỉ tải lại danh sách (trước: "thử tải lại trang" = tải lại cả trang + ngân hàng câu hỏi).
  // msg luôn là chuỗi TĨNH/tự dựng trong file này; vẫn escape cho chắc.
  function setStatus(msg, isError, retry) {
    const el = document.getElementById('rosterStatus');
    if (!el) return;
    el.hidden = !msg;
    el.classList.toggle('is-error', !!isError);
    if (!msg) { el.textContent = ''; return; }
    const iconClass = isError ? 'fa-triangle-exclamation' : 'fa-circle-info';
    el.innerHTML = `<i class="fa-solid ${iconClass}" aria-hidden="true"></i> <span>${escHtml(msg)}</span>` +
      (retry ? ' <button type="button" class="roster-retry">Thử lại</button>' : '');
    const b = el.querySelector('.roster-retry');
    if (b) b.addEventListener('click', loadStatic, { once: true });
  }


  // ── Nạp roster từ file tĩnh data/roster/students-active.json ──
  // 'cache: no-cache' để trình duyệt LUÔN kiểm tra lại với server
  // (revalidate qua ETag/Last-Modified) thay vì dùng bản cache cũ vô
  // thời hạn, nhưng vẫn không tải lại toàn bộ file nếu chưa đổi
  // (khác với 'no-store' — không ép tải lại hoàn toàn không cần thiết).
  async function fetchRosterFromStaticFile() {
    const res = await fetch(ROSTER_JSON_URL, { cache: 'no-cache' });
    if (!res.ok) {
      throw new Error(`Không tải được ${ROSTER_JSON_URL} (HTTP ${res.status})`);
    }
    const payload = await res.json();
    const students = Array.isArray(payload) ? payload : payload.students;
    if (!Array.isArray(students)) {
      throw new Error(`${ROSTER_JSON_URL} sai định dạng (thiếu mảng "students").`);
    }
    return students
      .filter((s) => s && s.name)
      .map((s) => ({ school: s.school || '', className: s.className || '', name: s.name }));
  }

  // ── Cascading select: Trường → Lớp → Họ và tên ────────────
  function refreshClassOptions(schoolSel, classSel, nameSel) {
    const school = schoolSel.value;
    const classes = [...new Set(
      allStudents.filter((s) => s.school === school).map((s) => s.className).filter(Boolean)
    )].sort(byVietnamese);

    classSel.disabled = !school;
    fillSelect(classSel, classes, school ? '-- Chọn lớp --' : '-- Chọn trường trước --');
    refreshNameOptions(schoolSel, classSel, nameSel);
  }

  function refreshNameOptions(schoolSel, classSel, nameSel) {
    const school = schoolSel.value;
    const className = classSel.value;
    const names = school && className
      ? allStudents
          .filter((s) => s.school === school && s.className === className)
          .map((s) => s.name)
          .filter(Boolean)
          .sort(byVietnamese)
      : [];

    nameSel.disabled = !(school && className);
    fillSelect(nameSel, names, school && className ? '-- Chọn họ và tên --' : '-- Chọn lớp trước --');
  }

  /** Chế độ mã: chưa xác minh được trường/lớp → chỉ hiện khung "Xác minh trường", ẩn cả 3 bước (trường/lớp/tên, chọn bài,
   *  bắt đầu). Xác minh xong mới hiện 3 bước. back = đang đổi mã khi đã có trường → cho nút quay lại. */
  function lockLobby(locked, back) {
    if (document.body) document.body.classList.toggle('needs-school-code', locked);
    const gate = document.getElementById('codeGate');
    if (!gate) return;
    gate.hidden = !locked;
    const backBtn = document.getElementById('codeGateBack');
    if (backBtn) backBtn.hidden = !(locked && back);
    if (document.querySelectorAll) {
      document.querySelectorAll('.lobby-col-1, .lobby-col-2, .lobby-col-3').forEach((col) => {
        if (locked) col.setAttribute('inert', ''); else col.removeAttribute('inert');
      });
    }
    if (locked) renderSlots();
  }

  function applyStudentsToForm(errorMsg) {
    if (codeMode) lockLobby(!allStudents.length);
    const schoolSel = document.getElementById('studentSchool');
    const classSel  = document.getElementById('studentClass');
    const nameSel   = document.getElementById('studentName');
    if (!schoolSel || !classSel || !nameSel) return;

    const schools = [...new Set(allStudents.map((s) => s.school).filter(Boolean))].sort(byVietnamese);

    if (errorMsg || !allStudents.length || !schools.length) {
      schoolSel.disabled = true;
      // <option> chỉ render TEXT THUẦN — bỏ hẳn emoji thay vì để lọt icon "vỡ".
      schoolSel.innerHTML = codeMode && !allStudents.length ? '<option value="">Nhập mã ở trên trước</option>'
        : errorMsg ? '<option value="">Chưa tải được danh sách</option>'
        : '<option value="">Chưa có danh sách — liên hệ Điều phối đào tạo</option>';
      classSel.disabled = true;
      classSel.innerHTML = '<option value="">—</option>';
      nameSel.disabled = true;
      nameSel.innerHTML = '<option value="">—</option>';
      return;
    }

    schoolSel.disabled = false;
    fillSelect(schoolSel, schools, '-- Chọn trường --');
    classSel.disabled = true;
    classSel.innerHTML = '<option value="">-- Chọn trường trước --</option>';
    nameSel.disabled = true;
    nameSel.innerHTML = '<option value="">-- Chọn lớp trước --</option>';

  }

  function initCascadeListeners() {
    const schoolSel = document.getElementById('studentSchool');
    const classSel  = document.getElementById('studentClass');
    const nameSel   = document.getElementById('studentName');
    if (!schoolSel || !classSel || !nameSel) return;

    schoolSel.addEventListener('change', () => {
      refreshClassOptions(schoolSel, classSel, nameSel);
    });
    classSel.addEventListener('change', () => {
      refreshNameOptions(schoolSel, classSel, nameSel);
    });
  }

  // ── Chế độ mã lớp (EduBackend.roster.mode = 'class-code', apps/src/75-roster-codes.gs) ──
  // Không tải danh sách cả hệ thống: học sinh nhập mã lớp → Apps Script trả tên ĐÚNG 1 lớp.
  // Lớp vừa mở được nhớ trên máy (mở lại trang / mất mạng vẫn chọn được tên).
  const CLASS_CODE_STORE = 'eduquiz_class_code_v1';

  function rosterMode() {
    return (window.EduBackend && window.EduBackend.roster && window.EduBackend.roster.mode) || 'public-json';
  }

  let codeErr = false;
  function setCodeStatus(msg, isError) {
    codeErr = !!isError;
    const el = document.getElementById('classCodeStatus');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('is-error', !!isError);
    if (isError) codeBoxState('is-bad');
  }

  /** 6 ô mã ở khung Xác minh: hiện từng ký tự đã gõ, tô ô đang chờ gõ. state: '' | 'is-bad' (rung nhẹ) | 'is-busy'. */
  const normCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  function renderSlots() {
    const box = document.getElementById('codeGateCode');
    const input = document.getElementById('classCode');
    if (!box || !input || !box.querySelectorAll) return;
    const code = normCode(input.value);
    const focused = document.activeElement === input;
    box.querySelectorAll('.gate-slots span').forEach((s, i) => {
      s.textContent = code[i] || '';
      s.classList.toggle('is-filled', i < code.length);
      s.classList.toggle('is-cur', focused && i === Math.min(code.length, 5));
    });
  }
  function codeBoxState(state) {
    const box = document.getElementById('codeGateCode');
    if (!box || !box.classList) return;
    box.classList.remove('is-bad', 'is-busy');
    if (!state) return;
    void box.offsetWidth; // gõ sai lần nữa vẫn rung lại
    box.classList.add(state);
  }

  function applyClass(data) {
    allStudents = (data.names || []).map((name) => ({ school: data.school, className: data.className, name }));
    applyStudentsToForm(allStudents.length ? null : 'Lớp này chưa có học sinh nào — báo thầy cô.');
    const schoolSel = document.getElementById('studentSchool');
    const classSel  = document.getElementById('studentClass');
    const nameSel   = document.getElementById('studentName');
    if (!allStudents.length) return;
    schoolSel.value = data.school;
    refreshClassOptions(schoolSel, classSel, nameSel);
    classSel.value = data.className;
    refreshNameOptions(schoolSel, classSel, nameSel);
  }

  // Chế độ mã TRƯỜNG ('school-code', hoặc thử bằng index.html?ma-truong): 1 mã → mọi lớp + tên của
  // đúng trường đó (rosterBySchoolCode, Apps Script đệm sẵn → không đọc Firebase, gần như không mở Sheet).
  const SCHOOL_CODE_STORE = 'eduquiz_school_code_v1';
  function schoolCodeOn() {
    if (rosterMode() === 'school-code') return true;
    try { return new URLSearchParams(location.search).has('ma-truong'); } catch (e) { return false; }
  }

  function applySchool(data) {
    const classes = data.classes || {};
    allStudents = [];
    Object.keys(classes).forEach((className) => {
      (classes[className] || []).forEach((name) => allStudents.push({ school: data.school, className, name }));
    });
    applyStudentsToForm(allStudents.length ? null : 'Trường này chưa có học sinh nào — báo thầy cô.');
    if (!allStudents.length) return;
    const schoolSel = document.getElementById('studentSchool');
    schoolSel.value = data.school;
    refreshClassOptions(schoolSel, document.getElementById('studentClass'), document.getElementById('studentName'));
  }
  function schoolSummary(data) {
    const cls = Object.keys(data.classes || {});
    const n = cls.reduce((k, c) => k + (data.classes[c] || []).length, 0);
    return `${data.school} — ${cls.length} lớp, ${n} học sinh`;
  }

  const CODE_KINDS = {
    lop: {
      store: CLASS_CODE_STORE, action: 'rosterByCode', label: 'Mã lớp', loading: 'Đang mở lớp...',
      first: 'Nhập mã lớp để hiện tên của em.', title: 'Xác minh lớp',
      notFound: 'Không tìm thấy lớp với mã này — kiểm tra lại với thầy cô.',
      apply: applyClass,
      done: (d) => `${d.className} · ${d.school} — ${d.names.length} học sinh`,
      again: (d) => `${d.className} · ${d.school} — nhập mã khác để đổi lớp`,
    },
    truong: {
      store: SCHOOL_CODE_STORE, action: 'rosterBySchoolCode', label: 'Mã trường', loading: 'Đang mở danh sách trường...',
      first: 'Nhập mã trường để hiện lớp và tên của em.', title: 'Xác minh trường',
      notFound: 'Không tìm thấy trường với mã này — kiểm tra lại với thầy cô.',
      apply: applySchool,
      done: schoolSummary,
      again: (d) => `${schoolSummary(d)} · nhập mã khác để đổi trường`,
    },
  };

  /** Đã mở được trường/lớp: ô mã thu thành 1 dòng "Mã trường K7P2QX · Tên trường  [Đổi mã]"; chế độ mã trường ẩn luôn
   *  ô Trường (chỉ có 1 trường) → bước 1 không cao hơn cách cũ. Bấm Đổi mã thì mở lại ô nhập. */
  function compactCode(kind, code, data) {
    const group = document.getElementById('classCodeGroup');
    const input = document.getElementById('classCode');
    if (!group || !input || !document.createElement) return;
    let box = document.getElementById('classCodeSummary');
    if (!box) {
      box = document.createElement('div');
      box.id = 'classCodeSummary';
      box.className = 'code-summary';
      box.innerHTML = '<span class="code-summary-text"></span><button type="button" class="code-change">Đổi mã</button>';
      group.appendChild(box);
      box.querySelector('button').addEventListener('click', () => {
        input.value = '';
        setCodeStatus('');
        lockLobby(true, true);
        input.focus();
      });
    }
    const where = kind === CODE_KINDS.truong ? data.school : `${data.className} · ${data.school}`;
    // Không in mã ra màn hình (máy phòng tin dùng chung, chiếu lên bảng): chỉ báo đã xác minh. Mã vẫn nằm trong ô nhập ẩn.
    box.querySelector('.code-summary-text').innerHTML = `<b>${escHtml(where)}</b><small>Đã xác minh ${escHtml(kind.label.toLowerCase())}</small>`;
    group.hidden = false;
    const schoolGroup = document.getElementById('studentSchool')?.closest('.form-group');
    if (schoolGroup && kind === CODE_KINDS.truong) schoolGroup.classList.add('is-code-hidden');
  }

  /** Vừa xác minh xong: dòng trường ở bước 1 sáng xanh lá kèm dấu ✓ vài giây — em thấy ngay mình đã "vào cổng" được. */
  let welcomeTimer = 0;
  function welcome() {
    const box = document.getElementById('classCodeSummary');
    if (!box || !box.classList) return;
    box.classList.add('is-welcome');
    clearTimeout(welcomeTimer);
    welcomeTimer = setTimeout(() => box.classList.remove('is-welcome'), 4000);
  }

  async function openCode(kind, code) {
    setCodeStatus(kind.loading);
    codeBoxState('is-busy');
    try {
      const data = await window.EduAppsScript.call(kind.action, { code }, { auth: false, timeoutMs: 20 * 1000 });
      codeBoxState('');
      kind.apply(data);
      setCodeStatus(kind.done(data));
      compactCode(kind, code, data);
      welcome(data);
      try { localStorage.setItem(kind.store, JSON.stringify({ code, data })); } catch (e) { /* chế độ riêng tư */ }
      restoreMe();
      // Cổng ná bắn (js/lobby-slingshot.js) nghe để hiện hộp "Xác minh thành công" và cho chọn Lớp, Tên ngay
      emit('edu:code-ok', { kind: kind === CODE_KINDS.truong ? 'truong' : 'lop', code, data, students: allStudents.slice() });
    } catch (err) {
      const msg = err.code === 'not-found' ? kind.notFound
        : err.code === 'invalid-argument' ? err.message
        : 'Không kết nối được máy chủ — kiểm tra mạng rồi nhập lại mã.';
      setCodeStatus(msg, true);
      emit('edu:code-bad', { msg, notFound: err.code === 'not-found' });
    }
  }

  function initCodeMode(kind) {
    const group = document.getElementById('classCodeGroup');
    const input = document.getElementById('classCode');
    if (!group || !input) return;
    const label = document.getElementById('classCodeLabel');
    if (label) label.textContent = kind.label;
    const title = document.getElementById('codeGateTitle');
    if (title) title.textContent = kind.title;
    const sub = document.getElementById('codeGateSub');
    if (sub) sub.textContent = kind.first;
    codeMode = true;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(kind.store)); } catch (e) { saved = null; }
    if (saved && saved.code && saved.data) {
      input.value = saved.code;
      kind.apply(saved.data);
      setCodeStatus(kind.again(saved.data));
      compactCode(kind, saved.code, saved.data);
      restoreMe();
    } else {
      applyStudentsToForm(kind.first);
    }
    let last = saved && saved.code;
    const go = document.getElementById('codeGateGo');
    if (go) go.addEventListener('click', () => { last = null; tryOpen(true); input.focus(); });
    const back = document.getElementById('codeGateBack');
    if (back) back.addEventListener('click', () => { lockLobby(false); setCodeStatus(''); });
    // Link giáo viên gửi: index.html?ma-truong=K7P2QX → điền sẵn và mở luôn
    let fromLink = '';
    try { fromLink = String(new URLSearchParams(location.search).get(kind === CODE_KINDS.truong ? 'ma-truong' : 'ma-lop') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); } catch (e) { fromLink = ''; }
    if (fromLink.length === 6 && fromLink !== last) { input.value = fromLink; last = fromLink; openCode(kind, fromLink); }
    const tryOpen = (explicit) => {
      const code = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length !== 6) { if (explicit) setCodeStatus('Mã gồm 6 chữ/số — em gõ lại nhé.', true); return; }
      if (code === last) return;
      last = code;
      openCode(kind, code);
    };
    const step1 = document.getElementById('gateStep1');
    if (step1) step1.textContent = kind.label;
    input.addEventListener('input', () => {
      input.value = input.value.toUpperCase();
      if (codeErr) setCodeStatus(''); // gõ lại thì bỏ dòng báo lỗi cũ
      codeBoxState('');
      renderSlots();
      tryOpen(false);
    });
    ['focus', 'blur', 'keyup', 'select'].forEach((ev) => input.addEventListener(ev, renderSlots));
    renderSlots();
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      last = null; // Enter = thử lại cả khi mã không đổi (vd vừa có mạng)
      tryOpen(true);
    });
  }

  // Bản danh sách tải được gần nhất (gọn: [trường, lớp, tên]) — mất mạng / máy chủ lỗi vẫn chọn được tên để làm bài.
  const ROSTER_CACHE = 'eduquiz_roster_cache_v1';
  function saveCache(list) {
    try { localStorage.setItem(ROSTER_CACHE, JSON.stringify({ at: Date.now(), s: list.map((x) => [x.school, x.className, x.name]) })); }
    catch (e) { /* đầy bộ nhớ / chế độ riêng tư: bỏ qua */ }
  }
  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(ROSTER_CACHE) || 'null');
      if (!c || !Array.isArray(c.s) || !c.s.length) return null;
      return { at: c.at, list: c.s.map(([school, className, name]) => ({ school: school || '', className: className || '', name })).filter((x) => x.name) };
    } catch (e) { return null; }
  }

  let loading = false;
  async function loadStatic() {
    if (loading) return; // bấm Thử lại liên tục: 1 lượt tải
    loading = true;
    const keep = ['studentSchool', 'studentClass', 'studentName'].map((id) => document.getElementById(id)?.value || '');
    if (document.getElementById('rosterStatus')?.hidden === false) setStatus('Đang nạp danh sách...'); // chỉ khi bấm Thử lại (lần đầu không nháy dòng chữ)
    try {
      const list = await fetchRosterFromStaticFile();
      allStudents = list;
      applyStudentsToForm(null);
      setStatus('');
      saveCache(list);
    } catch (err) {
      console.error('[EduQuiz] Lỗi nạp roster từ file tĩnh:', err);
      const c = readCache();
      if (c && c.list.length) {
        allStudents = c.list;
        applyStudentsToForm(null);
        setStatus(`Mạng chậm — đang dùng danh sách lưu trên máy (${new Date(c.at).toLocaleDateString('vi-VN')}).`, false, true);
      } else {
        allStudents = [];
        const msg = 'Không tải được danh sách học sinh — kiểm tra mạng rồi bấm Thử lại.';
        applyStudentsToForm(msg);
        setStatus(msg, true, true);
      }
    } finally {
      loading = false;
    }
    restoreSelection(keep);
    if (!keep[2]) restoreMe();
  }
  /** Sau khi tải lại (Thử lại): giữ trường/lớp/tên em đã chọn nếu vẫn còn trong danh sách. */
  function restoreSelection([school, cls, name]) {
    const s = document.getElementById('studentSchool'), c = document.getElementById('studentClass'), n = document.getElementById('studentName');
    if (!school || !s || s.disabled || ![...s.options].some((o) => o.value === school)) return;
    s.value = school; s.dispatchEvent(new Event('change', { bubbles: true }));
    if (!cls || ![...c.options].some((o) => o.value === cls)) return;
    c.value = cls; c.dispatchEvent(new Event('change', { bubbles: true }));
    if (!name || ![...n.options].some((o) => o.value === name)) return;
    n.value = name; n.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const emit = (name, detail) => { try { document.dispatchEvent(new CustomEvent(name, { detail })); } catch (e) { /* trình duyệt cũ */ } };

  // ── Nhớ "em là ai" trên máy (25/12/2026): xác minh trường xong, lần sau mở trang tự chọn sẵn Lớp + Tên ──
  // Lớp nhớ 30 ngày; Tên chỉ nhớ 6 giờ (máy phòng tin dùng chung nhiều lớp trong ngày), kèm dòng "Chào em ... · Không phải em?".
  // Chỉ localStorage, 0 mạng.
  const ME_STORE = 'eduquiz_me_v1';
  const ME_CLASS_MS = 30 * 864e5, ME_NAME_MS = 6 * 3600e3;
  function readMe() {
    try {
      const m = JSON.parse(localStorage.getItem(ME_STORE) || 'null');
      if (!m || !m.s || !m.c || Date.now() - (m.at || 0) > ME_CLASS_MS) return null;
      return { s: m.s, c: m.c, n: m.n && Date.now() - (m.nAt || 0) <= ME_NAME_MS ? m.n : '' };
    } catch (e) { return null; }
  }
  function saveMe() {
    const v = (id) => document.getElementById(id)?.value || '';
    const s = v('studentSchool'), c = v('studentClass'), n = v('studentName');
    if (!s || !c) return;
    const old = readMe() || {};
    const me = { s, c, at: Date.now(), n: n || (old.s === s && old.c === c ? old.n : '') };
    me.nAt = n ? Date.now() : (me.n ? Date.now() : 0);
    try { localStorage.setItem(ME_STORE, JSON.stringify(me)); } catch (e) { /* đầy / riêng tư */ }
    helloMe();
  }
  function forgetMe() {
    try { localStorage.removeItem(ME_STORE); } catch (e) { /* bỏ qua */ }
    const c = document.getElementById('studentClass'), n = document.getElementById('studentName');
    if (n && n.options.length) { n.value = ''; n.dispatchEvent(new Event('change', { bubbles: true })); }
    if (c && c.options.length) { c.value = ''; c.dispatchEvent(new Event('change', { bubbles: true })); }
    helloMe();
  }
  /** Dòng chào dưới tên trường: "Chào em Nguyễn An · 4A6  [Không phải em?]" — chỉ khi tên được chọn sẵn từ lần trước. */
  let helloOn = false;
  function helloMe() {
    const group = document.getElementById('classCodeGroup') || document.getElementById('studentSchool')?.closest('.form-group');
    if (!group || !document.createElement) return;
    let el = document.getElementById('meHello');
    const n = document.getElementById('studentName')?.value, c = document.getElementById('studentClass')?.value;
    if (!helloOn || !n) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'meHello';
      el.className = 'me-hello';
      el.setAttribute('role', 'status');
      el.innerHTML = '<span class="me-hello-text"></span><button type="button" class="code-change">Không phải em</button>';
      group.appendChild(el);
      el.querySelector('button').addEventListener('click', () => { helloOn = false; forgetMe(); document.getElementById('studentClass')?.focus(); });
    }
    el.querySelector('.me-hello-text').innerHTML = `Chào <b>${escHtml(n)}</b> · ${escHtml(c)}`;
    el.hidden = false;
  }
  /** Chọn sẵn Trường/Lớp/Tên đã nhớ (nếu còn trong danh sách vừa tải). */
  function restoreMe() {
    const me = readMe();
    if (!me) return false;
    restoreSelection([me.s, me.c, me.n]);
    helloOn = !!me.n && document.getElementById('studentName')?.value === me.n;
    helloMe();
    return helloOn;
  }
  /** Cho cổng ná bắn: chọn Lớp + Tên em vừa bấm trong hộp "Xác minh thành công", rồi nhớ lại. */
  function pick(school, cls, name) {
    restoreSelection([school, cls, name]);
    const ok = document.getElementById('studentName')?.value === name;
    if (ok) { helloOn = true; saveMe(); }
    return ok;
  }
  window.EduLobbyRoster = { pick, forgetMe, readMe };

  async function init() {
    if (!document.getElementById('studentSchool')) return; // trang khác không có form này
    initCascadeListeners();
    ['studentClass', 'studentName'].forEach((id) => document.getElementById(id)?.addEventListener('change', (e) => { if (e.isTrusted) { if (id === 'studentName') helloOn = false; saveMe(); } }));
    if (schoolCodeOn()) { initCodeMode(CODE_KINDS.truong); return; }
    if (rosterMode() === 'class-code') { initCodeMode(CODE_KINDS.lop); return; }
    await loadStatic();
  }


  document.addEventListener('DOMContentLoaded', init);
})();