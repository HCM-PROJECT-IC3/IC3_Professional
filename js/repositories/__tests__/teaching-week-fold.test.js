/* Tuần vắt qua năm mới lưu 2 mã (2026-12-28 đúng, 2027-12-28 sai năm): đọc gộp, ghi vào mã đúng, không xoá gì.
   Tuần thường: đúng 1 truy vấn / 1 lượt như trước. Chạy: node js/repositories/__tests__/teaching-week-fold.test.js — Firestore giả. */
var path = require('path');
var failures = 0;
function assertEq(label, actual, expected) {
  var pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + (pass ? '' : '  =>  ' + JSON.stringify(actual) + '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
globalThis.window = globalThis;
var buoi = function (lop) { return { type: lop ? 'Dạy chính' : '', location: lop ? 'Trường A' : '', periods: [lop, '', '', '', ''] }; };
var lich = function (gv, wk, lop, giay) { return { teacherCode: gv, weekKey: wk, days: { 2: { morning: buoi(lop), afternoon: buoi(lop) }, 3: { morning: buoi(lop) } }, updatedAt: { seconds: giay, nanoseconds: 0 } }; };
var DUNG = '2026-12-28', SAI = '2027-12-28';
var DATA = {
  teaching_weeks: { '2026-12-21': { label: '21.12 - 26.12.2026' } , '2026-12-28': { label: '28.12 - 2.1.2027' }, '2027-12-28': { label: '28.12 - 2.1.2027' } },
  teaching_schedule: {
    'GV1__2027-12-28': lich('GV1', SAI, '1A', 10),                                             // chỉ có ở mã sai
    'GV2__2026-12-28': lich('GV2', DUNG, '2B', 20), 'GV2__2027-12-28': lich('GV2', SAI, '2A', 10), // mã đúng sửa sau
    'GV3__2026-12-28': lich('GV3', DUNG, '3A', 10), 'GV3__2027-12-28': lich('GV3', SAI, '3B', 20), // mã sai sửa sau
    'GV4__2026-12-28': lich('GV4', DUNG, '', 20), 'GV4__2027-12-28': lich('GV4', SAI, '4A', 10),   // mã đúng trống
    'GV1__2026-12-21': lich('GV1', '2026-12-21', '1Z', 5),
  },
  teaching_timetable: { 'GV1__2027-12-28': { teacherCode: 'GV1', weekKey: SAI, days: { 2: { morning: [{ maLop: '1A', truong: '' }] } } } },
};
var doc = [], ghi = [], xoa = 0;
function snap(col, id) { var d = DATA[col][id]; return { id: id, exists: !!d, data: function () { return JSON.parse(JSON.stringify(d)); } }; }
function q(col, f) {
  return { where: function (k, op, v) { return q(col, f.concat([[k, op, v]])); }, orderBy: function () { return this; }, limit: function () { return this; },
    get: function () {
      doc.push(col + ' ' + f.map(function (x) { return x[0] + x[1]; }).join());
      var ids = Object.keys(DATA[col]).filter(function (id) { return f.every(function (x) { var v = DATA[col][id][x[0]]; return x[1] === 'in' ? x[2].indexOf(v) >= 0 : v === x[2]; }); });
      return Promise.resolve({ metadata: { fromCache: false }, docs: ids.map(function (id) { return snap(col, id); }) });
    },
    doc: function (id) { return { get: function () { doc.push(col + '/' + id); return Promise.resolve(snap(col, id)); }, set: function (d) { ghi.push({ id: id, d: d }); return Promise.resolve(); }, delete: function () { xoa++; return Promise.resolve(); } }; } };
}
globalThis.EduFirebase = { db: { collection: function (c) { return q(c, []); } } };
globalThis.firebase = { firestore: { FieldValue: { serverTimestamp: function () { return 'TS'; } } } };
['../../models/teaching-schedule.model.js', '../../models/teaching-timetable.model.js', '../base-repository.js', '../teaching-schedule-repository.js', '../teaching-timetable-repository.js']
  .forEach(function (f) { require(path.join(__dirname, f)); });
var R = globalThis.EduRepositories;
var lop = function (r) { return r && r.days[2].morning.periods[0]; };

(async function () {
  assertEq('danh sách tuần: 28.12 chỉ còn 1 dòng, mã đúng', (await R.teachingWeek.listAll()).map(function (w) { return w.id; }), ['2026-12-21', DUNG]);
  doc = [];
  var rows = await R.teachingSchedule.listByWeek(DUNG);
  assertEq('cả tuần: đủ 4 GV, mỗi người 1 bản, đúng bản cần lấy', rows.map(function (r) { return [r.id, r.weekKey, lop(r)]; }).sort(),
    [['GV1__' + DUNG, DUNG, '1A'], ['GV2__' + DUNG, DUNG, '2B'], ['GV3__' + DUNG, DUNG, '3B'], ['GV4__' + DUNG, DUNG, '4A']]);
  assertEq('… 1 truy vấn', doc, ['teaching_schedule weekKeyin']);
  assertEq('hỏi bằng mã sai (bản đệm cũ) cũng ra như vậy', (await R.teachingSchedule.listByWeek(SAI)).length, 4);
  doc = [];
  assertEq('tuần thường: như trước', (await R.teachingSchedule.listByWeek('2026-12-21')).map(lop), ['1Z']);
  await R.teachingSchedule.getById('GV1__2026-12-21');
  assertEq('… 1 truy vấn + 1 lượt', doc, ['teaching_schedule weekKey==', 'teaching_schedule/GV1__2026-12-21']);
  assertEq('1 GV: lịch chỉ ở mã sai vẫn đọc được', lop(await R.teachingSchedule.getById('GV1__' + DUNG)), '1A');
  assertEq('1 GV: chưa có lịch → null', await R.teachingSchedule.getById('GV9__' + DUNG), null);
  assertEq('TKB lớp: đọc được từ mã sai', (await R.teachingTimetable.listByWeek(DUNG))[0].days[2].morning[0].maLop, '1A');

  await R.teachingSchedule.upsert('GV1__' + DUNG, { teacherCode: 'GV1', weekKey: DUNG, days: { 2: { morning: { location: 'Trường B' } } } });
  var w = ghi[0];
  assertEq('sửa 1 phần: ghi vào mã đúng, giữ đủ các buổi khác', [ghi.length, w.id, w.d.weekKey, w.d.days[2].morning.location, w.d.days[2].morning.periods[0], w.d.days[2].afternoon.periods[0], w.d.days[3].morning.periods[0]],
    [1, 'GV1__' + DUNG, DUNG, 'Trường B', '1A', '1A', '1A']);
  ghi = []; doc = [];
  await R.teachingSchedule.upsert('GV1__2026-12-21', { teacherCode: 'GV1', weekKey: '2026-12-21', days: { 2: {} } });
  assertEq('tuần thường: lưu không đọc thêm', [doc.length, ghi.length, ghi[0].id], [0, 1, 'GV1__2026-12-21']);
  assertEq('không xoá bản ghi nào', xoa, 0);
  console.log(failures ? '\n' + failures + ' lỗi' : '\nTất cả đạt');
  process.exit(failures ? 1 : 0);
})();
