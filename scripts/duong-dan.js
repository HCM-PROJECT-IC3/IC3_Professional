/* scripts/duong-dan.js — trang web nằm ở đâu trong repo.
   Các trang HTML, style.css, sw.js, favicon.svg, manifest.webmanifest, robots.txt để trong trang/ cho gốc repo gọn.
   Khi phát lên mạng chúng nằm ở GỐC trang web (trang/arena.html → /arena.html), cạnh js/, css/, img/, data/.
   Vì vậy trong trang vẫn viết "js/...", "css/..." như cũ, KHÔNG viết "../js/...".
   Dùng chung cho script kiểm tra, bản dựng (build-hosting.mjs), xem thử và kiểm thử E2E. */
'use strict';
const fs = require('fs');
const path = require('path');

const TRANG = 'trang';

/** Đường dẫn trên web (vd "arena.html", "js/auth.js") → file thật. root: gốc repo, hoặc dist-hosting (không có trang/). */
function tep(root, url) {
  const rieng = path.join(root, TRANG, url);
  return url && fs.existsSync(rieng) ? rieng : path.join(root, url);
}
/** Tên các trang *.html ở gốc trang web, xếp theo chữ cái. */
function cacTrang(root) {
  const dir = path.join(root, TRANG);
  return fs.readdirSync(fs.existsSync(dir) ? dir : root).filter((f) => f.endsWith('.html')).sort();
}
module.exports = { TRANG, tep, cacTrang };
