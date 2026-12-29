# Báo lỗi bảo mật

Thấy lỗ hổng, khoá bị lộ hoặc dữ liệu học sinh xuất hiện ở chỗ công khai thì báo kín cho chủ repo:

1. Mở tab [**Security**](https://github.com/HCM-PROJECT-IC3/IC3_Professional/security) → **Report a vulnerability**.
2. Không thấy nút đó thì mở một issue chỉ ghi "Cần liên hệ về bảo mật". **Không** ghi chi tiết, tên người hay link Sheet trong issue.

Nên ghi: trang hoặc file nào, làm thế nào thì gặp, ai bị ảnh hưởng. Đừng tải về hoặc chia sẻ dữ liệu cá nhân bạn nhìn thấy.

## Bản được sửa lỗi

Chỉ bản đang chạy trên nhánh `main`. Máy chủ trường (Docker) cần cập nhật theo bản này.

## Không phải lỗ hổng

- Khoá web Firebase trong `js/firebase-config.js`: khoá này công khai theo thiết kế, quyền nằm ở `firebase/firestore.rules`.
- Học sinh tự sửa được điểm trò chơi trên máy mình: điểm này không dùng làm điểm thi.

Người quản lý repo: xem [docs/BAO-MAT.md](../docs/BAO-MAT.md).
