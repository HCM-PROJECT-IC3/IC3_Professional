/* js/kham-pha/kp-lobby.js — trang chủ: mục "Khám phá máy tính" ở thanh trái hiện tiến độ đã xem (đọc localStorage của
   kham-pha-may-tinh.html, js/kham-pha/kp-app.js). Chưa xem thì không ghi gì; đã xem thì "5/16", xong cả bài thì "Xong". 0 mạng. */
(function () {
  'use strict';
  const a = document.getElementById('lobbyKhamPha'), t = a && a.querySelector('.lobby-nav-tien');
  if (!t) return;
  let d = {};
  try { d = JSON.parse(localStorage.getItem('eduquiz_khampha_v1')) || {}; } catch (e) { /* bộ nhớ hỏng: coi như chưa xem */ }
  const N = 16;
  if (d.xong) { t.textContent = 'Xong'; a.dataset.tip = `Đã làm tự kiểm tra, đúng ${d.cau || 0}/4 câu. Bấm để xem lại`; }
  else if (d.max >= 0) { t.textContent = `${Math.min(N, d.max + 1)}/${N}`; a.dataset.tip = `Đã xem ${Math.min(N, d.max + 1)}/${N} chặng. Bấm để xem tiếp`; }
  else return;
  t.hidden = false;
  if (!d.xong && d.max > 0) a.href = 'kham-pha-may-tinh.html#' + (['tong', 'vaora', 'mo', 'bo', 'cpu', 'ram', 'luu', 'gpu', 'kientruc', 'chutrinh', 'phim', 'hien', 'kiemtra'][Math.min(N - 1, d.max)]);
})();
