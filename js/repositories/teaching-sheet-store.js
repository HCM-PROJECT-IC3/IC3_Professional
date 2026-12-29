/* ============================================================
   js/repositories/teaching-sheet-store.js
   Lịch giảng dạy lưu trên Google Sheet qua Apps Script (apps/src/53-teaching-store.gs) thay cho Firestore:
   tuần, Lịch tuần, TKB lớp, Giờ tiết. Hồ sơ giáo viên và khoảng cách xăng xe vẫn ở Firebase.

   Bật: js/backend-config.js → teachingStore: 'sheet'. Khi đó file này THAY 4 repository teaching* bằng bản Sheet cùng
   cách gọi, nên các trang không phải sửa. Đang 'firestore' thì không thay gì.
   Admin xem thử trước khi bật: teaching-schedule.html?lich=sheet (chỉ đọc, bản đệm riêng).

   Chi phí mỗi lần đọc: 0 lượt Firestore. Các câu hỏi cùng lúc gộp 1 lượt gọi; hỏi danh sách tuần thì lấy luôn lịch tuần
   này → mở trang = 1 lượt gọi. Bản đệm máy (schedule-read-cache.js) giữ như cũ.

   Bản dự phòng ở Firestore (EduBackend.teachingBackup, mặc định bật): lưu lên Sheet xong thì ghi thêm sang Firestore, 0 lượt đọc.
   Chưa ghi được thì nhớ lại (localStorage), lần mở trang hoặc lần lưu sau ghi bù bằng bản đang có trên Sheet.
   Apps Script lỗi: ĐỌC tạm từ Firestore, 2 phút sau hỏi lại Sheet. LƯU thì báo lỗi, không ghi riêng sang Firestore
   (2 nơi cùng nhận bản chính là lệch dữ liệu).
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
  const READ_TIMEOUT_MS = 25 * 1000;       // có bản dự phòng thì không bắt thầy cô chờ đủ 90 giây
  const DOWN_MS = 2 * 60 * 1000;
  const BACKUP_WAIT_MS = 3000;
  const PENDING_KEY = 'eduquiz_lich_cho_du_phong';

  let preview = false;
  try { preview = new URLSearchParams(global.location.search).get('lich') === 'sheet'; } catch (e) { /* chạy ngoài trình duyệt */ }
  const enabled = () => preview || !!(global.EduBackend && global.EduBackend.teachingStore === 'sheet');
  const backup = () => !preview && !(global.EduBackend && global.EduBackend.teachingBackup === false);
  const call = (action, body, opts) => global.EduAppsScript.call(action, body, opts);

  // ── Đọc: gộp các câu hỏi trong cùng nhịp thành 1 lượt gọi ──
  let queue = [], timer = null;
  const ahead = new Map(); // câu hỏi đoán trước → { p, at }, dùng 1 lần
  /** mode 'sheet': chỉ nhận câu trả lời của Sheet (đối chiếu, ghi bù). 'moi': luôn hỏi Sheet trước, lỗi mới dùng bản dự phòng. */
  function push(q, mode) {
    return new Promise((resolve, reject) => {
      queue.push({ q, resolve, reject, mode });
      if (!timer) timer = setTimeout(flush, 5);
    });
  }
  function flush() {
    const all = queue; queue = []; timer = null;
    // Câu hỏi bắt buộc từ Sheet đi riêng: nó hỏng thì câu hỏi thường vẫn có bản dự phòng
    [all.filter((x) => x.mode !== 'sheet'), all.filter((x) => x.mode === 'sheet')].forEach((b) => { if (b.length) answer(b); });
  }
  async function answer(batch) {
    const uniq = [...new Map(batch.map((x) => [JSON.stringify(x.q), x.q])).entries()];
    const give = (r) => {
      const by = new Map(uniq.map((x, i) => [x[0], r[i]]));
      batch.forEach((x) => x.resolve(by.get(JSON.stringify(x.q)) || []));
    };
    const strict = !backup() || batch[0].mode === 'sheet';
    try {
      if (!strict && Date.now() < downUntil && !batch.some((x) => x.mode === 'moi')) return give(await fromFirestore(uniq));
      give((await call('teachingRead', { q: uniq.map((x) => x[1]) }, strict ? undefined : { timeoutMs: READ_TIMEOUT_MS })).r);
      downUntil = 0;
    } catch (err) {
      if (strict || !DOWN_CODES.includes(err.code)) return batch.forEach((x) => x.reject(err));
      try {
        const rows = await fromFirestore(uniq);
        downUntil = Date.now() + DOWN_MS;
        console.warn('[Lịch trên Sheet] Apps Script lỗi (' + err.code + '), đọc bản dự phòng ở Firestore.');
        if (global.dispatchEvent && global.CustomEvent) global.dispatchEvent(new global.CustomEvent('edu:lich-du-phong'));
        give(rows);
      } catch (e) { batch.forEach((x) => x.reject(err)); }
    }
  }
  // Lỗi của máy chủ hoặc đường truyền. Lỗi quyền, đăng nhập, dữ liệu sai thì báo thẳng.
  const DOWN_CODES = ['unavailable', 'deadline-exceeded', 'internal', 'not-found'];
  let downUntil = 0;
  /** Cùng câu hỏi, trả lời bằng bản dự phòng (repository Firestore gốc). */
  const fromFirestore = (uniq) => Promise.all(uniq.map(([, q]) => {
    const repo = original[REPOS[Object.values(KINDS).indexOf(q.k)]];
    if (q.t) return repo.list({ where: [['teacherCode', '==', q.t]] });
    return q.g !== '-' ? repo.listByWeek(q.g) : q.k === 'tuan' ? repo.listAll() : repo.list();
  }));
  function ask(q) {
    const k = JSON.stringify(q), hit = ahead.get(k);
    ahead.delete(k);
    if (hit && Date.now() - hit.at < AHEAD_MS) return hit.p;
    return push(q);
  }
  /** Tuần vắt năm (Thứ 2 từ 27 đến 31/12) có thể còn dòng lưu ở mã sai năm: hỏi cả hai trong cùng lượt gọi, rồi gộp như bản Firestore. */
  const bothKeys = (weekKey) => { const wk = TS.rightYearKey(weekKey); return [wk, TS.wrongYearKey(wk)].filter(Boolean); };
  const fold = (kind, rows) => (kind === 'tuan' ? TS.foldWrongYearWeeks(rows) : kind === 'gio' ? rows : TS.foldWrongYearRows(rows));
  /** Hỏi danh sách tuần → gần như chắc chắn hỏi tiếp lịch tuần này: lấy luôn trong cùng lượt gọi. */
  function lookAhead() {
    const wks = bothKeys(TS.todayWeekKey());
    [...wks.map((g) => ({ k: 'lich', g })), ...wks.map((g) => ({ k: 'tkb', g })), { k: 'gio', g: '-' }].forEach((q) => {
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

  // ── Bản dự phòng ở Firestore ──
  const SERVER = () => global.EduModels.SERVER_TIME;
  const keyOf = (w) => w.repo.kind + '/' + w.id;
  function pending(change) {
    let ids = [];
    try {
      ids = JSON.parse(global.localStorage.getItem(PENDING_KEY) || '[]');
      if (change) { ids = [...new Set(change(ids))].slice(-300); global.localStorage.setItem(PENDING_KEY, JSON.stringify(ids)); }
    } catch (e) { /* máy chặn lưu: chỉ mất phần ghi bù */ }
    return ids;
  }
  /** Tuần: giáo viên chỉ được TẠO; tuần đã có thì Firestore từ chối, coi như xong. */
  const saveWeek = (w) => original.teachingWeek.createWithId(w.id, w.data).catch((e) => { if (e.code !== 'permission-denied') throw e; });
  /** items: [{ repo (gốc), id, data, merge }] như lúc còn ghi thẳng Firestore. */
  async function toFirestore(items) {
    const weeks = items.filter((w) => w.repo === original.teachingWeek), rest = items.filter((w) => w.repo !== original.teachingWeek);
    for (const w of weeks) await saveWeek(w);
    if (rest.length === 1 && rest[0].merge) await rest[0].repo.upsert(rest[0].id, rest[0].data);
    else if (rest.length) await global.EduBaseRepository.commitBatch(rest);
  }
  /** Chờ tối đa BACKUP_WAIT_MS để không giữ nút Lưu; quá thì vẫn chạy nốt ở nền. */
  function keepBackup(items) {
    const keys = items.map(keyOf);
    const run = toFirestore(items.map((w) => Object.assign({}, w, { repo: original[REPOS[Object.values(KINDS).indexOf(w.repo.kind)]] })))
      .then(() => pending((ids) => ids.filter((k) => !keys.includes(k))), (e) => console.warn('[Lịch trên Sheet] Chưa ghi được bản dự phòng, sẽ ghi bù:', e && e.message));
    return Promise.race([run, new Promise((r) => setTimeout(r, BACKUP_WAIT_MS))]);
  }
  /** Ghi bù: lấy bản đang có trên Sheet, chép nguyên sang Firestore. */
  let catching = false;
  async function catchUp() {
    const keys = pending();
    if (catching || !backup() || !keys.length) return;
    catching = true;
    try {
      const items = [];
      for (const k of keys) {
        const kind = k.split('/')[0], id = k.slice(kind.length + 1), repo = original[REPOS[Object.values(KINDS).indexOf(kind)]];
        const d = (await push({ k: kind, g: /^(lich|tkb)$/.test(kind) ? id.split('__')[1] : '-' }, 'sheet')).find((x) => x.id === id);
        if (d) items.push({ repo, id, data: Object.assign(body(d), kind === 'tuan' ? { createdAt: SERVER() } : { updatedAt: SERVER() }) });
      }
      await toFirestore(items);
      pending((ids) => ids.filter((k) => !keys.includes(k)));
    } catch (e) { console.warn('[Lịch trên Sheet] Chưa ghi bù được bản dự phòng:', e && e.message); } finally { catching = false; }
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
      const qs = weeks ? [...new Set([].concat(...weeks.map(bothKeys)))].map((g) => ({ k: this.kind, g })) : teachers ? teachers.map((t) => ({ k: this.kind, t })) : [{ k: this.kind, g: '-' }];
      if (this.kind === 'tuan') { lookAhead(); setTimeout(catchUp, 3000); }
      const rows = fold(this.kind, [].concat(...await Promise.all(qs.map(ask))));
      const by = o.orderBy;
      return by ? rows.sort((a, b) => (String(a[by] || '') < String(b[by] || '') ? -1 : 1)) : rows;
    }
    async listAll() { return (await this.list()).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); }
    listByWeek(weekKey) { return this.list({ where: [['weekKey', '==', weekKey]] }); }
    listByTeacher(teacherCode) { return this.list({ where: [['teacherCode', '==', teacherCode]], orderBy: 'weekKey' }); }
    /** Luôn hỏi máy chủ (không dùng bản đoán trước): nơi gọi dùng để biết máy khác vừa sửa chưa. */
    async getById(id) {
      const [code, week] = String(id).split('__');
      const groups = this.byWeek ? bothKeys(week || '-') : ['-'];
      const rows = fold(this.kind, [].concat(...await Promise.all(groups.map((g) => push({ k: this.kind, g }, 'moi')))));
      const want = this.byWeek ? TS.scheduleDocId(code, groups[0]) : this.kind === 'tuan' ? TS.rightYearKey(id) : id;
      return rows.find((d) => d.id === want) || null;
    }
    async commitItems(items) {
      const own = items.map((w) => Object.assign({}, w, { repo: this })), keys = own.map(keyOf);
      const go = () => send(items.map((w) => ({ k: this.kind, id: w.id, data: strip(w.data), merge: !!w.merge })));
      if (!backup()) return go();
      const before = pending();
      pending((ids) => ids.concat(keys)); // nhớ TRƯỚC khi ghi: đóng trang hay mất phản hồi giữa chừng vẫn ghi bù được
      let n;
      try { n = await go(); } catch (e) {
        if (!DOWN_CODES.includes(e.code)) pending((ids) => ids.filter((k) => before.includes(k) || !keys.includes(k))); // bị từ chối: Sheet không đổi
        throw e;
      }
      if (before.some((k) => keys.includes(k))) await Promise.race([catchUp(), new Promise((r) => setTimeout(r, BACKUP_WAIT_MS))]); // còn nợ bản trước: chép nguyên bản
      else await keepBackup(own);
      return n;
    }
    async createWithId(id, data) { await this.commitItems([{ id, data }]); return id; }
    async upsert(id, data) {
      const [code, week] = String(id).split('__');
      if (this.byWeek && bothKeys(week).length > 1) { // chép phần còn ở mã sai năm sang mã đúng, không để bản mới che mất
        const wk = TS.rightYearKey(week);
        data = global.EduTeachingWeekDocRepository.carryOver(await this.getById(id), data, wk);
        id = TS.scheduleDocId(code, wk);
      }
      await this.commitItems([{ id, data, merge: true }]);
    }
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
    (await Promise.all(groups.map((q) => push(q, 'sheet')))).forEach((rows, i) => rows.forEach((d) => onSheet.set(groups[i].k + '/' + d.id, d)));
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
