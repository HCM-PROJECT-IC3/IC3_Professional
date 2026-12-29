/* Lịch giảng dạy trên Google Sheet: js/repositories/teaching-sheet-store.js nói chuyện với apps/Code.gs thật (Google, Firestore giả).
   Kiểm: đọc/ghi/gộp, quyền như firestore.rules, bản đệm không trả dữ liệu cũ, chép từ Firestore khớp và không đè lịch mới sửa.
   Chạy: node apps/__tests__/teaching-store.test.js */
'use strict';
const path = require('path');
const taoAppsScript = require('./_lich-gia.js');
let fails = 0;
const eq = (label, a, b) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) fails++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (ok ? '' : '  got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b)));
};
const loi = async (fn) => { try { await fn(); return 'không lỗi'; } catch (e) { return e.code || e.message; } };

const gs = taoAppsScript({
  ad: { role: 'admin' }, gv1: { role: 'teacher', approved: true, teacherCode: 'GV1' }, gv0: { role: 'teacher', approved: true },
  cho: { role: 'teacher', approved: false, teacherCode: 'GV1' }, dp: { role: 'teaching_coordinator' }, dt: { role: 'coordinator' },
});
const buoi = (lop) => ({ type: lop ? 'Dạy chính' : '', location: lop ? 'Trường Thử' : '', periods: [lop, '', '', '', ''] });
const lich = (gv, wk, lop, giay) => ({ teacherCode: gv, teacherName: 'Thầy ' + gv, weekKey: wk, weekLabel: 'tuần ' + wk, days: { 2: { morning: buoi(lop), afternoon: buoi('') } }, updatedAt: { seconds: giay, nanoseconds: 5e6 } });

// ── Firestore giả (nguồn để chép) ──
const FS = {
  teaching_weeks: { '2026-12-21': { label: '21.12 - 26.12.2026' }, '2026-12-28': { label: '28.12 - 2.1.2027' }, '2027-12-28': { label: '28.12 - 2.1.2027' } },
  teaching_schedule: { 'GV1__2026-12-21': lich('GV1', '2026-12-21', '3/1', 100), 'GV2__2026-12-21': lich('GV2', '2026-12-21', '4/2', 100), 'GV2__2027-12-28': lich('GV2', '2027-12-28', '5/5', 100) },
  teaching_timetable: { 'GV1__2026-12-21': { teacherCode: 'GV1', weekKey: '2026-12-21', days: { 2: { morning: [{ maLop: '3/1', truong: '' }] } }, updatedAt: { seconds: 90, nanoseconds: 0 } } },
  teaching_timetable_periods: { GV1: { byDay: { 2: { morning: [{ start: '07:00', end: '07:35' }] } } } },
};
let fsGhi = 0, fsLoi = false, fsDoc = 0; const daGhi = [];
const ghi = (c, id, d) => { if (fsLoi) throw Object.assign(new Error('Firestore lỗi'), { code: 'unavailable' }); fsGhi++; daGhi.push({ c, id, d: JSON.parse(JSON.stringify(d)) }); };
const kho = {}; globalThis.localStorage = { getItem: (k) => (k in kho ? kho[k] : null), setItem: (k, v) => { kho[k] = String(v); } };
const snap = (d) => ({ id: d[0], exists: true, data: () => JSON.parse(JSON.stringify(d[1])) });
const col = (c) => { const q = { where: () => q, orderBy: () => q, limit: () => q, get: async () => { fsDoc++; return { metadata: {}, docs: Object.entries(FS[c]).map(snap) }; }, doc: (id) => ({ c, id, get: async () => ({ id, exists: !!FS[c][id], data: () => FS[c][id] }), set: async (d) => ghi(c, id, d) }) }; return q; };

globalThis.window = globalThis;
globalThis.location = { search: '' };
globalThis.firebase = { firestore: { FieldValue: { serverTimestamp: () => 'TS' } } };
globalThis.EduFirebase = { db: { collection: col, batch: () => { const ds = []; return { set(ref, d) { ds.push([ref.c, ref.id, d]); }, commit: async () => ds.forEach((x) => ghi(...x)) }; } } };
globalThis.EduBackend = { teachingStore: 'sheet' };
let toi = 'ad', goi = [];
globalThis.EduAppsScript = { call: async (action, body) => {
  goi.push(action);
  const r = gs.goi(Object.assign({ action, idToken: gs.token(toi) }, body));
  if (!r.ok) throw Object.assign(new Error(r.error), { code: r.code, source: 'apps-script' });
  return r.data;
} };
const daBo = [];
globalThis.EduScheduleReadCache = { wrote: (p) => daBo.push(p), setSource() {} };
['models/teaching-schedule.model', 'models/teaching-timetable.model', 'repositories/base-repository', 'repositories/teaching-schedule-repository', 'repositories/teaching-timetable-repository', 'repositories/teaching-sheet-store']
  .forEach((f) => require(path.join(__dirname, '..', '..', 'js', f + '.js')));
