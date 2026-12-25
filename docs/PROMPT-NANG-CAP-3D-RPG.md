# Prompt nâng cấp: Trường học 3D liền mạch + nhập vai (RPG)

> Cách dùng: dán **Prompt chung** vào Claude Code (trong thư mục dự án), rồi lần lượt dán **từng giai đoạn** (G1 → G6).
> Mỗi giai đoạn là một nhánh, một lần kiểm tra trên trình duyệt, một lần ghi CHANGELOG. Không làm gộp nhiều giai đoạn trong một lượt.
> Video tham khảo: reel Facebook 2258831945032603, "Blender + Claude", #realestate #blender. Video dài 54 giây.
> Màn hình chia đôi: nửa trên là cảnh Blender để xám (chưa có vật liệu), nửa dưới là trang web 3D do Claude dựng, cùng một góc máy.

## Video cho thấy gì (xem từng giây)

| Giây | Cảnh trong video | Áp dụng cho trường |
|---|---|---|
| 0–6 | Toàn cảnh tháp căn hộ giữa thành phố. Máy quay lượn quanh. | Mở đầu bằng toàn cảnh trường từ trên cao, lượn một vòng. |
| 4–7 | Bảng bên trái liệt kê các tầng, có thẻ số căn hộ (118). Chọn tầng là tầng đó sáng lên. | Bảng chọn khu và tầng: tầng 1 có Lớp học và Tin học, tầng 2 có Thư viện… Phòng đã mở thì sáng, chưa mở thì mờ. |
| 7–10 | Cắt ngang toà nhà kiểu nhà búp bê: bỏ mái, nhìn từ trên xuống thấy cả mặt bằng với đồ đạc trong từng phòng. | Chế độ Bản đồ: nhìn xuống một tầng của trường, bấm phòng nào thì máy quay sà vào phòng đó. |
| 10–30 | Máy quay sà thẳng vào phòng rồi đi qua lần lượt phòng khách, phòng ngủ, bếp, phòng khách phụ, phòng tắm. Không có màn chờ. Góc dưới trái ghi tên phòng (chữ có chân), dưới giữa có hàng nút tên các phòng. | Đi liền từ phòng này sang phòng kia qua cửa. Tên phòng hiện ở góc. Hàng nút "các phòng trên tầng này" để nhảy nhanh. |
| 30–36 | Ra lại nhà búp bê, lên căn penthouse (PH 20), vào sảnh lớn rồi spa trên trời. | Đổi tầng bằng cách ra nhà búp bê một nhịp rồi vào lại. Đó là chuyển cảnh duy nhất, và vẫn là một cảnh liền. |
| 37–44 | Hạ xuống sân trước: đài phun nước, vòng xe đón, mái sảnh có đèn âm trần, vườn và khu tiện ích. | Cổng trường và sân trước: cột cờ, vòng đưa đón, mái sảnh. Đây là nơi khách tới đầu tiên. |
| 45–54 | Cùng một góc máy chuyển từ trưa sang chiều tà rồi tối. Cửa sổ sáng đèn. | Ánh sáng theo buổi (EduSan3D.sang). Buổi tối các phòng sáng đèn qua vách kính. |

Vật liệu trong video: kính cong sát trần, sàn đá sáng, vách gỗ ấm, đèn dải âm trần, ít đồ, nhìn xuyên ra cảnh xa.
Cách làm trong video: dựng khối xám trong Blender trước, đặt máy quay, rồi mới phủ vật liệu và dựng web. Logic và góc máy có trước, đẹp sau.

---

## Prompt chung (dán đầu tiên, một lần)

