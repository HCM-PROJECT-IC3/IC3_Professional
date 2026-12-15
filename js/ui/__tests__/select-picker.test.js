/* Test js/ui/select-picker.js — gom nhóm "A › B › tên", tìm không dấu.
   Chạy: node js/ui/__tests__/select-picker.test.js */
var path = require('path');
var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
require(path.join(__dirname, '..', 'select-picker.js'));
var M = globalThis.EduSelectPicker.model;
var opts = [
  { value: '', text: 'Tất cả' },
  { value: 'a', text: 'IC3 (GS6) › IC3 LV1 › Bài 1. Tìm hiểu phần cứng cơ bản của máy tính' },
  { value: 'b', text: 'IC3 (GS6) › IC3 LV1 › Bài 16. Các mạng truyền thông xã hội phổ biến' },
  { value: 'c', text: 'MOS › Word › Bài 2: Thao tác với văn bản' },
  { value: 'd', text: 'Spark (GS6) › Spark LV1 › Bài 12. Máy tính và sức khỏe' },
  { value: 'e', text: 'Đề tự soạn' },
];
var g = M(opts, '');
assertEq('nhóm theo tiền tố, dòng chỉ còn tên bài', g.map(function (x) { return [x.group, x.items.map(function (i) { return i.label; })]; }),
  [['', ['Tất cả', 'Đề tự soạn']], ['IC3 (GS6) › IC3 LV1', ['Bài 1. Tìm hiểu phần cứng cơ bản của máy tính', 'Bài 16. Các mạng truyền thông xã hội phổ biến']], ['MOS › Word', ['Bài 2: Thao tác với văn bản']], ['Spark (GS6) › Spark LV1', ['Bài 12. Máy tính và sức khỏe']]]);
assertEq('giữ chỉ số gốc để chọn đúng option', g[1].items.map(function (i) { return i.index; }), [1, 2]);
assertEq('tìm không dấu, nhiều từ, cả tên nhóm: "lv1 suc khoe"', M(opts, 'lv1 suc khoe').map(function (x) { return x.items.map(function (i) { return i.value; }); }), [['d']]);
assertEq('tìm "word" → MOS Word; bỏ "Tất cả" khi đang tìm', M(opts, 'word').map(function (x) { return x.items.map(function (i) { return i.value; }); }), [['c']]);
assertEq('tìm "de tu" → Đề tự soạn (đ → d)', M(opts, 'de tu').map(function (x) { return x.items.map(function (i) { return i.value; }); }), [['e']]);
assertEq('không khớp → rỗng', M(opts, 'xyz').length, 0);
console.log(failures ? '\n' + failures + ' FAIL' : '\nTất cả PASS');
process.exit(failures ? 1 : 0);
