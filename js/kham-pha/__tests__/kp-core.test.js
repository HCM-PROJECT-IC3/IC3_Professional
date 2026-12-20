/* Test js/kham-pha/kp-core.js — Khám phá máy tính: chặng, linh kiện kéo ra theo cuộn, đường đi phím A, chấm câu.
   Chạy: node js/kham-pha/__tests__/kp-core.test.js — hàm thuần, không gọi mạng. */
var path = require('path');
var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
require(path.join(__dirname, '..', 'kp-core.js'));
var C3 = require(path.join(__dirname, '..', '..', 'canh3d.js'));
var K = globalThis.EduKhamPha;
var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;

assertEq('16 chặng, id không trùng', [K.CHUONG.length, new Set(K.CHUONG.map(function (c) { return c.id; })).size], [16, 16]);
assertEq('3 chặng mới nằm trước Tự kiểm tra', K.CHUONG.slice(12).map(function (c) { return c.id; }), ['pctang', 'laptop', 'thaolap', 'kiemtra']);
assertEq('chặng nào cũng có tên, lời kể, camera 5 số', K.CHUONG.every(function (c) { return c.ten && c.chu && c.cam.length === 5 && c.cam.every(Number.isFinite); }), true);
assertEq('lời kể không emoji, không "!", không gạch dài', K.CHUONG.every(function (c) { return !EMOJI.test(c.ten + c.chu) && !/[!—]/.test(c.ten + c.chu); }), true);
var chu = K.CHUONG.map(function (c) { return c.ten + " " + c.chu; }).join(' ');
assertEq('nói đủ các bộ phận và khái niệm kiến trúc', ['CPU', 'RAM', 'SSD', 'HDD', 'bus', 'ROM', 'BIOS', 'GHz', 'Von Neumann', 'ALU', 'CU', 'Thanh ghi', 'Lấy lệnh', 'Giải mã', 'Thực hiện', 'thiết bị vào', 'thiết bị ra', 'tầng', 'Laptop', 'bản lề', 'hàn chết', 'rút cáp pin'].filter(function (x) { return chu.indexOf(x) < 0; }), []);

// Linh kiện kéo ra theo cuộn
assertEq('nắp hông: chưa tháo ở chặng 1, tháo hẳn từ chặng 2 trở đi', [K.lech('nap', 1).u, K.lech('nap', 2).u, K.lech('nap', 12).u], [0, 1, 1]);
assertEq('tản nhiệt: chỉ nhấc ra quanh chặng CPU (4) rồi đặt lại', [K.lech('tan', 3).u, K.lech('tan', 4).u, K.lech('tan', 4.3).u, K.lech('tan', 5).u], [0, 1, 1, 0]);
assertEq('RAM kéo ra đúng ở chặng RAM (5)', [K.lech('ram', 4).u, K.lech('ram', 5).u, K.lech('ram', 6).u], [0, 1, 0]);
assertEq('linh kiện lạ: không lệch', K.lech('xyz', 5), { v: [0, 0, 0], u: 0 });
var muot = true;
for (var f = 0; f < 15; f += 0.01) { ['gpu', 'tang1', 'lt-man'].forEach(function (t) { if (Math.abs(K.lech(t, f + 0.01).u - K.lech(t, f).u) > 0.05) muot = false; }); }
assertEq('linh kiện ra vào liền mạch, không nhảy cóc', muot, true);
assertEq('PC tách tầng ở chặng 12 rồi ghép lại, tầng lồng nhau', [K.lech('tang1', 11).u, K.lech('tang2', 12).u, K.lech('tang3', 12).u, K.lech('tang1', 13).u], [0, 1, 1, 0]);
assertEq('laptop: tách tầng theo chiều đứng ở chặng 13, 14, ghép lại trước Tự kiểm tra', [K.lech('lt-bo', 12).u, K.lech('lt-man', 13).u, K.lech('lt-phim', 14).u, K.lech('lt-khung', 15).u, K.lech('lt-phim', 13).v[1] > K.lech('lt-khung', 13).v[1]], [0, 1, 1, 0, true]);
assertEq('sơ đồ: khối hiện dần ở chặng kiến trúc, bên trong CPU hiện ở chặng chu trình', [K.hien('vao', 7), K.hien('vao', 8), K.hien('alu', 8), K.hien('alu', 9)], [0, 1, 0, 1]);