const R = globalThis.EduRepositories, Kho = globalThis.EduTeachingStore, Base = globalThis.EduBaseRepository;
const lop = (d) => d && d.days[2].morning.periods[0];
globalThis.EduModels.TeachingSchedule.todayWeekKey = () => '2026-12-21';

(async () => {
  // ── Chép từ Firestore ──
  const r1 = await Kho.copyFromFirestore();
  eq('chép: tuần lưu 2 mã gộp 1, mọi bản ghi khớp', r1, { total: 7, written: 7, same: 7, newer: 0, diff: [] });
  eq('chép: không ghi gì vào Firestore', fsGhi, 0);
  const r2 = await Kho.copyFromFirestore();
  eq('chép lại: không ghi thêm', [r2.written, r2.same], [0, 7]);
  eq('tab đủ cột đọc được bằng mắt', gs.tabs.LichGiangDay.rows[0], ['Khoa', 'Nhom', 'MaNV', 'HoTen', 'Tuan', 'CapNhat', 'NguoiSua', 'DuLieu']);

  // ── Đọc ──
  goi = [];
  const [tuan, l1, t1, g1] = [await R.teachingWeek.listAll(), ...(await Promise.all([R.teachingSchedule.listByWeek('2026-12-21'), R.teachingTimetable.listByWeek('2026-12-21'), R.teachingPeriodTimes.list()]))];
  eq('mở trang: tuần, lịch, TKB, giờ tiết đúng', [tuan.map((w) => w.id), l1.map(lop), t1[0].days[2].morning[0].maLop, g1[0].id], [['2026-12-21', '2026-12-28'], ['3/1', '4/2'], '3/1', 'GV1']);
  eq('mở trang: 1 lượt gọi Apps Script', goi, ['teachingRead']);
  eq('giờ sửa giữ như Firestore', l1[0].updatedAt, { seconds: 100, nanoseconds: 5e6 });
  eq('lịch từng nằm ở mã tuần sai năm đọc được ở mã đúng', lop(await R.teachingSchedule.getById('GV2__2026-12-28')), '5/5');
  eq('theo giáo viên', (await R.teachingSchedule.listByTeacher('GV2')).map((d) => d.weekKey), ['2026-12-21', '2026-12-28']);
  eq('chưa có lịch → null', await R.teachingSchedule.getById('GV9__2026-12-21'), null);
  const mo = gs.dem.moSheet, xt = gs.dem.xacThuc;
  for (let i = 0; i < 5; i++) await R.teachingSchedule.listByWeek('2026-12-21');
  eq('đọc lại: máy chủ dùng bản đệm, không mở Sheet, không đọc Firestore', [gs.dem.moSheet - mo, gs.dem.xacThuc - xt], [0, 0]);

  // ── Ghi + gộp ──
  daBo.length = 0;
  await R.teachingSchedule.upsert('GV1__2026-12-21', { teacherCode: 'GV1', weekKey: '2026-12-21', days: { 2: { morning: { location: 'Trường Mới' } } }, updatedAt: globalThis.EduModels.SERVER_TIME });
  const s = await R.teachingSchedule.getById('GV1__2026-12-21');
  eq('sửa 1 phần: gộp như Firestore, tên và các ô khác còn nguyên', [s.days[2].morning.location, lop(s), !!s.days[2].afternoon, s.teacherName], ['Trường Mới', '3/1', true, 'Thầy GV1']);
  eq('… đọc cả tuần thấy ngay, người kia không đổi', (await R.teachingSchedule.listByWeek('2026-12-21')).map((d) => d.days[2].morning.location), ['Trường Mới', 'Trường Thử']);
  eq('… bỏ đúng bản đệm máy', daBo, ['teaching_schedule/GV1__2026-12-21']);
  const nhieu = []; for (let i = 0; i < 130; i++) nhieu.push({ repo: R.teachingSchedule, id: 'N' + i + '__2027-01-04', data: lich('N' + i, '2027-01-04', '1/' + (i % 9 + 1), 0) });
  goi = [];
  eq('nhập 130 giáo viên: trả đủ, chia lô', [await Base.commitBatch(nhieu), goi.length], [130, 3]);
  eq('… đọc lại đủ 130 (bản đệm nhiều khúc)', [(await R.teachingSchedule.listByWeek('2027-01-04')).length, (await R.teachingSchedule.listByWeek('2027-01-04')).length], [130, 130]);

  // ── Chép lại sau khi đã sửa trên Sheet ──
  const r3 = await Kho.copyFromFirestore();
  eq('chép lại không đè lịch đã sửa trên Sheet', [r3.written, r3.newer, r3.diff, (await R.teachingSchedule.getById('GV1__2026-12-21')).days[2].morning.location], [0, 1, [], 'Trường Mới']);
  FS.teaching_schedule['GV2__2026-12-21'] = lich('GV2', '2026-12-21', '4/9', 200);
  const r4 = await Kho.copyFromFirestore();
  eq('phần Firestore sửa trong lúc chờ được lấy sang', [r4.written, r4.diff, lop(await R.teachingSchedule.getById('GV2__2026-12-21'))], [1, [], '4/9']);
  FS.teaching_schedule.hong = { teacherCode: 'GV8' };
  const r5 = await Kho.copyFromFirestore(); delete FS.teaching_schedule.hong;
  eq('bản ghi hỏng: báo ra, không làm dừng', [r5.diff, r5.same + r5.newer], [['lich/GV8__undefined'], 7]);

  // ── Quyền ──
  const luu = (id, d) => R.teachingSchedule.upsert(id, d);
  toi = 'gv1';
  eq('giáo viên: sửa lịch mình được', await loi(() => luu('GV1__2026-12-21', lich('GV1', '2026-12-21', '3/3', 0))), 'không lỗi');
  eq('giáo viên: xem được cả đội', (await R.teachingSchedule.listByWeek('2026-12-21')).length, 2);
  eq('giáo viên: sửa lịch người khác bị chặn', await loi(() => luu('GV2__2026-12-21', lich('GV2', '2026-12-21', '9/9', 0))), 'permission-denied');
  eq('giáo viên: mã document không khớp bị chặn', await loi(() => luu('GV2__2026-12-21', lich('GV1', '2026-12-21', '9/9', 0))), 'invalid-argument');
  eq('giáo viên: 1 dòng sai thì cả lượt không ghi', [await loi(() => Base.commitBatch([
    { repo: R.teachingSchedule, id: 'GV1__2026-12-21', data: lich('GV1', '2026-12-21', '7/7', 0) }, { repo: R.teachingSchedule, id: 'GV2__2026-12-21', data: lich('GV2', '2026-12-21', '7/7', 0) }])),
  lop(await R.teachingSchedule.getById('GV1__2026-12-21'))], ['permission-denied', '3/3']);
  await R.teachingWeek.createWithId('2027-01-11', { label: '11.1 - 16.1.2027' });
  await R.teachingWeek.createWithId('2026-12-21', { label: 'đổi tên' });
  eq('giáo viên: tạo được tuần mới, không đổi được tuần đã có', (await R.teachingWeek.listAll()).filter((w) => /2026-12-21|2027-01-11/.test(w.id)).map((w) => w.label), ['21.12 - 26.12.2026', '11.1 - 16.1.2027']);
  eq('giáo viên: không chép được dữ liệu', await loi(() => globalThis.EduAppsScript.call('teachingWrite', { copy: true, w: [{ k: 'gio', id: 'GV1', data: {} }] })), 'permission-denied');
  toi = 'gv0'; eq('giáo viên chưa gán mã NV: không sửa được', await loi(() => luu('GV1__2026-12-21', lich('GV1', '2026-12-21', '1', 0))), 'permission-denied');
  toi = 'dp'; eq('điều phối giáo viên: chỉ xem', [(await R.teachingSchedule.listByWeek('2026-12-21')).length, await loi(() => luu('GV1__2026-12-21', lich('GV1', '2026-12-21', '1', 0)))], [2, 'permission-denied']);
  toi = 'cho'; eq('giáo viên chưa duyệt: không xem được', await loi(() => R.teachingSchedule.listByWeek('2026-12-21')), 'permission-denied');
  toi = 'dt'; eq('điều phối đào tạo: không xem được', await loi(() => R.teachingSchedule.listByWeek('2026-12-21')), 'permission-denied');
  toi = 'ad';
  eq('dữ liệu lạ, quá dài bị từ chối', [await loi(() => luu('GV1__2026-12-21', Object.assign(lich('GV1', '2026-12-21', 'x'.repeat(46000), 0)))), await loi(() => luu('a/b__2026', lich('a/b', '2026', '1', 0)))], ['invalid-argument', 'invalid-argument']);

  // ── Bản dự phòng ở Firestore: ghi thêm đúng bản vừa lưu, không đọc ──
  eq('nhập 130 giáo viên: 130 lượt ghi dự phòng; lưu bị từ chối thì không ghi gì', [daGhi.filter((x) => x.d.weekKey === '2027-01-04').length, daGhi.some((x) => x.id === 'GV2__2026-12-21')], [130, false]);
  daGhi.length = 0; let d0 = fsDoc;
  await luu('GV1__2026-12-21', lich('GV1', '2026-12-21', '6/6', 0));
  eq('lưu 1 lịch: 1 lượt ghi Firestore, 0 lượt đọc, đúng nội dung', [daGhi.map((x) => x.c + '/' + x.id), lop(daGhi[0].d), fsDoc - d0, kho.eduquiz_lich_cho_du_phong], [['teaching_schedule/GV1__2026-12-21'], '6/6', 0, '[]']);
  fsLoi = true; daGhi.length = 0;
  eq('Firestore lỗi: lưu lên Sheet vẫn xong, nhớ lại để ghi bù', [await loi(() => luu('GV1__2026-12-21', lich('GV1', '2026-12-21', '6/7', 0))), kho.eduquiz_lich_cho_du_phong], ['không lỗi', '["lich/GV1__2026-12-21"]']);
  fsLoi = false;
  await luu('GV1__2026-12-21', { teacherCode: 'GV1', weekKey: '2026-12-21', days: { 3: { morning: buoi('8/8') } } });
  eq('… lần lưu sau ghi bù cả bản, không chỉ phần vừa sửa', [daGhi.length, lop(daGhi[0].d), daGhi[0].d.days[3].morning.periods[0], kho.eduquiz_lich_cho_du_phong], [1, '6/7', '8/8', '[]']);
  globalThis.EduBackend.teachingBackup = false; daGhi.length = 0;
  await luu('GV1__2026-12-21', lich('GV1', '2026-12-21', '6/8', 0));
  eq('teachingBackup: false → không ghi Firestore', daGhi.length, 0);
  delete globalThis.EduBackend.teachingBackup;

  // ── Sheet còn dòng lưu ở mã sai năm (2027-12-28): ô chọn tuần 1 dòng, lịch hai nơi gộp lại ──
  await globalThis.EduAppsScript.call('teachingWrite', { w: [
    { k: 'tuan', id: '2027-12-28', data: { label: '28.12 - 2.1.2027' } },
    { k: 'lich', id: 'GV3__2027-12-28', data: Object.assign(lich('GV3', '2027-12-28', '3/7', 0), { updatedAt: undefined }) },
  ] });
  eq('tuần vắt năm lưu 2 mã trên Sheet: chỉ 1 dòng', (await R.teachingWeek.listAll()).filter((x) => /12-28$/.test(x.id)).map((x) => x.id), ['2026-12-28']);
  goi = [];
  eq('… lịch ở cả 2 mã đều hiện, 1 lượt gọi', [(await R.teachingSchedule.listByWeek('2026-12-28')).map((d) => [d.teacherCode, d.weekKey, lop(d)]), goi.length], [[['GV2', '2026-12-28', '5/5'], ['GV3', '2026-12-28', '3/7']], 1]);
  await luu('GV3__2026-12-28', { teacherCode: 'GV3', weekKey: '2026-12-28', days: { 3: { morning: buoi('9/9') } } });
  const g3 = await R.teachingSchedule.getById('GV3__2026-12-28');
  eq('… sửa 1 buổi: phần còn lại được chép sang mã đúng, không mất', [lop(g3), g3.days[3].morning.periods[0], !!g3.fromWrongKey], ['3/7', '9/9', false]);

  // ── Tab LichTuan: hàm LICHTUAN chạy trên đúng các dòng của tuần ──
  const tuanNay = gs.tabs.LichGiangDay.rows.filter((x) => x[1] === '2026-12-21');
  const bang = JSON.parse(JSON.stringify(gs.ctx.LICHTUAN(tuanNay)));
  eq('LichTuan: mỗi giáo viên 2 dòng, 8 cột, trường + lớp từng tiết', [bang.length, bang.every((x) => x.length === 8), bang[0].slice(0, 4), bang[1].slice(0, 3)], [4, true, ['Thầy GV1', 'Sáng', 'Trường Thử\nT1: 6/8', 'Trường Thử\nT1: 8/8'], ['GV1', 'Chiều', '']]);
  const mot = (days, tkb) => gs.ctx.LICHTUAN([['lich/A__w', 'w', 'A', '', '', '', '', JSON.stringify({ teacherName: 'Cô \r\n A', days })]].concat(tkb ? [['tkb/A__w', 'w', 'A', '', '', '', '', JSON.stringify({ days: tkb })]] : []))[0];
  eq('… tiết liền nhau gộp, loại khác Dạy chính ghi rõ, soạn bài bỏ lớp cũ ở TKB, trống thì lấy TKB', Array.from(mot({ 2: { morning: { type: 'Dạy Trám', location: 'TH X', periods: ['4.3', '4.3', '', '5.4', ''] } }, 3: { morning: { type: 'Soạn bài', periods: [] } }, 4: { morning: { type: '', location: '', periods: [] } } },
    { 3: { morning: [{ maLop: '6A4', truong: 'Y' }] }, 4: { morning: [{ maLop: '', truong: '' }, { maLop: '6A1', truong: 'TH Y' }] } })).slice(0, 5), ['Cô A', 'Sáng', 'Dạy Trám · TH X\nT1-2: 4.3 · T4: 5.4', 'Soạn bài', 'TH Y\nT2: 6A1']);
  eq('… tuần trống, dữ liệu lạ: không lỗi', [gs.ctx.LICHTUAN('')[0][0], gs.ctx.LICHTUAN([['lich/A__w', 'w', 'A', '', '', '', '', 'hỏng']])[0][0]], ['Tuần này chưa có lịch.', 'Tuần này chưa có lịch.']);
  const M = globalThis.EduModels.TeachingSchedule, TT = globalThis.EduModels.TeachingTimetable;
  const mau = []; [null, ...M.NON_TEACHING_TYPES, 'Dạy chính', ''].forEach((type) => [[], ['1', '', '2'], ['', ' '], ['1', '2', '3', '4', '5', '6']].forEach((periods) => [null, [], ['7', { maLop: '8' }], Array(7).fill({ maLop: '9', truong: 'T' })].forEach((c) => mau.push([type === null ? null : { type, periods }, c]))));
  eq('… luật ghép tiết giống hệt trang web (' + mau.length + ' trường hợp)', mau.filter(([a, c]) => JSON.stringify(gs.ctx.__tiet(a, c)) !== JSON.stringify(M.effectivePeriods(a, c, TT.cellOf))), []);
  eq('… danh sách loại không dạy giống trang web', Array.from(gs.ctx.__khongDay), Array.from(M.NON_TEACHING_TYPES));

  // ── Apps Script lỗi: đọc bản dự phòng; lưu thì báo lỗi, không ghi riêng sang Firestore ──
  const that = globalThis.EduAppsScript.call;
  globalThis.EduAppsScript.call = async () => { throw Object.assign(new Error('mất kết nối'), { code: 'unavailable' }); };
  const g0 = fsGhi, canhBao = console.warn; console.warn = () => {};
  eq('Apps Script lỗi: vẫn xem được lịch từ Firestore', [(await R.teachingWeek.listAll()).map((w) => w.id), (await R.teachingSchedule.listByWeek('2026-12-21')).length > 0], [['2026-12-21', '2026-12-28'], true]);
  eq('… mở nhiều phần cùng lúc (cả đọc từng bản ghi): đều có dữ liệu', (await Promise.all([R.teachingSchedule.listByWeek('2026-12-21'), R.teachingSchedule.getById('GV1__2026-12-21'), R.teachingPeriodTimes.getById('GV1')])).map(Boolean), [true, true, true]);
  eq('… lưu thì báo lỗi, không ghi riêng sang Firestore; nhớ lại để kiểm tra bù', [await loi(() => luu('GV1__2026-12-21', lich('GV1', '2026-12-21', '1', 0))), fsGhi - g0, kho.eduquiz_lich_cho_du_phong], ['unavailable', 0, '["lich/GV1__2026-12-21"]']);
  globalThis.EduAppsScript.call = async () => { throw Object.assign(new Error('không có quyền'), { code: 'permission-denied' }); };
  globalThis.EduBackend.teachingBackup = false;
  eq('tắt dự phòng: báo lỗi như thường', await loi(() => R.teachingWeek.listAll()), 'permission-denied');
  delete globalThis.EduBackend.teachingBackup; console.warn = canhBao;
  globalThis.EduAppsScript.call = that;
  const gio = Date.now; Date.now = () => gio() + 5 * 60 * 1000; goi = [];
  eq('hết 2 phút: hỏi lại Sheet', [(await R.teachingWeek.listAll()).length > 2, goi], [true, ['teachingRead']]);
  Date.now = gio;

  console.log(fails ? `\n${fails} FAIL` : '\nTất cả PASS');
  process.exit(fails ? 1 : 0);
})();
