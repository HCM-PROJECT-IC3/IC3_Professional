/* ============================================================
   js/ui/select-picker.js — ô chọn có tìm kiếm cho danh sách dài (bài thi, lớp, giáo viên…)
   <select data-picker> giữ nguyên làm nguồn giá trị (code cũ đọc .value, nghe 'change' như trước);
   trang chỉ thêm 1 nút hiện lựa chọn + khung xổ xuống:
     • ô tìm (gõ không dấu cũng được) khi có từ 8 lựa chọn
     • tên dạng "IC3 (GS6) › IC3 LV1 › Bài 1. …" gom theo nhóm "IC3 (GS6) › IC3 LV1", dòng chỉ còn "Bài 1. …"
     • ↑ ↓ Enter Esc, Home/End; bấm ra ngoài để đóng
   Tự theo dõi: code đổi lựa chọn (thêm/bớt <option>) hay gán .value → nút cập nhật theo.
   EduSelectPicker.enhance(select) · enhanceAll(root) · model(options, query) (hàm thuần, có test)
   Không gọi mạng.
   ============================================================ */
(function (global) {
  'use strict';

  const SEP = /\s*›\s*/;
  const SEARCH_MIN = 8;
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

  /** [{value, text, disabled}] + chuỗi tìm → [{group, items: [{value, text, label, index}]}] (giữ thứ tự gốc) */
  function model(options, query) {
    const q = fold(query).trim().split(/\s+/).filter(Boolean);
    const groups = [];
    const byName = new Map();
    (options || []).forEach((o, index) => {
      if (o.hidden) return;
      const text = String(o.text || '');
      if (q.length && o.value !== '' && !q.every((w) => fold(text).includes(w))) return;
      if (q.length && o.value === '') return; // "Tất cả" không cần khi đang tìm
      const parts = text.split(SEP);
      const group = parts.length > 1 ? parts.slice(0, -1).join(' › ') : '';
      const label = parts.length > 1 ? parts[parts.length - 1] : text;
      let g = byName.get(group);
      if (!g) { g = { group, items: [] }; byName.set(group, g); groups.push(g); }
      g.items.push({ value: o.value, text, label, index, disabled: !!o.disabled });
    });
    return groups;
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let uid = 0;
  let openOne = null;

  function enhance(sel) {
    if (!sel || sel.dataset.pickerOn || typeof document === 'undefined') return null;
    sel.dataset.pickerOn = '1';
    const id = `sp${++uid}`;
    const wrap = document.createElement('div');
    wrap.className = 'sp-wrap';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('sp-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sp-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const lab = sel.id && document.querySelector(`label[for="${sel.id}"]`);
    if (lab) { lab.htmlFor = `${id}-btn`; btn.id = `${id}-btn`; }
    else if (sel.getAttribute('aria-label')) btn.setAttribute('aria-label', sel.getAttribute('aria-label'));
    btn.innerHTML = '<span class="sp-val"></span><i class="fa-solid fa-chevron-down sp-caret" aria-hidden="true"></i>';
    wrap.appendChild(btn);

    const pop = document.createElement('div');
    pop.className = 'sp-pop';
    pop.hidden = true;
    pop.innerHTML = `<input type="search" class="sp-search" placeholder="Tìm…" aria-label="Tìm trong danh sách" autocomplete="off">
      <div class="sp-list" role="listbox" id="${id}-list" tabindex="-1"></div><div class="sp-empty" hidden>Không có kết quả.</div>`;
    wrap.appendChild(pop);
    const search = pop.querySelector('.sp-search'), list = pop.querySelector('.sp-list'), empty = pop.querySelector('.sp-empty');
    let active = -1;

    const opts = () => [...sel.options].map((o) => ({ value: o.value, text: o.textContent.trim(), disabled: o.disabled, hidden: o.hidden }));
    function sync() {
      const o = sel.options[sel.selectedIndex];
      const text = o ? o.textContent.trim() : '';
      const parts = text.split(SEP);
      btn.querySelector('.sp-val').innerHTML = parts.length > 1
        ? `<small>${esc(parts.slice(0, -1).join(' › '))}</small>${esc(parts[parts.length - 1])}`
        : esc(text);
      btn.title = text;
      btn.disabled = sel.disabled;
      wrap.hidden = sel.hidden; // code cũ ẩn ô chọn (vd thi-dua tdClass) → ẩn luôn nút
      btn.classList.toggle('is-set', !!(o && o.value !== ''));
    }
    function paint() {
      const groups = model(opts(), search.value);
      const many = sel.options.length >= SEARCH_MIN;
      search.hidden = !many;
      let html = '';
      groups.forEach((g) => {
        if (g.group) html += `<div class="sp-group" role="presentation">${esc(g.group)}</div>`;
        g.items.forEach((it) => {
          const on = it.index === sel.selectedIndex;
          html += `<div class="sp-opt${on ? ' is-on' : ''}${g.group ? ' in-group' : ''}" role="option" id="${id}-o${it.index}" data-i="${it.index}" aria-selected="${on}"${it.disabled ? ' aria-disabled="true"' : ''} title="${esc(it.text)}">${esc(it.label)}</div>`;
        });
      });
      list.innerHTML = html;
      empty.hidden = !!groups.length;
      const rows = [...list.querySelectorAll('.sp-opt:not([aria-disabled])')];
      const cur = rows.findIndex((r) => +r.dataset.i === sel.selectedIndex);
      setActive(search.value ? 0 : Math.max(0, cur), rows);
    }
    function setActive(i, rows) {
      rows = rows || [...list.querySelectorAll('.sp-opt:not([aria-disabled])')];
      rows.forEach((r) => r.classList.remove('is-active'));
      if (!rows.length) { active = -1; search.removeAttribute('aria-activedescendant'); return; }
      active = Math.max(0, Math.min(rows.length - 1, i));
      const r = rows[active];
      r.classList.add('is-active');
      search.setAttribute('aria-activedescendant', r.id);
      list.setAttribute('aria-activedescendant', r.id);
      const top = r.offsetTop, bottom = top + r.offsetHeight;
      if (top < list.scrollTop + 24) list.scrollTop = Math.max(0, top - 30);
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 4;
    }
    function choose(index) {
      if (index !== sel.selectedIndex) {
        sel.selectedIndex = index;
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      close(true);
    }
    function open() {
      if (sel.disabled) return;
      if (openOne && openOne !== close) openOne();
      openOne = close;
      search.value = '';
      pop.hidden = false;
      wrap.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      // Mở lên trên khi phía dưới không đủ chỗ
      const r = btn.getBoundingClientRect();
      wrap.classList.toggle('sp-up', innerHeight - r.bottom < 260 && r.top > innerHeight - r.bottom);
      paint();
      (search.hidden ? list : search).focus();
    }
    function close(focusBtn) {
      if (pop.hidden) return;
      pop.hidden = true;
      wrap.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (openOne === close) openOne = null;
      if (focusBtn) btn.focus();
    }
    function keys(e) {
      const rows = [...list.querySelectorAll('.sp-opt:not([aria-disabled])')];
      if (e.key === 'ArrowDown') { setActive(active + 1, rows); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { setActive(active - 1, rows); e.preventDefault(); }
      else if (e.key === 'PageDown') { setActive(active + 8, rows); e.preventDefault(); }
      else if (e.key === 'PageUp') { setActive(active - 8, rows); e.preventDefault(); }
      else if ((e.key === 'Home' || e.key === 'End') && e.target !== search) { setActive(e.key === 'Home' ? 0 : rows.length - 1, rows); e.preventDefault(); }
      else if (e.key === 'Enter') { if (rows[active]) choose(+rows[active].dataset.i); e.preventDefault(); }
      else if (e.key === 'Escape') { close(true); e.preventDefault(); e.stopPropagation(); }
      else if (e.key === 'Tab') close(false);
    }

    btn.addEventListener('click', () => (pop.hidden ? open() : close(true)));
    btn.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
      else if (e.key.length === 1 && /\S/.test(e.key) && sel.options.length >= SEARCH_MIN) { open(); search.value = e.key; paint(); e.preventDefault(); }
    });
    search.addEventListener('input', paint);
    search.addEventListener('keydown', keys);
    list.addEventListener('keydown', keys);
    list.addEventListener('mousedown', (e) => e.preventDefault()); // giữ con trỏ ở ô tìm
    list.addEventListener('click', (e) => {
      const r = e.target.closest('.sp-opt');
      if (r && !r.hasAttribute('aria-disabled')) choose(+r.dataset.i);
    });
    list.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.sp-opt:not([aria-disabled])');
      if (!r) return;
      const rows = [...list.querySelectorAll('.sp-opt:not([aria-disabled])')];
      const i = rows.indexOf(r);
      if (i !== active) { rows.forEach((x) => x.classList.remove('is-active')); r.classList.add('is-active'); active = i; }
    });
    document.addEventListener('mousedown', (e) => { if (!wrap.contains(e.target)) close(false); });

    // Code khác đổi lựa chọn / gán .value / .selectedIndex / .disabled → cập nhật nút
    sel.addEventListener('change', sync);
    new MutationObserver(() => { sync(); if (!pop.hidden) paint(); }).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
    const P = global.HTMLSelectElement && global.HTMLSelectElement.prototype;
    ['value', 'selectedIndex', 'disabled'].forEach((k) => {
      const d = P && Object.getOwnPropertyDescriptor(P, k);
      if (!d || !d.set) return;
      Object.defineProperty(sel, k, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); sync(); } });
    });
    sync();
    return { open, close, sync };
  }

  function enhanceAll(root) {
    if (typeof document === 'undefined') return;
    (root || document).querySelectorAll('select[data-picker]').forEach(enhance);
  }

  global.EduSelectPicker = { model, enhance, enhanceAll, fold };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceAll());
    else enhanceAll();
  }
})(typeof window !== 'undefined' ? window : globalThis);
