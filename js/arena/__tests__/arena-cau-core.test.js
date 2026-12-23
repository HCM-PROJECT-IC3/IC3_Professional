/* Sân cầu lông: đường bay, canh nhịp, luật giao cầu, hồ sơ. Chạy: node js/arena/__tests__/arena-cau-core.test.js */
'use strict';
const assert = require('assert');
const K = require('../arena-cau-core.js'), rngFrom = (require('../arena-core.js'), globalThis.EduArenaCore.rngFrom);
let n = 0; const t = (ten, f) => { try { f(); n++; } catch (e) { e.message = ten + ': ' + e.message; throw e; } };

t('mọi kiểu đánh, từ mọi chỗ hợp lý: qua lưới, rơi gần chỗ ngắm (không gió)', () => {
  const cao = { bong: 1.9, nang: .5, nho: 1.8, luoi: 1.0, dap: 2.2, tat: 1.3, day: .7, giaocao: .9, giaongan: .9 };
  Object.keys(K.KIEU).forEach((k) => [1.4, 2.6, 4.6].forEach((z) => [-1.8, 0, 1.8].forEach((x) => [1, -1].forEach((ph) => {
    const nho = /nho|luoi|ngan/.test(k), d = K.danh([x, cao[k], z * ph], [-x * .8, -ph * (nho ? 1.4 : 3.8)], k, [0, 0]);
    assert(!d.cham && d.luoi > K.LUOI, `${k} vướng lưới từ ${x},${z}: ${d.luoi}`);
    assert(K.trong(d.roi, -ph), `${k} ra ngoài từ ${x},${z}: ${d.roi}`);
    if (!K.KIEU[k].cang) assert(Math.hypot(d.roi[0] + x * .8, d.roi[1] + ph * (nho ? 1.4 : 3.8)) < .25, `${k} lệch: ${d.roi}`);
  }))));
});
t('đập nhanh hơn tạt, tạt nhanh hơn bổng; đập đẹp nhanh hơn đập thường', () => {
  const f = (k, y, m) => K.danh([0, y, 3], [0, -3.8], k, [0, 0], m).t;
  assert(f('dap', 2.3) < f('tat', 1.4) && f('tat', 1.4) < f('bong', 1.9)); assert(f('dap', 2.3, 1.15) < f('dap', 2.3, .75));
});
t('gió ngang đẩy cầu theo hướng gió', () => { const a = K.danh([0, 1.9, 4], [0, -4], 'bong', [0, 0]).roi[0], b = K.danh([0, 1.9, 4], [0, -4], 'bong', [1.5, 0]).roi[0]; assert(b > a + .4 && b < a + 3, `${a} ${b}`); });
t('đánh vào lưới thì cầu rơi bên phía người đánh', () => { const d = K.bay([0, 1, 3], [0, 0, -14], [0, 0]); assert(d.cham && d.roi[1] > 0); });
t('điểm đánh: đứng đúng chỗ thì có, đứng xa thì không, lao người thì với xa hơn', () => {
  const d = K.danh([0, 1.9, -4], [1, 4], 'bong', [0, 0]), c = K.choDon(d, 0, 1, 2);
  const q = K.diem(d, 0, c.x, c.z, 1); assert(q && q.cao > .5); assert(!K.diem(d, 0, c.x - 1.9, c.z, 1)); assert(K.diem(d, 0, c.x - 1.9, c.z, 1, K.TAM_LAO));
});
t('canh nhịp: đúng lúc thì đẹp, lệch dần thì tốt, yếu, trượt; mức khó khắt khe hơn', () => {
  assert.deepStrictEqual([0, .2, .4, .9].map((x) => K.nhip(x, 'de')), ['dep', 'tot', 'yeu', '']);
  assert.strictEqual(K.nhip(.1, 'de'), 'dep'); assert.strictEqual(K.nhip(.1, 'kho'), 'tot'); assert.strictEqual(K.nhip(-.1, 'de'), 'tot');
});
t('chọn cú theo độ cao cầu', () => {
  const r = rngFrom(3), k = (nut, y, z) => K.chonCu(nut, y, z || 3, 1, [0, 0], 'tot', r).kieu;
  assert.deepStrictEqual([k('dap', 2.2), k('dap', 1.3), k('dap', .5), k('bong', 1.8), k('bong', .5), k('nho', 1.8), k('nho', .9, 1.2)], ['dap', 'tat', 'day', 'bong', 'nang', 'nho', 'luoi']);
  for (let i = 0; i < 200; i++) { const c = K.chonCu('bong', 1.8, 4, 1, [i % 3 - 1, 1], 'dep', r); assert(K.trong(K.danh([0, 1.8, 4], c.dich, c.kieu, [0, 0]).roi, -1), 'cú đẹp phải trong sân'); }
});
t('chỉ bên giao cầu ghi điểm; đúng thì em giao và thêm cú đập mạnh', () => {
  const T = K.tranMoi({ muc: 'de', san: 'nha', dich: 5, soCau: 40 });
  assert.strictEqual(K.traLoi(T, false), 'ban'); assert.deepStrictEqual(K.xongPha(T, 'em', 4), { diem: '', het: false }); assert.strictEqual(T.em, 0);
  assert.strictEqual(K.traLoi(T, true), 'em'); assert.strictEqual(T.suc, 1); assert.strictEqual(K.xongPha(T, 'em', 6).diem, 'em');
  K.traLoi(T, true); assert.strictEqual(K.xongPha(T, 'ban', 2).diem, ''); K.traLoi(T, false); assert.strictEqual(K.xongPha(T, 'ban', 2).diem, 'ban');
  assert.deepStrictEqual([T.em, T.ban, T.dai], [1, 1, 6]);
  for (let i = 0; i < 9; i++) K.traLoi(T, true); assert.strictEqual(T.suc, 3);
});
t('trận luôn kết thúc: chạm điểm hoặc hết câu', () => { const T = K.tranMoi({ muc: 'x', san: 'y', dich: 99, soCau: 3 }); assert.deepStrictEqual([T.muc, T.san, T.dich, T.toiDa], ['de', 'nha', 5, 3]); let h; for (let i = 0; i < 3; i++) { K.traLoi(T, false); h = K.xongPha(T, 'em', 1); } assert(h.het && K.ketQua(T) === 'hoa'); });
t('ghi hồ sơ: xu theo câu đúng, thắng 2 trận mở Bãi biển; không trả lời đúng câu nào thì không có xu', () => {
  const p = { coins: 0 }; assert(K.daMo(p, 'nha') && !K.daMo(p, 'bien'));
  const tran = (em, ban, dung) => ({ muc: 'vua', em, ban, dung, dai: 8, log: Array(6).fill({}) });
  assert.deepStrictEqual(K.ghi(p, tran(5, 1, 6)).moi, []); assert.strictEqual(p.coins, 22);
  assert.deepStrictEqual(K.ghi(p, tran(5, 1, 6)).moi, ['bien']); assert(K.daMo(p, 'bien') && !K.daMo(p, 'dinh')); assert.strictEqual(p.games, 2);
  assert.strictEqual(K.ghi(p, tran(0, 5, 0)).xu, 0); assert.strictEqual(p.cau.chuoi, 0);
});
t('bạn máy: pha cầu dài dần thì dễ hỏng hơn, mức khó ít hỏng hơn', () => {
  const dem = (m, so) => { const r = rngFrom(9); let k = 0; for (let i = 0; i < 4000; i++) k += K.banHong(m, so, 10, r); return k / 4000; };
  assert(dem('de', 2) > dem('kho', 2)); assert(dem('kho', 30) > .4);
});
t('đúng liền 3 câu thì bạn bị dồn ở pha sau; sai thì hết', () => {
  const T = K.tranMoi({ muc: 'vua', san: 'nha', dich: 5, soCau: 20 }), tra = (ok) => { T.log.push({ ok }); K.traLoi(T, ok); };
  tra(true); tra(true); assert(!T.ep); tra(true); assert(T.ep && T.chuoiMax === 3); K.xongPha(T, 'em', 2); assert(!T.ep); tra(false); assert(!T.ep && T.chuoi === 0 && T.chuoiMax === 3);
});
t('điểm quyết định: chỉ khi bên đang giao còn 1 điểm', () => {
  const T = K.tranMoi({ muc: 'de', san: 'nha', dich: 5, soCau: 20 }); T.em = 4; T.giao = 'em'; assert.strictEqual(K.diemQuyet(T), 'em'); T.giao = 'ban'; assert.strictEqual(K.diemQuyet(T), ''); T.ban = 4; assert.strictEqual(K.diemQuyet(T), 'ban');
});
t('thử thách trận: việc đầu là học, đổi việc thứ ba theo trận, chấm đúng và thưởng xu', () => {
  const T = K.tranMoi({ muc: 'de', san: 'nha', dich: 5, soCau: 20 }); T.thu = K.thuThach(T, 0);
  assert.strictEqual(T.thu[0].id, 'tl'); assert.notStrictEqual(K.thuThach(T, 0)[2].id, K.thuThach(T, 1)[2].id);
  for (let i = 0; i < 5; i++) { T.log.push({ ok: true }); K.traLoi(T, true); K.xongPha(T, 'em', 2); }
  T.dep = 3; assert(T.thu.every((x) => K.tienDo(T, x, true).dat), JSON.stringify(T.thu.map((x) => K.tienDo(T, x, true))));
  assert(!K.tienDo(T, T.thu[0], false).dat, 'tỉ lệ đúng chỉ chấm khi hết trận');
  const p = {}, r = K.ghi(p, T); assert.strictEqual(r.tt.filter((x) => x.dat).length, 3); assert.strictEqual(r.xu, Math.min(46, 5 * 3 + 2 + 6));
  assert.strictEqual(p.cau.thu, 1); assert(r.ky.some(([k]) => k === 'lien'));
  const U = K.tranMoi({ muc: 'de', san: 'nha', dich: 5, soCau: 20 }); U.thu = K.thuThach(U, 2); U.giao = 'ban'; K.xongPha(U, 'ban', 1); assert.strictEqual(U.thu[2].id, 'giu'); assert(!K.tienDo(U, U.thu[2], true).dat);
});
t('dò nhanh (không giữ mẫu) cho cùng chỗ rơi với đường bay đầy đủ', () => {
  const a = K.bay([0, 1.8, 3], [0, 6, -9], [.4, 0]), b = K.bay([0, 1.8, 3], [0, 6, -9], [.4, 0], 1); assert.deepStrictEqual(a.roi, b.roi); assert.strictEqual(b.ds, null);
});
console.log(`arena-cau-core: ${n} kiểm tra đạt`);
