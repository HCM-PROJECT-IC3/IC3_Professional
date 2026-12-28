/* Test js/arena/arena-doi-song-core.js — đường đi trên sân, luật ô ăn quan, mạch chuyện của Mia.
   Chạy: node js/arena/__tests__/arena-doi-song-core.test.js — hàm thuần, không gọi mạng. */
var path = require('path'), fs = require('fs');
var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
require(path.join(__dirname, '..', 'arena-doi-song-core.js'));
var D = globalThis.EduArenaDoiSongCore, O = D.OAQ;
var SAN = fs.readFileSync(path.join(__dirname, '..', 'arena-san.js'), 'utf8');
var hat = 7, rng = function () { hat = (hat * 16807) % 2147483647; return hat / 2147483647; };

// ── đường đi: 600 cặp điểm bất kỳ, không đoạn nào cắt vật cản, đi đúng đầu cuối ──
['san', 'cong'].forEach(function (khu) {
  var hong = 0, dau = 0;
  for (var i = 0; i < 600; i++) {
    var a = D.choTrong(khu, [], rng), b = D.choTrong(khu, [a], rng, a); if (!b) { hong++; continue; }
    var d = D.duong(khu, a, b);
    for (var k = 1; k < d.length; k++) if (D.cat(khu, d[k - 1], d[k])) { hong++; break; }
    if (d[0] !== a || d[d.length - 1] !== b) dau++;
  }
  assertEq(khu + ': đi vòng qua khung thành, rào, lưới, bồn cây', [hong, dau], [0, 0]);
});
var v0 = D.vong([500, 380], 0), v1 = D.vong([500, 380], D.CHU_VI);
assertEq('rồng rắn: đi hết một vòng thì về chỗ cũ', Math.hypot(v0[0] - v1[0], v0[1] - v1[1]) < .5, true);

// ── ô ăn quan ──
var tong = function (b) { var s = b.an[0] + b.an[1]; for (var o = 0; o < 12; o++) s += O.diem(b, o); return s; };
assertEq('bàn mới: 70 điểm, em đi trước, 5 ô bốc được', [tong(O.moi()), O.moi().luot, O.duoc(O.moi()).length], [70, 0, 5]);
var r = O.rai(O.moi(), 3, 1);
assertEq('rải 5 quân từ ô 3 sang phải: qua ô quan 6 tới ô 8, bốc tiếp ô 9', [r.buoc[0], r.buoc[1].o, r.buoc[5].o, r.buoc[6]], [{ loai: 'boc', o: 3, dan: 5 }, 4, 8, { loai: 'boc', o: 9, dan: 5 }]);
var b = O.moi(); b.dan = [0, 1, 0, 4, 0, 3, 0, 5, 5, 5, 5, 5];
r = O.rai(b, 1, 1);
assertEq('rải 1 quân vào ô 2, ô 3 còn quân thì bốc rải tiếp', [r.buoc[1].o, r.buoc[2].loai, r.buoc[2].o], [2, 'boc', 3]);
b = O.moi(); b.dan = [0, 1, 0, 0, 4, 0, 0, 5, 5, 5, 5, 5];
r = O.rai(b, 1, 1);
assertEq('ô kế trống, ô sau có quân: ăn 4, cách một ô trống nữa ăn luôn quan', [r.an, r.ban.an, r.ban.quan[6]], [14, [14, 0], 0]);
b = O.moi(); b.dan = [0, 0, 0, 1, 0, 0, 0, 5, 5, 5, 5, 5];
r = O.rai(b, 3, 1);
assertEq('ô kế trống, ô sau là ô quan còn quan: ăn quan 10 điểm', [r.an, r.ban.quan[6], r.ban.luot], [10, 0, 1]);
b = O.moi(); b.dan = [0, 5, 5, 5, 5, 1, 0, 5, 5, 5, 5, 5]; b.dan[4] = 1; b.dan[5] = 0;
r = O.rai(b, 4, 1);
assertEq('quân cuối dừng trước ô quan: hết lượt, không ăn', [r.an, r.buoc.length, r.ban.luot], [0, 2, 1]);
b = O.moi(); b.dan = [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]; b.luot = 1; b.an = [20, 9];
r = O.rai(b, 7, 1);
assertEq('tới lượt em mà năm ô trống: bỏ ra 5 quân, mỗi ô một quân', [r.ban.an[0], r.ban.dan.slice(1, 6), r.buoc[r.buoc.length - 1].loai], [15, [1, 1, 1, 1, 1], 'vay']);
var ketThuc = 0, sai = 0, thang = [0, 0], dai = 0;
for (var t = 0; t < 300; t++) {
  var x = O.moi(), n = 0;
  while (!x.het && n < 400) { var m = O.may(x, rng); if (!m) break; x = O.rai(x, m.o, m.c).ban; n++; if (tong(x) !== 70 && !x.het) sai++; }
  if (x.het) ketThuc++; if (x.an[0] + x.an[1] !== 70) sai++; if (x.an[0] > x.an[1]) thang[0]++; else if (x.an[0] < x.an[1]) thang[1]++; dai += n;
}
assertEq('300 ván máy đấu máy: ván nào cũng kết thúc, không mất hay thừa quân', [ketThuc, sai], [300, 0]);
assertEq('hai bên đều thắng được', thang[0] > 60 && thang[1] > 60, true);
console.log('      trung bình ' + (dai / 300).toFixed(1) + ' lượt một ván');
var ks = O.ketSom(O.moi()); assertEq('kết ván sớm: quân dân bên nào bên đó thu', [ks.het, ks.an], [true, [25, 25]]);

