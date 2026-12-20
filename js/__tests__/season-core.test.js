/* Mùa, buổi, thời tiết, dịp lễ của trường (js/season-core.js) + tranh Sân trường vẽ được mọi cảnh.
   Chạy: node js/__tests__/season-core.test.js */
'use strict';
const assert = require('assert');
const S = require('../season-core.js');
let n = 0;
const t = (ten, f) => { f(); n++; void ten; };
const d = (y, m, dd, h, mi) => new Date(y, m - 1, dd, h || 9, mi || 0);

t('mùa theo tháng', () => {
  assert.deepStrictEqual([1, 2, 4, 5, 7, 8, 10, 11, 12].map((m) => S.muaOf(d(2026, m, 10))), ['dong', 'xuan', 'xuan', 'he', 'he', 'thu', 'thu', 'dong', 'dong']);
});
t('buổi theo giờ', () => {
  assert.deepStrictEqual([[6, 0], [10, 29], [10, 30], [13, 29], [13, 30], [17, 59], [18, 0], [23, 0], [3, 0]].map(([h, m]) => S.buoiOf(d(2026, 5, 1, h, m))),
    ['sang', 'sang', 'trua', 'trua', 'chieu', 'chieu', 'toi', 'toi', 'toi']);
});
t('thời tiết: cùng ngày thì cùng kiểu (cả lớp thấy giống nhau), đúng bảng của mùa', () => {
  for (let k = 0; k < 400; k++) {
    const a = new Date(2026, 0, 1 + k, 8), b = new Date(2026, 0, 1 + k, 20), m = S.muaOf(a);
    assert.strictEqual(S.troiOf(a, m), S.troiOf(b, m));
    assert(({ xuan: ['phun', 'may', 'nang'], he: ['mua', 'may', 'nang'], thu: ['gio', 'mua', 'nang'], dong: ['may', 'phun', 'nang'] })[m].includes(S.troiOf(a, m)));
  }
  // đủ các kiểu trong một năm (không kẹt một kiểu)
  const kieu = new Set(Array.from({ length: 365 }, (_, k) => { const x = new Date(2026, 0, 1 + k); return S.troiOf(x, S.muaOf(x)); }));
  assert.deepStrictEqual([...kieu].sort(), ['gio', 'may', 'mua', 'nang', 'phun']);
});
t('dịp lễ: Tết, Trung thu, khai giảng, 20/11, nghỉ hè', () => {
  assert.strictEqual(S.dipOf(d(2026, 2, 10)), 'tet');      // Tết 17/2/2026
  assert.strictEqual(S.dipOf(d(2027, 1, 25)), 'tet');      // Tết 6/2/2027
  assert.strictEqual(S.dipOf(d(2026, 9, 20)), 'trungthu'); // Rằm 25/9/2026
  assert.strictEqual(S.dipOf(d(2026, 9, 3)), 'khaigiang');
  assert.strictEqual(S.dipOf(d(2026, 11, 18)), 'nhagiao');
  assert.strictEqual(S.dipOf(d(2026, 6, 15)), 'he');
  assert.strictEqual(S.dipOf(d(2026, 3, 20)), '');
  assert.strictEqual(S.dipOf(d(2026, 12, 12)), '');
});
t('?canh= đè từng phần, chữ lạ bỏ qua; tên đọc được', () => {
  const c = S.tuUrl('?a=1&canh=thu,toi,mua,trungthu', d(2026, 5, 1, 9));
  assert.deepStrictEqual([c.mua, c.buoi, c.troi, c.dip], ['thu', 'toi', 'mua', 'trungthu']);
  assert.strictEqual(c.ten, 'Mùa thu · Buổi tối · Mưa rào · Tết Trung thu');
  const k = S.tuUrl('?canh=xyz,<b>,khong', d(2026, 9, 3, 15));
  assert.deepStrictEqual([k.mua, k.buoi, k.dip], ['thu', 'chieu', '']);
  assert.strictEqual(S.tuUrl('', d(2026, 5, 1, 9)).mua, 'he');
  assert.strictEqual(S.tuUrl('?canh=dong,toi,nang,khong').ten, 'Mùa đông · Buổi tối · Trời quang', 'tối không ghi nắng');
});
t('lời chào: theo buổi, không có dấu chấm than, xưng em', () => {
  for (const mua of ['xuan', 'he', 'thu', 'dong']) for (const buoi of ['sang', 'trua', 'chieu', 'toi']) for (const troi of ['nang', 'may', 'mua', 'phun', 'gio']) for (const dip of ['', 'tet', 'trungthu', 'khaigiang', 'nhagiao', 'he']) {
    const s = S.loiChao({ mua, buoi, troi, dip });
    assert(s.startsWith('Chào buổi ') && !s.includes('!') && s.length < 90, s);
  }
});
t('tranh Sân trường: mọi cảnh vẽ được, không gradient, không NaN; hạt mưa/lá có số lượng nhỏ', () => {
  globalThis.window = globalThis;
  require('../arena/arena-ban-core.js'); require('../arena/arena-ban-art.js'); require('../arena/arena-san-art.js');
  const A = globalThis.EduArenaSanArt, cu = A.bg('san');
  for (const mua of ['xuan', 'he', 'thu', 'dong']) for (const buoi of ['sang', 'trua', 'chieu', 'toi']) for (const troi of ['nang', 'may', 'mua', 'phun', 'gio']) for (const dip of ['', 'tet', 'trungthu', 'khaigiang', 'nhagiao']) for (const khu of ['san', 'cong']) {
    const v = A.bg(khu, { tv: true }, { mua, buoi, troi, dip });
    assert(!/NaN|undefined|gradient/.test(v), `${khu} ${mua} ${buoi} ${troi} ${dip}`);
    const h = A.hat({ mua, buoi, troi, dip });
    assert((h.match(/<i /g) || []).length <= 26);
  }
  assert.strictEqual(A.bg('san'), cu, 'không truyền cảnh → tranh như cũ');
  assert(A.bg('san', null, { mua: 'xuan', buoi: 'sang', troi: 'nang', dip: 'tet' }).includes('CHÚC MỪNG NĂM MỚI'));
  const dem = A.lop('san', { tin: true }, { mua: 'he', buoi: 'toi', troi: 'nang', dip: '' }).nen;
  assert(!dem.includes('#e8c47c') && dem.includes('#f2c765') && !dem.includes('<!--'), 'đêm: tường tối đi, đèn trong phòng giữ nguyên màu sáng');
  assert.notStrictEqual(A.bg('san', null, { mua: 'thu', buoi: 'sang', troi: 'nang', dip: '' }), A.bg('san', null, { mua: 'he', buoi: 'sang', troi: 'nang', dip: '' }), 'lá cây đổi theo mùa');
});
t('lịch sự kiện cả năm: đang vào dịp + sự kiện kế tiếp, đếm ngược đúng ngày', () => {
  const L = (y, m, dd) => S.lich(d(y, m, dd));
  const a = L(2026, 12, 16);
  assert.deepStrictEqual([a.nay.id, a.nay.con, a.toi.id, a.toi.con], ['giangsinh', 9, 'giangsinh', 9]);
  const b = L(2026, 12, 28); // Năm mới 2027: còn 4 ngày, ngày lễ thuộc năm sau
  assert.deepStrictEqual([b.nay.id, b.nay.con, b.nay.ngay.getFullYear()], ['tetduong', 4, 2027]);
  assert.strictEqual(L(2026, 12, 25).nay.con, 0, 'đúng ngày lễ: còn 0 (Hôm nay)');
  assert.strictEqual(L(2026, 12, 26).nay.id, 'tetduong', 'qua Giáng sinh: ưu tiên dịp sắp tới (Năm mới) hơn dịp vừa qua');
  assert.strictEqual(L(2026, 11, 21).nay, null, 'qua 20/11 (sau: 0) → hết trang trí');
  assert.deepStrictEqual([L(2027, 1, 20).nay.id, L(2027, 1, 20).nay.con], ['tet', 17]); // Tết 6/2/2027
  const c = L(2026, 10, 1); // ngoài dịp → chỉ có sự kiện kế tiếp
  assert.deepStrictEqual([c.nay, c.toi.id, c.toi.con], [null, 'phunuvn', 19]);
  assert.deepStrictEqual([L(2026, 9, 1).nay.id, L(2026, 9, 3).nay.id, L(2026, 9, 20).nay.id], ['quockhanh', 'khaigiang', 'trungthu']);
  const h = L(2027, 7, 10);
  assert.deepStrictEqual([h.nay.id, h.nay.con, h.toi.id], ['he', null, 'quockhanh']);
  // mỗi ngày trong 3 năm đều có sự kiện kế tiếp (không bao giờ trống), số ngày đếm ngược ≥ 0
  for (let k = 0; k < 365 * 3; k++) {
    const x = S.lich(new Date(2026, 0, 1 + k, 9));
    assert(x.toi && x.toi.con >= 0 && x.toi.con < 100 && (x.toi.con < 60 || x.nay) && x.toi.ten && x.toi.loi, `ngày ${k}`);
    if (x.nay && x.nay.con !== null) assert(x.nay.con >= -6 && x.nay.con <= 21);
  }
  assert.strictEqual(S.ngayTuUrl('?ngay=2027-02-01').getDate(), 1);
  assert.strictEqual(S.ngayTuUrl('?ngay=2027-02-31'), null);
  assert.strictEqual(S.ngayTuUrl('?ma-truong'), null);
  assert.strictEqual(S.tuUrl('?canh=giangsinh,toi').sk, 'giangsinh');
});
console.log(`✓ season-core: ${n} nhóm kiểm tra`);
