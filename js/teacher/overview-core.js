/* ============================================================
   js/teacher/overview-core.js — số liệu màn "Tổng quan" của trang quản lý (ic3-dashboard.html).
   Hàm thuần, không gọi mạng, không đụng bộ nhớ trình duyệt (test: js/teacher/__tests__/overview-core.test.js).
   Đầu vào là dữ liệu đã có trên máy: sổ lớp đã đọc ở Điểm danh + các sổ đầu bài.
     build({ store, books, teacher, now, L, SRC, tkb }) → { hasData, unmatched, kpi, week, watch, progress }
       tkb = { cells, strict } — Lịch giảng dạy tuần này đã có trên máy (EduSoLopTkb.peek): lịch, lớp của tôi theo đó
       L = EduSoLop · SRC = EduSdbSources
       kpi.unwritten = null khi giáo viên chưa dùng Sổ đầu bài (không nhắc việc không liên quan)
   ============================================================ */
(function (global) {
  'use strict';

  const day0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

  function classRows(store, teacher, L, SRC, tk) {
    const cache = SRC.usableCache(store), links = (store && store.links) || [], mine = (store && store.mine) || {};
    const rows = [];
    Object.keys(cache).forEach((key) => {
      let p = null;
      try { p = L.parseClass(L.parseCSV(cache[key].csv)); } catch (e) { p = null; }
      if (!p) return;
      const [id, gid] = key.split('|'), f = links.find((x) => x.id === id), t = f && f.tabs.find((x) => x.gid === gid);
      const school = (f && (f.school || f.label)) || p.school || '';
      // Có Lịch giảng dạy: lớp của tôi = lớp trong lịch (+ lớp đã ★); chưa có: theo tên GV trên Sheet
      const inTkb = tk && L.tkbDaysText(tk.cells, [(t && t.name) || '', p.cls], school, SRC.sameSchool);
      if (teacher && !mine[key] && !inTkb && (tk && tk.strict ? true : !L.isMine(p, teacher))) return;
      rows.push({ key, p, name: (t && t.name) || p.cls, school, sm: L.summary(p, L.lessonsOf(p.sessions)) });
    });
    return rows;
  }

  function build(o) {
    const { store, books, teacher, now, L, SRC } = o;
    // o.tkb = { cells: L.tkbCells của tuần này, strict: true khi là Lịch giảng dạy } (bản trên máy) | null
    const tk = o.tkb && o.tkb.cells && o.tkb.cells.length ? o.tkb : null;
    const rows = classRows(store, teacher, L, SRC, tk);
    const unmatched = !rows.length && Object.keys(SRC.usableCache(store)).length > 0;
    const empty = { hasData: false, unmatched, kpi: null, week: [], watch: [], progress: [] };
    if (!rows.length) return empty;

    const nameOf = new Map(rows.map((r) => [r.key, r.name]));
    const namesOf = (c) => [nameOf.get(c.key), c.cls && c.cls.cls];
    const plan = L.tkbPlan(rows.map((r) => ({ key: r.key, school: r.school, cls: r.p, sm: r.sm })), teacher, L.mondayOf(now), now,
      tk ? { cells: tk.cells, namesOf, same: SRC.sameSchool, strict: !!tk.strict } : {})
      .filter((e) => e.kind !== 'missing');
    // Buổi + giờ theo TKB; trong 1 ngày xếp theo buổi, tiết
    const slotOf = (e) => {
      const h = tk && namesOf(e).map((n) => n && L.tkbFor(tk.cells, n, e.school, e.date, SRC.sameSchool)).find(Boolean);
      return h ? { b: h.b, first: h.tiet[0] || 0, time: [h.time.m, h.time.a].filter(Boolean).join(' · ') } : { b: '', first: 99, time: '' };
    };
    const slots = new Map(plan.map((e) => [e, slotOf(e)]));
    const ord = (e) => { const x = slots.get(e); return (x.b === 'm' ? 0 : x.b === 'a' ? 100 : 200) + x.first; };
    plan.sort((a, b) => a.date - b.date || ord(a) - ord(b));
    const tiet = plan.reduce((a, e) => a.concat(e.sessions), []);
    const usesBook = (books || []).some((b) => b.entries.length);
    const late = (e) => e.sessions.length > 0 && day0(e.date) <= day0(now)
      && SRC.bookEntries(books, e.school, e.cls.cls, SRC.isoDay(e.date)) < e.sessions.length;

    let comat = 0, total = 0;
    rows.forEach((r) => L.stats(r.p).sessions.forEach((s) => { comat += s.comat; total += s.comat + s.vang; }));

    return {
      hasData: true,
      unmatched: false,
      kpi: {
        classes: rows.length + new Set(plan.filter((e) => e.kind === 'tkb').map((e) => `${e.cls.cls}|${e.school}`)).size,
        tietDone: tiet.filter((s) => s.done).length,
        tietWeek: tiet.length,
        rate: total ? Math.round((comat / total) * 100) : null,
        unwritten: usesBook ? plan.filter(late).length : null,
      },
      week: plan.map((e) => ({
        date: e.date, today: day0(e.date) === day0(now), kind: e.kind, key: e.key, name: nameOf.get(e.key) || e.cls.cls, school: e.school,
        time: slots.get(e).time, buoi: slots.get(e).b,
        tiet: e.sessions.map((s) => s.tiet), bai: e.sessions.map((s) => s.bai).filter(Boolean),
      })),
      watch: rows.flatMap((r) => L.watchList(r.p).map((x) => ({ name: x.name, cls: r.name, school: r.school, vang: x.vang, lien: x.lien })))
        .sort((a, b) => b.lien - a.lien || b.vang - a.vang),
      progress: rows.map((r) => ({ key: r.key, name: r.name, school: r.school, done: r.sm.done, total: r.sm.total, pct: r.sm.total ? Math.round((r.sm.done / r.sm.total) * 100) : 0 }))
        .sort((a, b) => a.pct - b.pct || a.name.localeCompare(b.name, 'vi', { numeric: true })),
    };
  }

  /**
   * Việc đang chờ Admin, đếm từ bản đệm trên máy (0 lượt đọc).
   * users = bản đệm 'admin-users:delta' { users: [{ id, u }], checkedAt } · schools = bản đệm 'admin-schools:list' | null
   * → { known, at, items: [{ n, text, href }] }
   */
  function adminTodo(users, schools) {
    const list = users && Array.isArray(users.users) ? users.users.map((x) => x.u || {}) : null;
    const items = [], add = (n, text, href) => { if (n) items.push({ n, text, href }); };
    if (list) {
      const waiting = (u) => u.role === 'teacher' && u.approved === false, none = (a) => !Array.isArray(a) || !a.length;
      add(list.filter(waiting).length, 'tài khoản chờ duyệt', 'admin-users.html#pending');
      add(list.filter((u) => (['coordinator', 'school_admin'].includes(u.role) && none(u.schools))
        || (u.role === 'teacher' && !waiting(u) && (none(u.schools) || !u.teacherCode))).length, 'tài khoản thiếu trường hoặc mã NV', 'admin-users.html#issues');
    }
    if (Array.isArray(schools)) {
      add(schools.filter((s) => s.status !== 'inactive' && (!String(s.phone || '').trim() || !String(s.contactName || '').trim())).length,
        'trường thiếu điện thoại hoặc người liên hệ', 'admin-schools.html#contact');
    }
    return { known: !!list, at: list ? users.checkedAt || users.fullAt || 0 : 0, items };
  }

  global.EduOverviewCore = { build, adminTodo };
})(typeof window !== 'undefined' ? window : globalThis);