```
Bối cảnh: dự án IC3_Professional, phần Đấu trường → Sân trường 3D.
- Mã 3D: js/arena/san3d/*.js (three-san.min.js). Trong đó s3-nen là nền, ánh sáng và quy đổi toạ độ; s3-canh là sân và cổng;
  s3-phong là 4 phòng của Tham quan phòng; s3-may là máy quay và vòng vẽ; s3-nguoi và s3-dau là nhân vật;
  s3-cay là cây; s3-anh là ảnh chụp.
- Logic: js/arena/arena-san.js (KHU san/cong, đi lại, NPC, nhiệm vụ), arena-ban-core.js (PHONG, mở phòng theo số trận,
  việc kế tiếp), arena-tq.js + arena-tq-core.js (Tham quan phòng theo cuộn trang), arena-quest-core.js (Hành trình IC3,
  7 vùng, sao, rương, danh hiệu).
- Blender: scripts/blender (dong-tac.py → data/dong-tac-blender.json, may-quay.py → data/may-quay-blender.json,
  xuat-san.mjs, nhap-san.py). Chụp kiểm tra: node scripts/chup-tranh-san.mjs.

Vấn đề hiện tại:
1. Sân và cổng là 2 khu riêng, qua cổng là ống kính tiến tới rồi mờ đi (tienVao → sang('cong')).
2. Vào phòng chức năng là mở một cảnh 3D khác (Tham quan phòng kể theo cuộn trang), nên mất cảm giác đang đi trong trường.
3. Bố cục chưa logic: các phòng chỉ là mặt tiền xếp một hàng trên sân, chưa có hành lang, cầu thang hay hướng đi tự nhiên.

Mục tiêu: một ngôi trường hiện đại đi bộ liền mạch, từ cổng qua sân, hành lang, vào từng phòng, không màn chờ, không cắt cảnh.
Thêm lớp nhập vai: nhân vật có cấp và kỹ năng theo chủ đề IC3, nhiệm vụ kể chuyện, NPC có hội thoại, túi đồ, bản đồ.

Ràng buộc bắt buộc (không được phá):
- 0 lượt đọc/ghi Firebase phát sinh. Mọi tiến trình RPG lưu trong hồ sơ trên máy, giống Tủ đồ và Hành trình.
  Mỗi tính năng phải ghi ước tính Firebase và Apps Script vào CHANGELOG.md theo ngày.
- Máy phòng Tin học yếu: giữ đường lùi tranh vẽ khi không có WebGL hoặc máy chậm (yeu(), cham()), giữ ?3d=0/1.
  Mục tiêu 30 khung hình/giây trên máy tích hợp. Tải phần nào cần phần đó (EduLazyLoad), không tải cả trường một lúc.
- Kiến trúc hiện đại: tường trắng, chân tường xám đậm, kính sát trần khung nhôm, lam gỗ, mái bằng có trần gỗ và đèn âm trần.
  Không mái ngói đỏ, cửa chớp xanh hay song sắt. Giữ cột cờ và câu "Tiên học lễ – Hậu học văn".
- Nhân vật học sinh chibi dễ thương (khoảng 3 đầu, mắt to), cử động uyển chuyển. Không "nhìn như AI":
  không icon emoji 3D, không thẻ phát sáng, không tên thương hiệu.
- Giao diện tối giản xanh trời. Chữ ≥ 14px trên điện thoại. Giảm chuyển động: máy quay nhảy thẳng, không trôi.
- Chú thích trong dòng JS dài dùng /* */, không dùng //. Mỗi thay đổi phải chạy thử trên trình duyệt và chụp bằng
  scripts/chup-tranh-san.mjs trước khi báo xong.
- Trò chơi là thiết kế riêng của dự án, không mô phỏng game có sẵn nào: không lấy tên, nhân vật, bản đồ hay giao diện của game khác.
- Ưu tiên thay đổi rẻ, dùng lại module có sẵn, không viết lại từ đầu. Mỗi giai đoạn một nhánh git, test trong js/arena/__tests__.

Mẫu tham khảo (reel "Blender + Claude", web bất động sản 3D). Lấy cách đi, không chép hình:
- Toàn cảnh → chọn tầng → nhà búp bê (cắt mái, nhìn xuống mặt bằng) → sà vào phòng → đi qua từng phòng liền nhau.
- Tên phòng ở góc dưới trái, hàng nút các phòng ở dưới giữa, bảng tầng bên trái.
- Đổi tầng bằng cách ra nhà búp bê một nhịp. Sân trước có vòng đón và mái sảnh. Ánh sáng chuyển trưa → chiều → tối, cửa sổ sáng đèn.
- Kính sát trần, gỗ ấm, đèn dải âm trần, nhìn xuyên ra cảnh xa.
- Quy trình: khối xám trong Blender và đường máy quay có trước, vật liệu sau.

Đọc mã trước, rồi đề xuất kế hoạch cho giai đoạn mình gửi sau. Chưa sửa gì cho tới khi mình gửi giai đoạn.
```

---

## G1 — Quy hoạch mặt bằng trường (logic trước, đẹp sau)

