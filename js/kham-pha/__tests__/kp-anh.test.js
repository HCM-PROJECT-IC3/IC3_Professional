/* Test js/kham-pha/kp-anh.js: ảnh chụp thật và hướng dẫn tháo lắp PC, laptop.
   Chạy: node js/kham-pha/__tests__/kp-anh.test.js (đọc file ảnh trong img/kham-pha, không gọi mạng). */
var path = require('path');
var fs = require('fs');
var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
require(path.join(__dirname, '..', 'kp-anh.js'));
var A = globalThis.EduKhamPhaAnh;
var ROOT = path.join(__dirname, '..', '..', '..');
var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;
var ids = Object.keys(A.ANH);

// Kích thước ghi trong bảng phải đúng kích thước thật của file WebP (VP8 / VP8L / VP8X)
function coWebp(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  var t = buf.toString('ascii', 12, 16);
  if (t === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { var b = buf.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
  if (t === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  return null;
}
var sai = ids.filter(function (id) {
  var f = path.join(ROOT, A.src(id));
  if (!fs.existsSync(f)) return true;
  var c = coWebp(fs.readFileSync(f));
  return !c || c[0] !== A.ANH[id].w || c[1] !== A.ANH[id].h;
});
assertEq('mọi ảnh có file WebP trong img/kham-pha, đúng kích thước ghi trong bảng', sai, []);
var nang = ids.filter(function (id) { return fs.statSync(path.join(ROOT, A.src(id))).size > 250 * 1024; });
assertEq('mỗi ảnh dưới 250 KB (máy phòng máy, mạng trường yếu)', nang, []);
var tong = ids.reduce(function (s, id) { return s + fs.statSync(path.join(ROOT, A.src(id))).size; }, 0);
assertEq('tổng dung lượng ảnh dưới 2,5 MB', tong < 2.5 * 1024 * 1024, true);
var thua = fs.readdirSync(path.join(ROOT, 'img', 'kham-pha')).filter(function (f) { return ids.indexOf(f.replace(/\.webp$/, '')) < 0; });
assertEq('không có file ảnh thừa (không ai dùng)', thua, []);

// Ghi công: giấy phép mở, có tác giả, có link trang gốc trên Wikimedia Commons
var GP = /^(CC0|CC BY(-SA)? \d\.\d( AT)?)$/;
assertEq('ảnh nào cũng có tác giả, giấy phép mở, link Commons và link giấy phép', ids.filter(function (id) {
  var a = A.ANH[id];
  return !a.tg || !GP.test(a.gp) || !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(a.nguon) || !/^https:\/\/creativecommons\.org\//.test(a.gpUrl);
}), []);
assertEq('dòng ghi công nêu tác giả, giấy phép, nguồn', A.ghiCong('pc-bo'), 'Ảnh: PantheraLeo1359531, CC BY 4.0, Wikimedia Commons (đã thu nhỏ)');

// Hướng dẫn tháo lắp
assertEq('có hướng dẫn PC và laptop', Object.keys(A.HUONG_DAN), ['pc', 'laptop']);
var buoc = A.HUONG_DAN.pc.buoc.concat(A.HUONG_DAN.laptop.buoc);
assertEq('PC ít nhất 10 bước, laptop ít nhất 6 bước', [A.HUONG_DAN.pc.buoc.length >= 10, A.HUONG_DAN.laptop.buoc.length >= 6], [true, true]);
assertEq('bước nào cũng có tên, lời hướng dẫn và ảnh có trong bảng', buoc.filter(function (b) { return !b.ten || !b.chu || !A.ANH[b.anh]; }).map(function (b) { return b.ten; }), []);
assertEq('số chú thích nằm trong ảnh (0 đến 100%), có tên', buoc.filter(function (b) {
  return (b.diem || []).some(function (d) { return !(d[0] > 0 && d[0] < 100 && d[1] > 0 && d[1] < 100 && d[2]); });
}).map(function (b) { return b.ten; }), []);
var chu = buoc.map(function (b) { return [b.ten, b.chu].concat(b.y || [], (b.diem || []).map(function (d) { return d[2]; })).join(' '); }).join(' ');
assertEq('chữ không emoji, không "!", không gạch dài', [EMOJI.test(chu), /[!—]/.test(chu)], [false, false]);
assertEq('nói đủ ý an toàn và thứ tự tháo lắp', ['rút dây nguồn', 'chống tĩnh điện', 'cáp pin', 'keo tản nhiệt', 'Tháo thì ngược lại', 'cọc đỡ', 'khe PCIe x16', 'SO-DIMM', 'hàn chết'].filter(function (x) { return chu.indexOf(x) < 0; }), []);
var dung = {}; buoc.forEach(function (b) { dung[b.anh] = 1; });
assertEq('ảnh nào cũng được dùng trong hướng dẫn', ids.filter(function (id) { return !dung[id]; }), []);
assertEq('ảnh nhỏ trên thẻ chặng đều có bước hướng dẫn tương ứng', Object.keys(A.THE_ANH).filter(function (k) { return !dung[A.THE_ANH[k]]; }), []);

console.log(failures ? '\n' + failures + ' FAIL' : '\nTất cả PASS');
process.exit(failures ? 1 : 0);
