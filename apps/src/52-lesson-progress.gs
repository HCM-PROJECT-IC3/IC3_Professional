// ====== TIẾN ĐỘ BÀI DẠY CỦA LỚP (trang chủ học sinh: bài vừa học · hôm nay · chuẩn bị) ======
// Router: lessonProgress (công khai, cần mã trường). Ghi: classSheetWrite_ (48-class-sheet.gs) gọi saveLessonProgress_
// ngay sau khi ghi điểm danh. Lúc đó sổ lớp đã mở sẵn, tên bài đã đọc sẵn → giáo viên không làm thêm việc gì,
// không thêm lượt gọi nào từ trang Điểm danh.
// Lớp thầy cô điểm danh thẳng trên Google Sheet (không qua web) thì chưa có dòng nào ở đây: lessonBook_ đọc thẳng sổ của
// đúng lớp đó (dòng TIẾT, NGÀY, BÀI DẠY), giữ bản đệm 3 giờ.
// Chỉ lưu tên bài + số tiết + ngày dạy của từng lớp. Không lưu tên học sinh, giáo viên hay mã file.
// Tab TienDoLop (file SPREADSHEET_ID_DATA): mỗi lớp 1 dòng.

const SHEET_LESSON_PROGRESS = 'TienDoLop';
const LESSON_PROGRESS_HEADERS = ['SchoolId', 'Lop', 'Tiet', 'Ngay', 'Bai', 'CapNhat'];
const LESSON_PROGRESS_CACHE_SEC = 6 * 60 * 60; // ghi điểm danh là xoá bản đệm của trường đó
const LESSON_BOOK_CACHE_SEC = 3 * 60 * 60;
const LESSON_PROGRESS_STALE_DAYS = 6; // quá 1 tuần học không có dòng mới → xem thẳng sổ lớp
const LESSON_PROGRESS_OLD_DAYS = 120; // dòng cũ hơn (năm học trước) thì cho phép tiết nhỏ hơn ghi đè

/** "Lớp 4/2" = "4A2" = "4.2" → "4.2" (giống EduSoLop.classKey ở web). */
function lessonClassKey_(s) {
  const t = String(s == null ? '' : s).replace(/^\s*lớp\s*/i, '').replace(/\s+/g, '').toUpperCase();
  const m = /^(\d{1,2})[^\d]{0,3}?(\d{1,2})$/.exec(t);
  return m ? Number(m[1]) + '.' + Number(m[2]) : t.slice(0, 20);
}

/**
 * Bảng hiển thị của tab lớp + các cột vừa điểm danh → { n, b: [vừa học, buổi này, buổi tới, buổi sau nữa] }.
 * Bài dạy 2 tiết mà mới xong tiết đầu: b có thêm ô thứ 5 = tên bài đó (buổi sau học tiếp, chưa sang bài mới).
 * Các tiết liền nhau cùng tên bài tính là một. tiet/bai: ô nhãn TIẾT, BÀI DẠY (classSheetFind_).
 */
function lessonWindow_(disp, tiet, bai, cols) {
  const idx = cols.map(function (x) { return Number(x.col); });
  const first = Math.min.apply(null, idx), last = Math.max.apply(null, idx);
  const text = function (c) { return String((disp[bai.r] || [])[c] || '').replace(/\s+/g, ' ').trim().slice(0, 120); };
  const nay = [];
  for (let c = first; c <= last; c++) { const t = text(c); if (t && nay.indexOf(t) === -1) nay.push(t); }
  let vua = '';
  for (let c = first - 1; c > tiet.c && !vua; c--) { const t = text(c); if (t && nay.indexOf(t) === -1) vua = t; }
  const toi = [];
  for (let c = last + 1; c < disp[bai.r].length && toi.length < 2; c++) {
    const t = text(c);
    if (t && nay.indexOf(t) === -1 && toi.indexOf(t) === -1) toi.push(t);
  }
  const n = Number(cols.reduce(function (a, x) { return Number(x.tiet) > a ? Number(x.tiet) : a; }, 0)) || 0;
  const b = [vua, nay.join(' + ').slice(0, 200), toi[0] || '', toi[1] || ''];
  const ke = text(last + 1);
  if (ke && nay.indexOf(ke) !== -1) b.push(ke);
  return { n: n, b: b };
}

/** Tên lớp ghi trong tab ("LỚP:" | "LỚP"), không có thì tên tab. */
function lessonClassName_(disp, sh) {
  const at = classSheetFind_(disp, 'LỚP:') || classSheetFind_(disp, 'LỚP');
  return (at && String(disp[at.r][at.c + 1] || '').trim()) || sh.getName();
}

