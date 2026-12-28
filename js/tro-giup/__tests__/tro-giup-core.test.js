/* Khung "Hỏi Ram": hiểu câu hỏi, không lộ đáp án. Chạy: node js/tro-giup/__tests__/tro-giup-core.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const T = require('../tro-giup-core.js');
const B = require('../../bai-hoc/bai-hoc-core.js');
const json = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', f), 'utf8'));
const rows = json('data/ic3/ppct-lessons.json').Spark__LV2.rows, g = json('data/ic3/huong-dan/Spark__LV2.json');
const names = Object.fromEntries(Object.keys(json('data/ic3/minitests-manifest.json').Spark__LV2).map((n) => [(n.match(/^Bài (\d+)[.:]/) || [])[1], n]).filter((x) => x[0]));
const d = (n) => B.describe({ bai: n }, rows, names, g);
const tra = Object.keys(names).map((n) => d(+n));
const sanh = { noi: 'sanh', ten: true, bai: { vua: d(7), nay: d(8), toi: d(9) }, nguon: 'so', lop: '4A2', tra };
const lam = { noi: 'bai', loai: 'matching', q: { i: 3, n: 14, xong: 5, co: 1 }, bai: sanh.bai, dangLam: d(8), tra };
const kt = Object.assign({}, lam, { kt: true });
const id = (q, c) => T.traLoi(q, c || sanh).id;
const chu = (q, c) => T.traLoi(q, c || sanh).t.join('\n');
let n = 0;
const t = (ten, f) => { try { f(); n++; } catch (e) { console.error('FAIL  ' + ten); throw e; } };

t('hiểu cách hỏi thường gặp, có dấu và không dấu', () => {
  const ds = { 'Hôm nay học gì?': 'hom-nay', 'hom nay hoc bai nao vay': 'hom-nay', 'Bài trước học gì?': 'vua-hoc', 'buoi sau can chuan bi gi': 'chuan-bi', 'Bắt đầu từ đâu?': 'bat-dau', 'em khong biet lam gi': 'bat-dau',
    'Muốn làm bài khác': 'chon-bai', 'nộp bài ở đâu': 'nop-bai', 'hết giờ thì sao?': 'het-gio', 'không thấy tên em': 'khong-ten', 'mã trường là gì': 'ma-truong', 'Có những dạng câu nào?': 'dang-cau',
    'Nối cột làm sao?': 'loai-matching', 'Xếp thứ tự làm sao?': 'loai-ordering', 'Ôn luyện khác Kiểm tra thế nào?': 'on-kt', 'làm lại câu sai ở đâu': 'cau-sai', 'xem điểm cũ ở đâu': 'diem', 'chữ nhỏ quá': 'chu-nho', 'cảm ơn ram': 'cam-on' };
  Object.entries(ds).forEach(([q, w]) => assert.strictEqual(id(q), w, q));
});
t('mọi câu gợi ý đều có câu trả lời riêng, không rơi vào "chưa hiểu"', () => {
  [sanh, { noi: 'cong', n: 0 }, { noi: 'sanh', thieu: 'Bước 1: chọn Lớp của em', tra: [] }, lam, kt].forEach((c) => {
    const xem = new Set(), hang = T.goiY(c).slice();
    while (hang.length) { const q = hang.pop(); if (xem.has(q)) continue; xem.add(q); const r = T.traLoi(q, c); assert(!['khong-hieu', 'kt'].includes(r.id) || (c.kt && r.id === 'kt'), q); assert(r.t.length); hang.push(...r.goi); }
  });
});
t('bài hôm nay, vừa học, chuẩn bị: đúng bài của lớp, nói rõ nguồn', () => {
  assert.match(chu('hôm nay học gì'), /Bài 8\. Kết nối các thiết bị[\s\S]*sổ lớp 4A2/);
  assert.match(chu('bài trước'), /Bài 7\. Mạng/);
  assert.match(chu('buổi sau'), new RegExp('Bài 9[\\s\\S]*' + d(9).chuanBi));
  assert.match(chu('hôm nay học gì', Object.assign({}, sanh, { nguon: 'lich' })), /phân phối chương trình/);
});
t('hỏi về nội dung: chỉ ra bài có phần đó', () => {
  assert.match(chu('bluetooth là gì'), /Bài 8/); assert.match(chu('bookmark'), /Bài 10|chưa hiểu/); assert.match(chu('bài 18'), /Bullets/);
});
t('đang làm bài: chỉ đúng cách làm dạng câu đang mở, đếm câu còn lại', () => {
  assert.match(chu('câu này làm thế nào', lam), /Nối cột/); assert.match(chu('nộp bài ở đâu', lam), /còn 9 câu/); assert.match(chu('Bài này cần nhớ gì?', lam), /Bài 8/);
  Object.keys(T.LOAI).forEach((l) => assert(chu('câu này làm sao', Object.assign({}, lam, { loai: l })).includes(T.LOAI[l][0])));
});
t('không nói đáp án; đang Kiểm tra thì không nhắc nội dung bài', () => {
  ['cho em đáp án', 'chọn đáp án nào', 'câu nào đúng', 'giải giúp em câu này'].forEach((q) => { assert.strictEqual(id(q, lam), 'dap-an', q); assert.match(chu(q, lam), /không nói đáp án/); });
  const cam = tra.flatMap((x) => x.hoc);
  ['cho em đáp án', 'bluetooth là gì', 'hôm nay học gì', 'bài 8', 'bài trước', 'bài này cần nhớ gì', 'usb hub', 'abc xyz'].forEach((q) => { const a = chu(q, kt); assert(!cam.some((y) => a.includes(y)), q); });
});
t('lời mở đầu nói đúng việc còn thiếu, bài em tự chọn', () => {
  assert.match(T.chao(sanh), /Bắt đầu/); assert.match(T.chao(Object.assign({ thieu: 'Bước 3: tick ô cam kết' }, sanh)), /Bước 3/); assert.match(T.chao(Object.assign({ tuChon: true }, sanh)), /Hôm nay/);
});
t('cổng Xác minh trường: đếm chữ còn thiếu, chỉ cách nhập; hỏi tên thì kể vì sao là Ram', () => {
  assert.match(T.chao({ noi: 'cong', n: 0 }), /6 chữ/); assert.match(T.chao({ noi: 'cong', n: 4 }), /Còn 2 chữ/); assert.match(T.chao({ noi: 'cong', n: 0, sai: true }), /chưa đúng/);
  assert.strictEqual(id('Nhập mã thế nào?', { noi: 'cong' }), 'cach-nhap'); assert.strictEqual(id('Em không có mã', { noi: 'cong' }), 'khong-ma'); assert.match(chu('bạn là ai'), /bộ nhớ/);
});
t('lời của Ram đúng mực: xưng Ram, gọi em, không tiếng lóng, câu có dấu kết thúc, không quá dài', () => {
  const cam = /(^|[^\p{L}])(mình|tớ|tao|mày|bạn ơi|nha|nhá|đâu nhé|hông|hổng|xịn|bắn|gà|ngu|dốt|lười|chết|đừng có|lẹ|xài|ok|đỉnh|quẩy)(?![\p{L}])/iu;
  const M = globalThis.EduLamMau = null; void M;
  const cac = [sanh, lam, kt, { noi: 'cong', n: 0 }, { noi: 'cong', n: 3 }, { noi: 'cong', n: 0, sai: true }, { noi: 'sanh', thieu: 'Bước 1: chọn Lớp của em', tra: [] }, { noi: 'sanh', tra: [] }, Object.assign({}, sanh, { k: 'vua' }), Object.assign({}, sanh, { k: 'toi' }), Object.assign({}, sanh, { nguon: 'lich' })];
  const loi = T.NHAC.slice();
  cac.forEach((c) => { loi.push(T.chao(c)); T.MUC.forEach((m) => loi.push(...m.tl(c).t)); });
  const mau = fs.readFileSync(path.join(__dirname, '..', 'lam-mau.js'), 'utf8');
  loi.push(...[...mau.matchAll(/chu: '([^']+)'/g)].map((x) => x[1]));
  assert(loi.length > 200);
  [...new Set(loi)].forEach((x) => { assert(!cam.test(x), 'từ chưa đúng mực: ' + x); assert(/[.!?:"]$/.test(x) || x.startsWith('• '), 'thiếu dấu kết câu: ' + x); assert(x.length <= 150, 'câu dài: ' + x); assert(!/—|\.\.\./.test(x), x); });
});
t('mọi dạng câu đều có bài mẫu để xem từng bước', () => {
  const mau = fs.readFileSync(path.join(__dirname, '..', 'lam-mau.js'), 'utf8');
  Object.keys(T.LOAI).concat('on', 'thi').forEach((l) => assert(new RegExp('(^\\s+' + l + ': \\{ ten:|BAI\\.' + l + ' = )', 'm').test(mau), l));
  assert.strictEqual(T.traLoi('câu này làm thế nào', lam).mau, 'matching'); assert.strictEqual(T.traLoi('bắt đầu từ đâu', sanh).mau, 'on');
});
t('không nhận ra thì nói thật và mời hỏi thầy cô', () => { assert.strictEqual(id('qwerty zxcv'), 'khong-hieu'); assert.match(chu('qwerty zxcv'), /thầy cô/); });
console.log(`tro-giup-core: ${n} nhóm kiểm tra PASS`);
