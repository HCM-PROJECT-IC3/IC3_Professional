# Kế hoạch Blender cho Đấu trường, theo mẫu "Blender + Claude"

## Mẫu (reel Facebook của Vibecoder.Alagappan, 60 giây, #webdesign #uidesign #realestate #blender)
Video chia đôi màn hình: trên là cảnh Blender, mô hình đất sét xám; dưới là trang web Claude dựng từ chính mô hình đó.
Đây là trang bất động sản, có bốn phần:
1. **Camera bay qua công trình:** toàn cảnh khu đất, rồi lại gần toà nhà, rồi vào sảnh. Web chạy đúng đường bay đã dựng
   trong Blender.
2. **Góc nhìn "nhà búp bê":** mái bị cắt, nhìn từ trên xuống, thấy từng phòng có đồ đạc.
3. **Bảng thông tin gắn vào cảnh:** khung bên trái ghi số tầng, số phòng ngủ và nút đặt lịch xem.
4. **Hàng nút chương ở đáy:** bấm để camera bay sang góc khác (phòng khách, ban công, sảnh...).

Ý chính: **dựng cảnh và đường máy quay trong Blender, web chỉ đọc lại và chạy.** Dự án đã làm đúng cách này với động tác
nhân vật (`dong-tac.py` xuất `data/dong-tac-blender.json`). Kế hoạch dưới đây mở rộng cách ấy sang máy quay.

## Ánh xạ sang dự án
| Trong mẫu | Trong Đấu trường | Đã có gì |
|---|---|---|
| Bay qua khu đất | Chuyến tham quan trường lần đầu | Sân 3D (`s3-canh.js`), "Việc của em" |
| Nhà búp bê cắt mái | Bản đồ trường dạng mặt cắt | Bản đồ phím M (camera lùi ra toàn cảnh) |
| Bảng thông tin căn hộ | Thẻ phòng: Phòng Tin học có mấy bài, Thư viện có gì mới | Nhãn phòng, hàng Đi nhanh |
| Nút chương ở đáy | Chip: Cổng · Sân · Phòng Tin học · Thư viện · Phòng thay đồ | `thamQuan(phong)` |
| Nút "đặt lịch xem" | Nút "Vào luyện" ngay tại phòng | `vao(phong)` |

## Luật chung
- **Chuẩn mực học sinh:** cảnh trường học sạch sẽ, nhân vật mặc đồng phục, thầy cô chào hỏi lễ phép. Không cảnh nguy hiểm
  (trèo mái, đứng mép tầng).
- **Giữ phong cách:** người giấy, màu phẳng, cắt dán Y2K. Không ánh kim, không phát sáng, không biểu tượng emoji.
  Thẻ thông tin trông như mảnh giấy dán, không phải kính mờ.
- **Thân thiện:** chuyến bay luôn có nút "Bỏ qua". Ai bật giảm chuyển động thì cắt cảnh thẳng, không bay. Chữ trên điện
  thoại ≥ 14px. Thẻ không che nhân vật của em.
- **Chi phí:** chỉ thêm tệp JSON tĩnh (đường máy quay khoảng 10–20 KB), tải khi cần. Tệp `.glb` và `.blend` chỉ dùng lúc làm,
  không đưa lên web. Firebase / Apps Script: 0 thay đổi.
- **Kiểm thử:** mỗi giai đoạn thêm kiểm tra vào `tests/e2e/suites/arena-san.mjs`, chụp ảnh ở 390 px và 1366 px,
  chạy `khung-hinh` để chắc không tràn.

