# Tính năng

Danh sách đầy đủ, kèm file mã chính của từng phần. Bản tóm tắt: [README](../README.md).

- **Làm bài trắc nghiệm** theo chủ đề/cấp độ (IC3 Spark/LV1-3, MOS
  Word/Excel/PowerPoint) — nhiều dạng câu hỏi (chọn 1/nhiều đáp án,
  đúng/sai, nối cột, kéo-thả, bấm vào hình...), chế độ "Ôn luyện" hoặc
  "Kiểm tra" (tính giờ, chống gian lận cơ bản: phát hiện chuyển tab,
  nhiều tab, thoát toàn màn hình...).
- **Ôn luyện MOS** (`mos/`): tải đề Word/Excel/PowerPoint, làm trên Office
  thật rồi chấm ngay trên trình duyệt.
- **Mini-game ôn tập** trong Đấu trường (`arena.html?vai=minigame`, không khoá):
  hành trình 5 chặng theo thứ tự học IC3 — Trí Nhớ Thiết Bị → Máy Tính Ảo →
  Thám Tử Mạng → Phòng Thủ Dữ Liệu → Đấu Boss. Mỗi trò leo 5 hạng đối thủ (Đồng →
  Huyền thoại), đua điểm trực tiếp với đối thủ, thắng nhận xu mở Linh vật
  (js/arena/arena-mini*.js). Không có bộ câu hỏi riêng (dùng lại đúng ngân
  hàng câu hỏi của Quiz).
- **Khám phá máy tính** (`kham-pha-may-tinh.html`, mở từ trang chủ): kể chuyện 3D theo cuộn trang,
  tháo thân máy xem CPU, RAM, ổ lưu trữ, card đồ họa, bộ nguồn, bus; dựng sơ đồ kiến trúc Von Neumann và
  chu trình lệnh; theo một lần bấm phím đi qua máy; cấu trúc phân tầng của PC và laptop; hướng dẫn
  tháo lắp PC (13 bước) và laptop (8 bước) bằng ảnh chụp thật từ Wikimedia Commons (lưu trong
  `img/kham-pha/`, ghi tác giả và giấy phép dưới mỗi ảnh); tự kiểm tra 6 câu. Dùng chung bộ dựng `js/canh3d.js`
  với "Tham quan phòng" trong Sân trường của Đấu trường. Cảnh có máy bật tắt được, gõ phím thật hiện chữ trên
  màn hình, thử ngắt điện xem RAM và SSD (`js/kham-pha/kp-canh.js`, `kp-song.js`). 0 Firebase.
- **Gamification**: XP, streak, huy hiệu — lưu local-first (không cần tài
  khoản); bảng điểm nhiều người hiển thị trong từng phòng. Bảng xếp hạng
  mini-game toàn hệ thống đang tắt vì client có thể tự giả mạo điểm.
- **Góc học tập** (học sinh, `js/learning-hub.js`): tiến độ & xu hướng
  điểm, mức nắm vững từng bài (yếu nhất lên đầu, nút "Ôn ngay"), gợi ý
  hôm nay, và **Sổ tay câu sai** tự gom câu làm sai qua mọi bài — ôn
  theo phương pháp lặp lại ngắt quãng (hộp Leitner: ngay → 1 → 3 → 7
  ngày → thuộc), thẻ ghi nhớ lật mặt, mục tiêu học mỗi tuần. Chạy hoàn
  toàn trên máy, 0 lượt Firebase.
- **Chống lag / mất mạng** (`sw.js`): lưu đệm file tĩnh của chính web
  (không đụng Firebase); mạng trường chập chờn vẫn mở trang và làm bài
  đã tải. Nút **"Tải sẵn để dùng offline"** ở sảnh (`js/offline-pack.js`) tải
  trọn câu hỏi + ảnh của khối đang chọn vào bộ nhớ máy để làm bài khi mất
  mạng; có `manifest.webmanifest` + icon (`img/pwa/`) nên học sinh **cài lên
  màn hình chính** điện thoại như 1 ứng dụng. Font Google/icon CDN không lưu
  được (offline dùng font hệ thống).
