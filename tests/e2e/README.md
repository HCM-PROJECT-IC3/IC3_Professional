# Kiểm thử trình duyệt (E2E)

Bộ này chạy Chrome thật (headless) cho cả trang cũ lẫn app 2.0. **Không gọi Firebase thật**: các trang có đăng nhập dùng bản đăng nhập giả và dữ liệu giả, chạy ngay trong trình duyệt (chặn `js/auth.js`).

```bash
cd tests/e2e
npm ci
npm test                        # 11 bộ, 148 kiểm tra, khoảng 3 phút
npm test -- learning deeplink   # chỉ chạy vài bộ
E2E_SHOTS=../../.e2e-shots npm test   # lưu ảnh chụp màn hình
E2E_NETLOG=../../.e2e-shots/net npm test && node netlog-check.mjs ../../.e2e-shots/net
#   ↑ nhật ký mạng của CẢ Chrome (gồm service worker, tiến trình nền); báo lỗi nếu có kết nối tới Firestore hay Firebase Auth
node bandwidth.mjs --students=2000   # số byte 1 học sinh tải từ host + có vượt quota Firebase Hosting (10 GB/tháng) không
E2E_ROOT=../../dist-hosting npm test   # cả bộ trên bản rút gọn cho Firebase (node scripts/build-hosting.mjs trước)
```

Trình chạy tự bật máy chủ tĩnh (`server.mjs`) và tự tìm Chrome đã cài trên máy. Nếu không tìm thấy, đặt biến `CHROME_PATH` trỏ tới Chrome.

