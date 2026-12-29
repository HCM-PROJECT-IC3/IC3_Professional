/* ============================================================
   js/backend-config.js
   NƠI DUY NHẤT quyết định "tác vụ nào ghi dữ liệu vào đâu" ở các trang
   học sinh (index.html). Đổi chế độ ở đây, KHÔNG sửa
   rải rác trong quiz-engine.js / firestore-results.js / googleSheet.js.

   Vì sao cần: gói Spark của Firebase chỉ cho 20.000 lượt ghi/ngày (ngân
   sách an toàn của dự án: 12.000). Mỗi bài nộp = 1 lượt ghi quiz_results →
   mùa ôn thi hàng chục/hàng trăm nghìn bài/ngày chắc chắn vượt trần, bất kể
   tối ưu đọc ở dashboard tốt đến đâu. Google Sheet (Apps Script, apps/Code.gs)
   không tính vào hạn mức Firebase nên gánh được lưu lượng lớn.
   Phân tích đầy đủ + bảng chọn chế độ: docs/architecture/SCALING-SPARK.md.

   Nạp TRƯỚC js/services/firebase-loader.js và js/services/result-submitter.js.
   ============================================================ */
(function (global) {
  'use strict';

  global.EduBackend = {
    // URL Apps Script mặc định (apps/Code.gs): nhận bài nộp + trả kết quả cho dashboard.
    appsScriptUrl: 'https://script.google.com/macros/s/AKfycbzW1_gSARXrGZlVmPRo7jeaFbVgcmaLFsOOsWaYat3Cu3dOcjqi45E1HBxdDr2uhgPM/exec',
    // Bản Apps Script web này cần = BACKEND_VERSION trong apps/src/00-config.gs (đổi CẢ 2 chỗ —
    // test backend-consistency báo đỏ nếu lệch). Admin thấy thanh cảnh báo khi bản đang chạy thật
    // cũ hơn (js/services/backend-version-check.js).
    expectedBackendVersion: '2026-12-29.2',

    // ── Lịch giảng dạy (tuần, Lịch tuần, TKB lớp, Giờ tiết) lưu ở đâu? (29/12/2026) ──
    //   'firestore' : như trước.
    //   'sheet'     : tab LichGiangDay qua Apps Script (apps/src/53-teaching-store.gs), 0 lượt Firestore.
    // Thứ tự bật: Apps Script ≥ 2026-12-29 → Admin bấm Nhập lịch → "Chép lịch sang Google Sheet" (báo khớp hết) → xem thử
    // teaching-schedule.html?lich=sheet → đổi dòng dưới thành 'sheet' → bấm Chép lần nữa (lấy phần sửa trong lúc chờ).
    teachingStore: 'sheet',
    // Bản dự phòng: lưu lịch lên Sheet xong thì ghi thêm sang Firestore (1 lượt ghi/bản ghi, 0 lượt đọc). Apps Script lỗi thì
    // đọc tạm từ đó, và đổi teachingStore về 'firestore' vẫn thấy lịch mới. false: chỉ dùng Sheet.
    teachingBackup: true,

    // ── Danh sách học sinh (students_roster) ở trang quản trị: chỉ đọc phần THAY ĐỔI (29/10/2026) ──
    //   true  : bản đệm quá hạn chỉ hỏi học sinh có updatedAt mới hơn (~1 lượt thay vì ~2.800);
    //           đọc lại toàn bộ 14 ngày/lần (js/services/roster-cache-service.js § deltaFrom).
    //   false : CÔNG TẮC TẮT NHANH — luôn đọc toàn bộ như trước đợt tối ưu (nếu thấy danh sách lệch).
    //           Lệnh ghi vẫn kèm updatedAt (trường thêm vào, không ảnh hưởng gì) để bật lại lúc nào cũng được.
    rosterDeltaSync: true,

    // ── Trang Quản lý tài khoản (admin-users.html): có đọc cả roster khi mở trang không? (07/11/2026) ──
    //   false : như trước — mở trang đọc ~2.800 học sinh để suy ra danh sách trường + trường mỗi giáo viên đang dạy
    //           và TỰ SỬA "Trường được xem" của giáo viên cho khớp (~3.200 lượt cho mỗi máy admin chưa có bản đệm).
    //   true  : mở trang chỉ đọc danh mục `schools` (~40 lượt) để có danh sách trường (~370 lượt/máy cho cả trang);
    //           KHÔNG tự sửa "Trường được xem" lúc mở trang. Bấm nút "đồng bộ trường" của 1 giáo viên mới đọc roster
    //           (bản đệm dùng chung, hoặc ~2.800 lượt nếu máy chưa có) rồi đặt đúng trường người đó đang dạy.
    //   Đổi rồi đo lại: scripts/measure-firestore/. Mặc định false để không đổi cách phân quyền khi chưa chủ động bật.
    adminUsers: { lazyRoster: false },

    // ── Danh sách Trường/Lớp/Tên ở sảnh làm bài (index.html, js/lobby-roster.js) ──
    //   'public-json' : file tĩnh data/roster/students-active.json — ai có URL cũng tải được tên MỌI
    //                   học sinh (docs/architecture/AUDIT-2.0.md §5.1). Mặc định hiện tại.
    //   'class-code'  : học sinh nhập MÃ LỚP (6 ký tự, giáo viên phát) → Apps Script trả tên đúng 1 lớp
    //                   (apps/src/75-roster-codes.gs). "Cập nhật cho học sinh" ở Quản lý lớp cấp mã +
    //                   tải file CSV mã lớp. Bật xong, phát mã cho lớp, RỒI mới gỡ file JSON công khai
    //                   (và dọn lịch sử git) — "Gọi tên" khi đó dùng "Dán danh sách".
    //   'school-code' : học sinh nhập MÃ TRƯỜNG (6 ký tự, 1 mã/trường) → hiện lớp + tên của ĐÚNG trường đó
    //                   (rosterBySchoolCode, cùng file 75-roster-codes.gs, tab MaTruong). Cập nhật cho học
    //                   sinh → tải CSV mã trường. Chạy thử không cần đổi mục này: mở roster-manager.html?ma-truong
    //                   bấm "Cập nhật cho học sinh" (vẫn giữ file công khai), rồi mở index.html?ma-truong.
    // 16/12/2026: BẬT mã trường — học sinh phải nhập mã mới thấy trường/lớp/tên và chọn được bài; file công khai
    // data/roster/students-active.json không còn tên. Gọi tên / Sổ đầu bài lấy danh sách qua tài khoản (js/services/school-roster.js).
    roster: { mode: 'school-code' },

    // ── Chấm lại bài Kiểm tra trên máy chủ (docs/architecture/SERVER-GRADING.md, bước 1) ──
    //   'off'    : như trước — chỉ gửi điểm máy học sinh tự chấm.
    //   'verify' : bài Kiểm tra (đề từ ngân hàng data/ic3) gửi kèm câu trả lời; Apps Script chấm lại,
    //              ghi điểm máy chủ (ChiTiet.sv) và gắn ⚠️ nếu lệch điểm gửi lên. Học sinh vẫn thấy
    //              điểm ngay. Cần Apps Script ≥ 2026-11-03b. Mỗi khối tải đề 1 lần / 6 giờ (bản đệm).
    serverGrading: { mode: 'off' },

    // ── Dashboard đọc kết quả từ đâu (teacher / coordinator / ic3-dashboard Báo cáo) ──
    //   'auto'      : Firestore khi quizResults.firestore = 'all', ngược lại Google Sheet
    //                 (Sheet luôn có ĐỦ mọi bài, Firestore thì không).
    //   'sheet'     : luôn đọc Sheet qua Apps Script — 0 lượt đọc Firebase cho kết quả
    //                 (chỉ 1 lượt đọc hồ sơ/giờ/người để xác thực, trong Apps Script).
    //   'firestore' : luôn đọc Firestore quiz_results (như trước).
    dashboard: {
      readFrom: 'auto',
    },

    // ── Bài nộp IC3/Spark ở index.html ──
    quizResults: {
      // Ghi Firestore (quiz_results — nguồn của các dashboard) cho bài nào:
      //   'all'       : mọi bài (như trước đây). An toàn tới ~10.000 bài/ngày.
      //   'test-only' : chỉ bài chế độ "Kiểm tra"; bài "Ôn luyện" chỉ lên Google
      //                 Sheet. Dùng khi phần lớn lưu lượng là ôn luyện.
      //   'off'       : không ghi Firestore; mọi bài chỉ lên Google Sheet (MẶC ĐỊNH từ
      //                 15/10/2026). Dashboard (readFrom 'auto') tự đọc Sheet qua Apps
      //                 Script — Sheet có cột P ChiTiet nên đủ mọi trường như quiz_results
      //                 (sai/bỏ qua, bài, hết giờ, vi phạm). Học sinh mở trang và nộp bài
      //                 KHÔNG nạp Firebase → 0 lượt ghi, 0 lượt reCAPTCHA (App Check).
      //                 Apps Script bản cũ chưa có listResults → dashboard tự đọc Firestore.
      // Đổi về 'all' chỉ khi muốn dashboard đọc Firestore (≤ ~9.000 bài/ngày).
      firestore: 'off',
      // Gửi kèm lên Google Sheet (bản lưu lâu dài, không tốn hạn mức Firebase).
      // Khi firestore khác 'all', Sheet là nơi DUY NHẤT giữ bài không lên Firestore.
      sheet: true,
      // Rải ngẫu nhiên 0..N ms trước khi gửi Sheet: cả lớp bấm "Nộp" cùng giây
      // sẽ không dồn vào Apps Script cùng lúc (Apps Script chỉ chạy song song 30
      // lượt/tài khoản — vượt thì bị từ chối, hàng đợi gửi lại lo phần còn lại).
      sheetJitterMs: 4000,
      // Chống spam: mỗi máy gửi tối đa `max` bài ÔN LUYỆN trong `windowMin` phút (lên Sheet và
      // Firestore); vượt thì bài chỉ lưu ở máy (Lịch sử + mã gom kết quả). Bài Kiểm tra luôn
      // được gửi. Bỏ dòng này (hoặc max: 0) = không giới hạn.
      practiceSheetLimit: { max: 6, windowMin: 10 },
      // Chia Google Sheet theo trường: mỗi trường (hoặc cụm trường) 1 Apps Script +
      // 1 file Sheet riêng, deploy từ TÀI KHOẢN GOOGLE RIÊNG (giới hạn 30 lượt chạy
      // song song tính theo tài khoản chủ script). Khoá = đúng tên trường học sinh
      // chọn ở lobby (data/roster/students-active.json). Trường không có trong danh
      // sách → APPS_SCRIPT_URL mặc định trong js/googleSheet.js.
      // Ví dụ: sheetEndpoints: { 'THCS Nguyễn Du': 'https://script.google.com/macros/s/XXX/exec' }
      sheetEndpoints: {},
    },

    // ── Nhật ký hoạt động của tài khoản quản trị (đăng nhập, xem chi tiết HS, sửa roster...) ──
    //   'sheet' : ghi tab NhatKyHoatDong qua Apps Script (0 lượt Firebase)
    //   'off'   : không ghi
    // Thao tác nhạy cảm (đẩy câu hỏi/roster lên GitHub, xoá bài nộp) Apps Script luôn tự ghi.
    activityLog: 'sheet',

    // ── Phòng cả lớp của Đấu trường (arena.html, js/arena/arena-room.js) ──
    // Chạy ngang hàng (WebRTC): máy giáo viên làm máy chủ, học sinh nối thẳng vào → 0 lượt
    // Firebase. Máy chủ "bắt tay" mặc định là 0.peerjs.com (miễn phí, chỉ giúp 2 máy tìm
    // nhau, không thấy câu hỏi/điểm). Nếu mạng trường chặn hoặc muốn tự chủ: tự chạy
    // PeerServer (npx peer --port 9000) rồi khai báo ở đây, vd:
    //   peer: { host: 'peer.truong.edu.vn', port: 443, path: '/', secure: true }
    // Thêm máy TURN riêng (mạng chặn kết nối trực tiếp): peer: { config: { iceServers: [...] } }
    //
    // Học sinh khác mạng máy giáo viên (4G, Wi-Fi trường có tường lửa) không nối thẳng được → tự
    // chuyển sang ĐƯỜNG DỰ PHÒNG qua Firestore (js/arena/arena-relay.js, chỉ tốn lượt cho đúng các em
    // đó). Có TURN riêng thì khai ở `turn` — GỘP với STUN mặc định, học sinh đó nối thẳng được luôn:
    //   turn: [{ urls: 'turn:turn.truong.edu.vn:3478', username: 'user', credential: 'pass' }]
    arenaRoom: {
      peer: {},
      turn: [],
      // Đường dự phòng Firestore cho em không nối thẳng được (js/arena/arena-relay.js). false = tắt hẳn.
      relay: true,
      // Tối đa số em/phòng đi đường dự phòng. Trần chung mỗi ngày cho cả dự án đặt ở Apps Script
      // (Script Properties RELAY_DAILY_SLOTS, mặc định 150 lượt em-trận ≈ 3.200 ghi + 13.000 đọc —
      // gồm 1 lượt đọc rules kiểm "phòng còn mở" cho mỗi lần em ghi, thêm từ 26/10/2026).
      relayRoomMax: 25,
    },

    // ── Đếm ngược kỳ thi trên sảnh index.html (js/exam-countdown.js) — chỉ là hiển thị ──
    // Mỗi mục: program = id Chương trình ở sảnh ('Spark' | 'IC3' | 'MOS'; bỏ trống = mọi
    // chương trình), date = 'YYYY-MM-DD', label = tên kỳ thi. Sảnh hiện kỳ thi GẦN NHẤT chưa
    // qua của chương trình đang chọn. Danh sách trống → học sinh tự đặt ngày thi (lưu trên máy).
    // Ví dụ: examSeason: [{ program: 'IC3', date: '2026-12-12', label: 'Thi IC3 GS6 đợt 1' }]
    examSeason: [],

    // ── Firebase SDK trên trang học sinh ──
    // Trang học sinh KHÔNG nạp Firebase lúc mở trang nữa: chỉ nạp khi thật sự cần
    // ghi Firestore (lúc nộp bài theo chế độ ở trên) hoặc máy này đang có sẵn phiên
    // đăng nhập giáo viên/admin. Tiết kiệm ~300 KB tải trang/học sinh.
    // App Check (reCAPTCHA) đã gỡ khỏi toàn dự án 10/2026 — xem đầu js/firebase-config.js.
    firebaseSdk: {
      version: '10.13.0',
    },
  };
})(window);
