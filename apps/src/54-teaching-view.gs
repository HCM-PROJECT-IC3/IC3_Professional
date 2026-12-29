// ====== TAB LichTuan: lịch cả đội theo tuần, xem ngay trong Google Sheet ======
// Bảng này TỰ TÍNH từ tab LichGiangDay bằng hàm LICHTUAN (hàm tự viết, gọi như công thức): thầy cô lưu trên web → dòng ở
// LichGiangDay đổi → bảng đổi theo. Không cần trình kích hoạt, không làm lượt lưu trên web chậm thêm.
// Dựng bằng menu Công cụ IC3 → Sắp xếp lại file. Chỉ để XEM; sửa lịch thì sửa trên web.
// Mỗi giáo viên 2 dòng (Sáng, Chiều), cột Thứ 2 → Thứ 7, màu như bảng Tổng quan ở teaching-schedule.html.

const SHEET_TEACHING_VIEW = 'LichTuan';
const TEACHING_VIEW_TITLE = 'IC3 · Lịch giảng dạy theo tuần';
const TEACHING_VIEW_NOW = 'Tuần này (tự động)';
const TEACHING_VIEW_ROWS = 200; // số dòng được định dạng sẵn (100 giáo viên)
// Khớp NON_TEACHING_TYPES ở js/models/teaching-schedule.model.js (apps/__tests__/teaching-store.test.js so 2 bản).
const TEACHING_NO_CLASS = ['Soạn bài', 'Làm việc tại cty', 'WFH', 'Khám SK', 'Nghỉ phép', 'Nghỉ lễ', 'Nghỉ phép/ lễ'];

/** Mã lớp từng tiết của 1 buổi. PHẢI giống effectivePeriods() ở js/models/teaching-schedule.model.js. */
function teachingPeriods_(sess, cells) {
  const tt = (Array.isArray(cells) ? cells : []).map(function (c) { return String((c && typeof c === 'object' ? c.maLop : c) || '').trim(); });
  const own = (sess && Array.isArray(sess.periods) ? sess.periods : []).map(function (p) { return typeof p === 'string' ? p.trim() : ''; });
  const none = !!sess && TEACHING_NO_CLASS.indexOf(String(sess.type || '').trim()) !== -1;
  const wins = own.some(Boolean), out = [];
  for (let i = 0; i < Math.max(5, none ? 0 : own.length, tt.length); i++) out.push(none ? '' : wins && i < 5 ? own[i] || '' : tt[i] || '');
  return out;
}

/** 1 ô: dòng đầu loại hình / trường, dòng sau "T1-2: 4.3 · T3: 5.4". */
function teachingCell_(sess, cells) {
  const p = teachingPeriods_(sess, cells), parts = [];
  for (let i = 0; i < p.length; i++) {
    if (!p[i]) continue;
    const from = i;
    while (p[i + 1] === p[from]) i++;
    parts.push('T' + (from + 1) + (i > from ? '-' + (i + 1) : '') + ': ' + p[from]);
  }
  const type = String((sess && sess.type) || '').trim();
  let place = String((sess && sess.location) || '').trim();
  if (!place && parts.length) {
    const names = (cells || []).map(function (c) { return String((c && c.truong) || '').trim(); }).filter(Boolean);
    place = names.filter(function (n, i) { return names.indexOf(n) === i; }).join(' + ');
  }
  const head = [type === 'Dạy chính' && (place || parts.length) ? '' : type, place].filter(Boolean).join(' · ');
  return [head, parts.join(' · ')].filter(Boolean).join('\n');
}

/**
 * Bảng lịch của 1 tuần.
 * @param {A2:H} rows Các dòng của tab LichGiangDay thuộc tuần đó.
 * @return Mỗi giáo viên 2 dòng: tên, buổi, Thứ 2 → Thứ 7.
 * @customfunction
 */
function LICHTUAN(rows) {
  const by = {};
  (Array.isArray(rows) ? rows : []).forEach(function (r) {
    const kind = String(r[0]).split('/')[0], code = String(r[2] || '');
    if (!code || (kind !== 'lich' && kind !== 'tkb')) return;
    let d;
    try { d = JSON.parse(r[7]); } catch (e) { return; }
    const t = by[code] || (by[code] = { code: code, name: '' });
    t[kind] = d.days || {};
    t.name = t.name || String(d.teacherName || '').replace(/\s+/g, ' ').trim();
  });
  const list = Object.keys(by).map(function (k) { return by[k]; })
    .sort(function (a, b) { return (a.name || a.code).localeCompare(b.name || b.code, 'vi'); });
  if (!list.length) return [['Tuần này chưa có lịch.', '', '', '', '', '', '', '']];
  const out = [];
  list.forEach(function (t) {
    [['morning', 'Sáng', t.name || t.code], ['afternoon', 'Chiều', t.name ? t.code : '']].forEach(function (s) {
      const line = [s[2], s[1]];
      for (let d = 2; d <= 7; d++) line.push(teachingCell_(((t.lich || {})[d] || {})[s[0]], ((t.tkb || {})[d] || {})[s[0]]));
      out.push(line);
    });
  });
  return out;
}

