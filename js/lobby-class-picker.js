/* ============================================================
   js/lobby-class-picker.js — Trường → Khối → Lớp bằng nút bấm (thay danh sách thả xuống dài).
   <select id="studentClass"> vẫn giữ giá trị: lobby-roster.js / quiz-engine.js không phải sửa.
   Chỉ hiện lớp của khối đang chọn; trường có 1 khối thì tự chọn khối đó. 0 mạng.
   ============================================================ */
(function () {
  'use strict';
  const sel = document.getElementById('studentClass');
  const school = document.getElementById('studentSchool');
  if (!sel || !school) return;

  const group = sel.closest('.form-group');
  const box = document.createElement('div');
  box.className = 'cp';
  group.appendChild(box);
  group.classList.add('has-cp');

  let grade = '';
  // Nhớ trường + khối trên máy này (KHÔNG nhớ lớp/tên: máy phòng tin học dùng chung).
  const STORE = 'eduquiz_school_grade_v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { saved = {}; }
  let restored = false;
  function remember() {
    if (!school.value) return;
    saved = { school: school.value, grade };
    try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) { /* chế độ riêng tư */ }
  }
  /** Chạy 1 lần khi danh sách trường vừa nạp xong và em chưa tự chọn. */
  function restore() {
    if (restored || school.disabled || school.options.length < 2) return;
    restored = true;
    if (school.value || ![...school.options].some((o) => o.value === saved.school)) return;
    const g = saved.grade || '';
    school.value = saved.school;
    school.dispatchEvent(new Event('change', { bubbles: true }));
    grade = g;
    render();
    remember();
  }
  /** "3A1" → "3", "4/11" → "4"; tên không bắt đầu bằng số → "Khác". */
  const gradeOf = (name) => (String(name).match(/^\s*(\d{1,2})/) || [])[1] || 'Khác';
  const natural = (a, b) => a.localeCompare(b, 'vi', { numeric: true });

  function button(text, pressed, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = text;
    b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', onClick);
    return b;
  }
  function row(label, buttons, cls) {
    const r = document.createElement('div');
    r.className = cls;
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', label);
    r.append(...buttons);
    return r;
  }
  function setClass(value) {
    if (sel.value === value) return;
    sel.value = value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function render() {
    const classes = sel.disabled ? [] : [...sel.options].map((o) => o.value).filter(Boolean).sort(natural);
    const focused = box.contains(document.activeElement) ? document.activeElement.textContent : null;
    box.textContent = '';
    if (!classes.length) {
      const p = document.createElement('p');
      p.className = 'cp-empty';
      p.textContent = 'Chọn trường để hiện khối lớp';
      box.appendChild(p);
      return;
    }
    const grades = [...new Set(classes.map(gradeOf))].sort(natural);
    if (sel.value) grade = gradeOf(sel.value);
    else if (grades.length === 1) grade = grades[0];
    else if (!grades.includes(grade)) grade = '';

    // Đã chọn lớp → thu gọn còn 1 dòng, trả chỗ cho ô Họ và tên.
    if (sel.value) {
      const done = button('', false, 'cp-done', () => {
        setClass('');
        render();
        box.querySelector('.cp-class')?.focus({ preventScroll: true });
      });
      done.removeAttribute('aria-pressed');
      const name = document.createElement('b');
      name.textContent = sel.value;
      const change = document.createElement('span');
      change.textContent = 'Đổi lớp';
      done.append(name, change);
      box.appendChild(done);
      return;
    }

    // Chỉ 1 khối thì khỏi hiện hàng Khối.
    if (grades.length > 1) box.appendChild(row('Khối', grades.map((g) => button(g === 'Khác' ? g : `Khối ${g}`, g === grade, 'cp-grade', () => {
      if (g === grade) return;
      grade = g;
      remember();
      if (sel.value) setClass(''); // đổi khối → bỏ lớp và tên cũ
      render();
      box.querySelector('.cp-class')?.focus({ preventScroll: true });
    })), 'cp-grades'));

    if (!grade) return;
    box.appendChild(row('Lớp', classes.filter((c) => gradeOf(c) === grade).map((c) => button(c, c === sel.value, 'cp-class', () => {
      setClass(c);
      render();
      const name = document.getElementById('studentName');
      if (name && !name.disabled && !name.value) setTimeout(() => window.EduSmartSelect?.open(name), 90);
    })), 'cp-classes'));
    if (focused) [...box.querySelectorAll('button')].find((b) => b.textContent === focused)?.focus({ preventScroll: true });
  }

  // lobby-roster.js đổ lại <option> / khoá ô → vẽ lại. Gán .value không phát sự kiện nên nghe thêm "change".
  new MutationObserver(render).observe(sel, { childList: true, attributes: true, attributeFilter: ['disabled'] });
  school.addEventListener('change', () => { grade = ''; render(); remember(); });
  new MutationObserver(() => setTimeout(restore, 0)).observe(school, { childList: true, attributes: true, attributeFilter: ['disabled'] });
  sel.addEventListener('change', render);
  // Chọn trường xong thì không tự mở danh sách lớp nữa
  if (school.__smart) school.__smart.opts.next = null;
  render();
  restore();
})();