| Bộ | Kiểm tra |
|---|---|
| `foundation` | Domain cũ (`rbac.js`, `grading.js`) nạp đúng; trang học sinh không nạp Firebase; trang 404; theme dùng chung; không tràn ngang |
| `student` | Góc học tập 2.0 **khớp** `EduLearningHub.studentSummary()`; mục tiêu tuần ghi cùng định dạng; đổi học sinh; máy mới |
| `learning` | Lộ trình **khớp** `EduLearningHub.seasonInfo()`; Sổ tay hiện chữ thuần; HTML độc không chạy (cả trang cũ); "Ôn ngay" mở đúng em |
| `deeplink` | `index.html?ct=&cap=&bai=`: 9 trường hợp, gồm `?de=`; bấm "Làm bài" từ Lộ trình |
| `plain-text` | 6 hàm lấy chữ thuần: không chạy `onerror`; chữ ra giống hệt cách cũ trên mọi chuỗi HTML của `data/ic3` |
| `play` | Khu vui chơi và Thành tích: link game có thật, nhiệm vụ ngày, huy hiệu |
| `minigames` | Mini-game cũ khi đang chơi: câu sai Battle Quiz vào Sổ tay (chưa chọn tên thì không ghi), không emoji hay "!" trong trận, thẻ Cyber Detective nền đặc, Computer Simulator đọc được ở nền sáng, nút Chơi lại của Phòng thủ không bị che |
| `firebase-reads` | Đếm lượt đọc Firestore (Firestore giả): Trang Social Media mở lần đầu đọc trạng thái Thích 1 lượt/bài, mở lại 0 lượt |
| `lich-giang-day` | Lịch giảng dạy với Firestore giả: tuần trường thi, buổi "Soạn bài" không còn lớp cũ ở Tổng quan và TKB lớp; hộp sửa khoá ô tiết của buổi không dạy, đổi sang Nghỉ lễ tự bỏ tiết; "Trường thi / nghỉ?" chuyển cả tuần 1 bấm; Nghỉ phép và Nghỉ lễ là 2 loại riêng; lưu = 1 lượt đọc + 1 lượt ghi |
| `arena-room` | Phòng cả lớp, cả 6 chế độ: 1 máy giáo viên + máy học sinh thật + em giả lập qua PeerJS giả (không cần mạng). Vừa 1 màn 1366×650 và 375px, sửa tên, +10 giây, phím A–F, đấu lại câu sai, 0 request Firebase. Chưa thử đường dự phòng Firestore |
| `arena-solo` | Trận một mình, cả 12 chế độ: chấm đúng/sai, ô chọn không bị khuất, lời phản hồi không emoji trang trí |
| `arena-home` | Đấu trường trước và sau trận (vào phòng, cổng giáo viên, bản đồ, thẻ chặng, đấu tự do, mở hộp, kết quả) ở 1366, 375 và nền tối: không tràn ngang, không bóng dày, không dải màu, nút không emoji |
| `arena-kinds` | 4 dạng không phải trắc nghiệm (Vuốt thẻ, Điền từ, Bấm vào hình, Ghép chữ): chơi một mình đúng/sai trên máy tính và điện thoại, tỉ lệ trộn dạng, phòng cả lớp 25 em (không lộ đáp án, chấm, ghim trên màn chiếu, vừa màn 650px) |
| `arena-san` | Sân trường đi lại được (bấm, phím mũi tên, điện thoại), Tủ đồ (ướm, mua, mặc), câu bạn đố (xu, giới hạn mỗi ngày), nhân vật vào trận, nền yên khi đọc câu hỏi, sảnh cả lớp đứng trong sân và đổi đồ từ máy em; phòng mở dần, nhiệm vụ, vào nhầm phòng; trang chủ hiện cùng nhân vật và việc |
| `lam-bai` | Trang chủ và trang làm bài, nền sáng và tối: đáp án đang chọn đọc rõ (cả khi bật Chữ to), nhãn số đếm không tràn, cột trái không có thanh cuộn ngang; bấm "Kiểm tra đáp án" thì Đúng/Sai, ô đúng (xanh lá) và ô sai (đỏ) cùng trong màn, không phải kéo; cột số câu thu gọn không phải cuộn; câu có hình vừa 1 màn ở 4 cỡ máy tính/tablet; điện thoại dọc và xoay ngang: dải số câu chung hàng "Câu x/y", câu Đúng/Sai 3 dòng không cuộn |
| `arena-viet` | Cảnh Việt Nam của Đấu trường: bảng chọn cảnh, 26 chủ đề × 12 chế độ, lịch sự kiện, sổ tem, câu đố (máy đặt ngày 22/12), 12 trận thật có hình chạy ngang, kết trận, giảm chuyển động, bản đồ |
| `offline` | Tắt hẳn máy chủ rồi mở lại `/app/` vẫn chạy (máy chỉ mở app, hoặc mở sảnh cũ trước); dùng chung 1 service worker |
| `pages` | MỌI trang .html ở gốc (tự thêm trang mới) + 3 cách mở Đấu trường + MOS: không lỗi JS, không gọi Firestore hay Firebase Auth, không file cùng nguồn nào 404, thu về 375px không tràn ngang, không vẻ "mẫu AI" (emoji ở tiêu đề tab, chữ gradient, tên sản phẩm khác) |
| `teacher` | Cổng giáo viên: **máy chưa có bản lưu thì 0 lần tải cho tới khi bấm "Tải dữ liệu"** (giáo viên và quản trị); chưa đăng nhập (SDK thật, 0 request), lọc không tải lại, chặn sai vai trò hoặc chờ duyệt; **tự đăng xuất** (cảnh báo 14,5 phút, quá 15 phút thì về `login.html?reason=idle`, tua đồng hồ giả) |
| `coordinator` | Cổng điều phối: chặn đọc toàn bộ khi máy chưa có bản lưu; khoá dò trùng `EduRosterCache.scopeKeyOf` thật; 2 trường có lớp trùng tên, lỗi riêng phần kết quả rồi "Thử lại", phân quyền |
| `admin` | Quản trị chỉ xem: đọc bản đệm, luật "Cần xử lý", tìm không dấu, 0 request Firebase |

**Đã thử bộ test có bắt được lỗi thật hay không.** Ngày 13/11/2026, mình tạm trả `learning-hub.js` và `quiz-engine.js` về bản trước khi sửa: 8 kiểm tra báo lỗi đúng chỗ.

Khi thêm trang hoặc tính năng mới, hãy thêm một bộ vào `suites/` và tên bộ vào mảng `SUITES` trong `run.mjs`.
