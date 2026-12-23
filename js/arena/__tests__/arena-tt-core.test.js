/* node js/arena/__tests__/arena-tt-core.test.js — luật 4 môn thể thao (js/arena/arena-tt-core.js) */
'use strict';
const assert = require('assert'); const K = require('../arena-tt-core.js');
let dem = 0; const thu = (ten, f) => { f(); dem++; void ten; };
const rngOf = (s) => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DT = 1 / 60, O = { x: 0, y: 0, giu: false, nhan: false };
/** Chơi trọn một trận; may(T, P) trả về nút bấm của từng nhịp. */
function choi(mon, muc, dungF, may, seed) {
  const r = rngOf(seed || 1), T = K.tranMoi({ mon, muc }); let nhip = 0;
  while (!K.het(T)) { const P = K.luot(T, dungF(T), r); let n = 0; while (!P.xong) { K.buoc(T, P, DT, Object.assign({}, O, may(T, P)), r); P.ev.length = 0; assert(++n < 60 * 90, mon + ': lượt không kết thúc'); } nhip += n; }
  T.giay = nhip * DT; return T;
}
// Người chơi giỏi: bấm gần đúng
const GIOI = {
  ro: (T, P) => (P.phase !== 'em' || P.bong || P.cho > 0 ? {} : P.nap ? { giu: P.luc < K.RO.dep - .01 || P.tg < .1 } : { nhan: true, giu: true }),
  day: (T, P) => ({ nhan: P.th < Math.PI && (Math.PI - P.th) / P.w < .22 }),
  sut: (T, P) => (P.phase === 'ngam' ? (P.ngam.x < 1.75 ? { x: 1, y: .5 } : P.nap ? { giu: P.luc < .74 } : { nhan: true, giu: true }) : P.phase === 'thu' || P.phase === 'bay2' ? (P.lo ? { x: Math.abs(P.dich.x - P.em.x) > .1 ? Math.sign(P.dich.x - P.em.x) : 0 } : {}) : {}),
  chay: (T, P) => { const o = P.ds.filter((x) => x.z > P.s + .1 && x.z < P.s + 9), z = o.length ? Math.min(...o.map((x) => x.z)) : 0, h = o.filter((x) => x.z === z), chan = (l) => h.find((x) => x.l === l), t = chan(P.l); if (!t) return {}; if (t.loai === 'rao') return { nhan: z - P.s < P.v * .30 }; const m = [0, -1, 1].find((l) => !chan(l) || chan(l).loai === 'rao'); return m < P.l ? { trai: true } : { phai: true }; },
};
const KHONG = () => ({});

