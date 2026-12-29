// ====== KHO LỊCH GIẢNG DẠY (teaching-schedule.html, diem-danh.html) ======
// Router: teachingRead, teachingWrite. Web dùng kho này khi js/backend-config.js → teachingStore = 'sheet';
// lớp gọi: js/repositories/teaching-sheet-store.js. 0 lượt Firestore (ngoài xác thực đã nhớ 1 giờ).
//
// Tab LichGiangDay, mỗi bản ghi 1 dòng. Khoa = "<loại>/<id>", loại và id giống collection Firestore cũ:
//   tuan = teaching_weeks/<thứ Hai>            lich = teaching_schedule/<mã NV>__<thứ Hai>
//   tkb  = teaching_timetable/<mã NV>__<thứ Hai>   gio = teaching_timetable_periods/<mã NV>
// Đọc theo NHÓM (1 loại × 1 tuần; tuan, gio: 1 nhóm '-'), giữ trong CacheService. Mỗi nhóm có mã phiên bản: ghi xong đổi
// mã, nên lượt đọc đang dở không thể lưu bản cũ đè lên. Quyền giống firestore.rules của teaching_*.

const SHEET_TEACHING = 'LichGiangDay';
const TEACHING_HEADERS = ['Khoa', 'Nhom', 'MaNV', 'HoTen', 'Tuan', 'CapNhat', 'NguoiSua', 'DuLieu'];
const TEACHING_KINDS = ['tuan', 'lich', 'tkb', 'gio'];
const TEACHING_FIELDS = ['teacherCode', 'teacherName', 'weekKey', 'weekLabel', 'days', 'label', 'byDay', 'morning', 'afternoon'];
const TEACHING_CACHE_SEC = 6 * 60 * 60;
const TEACHING_CHUNK = 30000;        // ký tự/khoá đệm (trần 100 KB, chữ có dấu 2–3 byte)
const TEACHING_MAX_CELL = 45000;     // 1 ô Sheet tối đa 50.000 ký tự
const TEACHING_MAX_WRITES = 200;
const TEACHING_MAX_QUERIES = 200;
const TEACHING_COPY_BY = 'chep';     // NguoiSua của dòng chép từ Firestore, chưa ai sửa trên Sheet

/** Tab + chỉ mục (Khoa, Nhom, MaNV), mở 1 lần mỗi lượt chạy và chỉ khi bản đệm thiếu. */
function teachingBook_() {
  let sheet = null, index = null;
  return {
    sheet: function () { return sheet || (sheet = ensureTab_(SPREADSHEET_ID_DATA, SHEET_TEACHING, TEACHING_HEADERS)); },
    index: function () {
      if (index) return index;
      const last = this.sheet().getLastRow();
      index = last < 2 ? [] : this.sheet().getRange(2, 1, last - 1, 3).getDisplayValues();
      return index;
    },
    /** Các dòng (số dòng thật) → Map(số dòng → ô). Dòng gần nhau đọc chung 1 lượt. */
    lines: function (rows) {
      const out = new Map(), sorted = rows.slice().sort(function (a, b) { return a - b; });
      for (let i = 0; i < sorted.length;) {
        let j = i;
        while (j + 1 < sorted.length && sorted[j + 1] - sorted[j] <= 20) j++;
        const from = sorted[i], vals = this.sheet().getRange(from, 1, sorted[j] - from + 1, TEACHING_HEADERS.length).getValues();
        for (; i <= j; i++) out.set(sorted[i], vals[sorted[i] - from]);
      }
      return out;
    },
  };
}

function teachingDoc_(line) {
  const key = String(line[0]);
  const doc = JSON.parse(line[7] || '{}');
  doc.id = key.slice(key.indexOf('/') + 1);
  const ms = line[5] ? new Date(line[5]).getTime() : 0;
  if (ms) doc.updatedAt = { seconds: Math.floor(ms / 1000), nanoseconds: (ms % 1000) * 1e6 }; // dạng Timestamp như Firestore
  return doc;
}

function teachingRows_(book, match) {
  const rows = [];
  book.index().forEach(function (r, i) { if (match(r)) rows.push(i + 2); });
  const lines = book.lines(rows);
  return rows.map(function (n) { return teachingDoc_(lines.get(n)); });
}

