/* node js/arena/__tests__/arena-hoc.test.js — luật câu hỏi và lượt ra sân (js/arena/arena-hoc.js) */
'use strict';
const assert = require('assert'); const H = require('../arena-hoc.js');
let dem = 0; const thu = (ten, f) => { f(); dem++; void ten; };
const NGAY = '2026-12-22';
const cau = (n) => Array.from({ length: n }, (_, i) => ({ text: 'Câu ' + i, options: ['a', 'b'], correctIdx: 0 }));

thu('thời gian đọc từ 1,5 đến 4,5 giây, câu dài đọc lâu hơn', () => {
  assert.strictEqual(H.thoiGianDoc({ text: 'Ngắn', options: ['a', 'b'] }), 1500);
  assert.strictEqual(H.thoiGianDoc({ text: 'x'.repeat(900), options: [] }), 4500);
  assert(H.thoiGianDoc({ text: 'x'.repeat(100), options: ['y'.repeat(40)] }) > H.thoiGianDoc({ text: 'x'.repeat(40), options: [] }));
});
thu('câu sai hỏi lại sau 2 câu, mỗi câu chỉ hỏi lại một lần; câu mới đi lần lượt trong bộ', () => {
  const bo = cau(10), T = { cau: 0, log: [] };
  const a = H.chonCau(T, bo); assert.strictEqual(a.q, bo[0]); assert.strictEqual(a.lai, false);
  assert.strictEqual(H.ghiSai(T, a.q), true); assert.strictEqual(H.ghiSai(T, a.q), false);
  T.cau = 1; assert.strictEqual(H.chonCau(T, bo).q, bo[1]);
  T.cau = 2; const b = H.chonCau(T, bo); assert.strictEqual(b.q, bo[0]); assert.strictEqual(b.lai, true);
  T.cau = 3; assert.strictEqual(H.chonCau(T, bo).q, bo[2]);
});
thu('chuỗi đúng tính từ câu vừa trả lời ngược lại', () => {
  assert.strictEqual(H.chuoi({ log: [{ ok: true }, { ok: false }, { ok: true }, { ok: true }] }), 2);
  assert.strictEqual(H.chuoi({ log: [{ ok: false }] }), 0);
});
thu('lượt ra sân: 2 lượt miễn phí, 5 câu đúng ở chế độ học thêm 1 lượt, câu đúng trong trò chơi không tính', () => {
  const p = {};
  let l = H.luotSan(p, NGAY); assert.deepStrictEqual([l.co, l.con, l.canThem], [2, 2, 5]);
  H.ghiTran(p, NGAY); H.ghiTran(p, NGAY); assert.strictEqual(H.luotSan(p, NGAY).con, 0);
  p.daily = { day: NGAY, correct: 6 }; H.ghiDungChoi(p, NGAY, 6); assert.strictEqual(H.luotSan(p, NGAY).con, 0, 'câu đúng trong trò chơi không ra lượt');
  p.daily.correct += 7; l = H.luotSan(p, NGAY); assert.deepStrictEqual([l.hoc, l.con, l.canThem], [7, 1, 3]);
  l = H.luotSan(p, '2026-12-23'); assert.deepStrictEqual([l.co, l.con], [2, 2], 'sang ngày mới có lại lượt miễn phí');
});
thu('câu sai của trận trước được hỏi đầu tiên ở trận sau, tối đa 2 câu, câu không còn trong bộ thì bỏ', () => {
  const bo = cau(8), p = {};
  H.nhoSai(p, [{ ok: false, q: bo[3] }, { ok: true, q: bo[4] }, { ok: false, q: bo[5] }, { ok: false, q: bo[6] }]);
  assert.deepStrictEqual(p.cauSai, ['Câu 5', 'Câu 6']);
  const T = { cau: 0, log: [] }; assert.strictEqual(H.onTruoc(T, p, bo), 2);
  const a = H.chonCau(T, bo); assert.strictEqual(a.on, true); assert.strictEqual(a.q, bo[5]);
  assert.strictEqual(H.ghiSai(T, a.q), false, 'câu ôn đã hỏi lại rồi thì không hẹn thêm');
  assert.strictEqual(H.onTruoc({ cau: 0, log: [] }, { cauSai: ['không có'] }, bo), 0);
  H.nhoSai(p, [{ ok: true, q: bo[0] }]); assert.deepStrictEqual(p.cauSai, []);
});
console.log(`arena-hoc: ${dem} kiểm tra đạt`);
