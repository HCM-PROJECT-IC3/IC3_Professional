/* Tìm người dạy thay, dò trùng lớp (js/models/teaching-assist.model.js). Chạy: node js/models/__tests__/teaching-assist.model.test.js */
'use strict';
globalThis.window = globalThis;
['teaching-schedule', 'teaching-timetable', 'teaching-assist'].forEach((f) => require('../' + f + '.model.js'));
const A = globalThis.EduModels.TeachingAssist;
let fails = 0;
const eq = (label, a, b) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) fails++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (ok ? '' : '  got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b)));
};
const buoi = (type, location, periods, periodSchools) => Object.assign({ type, location, periods: periods.concat(['', '', '', '', '']).slice(0, 5) }, periodSchools ? { periodSchools } : {});
const gv = (code, days, tt) => ({ code, name: 'GV ' + code, days, tt: tt || null });
const X = 'TH Một', Y = 'TH Hai';

const team = [
  gv('nghi', { 2: { morning: buoi('Dạy chính', X, ['4/3', '4/3', '', '5/1']) } }),
  gv('ranh', {}),
  gv('ranhQuen', { 3: { morning: buoi('Dạy chính', X, ['1/1']) } }),
  gv('trong', { 2: { morning: buoi('Dạy chính', X, ['', '', '3/3']) } }),
  gv('xa', { 2: { morning: buoi('Dạy chính', Y, ['', '', '3/3']) } }),
  gv('soan', { 2: { morning: buoi('Soạn bài', '', []) } }),
  gv('phep', { 2: { morning: buoi('Nghỉ phép', '', []) } }),
  gv('ban', { 2: { morning: buoi('Dạy chính', Y, ['2/2']) } }),
];
const r = A.substitutes(team, { d: 2, s: 'morning', tiet: [1, 2], truong: 'th một', except: 'nghi' });
eq('thứ tự: rảnh và quen trường, rảnh, trống tiết cùng trường, đang soạn bài, trống tiết ở trường khác; bỏ người nghỉ, người bận', r.map((x) => x.code), ['ranhQuen', 'ranh', 'trong', 'soan', 'xa']);
eq('nói rõ lý do', [r[1].lyDo, r[2].lyDo, r[3].lyDo], ['Rảnh cả buổi', 'Trống tiết này, buổi này dạy tiết 3 ở TH Một', 'Đang xếp Soạn bài']);
eq('có mặt ở trường đúng hôm đó', r.map((x) => x.cungBuoi), [false, false, true, false, false]);

const thay = A.withSubstitute({}, { d: 2, s: 'morning', truong: X, lops: { 1: '4/3', 2: '4/3' } })[2].morning;
eq('xếp cho người rảnh: Dạy Trám, đúng trường, đúng tiết', thay, { type: 'Dạy Trám', location: X, periods: ['4/3', '4/3', '', '', ''] });
const them = A.withSubstitute(team[4].days, { d: 2, s: 'morning', truong: X, lops: { 1: '4/3' } })[2].morning;
eq('xếp cho người đang dạy trường khác: giữ tiết cũ, ghi trường từng tiết', them, { type: 'Dạy chính', location: 'TH Hai + TH Một', periods: ['4/3', '', '3/3', '', ''], periodSchools: [X, '', Y, '', ''] });
eq('không sửa dữ liệu gốc', team[4].days[2].morning.periods[0], '');
eq('người đang soạn bài: đổi hẳn sang Dạy Trám', A.withSubstitute(team[5].days, { d: 2, s: 'morning', truong: X, lops: { 1: '4/3' } })[2].morning.type, 'Dạy Trám');

const trung = A.clashes([
  gv('a', { 4: { afternoon: buoi('Dạy chính', X, ['4/3', '4/3', '5/5']) } }),
  gv('b', { 4: { afternoon: buoi('Dạy Trám', 'th  một', ['4.3', '4.3']) } }),
  gv('c', { 4: { afternoon: buoi('Dạy chính', Y, ['4/3']) } }),
  gv('d', { 4: { afternoon: buoi('Trợ Giảng', X, ['4/3']) } }),
  gv('e', { 4: { afternoon: buoi('Dạy chính', '', ['4/3']) } }),
  gv('f', { 4: { afternoon: buoi('', '', []) } }, { 4: { afternoon: [{ maLop: '', truong: '' }, { maLop: '', truong: '' }, { maLop: '5/5', truong: X }] } }),
]);
eq('trùng lớp: gộp tiết liền, 4/3 = 4.3, lấy cả TKB; khác trường, trợ giảng, chưa rõ trường thì không báo', trung,
  [{ d: 4, s: 'afternoon', tiet: [1, 2], lop: '4/3', truong: X, codes: ['a', 'b'] }, { d: 4, s: 'afternoon', tiet: [3], lop: '5/5', truong: X, codes: ['a', 'f'] }]);
eq('gộp tiết', [A.periodText([1, 2, 3, 5]), A.blocks(A.cells(team[0], 2, 'morning')).map((b) => [b.from, b.to, b.lop])], ['1–3, 5', [[1, 2, '4/3'], [4, 4, '5/1']]]);
eq('buổi soạn bài còn lớp cũ ở TKB: coi như không dạy', A.cells(gv('z', { 2: { morning: buoi('Soạn bài', '', []) } }, { 2: { morning: [{ maLop: '6A4', truong: X }] } }), 2, 'morning').some((c) => c.lop), false);

console.log(fails ? `\n${fails} FAIL` : '\nTất cả PASS');
process.exit(fails ? 1 : 0);
