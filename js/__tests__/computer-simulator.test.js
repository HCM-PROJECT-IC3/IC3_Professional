/* Test js/computer-simulator.js (phần FS và nhiệm vụ, không cần trình duyệt). Chạy: node js/__tests__/computer-simulator.test.js */
var path = require('path'), failures = 0;
function ok(label, pass, info) { console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + (pass ? '' : '  => ' + JSON.stringify(info))); if (!pass) failures++; }
require(path.join(__dirname, '..', 'computer-simulator.js'));
var FS = globalThis.EduComputerSim.FS, M = globalThis.EduComputerSim.MISSIONS;
var r = FS.folder('goc', [FS.file('Anh.png'), FS.folder('A', [FS.folder('B', [])])]);
ok('tên trùng: thêm (2), (3), giữ đuôi tệp', FS.freeName(r, 'Anh.png') === 'Anh (2).png' && FS.freeName(r, 'A') === 'A (2)' && FS.freeName(r, 'Moi.txt') === 'Moi.txt', FS.freeName(r, 'Anh.png'));
ok('5 nhiệm vụ: chưa làm gì thì chưa đạt', M.length === 5 && M.every(function (m) { return !m.check(m.buildInitial()).passed; }));
var chu = M.map(function (m) { return m.title + m.instruction + m.check(m.buildInitial()).message; }).join(' ');
ok('lời nhiệm vụ không có dấu chấm than, không gạch dài', !/[!\u2014]/.test(chu), chu);
var g = M[2].buildInitial(), f = FS.findChildByName(g, 'BaoCao(1).docx');
FS.renameNode(f, 'BaoCao_Cuoi_Ky.docx'); FS.removeNode(g, f.id); FS.addChild(FS.findChildByName(g, 'Documents'), f);
ok('việc 3: đổi tên rồi di chuyển thì đạt', M[2].check(g).passed, M[2].check(g));
console.log(failures ? failures + ' FAIL' : 'Tất cả PASS');
process.exit(failures ? 1 : 0);
