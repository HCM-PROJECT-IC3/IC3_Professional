/* Test js/models/teaching-excel-diff.model.js: Excel mới so với lịch trên web, ai sửa sau thì theo người đó.
   Chạy: node js/models/__tests__/teaching-excel-diff.model.test.js. Hàm thuần, không gọi mạng. */
const path = require('path');
globalThis.window = globalThis;
['teaching-schedule.model.js', 'teaching-timetable.model.js', 'teaching-excel-diff.model.js'].forEach((f) => require(path.join(__dirname, '..', f)));
const M = globalThis.EduModels.TeachingSchedule, D = globalThis.EduModels.TeachingExcelDiff;
let hong = 0;
const eq = (ten, co, can) => { const ok = JSON.stringify(co) === JSON.stringify(can); if (!ok) hong++; console.log((ok ? 'PASS  ' : 'FAIL  ') + ten + (ok ? '' : '\n   có : ' + JSON.stringify(co) + '\n   cần: ' + JSON.stringify(can))); };

const WK = '2026-12-28', LB = '28.12 - 2.1.2027';
const buoi = (type, location, periods) => ({ type, location: location || '', periods: (periods || []).concat(['', '', '', '', '']).slice(0, 5) });
const lich = (doi) => {
  const d = M.emptyDays();
  d['3'].morning = buoi('Dạy chính', 'Trường A', ['4.4', '4.4']); d['7'].morning = buoi('Nghỉ lễ');
  Object.keys(doi || {}).forEach((k) => { d[k[0]][k[1] === 's' ? 'morning' : 'afternoon'] = doi[k]; });
  return d;
};
const tuan = (days, them) => [{ weekKey: WK, weekLabel: LB, teachers: [{ code: 'GV1', name: 'Thầy Thử', days }].concat(them || []) }];
const web = (days, tt) => new Map([[WK, { sched: new Map([['GV1', { teacherCode: 'GV1', teacherName: 'Thầy Thử', weekKey: WK, weekLabel: LB, days }]]), tt: new Map(tt ? [['GV1', { days: tt }]] : []) }]]);
const so = (weeks, existing, base, known) => D.compare({ weeks, existing, base, knownWeeks: new Set(known || [WK]), fromWeek: WK });
const cellsOf = (x) => [0, 1, 2, 3, 4].map((i) => ({ maLop: x.periods[i] || '', truong: x.periods[i] ? x.location : '' }));
const ghi = (items, weeks, existing) => D.writesOf({ items, weeks, existing, knownTeachers: ['GV1'], cellsOf });
const NGHI = { '7c': buoi('Nghỉ lễ') };

const cu = D.baseOf(tuan(lich()), WK);
let r = so(tuan(lich()), web(lich()), undefined);
eq('Giống nhau: không có gì để báo', [r.items.length, r.kept], [0, 0]);

r = so(tuan(lich(NGHI)), web(lich()), cu);
eq('Excel thêm Nghỉ lễ chiều Thứ 7: đúng 1 mục, chọn sẵn', r.items.map((i) => [i.day, i.session, i.from, i.to, i.on, i.both]), [[7, 'afternoon', 'Để trống', 'Nghỉ lễ', true, false]]);
let w = ghi(r.items, tuan(lich(NGHI)), web(lich()));
eq('… ghi đúng 1 bản ghi lịch, các buổi khác nguyên vẹn', [w.map((x) => x.kind), w[0].data.days], [['sched'], lich(NGHI)]);

const suaWeb = lich({ '4s': buoi('Dạy trám', 'Trường B', ['6A1']) });
r = so(tuan(lich(NGHI)), web(suaWeb), cu);
eq('Web vừa sửa Thứ 4, Excel vừa sửa Thứ 7: chỉ lấy Thứ 7, giữ Thứ 4', [r.items.map((i) => i.day), r.kept, ghi(r.items, tuan(lich(NGHI)), web(suaWeb))[0].data.days['4'].morning.periods[0]], [[7], 1, '6A1']);

r = so(tuan(lich({ '4s': buoi('WFH') })), web(suaWeb), cu);
eq('Hai bên cùng sửa 1 buổi: có báo, KHÔNG chọn sẵn', r.items.map((i) => [i.day, i.both, i.on]), [[4, true, false]]);

r = so(tuan(lich()), web(suaWeb), undefined);
eq('Lần đầu (chưa có mốc), Excel trống mà web có: có báo, KHÔNG chọn sẵn', r.items.map((i) => [i.to, i.on]), [['Để trống', false]]);
eq('Không chọn mục nào: không ghi gì', ghi([], tuan(lich()), web(suaWeb)), []);

eq('Tuần đã qua và tuần không đọc được ngày: bỏ qua', D.compare({
  weeks: tuan(lich(NGHI)).concat([{ weekKey: 'sheet-mau', weekLabel: 'mẫu', teachers: [] }]), existing: web(lich()), knownWeeks: new Set([WK]), fromWeek: '2027-01-04',
}).items, []);

// Tuần mới, giáo viên mới
const moi = tuan(lich(), [{ code: 'GV2', name: 'Cô Mới', days: lich() }, { code: 'GV3', name: 'Để Trống', days: M.emptyDays() }]);
r = so(moi, new Map(), {}, []);
eq('Tuần chưa có trên web: 1 mục cho cả tuần, đếm giáo viên có lịch', r.items.map((i) => [i.kind, i.to]), [['week', 'Tuần mới, 2 giáo viên']]);
eq('… ghi tuần + lịch + TKB, thêm giáo viên mới, bỏ giáo viên để trống', ghi(r.items, moi, new Map()).map((x) => x.kind + ':' + (x.teacherCode || x.id)), ['week:' + WK, 'sched:GV1', 'tt:GV1', 'teacher:GV2', 'sched:GV2', 'tt:GV2']);
eq('Lần trước không lấy tuần mới, Excel chưa đổi: không hỏi lại', so(moi, new Map(), D.baseOf(moi, WK), []).items, []);
eq('Giáo viên chưa có lịch tuần này: 1 mục', so(moi, web(lich()), cu).items.map((i) => [i.kind, i.code]), [['teacher', 'GV2']]);

// TKB lớp đi theo
const o = (maLop) => ({ maLop, truong: maLop ? 'Trường A' : '' });
const ttCu = { 3: { morning: [o('4.4'), o('4.4'), o(''), o('9.9'), o(''), o('6.6')], afternoon: [] } };
const doiLop = lich({ '3s': buoi('Dạy chính', 'Trường A', ['4.5']) });
r = so(tuan(doiLop), web(lich(), ttCu), cu);
w = ghi(r.items, tuan(doiLop), web(lich(), ttCu));
eq('Đổi lớp: TKB đổi tiết 1, bỏ tiết 2, giữ ô thầy cô tự điền và tiết 6', w[1].data.days['3'].morning.map((c) => c.maLop), ['4.5', '', '', '9.9', '', '6.6']);
eq('Mốc không chứa tên, lớp hay trường', /Thử|4\.4|Trường|Nghỉ/.test(JSON.stringify(cu)), false);
eq('Chữ mô tả gộp tiết liền nhau', D.text(buoi('Dạy chính', 'Trường A', ['4.4', '4.4', '', '3.5'])), 'Dạy chính · Trường A · T1-2: 4.4 · T4: 3.5');

console.log(hong ? `\n${hong} FAIL` : '\nTất cả PASS');
process.exit(hong ? 1 : 0);
