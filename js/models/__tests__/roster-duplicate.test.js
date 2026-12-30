/* Tìm học sinh trùng: js/models/roster-duplicate.model.js. Chạy: node js/models/__tests__/roster-duplicate.test.js */
'use strict';
const path = require('path');
globalThis.window = globalThis;
require(path.join(__dirname, '..', 'roster-duplicate.model.js'));
const M = globalThis.EduModels.RosterDuplicate;
let hong = 0;
const eq = (ten, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) hong++; console.log((ok ? 'PASS  ' : 'FAIL  ') + ten + (ok ? '' : '  được ' + JSON.stringify(a) + ' cần ' + JSON.stringify(b))); };
const em = (id, name, className, mssv, x) => ({ id, name, className, mssv, school: 'TH A', status: 'active', classId: className, ...x });
const tim = (ds) => M.tim(ds).map((g) => [g.loai, g.em.map((s) => s.id).join()]);

eq('giống hệt: giữ bản tạo trước', tim([em('b', 'Lê An', '4A1', 'IC3 - 1', { createdAt: { seconds: 20 } }), em('a', ' lê  an ', '4A1', 'ic3 - 1', { createdAt: { seconds: 10 } })]), [['chac', 'a,b']]);
eq('giữ em đang học, kể cả khi tạo sau', tim([em('a', 'Lê An', '4A1', '1', { status: 'inactive', createdAt: { seconds: 1 } }), em('b', 'Lê An', '4A1', '1', { createdAt: { seconds: 9 } })]), [['chac', 'b,a']]);
eq('một bản thiếu MSSV: nghi trùng, giữ bản có MSSV', tim([em('a', 'Lê An', '4A1', ''), em('b', 'Lê An', '4A1', '7')]), [['ten', 'b,a']]);
eq('cùng tên cùng lớp nhưng MSSV khác: có thể là hai em', tim([em('a', 'Lê An', '4A1', '1'), em('b', 'Lê An', '4A1', '2')]), [['maKhac', 'a,b']]);
eq('MSSV đánh lại từ đầu ở mỗi lớp: không tính là trùng', tim([em('a', 'Lê An', '4A1', 'IC3 - 1'), em('b', 'Trần Bình', '4A2', 'IC3 - 1')]), []);
eq('cùng tên cùng MSSV khác lớp: nghi chuyển lớp', tim([em('a', 'Lê An', '4A1', 'IC3 - 1'), em('b', 'Lê An', '4A2', 'IC3 - 1')])[0][0], 'lop');
eq('trùng MSSV trong lớp nhưng khác tên', tim([em('a', 'Lê An', '4A1', '1'), em('b', 'Lê Ân', '4A1', '1')])[0][0], 'tenKhac');
eq('dấu khác nhau là tên khác nhau', tim([em('a', 'Gia Bảo', '4A1', ''), em('b', 'Gia Bão', '4A1', '')]), []);
eq('khác trường: không trùng', tim([em('a', 'Lê An', '4A1', '1'), em('b', 'Lê An', '4A1', '1', { school: 'TH B' })]), []);
eq('thêm em mới: báo em đã có, bỏ qua chính em đang sửa', [M.daCo([em('a', 'Lê An', '4A1', '1')], { name: 'lê an', className: '4A1', school: 'TH A' }).id, M.daCo([em('a', 'Lê An', '4A1', '1')], em('a', 'Lê An', '4A1', '1'), 'a')], ['a', null]);
console.log(hong ? '\n' + hong + ' test FAIL' : '\nTất cả PASS');
process.exit(hong ? 1 : 0);