/** Lưu tiến độ. Lỗi ở đây không được làm hỏng việc điểm danh (điểm danh đã ghi xong) → chỉ ghi log. */
function saveLessonProgress_(sheetId, rec) {
  try {
    const book = classBooksAll_().filter(function (b) { return b.id === String(sheetId); })[0];
    const key = lessonClassKey_(rec.lop);
    if (!book || !book.schoolId || !key || !rec.n) return;
    const sheet = ensureTab_(SPREADSHEET_ID_DATA, SHEET_LESSON_PROGRESS, LESSON_PROGRESS_HEADERS);
    withRareLock_(function () {
      const last = sheet.getLastRow();
      const rows = last < 2 ? [] : sheet.getRange(2, 1, last - 1, 5).getDisplayValues();
      let at = -1;
      rows.forEach(function (r, i) { if (r[0] === book.schoolId && r[1] === key) at = i; });
      if (at >= 0) {
        // Sửa lại điểm danh của buổi cũ thì không kéo tiến độ lùi về buổi đó
        const age = (new Date(rec.ngay) - new Date(rows[at][3])) / 864e5;
        if (Number(rows[at][2]) > rec.n && !(age > LESSON_PROGRESS_OLD_DAYS)) return;
      }
      const line = [asText_(book.schoolId), asText_(key), rec.n, asText_(rec.ngay), asText_(JSON.stringify(rec.b)), new Date()];
      if (at >= 0) sheet.getRange(at + 2, 1, 1, line.length).setValues([line]);
      else sheet.appendRow(line);
      CacheService.getScriptCache().remove('td:' + book.schoolId);
    });
  } catch (e) { console.warn('Không lưu được tiến độ bài dạy: ' + (e && e.message)); }
}

/** Sổ của 1 lớp (file điều phối đã thêm ở Điểm danh) → { n, d, b } của buổi gần nhất có ghi NGÀY tới hôm nay; không có → null. */
function lessonBook_(schoolId, key) {
  const cache = CacheService.getScriptCache(), ck = 'tdl:' + schoolId + ':' + key;
  const hit = cache.get(ck);
  if (hit) return JSON.parse(hit);
  let rec = null;
  try {
    classBooksAll_().some(function (b) {
      if (b.schoolId !== schoolId) return false;
      const tab = (b.tabs || []).filter(function (t) { return lessonClassKey_(t.name) === key; })[0];
      if (!tab) return false;
      const sh = openClassFile_(b.id).getSheets().filter(function (s) { return String(s.getSheetId()) === String(tab.gid); })[0];
      if (sh) rec = lessonLast_(sh.getRange(1, 1, Math.min(40, sh.getLastRow()), sh.getLastColumn()).getDisplayValues());
      return !!rec;
    });
  } catch (e) { console.warn('Không đọc được sổ lớp: ' + (e && e.message)); }
  cache.put(ck, JSON.stringify(rec), LESSON_BOOK_CACHE_SEC);
  return rec;
}

function lessonLast_(disp) {
  const tiet = classSheetFind_(disp, 'TIẾT'), bai = classSheetFind_(disp, 'BÀI DẠY'), ngay = classSheetFind_(disp, 'NGÀY');
  if (!tiet || !bai || !ngay) return null;
  const now = new Date(), pad = function (n) { return ('0' + n).slice(-2); };
  const today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  let d = '', cols = [];
  for (let c = tiet.c + 1; c < disp[tiet.r].length; c++) {
    const shown = String(disp[ngay.r][c] || '').trim();
    if (!/^\d{1,2}[.\/-]\d{1,2}/.test(shown)) continue;
    const day = sessionDate_('', shown);
    if (day > today || day < d) continue;
    if (day !== d) cols = [];
    d = day;
    cols.push({ col: c, tiet: Number(disp[tiet.r][c]) || 0 });
  }
  if (!cols.length) return null;
  const w = lessonWindow_(disp, tiet, bai, cols);
  return w.n ? { n: w.n, d: d, b: w.b } : null;
}

/** Công khai: mã trường → { classes: { "4.2": { n: tiết, d: 'YYYY-MM-DD', b: [vừa học, buổi này, buổi tới, sau nữa, học tiếp?] } } }.
 *  p.lop: lớp đang mở máy → chưa có dòng, hoặc dòng đã cũ, thì xem thẳng sổ của lớp đó. */
function lessonProgress_(p) {
  const id = schoolIdOf_(rosterBySchoolCode_(p).school); // mã sai → not-found như khi mở danh sách trường
  const cache = CacheService.getScriptCache();
  const hit = cache.get('td:' + id);
  const out = hit ? JSON.parse(hit) : lessonProgressAll_(id);
  if (!hit) {
    const text = JSON.stringify(out);
    if (text.length < 95000) cache.put('td:' + id, text, LESSON_PROGRESS_CACHE_SEC);
  }
  const key = p.lop ? lessonClassKey_(p.lop) : '', rec = out.classes[key];
  if (key && (!rec || (new Date() - new Date(rec.d)) / 864e5 > LESSON_PROGRESS_STALE_DAYS)) {
    const so = lessonBook_(id, key);
    if (so && (!rec || so.d > rec.d)) out.classes[key] = so;
  }
  return out;
}

function lessonProgressAll_(id) {
  const tab = SpreadsheetApp.openById(SPREADSHEET_ID_DATA).getSheetByName(SHEET_LESSON_PROGRESS);
  const last = tab ? tab.getLastRow() : 0;
  const out = { classes: {} };
  (last < 2 ? [] : tab.getRange(2, 1, last - 1, 5).getDisplayValues()).forEach(function (r) {
    if (r[0] !== id) return;
    let b = [];
    try { b = JSON.parse(r[4]); } catch (e) { b = []; }
    out.classes[r[1]] = { n: Number(r[2]) || 0, d: r[3], b: Array.isArray(b) ? b : [] };
  });
  return out;
}
