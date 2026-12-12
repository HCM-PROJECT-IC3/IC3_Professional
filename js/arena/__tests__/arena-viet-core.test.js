/* Chủ đề Việt Nam của Đấu trường: lịch âm và chọn chủ đề theo ngày.
   Chạy: node js/arena/__tests__/arena-viet-core.test.js */
const V = require('../arena-viet-core.js');
let bad = 0, n = 0;
const eq = (name, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.error(`✗ ${name}: có ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`); } };
const D = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const lu = (s) => { const l = V.lunarOf(D(s)); return [l.d, l.m, l.y, l.leap]; };

// Mùng 1 Tết Việt Nam (2007, 2030: lệch 1 ngày so với lịch Trung Quốc)
[['2007-02-17', 2007], ['2023-01-22', 2023], ['2024-02-10', 2024], ['2025-01-29', 2025], ['2026-02-17', 2026], ['2027-02-06', 2027], ['2028-01-26', 2028], ['2029-02-13', 2029], ['2030-02-02', 2030]]
  .forEach(([s, y]) => eq('mùng 1 Tết ' + y, lu(s), [1, 1, y, false]));
eq('Trung thu 2026', lu('2026-09-25'), [15, 8, 2026, false]);
eq('Giỗ Tổ 2025', lu('2025-04-07'), [10, 3, 2025, false]);
eq('Giỗ Tổ 2026', lu('2026-04-26'), [10, 3, 2026, false]);
eq('tháng 6 nhuận 2025', lu('2025-07-25'), [1, 6, 2025, true]);

const on = (s) => V.themeOn(D(s)).id;
[['2026-12-11', 'lang'], ['2026-12-22', 'quandoi'], ['2026-02-16', 'tet'], ['2026-02-17', 'tet'], ['2026-02-21', 'dongda'], ['2026-02-24', 'tet'], ['2026-02-27', 'lang'],
  ['2026-04-26', 'hungvuong'], ['2026-04-30', 'thongnhat'], ['2026-05-07', 'dienbien'], ['2026-06-05', 'biendao'], ['2026-09-02', 'quockhanh'], ['2026-09-25', 'trungthu'],
  ['2026-11-20', 'nhagiao'], ['2026-05-25', 'giong'], ['2026-11-23', 'ghengo'], ['2026-03-24', 'haibatrung']].forEach(([s, id]) => eq('chủ đề ngày ' + s, on(s), id));

// Mỗi dịp có ngày đều tới lượt mỗi năm, trong 10 năm liền
for (let y = 2026; y < 2036; y++) {
  const seen = new Set();
  for (let d = new Date(y, 0, 1); d.getFullYear() === y; d.setDate(d.getDate() + 1)) seen.add(V.themeOn(d).id);
  // 2029: rằm tháng Mười rơi đúng 20/11, Ngày Nhà giáo được ưu tiên nên hội đua ghe ngo nhường lượt
  eq('đủ dịp năm ' + y, V.THEMES.filter((t) => (t.from || t.lunar) && !seen.has(t.id)).map((t) => t.id), y === 2029 ? ['ghengo'] : []);
}
eq('tự chọn thắng theo ngày', V.pick('bachdang', D('2026-09-02')).id, 'bachdang');
eq('lựa chọn lạ thì theo ngày', V.pick('xyz', D('2026-09-02')).id, 'quockhanh');
eq('auto thì theo ngày', V.pick('auto', D('2026-09-02')).id, 'quockhanh');
// Các dịp trong năm học
[['2026-03-08', 'phunu'], ['2026-10-20', 'phunu'], ['2026-03-26', 'doan'], ['2026-04-21', 'sach'], ['2026-05-15', 'doi'], ['2026-05-19', 'sinhnhatbac'], ['2026-06-01', 'thieunhi'],
  ['2026-07-10', 'he'], ['2026-09-05', 'khaigiang'], ['2026-10-10', 'chuyendoiso'], ['2026-12-25', 'giangsinh'], ['2026-12-31', 'nammoi'], ['2027-01-01', 'nammoi'], ['2027-01-03', 'nammoi']].forEach(([s, id]) => eq('chủ đề ngày ' + s, on(s), id));
