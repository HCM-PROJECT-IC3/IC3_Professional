/* Test js/models/teaching-schedule.model.js — gộp mã lớp "Lịch tuần" với "TKB lớp".
   Chạy: node js/models/__tests__/teaching-schedule.model.test.js — hàm thuần, không gọi mạng. */
var path = require('path');

var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'teaching-schedule.model.js'));
require(path.join(__dirname, '..', 'teaching-timetable.model.js'));
var M = globalThis.EduModels.TeachingSchedule;
var cellOf = globalThis.EduModels.TeachingTimetable.cellOf;
var cell = function (maLop) { return { maLop: maLop, truong: maLop ? 'THCS Lương Thế Vinh' : '' }; };

// Lỗi giáo viên báo: Thứ 3 sửa còn 2 tiết (tiết 4 6B6, tiết 5 6B4) nhưng Tổng quan vẫn hiện 3 tiết theo TKB cũ.
var sess = { type: 'Dạy chính', location: 'THCS Lương Thế Vinh', periods: ['', '', '', '6B6', '6B4'] };
var oldTkb = [cell(''), cell('6B6'), cell(''), cell('6B4'), cell('6B4')];
assertEq('Lịch tuần đã gõ lớp → tiết bỏ trống KHÔNG lấy lại từ TKB cũ', M.effectivePeriods(sess, oldTkb, cellOf), ['', '', '', '6B6', '6B4']);
assertEq('đếm đúng 2 tiết', M.effectivePeriods(sess, oldTkb, cellOf).filter(Boolean).length, 2);

assertEq('Lịch tuần chưa gõ lớp nào → dùng TKB', M.effectivePeriods({ type: 'Dạy chính', periods: ['', '', '', '', ''] }, oldTkb, cellOf), ['', '6B6', '', '6B4', '6B4']);
assertEq('buổi không có Lịch tuần → dùng TKB', M.effectivePeriods(undefined, [cell('5/1')], cellOf), ['5/1', '', '', '', '']);
assertEq('tiết thứ 6 chỉ có ở TKB vẫn giữ', M.effectivePeriods(sess, oldTkb.concat([cell('7A')]), cellOf), ['', '', '', '6B6', '6B4', '7A']);
assertEq('dữ liệu cũ dạng boolean true không tính là mã lớp', M.effectivePeriods({ periods: [true, '', '', '', ''] }, [cell('4.1')], cellOf), ['4.1', '', '', '', '']);
assertEq('TKB cũ dạng chuỗi thẳng vẫn đọc được', M.effectivePeriods(null, ['3K', ' 3G '], cellOf), ['3K', '3G', '', '', '']);
assertEq('cắt khoảng trắng mã lớp', M.effectivePeriods({ periods: [' 4.1 '] }, [], cellOf), ['4.1', '', '', '', '']);
assertEq('không có gì → 5 tiết trống', M.effectivePeriods(null, null, cellOf), ['', '', '', '', '']);

// 12/2026 — trường thi, giáo viên chuyển buổi sang "Soạn bài": TKB lớp cũ (6A4, 6A1) và mã lớp gõ dở KHÔNG được hiện nữa.
var mkh = [cell(''), { maLop: '6A4', truong: 'THCS Mạch Kiếm Hùng' }, { maLop: '6A1', truong: 'THCS Mạch Kiếm Hùng' }, cell(''), cell('')];
assertEq('Soạn bài: bỏ lớp cũ trong TKB lớp', M.effectivePeriods({ type: 'Soạn bài', periods: ['', '', '', '', ''] }, mkh, cellOf), ['', '', '', '', '']);
assertEq('Soạn bài: bỏ cả mã lớp còn sót ở Lịch tuần', M.effectivePeriods({ type: 'Soạn bài', periods: ['', '6A4', '6A1', '', ''] }, mkh, cellOf), ['', '', '', '', '']);
assertEq('Nghỉ lễ / Nghỉ phép / loại cũ "Nghỉ phép/ lễ" đều là cả buổi không dạy', ['Nghỉ lễ', 'Nghỉ phép', 'Nghỉ phép/ lễ', 'WFH'].map(M.isNonTeachingType), [true, true, true, true]);
assertEq('Dạy chính, Ôn Thi, trống: vẫn là buổi dạy', ['Dạy chính', 'Ôn Thi', ''].map(M.isNonTeachingType), [false, false, false]);
assertEq('Nghỉ phép và Nghỉ lễ là 2 loại riêng, không còn "Nghỉ phép/ lễ" trong danh sách chọn',
  [M.TASK_TYPES.includes('Nghỉ phép'), M.TASK_TYPES.includes('Nghỉ lễ'), M.TASK_TYPES.includes('Nghỉ phép/ lễ')], [true, true, false]);
