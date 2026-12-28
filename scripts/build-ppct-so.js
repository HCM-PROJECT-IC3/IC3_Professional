/* ============================================================
   scripts/build-ppct-so.js — phân phối chương trình của SỔ ĐIỂM DANH (js/so-dau-bai/ppct-ic3.js, trích từ tab BÁO GIẢNG
   của FORM QUẢN LÝ LỚP 3/4/5) → data/ic3/ppct-so.json cho trang chủ học sinh.
   Chạy lại khi sửa ppct-ic3.js:   node scripts/build-ppct-so.js        (--check: chỉ báo lệch, không ghi)
   Mỗi dòng: { tiet: '23-24', bai: 18 }  hoặc tiết ôn { tiet, kind: 'on', title: 'Ôn tập 3', chuDe, tim, mode, ca? }
     tim = tên bộ câu trong minitests-manifest.json; mode = nhóm chứa bộ câu đó; ca = ôn cả năm.
   Bộ "Ôn tập N" trong ngân hàng câu chia chủ đề khác với sổ → chỉ dùng khi đúng y chủ đề, không thì lấy bộ câu theo chủ đề,
   để em không gặp câu của phần chưa học.
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), RA = path.join(ROOT, 'data', 'ic3', 'ppct-so.json');
const CHU_DE = ['Căn bản về công nghệ', 'Công dân số', 'Quản lý thông tin', 'Sáng tạo nội dung', 'Giao tiếp', 'Hợp tác, cộng tác', 'An toàn và bảo mật'];
const tron = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const soChuDe = (s) => { const t = tron(s); return [/can ban/, /cong dan so/, /quan l[iy] thong tin/, /sang tao/, /giao tiep/, /cong tac/, /an toan/].findIndex((r) => r.test(t)) + 1; };

function sinh(seed, kho) {
  const rows = [];
  let chuDe = 0;
  const day = (r, t) => { // tiết liền nhau cùng bài gộp thành một dòng
    const c = rows[rows.length - 1];
    if (c && (r.bai ? c.bai === r.bai : c.title === r.title)) { c.den = t; return; }
    if (c && c.den < t - 1) c.den = t - 1; // sổ để trống ô tiết: tiếp nội dung của dòng trên
    rows.push(Object.assign({ tu: t, den: t }, r));
  };
  const chuDeTim = (n) => kho.find((k) => k.startsWith(n + '. '));
  seed.forEach(([t, cd, ten], i) => {
    const bai = /^Bài (\d+):/.exec(ten), on = /^Ôn tập (\d+)/.exec(ten), de = /bài ôn 0?(\d)/i.exec(ten);
    if (bai) { chuDe = soChuDe(cd); return day({ bai: +bai[1] }, t); }
    if (/^Giới thiệu chương trình/i.test(ten)) return day({ bai: 1 }, t); // buổi đầu: làm quen, rồi vào Bài 1
    if (on) {
      const cung = kho.find((k) => /^Ôn tập \d+ \(/.test(k) && k.split('): ')[1] === CHU_DE[chuDe - 1]);
      return day({ kind: 'on', title: `Ôn tập ${on[1]}`, chuDe: CHU_DE[chuDe - 1], tim: cung || chuDeTim(chuDe), mode: cung ? 'lesson' : 'topic' }, t);
    }
    if (/bổ sung/i.test(ten)) { const n = soChuDe(ten); return day({ kind: 'on', title: 'Kiến thức bổ sung', chuDe: CHU_DE[n - 1], tim: chuDeTim(n), mode: 'topic' }, t); }
    const cuoi = (n) => kho.find((k) => k.startsWith(`Ôn tập cuối khóa — Tiết ${n}:`));
    if (/giao diện thi/i.test(ten)) return day({ kind: 'on', title: 'Làm quen giao diện thi', tim: cuoi(1), mode: 'lesson', ca: 1 }, t);
    if (de) return day({ kind: 'on', title: `Bài ôn ${de[1]}`, tim: cuoi(4 + +de[1]), mode: 'lesson', ca: 1 }, t);
    if (/test/i.test(ten)) return day({ kind: 'on', title: 'Luyện đề tổng hợp', tim: cuoi(8), mode: 'lesson', ca: 1 }, t);
    throw new Error(`Tiết ${t}: không hiểu "${ten}" (dòng ${i + 1})`);
  });
  return rows.map(({ tu, den, ...r }) => Object.assign({ tiet: tu === den ? String(tu) : `${tu}-${den}` }, r));
}

global.window = {};
require(path.join(ROOT, 'js', 'so-dau-bai', 'ppct-ic3.js'));
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ic3', 'minitests-manifest.json'), 'utf8'));
const out = { _doc: 'Sinh bởi scripts/build-ppct-so.js từ js/so-dau-bai/ppct-ic3.js (phân phối chương trình trong sổ điểm danh, tab BÁO GIẢNG). Không sửa tay.' };
[3, 4, 5].forEach((k) => { const lv = `Spark__LV${k - 2}`; out[lv] = { grade: k, rows: sinh(global.window.PPCT_SEED[`IC3_K${k}`], Object.keys(man[lv])) }; });
const chu = JSON.stringify(out, null, 1).replace(/\{\s+("tiet"[^{}]*?)\s+\}/g, (m, x) => `{ ${x.replace(/\s*\n\s*/g, ' ')} }`) + '\n';
if (process.argv.includes('--check')) {
  const cu = fs.existsSync(RA) ? fs.readFileSync(RA, 'utf8').replace(/\r\n/g, '\n') : '';
  if (cu !== chu) { console.error('data/ic3/ppct-so.json lệch với js/so-dau-bai/ppct-ic3.js: chạy node scripts/build-ppct-so.js'); process.exit(1); }
  console.log('ppct-so.json khớp sổ điểm danh');
} else { fs.writeFileSync(RA, chu); console.log('Đã ghi data/ic3/ppct-so.json'); }
