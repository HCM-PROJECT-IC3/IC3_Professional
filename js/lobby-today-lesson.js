/* ============================================================
   js/lobby-today-lesson.js — chọn sẵn bài theo ngày hôm nay.
   Ngày → tiết: data/ic3/lich-hoc.json (giáo viên sửa) · tiết → bài / ôn tập: data/ic3/ppct-lessons.json.
   Em đã tự chọn bài thì không chọn đè nữa. Thiếu file / ngoài năm học → giữ như cũ.
   ============================================================ */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const sel = $('minitestSelect'), level = $('levelSelect'), modes = $('mtModeToggle');
  if (!sel || !level || !modes) return;
  const WEEK = 7 * 864e5;
  let data = null, touched = false, applying = false;

  const monday = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  function periodFor(date, marks) {
    const t = monday(date).getTime();
    const m = marks.map((x) => ({ at: monday(new Date(x.ngay + 'T00:00')).getTime(), tiet: x.tiet })).sort((a, b) => a.at - b.at);
    if (!m.length || t < m[0].at || t > m[m.length - 1].at + 2 * WEEK) return 0;
    for (let i = 1; i < m.length; i++) {
      if (t <= m[i].at) return Math.round(m[i - 1].tiet + (m[i].tiet - m[i - 1].tiet) * (t - m[i - 1].at) / (m[i].at - m[i - 1].at));
    }
    return m[m.length - 1].tiet;
  }
  const covers = (text, n) => { const [a, b] = String(text).split(/[-+]/).map(Number); return n >= a && n <= (b || a); };

  function apply() {
    if (!data || touched || applying || sel.closest('[hidden]')) return;
    if (sel.dataset.chonSan && sel.dataset.chonSan === sel.value) return; // mở từ Lộ trình / Ôn ngay: giữ đúng bài đó
    const key = (level.options[level.selectedIndex]?.text || '').trim().replace(/\s+LV/, '__LV');
    const tiet = periodFor(new Date(), data.marks);
    const row = tiet && data.ppct[key]?.rows.find((r) => covers(r.tiet, tiet));
    if (!row) return;
    const mode = modes.querySelector(`[data-mode="${row.bai ? 'bai' : row.kind === 'kt' ? 'exam' : 'lesson'}"]`);
    applying = true;
    if (mode && !mode.classList.contains('is-active')) mode.click();
    const o = [...sel.options].find((x) => (row.bai
      ? new RegExp(`^Bài ${row.bai}\\.`).test(x.value)
      : x.value.includes(row.title)));
    if (o && sel.value !== o.value) {
      sel.value = o.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    applying = false;
  }

  // Em tự bấm nhóm bài hoặc tự chọn bài → tôn trọng lựa chọn đó.
  modes.addEventListener('click', (e) => { if (e.isTrusted) touched = true; });
  sel.addEventListener('change', () => { if (!applying) touched = true; });
  const later = () => setTimeout(apply, 0);
  new MutationObserver(later).observe(sel, { childList: true, subtree: true });
  // Đổi lớp / đổi học sinh → chọn lại theo hôm nay.
  ['studentSchool', 'studentClass'].forEach((id) => $(id)?.addEventListener('change', () => { touched = false; setTimeout(apply, 60); }));

  const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  Promise.all([get('data/ic3/lich-hoc.json'), get('data/ic3/ppct-lessons.json')])
    .then(([lich, ppct]) => { data = { marks: lich.moc || [], ppct }; apply(); })
    .catch(() => { /* không có lịch: học sinh tự chọn bài */ });
})();
