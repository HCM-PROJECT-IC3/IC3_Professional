# Triển khai

## Đẩy `main` là lên mạng

| Nơi phát | Khi nào cập nhật | Phát cái gì |
|---|---|---|
| GitHub Pages | Mỗi lần đẩy `main`, sau vài phút | `dist-hosting/` do `.github/workflows/pages.yml` dựng |
| Cloudflare (`ic3-professional`) | Mỗi lần đẩy `main` | `dist-hosting/` do `scripts/build-hosting.mjs` dựng, cấu hình ở `wrangler.jsonc` |
| Firebase Hosting | Khi chạy `firebase deploy --only hosting` | `dist-hosting/` |
| Máy chủ trường (Docker) | Tự lấy bản mới từ GitHub theo `SITE_SYNC_MIN` | Cả trang và đề MOS, xem [DOCKER.md](DOCKER.md) |

Settings → Pages → Source phải là **GitHub Actions**. Để "Deploy from a branch" thì trang chủ thành 404 vì các trang nằm trong `trang/`.

Pages lên bản mới mà không chờ CI. Vì vậy chạy `node scripts/check-all.mjs` **trước** khi đẩy `main`.

## Các bước

1. `node scripts/check-all.mjs`. Đổi giao diện thì thêm `--e2e`.
2. Sửa `web/`: `cd web && npm run build`, commit cả `app/`.
3. Sửa `apps/src/`: `node scripts/build-apps-script.js`, dán `apps/Code.gs` vào Apps Script, Deploy → New version.
4. Sửa `firebase/firestore.rules`: `firebase deploy --only firestore:rules --project data-ic3`.
   Đừng chạy kèm `firestore:indexes` khi chưa đọc cảnh báo ở [FIREBASE-CHECKLIST.md](FIREBASE-CHECKLIST.md) §1: lệnh đó có thể xoá dữ liệu cũ.
5. Đẩy `main`. Thứ tự luôn là Apps Script → rules → web.

Việc làm tay của từng đợt ghi ở đầu [CHANGELOG.md](../CHANGELOG.md), mục "Khi triển khai bản mới".

## Quay lại bản cũ

Tạo commit đảo ngược, không ghi đè lịch sử:

```bash
git log --oneline -10                # tìm commit gây lỗi
git revert <mã commit>               # commit gộp nhánh thì thêm: -m 1
git push origin main
```

Trước kỳ thi hoặc đợt đổi lớn, gắn tag làm mốc:

```bash
git tag -a v2026-12-28 -m "Trước kỳ thi HK1"
git push origin v2026-12-28
```

Trang hiện tên bản ở dòng đầu của file [`VERSION`](../VERSION).

## Dựng bản riêng cho đơn vị khác

Cấu hình trong repo trỏ tới hệ thống đang chạy. Bản riêng cần Firebase, Google Sheet và Apps Script của chính đơn vị đó.
Đổi URL Apps Script ở `js/backend-config.js`, `js/googleSheet.js`, `mos/js/config.js`, và ID Sheet ở `apps/src/00-config.gs`. Phần Firebase:

1. Tạo project Firebase mới, bật **Firestore** + **Authentication**
  (Email/Password + **Anonymous** cho đường dự phòng Phòng cả lớp).
  **Không** bật App Check (đã gỡ khỏi web 10/2026 — xem FIREBASE-CHECKLIST.md §3).
2. Thay `firebaseConfig` trong `js/firebase-config.js` bằng config
   project mới.
3. Deploy `firebase/firestore.rules` lên project đó (`firebase deploy --only firestore:rules`
   nếu dùng Firebase CLI, hoặc dán tay qua Console).
4. Chạy `firebase deploy --only firestore:indexes` để tạo index + TTL
   (FIREBASE-CHECKLIST.md §1, §4). Chỉ chạy nguyên lệnh này trên project mới: TTL tự xoá
   vĩnh viễn dữ liệu quá hạn, project đang có dữ liệu xem cảnh báo ở §1 trước.
5. Phòng chơi trực tiếp đã gộp vào Phòng cả lớp của `arena.html` (WebRTC,
  0 lượt Firebase); chỉ học sinh không nối thẳng được mới đi đường dự phòng
  Firestore (cần Anonymous Auth); `live-quiz.html` chỉ chuyển hướng link cũ. Collection `live_rooms`
  / `live_hosts` và rules tương ứng trong `firebase/firestore.rules` giờ không trang
  nào dùng — giữ lại chỉ để phòng cũ (nếu còn) được TTL dọn; có thể xoá ở
  lần sửa rules sau. Điểm phòng là điểm trò chơi do máy giáo viên tính,
  không dùng làm điểm thi chính thức.
6. Bài thi quiz/MOS hiện vẫn cho phép học sinh nộp ẩn danh để giữ luồng
  không cần tài khoản. Rules giới hạn schema và giá trị, nhưng không thể
  xác minh điểm do trình duyệt gửi; muốn chống giả mạo điểm chính thức
  cần chấm bài ở backend đáng tin cậy.
