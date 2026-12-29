// ====== TRÌNH BÀY FILE SHEET "IC3 - Du Lieu" ======
// Menu "Công cụ IC3" → "Sắp xếp lại file": tab TongQuan (số liệu), tab HuongDan (mỗi tab dùng làm gì),
// mọi tab dữ liệu cùng một kiểu, tab kỹ thuật ẩn đi. Chạy lại bao nhiêu lần cũng được.
//
// CHỈ đổi cách hiện. KHÔNG đổi tên tab, tiêu đề, thứ tự cột hay dữ liệu: các API đọc theo tên tab + vị trí cột.
// Tab ẩn, cột ẩn vẫn được API đọc và ghi như thường.
// Thêm tab mới: thêm 1 dòng vào sheetTabs_(), rồi chạy lại menu.

const SHEET_OVERVIEW = 'TongQuan';
const SHEET_GUIDE = 'HuongDan';
const OVERVIEW_TITLE = 'IC3 · Tổng quan';
const GUIDE_TITLE = 'IC3 · Hướng dẫn dùng file này';
const SHEET_STYLE = { head: '#1f4e79', headText: '#ffffff', soft: '#eef3f8', text: '#1f2937', muted: '#6b7280',
  good: '#e3f1e5', goodText: '#1e6b34', bad: '#fbe4e2', badText: '#a12a21' };
const SHEET_GROUPS = { xem: ['Theo dõi', '#1f4e79'], lop: ['Lớp học', '#2e7d4f'], bai: ['Bài làm', '#c77700'], he: ['Hệ thống', '#8a94a3'] };

/**
 * Danh sách tab, theo thứ tự hiện. an: 'luon' = luôn ẩn, 'trong' = ẩn khi chưa có dữ liệu.
 * rong: bề rộng từng cột; anCot: cột ẩn (số thứ tự); giu: số cột cố định khi cuộn ngang; ngay: cột ngày giờ (chỉ cột API không đọc chữ hiển thị).
 */
function sheetTabs_() {
  return [
    { ten: SHEET_SCHOOL_CODES, nhom: 'lop', viec: 'Mã trường: học sinh nhập ở trang chủ', ghi: 'Web, trang Quản lý lớp', rong: [100, 170, 240, 80, 100, 150], anCot: [2] },
    { ten: SHEET_ROSTER_CODES, nhom: 'lop', viec: 'Mã lớp và danh sách học sinh từng lớp', ghi: 'Web, trang Quản lý lớp', rong: [100, 240, 80, 100, 300, 150], anCot: [5], ngay: [6] },
    { ten: SHEET_CLASS_BOOKS, nhom: 'lop', viec: 'Sổ lớp dùng chung của từng trường', ghi: 'Web, trang Điểm danh', rong: [120, 150, 240, 260, 160, 160, 150], anCot: [1, 2], an: 'trong' },
    { ten: SHEET_LESSON_PROGRESS, nhom: 'lop', viec: 'Lớp đang học tới tiết, bài nào', ghi: 'Web, tự cập nhật', rong: [180, 80, 70, 100, 340, 150], an: 'trong' },
    { ten: SHEET_SUBMISSION_LOG, nhom: 'bai', viec: 'Bài IC3 học sinh đã nộp', ghi: 'Web, mỗi bài một dòng', giu: 2, loc: true,
      rong: [120, 190, 70, 210, 360, 70, 90, 100, 110, 90, 170, 150, 220, 90, 120, 120], anCot: [1, 10, 15, 16], diem: 6, trangThai: 11, nhieuTab: 9 },
    { ten: SHEET_MOS_LOG, nhom: 'bai', viec: 'Bài MOS học sinh đã nộp', ghi: 'Web, mỗi bài một dòng', loc: true, an: 'trong', diem: 7, anCot: [1] },
    { ten: SHEET_ARENA_LOG, nhom: 'bai', viec: 'Kết quả Phòng cả lớp ở Đấu trường', ghi: 'Web, khi giáo viên lưu phòng', loc: true, an: 'trong' },
    { ten: SHEET_EXAM_SETS, nhom: 'bai', viec: 'Đề giáo viên tự soạn', ghi: 'Web, tab Soạn đề', rong: [110, 90, 150, 220, 320, 70, 100, 200, 120, 170, 150], anCot: [1, 3, 9], an: 'trong' },
    { ten: SHEET_ACTIVITY_LOG, nhom: 'he', viec: 'Nhật ký: ai đăng nhập, sửa, xoá', ghi: 'Web, tự ghi', rong: [150, 130, 90, 150, 180, 360, 170], an: 'luon', loc: true, ngay: [1] },
    { ten: SHEET_TEACHING, nhom: 'he', viec: 'Dữ liệu gốc của ' + SHEET_TEACHING_VIEW + '. Đừng sửa ở đây', ghi: 'Web, trang Lịch giảng dạy',
      rong: [230, 110, 100, 220, 170, 150, 120, 300], anCot: [1, 7, 8], ngay: [6], an: 'luon', loc: true },
    { ten: 'NhatKyAI', nhom: 'he', viec: 'Nhật ký Trợ lý AI', ghi: 'Web, tự ghi', an: 'luon' },
    { ten: SHEET_LOG_CATALOG, nhom: 'he', viec: 'Các file nhật ký cũ đã tách ra', ghi: 'Web, khi file này đầy', rong: [150, 260, 420], an: 'luon' },
    { ten: SHEET_ROSTER, nhom: 'he', viec: 'Danh sách học sinh kiểu cũ', ghi: 'Nhập tay (bản cũ)', an: 'luon' },
    { ten: SHEET_SCORES, nhom: 'he', viec: 'Kết quả kiểu cũ', ghi: 'Nhập tay (bản cũ)', an: 'luon' },
    { ten: SHEET_REPORT_SUMMARY, nhom: 'he', viec: 'Báo cáo tổng hợp xuất từ web', ghi: 'Web, khi bấm xuất', an: 'luon' },
    { ten: 'ThongKe', nhom: 'he', viec: 'Thống kê cũ, đã thay bằng TongQuan. Xoá được', ghi: 'Không còn dùng', an: 'luon', giuNguyen: true },
  ];
}

