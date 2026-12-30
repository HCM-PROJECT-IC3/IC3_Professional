# Giữ repo an toàn

Dành cho người có quyền ghi vào repo. Người ngoài muốn báo lỗ hổng: xem [.github/SECURITY.md](../.github/SECURITY.md).

Repo công khai. Thứ gì đã đẩy lên thì coi như cả mạng đã đọc, kể cả khi commit sau xoá đi: lịch sử git vẫn giữ bản cũ.

## Được và không được đưa lên

| Loại | Lên repo? | Để ở đâu |
|---|---|---|
| Tên, lớp, điểm của học sinh | Không | Google Sheet của trường (quyền "Restricted"), Firebase |
| Tên giáo viên, nhân sự | Không | Như trên. Ví dụ và test dùng tên bịa, vd "Nguyễn Văn Mẫu" |
| Link, ID Google Sheet thật | Không | Người dùng tự dán vào trang. Test dùng `SHEET_THU_NGHIEM_…` |
| Token GitHub, khoá Gemini, `RELAY_TOKEN` | Không | Script Properties của Apps Script; `.env` trên máy chủ trường |
| Khoá web Firebase (`AIza…` trong `js/firebase-config.js`) | Được | Khoá này nằm trong trang nên ai cũng thấy. Quyền thật nằm ở `firestore.rules` |
| ID Sheet dữ liệu trong `apps/src/00-config.gs` | Đang có | Chỉ an toàn khi Sheet để "Restricted" |

`node scripts/check-secrets.js` chặn phần lớn các trường hợp trên và chạy trong CI. Nó không nhận ra tên người, nên vẫn phải tự đọc lại
phần thay đổi trước khi commit.

## Mã từ máy chủ khác

Trang nhân sự giữ phiên đăng nhập, nên mã lạ chạy được ở đó là đọc được dữ liệu trường. Có hai lớp chặn:

- **Mã băm (SRI):** thẻ `<script>` trỏ ra ngoài phải có `integrity`. Tệp trên CDN bị đổi một ký tự là trình duyệt không chạy.
- **Content-Security-Policy:** 14 trang nạp Firebase chỉ chạy mã của chính trang và của Firebase.

`node scripts/check-architecture.js` (luật R4, chạy trong CI) báo lỗi nếu thiếu một trong hai.

Dữ liệu người dùng gửi lên (tên, chú thích, **cả ảnh base64**) phải qua `esc()` trước khi vào `innerHTML`; ảnh đại diện thêm
`EduProfileCache.anhAnToan()`. CSP cho phép mã viết trong trang nên không chặn được `onerror` chèn vào thẻ ảnh.

Thêm thư viện mới: chép tệp vào `js/vendor/` và ghi vào [GIAY-PHEP-BEN-THU-BA.md](GIAY-PHEP-BEN-THU-BA.md). Không trỏ thẳng ra CDN.

Nâng phiên bản Firebase: đổi số phiên bản và mã băm ở các trang HTML, `js/services/firebase-loader.js` và `web/src/services/legacy/runtime.ts`. Lấy mã băm:

```bash
curl -s https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js | openssl dgst -sha384 -binary | openssl base64 -A
```

## Quyền chia sẻ Google Sheet

Sheet dữ liệu của Apps Script phải để **Share → General access → Restricted**. Apps Script chạy bằng tài khoản chủ Sheet nên web vẫn hoạt động.
Kiểm tra: mở link Sheet trong cửa sổ ẩn danh, Google phải đòi đăng nhập.

## Cài đặt nên bật trên GitHub

| Chỗ bật | Việc | Để làm gì |
|---|---|---|
| Settings → Advanced Security | **Secret scanning** và **Push protection** | GitHub chặn token ngay lúc đẩy |
| Settings → Advanced Security | **Dependabot alerts**, **Dependabot security updates** | Báo và tự mở PR khi thư viện có lỗ hổng |
| Settings → Advanced Security | **Private vulnerability reporting** | Nhận báo lỗi bảo mật kín |
| Settings → Rules → Rulesets, nhánh `main` | Chặn **force push** và **xoá nhánh** | Không ai lỡ tay ghi đè lịch sử |
| Settings → Actions → General | Workflow permissions: **Read repository contents** | Actions không tự ghi vào repo |
| Tài khoản → Password and authentication | **Xác thực 2 bước** | Mất mật khẩu chưa mất repo |

Đừng bắt buộc pull request trên `main` cho tài khoản mà Apps Script dùng: nút đẩy câu hỏi và danh sách ghi thẳng vào `main`.

## Token

- Dùng fine-grained token, chỉ cho đúng repo này, chỉ quyền cần, có ngày hết hạn.
- Apps Script chỉ cần quyền **Contents: Read and write**. Đẩy file trong `.github/workflows/` mới cần thêm quyền **Workflows**.
- Không dán token vào URL của remote (`https://token@github.com/…`), vì nó nằm nguyên văn trong `.git/config`.

## Lỡ đẩy bí mật hoặc dữ liệu cá nhân

1. **Khoá, token:** thu hồi ngay ở nơi cấp rồi tạo cái mới. Xoá khỏi repo không thay được bước này.
2. **Link Sheet:** đổi quyền chia sẻ về "Restricted".
3. Xoá nội dung ở commit mới.
4. Bỏ khỏi lịch sử. Lệnh dưới tạo một bản sao đã dọn, không đụng repo đang dùng và không tự đẩy:

   ```bash
   python scripts/shrink-git-history.py --bo duong/dan/tep-can-bo
   ```

   Script in lệnh đẩy đè để bạn tự chạy. Sau đó mọi máy phải clone lại.
5. Gửi yêu cầu cho [GitHub Support](https://support.github.com/) để xoá bản lưu tạm. Bản fork phải nhờ chủ fork xoá.
