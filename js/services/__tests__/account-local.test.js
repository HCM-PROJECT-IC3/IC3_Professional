/* Test js/services/account-local.js — máy dùng chung: dữ liệu riêng (bộ đề, bản nháp, key AI) tách theo tài khoản.
   Chạy: node js/services/__tests__/account-local.test.js */
'use strict';
const path = require('path');

let failures = 0;
function eq(label, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + label + '  =>  ' + JSON.stringify(actual) + (pass ? '' : '  (expected ' + JSON.stringify(expected) + ')'));
  if (!pass) failures++;
}

function mkLs() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}
const AL = require(path.join(__dirname, '..', 'account-local.js'));
const ls = mkLs();
ls.setItem('ic3_custom_sets', '[{"id":"a","title":"Đề của A"}]');
ls.setItem('eduquiz_ai_v1', '{"key":"KEY-A"}');
ls.setItem('ic3_theme', 'dark');

eq('đăng nhập đầu tiên: dữ liệu cũ (chưa gắn chủ) thuộc về người này, không đổi gì', [AL.switchTo('A', ls), ls.getItem('ic3_custom_sets'), ls.getItem(AL.OWNER)], [false, '[{"id":"a","title":"Đề của A"}]', 'A']);
eq('cùng tài khoản đăng nhập lại: không đổi', AL.switchTo('A', ls), false);
eq('tài khoản B đăng nhập: không thấy bộ đề và key AI của A; cài đặt chung (giao diện) giữ nguyên',
  [AL.switchTo('B', ls), ls.getItem('ic3_custom_sets'), ls.getItem('eduquiz_ai_v1'), ls.getItem('ic3_theme')], [true, null, null, 'dark']);
ls.setItem('ic3_custom_sets', '[{"id":"b","title":"Đề của B"}]');
eq('A đăng nhập lại: lấy lại đúng dữ liệu của A, B được cất riêng',
  [AL.switchTo('A', ls), ls.getItem('ic3_custom_sets'), ls.getItem('eduquiz_ai_v1'), Object.keys(JSON.parse(ls.getItem(AL.VAULT)))], [true, '[{"id":"a","title":"Đề của A"}]', '{"key":"KEY-A"}', ['B']]);
eq('B quay lại: đúng đề của B', [AL.switchTo('B', ls), ls.getItem('ic3_custom_sets')], [true, '[{"id":"b","title":"Đề của B"}]']);
eq('không có uid (chưa đăng nhập): không làm gì', AL.switchTo('', ls), false);

console.log(failures ? `\n${failures} FAIL` : '\nTất cả PASS');
process.exit(failures ? 1 : 0);
