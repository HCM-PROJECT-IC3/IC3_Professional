/* Bài vừa học · hôm nay · chuẩn bị + nội dung hướng dẫn từng bài. Chạy: node js/bai-hoc/__tests__/bai-hoc-core.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const B = require('../bai-hoc-core.js');
require('../../so-lop/so-lop-core.js');
const SL = globalThis.EduSoLop;
const ROOT = path.join(__dirname, '..', '..', '..');
const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const ppct = json('data/ic3/ppct-lessons.json'), man = json('data/ic3/minitests-manifest.json'), lich = json('data/ic3/lich-hoc.json');
const LV = Object.keys(ppct).filter((k) => k[0] !== '_');
const namesOf = (lv) => Object.fromEntries(Object.keys(man[lv]).map((n) => [(n.match(/^Bài (\d+)[.:]/) || [])[1], n]).filter((x) => x[0]));
let n = 0;
const t = (ten, f) => { try { f(); n++; } catch (e) { console.error('FAIL  ' + ten); throw e; } };
const rows = ppct.Spark__LV2.rows, names = namesOf('Spark__LV2');
const s = (p) => p && ['vua', 'nay', 'toi'].map((k) => p[k].map((x) => (x.bai ? 'B' + x.bai : x.title)).join('+'));

t('khoá lớp giống nhau ở trang chủ, sổ lớp (web) và Apps Script', () => {
  const gs = fs.readFileSync(path.join(ROOT, 'apps/src/52-lesson-progress.gs'), 'utf8');
  const fn = new Function(gs.match(/function lessonClassKey_[\s\S]*?\n}/)[0] + '; return lessonClassKey_;')();
  ['4A2', '4/2', 'Lớp 4.2', ' 3a10', '5 A 1', '10A3', 'Lá 1', ''].forEach((x) => { assert.strictEqual(B.classKey(x), SL.classKey(x), x); assert.strictEqual(fn(x), B.classKey(x), x); });
});
t('lịch năm học: ngày → tiết, ngoài năm học → 0', () => {
  assert.strictEqual(B.periodFor(new Date(2026, 8, 9), lich.moc), 1);
  assert.strictEqual(B.periodFor(new Date(2027, 0, 6), lich.moc), 24);
  assert.strictEqual(B.periodFor(new Date(2026, 7, 1), lich.moc), 0);
});
t('mọi tiết của mọi cấp đều ra được bài hôm nay; bài trước, bài sau liền nhau', () => {
  LV.forEach((lv) => { for (let k = 1; k <= 45; k++) { const p = B.planByTiet(ppct[lv].rows, k); assert(p && p.nay.length, lv + ' tiết ' + k); } });
  assert.deepStrictEqual(s(B.planByTiet(rows, 24)).slice(1), ['Ôn tập học kì 1', 'Kiểm tra HK1']);
});
t('sổ lớp: điểm danh hôm nay → đúng buổi đó; mở vào hôm sau → buổi đó thành "vừa học"', () => {
  const rec = { n: 9, d: '2026-11-10', b: ['Bài 7. Mạng', 'Bài 8', 'Bài 9 + 10', 'Bài 11'] };
  assert.deepStrictEqual(s(B.planByProgress(rec, rows, names, new Date(2026, 10, 10, 9), SL)), ['B7', 'B8', 'B9+B10']);
  assert.deepStrictEqual(s(B.planByProgress(rec, rows, names, new Date(2026, 10, 12, 9), SL)), ['B8', 'B9+B10', 'B11']);
});
t('sổ lớp: chỉ ghi tên bài, không ghi số', () => {
  const rec = { n: 9, d: '2026-11-10', b: ['Mạng', 'Kết nối các thiết bị', 'Các khái niệm cơ bản của trình duyệt Web', ''] };
  assert.deepStrictEqual(s(B.planByProgress(rec, rows, names, new Date(2026, 10, 10), SL)).slice(1), ['B8', 'B9']);
});
t('sổ lớp: chưa xếp bài sau → lấy tiếp theo PPCT; chưa ghi bài buổi này → theo số tiết', () => {
  const p1 = s(B.planByProgress({ n: 9, d: '2026-11-10', b: ['', 'Bài 8', '', ''] }, rows, names, new Date(2026, 10, 11), SL));
  assert.deepStrictEqual(p1, ['B8', 'Ôn tập 1', 'B9']);
  assert.deepStrictEqual(s(B.planByProgress({ n: 24, d: '2026-11-10', b: ['', '', '', ''] }, rows, names, new Date(2026, 10, 10), SL))[1], 'Ôn tập học kì 1');
});
t('sổ lớp: ôn tập nhận đúng tiết ôn gần nhất phía sau', () => {
  const p = B.planByProgress({ n: 7, d: '2026-11-10', b: ['Bài 20', 'Ôn tập', '', ''] }, rows, names, new Date(2026, 10, 10), SL);
  assert.strictEqual(p.nay[0].kind, 'on'); assert(rows.findIndex((r) => r.title === p.nay[0].title) > rows.findIndex((r) => r.bai === 20));
});
t('sổ lớp quá cũ, ngày hỏng, ngày tương lai → null (dùng lịch năm học)', () => {
  const r = (d) => B.planByProgress({ n: 9, d, b: ['', 'Bài 8', '', ''] }, rows, names, new Date(2026, 10, 10), SL);
  assert.deepStrictEqual([r('2026-09-01'), r(''), r('2027-01-01')], [null, null, null]);
});
t('mỗi bài trong PPCT có đủ 3 ý cần nhớ + 1 việc chuẩn bị, câu ngắn, không gạch ngang dài', () => {
  LV.forEach((lv) => {
    const g = json(`data/ic3/huong-dan/${lv}.json`), ns = namesOf(lv);
    Object.keys(ns).forEach((k) => {
      const d = B.describe({ bai: +k }, ppct[lv].rows, ns, g);
      assert(d.hoc.length === 3 && d.chuanBi && d.ten, `${lv} Bài ${k} thiếu hướng dẫn`);
      [...d.hoc, d.chuanBi].forEach((x) => assert(x.length <= 95 && !/—/.test(x), `${lv} Bài ${k}: ${x}`));
      assert(d.tim(ns[k]));
    });
  });
});
t('ôn tập, kiểm tra: nói rõ phạm vi, tìm đúng bộ câu có trong danh sách', () => {
  LV.forEach((lv) => ppct[lv].rows.filter((r) => !r.bai).forEach((r) => {
    const d = B.describe({ kind: r.kind, title: r.title }, ppct[lv].rows, namesOf(lv), {});
    assert(d.hoc.length === 3 && d.chuanBi);
  }));
  assert.match(B.describe({ kind: 'on', title: 'Ôn tập 1' }, rows, names, {}).hoc[0], /Bài 1 đến Bài \d+/);
});
t('khối 3–5 theo đúng phân phối chương trình của sổ điểm danh: đủ 60 tiết, đủ 35 bài đúng thứ tự, bộ câu có thật', () => {
  require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-ppct-so.js'), '--check'], { stdio: 'pipe' });
  global.window = global.window || {}; require('../../so-dau-bai/ppct-ic3.js');
  const so = json('data/ic3/ppct-so.json');
  [3, 4, 5].forEach((k) => {
    const lv = 'Spark__LV' + (k - 2), r = so[lv].rows, ns = namesOf(lv);
    assert.strictEqual(B.tongTiet(r), 60);
    assert.deepStrictEqual(r.filter((x) => x.bai).map((x) => x.bai), Array.from({ length: 35 }, (_, i) => i + 1), lv);
    window.PPCT_SEED['IC3_K' + k].forEach(([tiet, , ten]) => { const m = /^Bài (\d+):/.exec(ten); if (m) assert.deepStrictEqual(B.planByTiet(r, tiet).nay, [{ bai: +m[1] }], lv + ' tiết ' + tiet); });
    r.filter((x) => !x.bai).forEach((x) => { const d = B.describe({ kind: x.kind, title: x.title }, r, ns, {}); assert(Object.keys(man[lv]).some((n) => d.tim(n)), lv + ' ' + x.title); assert(!/undefined/.test(JSON.stringify(d))); });
  });
});
t('sổ thật: lớp 3 học 2 tiết mỗi tuần, tuần 28/12 là Bài 19; bài 2 tiết học tiếp ở buổi sau; "Ôn tập CĐ3" → Ôn tập 3', () => {
  const r = json('data/ic3/ppct-so.json').Spark__LV1.rows, ns = namesOf('Spark__LV1'), d28 = new Date(2026, 11, 28);
  assert.deepStrictEqual(s(B.planByTiet(r, B.periodFor(d28, lich.mocSo))), ['B18', 'B19', 'B20']);
  const rec = { n: 25, d: '2026-12-28', b: ['Bài 18', 'Bài 19', 'Bài 20', 'Bài 21', 'Bài 19'] };
  assert.deepStrictEqual(s(B.planByProgress(rec, r, ns, d28, SL)), ['B18', 'B19', 'B20']);
  assert.deepStrictEqual(s(B.planByProgress(rec, r, ns, new Date(2026, 11, 30), SL)), ['B18', 'B19', 'B20']);
  assert.deepStrictEqual(s(B.planByProgress({ n: 26, d: '2026-12-30', b: ['Bài 18', 'Bài 19', 'Bài 20', 'Bài 21'] }, r, ns, new Date(2027, 0, 4), SL)), ['B19', 'B20', 'B21']);
  assert.deepStrictEqual(s(B.planByProgress({ n: 20, d: '2026-12-09', b: ['Bài 15', 'Bài 16', 'Ôn tập CĐ3', 'Bài 17'] }, r, ns, new Date(2026, 11, 14), SL)), ['B16', 'Ôn tập 3', 'B17']);
});
t('mỗi bài có một tranh chủ đề', () => {
  const T = require('../tranh-bai.js');
  LV.forEach((lv) => Object.values(namesOf(lv)).forEach((ten) => assert(T.CO.includes(B.hinhOf(ten)), ten)));
  assert.deepStrictEqual(['Bài 18. Một số tính năng phổ biến trên Microsoft Excel', 'Bài 25. Tìm kiếm và thay thế', 'Bài 12. Tìm kiếm thông tin', 'Bài 8. Kết nối các thiết bị'].map(B.hinhOf), ['bangtinh', 'vanban', 'timkiem', 'mang']);
});
console.log(`bai-hoc-core: ${n} nhóm kiểm tra PASS`);