## Giai đoạn 0: đưa sân trường từ web sang Blender — ĐÃ XONG (24/12/2026)
Mẫu cần cảnh Blender và cảnh web trùng khớp. Sân trường được dựng bằng code, nên đi ngược lại:
```
cd scripts/blender && npm install             # một lần: three 0.187, cùng bản với js/vendor/three-san.min.js
node scripts/blender/dung-lai.mjs [--nhanh]   # GỘP: chạy hết các bước dưới đây theo thứ tự (tự tìm Blender), rồi kiểm tra
node scripts/blender/xuat-san.mjs [--anh]      # web → ra/san.glb, ra/cong.glb, ra/web-mau.webp, ra/may-mau.json
blender -b -P scripts/blender/nhap-san.py      # → ra/san-truong.blend, ra/blender-mau.png (bỏ -b để mở giao diện)
```
- `xuat-san.mjs` dựng hai khu bằng chính `EduSan3D.canhSan` và `canhCong` trong Chrome không giao diện, rồi xuất bằng
  GLTFExporter. Bản `three-san.min.js` rút gọn thiếu vài lớp và hằng số exporter cần, nên script bù vào (lớp rỗng, hằng số
  đúng của three 0.187). Mặc định bỏ tranh dán: bỏ trên bản sao vật liệu, không đụng cảnh web. Mỗi khu khoảng 5 MB,
  100 nghìn đỉnh.
- `nhap-san.py` nhập thành hai cảnh `SanTrong` và `CongTruong`, tô đất sét xám (Workbench) như video mẫu. Bộ nhập glTF tự
  đổi Y-lên sang Z-lên: điểm web (x, y, z) thành Blender (x, −z, y). Cảnh có máy quay `MayMau` (góc dọc 35°, khung 2:1,
  cùng góc ảnh sân trang chủ) và các mốc cửa phòng `Moc_lop`, `Moc_tin`, `Moc_tv`, `Moc_tt`, `Moc_bt` để dựng chặng tham quan.
- Kiểm (đã làm): ảnh `ra/web-mau.webp` và `ra/blender-mau.png` chồng lên nhau trùng khít: mép mái, cột, cửa, biển không bị
  đúp nét.
- `ra/` không đưa lên git, dựng lại được bằng hai lệnh trên. Chạy lại mỗi khi sửa cảnh trong `js/arena/san3d`.
- Còn lại: lá cây là các tấm dán trong suốt nên ở chế độ đất sét trông như mảng tối (Workbench bỏ qua độ trong). Việc này
  không ảnh hưởng tới dựng máy quay. Khu cổng chưa có máy mẫu để so: sẽ thêm khi dựng chặng Cổng trường.

## Giai đoạn 1: chuyến tham quan trường lần đầu — ĐÃ XONG (24/12/2026)
```
blender -b -P scripts/blender/may-quay.py [-- --xem]     # dựng máy quay theo bảng CHANG, xuất data/may-quay-blender.json
blender -b scripts/blender/ra/may-quay.blend -P scripts/blender/may-quay.py -- --giu   # đã chỉnh tay trong Blender: lấy mẫu lại
```
- 5 chặng: Sân trường, Lớp học, Phòng Tin học, Phòng thay đồ, Thư viện. Khu cổng là một cảnh riêng nên chặng đầu bay
  từ trên cao phía cổng xuống sân. Máy `MayThamQuan` bám theo điểm nhìn `NhinThamQuan` (Track To). Khung khoá Bézier mềm,
  mỗi mốc trên dòng thời gian là một chặng. Cả chuyến 25,6 giây, mỗi chặng đứng gần 3 giây cho em đọc chữ.
- JSON (26 KB, 24 khung/giây): `{ fps, chuong: [{ id, tu, den }], vi, nhin, goc }`. Toạ độ web, `tu` là lúc tới nơi,
  `den` là lúc hết đứng xem.
- Web: `s3-may.js` có `M.choiBay / denChang / thoiBay`. Khung hẹp thì mở rộng góc nhìn (tối đa 72°). Xong thì máy trôi mềm
  về sau lưng em. `arena-san.js` dựng thẻ giấy dán, hàng chặng và nút Bỏ qua (Esc). Chữ lấy từ mô tả phòng ở
  `arena-ban-core.js`; phòng còn khoá thì nói mở sau mấy trận. Thầy cô ở chặng đó cúi chào bằng động tác Blender `chao`.
  Lần đầu vào sân 3D thì tự chạy (localStorage `arena_tham_quan_v1`). Xem lại ở Thêm > Tham quan trường. Máy giảm chuyển
  động thì cắt cảnh, mỗi chặng 5 giây.
- Kiểm (`arena-san.mjs`): tự chạy lần đầu, 5 chặng, nhãn cảnh tạm ẩn, bấm chặng thì tới đúng chỗ, phím đi lại không làm
  hỏng, Esc thoát và nhớ đã xem. Bộ chạy kiểm thử (`run.mjs`) coi như đã xem cho các bộ khác.
