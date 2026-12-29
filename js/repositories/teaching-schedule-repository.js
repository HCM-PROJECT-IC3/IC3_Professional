/* ============================================================
   js/repositories/teaching-schedule-repository.js
   3 repository nhỏ cho tính năng "Lịch giảng dạy" — cùng mô hình với
   js/repositories/roster-repository.js (BaseRepository + query riêng).
   ============================================================ */
(function (global) {
  'use strict';

  const M = global.EduModels.TeachingSchedule;

  // Mọi lệnh ghi giáo viên đóng dấu updatedAt = serverTimestamp(): máy khác chỉ hỏi phần thay đổi
  // (EduScheduleReadCache.teachers()) — ghi thiếu dấu thì máy khác chỉ thấy ở lần đọc đủ hằng ngày.
  const stamped = (data) => Object.assign({}, data, { updatedAt: global.EduModels.SERVER_TIME });
  class TeachingTeacherRepository extends global.EduBaseRepository {
    constructor() { super(M.TEACHERS_COLLECTION); }
    async listActive() {
      return this.list({ where: [['active', '==', true]], orderBy: 'name' });
    }
    createWithId(id, data) { return super.createWithId(id, stamped(data)); }
    update(id, data) { return super.update(id, stamped(data)); }
    upsert(id, data) { return super.upsert(id, stamped(data)); }
  }

  class TeachingWeekRepository extends global.EduBaseRepository {
    constructor() { super(M.WEEKS_COLLECTION); }
    async listAll() {
      // id (weekKey) dạng "YYYY-MM-DD" → sắp theo id cũng chính là sắp theo
      // thời gian, không cần field ngày riêng.
      // Tuần vắt năm lưu cả mã đúng lẫn mã sai năm → 1 dòng (M.foldWrongYearWeeks).
      const rows = M.foldWrongYearWeeks(await this.list());
      return rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    }
  }

  /** Document "<mã NV>__<weekKey>" (Lịch tuần, TKB lớp). Tuần vắt qua năm mới có thể nằm ở 2 mã (xem M.wrongYearKey):
   * đọc cả hai và gộp, ghi luôn vào mã đúng. Bản ghi cũ không bị xoá. Tuần khác: đúng 1 truy vấn / 1 lượt như trước. */
  class TeachingWeekDocRepository extends global.EduBaseRepository {
    async list(options) { return M.foldWrongYearRows(await super.list(options)); }
    async listByWeek(weekKey) {
      const wk = M.rightYearKey(weekKey), alt = M.wrongYearKey(wk);
      return this.list({ where: [alt ? ['weekKey', 'in', [wk, alt]] : ['weekKey', '==', wk]] });
    }
    async getById(id) {
      const [code, week] = String(id).split('__');
      const wk = M.rightYearKey(week), alt = M.wrongYearKey(wk);
      if (!alt) return super.getById(id);
      const docs = await Promise.all([wk, alt].map((k) => super.getById(M.scheduleDocId(code, k))));
      return M.foldWrongYearRows(docs.filter(Boolean))[0] || null;
    }
    /** Lưu một phần (vd chỉ địa điểm của 1 buổi) khi lịch còn nằm ở mã sai năm → chép cả lịch sang mã đúng kèm phần sửa,
     * không để mã đúng chỉ có vài buổi rồi che mất phần còn lại. Chỉ tuần vắt năm mới đọc thêm (2 lượt). */
    async upsert(id, data) {
      const [code, week] = String(id).split('__');
      const wk = M.rightYearKey(week);
      if (!M.wrongYearKey(wk)) return super.upsert(id, data);
      return super.upsert(M.scheduleDocId(code, wk), TeachingWeekDocRepository.carryOver(await this.getById(id), data, wk));
    }
    /** Phần sửa `data` + các buổi còn nằm ở bản mã sai năm `old` → dữ liệu ghi vào mã đúng `wk`. Dùng chung với kho Sheet. */
    static carryOver(old, data, wk) {
      const days = Object.assign({}, data.days);
      if (old && old.fromWrongKey) {
        Object.keys(old.days || {}).forEach((d) => {
          const day = Object.assign({}, old.days[d]);
          Object.keys(days[d] || {}).forEach((s) => {
            const v = days[d][s];
            day[s] = Array.isArray(v) || !v || typeof v !== 'object' ? v : Object.assign({}, day[s], v);
          });
          days[d] = day;
        });
      }
      return Object.assign({}, data, { weekKey: wk }, data.days ? { days } : {});
    }
  }
  global.EduTeachingWeekDocRepository = TeachingWeekDocRepository;

  class TeachingScheduleRepository extends TeachingWeekDocRepository {
    constructor() { super(M.SCHEDULE_COLLECTION); }
    async listByTeacher(teacherCode) {
      return this.list({ where: [['teacherCode', '==', teacherCode]], orderBy: 'weekKey' });
    }
  }

  global.EduRepositories = global.EduRepositories || {};
  global.EduRepositories.teachingTeacher = new TeachingTeacherRepository();
  global.EduRepositories.teachingWeek = new TeachingWeekRepository();
  global.EduRepositories.teachingSchedule = new TeachingScheduleRepository();
})(window);
