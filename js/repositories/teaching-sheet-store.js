/* ============================================================
   js/repositories/teaching-sheet-store.js
   Lịch giảng dạy lưu trên Google Sheet qua Apps Script (apps/src/53-teaching-store.gs) thay cho Firestore:
   tuần, Lịch tuần, TKB lớp, Giờ tiết. Hồ sơ giáo viên và khoảng cách xăng xe vẫn ở Firebase.

   Bật: js/backend-config.js → teachingStore: 'sheet'. Khi đó file này THAY 4 repository teaching* bằng bản Sheet cùng
   cách gọi, nên các trang không phải sửa. Đang 'firestore' thì không thay gì.
   Admin xem thử trước khi bật: teaching-schedule.html?lich=sheet (chỉ đọc, bản đệm riêng).

   Chi phí mỗi lần đọc: 0 lượt Firestore. Các câu hỏi cùng lúc gộp 1 lượt gọi; hỏi danh sách tuần thì lấy luôn lịch tuần
   này → mở trang = 1 lượt gọi. Bản đệm máy (schedule-read-cache.js) giữ như cũ.

   Lỗi mạng khi đang ở chế độ Sheet: báo lỗi, KHÔNG quay sang Firestore (2 nơi cùng ghi là lệch dữ liệu).
   Nạp SAU: base-repository, teaching-schedule-repository, teaching-timetable-repository, backend-config, apps-script-client.
   ============================================================ */