var wk = M.emptyDays();
wk['4'].afternoon = { type: 'Soạn bài', location: '', periods: ['', '6A4', '6A1', '', ''], periodSchools: ['', 'THCS Mạch Kiếm Hùng', 'THCS Mạch Kiếm Hùng', '', ''] };
wk['5'].morning = { type: 'Nghỉ phép', location: '', periods: ['', '', '', '', ''] };
wk['6'].morning = { type: 'Nghỉ lễ', location: '', periods: ['', '', '', '', ''] };
wk['6'].afternoon = { type: 'Nghỉ phép/ lễ', location: '', periods: ['', '', '', '', ''] };
assertEq('lưu: bỏ 2 tiết sót của buổi Soạn bài', M.clearNonTeachingPeriods(wk), 2);
assertEq('lưu: buổi Soạn bài còn 5 tiết trống, không còn trường từng tiết', [wk['4'].afternoon.periods, 'periodSchools' in wk['4'].afternoon], [['', '', '', '', ''], false]);
var st = M.computeWeekStats(wk);
assertEq('thống kê đếm riêng buổi nghỉ phép (kể cả loại cũ) và buổi nghỉ lễ', [st.sessionsLeave, st.sessionsHoliday, st.sessionsPrep], [2, 1, 1]);

// Ô chọn tuần: chỉ ~1 tháng quanh tuần này (+ tuần đang chọn), còn lại ở "Xem tất cả…"
(function () {
  var mk = function (d) { var x = new Date(2026, 8, 7 + 7 * d); return { id: x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }; };
  var weeks = []; for (var i = 0; i < 17; i++) weeks.push(mk(i)); // 7.9 → 28.12
  var today = M.todayWeekKey();
  var win = M.weekWindow(weeks, ['2026-09-07']).map(function (w) { return w.id; });
  var at = weeks.findIndex(function (w) { return w.id >= today; }); if (at < 0) at = weeks.length - 1;
  assertEq('cửa sổ tuần: 5 tuần quanh hôm nay + tuần đang chọn', win.length, 6);
  assertEq('cửa sổ tuần: có tuần này / tuần gần nhất', win.indexOf(weeks[at].id) >= 0, true);
  var html = M.weekOptionsHtml(weeks, [], false);
  assertEq('cuối danh sách có "Xem tất cả 17 tuần…"', /value="__all">Xem tất cả 17 tuần…/.test(html), true);
  assertEq('xem tất cả: đủ 17 tuần, không còn mục mở rộng', (M.weekOptionsHtml(weeks, [], true).match(/<option/g) || []).length, 17);
  assertEq('ít tuần thì hiện hết', M.weekWindow(weeks.slice(0, 5), []).length, 5);
})();

// Lỗi 26/12/2026: tuần "28.12 - 2.1.2027" nhập từ Excel thành "2027-12-28" → Phiếu công tác ghi
// "ngày 28 tháng 12 năm 2027" và không gộp được với tuần 21.12 (2 tuần cuối tháng phải ra 2 file).
assertEq('tuần thường', M.weekKeyFromLabel('21.12 - 26.12.2026'), '2026-12-21');
assertEq('tuần vắt qua năm mới: Thứ 2 thuộc năm trước', M.weekKeyFromLabel('28.12 - 2.1.2027'), '2026-12-28');
assertEq('tuần vắt qua tháng (cùng năm) giữ năm', M.weekKeyFromLabel('30.11 - 5.12.2026'), '2026-11-30');
assertEq('nhãn có chữ "Tuần" phía trước', M.weekKeyFromLabel('Tuần 28.12 - 2.1.2027'), '2026-12-28');
assertEq('không có năm → null', M.weekKeyFromLabel('28.12 - 2.1'), null);
assertEq('id lưu sai năm → Thứ 2 thật theo nhãn', M.mondayOfWeek('2027-12-28', '28.12 - 2.1.2027'), '2026-12-28');
assertEq('id đúng giữ nguyên', M.mondayOfWeek('2026-12-21', '21.12 - 26.12.2026'), '2026-12-21');
assertEq('nhãn khác ngày (đặt tay) → giữ id', M.mondayOfWeek('2026-12-21', 'Tuần ôn thi'), '2026-12-21');
assertEq('id dạng sheet-… giữ nguyên', M.mondayOfWeek('sheet-t52', '28.12 - 2.1.2027'), 'sheet-t52');

