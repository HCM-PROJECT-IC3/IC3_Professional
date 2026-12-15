/* Test js/tai-lieu-progress.js — bài đã/đang/sắp học theo sổ lớp lưu trên máy.
   Chạy: node js/__tests__/tai-lieu-progress.test.js — dữ liệu giả, không gọi mạng. */
var path = require('path');

var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}

require(path.join(__dirname, '..', 'so-lop', 'so-lop-core.js'));
require(path.join(__dirname, '..', 'tai-lieu-progress.js'));
var P = globalThis.EduSlideProgress;

/** Sổ lớp kiểu FORM QUẢN LÝ LỚP → CSV. sess = [[ngày, bài, xong]] */
function csv(school, cls, gv, sess) {
  var q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
  var lines = [
    ['TRƯỜNG', school], ['LỚP:', cls], ['SĨ SỐ:', '2'], [],
    ['MÃ SỐ HS', 'HỌ & TÊN', '', '', 'TIẾT'].concat(sess.map(function (s, i) { return String(i + 1); })),
    ['', '', '', '', 'THỨ'].concat(sess.map(function () { return ''; })),
    ['', '', '', '', 'NGÀY'].concat(sess.map(function (s) { return s[0]; })),
    ['', '', '', '', 'TÊN GV ' + gv],
    ['', '', '', '', 'BÀI DẠY'].concat(sess.map(function (s) { return s[1]; })),
    ['', '', '', '', 'ĐÃ HOÀN THÀNH'].concat(sess.map(function (s) { return s[2] ? 'TRUE' : 'FALSE'; })),
    ['IC3 - 1', 'An'],
  ];
  return lines.map(function (r) { return r.map(q).join(','); }).join('\n');
}

assertEq('khối → khoá slide', ['3.5', '4/11', '5A2', '6A2', '7.1', '8A3', '9A1', ''].map(P.courseOf), ['Spark_LV1', 'Spark_LV2', 'Spark_LV3', 'IC3_LV1', 'IC3_LV2', 'IC3_LV3', '', '']);

var now = new Date(2026, 11, 15, 9, 0); // Thứ 3 15/12/2026
var L = globalThis.EduSoLop;
var c1 = L.parseClass(L.parseCSV(csv('TiH Phong Phú 2', '5.3', 'Nguyễn Hoài Bảo', [
  ['01.12', 'Bài 12', true], ['08.12', 'Bài 13', true], ['15.12', 'Bài 14', false], ['22.12', 'Bài 15', false]])));
var p1 = P.classProgress(c1, now);
assertEq('hôm nay có tiết: đang học Bài 14, vừa học 13, tiếp theo 15', [p1.prev, p1.cur, p1.next, p1.today], [[13], [14], [15], true]);
assertEq('nhãn thời điểm hôm nay', P.whenText(p1), 'Hôm nay');

var c2 = L.parseClass(L.parseCSV(csv('TiH Phong Phú 2', '3.5', 'Nguyễn Hoài Bảo', [
  ['09.12', 'Bài 4', true], ['', '', false], ['', '', false]])));
var p2 = P.classProgress(c2, now);
assertEq('điều phối chưa xếp bài: đoán bài kế (5) và bài sau (6)', [p2.prev, p2.cur, p2.next, p2.guess], [[4], [5], [6], true]);

var c3 = L.parseClass(L.parseCSV(csv('THCS Lương Thế Vinh', '6A2', 'Trần Văn B', [
  ['10.12', 'Bài 4-5', true], ['17.12', 'Bài 6', false], ['', 'Ôn tập CĐ1', false]])));
var p3 = P.classProgress(c3, now);
assertEq('buổi sắp tới Thứ 5 17/12: Bài 6, vừa học 4–5; tiết sau là Ôn tập → đoán Bài 7', [p3.prev, p3.cur, p3.next, P.whenText(p3)], [[4, 5], [6], [7], 'Thứ 5 17/12']);

var store = {
  me: 'Nguyễn Hoài Bảo',
  mine: { 'b|3': true },
  cache: {
    'a|1': { at: 1, csv: csv('TiH Phong Phú 2', '5.3', 'Nguyễn Hoài Bảo', [['01.12', 'Bài 12', true], ['08.12', 'Bài 13', true], ['15.12', 'Bài 14', false], ['22.12', 'Bài 15', false]]) },
    'a|2': { at: 2, csv: csv('TiH Phong Phú 2', '5.4', 'Nguyễn Hoài Bảo', [['10.12', 'Bài 13', true], ['17.12', 'Bài 14', false]]) },
    'b|3': { at: 3, csv: csv('THCS Lương Thế Vinh', '6A2', 'Trần Văn B', [['10.12', 'Bài 4-5', true], ['17.12', 'Bài 6', false]]) },
    'b|4': { at: 4, csv: csv('THCS Lương Thế Vinh', '6A3', 'Trần Văn B', [['10.12', 'Bài 4', true], ['17.12', 'Bài 5', false]]) },
  },
};
var r = P.build(store, { now: now });
assertEq('chỉ lớp của tôi (tên GV trên Sheet hoặc gắn sao), xếp theo khoá', Object.keys(r.courses).sort(), ['IC3_LV1', 'Spark_LV3']);
assertEq('lớp hôm nay lên trước', r.courses.Spark_LV3.classes.map(function (c) { return c.name + ':' + c.when; }), ['5.3:Hôm nay', '5.4:Thứ 5 17/12']);
var m = r.courses.Spark_LV3.marks;
assertEq('Bài 14: đang học ở 2 lớp; Bài 13: đã học; Bài 15: sắp học', [m[14].now, m[13].done, m[15].soon], [['5.3', '5.4'], ['5.3', '5.4'], ['5.3', '5.4']]);
assertEq('6A3 (không gắn sao, GV khác) bị bỏ', r.courses.IC3_LV1.classes.map(function (c) { return c.name; }), ['6A2']);
assertEq('không có sổ trên máy → rỗng', P.build({}, { now: now }).courses, {});

console.log(failures ? '\n' + failures + ' FAIL' : '\nTất cả PASS');
process.exit(failures ? 1 : 0);
