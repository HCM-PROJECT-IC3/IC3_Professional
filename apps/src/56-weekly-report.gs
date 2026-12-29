// ====== TAB BaoCaoTuan: 7 ngày gần nhất so với 7 ngày trước đó ======
// Menu Công cụ IC3 → Làm báo cáo tuần. Đọc phần cuối của NhatKyNopBai (14 ngày) rồi ghi kết quả thành số, không để công thức:
// tab mở nhanh, in được. Web của học sinh không gọi hàm này; không đụng Firestore.
// Muốn tự chạy mỗi tuần: Apps Script → Trình kích hoạt → Thêm, chọn hàm baoCaoTuan. Cố ý KHÔNG tạo trình kích hoạt bằng mã:
// cần thêm quyền, và web app sẽ ngừng chạy tới khi chủ file cấp quyền lại.

const SHEET_WEEKLY = 'BaoCaoTuan';
const WEEKLY_TITLE = 'IC3 · Báo cáo tuần';
const WEEKLY_DAY_MS = 24 * 60 * 60 * 1000;
const WEEKLY_LOW = 50;            // điểm TB dưới mức này là cần giúp
const WEEKLY_MIN_STUDENT = 2;     // em mới làm 1 bài thì chưa kết luận
const WEEKLY_MIN_TEST = 5;        // bài có ít lượt làm thì điểm TB không nói lên gì
const WEEKLY_MAX_STUDENTS = 100;
const WEEKLY_MAX_TESTS = 15;

/** Tính số liệu. rows: như listResults_().rows (14 ngày); now: ms. Không đụng Sheet nên kiểm thử được. */
function weeklyStats_(rows, now) {
  const from = now - 7 * WEEKLY_DAY_MS;
  const start = from - 7 * WEEKLY_DAY_MS;
  const classes = {}, students = {}, tests = {}, everyone = {};
  const total = { bai: 0, diem: 0, truoc: 0, diemTruoc: 0, xem: 0 };
  const add = function (box, key, init) { return box[key] || (box[key] = init); };
  const avg = function (sum, n) { return n ? Math.round(sum / n * 10) / 10 : ''; };
  rows.forEach(function (r) {
    const at = r.submittedAtMs;
    if (!at || at < start || at > now) return;
    const school = schoolIdOf_(r.studentSchool);
    const c = add(classes, school + '|' + nameKey_(r.studentClass), { truong: r.studentSchool, lop: r.studentClass, bai: 0, diem: 0, truoc: 0, diemTruoc: 0, xem: 0, hs: {} });
    if (at < from) { c.truoc++; c.diemTruoc += r.score; total.truoc++; total.diemTruoc += r.score; return; }
    const who = nameKey_(r.studentName) + '|' + nameKey_(r.studentClass) + '|' + school;
    c.bai++; c.diem += r.score; c.hs[who] = 1;
    total.bai++; total.diem += r.score; everyone[who] = 1;
    if (!r.integrityOk) { c.xem++; total.xem++; }
    const h = add(students, who, { ten: r.studentName, lop: r.studentClass, truong: r.studentSchool, bai: 0, diem: 0, thap: null });
    h.bai++; h.diem += r.score;
    if (!h.thap || r.score < h.thap.score) h.thap = r;
    const t = add(tests, r.testName, { ten: r.testName, bai: 0, diem: 0, duoi: 0 });
    t.bai++; t.diem += r.score; if (r.score < WEEKLY_LOW) t.duoi++;
  });
  const list = function (box) { return Object.keys(box).map(function (k) { return box[k]; }); };
  const text = function (a, b) { return String(a).localeCompare(String(b), 'vi', { numeric: true }); };
  return {
    tong: { bai: total.bai, truoc: total.truoc, hs: Object.keys(everyone).length, tb: avg(total.diem, total.bai), tbTruoc: avg(total.diemTruoc, total.truoc), xem: total.xem },
    lop: list(classes).sort(function (a, b) { return text(a.truong, b.truong) || text(a.lop, b.lop); }).map(function (c) {
      const tb = avg(c.diem, c.bai), cu = avg(c.diemTruoc, c.truoc);
      return [c.truong, c.lop, c.bai, c.truoc, Object.keys(c.hs).length, tb, tb === '' || cu === '' ? '' : Math.round((tb - cu) * 10) / 10, c.xem];
    }),
    canGiup: list(students).filter(function (h) { return h.bai >= WEEKLY_MIN_STUDENT && h.diem / h.bai < WEEKLY_LOW; })
      .sort(function (a, b) { return text(a.truong, b.truong) || text(a.lop, b.lop) || a.diem / a.bai - b.diem / b.bai; })
      .map(function (h) { return [h.truong, h.lop, h.ten, h.bai, avg(h.diem, h.bai), h.thap.testName]; }),
    baiKho: list(tests).filter(function (t) { return t.bai >= WEEKLY_MIN_TEST; })
      .sort(function (a, b) { return a.diem / a.bai - b.diem / b.bai; }).slice(0, WEEKLY_MAX_TESTS)
      .map(function (t) { return [t.ten, t.bai, avg(t.diem, t.bai), Math.round(t.duoi / t.bai * 100) + '%']; }),
  };
}