function teachingVersion_(cache, group) {
  let v = cache.get('lv:' + group);
  if (!v) { v = Utilities.getUuid().slice(0, 8); cache.put('lv:' + group, v, TEACHING_CACHE_SEC); }
  return v;
}

/** Mọi bản ghi của nhóm "<loại>|<tuần hoặc ->". */
function teachingGroup_(book, kind, group) {
  const cache = CacheService.getScriptCache();
  const name = kind + '|' + group;
  const key = 'lg:' + name + ':' + teachingVersion_(cache, name) + ':'; // lấy mã TRƯỚC khi đọc Sheet
  const n = Number(cache.get(key + 'n')) || 0;
  if (n) {
    const keys = [];
    for (let i = 0; i < n; i++) keys.push(key + i);
    const got = cache.getAll(keys);
    if (keys.every(function (k) { return got[k]; })) return JSON.parse(keys.map(function (k) { return got[k]; }).join(''));
  }
  const docs = teachingRows_(book, function (r) { return r[1] === group && r[0].indexOf(kind + '/') === 0; });
  const text = JSON.stringify(docs), parts = {};
  let c = 0;
  for (let i = 0; i < text.length; i += TEACHING_CHUNK) parts[key + c++] = text.slice(i, i + TEACHING_CHUNK);
  try { cache.putAll(parts, TEACHING_CACHE_SEC); cache.put(key + 'n', String(c), TEACHING_CACHE_SEC); } catch (e) { /* không lưu được đệm: vẫn trả dữ liệu */ }
  return docs;
}

/** p.q = [{ k: loại, g: nhóm } | { k: loại, t: mã NV }] → { r: [[bản ghi]…] } cùng thứ tự. Cả đội xem được lịch cả đội. */
function teachingRead_(p) {
  const q = Array.isArray(p.q) ? p.q : [];
  if (!q.length || q.length > TEACHING_MAX_QUERIES) throw appError_('invalid-argument', 'Yêu cầu đọc lịch không hợp lệ.');
  const book = teachingBook_();
  return { r: q.map(function (x) {
    if (TEACHING_KINDS.indexOf(x && x.k) === -1) throw appError_('invalid-argument', 'Loại dữ liệu lịch không hợp lệ.');
    if (x.t) return teachingRows_(book, function (r) { return r[2] === String(x.t) && r[0].indexOf(x.k + '/') === 0; });
    return teachingGroup_(book, x.k, String(x.g || '-'));
  }) };
}

/** Gộp như Firestore set(..., { merge: true }): object gộp từng trường, mảng và giá trị thì thay. */
function teachingMerge_(a, b) {
  const plain = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };
  if (!plain(a) || !plain(b)) return b;
  const out = Object.assign({}, a);
  Object.keys(b).forEach(function (k) { out[k] = teachingMerge_(a[k], b[k]); });
  return out;
}

/** Kiểm 1 lệnh ghi + quyền → { key, group, kind, code, data, merge, at }. */
function teachingClean_(w, who) {
  const kind = String((w && w.k) || ''), id = String((w && w.id) || ''), src = (w && w.data) || {};
  const bad = function (m) { throw appError_('invalid-argument', m || 'Dữ liệu lịch không hợp lệ.'); };
  if (TEACHING_KINDS.indexOf(kind) === -1 || !/^[^\/\s]{1,120}$/.test(id) || typeof src !== 'object') bad();
  const data = {};
  TEACHING_FIELDS.forEach(function (f) { if (src[f] !== undefined) data[f] = src[f]; });
  let code = '', group = '-';
  if (kind === 'tuan') {
    if (typeof data.label !== 'string' || data.label.length > 80) bad('Tên tuần không hợp lệ.');
  } else if (kind === 'gio') {
    code = id;
  } else {
    code = String(data.teacherCode || ''); group = String(data.weekKey || '');
    if (!code || !group || id !== code + '__' + group) bad();
    if (!data.days || typeof data.days !== 'object') bad();
  }
  if (who.role !== 'admin') {
    const own = kind === 'tuan' ? /^\d{4}-\d{2}-\d{2}$/.test(id) : !!who.teacherCode && code === who.teacherCode;
    if (who.role !== 'teacher' || !own) throw appError_('permission-denied', 'Tài khoản chỉ sửa được lịch của chính mình.');
  }
  return { key: kind + '/' + id, group: group, kind: kind, code: code, data: data, merge: !!w.merge, at: Number(w.at) || 0 };
}

