/* Tủ đồ và nhân vật của em: luật mua/mặc, câu đố mỗi ngày, và mọi món đều có tranh lành.
   Chạy: node js/arena/__tests__/arena-ban.test.js */
'use strict';
const assert = require('assert');
const B = require('../arena-ban-core.js');
require('../arena-ban-art.js');
const ART = globalThis.EduArenaBan;
let n = 0;
const t = (ten, f) => { f(); n++; void ten; };

t('chuỗi lạ, thiếu, quá dài đều về bộ đồ hợp lệ', () => {
  ['', 'x.y.z', null, undefined, 42, 'dinh.b', '<b>.a.a.a.a.a', 'a'.repeat(500), { ao: 'codo' }].forEach((v) => assert(B.valid(B.pack(v)), String(v)));
  assert(!B.valid('dinh.b') && !B.valid('') && !B.valid(null) && !B.valid('dinh.b.dongphuc.khong.khong.<i>'));
  assert.strictEqual(B.norm({ ao: 'codo' }).ao, 'codo');
});
t('bộ đồ theo tên: cố định và chỉ gồm món có sẵn', () => {
  for (let i = 0; i < 300; i++) {
    const l = B.ofName('Bạn ' + i);
    assert.deepStrictEqual(l, B.ofName('Bạn ' + i));
    B.NGAN.forEach((k) => assert.strictEqual(B.find(k, l[k])[2], 0));
  }
});
t('mua: trừ đúng giá một lần, thiếu xu thì không đổi gì', () => {
  const p = { coins: 40 };
  assert.strictEqual(B.wear(p, 'Bin', 'ao', 'codo'), false);
  assert.deepStrictEqual(B.buy(p, 'Bin', 'ao', 'codo'), { ok: true });
  assert.strictEqual(p.coins, 10); assert.strictEqual(B.norm(p.ban).ao, 'codo');
  assert.deepStrictEqual(B.buy(p, 'Bin', 'ao', 'codo'), { ok: true }); assert.strictEqual(p.coins, 10);
  const truoc = JSON.stringify(p);
  assert.deepStrictEqual(B.buy(p, 'Bin', 'tay', 'may'), { ok: false, thieu: 40 }); assert.strictEqual(JSON.stringify(p), truoc);
  assert.strictEqual(B.buy(p, 'Bin', 'ao', 'khongco').ok, false);
  assert(B.wear(p, 'Bin', 'ao', 'dongphuc') && B.wear(p, 'Bin', 'ao', 'codo'));
});
t('đố vui: 5 câu mỗi ngày, sai không có xu, sang ngày mới thì đếm lại', () => {
  const p = { coins: 0 }, kq = [true, false, true, true, true, true].map((d) => B.doDone(p, '2026-12-12', d));
  assert.deepStrictEqual(kq, [2, 0, 2, 2, 2, 0]); assert.strictEqual(p.coins, 8);
  assert.strictEqual(B.doLeft(p, '2026-12-12'), 0); assert.strictEqual(B.doLeft(p, '2026-12-13'), 5);
});
t('câu để đố: ngắn, không cần hình', () => {
  const q = { text: 'Câu ngắn', options: ['a', 'b'] };
  assert(B.doHop(q) && !B.doHop({ ...q, img: 'x.png' }) && !B.doHop({ ...q, text: 'x'.repeat(200) }) && !B.doHop({ ...q, options: ['a'] }));
});
t('mọi món đều có tranh: thẻ đóng mở đủ, không NaN/undefined, khác nhau trong cùng ngăn', () => {
  B.NGAN.forEach((k) => {
    const ra = B.KHO[k].items.map(([id]) => ART.svg(B.norm({ toc: 'dinh', da: 'b', ao: 'dongphuc', [k]: id })));
    ra.forEach((s, i) => {
      assert(!/NaN|undefined|null/.test(s), k + i);
      const stack = [];
      for (const m of s.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/gi)) { if (m[1]) assert.strictEqual(stack.pop(), m[2], k + i); else if (!m[3]) stack.push(m[2]); }
      assert.strictEqual(stack.length, 0);
    });
    assert.strictEqual(new Set(ra).size, ra.length, 'trùng tranh ở ngăn ' + k);
  });
});
t('người lớn, học sinh trang Gọi tên và mọi dáng: tranh lành, đủ lớp cho CSS cử động', () => {
  const lanh = (s, ten) => {
    assert(!/NaN|undefined|null|\sid="/.test(s), ten);
    const stack = [];
    for (const m of s.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/gi)) { if (m[1]) assert.strictEqual(stack.pop(), m[2], ten); else if (!m[3]) stack.push(m[2]); }
    assert.strictEqual(stack.length, 0, ten);
  };
  const lon = ART.LON.map((k) => ART.lon(k, 'that')); lon.forEach((s, i) => lanh(s, ART.LON[i])); assert.strictEqual(new Set(lon).size, 11);
  for (let i = 0; i < 24; i++) { const s = ART.kid(i); lanh(s, 'kid' + i); ['np-disc', 'np-pose-stand', 'np-pose-run', 'np-mouth-o', 'np-tears', 'leg leg-l', 'arm arm-r'].forEach((c) => assert(s.includes(c), c)); }
  ['trongtai', 'thumon', 'bitmat'].forEach((vai) => { const s = ART.kid(6, { vai }); lanh(s, vai); assert.notStrictEqual(s, ART.kid(6)); });
  B.KHO.ao.items.forEach(([ao]) => B.KHO.toc.items.forEach(([toc]) => [{ dang: 'xom' }, { dang: 'ngoi', doc: true }, { doc: true, lat: true, cap: true }, { lat: true, cap: true }].forEach((q) => {
    const s = ART.svg({ ao, toc, dau: 'non', tay: 'co' }, { that: true, ...q }); lanh(s, ao + toc); assert.strictEqual(s.includes('bn-sau'), !!q.lat);
  })));
});
t('phòng mở dần theo số trận: em mới chỉ có Lớp học và Phòng Tin học', () => {
  const mo = (g) => Object.keys(B.PHONG).filter((id) => B.daMo({ games: g }, id)).join();
  assert.strictEqual(mo(0), 'lop,tin'); assert.strictEqual(mo(1), 'lop,tin,tv'); assert.strictEqual(mo(2), 'lop,tin,tv,tt'); assert.strictEqual(mo(3), 'lop,tin,tv,tt,bt');
  assert.strictEqual(B.daMo({}, 'tin'), true); assert.strictEqual(B.daMo({ games: 9 }, 'khongco'), false);
});
t('nhiệm vụ dẫn em đi lần lượt từng phòng, phòng của nhiệm vụ luôn đã mở', () => {
  const p = { games: 0 }, di = [];
  for (let k = 0; k < 12; k++) {
    const nv = B.nhiemVu(p, { correct: 20, goal: 20 });
    di.push(nv.id);
    if (nv.phong) assert(B.daMo(p, nv.phong), nv.id);
    if (!nv.phong) break;
    if (nv.phong === 'tin') p.games++; else p.sanDi = Object.assign({}, p.sanDi, { [nv.phong]: 1 });
  }
  assert.deepStrictEqual(di, ['tin1', 'tv', 'tin2', 'tt', 'tin3', 'bt', 'xong']);
  assert.strictEqual(B.nhiemVu({ games: 5, sanDi: { tv: 1, tt: 1, bt: 1 } }, { correct: 4, goal: 20 }).phong, 'tin');
  Object.values(B.PHONG).forEach((x) => assert(x.ten && x.muc && !/!| — /.test(x.muc)));
});
t('việc trong ngày: Luyện → Ôn câu sai (mỗi ngày 1 lần) → Hành trình → xong; mỗi lúc chỉ 1 việc, có bước i/n', () => {
  const homNay = '2026-12-22', p = { games: 9, sanDi: { tv: 1, tt: 1, bt: 1 } };
  let nv = B.nhiemVu(p, { correct: 7, goal: 20 }, { on: 4, ht: 0, homNay });
  assert.deepStrictEqual([nv.id, nv.phong, nv.tien.co, nv.tien.can, nv.buoc.i, nv.buoc.n], ['ngay', 'tin', 7, 20, 1, 3]);
  assert(!/\d+\/|đã đúng/.test(nv.viec), 'chữ không nhắc lại số đã có trên thanh tiến độ');
  // trận quiz Hành trình cũng tính câu đúng: vào Phòng Truyền thống không bị coi là nhầm phòng, chữ nói rõ
  assert(/Hành trình/.test(nv.viec) && B.vaoPhong(p, 'tt', nv) === 'vao' && B.vaoPhong(p, 'tv', nv) === 'nham');
  nv = B.nhiemVu(p, { correct: 20, goal: 20 }, { on: 4, ht: 0, homNay });
  assert.deepStrictEqual([nv.id, nv.phong, nv.buoc.i], ['on', 'tv', 2]);
  p.sanDi.tvNgay = homNay; // đã vào Thư viện hôm nay
  nv = B.nhiemVu(p, { correct: 20, goal: 20 }, { on: 4, ht: 1, homNay });
  assert.deepStrictEqual([nv.id, nv.phong, nv.tien.co, nv.buoc.i, nv.buoc.n], ['ht', 'tt', 1, 3, 3]);
  nv = B.nhiemVu(p, { correct: 20, goal: 20 }, { on: 4, ht: 3, homNay });
  assert.deepStrictEqual([nv.id, nv.phong, nv.buoc.i, nv.buoc.n], ['xong', null, 3, 3]);
  // hôm sau: bước ôn quay lại nếu còn câu đến hạn; không có câu đến hạn thì không có bước ôn
  assert.strictEqual(B.nhiemVu(p, { correct: 20, goal: 20 }, { on: 2, ht: 0, homNay: '2026-12-23' }).id, 'on');
  const k = B.nhiemVu(p, { correct: 0, goal: 20 }, { on: 0, ht: 0, homNay: '2026-12-23' });
  assert.strictEqual(k.buoc.n, 2);
  // Hành trình: đọc số nhiệm vụ đã xong mà không tạo dữ liệu mới
  assert.strictEqual(B.htXong({ quest: { day: { date: homNay, done: ['a', 'b'] } } }, homNay), 2);
  assert.strictEqual(B.htXong({ quest: { day: { date: '2026-12-21', done: ['a'] } } }, homNay), 0);
  assert.strictEqual(B.htXong({}, homNay), 0);
});
t('vào phòng: khoá, nhầm hay vào; Lớp học luôn vào được (có mã của thầy cô là vào ngay)', () => {
  const moi = { games: 0 }, nv = B.nhiemVu(moi);
  assert.strictEqual(B.vaoPhong(moi, 'tv', nv), 'khoa'); assert.strictEqual(B.vaoPhong(moi, 'tin', nv), 'vao'); assert.strictEqual(B.vaoPhong(moi, 'lop', nv), 'vao');
  const cu = { games: 1 }, nv2 = B.nhiemVu(cu);
  assert.strictEqual(nv2.phong, 'tv'); assert.strictEqual(B.vaoPhong(cu, 'tin', nv2), 'nham'); assert.strictEqual(B.vaoPhong(cu, 'tv', nv2), 'vao');
  assert.strictEqual(B.vaoPhong(cu, 'tin', { phong: null }), 'vao');
});
t('thầy cô, bác bảo vệ, cô căn-tin: tranh lành, mỗi người một vẻ', () => {
  const ra = ART.LON.map((k) => ART.lon(k));
  assert(ra.length >= 8 && new Set(ra).size === ra.length);
  ra.forEach((s) => { assert(!/NaN|undefined|null/.test(s)); assert.strictEqual((s.match(/<svg/g) || []).length, (s.match(/<\/svg>/g) || []).length); });
});
console.log(`OK ${n} nhóm kiểm tra Tủ đồ`);
