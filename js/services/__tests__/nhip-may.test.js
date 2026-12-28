// js/nhip-may.js: máy chậm = dưới 28 khung/giây. node js/services/__tests__/nhip-may.test.js
'use strict';
const assert = require('assert');
const N = require('../../nhip-may.js');
const moc = (fps, giay) => Array.from({ length: Math.round(fps * giay) + 1 }, (_, i) => i * 1000 / fps);
assert.strictEqual(Math.round(N._nhip(moc(60, 1.5))), 60);
assert.strictEqual(N._laCham(moc(60, 1.5)), false, 'máy thường 60 khung/giây');
assert.strictEqual(N._laCham(moc(30, 1.5)), false, 'màn hình tiết kiệm pin 30 khung/giây không phải máy chậm');
assert.strictEqual(N._laCham(moc(15, 1.5)), true, 'máy chậm 15 khung/giây');
assert.strictEqual(N._laCham([0]), false, 'chưa đủ số liệu thì không kết luận là chậm');
let goi = 0;
N.khiCham(() => goi++);
assert.strictEqual(goi, 0, 'chưa biết máy chậm thì chưa gọi');
N.cham = true;
N.khiCham(() => goi++);
assert.strictEqual(goi, 1, 'đã biết máy chậm thì gọi ngay');
console.log('✔ nhip-may: 7 kiểm tra');