// Lỗi 29/12/2026: ô chọn tuần hiện 2 dòng "28.12 - 2.1.2027" (mã đúng 2026-12-28 + mã sai năm 2027-12-28)
assertEq('mã sai năm có thể có của tuần vắt năm', M.wrongYearKey('2026-12-28'), '2027-12-28');
assertEq('tuần thường không có mã sai năm', [M.wrongYearKey('2026-12-21'), M.wrongYearKey('2027-12-28'), M.wrongYearKey('sheet-t52')], [null, null, null]);
assertEq('mã sai năm → mã đúng; mã đúng giữ nguyên', ['2027-12-28', '2026-12-28', '2027-12-27', '2026-12-21', 'sheet-1', undefined].map(M.rightYearKey),
  ['2026-12-28', '2026-12-28', '2027-12-27', '2026-12-21', 'sheet-1', undefined]);
assertEq('danh sách tuần: 2 mã → 1 dòng', M.foldWrongYearWeeks([{ id: '2026-12-21' }, { id: '2027-12-28', label: 'cũ' }, { id: '2026-12-28', label: 'mới' }]),
  [{ id: '2026-12-21' }, { id: '2026-12-28', label: 'mới' }]);
assertEq('danh sách tuần: chỉ có mã sai → vẫn hiện, mang mã đúng', M.foldWrongYearWeeks([{ id: '2027-12-28', label: 'x' }]), [{ id: '2026-12-28', label: 'x' }]);

// Soát lỗi trước khi xuất PDF (exportIssues) — tuần 21.12.2026
(function () {
  var days = M.emptyDays();
  days['2'].morning = { type: 'Dạy chính', location: 'THCS A', periods: ['6A1', '', '', '', ''] };
  days['3'].morning = { type: 'Dạy chính', location: '', periods: ['6A1', '', '', '', ''] };
  days['4'].afternoon = { type: 'Trợ Giảng', location: 'TH B', periods: ['', '', '', '', ''] };
  days['5'].morning = { type: '', location: '', periods: ['', '7A', '', '', ''] };
  days['6'].morning = { type: 'Soạn bài', location: '', periods: ['', '', '', '', ''] };
  days['7'].morning = { type: 'Dạy chính', location: 'THCS A', periods: ['6A2', '', '', '', ''] };
  var kinds = function (list) { return list.map(function (x) { return x.kind; }); };
  var all = M.exportIssues([{ weekKey: '2026-12-21', days: days }]);
  assertEq('soát: thiếu trường, thiếu lớp, thiếu loại hình; Soạn bài không báo', kinds(all), ['thieu-truong', 'thieu-lop', 'loai-trong']);
  assertEq('soát: chữ ghi đúng Thứ + ngày + buổi', all[0].text.indexOf('Thứ 3 22/12, sáng') === 0, true);
  assertEq('soát: chỉ ngày trong khoảng chọn', kinds(M.exportIssues([{ weekKey: '2026-12-21', days: days, dates: ['2026-12-21', '2026-12-26'] }])), []);
  var leave = [{ from: '2026-12-26', to: '2026-12-26', fromS: 'am', toS: 'pm' }];
  assertEq('soát: buổi dạy trùng đơn nghỉ phép', kinds(M.exportIssues([{ weekKey: '2026-12-21', days: days, dates: ['2026-12-26'] }], leave)), ['trung-nghi']);
  assertEq('soát: nghỉ buổi chiều thì buổi sáng không báo', kinds(M.exportIssues([{ weekKey: '2026-12-21', days: days, dates: ['2026-12-26'] }], [{ from: '2026-12-26', to: '2026-12-26', fromS: 'pm', toS: 'pm' }])), []);
  var empty = M.exportIssues([{ weekKey: '2026-12-28', days: M.emptyDays(), dates: ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'] }]);
  assertEq('soát: tuần chưa nhập → 1 dòng ghi khoảng ngày', [empty.length, empty[0].kind, empty[0].text.indexOf('28/12–31/12') === 0], [1, 'tuan-trong', true]);
  assertEq('soát: tuần chưa tạo', /chưa được tạo/.test(M.exportIssues([{ weekKey: '2026-12-28', days: null, missing: true }])[0].text), true);
})();

console.log(failures ? '\n' + failures + ' FAIL' : '\nTất cả PASS');
process.exit(failures ? 1 : 0);
