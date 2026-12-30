/* node js/services/__tests__/anh-an-toan.test.js — ảnh đại diện từ Firestore phải được lọc trước khi trang chèn vào HTML. */
'use strict';
const assert = require('assert');
const kho = { gv1: { avatar: 'x" onerror="alert(1)', bio: 'a' }, gv2: { avatar: 'data:image/jpeg;base64,/9j/4AAQ==' }, gv3: { avatar: 'data:image/svg+xml;base64,AAAA' } };
const snap = (id) => ({ id, exists: !!kho[id], data: () => kho[id] });
const col = { limit: () => ({ get: async () => Object.keys(kho).map(snap) }), doc: (id) => ({ get: async () => snap(id) }) };
global.window = globalThis;
globalThis.EduFirebase = { db: { collection: () => col } };
require('../profile-cache-service.js');
const P = globalThis.EduProfileCache;
(async () => {
  assert.strictEqual((await P.get('gv1')).avatar, '', 'đọc lẻ: chuỗi chèn mã bị bỏ');
  const all = await P.getAll({ force: true });
  assert.strictEqual(all.gv1.avatar, '', 'đọc cả bảng: chuỗi chèn mã bị bỏ');
  assert.strictEqual(all.gv1.bio, 'a');
  assert.strictEqual(all.gv2.avatar, kho.gv2.avatar, 'ảnh thật giữ nguyên');
  assert.strictEqual(all.gv3.avatar, '', 'SVG chứa được mã: không nhận');
  const to = 'data:image/jpeg;base64,' + 'A'.repeat(300000);
  assert.strictEqual(P.anhAnToan(to), to, 'ảnh lớn vẫn lọc được');
  [null, undefined, 5, {}, 'javascript:alert(1)', to + '"'].forEach((x) => assert.strictEqual(P.anhAnToan(x), ''));
  console.log('anh-an-toan: đạt');
})().catch((e) => { console.error(e); process.exit(1); });