- **Nộp kết quả bằng mã/file, giáo viên gom** (`js/services/result-pack.js`,
  `gom-ket-qua.html`): nộp bài xong máy học sinh giữ mã `EQR1.…`; màn Kết quả
  có nút Chép mã / Tải file. Giáo viên mở `gom-ket-qua.html`, dán mã hoặc chọn
  nhiều file → bảng điểm + CSV, **không cần mạng/tài khoản**, kết quả đã gom
  được giữ trên trình duyệt đó. Mã chỉ có CRC32 bắt lỗi chép sai — **không
  chống làm giả có chủ ý**; kỳ kiểm tra cần chống gian lận dùng đường nộp có
  tài khoản (Sheet/Firestore) hoặc Phòng cả lớp.
- **Soạn đề kiểu Kahoot** (giáo viên, tab "Soạn đề" trong
  `ic3-dashboard.html`, `js/exam-builder.js`): tự soạn 8 dạng câu (trắc
  nghiệm, nhiều đáp án, Đúng/Sai, sắp xếp, nối cặp, Đúng/Sai nhiều ý, phân loại,
  điền chỗ trống) kèm ảnh + giải thích, lấy câu từ ngân hàng / ma trận đề,
  nhập nhanh từ văn bản (hiểu cả cú pháp 3 dạng mới), tạo câu tự động từ danh
  sách thuật ngữ (`js/services/exam-gen-core.js`), xem trước, in đề. Đề nằm gọn trong link (`index.html?de=…`, nén deflate —
  `js/custom-exam-codec.js`) nên soạn/chia sẻ/mở đề không tốn lượt
  Firebase; mở được ở Phòng cả lớp của Đấu trường (`arena.html?de=…`)
  hoặc **Trình chiếu lớp học** (máy chiếu + đếm giờ + điểm theo nhóm, 0
  lượt Firebase). Giao bài về nhà có hạn nộp (bài trễ ghi "nộp muộn").
- **Đấu trường** (`arena.html`, `js/arena/`): chơi bộ câu hỏi kiểu
  Kahoot/Blooket (Tốc độ, Săn vàng, Đua về đích) với đối thủ máy, sưu tập
  Linh vật. **Phòng cả lớp** (thay `live-quiz.html` cũ): giáo viên bấm
  "Tạo phòng" → máy chiếu hiện mã 6 ký tự → học sinh nhập mã (hoặc mở
  `arena.html?phong=MÃ`) để cùng chơi Tốc độ / Đua về đích, tới 80 người.
  Chạy **ngang hàng WebRTC** (PeerJS, `js/vendor/peerjs.min.js`): máy giáo
  viên làm máy chủ, tự chấm điểm, đáp án chỉ gửi xuống sau khi chốt câu —
  **0 lượt Firebase**. Học sinh rớt mạng/tải lại trang tự vào lại, giữ
  điểm; máy giáo viên tải lại trang vẫn điều khiển tiếp. Kết quả lưu trên
  máy giáo viên (20 phòng gần nhất, tải CSV có Đ/S từng câu) và — tuỳ chọn
  — 1 lượt Apps Script/phòng lên tab `NhatKyDauTruong` (cần đăng nhập giáo
  viên). Sảnh phòng hiện **mã QR** (`js/vendor/qrcode.min.js`) để học sinh
  quét bằng camera. Chế độ Tốc độ có **thẻ thưởng**: đúng liền 3 câu → 🃏 x2
  (nhân đôi điểm câu đúng kế tiếp), liền 6 → 🛡️ Khiên (giữ chuỗi khi sai); bảng
  xếp hạng hiện 🔥 chuỗi. Máy chủ "bắt tay" mặc định `0.peerjs.com`; tự chạy máy
  chủ riêng hoặc thêm TURN cho mạng chặn WebRTC: `EduBackend.arenaRoom`
  (`peer`, `turn`) trong `js/backend-config.js`.
- **Dashboard báo cáo** (điều phối đào tạo / giáo viên / admin): thống
  kê điểm theo lớp/chủ đề/thời gian, quản lý danh sách học sinh (nạp từ
  Excel), quản lý lịch giảng dạy, trang Social nội bộ cho giáo viên.