// ── Menu ──
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Công cụ IC3')
    .addItem('Làm báo cáo tuần', 'baoCaoTuan')
    .addItem('Sắp xếp lại file', 'sapXepSheet')
    .addSeparator()
    .addItem('Hiện tab kỹ thuật', 'hienTabKyThuat')
    .addItem('Ẩn tab kỹ thuật', 'anTabKyThuat')
    .addSeparator()
    .addItem('Kiểm tra sau khi deploy', 'kiemTraSauDeploy')
    .addToUi();
}

/** Việc chính. Một tab lỗi không làm hỏng các tab khác; lỗi được báo ở cuối. */
function sapXepSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID_DATA);
  const loi = [];
  const thu = function (ten, fn) { try { return fn(); } catch (e) { loi.push(ten + ': ' + (e && e.message || e)); return null; } };
  const overview = thu(SHEET_OVERVIEW, function () { return buildOverview_(ss); });
  thu(SHEET_TEACHING_VIEW, function () { buildTeachingView_(ss); });
  sheetTabs_().forEach(function (t) {
    const sheet = ss.getSheetByName(t.ten);
    if (sheet && !t.giuNguyen) thu(t.ten, function () { styleDataTab_(sheet, t); });
  });
  thu('Ẩn tab', function () { hideTechTabs_(ss); });
  thu(SHEET_GUIDE, function () { buildGuide_(ss); });
  thu('Thứ tự tab', function () { orderTabs_(ss); });
  if (overview) thu(SHEET_OVERVIEW, function () { ss.setActiveSheet(overview); });
  sheetNotice_(loi.length ? 'Đã sắp xếp, còn ' + loi.length + ' chỗ lỗi:\n' + loi.join('\n') : 'Đã sắp xếp xong. Xem tab ' + SHEET_OVERVIEW + '.');
  return loi;
}

function hienTabKyThuat() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID_DATA);
  sheetTabs_().forEach(function (t) { const s = ss.getSheetByName(t.ten); if (s) s.showSheet(); });
  buildGuide_(ss);
}

function anTabKyThuat() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID_DATA);
  hideTechTabs_(ss);
  buildGuide_(ss);
}

function sheetNotice_(text) {
  console.log(text);
  try { SpreadsheetApp.getUi().alert(text); } catch (e) { /* chạy trong editor: xem Execution log */ }
}

// ── Từng phần ──
function hideTechTabs_(ss) {
  sheetTabs_().forEach(function (t) {
    const s = ss.getSheetByName(t.ten);
    if (!s) return;
    if (t.an === 'luon' || (t.an === 'trong' && s.getLastRow() < 2)) s.hideSheet(); else s.showSheet();
  });
}