function baoCaoTuan() {
  const now = Date.now();
  const res = listResults_({ sinceMs: now - 14 * WEEKLY_DAY_MS, limit: READ_MAX_ROWS }, { role: 'admin' });
  const d = weeklyStats_(res.rows, now);
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID_DATA);
  const s = ownTab_(ss, SHEET_WEEKLY, WEEKLY_TITLE);
  const S = SHEET_STYLE;
  const day = function (ms) { return Utilities.formatDate(new Date(ms), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM/yyyy'); };
  const cut = res.truncated || res.rows.length >= READ_MAX_ROWS;
  s.getRange('A2').setValue('Từ ' + day(now - 7 * WEEKLY_DAY_MS) + ' đến ' + day(now) + '. "Tuần trước" là 7 ngày liền trước đó. Chỉ gồm bài IC3.'
    + (cut ? ' Nhật ký quá dài, số tuần trước có thể thiếu.' : '')).setFontColor(cut ? S.badText : S.muted);
  s.getRange('A4:F4').setValues([['Bài nộp', 'Tuần trước', 'Học sinh làm bài', 'Điểm TB', 'Điểm TB tuần trước', 'Bài cần xem lại']]).setFontColor(S.muted).setBackground(S.soft);
  s.getRange('A5:F5').setValues([[d.tong.bai, d.tong.truoc, d.tong.hs, d.tong.tb === '' ? 'Chưa có' : d.tong.tb, d.tong.tbTruoc === '' ? 'Chưa có' : d.tong.tbTruoc, d.tong.xem]])
    .setFontSize(20).setFontWeight('bold').setFontColor(S.text).setBackground(S.soft).setHorizontalAlignment('left');
  s.setRowHeight(5, 42);

  const rules = [];
  let at = 7;
  const table = function (title, head, rows, empty, scoreCol) {
    s.getRange(at, 1).setValue(title).setFontSize(12).setFontWeight('bold').setFontColor(S.head);
    headStyle_(s.getRange(at + 1, 1, 1, head.length).setValues([head]));
    if (rows.length) {
      // Chữ để dạng văn bản: lớp "3/11" không bị Sheet đổi thành ngày
      s.getRange(at + 2, 1, rows.length, head.length)
        .setNumberFormats(rows.map(function (r) { return r.map(function (v) { return typeof v === 'string' && v ? '@' : 'General'; }); }))
        .setValues(rows.map(function (r) { return r.map(noFormula_); }))
        .setFontColor(S.text).setHorizontalAlignment('left').setVerticalAlignment('middle');
      rules.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(lowScore_(scoreCol, at + 2)).setBackground(S.bad).setFontColor(S.badText)
        .setRanges([s.getRange(at + 2, scoreCol, rows.length, 1)]).build());
    } else s.getRange(at + 2, 1).setValue(empty).setFontColor(S.muted);
    at += Math.max(rows.length, 1) + 3;
  };
  table('Theo lớp', ['Trường', 'Lớp', 'Bài nộp', 'Tuần trước', 'Học sinh làm bài', 'Điểm TB', 'So tuần trước', 'Cần xem lại'], d.lop, 'Hai tuần qua chưa có bài nào.', 6);
  const more = d.canGiup.length - WEEKLY_MAX_STUDENTS;
  table('Học sinh cần giúp: từ ' + WEEKLY_MIN_STUDENT + ' bài, điểm TB dưới ' + WEEKLY_LOW + (more > 0 ? ' (hiện ' + WEEKLY_MAX_STUDENTS + ', còn ' + more + ' em)' : ''),
    ['Trường', 'Lớp', 'Họ tên', 'Bài nộp', 'Điểm TB', 'Bài thấp điểm nhất'], d.canGiup.slice(0, WEEKLY_MAX_STUDENTS), 'Không có em nào.', 5);
  table('Bài điểm thấp nhất: từ ' + WEEKLY_MIN_TEST + ' lượt làm', ['Bài', 'Lượt làm', 'Điểm TB', 'Dưới ' + WEEKLY_LOW], d.baiKho, 'Chưa bài nào đủ lượt làm.', 3);

  s.setConditionalFormatRules(rules);
  [300, 110, 200, 110, 150, 240, 120, 110].forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  sheetNotice_('Đã làm xong báo cáo. Xem tab ' + SHEET_WEEKLY + '.');
  return d.tong;
}
