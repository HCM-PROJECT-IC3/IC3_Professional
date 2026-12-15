/* ============================================================
   js/tai-lieu-progress.js — Tài liệu năm học: bài đã học / đang học / sắp học của từng lớp
   Đọc sổ lớp của Điều phối ĐÃ LƯU TRÊN MÁY (localStorage eduquiz_solop_v1, do trang Sổ đầu bài & điểm danh
   đọc về) — 0 lượt Firebase, 0 lượt Apps Script, không đọc lại Sheet.
     courseOf('5.3') → 'Spark_LV3' · courseOf('6A2') → 'IC3_LV1' (khối 3–5 Spark, 6–8 IC3, như sảnh thi)
     classProgress(cls, now) → { prev: [bài], cur: [bài], next: [bài], date, today, review, guess }
     build(store, { me, now }) → { courses: { [khoá]: { classes: [...], marks: { [số bài]: { done, now, soon } } } }, at }
   Lớp "của tôi" = lớp đã gắn sao / tự nhận theo Lịch giảng dạy (mine, mineAuto) hoặc có tên GV trên Sheet.
   Hàm thuần (test: js/__tests__/tai-lieu-progress.test.js), cần js/so-lop/so-lop-core.js.
   ============================================================ */
(function (global) {
  'use strict';

  const COURSE = { 3: 'Spark_LV1', 4: 'Spark_LV2', 5: 'Spark_LV3', 6: 'IC3_LV1', 7: 'IC3_LV2', 8: 'IC3_LV3' };
  const THU = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const uniq = (a) => [...new Set(a)].sort((x, y) => x - y);
  const day0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  function courseOf(name) {
    const g = parseInt((String(name || '').match(/\d+/) || [])[0], 10);
    return COURSE[g] || '';
  }

  /** Tiến độ 1 lớp (đã parseClass). Buổi hôm nay (nếu có) là "đang học"; không thì buổi chưa hoàn thành kế tiếp. */
  function classProgress(cls, now) {
    const L = global.EduSoLop;
    const ss = (cls && cls.sessions) || [];
    if (!ss.length) return null;
    const t = now || new Date();
    const ls = L.lessonsOf(ss);
    const lsOf = (s) => ls[ss.indexOf(s)] || { bai: [], review: false };
    const doneNums = uniq(ss.reduce((a, s, i) => (s.done ? a.concat(ls[i].bai) : a), []));
    const maxDone = doneNums.length ? doneNums[doneNums.length - 1] : 0;

    const todayS = L.todaySession(ss, t);
    const anchor = todayS || L.nextSession(ss);
    const group = anchor ? L.sessionGroup(ss, anchor) : [];
    let cur = uniq(group.reduce((a, s) => a.concat(lsOf(s).bai), []));
    const review = !cur.length && group.some((s) => lsOf(s).review);
    let guess = false;
    if (!cur.length && !review && anchor && maxDone) { cur = [maxDone + 1]; guess = true; }

    // Bài vừa học: tiết đã hoàn thành gần nhất có bài khác bài đang học
    let prev = [];
    for (let i = ss.length - 1; i >= 0 && !prev.length; i--) {
      if (!ss[i].done || group.includes(ss[i])) continue;
      prev = ls[i].bai.filter((n) => !cur.includes(n));
    }
    // Bài tiếp theo: tiết sau buổi đang học có bài mới; điều phối chưa xếp thì đoán bài kế
    let next = [];
    const last = group.length ? Math.max(...group.map((s) => ss.indexOf(s))) : ss.length - 1;
    for (let i = last + 1; i < ss.length && !next.length; i++) next = ls[i].bai.filter((n) => !cur.includes(n));
    const top = Math.max(maxDone, ...(cur.length ? cur : [0]));
    if (!next.length && top && anchor) next = [top + 1];

    const date = anchor ? L.dateOf(anchor.ngay, t) : null;
    const today = !!todayS || !!(date && day0(date).getTime() === day0(t).getTime());
    return { prev: uniq(prev), cur, next: uniq(next), done: doneNums, date, today, review, guess, ended: !anchor };
  }

  /** "Hôm nay" · "Thứ 3 16/12" · "" — nhãn thời điểm của buổi đang/sắp học. */
  function whenText(p) {
    if (!p) return '';
    if (p.today) return 'Hôm nay';
    if (!p.date) return '';
    return `${THU[p.date.getDay()]} ${String(p.date.getDate()).padStart(2, '0')}/${String(p.date.getMonth() + 1).padStart(2, '0')}`;
  }

  function build(store, opts) {
    const L = global.EduSoLop;
    const o = opts || {};
    const now = o.now || new Date();
    const s = store || {};
    const cache = s.cache || {}, mine = Object.assign({}, s.mineAuto || {}, s.mine || {});
    const me = o.me || s.me || '';
    const courses = {};
    let at = 0;
    Object.keys(cache).forEach((key) => {
      const c = cache[key];
      if (!c || !c.csv) return;
      let cls;
      try { cls = L.parseClass(L.parseCSV(c.csv)); } catch (e) { cls = null; }
      if (!cls || !cls.cls) return;
      if (!mine[key] && !(me && L.isMine(cls, me))) return;
      const course = courseOf(cls.cls);
      if (!course) return;
      const p = classProgress(cls, now);
      if (!p || p.ended || (!p.cur.length && !p.review)) return;
      at = Math.max(at, c.at || 0);
      const box = courses[course] || (courses[course] = { classes: [], marks: {} });
      box.classes.push(Object.assign({ key, name: cls.cls, school: cls.school || '', when: whenText(p), readAt: c.at || 0 }, p));
    });
    Object.values(courses).forEach((box) => {
      // Hôm nay trước, rồi buổi gần nhất; lớp chưa ghi ngày xuống cuối
      box.classes.sort((a, b) => (b.today - a.today) || ((a.date ? a.date.getTime() : 9e15) - (b.date ? b.date.getTime() : 9e15)) || a.name.localeCompare(b.name, 'vi', { numeric: true }));
      const mark = (n, kind, name) => {
        const m = box.marks[n] || (box.marks[n] = { done: [], now: [], soon: [] });
        if (!m[kind].includes(name)) m[kind].push(name);
      };
      box.classes.forEach((c) => {
        c.done.forEach((n) => { if (!c.cur.includes(n)) mark(n, 'done', c.name); });
        c.cur.forEach((n) => mark(n, 'now', c.name));
        c.next.forEach((n) => mark(n, 'soon', c.name));
      });
    });
    return { courses, at };
  }

  global.EduSlideProgress = { courseOf, classProgress, whenText, build };
})(typeof window !== 'undefined' ? window : globalThis);
