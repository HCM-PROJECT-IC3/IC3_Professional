/* node js/tu-hoc/__tests__/on-lai.test.js — lịch ôn lại của trang Tự học. */
'use strict';
const assert = require('assert');
const { CACH, ngay, ghiKetQua, canOn, soCauMoiBai } = require('../on-lai.js');

const K = 'lop-3-bai-1';
let l = ghiKetQua({}, K, true, 100);
assert.deepStrictEqual(l[K], { nac: 0, den: 101 }, 'học xong: mai ôn');
assert.strictEqual(ghiKetQua(l, K, true, 100), l, 'học lại sớm mà đúng: giữ ngày hẹn');
assert.deepStrictEqual(ghiKetQua(l, K, false, 100)[K], { nac: 0, den: 101 }, 'học lại mà sai: mai ôn');

let h = 101; const cach = [];
for (let i = 0; i < 6; i++) { l = ghiKetQua(l, K, true, h); cach.push(l[K].den - h); h = l[K].den; }
assert.deepStrictEqual(cach, [3, 7, 14, 30, 30, 30], 'nhớ thì giãn dần, dừng ở 30 ngày');
const truoc = JSON.stringify(l);
assert.deepStrictEqual(ghiKetQua(l, K, false, h)[K], { nac: 0, den: h + 1 }, 'quên thì về bậc đầu');
assert.strictEqual(JSON.stringify(l), truoc, 'không sửa lịch cũ');

const hoc = (...so) => Object.fromEntries(so.map((s) => [`lop-3-bai-${s}`, 1]));
assert.deepStrictEqual(canOn({}, {}, 3, 100), [], 'chưa học gì');
assert.deepStrictEqual(canOn(hoc(12, 2, 1), {}, 3, 100), [1, 2, 12], 'học từ trước, chưa có lịch: ôn được ngay, xếp theo số bài');
assert.deepStrictEqual(canOn(hoc(1, 2, 3), { 'lop-3-bai-1': { nac: 0, den: 100 }, 'lop-3-bai-2': { nac: 0, den: 98 }, 'lop-3-bai-3': { nac: 0, den: 101 } }, 3, 100), [2, 1], 'trễ nhất trước, chưa tới hạn thì thôi');
assert.strictEqual(canOn(hoc(1, 2, 3, 4, 5, 6, 7), {}, 3, 100).length, 5, 'nhiều nhất 5 bài');
assert.deepStrictEqual(canOn({ 'lop-4-bai-1': 1 }, {}, 3, 100), [], 'không lẫn lớp khác');
assert.deepStrictEqual(canOn(hoc(1), { [K]: { nac: 0, den: 100 + CACH[4] + 1 } }, 3, 100), [1], 'đồng hồ máy từng chạy sai: không bị treo mãi');
assert.deepStrictEqual(canOn(hoc(1), { [K]: {} }, 3, 100), [1], 'lịch hỏng: coi như đến hạn');
assert.strictEqual(ngay(new Date(2026, 11, 30, 0, 5)), ngay(new Date(2026, 11, 30, 23, 55)), 'cùng một ngày theo giờ máy');
assert.strictEqual(ngay(new Date(2027, 0, 1, 0, 5)) - ngay(new Date(2026, 11, 31, 23, 55)), 1, 'qua nửa đêm là sang ngày');
assert.deepStrictEqual([1, 2, 3, 5].map(soCauMoiBai), [2, 2, 1, 1]);
console.log('on-lai: lịch ôn lại đúng');
