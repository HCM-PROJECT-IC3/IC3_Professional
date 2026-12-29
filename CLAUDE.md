# IC3 Professional — EduQuiz

Web ôn luyện IC3 / MOS cho trường học: trang tĩnh (GitHub Pages, Cloudflare Pages), dữ liệu trên Firebase Firestore và Google Apps Script, máy chủ trường tuỳ chọn trong `server/` (Docker). Repo public.

- Trang cũ: `trang/*.html` + `js/`, `css/`. Trên web `trang/` nằm ở gốc (`trang/arena.html` → `/arena.html`), nên trong trang viết `js/...`, không viết `../js/...`. Trang mới để trong `trang/`. Đấu trường 3D: `trang/arena.html` + `js/arena/`.
- Script cần tìm file của trang thì dùng `scripts/duong-dan.js`. Đẩy `main` là `.github/workflows/pages.yml` dựng và phát lên Pages.
- React 2.0: mã nguồn `web/`, bản build commit sẵn vào `app/` (CI không dựng lại React). Học sinh không đăng nhập.
- Apps Script: sửa `apps/src/*.gs`, rồi `node scripts/build-apps-script.js` để sinh `apps/Code.gs`.
- Người dùng thấy gì khác thì ghi vào `CHANGELOG.md` (mục mới trên cùng, ghi ngày). Việc phải làm tay khi triển khai thì ghi vào "Khi triển khai bản mới".
- Tài liệu mới để trong `docs/` và thêm vào mục lục `docs/README.md`. Gốc repo chỉ giữ trang web và file cấu hình.

## Lệnh

- `node scripts/xem-thu.mjs`: xem trang tại máy, http://localhost:5000/. Không mở thẳng file HTML.
- `/check` hoặc `node scripts/check-all.mjs`: chạy đúng các bước CI. Chạy trước khi báo xong việc.
- `node scripts/check-all.mjs --e2e`: thêm kiểm thử Chrome thật + `ui-audit` (giao diện phẳng).
- `cd web && npm run typecheck` khi sửa `web/`. `cd tests/firestore-rules && npm test` khi sửa `firebase/firestore.rules`.
- CI: `.github/workflows/ci.yml`, GitHub tự chạy mỗi lần đẩy lên `main` và mỗi PR. Đẩy file trong `.github/workflows/` cần token có quyền `workflow`.

## Luật

- Chi phí trước hết: với mỗi thay đổi, đếm số lượt đọc/ghi Firestore và số lần gọi Apps Script tăng thêm trên mỗi học sinh. Giao diện không gọi Firestore trực tiếp (`check-architecture.js` chặn).
- Không đưa vào repo: tên giáo viên, nhân sự, dữ liệu học sinh thật, ID Sheet thật của trường, khoá API, `.env`, đường dẫn máy (`C:\Users\<tên>\...`). Script nhận đường dẫn qua tham số hoặc biến môi trường. Ví dụ và test dùng tên, ID bịa. CI chặn khoá và ID Sheet (`check-secrets.js`), không chặn được tên người.
- Giao diện: màu phẳng, không gradient mượt, không bóng phát sáng, không mờ kính, không emoji màu trên nút/tiêu đề (`check-ai-look.js`, `ui-audit.mjs`). Máy phòng tin yếu: không animation trang trí chạy mãi. Riêng Sân trường: người luôn có việc, không ngồi hay đứng yên một chỗ, nhưng có trần số người bước và nghỉ khi ẩn trang (`arena-doi-song.js`).
- Màu chữ: dùng `--red-ink`, `--green-ink`, `--blue-ink`… (`css/theme.css`). `--red`, `--green`… chỉ làm nền, biểu tượng. Trang sau đăng nhập đo bằng bộ `tiep-can-quan-tri`. Chạy cả bộ `pages` trước khi đẩy.
- Điện thoại: chữ ≥ 14px; câu hỏi dài được cuộn, có gợi ý cuộn.
- E2E: máy CI không có card hình, Đấu trường tự về Tranh vẽ. Kiểm tra cần đi lại / quay máy trong 3D thì dùng `ctx.check3d(...)` hoặc bọc khối bằng `if (ctx.co3d('tên')) { ... }`. Giả máy CI tại chỗ: `E2E_GPU=0 E2E_CHROME_ARGS="--disable-gpu" npm test -- arena-san`. Bộ mới thì thêm số giây vào `SECS` trong `tests/e2e/run.mjs`.
- Trong các dòng JS viết dồn một dòng ở `js/arena/`: dùng `/* */`, không dùng `//`. Xem trên trình duyệt sau khi sửa.
- Commit: `Khu vực: việc đã làm`, bằng tiếng Việt (vd `Đấu trường: ...`, `Sổ đầu bài: ...`). Mỗi nhánh một việc.
- Chữ trong giao diện và tài liệu bằng tiếng Việt, câu ngắn, nói việc cụ thể.

## Skill trong repo

- `.claude/skills/antialgorithm/` (MIT, mankidev): khi phải tự chọn tên, ý tưởng, bố cục, màu. Luật trong file này thắng skill: giao diện vẫn phẳng, nhẹ.

## Cách làm

- Thay đổi chạm nhiều trang hoặc nhiều module: tìm hiểu, lên kế hoạch, hỏi trước khi sửa.
- Claude làm sai điều gì trong repo này thì thêm một luật ngắn vào đây. Giữ file này ngắn.
