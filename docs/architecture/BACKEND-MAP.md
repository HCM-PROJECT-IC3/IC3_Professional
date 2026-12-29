# Sơ đồ backend: Firebase + Apps Script + GitHub Pages

Dự án dùng 3 nơi lưu/xử lý, mỗi nơi làm đúng việc nó rẻ và mạnh nhất. Muốn thêm tính năng
mới, tra bảng §2 để biết dữ liệu nên nằm ở đâu.

## 1. Nguyên tắc chia việc

| | **GitHub Pages** (file tĩnh) | **Firebase** (Auth + Firestore) | **Apps Script + Google Sheet** |
|---|---|---|---|
| Mạnh ở | Phục vụ vô hạn người đọc, nhanh, miễn phí | Đăng nhập; dữ liệu nhỏ hay sửa; thời gian thực; quyền chặt theo từng bản ghi | Ghi thêm số lượng lớn; người dùng mở Sheet là xem/lọc/xuất; gọi dịch vụ Google (Maps, Gmail, Drive); giữ bí mật (token) |
| Giới hạn | Chỉ đổi được bằng commit | Spark: 50k đọc / 20k ghi / 20k xoá mỗi ngày, 1 GiB | 30 lượt chạy song song/tài khoản; 10 triệu ô/file; ~1.000 lượt bản đồ/ngày |
| Dùng cho | Dữ liệu **mọi học sinh đọc** | Dữ liệu **quản trị viên sửa** và **thời gian thực** | Dữ liệu **ghi thêm, ít đọc** + **tích hợp** |

Quy tắc nhanh: học sinh (không đăng nhập) chỉ **đọc file tĩnh** và **ghi qua Apps Script**;
không trang học sinh nào cần Firebase (Firebase chỉ nạp khi `quizResults.firestore` bật hoặc
máy có phiên giáo viên).

## 2. Dữ liệu nằm ở đâu

| Dữ liệu | Nơi lưu | Ai ghi | Ai đọc |
|---|---|---|---|
| Ngân hàng câu hỏi `data/ic3/` | GitHub Pages | Admin (image-manager → Apps Script `githubPublish`) | Học sinh |
| Danh sách trường/lớp/tên ở sảnh `data/roster/students-active.json` | GitHub Pages | Admin (roster-manager → Apps Script `publishRoster`) | Học sinh |
| Danh sách lớp theo **mã lớp** (chế độ `roster.mode = 'class-code'`, mặc định tắt) | Sheet tab `MaLop` | Admin (roster-manager → Apps Script `publishRosterCodes`) | Học sinh nhập mã → `rosterByCode` (1 lớp/lần, 0 lượt Firebase) |
| Tài khoản, vai trò, trường phụ trách (`users`) | Firebase | Đăng ký / Admin | Mọi trang quản trị; Apps Script (xác thực) |
| Roster quản lý (`students_roster`, `classes`, `courses`) | Firebase | Điều phối / Admin | Dashboard |
| Lịch dạy, TKB, giờ tiết | Sheet tab `LichGiangDay` (`teachingRead`, `teachingWrite`), bảng xem `LichTuan`; Firebase `teaching_*` là bản dự phòng (`teachingBackup`) | Giáo viên / Điều phối GV | teaching-schedule, diem-danh |
| Hồ sơ giáo viên, khoảng cách xăng xe (`teaching_teachers`, `teaching_travel_distances`) | Firebase | Giáo viên / Điều phối GV | teaching-schedule |
| Phòng cả lớp của Đấu trường (thay `live_rooms` cũ) | **Không lưu ở server** — máy giáo viên giữ trạng thái, học sinh nối WebRTC (máy chủ bắt tay `0.peerjs.com`, 0 lượt Firebase) | Giáo viên (máy chủ phòng) | Học sinh trong phòng |
| Cộng đồng giáo viên (`gvlab_*`) | Firebase | Giáo viên | Giáo viên |
| **Bài nộp IC3/Spark** | **Sheet `NhatKyNopBai`** (cột P `ChiTiet` = đủ trường như `quiz_results`); Firestore `quiz_results` chỉ khi đổi `quizResults.firestore` (mặc định `'off'` từ 15/10/2026) | Học sinh → `submitExam` | Dashboard → `listResults` (tự đọc Firestore nếu Apps Script cũ chưa có API) |
| **Câu sai từng bài** (uid, ≤ 30/bài) | **Chỉ Sheet** — cột O `CauSai` của `NhatKyNopBai` | Học sinh → `submitExam` (trường `wrong`) | Dashboard giáo viên → `wrongStats` (tổng hợp trên server) |
| **Nhật ký hoạt động (audit)** | **Sheet `NhatKyHoatDong`** | Trang quản trị → `logActivity`; Apps Script tự ghi khi đẩy GitHub / xoá bài | Admin mở Sheet |
| **Kết quả Phòng cả lớp (Đấu trường)** | Máy giáo viên (localStorage, 20 phòng + CSV); tuỳ chọn **Sheet `NhatKyDauTruong`** | Giáo viên đăng nhập → `arenaRoomLog` (1 lượt/phòng, mỗi học sinh 1 dòng) | Giáo viên mở Sheet / tải CSV |
| Khoảng cách nhà → trường (tính) | Apps Script `mapDistance` (Maps của Google) → lưu Firebase `teaching_travel_distances` | Điều phối GV | teaching-schedule |
| Tiến độ học, sổ tay câu sai, XP | localStorage máy học sinh | Học sinh | Học sinh |
| **Sổ lớp dùng chung theo trường** (link Sheet "FORM QUẢN LÝ LỚP" gắn với 1 trường) | Apps Script: tab `SoLopTruong` (file `SPREADSHEET_ID_DATA`), route `classBooks` / `classBookSave` / `classBookRemove`, đọc sổ đã tắt link công khai: `classSheetRead` / `classSheetInfo` (`apps/src/49-class-books.gs`) | Giáo viên của trường đó, Admin | Giáo viên được gán trường (`users.schools` / `schoolIds`), Admin. `classSheetWrite` chỉ ghi sổ trong phạm vi. Chi phí: 0 Firestore thêm, 1 lượt Apps Script/GV/30 phút (bản đệm 30 phút) |
| **Sổ chờ + cài đặt riêng của giáo viên** (sổ chưa đưa lên trường, thư mục Drive, tên GV, lớp của tôi) | localStorage + Firebase `teacher_sync/{uid}` (1 doc/GV, < 100k ký tự) — CSV Sheet, điểm danh nháp, bộ lọc chỉ ở máy | Giáo viên (`js/services/teacher-sync.js`, trang diem-danh) | Chính giáo viên đó. Chi phí: 1 đọc/lần mở Điểm danh (bỏ qua nếu < 30 phút), ghi chỉ khi thêm/bỏ sổ, "Cập nhật lớp", đổi tên, gắn sao; nhiều tab không ghi trùng; rule không `get()` hồ sơ |
| Gọi tên (lịch sử gọi, Đúng/Chưa đúng, câu đã bỏ) | Chỉ localStorage máy giáo viên — 0 Firebase | Giáo viên | Giáo viên |
| Sổ đầu bài (tiết dạy, vắng, nhận xét, TKB, lớp + học sinh) | Chỉ localStorage máy giáo viên, mỗi tài khoản + trường 1 sổ (`sodaubai_v1`, `sodaubai_v1:<mã>`) + file sao lưu .json từng sổ — 0 Firebase, 0 Apps Script | Giáo viên (`so-dau-bai.html`); lớp/học sinh/ngày dạy lấy từ sổ lớp đã đọc ở Điểm danh hoặc `data/roster/students-active.json`; Điểm danh gửi 1 buổi qua `sodaubai_handoff` | Giáo viên; tiết hôm nay gửi sang Gọi tên (cùng máy); Điểm danh đọc sổ trên máy để báo buổi chưa ghi |