```
Giai đoạn 1: vẽ lại mặt bằng trường thành dữ liệu, chưa đụng đồ hoạ.
- Tạo js/arena/san3d/s3-mat-bang.js là dữ liệu thuần, có test. Nội dung:
  - Các khu: cổng → sân trước (cột cờ) → sảnh kính → hành lang tầng 1 và 2 → các phòng → sân thể thao phía sau.
  - Mỗi phòng có: id (lop, tin, tv, tt, bt, tu và các phòng sau này), khung chữ nhật theo mét, cửa (vị trí, hướng),
    tầng, và "lý do ở đây". Ví dụ: Thư viện cạnh Phòng Tin học vì ôn câu sai ngay sau khi luyện;
    Phòng thay đồ cạnh sân thể thao; Phòng Truyền thống ở sảnh vì là nơi khách tới đầu tiên.
  - Đồ thị đường đi: các nút ở cửa, góc hành lang, chân cầu thang, các cạnh có độ dài. Hàm duong(tu, den) trả đường ngắn nhất.
- Thứ tự mở phòng theo BC.PHONG phải khớp hướng đi: phòng mở trước nằm gần cổng hơn, em đi tới đâu mở tới đó.
- Xuất một bản vẽ SVG mặt bằng (docs/architecture/mat-bang-truong.svg) để mình duyệt.
- Làm như video: dựng khối xám trong Blender theo mặt bằng (scripts/blender, chỉ hộp tường, sàn, cửa, chưa có vật liệu).
  Đặt sẵn đường máy quay: toàn cảnh → nhà búp bê → sà vào từng phòng. Chụp một ảnh xám cho mỗi cảnh để mình duyệt bố cục.
- Không đổi toạ độ cũ của KHU khi chưa có lớp chuyển đổi. Ghi rõ toạ độ cũ đổi sang mặt bằng mới thế nào.
```

## G2 — Một thế giới liền, tải dần theo vùng

```
Giai đoạn 2: bỏ màn mờ giữa các khu, gộp sân, cổng và hành lang thành một cảnh.
- s3-may.js: chia trường thành các ô (cổng, sân, sảnh, hành lang, từng phòng). Mỗi ô có ba mức: xa (khối hộp đơn giản),
  gần (đầy đủ), ẩn. Đổi mức theo khoảng cách và theo mặt bằng G1: phòng sau tường đóng thì ẩn, cửa mở thì tải trước.
  Tải trước ô kế tiếp khi em đi tới gần cửa (khoảng 6 m), nên lúc bước qua cửa không giật.
- Thay tienVao/sang('cong') bằng đi bộ thật qua cổng. Cửa phòng là cửa kính trượt, tự mở khi em tới gần.
- Máy quay góc thứ ba có va chạm: vào trong nhà thì máy kéo lại gần, thấp xuống, không xuyên tường.
  Có độ trễ mềm khi rẽ góc hành lang.
- Đi tới chỗ bấm dùng duong() của G1. Bấm một phòng ở xa thì nhân vật tự đi theo hành lang, có thể bấm "Đến ngay" để dịch chuyển.
- Đo: số draw call, số tam giác, khung hình/giây ở sân, ở sảnh và ở hành lang. Ghi vào CHANGELOG. Ngưỡng tạm là ≤ 150 draw call.
  Gộp hình tĩnh (bộ gộp hình trong s3-nen), dùng instancing cho bàn ghế và cây.
- Máy yếu: vẫn dùng tranh vẽ, chuyển khu bằng nút như cũ.
```

## G3 — Nội thất phòng ngay trong thế giới (thay Tham quan phòng tách rời)