- Bài học: khung sân web có thể rộng 2.5:1, rộng hơn ảnh xem thử 16:9 trong Blender, nên vật cản phải ở xa trục nhìn.
  Ở màn thấp (điện thoại xoay ngang) thì hàng chặng và nút Bỏ qua dồn lên đầu khung.

## Giai đoạn 2: Bản đồ kiểu nhà búp bê — ĐÃ XONG (24/12/2026)
- Mở Bản đồ (M) trên khung rộng (tỉ lệ từ 1.6 trở lên) thì camera về góc chéo cao lấy từ Blender (`ban` trong
  `data/may-quay-blender.json`). Mái dãy phòng nhấc lên rồi ẩn, tán lá mờ đi, thấy bàn ghế bên trong.
  Để nhấc được, mái tách thành nhóm riêng `maiS`, `maiN`, `maiT` (`s3-canh.js`). Các nhóm này dùng chung chất liệu với
  `son`, `tron` và `tuong` (`s3-nen.js`), nên không thêm lượt vẽ nào.
- Mỗi phòng có một thẻ giấy gồm tên phòng và một dòng chữ. Dòng chữ lấy từ dữ liệu sẵn có trên máy:
  - "Việc của em: …" nếu đây là phòng của việc đang làm.
  - "Mở khi em luyện đủ N trận" nếu phòng còn khoá.
  - Mục đích của phòng trong các trường hợp còn lại.
  Không đọc thêm Firebase.
- Bấm thẻ thì camera bay xuống cửa phòng theo đường cong `xuong.<phòng>` dựng trong Blender (`may-quay.py`, collection
  BanDo). Sau đó mở phòng như bấm cửa.
- Khung hẹp (điện thoại dọc) giữ bản đồ cũ, không có thẻ; hàng Đi nhanh ở dưới vẫn có đủ các phòng.
  Máy bật giảm chuyển động thì không bay mà vào thẳng phòng.

## Giai đoạn 3: tham quan bên trong phòng — ĐÃ XONG (24/12/2026)
- Tham quan phòng đã có sẵn các chặng (góc máy trong `js/arena/arena-tq-core.js`). `may-quay.py` đọc thẳng các góc máy
  này bằng node, nên web và Blender dùng cùng một bảng.
- Trong Blender, mỗi phòng có một máy quay `Phong_<phòng>` (collection PhongTq). Giữa hai chặng có một khung khoá: máy lùi
  ra sau và nhấc lên theo quãng đường, kẹp trong bốn bức tường. Nhờ vậy máy không lao thẳng qua bàn ghế.
- Mỗi đoạn lấy mẫu 17 khung, lưu ở `phong` trong `data/may-quay-blender.json` (thêm ~7 KB).
- Web (`js/canh3d.js` camAt) đi theo đường Blender khi chặng có `duong`. `arena-tq.js` chỉ gắn đường khi hai đầu mỗi đoạn
  khớp góc máy chặng. Đổi góc máy mà quên chạy lại `may-quay.py` thì web vẫn đi thẳng như cũ, còn test đơn vị
  `arena-tq-core.test.js` báo lỗi.
- Hàng nút chặng có tên ngắn (`nhan`): Cả phòng, Bộ máy tính, Màn hình… Khung dưới 1180 px chỉ hiện số, điện thoại thì ẩn
  hàng nút này (đã có nút Tiếp). Thẻ chữ đổi sang kiểu thẻ giấy dán, cùng kiểu với Tham quan trường.
- Thanh tên phòng nằm ngoài vùng cuộn, nên thẻ chữ cuộn lên không còn đè lên tên phòng.

## Giai đoạn 4: nhân vật sống trong chuyến tham quan — ĐÃ XONG (24/12/2026)
- `dong-tac.py` có thêm 3 động tác: `phatbieu` (giơ tay phát biểu), `gioithieu` (mở lòng bàn tay giới thiệu, người và đầu
  quay theo tay), `gatdau` (gật hai lần, nghiêng đầu cười). "Vẫy tạm biệt" thì dùng động tác vẫy tay có sẵn.
  `gioithieuP` là bản soi gương của `gioithieu` do script tự tạo (`doi_xung`): người đứng bên phải cửa mời sang trái.
  `data/dong-tac-blender.json` có 7 động tác, 38 KB: góc làm tròn 0.001 rad, số 0 ghi gọn.