/** Thứ tự: TongQuan, HuongDan, rồi theo sheetTabs_(). Tab lạ (thầy cô tự thêm) giữ nguyên, nằm sau. */
function orderTabs_(ss) {
  [SHEET_OVERVIEW, SHEET_WEEKLY, SHEET_TEACHING_VIEW, SHEET_GUIDE].concat(sheetTabs_().map(function (t) { return t.ten; }))
    .map(function (n) { return ss.getSheetByName(n); }).filter(Boolean)
    .forEach(function (s, i) {
      if (s.getIndex() === i + 1) return;
      const an = s.isSheetHidden();
      ss.setActiveSheet(s); // tab ẩn tự hiện khi được chọn → ẩn lại bên dưới
      ss.moveActiveSheet(i + 1);
      if (an) s.hideSheet();
    });
}

/** Điểm dưới 50. Dùng công thức vì luật "nhỏ hơn" của Sheet có thể tính cả ô trống là 0. */
function lowScore_(col, row) {
  const o = '$' + String.fromCharCode(64 + col) + row;
  return '=AND(ISNUMBER(' + o + '),' + o + '<50)';
}

function headStyle_(range) {
  return range.setBackground(SHEET_STYLE.head).setFontColor(SHEET_STYLE.headText).setFontWeight('bold')
    .setHorizontalAlignment('left').setVerticalAlignment('middle');
}

function styleDataTab_(sheet, t) {
  const cols = sheet.getLastColumn();
  if (!cols) return;
  const rows = sheet.getMaxRows();
  const col = function (c) { return sheet.getRange(2, c, rows - 1, 1); };
  headStyle_(sheet.getRange(1, 1, 1, cols));
  sheet.setRowHeight(1, 32);
  sheet.setFrozenRows(1);
  if (t.giu) sheet.setFrozenColumns(t.giu);
  sheet.setTabColor(SHEET_GROUPS[t.nhom][1]);

  sheet.getBandings().forEach(function (b) { b.remove(); });
  if (rows > 1) {
    sheet.getRange(2, 1, rows - 1, cols).setBorder(false, false, false, false, false, false)
      .setFontColor(SHEET_STYLE.text).setVerticalAlignment('middle').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
    (t.ngay || []).forEach(function (c) { if (c <= cols) col(c).setNumberFormat('dd/MM/yyyy HH:mm'); });
  }

  (t.rong || []).forEach(function (w, i) { if (i < cols) sheet.setColumnWidth(i + 1, w); });
  if (!t.rong) sheet.autoResizeColumns(1, cols);
  (t.anCot || []).forEach(function (c) { if (c <= cols) sheet.hideColumns(c); });

  // Màu chỉ dùng cho chỗ cần chú ý: điểm thấp / cao, bài nghi vấn, chuyển tab nhiều.
  const rules = [];
  const rule = function (c, cond, bg, fg) {
    rules.push(cond(SpreadsheetApp.newConditionalFormatRule()).setBackground(bg).setFontColor(fg).setRanges([col(c)]).build());
  };
  const S = SHEET_STYLE;
  if (rows > 1 && t.diem) {
    col(t.diem).setHorizontalAlignment('center');
    rule(t.diem, function (b) { return b.whenFormulaSatisfied(lowScore_(t.diem, 2)); }, S.bad, S.badText);
    rule(t.diem, function (b) { return b.whenNumberGreaterThanOrEqualTo(80); }, S.good, S.goodText);
  }
  if (rows > 1 && t.trangThai) rule(t.trangThai, function (b) { return b.whenTextContains('⚠️'); }, S.bad, S.badText);
  if (rows > 1 && t.nhieuTab) rule(t.nhieuTab, function (b) { return b.whenNumberGreaterThan(3); }, S.bad, S.badText);
  sheet.setConditionalFormatRules(rules);

  // Giữ bộ lọc thầy cô đang dùng; chưa có thì tạo.
  if (t.loc && !sheet.getFilter()) sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 2), cols).createFilter();

  // Web tự ghi các tab này: sửa tay thì Sheet hỏi lại, không chặn.
  const NOTE = 'IC3: web tự ghi tab này';
  const had = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET).some(function (p) { return p.getDescription() === NOTE; });
  if (!had) sheet.protect().setDescription(NOTE).setWarningOnly(true);
}

