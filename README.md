# IC3 Professional (EduQuiz)

Web ôn luyện chứng chỉ tin học **IC3** (Spark, Level 1–3) và **MOS** (Word, Excel, PowerPoint) cho trường học.
Học sinh vào làm bài ngay, không cần tài khoản. Giáo viên có sổ đầu bài, điểm danh, lịch dạy và báo cáo kết quả.

[![Kiểm tra dự án](https://github.com/HCM-PROJECT-IC3/IC3_Professional/actions/workflows/ci.yml/badge.svg)](https://github.com/HCM-PROJECT-IC3/IC3_Professional/actions/workflows/ci.yml)

**[Mở trang web](https://hcm-project-ic3.github.io/IC3_Professional/)** ·
[Tính năng](docs/TINH-NANG.md) ·
[Tài liệu](docs/README.md) ·
[Có gì mới](CHANGELOG.md) ·
[Bảo mật](.github/SECURITY.md)

![Trang chủ: học sinh nhập mã trường để vào bài](docs/anh/trang-chu.webp)

## Có gì trong này

| Phần | Dành cho | Mở ở |
|---|---|---|
| Làm bài IC3, học theo bài của lớp | Học sinh | `index.html` |
| Đấu trường: chơi một mình, phòng cả lớp, mini-game | Học sinh, giáo viên | `arena.html` |
| Ôn luyện MOS trên Office thật, chấm ngay trên trình duyệt | Học sinh | `mos/` |
| Khám phá máy tính 3D | Học sinh | `kham-pha-may-tinh.html` |
| Sổ đầu bài, điểm danh, gọi tên | Giáo viên | `so-dau-bai.html`, `diem-danh.html`, `goi-ten.html` |
| Lịch giảng dạy, phiếu công tác | Giáo viên, điều phối | `teaching-schedule.html` |
| Báo cáo kết quả, soạn đề | Giáo viên, điều phối | `ic3-dashboard.html` |
| Lớp, tài khoản, trường | Điều phối, admin | `roster-manager.html`, `admin-users.html`, `admin-schools.html` |

Trang của giáo viên, điều phối và admin cần đăng nhập ở `login.html`.

## Chạy thử trên máy

Cần Node 20 trở lên, không phải cài gói nào:

```bash
git clone --depth 1 https://github.com/HCM-PROJECT-IC3/IC3_Professional.git
cd IC3_Professional
node scripts/xem-thu.mjs
```

Mở <http://localhost:5000/>. Sửa file rồi tải lại trang là thấy. `--depth 1` bỏ qua lịch sử cũ nên tải nhanh hơn.

Bản chạy thử dùng chung Firebase và Apps Script với trang thật: bài nộp thử sẽ vào dữ liệu thật.

## Các phần ghép với nhau thế nào

```mermaid
flowchart LR
  HS["Học sinh"] --> Web["Trang web<br>(tệp tĩnh)"]
  GV["Giáo viên"] --> Web
  Web -->|bài làm| GAS["Apps<br>Script"] --> Sheet[("Google<br>Sheet")]
  Web -->|tài khoản, lớp| FB[("Firebase")]
```

Trang web phát từ GitHub Pages, bản dự phòng ở Cloudflare. Điều phối và admin đi cùng đường với giáo viên.
Mọi thứ chạy trên gói miễn phí nên mỗi lượt đọc, ghi đều được đếm. Dữ liệu nào nằm ở đâu:
[docs/architecture/BACKEND-MAP.md](docs/architecture/BACKEND-MAP.md).

## Thư mục

| Thư mục | Chứa gì |
|---|---|
| `trang/` | Các trang HTML, `style.css`, `sw.js`, biểu tượng. Trên web nằm ở gốc: `trang/arena.html` → `/arena.html` |
| `js/`, `css/`, `img/`, `lib/` | Mã, kiểu dáng, hình, phông chữ của các trang đó |
| `js/arena/` | Đấu trường (2D và 3D) |
| `web/` → `app/` | Bản React 2.0: mã nguồn → bản build đã commit. Không sửa tay `app/` |
| `mos/` | Ôn luyện MOS ([hướng dẫn riêng](mos/README.md)) |
| `data/` | Ngân hàng câu hỏi, chương trình học (JSON) |
| `apps/` | Apps Script. Sửa `apps/src/`, `apps/Code.gs` là bản gộp tự sinh |
| `server/`, `docker/` | Máy chủ trường chạy Docker, tuỳ chọn ([hướng dẫn](docs/DOCKER.md)) |
| `firebase/` | Luật và chỉ mục Firestore |
| `scripts/`, `tests/` | Công cụ kiểm tra, dựng dữ liệu; kiểm thử trình duyệt và luật Firestore |
| `docs/` | Tài liệu ([mục lục](docs/README.md)) |

Link các trang đã phát cho học sinh, nên không đổi tên file trong `trang/`. Trong trang viết `js/...`, `css/...` như thể trang nằm ở gốc.
Mỗi lần đẩy `main`, GitHub Actions ghép các thư mục trên thành trang web rồi phát lên Pages.

## Sửa mã

1. Đọc [CLAUDE.md](CLAUDE.md): luật chung của repo, cho cả người và AI.
2. Tạo nhánh, mỗi nhánh một việc.
3. Chạy `node scripts/check-all.mjs` (thêm `--e2e` khi đổi giao diện). GitHub chạy lại đúng các bước này.
4. Người dùng thấy gì khác thì ghi vào [CHANGELOG.md](CHANGELOG.md), rồi mở pull request.

Đưa lên mạng, quay lại bản cũ, dựng một bản riêng cho trường khác: [docs/TRIEN-KHAI.md](docs/TRIEN-KHAI.md).

## Bảo mật và giấy phép

Repo công khai: không đưa tên học sinh, tên giáo viên, link Sheet thật hay khoá bí mật vào mã, issue hoặc pull request.
Thấy lỗ hổng thì báo theo [.github/SECURITY.md](.github/SECURITY.md), đừng mở issue công khai.

Dự án chưa chọn giấy phép mã nguồn mở. Muốn dùng lại mã, câu hỏi hoặc hình, hãy hỏi chủ repo trước.
Mã của bên thứ ba: [docs/GIAY-PHEP-BEN-THU-BA.md](docs/GIAY-PHEP-BEN-THU-BA.md).