```
Giai đoạn 3: các phòng của s3-phong.js trở thành ô nội thất trong thế giới của G2.
- Lớp học, Phòng Tin học, Thư viện, Phòng Truyền thống và Bảng tin dựng theo kiến trúc hiện đại: vách kính ra hành lang,
  nhìn xuyên được từ hành lang vào trong.
- Tham quan phòng (arena-tq.js) bỏ kiểu cuộn trang tách rời. Lần đầu vào phòng, máy quay đi một vòng ngắn ngay trong phòng
  (theo data/may-quay-blender.json), có thẻ chữ, Esc để bỏ, rồi trả quyền điều khiển tại chỗ. Giữ 3 kiểu vao/xem/khoa.
  Phòng chưa mở thì cửa kính khoá, nhìn vào được, có biển "Còn N trận".
- Hoạt động của phòng (luyện câu, Sổ tay câu sai, Hành trình, mã phòng cả lớp) mở bằng cách tương tác với vật trong phòng:
  ngồi vào máy tính, mở kệ sách, chạm bản đồ treo tường. Không mở bằng nút trôi nổi.
- Ánh sáng theo buổi (EduSan3D.sang) chiếu qua kính vào phòng. Dùng một bóng đổ chính, phần còn lại nướng sẵn trong Blender.
- Giao diện trong phòng giống video, theo phong cách xanh trời phẳng:
  - tên phòng ở góc dưới trái, kèm một dòng việc làm ở phòng này;
  - dưới giữa là hàng nút các phòng cùng tầng, bấm thì đi bộ tới (giữ phím để chạy).
  Vật liệu như video: sàn sáng, vách gỗ ấm, đèn dải âm trần, kính nhìn ra sân trường.
```

## G4 — Lớp nhập vai: nhân vật, cấp, kỹ năng IC3

```
Giai đoạn 4: thêm js/arena/arena-rpg-core.js (hàm thuần, có test) và arena-rpg.js (giao diện). Lưu trong hồ sơ trên máy.
- Chỉ số lấy từ dữ liệu có sẵn, không bày thêm việc ngoài học:
  - Kinh nghiệm = số câu đúng.
  - Cấp = theo kinh nghiệm, có đường cong.
  - Kỹ năng = 7 nhánh theo 7 chủ đề IC3 của arena-quest-core. Câu đúng chủ đề nào thì lên nhánh đó.
- Mỗi nhánh có mốc mở khoá có ý nghĩa trong trường: nhánh Mạng máy tính mở phòng server, nhánh An toàn thông tin mở
  "Phòng điều tra" (nối cyber-detective.html). Phần thưởng là đồ trang trí, danh hiệu, phòng mới. Không cho điểm cộng
  vào bài kiểm tra.
- Túi đồ = gộp Tủ đồ, xu và vật phẩm nhiệm vụ. Bảng nhân vật mở bằng phím C hoặc nút. Gọn, phẳng, đúng phong cách xanh trời.
- Không có thanh máu hay chiến đấu bạo lực. "Thử thách" là câu hỏi phải đọc kỹ, giống thể thao và cầu lông hiện có.
```

## G5 — Nhiệm vụ kể chuyện và NPC có hội thoại

```
Giai đoạn 5: nâng việc kế tiếp (BC) thành chuỗi nhiệm vụ có cốt truyện, vẫn mỗi lúc MỘT việc chính.
- Dữ liệu nhiệm vụ trong data/nhiem-vu/*.json. Mỗi bước nhiệm vụ có: nói với ai, đi đâu (id phòng hoặc nút mặt bằng),
  làm gì (trả lời N câu chủ đề X, tìm vật Y), phần thưởng.
- Cây hội thoại ngắn cho các NPC hiện có (cô chủ nhiệm, thầy Tin học, cô thủ thư, thầy Phòng Truyền thống, Lan, Minh...).
  Lựa chọn trả lời có ảnh hưởng nhỏ. NPC đi lại theo lịch trong ngày trên đồ thị đường đi của G1.
- Dẫn đường không lạc: vệt chân mờ trên sàn tới đích, la bàn nhỏ ở góc. Không mũi tên phát sáng to.
- Nhiệm vụ phụ nằm rải trong trường: tìm sách thất lạc ở thư viện, sửa máy hỏng ở phòng Tin bằng câu hỏi phần cứng.
- Giữ luật không xao nhãng: đố vui tối đa 5 câu có xu mỗi ngày, không có game sau một bài học.
```

## G6 — Bản đồ, dịch chuyển nhanh, hoàn thiện hình ảnh

