/* Test: js/arena/arena-guard.js — chạy: node tests/arena-guard.test.js */
'use strict';
const G = require('../js/arena/arena-guard.js');
let failures = 0;
function eq(label, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + (pass ? '' : '  => ' + JSON.stringify(actual) + ' (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}
const ok = { text: 'Phím tắt sao chép là gì?', options: ['Ctrl+C', 'Ctrl+V', 'Ctrl+X', 'Ctrl+Z'], correctIdx: 0 };
eq('câu đúng giữ nguyên', G.check(ok), null);
eq('thiếu đề', G.check({ ...ok, text: '   ' }), 'thiếu nội dung câu hỏi');
eq('ít hơn 2 đáp án', G.check({ ...ok, options: ['A'], correctIdx: 0 }), 'ít hơn 2 đáp án');
eq('đáp án trống', G.check({ ...ok, options: ['A', '', 'C'] }), 'có đáp án để trống');
eq('đáp án trùng (khác hoa/thường, dấu cách)', G.check({ ...ok, options: ['Ctrl+C', 'ctrl+c ', 'X'] }), 'hai đáp án trùng nhau');
eq('đáp án đúng ngoài danh sách', G.check({ ...ok, correctIdx: 4 }), 'đáp án đúng nằm ngoài danh sách lựa chọn');
eq('thiếu correctIdx thì bỏ qua (không đoán)', G.check({ text: 'x', options: ['a', 'b'] }), null);
eq('nối cặp lệch', G.check({ kind: 'match', text: 'Nối', left: ['a', 'b'], right: ['1'] }), 'nối cặp lệch số mục hai cột');
eq('nối cặp ổn', G.check({ kind: 'match', text: 'Nối', left: ['a', 'b'], right: ['2', '1'] }), null);
const r = G.clean([ok, { ...ok, options: ['A', 'A'] }, ok]);
eq('clean: giữ 2, bỏ 1', [r.deck.length, r.dropped.length, r.dropped[0].i], [2, 1, 1]);
const all = G.clean([{ text: 'x', options: ['A', 'A'] }]);
eq('clean: loại hết thì giữ nguyên bộ gốc', [all.deck.length, all.dropped.length], [1, 0]);
eq('clean: đầu vào lạ', G.clean(null), { deck: [], dropped: [] });
process.exit(failures ? 1 : 0);
