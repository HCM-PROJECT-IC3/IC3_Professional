/* Test js/arena/arena-tq-core.js — Tham quan phòng (kể chuyện 3D theo cuộn): các chặng, camera chuyển êm, tự mở lần đầu.
   Chạy: node js/arena/__tests__/arena-tq-core.test.js — hàm thuần, không gọi mạng. */
var path = require('path');

var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}

require(path.join(__dirname, '..', 'arena-tq-core.js'));
var T = globalThis.EduArenaTqCore;
var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;

assertEq('4 phòng chức năng có tham quan', Object.keys(T.PHONG).sort(), ['lop', 'tin', 'tt', 'tv']);
Object.keys(T.PHONG).forEach(function (id) {
  var ds = T.chuong(id, {});
  assertEq(id + ': 4 đến 6 chặng', ds.length >= 4 && ds.length <= 6, true);
  assertEq(id + ': chặng nào cũng có tên ngắn trên nút (tối đa 12 ký tự), không trùng nhau', ds.every(function (c) { return c.nhan && c.nhan.length <= 12; }) && new Set(ds.map(function (c) { return c.nhan; })).size === ds.length, true);
  assertEq(id + ': chặng nào cũng có tên, lời kể, camera 5 số', ds.every(function (c) { return c.ten && c.chu && c.cam.length === 5 && c.cam.every(Number.isFinite); }), true);
  assertEq(id + ': lời kể không emoji, không dấu chấm than, không gạch dài', ds.every(function (c) { return !EMOJI.test(c.ten + c.chu) && !/[!—]/.test(c.ten + c.chu); }), true);
  assertEq(id + ': chặng cuối có nhóm "cho" (chỗ của em sáng lên)', ds[ds.length - 1].g, 'cho');
});

var tin = T.chuong('tin', { goal: 12, correct: 5 });
assertEq('phòng máy: có chặng phần cứng (thiết bị vào / ra)', /thiết bị ra/.test(tin[1].chu) && /thiết bị vào/.test(tin[1].chu), true);
assertEq('phòng máy: bảng ghi đúng việc hôm nay của em', /đúng 12 câu, em đã đúng 5 câu/.test(tin[3].chu), true);
assertEq('phòng máy: đã đúng quá mục tiêu thì chỉ ghi bằng mục tiêu', /em đã đúng 12 câu/.test(T.chuong('tin', { goal: 12, correct: 30 })[3].chu), true);
var khoa = T.chuong('tt', { khoa: true, moSau: 2, games: 1 });
assertEq('xem trước phòng chưa mở: chặng cuối nói còn bao nhiêu trận', khoa[khoa.length - 1].chu, 'Phòng Truyền thống mở khi em đã luyện 2 trận ở Phòng Tin học. Em đang có 1 trận.');
var tt = T.chuong('tt', { vung: [{ name: 'A', lead: 'Mở đầu.' }, { name: 'B' }, { name: 'C' }] });
assertEq('Phòng Truyền thống dùng đúng danh sách vùng được đưa vào', /qua 3 vùng.*từ A tới C/.test(tt[1].chu) && tt[2].ten === 'Vùng 1: A' && /^Mở đầu\. /.test(tt[2].chu), true);

// Camera
var ds = T.chuong('tin', {});
assertEq('camAt(0) = camera chặng đầu', T.camAt(ds, 0), ds[0].cam);
assertEq('camAt(cuối) = camera chặng cuối', T.camAt(ds, ds.length - 1), ds[ds.length - 1].cam);
assertEq('cuộn quá 2 đầu thì kẹp lại', [T.camAt(ds, -3), T.camAt(ds, 99)], [ds[0].cam, ds[ds.length - 1].cam]);
var giua = T.camAt(ds, 0.5), a = ds[0].cam, b = ds[1].cam;
assertEq('giữa 2 chặng: đúng trung điểm (smoothstep đối xứng)', giua.map(function (v, i) { return Math.abs(v - (a[i] + b[i]) / 2) < 1e-9; }).every(Boolean), true);
var gan = T.camAt(ds, 0.1);
assertEq('đầu đoạn đi chậm (đi được < 10% quãng đường ở 10% cuộn)', Math.abs(gan[2] - a[2]) < Math.abs(b[2] - a[2]) * 0.1, true);
var lienTuc = true;
for (var f = 0; f < ds.length - 1; f += 0.01) { var c1 = T.camAt(ds, f), c2 = T.camAt(ds, f + 0.01); if (c1.some(function (v, i) { return Math.abs(v - c2[i]) > 40; })) lienTuc = false; }
assertEq('camera đi liền mạch, không nhảy cóc khi cuộn từng chút', lienTuc, true);
assertEq('chuongAt làm tròn và kẹp', [T.chuongAt(6, 0.4), T.chuongAt(6, 0.6), T.chuongAt(6, -1), T.chuongAt(6, 12)], [0, 1, 0, 5]);

// Tự mở lần đầu
assertEq('lần đầu vào Phòng Tin học: tự mở tham quan', T.tuDong('tin', {}), true);
assertEq('đã xem rồi: vào thẳng', T.tuDong('tin', { tqXem: { tin: 1 } }), false);
assertEq('Lớp học không tự mở (vào theo mã của thầy cô)', T.tuDong('lop', {}), false);
assertEq('Bảng tin không có tham quan', T.tuDong('bt', {}), false);

// Đường máy quay Blender (data/may-quay-blender.json, scripts/blender/may-quay.py): đã xuất lại sau khi đổi góc máy chặng thì hai đầu mỗi đoạn mới khớp
var MQ = require(path.join(__dirname, '..', '..', '..', 'data', 'may-quay-blender.json'));
Object.keys(T.PHONG).forEach(function (id) {
  var ds = T.chuong(id, {}), dd = (MQ.phong || {})[id] || [], gan = function (a, b) { return a.every(function (v, k) { return Math.abs(v - b[k]) < 1; }); };
  assertEq(id + ': đường Blender đủ đoạn, hai đầu trùng góc máy chặng (lệch thì chạy lại may-quay.py)', dd.length === ds.length - 1 && dd.every(function (m, i) { return gan(m[0], ds[i].cam) && gan(m[m.length - 1], ds[i + 1].cam); }), true);
});

// Trình chiếu ảnh Tham quan trường (giai đoạn 5): chặng trong arena-san.js khớp chặng máy quay Blender, đủ ảnh scripts/blender/anh-giay.py chụp
var fs = require('fs'), GOC = path.join(__dirname, '..', '..', '..');
var CA = (/CHANG_ANH = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(GOC, 'js', 'arena', 'arena-san.js'), 'utf8')) || [, ''])[1].replace(/'/g, '').split(',').map(function (x) { return x.trim(); });
assertEq('trình chiếu ảnh: chặng trùng chuyến bay 3D', CA.join(), MQ.chuong.map(function (c) { return c.id; }).join());
assertEq('trình chiếu ảnh: đủ ảnh, mỗi ảnh dưới 40 KB (chạy lại anh-giay.py nếu thiếu)', CA.every(function (id) { var f = path.join(GOC, 'img', 'tham-quan', id + '.webp'); return fs.existsSync(f) && fs.statSync(f).size < 40960; }), true);

console.log(failures ? '\n' + failures + ' FAIL' : '\nTất cả PASS');
process.exit(failures ? 1 : 0);