/** Tab do hàm này dựng (nhận ra nhờ ô A1). Trùng tên với tab thầy cô tự tạo → đổi tên tab đó, không xoá. */
function ownTab_(ss, name, title) {
  let s = ss.getSheetByName(name);
  if (s && s.getLastRow() > 0 && String(s.getRange(1, 1).getValue()) !== title) {
    s.setName(name + ' (cũ ' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd-HHmmss') + ')');
    s = null;
  }
  if (!s) s = ss.insertSheet(name, 0);
  s.clear();
  s.setConditionalFormatRules([]);
  s.setHiddenGridlines(true);
  s.setTabColor(SHEET_GROUPS.xem[1]);
  s.getRange(1, 1).setValue(title).setFontSize(18).setFontWeight('bold').setFontColor(SHEET_STYLE.head);
  return s;
}

/**
 * TongQuan: 6 số chính, bảng theo trường (trái), lớp làm nhiều bài nhất (phải). Toàn công thức nên tự cập nhật.
 * Bảng theo trường / lớp dài ngắn tuỳ dữ liệu → KHÔNG đặt gì bên dưới (tab ThongKe cũ hỏng #REF! vì vậy).
 */
function buildOverview_(ss) {
  const s = ownTab_(ss, SHEET_OVERVIEW, OVERVIEW_TITLE);
  const S = SHEET_STYLE;
  const log = SHEET_SUBMISSION_LOG + '!';
  const sch = SHEET_SCHOOL_CODES + '!';
  const week = '">="&(TODAY()-6)';
  s.getRange('A2').setValue('Tự cập nhật khi có bài mới. "7 ngày" tính cả hôm nay. Chỉ gồm bài IC3 đang ở file này.').setFontColor(S.muted);

  s.getRange('A4:F4').setValues([['Trường', 'Lớp', 'Học sinh', 'Bài nộp 7 ngày', 'Điểm TB 7 ngày', 'Cần xem lại 7 ngày']])
    .setFontColor(S.muted).setBackground(S.soft).setHorizontalAlignment('left');
  s.getRange('A5:F5').setFormulas([[
    '=IFERROR(COUNTA(' + sch + 'A2:A),0)',
    '=IFERROR(SUM(' + sch + 'D2:D),0)',
    '=IFERROR(SUM(' + sch + 'E2:E),0)',
    '=IFERROR(COUNTIF(' + log + 'L2:L,' + week + '),0)',
    '=IFERROR(ROUND(AVERAGEIFS(' + log + 'F2:F,' + log + 'L2:L,' + week + '),1),"Chưa có")',
    '=IFERROR(COUNTIFS(' + log + 'K2:K,"*⚠️*",' + log + 'L2:L,' + week + '),0)',
  ]]).setFontSize(20).setFontWeight('bold').setFontColor(S.text).setBackground(S.soft).setHorizontalAlignment('left');
  s.setRowHeight(5, 42);

  s.getRange('A7').setValue('Theo trường').setFontSize(12).setFontWeight('bold').setFontColor(S.head);
  headStyle_(s.getRange('A8:F8').setValues([['Trường', 'Số lớp', 'Học sinh', 'Bài đã nộp', 'Điểm TB', 'Cần xem lại']]));
  s.getRange('A9').setFormula('=IFERROR(QUERY(' + sch + 'C2:E,"select C, D, E where C is not null order by C",0),"Chưa có trường nào")');
  s.getRange('D9').setFormula('=ARRAYFORMULA(IF(B9:B200="","",COUNTIF(' + log + 'D2:D,A9:A200)))');
  s.getRange('E9').setFormula('=ARRAYFORMULA(IF(B9:B200="","",IFERROR(ROUND(SUMIF(' + log + 'D2:D,A9:A200,' + log + 'F2:F)/COUNTIF(' + log + 'D2:D,A9:A200),1),"-")))');
  s.getRange('F9').setFormula('=ARRAYFORMULA(IF(B9:B200="","",COUNTIFS(' + log + 'D2:D,A9:A200,' + log + 'K2:K,"*⚠️*")))');

  s.getRange('H7').setValue('30 lớp làm nhiều bài nhất').setFontSize(12).setFontWeight('bold').setFontColor(S.head);
  headStyle_(s.getRange('H8:K8').setValues([['Trường', 'Lớp', 'Bài đã nộp', 'Điểm TB']]));
  s.getRange('H9').setFormula('=IFERROR(QUERY(' + log + 'C2:F,"select D, C, count(F), avg(F) where C is not null group by D, C order by count(F) desc limit 30 '
    + 'label count(F) \'\', avg(F) \'\'",0),"Chưa có bài nào")');

  const body = s.getRange('A9:K200');
  body.setFontColor(S.text).setVerticalAlignment('middle').setHorizontalAlignment('left');
  s.getRange('E9:E200').setNumberFormat('0.0');
  s.getRange('K9:K200').setNumberFormat('0.0');
  s.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(0).setBackground(S.bad).setFontColor(S.badText)
      .setRanges([s.getRange('F5'), s.getRange('F9:F200')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(lowScore_(5, 9)).setBackground(S.bad).setFontColor(S.badText)
      .setRanges([s.getRange('E9:E200')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(lowScore_(11, 9)).setBackground(S.bad).setFontColor(S.badText)
      .setRanges([s.getRange('K9:K200')]).build(),
  ]);
  [240, 90, 110, 140, 140, 160, 30, 240, 80, 110, 90].forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  s.setFrozenRows(0);
  return s;
}

function buildGuide_(ss) {
  const s = ownTab_(ss, SHEET_GUIDE, GUIDE_TITLE);
  const S = SHEET_STYLE;
  s.getRange('A2').setValue('Đừng đổi tên tab, tiêu đề cột hay chèn cột: web đọc theo đúng tên và vị trí.').setFontColor(S.muted);
  headStyle_(s.getRange('A4:E4').setValues([['Nhóm', 'Tab', 'Dùng để làm gì', 'Ai ghi', 'Tình trạng']]));
  const rows = [[SHEET_GROUPS.xem[0], SHEET_OVERVIEW, 'Số liệu chung, theo trường, theo lớp', 'Tự tính', 'Đang hiện']];
  if (ss.getSheetByName(SHEET_WEEKLY)) rows.push([SHEET_GROUPS.xem[0], SHEET_WEEKLY, '7 ngày gần nhất: từng lớp, em cần giúp, bài điểm thấp', 'Menu Công cụ IC3 → Làm báo cáo tuần', 'Đang hiện']);
  if (ss.getSheetByName(SHEET_TEACHING_VIEW)) rows.push([SHEET_GROUPS.xem[0], SHEET_TEACHING_VIEW, 'Lịch giảng dạy cả đội, chọn tuần ở ô C2', 'Tự tính từ lịch trên web', 'Đang hiện']);
  sheetTabs_().forEach(function (t) {
    const tab = ss.getSheetByName(t.ten);
    if (tab) rows.push([SHEET_GROUPS[t.nhom][0], t.ten, t.viec, t.ghi, tab.isSheetHidden() ? 'Đang ẩn' : 'Đang hiện']);
  });
  s.getRange(5, 1, rows.length, 5).setValues(rows).setFontColor(S.text).setVerticalAlignment('middle');
  const tips = [
    ['Báo cáo tuần tự chạy', 'Apps Script → Trình kích hoạt → Thêm, chọn hàm baoCaoTuan, theo tuần'],
    ['Xem tab đang ẩn','Menu Công cụ IC3 → Hiện tab kỹ thuật'],
    ['Xem cột đang ẩn', 'Bấm mũi tên giữa hai chữ cái tên cột'],
    ['Sửa lịch giảng dạy', 'Sửa ở web, trang Lịch giảng dạy. Tab ' + SHEET_TEACHING_VIEW + ' tự đổi theo'],
    ['Sửa danh sách lớp', 'Sửa ở web, trang Quản lý lớp. Sửa tay ở đây sẽ bị ghi đè'],
    ['Chia sẻ file', 'Luôn để Restricted, chỉ thêm đúng người cần. File có tên và điểm học sinh'],
  ];
  const at = 5 + rows.length + 1;
  s.getRange(at, 1).setValue('Cần nhớ').setFontSize(12).setFontWeight('bold').setFontColor(S.head);
  tips.forEach(function (t, i) {
    s.getRange(at + 1 + i, 2).setValue(t[0]).setFontWeight('bold').setFontColor(S.text);
    s.getRange(at + 1 + i, 3).setValue(t[1]).setFontColor(S.text);
  });
  [110, 170, 440, 230, 110].forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  return s;
}