- Tham quan trường (`arena-san.js` `CHAO_TQ`): ở chặng Sân trường, cô Tổng phụ trách cúi chào. Ở Lớp học, Phòng Tin học và
  Thư viện, thầy cô của phòng đưa tay về phía cửa phòng mình. Ở Lớp học, hai bạn ngó vào lớp (`ngo1`, `ngo2`) lần lượt giơ tay phát biểu.
  Máy giảm chuyển động thì không chạy các động tác này.
- Phòng thay đồ: nút người mẫu đổi lần lượt Vẫy tay, Chào, Gật đầu, Giơ tay, Nhảy mừng, Vỗ tay. Người mẫu dùng kiểu phim
  cắt giấy (`n.giay = 12` trong `s3-anh.js`): mỗi tư thế giữ 1/12 giây, nhảy nấc, không trôi mềm.
- Để sau: lúc lên bục chưa dùng kiểu phim giấy, vì bục nhận giải chưa chạy động tác Blender.

## Giai đoạn 5: ảnh tranh giấy chụp sẵn cho máy yếu — ĐÃ XONG (24/12/2026)
- `node scripts/blender/xuat-san.mjs --anh` xuất sân còn đủ tranh dán (biển phòng, gạch) ra `ra/san-anh.glb`.
- `blender -b scripts/blender/ra/may-quay.blend -P scripts/blender/anh-giay.py` mở cảnh có máy MayThamQuan, thay cảnh đất sét
  bằng cảnh có tranh dán, rồi chụp ở giữa mỗi chặng:
  - EEVEE, nắng sáng, màu Standard.
  - Nét mực nâu #4a3226 vẽ bằng Line Art, cùng màu viền nhân vật 3D. Cỏ và tán lá là ảnh có lỗ trong suốt nên được bỏ khỏi
    nét (không thì bị viền thành ô vuông).
- Ra `img/tham-quan/<chặng>.webp`: 5 ảnh 960×540, mỗi ảnh 21–34 KB. Chỉ tải khi trình chiếu, ảnh sau được tải trước.
- Web (`arena-san.js` chieuTq): chế độ Tranh vẽ lần đầu vào sân cũng có Tham quan trường, dạng trình chiếu ảnh.
  - Cùng thẻ chữ, cùng hàng nút chặng, cùng Bỏ qua/Esc như bản 3D, dùng chung cờ đã xem với bản 3D.
  - Người dẫn là tranh giấy của sân (cô Tổng phụ trách, cô chủ nhiệm, thầy Tin, cô thủ thư; chặng Phòng thay đồ là em).
  - Mỗi ảnh 6,5 giây. Máy bật giảm chuyển động thì không tự chuyển ảnh.
- Chưa làm: chân dung người dẫn bằng Blender (đang dùng tranh giấy có sẵn), ảnh cho Tham quan phòng.

## Thứ tự đề xuất và ước lượng
| Giai đoạn | Lợi ích cho học sinh | Công sức | Tệp thêm |
|---|---|---|---|
| 0 Đưa sân sang Blender | Nền cho mọi giai đoạn sau | Vừa | Không đưa lên web |
| 1 Tham quan lần đầu | Em mới biết trường có gì, vào đâu luyện | Vừa | 1 JSON ~15 KB |
| 2 Bản đồ nhà búp bê | Tìm phòng nhanh, thấy việc cần làm | Lớn | Thêm vào JSON trên |
| 3 Bên trong phòng | Hứng thú trước khi luyện | Nhỏ | Thêm vào JSON trên |
| 4 Nhân vật dẫn đường | Sinh động, lễ phép | Nhỏ | `dong-tac-blender.json` +~20 KB |
| 5 Ảnh vẽ sẵn | Máy yếu vẫn xem được | Vừa | 5 ảnh WebP 21–34 KB |

Nên làm 0 → 1 → 4 trước: có ngay chuyến tham quan sống động giống mẫu, rồi mới làm Bản đồ nhà búp bê.
