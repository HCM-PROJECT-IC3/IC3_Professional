/* ============================================================
   js/models/teaching-assist.model.js
   Tính trên lịch tuần đã tải (0 lượt đọc): tìm người dạy thay, dò 2 giáo viên cùng dạy 1 lớp 1 tiết, gộp tiết liền nhau.
   Hàm thuần. Nạp SAU teaching-schedule.model.js và teaching-timetable.model.js.
   team: [{ code, name, days, tt }] — days: lịch tuần, tt: `days` của TKB lớp (có thể null).
   ============================================================ */
(function (global) {
  'use strict';
  const M = global.EduModels.TeachingSchedule;
  const cellOf = (c) => global.EduModels.TeachingTimetable.cellOf(c);

  const OUT_TYPES = ['Nghỉ phép', 'Nghỉ lễ', M.LEGACY_LEAVE_TYPE, 'Khám SK']; // không nhờ được
  const HELPER_TYPES = ['Trợ Giảng', 'Dự Giảng']; // ngồi cùng lớp với giáo viên chính: không phải trùng

  /** Tên trường / mã lớp để so: bỏ dấu, hoa thường, "4/3" = "4.3". */
  const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const schoolKey = (s) => plain(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const classKey = (s) => plain(s).replace(/[\s]+/g, '').replace(/[/_-]/g, '.');

  const sessionOf = (t, d, s) => (t.days && t.days[String(d)] && t.days[String(d)][s]) || M.emptySession();

  /** Từng tiết của 1 buổi: [{ lop, truong }] (lop '' = không dạy). Trường không chắc thì để ''. */
  function cells(t, d, s) {
    const sess = sessionOf(t, d, s);
    const tt = (t.tt && t.tt[String(d)] && t.tt[String(d)][s]) || [];
    const schools = M.splitLocations(sess.location);
    return M.effectivePeriods(sess, tt, cellOf).map((lop, i) => {
      if (!lop) return { lop: '', truong: '' };
      const own = String((sess.periodSchools || [])[i] || '').trim();
      const cell = cellOf(tt[i]);
      const fromTt = classKey(cell.maLop) === classKey(lop) ? String(cell.truong || '').trim() : '';
      return { lop, truong: own || (schools.length === 1 ? schools[0] : '') || fromTt };
    });
  }

  /** Tiết liền nhau cùng lớp, cùng trường → 1 đoạn { from, to, lop, truong } (tiết tính từ 1). */
  function blocks(list) {
    const out = [];
    list.forEach((c, i) => {
      if (!c.lop) return;
      const last = out[out.length - 1];
      if (last && last.to === i && last.lop === c.lop && last.truong === c.truong) last.to = i + 1;
      else out.push({ from: i + 1, to: i + 1, lop: c.lop, truong: c.truong });
    });
    return out;
  }
  /** [1,2,4] → "1–2, 4". */
  function periodText(tiet) {
    const out = [];
    tiet.slice().sort((a, b) => a - b).forEach((n) => {
      const last = out[out.length - 1];
      if (last && last[1] === n - 1) last[1] = n; else out.push([n, n]);
    });
    return out.map(([a, b]) => (a === b ? String(a) : `${a}–${b}`)).join(', ');
  }

  /** Cùng trường, cùng lớp, cùng tiết mà có từ 2 giáo viên (trừ Trợ Giảng, Dự Giảng). → [{ d, s, tiet, lop, truong, codes }] */
  function clashes(team) {
    const at = new Map();
    team.forEach((t) => M.WEEKDAYS.forEach((d) => M.SESSIONS.forEach((s) => {
      if (HELPER_TYPES.includes(sessionOf(t, d, s).type)) return;
      cells(t, d, s).forEach((c, i) => {
        if (!c.lop || !c.truong) return; // không rõ trường: hai trường đều có lớp 4/3, đừng báo nhầm
        const k = [d, s, i, schoolKey(c.truong), classKey(c.lop)].join('|');
        if (!at.has(k)) at.set(k, { d, s, i, lop: c.lop, truong: c.truong, codes: [] });
        const e = at.get(k);
        if (!e.codes.includes(t.code)) e.codes.push(t.code);
      });
    })));
    const by = new Map();
    at.forEach((e) => {
      if (e.codes.length < 2) return;
      const k = [e.d, e.s, schoolKey(e.truong), classKey(e.lop), e.codes.join()].join('|');
      if (!by.has(k)) by.set(k, { d: e.d, s: e.s, tiet: [], lop: e.lop, truong: e.truong, codes: e.codes });
      by.get(k).tiet.push(e.i + 1);
    });
    return [...by.values()].sort((a, b) => a.d - b.d || M.SESSIONS.indexOf(a.s) - M.SESSIONS.indexOf(b.s) || a.tiet[0] - b.tiet[0]);
  }

  /**
   * Ai dạy thay được. want: { d, s, tiet: [1..], truong, except: mã người nghỉ }.
   * → [{ code, name, muc, lyDo, cungBuoi, quen, soTiet }] xếp theo: rảnh, trống đúng tiết, đang làm việc khác; rồi người đang có mặt
   * hoặc đã dạy ở trường đó trong tuần, rồi người ít tiết. Người nghỉ hoặc bận đúng tiết không có trong danh sách.
   */
  function substitutes(team, want) {
    const key = schoolKey(want.truong), out = [];
    team.forEach((t) => {
      if (t.code === want.except) return;
      const type = String(sessionOf(t, want.d, want.s).type || '').trim();
      if (OUT_TYPES.includes(type)) return;
      const now = cells(t, want.d, want.s);
      if (want.tiet.some((n) => now[n - 1] && now[n - 1].lop)) return;
      let soTiet = 0;
      const days = new Set();
      M.WEEKDAYS.forEach((d) => M.SESSIONS.forEach((s) => cells(t, d, s).forEach((c) => {
        if (!c.lop) return;
        soTiet++;
        if (key && schoolKey(c.truong) === key) days.add(d);
      })));
      const other = [...new Set(now.filter((c) => c.lop).map((c) => c.truong).filter(Boolean))];
      const teaching = now.some((c) => c.lop);
      let muc, lyDo;
      if (!type && !teaching) { muc = 1; lyDo = 'Rảnh cả buổi'; }
      else if (teaching) {
        const away = key && other.some((x) => schoolKey(x) !== key);
        muc = away ? 4 : 2;
        lyDo = 'Trống tiết này, buổi này dạy tiết ' + periodText(now.map((c, i) => (c.lop ? i + 1 : 0)).filter(Boolean)) + (other.length ? ' ở ' + other.join(', ') : '');
      } else { muc = 3; lyDo = 'Đang xếp ' + type + (M.isNonTeachingType(type) || HELPER_TYPES.includes(type) ? '' : ', chưa ghi lớp'); }
      out.push({ code: t.code, name: t.name, muc, lyDo, cungBuoi: days.has(want.d), quen: days.size > 0, soTiet });
    });
    return out.sort((a, b) => a.muc - b.muc || b.cungBuoi - a.cungBuoi || b.quen - a.quen || a.soTiet - b.soTiet || String(a.name).localeCompare(String(b.name), 'vi'));
  }

  /** Lịch tuần của người dạy thay sau khi thêm các tiết: bản nháp để xem lại rồi mới lưu. add: { d, s, truong, lops: { 1: '4/3' } }. */
  function withSubstitute(days, add) {
    const out = Object.assign(M.emptyDays(), JSON.parse(JSON.stringify(days || {})));
    const day = out[String(add.d)] = Object.assign(M.emptyDay(), out[String(add.d)]);
    const old = Object.assign(M.emptySession(), day[add.s]);
    const keep = (old.periods || []).some(Boolean) && !M.isNonTeachingType(old.type);
    const sess = keep ? old : M.emptySession();
    if (!keep || !sess.type) sess.type = 'Dạy Trám';
    const before = keep ? M.splitLocations(sess.location) : [];
    const own = Array.from({ length: M.PERIODS_PER_SESSION }, (_, i) => (sess.periodSchools || [])[i] || (before.length === 1 && sess.periods[i] ? before[0] : ''));
    sess.periods = Array.from({ length: M.PERIODS_PER_SESSION }, (_, i) => add.lops[i + 1] || sess.periods[i] || '');
    if (add.truong) {
      Object.keys(add.lops).forEach((n) => { if (n <= M.PERIODS_PER_SESSION) own[n - 1] = add.truong; });
      if (!before.some((x) => schoolKey(x) === schoolKey(add.truong))) before.push(add.truong);
      sess.location = M.joinLocations(before);
    }
    if (before.length > 1) sess.periodSchools = own; else delete sess.periodSchools;
    day[add.s] = sess;
    return out;
  }

  global.EduModels.TeachingAssist = { cells, blocks, periodText, clashes, substitutes, withSubstitute, schoolKey, classKey };
})(window);