// ── chuyện ──
assertEq('dữ liệu chuyện hợp lệ', D.kiem(), []);
var co = (SAN.match(/\{ id: '([a-z0-9]+)'/g) || []).map(function (s) { return s.slice(7, -1); });
assertEq('ai trong chuyện cũng có thật trên sân', D.CHUYEN.reduce(function (a, c) { return a.concat(c.buoc.map(function (b2) { return b2.ai; })); }, []).filter(function (a) { return a && co.indexOf(a) < 0; }), []);
var p = { coins: 0 };
assertEq('mở đầu: gặp Mia', [D.nay(p, 'a').c.id, D.nay(p, 'a').buoc.ai], ['chao', 'mia']);
D.tien(p, 'a'); var x1 = D.tien(p, 'a');
assertEq('xong chuyện 1: được bưu thiếp và 5 xu', [x1.xongChuyen, x1.the.id, p.coins, p.ds.the], [true, 'chao', 5, ['chao']]);
D.tien(p, 'a'); D.tien(p, 'a');
assertEq('mỗi ngày hai chuyện: chuyện thứ ba để mai', [D.nay(p, 'a').nghi, D.tien(p, 'a'), D.nay(p, 'b').nghi, D.nay(p, 'b').c.id], [true, null, false, 'oaq']);
D.tien(p, 'b'); D.tien(p, 'b'); D.tien(p, 'b');
var ds = [1, 2, 3, 4, 5, 6].map(function () { return D.dem(p, 'b'); });
assertEq('nhặt rác đếm đủ 6', [ds[0].du, ds[5].du, ds[5].co], [false, true, 6]);
for (var g = 0; g < 40; g++) D.tien(p, 'ngày' + g);
assertEq('kể hết 8 chuyện: đủ 8 tấm, 40 xu, không còn việc', [p.ds.the.length, p.coins, D.nay(p, 'z').c], [8, 40, null]);
assertEq('hồ sơ hỏng vẫn chạy', D.nay({ ds: { the: ['la', 'chao', 'chao'], b: -3 } }, 'a').c.id, 'trong');
var q = {}; assertEq('ô ăn quan: mỗi ngày một ván có xu', [D.oaqXu(q, 'a'), D.oaqXu(q, 'a'), D.oaqXu(q, 'b')], [5, 0, 5]);

console.log(failures ? '\n' + failures + ' FAILED' : '\nALL PASS');
process.exit(failures ? 1 : 0);