/** Dựng tab LichTuan. Cột J (danh sách tuần), K (mã tuần đang xem) là ô phụ, được ẩn. */
function buildTeachingView_(ss) {
  if (!ss.getSheetByName(SHEET_TEACHING)) return null;
  const s = ownTab_(ss, SHEET_TEACHING_VIEW, TEACHING_VIEW_TITLE);
  const S = SHEET_STYLE, src = SHEET_TEACHING + '!';
  s.getRange('J1').setValue(TEACHING_VIEW_NOW);
  s.getRange('J2').setFormula('=IFERROR(SORT(FILTER(' + src + 'E2:E,LEFT(' + src + 'A2:A,5)="tuan/"),FILTER(' + src + 'A2:A,LEFT(' + src + 'A2:A,5)="tuan/"),TRUE),"")');
  s.getRange('K1').setFormula('=IF(OR(C2="",C2=J1),TEXT(TODAY()-WEEKDAY(TODAY(),2)+1,"yyyy-mm-dd"),IFERROR(MID(INDEX(FILTER(' + src + 'A2:A,' + src + 'E2:E=C2,LEFT(' + src + 'A2:A,5)="tuan/"),1),6,10),""))');

  s.getRange('A2').setValue('Chọn tuần ở ô bên phải').setFontWeight('bold').setFontColor(S.text).setHorizontalAlignment('left');
  s.getRange('C2').setValue(TEACHING_VIEW_NOW).setFontWeight('bold').setFontColor(S.head).setBackground(S.soft)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(s.getRange('J1:J200'), true).setAllowInvalid(false).build());
  s.getRange('D2').setFormula('=IFERROR("Lịch sửa lần cuối: "&TEXT(MAX(FILTER(' + src + 'F2:F,' + src + 'B2:B=K1)),"HH:mm dd/mm/yyyy"),"")').setFontColor(S.muted);
  s.getRange('A3').setValue('Tự cập nhật khi thầy cô lưu lịch trên web. Muốn sửa thì sửa ở trang Lịch giảng dạy.').setFontColor(S.muted);

  headStyle_(s.getRange('A4:H4')).setBackground('#e36c09').setHorizontalAlignment('center').setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  s.getRange('A4:B4').setValues([['Giáo viên', 'Buổi']]);
  s.getRange('C4:H4').setFormulas([[0, 1, 2, 3, 4, 5].map(function (i) {
    return '="Thứ ' + (i + 2) + '"&IFERROR(CHAR(10)&TEXT(DATEVALUE(K1)+' + i + ',"dd/mm"),"")';
  }).map(function (f) { return f.replace('K1', '$K$1'); })]);
  s.setRowHeight(4, 40);

  s.getRange('A5').setFormula('=LICHTUAN(IFERROR(FILTER(' + src + 'A2:H,' + src + 'B2:B=K1),""))');
  const body = s.getRange(5, 1, TEACHING_VIEW_ROWS, 8);
  body.setFontColor(S.text).setVerticalAlignment('middle').setHorizontalAlignment('left').setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  s.getRange(5, 1, TEACHING_VIEW_ROWS, 2).setFontWeight('bold');
  s.setRowHeights(5, TEACHING_VIEW_ROWS, 52);
  const rule = function (f, bg, fg, range) {
    const b = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(f).setBackground(bg);
    return (fg ? b.setFontColor(fg) : b).setRanges([range]).build();
  };
  const days = s.getRange(5, 2, TEACHING_VIEW_ROWS, 7);
  s.setConditionalFormatRules([
    rule('=REGEXMATCH(C5,"^(Nghỉ|Khám)")', '#f3f4f6', S.muted, s.getRange(5, 3, TEACHING_VIEW_ROWS, 6)),
    rule('=$B5="Sáng"', '#fff2cc', '', days),
    rule('=$B5="Chiều"', '#e2efda', '', days),
  ]);
  [210, 60, 200, 200, 200, 200, 200, 200, 20, 140, 100].forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  s.setHiddenGridlines(false);
  s.hideColumns(10); s.hideColumns(11);
  s.setFrozenRows(4);
  s.setFrozenColumns(2);

  const NOTE = 'IC3: bảng tự tính, chỉ đổi ô chọn tuần';
  let lock = s.getProtections(SpreadsheetApp.ProtectionType.SHEET).filter(function (p) { return p.getDescription() === NOTE; })[0];
  if (!lock) lock = s.protect().setDescription(NOTE).setWarningOnly(true);
  lock.setUnprotectedRanges([s.getRange('C2')]);
  return s;
}
