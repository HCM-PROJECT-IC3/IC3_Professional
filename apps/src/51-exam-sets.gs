// ====== ĐỀ CỦA GIÁO VIÊN: RIÊNG / CHUNG CỦA TRƯỜNG (Soạn đề — ic3-dashboard.html) ======
// Router: examSets, examSetGet, examSetSave, examSetRemove (admin + giáo viên đã duyệt).
// Trước đây đề chỉ nằm trong localStorage của 1 máy: sang máy khác mất đề, không chia được cho giáo viên cùng trường.
// Nay lưu 1 dòng / đề ở tab DeGiaoVien (file SPREADSHEET_ID_DATA) — 0 lượt Firestore (ngoài xác thực đã nhớ 1 giờ):
//   • "rieng": chỉ người soạn thấy (dùng lại ở mọi máy).
//   • "truong": giáo viên được gán CÙNG trường thấy và lấy về; trường khác không nhận được tên lẫn nội dung đề.
// Danh sách chỉ trả thông tin ngắn (không kèm nội dung đề); nội dung lấy từng đề qua examSetGet.

const SHEET_EXAM_SETS = 'DeGiaoVien';
const EXAM_SET_HEADERS = ['Id', 'PhamVi', 'SchoolId', 'Truong', 'TieuDe', 'SoCau', 'Loai', 'Link', 'NguoiTao', 'TenNguoiTao', 'CapNhat'];
const EXAM_SET_CACHE_KEY = 'examsets1';
const EXAM_SET_CACHE_SEC = 30 * 60; // ghi là xoá bản đệm
const EXAM_SET_MAX_LINK = 45000;    // 1 ô Sheet tối đa 50.000 ký tự
const EXAM_SET_MAX_PER_USER = 300;
const EXAM_SET_SCOPES = ['rieng', 'truong'];

function examSetTab_() {
  return ensureTab_(SPREADSHEET_ID_DATA, SHEET_EXAM_SETS, EXAM_SET_HEADERS);
}

/** Mọi đề (không kèm nội dung) qua bản đệm: [{ row, id, scope, schoolId, school, title, count, type, by, byName, at }]. Chưa lọc phạm vi. */
function examSetsAll_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(EXAM_SET_CACHE_KEY);
  if (hit) return JSON.parse(hit);
  const sheet = examSetTab_();
  const last = sheet.getLastRow();
  const rows = last < 2 ? [] : sheet.getRange(2, 1, last - 1, 7).getDisplayValues();
  const meta = last < 2 ? [] : sheet.getRange(2, 9, last - 1, 3).getDisplayValues();
  const all = [];
  rows.forEach(function (r, i) {
    if (!r[0]) return;
    all.push({ row: i + 2, id: r[0], scope: r[1], schoolId: r[2], school: r[3], title: r[4], count: Number(r[5]) || 0, type: r[6],
      by: meta[i][0], byName: meta[i][1], at: meta[i][2] });
  });
  const text = JSON.stringify(all);
  if (text.length < 90000) cache.put(EXAM_SET_CACHE_KEY, text, EXAM_SET_CACHE_SEC);
  return all;
}

/** Người gọi được xem đề này? Người soạn: luôn được; đề "truong": cùng trường (Admin: mọi trường). */
function examSetVisible_(s, who, scope) {
  if (s.by === who.uid) return true;
  return s.scope === 'truong' && (!scope || scope.has(s.schoolId));
}

function examSetPublic_(s, who) {
  return { id: s.id, scope: s.scope, school: s.school, title: s.title, count: s.count, type: s.type, byName: s.byName, at: s.at, own: s.by === who.uid };
}

/** → { mine: [đề của tôi], school: [đề chung của trường do người khác soạn], schools: [trường được gán] } */
function examSets_(p, who) {
  const scope = whoSchoolIdSet_(who);
  const list = examSetsAll_().filter(function (s) { return examSetVisible_(s, who, scope); });
  return {
    mine: list.filter(function (s) { return s.by === who.uid; }).map(function (s) { return examSetPublic_(s, who); }),
    school: list.filter(function (s) { return s.by !== who.uid; }).map(function (s) { return examSetPublic_(s, who); }),
    schools: who.schools || [],
  };
}

