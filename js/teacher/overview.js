/* ============================================================
   js/teacher/overview.js — màn "Tổng quan" của trang quản lý (ic3-dashboard.html).
   Việc của giáo viên trong tuần ở 1 chỗ: số liệu chính, lịch dạy, học sinh cần chú ý, tiến độ từng lớp.
   Chỉ đọc localStorage (sổ lớp của Điểm danh, sổ đầu bài): 0 lượt Firebase. Apps Script: classBooks (khi máy chưa có sổ,
   nhớ 30 phút) + mySchoolCodes (nhớ 12 giờ) — cả 2 chỉ trả dữ liệu trường được gán.
   Sổ lớp của tài khoản khác trên máy dùng chung thì bỏ qua. Số liệu tính ở js/teacher/overview-core.js.
   ============================================================ */
(function (global) {
  'use strict';

  const SOLOP = 'eduquiz_solop_v1';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KIND = { done: 'Đã dạy', planned: 'Chưa tick hoàn thành', expected: 'Dự kiến', tkb: 'Chưa có sổ lớp' };
  const dm = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  let me = { uid: '', name: '' };
  // Sổ lớp dùng chung của trường (Apps Script classBooks — máy chủ chỉ trả sổ của trường được gán, 0 Firestore).
  // Chỉ hỏi khi máy chưa có sổ lớp nào; nhớ 30 phút theo tài khoản → mở Tổng quan nhiều lần không tốn thêm lượt.
  const BOOKS = 'edu_school_books_v1';
  const BOOKS_MS = 30 * 60e3;
  let schoolBooks = null, booksBusy = false;
  const canBooks = () => ['teacher', 'admin'].includes((global.EduCurrentProfile || {}).role) && !!global.EduAppsScript;
  function cachedBooks() { try { const c = JSON.parse(localStorage.getItem(BOOKS)); return c && c.uid === me.uid ? c : null; } catch (e) { return null; } }
  async function loadBooks() {
    if (!canBooks() || booksBusy || (schoolBooks && schoolBooks.error)) return; // lỗi: không hỏi lại liên tục (mở lại trang mới thử)
    const c = cachedBooks();
    if (c) { schoolBooks = c.data; if (Date.now() - c.at < BOOKS_MS) return; }
    booksBusy = true;
    try {
      const r = await global.EduAppsScript.call('classBooks', {}, { timeoutMs: 45e3 });
      schoolBooks = { schools: r.schools || [], books: (r.books || []).map((b) => ({ school: b.school, title: b.title, n: (b.tabs || []).length })) };
      try { localStorage.setItem(BOOKS, JSON.stringify({ uid: me.uid, at: Date.now(), data: schoolBooks })); } catch (e) { /* đầy: lần sau hỏi lại */ }
    } catch (e) { if (!schoolBooks) schoolBooks = { error: true }; }
    booksBusy = false;
    render();
  }
  // Mã trường của tôi (Apps Script mySchoolCodes — chỉ trường được gán, máy chủ đệm 6 giờ, 0 Firestore).
  // Mã chỉ đổi khi Admin cấp lại → nhớ 12 giờ theo tài khoản; mở Tổng quan nhiều lần không hỏi lại.
  const CODES = 'edu_my_school_codes_v1';
  const CODES_MS = 12 * 3600e3;
  let codes = null, codesBusy = false;
  async function loadCodes() {
    if (!canBooks() || codesBusy || (codes && codes.error)) return;
    let c = null;
    try { c = JSON.parse(localStorage.getItem(CODES)); } catch (e) { c = null; }
    if (c && c.uid === me.uid) { codes = c.data; if (Date.now() - c.at < CODES_MS) return; }
    codesBusy = true;
    try {
      const r = await global.EduAppsScript.call('mySchoolCodes', {}, { timeoutMs: 45e3 });
      codes = { all: !!r.all, schools: r.schools || [], codes: r.codes || [] };
      try { localStorage.setItem(CODES, JSON.stringify({ uid: me.uid, at: Date.now(), data: codes })); } catch (e) { /* đầy: lần sau hỏi lại */ }
    } catch (e) { if (!codes) codes = { error: true }; }
    codesBusy = false;
    render();
  }
  const studentLink = (code) => new URL('index.html?ma-truong=' + encodeURIComponent(code), location.href).href;
  function codeCard() {
    if (!canBooks()) return '';
    const c = codes;
    const body = !c ? '<p class="ov-empty">Đang tải…</p>'
      : c.error ? '<p class="ov-empty">Chưa tải được mã trường — mở lại trang sau ít phút.</p>'
      : c.codes.length ? `<ul class="ov-codes">${c.codes.map((x) => `<li><div><b>${esc(x.school)}</b><small>${x.classes} lớp · ${x.count} học sinh</small></div>
          <span class="ov-code">${esc(x.code)}</span>
          <span class="ov-code-btns"><button type="button" data-copy="${esc(x.code)}" title="Chép mã ${esc(x.code)}">Chép mã</button><button type="button" data-copy="${esc(studentLink(x.code))}" title="Chép link mở sẵn trường cho học sinh">Chép link</button></span></li>`).join('')}</ul>
          <p class="ov-note">Học sinh mở trang chủ, nhập mã này để hiện lớp và tên của trường. Mã do Admin cấp, giữ nguyên qua các lần cập nhật.</p>`
      : `<p class="ov-empty">${c.all ? 'Chưa cấp mã cho trường nào — vào Quản lý lớp, bấm "Cập nhật cho học sinh".'
        : c.schools.length ? `Trường ${esc(c.schools.join(', '))} chưa có mã — nhờ Admin bấm "Cập nhật cho học sinh" ở Quản lý lớp.`
        : 'Tài khoản chưa được gán trường — nhờ Admin gán để thấy mã trường.'}</p>`;
    return `<section class="ov-card" id="ovSchoolCodes"><h3>Mã trường của tôi</h3>${body}</section>`;
  }
  // Việc của Admin: đếm từ bản đệm mà trang Quản lý tài khoản và Danh mục trường đã lưu trên máy này. Không hỏi máy chủ.
  let todo = null;
  async function loadTodo() {
    const C = global.EduDataCache;
    if ((global.EduCurrentProfile || {}).role !== 'admin' || !C) return;
    const [us, sc] = await Promise.all([C.getAsync('admin-users:delta', true), C.getAsync('admin-schools:list', false)]);
    todo = global.EduOverviewCore.adminTodo(us, sc);
    const old = document.getElementById('ovAdminTodo');
    if (old) old.outerHTML = todoCard();
  }
  function todoCard() {
    if ((global.EduCurrentProfile || {}).role !== 'admin') return '';
    const t = todo, at = t && t.at ? new Date(t.at) : null;
    const body = !t ? '<p class="ov-empty">Đang xem…</p>'
      : !t.known ? '<p class="ov-empty">Mở Quản lý tài khoản một lần để có số liệu trên máy này.</p>'
      : t.items.length ? `<ul class="ov-todo">${t.items.map((x) => `<li><a href="${x.href}"><b>${x.n}</b> ${esc(x.text)}</a></li>`).join('')}</ul>`
      : '<p class="ov-empty">Không có việc nào đang chờ.</p>';
    return `<section class="ov-card" id="ovAdminTodo"><h3>Việc cần xử lý</h3>${body}${at ? `<p class="ov-note">Theo lần mở Quản lý tài khoản lúc ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')} ngày ${dm(at)}.</p>` : ''}</section>`;
  }
  async function copyText(btn) {
    const text = btn.dataset.copy, old = btn.textContent;
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) { /* bỏ qua */ } t.remove(); }
    btn.textContent = 'Đã chép';
    setTimeout(() => { btn.textContent = old; }, 1500);
  }

  /** 2 thẻ khi máy chưa đọc sổ lớp: sổ lớp của trường (máy chủ) + sổ đầu bài trên máy (của tài khoản này). */
  function schoolCards(books) {
    const sb = schoolBooks;
    const bySchool = new Map();
    ((sb && sb.books) || []).forEach((b) => { const g = bySchool.get(b.school) || { n: 0, books: 0 }; g.n += b.n; g.books++; bySchool.set(b.school, g); });
    const so = !canBooks() ? '' : `<section class="ov-card"><h3>Sổ lớp của trường</h3>${
      !sb ? '<p class="ov-empty">Đang tải…</p>'
      : sb.error ? '<p class="ov-empty">Chưa tải được danh sách sổ — mở Lịch dạy & điểm danh để xem.</p>'
      : bySchool.size ? `<ul class="ov-books">${[...bySchool].map(([n, g]) => `<li><i class="fa-solid fa-school" aria-hidden="true"></i><div><b>${esc(n)}</b><small>${g.n} lớp · ${g.books} sổ</small></div></li>`).join('')}</ul>`
      : `<p class="ov-empty">${(sb.schools || []).length ? `Trường ${esc(sb.schools.join(', '))} chưa có sổ lớp chung — thêm ở Lịch dạy & điểm danh, thẻ Cài đặt.` : 'Tài khoản chưa được gán trường — nhờ Admin gán để thấy sổ của trường.'}</p>`
    }</section>`;
    const sdb = `<section class="ov-card"><h3>Sổ đầu bài</h3>${books.length
      ? `<ul class="ov-books">${books.map((b) => `<li><i class="fa-solid fa-book-bookmark" aria-hidden="true"></i><div><b>${esc(b.school || 'Sổ chưa đặt trường')}</b><small>${b.entries.length} tiết đã ghi</small></div></li>`).join('')}</ul>`
      : '<p class="ov-empty">Chưa có sổ đầu bài của bạn trên máy này.</p>'}
      <a class="ov-go ov-go-ghost" href="so-dau-bai.html" target="eduquiz-sodaubai">Mở Sổ đầu bài</a></section>`;
    return so + sdb;
  }

  function read() {
    let store = {};
    try { store = JSON.parse(localStorage.getItem(SOLOP)) || {}; } catch (e) { store = {}; }
    if (store.owner && store.owner !== me.uid) store = {};
    const teacher = store.me || me.name, now = new Date(), L = global.EduSoLop;
    // Lịch giảng dạy đã lưu trên máy (Điểm danh / Lịch giảng dạy đọc trước đó): 0 lượt đọc thêm
    let tkb = null;
    try {
      const w = global.EduSoLopTkb && global.EduSoLopTkb.peek(teacher, me, L.mondayOf(now));
      if (w) tkb = { cells: L.tkbCells(w.days, w.times), strict: true };
    } catch (e) { tkb = null; }
    return global.EduOverviewCore.build({
      store, books: global.EduSdbSources.listBooks(localStorage, me.uid), teacher, now, L, SRC: global.EduSdbSources, tkb,
    });
  }

  const tile = (icon, value, label, note) => `<div class="ov-tile"><span class="ov-tile-ico"><i class="fa-solid ${icon}" aria-hidden="true"></i></span>
    <div><b>${value}</b><span>${label}</span>${note ? `<small>${note}</small>` : ''}</div></div>`;

  function weekList(week) {
    if (!week.length) return '<p class="ov-empty">Tuần này chưa có buổi nào trên sổ lớp.</p>';
    const days = [...new Set(week.map((e) => e.date.getTime()))];
    return days.map((t) => {
      const d = new Date(t), items = week.filter((e) => e.date.getTime() === t);
      // Hôm nay: tiết đang dạy / sắp tới theo giờ của Lịch giảng dạy
      const st = items[0].today ? global.EduSoLop.dayStatus(items.map((e) => e.time), new Date()) : [];
      const tag = (i) => (st[i] && st[i].st === 'now' ? ' <em class="ov-now">Đang dạy</em>' : st[i] && st[i].st === 'next' && st[i].mins <= 180 ? ` <em class="ov-next">${st[i].mins < 60 ? st[i].mins + ' phút nữa' : 'sắp tới'}</em>` : '');
      return `<div class="ov-day${items[0].today ? ' is-today' : ''}"><div class="ov-date"><span>${global.EduSoLop.THU[d.getDay()]}</span><b>${dm(d)}</b></div>
        <ul>${items.map((e, i) => `<li class="k-${e.kind}"><b>${esc(e.name)}</b>${e.time ? ` <time>${esc(e.time)}</time>` : ''}${tag(i)} <small>${esc(e.school)}</small>
          <span>${e.kind === 'tkb' ? 'Theo Lịch giảng dạy' : e.tiet.length ? `Tiết ${e.tiet.join(', ')}` : 'Tiết kế tiếp'}${e.bai.length ? ' · ' + esc(e.bai.join(' · ')) : ''}</span>${e.kind === 'done' ? '' : `<em>${KIND[e.kind]}</em>`}</li>`).join('')}</ul></div>`;
    }).join('');
  }

  function render() {
    const root = document.getElementById('overviewRoot');
    if (!root) return;
    const r = read(), k = r.kpi;
    const actions = `<section class="ov-card"><h3>Thao tác nhanh</h3><div class="ov-actions">
      <a href="so-dau-bai.html?view=dd" target="eduquiz-sodaubai"><i class="fa-solid fa-book-bookmark" aria-hidden="true"></i> Sổ đầu bài & điểm danh</a>
      <button type="button" data-nav="navBuilder"><i class="fa-solid fa-file-pen" aria-hidden="true"></i> Soạn đề</button>
      <a href="goi-ten.html" target="_blank" rel="noopener"><i class="fa-solid fa-bullhorn" aria-hidden="true"></i> Gọi tên</a>
      <a href="teaching-schedule.html"><i class="fa-solid fa-calendar" aria-hidden="true"></i> Lịch giảng dạy</a>
      <a href="kpi-hub.html#forms" target="_blank" rel="noopener" title="Mọi mẫu đơn ở 1 chỗ: đơn nghỉ phép, phiếu công tác, mẫu của tôi"><i class="fa-solid fa-file-signature" aria-hidden="true"></i> Tạo đơn</a>
      <a href="kpi-hub.html" target="_blank" rel="noopener"><i class="fa-solid fa-gauge" aria-hidden="true"></i> KPI Hub</a>
    </div></section>`;
    const hello = `<h2 class="ov-hello">Xin chào${me.name ? ', ' + esc(me.name) : ''}</h2>`;
    if (!r.hasData) {
      root.innerHTML = `${hello}<div class="ov-grid"><section class="ov-card ov-start"><h3>${r.unmatched ? 'Chưa thấy lớp mang tên của bạn' : 'Chưa có sổ lớp trên máy này'}</h3>
        <p>${r.unmatched ? 'Máy này đã đọc sổ lớp nhưng tên trên Sheet khác tên tài khoản. Mở Lịch dạy & điểm danh, thẻ Cài đặt, sửa "Tên của tôi".' : 'Mở Lịch dạy & điểm danh, bấm "Cập nhật tất cả" để đọc sổ lớp.'}</p>
        <a class="ov-go" href="so-dau-bai.html?view=dd" target="eduquiz-sodaubai">Mở Lịch dạy & điểm danh</a></section>${actions}
        ${todoCard()}${codeCard()}${schoolCards(global.EduSdbSources.listBooks(localStorage, me.uid))}</div>`;
      loadBooks();
      loadCodes();
      return;
    }
    const show = r.progress.slice(0, 8);
    root.innerHTML = `${hello}
      <div class="ov-tiles">
        ${tile('fa-school', k.classes, 'Lớp của tôi')}
        ${tile('fa-calendar-days', `${k.tietDone}<small>/${k.tietWeek}</small>`, 'Tiết tuần này', 'đã tick hoàn thành')}
        ${tile('fa-clipboard-user', k.rate == null ? '–' : k.rate + '%', 'Chuyên cần', 'tất cả buổi đã điểm danh')}
        ${tile('fa-book-bookmark', k.unwritten == null ? '–' : k.unwritten, 'Buổi chưa ghi sổ', k.unwritten == null ? 'chưa dùng Sổ đầu bài' : 'trong tuần này')}
      </div>
      <div class="ov-grid">
        <section class="ov-card ov-week"><h3>Lịch tuần này</h3>${weekList(r.week)}</section>
        <div class="ov-side">
          ${todoCard()}
          ${actions}
          ${codeCard()}
          <section class="ov-card"><h3>Học sinh cần chú ý${r.watch.length ? ` <small>${r.watch.length}</small>` : ''}</h3>
            ${r.watch.length ? `<ul class="ov-watch">${r.watch.slice(0, 6).map((w) => `<li><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><div><b>${esc(w.name)}</b><small>${esc(w.cls)} · ${esc(w.school)} · vắng ${w.vang} tiết${w.lien >= 2 ? `, ${w.lien} tiết liền` : ''}</small></div></li>`).join('')}</ul>`
              : '<p class="ov-empty">Chưa có bạn nào vắng nhiều.</p>'}
          </section>
        <section class="ov-card ov-progress"><h3>Tiến độ các lớp${r.progress.length > show.length ? ` <small>${show.length} lớp chậm nhất / ${r.progress.length}</small>` : ''}</h3>
          <ul>${show.map((p) => `<li title="${esc(p.school)}: đã dạy ${p.done}/${p.total} tiết"><span class="ov-pname"><b>${esc(p.name)}</b> <small>${esc(p.school)}</small></span>
            <span class="ov-meter" role="img" aria-label="${esc(p.name)} đã dạy ${p.done} trên ${p.total} tiết"><i style="width:${p.pct}%"></i></span><span class="ov-pval">${p.done}/${p.total}</span></li>`).join('')}</ul>
        </section>
        </div>
      </div>`;
    loadCodes();
  }

  /** Gọi sau edu:ready. → true nếu máy có số liệu (khi đó mở Tổng quan làm màn đầu). */
  function init(user) {
    me = user;
    const root = document.getElementById('overviewRoot');
    root.addEventListener('click', (e) => {
      const cp = e.target.closest('[data-copy]');
      if (cp) { copyText(cp); return; }
      const b = e.target.closest('[data-nav]'); if (b) document.getElementById(b.dataset.nav)?.click();
    });
    document.getElementById('navOverview')?.addEventListener('click', () => { render(); loadTodo(); });
    global.addEventListener('storage', (e) => { if (e.key === SOLOP || e.key === 'eduquiz_tkb_v2' || String(e.key).startsWith('sodaubai_v1')) render(); });
    render();
    loadTodo();
    return read().hasData;
  }

  global.EduTeacherOverview = { init };
})(window);
