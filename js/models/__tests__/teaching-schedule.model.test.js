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

console.log(failures ? '\n' + failures + ' FAIL' : '\nTất cả PASS');
process.exit(failures ? 1 : 0);
