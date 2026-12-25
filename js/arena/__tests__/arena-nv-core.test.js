/* Test js/arena/arena-nv-core.js + data/nhiem-vu/chuong-1.json — chuỗi nhiệm vụ kể chuyện, lựa chọn, việc phụ.
   Chạy: node js/arena/__tests__/arena-nv-core.test.js — hàm thuần, không gọi mạng. */
var path = require('path'), fs = require('fs');
var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
require(path.join(__dirname, '..', 'arena-ban-core.js'));
require(path.join(__dirname, '..', 'arena-nv-core.js'));
var N = globalThis.EduArenaNvCore, BC = globalThis.EduArenaBanCore;
var D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'data', 'nhiem-vu', 'chuong-1.json'), 'utf8'));
var SAN = fs.readFileSync(path.join(__dirname, '..', 'arena-san.js'), 'utf8');

assertEq('dữ liệu chương 1 hợp lệ: lệnh biết, có lời đáp, không dấu chấm than, không emoji', N.kiem(D), []);
var aiCo = (SAN.match(/\{ id: '([a-z0-9]+)'/g) || []).map(function (s) { return s.slice(7, -1); });
var nguoi = Object.keys(D.buoc).map(function (k) { return D.buoc[k].ai; }).concat(Object.keys(D.phu).map(function (k) { return D.phu[k].ai; })).concat(Object.keys(D.lich.chieu));
assertEq('mọi người kể chuyện đều có thật trong sân (arena-san.js)', nguoi.filter(function (a) { return aiCo.indexOf(a) < 0; }), []);
var p = { games: 0 };
var buocBC = [];
for (var g = 0; g <= 3; g++) { p.games = g; buocBC.push(BC.nhiemVu(p, null, {}).id); }
p.sanDi = { tv: 1, tt: 1 }; buocBC.push(BC.nhiemVu(p, null, {}).id);
assertEq('mỗi việc chính đầu tiên (BC.nhiemVu) đều có lời kể', buocBC.filter(function (id) { return !D.buoc[id]; }), []);
var k = N.ke(D, { id: 'tin1' }, {});
assertEq('việc đầu: thầy Tin học kể, có "Em vào luyện ngay" và "Thầy kể thêm"', [k.ai, k.chon.map(function (c) { return c[1]; }).join()], ['thay', 'di,them']);
var hs = {};
assertEq('lựa chọn ghi vào hồ sơ', [N.ghi(hs, 'ghi:on:it'), hs.nv.chon.on], ['on:it', 'it']);
assertEq('lựa chọn đổi lời cô thủ thư ở bước ôn', /ít mà chắc/.test(N.ke(D, { id: 'on' }, hs).chu), true);
assertEq('không có bước lạ → null', N.ke(D, { id: 'xong' }, hs), null);
var mo = function (ph) { return ph === 'tin'; };
assertEq('việc phụ: thầy Tin học giao Sửa máy hỏng khi phòng Tin mở; cô thủ thư chưa giao khi Thư viện còn khoá', [N.phuCua(D, hs, 'thay', mo).id, N.phuCua(D, hs, 'tt1', mo)], ['may', null]);
N.nhan(hs, 'may');
assertEq('nhận việc → đang làm', N.dangLam(hs, 'may'), true);
hs.coins = 10;
assertEq('xong việc phụ: thưởng 5 xu một lần, lần sau 0', [N.xong(hs, 'may', D), N.xong(hs, 'may', D), hs.coins], [5, 0, 15]);
assertEq('xong rồi thì không giao lại', N.phuCua(D, hs, 'thay', mo), null);
assertEq('máy hỏng có 3 câu phần cứng, mỗi câu có lời giải', D.phu.may.cau.length === 3 && D.phu.may.cau.every(function (q) { return q.giai; }), true);
assertEq('lịch buổi chiều có chỗ cho thầy Tin, buổi lạ thì rỗng', [Array.isArray(N.lich(D, 'chieu').thay), N.lich(D, 'xyz')], [true, {}]);
// G7: thầy cô đi lại theo đường của mặt bằng
require(path.join(__dirname, '..', 'san3d', 's3-mat-bang.js'));
var MB = globalThis.EduMatBang, DL = N.diLai(D);
assertEq('đi lại: mỗi người là thầy cô có trong sân, mỗi chỗ là nút của mặt bằng', Object.keys(DL).every(function (id) { return aiCo.indexOf(id) >= 0 && DL[id].every(function (n) { return !!MB.NUT[n]; }); }), true);
assertEq('đi lại: không ai đi vào trong phòng hay ra khu sau (chỉ sân, bậc, hiên)', Object.keys(DL).every(function (id) { return DL[id].every(function (n) { return !/^(trong_|cua_|loi|sau)/.test(n); }); }), true);
assertEq('đi lại: dữ liệu lạ thì báo lỗi, khoá ghi bỏ qua', [N.kiem({ diLai: { thay: [1] } }).length > 0, Object.keys(N.diLai({ diLai: { ghi: 'x', a: ['coDo'] } }))], [true, ['a']]);
console.log(failures ? failures + ' FAIL' : 'ALL PASS');
process.exitCode = failures ? 1 : 0;