eq('ngày thường không có dịp', V.eventOn(D('2026-12-11')), null);
eq('giao thừa và mùng 1 là cùng 1 dịp', [V.eventOn(D('2026-12-31')).key, V.eventOn(D('2027-01-02')).key], ['nammoi|2027-01-01', 'nammoi|2027-01-01']);
eq('8/3 và 20/10 là 2 dịp khác nhau', [V.eventOn(D('2026-03-08')).key, V.eventOn(D('2026-10-20')).key], ['phunu|2026-03-08', 'phunu|2026-10-20']);
eq('còn mấy ngày thì hết dịp', [V.eventOn(D('2026-12-22')).left, V.eventOn(D('2026-12-23')).left], [1, 0]);
const up = V.upcoming(D('2026-12-11'));
eq('dịp kế tiếp sau 11/12/2026', [up[0].id, up[0].days, up[1].id, up[2].id], ['quandoi', 5, 'giangsinh', 'nammoi']);
eq('lịch xếp đúng thứ tự, không lặp', [up.every((e, i) => !i || e.days > up[i - 1].days), new Set(up.map((e) => e.key)).size], [true, up.length]);
eq('lịch 12 tháng đủ mọi dịp có ngày', V.THEMES.filter((t) => V.isEvent(t) && !up.some((e) => e.id === t.id)).map((t) => t.id), []);
eq('gọi từ giữa dịp Tết không lặp lại Tết năm đó', V.upcoming(D('2026-02-17')).filter((e) => e.key === 'tet|2026-02-17').length, 0);

// Sổ tem
{
  const p = { coins: 10 }, day = D('2026-12-22');
  eq('ngày thường không tính tem', [V.addStamp(p, 9, D('2026-12-11')), p], [null, { coins: 10 }]);
  eq('12 câu: chưa đủ', [V.addStamp(p, 12, day).fresh, p.coins, V.stampsFor(p, 'quandoi')], [false, 10, []]);
  const r = V.addStamp(p, 15, D('2026-12-23'));
  eq('đủ 20 câu: nhận tem + xu', [r.fresh, r.c, p.coins, V.stampsFor(p, 'quandoi')], [true, V.STAMP_GOAL, 10 + V.STAMP_XU, ['2026-12-23']]);
  eq('đã có tem thì không cộng xu nữa', [V.addStamp(p, 30, D('2026-12-23')).fresh, p.coins], [false, 10 + V.STAMP_XU]);
  V.addStamp(p, 20, D('2027-12-22'));
  eq('năm sau có tem mới', V.stampsFor(p, 'quandoi'), ['2027-12-22', '2026-12-23']);
  eq('hồ sơ hỏng không làm lỗi', V.addStamp({ tem: { 'quandoi|2026-12-22': 'x' } }, -3, day).c, 0);
}
// Câu đố
{
  const p = { coins: 0 }, k = V.byId('tet').quiz[2];
  eq('sai: chờ hôm sau', [V.answerQuiz(p, 'tet', k + 1, '2026-02-17'), V.quizState(p, 'tet', '2026-02-17'), V.answerQuiz(p, 'tet', k, '2026-02-17'), p.coins], [{ ok: false }, 'wait', null, 0]);
  eq('hôm sau đúng: được xu 1 lần', [V.answerQuiz(p, 'tet', k, '2026-02-18'), p.coins, V.answerQuiz(p, 'tet', k, '2026-02-19'), V.quizState(p, 'tet', '2026-02-19')], [{ ok: true }, V.QUIZ_XU, null, 'ok']);
}
eq('câu đố: 3 phương án khác nhau, 1 đáp án', V.THEMES.filter((t) => !t.quiz || t.quiz[1].length !== 3 || new Set(t.quiz[1]).size !== 3 || ![0, 1, 2].includes(t.quiz[2])).map((t) => t.id), []);
eq('id không trùng', new Set(V.THEMES.map((t) => t.id)).size, V.THEMES.length);
eq('đủ tên, dịp, chuyện kể, nhóm', V.THEMES.filter((t) => !t.name || !t.when || !t.fact || !V.GROUPS[t.group]).map((t) => t.id), []);
console.log(`${n - bad}/${n} đạt`);
process.exit(bad ? 1 : 0);
