---
description: Chạy đúng các bước kiểm tra của CI (.github/workflows/ci.yml) ngay trên máy, báo PASS/FAIL
---

Chạy từ gốc repo:

1. `node scripts/check-all.mjs` (khoảng 1–2 phút). Lệnh này đọc các bước của job `check` trong `.github/workflows/ci.yml` rồi chạy từng bước, sau đó chạy thêm: CSS không "kiểu AI", không lộ đường dẫn máy cá nhân, không có tệp bí mật.
2. Nếu thay đổi chạm vào giao diện, trang HTML hoặc `js/arena/`: chạy thêm `node scripts/check-all.mjs --e2e` (cần Chrome; đặt `CHROME_PATH` nếu không tự tìm thấy).
3. Nếu thay đổi chạm vào `web/` (React 2.0): `cd web && npm run typecheck`.
4. Nếu thay đổi chạm vào `firebase/firestore.rules`: `cd tests/firestore-rules && npm test` (cần Java, chạy trên emulator, không đụng Firebase thật).

Rồi xem `git status --short`: không có `.env`, không có ảnh chụp kiểm thử, không có tên giáo viên hay dữ liệu học sinh thật trong file mới.

Với mỗi thay đổi, ghi một dòng về chi phí: số lượt đọc/ghi Firestore và số lần gọi Apps Script tăng thêm trên mỗi học sinh (thường là 0).

Không tự sửa gì trừ khi $ARGUMENTS có chữ `fix`. Kết thúc bằng một dòng: tất cả PASS, hoặc bước nào FAIL.
