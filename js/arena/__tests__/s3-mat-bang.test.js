/* Test js/arena/san3d/s3-mat-bang.js — mặt bằng trường: khu, phòng, đồ thị đường đi, đổi toạ độ.
   Chạy: node js/arena/__tests__/s3-mat-bang.test.js — hàm thuần, không gọi mạng. */
var path = require('path');
var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
require(path.join(__dirname, '..', 'san3d', 's3-mat-bang.js'));
require(path.join(__dirname, '..', 'arena-ban-core.js'));
var M = globalThis.EduMatBang, BC = globalThis.EduArenaBanCore;

// Đổi toạ độ khớp s3-nen.js: S3.X = (x - 640) * .0266, S3.Z = (y - 300) * (y < 300 ? .045 : .085)
assertEq('tuNg: cửa Phòng Tin học trên tranh (412, 306) ra mét', M.tuNg(412, 306).map(function (v) { return +v.toFixed(3); }), [-6.065, 0.51]);
assertEq('veNg(tuNg(p)) = p, cả trên sân lẫn trong nhà', [[640, 380], [145, 306], [900, 200], [10, 120]].every(function (p) { var q = M.veNg.apply(null, M.tuNg(p[0], p[1])); return Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6; }), true);

// Phòng khớp dữ liệu trò chơi
['lop', 'tin', 'tv', 'tt', 'bt'].forEach(function (id) { assertEq(id + ': số trận để mở khớp EduArenaBanCore.PHONG', M.PHONG[id].mo, BC.PHONG[id].mo); });
assertEq('phòng nào cũng có tên, khung, cửa, lý do đặt ở đây', Object.keys(M.PHONG).every(function (id) { var p = M.PHONG[id]; return p.ten && p.hop.length === 4 && p.hop[0] < p.hop[2] && p.hop[1] < p.hop[3] && p.cua && Number.isFinite(p.cua.x) && p.ly && p.ly.length > 20; }), true);
assertEq('4 phòng trong dãy không chồng nhau, nằm giữa tường trước và tường sau', ['lop', 'tin', 'tv', 'tt'].every(function (a, i, ds) { var A = M.PHONG[a].hop; return A[1] === M.MOC.SAU && A[3] === M.MOC.TRUOC && ds.every(function (b, j) { var B = M.PHONG[b].hop; return j === i || A[2] <= B[0] || B[2] <= A[0]; }); }), true);
assertEq('cửa phòng nằm trên tường trước, trong bề rộng phòng', ['lop', 'tin', 'tv', 'tt'].every(function (id) { var p = M.PHONG[id]; return p.cua.z === M.MOC.TRUOC && p.cua.x > p.hop[0] && p.cua.x < p.hop[2]; }), true);
assertEq('cửa Phòng Tin học ngay trên chỗ đứng "Đến đây" của sân (x + 37 trên tranh)', Math.abs(M.tuNg(375 + 37, 306)[0] - M.PHONG.tin.cua.x) < .05, true);

// Đường đi
var mot = M.duong('cong', 'tin');
assertEq('cổng → Phòng Tin học: qua chân bậc, lên hiên, qua cửa rồi vào trong', mot && mot.nut.slice(-4), ['chan_tin', 'hien_tin', 'cua_tin', 'trong_tin']);
assertEq('mọi phòng tới được từ cổng', Object.keys(M.PHONG).every(function (id) { return !!M.duong('cong', id); }), true);
assertEq('mọi nút tới được từ cổng (đồ thị liền)', Object.keys(M.NUT).every(function (k) { return !!M.duong('cong', k); }), true);
var tt = M.duong('tin', 'tv');
assertEq('Tin học → Thư viện đi trên hiên có mái (không ra giữa sân)', tt.nut.filter(function (k) { return /^(san|cong|coDo)/.test(k); }), []);
assertEq('Tin học → Thư viện (trong phòng tới trong phòng) dưới 25 m', tt.dai < 25, true);
assertEq('khu sau chỉ vào được qua lối thông giữa', M.duong('cong', 'mang').nut.indexOf('loi') >= 0, true);
assertEq('đường không có cạnh nào xuyên tường dãy phòng (mỗi lần qua tường trước đều qua đúng cửa)', Object.keys(M.PHONG).every(function (id) {
  var d = M.duong('cong', id).diem; return d.every(function (p, i) { if (!i) return true; var q = d[i - 1], ngang = (q[1] - M.MOC.TRUOC) * (p[1] - M.MOC.TRUOC) < 0; return !ngang || Math.abs(q[0] - p[0]) < .01 || Math.abs(p[0]) < .01; });
}), true);
assertEq('đường ngắn nhất không dài hơn đường thẳng quá 2 lần (không vòng vèo)', Object.keys(M.PHONG).every(function (id) { var r = M.duong('cong', id), a = r.diem[0], b = r.diem[r.diem.length - 1]; return r.dai <= 2 * Math.hypot(a[0] - b[0], a[1] - b[1]) + 1; }), true);

