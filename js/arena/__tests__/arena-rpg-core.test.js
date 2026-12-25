/* Test js/arena/arena-rpg-core.js — lớp nhập vai: kinh nghiệm, cấp, 7 nhánh kỹ năng IC3, phòng mở theo nhánh.
   Chạy: node js/arena/__tests__/arena-rpg-core.test.js — hàm thuần, không gọi mạng. */
var path = require('path');
var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
require(path.join(__dirname, '..', 'arena-quest-core.js'));
require(path.join(__dirname, '..', 'arena-rpg-core.js'));
var Q = globalThis.EduArenaQuestCore, R = globalThis.EduArenaRpgCore;
var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;

assertEq('ngưỡng cấp tăng dần: 0, 30, 90, 180, 300', [1, 2, 3, 4, 5].map(R.nguong), [0, 30, 90, 180, 300]);
assertEq('capOf: 0 → 1, 29 → 1, 30 → 2, 95 → 3, rất nhiều → tối đa', [R.capOf(0), R.capOf(29), R.capOf(30), R.capOf(95), R.capOf(1e9)], [1, 1, 2, 3, R.CAP_MAX]);

var moi = {};
var c0 = R.chiSo(moi);
assertEq('em mới: cấp 1, 0 kinh nghiệm, danh hiệu Học sinh mới, 7 nhánh bậc 0', [c0.cap, c0.xp, c0.danhHieu, c0.nhanh.length, c0.nhanh.every(function (n) { return n.bac === 0; })], [1, 0, 'Học sinh mới', 7, true]);
assertEq('7 nhánh đúng tên 7 vùng chủ đề IC3 (không có Trùm cuối)', c0.nhanh.map(function (n) { return n.ten; }), Q.REGIONS.filter(function (r) { return !r.final; }).map(function (r) { return r.name; }));
assertEq('em mới: hai phòng khu sau còn khoá', [c0.phong.mang.mo, c0.phong.dt.mo], [false, false]);

var r = R.cong(moi, 31);
assertEq('cộng 31 câu đúng: lên 1 cấp (1 → 2), lưu ở p.rpg.dung', [r.truoc, r.sau, r.lenCap, moi.rpg.dung], [1, 2, 1, 31]);
assertEq('cộng số âm / không phải số: không đổi', (R.cong(moi, -5), R.cong(moi, 'x'), moi.rpg.dung), 31);
var c1 = R.chiSo(moi);
assertEq('thanh kinh nghiệm: từ 30 tới 90, đã đi 1/60', [c1.tu, c1.den, +c1.phan.toFixed(4)], [30, 90, +(1 / 60).toFixed(4)]);

// Sao Hành trình: mỗi sao +10 kinh nghiệm và lên bậc nhánh của vùng đó
var p = { quest: Q.norm({}) };
var nutR3 = Q.nodesOf('r3'), nutR7 = Q.nodesOf('r7');
var m = Q.mapOf(p.quest, 'IC3 LV1');
nutR3.forEach(function (n) { m.s[n.id] = 3; });
var c2 = R.chiSo(p), r3 = c2.nhanh.find(function (n) { return n.id === 'r3'; });
assertEq('sao vùng 3 (' + nutR3.length * 3 + ' sao): nhánh Quản lý thông tin lên bậc, kinh nghiệm tính từ sao', [r3.sao, r3.bac >= 2, c2.xp], [nutR3.length * 3, true, 10 * nutR3.length * 3]);
assertEq('nhánh Quản lý thông tin bậc 2 mở Phòng Mạng máy tính; Phòng Điều tra vẫn khoá', [c2.phong.mang.mo, c2.phong.dt.mo], [true, false]);
var truoc = R.chiSo(p);
Q.mapOf(p.quest, 'Spark LV2').s[nutR7[0].id] = 3;
assertEq('3 sao vùng An toàn và bảo mật ở bản đồ khác cũng tính: mở Phòng Điều tra', [R.chiSo(p).phong.dt.mo, R.moiMo(truoc, R.chiSo(p))], [true, ['dt']]);
assertEq('cong() báo phòng vừa mở khi câu đúng làm lên bậc? (không: bậc nhánh chỉ theo sao)', R.cong(p, 5).moi, []);

var pm = { quest: Q.norm({}) }; Q.mapOf(pm.quest, 'IC3 LV1'); Q.mapOf(pm.quest, 'IC3 LV2'); Q.mapOf(pm.quest, 'IC3 LV3'); pm.quest.mini['cyber-detective'] = 2;
assertEq('sao mini-game dùng chung mọi bản đồ: chỉ tính một lần dù có 3 bản đồ', R.saoVung(pm, 'r7'), 2);

// Chữ
var chu = c2.nhanh.map(function (n) { return n.ten; }).join(' ') + ' ' + [1, 3, 6, 10, 15, 21, 30].map(R.danhHieu).join(' ');
assertEq('chữ không emoji, không dấu chấm than', EMOJI.test(chu) || /!/.test(chu), false);
assertEq('danh hiệu đổi theo cấp, không trùng nhau', new Set([1, 3, 6, 10, 15, 21].map(R.danhHieu)).size, 6);

console.log(failures ? '\n' + failures + ' FAIL' : '\nALL PASS');
process.exit(failures ? 1 : 0);