**Máy chủ trường (Docker, tuỳ chọn — [docs/DOCKER.md](../DOCKER.md)):** cùng các trang trên, phát qua LAN.
`submitExam`/`mosSubmit` của học sinh vào hàng đợi trên đĩa máy chủ (`/api/gas`) rồi lên Apps Script
theo lô (`submitBatch`, cần Script Properties `RELAY_TOKEN`). Tệp đề MOS Word/PowerPoint chỉ có ở đây.

## 3. Công tắc (`js/backend-config.js`)

| Khoá | Mặc định | Ý nghĩa |
|---|---|---|
| `quizResults.firestore` | `'all'` | `'test-only'` / `'off'` để giảm lượt ghi Firebase mùa thi — xem SCALING-SPARK.md §3 |
| `dashboard.readFrom` | `'auto'` | `'auto'` = đọc Sheet khi Firestore không nhận đủ bài |
| `quizResults.sheetEndpoints` | `{}` | Chia Apps Script theo trường khi rất nhiều bài/ngày |
| `activityLog` | `'sheet'` | `'off'` để tắt nhật ký |

## 4. Bảo mật
- Mọi API Apps Script (trừ `ping`, `submitExam`, `mosSubmit`, và `submitBatch` — cần `RELAY_TOKEN`) bắt buộc Firebase ID token;
  Apps Script tự đọc vai trò/trường từ `users/{uid}` và phân quyền giống `firestore.rules`.
- Bí mật (token GitHub) chỉ ở Script Properties của Apps Script, không ở trình duyệt.
- Dữ liệu học sinh gửi lên (công khai) được kiểm tra độ dài/kiểu/khoảng giá trị; chữ được ghi
  dạng văn bản để Sheet không tự đổi thành ngày/giờ hay công thức.

## 5. Thứ tự deploy khi đổi cả 2 phía
1. **Apps Script trước** (`node scripts/build-apps-script.js` → dán `apps/Code.gs` → Save →
   Run `doGet` nếu có quyền mới → Deploy New version, giữ URL).
2. **Web sau** (push lên GitHub). Nếu web lên trước, bài nộp gọi API Apps Script chưa có sẽ nằm
   trong hàng đợi trên máy học sinh và tự gửi lại khi Apps Script được cập nhật.