// Thứ tự mở phòng theo hướng đi: phòng mở trước gần cổng hơn (trừ Lớp học: vào theo mã, không cần tìm)
var xa = function (id) { return M.duong('cong', 'cua_' + id).dai; };
var thuTu = Object.keys(M.PHONG).filter(function (id) { var p = M.PHONG[id]; return !p.ngoai && !p.du && !p.theoMa; }).sort(function (a, b) { return M.PHONG[a].mo - M.PHONG[b].mo; });
assertEq('phòng mở trước nằm gần cổng hơn (Tin học ≤ Thư viện ≤ Truyền thống)', thuTu.every(function (id, i) { return !i || xa(thuTu[i - 1]) <= xa(id) + .01; }), true);

// Khu
assertEq('khuCua: giữa sân / trên hiên / trong Thư viện / ngoài cổng', [M.khuCua(0, 5), M.khuCua(-5, -1), M.khuCua(7, -5), M.khuCua(0, 12)], ['san', 'hien', 'tv', 'pho']);
assertEq('ganNhat: đứng trước cửa Phòng Tin học thì nút gần nhất là chân bậc phòng đó', M.ganNhat(-6, .6), 'chan_tin');

// Chỗ đứng được (cảnh 3D) và đường từ một điểm
var MO = { lop: true, tin: true };
assertEq('diDuoc: giữa sân, trên hiên, lối đi trong Phòng Tin học đang mở', [M.diDuoc(0, 5, MO), M.diDuoc(-5, -1.2, MO), M.diDuoc(M.NUT.trong_tin[0], M.NUT.trong_tin[1], MO)], [true, true, true]);
assertEq('diDuoc: không xuyên tường trước, không vào phòng còn khoá, không đứng trên bàn máy', [M.diDuoc(-8, -2.4, MO), M.diDuoc(M.PHONG.tv.cua.x, -2.4, MO), M.diDuoc(M.NUT.trong_tv[0], -4, MO), M.diDuoc(M.PHONG.tin.tam - 1, -3.5, MO)], [false, false, false, false]);
assertEq('diDuoc: khung cửa phòng mở thì qua được', M.diDuoc(M.PHONG.tin.cua.x, -2.4, MO), true);
assertEq('diDuoc: mọi nút của phòng đang mở và của sân, hiên đều đứng được', Object.keys(M.NUT).filter(function (k) { return !/(tv|tt|mang|dt|sau|pho|cong|cua_tu|cua_bt)$/.test(k) && !/^(pho|cong|sau)$/.test(k); }).filter(function (k) { return !M.diDuoc(M.NUT[k][0], M.NUT[k][1], MO); }), []);
var ra = M.duongTu(M.NUT.trong_tin[0], M.NUT.trong_tin[1] - .3, 'trong_lop');
assertEq('duongTu: từ trong Phòng Tin học sang Lớp học ra qua cửa, đi hiên, vào cửa Lớp học', ra && ra.slice(1).map(function (p) { return Object.keys(M.NUT).find(function (k) { return M.NUT[k][0] === p[0] && M.NUT[k][1] === p[1]; }); }), ['trong_tin', 'cua_tin', 'hien_tin', 'hien_lop', 'cua_lop', 'trong_lop']);
var doan = function (d) { for (var i = 1; i < d.length; i++) for (var u = 0; u <= 1; u += .05) { var x = d[i - 1][0] + (d[i][0] - d[i - 1][0]) * u, z = d[i - 1][1] + (d[i][1] - d[i - 1][1]) * u; if (!M.diDuoc(x, z, MO)) return [x, z]; } return null; };
assertEq('duongTu: cả đường từ giữa sân vào Phòng Tin học đi được từng bước', doan(M.duongTu(2, 6, 'tin')), null);
assertEq('duongTu: cả đường từ trong Phòng Tin học sang Lớp học đi được từng bước', doan(ra), null);

// Bản vẽ
var s = M.svg({ dau: ['lop', 'tin'], noi: 'cong', di: mot.nut });
assertEq('svg: là ảnh SVG có đủ tên phòng, phòng chưa mở ghi còn khoá, có đường đi tô đậm', /^<svg/.test(s) && /Phòng Tin học/.test(s) && /Thư viện/.test(s) && /còn khoá/.test(s) && /stroke-width="3.5"/.test(s), true);
assertEq('svg: chữ không emoji', /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u.test(s), false);

console.log(failures ? '\n' + failures + ' FAIL' : '\nALL PASS');
process.exit(failures ? 1 : 0);