(function (global) {
  'use strict';

  const R = global.EduRepositories = global.EduRepositories || {};
  const TS = global.EduModels.TeachingSchedule;
  const KINDS = { teaching_weeks: 'tuan', teaching_schedule: 'lich', teaching_timetable: 'tkb', teaching_timetable_periods: 'gio' };
  const REPOS = ['teachingWeek', 'teachingSchedule', 'teachingTimetable', 'teachingPeriodTimes'];
  const WRITE_CHUNK = 60;
  const AHEAD_MS = 30 * 1000;

  let preview = false;
  try { preview = new URLSearchParams(global.location.search).get('lich') === 'sheet'; } catch (e) { /* chạy ngoài trình duyệt */ }
  const enabled = () => preview || !!(global.EduBackend && global.EduBackend.teachingStore === 'sheet');
  const call = (action, body) => global.EduAppsScript.call(action, body);

  // ── Đọc: gộp các câu hỏi trong cùng nhịp thành 1 lượt gọi ──
  let queue = [], timer = null;
  const ahead = new Map(); // câu hỏi đoán trước → { p, at }, dùng 1 lần
  function push(q) {
    return new Promise((resolve, reject) => {
      queue.push({ q, resolve, reject });
      if (!timer) timer = setTimeout(flush, 5);
    });
  }
  async function flush() {
    const batch = queue; queue = []; timer = null;
    const uniq = [...new Map(batch.map((x) => [JSON.stringify(x.q), x.q])).entries()];
    try {
      const { r } = await call('teachingRead', { q: uniq.map((x) => x[1]) });
      const by = new Map(uniq.map((x, i) => [x[0], r[i]]));
      batch.forEach((x) => x.resolve(by.get(JSON.stringify(x.q)) || []));
    } catch (err) { batch.forEach((x) => x.reject(err)); }
  }
  function ask(q) {
    const k = JSON.stringify(q), hit = ahead.get(k);
    ahead.delete(k);
    if (hit && Date.now() - hit.at < AHEAD_MS) return hit.p;
    return push(q);
  }
  /** Hỏi danh sách tuần → gần như chắc chắn hỏi tiếp lịch tuần này: lấy luôn trong cùng lượt gọi. */
  function lookAhead() {
    const wk = TS.todayWeekKey();
    [{ k: 'lich', g: wk }, { k: 'tkb', g: wk }, { k: 'gio', g: '-' }].forEach((q) => {
      const k = JSON.stringify(q), p = push(q);
      ahead.set(k, { at: Date.now(), p });
      p.catch(() => ahead.delete(k)); // lỗi: câu hỏi thật sẽ hỏi lại
    });
  }

  // ── Ghi ──
  const strip = (data) => {
    const out = Object.assign({}, data);
    delete out.updatedAt; delete out.createdAt; delete out.id; // máy chủ tự đóng dấu giờ
    return out;
  };
  async function send(items, extra) {
    if (preview && !extra) throw Object.assign(new Error('Đang xem thử lịch trên Google Sheet nên chưa lưu được. Bỏ "?lich=sheet" ở địa chỉ để sửa lịch.'), { code: 'failed-precondition' });
    let written = 0;
    for (let i = 0; i < items.length; i += WRITE_CHUNK) {
      const part = items.slice(i, i + WRITE_CHUNK);
      try {
        written += (await call('teachingWrite', Object.assign({ w: part }, extra))).written;
      } finally { // kể cả khi lỗi (có thể đã ghi xong mà mất phản hồi): bỏ bản đệm để lần sau đọc lại
        ahead.clear();
        const C = global.EduScheduleReadCache;
        if (C && C.wrote) part.forEach((w) => C.wrote(Object.keys(KINDS).find((c) => KINDS[c] === w.k) + '/' + w.id));
      }
    }
    return written;
  }

  /** Cùng cách gọi với EduBaseRepository, chỉ gồm những gì các trang lịch dùng. */
  class SheetRepository {
    constructor(collectionName) { this.collectionName = collectionName; this.kind = KINDS[collectionName]; this.byWeek = this.kind === 'lich' || this.kind === 'tkb'; }
    async list(options) {
      const o = options || {}, where = o.where || [];
      const get = (f) => { const w = where.find((x) => x[0] === f); return w && [].concat(w[2]); };
      const weeks = get('weekKey'), teachers = get('teacherCode');
      if (where.length > 1 || (where.length && !weeks && !teachers) || (this.byWeek && !where.length)) {
        throw new Error('[Lịch trên Sheet] Chưa hỗ trợ truy vấn này: ' + JSON.stringify(where));
      }
      const qs = weeks ? weeks.map((g) => ({ k: this.kind, g })) : teachers ? teachers.map((t) => ({ k: this.kind, t })) : [{ k: this.kind, g: '-' }];
      if (this.kind === 'tuan') lookAhead();
      const rows = [].concat(...await Promise.all(qs.map(ask)));
      const by = o.orderBy;
      return by ? rows.sort((a, b) => (String(a[by] || '') < String(b[by] || '') ? -1 : 1)) : rows;
    }
    async listAll() { return (await this.list()).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); }
    listByWeek(weekKey) { return this.list({ where: [['weekKey', '==', TS.rightYearKey(weekKey)]] }); }
    listByTeacher(teacherCode) { return this.list({ where: [['teacherCode', '==', teacherCode]], orderBy: 'weekKey' }); }
    /** Luôn hỏi máy chủ (không dùng bản đoán trước): nơi gọi dùng để biết máy khác vừa sửa chưa. */
    async getById(id) {
      const rows = await push({ k: this.kind, g: this.byWeek ? String(id).split('__')[1] || '-' : '-' });
      return rows.find((d) => d.id === id) || null;
    }
    commitItems(items) { return send(items.map((w) => ({ k: this.kind, id: w.id, data: strip(w.data), merge: !!w.merge }))); }
    async createWithId(id, data) { await this.commitItems([{ id, data }]); return id; }
    async upsert(id, data) { await this.commitItems([{ id, data, merge: true }]); }
    async update(id, data) { await this.commitItems([{ id, data, merge: true }]); }
    invalidate() { /* bản đệm máy: EduScheduleReadCache.wrote() trong send() */ }
    col() { throw new Error('[Lịch trên Sheet] Không có collection Firestore; dùng EduBaseRepository.commitBatch().'); }
  }

  // ── Chép từ Firestore sang Sheet (Admin, nút trong menu Nhập lịch) ──
  const original = {};
  REPOS.forEach((k) => { original[k] = R[k]; });
  const sheetRepos = {};
  Object.keys(KINDS).forEach((c, i) => { sheetRepos[REPOS[i]] = new SheetRepository(c); });

  const stable = (v) => (Array.isArray(v) ? '[' + v.map(stable).join() + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join() + '}' : JSON.stringify(v === undefined ? null : v));
  const FIELDS = ['teacherCode', 'teacherName', 'weekKey', 'weekLabel', 'days', 'label', 'byDay', 'morning', 'afternoon'];
  const body = (d) => { const out = {}; FIELDS.forEach((f) => { if (d[f] !== undefined) out[f] = d[f]; }); return out; };
  const stamp = (d) => (d && d.updatedAt && typeof d.updatedAt.seconds === 'number' ? d.updatedAt.seconds * 1e3 + Math.floor((d.updatedAt.nanoseconds || 0) / 1e6) : 0);

  /**
   * Đọc đủ 4 collection ở Firestore (mỗi bản ghi 1 lượt), gửi sang Sheet, đọc lại từ Sheet và so từng bản ghi.
   * Không sửa, không xoá gì ở Firestore. Chạy lại được: chỉ chép bản mới hơn.
   * @returns {{ total, written, same, newer, diff: string[] }} newer: Sheet đã được sửa sau; diff: chưa khớp.
   */
  async function copyFromFirestore(onProgress) {
    const say = onProgress || (() => {});
    say('Đang đọc lịch từ Firebase…');
    const docs = [];
    for (const k of REPOS) {
      const rows = k === 'teachingWeek' ? await original[k].listAll() : await original[k].list();
      const kind = sheetRepos[k].kind;
      rows.forEach((d) => {
        const id = kind === 'lich' || kind === 'tkb' ? TS.scheduleDocId(d.teacherCode, d.weekKey) : d.id;
        docs.push({ k: kind, id, data: body(d), at: stamp(d) });
      });
    }
    // Bản ghi hỏng từ xưa (thiếu mã NV / tuần / days) không trang nào dùng được → báo ra, không làm dừng cả lượt chép
    const ok = (d) => (d.k === 'tuan' ? !!d.data.label : d.k === 'gio' ? !!d.id : !!(d.data.teacherCode && d.data.weekKey && d.data.days)) && !/[\s/]/.test(d.id);
    const good = docs.filter(ok), diff = docs.filter((d) => !ok(d)).map((d) => d.k + '/' + d.id);
    let written = 0;
    for (let i = 0; i < good.length; i += WRITE_CHUNK) {
      say(`Đang chép ${Math.min(i + WRITE_CHUNK, good.length)}/${good.length}…`);
      written += await send(good.slice(i, i + WRITE_CHUNK), { copy: true });
    }
    say('Đang đối chiếu…');
    const groups = [...new Map(good.map((d) => { const q = { k: d.k, g: d.data.weekKey && d.k !== 'gio' && d.k !== 'tuan' ? d.data.weekKey : '-' }; return [JSON.stringify(q), q]; })).values()];
    const onSheet = new Map();
    (await Promise.all(groups.map(push))).forEach((rows, i) => rows.forEach((d) => onSheet.set(groups[i].k + '/' + d.id, d)));
    let same = 0, newer = 0;
    good.forEach((d) => {
      const s = onSheet.get(d.k + '/' + d.id);
      if (s && stable(body(s)) === stable(d.data)) same++;
      else if (s && stamp(s) > d.at) newer++;
      else diff.push(d.k + '/' + d.id);
    });
    return { total: docs.length, written, same, newer, diff };
  }

  if (enabled()) {
    Object.assign(R, sheetRepos);
    if (preview && global.EduScheduleReadCache && global.EduScheduleReadCache.setSource) global.EduScheduleReadCache.setSource('sheet-thu');
  }
  global.EduTeachingStore = { enabled, preview, copyFromFirestore, SheetRepository };
})(window);
