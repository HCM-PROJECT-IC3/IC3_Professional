/* Test nhận tên giáo viên khi nạp Excel (js/models/teacher-match.model.js). Tên dưới đây là tên giả.
   Chạy: node js/models/__tests__/teacher-match.model.test.js */
var path = require('path');
globalThis.window = globalThis;
require(path.join(__dirname, '..', 'teacher-match.model.js'));
var M = globalThis.EduModels.TeacherMatch;

var failures = 0;
function eq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + (pass ? '' : '  =>  ' + JSON.stringify(actual) + '  (cần ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}

var MAU = 'TÊN GV (Tên lót + Tên)';
var sheet = function (row) { return [['TRƯỜNG', 'TH Thử'], ['LỚP:', '3A1'], ['', '', '', '', 'NGÀY', '14/9/26'], row, ['IC3 - 1', 'Học Sinh Một', '', '', '', 'x']]; };
var ten = function (row) { return M.nameFromSheet(sheet(row)); };

eq('tên trong ô nhãn', ten(['TÊN GV Lê Minh Thử']), 'Lê Minh Thử');
eq('tên trong ô nhãn có ngoặc', ten(['', '', 'TÊN GV (Lê Minh Thử)']), 'Lê Minh Thử');
eq('nhãn để nguyên chữ mẫu: đọc các ô bên phải', ten(['', '', '', '', MAU, 'Minh Thử', 'Minh Thử']), 'Minh Thử');
eq('có tiết dạy thay: lấy người dạy nhiều tiết nhất', ten([MAU, 'Thanh Mẫu', 'Minh Thử', 'minh  thử']), 'Minh Thử');
eq('bỏ xưng hô, giữ họ Cổ', [ten([MAU, 'Cô Minh Thử']), ten([MAU, 'Cổ Minh Thử'])], ['Minh Thử', 'Cổ Minh Thử']);
eq('chưa điền gì thì rỗng', [ten([MAU, '', '']), ten([MAU, 'x', '12']), M.nameFromSheet([])], ['', '', '']);

var GV = [{ id: 'a', name: 'Lê Minh Thử' }, { id: 'b', name: 'Trần Thanh Mẫu' }, { id: 'c', name: 'Phạm Thanh Mẫu' }, { id: 'd', name: 'Võ Tuyết Nhi' }, { id: 'e', name: 'Võ Tuyết Nhị' }, { id: 'f' }];
var khop = function (t, ds) { var r = M.findTeacher(t, ds || GV); return [r.teacher && r.teacher.id, r.candidates.length]; };
eq('đủ họ tên', khop('Lê Minh Thử'), ['a', 1]);
eq('đủ họ tên, gõ không dấu', khop('le minh thu'), ['a', 1]);
eq('tên lót + tên', khop('Minh Thử'), ['a', 1]);
eq('hai người trùng tên lót + tên: không đoán', khop('Thanh Mẫu'), [null, 2]);
eq('đủ họ thì phân biệt được', khop('Trần Thanh Mẫu'), ['b', 1]);
eq('khác dấu là hai người', [khop('Tuyết Nhi'), khop('Tuyết Nhị'), khop('Tuyet Nhi')], [['d', 1], ['e', 1], [null, 2]]);
eq('chỉ một chữ tên thì không khớp', khop('Thử'), [null, 0]);
eq('không khớp giữa chừng một chữ', khop('inh Thử'), [null, 0]);
eq('hai tài khoản trùng cả họ tên: không đoán', khop('A B', [{ id: '1', name: 'A B' }, { id: '2', name: 'A B' }]), [null, 2]);
eq('rỗng', [khop(''), khop('Minh Thử', [])], [[null, 0], [null, 0]]);

console.log(failures ? failures + ' FAIL' : 'ALL PASS');
process.exit(failures ? 1 : 0);
