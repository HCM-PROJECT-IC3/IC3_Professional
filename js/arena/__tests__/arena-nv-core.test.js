/* Test js/arena/arena-nv-core.js + data/nhiem-vu/chuong-1.json, chuong-2.json — chuỗi nhiệm vụ kể chuyện, lựa chọn, việc phụ.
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
// Chương 2: Thư lạ gửi đến trường — mở sau Bảng tin, ghép lên chương 1 (EduArenaNvCore.gop)
var D2 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'data', 'nhiem-vu', 'chuong-2.json'), 'utf8'));
assertEq('dữ liệu chương 2 hợp lệ', N.kiem(D2), []);
assertEq('arena-san.js tải cả hai chương theo thứ tự', /CHUONG = \['chuong-1', 'chuong-2'\]/.test(SAN), true);
var nguoi2 = Object.keys(D2.buoc).map(function (k) { return D2.buoc[k].ai; }).concat(Object.keys(D2.phu).map(function (k) { return D2.phu[k].ai; }));
assertEq('chương 2: mọi người kể chuyện có thật trong sân', nguoi2.filter(function (a) { return aiCo.indexOf(a) < 0; }), []);
assertEq('chương 2: việc phụ không trùng id với chương 1', Object.keys(D2.phu).filter(function (id) { return D.phu[id]; }), []);
var p1 = { games: 3, sanDi: { tv: 1, tt: 1 } };
assertEq('chưa xem Bảng tin: chỉ chương 1', [N.gop([D, D2], p1).id, N.gop([D, D2], p1).chuong.length, !!N.gop([D, D2], p1).phu.thula], ['chuong-1', 1, false]);
p1.sanDi.bt = 1;
var G = N.gop([D, D2], p1);
assertEq('xem Bảng tin rồi: chương 2 mở, việc phụ hai chương cùng có', [G.id, G.ten, !!G.phu.may, !!G.phu.thula, G.buoc.tin1.ai], ['chuong-2', 'Thư lạ gửi đến trường', true, true, 'thay']);
assertEq('gop không sửa dữ liệu gốc; lịch và đi lại của chương 1 vẫn còn', [!!D.phu.thula, Array.isArray(N.lich(G, 'chieu').thay), N.diLai(G).thay], [false, true, ['hien_tin', 'coDo']]);
assertEq('chương lỗi ở giữa thì dừng: chương sau không mở', N.gop([D, null, D2], p1).chuong, ['chuong-1']);
assertEq('không có chương đầu → null', N.gop([], p1), null);
var vd = [];
p1.games = 3; vd.push(BC.nhiemVu(p1, { correct: 0, goal: 5 }, {}).id);
vd.push(BC.nhiemVu(p1, { correct: 5, goal: 5 }, { on: 2, homNay: 'x' }).id);
vd.push(BC.nhiemVu(p1, { correct: 5, goal: 5 }, { ht: 0 }).id);
assertEq('chương 2 có lời kể cho các việc trong ngày (đúng câu, ôn, Hành trình)', vd.map(function (id) { return !!G.buoc[id]; }), [true, true, true]);
var h2 = { sanDi: p1.sanDi }, k2 = N.ke(G, { id: 'ngay' }, h2);
assertEq('lần đầu: thầy Tin học kể vụ thư lạ, có nút nhận lời', [k2.ai, /thư/.test(k2.chu), k2.chon[0][1]], ['thay', true, 'ghi:thu:nhan']);
N.ghi(h2, 'ghi:thu:nhan');
var k3 = N.ke(G, { id: 'ngay' }, h2);
assertEq('đã nhận lời: lời khác, nút vào luyện thay nút nhận lời', [k3.chu !== k2.chu, k3.chon.map(function (c) { return c[1]; }).join()], [true, 'di,them']);
assertEq('bước ôn của chương 2 vẫn nhớ lựa chọn ôn của chương 1', /ít mà chắc/.test(N.ke(G, { id: 'on' }, { nv: { chon: { on: 'it' } } }).chu), true);
var moTruoc = function (ph) { return ph !== 'mang' && ph !== 'dt'; };
var h3 = { nv: { phu: { may: 2 } } };
assertEq('phòng khu sau còn khoá: thầy Tin, cô Tổng phụ trách chưa giao việc ở đó', [N.phuCua(G, h3, 'thay', moTruoc), N.phuCua(G, h3, 'tpt', moTruoc), N.phuCua(G, h3, 'cn', moTruoc).id], [null, null, 'matkhau']);
var moHet = function () { return true; };
assertEq('mở rồi: thầy Tin giao Mạng phòng máy chậm, cô Tổng phụ trách giao Bức thư lạ', [N.phuCua(G, h3, 'thay', moHet).id, N.phuCua(G, h3, 'tpt', moHet).id], ['mangcham', 'thula']);
assertEq('việc phụ chương 2: có câu hỏi, có lời giải, đáp án không cùng một chỗ', ['matkhau', 'mangcham', 'thula'].every(function (id) { var c = D2.phu[id].cau; return c.length >= 2 && c.every(function (q) { return q.giai; }) && c.some(function (q) { return q.dung !== c[0].dung; }); }), true);
var PH = MB.PHONG;
assertEq('vật của việc phụ khu sau nằm trong phòng đó (mặt bằng)', ['mangcham', 'thula'].every(function (id) { var v = D2.phu[id].vat, ph = PH[D2.phu[id].phong], x = ph.tam + v[1]; return x > ph.hop[0] && x < ph.hop[2] && v[2] > ph.hop[1] && v[2] < ph.hop[3]; }), true);
assertEq('mo lạ thì báo lỗi; lời lại thiếu nút thì báo lỗi', [N.kiem({ mo: 'Bang tin' }).length > 0, N.kiem({ buoc: { a: { ai: 'x', ke: 'y', lai: { 'k:v': { ke: 'z' } } } } }).length > 0], [true, true]);
console.log(failures ? failures + ' FAIL' : 'ALL PASS');
process.exitCode = failures ? 1 : 0;
