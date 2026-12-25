// Dựng lại mọi thứ lấy từ cảnh 3D, một lệnh thay cho sáu lệnh: chạy sau mỗi lần sửa js/arena/san3d.
//   node scripts/blender/dung-lai.mjs            đủ cả: xuất sân, nhập Blender, máy quay, ảnh tranh giấy, ảnh trang chủ, kiểm tra
//   node scripts/blender/dung-lai.mjs --nhanh    bỏ ảnh trang chủ (chup-tranh-san, lâu nhất)
// Blender: tự tìm trong Program Files (bản mới nhất), hoặc đặt BLENDER_PATH. Chrome: CHROME_PATH như chup-tranh-san.mjs.
// Chỉ dùng lúc làm, không chạy trên web, không gọi Firebase hay Apps Script.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BL = path.join(GOC, 'scripts', 'blender'), RA = path.join(BL, 'ra');
const nhanh = process.argv.includes('--nhanh');

/** Tìm blender.exe: BLENDER_PATH, rồi các thư mục "Blender x.y" trong Program Files (bản cao nhất), rồi PATH. */
function timBlender() {
  if (process.env.BLENDER_PATH) return process.env.BLENDER_PATH;
  const goc = path.join(process.env.ProgramFiles || 'C:/Program Files', 'Blender Foundation');
  const ban = fs.existsSync(goc) ? fs.readdirSync(goc).filter((d) => fs.existsSync(path.join(goc, d, 'blender.exe'))) : [];
  ban.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  return ban.length ? path.join(goc, ban[0], 'blender.exe') : 'blender';
}

const blender = timBlender();
const buoc = [
  ['Xuất sân đất sét', process.execPath, [path.join(BL, 'xuat-san.mjs')]],
  ['Xuất sân có tranh dán', process.execPath, [path.join(BL, 'xuat-san.mjs'), '--anh']],
  ['Nhập vào Blender', blender, ['-b', '-P', path.join(BL, 'nhap-san.py')]],
  ['Dựng máy quay', blender, ['-b', '-P', path.join(BL, 'may-quay.py')]],
  ['Chụp ảnh tranh giấy', blender, ['-b', path.join(RA, 'may-quay.blend'), '-P', path.join(BL, 'anh-giay.py')]],
  ...(nhanh ? [] : [['Chụp ảnh trang chủ', process.execPath, [path.join(GOC, 'scripts', 'chup-tranh-san.mjs')]]]),
  ['Kiểm tra máy quay, ảnh', process.execPath, [path.join(GOC, 'js', 'arena', '__tests__', 'arena-tq-core.test.js')]],
];

const t0 = Date.now();
for (const [i, [ten, lenh, thamSo]] of buoc.entries()) {
  const t = Date.now();
  process.stdout.write(`\n[${i + 1}/${buoc.length}] ${ten}\n`);
  const r = spawnSync(lenh, thamSo, { cwd: GOC, stdio: 'inherit' });
  if (r.error || r.status !== 0) {
    console.error(`\nDừng ở bước ${i + 1} (${ten})${r.error ? ': ' + r.error.message : ', mã lỗi ' + r.status}.`);
    if (lenh === blender && r.error) console.error('Không thấy Blender: đặt BLENDER_PATH tới blender.exe rồi chạy lại.');
    process.exit(1);
  }
  console.log(`   xong sau ${((Date.now() - t) / 1000).toFixed(0)} giây`);
}

const anh = ['san', 'lop', 'tin', 'tu', 'tv'].map((x) => path.join(GOC, 'img', 'tham-quan', x + '.webp'));
const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
console.log(`\nXong ${buoc.length} bước sau ${((Date.now() - t0) / 60000).toFixed(1)} phút.`);
console.log('  data/may-quay-blender.json  ' + kb(path.join(GOC, 'data', 'may-quay-blender.json')));
anh.forEach((f) => console.log('  img/tham-quan/' + path.basename(f).padEnd(13) + kb(f)));
console.log('Xem lại bằng mắt rồi mới commit: git diff --stat img data');
