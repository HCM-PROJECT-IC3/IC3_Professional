// Xuất bản vẽ mặt bằng trường từ js/arena/san3d/s3-mat-bang.js ra docs/architecture/mat-bang-truong.svg (G1, để duyệt bố cục).
// Chạy: node scripts/mat-bang-svg.mjs     (0 mạng; chạy lại mỗi khi sửa mặt bằng)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const M = createRequire(import.meta.url)(path.join(GOC, 'js/arena/san3d/s3-mat-bang.js'));
const ra = path.join(GOC, 'docs/architecture/mat-bang-truong.svg');
fs.writeFileSync(ra, M.svg({ w: 1200, noi: 'cong', di: M.duong('cong', 'tin').nut }) + '\n');
console.log('đã ghi', path.relative(GOC, ra), Math.round(fs.statSync(ra).size / 1024) + ' KB');