```
Giai đoạn 6:
- Bản đồ trường (phím M) là nhà búp bê 3D như video: máy quay kéo lên, mái của tầng hiện tại mờ đi, nhìn xuống thấy cả tầng
  với bàn ghế và các bạn trong từng phòng. Bên trái là bảng tầng và khu (sân trước, tầng 1, tầng 2, sân thể thao), phòng chưa mở thì mờ.
  Trên bản đồ có dấu nhiệm vụ đang làm. Vị trí bạn bè chỉ hiện nếu dữ liệu đã có sẵn, không thêm lượt đọc.
  Bấm phòng đã tới thì máy quay sà thẳng vào phòng đó. Đây là "dịch chuyển nhanh", vẫn một cảnh liền, không mờ màn hình.
  Máy yếu thì dùng bản đồ SVG phẳng từ G1.
- Sân trước giống phần cuối video: vòng đưa đón phụ huynh, mái sảnh có đèn âm trần, cột cờ và câu khẩu hiệu ở trục chính.
- Mở đầu lần đầu vào Đấu trường: lượn toàn cảnh trường một vòng (Esc để bỏ), rồi hạ xuống cổng nơi nhân vật đứng.
- Chuyển buổi như cuối video: trưa → chiều tà → tối, buổi tối các phòng sáng đèn qua vách kính. Dùng lại EduSan3D.sang.
- Chạy lại pipeline Blender cho các toà nhà mới (xuat-san.mjs → Blender → nhập lại), nướng ánh sáng cho nội thất.
- Kiểm tra trên 3 cỡ màn: máy tính phòng Tin, laptop, điện thoại dọc. Chụp bằng chup-tranh-san.mjs ở sân, sảnh,
  hành lang và từng phòng, buổi sáng và buổi tối.
- Rà lại toàn bộ: Firebase vẫn 0 phát sinh, đường lùi tranh vẽ vẫn chạy, Esc và giảm chuyển động hoạt động,
  không còn chú thích // trong dòng JS dài.
- Cập nhật docs/ROADMAP-PHAT-TRIEN.md và CHANGELOG.md.
```

---

## Mẹo khi dùng

- Mỗi giai đoạn bắt đầu bằng: "Đọc docs/PROMPT-NANG-CAP-3D-RPG.md, làm giai đoạn Gx". Như vậy khỏi dán lại Prompt chung.
- Nếu một giai đoạn quá lớn, yêu cầu Claude tách thành các bước nhỏ, mỗi bước có ảnh chụp để duyệt.
- Thấy bố cục G1 chưa hợp lý thì sửa ngay ở G1. Đây là móng của mọi giai đoạn sau.

## Trạng thái (25/12/2026)

| Giai đoạn | Đã làm | Tệp chính |
|---|---|---|
| G1 | Mặt bằng, đồ thị đường đi, bản vẽ SVG, khối xám Blender | `js/arena/san3d/s3-mat-bang.js`, `scripts/blender/mat-bang-xam.py` |
| G2 | Đi bộ vào phòng, qua cổng không mờ màn hình; đi dọc tường | `js/arena/arena-san.js`, `js/arena/san3d/s3-may.js` |
| G3 | Phòng trong cảnh: nhìn quanh, thẻ tên phòng, hàng nút phòng, nhãn vật | `arena-san.js`, `s3-canh.js` |
| G4 | Cấp, 7 nhánh kỹ năng, túi đồ, phòng khu sau mở theo nhánh (phím C) | `js/arena/arena-rpg-core.js`, `js/arena/arena-rpg.js` |
| G5 | Lời kể có lựa chọn, việc phụ, vệt chân, la bàn, thầy cô đổi chỗ theo buổi | `data/nhiem-vu/chuong-1.json`, `js/arena/arena-nv-core.js` |
| G6 | Bản đồ sà thẳng vào phòng, dải Khu sau trường, điểm đưa đón trước cổng | `arena-san.js`, `s3-canh.js` |
| G7 | Hai phòng khu sau đi vào được (mở theo nhánh kỹ năng, vào trận trong phòng), sân sau, thầy cô đi lại theo đường | `s3-canh.js` phongSau, `s3-mat-bang.js`, `arena-san.js`, `chuong-1.json` diLai |
| Chương 2 | Thư lạ gửi đến trường: lời kể cho việc trong ngày, lời đổi theo lựa chọn (`lai`), 3 việc phụ mới (Lớp học, Phòng Mạng, Phòng Điều tra) | `data/nhiem-vu/chuong-2.json`, `arena-nv-core.js` gop, `arena-san.js` phuMo |

Chưa làm (để đợt sau): chưa nướng ánh sáng nội thất trong Blender, chưa có chương nhiệm vụ 3. Lượt lượn mở đầu và đèn cửa kính buổi tối đã có từ trước.
