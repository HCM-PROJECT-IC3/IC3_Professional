/* node js/tu-hoc/__tests__/tu-hoc.test.js — mọi bài của trang Tự học Tin soạn được, đáp án đúng, hoạt động có thật. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const S = require('../soan-bai.js');
const { THU, LOP } = require('../noi-dung.js');

const DL = path.resolve(__dirname, '../../../data/ic3');
const doc = (f) => JSON.parse(fs.readFileSync(path.join(DL, f), 'utf8'));
const manifest = doc('minitests-manifest.json');
let soBai = 0;
const dungO = [0, 0, 0, 0];

for (const [lop, { ma, chuDe, thu }] of Object.entries(LOP)) {
  const bai = S.cacBai(manifest[ma]), y = doc(`huong-dan/${ma}.json`);
  assert.deepStrictEqual(bai.map((b) => b.so), Array.from({ length: 35 }, (_, i) => i + 1), `lớp ${lop}: đủ bài 1 đến 35`);
  assert.strictEqual(thu.length, 35, `lớp ${lop}: 35 hoạt động`);
  assert.strictEqual(chuDe[chuDe.length - 1][1], 35, `lớp ${lop}: chủ đề cuối kết thúc ở bài 35`);
  chuDe.forEach((c, i) => assert(i === 0 || c[1] > chuDe[i - 1][1], `lớp ${lop}: chủ đề "${c[0]}" sai thứ tự`));
  bai.forEach((b) => {
    const ten = `lớp ${lop} bài ${b.so}`, cauHoi = doc(b.tep), theo = new Map(cauHoi.map((q) => [q.question, q]));
    assert(THU[thu[b.so - 1]], `${ten}: không có hoạt động "${thu[b.so - 1]}"`);
    assert(y[b.so] && y[b.so].hoc.length === 3 && y[b.so].chuanBi, `${ten}: thiếu 3 ý chính`);
    for (const luot of [0, 1, 2]) {
      const r = S.soan(cauHoi, `lop-${lop}-bai-${b.so}:${luot}`), het = [r.doan, r.suaLoi, ...r.luyen];
      assert.strictEqual(r.luyen.length, 5, `${ten}: đủ 5 câu luyện`);
      assert.strictEqual(new Set(het.map((c) => c.hoi)).size, 7, `${ten}: không trùng câu`);
      het.forEach((c) => {
        const q = theo.get(c.hoi); assert.deepStrictEqual(c.dung, q.correct, ten);
        assert(c.vi, `${ten}: thiếu lời giải thích`); assert(c.dung.every((d) => c.chon.includes(d)), `${ten}: đáp án phải nằm trong lựa chọn`);
        if (!c.nhieu && c !== r.suaLoi) dungO[c.chon.indexOf(c.dung[0])]++;
      });
      assert(!r.suaLoi.dung.includes(r.suaLoi.sai) && !r.suaLoi.chon.includes(r.suaLoi.sai) && r.suaLoi.chon.length === 3, `${ten}: câu Tìm lỗi`);
    }
    soBai++;
  });
}
const tb = dungO.reduce((a, b) => a + b) / 4;
assert(dungO.every((n) => Math.abs(n - tb) < tb * 0.15), 'Vị trí đáp án đúng phải rải đều: ' + dungO);

const dung = new Set(Object.values(LOP).flatMap((l) => l.thu));
for (const [k, h] of Object.entries(THU)) {
  assert(dung.has(k), `hoạt động "${k}" không bài nào dùng`);
  assert(h.hoi, k);
  if (h.kieu === 'nhom') { h.mon.forEach((m) => assert(m[0] && h.nhom[m[1]] && m[2], `${k}: món "${m[0]}"`)); h.nhom.forEach((g, i) => assert(h.mon.some((m) => m[1] === i), `${k}: nhóm "${g}" trống`)); }
  if (h.kieu === 'thuTu') assert(h.buoc.length >= 4 && new Set(h.buoc).size === h.buoc.length, k);
}

const q = { nhieu: true, dung: ['a', 'b'] };
assert(S.dungHet(q, ['b', 'a']) && !S.dungHet(q, ['a']) && !S.dungHet(q, ['a', 'b', 'c']));
assert.strictEqual(S.gonLoi('Theo bài học, tập tin có tên.'), 'Tập tin có tên.');
assert.deepStrictEqual(S.xao([1, 2, 3, 4], S.maySo('x')), S.xao([1, 2, 3, 4], S.maySo('x')));
console.log(`✓ ${soBai} bài, ${Object.keys(THU).length} hoạt động, đáp án rải đều ${dungO.join('/')}`);
