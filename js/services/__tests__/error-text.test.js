// js/firebase-config.js § eduErrorText — lỗi Firebase ra câu tiếng Việt, lỗi khác giữ nguyên (13/12/2026).
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', '..', 'firebase-config.js'), 'utf8');
const head = src.slice(0, src.indexOf('(function () {'));
const window = {};
new Function('window', head)(window);
const t = window.eduErrorText;
let n = 0;
function ok(name, cond) { assert.ok(cond, name); n++; console.log('PASS ', name); }

ok('có hàm eduErrorText trước khi khởi tạo Firebase', typeof t === 'function');
ok('permission-denied → tiếng Việt', /chưa có quyền/.test(t({ code: 'permission-denied', message: 'Missing or insufficient permissions.' })));
ok('mã có tiền tố firestore/ cũng dịch', /chưa có quyền/.test(t({ code: 'firestore/permission-denied' })));
ok('resource-exhausted → báo hết lượt và giờ mở lại', /Hết lượt miễn phí/.test(t({ code: 'resource-exhausted' })));
ok('unavailable → báo mạng', /mạng/.test(t({ code: 'unavailable' })));
ok('lỗi không có mã → giữ câu gốc', t(new Error('Sheet trả về 404')) === 'Sheet trả về 404');
ok('mã lạ → giữ câu gốc', t({ code: 'xyz', message: 'gốc' }) === 'gốc');
ok('null → không vỡ', typeof t(null) === 'string');
ok('không câu tiếng Anh của Firebase lọt ra', !/Missing or insufficient/.test(t({ code: 'permission-denied', message: 'Missing or insufficient permissions.' })));
console.log(`\nTất cả PASS (${n})`);