/** Nội dung 1 đề (link ?de=) trong phạm vi người gọi. p: { id } */
function examSetGet_(p, who, again) {
  const id = String(p.id || '');
  const s = examSetsAll_().filter(function (x) { return x.id === id; })[0];
  if (!s || !examSetVisible_(s, who, whoSchoolIdSet_(who))) throw appError_('not-found', 'Không tìm thấy đề (đề đã bị gỡ hoặc không thuộc trường của bạn).');
  const sheet = examSetTab_();
  const line = sheet.getRange(s.row, 1, 1, EXAM_SET_HEADERS.length).getDisplayValues()[0];
  if (line[0] !== id) { // dòng vừa xê dịch (có người gỡ đề) → bỏ bản đệm, đọc lại 1 lần
    CacheService.getScriptCache().remove(EXAM_SET_CACHE_KEY);
    if (again) throw appError_('unavailable', 'Danh sách đề vừa thay đổi — thử lại.');
    return examSetGet_(p, who, true);
  }
  return Object.assign(examSetPublic_(s, who), { link: line[7] });
}

function cleanExamSet_(p, who) {
  const scope = String(p.scope || '');
  const link = String(p.link || '');
  const title = String(p.title || '').trim().slice(0, 160);
  const school = String(p.school || '').trim().slice(0, 160);
  if (EXAM_SET_SCOPES.indexOf(scope) === -1) throw appError_('invalid-argument', 'Phạm vi đề không hợp lệ.');
  if (!title) throw appError_('invalid-argument', 'Đề chưa có tên.');
  if (!/^(index|arena)\.html\?de=[A-Za-z0-9_~.-]+$/.test(link)) throw appError_('invalid-argument', 'Nội dung đề không hợp lệ.');
  if (link.length > EXAM_SET_MAX_LINK) throw appError_('invalid-argument', 'Đề quá lớn để lưu lên tài khoản (thường do ảnh tải lên) — dùng link ảnh https:// rồi lưu lại.');
  if (scope === 'truong') {
    if (!school || !schoolIdOf_(school)) throw appError_('invalid-argument', 'Chọn trường để chia sẻ đề.');
    if (!inWhoScope_(who, school)) throw appError_('permission-denied', 'Tài khoản chưa được gán trường "' + school + '" — nhờ Admin gán trước.');
  }
  return {
    scope: scope, school: scope === 'truong' ? school : '', title: title, link: link,
    count: Math.max(0, Math.min(500, Number(p.count) || 0)), type: String(p.type || '').slice(0, 20),
    byName: String(p.byName || '').trim().slice(0, 80),
  };
}

/** Lưu/cập nhật 1 đề. p: { id?, scope, school, title, count, type, link, byName } → { id, mine, school } */
function examSetSave_(p, who) {
  const d = cleanExamSet_(p, who);
  const sheet = examSetTab_();
  let id = String(p.id || '');
  withRareLock_(function () {
    CacheService.getScriptCache().remove(EXAM_SET_CACHE_KEY);
    const all = examSetsAll_();
    const old = id ? all.filter(function (s) { return s.id === id; })[0] : null;
    if (old && old.by !== who.uid && who.schools) throw appError_('permission-denied', 'Chỉ người soạn đề mới sửa được.');
    if (!old) {
      if (all.filter(function (s) { return s.by === who.uid; }).length >= EXAM_SET_MAX_PER_USER) {
        throw appError_('resource-exhausted', 'Tài khoản đã có ' + EXAM_SET_MAX_PER_USER + ' đề — gỡ bớt đề cũ trước.');
      }
      id = 'de_' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    }
    const line = [asText_(id), d.scope, asText_(schoolIdOf_(d.school)), asText_(d.school), asText_(d.title), d.count, asText_(d.type),
      d.link, old ? old.by : who.uid, asText_(old ? old.byName : d.byName), new Date()];
    if (old) sheet.getRange(old.row, 1, 1, line.length).setValues([line]);
    else sheet.appendRow(line);
    CacheService.getScriptCache().remove(EXAM_SET_CACHE_KEY);
  });
  auditServer_('create_exam', who, { examSet: id, scope: d.scope });
  return Object.assign({ id: id }, examSets_(p, who));
}

/** Gỡ đề: người soạn hoặc Admin. p: { id } */
function examSetRemove_(p, who) {
  const id = String(p.id || '');
  const sheet = examSetTab_();
  withRareLock_(function () {
    CacheService.getScriptCache().remove(EXAM_SET_CACHE_KEY);
    const old = examSetsAll_().filter(function (s) { return s.id === id; })[0];
    if (!old) return;
    if (who.schools && old.by !== who.uid) throw appError_('permission-denied', 'Chỉ người soạn đề hoặc Admin mới gỡ được.');
    sheet.deleteRow(old.row);
    CacheService.getScriptCache().remove(EXAM_SET_CACHE_KEY);
  });
  auditServer_('create_exam', who, { examSet: id, removed: true });
  return examSets_(p, who);
}
