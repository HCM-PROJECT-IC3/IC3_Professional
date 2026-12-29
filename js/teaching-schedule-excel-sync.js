/* ============================================================
   js/teaching-schedule-excel-sync.js — web tự kiểm tra file Excel lịch giảng dạy trên SharePoint (chỉ Admin).

   Mở trang, hoặc quay lại tab sau ít nhất 5 phút: hỏi Microsoft "file có bản mới không" (1 lượt Graph, không tải file).
   Có bản mới thì tải file, so với lịch trên web (js/models/teaching-excel-diff.model.js), hiện "Excel vừa đổi N ô".
   Admin xem danh sách rồi bấm Cập nhật thì mới ghi. KHÔNG BAO GIỜ tự ghi.

   Chi phí: 0 lượt Firestore để kiểm tra. Lịch hiện có đọc từ Google Sheet (gộp thành 1 lượt Apps Script), chỉ khi file có bản mới.
   Vì vậy chỉ chạy khi teachingStore = 'sheet'. Chưa đăng nhập Microsoft thì chỉ hiện nút, không tự bật cửa sổ.
   Máy này nhớ (localStorage eduquiz_lich_excel): mã bản Excel đã xem + mốc so sánh (mã ngắn, không có tên hay lớp).
   ============================================================ */
(function (global) {
  'use strict';
  const KEY = 'eduquiz_lich_excel', LATER = 'eduquiz_lich_excel_sau';
  const GAP_MS = 5 * 60 * 1000;
  const D = global.EduModels.TeachingExcelDiff, M = global.EduModels.TeachingSchedule;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Cửa sổ đăng nhập Microsoft mở lại chính trang này rồi tự đóng: đừng kiểm tra trong cửa sổ đó
  const isLoginPopup = !!global.opener && /[#&](code|error|state)=/.test(global.location.hash);
  let api = null, busy = false, last = 0, ready = null; // ready = { info, weeks, existing, items, kept }

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* bị chặn: lần sau so lại từ đầu */ } };
  const later = (v) => { try { if (v) sessionStorage.setItem(LATER, v); return sessionStorage.getItem(LATER); } catch (e) { return null; } };

  function banner(html) {
    const el = $('excelWatch');
    el.innerHTML = html || '';
    el.hidden = !html;
  }
  const when = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }); };

  async function compareNow(weeks) {
    const R = global.EduRepositories, from = M.todayWeekKey(), state = api.state;
    const known = new Set(state.weeks.map((w) => w.id));
    const need = weeks.map((w) => w.weekKey).filter((k) => k >= from && known.has(k));
    const existing = new Map();
    await Promise.all(need.map(async (k) => {
      const [sched, tt] = await Promise.all([R.teachingSchedule.listByWeek(k), R.teachingTimetable.listByWeek(k)]);
      existing.set(k, { sched: new Map(sched.map((x) => [x.teacherCode, x])), tt: new Map(tt.map((x) => [x.teacherCode, x])) });
    }));
    return Object.assign({ weeks, existing }, D.compare({ weeks, existing, knownWeeks: known, base: load().base, fromWeek: from }));
  }
  const done = () => { save({ tag: ready.info.tag, base: D.baseOf(ready.weeks, M.todayWeekKey()) }); ready = null; banner(''); };

  /** byUser: bấm nút (được mở cửa sổ đăng nhập, luôn báo kết quả). Còn lại: chạy ngầm, lỗi thì im lặng. */
  async function check(byUser) {
    if (busy || (!byUser && Date.now() - last < GAP_MS)) return;
    busy = true; last = Date.now();
    try {
      const SP = global.EduSharePointSync, info = await SP.fileInfo({ interactive: !!byUser });
      if (!info) {
        if (later() !== 'dang-nhap') banner('<span>Đăng nhập Microsoft để web tự xem file Excel trên SharePoint có bản mới không.</span>'
          + '<button type="button" class="btn btn-secondary" data-xl="check">Đăng nhập và kiểm tra</button><button type="button" class="btn btn-ghost" data-xl="later">Để sau</button>');
        return;
      }
      if (!byUser && (info.tag === load().tag || info.tag === later())) { if (!ready) banner(''); return; }
      if (byUser) banner('<span>Đang so Excel với lịch trên web…</span>');
      const { weeks } = api.readWeeks(await SP.fetchLatestWorkbookArrayBuffer({ interactive: !!byUser }));
      if (!weeks.length) throw new Error('Không đọc được tuần nào trong file Excel trên SharePoint.');
      ready = Object.assign({ info }, await compareNow(weeks));
      if (!ready.items.length) {
        const kept = ready.kept;
        done();
        if (byUser) api.toast(kept ? `Excel không có gì mới. ${kept} buổi đã sửa trên web được giữ nguyên.` : 'Excel và lịch trên web đã giống nhau.');
        return;
      }
      showNews();
    } catch (err) {
      console.warn('[Lịch giảng dạy] Chưa kiểm tra được Excel trên SharePoint:', err);
      if (byUser) { banner(''); api.toast('Chưa kiểm tra được Excel: ' + (err && err.message || err)); }
    } finally { busy = false; }
  }

  function showNews() {
    const n = ready.items.filter((i) => i.kind === 'cell').length, more = ready.items.length - n, at = when(ready.info.modifiedAt);
    const what = [n ? `${n} buổi khác lịch trên web` : '', more ? `${more} mục mới` : ''].filter(Boolean).join(', ');
    banner(`<span><b>Excel trên SharePoint có ${what}</b>${at ? `, sửa lúc ${esc(at)}` : ''}.</span>`
      + '<button type="button" class="btn btn-primary" data-xl="open">Xem và cập nhật</button><button type="button" class="btn btn-ghost" data-xl="later">Để sau</button>');
  }

  // ── Hộp xem thay đổi ──
  const chosen = () => { const on = new Set([...document.querySelectorAll('#excelDiffList input:checked')].map((c) => c.value)); return ready.items.filter((i) => on.has(i.key)); };
  function label() {
    const n = ready ? chosen().length : 0;
    $('excelDiffSaveBtn').textContent = n ? `Cập nhật ${n} mục` : 'Giữ hết lịch trên web';
  }
  function render() {
    const first = !load().base, groups = new Map();
    ready.items.forEach((i) => { const g = i.weekLabel; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(i); });
    $('excelDiffHint').innerHTML = 'Mục được chọn sẽ lấy theo Excel. Bỏ chọn thì giữ lịch trên web.'
      + (first ? ' <b>Lần đầu trên máy này:</b> web chưa biết bên nào sửa sau, hãy xem kỹ trước khi cập nhật.' : '')
      + (ready.kept ? ` ${ready.kept} buổi chỉ sửa trên web được giữ nguyên.` : '');
    $('excelDiffList').innerHTML = [...groups].map(([g, list]) => `<h4>Tuần ${esc(g)}</h4>` + list.map((i) => `<label class="excel-diff-item">
      <input type="checkbox" value="${esc(i.key)}" ${i.on ? 'checked' : ''}>
      <span><b>${i.kind === 'week' ? 'Cả đội' : esc(i.name)}</b>${i.kind === 'cell' ? ` · ${M.WEEKDAY_LABELS[i.day]} ${M.SESSION_LABELS[i.session].toLowerCase()}` : ''}${i.both ? ' <em>Hai bên cùng sửa</em>' : ''}<br>
      ${i.from ? `<s>${esc(i.from)}</s> → ` : ''}<ins>${esc(i.to)}</ins></span></label>`).join('')).join('');
    label();
  }
  const open = (v) => $('excelDiffOverlay').classList.toggle('show', v);

  async function update() {
    const btn = $('excelDiffSaveBtn');
    btn.disabled = true; btn.textContent = 'Đang cập nhật…';
    try {
      const keys = new Set(chosen().map((i) => i.key)), seen = new Map(ready.items.map((i) => [i.key, i.from]));
      // Đọc lại ngay trước khi ghi: thầy cô có thể vừa sửa trong lúc hộp này đang mở
      if (keys.size) {
        const fresh = Object.assign({ info: ready.info }, await compareNow(ready.weeks));
        if (fresh.items.some((i) => seen.get(i.key) !== i.from)) {
          fresh.items.forEach((i) => { if (seen.has(i.key) && seen.get(i.key) === i.from) i.on = keys.has(i.key); });
          ready = fresh; render();
          api.toast('Lịch trên web vừa được sửa. Xem lại danh sách rồi bấm Cập nhật.');
          return;
        }
        ready = fresh;
        const items = fresh.items.filter((i) => keys.has(i.key));
        const writes = D.writesOf({ items, weeks: fresh.weeks, existing: fresh.existing, knownTeachers: api.state.teachers.map((t) => t.id), cellsOf: api.cellsOf });
        if (writes.length) { await api.commit(writes); api.applyLocal({ writes }); }
        api.toast(`Đã cập nhật ${items.length} mục theo Excel.`);
      } else api.toast('Đã giữ lịch trên web. Lần sau chỉ báo khi Excel đổi tiếp.');
      done(); open(false);
    } catch (err) {
      api.toast('Chưa cập nhật được: ' + api.errorText(err));
    } finally { btn.disabled = false; if (ready) label(); }
  }

  function start(a) {
    const store = global.EduTeachingStore;
    if (api || isLoginPopup || !global.EduSharePointSync || !$('excelWatch') || !store || !store.enabled() || store.preview) return;
    api = a;
    $('excelWatch').addEventListener('click', (e) => {
      const act = (e.target.closest('[data-xl]') || { dataset: {} }).dataset.xl;
      if (act === 'check') check(true);
      if (act === 'open') { render(); open(true); }
      if (act === 'later') { later(ready ? ready.info.tag : 'dang-nhap'); banner(''); }
    });
    $('excelDiffList').addEventListener('change', label);
    $('excelDiffSaveBtn').addEventListener('click', update);
    ['excelDiffCloseBtn', 'excelDiffCancelBtn'].forEach((id) => $(id).addEventListener('click', () => open(false)));
    $('excelDiffOverlay').addEventListener('click', (e) => { if (e.target.id === 'excelDiffOverlay') open(false); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(false); });
    check(false);
  }
  global.EduExcelSync = { start };
})(window);