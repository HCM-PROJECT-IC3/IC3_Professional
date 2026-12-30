// node --test js/arena/__tests__/arena-mach-core.test.js : mạch nối các phòng với hoạt động thật, chuỗi việc trong ngày.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const M = require('../arena-mach-core.js'), VP = require('../../ve-phong.js'), K = require('../arena-toa-nha-core.js'), GOC = path.join(__dirname, '../../..');
const kho = (o) => (k) => (k in o ? o[k] : null);

test('mọi việc nằm ở phòng có thật, trang sang tới có thật và có nút về', () => {
  Object.keys(M.VIEC).forEach((ph) => {
    assert.ok(K.phong(ph), ph);
    M.VIEC[ph].forEach((v) => {
      assert.ok(v.chu && v.k, ph); if (v.k !== 'trang') return;
      const f = path.join(GOC, 'trang', v.den.split(/[?#]/)[0]); assert.ok(fs.existsSync(f), v.den); assert.match(fs.readFileSync(f, 'utf8'), /js\/ve-phong\.js/, v.den + ' chưa có nút về phòng');
    });
  });
  M.CN.forEach(([ph, chu]) => assert.ok(M.viecCua(ph).some((v) => v.chu === chu && v.ma), ph));
});
test('mọi lớp học đều học được bài đúng khối của mình', () => {
  K.PHONG.filter((p) => p.loai === 'lop').forEach((p) => { const ds = M.viecCua(p.id).filter((v) => v.k === 'trang'); assert.ok(ds.length >= 2 && ds.every((v) => v.den.endsWith('#lop-' + p.id[0])), p.id); });
});
test('dem đọc đúng chỗ từng trang lưu, dữ liệu hỏng thì là 0', () => {
  const d = kho({ tuhoc_v1: { 'lop-3-bai-1': 2 }, tuhoc_toan_v1: { 'lop-3-bai-1': 1 }, eduquiz_gamestate: { gameCounts: { 'memory-game': 4 } }, eduquiz_khampha_v1: { lan: 3 } });
  assert.deepStrictEqual(['hoc', 'tro:memory-game', 'tro:battle-quiz', 'khampha'].map((m) => VP.dem(m, d)), [3, 4, 0, 3]);
  assert.strictEqual(VP.dem('thethao', d, { tt: { ro: { tran: 2 }, day: { tran: 1 } }, cau: { tran: 5 } }), 8);
  assert.strictEqual(VP.dem('tran', d, { games: 7 }), 7);
  ['hoc', 'tro:x', 'khampha', 'tran', 'thethao', 'hanhtrinh', ''].forEach((m) => { assert.strictEqual(VP.dem(m, () => null, null), 0); assert.strictEqual(VP.dem(m, () => 'hỏng', { tt: 5, quest: 1 }), 0); });
});
test('một ngày: làm tới đâu cộng xu tới đó, không cộng hai lần, đủ chuỗi thì thưởng thêm', () => {
  const p = { games: 5, coins: 100, tt: {}, toaNha: { ghe: { ph: '5b', so: 3 } } }, d = { tuhoc_v1: { a: 1 } }, o = { homNay: '2026-12-30', doc: kho(d), on: 4 };
  assert.strictEqual(M.kiem(p, o).xu, 0);
  const n = p.ngayHoc; assert.deepStrictEqual(n.ds.map((v) => v.id), ['lop', 'tin', 'on', 'cn', 'td']); assert.strictEqual(n.ds[0].ph, '5b'); assert.strictEqual(M.tiep(n).i, 1);
  d.tuhoc_v1 = { a: 2 };
  assert.deepStrictEqual(M.kiem(p, o).moi.map((v) => v.id), ['lop']); assert.strictEqual(M.kiem(p, o).xu, 0); assert.strictEqual(p.coins, 105); assert.strictEqual(M.tiep(n).v.id, 'tin');
  p.games = 6; o.on = 2; p.tt.ro = { tran: 1 };
  const cn = n.ds[3]; if (cn.ma === 'khampha') d.eduquiz_khampha_v1 = { lan: 1 }; else d.eduquiz_gamestate = { gameCounts: { [cn.ma.slice(4)]: 1 } };
  const r = M.kiem(p, o); assert.strictEqual(r.moi.length, 4); assert.ok(r.du); assert.strictEqual(p.coins, 105 + 4 * M.XU_VIEC + M.XU_DU);
  assert.strictEqual(M.tiep(n), null); assert.strictEqual(n.du, 1); assert.strictEqual(M.kiem(p, o).xu, 0);
  o.homNay = '2026-12-31'; o.on = 0; assert.strictEqual(M.kiem(p, o).xu, 0);
  assert.strictEqual(p.ngayHoc.ds.length, 4); assert.strictEqual(p.ngayHoc.du, 1); assert.notStrictEqual(p.ngayHoc.ds[2].ph, cn.ph);
});
test('hồ sơ hỏng thì lập lại chuỗi việc', () => {
  [null, 5, { ngay: '2026-12-30' }, { ngay: '2026-12-30', ds: 1, xong: 1 }].forEach((x) => { const p = { ngayHoc: x }; M.kiem(p, { homNay: '2026-12-30', doc: () => null, on: 0 }); assert.strictEqual(p.ngayHoc.ds.length, 4); });
});
test('câu đố về thiết bị: đáp án khớp nhóm ghi trên thẻ thiết bị', () => {
  const co = new Set();
  for (let i = 0; i < 400; i++) {
    const q = M.cauDo(K.TB, Math.random, ''), nhom = K.TB[q.k][1]; co.add(q.k); assert.strictEqual(q.chon.length, 3);
    if (/^Thiết bị (vào|ra)$/.test(nhom)) assert.strictEqual(q.chon[q.dung], nhom, q.k);
    if (nhom === 'Thiết bị vào và ra') assert.strictEqual(q.dung, 2, q.k);
  }
  assert.ok(co.size > 10); assert.notStrictEqual(M.cauDo(K.TB, () => 0, 'camVat').k, 'camVat');
});
