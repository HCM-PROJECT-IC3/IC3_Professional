/* ============================================================
   js/models/teaching-excel-diff.model.js
   So file Excel lịch giảng dạy (đã đọc ra weeks) với lịch trên web, theo từng buổi. Hàm thuần: không DOM, không mạng.
   Dùng bởi js/teaching-schedule-excel-sync.js (web tự kiểm tra Excel trên SharePoint).

   "Mốc" (base) = Excel ở lần cập nhật trước trên máy này, mỗi giáo viên 12 mã ngắn (6 ngày × 2 buổi). Nhờ mốc mà biết ai đổi:
     Excel vẫn như mốc, web khác Excel  → sửa trên web, GIỮ, không hỏi.
     Excel khác mốc                      → Excel vừa đổi, đưa vào danh sách.
     Excel khác mốc và web cũng khác mốc → hai bên cùng sửa: có trong danh sách nhưng không chọn sẵn.
   Chưa có mốc (lần đầu): mọi ô khác nhau đều vào danh sách; ô mà Excel để trống thì không chọn sẵn.
   ============================================================ */
(function (global) {
  'use strict';
  const M = () => global.EduModels.TeachingSchedule;
  const TT = () => global.EduModels.TeachingTimetable;
  const SLOTS = [2, 3, 4, 5, 6, 7].flatMap((d) => ['morning', 'afternoon'].map((s) => [d, s]));
  const EMPTY = '||||||';

  /** Những gì người xem thấy ở 1 buổi: loại hình, trường, lớp tiết 1-5. */
  function view(sess) {
    const t = (v) => String(v == null ? '' : v).trim();
    const type = t(sess && sess.type), none = M().isNonTeachingType(type);
    return { type, location: t(sess && sess.location), periods: [0, 1, 2, 3, 4].map((i) => (none ? '' : t(sess && sess.periods && sess.periods[i]))) };
  }
  const sig = (sess) => { const v = view(sess); return [v.type, v.location].concat(v.periods).join('|'); };
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  const slot = (days, d, s) => ((days || {})[String(d)] || {})[s];

  /** "Dạy chính · THCS A · T1-2: 4.3 · T4: 3.5" | "Để trống" */
  function text(sess) {
    const v = view(sess), p = [];
    for (let i = 0; i < 5; i++) {
      if (!v.periods[i]) continue;
      const from = i;
      while (i < 4 && v.periods[i + 1] === v.periods[from]) i++;
      p.push('T' + (from + 1) + (i > from ? '-' + (i + 1) : '') + ': ' + v.periods[from]);
    }
    return [v.type, v.location].concat(p).filter(Boolean).join(' · ') || 'Để trống';
  }

  /** Tuần đọc được ngày, từ tuần fromWeek trở đi. */
  const inScope = (weeks, fromWeek) => weeks.filter((w) => /^\d{4}-\d{2}-\d{2}$/.test(w.weekKey) && w.weekKey >= fromWeek);
  const marks = (t) => SLOTS.map(([d, s]) => hash(sig(slot(t.days, d, s))));
  const isBlank = (t) => SLOTS.every(([d, s]) => sig(slot(t.days, d, s)) === EMPTY);

  function baseOf(weeks, fromWeek) {
    const out = {};
    inScope(weeks, fromWeek).forEach((w) => {
      out[w.weekKey] = {};
      w.teachers.forEach((t) => { out[w.weekKey][t.code] = marks(t).join('.'); });
    });
    return out;
  }

  /**
   * existing: Map(tuần → { sched: Map(mã NV → lịch), tt: Map(mã NV → TKB lớp) }); knownWeeks: Set mã tuần có trên web.
   * → { items: [{ key, kind: 'week'|'teacher'|'cell', on, both, weekKey, weekLabel, code, name, day, session, from, to }], kept }
   */
  function compare({ weeks, existing, knownWeeks, base, fromWeek }) {
    const items = [];
    let kept = 0;
    inScope(weeks, fromWeek).forEach((w) => {
      const baseWeek = (base || {})[w.weekKey] || {};
      const same = (t) => baseWeek[t.code] === marks(t).join('.');
      const info = { weekKey: w.weekKey, weekLabel: w.weekLabel };
      if (!knownWeeks.has(w.weekKey)) {
        const filled = w.teachers.filter((t) => !isBlank(t));
        if (!filled.length || filled.every(same)) return; // sheet chưa điền, hoặc lần trước đã chọn không lấy
        items.push(Object.assign({ key: w.weekKey, kind: 'week', on: true, to: `Tuần mới, ${filled.length} giáo viên` }, info));
        return;
      }
      const ex = existing.get(w.weekKey) || { sched: new Map() };
      w.teachers.forEach((t) => {
        const old = ex.sched.get(t.code), who = Object.assign({ code: t.code, name: t.name || t.code }, info);
        if (!old) {
          if (isBlank(t) || same(t)) return;
          items.push(Object.assign({ key: w.weekKey + '/' + t.code, kind: 'teacher', on: true, from: 'Chưa có lịch', to: 'Lấy cả tuần từ Excel' }, who));
          return;
        }
        const b = baseWeek[t.code] ? baseWeek[t.code].split('.') : null;
        SLOTS.forEach(([d, s], i) => {
          const web = slot(old.days, d, s), xl = slot(t.days, d, s);
          if (sig(web) === sig(xl)) return;
          if (b && b[i] === hash(sig(xl))) { kept++; return; }
          const both = !!b && b[i] !== hash(sig(web));
          items.push(Object.assign({ key: [w.weekKey, t.code, d, s].join('/'), kind: 'cell', day: d, session: s, both,
            on: !both && !(!b && sig(xl) === EMPTY), from: text(web), to: text(xl) }, who));
        });
      });
    });
    return { items, kept };
  }

  const clone = (o) => JSON.parse(JSON.stringify(o));

  /** Các ô đã chọn → bản ghi cần lưu (cùng dạng commitImportWrites ở teaching-schedule.js). Buổi không chọn giữ nguyên bản web. */
  function writesOf({ items, weeks, existing, knownTeachers, cellsOf }) {
    const pick = new Set(items.map((i) => i.key)), out = [];
    const known = new Set(knownTeachers);
    weeks.forEach((w) => {
      const whole = pick.has(w.weekKey), ex = existing.get(w.weekKey) || { sched: new Map(), tt: new Map() };
      if (whole) out.push({ kind: 'week', id: w.weekKey, data: M().buildWeek({ label: w.weekLabel }) });
      w.teachers.forEach((t) => {
        const old = ex.sched.get(t.code), all = (whole && !isBlank(t)) || pick.has(w.weekKey + '/' + t.code);
        const chosen = SLOTS.filter(([d, s]) => all || pick.has([w.weekKey, t.code, d, s].join('/')));
        if (!chosen.length) return;
        if (!known.has(t.code)) { known.add(t.code); out.push({ kind: 'teacher', id: t.code, data: M().buildTeacher(t) }); }
        const xl = clone(t.days);
        M().clearNonTeachingPeriods(xl);
        const days = clone((old && old.days) || M().emptyDays());
        const oldTt = ex.tt && ex.tt.get(t.code), ttDays = clone((oldTt && oldTt.days) || {});
        let ttChanged = false;
        chosen.forEach(([d, s]) => {
          const before = slot(old && old.days, d, s), next = slot(xl, d, s) || M().emptyDay()[s];
          days[String(d)] = Object.assign({}, days[String(d)], { [s]: next });
          const cells = ((ttDays[String(d)] || {})[s] || []).map((c) => TT().cellOf(c)), was = JSON.stringify(cells);
          cellsOf(next).forEach((c, i) => {
            const cur = cells[i] || (cells[i] = { maLop: '', truong: '' });
            const fromSched = before && before.periods && String(before.periods[i] || '').trim() === cur.maLop;
            // Excel bỏ lớp: chỉ xoá ô TKB vốn theo lịch tuần, ô thầy cô tự điền ở TKB thì giữ
            if (c.maLop ? (c.maLop !== cur.maLop || (c.truong && c.truong !== cur.truong)) : (cur.maLop && fromSched)) cells[i] = c;
          });
          if (JSON.stringify(cells) === was || (!was.includes('"maLop":"') && !cells.some((c) => c.maLop))) return;
          ttDays[String(d)] = Object.assign({}, ttDays[String(d)], { [s]: cells });
          ttChanged = true;
        });
        const head = { teacherCode: t.code, teacherName: (old && old.teacherName) || t.name, weekKey: w.weekKey, weekLabel: (old && old.weekLabel) || w.weekLabel };
        const id = M().scheduleDocId(t.code, w.weekKey), at = { weekKey: w.weekKey, teacherCode: t.code };
        out.push(Object.assign({ kind: 'sched', id, data: Object.assign({}, head, { days }) }, at));
        if (ttChanged) out.push(Object.assign({ kind: 'tt', id, merge: true, data: Object.assign({}, head, { days: ttDays }) }, at));
      });
    });
    return out;
  }

  global.EduModels = global.EduModels || {};
  global.EduModels.TeachingExcelDiff = { compare, writesOf, baseOf, text };
})(typeof window !== 'undefined' ? window : globalThis);