/**
 * p.w = [{ k, id, data, merge }] (≤ 200). Tất cả qua kiểm tra rồi mới ghi. Giáo viên tạo tuần đã có: bỏ qua, không sửa.
 * p.copy (Admin): chép từ Firestore, kèm at = lúc sửa bên đó. Chỉ thay dòng chưa ai sửa trên Sheet hoặc cũ hơn at
 * → bấm chép lại bao nhiêu lần cũng không đè mất lịch vừa sửa.
 */
function teachingWrite_(p, who) {
  const list = Array.isArray(p.w) ? p.w : [];
  const copy = !!p.copy;
  if (!list.length || list.length > TEACHING_MAX_WRITES) throw appError_('invalid-argument', 'Yêu cầu ghi lịch không hợp lệ.');
  if (copy && who.role !== 'admin') throw appError_('permission-denied', 'Chỉ Admin chép được lịch sang Sheet.');
  const items = list.map(function (w) { return teachingClean_(w, who); });
  const now = new Date();
  let written = 0;
  teachingBook_().sheet(); // tạo tab (có khoá riêng) TRƯỚC khi giữ khoá ghi
  withRareLock_(function () {
    const book = teachingBook_(), sheet = book.sheet(), rowOf = new Map();
    book.index().forEach(function (r, i) { rowOf.set(r[0], i + 2); });
    const need = [];
    items.forEach(function (w) { const n = rowOf.get(w.key); if (n && need.indexOf(n) === -1) need.push(n); });
    const lines = book.lines(need), cur = new Map(), fresh = [];
    items.forEach(function (w) { const n = rowOf.get(w.key); if (n && !cur.has(w.key)) cur.set(w.key, { row: n, line: lines.get(n) }); });
    const dirty = new Set(), groups = new Set();
    items.forEach(function (w) {
      const old = cur.get(w.key);
      if (old && w.kind === 'tuan' && who.role !== 'admin') return;
      const before = old ? String(old.line[7] || '{}') : '';
      const text = JSON.stringify(old && w.merge ? teachingMerge_(JSON.parse(before), w.data) : w.data);
      if (text.length > TEACHING_MAX_CELL) throw appError_('invalid-argument', 'Lịch của ' + (w.code || w.key) + ' quá dài để lưu.');
      if (copy && old) {
        const oldAt = old.line[5] ? new Date(old.line[5]).getTime() : 0;
        if (text === before || !(old.line[6] === TEACHING_COPY_BY || w.at > oldAt)) return;
      }
      const d = JSON.parse(text);
      const line = [asText_(w.key), asText_(w.group), asText_(w.code), asText_(d.teacherName || ''), asText_(d.weekLabel || d.label || ''),
        copy ? (w.at ? new Date(w.at) : '') : now, copy ? TEACHING_COPY_BY : asText_(who.uid), text];
      if (old) old.line = line;
      else { cur.set(w.key, { row: 0, line: line }); fresh.push(w.key); }
      dirty.add(w.key); groups.add(w.kind + '|' + w.group); written++;
    });
    dirty.forEach(function (k) { const c = cur.get(k); if (c.row) sheet.getRange(c.row, 1, 1, c.line.length).setValues([c.line]); });
    if (fresh.length) {
      const from = sheet.getLastRow() + 1, room = sheet.getMaxRows() - from + 1;
      if (room < fresh.length) sheet.insertRowsAfter(sheet.getMaxRows(), fresh.length - room);
      sheet.getRange(from, 1, fresh.length, TEACHING_HEADERS.length).setValues(fresh.map(function (k) { return cur.get(k).line; }));
    }
    SpreadsheetApp.flush(); // ghi xong hẳn rồi mới đổi mã phiên bản
    const cache = CacheService.getScriptCache();
    groups.forEach(function (g) { cache.put('lv:' + g, Utilities.getUuid().slice(0, 8), TEACHING_CACHE_SEC); });
  });
  return { written: written, skipped: items.length - written };
}
