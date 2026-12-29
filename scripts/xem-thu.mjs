#!/usr/bin/env node
/* scripts/xem-thu.mjs — mở trang web ngay trên máy, đúng địa chỉ như trên mạng (/arena.html, /app/...). Không cần cài gói.
   Chạy:  node scripts/xem-thu.mjs          → http://localhost:5000/
          node scripts/xem-thu.mjs 8080     (cổng khác)
   Sửa file rồi tải lại trang là thấy. Bản xem thử dùng chung Firebase và Apps Script với trang thật: bài nộp thử vào dữ liệu thật. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../tests/e2e/server.mjs';

const cong = Number(process.argv[2]) || 5000;
try {
  await startServer(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { cong, goSri: false });
  console.log(`Đang chạy: http://localhost:${cong}/   (Ctrl + C để dừng)`);
} catch (e) {
  console.error(e.code === 'EADDRINUSE' ? `Cổng ${cong} đang bận. Thử: node scripts/xem-thu.mjs ${cong + 1}` : e.message);
  process.exit(1);
}