// Đường đi phím A
var d0 = K.duong(10), d1 = K.duong(10.9), dg = K.duong(10.45);
assertEq('phím A: bắt đầu ở bàn phím, kết thúc ở màn hình', [d0.ten, d1.ten, d0.p, d1.p], ['Bàn phím', 'Màn hình', K.DUONG[0].p, K.DUONG[K.DUONG.length - 1].p]);
assertEq('phím A: giữa đường đi qua CPU / RAM', ['CPU', 'RAM'].indexOf(dg.ten) >= 0, true);
assertEq('chấm cam chỉ hiện quanh chặng 10, 11', [K.duong(9).hien, K.duong(10.2).hien, K.duong(12).hien], [false, true, false]);

// Nắp hông, nguồn điện, gõ chữ
assertEq('nắp hông: trượt về sau trước, nhấc ra sau, chặng 3 thì mờ hẳn', [K.napHong(1).x, K.napHong(1).mo, K.napHong(1.5).x < 0, K.napHong(1.5).z, K.napHong(2).mo], [0, 1, true, 0, 0].map(function (v, i) { return i === 0 ? K.napHong(0).x : v; }));
assertEq('máy tắt trong lúc mở nắp và xem linh kiện, bật lại trước chặng phím A', [K.coDien(0), K.coDien(1), K.coDien(1.4), K.coDien(5), K.coDien(8), K.coDien(10)], [true, true, false, false, false, true]);
var tatTruoc = true;
for (var g = 0; g < 9; g += 0.01) { if (K.lech('nap', g).u > 0.15 && K.coDien(g)) tatTruoc = false; }
assertEq('an toàn điện: nắp hông chỉ mở khi máy đã tắt', tatTruoc, true);
assertEq('gõ chữ: thêm, xóa, giữ 12 ký tự cuối, bỏ qua phím chức năng', [K.goChu('ca', 'n'), K.goChu('ca', 'Backspace'), K.goChu('', 'Backspace'), K.goChu('a', 'Shift'), K.goChu('abcdefghijkl', 'm'), K.goChu('b', 'ạ')], ['can', 'c', '', 'a', 'bcdefghijklm', 'bạ']);
assertEq('ruột thân máy: không vẽ khi nắp còn đóng, vẽ ở các chặng nhìn vào trong', [0, 1, 1.5, 5, 7, 8, 10, 12, 13, 15].map(function (x) { return K.thayRuot('pc', x); }), [false, false, true, true, true, false, true, true, false, true]);
assertEq('ruột laptop chỉ vẽ khi tách tầng, lúc khác dùng khối lấp khe', [0, 13, 14, 15].map(function (x) { return [K.thayRuot('lt', x), K.thayRuot('lt-dong', x)]; }), [[false, true], [true, false], [true, false], [false, true]]);

// Bỏ vẽ vật ngoài tầm nhìn (js/canh3d.js): camera ở (0, 100, 1000) nhìn thẳng, khung 1366 x 650
var kh = { P: 820, trai: 847, phai: 519, tren: 338, duoi: 312 }, cam = [0, 100, 1000, 0, 0];
assertEq('lọc vật: trước mặt thì vẽ; sau lưng, quá trái, quá phải, quá cao thì bỏ', [[0, -100, 0, 50], [0, -100, 1200, 50], [-1500, -100, 0, 50], [1000, -100, 0, 50], [0, -900, 0, 50]].map(function (c) { return C3.trongKhung(c, 0, cam, kh); }), [true, false, false, false, false]);
assertEq('lọc vật: vật lớn hoặc đang dời chỗ ở sát mép vẫn vẽ; quay camera sang phải thì thấy vật bên phải', [C3.trongKhung([1000, -100, 0, 500], 0, cam, kh), C3.trongKhung([1000, -100, 0, 50], 420, cam, kh), C3.trongKhung([1000, -100, 0, 50], 0, [0, 100, 1000, 40, 0], kh)], [true, true, true]);

// Tự kiểm tra
assertEq('6 câu, đáp án nằm trong lựa chọn', K.CAU.length === 6 && K.CAU.every(function (q) { return q.dung >= 0 && q.dung < q.chon.length && q.giai; }), true);
assertEq('chấm: RAM là nơi mất dữ liệu khi tắt máy', [K.cham(0, 0).dung, K.cham(0, 1).dung, K.cham(0, '0').dung], [true, false, true]);
assertEq('chấm: laptop rút cáp pin trước, CPU laptop hàn chết', [K.cham(4, 1).dung, K.cham(5, 0).dung, K.cham(5, 1).dung], [true, true, false]);
assertEq('chấm: ALU tính toán; câu không có thì null', [K.cham(1, 1).dapAn, K.cham(9, 0)], ['Khối số học và logic (ALU)', null]);

console.log(failures ? '\n' + failures + ' FAIL' : '\nTất cả PASS');
process.exit(failures ? 1 : 0);