thu('lực đúng vùng vàng thì bóng vào rổ từ mọi chỗ đứng', () => {
  for (const x of [-3, -1.5, 0, 1.5, 3]) for (const z of [-2.2, -1, 0, 1.2, 2.3]) { const T = K.tranMoi({ mon: 'ro', muc: 'kho' }), P = K.luot(T, true, rngOf(3)); P.em.x = x; P.em.z = z; let n = 0; while (P.con === 3 && n++ < 900) K.buoc(T, P, DT, Object.assign({}, O, GIOI.ro(T, P)), rngOf(3)); assert(T.em >= 2, `trượt ở ${x}, ${z}`); assert.strictEqual(T.em, K.xaRo(x, z) > K.RO.vong3 ? 3 : 2); }
});
thu('lực quá non hoặc quá già thì trượt', () => { for (const luc of [.15, .98]) { const T = K.tranMoi({ mon: 'ro', muc: 'de' }), r = rngOf(5), P = K.luot(T, true, r); let n = 0; while (P.con === 3 && n++ < 900) K.buoc(T, P, DT, Object.assign({}, O, P.bong || P.cho > 0 ? {} : P.nap ? { giu: P.luc < luc && P.tg < 1.12 } : { nhan: true, giu: true }), r); assert.strictEqual(T.em, 0, 'lực ' + luc); } });
thu('trả lời đúng được 3 quả ném, sai được 1', () => { const T = K.tranMoi({ mon: 'ro' }); assert.strictEqual(K.luot(T, true, Math.random).con, 3); assert.strictEqual(K.luot(T, false, Math.random).con, 1); assert.strictEqual(T.dung, 1); });
thu('nhảy dây: canh đúng thì đủ 20 cái mỗi lượt, đứng yên thì vướng', () => { for (const m of ['de', 'vua', 'kho']) assert.strictEqual(choi('day', m, () => true, GIOI.day).em, 100, m); assert.strictEqual(choi('day', 'de', () => true, KHONG).em, 0); });
thu('nhảy dây: trả lời đúng được vướng một lần', () => { const T = K.tranMoi({ mon: 'day', muc: 'de' }), P = K.luot(T, true, Math.random); let v = 0; while (!P.xong) { K.buoc(T, P, DT, O, Math.random); v += P.ev.filter((e) => e.k === 'vap').length; P.ev.length = 0; } assert.strictEqual(v, 2); });
thu('sút: ngoài khung, cột, trong khung', () => { assert.strictEqual(K.xetSut(3, 1), 'ngoai'); assert.strictEqual(K.xetSut(0, 2.5), 'ngoai'); assert.strictEqual(K.xetSut(2.2, 1), 'cot'); assert.strictEqual(K.xetSut(1.8, 1.2), ''); });
thu('sút: người chơi giỏi thắng nhiều hơn người bỏ mặc; đứng yên giữa khung vẫn có lúc đỡ được', () => { let a = 0, b = 0; for (let s = 1; s < 30; s++) { const T = choi('sut', 'vua', () => true, GIOI.sut, s); a += T.em - T.ban; const Z = choi('sut', 'vua', () => false, (t, P) => (P.phase === 'ngam' ? { nhan: P.t < .1, giu: true } : {}), s); b += Z.em - Z.ban; } assert(a > 60, 'giỏi ' + a); assert(b < 0, 'bỏ mặc ' + b); });
thu('chạy: mọi hàng rào luôn có làn qua được', () => { for (let s = 1; s < 60; s++) { const T = K.tranMoi({ mon: 'chay', muc: 'kho' }), P = K.luot(T, true, rngOf(s)); const z = [...new Set(P.ds.map((o) => o.z))]; z.forEach((q) => { const h = P.ds.filter((o) => o.z === q); assert(h.length < 3 || h.some((o) => o.loai === 'rao')); }); assert(z.length >= 4); } });
thu('chạy: biết né và nhảy thì về nhất cả ba mức, không làm gì thì thua mức vừa', () => { for (const m of ['de', 'vua', 'kho']) { const T = choi('chay', m, () => true, GIOI.chay, 4); assert.strictEqual(K.hang(T), 1, m + ' vấp ' + T.vap); } assert(K.hang(choi('chay', 'vua', () => false, KHONG, 4)) > 1); });
thu('một trận dài vừa phải (dưới 4 phút, chưa tính đọc câu hỏi)', () => { for (const m of Object.keys(K.MON)) { const T = choi(m, 'vua', () => true, GIOI[m], 2); assert(T.giay > 15 && T.giay < 240, m + ' ' + T.giay); } });
thu('ghi hồ sơ: xu, số trận, kỷ lục từng môn', () => { const p = { coins: 5 }, T = choi('day', 'de', () => true, GIOI.day), r = K.ghi(p, T); assert.strictEqual(r.kq, 'thang'); assert.strictEqual(p.coins, 5 + 15 + 3); assert.deepStrictEqual([p.tt.day.tran, p.tt.day.thang, p.tt.day.ky], [1, 1, 100]); });
thu('thử thách hôm nay: cùng ngày cùng thử thách, đủ 4 môn trong tháng, xu cộng một lần', () => {
  assert.deepStrictEqual(K.thuThach('2027-01-05').chu, K.thuThach('2027-01-05').chu); const mon = new Set(); for (let d = 1; d <= 28; d++) mon.add(K.thuThach('2027-02-' + String(d).padStart(2, '0')).mon); assert.strictEqual(mon.size, 4);
  let ngay = ''; for (let d = 1; d < 400 && !ngay; d++) { const k = 'n' + d, t = K.thuThach(k); if (t.mon === 'day' && t.chu === 'nhảy qua mốc') ngay = k; } assert(ngay);
  const p = { coins: 0 }, r1 = K.ghi(p, choi('day', 'de', () => true, GIOI.day), ngay), c1 = p.coins, r2 = K.ghi(p, choi('day', 'de', () => true, GIOI.day), ngay);
  assert.strictEqual(r1.thu, 15); assert.strictEqual(r2.thu, 0); assert.strictEqual(p.coins - c1, r2.xu); assert.strictEqual(K.ghi({ coins: 0 }, choi('day', 'de', () => true, GIOI.day)).thu, 0);
});
thu('thử thách trận: 2 việc học + 1 việc của môn, đổi theo trận, chấm khi hết trận, +2 xu mỗi việc', () => {
  ['ro', 'day', 'sut', 'chay'].forEach((mon) => {
    const T = K.tranMoi({ mon, muc: 'de' }); T.thu = K.thuTran(T, 0); assert.deepStrictEqual(T.thu.slice(0, 2).map((x) => x.id), ['tl', 'lien']); assert.notStrictEqual(K.thuTran(T, 1)[2].id, T.thu[2].id);
  });
  const T = K.tranMoi({ mon: 'sut', muc: 'de' }); T.thu = K.thuTran(T, 0); ['ok', 'ok', 'ok', 'sai', 'ok'].forEach((v) => { T.log.push({ ok: v === 'ok' }); if (v === 'ok') T.dung++; }); T.cau = T.toiDa; T.em = 3; T.ban = 1;
  assert(!K.tienDoTran(T, T.thu[0], false).dat, 'tỉ lệ chỉ chấm khi hết trận'); assert(T.thu.every((x) => K.tienDoTran(T, x, true).dat));
  const p = { coins: 0 }, r = K.ghi(p, T); assert.strictEqual(r.tt.filter((x) => x.dat).length, 3); assert.strictEqual(p.coins, r.xu); assert.strictEqual(p.tt.sut.thu, 1);
  const U = K.tranMoi({ mon: 'chay', muc: 'de' }); U.thu = K.thuTran(U, 1); U.vap = 1; assert(!K.tienDoTran(U, U.thu[2], true).dat);
});
console.log(`arena-tt-core: ${dem} kiểm tra đạt`);
