# Nhật ký thay đổi — EduQuiz IC3

Ghi những thay đổi người dùng thấy được và việc cần làm khi triển khai.
Chi tiết kỹ thuật từng đợt: xem lịch sử git của file này và commit tương ứng.

## Khi triển khai bản mới

Thứ tự: Apps Script → `firestore.rules`/index → đẩy web.

1. `node scripts/check-deployed-backend.js` — Apps Script đang chạy phải khớp `BACKEND_VERSION`.
   Lệch thì dán `apps/Code.gs`, chạy `kiemTraSauDeploy`, Deploy → New version.
2. Publish rules (cần nếu chưa làm từ đợt 26/10 và 29/10: `teacher_sync`,
   giáo viên tự nhập lịch, `arena_relay`): `firebase deploy --only firestore:rules --project data-ic3`.
   Index: **đọc cảnh báo ở `docs/FIREBASE-CHECKLIST.md` §1 trước**. Deploy `firestore:indexes` từ file trong repo
   sẽ bật cả TTL (tự xoá vĩnh viễn dữ liệu quá hạn).
3. Firebase Console → Authentication → Anonymous: **Enabled** (đường dự phòng Phòng cả lớp).
   App Check: không Enforce.
4. Kiểm tra nhanh trên bản thật:
   - Điểm danh → Cài đặt → "Đồng bộ ngay" báo đã lưu; đăng nhập máy khác thấy đủ link.
   - Tài khoản Điều phối mở Báo cáo kết quả: chỉ thấy trường của mình.
   - Giáo viên nhập lịch từ Excel tổ sau khi đồng nghiệp vừa nhập: không báo lỗi quyền.
   - F12 → Console, lọc "lượt đọc Firestore": danh sách học sinh chỉ vài lượt mỗi lần mở.
     Lệch dữ liệu thì đặt `rosterDeltaSync: false` trong `js/backend-config.js`.


## 28/12/2026 — Sửa khung báo "Apps Script chưa cập nhật" che hết trang giáo viên

- Khung nằm gọn ở đầu nội dung, không còn kéo cao hết màn hình. Trên điện thoại link dài tự xuống dòng.

## 28/12/2026 — Quản lý lớp: nạp Excel tự nhận giáo viên

- Đọc được tên giáo viên điền ở hàng "TÊN GV" theo từng tiết, không chỉ tên ghi ngay trong ô nhãn. Có tiết dạy thay thì lấy người dạy nhiều tiết nhất.
- File chỉ ghi tên lót và tên thì tự tìm tài khoản đủ họ tên. Hai người trùng thì không đoán, bảng xem trước báo lớp nào cần ghi đủ họ tên.
- Lớp nạp trước đây chưa có giáo viên: nạp lại file là lớp và học sinh được gắn giáo viên, không tạo trùng. Lớp đã có giáo viên thì giữ nguyên.
- Chi phí: 0 lượt đọc thêm; chỉ thêm 1 lượt ghi cho mỗi lớp được bù giáo viên.

## 28/12/2026 — Sân trường sống động, chuyện của Mia

- Không còn ai ngồi hay đứng yên một chỗ. Các bạn đi lại, đá cầu, nhảy lò cò, đuổi bắt, rồng rắn lên mây, trò chuyện, chào thầy cô; cô lao công quét dọc sân. Có ở Tranh vẽ, 3D và cổng trường. Thêm Khang, Thư, Mia, Khoa, Thảo.
- Em đi tới gần thì bạn dừng lại, quay sang chờ em; bấm vào ai thì người đó đứng đợi.
- **Chuyện của Mia**: bạn mới từ Úc sang, em dắt bạn đi quanh trường. 8 chuyện: chào theo vai, đánh trống, ô ăn quan, giúp cô lao công nhặt rác, rồng rắn lên mây, áo dài, mua bánh mì, "Tiên học lễ, hậu học văn". Mỗi ngày nhiều nhất hai chuyện để không lấn giờ học.
- Mỗi chuyện được một **bưu thiếp** chữ Việt và chữ Anh, có hình nhân vật của em. Lưu được thành ảnh ngay trên máy để gửi bạn bè; ảnh không có tên em.
- **Ô ăn quan** chơi thật với Lan, đúng luật dân gian, không có câu hỏi. Mỗi ngày một ván có 5 xu.
- 0 lượt Firebase, 0 lần gọi Apps Script: tất cả lưu ở hồ sơ biệt danh trên máy. Máy đặt giảm chuyển động thì mọi người đứng yên.

## 28/12/2026 — Trang chủ mở đúng bài của lớp, có robot Ram chỉ cách làm

- Trang chủ có 3 thẻ: Vừa học, Hôm nay, Chuẩn bị. Khối 3, 4, 5 theo đúng phân phối chương trình trong sổ điểm danh
  (60 tiết, tab BÁO GIẢNG), gồm cả tiết Ôn tập và Kiểm tra. Góc trên ghi lớp đang ở tiết mấy trên 60.
- Thẻ đổi theo buổi đã ghi trong sổ của lớp, kể cả khi thầy cô điểm danh thẳng trên Google Sheet. Lớp chưa ghi buổi nào
  thì tính theo lịch năm học. Bài hôm nay được chọn sẵn, em chỉ cần bấm Bắt đầu.
- Khối 6, 7, 8 vẫn theo bảng 45 tiết cũ, vì sổ chưa có phân phối chương trình cho các khối này.
- Mỗi bài có 3 ý cần nhớ, việc chuẩn bị cho buổi sau và tranh vẽ theo chủ đề.
- "Xem Ram làm mẫu": màn hình mô phỏng, bàn tay bấm từng bước, Ram nói việc cần làm. Có mẫu cho bài ôn luyện, bài kiểm tra
  và từng dạng câu. Em tự bấm Tiếp; xem xong thì trang chỉ đúng nút cần bấm.
- Robot Ram dựng 3D: vẫy tay, nói, nghĩ, chỉ tay, nhảy mừng, nhìn theo con trỏ. Bấm vào Ram thì Ram nhắc một câu.
  Em rời máy 40 giây thì Ram đứng yên.
- Khung "Hỏi Ram" ở trang chủ và trong lúc làm bài. Gõ không dấu vẫn hiểu. Ram không nói đáp án; lúc Kiểm tra thì chỉ nói cách bấm.
  Câu trả lời soạn sẵn, tìm ngay trên máy, không dùng AI. Lời của Ram đã soát lại cho đúng mực với học sinh.
- Cổng Xác minh trường: Ram chỉ cách nhập mã, bảng treo ghi 3 bước vào học. Chữ "bắn" đổi thành "nhập", "bấm".
- Tên bài ôn tập, kiểm tra không còn ghi "(Tiết 7)", vì số đó theo bảng cũ, lệch với sổ.
- Chi phí: 0 lượt Firestore. Mỗi máy gọi Apps Script tối đa 1 lần cho mỗi lớp trong 3 giờ (12 giờ nếu lớp đã điểm danh hôm nay),
  máy chủ trả từ bộ đệm. Ảnh Ram 435 KB, tải một lần, không cần card hình.
- Triển khai: dán `apps/Code.gs` mới, Deploy → New version (`2026-12-28b`). Trang tính `TienDoLop` tự tạo.
  Chưa triển khai thì trang chủ vẫn chạy, bài tính theo lịch năm học.

## 28/12/2026 — Chăm chút nét mặt, tóc, tai; mỗi bạn một gương mặt

- Mỗi kiểu tóc có gương mặt riêng, bản 2D và 3D giống nhau: độ mở mắt, dáng mày, độ rộng và độ lệch miệng cười.
  Có bạn răng khểnh, răng thưa, tàn nhang, nốt ruồi, lúm đồng tiền hoặc dán băng cá nhân ở má.
- Mắt mở tròn hơn, bớt sụp mi; mày thon hai đầu; miệng cười cong rộng, cười to thấy răng trên; tai có vành.
- Lọn tóc mượt hơn, ba kiểu mái khác nhau cho bạn nữ, mái bạn nam so le, có chỏm tóc vểnh.
- Đứng chờ thì nhún, giơ nắm tay, nhón chân ngó, gật đầu; bước đi nảy hơn; nét mặt thường ngày đã tươi.
- Bản 2D: đầu hơi nghiêng; ở Phòng thay đồ và thẻ phòng, mỗi bạn vẫy tay hoặc chống hông.
- Khăn quàng hết răng cưa. Ảnh trang chủ và nền trận đấu đã chụp lại.
- Bộ đồ, xu của em giữ nguyên. Không thêm lượt đọc Firestore hay lần gọi Apps Script.

## 28/12/2026 — Nhân vật 2D và 3D theo phong cách game sưu tầm

- Khuôn người chung cho cả hai bản: đầu to, mặt tròn ngắn, mắt to hơi khép có mi vuốt đuôi, thân ngắn, giày đế dày.
  Áp dụng cho mọi học sinh; thầy cô, cô bác đầu to hơn một chút, vẫn ra người lớn.
- Tủ đồ thêm 7 món (mua bằng xu có sẵn trong trò chơi): tóc bạch kim, tóc xanh khói (40 xu, có màu mắt riêng);
  Đồ phố công nghệ (75), Đồ trượt ván (55), Áo khoác bóng chày (55), Đồ thám hiểm (60); Mũ len công nghệ (45).
- Quần ống rộng gấu lật, túi hộp, vết sơn. Nét sáng trên áo là màu phẳng, không phát sáng.
- Các bạn trong Sân trường mặc đồ riêng: Bống đồ công nghệ, Vy đồ trượt ván, Tí áo bóng chày, Nam băng đỏ, Hoa cài hoa.
  Đối thủ cầu lông, thể thao là đúng các bạn đó. Trong lớp và ở cổng trường vẫn mặc đồng phục.
- Bạn nam đứng chờ thì chống hông, thay cho gãi đầu.
- Ảnh trang chủ và nền trận đấu đã chụp lại. Bộ đồ, xu của em giữ nguyên. Không thêm lượt đọc Firestore hay lần gọi Apps Script.

## 28/12/2026 — Nhân vật 2D dựng mới hoàn toàn, giống bản 3D

- Bỏ hết người 2D cũ, vẽ lại từ đầu: mặt quay nghiêng, mắt nâu to, tóc từng lọn có vệt sáng,
  bóng đổ là mảng màu phẳng, viền mảnh.
- Đủ mọi món trong Tủ đồ, 4 màu da. Cầm đồ thì tay gập lại, đội mũ vẫn thấy mái.
- Có dáng đứng, chạy, ngồi ghế, ngồi xổm, đọc sách, nhìn từ sau lưng. 11 thầy cô, cô bác trong trường cũng vẽ mới.
- Trang Gọi tên học sinh dùng chung bộ người này: học sinh, trọng tài, thủ môn, bạn bịt mắt.
- Sân cầu lông bản tranh: vợt nằm trong tay, tay giơ lên khi đập cầu, đưa thấp khi đỡ cầu.
- Bộ đồ và xu của em giữ nguyên. Không tải thêm ảnh, không thêm lượt đọc Firestore hay lần gọi Apps Script.

## 28/12/2026 — Đấu trường 3D: nhân vật có hồn hơn, hết đơ

- Khuôn mặt làm lại theo tỉ lệ anime gần người thật: mắt to, đặt thấp hơn, cằm gọn, mũi nhỏ, má hồng. Mắt có bóng mí,
  đốm sáng trượt theo góc nhìn; mỗi bạn một màu nâu hơi khác. Lại gần vẫn nét.
- Nét mặt cử động: chớp mắt mềm (đôi khi chớp hai cái liền), mắt liếc trước rồi đầu quay theo, mỉm cười lúc đứng,
  mấp máy miệng khi nói chuyện, cười tươi khi vẫy tay, cười híp mắt khi ăn mừng.
- Tóc: màu nâu đen sạch (không loang nâu xám), mái và tóc mai thon ngọn, có vệt sáng quanh đầu. Đội mũ vẫn thấy mái.
- Tóc dài, tóc buộc, bím, khăn quàng, váy, tà áo dài đung đưa khi đi, chạy, xoay người, dừng lại.
- Dáng đứng đổi chân, thở rõ hơn; bạn nam thỉnh thoảng chống hông. Người thon hơn, viền mực mảnh hơn.
- Áp dụng cho học sinh và thầy cô ở Sân trường, Tủ đồ, Câu cá, Thể thao, nền trận đấu, ảnh trang chủ (đã chụp lại).
- Tranh vẽ 2D: xem mục ngay trên.
- Chi phí: 0 lượt đọc/ghi Firestore, 0 lần gọi Apps Script, không tải thêm tệp. Số lượt vẽ mỗi khung hình giảm nhẹ.
- Cách vẽ mắt, vệt sáng tóc, tóc lò xo dựa theo dự án anime-pilot (giấy phép MIT), xem `docs/GIAY-PHEP-BEN-THU-BA.md`.

## 26/12/2026 — Lịch giảng dạy: soát lỗi trước khi xuất, nhắc tuần mới, xem theo ngày trên điện thoại

- Soát trước khi xuất PDF (Phiếu công tác, Lịch giảng dạy, 1 giáo viên hoặc cả đội): báo buổi dạy chưa ghi trường,
  buổi dạy chưa có mã lớp (ngày đó không lên phiếu), có mã lớp mà chưa chọn loại hình, tuần chưa tạo hoặc chưa nhập,
  buổi dạy trùng đơn nghỉ phép của chính mình (đơn lưu trên máy). Chọn "Quay lại sửa" hoặc "Vẫn xuất PDF".
- Thanh nhắc trên Lịch tuần: tuần này chưa tạo (Admin bấm "Tạo tuần này", điền sẵn ngày và chép từ tuần liền trước);
  từ Thứ 6 nhắc tạo tuần sau; nêu tên giáo viên chưa nhập lịch tuần này. Giáo viên chưa có lịch: nút "Nhập lịch" và
  "Chép từ tuần trước" (chép vào hộp sửa, bấm Lưu mới ghi). Bấm ✕ để ẩn đến khi mở lại trang.
- Chế độ xem "Theo ngày": chọn Thứ 2–7, mỗi giáo viên có lịch hôm đó 1 thẻ Sáng/Chiều (loại hình, lớp, trường),
  lịch của mình đứng đầu. Điện thoại mở sẵn chế độ này: không kéo ngang, chữ ≥ 14px.
- Chi phí: soát lỗi, thanh nhắc, Theo ngày dùng dữ liệu đã tải, 0 lượt đọc/ghi thêm. "Chép từ tuần trước" đọc tối đa
  1 lượt khi bấm (0 nếu tuần đó đã xem), lưu vẫn 1 lượt ghi như cũ.

## 26/12/2026 — Phiếu công tác và Lịch giảng dạy gộp được 2 tuần cuối tháng (tuần vắt qua năm mới)

- Lỗi: tuần "28.12 - 2.1.2027" nhập từ Excel bị lưu thành tuần của năm 2027. Hậu quả: xuất từ tuần 21.12 không gộp được
  28–31/12 (phải xuất thêm 1 Phiếu công tác + 1 Lịch giảng dạy riêng), phiếu riêng thì ghi "ngày 28 tháng 12 năm 2027";
  Công tác phí tháng 12/2026 thiếu tuần đó và có thêm mục "Tháng 12/2027" giả.
- Nay: xuất từ tuần 21.12 → 1 Phiếu công tác gồm 21–25/12 và 28–31/12/2026; 1 file Lịch giảng dạy có trang minh chứng
  28.12 - 31.12.2026. Nhập Excel từ nay lưu đúng năm. Tuần đã lưu sai năm tự đọc đúng theo nhãn, không cần nhập lại.
- 0 lượt ghi Firebase thêm (không sửa dữ liệu đã lưu), lượt đọc như cũ.

## 26/12/2026 — CI chạy lại trên GitHub, sửa lỗi giao diện nó tìm ra

- Kiểm tra tự động (`.github/workflows/ci.yml`) chạy lại mỗi lần đẩy code; kiểm thử trình duyệt chia 11 máy chạy song song.
  Chạy cùng các bước ngay trên máy: `node scripts/check-all.mjs` (thêm `--e2e` để chạy cả Chrome).
- Trang chủ: hai icon mới của cổng xác minh và nút Luyện thêm (danh sách, phím Xoá) đã hiện (trước thiếu trong bộ icon rút gọn).
- Cổng xác minh trường: hồng tâm, mây, cờ, viên đạn nhún chạy vài chục giây đầu rồi đứng yên, máy phòng tin không phải vẽ mãi.
  Trận đấu (battle-quiz): nhân vật "thở" vài nhịp rồi đứng yên.
- Sân trường trên điện thoại 360px: ngăn "Thêm" không còn lòi ra mép phải.
- TechRealm trên điện thoại (font rộng như Android/Linux): trang Hồ sơ nhân vật và Quản lý công pháp không còn tràn ngang.
- 0 Firebase, 0 Apps Script.

## 26/12/2026 — Nhân vật trông như người thật mà dễ thương, hết vẻ đáng sợ

- Học sinh và thầy cô 3D: ánh sáng chuyển mềm thay cho tô hai mảng; mắt hạnh nhân, tròng tròn nâu đen,
  mi trên che nhẹ đỉnh tròng (mắt hiền, không trợn); mũi nhỏ có khối, môi hồng mỉm cười, má bầu, cằm tròn;
  mái tóc không còn che mắt; viền mực mảnh hơn.
- Nhân vật vẽ 2D (sân trường, Tủ đồ, Quay tên) đổi mắt và miệng cho khớp.
- Ảnh sân và ảnh nhân vật trang chủ (`img/san-truong/`) đã chụp lại bằng `node scripts/chup-tranh-san.mjs`.
- Thanh "Việc của em" dưới sân trường: câu thưởng hiện đủ (trước bị cụt "hộp Lin…"), rê chuột thấy cả câu.
- 0 mạng, 0 Firebase, không thêm file tải về.

## 25/12/2026 — Trang chủ học sinh gọn hơn, ít chỗ dễ nhầm

- **Màn chính chỉ còn bài cần học**: bỏ dải tranh Sân trường to giữa trang; các khung học nằm giữa màn.
  **Đấu trường** thành mục riêng, mở ở tab riêng của trình duyệt (bấm nhiều lần vẫn về 1 tab), dòng nhỏ ghi dịp
  đang tới ("Giáng sinh · hôm nay"), link chọn sẵn bộ câu đang học và vào thẳng Sân trường.
- **Nhóm "Luyện thêm"** (Thử thách hôm nay, Góc học tập, Đấu trường, Thêm) chuyển vào thanh trái ở màn rộng;
  điện thoại vẫn ở cuối trang.
- **Thanh trái gọn**: chỉ còn Luyện thêm (tên ngắn, không dòng phụ) và "Kết quả của em" thành 1 hàng 3 số;
  Lịch sử bài làm, Khám phá máy tính vào ngăn "Thêm". Không phải cuộn, chữ không bị cắt.
- **Hộp chọn Khối › Lớp › Tên to hơn, rõ bước**: đầu hộp gọn 1 hàng, thanh bước đánh số 1-2-3 kèm "Bước 2/3",
  không còn viền làm "Khối 3" trông như đã chọn sẵn. Tên trong lớp xếp theo tên gọi (như sổ điểm danh);
  lớp trên 12 em có ô "Gõ tên em để tìm nhanh" (gõ không dấu được, còn 1 tên thì Enter là chọn).
- **Cổng "Xác minh trường" sinh động, ít chữ**: bỏ dòng "Mã trường gồm 6 ký tự" và câu hướng dẫn dài, thay bằng
  3 bước có hình "Kéo đạn › Nhắm chữ › Thả tay"; viên đạn nhún nhẹ kèm nhãn "Kéo xuống rồi thả!" tới phát bắn đầu.
  Màn rộng: hai bên là cảnh giấy cắt (trường có cờ, cây, mây trôi, bia trên giá gỗ) — mỗi chữ có trong ô thì một
  viên đạn vàng cắm lên bia. Ô mã và chữ to hơn; điện thoại 360px vẫn gọn 1 dòng, không có cảnh hai bên.
- **Cổng bản 4: hồng tâm, chuột voxel, bàn phím**: cả khối nằm giữa màn (không còn dính mép trên), khoảng cách
  giữa thẻ, chuột và bàn phím co theo chiều cao màn. 6 ô mã thành 6 hồng tâm giấy cắt đung đưa lệch nhịp
  (ô đang chờ to hơn, vòng vàng); bắn trúng thì phím xoay một vòng rồi cắm nghiêng giữa tâm, vòng đổi xanh lá, đỏ chỉ khi
  mã sai. "Cái ná" là chuột máy tính kiểu voxel + giấy cắt dựng bằng Blender (`scripts/blender/chuot-vox.py` →
  `img/lobby/chuot-vox.webp`, 9 KB), dây ná móc vào hai chốt ở đầu chuột, đạn là một phím vàng. 32 chữ nằm trong bàn phím
  hiện đại; phím Xoá và Enter (Xác nhận) ở cột phải, lối "Thầy cô đăng nhập" trên viền bàn phím.
  **Firebase / Apps Script: 0 lượt thêm** (chỉ giao diện; thêm 1 ảnh 9 KB tải từ host tĩnh).
- **Cổng bản 5: 3D**. Con chuột là cảnh three.js thật (`js/lobby-chuot3d.js`, cùng lưới voxel với script Blender):
  đung đưa nhẹ; em kéo phím đạn thì chuột ngả theo và quay về hướng nhắm, dây cao su 3D căng tới phím, thả tay thì giật lại.
  Hồng tâm xoay quanh trục đứng trong phối cảnh, thấy mép đĩa dày; trúng thì lật một vòng. Bàn phím nghiêng như đặt trên bàn.
  Phím đạn lộn vòng 3D trên đường bay. Chỉ bật khi máy có card hình thật và không bật giảm chuyển động (`?3d=0` tắt,
  `?3d=1` ép bật); còn lại giữ ảnh chuột phẳng như bản 4. Chỉ vẽ khi cổng đang hiện và tab đang mở.
  Băng thông: máy bật 3D tải thêm three.js của Đấu trường (khoảng 151 KB nén, dùng chung bộ nhớ đệm với Đấu trường) + 5 KB,
  một lần mỗi máy, chỉ khi máy chưa xác minh mã. 2000 máy ≈ 0,3 GB một lần, còn xa hạn 10 GB/tháng. **Firebase: 0 lượt thêm.**
- **Học sinh 3D ở Sân trường: tô kiểu hoạt hình (cel shading)** theo video mẫu người dùng gửi (26/12/2026,
  `js/arena/san3d/s3-dau.js`, `s3-nguoi.js`): ánh nắng chia hai mảng sáng / tối, ranh gọn; mảng tối có màu riêng (da ngả hồng cam,
  vải ngả lam, tóc ngả lam) thay vì xám đục; mặt sáng sạch, chỉ phía khuất mới tối. Nét mực quanh người mảnh còn khoảng một nửa.
  Viền sáng mềm quanh dáng người (dịu theo trời, đêm không chói). Tóc có dải bóng gọn. Kính cận hết thành "vòng thôi miên"
  (không phủ viền mực lên gọng). Đầu học sinh to thêm chút (1,34 → 1,42). Nếp vải giả nhẹ lại để không loang khi tô cel.
  Không thêm lưới, đèn hay ảnh: chỉ sửa shader dùng chung, máy yếu không nặng thêm. **Firebase: 0.**
- **Học sinh 3D: mặt và dáng kiểu thiếu niên anime** theo cùng video mẫu (26/12/2026, người dùng chọn bỏ dáng chibi):
  đầu nhỏ lại (1,42 → 1,17), chân dài ra (84% → 96%), thân và tay chân thon 90%, cổ dài thêm; chiều cao gần như cũ nên
  nhãn tên, cửa, ghế không phải dời (khi ngồi hông hạ thêm cho đúng mặt ghế). Mặt thon cằm nhọn, mũi và miệng nhỏ, mắt to
  cao hơn bề ngang, tròng bầu dục màu hổ phách có đốm sáng lớn. Người lớn (thầy cô, bác bảo vệ) giữ nguyên.
  Chỉ đổi số đo lúc dựng người, thêm một tranh mắt 256 px: máy yếu không nặng thêm. **Firebase: 0.**
  Chụp lại 111 ảnh trang chủ `img/san-truong/` (`node scripts/chup-tranh-san.mjs`, tổng khoảng 3,9 MB, như cũ) để trang chủ cũng có kiểu mới; vị trí cửa phòng không đổi.
- **Phòng thay đồ: 16 món mới cho lễ hội và kiểu phim hoạt hình anime** (26/12/2026; tự vẽ, không theo nhân vật có bản quyền):
  - Quần áo: Đồng phục thủy thủ, Đồng phục vest (nữ váy kẻ ô), Áo yukata lễ hội, Đồ múa lân Trung thu, Đồ Giáng sinh, Đồ ninja,
    Áo choàng phép thuật.
  - Đội đầu: Mũ Noel, Tai mèo, Vương miện, Mũ phù thủy.
  - Cầm tay: Quạt giấy, Đèn ông sao, Bao lì xì, Hộp quà, Đũa phép.
  - Mỗi món có cả hình 3D lẫn tranh 2D; bộ sưu tập từ 45 lên 61 món, giá 15–70 xu.
  - Món hợp dịp lễ đang tới có nhãn "Hợp dịp" (ví dụ Giáng sinh: đồ, mũ Noel, hộp quà; Trung thu: đồ múa lân, đèn ông sao).
    Bảng món theo dịp: `EduArenaBanCore.DIP`.
  - Sửa đồ cầm tay giơ lên (đèn ông sao, đũa phép, quạt giấy): ngả sẵn theo cẳng tay để mặt đồ quay ra ngoài, không nằm bẹt.
- **Nét anime cho cả trường:** tranh 2D học sinh (bản đồ tranh vẽ, danh sách, thẻ) đổi sang dáng thiếu niên như người 3D
  (đầu .8 → .68, chân 1,14 → 1,30), cằm thon, mắt anime phẳng (tròng nâu hai lớp, hai đốm sáng, mi trên đậm, không gradient).
  Học sinh trang Gọi tên cũng mắt anime phẳng. Thầy cô 3D dùng chung mắt anime với học sinh. Chụp lại ảnh trang chủ cho khớp.
  **Firebase: 0** (đồ lưu trong hồ sơ máy này như cũ, luật Firestore không đổi).
- **Gương mặt 3D bớt "kinh dị", ra chất anime** (26/12/2026, `s3-dau.js`): tròng mắt to hơn, mi trên che mép tròng nên lòng trắng
  chỉ còn hai bên (hết kiểu mắt trừng). Viền mi trên dày như nét mực, đuôi mi hất nhẹ. Mặt gần như luôn sáng (bóng chỉ tối nhẹ),
  hết mảng tối chéo qua má. Bỏ quầng tối quanh mắt, lỗ mũi, bóng khoé miệng. Mũi chỉ còn thoáng khối, môi phẳng: miệng là một nét
  cười nhỏ, cả thầy cô. Thầy cô mắt to hơn cho cùng một nét vẽ. Chụp lại ảnh trang chủ. **Firebase: 0.**
  Soi ở độ phân giải cao còn thấy mí trên nằm sau da mặt (lộ cả vòng tròng, mi lơ lửng phía trên): hốc mắt học sinh sâu hơn,
  mí trên hạ (40° → 27°) chạm và che mép tròng thành một nét mi liền; mí dưới cùng màu da, hết vòng bọng mắt.
  Lông mày học sinh thành một nét mảnh cong đều kiểu anime (trước là nhiều sợi nhạt như người thật). Tóc học sinh bớt lấm tấm.
  Thẻ ngăn Tóc trong Phòng thay đồ: khung chụp đầu sát hơn, ảnh cao 5,4 → 6,6rem, mặt to rõ (`s3-anh.js`, `css/arena-san.css`).
- **Làm lại toàn bộ khuôn mặt 3D: mắt vẽ phẳng kiểu anime** (26/12/2026, `s3-dau.js`, theo yêu cầu "sửa hết lại khuôn mặt"):
  bỏ nhãn cầu lồi và mí 3D (gốc của cảm giác trợn, lồi như búp bê). Mắt giờ là tranh vẽ dán sát da mặt như mô hình game anime:
  mi trên là bản mực dày thon về khoé trong, đuôi mi hất (nữ), nếp mí đôi, tròng bầu dục nâu có bóng mí đổ xuống, vầng sáng
  đáy tròng, hai đốm sáng; mí dưới chỉ một nét mảnh nửa ngoài. Bốn kiểu: học sinh nữ, nam, cô, thầy (thầy cô mắt nhỏ, hẹp hơn).
  Chớp mắt bằng đổi tranh mở / khép hờ / nhắm (nét cong xuống). Hốc mắt trên đầu làm phẳng, mắt đặt giãn ra một chút,
  lông mày hạ gần mắt hơn, thêm một nét mũi nhỏ cho học sinh, lỗ mũi thầy cô nhạt hẳn. Tranh mắt dùng chung (tối đa 12 tranh
  512px cho cả trường), không tốn thêm theo số người. Chụp lại ảnh trang chủ. **Firebase: 0, Apps Script: 0.**
- **Cổng bản 6: vừa khít màn, hồng tâm mượt**. Cả khối cổng dựng ở cỡ chuẩn rồi tự phóng/thu cho vừa chiều cao màn
  (màn lớn to ra tới ×1,45; màn thấp hoặc khi hiện thêm dòng "Mã chưa đúng" + nút "Quay lại trường đang dùng" thì thu lại,
  máy tính không nhỏ hơn ×0,8): hàng phím cuối không còn rơi khỏi màn. Đã thử 1280×600, 1366×650, 1520×700, 1920×960,
  2560×1300, 390×844: không cuộn. Điện thoại không thu (chữ ≥ 14px). Cảnh trường/bia hai bên co theo bề rộng khối.
  Hồng tâm lắc bằng sóng sin cộng dồn pha (đổi nhịp không giật, đo được ≤ 0,3°/khung), đĩa đang chờ phóng to dần,
  trúng thì lật một vòng rồi nảy. Sửa lỗi chuột 3D có thể quay văng khi máy bận (bước thời gian âm làm lò xo phân kỳ).
- Sửa lỗi cổng mã trường: báo mã sai xong, nếu em gõ ngay mã mới trong 0,9 giây thì mã mới bị xoá nhầm. Giờ chỉ xoá khi
  ô vẫn còn đúng mã sai cũ.
- **Chưa chọn tên thì chỉ thấy việc cần làm**: nhóm Luyện thêm (có Đấu trường) và "Kết quả của em" ẩn tới khi
  em chọn xong lớp + tên. Hộp xác minh bỏ dòng "Em đã bắn đúng mã của …" và ghi chú "Máy này sẽ nhớ…".
- Bỏ chữ thừa: dòng "Chào …! Hôm nay em học bài này nhé", mục "Trang chủ" ở thanh trái (đang ở trang chủ rồi),
  dòng "Làm xong bài đầu tiên, kết quả sẽ hiện ở đây".
- **Bố cục "nhanh" khi máy đã biết em**: hàng trên chỉ còn 1 khung chính "Chào Khôi! · tên bài em sắp làm
  (chữ to) · [Bắt đầu]" và thẻ em nhỏ bên cạnh — mở trang là bấm Bắt đầu được ngay. Chọn nhóm bài, đổi chương trình,
  Ôn luyện/Kiểm tra (ít dùng) gom vào nút **"Chọn bài khác"**, mở ra ngay dưới khung chính, "Thu gọn" để ẩn lại.
  Đề giáo viên giao qua link (`?de=`) và em chưa chọn tên vẫn dùng bố cục 3 bước như cũ.
- Sửa lỗi điện thoại: nút Bắt đầu nổi ở đáy màn bị rơi xuống dưới màn đầu (hiệu ứng xuất hiện của khung giữ
  `transform` sau khi chạy xong → nút bám theo khung). Giờ nút luôn thấy ngay ở đáy màn.
- **Thẻ "Em là ai"**: chọn xong tên (hoặc máy nhớ sẵn) thì Trường, Lớp, Họ tên gộp thành một thẻ
  "Trần Bình · Lớp 4A6 · trường" kèm nút "Không phải em". Các ô chọn chỉ hiện lại khi bấm nút đó.
- **Chương trình + Cấp độ** chỉ còn một dòng "Spark LV2 · Chọn sẵn theo lớp 4" với nút "Đổi".
  Sửa lỗi: lớp được nhớ sẵn trên máy trước đây không tự chọn đúng cấp độ (lớp 4 vẫn để LV1).
- **Cách làm bài**: Bài học chỉ có Ôn luyện nên ẩn cặp nút Ôn luyện / Kiểm tra (bỏ nút Kiểm tra mờ),
  thay bằng "Bài em sắp làm" để em xem lại trước khi bấm Bắt đầu.
- **Hàng dưới** còn 3 ô: bỏ ô "Đấu trường" vì trùng nút "Vào sân"; "Vào sân" giờ mở đúng bài đang chọn.
  Thẻ sự kiện bỏ chữ "Hôm nay" lặp hai lần.
- **"Dành cho thầy cô"** xuống cuối thanh trái, đầu thanh chỉ còn mục của học sinh.
- **Hộp "Xác minh thành công" thành 3 bước vui hơn**: Khối (thẻ to, mỗi khối một màu) › Lớp (bia tròn,
  bấm là "trúng bia" rồi tự sang bước sau) › Tên (thẻ có chữ cái đầu). Chọn xong hiện "Chào Bình!" kèm giấy màu,
  nút "Vào hệ thống" vàng nổi bật. Thanh bước trên cùng bấm được để quay lại. Trường ≤ 6 lớp bỏ bước Khối.
  Máy bật giảm chuyển động thì không rung, không giấy màu.
- File mới: `js/lobby-gon.js`, `css/lobby-gon.css`. Chỉ ẩn/hiện trên trang, 0 Firebase, 0 Apps Script.

## 25/12/2026 — Cổng "Xác minh trường" kiểu ná bắn, nhớ Lớp và Tên trên máy

**Firebase / Apps Script: 0 thay đổi.** Vẫn hỏi máy chủ bằng `rosterBySchoolCode` như cũ: mỗi máy một lượt, lúc xác minh mã lần đầu.
Thêm `js/lobby-slingshot.js` và `css/lobby-slingshot.css` (trang chủ học sinh). Sửa `js/lobby-roster.js`.

- **Chưa xác minh mã trường thì cổng phủ cả trang chủ**, gồm cả Sân trường, Góc học tập và Đấu trường, chứ không chỉ khoá form làm bài như trước.
- **Bắn từng chữ của mã bằng ná** (theo video mẫu "Xác minh OTP" người dùng gửi):
  - kéo viên đạn để nhắm một chữ trong hàng 32 ký tự (không có I, O, 0, 1), thả tay là chữ bay vào ô;
  - chạm thẳng vào chữ hoặc gõ phím cũng được, chạm nhanh nhiều chữ thì các phát xếp hàng, không mất chữ;
  - có nút "Xoá chữ cuối";
  - bắn sai mã thì báo "Mã chưa đúng, em bắn lại từ đầu nhé" và xoá 6 ô.
  Có lối "Thầy cô đăng nhập ở đây".
- **Hộp "Xác minh thành công":** chọn lớp, chọn tên rồi bấm "Vào hệ thống" là bước 1 đã điền sẵn.
- **Nhớ trên máy** (khoá `eduquiz_me_v1`), lần sau mở trang không phải nhập lại:
  - mã trường nhớ như cũ, lớp nhớ 30 ngày;
  - tên chỉ nhớ 6 giờ, vì máy phòng tin dùng chung nhiều lớp trong ngày;
  - bước 1 có dòng "Chào Trần Bình · 4A6" và nút "Không phải em" để chọn lại.
- Thầy cô không phải nhập mã: tài khoản đăng nhập đã gắn trường (`mySchoolCodes`).

## 25/12/2026 — Trang quản lý kiểu Soft UI

**Firebase / Apps Script: 0 thay đổi.** Chỉ thêm `css/dashboard-soft.css`, nạp sau cùng ở `ic3-dashboard.html`, không đổi HTML khác và không đổi JS.

- **Giao diện:** nền xám ngà; thanh bên và vùng nội dung là hai tấm bo tròn nổi nhẹ như một cửa sổ ứng dụng.
  Thẻ trắng có viền mảnh, bóng rất mềm, và không còn nhấc lên khi rê chuột. Toàn trang dùng chữ Inter (trước là Nunito, tiêu đề dùng Baloo 2).
- **Nút và điều khiển:** nút chính màu than đậm, nút phụ trắng viền mảnh. Bộ lọc Tất cả / Tiểu học / THCS gom thành một nhóm nút liền.
  Công tắc kiểu macOS: rãnh đậm khi bật.
- **Thẻ số liệu ở Kết quả:** nhãn nhỏ ở trên, số to ở dưới, biểu tượng nằm trong ô vuông nhạt ở góc phải và không còn nhún nhảy.
- **Chế độ tối:** đi kèm cùng kiểu, nền than, thẻ xám đậm.
- **Màu:** màu thương hiệu còn ở logo. Màu dữ liệu vẫn giữ cho biểu đồ, nhãn trạng thái và đáp án ở Soạn đề.
- **Sửa:** hai nút "Tải file sao lưu" và "Khôi phục từ file" ở Cài đặt từng hiện thành nút thô của trình duyệt, nay đã có kiểu như các nút khác.

## 25/12/2026 — Chương nhiệm vụ 2: Thư lạ gửi đến trường

**Firebase / Apps Script: 0 thay đổi.** Thêm một tệp tĩnh `data/nhiem-vu/chuong-2.json` (khoảng 7 KB), tải một lần cùng chương 1.

- **Chương 2 mở sau khi em xem Bảng tin** (bước cuối của tuần đầu). Ở các việc trong ngày, thầy Tin học kể chuyện có thư lạ
  giả danh nhà trường để xin mật khẩu và nhờ em giúp. Em bấm "Em nhận lời giúp thầy" thì từ lần sau thầy nói lời khác, không hỏi lại.
  Cô thủ thư (ôn câu sai) và thầy Phòng Truyền thống (nhiệm vụ Hành trình) cũng kể theo chuyện này. Lựa chọn cách ôn ở chương 1 vẫn được nhớ.
- **Ba việc phụ mới**, mỗi việc thưởng 5 xu một lần và có lời giải cho từng câu:
  Mật khẩu của lớp (cô chủ nhiệm, Lớp học, 2 câu), Mạng phòng máy chậm (thầy Tin học, Phòng Mạng máy tính, 3 câu về mạng),
  Bức thư lạ (cô Tổng phụ trách, Phòng Điều tra, 3 câu nhận ra thư lừa đảo). Việc ở phòng khu sau chỉ được giao khi phòng đó
  đã mở theo nhánh kỹ năng, và chỉ ở cảnh 3D (tranh vẽ không có khu sau).
- Sửa: trong cảnh 3D, vật của việc phụ (cả Sửa máy hỏng ở chương 1) từng đứng cùng chỗ với vật chính của phòng, nên nhãn và phím
  Enter luôn chọn vật chính. Nay mỗi vật việc phụ có chỗ đứng riêng gần nó, em đi tới là thấy nhãn và bấm Enter được.

## 25/12/2026 — Hai phòng khu sau đi vào được, thầy cô đi lại (G7 của docs/PROMPT-NANG-CAP-3D-RPG.md)

**Firebase / Apps Script: 0 thay đổi.** Không thêm lượt đọc, ghi, không thêm tệp tải về.

- **Phòng Mạng máy tính, Phòng Điều tra** (cảnh 3D): hai nhà một tầng mái bằng ở khu sau, đi bộ tới qua lối thông giữa dãy phòng
  và một sân sau lát gạch. Cửa kính mở khi nhánh kỹ năng đủ bậc (Quản lý thông tin, An toàn và bảo mật, bậc 2); chưa đủ thì cửa
  đóng, trên kính ghi "Mở theo kỹ năng". Phòng Mạng có tủ máy chủ đèn xanh vàng; Phòng Điều tra có bảng ghim manh mối nối dây đỏ.
  Đứng trước tủ, trước bảng bấm Enter là vào trận Phòng thủ dữ liệu / Thám tử mạng. Thẻ tên phòng có hàng nút sang phòng kia
  (em đi bộ qua sân sau) và về dãy phòng trước. Trên Bản đồ, dải "Khu sau trường" bấm được: em đứng luôn trong phòng đó.
- **Thầy cô đi lại** (5 người, dữ liệu `diLai` trong `data/nhiem-vu/chuong-1.json`): đi theo đường của mặt bằng ra trước cửa
  phòng mình, cột cờ, đứng một lúc rồi về chỗ theo buổi; mỗi lúc nhiều nhất 2 người rời chỗ. Em đến gần hoặc nói chuyện thì
  dừng lại, quay sang em. Tranh vẽ: đi ngang trên dải sân. Máy đặt giảm chuyển động: thầy cô đứng yên.
- Tên phòng trên thẻ dùng Times New Roman trước Georgia: Georgia thiếu chữ "ề" nên "Điều", "Truyền" bị tách dấu.

## 25/12/2026 — Trường 3D liền một cảnh, lớp nhập vai, nhiệm vụ kể chuyện (G1–G6 của docs/PROMPT-NANG-CAP-3D-RPG.md)

**Firebase / Apps Script: 0 thay đổi.** Không thêm lượt đọc, ghi nào. Mọi dữ liệu mới (cấp, lựa chọn, việc phụ) nằm trong hồ sơ
biệt danh ở localStorage như xu và đồ. Chương nhiệm vụ là tệp tĩnh `data/nhiem-vu/chuong-1.json`, tải một lần.

- **G1, mặt bằng trường:** `js/arena/san3d/s3-mat-bang.js` ghi khu, phòng, cửa, đồ thị đường đi và lý do đặt từng phòng.
  Dữ liệu thuần, không cần three.js. Bản vẽ ở `docs/architecture/mat-bang-truong.svg` (`node scripts/mat-bang-svg.mjs`).
  Khối xám Blender: `scripts/blender/mat-bang-xam.py`.
- **G2, đi liền mạch (3D):** bấm cửa phòng thì em tự đi lên hiên, qua cửa vào trong rồi mới mở việc của phòng, không mờ màn hình.
  Ra cổng cũng là đi bộ qua khung cổng. Em không đi xuyên tường: đi dọc theo tường.
- **G3, phòng ngay trong cảnh:** trong phòng có trần, đèn, tường sơn trắng. Lần đầu vào thì máy quay nhìn quanh phòng ngay trong cảnh.
  Đứng trong phòng có thẻ tên phòng (nút Vào, Nhìn quanh) và hàng nút sang phòng bên cạnh. Có nhãn vật để bấm (Ngồi vào máy…).
- **G4, nhân vật:** phím C (hoặc nút Nhân vật) mở bảng cấp, kinh nghiệm, danh hiệu và 7 nhánh kỹ năng (7 vùng IC3).
  Bảng còn có túi đồ (xu, vé, linh vật). Kinh nghiệm = câu đúng + 10 cho mỗi sao Hành trình, nên em cũ không bắt đầu từ 0.
  Đủ bậc nhánh An toàn và bảo mật thì mở Phòng Điều tra (sang Thám tử mạng); nhánh Quản lý thông tin mở Phòng Mạng (Phòng thủ dữ liệu).
  Lên cấp, mở phòng có một dòng báo. Không cộng điểm bài kiểm tra.
- **G5, nhiệm vụ kể chuyện:** thầy cô kể chuyện cho việc chính và cho em chọn câu trả lời. Ví dụ cô thủ thư hỏi em thích ôn
  "ít mà chắc" hay "nhiều cho nhanh", rồi lần sau nhắc theo lựa chọn đó. Thầy cô vẫn nói tin có ích như cũ (số câu đến hạn ôn, bộ vừa luyện).
  Việc phụ: tìm sách thất lạc ở Thư viện; sửa máy hỏng ở Phòng Tin học bằng 3 câu phần cứng (sai thì đọc lời giải rồi thử lại).
  Mỗi việc phụ thưởng 5 xu, chỉ một lần. 3D: vệt chân mờ trên sân theo đường đi thật, la bàn nhỏ ở góc ghi tên chỗ và số mét.
  Thầy cô đứng chỗ khác theo buổi chiều, tối. Giới hạn 5 câu đố có xu mỗi ngày giữ nguyên.
- **G6, bản đồ và sân trước:** Bản đồ nhà búp bê, bấm thẻ phòng đã mở thì máy quay sà xuống và em đứng luôn trong phòng, cùng một cảnh.
  Trên cùng có dải Khu sau trường. Trước cổng có điểm đưa đón kiểu trường mới: mái sảnh phẳng trắng, trần gỗ nan, đèn âm trần sáng buổi tối,
  vòng quay đầu sơn vàng, biển "Điểm đón trả học sinh". Điện thoại dọc dùng hàng Đi nhanh như cũ. Tranh vẽ 2D và `?3d=0/1` giữ nguyên.
- Số lượt vẽ mỗi khung (máy thử): sân 122–132, trong phòng ~104, trước cổng 91 (ban ngày) và 130 (buổi tối). Chưa cần chia vùng tải.
- Kiểm thử: `node js/arena/__tests__/{s3-mat-bang,arena-rpg-core,arena-nv-core}.test.js`. `cd tests/e2e && node run.mjs arena-san`: 130 kiểm tra.
  Vài kiểm tra phím đi lại ở tranh vẽ 2D thỉnh thoảng trượt trên máy chậm. Chạy lại thì đạt; phần đó không đổi trong đợt này.

## 24/12/2026 — Sân trường lấp đầy màn rộng, nhãn rõ hơn, dựng lại cảnh bằng một lệnh

- Màn rộng (từ 1500px): Sân trường dùng hết bề ngang, không còn hai dải trống hai bên. Thanh đầu trang thẳng mép với khung sân.
- Bản đồ tranh vẽ: nhãn chỗ chơi (Nhảy dây, Chạy vượt rào, Ném bóng rổ…) nổi trên người đứng trước, không bị che chữ.
  Biển "Xây …" nhích lên, không đè nhãn Nhảy dây. Nhãn Phòng thay đồ hạ thấp, không che câu Hậu học văn.
- Bản đồ 3D: nhãn chỗ chơi sát mép khung được kéo vào trong, không bị cắt chữ.
- Người làm: `node scripts/blender/dung-lai.mjs` chạy cả quy trình Blender (xuất sân, nhập, máy quay, ảnh tranh giấy,
  ảnh trang chủ, kiểm tra) theo đúng thứ tự, tự tìm Blender bản mới nhất. `--nhanh` bỏ bước chụp ảnh trang chủ.
- Kiểm tra tự động mới (arena-san): ở màn 1910 sân rộng ≥ 95% màn; nhãn Bản đồ không bị che, không chồng nhau, không che khẩu hiệu.
- Firebase / Apps Script: 0 thay đổi. Chỉ CSS và vị trí nhãn, không thêm ảnh hay lượt tải.

## 24/12/2026 — Nhà thi đấu và sân tranh vẽ cùng kiểu trường hiện đại

- Sân thể thao 3D: tường rào trắng có mũ và chân xám đậm, trụ cổng trắng ốp gỗ, mái che cổng phẳng.
  Dãy lớp phía sau có cửa kính khung nhôm, lam gỗ và mái bằng.
- Nhà thi đấu (Đấu cầu): tường dưới ốp gỗ, tường trên trắng, dải kính khung đậm, vì kèo thép xám.
  Cảnh đình làng và bãi biển giữ kiểu truyền thống vì đó là cảnh ngoài trường.
- Sân tranh vẽ (chế độ máy yếu):
  - Dãy phòng: cửa kính lớn, lam gỗ, mái bằng, chân tường xám.
  - Cổng trường: tường rào trắng, trụ ốp gỗ, cánh cổng xám đậm, mái che phẳng.
  - Căn-tin, Bảng tin, Phòng thay đồ: bỏ mái ngói, dùng mái phẳng.
  - Bỏ rêu và vết ố trên tường.
- Firebase / Apps Script: 0 thay đổi. Chỉ đổi file vẽ có sẵn, không thêm ảnh hay lượt tải.

## 24/12/2026 — Trường học kiểu hiện đại (sân 3D, cổng, bên trong 4 phòng)

- Dãy phòng: tường trắng, chân tường xám đậm, cửa sổ và cửa kính khung nhôm cao gần sát trần, lam gỗ giữa các phòng,
  mái bằng mỏng có trần hiên ốp gỗ và đèn âm trần, cột thép mảnh. Cổng giữa thành khung chữ nhật, vẫn giữ Tiên học lễ, Hậu học văn.
  Bảng tin, Phòng thay đồ, cổng trường và căn-tin bỏ mái ngói, dùng mái phẳng. Tường rào trắng, cánh cổng xám đậm.
- Bên trong 4 phòng: cửa sổ kính lớn thay song sắt và cánh chớp xanh, đèn panel âm trần thay quạt trần và đèn tuýp,
  chân tường gỗ thấp, cửa gỗ có ô kính, tường sáng màu.
- Chạy lại Blender (xuat-san, nhap-san, may-quay, anh-giay): đường máy quay và 5 ảnh trình chiếu theo kiểu mới.
  Ảnh trang chủ `img/san-truong/` chụp lại từ cảnh 3D mới.
- Firebase / Apps Script: 0 thay đổi. Số lưới vẽ gần như cũ (mái phẳng ít khối hơn mái ngói, thêm lam gỗ và khung kính).

## 24/12/2026 — Tham quan trường cho máy yếu: trình chiếu ảnh tranh giấy Blender chụp sẵn

- Chế độ Tranh vẽ (máy yếu, tắt 3D): lần đầu vào sân cũng có Tham quan trường, dạng trình chiếu 5 ảnh.
  - Cùng thẻ chữ, hàng nút chặng và nút Bỏ qua như bản 3D. Thêm → Tham quan trường xem lại được.
  - Người dẫn là tranh giấy của thầy cô trong sân.
  - Mỗi ảnh 6,5 giây. Máy bật giảm chuyển động thì không tự chuyển ảnh, em bấm nút chặng.
- Ảnh do Blender chụp đúng góc máy chuyến bay 3D, nét mực vẽ bằng Line Art (`scripts/blender/anh-giay.py`).
  `img/tham-quan/*.webp`: 5 ảnh, tổng ~140 KB, chỉ tải khi trình chiếu.
- Firebase / Apps Script: 0 thay đổi. Ảnh tĩnh trên Hosting.

## 24/12/2026 — Tham quan phòng: nút chặng có tên, máy quay đi đường cong Blender, thẻ giấy

- Tham quan 4 phòng (Lớp học, Phòng Tin học, Thư viện, Phòng Truyền thống):
  - Hàng nút chặng ghi tên ngắn, ví dụ Cả phòng, Bộ máy tính, Màn hình, Nội quy. Màn vừa chỉ hiện số.
  - Giữa hai chặng, máy quay lùi ra rồi nhấc lên theo đường cong dựng trong Blender, không lao thẳng qua bàn ghế.
  - Thẻ chữ thành thẻ giấy dán. Thẻ cuộn lên không còn đè lên tên phòng ở thanh trên.
- `scripts/blender/may-quay.py` đọc góc máy từ `js/arena/arena-tq-core.js` và xuất thêm phần `phong` (~7 KB) vào
  `data/may-quay-blender.json`. Đổi góc máy chặng thì chạy lại script; test `arena-tq-core.test.js` sẽ nhắc.
- Firebase / Apps Script: 0 thay đổi. Chỉ đọc thêm tệp tĩnh trên Hosting, một lần mỗi lượt mở trang.

## 24/12/2026 — Bản đồ kiểu nhà búp bê: nhấc mái, thẻ từng phòng, bay xuống cửa

- Sân 3D, khung rộng: bấm Bản đồ (M) thì nhìn chéo từ trên cao. Mái dãy phòng nhấc lên, thấy bên trong từng phòng.
- Mỗi phòng có một thẻ giấy ghi tên phòng và một dòng: mục đích của phòng, việc em đang làm, hoặc số trận còn thiếu để mở.
  Bấm "Vào" thì máy quay bay xuống cửa phòng rồi mở phòng. Máy bật giảm chuyển động thì vào thẳng.
- Điện thoại dọc giữ bản đồ cũ và hàng Đi nhanh, không có thẻ.
- Góc nhìn và đường bay dựng trong Blender (`scripts/blender/may-quay.py`), lưu chung `data/may-quay-blender.json`.
  Mái tách nhóm nhưng dùng lại chất liệu cũ, nên không thêm lượt vẽ.
- Firebase / Apps Script: 0 thay đổi. Số liệu trên thẻ lấy từ dữ liệu sẵn có trên máy.

## 24/12/2026 — Thêm 4 động tác Blender: thầy cô giới thiệu phòng, bạn giơ tay phát biểu, gật đầu; người mẫu kiểu phim giấy

- Tham quan trường: cô Tổng phụ trách cúi chào. Cô chủ nhiệm, thầy Tin học và cô thủ thư đưa tay về phía cửa phòng mình.
  Hai bạn ngó vào Lớp học lần lượt giơ tay phát biểu. Máy bật giảm chuyển động thì không có các động tác này.
- Phòng thay đồ: nút người mẫu đổi lần lượt Vẫy tay, Chào, Gật đầu, Giơ tay, Nhảy mừng, Vỗ tay. Người mẫu chuyển động kiểu phim
  cắt giấy: mỗi tư thế giữ 1/12 giây rồi nhảy nấc.
- `scripts/blender/dong-tac.py`: thêm `phatbieu`, `gioithieu`, `gatdau`, và bản soi gương `gioithieuP` (script tự tạo).
  `data/dong-tac-blender.json` có 7 động tác mà chỉ còn 38 KB, vì góc được làm tròn 0.001 rad và số 0 ghi gọn.
- Firebase / Apps Script: 0 thay đổi.

## 24/12/2026 — Tham quan trường: máy quay bay qua 5 chặng, đường bay dựng bằng Blender

- Lần đầu vào sân 3D, máy quay đưa em đi qua Sân trường, Lớp học, Phòng Tin học, Phòng thay đồ và Thư viện, khoảng 26 giây.
  Mỗi chặng có một thẻ giấy dán nói phòng đó để làm gì; phòng còn khoá thì nói mở sau mấy trận. Thầy cô ở chặng đó cúi chào.
- Hàng nút chặng để nhảy tới chỗ muốn xem. Nút "Bỏ qua" (phím Esc) luôn có. Trong lúc bay, phím đi lại và kéo xoay tạm nghỉ.
  Xong thì máy quay trôi về sau lưng em. Xem lại ở Thêm > Tham quan trường. Máy bật giảm chuyển động thì cắt cảnh, không bay.
- Điện thoại dọc: thẻ chữ ở dưới, Bỏ qua ở góc trên. Điện thoại xoay ngang: mọi nút dồn lên đầu khung, không bị thông báo
  Cài ứng dụng che.
- Đường bay dựng trong Blender (`scripts/blender/may-quay.py`), xuất `data/may-quay-blender.json` (26 KB). Tệp chỉ tải khi
  chuyến tham quan bắt đầu. Đã xem hay chưa được nhớ trong localStorage `arena_tham_quan_v1`.
- Firebase / Apps Script: 0 thay đổi. Không đọc hay ghi thêm gì, chỉ thêm 1 tệp tĩnh.

## 24/12/2026 — Blender giai đoạn 0: đưa sân trường 3D từ web sang Blender

- Kế hoạch theo mẫu "Blender + Claude" (dựng cảnh và máy quay trong Blender, web đọc lại): `scripts/blender/KE-HOACH.md`.
- Công cụ chỉ dùng lúc làm, không đổi gì trên web:
  - `scripts/blender/xuat-san.mjs`: dựng sân trong và khu cổng bằng chính code `js/arena/san3d` trong Chrome không giao diện,
    rồi xuất ra `.glb` bằng GLTFExporter (three 0.187, cài riêng trong `scripts/blender`). Thêm `--anh` để giữ tranh dán.
  - `scripts/blender/nhap-san.py`: mở trong Blender 5.3 thành hai cảnh `SanTrong` và `CongTruong`, tô đất sét xám, đặt
    máy quay mẫu và mốc cửa 5 phòng.
- Đã kiểm: ảnh web và ảnh Blender chụp cùng góc máy chồng lên nhau trùng khít.
- Tệp sinh ra nằm trong `scripts/blender/ra/` và không đưa lên git (`.gitignore`). `*.blend1` cũng bị bỏ qua.
  Firebase Hosting đã bỏ qua `scripts/**`.
- Firebase / Apps Script: 0 thay đổi.

## 24/12/2026 — Nhân vật 3D kiểu "người giấy": viền mực màu, má hồng hơn

- Theo trend người giấy (nhân vật vẽ tay, có nét viền, cắt ra như hình dán), mọi người trong sân, trận đấu, Phòng thay đồ và
  ảnh chân dung nay có một đường viền quanh người. Viền có màu chỗ đó pha nâu sẫm, như nét bút chì màu: áo trắng thì viền nâu,
  váy xanh thì viền xanh đậm. Nét dày gần như đều dù đứng gần hay xa.
- Cách làm: lớp vỏ lộn ngược (s3-dau.js `vlVien`). Thân và lớp da mặt được vẽ thêm một lần, phồng nhẹ theo pháp tuyến, chỉ hiện
  mặt sau. Lớp này dùng chung lưới và khung xương với người, nên không tốn thêm bộ nhớ lưới, mỗi người chỉ thêm hai lần vẽ.
  Tóc được thu vào trong, không viền từng lọn, nên tóc không bị đen thành mảng.
- Má hồng của học sinh đậm hơn một chút (người lớn giữ như cũ). Trang phục giữ nguyên các bộ đồng phục, đồ kín đáo sẵn có: không thêm hình nào
  ngoài chuẩn mực học sinh.
- Firebase / Apps Script: 0 thay đổi. Không thêm lượt đọc/ghi, không thêm tệp tải về.

## 24/12/2026 — Đa màn hình: rà từng phần tử; nhân vật giấy kiểu hình dán; động tác dựng bằng Blender

- Bộ kiểm thử mới `khung-hinh` (tests/e2e/suites/khung-hinh.mjs) đo TỪNG phần tử trên mọi trang ở 4 màn: điện thoại dọc 360×640,
  điện thoại ngang 740×360, máy phòng tin 1366×768, màn rộng 1920×1080. Nó tìm chữ bị cắt cụt, ảnh hoặc nhân vật bị ép méo,
  chữ nhỏ hơn 11px và phần tử lòi ra ngoài màn. Lần chạy đầu, mọi trang đạt ở trạng thái vừa mở. Bộ chạy lâu (khoảng 9 phút mỗi màn),
  nên có thể chọn màn bằng `KH_VP=740` hoặc chọn trang bằng `KH_ONLY=arena`.
- Phòng thay đồ: các nút "‹ Vẫy tay ›" từng che chân người mẫu. Nay hai mũi tên nằm ở hai mép, "Vẫy tay" ở góc dưới phải.
  Trên điện thoại, 6 ngăn đồ xuống hàng nên thấy đủ, không còn ngăn nào khuất ở mép phải.
- Nhân vật giấy: người mẫu Phòng thay đồ, ảnh trong ô món đồ và hình em ở thẻ Sân trường (trang chủ) có viền trắng cắt giấy
  và bóng in lệch nhẹ, như hình dán. Cảnh sân 3D giữ nguyên. Bộ lọc này không tắt theo "giảm trong suốt" của Windows
  (nhiều máy phòng tin bật sẵn), chỉ tắt ở chế độ tương phản cao.
- Kệ sách (quiz-shelf) trên điện thoại xoay ngang: tiêu đề sách cũ cỡ khoảng 66px, đè lên bìa sách và số "01 / 07".
  Nay cỡ chữ tính theo chiều cao màn và dòng mô tả phụ được ẩn.
- Động tác dựng bằng Blender: `scripts/blender/dong-tac.py` dựng trong Blender một bộ xương khớp từng xương với nhân vật 3D,
  đặt khung khoá cho 3 động tác (Nhảy mừng, Chào, Vỗ tay), nội suy bằng đường cong Bézier và kiểu dịu "Back", rồi ghi ra
  `data/dong-tac-blender.json` (26 KB). Trong Phòng thay đồ, nút dưới người mẫu lần lượt làm Vẫy tay, Chào, Nhảy mừng, Vỗ tay.
  Khi một bạn trong sân reo mừng, bạn ấy nhảy mừng theo động tác Blender.
  Lễ phép: lần đầu trong buổi em nói chuyện với một thầy cô hay cô bác trong sân, nhân vật của em khoanh tay cúi chào (động tác "Chào").
  Sửa dáng bằng tay: mở `scripts/blender/dong-tac.blend`, chỉnh khung khoá, rồi chạy
  `blender -b scripts/blender/dong-tac.blend -P scripts/blender/dong-tac.py -- --giu`. Dựng lại từ đầu: `blender -b -P scripts/blender/dong-tac.py`
  (đã thử với Blender 5.3).
- Firebase và Apps Script: không đổi. Thêm 1 tệp tĩnh tải một lần khi mở cảnh 3D. Còn lại chỉ gồm CSS, JS và kiểm thử.

## 24/12/2026 — Phòng thay đồ: góc phòng vẽ sau người mẫu

- Khung xem người mẫu trong hộp Phòng thay đồ không còn là ô màu be trơn: sau lưng là một góc phòng thay đồ vẽ phẳng
  (tường giấy sọc, ốp gỗ, sàn gỗ, rèm vàng buộc dây đỏ, giá treo ba chiếc áo, mũ trên móc, thảm tròn, đôi giày). Dùng cho cả 3D và tranh vẽ.
- Màn hẹp (điện thoại): vẽ trọn chiều cao góc phòng, hai bên nối liền tường và sàn cùng màu, không cắt mất áo trên giá.
- Một ảnh SVG tĩnh nằm sẵn trong mã, không tải thêm tệp, không thêm khối 3D. Firebase/Apps Script: **0 lượt thêm.**

## 24/12/2026 — Phòng thay đồ trong sân, hoạt động trước cổng, tranh vẽ chibi, 5 món mới

- **Phòng thay đồ:** Tủ đồ không còn để ngoài cổng. Giờ là một gian gỗ xanh có rèm sọc, biển "THAY ĐỒ", nằm sát tường giữa lối thông và
  Thư viện (cả tranh vẽ lẫn 3D). Đi tới là có nút Enter "Phòng thay đồ"; hộp mở ra cũng tên Phòng thay đồ. Hàng Phòng chức năng đổi
  "Tủ đồ" thành "Phòng thay đồ" (vào thẳng trong sân). Nhà thể chất có thêm nút "Vào Phòng thay đồ" để thay đồ trước khi ra sân.
- **Trước cổng có việc để làm:** chỗ sạp áo cũ thành trạm **xe buýt tham quan** (mái xanh, tranh danh lam, ghế chờ, biển XE BUÝT),
  lên xe là mở bảng chọn cảnh cho trận đấu. **Cô bán bánh mì đố vui** một câu trong bài đang học (dùng chung lượt "Bạn đố" 5 câu/ngày).
  **Ông Tư ở quán trà đá** mỗi lần hỏi kể một câu tục ngữ về việc học. Căn-tin, bác bảo vệ giữ như cũ; lời Tí chỉ đường vào Phòng thay đồ.
- **Tranh vẽ 2D dáng chibi** (học sinh trong sân, ngoài cổng, khi tắt 3D): đầu to hơn (0.58 → 0.8), thân, chân ngắn lại, cao chừng ba đầu,
  khớp với người 3D. Thầy cô, người lớn giữ dáng cũ.
- **Phòng thay đồ có 5 món mới** (vẽ cả 2D lẫn 3D): Nơ cài tóc 20 xu, Mũ len 30 xu, Kính trái tim 35 xu, Bó hoa 25 xu, Vợt cầu lông 30 xu.
  Bộ sưu tập 40 → 45 món. Thẻ ngăn Cầm tay chụp nửa người trên, thấy rõ món trên tay (trước đây chụp cả người, món đồ bé xíu).
- Kiểm thử: arena-san thêm bài cho Phòng thay đồ, xe buýt, cô bánh mì; bài "không bị che" không tính lời nhắc đang mở (Esc là đóng).
- Mọi thứ lưu trên máy như cũ. Không thêm ánh sáng; gian thay đồ và trạm xe chỉ vài khối gộp chung. Firebase/Apps Script: **0 lượt thêm.**

## 23/12/2026 — Học sinh 3D dáng chibi, các bạn đứng cạnh mỗi người một vẻ

- **Dáng chibi** (chỉ học sinh; thầy cô, người lớn giữ như cũ): đầu to hơn (1.22 → 1.34), chân ngắn còn 84% (nén phần dưới hông
  cả lưới lẫn xương nên khớp hông liền, bàn chân vẫn chạm đất, vợt, bóng vẫn đúng tay). Nhãn trên đầu theo chiều cao mới.
- **Đa dạng:** bạn cầm dây (nhảy dây), bạn chạy cùng (vượt rào) và các bạn ngồi cổ động lấy từ bộ 10 dáng khác tóc, màu da, quần áo
  (áo có mũ, áo bà ba, áo đá bóng, áo cờ đỏ…); đổi theo ngày, không trùng kiểu tóc với bạn đấu; cao thấp chênh nhau chút. Trước đây
  hai bạn cầm dây giống hệt nhau. Khán giả sân cầu lông cũng đổi sang 6 dáng khác nhau.
- Da nâu: bóng cằm nhạt đi, mặt không còn sẫm như đeo khẩu trang.
- Không thêm khối hình hay ánh sáng: máy phòng tin học không nặng thêm. Firebase/Apps Script: **0 lượt thêm.**

## 23/12/2026 — Đấu trường: học sinh dễ thương hơn, nhãn gọn, bản đồ đêm sáng rõ

- **Nhân vật học sinh (3D):** mắt mở to tròn, tròng đen lớn có hai đốm sáng (trước mí trên sụp nửa tròng nên trông lờ đờ, liếc ngang);
  lông mày mảnh, má hồng, da sạch không lốm đốm; đầu to hơn chút (1.13 → 1.22) cho ra dáng học sinh hoạt hình. Mặt tự sáng nhẹ nên
  cảnh tối vẫn thấy rõ nét mặt. Người lớn (thầy cô, cô lao công…) giữ như cũ. Không thêm khối hình nào: máy yếu không nặng thêm.
- **Nhãn trên sân:** chỉ hiện nhãn của MỘT chỗ gần em nhất (trước đứng giữa sân thì 4–5 nhãn chồng lên nhau).
- **Bản đồ lúc tối** sáng hẳn lên cho dễ tìm chỗ. **Nhà thể chất:** mỗi môn có hình tự vẽ (cầu, bóng rổ, dây, bóng đá, rào).
- **Khung "Cài lên màn hình chính"** ở màn rộng chuyển lên góc phải trên (Đấu trường: ngay dưới thanh tiêu đề), không còn đè thanh
  "Việc của em" hay ô Thử thách ở trang chủ. Điện thoại giữ ở dưới.
- **Trang chủ, thanh trái gọn thêm:** 3 số liệu thành 3 dòng mảnh có vạch màu, để màn thấp hay máy phóng to chữ không phải cuộn thanh
  trái (nút "Dành cho thầy cô" luôn thấy ở đầu thanh).
- Firebase/Apps Script: **0 lượt thêm.**

## 23/12/2026 — Trang chủ: cột "Kết quả của em", dải Sân trường và 4 ô lối tắt gọn, rõ hơn

- **Kết quả của em (thanh trái):** 3 ô số liệu có màu và biểu tượng riêng (Bài đã làm xanh dương, Chuỗi ngày học cam, Câu đến hạn ôn
  xanh lá), số to ở trên, nhãn ở dưới. Thêm dải **Tuần này**: 7 ô T2 → CN, ngày em có làm bài tô xanh, hôm nay viền đậm. Chưa chọn tên
  thì các ô hiện "—" và 7 ô trống. Số liệu đọc từ bài đã làm trên máy này.
- **Dải Sân trường:** nền ô cờ đổi từ tím sang xanh cùng tông trang (hết lệch màu ở giao diện tối). Tranh sân viền mảnh, bo góc, không còn
  nghiêng kiểu ảnh dán. Thẻ sự kiện và nút "Vào sân" gom vào một khối nền đặc bên phải; nút to hơn, có mũi tên.
- **4 ô dưới cùng** (Thử thách hôm nay, Góc học tập, Đấu trường, Thêm): nền đặc, viền rõ, mũi tên › ở mép phải. Hoa tuyết của nền trang
  không còn lọt lên chữ.
- **"Dành cho thầy cô" lên đầu thanh trái**, ngay trên Trang chủ (trước ở đáy thanh, bị đẩy khuất khi thanh dài). Bấm vào thì menu
  (Trang giáo viên, Điểm danh, Gọi tên học sinh) mở xuống, nổi trên thanh, không đẩy các mục khác.
- **Màn vừa (601–1199px):** dải Sân trường xếp [tranh to | thẻ sự kiện + nút], trước tranh chỉ còn một mẩu nhỏ giữa mảng ô cờ.
  Từ 601 đến 899px, 4 ô dưới chia 2 cột cho khỏi gãy chữ.
- Kiểu mới nằm ở `css/lobby-polish.css` (nạp sau `css/y2k.css`). Firebase/Apps Script: **0 lượt thêm** (chỉ đọc localStorage).
  e2e `trang-chu` 25/25, `su-kien` 29/29, `learning` 10/10.

## 23/12/2026 — Sân bóng mini và đường chạy vào trong sân trường

- **Sân bóng mini** (khung thành, quả bóng, vạch vôi) chuyển từ vỉa hè ngoài cổng vào góc trái sân trường, cạnh chỗ nhảy dây.
- **Đường chạy vượt rào** (2 làn, mỗi làn 2 rào thấp, vạch đích) chuyển vào giữa sân, trước Thư viện. Có cả ở cảnh 3D lẫn tranh vẽ.
- Bạn Tí rủ đá phạt đền và bạn Hoa rủ chạy vượt rào giờ đứng trong sân, cạnh sân của mình. Hai bạn ở cổng chỉ còn chỉ đường vào trường.
- **Cảnh trận phạt đền** cũng dời vào sân trường: sân cỏ nhân tạo trước dãy lớp (Phòng Tin học, Thư viện), sau lưng người sút là tường rào trường và cây phượng, cây bàng. Bỏ biển "CỔNG TRƯỜNG", đường nhựa và luỹ tre.
- **Cảnh trận vượt rào** cũng dời vào sân trường: đường chạy đỏ trên nền gạch lát, bên trái là tường rào trường (không còn cổng), bên phải là dãy lớp cửa xanh và hàng cây. Bỏ biển "CỔNG TRƯỜNG", mặt đường nhựa, ruộng lúa và hàng cau.
- Bảng chọn môn và Nhà thể chất ghi cả 5 môn "Trong sân". Ngoài cổng còn Tủ đồ, Căn-tin và cổng vào trường.
- Firebase/Apps Script: **0 lượt thêm** (chỉ đổi cảnh và vị trí trên máy). Cô lao công dời sát mép trái để không che sân bóng. e2e `arena-san` 96/96, `arena-the-thao` 34/34, `arena-cau` 32/32.

## 23/12/2026 — Sân trường gọn hơn: vào thẳng phòng, Nhà thể chất, thanh dưới một hàng

- **Vào thẳng phòng:** bấm cửa phòng, quầy, sân chơi trong cảnh, nút Đi nhanh hay nút việc của em là vào luôn, không bắt em đi bộ qua sân
  hay ra cổng. Ra khỏi phòng thì em đứng trước cửa phòng đó. Đi bằng phím mũi tên và bấm Enter vẫn như cũ.
- **Thanh dưới cảnh một hàng:** "Việc của em" chỉ ghi câu ngắn (câu đầy đủ khi trỏ chuột vào), thanh tiến độ, nút "Vào Phòng Tin học"
  (tên phòng cần đến), nút tên em, Bản đồ, và menu "Thêm" (Vẫy tay, Đồ họa 3D/Tranh vẽ, Thầy cô mở phòng).
- **Đi nhanh 2 nhóm, 8 chỗ (trước là 12):** Phòng học (Lớp học, Phòng Tin học, Thư viện, Truyền thống) và Phòng chức năng (Nhà thể chất,
  Bảng tin, Tủ đồ, Căn-tin), kèm Xây trường.
- **Nhà thể chất (phòng chức năng mới):** gom 5 môn (Cầu lông, Bóng rổ, Nhảy dây, Phạt đền, Vượt rào), mỗi ô ghi
  luật ngắn và thành tích của em; bấm môn là vào trận luôn. Hết lượt ra sân thì các ô tắt.
- **Ô biệt danh:** ở Sân trường chỉ hiện khi em chưa đặt tên (không còn dòng giải thích dài); đã có tên thì gọn thành nút tên ở thanh dưới,
  bấm để đổi.
- Firebase/Apps Script: **0 lượt thêm.** e2e `arena-san` 96/96, `arena-the-thao` 34/34, `arena-cau` 32/32 (đã sửa kiểm tra cho cách vào thẳng).

## 23/12/2026 — 4 môn thể thao có thử thách trận; Tủ đồ thử nhiều món, lưu bộ đồ

- **Thử thách trận cho bóng rổ, nhảy dây, phạt đền, vượt rào** (cùng kiểu Sân cầu lông): "Đúng từ 80% số câu", "Đúng liền 3 câu",
  và 1 việc của môn, đổi theo trận (3 điểm/sạch lưới; đủ 20 cái/qua mốc; 3 bàn/đỡ 2 quả; về nhất/không vấp rào). Hiện ở câu đầu, màn tạm dừng,
  màn kết quả; ô cập nhật ngay khi trả lời; đạt giữa trận có lời báo. Mỗi việc đạt +2 xu. Thử thách hôm nay (15 xu) vẫn giữ nguyên.
  Phần vẽ ô thử thách dùng chung ở `js/arena/arena-hoc.js` (`thuHtml`, `moiThu`, `baoThu`).
- **Tủ đồ:**
  - Thử nhiều món ở nhiều ngăn cùng lúc, xem cả bộ trên nhân vật, rồi "Mua cả bộ"; bỏ từng món; thiếu xu thì ghi còn khoảng bao nhiêu câu đúng.
  - 3 ô **Bộ đồ của em**: lưu bộ đang mặc, bấm để mặc lại cả bộ, "Lưu đè". Nút "Mặc ngẫu nhiên" (chỉ đồ đã có, giữ màu da).
  - Nút xoay trái/phải và "Vẫy tay" dưới nhân vật 3D. Mỗi ngăn ghi đã có bao nhiêu món, chấm cam ở ngăn đang thử; "Bộ sưu tập 20/40".
  - Giá là nhãn vàng, món đang thử viền cam đứt nét. Máy phòng Tin 1366 × 650 và điện thoại vừa một màn, không tràn ngang.
- Firebase/Apps Script: **0 lượt thêm.** Bộ đồ đã lưu ở `p.boDo`, số trận theo môn ở `p.tt[mon].thu`, đều trên máy.
- Kiểm tra: `arena-tt-core` 13 đạt, `arena-cau-core` 15, `arena-hoc` 5; e2e `arena-the-thao` 34/34, `arena-san` 96/96, `arena-cau` 32/32.

## 23/12/2026 — Sân cầu lông: thử thách trận, chuỗi đúng có lợi trên sân, đỡ giật hình

- **Học kỹ có lợi ngay trên sân:** đúng liền 3 câu thì pha cầu sau đó bạn máy bị dồn (phản xạ chậm hơn, dễ hỏng hơn).
  Lời báo hiện ngay dưới đáp án.
- **Thử thách trận:** mỗi trận có 3 việc, hiện ở câu đầu, ở màn tạm dừng và ở màn kết quả. Việc đầu luôn là "Đúng từ 80% số câu",
  việc hai là đúng liền 4–5 câu, việc ba đổi theo trận (cú đúng nhịp, pha cầu dài, không để bạn ghi điểm). Đạt việc nào thì có lời báo
  góc trái và thêm 2 xu (trần xu mỗi trận 46).
- **Kỷ lục cá nhân:** pha cầu dài nhất, đúng liền nhiều câu nhất, tỉ lệ đúng; màn kết quả báo khi em phá kỷ lục.
- **Trận hồi hộp hơn:** "Điểm quyết định" khi bên giao cầu chỉ còn 1 điểm (bảng điểm có viền vàng); bảng điểm đếm số lần chạm của pha đang đánh.
- **Đỡ giật:** lúc dò cú đánh, máy không còn tạo hàng trăm mảng tạm (bớt dọn rác bộ nhớ đúng lúc chạm cầu), dò tốc độ bắt đầu từ kết quả gần nhất
  (cú tệ nhất nhanh hơn khoảng 30–40%); cảnh 3D không đọc lại chuỗi màu mỗi hình; máy chậm hạ chất lượng thì bóng đổ cũng nhỏ lại (1536 → 1024).
- Firebase/Apps Script: **0 lượt đọc, 0 lượt ghi thêm.** Mọi số liệu mới (thử thách, kỷ lục) nằm trong hồ sơ trên máy (`p.cau`).
- Kiểm tra: `node js/arena/__tests__/arena-cau-core.test.js` (15 đạt), e2e `arena-cau` 32/32.

## 23/12/2026 — Đấu trường: gỡ mã thừa của thanh chọn vai cũ

- Gỡ hẳn 2 thanh chọn vai cũ ("Học sinh | Giáo viên | Chơi một mình" và "Sân trường | Hành trình | Đấu tự do"). Chúng đã
  bị Sân trường thay thế và chỉ còn bị ẩn bằng CSS. Đã bỏ HTML, mã JS bấm và bàn phím, khoảng 130 dòng CSS trong
  `arena.css`, `arena-home.css`, `arena-motion.css`.
- Lớp học không còn tranh cột đứng, nên bỏ bố cục 2 cột và không tải tấm tranh thứ hai nữa: mỗi lần mở Đấu trường
  bớt một ảnh.
- Không đổi giao diện người dùng thấy. Không thêm lượt gọi Firebase, Apps Script.

## 22/12/2026 — Đấu trường: một chuỗi việc rõ ràng, phòng gọn, không lạc đường

- **Việc của em** (`EduArenaBanCore.nhiemVu`): mỗi lúc chỉ một việc, theo thứ tự trong ngày: đúng 20 câu ở
  Phòng Tin học → ôn câu sai đến hạn ở Thư viện (chỉ khi có câu đến hạn, mỗi ngày một lần) → nhiệm vụ
  Hành trình ở Phòng Truyền thống → xong. Hiện "Việc 1/3 hôm nay", thanh tiến độ và phần thưởng; chữ không
  nhắc lại số đã có trên thanh. Sân trường, trang chủ và các phòng dùng cùng một chuỗi.
  Trận quiz Hành trình cũng tính câu đúng, nên chữ nói rõ điều đó và vào Phòng Truyền thống lúc này không bị
  báo "nhầm phòng".
- **Thanh đầu phòng**: "← Sân trường / Tên phòng" thay cho 3–4 nút trông như thẻ chọn. Dưới là một dòng
  việc: việc ở phòng này thì nói rõ phải làm gì; việc ở phòng khác thì có nút "Đi tới …" đưa em ra sân và tự
  đi tới đúng cửa.
- **Bỏ phần lặp trong phòng**: tranh cảnh đầu trang (sân đã có cảnh theo mùa; "Đổi cảnh" chuyển vào Bảng tin),
  nút Tủ đồ (ở cổng trường), nút Linh vật (bấm hình đại diện là mở). Lớp học chỉ còn ô vào phòng ở giữa.
  "Đấu cầu lông với bộ câu này" chuyển xuống dưới ô chọn bộ câu. Hành trình bỏ tiêu đề trùng tên phòng,
  danh sách đổi tên thành "Nhiệm vụ Hành trình hôm nay 0/3". Thầy cô vẫn giữ tranh để chiếu.
- Không thêm lượt gọi Firebase, Apps Script: chỉ đọc hồ sơ và Sổ tay câu sai có sẵn trên máy.

## 22/12/2026 — Nhân vật 3D: mắt có chiều sâu hơn, cử động uyển chuyển

- Cử động mềm như lụa: thân dẫn, đầu và cánh tay theo sau, cẳng tay trễ nhất (lò xo riêng từng khớp
  trong `js/arena/san3d/s3-nguoi.js`); chân giữ chắc để không trượt; cú vợt, thể thao vẫn chính xác như cũ.
- Đứng yên: hông, ngực, đầu đung đưa lệch pha thành chữ S; thỉnh thoảng nghiêng đầu; bạn nữ không cầm đồ
  có lúc chắp tay rụt rè trước người.

- Lòng trắng màu xám ấm, mí trên đổ bóng mềm xuống mắt, chỉ còn một đốm sáng nhỏ, thêm nếp mí mảnh
  (theo cách dựng mắt của anime-character-studio). Chỉ sửa tranh vẽ trong `js/arena/san3d/s3-dau.js`,
  không thêm lưới hay đèn nên máy yếu chạy như cũ. Chụp lại ảnh nhân vật `img/san-truong/em-*.webp`.
- Không thêm lượt gọi Firebase, Apps Script.

## 22/12/2026 — Câu hỏi trong trò chơi phải đọc kỹ; người lớn đúng tỉ lệ

- **Câu hỏi trong cầu lông và 4 môn thể thao** (`js/arena/arena-hoc.js`, dùng chung):
  - Nút đáp án khoá trong lúc em đọc: vạch "Đọc kỹ câu hỏi" chạy 1,5 đến 4,5 giây tuỳ độ dài câu và đáp án; bấm sớm không tính. Hết vạch thì hiện "Chọn đáp án đúng".
  - Trả lời sai: câu đó được hỏi lại sau 2 câu nữa (một lần), đầu câu ghi "Hỏi lại câu em trả lời sai lúc nãy". Lời giải ghi "Câu này sẽ được hỏi lại."
  - Sau câu sai, nút ra sân chờ 2,5 giây (nền vàng đầy dần) để em đọc đáp án đúng và lời giải.
  - Đúng liền từ 2 câu trở lên thì đầu câu hiện "Đúng liền N câu".
  - Không gọi mạng.
- **Cân bằng học và chơi** (học sinh; thầy cô xem thử không bị giới hạn):
  - Lượt ra sân: mỗi ngày 2 trận thể thao hoặc cầu lông miễn phí. Cứ 5 câu đúng ở chế độ học (Phòng Tin học, Phòng cả lớp) thêm 1 lượt;
    câu đúng trong trò chơi không tính. Hết lượt thì nút Vào sân, Chơi tiếp tắt và ghi còn thiếu mấy câu. Bảng tin ghi số lượt còn lại.
  - Xu chủ yếu từ câu đúng: mỗi câu đúng 3 xu (trước 2); thắng chỉ thêm 3, 5, 8 xu (trước 6, 10, 16), cầu lông thêm 2, 4, 6 (trước 5, 10, 15).
  - Ôn trước trận: tối đa 2 câu em sai ở trận trước được hỏi đầu tiên ở trận sau, ghi "Ôn lại câu em sai ở trận trước".
  - Lưu trên máy (`choiNgay`, `cauSai` trong hồ sơ Đấu trường), không gọi Firebase, Apps Script.
- Kiến trúc: ô chọn tuần (`fillWeekSelect`) chuyển từ `js/models/teaching-schedule.model.js` sang `js/ui/week-select.js`
  (tầng Domain không đụng DOM, `check-architecture` qua lại). Nơi gọi giữ nguyên `EduModels.TeachingSchedule.fillWeekSelect`.
- **Người lớn** (thầy cô, bảo vệ, thủ thư...): đầu nhỏ lại cho đúng tỉ lệ người lớn (cao chừng bảy đầu, trước chừng sáu).
  Mặt dài hơn, mũi cao hơn, má phẳng, cằm rõ; mắt nhỏ hơn mắt trẻ em.

## 22/12/2026 — Thể thao: thử thách hôm nay; nhân vật: mắt, đồ thể dục giống thật hơn

- **Thử thách hôm nay**: mỗi ngày một môn với một việc cần làm, ví dụ "Bóng rổ, ghi 2 quả sạch lưới", "Chạy vượt rào, về đích không vấp rào nào",
  "trả lời đúng hết các câu hỏi". Làm xong được thêm 15 xu, mỗi ngày một lần. Thử thách hiện ở bảng chọn môn (có nút Chọn môn này),
  ở màn kết quả và ở mục Thể thao của em trên Bảng tin. Cùng ngày thì mọi máy cùng một thử thách. Chỉ lưu trên máy, không gọi Firebase, Apps Script.
- **Mặt nhân vật giống người thật hơn**:
  - Mắt: nhãn cầu nhỏ lại, khoảng cách hai mắt bằng chừng một mắt; tròng đen bằng nửa nhãn cầu; mí trên phủ mép trên tròng đen như mắt đang thả lỏng.
    Hốc mắt nông hơn cho vừa nhãn cầu, bóng dưới mắt nhạt đi (hết vẻ mắt lồi, thâm quầng).
  - Sống mũi, chóp mũi rõ hơn; đường môi mảnh, nhạt hơn.
  - Tóc: ngọn tóc cắt bằng và tròn đầu, hết kiểu tóc mái nhọn hoắt như tranh hoạt hình. Chân tóc sẫm, ngọn hơi nhạt.
    Mái hai lớp, lọn dài ngắn không đều, vài sợi lơ thơ. Tóc buộc gồm 13 lọn mảnh xoắn nhẹ (trước là 9 lọn to như cái xúc xích).
    Chân tóc gáy hạ xuống sát cổ, sau tai cũng có tóc: trước đây nhìn từ sau thấy nửa dưới gáy trơn da.
- **Bản tranh 2D** (máy không có card hình, RAM dưới 3 GB, hoặc em tắt 3D): học sinh vẽ theo tỉ lệ thật, cao chừng bốn đầu
  (trước gần ba đầu như em bé). Tay buông dọc thân, bàn tay ngang giữa đùi, có ống tay ngắn hoặc dài theo bộ đồ (trước là mẩu tay xoè ra ngang hông).
  Vẫn là tranh phẳng hai sắc độ cho hợp cảnh vẽ; vẫy tay, đi lại vẫn cử động như cũ. Dáng ngồi, đọc sách giữ tay cũ để cầm sách.
- **Tay chân tự nhiên hơn**:
  - Sửa lỗi: học sinh không cầm gì vẫn gập tay trái 90 độ như đang cầm sách (`tay: 'khong'` bị coi là có cầm). Giờ hai tay buông thả.
  - Dáng đứng: khuỷu hơi gập, cánh tay hơi xa thân, lòng bàn tay quay vào đùi; bên dồn trọng tâm gập khuỷu nhiều hơn, tay đung đưa rất nhẹ theo nhịp thở.
  - Chân có xương bánh chè, chỗ thon dưới gối, bắp chân tròn phía sau; cẳng tay to ở gần khuỷu rồi thon dần về cổ tay.
  - Áo sơ mi đồng phục, áo thầy cô: cổ áo khoét chữ V phía trước, thấy cổ (trước là ống trắng bó kín cổ). Khăn quàng gấp dẹt, nằm trên cổ áo.
- **Đồ thể dục**: gấu áo, cổ tay, cổ chân có bo chun gân màu sẫm; quần có sọc trắng hai bên; khoá kéo mảnh màu bạc; cổ áo đứng cùng màu áo, viền trắng.
- Ảnh dựng sẵn (`img/san-truong`, `img/tran3d`) đã chụp lại theo nhân vật mới. Ảnh chân dung em lưu trên máy đổi khoá thành `arena_em_anh3`
  nên mỗi máy tự chụp lại một lần, khoá cũ được xoá.

## 22/12/2026 — Sân trường: vẫy tay chào bạn, Thể thao của em trên Bảng tin

- **Vẫy tay, reo mừng**: ở sân trường em bấm phím 1 để vẫy tay chào, phím 2 để reo mừng (máy cảm ứng có nút Vẫy tay ở thanh dưới).
  Người đứng gần nhất quay sang đáp lại: bạn thì vẫy hoặc reo theo và nói "Chào bạn.", "Vui quá."; thầy cô, bác bảo vệ vẫy tay chào lại.
  Bản 3D chỉ chọn người đứng ngang hoặc trước mặt em, để em thấy được người đáp lại (camera đứng sau lưng em).
- **Thể thao của em** (Bảng tin, mục Lịch và sổ tem, chỉ hiện với học sinh): số trận, số thắng và kỷ lục của cầu lông, bóng rổ, nhảy dây,
  sút phạt đền, chạy vượt rào; mỗi môn có nút Chơi để vào thẳng. Điện thoại: kỷ lục xuống dòng dưới tên môn.
- **Quota**: 0 Firestore, 0 Apps Script (đọc kỷ lục đã lưu trên máy).
- File: `js/arena/arena-san.js` (`cuChi`), `js/arena/san3d/s3-may.js` (`dienEm`), `js/arena/arena-viet.js` (`sportsHtml`), `css/arena-viet.css`.
  Kiểm: `tests/e2e/suites/arena-san.mjs` (phím 1, Bảng tin).

## 22/12/2026 — Đấu trường: bóng rổ, nhảy dây, sút phạt đền, chạy vượt rào; nhân vật 3D làm lại

- **Trong sân trường**: Bóng rổ (chọn chỗ đứng, giữ phím cách lấy lực; trong vạch cong 2 điểm, ngoài 3 điểm) và Nhảy dây (hai bạn quay dây, bấm ngay trước
  khi dây chạm đất, càng nhảy càng nhanh).
- **Ngoài cổng trường**: Sút phạt đền (mỗi lượt em sút một quả rồi làm thủ môn đỡ một quả) và Chạy vượt rào (3 làn, 5 chặng, nhảy rào thấp, tránh thùng cao,
  chạy cùng hai bạn).
- **Gắn với câu hỏi**: mỗi lượt mở đầu bằng một câu của bộ em đang chọn ở Phòng Tin học. Đúng thì lượt đó dễ hơn (thêm quả ném, dây quay chậm, tâm ngắm vững,
  xuất phát nhanh), sai vẫn được chơi. Câu sai vào Sổ tay câu sai, có xu, tính vào việc trong ngày. Ba mức khó, kỷ lục từng môn lưu trên máy.
- **Lối vào**: cột bóng rổ, dây nhảy, khung thành, rào thấp đặt sẵn trong cảnh; Bống, Vy (bạn mới), Tí, Hoa rủ chơi; hàng Đi nhanh có 12 chỗ;
  link `arena.html?vao=ro`, `day`, `sut`, `chay`.
- **Nhân vật 3D**: đầu và mặt nặn lại (mắt có tròng thật, chớp mí, má, môi, tai), tóc xếp từng lọn, bàn tay có ngón, cổ áo bẻ, nếp vải, da có sắc hồng ở
  chỗ khuất sáng; váy đi theo gối khi chạy nhảy. Người đứng xa dùng lưới thưa hơn để máy trường không nặng thêm nhiều.
  Ảnh trang chủ (`img/san-truong`) và ảnh nền trận đấu (`img/tran3d`) đã chụp lại.
- Máy yếu hoặc tắt 3D: 4 môn có bản tranh, không tải three.js.
- **Cử động gọn hơn**: đổi dáng bằng lò xo tắt dần nên khớp tăng tốc rồi hãm êm, không còn giật ở đầu động tác (gia tốc khớp lớn nhất khi
  đứng, quay, đi, dừng, vẫy giảm từ 281 xuống 104 rad/s²). Đứng yên thì liếc từng chỗ rồi giữ yên vài giây, liếc xa thì chớp mắt, thay cho
  đầu lắc qua lại liên tục. Quay tại chỗ thì nhấc chân bước theo. Vẫy tay: cẳng tay dựng đứng, lắc từ khuỷu. Nhún chờ cầu không gãy nhịp.
  Không tạo mảng mới mỗi khung hình (25 người: 0,13 → 0,10 ms mỗi khung). Bóng rổ: "Sạch lưới" kèm điểm, không còn chữ nổi đè lên.
  Sút phạt đền: đổi vai thì bỏ động tác mừng hoặc tiếc còn dở (trước đó Bống ôm đầu lúc chuẩn bị sút, và cú sút của em có lúc không có động tác đá).
  Nhảy dây trên điện thoại: camera đứng chếch nên ba bạn to hơn, thấy cả vòng dây.
- **Bớt khựng** (đo với CPU giả lập chậm 4 lần, màn 1366×650: sân trường khoảng 50 khung/giây, 4 môn 72 tới 84 khung/giây):
  - Dịch sẵn shader cho cả vật đang ẩn (hàm chung `S3.dichSan`, dùng cho sân trường, sân cầu lông, trong phòng và 4 môn). Trước đó giây đầu
    chạy vượt rào khựng 42 tới 83 ms vì rào, thùng mới hiện lần đầu; đo lại 3 lượt không còn.
  - Sân trường, nhãn và nút đặt lên cảnh 3D (`arena-san.js`): đọc vị trí bong bóng lời nói trước rồi mới ghi, giá trị không đổi thì không ghi.
    Đứng yên: tính lại bố cục 1,5 → 0 ms mỗi khung.
  - Hàng Đi nhanh lúc ẩn vẫn được dàn sẵn (cao 0, `visibility: hidden`), lần mở Bản đồ đầu tiên khỏi dựng chữ cả hàng: khung chậm nhất
    111 tới 257 ms → 83 tới 90 ms.
  - Âm thanh (`js/game-sfx.js`): tạo bộ âm thanh lúc trang rảnh, lần bấm đầu tiên trên trang bớt khoảng 50 ms ở máy yếu.
  - Bóng nắng sân trường vẽ lại 2 tới 4 khung một lần (trước là mỗi khung ở mức cao), vẽ ngay khi khung bóng nhảy nấc. Đo CPU không thấy khác
    (khung trung bình khoảng 23 ms cả trước và sau); phần đỡ là ở card đồ họa, cần thử trên máy trường.
  - Còn lại: 1 khung khoảng 50 ms lúc dựng bảng câu hỏi (cảnh nền đứng yên).
  - Bài test đi phím A ghi từ khung hình đầu tiên em nhích chân, không còn lúc đạt lúc trượt.
- **Quota**: 0 Firestore, 0 Apps Script.
- File: `js/arena/arena-tt-core.js` (luật), `arena-the-thao.js`, `arena-tt-tranh.js`, `san3d/s3-the-thao.js`, `san3d/s3-dau.js`, `css/arena-the-thao.css`.
  Kiểm: `js/arena/__tests__/arena-tt-core.test.js`, `tests/e2e/suites/arena-the-thao.mjs`.

## 21/12/2026 — Đấu trường: Sân cầu lông 3D

Lấy ý từ trò Birdie Bash (cầu lông 3D, canh vòng tròn để đánh), dựng lại bằng bộ 3D và nhân vật có sẵn của Đấu trường.

- **Cách chơi**: mỗi pha cầu bắt đầu bằng một câu hỏi của bộ em đang chọn ở Phòng Tin học. Đúng thì em giao cầu, sai thì bạn giao; chỉ bên giao
  cầu ghi được điểm. Mũi tên để chạy, A Bổng, S Bỏ nhỏ, D Đập; bấm khi vòng tròn thu sát chân thì cầu đi nhanh và chính xác. Trả lời đúng
  được thêm cú đập mạnh. Điện thoại: kéo nửa trái màn hình để chạy, ba nút đánh ở dưới.
- **3 bạn đấu** (Bống, Nam, Minh) và **4 sân**: Nhà đa năng, Sân trường (theo mùa, giờ thật; tối thì bật đèn), Bãi biển (thắng 2 trận), Sân đình
  đêm hội (thắng 5 trận). Ba sân ngoài trời có gió làm lệch cầu.
- **Lối vào**: góc sân có lưới của Nam và Bống ở Sân trường, nút "Sân cầu lông" trong Đi nhanh, nút ở Phòng Tin học, link `arena.html?vao=cau`.
- Câu sai vào Sổ tay câu sai, câu đúng tính vào việc trong ngày, có xu. Lúc đọc câu hỏi cảnh nền đứng yên.
- Máy yếu: tự bớt nét, bớt khán giả; vẫn chậm hoặc không có card đồ họa thì đổi sang bản tranh sau vài giây; tắt 3D thì không tải three.js.
- **Quota**: 0 Firestore, 0 Apps Script. Thêm khoảng 22 KB (gzip) lúc mở Đấu trường, 10 KB khi vào sân 3D.
- File: `js/arena/arena-cau-core.js` (luật, đường bay), `arena-cau.js`, `arena-cau-tranh.js`, `san3d/s3-cau.js`, `css/arena-cau.css`. Kiểm: `tests/e2e/suites/arena-cau.mjs`.

## 21/12/2026 — Phong cách cắt dán Y2K, bỏ trò chơi cuối bài

- **Màn Kết quả**: phủ hết màn hình, hai cột. Trái: điểm trên đĩa CD quay, mảnh giấy ghi kết quả, số liệu, chủ đề. Phải: việc làm tiếp,
  danh sách câu cao theo màn, lịch sử, nộp bằng mã. Nền giấy đổi theo mức điểm.
- **Bỏ trò chơi sau khi nộp bài**: mục "Giải lao: Chim Vượt Ải" và lối tắt "Hành trình IC3" ở màn Kết quả. Đấu trường vẫn vào từ trang chủ.
  Bài "Tổng hợp Vui" vẫn có trò chơi xen giữa bài.
- **Vào bài**: chữ "Vào bài" lướt qua khoảng 1 giây, không chặn bấm. **Ôn luyện**: kiểm tra đáp án đúng thì hiện mảnh giấy "Đúng rồi".
- **Trang chủ**: tranh Sân trường thành tấm ảnh dán trên nền ô cờ lượn sóng. **Đấu trường**: màn 3-2-1 đổi nền theo từng số, dải chữ giữa trận có mép giấy xé.
- Lúc đọc câu hỏi, nền vẫn đứng yên. Máy đặt "giảm chuyển động" chỉ thấy hình tĩnh. Mã ở `js/y2k.js`, `css/y2k.css`.
- Firebase và Apps Script: không thêm lượt nào. Tải thêm phông Anton 27 KB, trình duyệt lưu lại cho lần sau.

## 20/12/2026 (4) — Sửa lỗi dựng trang trên Cloudflare

- Từ 18/12 bản dựng `ic3-professional` bị chặn vì tệp `GhiBangTuan.gs` của Sổ đầu bài. Nay cho phép riêng tệp này;
  mọi tệp `.gs` khác vẫn bị chặn.
- Thêm khối `previews` vào `wrangler.jsonc` để Cloudflare dựng được bản xem thử cho nhánh khác `main`.

## 20/12/2026 (3) — Sân trường: dựng bằng 3D thật

- **Cảnh 3D**: sân trường và cổng trường có phối cảnh, bóng nắng, vật liệu từ ảnh chụp thật (ngói, vôi, gạch, nhựa đường), nhìn được vào trong phòng học
  qua song cửa. Trời, nắng, đèn, mặt sân ướt đổi theo mùa, buổi và thời tiết như trước.
- **Người**: tỉ lệ người thật, có khớp gối, khuỷu tay, chớp mắt; bước chân theo tốc độ đi. Bộ đồ trong Tủ đồ hiện đúng trên nhân vật.
- **Máy quay**: đi sau lưng em, kéo chuột ngang để nhìn quanh; phím M nhìn toàn trường từ trên cao.
- **Tham quan phòng**: Lớp học, Phòng Tin học, Thư viện, Phòng Truyền thống dựng bằng 3D, có bàn ghế, máy tính từng phím, kệ sách, tủ kỷ vật,
  trống đồng, quạt trần, nắng qua cửa sổ song sắt; các bạn và thầy cô ngồi học trong phòng. Chữ và các chặng giữ nguyên.
- **Tủ đồ**: người mẫu 3D đứng thật, kéo ngang để xoay; mỗi món đồ là ảnh chụp chính nhân vật đó mặc.
- **Màn chiếu phòng cả lớp**: các bạn đứng trên sân 3D theo mùa và buổi. **Trang chủ**: tranh sân là ảnh chụp từ cảnh 3D, mỗi lần mở tải 1 ảnh
  khoảng 50 KB, không tải bộ 3D. 13 dịp lễ có băng rôn, cờ, đèn, cây thông ở cả trang chủ lẫn trong sân.
  Sửa cảnh 3D xong thì chạy `node scripts/chup-tranh-san.mjs` để chụp lại bộ ảnh (3,7 MB trong `img/san-truong`).
- **Trận đấu (Chơi một mình)**: cả 12 chế độ có cảnh 3D riêng (sân trường, ruộng lúa chín, vịnh đá vôi, ao sen, bãi kéo co, sân đình, phố trước cổng, bãi khai quật,
  đêm trăng đầu làng, phòng máy chủ, sân bóng, đường chạy). Người chơi là học sinh 3D: chạy, kéo dây, câu cá, sút bóng, ăn mừng, ôm đầu. Linh vật của từng bạn
  thành huy hiệu cạnh tên. Em đang đọc câu hỏi thì người đứng yên và máy ngừng vẽ. Mỗi trận tải 1 ảnh nền 57 đến 146 KB (`img/tran3d`, 1,2 MB cả bộ);
  sửa cảnh thì chạy `node scripts/chup-tranh-tran.mjs`. Chủ đề lễ, hội đang dùng hiện thành băng rôn và dây cờ trong cảnh.
- **Chọn chế độ, tranh chủ đề**: 12 thẻ chế độ, khung luật, bản đồ Hành trình và tranh 26 chủ đề lễ, hội là ảnh chụp từ cảnh 3D (1,6 MB cả bộ, tải dần khi cần;
  máy không có card hình cũng xem được). Bảng xếp hạng và bục nhận giải hiện đúng bạn đang đứng trên sân đấu.
- **Máy yếu**: không có card hình thì dùng tranh vẽ như cũ và không tải bộ 3D. Máy chạy chậm thì tự giảm độ nét, vẫn chậm thì về tranh vẽ.
  Nút "Đồ họa" dưới khung để tự chọn.
- Lần đầu tải thêm khoảng 0,9 MB (thư viện three.js, giấy phép MIT; ảnh vật liệu Poly Haven, CC0), các lần sau lấy từ bộ nhớ máy. **Firebase: 0 lượt thêm.**

## 20/12/2026 (2) — Sân trường: ngôi trường làng có người, có phố, có chiều sâu

- **Trường**: dãy lớp cấp bốn tường vôi vàng, mái ngói, cửa chớp xanh, hiên gạch tàu, lối thông nhìn ra vườn chuối phía sau. Có cây bàng tán tầng,
  cây phượng, trống trường, bảng 5 điều Bác Hồ dạy, dép xếp trước phòng máy. Biển tên phòng là tấm tôn kẻ chữ, không còn biểu tượng.
- **Cổng trường**: cổng mở nhìn thấy sân bên trong; ngoài phố có nhà ống, cột điện loa phường, quán trà đá, xe bánh mì, sạp đồng phục.
- **Chiều sâu**: trời và làng xa trôi chậm, cành lá sát mắt trôi nhanh khi em đi. Bóng nắng qua kẽ lá đổ theo buổi. Camera lùi ra một chút để thấy mái ngói và bầu trời.
- **Người**: dáng cao hơn, mặt quay nghiêng, mỗi người một việc (ô ăn quan, đá cầu, đọc sách, quét sân). Em đi vào phía trong thì thấy lưng.
  Thỉnh thoảng có tiếng trống, loa phường; chim sẻ bay lên khi em tới gần. Tất cả đứng yên khi máy bật giảm chuyển động.
- **Sửa lỗi**: buổi tối ô đèn vàng không còn đè lên biển căn-tin và cổng, biển "Đến đây" không còn bị phủ mờ; biển "Ra cổng" không còn che chân em.
- Trang chủ và màn chiếu phòng cả lớp dùng chung ngôi trường mới. Phòng, nhiệm vụ, xu, công trình đã xây giữ nguyên. **Firebase: 0 lượt thêm.**

## 20/12/2026 — Cả dự án: chữ nhỏ nhất 12px, bỏ bóng ánh tím

- **Chữ**: mọi quy tắc chữ dưới 12px ở các trang lên 12px (nhiều nhất ở Lịch giảng dạy, Nghỉ phép, Quản lý câu hỏi, Social Media, Kệ sách). Phần in ra giấy giữ cỡ cũ.
- **Bóng**: `--shadow` và `--shadow-lg` trong `css/theme.css` về xám trung tính, gọn hơn; trước ngả tím và loang 20–40px ở 11 trang quản lý.
- **Social Media**: tên chứng chỉ hiện đủ, trước bị cắt bằng dấu ba chấm.
- **Kệ sách**: trên điện thoại, lúc kệ 3D đang dựng thì đầu và chân trang không còn bị cắt mép phải.
- **Màn bên trong** (hộp thoại, bản đồ Đấu trường, bảng phân tích giáo viên): thẻ `<small>` không còn tụt dưới 12px, bỏ nốt bóng ánh tím của nút và thẻ.
- **App 2.0 và TechRealm** (`web/`, đã dựng lại `app/`): chữ 10px và 11px lên 12px.
- **Trang làm việc có chuyển động báo việc vừa xảy ra**: KPI Hub, cột biểu đồ chạy từ số cũ tới số mới; Lịch giảng dạy, đổi tuần thì bảng trượt vào từ phía tuần đó;
  Sổ đầu bài, tiết vừa ghi có nét bút tích dấu Đã ghi. Dưới nửa giây, vẽ lại thì đứng yên, tắt khi máy bật giảm chuyển động.
- **App 2.0**: đường điểm vẽ dần từ bài cũ tới bài mới, thanh tiến độ (cả ở TechRealm) chạy tới mức của em khi mở trang.
- **Trang quản lý** (tài khoản, trường, danh sách khoá/lớp/học sinh, câu hỏi và hình ảnh): lưu xong thì dòng vừa lưu được quét một vệt bút dạ quang.
  Tổng quan điều phối: biểu đồ chạy ra khi đổi bộ lọc, đổi sáng/tối thì đứng yên. Bộ e2e mới: `quan-ly`.
- Không đổi dữ liệu hay cách lưu. **Firebase: 0 lượt thêm.**

## 19/12/2026 (5) — Bộ đề của tôi: thẻ là tập đề giấy

- **Trang giáo viên** (`ic3-dashboard.html`): mỗi bộ đề là một tập giấy có gáy, ghim bấm và mấy tờ ló bên dưới. Rê chuột hoặc Tab tới thì bìa hé mở.
  Bỏ quầng tím dưới thẻ và bóng sáng quanh nút, ở chế độ tối nhìn như nút phát sáng. Nút Bắt đầu làm bài chữ 14px, nền xanh đậm hơn.
- Cách lưu bộ đề, link và số lượt giữ nguyên. **Firebase: 0 lượt thêm.**

## 19/12/2026 (4) — Đấu Boss, Chim Vượt Ải, Phòng Thủ Dữ Liệu

- **Đấu Boss** (`battle-quiz.html`, trước tên Battle Quiz): trận đấu trên một màn hình máy tính, câu hỏi trên tờ giấy. Trả lời đúng thì đĩa dữ liệu
  bay sang boss (đúng liên tiếp tối đa 3 đĩa), sai thì boss lao tới. Màn chọn có dãy 12 boss: đã hạ, đang chờ, chưa gặp chỉ thấy bóng.
- **Chim Vượt Ải** (`mario-flappy.html`): đồi, mây trôi nhanh chậm khác nhau, cột gỗ, chim vỗ cánh, rơi lông khi va cột, cờ đích bay.
  Thẻ độ khó vẽ đúng khe hở của mức đó.
- **Phòng Thủ Dữ Liệu** (`pz-defense.html`): bàn chơi là một bo mạch chủ có đường mạch đồng và cổng mạng; khay lá chắn nền sáng, chữ 14px trở lên.
- **Thế Giới Khối** (`the-gioi-khoi.html`): bảng, thanh đồ và nút bằng gỗ cạnh vuông, chữ lớn hơn; phía sau có mây khối và đồi trôi theo bước đi.
- **Sửa lỗi**: Phòng Thủ khi cầm dọc điện thoại hiện trang trống, lời nhắc xoay máy bị ẩn theo bàn chơi. Bảng báo của Chim Vượt Ải chữ chồng lên nhau.
  Đấu Boss bấm Chơi lại giữa lượt thì trận cũ vẫn chạy phía sau.
- Luật chơi, điểm, XP và kỷ lục đã lưu giữ nguyên. **Firebase: 0 lượt.** Bỏ `js/game-backdrop.js` và `css/game-backdrop.css` (không trang nào dùng nữa).
- Kiểm thử: bộ e2e `minigames` thêm phần ba trò này.

## 19/12/2026 (3) — Thám Tử Mạng và Trí Nhớ Thiết Bị: bàn điều tra, bàn chơi bài

- **Thám Tử Mạng** (`cyber-detective.html`, trước tên Cyber Detective): rút hồ sơ từ ngăn tủ, mở phong bì trên bảng ghim, chọn nghi phạm bằng ảnh.
  Lúc kết luận, dây đỏ chạy từ vật chứng quan trọng tới nghi phạm em chọn rồi con dấu đóng xuống. Kết luận sai thì chỉ ra thủ phạm thật.
  Hồ sơ giải đúng có dấu "Đã phá" (mất khi tải lại trang). 6 vụ án và cách chấm điểm giữ nguyên, lời văn gọi "em".
- **Trí Nhớ Thiết Bị** (`memory-game.html`): năm hộp bài có ảnh thật thò ra ngoài, bài được chia từng lá, cặp đúng bay về chồng bài của em
  kèm một câu công dụng. Lá bài tự chọn cỡ to nhất mà cả bàn vẫn nằm trong một màn. Chia xong mới tính giờ.
- **Sửa lỗi nội dung**: tấm ảnh ghi "Ổ cứng di động" thật ra là ổ đĩa quang rời. Đã sửa nhãn.
- **Sửa lỗi**: bấm Chơi lại hay Đổi chủ đề ngay sau khi lật sai thì hẹn giờ của ván cũ còn chạy sang ván mới. Nay ván cũ bị bỏ hẳn.
- Đặt "giảm chuyển động" thì tắt hết chuyển động. **Firebase: 0 lượt.** Không thêm thư viện, không thêm ảnh; hai trang bỏ nạp 3 tệp không dùng nữa.
- Kiểm thử: bộ e2e `minigames` thêm phần hai trò này. Bộ `so-dau-bai-diem-danh` hết báo lỗi giả khi chạy vào cuối tuần.

## 19/12/2026 (2) — Máy Tính Ảo: làm việc với tệp như trên máy thật

- Trò `computer-simulator.html` trước là một thẻ công cụ tối màu, tên tiếng Anh. Nay là **một màn hình máy tính**: cửa sổ quản lý tệp, cây thư mục,
  thanh địa chỉ, thanh tác vụ có đồng hồ thật. Vừa một màn 1366×650, chữ to hơn, nền sáng viền đậm.
- **Thao tác như máy thật**: kéo tệp thả vào thư mục để di chuyển, giữ Ctrl để sao chép; bấm chuột phải; phím F2, Delete, Enter, Backspace.
  Nút trên thanh công cụ vẫn làm được mọi việc (dùng trên điện thoại).
- **Thùng rác**: tệp xoá nằm trong Thùng rác và khôi phục về chỗ cũ được. Trước đây xoá là mất hẳn.
- Chuyển động: tệp bay tới đúng nơi đến, mục mới hiện lên, Thùng rác có giấy khi có tệp. Đặt "giảm chuyển động" thì tắt hết.
- Trùng tên trong một thư mục thì máy báo, không tạo hai mục cùng tên. Đặt tên bằng Enter hay bấm ra ngoài chỉ chốt một lần; Esc là bỏ hẳn.
- 5 nhiệm vụ, cách chấm điểm và điểm gửi Đấu trường giữ nguyên. **Firebase: 0 lượt.** Không thêm thư viện, không thêm ảnh.
- Kiểm thử: `node js/__tests__/computer-simulator.test.js`; bộ e2e `minigames` thêm phần Máy Tính Ảo.

## 19/12/2026 — Khám phá máy tính: góc phòng máy thật, máy bật tắt được, gõ phím được

- **Sửa lỗi nội dung**: ở chặng 11 và 12, thẻ chữ che nửa màn hình nên chữ hiện ra mà em không thấy. Camera lùi lại, màn hình nằm trọn bên phải thẻ.
  Các nhãn CPU, Chip ROM, SSD, Card đồ họa, Tầng 2, Tầng 3 không còn bị linh kiện che.
- **Sửa lỗi hiển thị**: đồ vật nằm sát dưới thanh đầu trang bị khuyết một phần trên Chrome (nền thanh đặc 100% làm Chrome tính sai vùng bị che). Đã so từng điểm ảnh ở 16 chặng, 3 cỡ màn.
- **Cảnh giống phòng máy hơn**: tường, sàn, cửa sổ, bàn có chân, ổ cắm, bảng nội quy, đồng hồ treo tường chạy giờ thật, bảng trắng có chân đứng.
  Bàn phím đủ hàng phím và chữ; chuột bo tròn; dây cáp nối bàn phím, chuột, màn hình vào mặt sau thân máy (cổng USB, âm thanh, quạt hút, khe card, ổ cắm nguồn);
  bo mạch có đường mạch, tụ, chip, chữ in; bó dây nguồn nhiều màu; ổ HDD mở nắp thấy đĩa và tay đọc.
- **Chuyển động có nội dung**: máy khởi động với các dòng kiểm tra phần cứng; tắt máy trước khi mở nắp, quạt chậm dần rồi dừng; nắp hông trượt về sau rồi mới nhấc ra;
  dữ liệu chạy trên bus; đĩa HDD quay, tay đọc quét; vòng lệnh chạy thử phép cộng 5 và 3 qua CU, ALU, thanh ghi; dây cáp đổi màu cam theo khối cam.
- **Em làm được**: gõ bàn phím thật (hoặc bấm phím trong cảnh) thì phím lún xuống và chữ hiện trên màn hình; nút Bật máy, Tắt máy;
  bấm vào linh kiện ở chặng Mở nắp để tới chặng của nó; nút Gõ phím A cho khối cam tự chạy; chặng RAM có **Thử ngắt điện** (RAM trống, SSD còn, phải mở lại tệp).
  Chữ em gõ không lưu, không gửi đi đâu.
- Máy đặt "giảm chuyển động": cảnh đứng yên, nội dung vẫn đủ. Tab ẩn thì mọi chuyển động dừng.
- **Tốc độ**: chi tiết nhiều hơn nhưng vật ngoài tầm nhìn và ruột máy lúc nắp đóng không vẽ. Đo 3 lần, màn 1366×650, CPU làm chậm 4 lần: 47 đến 52 khung hình/giây (bản trước 55 đến 58).
  Đo trên một máy phát triển, chưa đo ở phòng máy thật.
- Mã: cảnh ở `js/kham-pha/kp-canh.js`, chuyển động và tương tác ở `js/kham-pha/kp-song.js`; `js/canh3d.js` thêm hai tuỳ chọn `lia` (nghiêng theo chuột) và `loc` (bỏ vẽ vật ngoài tầm nhìn),
  Tham quan phòng của Đấu trường không bật nên giữ nguyên.
- **Firebase / Apps Script: 0 lượt đọc, 0 lượt ghi** (không đổi). Không thư viện ngoài, không thêm ảnh.
- Kiểm thử: `kp-core.test.js` thêm nguồn điện, nắp hông, gõ chữ, lọc vật; bộ e2e `kham-pha` thêm 10 kiểm tra cho phần tương tác và giảm chuyển động.

## 18/12/2026 (3) — Khám phá máy tính: giống máy thật hơn, cấu trúc phân tầng, tháo lắp PC và laptop bằng ảnh thật

- **Cảnh 3D giống máy thật hơn**: RAM có chip nhớ và chân mạ vàng; tản nhiệt dạng tháp có lá tản, 3 ống đồng, quạt bên hông;
  card đồ họa có 3 quạt ở mặt dưới, tai bắt vít, ổ cắm nguồn phụ; bo mạch chủ có đầu nguồn 24 chân và bó cáp, nguồn CPU 8 chân,
  pin CMOS, cổng SATA, tản nhiệt VRM và chipset, lỗ vít bắt cọc đỡ, khe PCIe x1; bộ nguồn có lưới quạt; ổ HDD có nhãn;
  mặt trước thân máy có cổng USB, cổng âm thanh; thân máy có chân đế. Nhãn "Thân máy" không còn bị thanh đầu trang che.
- **3 chặng mới (16 chặng)** trước Tự kiểm tra:
  13. Cấu trúc phân tầng của PC: thân máy tách thành 4 tầng (vỏ, bộ nguồn, ổ cứng / bo mạch chủ / CPU, RAM, SSD, card đồ họa / tản nhiệt).
  14. Laptop: dựng một chiếc laptop 3D, các tầng nâng lên theo cuộn (vỏ đáy; bo mạch, pin, quạt, RAM, SSD; khung sườn; bàn phím, touchpad; màn hình).
  15. Tháo lắp PC và laptop: hai nút mở **hướng dẫn bằng ảnh chụp thật** (PC 13 bước, laptop 8 bước), ảnh có số chú thích
      và danh sách chú thích bên cạnh, nhắc an toàn (rút điện, chống tĩnh điện, rút cáp pin trước, không mở bộ nguồn). Phím ← → đổi bước, Esc đóng.
  Tự kiểm tra thêm 2 câu (rút cáp pin, CPU laptop hàn chết): 6 câu.
- Thẻ chữ các chặng Mở nắp, Bo mạch chủ, CPU, RAM, Ổ lưu trữ, Card đồ họa, Phân tầng, Laptop có **ảnh thật nhỏ**; bấm vào mở đúng bước hướng dẫn có ảnh đó.
- **Ảnh**: 21 ảnh từ Wikimedia Commons (giấy phép CC BY, CC BY-SA, CC0), tải về một lần, thu nhỏ rộng 960 px, đổi sang WebP,
  lưu ở `img/kham-pha/` (tổng khoảng 1,8 MB, mỗi ảnh dưới 250 KB, chỉ tải khi mở hướng dẫn hoặc tới thẻ có ảnh).
  Mỗi ảnh ghi tác giả, giấy phép, link ảnh gốc và link giấy phép ngay dưới ảnh (bảng ở `js/kham-pha/kp-anh.js`).
  Trang không gọi Commons khi chạy.
- Trang chủ: tiến độ đếm trên 16 chặng. Em đã xem hết 13 chặng cũ sẽ thấy "13/16" cho tới khi xem các chặng mới.
- **Firebase / Apps Script: 0 lượt đọc, 0 lượt ghi** (không đổi). Không thư viện ngoài.
- Kiểm thử: `node js/kham-pha/__tests__/kp-anh.test.js` (file ảnh có thật, đúng kích thước, giấy phép, toạ độ chú thích, không ảnh thừa);
  `kp-core.test.js` cập nhật cho 16 chặng; bộ e2e `kham-pha` thêm 9 kiểm tra (tách tầng PC, laptop, hộp hướng dẫn trên máy tính và điện thoại).

## 18/12/2026 (2) — Khám phá máy tính: phần cứng và kiến trúc máy tính, kể chuyện 3D theo cuộn

- **Trang mới `kham-pha-may-tinh.html`**, mở từ trang chủ: mục "Khám phá máy tính" ở thanh trái (màn rộng) và trong ngăn "Thêm" (điện thoại). Em cuộn, vuốt, dùng phím mũi tên hoặc bấm Tiếp để đi qua 13 chặng:
  1. Bộ máy tính làm 4 việc: vào, xử lý, lưu trữ, ra. 2. Thiết bị vào (bàn phím, chuột) và thiết bị ra (màn hình, loa).
  3. Tháo nắp hông thân máy (nắp trượt ra theo cuộn). 4. Bo mạch chủ, đường bus, chip ROM giữ BIOS.
  5. CPU: tản nhiệt và quạt được nhấc lên theo cuộn, GHz là gì. 6. RAM được kéo ra: nhanh nhưng tắt máy là mất.
  7. SSD M.2 và HDD: lưu lâu dài, khác nhau ở đâu. 8. Card đồ họa và bộ nguồn (220 V xoay chiều thành 12 V, 5 V, 3,3 V một chiều).
  9. Kiến trúc Von Neumann: khối vào, CPU, bộ nhớ, ra và bus lần lượt hiện ra khi cuộn. 10. Bên trong CPU: CU, ALU, thanh ghi và vòng Lấy lệnh, Giải mã, Thực hiện.
  11–12. Theo một lần bấm phím A: chấm cam đi theo cuộn từ bàn phím qua cáp, CPU, RAM, card đồ họa tới màn hình, chữ A hiện lên.
  13. Tự kiểm tra 4 câu, chấm ngay, câu sai nói đáp án đúng và lý do; nút "Luyện bài Phần cứng" mở thẳng IC3 LV1 Bài 1 ở trang chủ.
- Mở thẳng một chặng: `kham-pha-may-tinh.html#cpu` (`tong`, `vaora`, `mo`, `bo`, `cpu`, `ram`, `luu`, `gpu`, `kientruc`, `chutrinh`, `phim`, `hien`, `kiemtra`). Thầy cô chiếu lên máy chiếu để giảng bài phần cứng.
- Trang chủ ghi tiến độ cạnh mục: "5/13" (bấm vào là xem tiếp từ chặng đó) hoặc "Xong" khi đã làm tự kiểm tra.
- Bộ dựng khối 3D và camera theo cuộn tách ra `js/canh3d.js` + `css/canh3d.css`, dùng chung với Tham quan phòng của Đấu trường.
- **Firebase / Apps Script: 0 lượt đọc, 0 lượt ghi.** Tiến độ lưu ở localStorage `eduquiz_khampha_v1`. Không ảnh, không thư viện ngoài.
- Kiểm thử: `node js/kham-pha/__tests__/kp-core.test.js`; bộ e2e mới `kham-pha` (máy tính 1366×650 và điện thoại).

## 18/12/2026 — Tham quan phòng: kể chuyện 3D theo cuộn trang cho phòng máy và các phòng chức năng

- **Lần đầu em vào Phòng Tin học, Thư viện hay Phòng Truyền thống**, trường mở phần "Tham quan" trước. Căn phòng được dựng 3D bằng khối phẳng. Em cuộn chuột, vuốt hoặc bấm Tiếp thì camera đi qua từng góc phòng, mỗi chặng có một thẻ chữ ngắn. Nút "Bỏ qua, vào phòng" luôn ở góc trên. Máy ghi lại là em đã xem (lưu trên máy), lần sau em vào thẳng.
- **Phòng máy vi tính (6 chặng):** toàn cảnh phòng, bộ máy của em có nhãn Màn hình, Bàn phím, Chuột, Thân máy (thiết bị vào, thiết bị ra, đúng bài đầu IC3), màn hình đang mở câu hỏi, bảng ghi việc hôm nay theo đúng số câu của em, nội quy phòng máy, rồi chỗ ngồi của em.
- **Thư viện:** kệ sách theo từng bài, Sổ tay câu sai mở trên bàn, 4 hộp ôn cách quãng (hôm nay, 1, 3, 7 ngày). **Phòng Truyền thống:** 7 bảng 7 vùng của Hành trình IC3 (lấy đúng tên vùng), Trùm cuối, tủ kỷ vật có sao và rương xu. **Lớp học:** bảng đen có mã phòng, bàn của em đang mở ô nhập mã. Lớp học không tự mở (em vào theo mã thầy cô, cần nhanh), xem bằng nút.
- **Xem lại / xem trước:** đang ở trong phòng thì bấm "Tham quan phòng" cạnh "Về sân trường". Phòng còn khoá thì lời nhắc có thêm nút "Xem trước bên trong", chặng cuối nói còn mấy trận nữa thì mở. Thầy cô chiếu giới thiệu phòng: `arena.html?thamquan=tin` (hoặc `lop`, `tv`, `tt`).
- Giao diện: thẻ chữ nền trắng đặc, viền đậm (đọc được từ cuối phòng máy), đồ vật của chặng đang đọc viền vàng. Không gradient mượt, không phát sáng, không emoji. Điện thoại: cảnh ở nửa trên, thẻ chữ ở dưới, chữ từ 16px. Bật "giảm chuyển động" thì camera nhảy thẳng tới chỗ, không trôi.
- **Firebase / Apps Script: 0 lượt đọc, 0 lượt ghi.** Chỉ thêm 1 cờ `tqXem` vào hồ sơ Đấu trường trên máy (localStorage). Thêm 3 file tĩnh: `js/arena/arena-tq-core.js`, `js/arena/arena-tq.js`, `css/arena-tq.css` (~42 KB chưa nén, không ảnh).
- Kiểm thử: `node js/arena/__tests__/arena-tq-core.test.js`; bộ e2e `arena-san` kiểm cả luồng tham quan trên máy tính và điện thoại.

## 17/12/2026 (4) — Sân trường: các bạn tương tác với nhau, người vẽ có khối

- **Các bạn tự sống trong sân:** cứ 7–11 giây có một cảnh nhỏ. Nam và Bống chuyền bóng qua lại (người sút co chân, bóng nảy và lăn, người kia bắt và nói một câu). Minh sang rủ Lan đi đá bóng, Bống sang hỏi thầy về Hành trình IC3. Ở cổng trường, Tí mua bánh mì, Hoa hỏi căn-tin có gì. Người đi sang thì bước chân, quay mặt về phía nhau, nói xong thì quay về chỗ cũ. Cảnh chỉ chạy khi không có hộp thoại, không mở Bản đồ và tab đang hiện; bật "giảm chuyển động" thì tắt hết.
- **Chào em:** em đi ngang qua ai thì người đó quay sang và vẫy tay ("Chào bạn." / "Chào em." / "Chào cháu."), mỗi người một lần mỗi lần em vào khu. Em hỏi ai thì người đó quay mặt về phía em.
- **Người có khối:** đầu tối nhẹ bên phải và sáng ở trán, áo có mảng tối bên phải, bóng dưới cằm, viền sáng bên trái, tay và chân phải tối hơn (ánh sáng từ trên bên trái). Tất cả là mảng phẳng trong suốt, không gradient, không bóng mờ. Chỉ áp dụng trong Sân trường và ô xem trước của Tủ đồ. Hình nhân vật ở trang chủ và các phòng chơi khác giữ nguyên.
- Lời thoại của người đứng sát mép khung được đẩy vào trong, và được canh lại mỗi khi camera lia.
- Firebase / Apps Script: **0** (tất cả chạy trên máy em, không gọi mạng).
- E2E `arena-san`: chờ một cảnh tương tác xuất hiện, lời thoại nằm trong khung, có quả bóng, người có mảng khối. Kiểm tra Shift chạy về phía còn rộng (sát mép sân thì em dừng, đo sai).

## 17/12/2026 (3) — Sân trường: camera góc nhìn thứ ba, bớt rối, em chạy và nghiêng người

- **Camera bám theo em** (kiểu game góc nhìn thứ ba): phóng 1,45 lần trên máy tính, 1,15 lần trên điện thoại. Em đứng ở khoảng 80% chiều cao khung, camera nhìn trước theo hướng đi và trôi mềm, lời nói của thầy cô bám theo người nói khi camera còn trôi.
- **Bản đồ (nút hoặc phím M):** lùi ra toàn cảnh, hiện mọi biển, nhãn mùa và hàng Đi nhanh. Chọn một chỗ hoặc bắt đầu đi thì camera trở lại sau lưng em.
- **Bớt rối:** biển phòng, ổ khoá, biển xây, "Ra cổng" chỉ hiện khi em lại gần (140 đơn vị). "Đố bạn" gộp vào nút Enter trên đầu em ("Lan đố em"), nên mỗi lúc chỉ có một lời nhắc hành động. Dấu "Đến đây" và vạch chỉ đường luôn hiện; dấu nằm ngay trên cửa phòng hoặc cánh cổng để phóng to vẫn thấy, và tự cất khi nút Enter đang chỉ đúng chỗ đó.
- **Em sống động:** đứng yên thì thở nhẹ (chỉ em; thầy cô và các bạn vẫn đứng yên), đi thì nghiêng người về trước theo tốc độ. Giữ **Shift** để chạy (480 so với 300 đơn vị/giây, bước dài hơn, bụi mỗi bước); bấm điểm xa thì em tự chạy.
- Firebase / Apps Script: **0**.
- E2E `arena-san`: camera phóng quanh em và em ở giữa khung; phím M bật/tắt Bản đồ; Shift chạy nhanh hơn đi thường. Kiểm tra "biển không bị che" chỉ xét biển đang hiện trong khung; kiểm tra "đứng yên" cho phép em thở nhẹ.

## 17/12/2026 (2) — Sân trường: Xây trường bằng xu, bụi chân, ống kính tiến vào cửa

- **Xây trường:** em góp xu (có được khi trả lời đúng) xây lần lượt 5 công trình ngay trên sân: Bồn hoa 20, Chậu cây hành lang 40, Ghế đá 60, Cây bàng non 90, Đèn sân 120 xu. Chỉ công trình kế tiếp có vòng nét đứt trên mặt đất kèm biển "Xây … · N xu". Em đi tới đó, cô Tổng phụ trách hỏi lại (thiếu xu thì nói rõ còn thiếu bao nhiêu và chỉ đường tới Phòng Tin học). Xây xong, công trình mọc lên kèm bụi, cô cảm ơn và báo công trình tiếp theo. Đèn sân sáng vào buổi tối. Hàng Đi nhanh có nút "Xây trường n/5".
- **Gắn kết:** Bống và Minh nhắc tới những gì em đã xây; khi em xong việc trong ngày và đủ xu, cô Tổng phụ trách nhắc xây tiếp.
- **Hiệu ứng:** bụi nhẹ dưới chân mỗi 2 bước khi đi nhanh, người nhún một nhịp khi dừng, ống kính tiến về phía cổng hoặc cửa phòng rồi mờ đi khi qua cổng hay vào phòng (khu mới lùi nhẹ về chỗ). Máy đặt giảm chuyển động thì bỏ hết.
- Lưu ở hồ sơ biệt danh trên máy (`xay` trong `eduquiz_arena_v1`). Firebase / Apps Script: **0 lượt đọc, 0 lượt ghi**.
- E2E `arena-san`: thiếu xu → cô nhắc; đủ xu → xây, trừ đúng 20 xu, Bồn hoa hiện, vòng chuyển sang Chậu cây; tải lại trang vẫn còn.

## 17/12/2026 — Đấu trường: Sân trường có chiều sâu, em đi mượt, thêm Đi nhanh và phím Enter

- **Tranh có khối (2.5D bằng mảng phẳng, không gradient):** mái có bờ nóc và mặt hiên tối, tầng 2 có ban công và lan can, cột vuông có cạnh tối, cửa sổ và cửa lõm vào tường, biển phòng có độ dày, hành lang có bậc, tam cấp trước sảnh, bục cờ 2 tầng. Sân lát gạch theo phối cảnh, bóng đổ dưới bảng tin, trống, xe bánh mì, tủ đồ, căn-tin. Cổng trường: vỉa hè lát gạch chụm về cổng, gờ tường rào có bóng, dãy lớp phía sau có hành lang.
- **Em đi mượt:** tăng tốc dần khi bắt đầu, hãm dần khi tới nơi (không trượt quá đích), chân tay đánh theo quãng đường thật, quay mặt có chuyển tiếp, khung hình trên điện thoại trôi mềm theo em. Vị trí đặt bằng `transform` nên trình duyệt không tính lại bố cục mỗi khung hình. Bóng dưới chân 2 lớp.
- **Chức năng mới:** hàng **Đi nhanh** (7 chỗ, chấm màu biển phòng, phòng khoá có ổ khoá, phòng cần đến được đánh dấu; chỗ ở khu kia thì em tự ra hoặc vào cổng rồi đi tới). Đứng gần cửa hay thầy cô thì có nút nhỏ trên đầu em, **Enter** là vào hoặc hỏi chuyện. Đi bằng **W A S D** ngoài mũi tên. Bấm ra sân thì có vòng nhỏ đánh dấu chỗ sẽ tới.
- Sửa: thanh "Việc của em" bị cắt ở đáy màn (khung tranh chừa cứng 52px); bong bóng "Đố bạn" của Lan đè lên Bảng tin; đèn tầng 2 ban đêm đè lan can.
- Firebase / Apps Script: **0 lượt đọc, 0 lượt ghi** (chỉ vẽ và di chuyển trên máy).
- E2E `arena-san`: thêm kiểm tra tăng tốc dần + chân tay đánh + dừng thì đứng thẳng, phím A, thanh dưới nằm trọn trong màn, Đi nhanh tới Tủ đồ, nút Enter. Sửa kiểm tra trang chủ cho chấp nhận đuôi sự kiện (từ 69e8634).

## 14/12/2026 (2) — Sổ đầu bài: mỗi tiết chưa ghi cho biết lớp đã điểm danh ở sổ lớp của Điều phối chưa

- Thẻ tiết chưa ghi ở "Hôm nay" có nhãn **Đã điểm danh · vắng N** (hoặc "đủ sĩ số") khi sổ lớp của Điều phối đã có buổi đó; chưa có thì nhãn **Chưa điểm danh** dẫn thẳng sang trang Điểm danh. Mở "Ghi sổ" là danh sách vắng tự điền như trước.
- Đọc từ sổ lớp đã lưu trên máy (`eduquiz_solop_v1`): **0 lượt Firebase, 0 lượt Apps Script**.
- E2E: bộ mới `so-dau-bai-diem-danh` (cả hai nhánh, không lỗi JS).

### Sổ đầu bài: thời khóa biểu mới "áp dụng từ tuần N" (học từ dự án Teacher Feedback Studio)

- Trước đây Sổ đầu bài dùng **một** TKB cho mọi tuần: đổi sang TKB mới giữa năm thì các tuần đã qua cũng bị tính lại, tiết đã dạy theo TKB cũ thành "ghi thiếu" hoặc biến mất.
- Mục **Thời khóa biểu** có ô **Áp dụng từ tuần** và hộp **Lấy TKB của trường** cũng có ô này (tab có dòng "Áp dụng từ tuần N" thì lấy số đó). TKB cũ được giữ cho các tuần trước, ghi ngay dưới bảng ("TKB cũ được giữ: tuần 1–14 (12 tiết)").
- Để nguyên ô (mặc định là tuần bắt đầu hiện tại) thì sửa TKB như trước, không tạo bản cũ. Dữ liệu nằm trong sổ trên máy (`tkbOld`, `tkbFrom`), 0 lượt Firebase/Apps Script.
- **Hôm nay** có khung **Nhận xét cần xem lại**: liệt kê tiết đã ghi thiếu Ưu điểm hoặc Hạn chế, ghi "Hạn chế: Không", hoặc hai dòng giống nhau; bấm Sửa mở đúng tiết (học từ "Rà soát nhận xét" của Teacher Feedback Studio).
- Trang **Bảng tuần** có thêm cảnh báo **Rà soát tuần** khi đọc tab tuần của trường: cùng giáo viên 2 lớp cùng ô tiết, nhận xét thiếu Ưu điểm/Hạn chế hoặc ghi "Hạn chế: Không", số vắng lệch số tên, câu nhận xét lặp từ 3 lớp trở lên. Đã thử trên tab "Tuần 14" thật của trường (36 dòng, 3 giáo viên): đọc đúng cả 36 dòng, không báo nhầm.

### Điểm danh và Sổ đầu bài dùng chung dữ liệu, bớt lượt đọc Firebase

- **Điểm danh → Lịch dạy** lấy buổi, tiết, giờ dạy từ **thời khóa biểu trong Sổ đầu bài** của thầy/cô (có sẵn trên máy, đúng "áp dụng từ tuần N" và giờ vào tiết ở Cài đặt). Có TKB trong sổ thì **không đọc Lịch giảng dạy ở Firestore nữa** (trước đó 2 lượt đọc mỗi tuần xem). Hết cảnh báo "Chưa tìm thấy giáo viên … xếp buổi bằng tay" và hàng "Chưa xếp buổi" cho lớp có trong TKB. Xem lịch của giáo viên khác thì vẫn đọc Lịch giảng dạy như cũ.
- **Bản đồ vắng** (thẻ Điểm danh → Chuyên cần): bảng các bạn có vắng × các tiết đã điểm danh gần nhất (tối đa 20), ô V tô đỏ, bạn vắng từ 3 tiết trở lên in đậm; mở rộng/thu gọn được. Đọc từ sổ lớp đã tải, không thêm lượt đọc nào.
- **Điểm danh gọn hơn:** lần đầu mở, ô **Trường** chọn sẵn trường của Sổ đầu bài; danh sách **Lớp** ở thẻ Điểm danh chỉ hiện lớp của trường đang lọc (trước đây gộp 45 lớp của 4 trường), đổi ô Trường thì danh sách đổi theo; lớp đang mở vẫn giữ trong danh sách.
- **Ghi tự động (điểm danh + nhận xét một bước):** ở Sổ đầu bài → Hôm nay, tiết đã dạy mà sổ lớp của Điều phối đã có buổi (đã điểm danh) hiện nút **Ghi tự động N tiết**: vắng lấy từ sổ lớp, tên bài/tiết PPCT theo sổ lớp hoặc PPCT, Ưu điểm/Hạn chế gợi ý theo bài. Tiết tự ghi có nhãn **Tự động** và nằm trong khung **Nhận xét cần xem lại** (nút **Xác nhận đã xem** khi đã đọc xong; sửa tiết nào thì tiết đó hết dấu); có **Hoàn tác**. Ở Điểm danh → Việc cần làm có nút **Ghi tự động vào Sổ đầu bài** mở thẳng Sổ đầu bài và ghi luôn. Quy trình cũ: Điểm danh → Ghi sổ → mở khung → gợi ý nhận xét → lưu cho từng tiết.
- **Sổ đầu bài → Hôm nay** tự cập nhật điểm danh từ sổ lớp của Điều phối: mở sổ thì đọc lại các tab của lớp dạy hôm nay nếu bản đọc đã quá 30 phút, qua link CSV công khai của Google (**0 Firebase, 0 Apps Script**); có dòng "cập nhật lúc …" và nút "Cập nhật ngay". Sổ riêng tư thì báo và dẫn sang Điểm danh để đọc.
- Chưa đưa sang: tự đồng bộ/ghi lên Google Sheets bằng Apps Script, nhắc việc 16:30, câu nhận xét riêng từng bài 9–35.

## 14/12/2026 — Lịch giảng dạy: buổi "Soạn bài" (trường thi) không còn hiện lớp cũ, tách Nghỉ phép / Nghỉ lễ, chuyển nhanh theo trường

**Firebase: 0 lượt thêm.** Apps Script: 0. Lưu lịch tuần vẫn đúng 1 lượt đọc + 1 lượt ghi như trước (đo bằng e2e `lich-giang-day`, Firestore giả).

- **Sửa lỗi:** buổi đã chuyển sang Soạn bài (vd tuần 21–26/12 trường THCS Mạch Kiếm Hùng thi) vẫn hiện "Soạn bài · 6A4", "Soạn bài · 6A1" ở Tổng quan và còn lớp ở TKB lớp — vì buổi không gõ lớp ở Lịch tuần thì trang lấy lớp cũ từ TKB lớp. Nay mọi buổi **không dạy** (Soạn bài, Làm việc tại cty, WFH, Khám SK, Nghỉ phép, Nghỉ lễ) là cả buổi trống ở Tổng quan, Thẻ, TKB lớp, Điểm danh, PDF lịch tuần, Phiếu công tác, đơn nghỉ phép. Danh sách chung ở `js/models/teaching-schedule.model.js` (`NON_TEACHING_TYPES`). Dữ liệu cũ đã lưu cũng hiện đúng, không cần sửa tay.
- **Tự động khi sửa lịch:** đổi Loại hình sang loại không dạy → các tiết + trường của buổi đó tự bỏ (báo "đã bỏ 2 tiết (6A4, 6A1)"), ô tiết khoá lại và ghi "Cả buổi: Soạn bài". Đổi lại loại dạy → mở ô để gõ. Khi lưu và khi nhập Excel, buổi không dạy không giữ mã lớp nào.
- **"Trường thi / nghỉ?"** trong hộp sửa lịch: chọn trường + Cả tuần (hoặc 1 Thứ) + Soạn bài / Nghỉ lễ / Nghỉ phép / WFH / Làm việc tại cty → mọi buổi dạy ở trường đó đổi trong 1 bấm; buổi dạy 2 trường chỉ bỏ các tiết ở trường đó. Có Hoàn tác. Chỉ sửa bản nháp, ghi khi bấm Lưu.
- **Nghỉ phép và Nghỉ lễ tách riêng** (trước là 1 loại "Nghỉ phép/ lễ"): 2 lựa chọn, 2 màu (Nghỉ lễ màu nâu), thống kê tuần có "Buổi nghỉ phép" và "Buổi nghỉ lễ" riêng. Buổi cũ còn "Nghỉ phép/ lễ" vẫn hiện, ô chọn ghi "(cũ — chọn lại Nghỉ phép hoặc Nghỉ lễ)"; báo cáo vẫn đếm.
- **TKB lớp:** buổi không dạy theo Lịch tuần hiện ô "Soạn bài – cả buổi · theo Lịch tuần" thay cho ô nhập lớp.
- **Điểm danh:** tuần cả tuần nghỉ/soạn bài không còn mượn lớp của tuần trước.
- Test: `node js/models/__tests__/teaching-schedule.model.test.js` (+7), `node js/so-lop/__tests__/tkb-source.test.js` (+2), E2E mới `lich-giang-day` (11 kiểm tra).

## 13/12/2026 (đợt 5) — Điện thoại và màn thấp: dải số câu lên chung hàng "Câu x/y", đề trái – đáp án phải khi màn ngang

**Firebase: 0 lượt thêm.** Apps Script: 0. Chỉ đổi giao diện (`js/quiz-engine.js`, `css/quiz-play.css`).

Đo lại 63 câu thật × 11 cỡ màn × Chữ to bật/tắt. Số câu phải cuộn, đợt 4 → đợt 5 (Chữ to / chữ thường):
máy tính, tablet (1920×1080 … 768×1024, cả 1366×650 và 1024×768): 3–6 → **0** ở mọi cỡ · điện thoại 390×844: 17/19 → 5/5 ·
360×740: 46/22 → 14/14 · xoay ngang 844×390: 63/54 → 21/18 · xoay ngang 667×375: 60/53 → 34/22. Không chỗ nào tràn ngang, không chữ nào dưới 14px.

- **Điện thoại (dọc và xoay ngang):** dải số câu nằm CHUNG hàng với "Câu x/y" (thay thanh tiến độ — chính dải số câu đã tô màu câu đã làm). Trước: hàng tiến độ + dải số câu riêng + nút thu gọn chiếm ~110px; nay 42px. Bỏ nút thu gọn dải số câu trên điện thoại (không còn cần).
- **Điện thoại xoay ngang:** thanh trên cùng và hàng số câu gộp thành 1 hàng; dòng Đúng/Sai giữ chữ bên trái – nút bên phải (trước: nút rớt xuống dưới chữ); chip "Còn N dòng chưa chọn" nằm chung hàng nút đáy; hàng nút đáy mỏng hơn.
- **Đề trái – đáp án phải khi màn ngang thấp:** câu co hết cỡ vẫn tràn thì tự thử bố cục đề (+ hình) cột trái, đáp án cột phải; giữ cách nào vừa khung hơn. Nhờ đó laptop 1366×650 không còn câu phân loại có hình phải kéo.
- **Hình trên điện thoại** được co nhỏ hơn khi cần (dọc tới 90px, xoay ngang tới 64px; nút kính lúp phóng to vẫn ở góc hình) — chỉ khi các cỡ lớn hơn đều không vừa.
- **Sửa lỗi:** chip "Còn N dòng chưa chọn" hiện sau lần co chữ đầu tiên → hàng nút cao thêm mà câu không được co lại, đáp án cuối bị khuất ~18px. Nay hàng nút đổi chiều cao thì câu tự co lại.
- Còn phải kéo: các câu rất dài trên màn nhỏ (5–6 đáp án dài, phân loại/nối nhiều thẻ) — nhãn "Còn phần bên dưới" vẫn nhắc để không sót.
- E2E `lam-bai`: thêm 4 kiểm tra (390×844, 360×740, 844×390, 667×375: dải số câu chung hàng "Câu x/y" và bấm được; câu Đúng/Sai 3 dòng không cuộn).

## 13/12/2026 (đợt 4) — Trang làm bài vừa 1 màn trên nhiều thiết bị: câu có hình không còn đẩy đáp án xuống dưới

**Firebase: 0 lượt thêm.** Apps Script: 0. Chỉ đổi giao diện (`js/quiz-engine.js`, `css/quiz-play.css`, `css/kid-mode.css`, `style.css`).

Đo bằng Chrome trên 63 câu thật (33 câu có hình) × 10 cỡ màn × Chữ to bật/tắt. Số câu phải cuộn mới thấy hết đáp án, trước → sau:
1920×1080: 30 → 0 · 1912×800: 33 → 0 · 1366×768: 35 → 3 (Chữ to), 33 → 0 · 1280×720: 38 → 3, 33 → 0 · 1024×768: 38 → 6, 33 → 0 · 768×1024 (tablet dọc): 33 → 0 · điện thoại 390×844: 51 → 17, 38 → 19.

- **Câu có hình:** khu rộng thì đề nằm ngang phía trên, hình bên trái, đáp án bên phải (trắc nghiệm, đúng/sai, sắp xếp). Mọi màn: hình tự co từng nấc (trước chỉ chữ co, hình giữ tới 64% màn) cho đến khi đề + hình + đáp án vừa 1 khung, ưu tiên giữ chữ đủ to. Nút kính lúp nằm đè ở góc hình thay vì chiếm 1 hàng riêng. Đáp án ngắn của câu có hình được xếp 2 cột như câu thường.
- **Tràn ngang ở laptop 1024px và máy tính bảng** (có cả ở bản trước): hàng nút đáy dài hơn màn khi có chip "Còn 3 mục chưa nối" hoặc bật Chữ to, nút Nộp bài lòi ra ngoài. Nay ở khu 701–940px, nút Câu trước/Đánh dấu chỉ còn biểu tượng, chip được co lại.
- **Chữ to theo cả chiều cao màn:** vẫn to trên màn cao, gọn lại trên laptop 650–768px. Thêm nấc co cuối "gọn" (chữ ≥ 15px), chỉ dùng khi không nấc nào khác vừa. Nhãn "✓ Em chọn" của Chữ to không còn đè lên chữ đáp án dài (các nấc co từng xoá mất khoảng chừa cho nhãn).
- **Điện thoại:** thanh trên cùng 1 hàng (trước: nút sáng/tối rớt xuống hàng 2), hàng "Câu x/y", dải số câu, hàng nút đáy mỏng hơn; Chữ to không còn rớt "Câu tiếp" xuống hàng 2; chữ ô nối/phân loại/đúng-sai không dưới 14px (trước: 13,2px). Điện thoại xoay ngang: thanh trên cùng bản mỏng.
- **Không sót đáp án khi màn quá thấp:** co hết cỡ mà vẫn còn phần bị khuất (điện thoại, nhất là xoay ngang) thì hiện nhãn "Còn phần bên dưới — kéo xuống xem hết" trên hàng nút; bấm để cuộn, kéo hết thì tự ẩn.
- E2E `lam-bai`: thêm 16 kiểm tra (câu có hình ở 1912×800, 1366×768, 1024×768, 768×1024, Chữ to/thường, sáng/tối: không cuộn, không tràn ngang).

## 13/12/2026 (đợt 3) — Trang làm bài: bấm "Kiểm tra đáp án" thấy kết quả ngay, không phải kéo xuống

**Firebase: 0 lượt thêm.** Apps Script: 0. Chỉ đổi giao diện ở `index.html`, `js/quiz-engine.js`, `js/kid-mode.js`, `css/quiz-play.css`, `css/kid-mode.css`.

- **Kết quả kiểm tra nằm cạnh đáp án.** Khu câu hỏi đủ rộng (máy tính, màn chiếu) thì Đúng/Sai, thẻ Ghi nhớ và giải thích sang cột phải, các đáp án vẫn ở nguyên bên trái; chữ tự co lại để cả hai cột vừa 1 màn. Trước: kết quả nằm dưới đáp án, trang tự cuộn xuống làm khuất các ô vừa tô ("Đáp án đúng là ô màu xanh" mà không thấy ô nào). Lời giải dài (câu sắp xếp, phân loại) thì cột phải tự cuộn riêng. Điện thoại: dòng Đúng/Sai hiện ngay dưới đáp án.
- **Màu đúng/sai rõ nghĩa, cả khi tắt Chữ to:** xanh lá = đáp án đúng, đỏ = em chọn sai. Trước: ô em chọn (kể cả ô sai) vẫn xanh dương, lẫn với lời nhắc "ô màu xanh". Chữ thường có thêm nhãn "✓ Đáp án đúng" / "✗ Em chọn", không còn danh sách đáp án lặp lại bên dưới.
- **Thẻ Ghi nhớ gọn:** không chép lại đề, gộp đáp án đúng + giải thích vào 1 thẻ, nút Nghe lại cùng hàng tiêu đề. Câu sắp xếp sai chỉ hiện "Thứ tự đúng" (thứ tự em chọn đã ở bên trái). Đã kiểm tra thì ẩn dòng "Em đã chọn… đủ rồi" và chip "Đã chọn đủ 2/2" (đáp án tô màu đã nói điều đó).
- **Chưa chọn đáp án mà bấm Kiểm tra:** chỉ nhắc 1 dòng và nháy chip "Còn N…", không dựng khung kết quả làm xô lệch câu.
- **Cột số câu:** thu gọn thì thành 2 cột ô nhỏ, 16–20 câu vừa trọn (trước: 1 cột dọc phải cuộn, câu 13 bị cắt). Chỗ trống dưới lưới số câu có nút "Tới câu chưa làm N" (câu chưa làm kế tiếp) và, khi Ôn luyện, "Đã kiểm tra x câu: y đúng · z sai".
- E2E `lam-bai`: thêm 6 kiểm tra (Đúng/Sai + ô đúng + ô sai cùng trong màn, sáng/tối, Chữ to/thường; cột thu gọn không cuộn). Trả mã về bản cũ thì 6 kiểm tra này báo lỗi.

## 13/12/2026 (đợt 2) — Lỗi Firebase bằng tiếng Việt, rà hết chỗ ghi Firestore, bộ kiểm thử Đấu trường hết chập chờn

**Firebase: 0 lượt thêm.** Apps Script: 0.

- **Thông báo lỗi bằng tiếng Việt** ở mọi trang thầy cô: thêm `eduErrorText(err)` vào `js/firebase-config.js`, dùng ở 66 chỗ trong 19 file (Tổng quan lớp, Điều phối, Lịch giảng dạy, Điểm danh, Sổ đầu bài, Soạn đề, Quản lý tài khoản, Danh sách học sinh, Quản lý câu hỏi...). Trước: "Missing or insufficient permissions."; giờ: "Tài khoản chưa có quyền với dữ liệu này (Admin kiểm tra vai trò, trường được gán, firestore.rules)". Hết lượt miễn phí thì báo giờ mở lại (14-15h). Lỗi không phải của Firebase giữ nguyên câu cũ. Test: `js/services/__tests__/error-text.test.js`.
- Điều phối: nút "Thử lại phần này" có lại kiểu nút (thiếu class `btn`).
- **Rà toàn bộ chỗ ghi Firestore** (đợt trước mới rà chỗ đọc), không thấy chỗ lãng phí: đồng bộ sổ lớp chỉ ghi khi dữ liệu khác (so mã băm, ≤ 1 lần/3 phút); bài nộp ghi đúng 1 lần (mã tạo sẵn, gửi lại không trùng), tự xoá sau 45 ngày; đăng nhập không ghi (chỉ lúc đăng ký); cầu dao chặn vòng lặp đọc vẫn bật.
- **E2E `arena-kinds` hết chập chờn**: 2 chỗ chờ cứng (330 ms sau mỗi thẻ, 300 ms trước khi công bố đáp án) đổi thành chờ theo trạng thái thật (thẻ đã vào ô, máy giáo viên đã nhận câu của em). Trước khi sửa, chạy chung nhiều bộ thì hỏng 4 kiểm tra; sau khi sửa, chạy song song 3 bản cùng lúc 4 vòng liền đều qua. Lỗi nằm ở bộ kiểm thử, không phải ở Đấu trường.
- **Đo thật lượt đọc ở Trang Social Media** (bộ e2e mới `firebase-reads`, Firestore giả đếm từng lượt đọc): mở lần đầu 24 lượt đọc trạng thái Thích, mở lại **24 → 0** (bản 1efce49 trước khi sửa: mở lại vẫn 24). Bộ này hỏng nếu sau này ai đó bỏ phần nhớ trên máy.


## 13/12/2026 — Mini-game: bỏ vẻ "mẫu AI" lúc đang chơi, chữ đọc được trên màn phòng máy, câu sai Battle Quiz vào Sổ tay

**Firebase: giảm, không tăng.** Apps Script: 0. Không đổi luật chơi, cách tính điểm, câu hỏi, đường dẫn.

- **Bớt lượt đọc Firestore ở Trang Social Media** (`js/portfolio.js`): trạng thái "đã thích" của từng bài được nhớ trên máy (localStorage, theo tài khoản). Trước đây mỗi lần mở trang tốn 1 lượt đọc/bài (2 feed × 12 bài = 24 lượt) chỉ để tô nút Thích; giờ từ lần mở thứ 2 trở đi là 0. Thích ở máy khác thì nút có thể lệch tới khi bấm lại, số lượt thích vẫn đúng vì bấm luôn chạy transaction đọc trạng thái thật.
- **Battle Quiz**: câu trả lời sai vào **Sổ tay câu sai** của em đang chọn ở trang chủ, như Đấu trường (lịch ôn cách quãng ở Góc học tập). Màn kết quả báo "Sổ tay câu sai: ghi N câu sai mới" kèm link mở Sổ tay. Chưa chọn tên thì không ghi. Chỉ localStorage.
- **Chữ trong lúc chơi** (bộ đo giao diện cũ chỉ nhìn lúc mở trang nên không thấy): bỏ emoji đầu thông báo, bỏ "ULTIMATE!", "CRITICAL!", "Combo Attack!" (giờ là "Chuỗi 3: đòn kép", "Chuỗi 5: đòn mạnh", "Chuỗi 10: đòn tối đa"), bỏ dấu "!" ở tiêu đề kết quả của 6 game.
- **Phòng thủ dữ liệu**: emoji vẽ trên bảng chơi (màn hình, máy kéo, mặt trời, ổ khoá, phong thư, đồng hồ) thay bằng hình phẳng tự vẽ. "Sun" đổi thành "gói Dữ liệu" (ô vàng đặc, không phát sáng), "Xe cắt cỏ" đổi thành "Sao lưu khẩn" cho đúng chủ đề tin học. Nút "Chơi lại" không còn bị nút sáng/tối che.
- **Battle Quiz, Cyber Detective**: khung câu hỏi, thẻ manh mối, khung kết luận và màn kết quả chuyển sang nền đặc (trước là kính trong suốt nên chữ đè lên hình lâu đài, dãy phố). 4 đáp án xếp 2 cột thay vì 3 cột lẻ 1 ô. Thẻ manh mối dùng icon phẳng thay emoji.
- **Computer Simulator**: sửa lỗi ở nền sáng (mặc định): chữ trắng trên nền xám nhạt và tiêu đề vô hình (còn sót `color: transparent` từ lần bỏ chữ gradient).
- **Trí nhớ, Chim vượt ải**: sao, tim, cúp là icon phẳng thay emoji.
- **Màn "Đang kiểm tra đăng nhập"** của mọi trang thầy cô: ảnh động thuyền kayak (120 KB, nền trắng răng cưa) thay bằng hình màn hình máy tính phẳng tự vẽ (`img/guard-loading.svg`, khoảng 1 KB). Ảnh 404 khi bị từ chối giữ nguyên. Muốn dùng lại ảnh cũ: đổi `img/guard-loading.svg` thành `img/anim/loading.webp` trong `js/auth-guard.js`.
- Gọi Tên: câu giới thiệu bỏ "trúng thưởng!". Thi đua: khung tạo lớp canh giữa.
- **App 2.0 (`web/` → `app/`, đã build lại)**:
  - Ô số liệu (`StatCard`, dùng ở 50 chỗ: Tổng quan lớp, Điều phối, Quản trị, Góc học tập, Thành tích...) bỏ ô icon màu to bên phải, chỉ còn vạch màu mảnh bên trái và icon nhỏ cạnh nhãn. Con số là thứ nổi nhất.
  - Khu vui chơi: lưới thẻ có ô icon đổi thành danh sách kẻ dòng, mỗi game 1 hàng (tên, mô tả, nhãn kỹ năng, số lượt, "Chơi").
  - 59 câu hiển thị dùng " — " để nối ý được viết lại thành câu ngắn ("Chưa đúng. Thử phương án khác."...). Chú thích trong code giữ nguyên.
- Màn chờ đăng nhập bỏ 3 chấm nhảy (hình đã có thanh tải). 7 trang thầy cô có nhãn vai trò dự phòng nên không bao giờ hiện "Tên · undefined". Danh mục trường báo lỗi quyền bằng tiếng Việt thay cho câu tiếng Anh của Firebase.
- Kiểm thử: thêm bộ e2e `minigames` (15 kiểm tra: Sổ tay từ Battle Quiz, không emoji hay "!" trong trận, thẻ nền đặc, Computer Simulator ở nền sáng, nút Chơi lại không bị che).


## 12/12/2026 — Đấu trường: cảm giác chơi game (nhấn nảy, chọn thẻ bật lên, chuyển màn, nhân vật chớp mắt)

0 Firebase, 0 Apps Script, 0 mạng. Thêm `css/arena-motion.css` (nạp ở `arena.html`), sửa 5 dòng trong `show()` của `js/arena/arena.js`. Không đổi luật chơi, cách tính điểm, câu hỏi, mã chế độ, đường dẫn. Hình vẫn phẳng (chọn "Phẳng + chuyển động game" thay cho ảnh mẫu 2.5D bóng bẩy).

- **Nhấn nút, thẻ, ô chọn**: lún xuống rồi nảy lại. Rê thẻ chế độ thì nổi lên và phóng nhẹ.
- **Chọn chế độ, chọn cảnh**: thẻ bật lên, vòng viền vàng loang ra 1 lần, dấu tick bật vào.
- **Chuyển màn** (sảnh, vào trận, kết quả): màn mới hiện dần, các khối trồi lên lần lượt trong 0,3 giây. Chỉ là class, không chặn bấm.
- **Nhân vật học sinh** chớp mắt, thỉnh thoảng vẫy tay khi đứng yên (mỗi bạn lệch nhịp, khoảng 11 giây mới vẫy 1 lần để không làm mất tập trung). Đúng thì nhảy, sai thì hoảng như cũ.
- Đã có sẵn và dùng lại, không viết thêm: âm thanh (game-sfx.js, có nút tắt tiếng), giấy màu và pháo hoa (game-fx.js, fx-party.js), máy yếu tự tắt nền động.
- Chỉ dùng transform và opacity. Máy đặt giảm chuyển động: tắt hết. Máy yếu hoặc đang dừng: nhân vật đứng yên.

## 12/12/2026 — Đấu trường: thẻ chế độ chơi kiểu bảng tên, vật trong cảnh có bóng đổ

0 Firebase, 0 Apps Script, 0 mạng. Vẫn mảng phẳng: không gradient, không bóng mờ, không phát sáng.

- **Thẻ chế độ chơi**: tranh lớn, viền vàng dưới tranh, dải tên xanh đậm chữ trắng, ô biểu tượng màu riêng cho từng chế độ (Tốc độ tím, Săn vàng cam, Câu cá xanh biển...). Rê chuột thẻ nhích lên, viền vàng; thẻ đang chọn có viền vàng đặc. Tiêu đề "Chế độ chơi" là băng rôn xanh có ô sao vàng. Màn thầy cô giữ kiểu cũ.
- **Vật trong cảnh có bóng đổ** phẳng dưới chân (nhà, cây, mâm cỗ, xe hoa, giá sách, trống, lâu đài cát, trâu, voi...) và vệt sáng trên lưng trâu, nên vật đứng trên đất có khối hơn.

## 12/12/2026 — Đấu trường: mỗi cảnh một điểm nhấn riêng, vẽ lại lân, chim Lạc, bồ câu

0 Firebase, 0 Apps Script, 0 mạng. Thêm 1 file hình `js/arena/arena-viet-parts-hoi.js` (SVG tự vẽ, mảng phẳng, không gradient), nạp ở `arena.html`. Dữ liệu 26 cảnh, cách chọn, nhớ lựa chọn giữ nguyên.

- **Bỏ trùng lặp giữa các cảnh** (trước đây nhiều cảnh dùng chung một hình ở giữa):
  - Tết: nhà ba gian có câu đối đỏ, đèn lồng hiên, chậu quất (thay đình làng, bỏ lân đứng).
  - Trung thu: mâm cỗ có đèn kéo quân, bánh nướng, bưởi, đèn cá chép (thay đình làng và lân).
  - Ngày của bà, của mẹ: xe đạp chở hoa (thay đình làng). Đình làng giờ chỉ còn ở Làng quê.
  - Đống Đa: thành, cờ hội và hoa đào, không còn voi (voi chiến để riêng cho Hai Bà Trưng).
  - Quân đội: lán trong rừng, cờ đỏ sao vàng (không còn cột cờ và xe thồ trùng Quốc khánh, Điện Biên Phủ).
  - Quốc khánh: chuyển sang ban ngày, cờ và bóng bay (pháo hoa đêm để riêng cho Năm mới).
  - Sách: giá sách lớn (Khuê Văn Các để riêng cho Nhà giáo). Đội: trống Đội và cờ Đội (nhà sàn để riêng cho Sinh nhật Bác, lều để riêng cho Đoàn).
  - Thiếu nhi: cầu trượt, xích đu, đu quay (không còn lều). Hè: lâu đài cát, thuyền thúng (hải đăng để riêng cho Biển đảo). Giáng sinh: quà thay dãy phố cổ.
- **Vẽ lại hình nhân vật**:
  - Lân: mắt to có mí, gương và sừng trên trán, miệng đủ răng, râu và mày lông trắng, thân vảy vàng, viền lông, 2 người múa.
  - Chim Lạc: màu đồng, vòng tròn đồng tâm như hoa văn trống đồng, mào và lông đuôi dài. Bồ câu: cánh có lớp lông, ngậm cành ô liu.
- **26 dịp, 26 hình chạy ngang khác nhau** (lúc gay cấn và lúc kết trận): Làng quê có chú bé đội nón lá thổi sáo trên lưng trâu, Trung thu có đèn cá chép, Quốc khánh có cờ Tổ quốc tung bay, Đống Đa có cành đào bay, Quân đội có chim én, Biển đảo có cá heo nhảy sóng, Năm mới có đèn trời, Sách có cuốn sách vỗ trang, Đội có khăn quàng đỏ, Sinh nhật Bác có cò trắng, Thiếu nhi có chong chóng quay, Chuyển đổi số có lá thư có cánh. Cánh chim, trang sách tự vỗ, chong chóng tự quay.

## 12/12/2026 — Đấu trường: rồng chầu ngọc, hoa và đèn theo dịp lúc kết trận

0 Firebase, 0 Apps Script, 0 mạng, không thêm file hay thư viện. Tranh vẫn là SVG tự vẽ, mảng phẳng có viền, không gradient, không phát sáng.

- **Vẽ lại con rồng** theo kiểu rồng thời Lý: thân uốn khúc nhỏ dần về đuôi, vảy, bụng sáng có ngấn, vây lưng hình lửa, 4 chân 3 móng, sừng, bờm, mày xếch, râu dài, miệng có nanh. Trước miệng có **hạt ngọc** quầng lửa (rồng chầu ngọc).
- **Rồng cử động**: lượn chậm, đầu gật nhẹ, chân bơi, đuôi vẫy, râu bay, ngọc xoay. Lúc về nhất, rồng **bay vút lên** từ giữa màn hình lên góc trên (ý Thăng Long), có 2 đám mây cuộn đi cùng. Cỡ rồng theo bề rộng màn hình, điện thoại vẫn thấy rõ.
- **Hiệu ứng theo dịp lúc kết trận**: hoa đào, hoa mai rơi ngày Tết; lá, sao ở làng quê và các dịp khác; đèn lồng bay lên dịp Tết và Trung thu; đèn trời dịp Năm mới, Giáng sinh, Quốc khánh. Hình chạy dưới của chủ đề (lân, voi, ghe ngo...) giờ có cả khi về nhất.
- Hạng 2, 3: hình chủ đề và ít hoa hơn. Máy đặt giảm chuyển động hoặc đang ẩn tab: không có gì chạy. Mọi hình tự gỡ sau 10 giây, chỉ dùng transform nên không vẽ lại trang phía sau.

## 12/12/2026 — Đấu trường: bảng chọn cảnh kiểu sân đình

0 Firebase, 0 Apps Script, 0 mạng, không thêm file hay thư viện: chỉ đổi cách trình bày. Dữ liệu 26 cảnh, cách chọn, nhớ lựa chọn và phòng cả lớp giữ nguyên.

- Đầu bảng là **cổng đình**: dải son đỏ, mái ngói có hai đầu đao, viền vàng. Nền bảng là **sân gạch bát tràng** (ô kẻ mảnh). Tất cả là mảng phẳng tự vẽ, không gradient loang, không phát sáng.
- **Mỗi nhóm một màu và biểu tượng**: Lễ, Tết đỏ (đèn lồng), Trong năm học xanh dương (sách), Hội làng, hội vùng xanh lá (mái đình), Lịch sử Việt Nam nâu (trống đồng). Hàng nút nhóm dính dưới cổng, bấm là cuộn tới nhóm đó.
- **Thẻ cảnh**: ảnh lớn hơn, dải tên có vạch màu nhóm. Rê chuột thì thẻ nhích lên, viền đổi màu nhóm, ảnh phóng nhẹ. Cảnh đang dùng có viền đặc màu nhóm và dải "Đang dùng".
- "Theo lịch" thành thẻ ngang ở đầu bảng (ảnh trái, chữ phải), gọn trên cả điện thoại.
- **Tranh nạp dần** khi cuộn tới (lúc mở chỉ vẽ khoảng 10 trên 27 tranh, đỡ giật máy phòng tin); trong lúc chờ ô ảnh có nền vạch đứng yên. Bảng mở ra có hiệu ứng trượt nhẹ 0,18 giây; máy đặt giảm chuyển động thì không có hiệu ứng.
- Điện thoại: thẻ 2 cột, hàng nút nhóm cuộn ngang. Nền tối có bộ màu riêng.
- Kiểm thử: bộ e2e `arena-viet` thêm phép kiểm 4 nhóm 4 màu, mái đình, tranh nạp dần, nút nhóm cuộn tới đúng nhóm.

## 12/12/2026 — Trang chủ tinh gọn: câu nhắc theo bước, vừa một màn phòng máy, menu thầy cô dễ tìm

0 Firebase, 0 Apps Script, 0 mạng: chỉ đổi CSS và dòng chữ trên máy. Không thêm file. Không cần deploy gì thêm.

- **Nút Bắt đầu khi chưa đủ thông tin**: là nút đặc màu nhạt (trước là ô viền đứt trống, dễ tưởng chỗ trống). Dòng nhắc dưới nút nói rõ bước còn thiếu: "Bước 1: chọn Lớp của em", "Bước 2: chọn bài luyện tập", "Bước 3: tick ô cam kết…". Dòng nhắc màu cam (nền tối: vàng cam) để nổi lên như việc cần làm. Đủ thông tin thì dòng nhắc ẩn đi, nút thành màu xanh đặc (bỏ câu "Cố lên nhé!"). Nút khoá ở nền tối sáng hơn nền thẻ một chút.
- Bài học khoá nút Kiểm tra: dòng dưới nói lý do và cách làm ("Bài học chỉ làm Ôn luyện. Muốn tính giờ, chọn Ôn tập hoặc Kiểm tra ở bước 2."), thay cho "Bài học không tính giờ." lặp lại chữ trong nút Ôn luyện.
- Bỏ cành cây nhỏ ở góc phải tiêu đề: mùa, buổi, thời tiết đã hiện trong khung tranh Sân trường.
- **Máy phòng tin 1366×768** (trình duyệt còn khoảng 650 px): cả 3 bước, Sân trường và 4 lối tắt vừa một màn, không phải cuộn, kể cả khi lớp có 13 ô lớp. Chỉ bớt khoảng trống; cỡ chữ và vùng bấm giữ nguyên. Màn cao hơn không đổi.
- **Dành cho thầy cô** ở thanh trái: mỗi lối có biểu tượng, cả nhóm có nền nhạt riêng khi mở nên tách hẳn khỏi phần học sinh. Nhãn ngắn lại cho vừa một dòng: "Trang quản lý", "Gom kết quả gửi về" (chú thích khi rê chuột vẫn đầy đủ).
- Điện thoại: "EduQuiz IC3" một dòng, nút "Dành cho thầy cô" không còn đè lên tên trang.

## 12/12/2026 — Màn kết quả kiểu phiếu điểm, khung tranh sân trường ở trang chủ, sửa đèn sân buổi tối

0 Firebase, 0 Apps Script, 0 mạng: chỉ đổi cách vẽ và thứ tự nút trên máy. Thêm 1 file nhỏ css/result-flat.css (khoảng 2 KB nén). Không cần deploy gì thêm.

- **Màn kết quả** xếp theo việc em cần làm: vòng điểm bên trái, bên phải là câu nhận xét, một dòng "0 Đúng | 1 Sai | 2 Bỏ qua" (thay 3 thẻ số), thanh tỉ lệ và dòng "Bài làm hợp lệ". Ngay dưới là **Làm tiếp**: Ôn bằng thẻ ghi nhớ, Luyện lại câu sai, Làm lại / Chọn bài khác. Trước đây 7 nút cùng cỡ xếp chồng, hai nút trò chơi đứng trước, nút chính nằm cuối trang (bài 50 câu phải cuộn qua cả danh sách mới thấy).
- Mỗi nút có tên và dòng phụ ("2 câu, không tính điểm"), không còn chữ rơi lẻ thành cột. Hành trình IC3, Giải lao, Lịch sử bài làm, Nộp bằng mã hoặc file gom vào nhóm **Thêm**, dạng dòng phẳng có ô biểu tượng màu như hàng "Công cụ hỗ trợ" ở trang chủ. Cùng màu nền, viền, nút chính với trang chủ (trước là xanh chàm riêng).
- Màu vòng điểm theo màu biển phòng: xanh lá từ 90%, xanh dương từ 70%, vàng từ 50%, đỏ dưới 50%.
- Hộp **+XP** sau bài và sau trò chơi: phiếu sáng, viền mảnh, vạch vàng bên trái, thay nền tím than chữ vàng và bóng lớn. Điện thoại gọn hơn, không che nửa màn kết quả. Bỏ dấu "!" ở "Cấp tối đa".
- **Trang chủ, dải Sân trường**: thay mặt em 40px bằng khung tranh nhỏ của chính sân trường: dãy lớp với 4 biển phòng đúng màu (Lớp học đỏ, Phòng Tin học xanh dương, Thư viện xanh lá, Truyền thống tím), trời, cây và trang trí đổi theo mùa, buổi, thời tiết, dịp lễ như trong Đấu trường. Phòng cần đến có viền và mũi tên vàng, em đứng cạnh cửa phòng đó. Điện thoại: khung trải hết chiều ngang.
- **Sửa lỗi** Sân trường buổi tối: ô đèn vàng ở tầng trệt lệch khỏi cửa sổ, che bảng đen, máy tính, giá sách. Nay đèn phủ đúng ô kính (vẫn thấy đồ bên trong) và hắt vệt sáng xuống sân. Đèn căn-tin ở cổng trường cũng lệch 16 px, đã sửa.
- Kiểm thử: bộ e2e `lam-bai` thêm màn kết quả (Làm tiếp nằm trên danh sách câu, nút gọn, không tràn ngang, sáng và tối, 1366 và 375 px); bộ `arena-san` kiểm em đứng cạnh đúng phòng cần đến trong khung tranh trang chủ.

## 12/12/2026 — Sân trường theo mùa, thời tiết, giờ trong ngày; sửa lỗi em đi ra ngoài sân

0 Firebase, 0 Apps Script, 0 mạng. Thời tiết KHÔNG lấy từ dịch vụ ngoài (không tốn quota, chạy khi mất mạng, không hỏi vị trí học sinh): mỗi ngày một kiểu theo mùa, mọi máy cùng ngày thấy giống nhau. Thêm 1 file nhỏ js/season-core.js (khoảng 2 KB nén), nạp ở arena.html và index.html.

- **Sửa lỗi** em bị vẽ ở góc trái trên mái nhà. Nguyên nhân: khung hình đầu tiên có thể đến sớm hơn lúc bắt đầu đi, thời gian bị âm; nếu lúc đó em đã đứng đúng đích thì phép tính thành 0/0. Nay thời gian không bao giờ âm, mỗi bước đi đều giữ em trong sân, và có chốt chặn cuối đưa em về giữa sân nếu vị trí hỏng.
- **Bốn mùa**: lá phượng xanh mùa xuân, đỏ rực mùa hè; bàng chuyển vàng mùa thu, đỏ mùa đông. Mặt đất có cánh hoa đào (xuân), cánh phượng (hè), lá vàng (thu), lá bàng khô (đông).
- **Giờ trong ngày**: buổi sáng mặt trời bên trái, buổi trưa giữa trời, buổi chiều nắng vàng. Buổi tối trời đêm có sao và trăng, các phòng học sáng đèn, người trong sân tối theo.
- **Thời tiết**: nắng, nhiều mây, mưa rào (mây xám, vũng nước, hạt mưa), mưa phùn, gió heo may (lá bay). Hạt mưa và lá rơi chạy vài chục giây rồi dừng. Máy đặt giảm chuyển động thì không có hạt.
- **Dịp của trường**: Tết (đèn lồng, chậu mai đào, băng rôn "CHÚC MỪNG NĂM MỚI"), Khai giảng (cờ dây, "CHÀO MỪNG NĂM HỌC MỚI"), Trung thu (đèn ông sao, trăng tròn), 20/11 (băng rôn, chậu hoa). Cổng trường cũng trang trí theo.
- Góc trên phải sân có nhãn nhỏ "Mùa thu · Buổi chiều · Gió heo may". Bác bảo vệ chào theo buổi và thời tiết ("Trời mưa, cháu nhớ mang áo mưa").
- **Trang chủ**: khi chưa chọn tên, dòng dưới tiêu đề là lời chào theo buổi. Cạnh tiêu đề có cành cây nhỏ đổi theo mùa, kèm mặt trời, trăng hoặc mây mưa.
- Xem trước một cảnh bất kỳ: thêm `?canh=thu,toi,mua,trungthu` vào địa chỉ arena.html hoặc index.html.
- Kiểm thử: js/__tests__/season-core.test.js (mùa, buổi, thời tiết ổn định theo ngày, dịp lễ, mọi cảnh vẽ được, không gradient). Bộ e2e arena-san thêm: cảnh qua ?canh=, hạt không chạy mãi, em không ra ngoài sân kể cả khi vị trí hỏng.

## 12/12/2026 — Rà soát vẻ "mẫu AI" toàn dự án: CSS, biểu đồ, emoji

0 Firebase, 0 Apps Script: chỉ đổi CSS và cách vẽ trên máy. Dữ liệu bộ đề (emoji, màu bìa) giữ nguyên nên link chia sẻ cũ vẫn mở được.

- Công cụ mới **scripts/check-ai-look.js** đọc cả 52 tệp CSS, chặn gradient loang màu và bóng phát sáng. Dải cắt thẳng, vạch đứt, sọc kẻ vẫn cho qua. Nay báo sạch.
- Đã quét lúc chạy cả 31 trang (sáng và tối), tính luôn hộp thoại và phần đang ẩn: không còn gradient loang nào hiện ra.
- Nút sáng/tối kiểu nổi khối (bóng 3D, mặt trời vẽ bằng gradient) trên 19 trang (đăng nhập, quản trị, giáo viên, trò chơi, giá sách đề) nay là ô vuông phẳng, hình nét đơn, giống trang chủ.
- Bỏ đốm màu loang ở nền trang đăng nhập và nền cũ của trang chủ. Thanh chọn và nút ở trang đăng nhập bỏ dải ba màu loang, còn một màu. Giá sách đề bỏ lớp phủ tối mờ và bóng lớn.
- Nền các trò chơi lẻ (đấu trí, thám tử mạng, chim vượt ải, trí nhớ, phòng thủ) và thanh tiến độ, thanh máu: một màu phẳng thay cho loang.
- Đấu trường và Gọi tên: bỏ vệt sáng quét ngang, viền tối mờ quanh sân, viền đỏ nhấp nháy theo nhịp tim (nay là viền đỏ đứng yên), tia sáng khi trúng đích (nay là vòng tròn phẳng). Bỏ vầng tia sáng xoay mãi phía sau người được gọi tên.
- Biểu đồ báo cáo (ic3-dashboard, điều phối): tắt hiệu ứng giả 3D (cột hình khối, bánh có độ dày, bóng đổ). Vùng tô của biểu đồ xu hướng là một màu. Muốn bật lại: đặt `window.EDU_CHARTS_3D = true` trước khi nạp js/charts-3d.js.
- Biểu tượng bìa bộ đề tự soạn: vẽ bằng biểu tượng nét phẳng thay cho emoji màu.
- Emoji còn lại trong chữ (thông báo trò chơi, trang quản trị, Gọi tên…) vẽ dạng nét một màu theo màu chữ (`font-variant-emoji: text !important` cho mọi phần tử, vì nút và tiêu đề khai báo font gộp sẽ đặt lại giá trị này). Đã đo lúc chạy trên 28 trang: mọi phần tử có chữ đều nhận. Đấu trường vẫn dùng bộ hình tự vẽ riêng như trước.
- CSS viết trong JS: thanh kinh nghiệm và dải tiêu đề giờ nghỉ chơi game thành một màu, hiệu ứng lóe viền màn hình khi trả lời đúng/sai thành viền phẳng, bỏ style vầng tia sáng.
- scripts/check-ai-look.js nay kiểm cả 3 thứ: 52 tệp CSS, 216 tệp JS (chuỗi style chèn lúc chạy) và mọi trang HTML phải vẽ emoji phẳng. Bộ e2e `pages` thêm phép đo emoji lúc chạy cho từng trang.
- Sửa unit test grading-guard (thiếu hàm giả `document.getElementById` mà mã nộp bài có dùng): `node --test js/` nay đạt 76/76.

## 12/12/2026 — Trang chủ gọn hơn, nút nói rõ việc cần làm

0 Firebase, 0 Apps Script: chỉ đổi CSS và dòng chữ trên máy học sinh, đọc số liệu đã có trên máy (Sổ tay câu sai, chuỗi ngày, bài đang chọn). Không thêm file, không cần deploy gì thêm.

- Khung "Công cụ hỗ trợ" thành một khung phẳng duy nhất: hàng trên Sân trường, hàng dưới 4 lối đi tiếp, ngăn bằng đường kẻ mảnh. Bỏ nền be và viền dày dưới dải Sân trường, bỏ ô viền quanh từng nút (trước là ô lồng trong khung).
- Dòng chữ nhỏ dưới mỗi nút nói việc cần làm ngay: **Góc học tập** báo "N câu đến hạn ôn" (chữ cam) thay cho huy hiệu số; **Thử thách hôm nay** báo "chuỗi N ngày" thay cho ô lửa; **Đấu trường** báo bài đang chọn ("Luyện Bài 18").
- Nút **Thêm** cùng kiểu với ba nút kia ("Ngày thi, tải về máy"). Ngăn Thêm mở ra là các dòng phẳng; nút sửa ngày thi hiện lại hình cây bút (trước là ô trống).
- Điện thoại: các lối đi tiếp thành danh sách một cột, mỗi dòng có dấu › ở cuối, cao đủ để bấm.
- Đấu trường: cửa phòng cần đến sáng lên vài nhịp rồi đứng yên, không nhấp nháy mãi (đỡ tốn máy phòng tin). Công cụ rà soát giao diện (tests/e2e/ui-audit.mjs) nay sạch trên cả 30 trang: 0 gradient, 0 phát sáng, 0 emoji, 0 hiệu ứng chạy mãi.

## 12/12/2026 — Trang chủ nối với Sân trường

0 Firebase, 0 Apps Script: trang chủ chỉ đọc hồ sơ Đấu trường đã có trên máy (localStorage). Trang chủ tải thêm 2 file nhỏ của Đấu trường (khoảng 10 KB nén) để vẽ nhân vật. Không cần deploy gì thêm.

- Hàng "Công cụ hỗ trợ" ở trang chủ mở đầu bằng dải **Sân trường**: nhân vật của em (cùng bộ đồ trong Tủ đồ) và dòng "Việc của em" giống hệt trong Đấu trường. Bấm vào là vào sân.
- Các nút đi tiếp mang biển giống phòng trong sân: **Đấu trường** biển xanh dương như Phòng Tin học (mở thẳng bài đang chọn), **Góc học tập** biển xanh lá như Thư viện (Sổ tay câu sai, lộ trình; Thư viện trong sân cũng mở vào đây), **Thử thách hôm nay** biển vàng. Mỗi nút có dòng nhỏ nói rõ bấm vào để làm gì. Bỏ biểu tượng cúp.
- Ba khung chính dùng cùng kiểu biển phòng: **Thông tin học sinh** biển đỏ như Lớp học, **Nội dung bài** biển xanh lá như Thư viện, **Cách làm bài** biển xanh dương như Phòng Tin học. Bỏ số thứ tự trong vòng tròn.
- Khung em cần làm tiếp sáng nhẹ màu vàng và có dấu "Làm bước này", giống cửa phòng cần đến trong sân. Bước đã làm hiện chữ "Xong".
- Điện thoại: các nút xếp 2 cột cho dễ bấm.


## 12/12/2026 — Sân trường dẫn đường: phòng chức năng, thầy cô hướng dẫn, mở phòng dần

0 Firebase, 0 Apps Script: tiến trình tính từ số trận đã lưu trên máy em, thêm vài trường nhỏ vào hồ sơ biệt danh (phòng đã ghé, nhiệm vụ đã nhắc). Trang Đấu trường nặng thêm khoảng 9 KB, không thêm file. Không cần deploy gì thêm.

- Mở Đấu trường là vào thẳng **Sân trường**. Bỏ các thẻ Học sinh / Giáo viên / Chơi một mình và Sân trường / Hành trình IC3 / Đấu tự do; bỏ nút Tủ đồ, Linh vật ở sân (đã có chỗ trong cổng trường). Phòng nào cũng có nút "Về sân trường".
- Dãy lớp có 4 phòng, mỗi phòng một biển tên lớn, biểu tượng và màu riêng: **Lớp học** (đỏ, vào phòng cả lớp bằng mã), **Phòng Tin học** (xanh dương, luyện theo bài), **Thư viện** (xanh lá, Sổ tay câu sai), **Phòng Truyền thống** (tím, Hành trình IC3). Thêm **Bảng tin** (lịch và sổ tem). Cửa phòng nào chỉ mở đúng nội dung phòng đó.
- **Mở dần**: em mới chỉ có Lớp học và Phòng Tin học. Thư viện mở sau 1 trận, Phòng Truyền thống sau 2 trận, Bảng tin sau 3 trận. Em đã chơi từ trước thì các phòng mở sẵn.
- **Nhiệm vụ**: cô Tổng phụ trách (trong sân) hoặc bác bảo vệ (ở cổng) nhắc việc một lần khi có việc mới. Phòng cần đến sáng nhẹ, có dấu "Đến đây" và vạch chấm vàng từ chân em tới cửa. Dòng "Việc của em" dưới tranh có nút "Đưa em tới".
- **Vào nhầm phòng**: thầy cô của phòng đó giải thích lịch sự phòng này để làm gì, chỉ đường tới đúng phòng, không trừ xu hay điểm. Phòng đã mở thì em vẫn được vào nếu muốn.
- Thêm 8 người lớn (cô chủ nhiệm, thầy Tin học, cô Tổng phụ trách, cô thủ thư, thầy Phòng Truyền thống, bác bảo vệ, cô bán bánh mì, cô căn-tin) và thêm các bạn. Bấm vào ai thì em đi tới hỏi chuyện. Mọi người đứng yên, chỉ em di chuyển khi em bấm.
- Sửa lỗi: sân được vẽ lúc đang ẩn rồi mới hiện thì em có thể bị vẽ lệch ra góc trên, ra ngoài sân. Lời nói luôn nằm trọn trong khung tranh, cả trên điện thoại.


## 12/12/2026 — Đấu trường: sân trường đi lại được, nhân vật của em, Tủ đồ

0 Firebase, 0 Apps Script. Đồ và xu lưu trên máy em theo biệt danh. Phòng cả lớp gửi thêm một chuỗi ngắn (bộ đồ) qua kết nối thẳng giữa các máy; máy chưa tải bản mới vẫn vào phòng được. Trang Đấu trường nặng thêm khoảng 24 KB (5 file). Không cần deploy gì thêm.

Chơi một mình
- Tab "Chơi một mình" mở ở **Sân trường**: em bấm vào chỗ muốn tới (hoặc dùng phím mũi tên) để mở Tủ đồ, căn-tin mở hộp Linh vật, bản đồ Hành trình IC3, phòng Tin học vào đấu, bảng tin lịch và sổ tem, thư viện mở Sổ tay câu sai. Hành trình IC3 và Đấu tự do vẫn có tab riêng như cũ.
- **Nhân vật của em**: mỗi biệt danh có một bạn học sinh riêng, đứng trên sân đấu, trong bảng điểm và trên bục. Em nào đang dùng Linh vật thì giữ nguyên Linh vật.
- **Tủ đồ**: 40 món (tóc, màu da, quần áo, đội đầu, kính, cầm tay). 20 món có sẵn, 20 món đổi bằng xu từ câu trả lời đúng; ướm thử trước khi mua.
- **Bạn đố em**: bạn trong sân đố một câu ngắn lấy từ bộ câu em đang chọn. Đúng được 2 xu, tối đa 5 câu mỗi ngày. Câu sai ghi vào Sổ tay câu sai.
- Lúc em đọc câu hỏi, cảnh nền và nhân vật đứng yên; chốt đáp án xong mới động lại.

Phòng cả lớp
- Sảnh trên màn chiếu: các em vào phòng đứng trong sân trường kèm tên. Nút "Xem danh sách" đổi về danh sách tên; lớp trên 48 em tự dùng danh sách. Bấm vào bạn nào vẫn sửa tên hoặc mời ra được.
- Máy học sinh: em đổi đồ trong lúc chờ, màn chiếu đổi theo.

Sảnh làm bài
- Sửa lỗi: bấm "Làm bài này" ở Lộ trình (hoặc "Ôn ngay") mở sảnh nhưng ô bài nhảy về bài theo lịch hôm nay. Giờ giữ đúng bài em vừa bấm.


## 11/12/2026 — Đấu trường vẽ lại hình và chuyển động, trang làm bài kiểu phẳng

0 Firebase, 0 Apps Script: chỉ đổi cách vẽ, phòng cả lớp vẫn gửi đúng tin nhắn cũ (máy chưa tải bản mới vẫn vào phòng được). Trang Đấu trường nặng thêm khoảng 33 KB. Không cần deploy gì thêm.

Đấu trường
- 72 Linh vật và 8 bạn máy có hình vẽ riêng thay cho emoji của Windows; chớp mắt, vẫy tay, chạy trên sân đấu. Con chưa có hiện thành bóng xám.
- Mở hộp: hộp rơi xuống, rung, bật nắp, Linh vật nhảy ra thành bóng đen rồi lên màu. Độ hiếm càng cao càng hồi hộp lâu hơn.
- Dải chữ giữa trận quét ngang màn hình, Linh vật của em chạy theo. Bục nhận giải có Linh vật đứng thật trên bục.
- Thẻ bài: lưng vẽ ngôi sao và vành răng cưa kiểu mặt trống đồng. Bỏ bóng khối, viên thuốc, vòng tròn còn sót.
- Vật phẩm (50:50, Thêm giờ) lên hàng trên cùng, không đẩy câu hỏi xuống. Pháo hoa và hình bay cuối trận giảm còn một nửa.
- Bảng chọn cảnh không còn ô lẻ một mình một hàng; thanh cuộn theo màu nền.

Trang làm bài và trang chủ
- Sửa lỗi: bật "Chữ to" ở nền sáng thì đáp án em vừa chọn bị chữ trắng trên nền trắng, không đọc được.
- Trang làm bài cùng kiểu với trang chủ: bỏ chấm bi, bóng khối, nút viên thuốc, chữ cái trong vòng tròn. Ba số đếm Đã làm, Đánh dấu, Chưa làm không tràn ô nữa.
- Mẹo phím tắt nằm sát thanh nút, không che đề bài.
- Nền tối: thanh cuộn tối theo, hết thanh cuộn ngang ở cột trái trang chủ. Nút sáng/tối là hình mặt trời, trăng khuyết nét đơn.

## 11/12/2026 — Đấu trường: 4 dạng câu không phải trắc nghiệm

0 Firebase, 0 Apps Script: câu mới đổi từ ngân hàng sẵn có ngay trên máy, trong phòng cả lớp chỉ thêm vài trường vào tin nhắn đã gửi. Không cần deploy gì thêm.

- Vuốt thẻ: kéo từng thẻ sang trái hoặc phải (Đúng/Sai, Có/Không) hay bấm vào nhóm; dùng được chuột, ngón tay, phím mũi tên. Làm từ câu Đúng/Sai, phân loại, chọn từ danh sách (khoảng 240 câu).
- Ghép chữ: xếp chữ cái thành thuật ngữ hoặc bấm đúng phím tắt, gõ bằng bàn phím cũng được (khoảng 280 câu). Câu phải nhìn phương án mới trả lời được thì vẫn để trắc nghiệm.
- Bấm vào hình: cắm ghim lên ảnh chụp màn hình (36 câu). Trong phòng, màn chiếu hiện ghim của cả lớp khi chốt.
- Điền từ: đưa từ vào chỗ trống trong đoạn văn (ngân hàng mới có khoảng 7 câu không trùng).
- Một trận xen kẽ các dạng, trắc nghiệm chiếm dưới một nửa, không có 2 câu liền cùng dạng khi còn dạng khác. Muốn chỉ trắc nghiệm thì tắt các dạng kia ở phần cài đặt trận. Máy từng lưu "tất cả dạng" tự có dạng mới.
- Câu nhiều bước được thêm 40 đến 60% thời gian. Làm đúng một phần thì báo đúng mấy ý, tô chỗ sai; câu vẫn tính là sai.
- Phòng cả lớp và Bảng điểm chơi được cả 4 dạng; màn chiếu ghi số em đúng ở từng ý. Máy học sinh không nhận đáp án trước khi chốt.
- Ghép đôi có dây nối hai vế. Câu "Thử thách tốc độ" chỉ ra ở câu trắc nghiệm.
- Trong sân có lá tre, cánh đào, cánh mai, hoa phượng, tuyết, đom đóm bay theo chủ đề.
- Máy yếu: hai giây đầu trận tự đo, dưới 24 khung hình/giây thì nền đứng yên, nhân vật vẫn động.
- Màn thấp 650–760px: câu có hình, đoạn văn hoặc đề dài thì tạm cất dải sân; hình tự co để nút Chốt luôn nhìn thấy.

## 11/12/2026 — Đấu trường: sự kiện trong năm, sổ tem, câu đố lịch sử

0 Firebase, 0 Apps Script. Tem, câu đố và xu lưu trên máy theo biệt danh như xu hiện nay, không gửi đi đâu. Không cần deploy gì thêm.

- Thêm 11 cảnh, tổng cộng 26: Năm mới dương lịch, Ngày của bà, của mẹ (8/3 và 20/10), thành lập Đoàn 26/3, Sách và Văn hoá đọc 21/4,
  thành lập Đội 15/5, Sinh nhật Bác Hồ 19/5, Quốc tế Thiếu nhi 1/6, Nghỉ hè, Khai giảng 5/9, Chuyển đổi số 10/10, Giáng sinh.
- Dưới tranh có 1 dòng cho biết đang là dịp gì, hoặc còn mấy ngày tới dịp kế tiếp.
- "Lịch và sổ tem": các dịp trong 12 tháng tới xếp theo tháng, ngày âm lịch đã đổi sang dương. Thầy cô chỉ thấy phần lịch.
- Sổ tem: trả lời đúng 20 câu trong một dịp thì nhận tem của dịp đó và 20 xu, chơi một mình hay trong phòng của lớp đều tính. Mỗi năm 1 tem.
- Câu đố: mỗi cảnh 1 câu về lịch sử, phong tục, đúng được 5 xu. Trả lời xong mới hiện đoạn kể; sai thì ngày mai làm lại.
- Thông báo dài trên điện thoại không còn bị bo tròn thành hình quả trứng.
- Muốn sửa ngày, đoạn kể, câu đố: `THEMES` trong `js/arena/arena-viet-core.js`.

## 11/12/2026 — Đấu trường: cảnh Việt Nam theo lễ, hội, lịch sử

0 Firebase, 0 Apps Script, không tải ảnh: mọi hình là SVG tự vẽ trong `js/arena/arena-viet-*.js`. Phòng cả lớp gửi thêm
vài byte tên cảnh trong tin nhắn sảnh đã có sẵn, không thêm lượt đọc hay ghi. Không cần deploy gì thêm.

- 15 cảnh. Lễ, Tết: Tết Nguyên đán, Trung thu, Quốc khánh, Nhà giáo Việt Nam, Giỗ Tổ Hùng Vương. Hội: Làng quê, Hội Gióng,
  đua ghe ngo. Lịch sử: Hai Bà Trưng, Bạch Đằng 938, Ngọc Hồi và Đống Đa, Điện Biên Phủ, Ngày Thống nhất, Quân đội Nhân dân, Biển đảo.
- Cảnh tự đổi theo ngày (có tính âm lịch), ngày thường là Làng quê. Bấm "Đổi cảnh" để chọn tay, nhớ trên máy đó.
  Mỗi cảnh kèm 1, 2 câu chuyện lịch sử ngắn.
- 12 chế độ đều có nền mới: sân đình, cổng làng, ao sen, Ngọ Môn, phố cổ Hội An, ruộng bậc thang, đảo có hải đăng, đêm rằm
  có chú Cuội, phòng máy có mặt trống đồng, sân vận động cờ đỏ sao vàng.
- Lúc gay cấn: trống hội đếm 3, 2, 1; voi trận, lân, ngựa sắt, ghe ngo chạy ngang sân khi đúng liền 3 câu, vượt lên dẫn đầu hoặc tới
  câu cuối; rồng bay khi đúng liền từ 5 câu. Về nhất thì rồng và đoàn rước đi qua màn hình.
- Phòng cả lớp: máy học sinh dùng cùng cảnh với máy thầy cô. Tranh trên màn chiếu nằm dưới danh sách tên, lớp đông thì tự ẩn.
- Máy yếu: cử động chạy theo bậc, tranh tĩnh chỉ vẽ 1 lần. Máy đặt "giảm chuyển động" thì không có hình chạy.
- Muốn sửa chuyện kể, ngày, tên cảnh: `THEMES` trong `js/arena/arena-viet-core.js`.

## 11/12/2026 — Đấu trường: các màn trước và sau trận cùng kiểu với Phòng cả lớp

0 Firebase, 0 Apps Script. Chỉ đổi giao diện và câu chữ (`css/arena-home.css`), không đổi luật chơi, không cần deploy gì thêm.

- Vào phòng: 2 ô to (họ tên, mã phòng) và 1 nút, vừa 1 màn 1366×650. Bỏ số trong vòng tròn và mặt cười mặc định.
- Giáo viên chưa đăng nhập: 1 tiêu đề, 1 nút đăng nhập. Bỏ biểu tượng khoá và 4 ô giới thiệu tính năng.
- Chọn chế độ: thẻ trắng, tranh ở trên, tên ở dưới, 6 thẻ 1 hàng. Nút "Vào trận" nằm gọn bên phải thanh dưới cùng.
- Hành trình IC3: danh hiệu và nhiệm vụ ngày thành dòng chữ. Chưa chọn Linh vật thì quân cờ là chữ cái đầu của tên.
- Linh vật: mỗi hộp 1 hàng kèm số đã có và nút mở. Ô chưa có để trống, không còn hàng loạt dấu "❔".
- Bốc thẻ bài và màn kết quả: phẳng, canh trái. Còn câu sai thì nút chính là "Luyện lại câu sai".
- Nền tối: sửa 2 chỗ khó đọc là đáp án đúng trong khung phản hồi và link Sổ tay ở màn kết quả.
- Câu chữ: bỏ khoảng 100 dấu gạch ngang dài trong lời nhắc của Đấu trường.

## 11/12/2026 — Đấu trường: làm lại màn Phòng cả lớp theo ảnh chụp ở phòng máy

Máy nối thẳng: 0 Firebase, 0 Apps Script. Đường dự phòng: mỗi lần bấm "+10 giây" hoặc sửa tên tốn khoảng 1 lượt ghi
và 1 lượt đọc cho mỗi em đang đi đường dự phòng. Không đổi luật, không cần deploy gì thêm.

**Màn chiếu và máy học sinh**
- Câu hỏi và kết quả vừa 1 màn 1366×768. Ô đáp án có dải chữ cái màu đặc và viền đậm, nhìn rõ trên màn LCD cũ.
- Sau mỗi câu, học sinh đọc lại được câu hỏi, đáp án đúng và ô mình đã chọn; em ngoài Top 5 vẫn thấy dòng của mình.
- Màn chiếu ghi số em đúng và phương án sai nhiều em chọn nhất. Tên em cần hỏi thăm để thu gọn, không hiện sẵn lên màn chiếu.
- Bỏ nút nổi "Toàn màn hình" che góc; nút này nằm trên thanh đầu trang.

**Việc thầy cô làm được thêm**
- Còn từ 6 em chưa trả lời trở xuống thì hiện tên các em đó.
- "+10 giây": cộng giờ cho câu đang hỏi, tối đa 60 giây mỗi câu. Đúng trong giờ cộng thêm được mức điểm thấp nhất của câu đúng.
- Bấm vào tên để sửa tên hoặc mời ra. Tên gõ toàn chữ thường hoặc toàn chữ hoa được viết hoa lại.
- Học sinh chọn đáp án bằng phím A–F.

**Trận một mình và trò trong Đấu trường**
- Trên màn thấp, ô chọn rương/phép và nút "Câu tiếp" luôn thấy, không phải cuộn.
- Bỏ emoji trang trí và câu hô khẩu hiệu ở phản hồi, kết quả, thẻ ôn, trò lúc chờ và mini-game. Linh vật và hình trong trò giữ nguyên.

## 10/12/2026 — KPI Hub hiểu thư mục KPI thật (DA_…/THANG 01–12)

0 Firebase, 0 Apps Script. Nối thư mục `KPI` một lần (Chrome, Edge trên máy tính).

- Tự nhận file KPI cá nhân ở ngoài và `DA_GVTH_<mã>_<tên>/THANG 01…12` bên trong. Lần đầu đọc hết, sau đó chỉ đọc file mới hoặc vừa sửa.
- **Kho minh chứng** cả năm: file nào đạt, thiếu, đặt nhầm tên, còn lộ dữ liệu người khác, hoặc số khác số mới nhất.
- **Tự tạo minh chứng** còn thiếu của tháng khi đã có file nguồn được xác nhận, ghi đúng vào `THANG mm`. Không ghi đè, không xoá; có ô tắt. Nút "Bù file còn thiếu" cho cả năm.
- **Làm trọn bộ** làm lại file chưa đạt (hỏi trước) và ghi bản KPI đã điền vào `DA DIEN`.
- Nối thêm được một thư mục nguồn chung (ví dụ thư mục Báo cáo KPI đồng bộ bằng OneDrive), chỉ đọc.
- Ảnh BM03 nhận cả `KPI_6.png` lẫn `KPI_6.pdf`.

File mới: `js/kpi-hub/kpi-folder.js`.

## 10/12/2026 — KPI Hub: thẻ Làm KPI tháng, tự động qua thư mục

0 Firebase, 0 Apps Script. Mở trang tốn nhiều nhất 1 lượt đọc hồ sơ đăng nhập, dùng lại 5–15 phút (`js/auth.js`).

- **Làm KPI tháng** (thẻ mở đầu): 6 bước tự nhận trạng thái từ số liệu, nói rõ còn thiếu gì. Sang tháng mới tự mở tháng vừa kết thúc.
- **Nối thư mục KPI** (Chrome, Edge trên máy tính): tự đọc file mới hoặc vừa sửa khi mở trang và khi quay lại trang. **Làm trọn bộ** ghi minh chứng và bản sao file KPI đã điền vào thư mục con `THANG mm`; hỏi trước khi ghi đè. Trình duyệt khác tải về .zip.
- **Kiểm tra bộ minh chứng**: đủ file, đúng tên, mở được, đúng tháng, chỉ hiện dữ liệu của mình.
- **Hạn nộp**: đặt ngày, tải lịch nhắc `.ics` cho Google Calendar, Outlook, điện thoại.
- **Chuẩn làm từng KPI**: lấy số ở đâu, cách điền, minh chứng, lỗi cần tránh, ngưỡng mất điểm.

File mới: `js/kpi-hub/guide-core.js`, `js/kpi-hub/kpi-guide.js`.

## 10/12/2026 — KPI Hub đọc và điền thẳng file KPI cá nhân (.xlsm)

0 Firebase, 0 Apps Script. Chọn file "Bảng KPI và báo cáo kết quả KPI cá nhân" cùng lúc với các file nguồn.

- Thẻ mới **Điểm KPI**: điểm từng tháng, điểm năm hiện có, dự kiến và cao nhất còn đạt được, tính theo đúng tỷ trọng, ngưỡng, trần và công thức trong file. Sửa cột Giả định để thử kết quả các tháng còn trống.
- **Cần soát lại trong file**: ô đến hạn chưa điền, thiếu minh chứng, link mở nhầm file KPI khác, link dùng trùng, số khác file nguồn, số CBQL ghi nhận khác.
- **Tải file KPI đã điền**: ghi số và link vào ô trống của tháng trong một bản sao. Macro, khoá trang, công thức giữ nguyên; ô đã có số không bị ghi đè.
- Link minh chứng tự suy từ địa chỉ thư mục SharePoint, hoặc dán tay từng KPI.
- Phòng Dự án: chọn nhiều file .xlsm để có bảng điểm từng người.

File mới: `js/kpi-hub/score-core.js`, `js/kpi-hub/kpi-score.js`.

## 10/12/2026 — KPI Hub: KPI cá nhân, Phòng Dự án, cải tiến, biểu mẫu, dạy học dự án + nhận xét học sinh

0 Firebase, 0 Apps Script (ngoài lượt đọc hồ sơ khi đăng nhập như mọi trang nhân sự). Dữ liệu ở localStorage `kpihub_v1:<uid>` trên từng máy, có nút Sao lưu/Khôi phục. Không có gì cần triển khai ngoài đẩy web.
File mới: `kpi-hub.html`, `css/kpi-hub.css`, `js/kpi-hub/*`, `js/teacher/student-comment-core.js`, `tests/e2e/suites/kpi.mjs`.

Giáo viên thấy (Trang quản lý → KPI Hub):
- **KPI của tôi**: chọn cùng lúc các file KPI tải từ SharePoint + ảnh BM03 → trang tự nhận loại, lọc tên mình, tính 10 KPI theo lịch điền (KPI 1, 5, 6, 8, 9 hàng tháng; KPI 2, 3 cuối quý; KPI 4, 7, 10 tháng 12). "Chép cột Txx-TH" để dán vào bảng KPI cá nhân; "Tải bộ minh chứng" ra thư mục THANG xx với KPI_1, 2, 5… đã lọc tên, ẩn cột và ẩn tháng đúng Hướng dẫn KPI. Ô nguồn trống báo "Còn thiếu", không tự thành 0 hay 100.
- **Phòng Dự án**: bảng cả phòng theo tháng và team, biểu đồ theo tháng, nêu người có lỗi, phàn nàn, chưa xác nhận hoặc thiếu tên ở một file. Xuất CSV.
- **Cải tiến**: ghi giải pháp theo năm học, căn cứ KPI 7 (chỉ đếm giải pháp đã triển khai và đã được phê duyệt), xuất báo cáo đóng góp + kế hoạch ra Word/PDF.
- **Biểu mẫu**: 5 mẫu có sẵn, mẫu tự soạn, hoặc nạp mẫu Word có ô `{{ho_ten}}`; nhớ thông tin cá nhân, lưu 50 đơn gần nhất. Nghỉ phép và Phiếu công tác vẫn ở Lịch giảng dạy.
- **Dạy học dự án**: 6 dự án mẫu theo chủ đề IC3, chia nhóm, mốc, chấm 4 tiêu chí, xuất kế hoạch Word.
- **Kết quả lớp của tôi → Nhận xét học sinh**: nháp nhận xét từng em từ điểm bài nộp (bài mạnh, bài cần ôn, tiến bộ, bỏ trống), sửa rồi chép sang Excel. Không gọi AI.

File KPI chứa tên nhân sự: không đưa vào repo (trang web công khai).

## 07/12/2026 — Nộp bài không còn bị chặn + bảng số câu hỏi dễ nhìn trên màn hình trường

0 Firebase, 0 Apps Script. Sửa `js/quiz-engine.js`, `css/quiz-play.css`, `sw.js` (v4→v5, xoá bản lưu cũ trên máy trường), `VERSION`.

Học sinh thấy:
- Bấm "Nộp bài" khi còn câu trống / câu nhiều đáp án chọn chưa đủ: hiện hộp thoại liệt kê số câu (chưa làm · làm dở · đánh dấu), bấm số câu để quay lại; hai nút rõ nghĩa "Quay lại xem" / "Nộp bài ngay". Không bao giờ chặn nộp bài.
- Bảng số câu hỏi: bỏ ô nền nhạt (dễ trắng bệch/mất số trên màn hình cũ, lóa). Đã làm = xanh đậm + ✓; làm dở = viền đứt cam + dấu !; đánh dấu = cờ vàng; đang xem = khung vàng dày; chưa làm = nền trơn.

## 05/12/2026 — Soạn đề: thêm 3 dạng câu mới + soạn đề tự động từ danh sách thuật ngữ

0 Firebase, 0 Apps Script. File mới `js/services/exam-gen-core.js`; sửa `js/exam-builder.js`, `js/custom-exam-codec.js`, `css/exam-builder.css`, `ic3-dashboard.html`.

Giáo viên thấy (Soạn đề):
- **3 dạng câu mới** (ô "Dạng câu hỏi" bên phải): **Đúng/Sai nhiều ý** (mỗi ý chọn Đúng hoặc Sai), **Phân loại** (2–4 nhóm, kéo mục vào nhóm), **Điền chỗ trống** (đặt đáp án trong `[[ ]]` hoặc bôi đen từ rồi bấm nút; chọn đáp án hoặc kéo-thả; thêm đáp án nhiễu). Học sinh làm bằng đúng giao diện của các câu ngân hàng cùng dạng.
- **Câu ngân hàng dạng Đúng/Sai (bảng), Phân loại, Điền chỗ trống** giờ có nút "Chuyển thành câu tự soạn" để sửa riêng cho đề (câu có ảnh trong thẻ hoặc vượt giới hạn thì báo rõ, không mất nội dung âm thầm).
- **Nhập nhanh** hiểu cú pháp 3 dạng mới (`ĐS:` + dòng `+`/`-`; `PL:` + dòng `Tên nhóm: mục; mục`; câu có `[[…]]` + dòng `Nhiễu:`) — mở mục "Cú pháp 3 dạng mới" trong hộp để xem mẫu.
- **Tạo câu từ danh sách thuật ngữ** (nút mới trong Nhập nhanh): dán "thuật ngữ – định nghĩa" mỗi dòng → sinh trắc nghiệm 2 chiều (đáp án sai lấy từ các mục khác, không trùng đáp án đúng) và/hoặc nối cặp. Chỉ dùng chữ của giáo viên, không tự bịa nội dung.
- **Kiểm tra lỗi ngay trên câu**: ý chưa chọn Đúng/Sai, nhóm chưa đặt tên / chưa có mục, mục chưa chọn nhóm, 2 mục trùng chữ, câu chưa có chỗ trống, chỉ 1 lựa chọn… — câu lỗi hiện dấu đỏ và chặn lưu/chia sẻ như các dạng cũ.
- In đề / Word / bảng đáp án có đủ 3 dạng mới.
- 3 dạng mới **không dùng được ở "Chơi trực tiếp"** (chỉ trắc nghiệm 1 đáp án) — giống Nối cặp và Sắp xếp.

Khi triển khai: đẩy cả `js/custom-exam-codec.js` và `js/exam-builder.js` cùng lúc. Link đề chứa dạng mới mở trên trang cũ (chưa cập nhật) sẽ bỏ qua các câu đó.

Test: `node js/services/__tests__/custom-exam-types.test.js`, `node js/services/__tests__/exam-gen-core.test.js`.

<<<<<<< HEAD
=======
## 04/12/2026 (2) — Sổ đầu bài: lấy TKB của trường, tự điền Tiết dạy theo TKB, cảnh báo sai tên giáo viên

Giáo viên thấy (so-dau-bai.html):
- Mục **Thời khóa biểu** có nút **Lấy TKB của trường**: dán link tab "THỜI KHÓA BIỂU GIẢNG DẠY CỦA GIÁO VIÊN … TIN HỌC" (hoặc Ctrl+A, Ctrl+C rồi dán cả bảng).
  Web đọc các khối "Thầy/Cô … (… tiết)", chỉ lấy ô **QT** của giáo viên đang đăng nhập (đọc "4,4 QT", "5.3QT"), thay TKB hiện tại.
- Sổ 2026-2027 của trường để trống cột **Tiết dạy theo TKB** → **Bảng tuần** trước đây không có tiết để tạo; nay lấy từ TKB trường nên tạo đủ ngày + tiết + lớp.
- Đọc tab tuần xong, web đối chiếu cột **Giáo viên dạy ký tên** với TKB trường và báo lớp ghi sai tên / trống tên
  (vd 3.4: sổ ghi Nguyễn Văn Hùng, TKB là Bảo).
- **Đọc được sổ 2026-2027 chưa có ngày/tiết**: tab tuần chỉ có lớp + PPCT + bài (cột Thứ, ngày và Tiết TKB trống) vẫn đọc được. Thứ Hai của tuần lấy
  từ ô ngày bên phải (vd 30/11/2026); mỗi lớp được gán lần lượt các tiết của lớp trong tuần theo TKB trường (PPCT 17 → tiết đầu, 18 → tiết sau).
  Tên giáo viên từng lớp cũng theo TKB trường (tên cũ trên sổ vẫn dùng để báo lệch).
- Ba nút **Sao chép cột Thứ, ngày (A) · Tiết theo TKB (C) · Giáo viên ký (I)**: dán 1 lần cho cả bảng tuần của trường, dòng xen giữa giữ nguyên chữ.
- Cảnh báo khi tiêu đề tab (vd "Tuần học thứ 12 … 23/11") lệch ô ngày bên phải (30/11); nhận cả kiểu tiêu đề "Tuần học thứ 12 (Từ ngày …)".
- Lớp không có trong TKB trường được liệt kê để điền tay. Đọc tab tuần mà chưa có TKB trường thì tự mở hộp "Lấy TKB của trường" (nhớ link lần trước), lấy xong tự đọc lại tab tuần.
Chi phí: 0 Firestore, 0 Apps Script (CSV công khai của Google hoặc bảng dán). Test: `node js/so-dau-bai/__tests__/sdb-weekly.test.js` (123 PASS).
Sửa ở: js/so-dau-bai/sdb-weekly.js (parseSchoolTkb, teacherPeriods, schoolTkbPairs, classTeachers, checkTeachers, classSlots, datePlan, colClip), sdb-app.js.

## 04/12/2026 — Trang chủ: chọn Khối rồi mới chọn Lớp, giao diện phẳng

- Trường → Khối → Lớp bằng nút bấm (`js/lobby-class-picker.js`), chỉ hiện lớp của khối đã chọn.
- Máy nhớ trường và khối lần trước; không nhớ lớp và họ tên.
- Bỏ nền bản đồ, viền màu trên thẻ, bớt bo tròn và icon nhãn.
- Kiểu mới nằm ở `css/lobby-flat.css`; tự chọn bài theo ngày (`data/ic3/lich-hoc.json`).
- Không đổi Firestore / Apps Script.

>>>>>>> 40ade70 (fixneumorphic_20̀)
## 22/11/2026 (37) — Rà soát toàn dự án: chống xoá nhầm bài nộp, bớt lượt đọc Portfolio, huy hiệu không mất

Apps Script lên `2026-11-22a` (dán `apps/Code.gs`, Deploy → New version). Firestore **không đổi** (rules, index).
Lượt Firebase: **giảm** (Portfolio); Apps Script: không thêm lượt gọi.

- **Xoá bài nộp (Báo cáo kết quả) chắc chắn không xoá nhầm dòng:** trước đây chỉ dùng khoá theo người dùng (`getUserLock`)
  và xoá theo số dòng đã tìm, không kiểm tra lại. Nay dùng khoá chung (không chặn bài nộp) và đọc lại mã bài ở đúng
  dòng ngay trước khi xoá — dòng đã đổi thì bỏ qua (`apps/src/40-results.gs`).
- **Xuất báo cáo tổng hợp (tab TongHop):** 2 lượt xuất cùng lúc không còn ghi đè lên nhau (`50-reports.gs`).
- **Email cảnh báo gian lận:** dừng khi hạn mức email trong ngày sắp hết (trước chỉ giới hạn theo giờ).
- **Portfolio:** đóng khung bình luận thì ngắt nghe realtime (trước nghe mãi — mỗi bình luận mới tốn 1 lượt đọc);
  mở lại khung không còn gửi trùng bình luận.
- **Sảnh — huy hiệu:** "Đạt từ 80%", "Điểm tuyệt đối", "Học 3 ngày liền" tính trên toàn bộ lịch sử trên máy
  (trước chỉ 4 bài gần nhất / chuỗi hiện tại nên huy hiệu đã đạt bị mất).
- **Sổ đầu bài — Xuất Excel bảng tuần:** dùng ExcelJS có sẵn trong web (mạng trường chặn CDN vẫn xuất được);
  tuần có tiết Thứ 7 ghi đúng "đến ngày" Thứ 7.
- **Đấu trường — thẻ luật có tranh sân đấu (đợt 21/11) vỡ trên điện thoại:** trang rộng ~2.700px ở màn 375px.
  Class `.ar-stage` của tranh trùng tên khung sân chơi trong trận (nền tối, `overflow:hidden`, `aspect-ratio` áp nhầm
  vào trận) và quy tắc 1 cột cho màn hẹp thua độ ưu tiên của `:has()`. Đổi tên thành `.ar-rstage`, sửa media query.
- **Đấu trường — màn trong trận vừa 1 màn hình, phẳng hơn:** màn 1366–1536×650–700 trước bị mất đáp án 3–4 dưới mép.
  Sân thấp theo chiều cao màn hình; ô đáp án là thẻ phẳng có nhãn **A B C D** (bỏ ô 4 màu đậm + ▲◆●■ + bóng cứng);
  hai bên sân là màu phẳng của từng sân (bỏ bản tranh làm nhoè — nhẹ máy hơn); bảng xếp hạng dùng chữ cái đầu thay
  emoji 3D; tên trên sân không còn emoji; thanh thời gian 1 màu. 0 Firebase.
- **Sao lưu tất cả dữ liệu trên máy:** thêm Bản nháp Soạn đề.
- `nghi-phep.html` thêm thẻ viewport (CI `check-html` đang báo lỗi).
- **Bộ đề tự soạn (trang quản lý):** bộ nhớ trình duyệt đầy / bản lưu hỏng không còn làm mất bộ đề vừa soạn âm thầm —
  báo lỗi, giữ hộp thoại; bản hỏng được cất ở `ic3_custom_sets_hong`. Ghi nhật ký phiên lỗi vẫn mở link bài.
  (Quét cả 296 file JS: mọi chỗ ghi localStorage ngoài `try` còn lại chỉ là nút đổi sáng/tối — vô hại.)

## 18/11/2026 (36) — Giao diện phẳng hơn, nhẹ hơn cho máy phòng tin; Portfolio tốn ít lượt đọc hơn

- **Bỏ mờ kính (backdrop-filter) ở mọi trang** (18 chỗ: sảnh, thanh trên Đấu trường / Sổ đầu bài / app 2.0, lớp phủ
  hộp thoại ở trang quản trị, Thử thách hôm nay, kệ sách). Mờ kính bắt trình duyệt vẽ lại phần nền phía sau mỗi khi
  cuộn — nguyên nhân chính gây giật trên máy yếu. Nay là nền đặc, nhìn gần như cũ.
- **Tắt animation trang trí chạy mãi** trên nền đã phẳng (`gradientShift`, ánh sáng quét thanh tiến độ, nút câu đang
  làm nhấp nháy, emoji kết quả lơ lửng, chấm "ping"). Không thấy khác biệt nhưng trước đây vẫn vẽ lại từng khung hình.
  Giữ: đồng hồ nhấp nháy lúc sắp hết giờ, vòng quay đang tải, hiệu ứng trong cảnh trò chơi.
- **Gradient → 1 màu:** nút tím/xanh ở màn làm bài và dashboard, nút Bắt đầu (bỏ bóng cam toả), avatar Lịch dạy,
  thanh máu/giờ Battle Quiz, **chữ tiêu đề cầu vồng** ở 5 mini-game, nền sảnh.
- **Nền sảnh vẽ lại phẳng** (`img/lobby-network.svg`): vẫn bản đồ + mạng lưới, nhưng lục địa không làm mờ, nút mạng là
  chấm tròn có viền thay cho đốm "phát sáng". Nền mini-game bỏ blur toàn màn hình.
- **Chuyển trang nhanh hơn ~0,6 s** (`css/motion.css`, `js/motion.js`): trước đây cả trang trượt ra 0,32 s rồi trượt
  vào 0,45 s từ bên phải (lúc trượt, trang rộng hơn màn hình → tablet nháy thanh cuộn ngang). Nay chỉ mờ nhẹ 0,12 s / 0,18 s.
- **App 2.0 mở nhanh hơn:** Lộ trình, Sổ tay, Trò chơi, Thành tích, Bộ sưu tập UI tải khi mở (gói đầu 413 → 383 KB).
- **Portfolio — ít lượt đọc Firestore hơn** (`js/portfolio.js` § `liveQuery`): feed bài đăng + chứng chỉ vẫn cập nhật
  trực tiếp, nhưng **tab ẩn quá 60 giây thì tạm ngắt**, hiện lại thì nghe lại. Trước đây tab để mở cả ngày vẫn tốn
  1 lượt đọc cho mỗi lượt thích/bình luận/bài mới của người khác. Nghe lại trong 30 phút chỉ tính tài liệu đã đổi
  (bộ đệm offline đã bật). Mở trang, xem bình thường: **không đổi** số lượt. 0 Apps Script.
- **Kiểm thử:**
  - Mới `tests/e2e/ui-audit.mjs` (`npm run ui-audit`, thêm vào CI job e2e): mở 29 trang bằng Chrome thật, báo
    gradient chuyển màu, mờ kính, animation chạy mãi, glow, emoji màu trên nút/tiêu đề, tác vụ dài. Hiện **29/29 sạch**.
  - E2E `pages` +5: Portfolio ẩn tab ngắn không ngắt, ẩn lâu ngắt hết, hiện lại nghe lại đúng số truy vấn (thử bỏ
    đoạn ngắt thì bị bắt).
  - Sửa `fa-subset.test.js` khi bản build cũ đã xoá khỏi ổ đĩa nhưng git chưa ghi nhận.

## 18/11/2026 (35) — Đấu trường: bạn máy chơi "như người", Hành trình IC3 nhập vai, hết giật

- **Bạn máy có tính cách** (`arena-core.js` § `botPlan`, `PERSONAS`): Cẩn thận / Hấp tấp / Đều tay / Bùng nổ.
  - Đọc đề mất thời gian: câu dài, nhiều phương án → nghĩ lâu hơn và dễ sai hơn.
  - Thời gian nghĩ không đều nhịp (đa số vừa, thỉnh thoảng rất lâu, có khi quá giờ). Bấm quá vội dễ sai.
  - Đang chuỗi đúng thì tự tin, sai liên tiếp thì cuống. Trận cách biệt xa thì bạn máy hăng hoặc đuối nhẹ (±6 %) để trận vẫn gay cấn.
- **Sửa lỗi "giả":** lúc em nghĩ, bạn máy "chốt" ở một thời điểm, nhưng lúc chấm lại tung xúc xắc lần nữa (chốt giây thứ 2 mà
  điểm tốc độ như trả lời giây thứ 9). Nay mỗi câu chỉ có **1 kế hoạch**, dùng cho cả lúc chốt lẫn lúc chấm. Bạn nào nghĩ quá giờ thì không chốt.
- **Bạn máy nói theo tính cách** (`arena-hype.js` § `VOICE`): mỗi tính cách 4 loại câu (vượt em, bị em vượt, quá giờ,
  đứt chuỗi). Không lặp liền một câu, không nói mỗi câu.
- **Đối thủ nhớ em** (`arena-core.js` § `settleRivals`, `featuredRival`, `rivalTalk`; lưu `players[biệt danh].rivals`):
  - Mỗi bạn máy nhớ thắng/thua với em qua các trận đối kháng (trừ Kéo co, Diệt Virus).
  - **Màn mở trận** giới thiệu đối thủ hôm nay, kèm tính cách và thành tích đối đầu (em thắng–thua). Bạn gặp em nhiều nhất nhắc chuyện cũ ("Lần trước em thắng tớ. Hôm nay tớ phục thù!", "Tớ thắng em 4/4 ván rồi đấy…"), rồi nói lại trên sân.
  - **Hết trận**, bạn sát hạng em nói một câu theo kết quả.
- **Bạn máy "đang nghĩ" trên sân** (`arena-scene.js` § `think`): bong bóng ba chấm cho tới khi chốt. Bạn nào nghĩ quá giờ thì hiện dấu hỏi.
- **Hành trình IC3 nhập vai** (`arena-quest.js`):
  - Mỗi vùng có **người dẫn đường** (hình phẳng tự vẽ). Chỉ người dẫn đường của vùng em đang đi lên tiếng, lời thoại theo tiến độ (mới tới / còn N chặng / đã xong).
  - Vùng phía trước phủ **sương "Chưa khám phá"** (vẫn bấm được).
  - **Nhân vật đi bộ** từ chặng vừa chơi sang chặng kế, thay vì dịch chuyển tức thời.
  - Lúc tải câu hỏi có màn **"Đang lên đường tới…"** (thay dòng thông báo nhỏ + bản đồ mờ). Màn này tắt ngay khi trận bắt đầu.
- **Hết giật khi về bản đồ:** trước đây bản đồ vẽ lại 2 lần liền, mỗi lần dựng lại 8 cảnh SVG lớn (id đổi theo bộ đếm).
  - Nay các lần vẽ trong cùng một nhịp được gộp làm một, id cố định, nội dung không đổi thì không đụng DOM.
  - Vùng ngoài màn hình không vẽ (`content-visibility`).
  - Có "giảm chuyển động" thì không đi bộ, không hiệu ứng.
- 0 Firebase, 0 Apps Script (như trước).
- **Kiểm thử:**
  - `arena-core` +17: độ khó → thời gian và đúng/sai, không đều nhịp, tính cách, cuống, chuỗi, giữ trận gay cấn, lặp lại được, đối thủ nhớ em (7).
  - `arena-hype` +5.
  - E2E `play` +19 (29 → 48): điểm bạn máy = kế hoạch đã chốt (thử đột biến kiểu cũ thì bị bắt), giới thiệu đối thủ + nhắc chuyện cũ, đang nghĩ trên sân, trận 3 câu trọn vẹn lưu thắng/thua + lời sau trận, người dẫn đường, sương, 0 lần dựng lại, màn lên đường, đi bộ, 375 px.

## 17/11/2026 (34) — TechRealm 2.0: QA, bảo mật, staging, sao lưu (Prompt 08)

- **Khi triển khai:** làm theo `docs/techrealm/DEPLOYMENT_GUIDE.md`: sao lưu → staging → nghiệm thu → production.
  Apps Script lên `2026-11-17a` (dán `apps/Code.gs`; bản đang chạy hiện là `2026-11-04c`). Firestore **không đổi**.
- **Bảo mật (sửa):**
  - `react-router` 7.9.1 → 7.18.5 (lỗ hổng chuyển hướng mở); Vite 7.1.7 → 7.3.8 (chỉ dùng khi phát triển). `npm audit` web: 0.
  - Thêm header `X-Content-Type-Options: nosniff` + `Referrer-Policy` (Cloudflare `_headers`, `firebase.json`).
  - `build-hosting` **luôn bỏ** `backups/`, và `--strict` dừng nếu bản phát hành có `*.gs`, `*.bundle`, `*.patch`, khoá,
    `.env`, `firestore.rules`.
- **Staging:** `node scripts/build-hosting.mjs --staging=<URL /exec thử nghiệm>` (thay URL Apps Script, chặn máy tìm kiếm)
  + `npx wrangler deploy --env staging` (Worker riêng `ic3-professional-staging`, bản thật không bị đụng).
  `check-deployed-backend.js <URL>` kiểm được deployment staging.
- **Sao lưu:** `node scripts/backup-before-deploy.mjs` → `backups/<thời điểm>/` (bundle git, việc chưa commit,
  Code.gs đang chạy, SHA-256). Đã thử khôi phục: khớp 142/142 file.
- **Kiểm thử mới:**
  - Bộ E2E `responsive`: 51 trang × tablet dọc / tablet ngang / 1920 px, kiểm tràn ngang, lỗi JS, console.error, Firebase.
  - Bộ `teacher` thêm 6 kiểm tra Báo cáo năng lực (quyền, số liệu, lỗ hổng, lọc lớp, 375 px).
  - Toàn bộ E2E chạy trên Chrome và Edge.
- Tài liệu: `docs/techrealm/QA_REPORT.md`, `SECURITY_REPORT.md`, `DEPLOYMENT_GUIDE.md`, `USER_GUIDE.md`.

## 17/11/2026 (33) — TechRealm: AI Sư Phụ + Báo cáo năng lực + Tông môn (giáo viên)

- **Khi triển khai: phải dán lại `apps/Code.gs`** (thêm việc AI Sư Phụ, `aiReport`, nhật ký `NhatKyAI`). Chưa dán thì AI Sư Phụ
  vẫn chạy bằng key cá nhân; key trường sẽ báo "việc không hợp lệ".
- **AI Sư Phụ** (`/app/#/the-gioi/su-phu`, `js/techrealm/mentor-core.js`): hỏi kiến thức, gợi ý bài tập 3 mức (không nêu đáp án),
  hướng dẫn và phân tích lỗi code, gợi ý nhiệm vụ (luật trên máy, không dùng AI), chấm theo rubric cho giáo viên (`aiAskStaff`).
  Dùng lại Trợ lý AI có sẵn (bản đệm, key cá nhân, key trường, trần lượt).
- **Chế độ kiểm tra:** máy đang có bài Kiểm tra chưa nộp → mọi việc AI của học sinh bị chặn (cả giải thích câu sai cũ).
- **Bảo vệ dữ liệu:** lọc email / SĐT / địa chỉ / mật khẩu ở cả trình duyệt và máy chủ; nhật ký `NhatKyAI` không lưu nội dung,
  người dùng ghi bằng mã băm; nút "Báo câu trả lời có vấn đề" (10/ngày/máy).
- **Báo cáo năng lực học viên + báo cáo lớp** (`/app/#/giao-vien/nang-luc`, `js/techrealm/analytics-core.js`): tỷ lệ hoàn thành,
  kết quả kiểm tra, năng lực theo lĩnh vực / chủ đề, lỗ hổng, học sinh cần chú ý, bài khó nhất lớp, CSV, in. Dùng lại dữ liệu
  và bản đệm của trang giáo viên → **không thêm lượt đọc** ngoài lần tải kết quả vốn có.
- **Tông môn** (`/app/#/the-gioi/tong-mon`): mục lục việc của giáo viên và quản trị, trạng thái thật từng việc. 0 lượt mạng.
- Tài liệu: `docs/techrealm/AI_MENTOR.md`, `docs/techrealm/HUONG_DAN_GIAO_VIEN.md`.
- **Firebase 0.** Apps Script: 1 lượt mỗi câu hỏi bằng key trường (như trước), ghi nhật ký trong cùng lượt.
- **Kiểm thử:** mentor-core, analytics-core (dữ liệu meta/courses thật), code-gs khối "AI Sư Phụ", E2E techrealm 91.

## 17/11/2026 (32) — TechRealm: Vạn Tượng Giới + Thành phố thông minh (mô hình tương tác)

- **Thành phố thông minh** (`js/techrealm/smart-city-core.js` + `city/SmartCityPage.tsx`): bản đồ 6×6, 8 công trình mẫu
  (trạm năng lượng mặt trời / than), 6 chỉ số có công thức rõ và bảng "vì sao". Mỗi công trình (trừ Khu dân cư) mở khoá
  bằng bài đã đạt, sao Bí cảnh 1 hoặc nhiệm vụ đời sống. Lưu trên máy (`tr.city.v1`).
- **Nhiệm vụ đời sống mới** (`life-missions-core.js`): Tính tiền điện (kWh, bậc thang, **giá minh hoạ** — ghi rõ không
  phải biểu giá hiện hành), Phân loại rác (17 món, nhóm theo Luật BVMT 2020 + nguy hại thu gom riêng, có giải thích).
- **Vạn Tượng Giới** chia 3 khu (khoa học · công nghệ · đời sống), mục nào cũng trỏ nội dung thật hoặc ghi "Sắp mở".
- Gói lười riêng (thành phố 5,2 KB + luật 6,3 KB + nhiệm vụ 3 KB gzip). **Firebase 0, Apps Script 0.** Sân tập, không sinh EXP.
- **Kiểm thử:** smart-city 33, E2E techrealm 79 (2 nhiệm vụ qua giao diện → mở công trình → xây → chỉ số đổi đúng công thức).

## 17/11/2026 (31) — TechRealm: Bí cảnh (Challenge System) + Bí cảnh 1 "Thành phố mất điện"

- **Khung bí cảnh** `js/techrealm/challenge-core.js`: màn chơi là máy trạng thái thuần, tất định theo hạt giống;
  chấm 6 tiêu chí (hoàn thành, chính xác 40, giải quyết vấn đề 25, vận dụng 20, thời gian 10, số lần thử 5); kiểm nhật ký.
- **Bí cảnh 1 hoàn chỉnh** (`thanh-pho-mat-dien-core.js` + `PowerCityGame.tsx`): cốt truyện, NPC Kỹ sư Lam, bản đồ
  4 địa điểm, 3 màn (mạch điện, chia điện, dữ liệu) + Boss "Cơn bão quá tải", câu vận dụng, kết quả, kỷ lục trên máy.
  Bí cảnh 2–5 mới ở mức thiết kế (`docs/techrealm/GAME_DESIGN.md`).
- **Xác nhận phần thưởng bằng chạy lại:** gửi `{seed, actions}`, máy chủ chạy lại bằng cùng mã (chép vào `apps/Code.gs`)
  và tự chấm. Nguồn EXP mới `CHALLENGE` (≥85: 30, ≥65: 20, ≥50: 10, Boss +40, 1 lần/màn). Hook `trRewardChallenge_`
  **chưa nối, công tắc `TR_REWARDS` tắt**.
- **Gói lười riêng** cho trò chơi (14 KB gzip), không nằm trong gói TechRealm/gói chung. SVG phẳng tự vẽ, không dùng
  Phaser. **Firebase 0, Apps Script 0.**
- **Kiểm thử:** challenge 31 (gồm quét 200 hạt giống × 4 màn), cultivation 65, tr-ledger 27, E2E techrealm 60 (chơi màn 1
  qua giao diện, điểm màn hình = điểm Node chạy lại). Test phát hiện và đã sửa 1 lỗi nội dung: chỗ rò điện không đủ nổi
  bật ở 9/200 đề.

## 16/11/2026 (30) — TechRealm: Learning System (Tàng Kinh Các + Luyện Công Đường)

- **Kho học liệu sinh từ dữ liệu có sẵn:** `scripts/build-techrealm-courses.mjs` → `data/techrealm/courses.json`
  (12 lĩnh vực, 13 khoá, 259 bài, 18 bài kiểm tra, bài giảng từ `slides-manifest.json`). CI thêm bước `--check`.
  6 lĩnh vực chưa có nội dung ghi "Sắp mở".
- **Luật học tập** `js/techrealm/learning-core.js` (chép vào `apps/Code.gs`): nối bài làm → bài học, cây kỹ năng
  tuần tự/tự do, cấu hình giáo viên (làm sạch), tiến độ, hoàn thành, sự kiện EXP từ bài đã chấm lại trên máy chủ.
- **Trang:** Tàng Kinh Các (12 lĩnh vực, tiến độ thật từ lịch sử trên máy), trang công pháp (cây bài, chi tiết, tài
  liệu, video, điều kiện, EXP), **Quản lý công pháp** cho giáo viên (cấu hình → link lớp `?lop=`), tab **Tiến độ &
  lịch sử** (xuất CSV). Làm bài vẫn ở sảnh: `quiz-engine.js` và cách chấm không đổi.
- **EXP:** hook `trRewardSubmission_` (chỉ bài Kiểm tra máy chủ chấm lại và khớp điểm), **chưa nối, công tắc
  `TR_REWARDS` tắt**: Apps Script đang chạy không đổi hành vi.
- **Firebase 0, Apps Script 0.** Thêm 1 file tĩnh 24 KB gzip (chỉ khi mở Tàng Kinh Các). Gói TechRealm 48,9 KB gzip;
  CSS/JS chung không đổi.
- **Kiểm thử:** learning-core 30, tr-ledger 23, E2E 12 bộ 330 kiểm tra (bộ techrealm 49). Lượt chạy toàn bộ đầu tiên có
  1 lỗi chập chờn ở `pages` (tai-lieu-nam-hoc, không liên quan); chạy lại bộ đó 2 lần đều 150/150.

## 16/11/2026 (29) — TechRealm: Cultivation Engine (luật tu luyện + sổ cái chỉ thêm)

- **Luật** `js/techrealm/cultivation-core.js` + **CultivationService** `js/techrealm/cultivation-service.js`: 7 cảnh giới
  × 3 tiểu cảnh giới, 7 nguồn EXP có bằng chứng (không thưởng "mở trang"/làm lại), mức thưởng Admin cấu hình
  (`TR_CONFIG`, có kiểm hợp lệ), 5 linh căn từ bài đánh giá đã chấm (không khoá lộ trình), 6 loại vật phẩm (cấm cộng EXP),
  đột phá 4 nhóm điều kiện, thành tựu tự xét. Tài liệu: `docs/techrealm/CULTIVATION_SYSTEM.md`.
- **Một nguồn luật cho trình duyệt + Apps Script:** `scripts/build-apps-script.js` chép nguyên văn 2 file trên vào
  `apps/Code.gs` (chặn `?.`/`??`). Adapter `apps/src/79-tr-ledger.gs`: tab `TR_SoCai` trong file Sheet riêng, ScriptLock,
  TextFinder. **Chưa đăng ký route nào**: chưa thay đổi hành vi Apps Script đang chạy. Dán `Code.gs` mới lúc này là
  an toàn nhưng chưa cần.
- **Chống trùng:** txId tất định + tính tổng chỉ đếm dòng đầu mỗi txId (chịu được ghi đua) + khoá cho trần ngày/tuần.
- **Giao diện xem thử** dùng luật thật trên dữ liệu mẫu: cảnh giới, tiểu cảnh giới, điều kiện đột phá, linh căn,
  linh thạch, lịch sử (EXP, đột phá, vật phẩm, thành tựu, huỷ, chờ duyệt, thời gian tu luyện). Hiệu ứng đột phá phẳng
  khoảng 1,3 giây, tôn trọng "giảm chuyển động" (chân trang → "Xem thử hiệu ứng đột phá").
- **Firebase: 0 lượt.** Apps Script: 0 lượt (chưa có route). Gói TechRealm +9,6 KB gzip; CSS và JS chung không đổi.
- **Kiểm thử:** core 62, service 30, Sheet giả lập 17 (CI thêm bước `apps/__tests__/tr-ledger.test.js`), E2E bộ
  techrealm 36. Đã cài lỗi thử (bỏ khử trùng / bỏ trần ngày / bỏ điều kiện công pháp): test bắt cả 3.

## 16/11/2026 (28) — TechRealm 2.0: audit, kiến trúc, giao diện xem thử (dữ liệu mẫu)

- **Tài liệu:** `TECHREALM_2.0_AUDIT.md` và `docs/techrealm/` (ARCHITECTURE, DATABASE_SCHEMA, FIREBASE_SECURITY,
  MODULE_DEPENDENCIES, MIGRATION_PLAN, UI_DESIGN_SYSTEM, COMPONENT_GUIDE). Kiến trúc, schema và rules mới **chỉ là đề
  xuất**: chưa đổi `firestore.rules`, Apps Script hay dữ liệu.
- **Giao diện xem thử** ở `/app/#/the-gioi`: 11 trang (Tổng quan, Thế giới tu luyện, Tàng Kinh Các, Luyện Công Đường,
  Bí Cảnh, Bách Công Phường, Vạn Tượng Giới, Đấu Trường, Túi Càn Khôn, Thành tựu, Hồ sơ nhân vật), thông báo, menu hồ sơ,
  công tắc 4 trạng thái dữ liệu ở chân trang. Dữ liệu mẫu nằm trong gói. Link "Luyện" mở đúng bài ở sảnh cũ.
  Chưa có mục menu nào trỏ tới khu này; vào bằng đường dẫn trực tiếp cho tới khi nghiệm thu.
- **Firebase: 0 lượt đọc/ghi, 0 lượt Apps Script, 0 request ra ngoài** (E2E `techrealm` kiểm từng trang).
- **Dung lượng:** khu TechRealm là gói nạp lười riêng: JS 28,7 KB gzip + CSS 5,8 KB gzip, chỉ tải khi mở `/the-gioi`.
  CSS chung của app 2.0 **giữ nguyên** (cùng mã băm; `globals.css` có `@source not` thư mục techrealm). JS chung +1,9 KB
  (+0,03 KB gzip).
- **Kiểm thử:** E2E 12 bộ / 310 kiểm tra đạt (thêm bộ `techrealm`: 29 kiểm tra); `tsc`, `check-*`, `validate-data`,
  `build-hosting --strict` đạt.
- Không sửa trang cũ, `js/`, `sw.js`, `firestore.rules`, Apps Script.

## 15/11/2026 (27) — Rà soát toàn dự án; Cloudflare bỏ hẳn Worker (0 lượt Worker/ngày)

- **Kiểm thử trước khi sửa** (đều đạt): 66 file unit test, kiểm tra dữ liệu/JS/HTML/kiến trúc/đường dẫn cũ, Apps Script,
  MOS, máy chủ trường, `tsc`, `build-hosting --strict`, E2E 148/148 trên cả mã nguồn lẫn `dist-hosting`.
  (`tests/firestore-rules` cần Java — chỉ chạy trên CI.)
- **Firestore** (đo bằng `scripts/measure-firestore/flow.py`, dữ liệu cỡ thật 2.800 HS/150 lớp/121 tài khoản):
  trang học sinh 0 lượt; trang nhân sự mở lại sau 2 giờ chỉ đọc phần thay đổi (Quản lý tài khoản 122, Lịch giảng 2,
  Điểm danh 1). Lần đầu trên máy mới vẫn đọc toàn bộ 1 lần (Quản lý tài khoản ~3.170) như thiết kế. Đường dự phòng
  Đấu trường: tối đa 25 em/phòng, gom ghi ≤ 1 lần/giây, không phát tin cả lớp mỗi lượt trả lời. **Không đổi gì.**
- **Cloudflare — sửa**: `scripts/cloudflare-worker.js` chạy cho MỌI lần mở `/`, `/app/`, `/mos/` và MỌI đường dẫn
  sai (bot dò `/wp-login.php`, `/favicon.ico`…). Gói Free 100.000 lượt Worker/ngày; vượt → lỗi 1027, trang chủ chết
  với mọi người tới hết ngày. Giờ `build-hosting.mjs` sinh `dist-hosting/_redirects` (`/` → `index.html`, `/app` → `/app/`…,
  luật tĩnh, không tính lượt) + `404.html`; `wrangler.jsonc` bỏ `main`, thêm `not_found_handling: "404-page"`.
  Đã thử bằng `wrangler dev` (cấu hình thật) và `wrangler pages dev`: `/` 200 không chuyển hướng, `/app` 301 → `/app/`,
  đường sai 404. File tĩnh vẫn không giới hạn request. Firebase Hosting bỏ qua `_redirects`, tự dùng `404.html`.
  Firestore/Apps Script: không đổi (0 lượt thêm).
- **E2E `pages` mở rộng** (148 → 234 kiểm tra): tự mở MỌI trang `.html` ở gốc (11 trang trước chưa từng được kiểm:
  Điểm danh, Sổ đầu bài, Lịch giảng, Thi đua, Quản lý trường/lớp, Portfolio…), thêm 2 phép kiểm cho mỗi trang:
  không file cùng nguồn nào lỗi 404, thu về 375px không tràn ngang. Bắt được và đã sửa:
  - **Quản lý trường trên điện thoại** rộng 1115px (cả trang trượt ngang): `admin-users.css` tắt cuộn của
    `.table-scroll` ≤ 760px cho bảng tài khoản dạng thẻ, bảng trường không đổi dạng → `admin-schools.css` giữ cuộn ngang.
  - **Hotspot editor** ≤ 980px: nút trên thanh tiêu đề xuống dòng (trước đẩy trang rộng 760px).
  - `404.html` mới sinh thiếu icon → trình duyệt xin thêm `/favicon.ico` (1 lần 404 nữa).
  Cả bộ đạt trên mã nguồn và trên `dist-hosting`. Firestore: không đổi.
- **Mới — Linh vật theo mùa** (Đấu trường → Linh vật; ROADMAP §4.5): hộp đặc biệt chỉ mở được trong khung ngày —
  💐 Tri ân 20/11 (10–30/11), 🎄 Giáng sinh (15/12–5/1), 🧧 Tết (15/1–28/2, phủ Tết âm mọi năm), 🏖️ Mùa hè (1/6–15/8).
  Mỗi hộp 9 linh vật đủ 5 độ hiếm, cùng giá, bảo hiểm Sử thi, thưởng đủ bộ như hộp thường. Đang mùa: hộp mùa trải
  hàng đầu với nhãn "Còn N ngày" + dải sự kiện. Hết mùa: không mở được (kể cả vé miễn phí), linh vật đã có **giữ mãi**,
  vẫn làm ảnh đại diện. Emoji chọn loại hiện được trên Windows 10 (phòng máy). Logic thuần trong `arena-core.js`
  (`SEASONS`, `seasonOn`, `packsOn`, `seasonDaysLeft`), 15 unit test (từng ngày trong năm thuộc ≤ 1 mùa, vắt năm mới,
  hết mùa từ chối không trừ xu) + 7 kiểm tra E2E với đồng hồ trình duyệt cố định (20/11 và 5/12).
  **0 Firebase, 0 Apps Script** (chỉ localStorage `eduquiz_arena_v1` như cũ).
  E2E: 242/242 trên mã nguồn, 246/246 trên `dist-hosting`.
- **Đấu trường bỏ dấu vết "giao diện AI"** (trước đây cố ý chừa lại). Chỉ đổi khung giao diện; tranh bản đồ/thẻ chế độ,
  linh vật sưu tập, hiệu ứng và câu chúc mừng trong trận giữ nguyên.
  - Emoji màu (Windows hiện kiểu 3D bóng) làm icon → Font Awesome phẳng: thanh vai, ví xu, nút Linh vật, 13 icon chế độ,
    3 ô nhiệm vụ, icon 8 hộp, giá/vé/đủ bộ, màn mở hộp, cổng giáo viên, "Luyện lại câu sai". Tiêu đề tab bỏ emoji.
  - Bỏ tên sản phẩm khác ("Kiểu Kahoot/Blooket/WayArena/Wayground/Battle Royale…") khỏi mô tả chế độ và thẻ meta;
    câu chữ bớt chấm than, nói thẳng luật chơi.
  - Thẻ "Danh hiệu": nền nâu + chữ vàng + vương miện trong vòng tròn vàng → thẻ phẳng như thẻ khác. Chip cấp độ đang
    chọn: nền vàng + bóng khối → viền tím mảnh. Hộp mùa: bỏ nền chuyển màu.
  - Dòng nhắc Sổ tay: link "Ôn ngay" màu xanh mặc định trình duyệt trên nền vàng → cùng màu chữ, gạch chân.
  - Cổng giáo viên ghi "3 chế độ cả lớp" (cũ) → đúng 6 chế độ phòng cả lớp + Bảng điểm.
  - Bộ icon rút gọn dựng lại (`scripts/build-fa-subset.py`): thêm egg, fish, futbol, vault, paw, snowflake…; bỏ 42 icon
    không còn dùng. Icon hộp lưu tên đầy đủ (`fa-paw`) — ghép `'fa-' + tên` thì script không dò thấy (đã gặp: paw,
    snowflake thiếu). Unit test mới kiểm icon mọi hộp có trong bộ rút gọn.
  0 Firebase. Unit test + kiểm tra tĩnh + E2E 242/242 đạt.
- **Mới — Thẻ "Luật chơi" + màn mở trận 3‑2‑1** (Đấu trường; học cách trình bày "chọn trò + luật 3 bước" của các nền
  tảng quiz, KHÔNG chép tên/nhân vật/hình). `js/arena/arena-rules.js` (dữ liệu thuần):
  - Chọn chế độ → thẻ hiện 2–3 nhãn tính chất (Phản xạ, Chiến thuật, May rủi, Đối đầu, Đồng đội, Bền bỉ, Thư giãn),
    **3 bước chơi** có icon và **"Cao trào"** — khoảnh khắc lật kèo riêng của chế độ (vd Sinh tồn: còn 2 người là đấu
    tay đôi; Kéo co: dây sát vạch vẫn kéo ngược được). Thay dòng mô tả 1 câu. Có cho cả vai Giáo viên.
  - Bấm Vào trận → màn mở trận: tên chế độ, điều kiện thắng, cao trào, đếm 3‑2‑1 rồi mới vào câu 1. Chưa tính giờ,
    phím đáp án bị chặn; bấm/Enter/Space để vào ngay. Luyện câu sai vào thẳng. Giảm chuyển động: số đổi không hiệu ứng.
  - Số liệu luật lấy từ hằng số `arena-core.js` (số tim, 384 nghìn km, 100 vạch, phạt 40%...) → đổi luật là thẻ tự đúng.
    Đã đối chiếu từng câu với code (vd Đua về đích: câu đúng liền thứ 3 tiến 2 bước; Virus sắp gục thì chí mạng dễ hơn).
  - Test: `arena-rules.test.js` (mọi chế độ trên trang có luật, 3 bước, nhãn hợp lệ, không tên sản phẩm khác, không chấm
    than, icon có trong bộ rút gọn, số liệu khớp core) + 9 kiểm tra E2E (đổi chế độ đổi luật, phím 1 không trả lời lúc
    đếm, Enter vào ngay, tự vào sau đếm, 375px). 0 Firebase. E2E 251/251.
- **Rà "giao diện AI" toàn dự án bằng máy** (Chrome thật, 31 điểm vào): đếm emoji trong chữ hiển thị, tên sản phẩm khác,
  chữ chuyển màu (`background-clip: text`), nền gradient, phát sáng. 22 trang đã sạch; còn nặng ở **5 trò nhỏ** (trước đây
  cố ý chừa): Battle Quiz, Cyber Detective, Chim Vượt Ải, Trí Nhớ, Phòng Thủ Dữ Liệu. Đã sửa phần KHUNG:
  - Tiêu đề tab bỏ emoji; tiêu đề trang chữ 3 màu → 1 màu + icon; nút chính chuyển màu → phẳng; thanh máu/giờ → 1 màu.
  - Emoji làm icon (HUD, nút Chơi lại/Kỷ lục/Đổi độ khó, biểu tượng lớn trên hộp thoại mở đầu/kết quả, nút chủ đề 🎲,
    nút vụ án 📁, chấm 🟢🟡🔴 chọn độ khó, icon chủ đề Trí Nhớ, ✅ chọn đội hình, huy chương 🥇🥈🥉 bảng kỷ lục) → Font
    Awesome 1 màu. 5 trang nạp thêm `lib/fontawesome/css/fa.min.css` (dùng chung site, đã có trong bộ nhớ đệm).
  - Phần làm phẳng gom ở cuối `css/game-backdrop.css` (5 trò cùng nạp, nạp sau cùng).
  - Giữ nguyên có chủ đích: tranh nền, nhân vật, hình vẽ trên canvas, tim/sao/nhãn combo và thông báo trong trận,
    ảnh đại diện mặc định của người chơi.
  - Kết quả quét sau sửa: 5 trò 0 chữ gradient, 0 nền gradient, emoji còn lại chỉ là nội dung trò chơi.
  - Chơi thử bằng Chrome: Battle Quiz vào trận có 4 đáp án; Cyber Detective mở vụ án; Phòng Thủ chọn đủ 7 → Bắt đầu;
    0 lỗi JS. E2E 251/251 (mã nguồn), 255/255 (`dist-hosting`). 0 Firebase.
  - Giữ không tái phát: bộ E2E `pages` thêm 1 kiểm tra/trang — tiêu đề tab không emoji, không chữ gradient, không tên
    sản phẩm khác (Kahoot, Blooket, Quizizz, Gimkit, Wayground…). 150/150.
- **Tranh vẽ phẳng** (người dùng duyệt ảnh trước/sau: "tranh vẽ cũng phải đổi"):
  - **12 nhân vật mã độc vẽ lại** — ảnh raster `img/pz-defense/zom_*.png` (zombie chi tiết, nét bẩn, vải rách — kiểu ảnh AI
    tạo, lại mang dáng zombie của một trò thủ thành nổi tiếng) → họ nhân vật tự thiết kế `img/malware/<id>.svg`, sinh bằng
    `scripts/build-malware-art.mjs`: thân khối 1 màu, mắt tròn, biểu tượng đúng cách tấn công (Ransomware = ổ khoá,
    Phishing = cá + móc câu + thư, Worm = thân đốt, Logic Bomb = bom đếm giờ…). Đọc rõ ở ô 48px. Dùng ở Phòng Thủ (canvas +
    thẻ), Battle Quiz (đối thủ), Cyber Detective. Xoá 12 PNG cũ (−522 KB bản deploy). CI: `build-malware-art.mjs --check`.
    Bỏ hẳn thư mục `img/pz-defense/`: 19 icon lá chắn (SVG phẳng, vẫn dùng) chuyển sang `img/defenders/`.
  - **`np-art.js` § FLAT** (nguồn chung của bản đồ Hành trình, thẻ chế độ, cảnh trong trận, nền trò nhỏ, Gọi tên): bỏ lớp
    "khối 3D" phủ mọi hình, bỏ lớp chất liệu (vân giấy, nét cọ, ánh sáng phủ, viền tối 4 góc), trời/tán lá 1 màu, viền
    mảnh 60%, mắt nhân vật 1 chấm (bỏ đốm sáng "long lanh"). `FLAT = false` là về tranh cũ.
  - **`arena-mini-art.js` § FLAT**: mỗi mặt khối 1 màu (giữ 3 sắc độ), cầu phẳng, bỏ vệt bóng loáng.
  - **Khung bản đồ + thẻ chế độ**: bỏ viền nâu đen 3–4px và bóng cứng "0 6px 0"; vòng chặng 1 viền + bóng mềm.
  - Battle Quiz: ô "Bạn" emoji 🧑 → icon phẳng. Phòng Thủ: "zombie mã độc" → "mã độc".
  - Chơi thử: Battle Quiz hiện đối thủ mới; Phòng Thủ chơi 28 giây, canvas vẽ mã độc mới; 0 lỗi tải, 0 lỗi JS.
    E2E 281/281. 0 Firebase.

## 14/11/2026 (26) — Sẵn sàng cho Firebase Hosting: cấu hình `hosting`, bản rút gọn, đo dung lượng mỗi học sinh

- `firebase.json` có phần `hosting` (chưa deploy; GitHub Pages vẫn là bản chính). `ignore` bỏ tệp đề PowerPoint/Word,
  mã nguồn, tài liệu, kiểm thử → deploy **77 MB** thay vì 716 MB. Header cache: `app/assets/**` lưu 1 năm (tên có mã băm);
  ảnh/font lưu 7 ngày; HTML/JS/CSS/JSON `no-cache` (luôn hỏi lại, không đổi thì 304 vài trăm byte, bản mới thấy ngay).
- `quiz-engine.js`, `volumes-carousel.js`: `meta.json`, `minitests-manifest.json`, file khối đổi `no-store` → `no-cache`.
  Vẫn luôn lấy bản mới, nhưng học sinh quay lại không phải tải lại cả file (cũng đỡ trên GitHub Pages).
- `tests/e2e/bandwidth.mjs`: đo byte thật bằng Chrome (gzip, ETag/304, header lấy từ `firebase.json`).
  Kết quả: máy mới **653 KB/lượt**, máy quay lại **15 KB/lượt** (trước sửa 32 KB), "Tải sẵn offline" 1 khối 1,7 MB.
- **Bản rút gọn cho Firebase** (`scripts/build-hosting.mjs` → `dist-hosting/`, không lên git; `firebase.json` "predeploy"
  tự chạy, `public: dist-hosting`): 285 file JS/CSS rút gọn bằng esbuild, kèm `.map`. JSON/HTML/ảnh giữ nguyên.
  Mã nguồn và GitHub Pages không đổi. Máy mới **653 → 507 KB/lượt** (đo gzip; Firebase dùng brotli qua HTTPS nên còn ít hơn),
  "Tải sẵn offline" 1,7 → 1,4 MB. Cả 11 bộ E2E (148 kiểm tra) đạt trên bản rút gọn: `E2E_ROOT=../../dist-hosting npm test`.
  CI job "web" build thử `--strict`.
- **Gộp file + tên theo nội dung** (cũng trong `build-hosting.mjs`, chỉ bản Firebase): 27 trang HTML, thẻ script/link
  cùng nguồn 501 → 156, ghi vào `bundles/<băm>.js|css` lưu 1 năm (`firebase.json`). File gộp chèn mã từng file thành
  `<script>` riêng → "use strict", biến toàn cục, lỗi của từng file vẫn tách biệt như cũ (đã thử: phần 1 ném lỗi, phần 2–3 vẫn chạy).
  Không gộp: script thường/CSS được tải động, `js/auth.js`, thẻ có thuộc tính riêng (`ui-select.js` data-auto), vendor.
  `sw.js`: giữ tối đa 120 file `bundles/` trong kho (đổi tên mỗi lần deploy; GitHub Pages không có thư mục này → không đổi gì).
  Kết quả mỗi lượt: máy mới **75 → 28 request**, 507 → 473 KB; máy quay lại **65 → 11 request**, 15 → 3 KB.
  `**/__tests__/**` không còn bị deploy.
- Quota Spark hiện là **10 GB/tháng** (vượt → trang bị tắt tới hết tháng): khoảng 1000 lượt máy mới/ngày.
  Phòng máy xoá cache khi khởi động lại thì 2000 lượt/ngày ≈ 20 GB/tháng → phải dùng Blaze (≈ $1,5/tháng) hoặc giữ GitHub Pages.
  So 4 host (`bandwidth.mjs` in cuối báo cáo), 2000 lượt/ngày: máy giữ cache → cả 4 đều ổn (0,63 triệu request/tháng);
  phòng máy xoá cache → chỉ GitHub Pages ổn (Vercel vượt 1 triệu request, Netlify vượt 300 credit, Firebase vượt 10 GB).
  Firestore: không đổi (0 lượt đọc/ghi thêm).
- **Sửa lỗi build**: bộ lọc `ignore` chỉ xét từng file nên `.git/` (lịch sử repo), `.github/`, `.e2e-shots/` lọt vào
  `dist-hosting/`. Giờ thư mục khớp mẫu thì bỏ cả cây. Bản deploy còn **1.283 file, 49 MB** (trước báo 86 MB là tính thừa).
- **Cloudflare Pages** (khuyên dùng nếu không dùng GitHub Pages): file tĩnh không giới hạn băng thông/request.
  Build sinh `_headers` (cache 1 năm cho `bundles/`, `app/assets/`; 7 ngày cho ảnh, font) và kiểm giới hạn
  20.000 file / 25 MiB mỗi file. Cài đặt khi nối repo GitHub: Build command
  `cd web && npm ci && cd .. && node scripts/build-hosting.mjs --strict`, Build output `dist-hosting`.
- **Cloudflare Workers** (dự án tạo kiểu Worker, lệnh deploy `npx wrangler deploy`): thêm `wrangler.jsonc` +
  `scripts/cloudflare-worker.js`. Thiếu file này wrangler tự phát CẢ thư mục repo (đã thấy `apps/Code.gs`,
  `firestore.rules`, `scripts/` tải được công khai). Giờ chỉ phát `dist-hosting/`; `html_handling: none` → `arena.html`
  phục vụ thẳng, không chuyển 307 sang `/arena` (đỡ 1 vòng mạng, service worker mở offline được). Worker chỉ chạy khi
  không có file tĩnh: `/`, `/app/` → index.html; `/app` → `/app/`; còn lại 404. Đã thử bằng `wrangler dev` + Chrome:
  sảnh, Đấu trường, app 2.0 không lỗi; tắt mạng vẫn mở được sảnh và Đấu trường.
- Deploy Firebase: `cd web && npm ci` (một lần, để có esbuild) rồi `firebase deploy --only hosting`.

## 12/11/2026 (25) — Vá lỗi hiện chữ câu hỏi chạy được mã; link mở thẳng 1 bài ở sảnh

(0 Firebase / Apps Script. Không đổi chấm điểm, nộp bài, ngân hàng đề.)
- An toàn: 6 hàm lấy "chữ thuần" từ HTML câu hỏi (Góc học tập, Thử thách hôm nay, chế độ trẻ em, thẻ trí nhớ,
  tra câu hỏi ở dashboard, Soạn đề) dùng `div.innerHTML` → `<img src=x onerror=…>` trong nội dung CHẠY được dù
  không hiện ra (đo thật: bật hộp thoại ở index.html khi mở Sổ tay). Nay dùng `DOMParser` (tài liệu trơ: không tải
  ảnh, không chạy gì). Chữ hiện ra GIỐNG HỆT: so 91/91 chuỗi HTML của data/ic3 trên cả 6 hàm.
  Rủi ro trước đây thấp (nội dung đến từ ngân hàng đề trong repo), vá để không phụ thuộc điều đó.
  CI: `scripts/check-plain-text.js` chặn mẫu cũ quay lại.
- Link mở thẳng 1 bài: `index.html?ct=<Chương trình>&cap=<Cấp độ>&bai=<tên bài>` — chỉ CHỌN SẴN trên sảnh (như bấm
  tay / nút "Ôn ngay" của Góc học tập), em vẫn chọn tên và bấm Bắt đầu. Link đề giáo viên (`?de=`) được ưu tiên.
  Đọc xong xoá khỏi URL. Link hỏng → sảnh như bình thường. Dùng ở app 2.0 → Lộ trình học → "Làm bài".
- Kiểm thử (Chrome thật): 10/10 trường hợp link (kể cả có `?de=`, tên bài có ngoặc, bài không còn, chọn lớp cùng cấp
  giữ nguyên bài); 6 trang nạp các file sửa mở không lỗi.

## 11/11/2026 (24) — Trang chủ: tiêu đề 1 dòng chào học sinh; "Kết quả của em" có bài gần đây; danh sách lỗi chỉ thử lại phần đó

(0 Firebase / Apps Script — trang chủ không gọi Firebase; số liệu đọc localStorage của máy này.)
- Thanh tiêu đề (màn ≥ 1100px): bỏ chữ "EduQuiz IC3" cỡ lớn + khẩu hiệu (đã có ở thanh trái; h1 vẫn giữ cho trình đọc màn
  hình). Thay bằng lời chào "Chào Khánh! Lớp 8A1 · Trường … — không phải em? Đổi họ tên ở bước 1" → máy dùng chung không
  làm bài nhầm dưới tên bạn khác. Chú thích 3 mảng kỹ năng chỉ hiện từ 1500px, 1 hàng, bỏ cụm 3 chấm chồng nhau.
- Thanh trái "Kết quả của em": thêm 4 bài gần đây (tên bài, %, Ôn luyện/Kiểm tra, hôm nay/hôm qua/N ngày trước), nút
  "Ôn N câu đến hạn" (mở Góc học tập) và "Xem tất cả bài làm" — thay khoảng trống.
  Hiệu năng: trước mỗi cú bấm/gõ trong form đọc + parse lại toàn bộ lịch sử (kèm chi tiết từng câu); nay chỉ tính lại khi
  đổi học sinh, vừa nộp bài, đóng Góc học tập, quay lại tab hoặc tab khác lưu bài.
- Danh sách học sinh (js/lobby-roster.js): tải lỗi trước đây ghi "Chưa có danh sách — liên hệ Điều phối đào tạo" (sai — do
  mạng) và chỉ còn cách tải lại cả trang (tải lại cả ngân hàng câu hỏi). Nay báo đúng lỗi + nút "Thử lại" CHỈ tải lại
  danh sách (bấm liên tục = 1 lượt), giữ trường/lớp/tên đã chọn. Lưu bản danh sách gần nhất trên máy (gọn [trường, lớp,
  tên]) → mạng lỗi vẫn chọn được tên để làm bài, có dòng báo "đang dùng danh sách lưu trên máy" + Thử lại.
- E2E 42/42 (sáng + tối, không gọi mạng ngoài); 59 file test PASS (1 lần chạy có 1 test lỗi ngẫu nhiên, 4 lần chạy lại đều
  PASS), check-js/html/architecture PASS.

## 11/11/2026 (23) — Đấu trường › Giáo viên: gọn kiểu macOS; đường dự phòng Firebase không mở 2 lần, lỗi chỉ thử lại phần lỗi

- Firebase (js/arena/arena-room.js startRelay): tạo phòng gọi mở đường dự phòng 2 lần (ngay khi tạo + khi PeerJS mở).
  Firebase tải chậm hơn PeerJS (thường gặp) → trước mở 2 đường: thêm 1 lượt ghi, và listener onSnapshot của đường 1 không
  bao giờ đóng — kể cả sau khi Thoát phòng — nên mỗi tin của em dự phòng bị tính đọc 2 lần tới khi đóng tab. Đo bằng E2E
  với code cũ: mở 2, thoát phòng còn 1 listener sống; bản mới: mở 1, thoát phòng đóng hết, PeerJS nối lại không mở thêm.
- Đường dự phòng lỗi mạng: thêm nút "Thử mở lại đường dự phòng" ở sảnh chờ — chỉ mở lại đường đó (1 lượt ghi), phòng/mã/
  học sinh đã vào giữ nguyên (trước phải Thoát phòng tạo lại = mất mã + ghi lại). Bấm liên tiếp chỉ 1 lượt. Lỗi sai quyền /
  chưa đăng nhập thì không hiện nút (thử lại vẫn hỏng). Chỉ vẽ lại dòng trạng thái, không vẽ lại cả sảnh chờ.
- Lưu Google Sheet: bấm ở màn kết quả rồi bấm tiếp ở "Lịch sử phòng" (hoặc bấm 2 lần lúc mạng chậm) → trước 2 lượt Apps
  Script; nay 1 lượt mỗi phòng, đã lưu thì không gọi lại.
- Giao diện tab Giáo viên (chỉ vai Giáo viên; màn chơi, Học sinh, Chơi một mình giữ nguyên):
  - Thẻ chế độ: bỏ tranh bìa to + bóng khối → hàng gọn (ảnh nhỏ + tên + 1 dòng), 4 cột; điện thoại 2 cột.
  - Số câu / Giây mỗi câu / Học sinh tối đa: segmented control 1 hàng. "Học sinh tối đa" chuyển lên cùng hàng (ẩn khi chọn
    Bảng điểm).
  - Bỏ nút "Tạo phòng và lấy mã" thứ 2 ở thẻ 3 (trùng thanh dính đáy) và dòng ghi chú lặp tóm tắt; thẻ 3 còn: phòng đang
    dở, cách tổ chức, lịch sử. Nút phẳng, không nổi 3D. Dòng tài khoản 1 hàng phẳng (bỏ khung xanh + emoji).
  - Toàn bộ thiết lập vừa 1 màn hình 1440×900 (trước phải cuộn ~1,7 màn).
- E2E 40/40 (sáng + tối, PeerJS/Firebase/Apps Script giả, không gọi mạng ngoài); 59 file test, check-js/html/architecture PASS.

## 11/11/2026 (22) — Đấu trường › Hành trình IC3: không chấm sai sao/xu do bất đồng bộ; bấm chặng ăn ngay lần đầu

(0 Firebase / Apps Script — xu, sao, nhiệm vụ lưu localStorage theo biệt danh.)
- Vào chặng (js/arena/arena.js playQuest, arena-quest.js go): bấm 2 chặng lúc đang tải câu → trước đây start() chạy 2 lần,
  đồng hồ trận cũ chạy ngầm trên trận mới; trận mới là Săn vàng (không giới hạn giờ) thì đồng hồ cũ chia 0 → mọi câu bị
  chấm hết giờ → sai sao/xu lưu vào hồ sơ. Nay chỉ 1 lượt tải một lúc (lượt sau báo "Đang tải chặng trước"), bản đồ khoá
  trong lúc tải, start() dừng hẳn trận đang dở trước khi vào trận mới.
- Mini-game (arena-mini.js onResult): trò gửi "result" 2 lần (vd Chơi lại trong khung trò) → trước cộng xu + sao 2 lần.
  Nay đã chốt ván thì bỏ qua.
- Gõ biệt danh rồi bấm ngay 1 chặng: ô biệt danh mất focus bắn "change" → vẽ lại cả bản đồ (id SVG cảnh nền đổi mỗi lần)
  giữa lúc nhấn chuột → mất cú bấm, phải bấm 2 lần. Nay chỉ vẽ lại khi biệt danh đổi thật.
- Tối: số sao trên chip cấp đang chọn đủ tương phản (trước 2,6:1). E2E 10/10 (sáng + tối, không gọi mạng ngoài), 59 file test PASS.

## 11/11/2026 (21) — Quản lý câu hỏi & hình ảnh: 2 tab không ghi đè nháp, lỗi 1 file chỉ thử lại file đó

- Nhiều tab (js/image-manager.js): bản nháp chung 1 khoá IndexedDB → trước đây tab lưu sau ghi đè mất bản sửa của tab kia.
  Nay nháp ghi kèm id tab; tab khác vừa lưu bản mới hơn thì KHÔNG ghi đè, báo "Sao lưu JSON rồi đóng tab này".
  BroadcastChannel báo ngay khi trang đang mở ở tab khác.
- Tải ngân hàng câu hỏi: từng file khối riêng, tự thử lại 1 lần; còn lỗi thì báo đúng file + nút "Thử lại N file lỗi" chỉ đọc
  lại file đó (file đã tải giữ trong bộ nhớ — đọc qua Apps Script là mỗi file 1 lượt). Thiếu file thì chưa mở vùng sửa
  (đẩy lúc đó sẽ ghi sai số câu của khối thiếu trong meta.json).
- Đang "Đẩy thay đổi": khoá vùng sửa + "Tải JSON cập nhật" (đẩy xong trang tải lại từ GitHub — sửa thêm lúc đẩy sẽ mất).
- Tìm câu hỏi: chờ gõ xong 200 ms (trước gom ~8.000 câu mỗi phím), gõ không dấu cũng tìm được.
- Giao diện: khung giới thiệu 6 dòng → 1 dòng + gập; nút "Đẩy N thay đổi" thôi nhấp nháy (viền vàng tĩnh).
- E2E 14/14 (sáng + tối, 2 tab thật cùng lúc), 59 file test PASS. Không thêm lượt Firebase/Apps Script.

## 11/11/2026 (20) — Tài liệu năm học: khung slide không còn "đen im lặng" khi Office Online mở chậm

- Đo thật (IC3 LV3 › Bài 1, pptx 10 MB): trình chiếu Office Online lần đầu mở 1 file > 40 giây chỉ thấy nền đen
  "SLIDE – OF –" (khung Office báo load ngay nên chữ "Đang mở bài…" tắt sớm); trình xem Drive (Xem dạng trang) 3–6 giây.
  Mở lại file đó sau: Office có sẵn bản chuyển đổi, ~4 giây. Link tải Drive vẫn trả đúng file.
- Thêm thanh trạng thái trên khung slide khi trình chiếu: cỡ file + đếm giây, sau 20 giây ghi "lần đầu thường 30–60
  giây", nút "Xem ngay dạng trang" (nhớ lựa chọn; phím M để quay lại). Không che slide; tự ẩn khi bấm vào slide, đổi
  bài/chế độ, bấm × hoặc sau 60 giây. Chỉ đổi giao diện — trang này không dùng Firebase/Apps Script.
- E2E (Office/Drive thật, sáng + tối) PASS; 59 file test PASS.

## 11/11/2026 (19) — Quản lý danh sách học sinh: không ghi trùng, lỗi phụ không báo "lỗi tải", bảng nhẹ

- Ghi dữ liệu (js/roster-manager.js):
  - Nút Lưu khoá khi đang ghi ("Đang lưu...") — trước bấm 2 lần lúc mạng chậm = 2 lệnh create → học sinh/lớp/khoá học
    TRÙNG. Đang ghi thì ×/Huỷ/bấm nền không đóng hộp thoại.
  - Lưu xong mà đọc lại bản ghi lỗi → báo "Đã lưu… KHÔNG cần lưu lại" (trước chung 1 try, báo như lưu thất bại → lưu lại).
  - 4 bước sửa dữ liệu cũ sau khi tải chạy riêng từng bước: 1 bước lỗi không còn báo "Lỗi tải dữ liệu" (khiến bấm Tải lại
    đọc lại cả nghìn học sinh vô ích).
  - Đọc toàn bộ học sinh qua repository (`studentRoster.col()`) thay `EduFirebase.db.collection` — check-architecture
    hết lỗi R3 (14/13) tồn tại từ trước.
- Bảng học sinh: vẽ 200 dòng + "Hiện thêm" (trước mỗi phím gõ vẽ lại ~2.800 dòng + ~5.600 listener; nay 1 listener cho cả
  bảng, gõ tìm chờ 160 ms); tìm không dấu ("au dinh an" ra "Âu Dĩnh Ân"); thêm lọc Trạng thái. Không thêm lượt đọc nào.
- Giao diện: 1 hàng lọc + 1 hàng thao tác (trước rải 3 hàng), hướng dẫn "Cập nhật cho học sinh" gập lại, bỏ cột avatar
  chữ cái; huy hiệu Đang học/Ngừng học đủ tương phản (trước 2,5:1). E2E 21/21 (sáng + tối), 59 file test PASS.

## 11/11/2026 (18) — Tổng quan điều phối: lỗi 1 nguồn không trắng cả trang; biểu đồ đọc được thay kiểu "mẫu"

- Tải theo TỪNG PHẦN (js/coordinator/dashboard.js, data-loader.js tách `loadRoster` / `loadResults`): trước roster +
  kết quả bài nộp chung 1 try — Google Sheet bận là trắng cả trang, thử lại đọc lại hết. Nay phần nào lỗi chỉ phần đó
  báo (kèm lý do), nút "Thử lại phần này" đọc lại ĐÚNG nguồn đó; phần đã có giữ nguyên (KPI phần thiếu hiện "—").
  Mỗi lượt tải có số thứ tự: lượt cũ về muộn không đè lượt mới. `loadAll` giữ nguyên cho nơi gọi cũ.
- Biểu đồ (js/coordinator/charts.js): bỏ nhãn (Bar)/(Line)/(Pie)/(Radar). Điểm TB theo lớp → cột ngang xếp lớp yếu
  trước, lớp < 70% màu cảnh báo, vạch đạt 70%, tooltip số bài. Xu hướng → theo tuần (dữ liệu < 3 tuần thì theo ngày),
  đường thẳng không làm mượt/không tô nền. Pie Đạt/Chưa đạt (trùng KPI) → Phân bố điểm 4 mức. Radar (trùng biểu đồ 1)
  → % học sinh đã làm bài theo lớp, lớp ít nhất trước. Màu lấy theo theme, đổi sáng/tối tự vẽ lại (không tải lại).
  Bảng Lớp × Bài thi: tô cả ô nền nhạt + chữ đậm (trước chữ trắng trên vàng/xanh nhạt ~1,5:1).
- KPI: "Chưa làm bài" thêm % sĩ số; bỏ nhấc ô khi rê chuột, hiện so le, icon nhấp nhô.
- analytics-service.js: thêm `trendByWeek`, `scoreBands`, `classStats` (test: analytics-coordinator.test.js);
  `trendByDay` tính ngày theo giờ máy (trước giờ UTC → bài nộp 0h–7h sáng bị tính sang hôm trước).
- Không thêm lượt đọc Firestore/Apps Script nào: lọc, đổi theme, vẽ lại đều dùng dữ liệu đã tải. E2E 20/20, 59 file test PASS.

## 11/11/2026 (17) — Làm bài: màu "Đã làm" không lẫn với Đúng/Sai; "Kiểm tra đáp án" mỗi câu 1 lần

- Màu (css/quiz-play.css): "Đã làm" trước dùng xanh lá — trùng màu "Đúng" khi kiểm tra; thanh tiến độ xanh lá có sọc.
  Nay ô đã làm TÔ ĐẶC màu mực như phiếu trắc nghiệm (`--done`: sáng navy/chữ trắng 14:1, tối nền sáng/chữ đậm 13:1),
  thanh tiến độ + chấm chú thích cùng màu, bỏ sọc. Xanh lá/đỏ chỉ còn cho Đúng/Sai: dấu ✓/✕ nhỏ ở góc ô câu đã kiểm tra.
  Đáp án đang chọn giữ xanh dương nhạt, câu đang xem giữ vòng viền xanh.
- Ôn luyện (js/quiz-engine.js): "Kiểm tra đáp án" mỗi câu CHỈ 1 LẦN. Trước bấm lại được ("Ẩn kết quả" → đổi đáp án →
  kiểm tra tiếp) nên thử dần tới khi đúng. Nay kiểm tra xong: ghi `State.checked[câu]`, khoá phần trả lời (inert + chặn
  click/chạm/kéo/phím ở pha capture, cả phím tắt 1–9/A–E), nút thành "🔒 Đã kiểm tra". Quay lại câu vẫn khoá và vẫn
  thấy giải thích. Chưa chọn đáp án mà bấm thì chỉ nhắc, không tính lượt. `checked` lưu cùng bài làm dở (autosave
  localStorage) nên tải lại trang vẫn khoá. Chế độ "Kiểm tra" không đổi (vốn không có nút này).
- Không đổi chấm điểm, kết quả gửi lên Firestore/Sheet. E2E 30/30 (sáng + tối), 58 file test PASS.

## 11/11/2026 (16) — Rà nốt 11 trang còn lại (học sinh, trò chơi, Đấu trường, đăng nhập, Hotspot)

- Đấu trường / Live quiz: nút "Vào phòng" chữ trắng trên `--green` chỉ 2,7:1 (cả 2 chế độ) → xanh đậm `#15803d` (5:1);
  chữ navy trên nền tối (2,27:1: "Đấu trường", "Chơi Hành trình IC3") → `--purple-ink` (arena.css, 13 chỗ, sáng không đổi).
- Bỏ gradient kiểu "mẫu AI" ở luồng học sinh: thẻ ghi nhớ + thanh mục tiêu tím→ngọc (learning-hub.css), nút trợ lý AI
  (ai-assist.css) → màu phẳng.
- Giữ nguyên có chủ đích: tiêu đề chữ gradient + emoji của 6 trò chơi (Battle Quiz, Cyber Detective, Trí nhớ, Chim Vượt Ải,
  PZ Defense, Mô phỏng máy tính), sảnh học sinh (đã chốt thiết kế; chữ logo "IC3" màu cam là logo), hoạ tiết giấy ở màn
  làm bài, lớp mờ 3px sau hộp thoại.
- Sau sửa: 0 chỗ < 3:1 ở cả 2 chế độ trên 28/28 trang (trừ chữ logo và báo nhầm của chữ gradient / lớp phủ đang ẩn).
  Chỉ CSS — không đổi Firebase/dữ liệu. 58 file test PASS.

## 11/11/2026 (15) — Độ tương phản chữ ở chế độ tối/sáng (đo tự động)

Đo tỉ lệ tương phản chữ/nền thực tế của mọi phần tử hiển thị trên 17 trang quản lý (Playwright, cả 2 chế độ).
- Tối: 19 chỗ chữ `#2f40b2` (`--purple`) trên nền tối chỉ 1,8–2,3:1 (Bộ đề, Danh sách HS, Quản lý hình ảnh, Tài liệu).
  Thêm token **`--purple-ink`** cho MÀU CHỮ nhấn: sáng = `--purple` (không đổi gì), tối = `#9fadff` (≥ 6:1). 112 chỗ
  `color: var(--purple|--accent-purple)` chuyển sang token này (chỉ thuộc tính `color`, không đụng nền/viền; bỏ qua arena.css).
- Sáng: `--text-muted` `#9ca3af` (2,5:1) → `#6b7280` (4,8:1); số liệu xanh/vàng ở Quản lý hình ảnh dùng sắc đậm khi sáng.
- Chip lọc đang chọn ở Bộ đề: bóng lõm neumorphic (tối gần như không thấy) → nền tím nhạt + viền mảnh.
- Sau sửa: 0 chỗ < 3:1 ở cả 2 chế độ trên các trang đo. Chỉ CSS/màu — không đổi Firebase/dữ liệu. 58 file test PASS.

## 11/11/2026 (14) — Bỏ dấu vết "giao diện mẫu AI" còn sót ở trang quản lý (chỉ đổi hiển thị)

Rà 17 trang quản lý bằng ảnh chụp (đăng nhập giả, Firestore giả, chặn mạng). Đa số đã phẳng từ các đợt trước; sửa phần còn sót:
- Thanh trên Bộ đề / Tổng quan điều phối: dải gradient chạy animation và chữ tiêu đề gradient → 1 màu, đứng yên.
- Avatar gradient cam→đỏ kèm bóng đỏ, thanh tiến độ / avatar học sinh gradient "kẹo" (teacher-insights) → màu phẳng.
- Bìa thẻ bộ đề: vẽ 1 màu (màu đầu của `coverGradient`) và bỏ hoạ tiết chấm bi. **Giá trị `coverGradient`/`icon`
  lưu trong bộ đề không đổi** (`coverColor()` ở dashboard.js, `flatCover()` ở exam-builder.js chỉ dùng lúc vẽ).
- Icon ✨ (`wand-magic-sparkles`) và 🚀 → icon đúng nghĩa: "Đề có sẵn" `layer-group`, "Bắt đầu làm bài" `play`,
  thông báo `circle-info`, nút AI soạn câu `pen-to-square`. Nút dùng Gemini vẫn ghi rõ "AI"/"Gemini".
- Giữ nguyên có chủ đích: trò chơi học sinh (Arena, Gọi tên, PZ Defense…), sảnh học sinh, vòng focus bàn phím,
  emoji trong tin nhắn Zalo của Thi đua, emoji bìa bộ đề GV tự chọn (là dữ liệu).
- Không đổi Firestore/Apps Script/localStorage. 58 file test + check-js/html/fa-subset đều PASS.

## 10/11/2026 (13) — Điểm danh › Lịch dạy: lịch tuần kiểu TKB Sáng/Chiều, hết khoảng trống 2 bên

- Trang dùng hết bề ngang màn hình (bỏ giới hạn 1320px). Màn rộng: "Hôm nay" + "Việc cần làm" thành cột trái,
  lịch tuần chiếm phần còn lại; màn dưới 1180px xếp chồng như cũ.
- Lịch tuần kẻ bảng như thời khoá biểu: cột Thứ 2 → Thứ 7, hàng **Sáng / Chiều**. Sheet không ghi giờ học nên
  GV bấm "Sáng"/"Chiều" trên lớp ở hàng "Chưa xếp buổi" (⇅ để đổi). Xếp theo lớp + thứ, các tuần sau tự theo;
  "Hôm nay" xếp lớp sáng trước, "Sao chép lịch" ghi rõ buổi.
- Lớp của tôi chưa đọc được thì báo ngay trên lịch, nút "Đọc lại lớp này" chỉ đọc đúng các lớp đó
  (không phải bấm "Cập nhật tất cả").
- **Tự xếp theo Lịch giảng dạy + hiện giờ dạy** (sửa 11/11: bản 10/11 chỉ đọc `teaching_timetable` — thường trống vì lưới TKB lớp
  tự điền từ Lịch tuần lúc mở, không lưu — và tra GV bằng `where active + orderBy name` cần index ghép → không xếp được gì).
  Nay đọc như tab TKB lớp: mã lớp ở Lịch tuần (`teaching_schedule.periods`, `effectivePeriods`), thiếu mới lấy TKB lớp;
  trường theo `location`/`periodSchools`; giờ ở Giờ tiết (`teaching_timetable_periods`, chưa đặt → khung mặc định).
  Mọi truy vấn chỉ `where` 1 trường hoặc `orderBy` 1 trường (không cần index ghép). Thẻ lớp hiện giờ "08:10–08:45";
  lớp dạy cả sáng lẫn chiều cùng ngày (vd 4/1 tiết 3 + tiết 7) tách 2 thẻ. Tuần chưa nhập TKB dùng TKB gần nhất
  (TKB bàn giao). Lớp không có trong TKB (dạy bù) mới phải xếp tay.
- Chi phí Firestore (`js/so-lop/tkb-source.js`, lưu `eduquiz_tkb_v2`, tự xoá v1): 2 get/tuần đang xem (Lịch tuần + TKB lớp),
  giữ 6 giờ (tuần đã qua 30 ngày, kể cả tuần trống); Giờ tiết 1 get/3 ngày; máy chưa có tuần nào → 1 lần đọc các tuần
  Lịch tuần của GV (≤ 1 lần/3 ngày); Admin không có `teacherCode` → 1 lần danh sách GV (giữ 3 ngày). Đo bằng test E2E:
  mở lần đầu 5 lượt, đổi tuần qua lại thêm 2 lượt/tuần mới, tải lại trang 0 lượt. Lỗi: không thử lại trong 30 phút,
  in `[Lịch dạy · TKB]` ra Console, dòng dưới lịch nói rõ lý do.
- Xếp tay chỉ lưu localStorage (`eduquiz_solop_v1.slots`), không Firebase, không `teacher_sync`.
  Test: `so-lop-core.test.js` (buoiOf, buoiGrid, classKey, tkbCells, tkbFor), `tkb-source.test.js` (đếm lượt đọc).

## 10/11/2026 (12) — Điền bảng tuần: tạo tab tuần sau tự động từ sổ lớp của điều phối (K3/K4/K5)

**Vấn đề:** "Tạo bảng tuần mới" chỉ lấy lớp có ô NGÀY trên sổ lớp. Điều phối thường chỉ ghi ngày tới tuần hiện tại, nên ở tuần 11 có 10/18 lớp bị thiếu: 8 lớp chưa có ngày sau tuần 10, còn 4A5 và 5A6 bỏ trống ngày từ 27/10. Ngoài ra phải đọc tab tuần trước mỗi lần, số tuần không tự chuyển sang tuần mới, và khối báo giảng K8:M12 phải gõ tay.

**Đã sửa (js/so-dau-bai/sdb-weekly.js, sdb-app.js, css/so-dau-bai.css):**
- `weekSessions`: tiết có NGÀY giữ đúng ngày. Tiết sau tiết có ngày cuối cùng, kể cả tiết đã tick hoàn thành, được xếp tiếp theo lịch hằng tuần của lớp: số tiết mỗi tuần và các thứ dạy lấy từ sổ lớp, ô THỨ được ưu tiên. Bảng đánh dấu các tiết này là "dự kiến". Khi điều phối ghi NGÀY, ngày thật sẽ thay cho ngày dự kiến.
- Tiết TKB của tab tuần đã đọc được lưu trên máy (`sodaubai_solop.tkb`), nên các tuần sau chỉ cần bấm **Đọc sổ lớp**. Lớp đổi thứ dạy thì lấy theo tiết thứ mấy trong tuần và đánh dấu "?" để kiểm tra.
- Tuần 01 tự chỉnh theo tiêu đề tab ("Tuần: 10 (Từ ngày 09/11/2026…)"). Bảng tạo tuần tự chọn tuần kế tiếp.
- Thêm nút sao chép **khối báo giảng K8:M12**: ngày đầu tuần, tiết PPCT và 2 bài của mỗi khối.
- Tab lớp bị lỗi mạng có nút **Đọc lại N tab lỗi**, chỉ đọc lại các tab đó.

**Test với dữ liệu thật của 3 sổ điều phối (route giả, không gọi Google):**

| | Trước | Sau |
|---|---|---|
| Tuần 10 | 36 tiết | 36 tiết; khối K8:M12 trùng bảng trường |
| Tuần 11 / 12 | thiếu 10 lớp | 36 / 36 tiết, 20 tiết "dự kiến" |
| Bắt buộc đọc tab tuần mỗi lần | có | không (TKB đã lưu) |
| 1 tab lỗi | đọc lại 21 tab | đọc lại 1 tab |

Firebase: 0. Apps Script: 0. Chỉ đọc CSV công khai của Google Sheet như trước.

## 10/11/2026 (11) — Sổ đầu bài: tự điền buổi/tiết khi TKB chưa có lớp; gợi ý nhận xét Ưu điểm/Hạn chế ngay khi ghi tiết

Thầy cô thấy (so-dau-bai.html, khung Ghi tiết dạy — nhất là khi mở từ nút "Ghi sổ" của Điểm danh):
- Lớp có buổi trên sổ lớp nhưng **TKB của sổ chưa có lớp đó hôm đó**: trước luôn điền "Tiết 1 buổi sáng" (mọi lớp như vậy
  cùng chồng lên Sáng 1). Nay đoán theo thứ tự, chỉ từ dữ liệu trên máy:
  1. lần gần nhất (8 tuần) đã ghi lớp đó **cùng thứ** — gồm cả tiết lưu từ "Điền bảng tuần" của trường;
  2. **giờ điểm danh** ở trang Điểm danh (cùng ngày): trước 13:15 là Sáng, sau là Chiều; tiết theo giờ vào tiết
     (Cài đặt → mới: "Vào tiết 1 buổi sáng/chiều", "Phút mỗi tiết", "Ra chơi sau tiết 2"; mặc định 7:15 · 14:00 · 35 · 20);
  3. không có gì thì như cũ, nhưng chọn tiết còn trống (không chồng lên lớp khác).
  Khung ghi hiện dòng "Buổi, tiết theo giờ điểm danh 14:50 — kiểm tra lại" và mở sẵn ô buổi/tiết; danh sách hiện "Tiết 2?".
- **Nhận xét gợi ý**: tiết mới tự điền Ưu điểm + Hạn chế theo bài (ngân hàng nhận xét IC3 + "Kiến thức cần đạt" của bài nếu
  đã đọc bảng tuần trước đó), có nhắc vắng nhiều. Nút **Gợi ý khác** đổi câu. Đổi bài / đổi danh sách vắng thì gợi ý theo;
  ô thầy cô đã tự gõ không bị ghi đè. Tiết đã ghi trước đây không tự đổi.
- Điểm danh ghi lại giờ bắt đầu điểm danh của từng buổi (chỉ trên máy, xoá sau 14 ngày) để Sổ đầu bài dùng.

Test (Playwright, sổ lớp giả 3 lớp dạy thứ 3 + TKB chỉ có 4.4; bản cũ → mới):
| Lớp | Bản cũ | Bản mới |
|---|---|---|
| 5.2 (thứ 3 tuần trước ghi Chiều tiết 3) | Sáng 1 | Chiều 3 (theo lần trước) |
| 5.5 (điểm danh lúc 14:50) | Sáng 1 | Chiều 2 (theo giờ) |
| 4.1 (không có dữ liệu) | Sáng 1 (chồng 2 lớp kia) | Sáng 1, ghi "chưa rõ tiết" |
| Nhận xét khi mở từ Điểm danh | trống | điền sẵn, "Gợi ý khác" đổi được, chữ tự gõ giữ nguyên khi đổi bài |

Firebase: 0 (sổ, TKB, sổ lớp, ngân hàng nhận xét đều trên máy / file tĩnh). Apps Script: 0. Không đọc mạng thêm khi mở khung ghi.

## 10/11/2026 (10) — Đấu trường, Chơi một mình: lỗi mạng báo đúng + Thử lại phần lỗi; 2 tab không mất xu; giao diện phẳng

Học sinh thấy (arena.html, thẻ Chơi một mình):
- Công tắc Hành trình IC3 | Đấu tự do thành thanh chọn phẳng cùng kiểu thanh vai (bỏ viền nâu dày, bóng khối, vòng tròn icon).
  Nút Linh vật và ô ảnh đại diện bỏ khối nổi; icon tiêu đề thẻ nhạt đi. Thẻ chế độ có tranh giữ nguyên.
- Tải bộ câu lỗi mạng: báo "Không tải được bộ câu này" + nút **Thử lại**. Bộ "Trộn mọi chủ đề" thiếu vài phần thì vẫn chơi
  được phần đã tải, có báo thiếu.

Lỗi đã sửa (Playwright, chặn data/ic3 giả lỗi mạng; bản cũ đều tái hiện được):
| Tình huống | Trước | Sau |
|---|---|---|
| Mạng lỗi khi tải bộ câu | báo nhầm "không có câu thuộc dạng đã chọn", tự mở mục Dạng câu, không có cách tải lại ngoài F5 | báo lỗi mạng + Thử lại (chỉ tải phần lỗi) |
| Đổi bài → Trộn mọi chủ đề → bài cũ (3 lần đổi) | 9 lượt tải file | 1 (file đã tải nhớ trong phiên) |
| Hành trình: chặng tải lỗi | "Chủ đề này chưa có câu hỏi" | báo lỗi mạng, bấm lại chỉ tải phần lỗi |
| 2 tab Đấu trường: tab 1 được +25 xu, tab 2 đổi cài đặt | xu về 8 (mất 25) | 33 ở cả 2 tab |
| Giáo viên: tài khoản bị từ chối, đổi tab rồi quay lại | kẹt "Đang kiểm tra tài khoản..." | giữ đúng thông báo |

Firebase: không thêm lượt nào. Chơi một mình vẫn 0 Firebase; cổng Giáo viên vẫn chỉ nghe đăng nhập 1 lần.
Apps Script: không đổi.

## 10/11/2026 (9) — Điểm danh: 1 lớp lỗi chỉ đọc lại lớp đó; nháp không còn ghi nhầm lớp/nhầm bạn; giao diện gọn

Thầy cô thấy (diem-danh.html):
- "Hôm nay": mỗi lớp 1 dòng mảnh, kèm nhãn **chưa điểm danh / nháp chưa ghi / đã điểm danh**; hết thanh cuộn lồng trong thẻ.
  Nút chữ nhỏ "Ghi sổ" · "Điểm danh" (lớp đã điểm danh thì nút nhạt đi). Bỏ icon trước tiêu đề mục, nút góc 8px, viền 1px.
- Thẻ Các lớp: lớp đọc lỗi có chữ đỏ + nút **Đọc lại lớp này** (chỉ đọc đúng lớp đó). Dòng trên báo "N lớp lỗi" riêng.
- Đang mở lớp khác (còn tải): danh sách lớp cũ mờ đi.
- Ghi vào Sheet mà trong lúc chờ có sửa thêm: phần sửa thêm vẫn là nháp, có nhắc "bấm Ghi lần nữa".
- "Đồng bộ ngay" khoá 20 giây sau mỗi lần bấm.

Lỗi dữ liệu / bất đồng bộ đã sửa (Playwright, Sheet + Apps Script giả; bản cũ đều tái hiện được):
| Tình huống | Trước | Sau |
|---|---|---|
| Bản đọc trên máy bị dọn (bộ nhớ đầy / Sổ đầu bài dọn) rồi mở trang | đọc lại **cả 6/6 lớp** (sổ riêng tư: mỗi lượt là Apps Script) | chỉ 4 lớp của tôi |
| Chọn lớp B (đang tải) rồi bấm tên ở danh sách lớp A còn hiện | nháp ghi vào **lớp B** theo dòng của lớp A | vào lớp A (lớp đang hiện) |
| Sửa thêm 1 bạn trong lúc đang ghi vào Sheet | mất phần sửa thêm | còn trong nháp |
| Điều phối chèn 1 dòng học sinh, nháp cũ còn | **bạn mới chèn bị đánh vắng** | nháp dòng lệch tên bị bỏ |
| 2 tab Điểm danh: tab 1 điểm danh, tab 2 bấm ★ | nháp tab 1 mất | còn |
- 2 tab: tab cũ lưu đè cả link sổ cũ → teacher-sync coi là "thay đổi" và ghi đè lên `teacher_sync/{uid}` (1 lượt ghi
  Firestore + mất link mới). Nay tab nhận bản lưu của tab kia (sự kiện storage) trước khi lưu.
- Cùng 1 lớp đang đọc (mở lớp + "Cập nhật tất cả" + tự đọc lại) → dùng chung 1 lượt, không đọc trùng.
- Lần mở lớp cũ về muộn (chờ tên bài) không đè lớp mới; bảng Các lớp vẽ lần cũ về muộn cũng bỏ.
- Bản CSV lưu trên máy bỏ ô trống cuối dòng (giữ số dòng): lớp mẫu 3.176 → 562 ký tự, ít bị dọn vì đầy bộ nhớ.
  Sổ đầu bài, Trang quản lý đọc bản này như cũ.
- Nháp lưu thêm tên học sinh theo dòng; Sổ đầu bài (vắng lấy từ nháp) cũng bỏ dòng lệch tên.

Firebase: không thêm lượt nào (đọc Sheet là link Google; teacher-sync vẫn 1 lượt đọc/2 giờ). Bớt: ghi đè `teacher_sync` từ tab cũ.
Apps Script: không đổi máy chủ; sổ riêng tư bớt lượt khi bản đọc bị dọn hoặc 1 lớp lỗi.

## 10/11/2026 (8) — Đấu trường: màn vào phòng gọn; đường dự phòng không còn sót listener Firestore

Học sinh thấy (arena.html):
- Thanh chọn vai thành 3 nút phẳng trong 1 khung (vai đang chọn: nền trắng + gạch màu dưới), bỏ nền chuyển màu,
  bóng khối và biểu tượng nhún. Điện thoại: chỉ chữ, không xuống dòng.
- Thẻ vào phòng: bỏ cảnh lớp học vẽ phía sau (không còn dựng SVG), bỏ mặt cười tròn nổi trên thẻ, bỏ nút phập phồng.
  Tiêu đề "Vào phòng của lớp" (kèm Linh vật nhỏ), 1 dòng dẫn. 3 bước cách chơi thành 1 dòng chữ (ẩn trên điện thoại).
  "Chưa có mã phòng? Chơi Hành trình IC3" thành dòng liên kết (trước: khung vàng viền dày, điện thoại bị chia 3 cột).
- Gõ 0, 1, O, I, L vào ô mã: trước bị xoá âm thầm; nay dòng nhắc "Mã không có số 0, 1 và chữ O, I, L." đổi màu cam.

Firebase — đường dự phòng (học sinh không nối thẳng được máy giáo viên, js/arena/arena-relay.js):
- `close()` bỏ qua khi kết nối CHƯA mở → gõ sai mã / hết giờ chờ / lỗi rồi bấm Thử lại: mỗi lần sót 1 listener trên
  arena_relay/{mã}. Phòng mở sau bằng mã đó (hoặc giáo viên mở lại phòng cũ) thì MỖI listener sót bị tính 1 lượt đọc
  ở mọi lần máy giáo viên ghi (~1 lần/giây trong trận). Phòng đóng (document xoá) cũng không huỷ listener.
  Nay đóng luôn huỷ listener; phòng đóng tự đóng hẳn; arena-room.js đóng kết nối hỏng trước khi nối lại.
  Test (Firestore giả): 3 lần thử mã sai → trước 4 listener sót, phòng mở thì 3 kết nối đã bỏ vẫn nhận tin; nay 0.
- Đã rà: câu hỏi là file tĩnh (data/ic3), chọn bộ khác không gọi Firebase; học sinh nối thẳng 0 lượt Firebase.
Phòng/trận không đổi giao thức. Apps Script: không đổi.

## 10/11/2026 (7) — Lịch giảng dạy: xuất của 1 GV không đọc cả đội; đổi tuần nhanh / 2 người cùng sửa không hỏng dữ liệu

Thầy cô thấy (teaching-schedule.html, tab Lịch tuần):
- Cạnh ô Tuần: nút ‹ › và "Tuần này" (phím ← → khi không gõ chữ). Tuần đã xem mở lại không tốn lượt đọc.
- Ô tìm: gõ không dấu vẫn ra ("dang thi" → ĐẶNG THỊ…), nhiều từ thì khớp đủ các từ; dòng nhỏ "12/60 giáo viên khớp".
- Lưu lịch mà máy khác vừa sửa đúng lịch đó sau khi mình mở: hỏi lại (OK = ghi đè, Huỷ = giữ bản kia và hiện lên bảng).

Lỗi dữ liệu / bất đồng bộ đã sửa (đã thử lại trên bản cũ: đều tái hiện được):
- Chọn tuần A rồi tuần B thật nhanh: A về sau B → bảng hiện lịch tuần A dưới nhãn tuần B; bấm Sửa rồi Lưu là ghi lịch
  tuần A vào tuần B. Nay lần chọn cũ về muộn bị bỏ.
- Đang lưu thì đổi tuần: lượt đọc lại sau khi lưu gắn lịch tuần cũ vào bảng tuần mới. Nay không đụng bảng tuần khác.
- 2 người cùng sửa lịch 1 giáo viên: người lưu sau ghi đè mất phần của người trước mà không biết.
- 1 giáo viên thiếu tên/mã (doc nhập dở) → ô tìm + "Xuất PDF tất cả" báo lỗi `toLowerCase`.

Firebase (Firebase giả cỡ thật: 60 GV × 12 tuần, scratchpad ts_test.py / ts_ct.py; cũ → mới):
| Thao tác | Trước | Sau |
|---|---|---|
| Phiếu công tác 1 GV, khoảng ngày 4 tuần chưa mở | 180 (lịch cả đội 3 tuần) | 3 (đúng doc của GV đó) |
| PDF lịch 1 GV có trang "cuối tháng" chưa mở | 60 | 1 |
| Lưu lịch 1 GV | 1 đọc lại sau khi ghi | 1 đọc trước khi ghi (kiểm tra xung đột), 0 sau |
| Sau khi lưu, đổi tuần rồi quay lại tuần đó (mỗi lần) | 60 (tuần đó đọc thẳng máy chủ tới khi đóng tab) | 0 |
Mở trang / mở lại / tìm / chuyển tab không đổi (cold 504 do ảnh đại diện + GV, mở lại 0). Apps Script: không đổi.
js/services/schedule-read-cache.js: thêm `put` (ghi bản đúng vào bản đệm sau khi lưu, bỏ cờ "đọc thẳng máy chủ" của
đúng khoá đó; lệnh ghi kế tiếp lại bỏ) và `peek` (xem bản đệm, không đọc máy chủ) — có test. Bộ Firebase giả: thêm
`window.__FS_SEED` để kịch bản đo tự nạp dữ liệu riêng.

## 10/11/2026 (6) — Quản lý tài khoản: bảng gọn, tìm/lọc, sửa từng người trong 1 bảng; lưu không đọc lại cả danh sách

Admin thấy (admin-users.html):
- Ô tìm (tên, email, trường, lớp, Mã NV; phím `/`) + các tab lọc có số đếm: Tất cả · Cần xử lý · Chờ duyệt · Giáo viên ·
  Điều phối/QT trường · Quản trị viên · Học sinh. "Cần xử lý" gom tài khoản chờ duyệt, điều phối chưa gán trường,
  giáo viên chưa gán lớp / thiếu trường của lớp đang dạy / chưa liên kết Mã NV — dòng có nhãn cảnh báo vàng.
  Tìm và lọc chạy trên dữ liệu đã có: 0 lượt đọc. Mở thẳng `admin-users.html?q=<email>` là lọc sẵn 1 người.
- Mỗi dòng chỉ tóm tắt (thẻ trường, thẻ lớp, Mã NV); 60 dòng/lần, "Xem thêm". Điện thoại: mỗi tài khoản 1 thẻ.
- Bấm "Sửa" (hoặc nhấp đúp dòng) → bảng trượt bên phải: vai trò, trường (tìm + tích, thẻ bỏ được), lớp theo trường
  (tìm, "Chỉ trường đã chọn", lớp của GV khác ghi tên GV), Mã NV (ô chọn có tìm, ghi rõ mã đã gán cho ai).
  Chọn lớp là trường tự thêm theo (đến khi sửa tay ô trường). Chân bảng ghi "Sẽ lưu: …"; 1 nút Lưu cho tất cả.
- Đổi vai trò không còn ghi ngay khi chọn nhầm trong danh sách; cấp/bỏ quyền Quản trị viên phải xác nhận.

Lỗi dữ liệu / bất đồng bộ đã sửa:
- Ô chọn nhiều giữ Ctrl: bấm không giữ Ctrl là mất hết trường/lớp đã chọn rồi lỡ tay Lưu → nay là ô tích từng mục.
- Bỏ gán lớp theo danh sách lớp cũ (đệm tới 12 giờ) xoá mất giáo viên mà máy khác vừa gán. Nay trước khi ghi đọc lại
  đúng các lớp sắp đổi; lớp đã đổi ở máy khác → không ghi gì, cập nhật danh sách và báo xem lại.
- Lưu nhanh 2 người liên tiếp: 2 lần sửa bản đệm chen nhau làm mất lần trước (mở lại trang thấy dữ liệu cũ). Nay ghi
  bản đệm tuần tự từ bộ nhớ. Lần tải cũ về muộn không vẽ đè lần tải mới.
- Vai trò + trường + Mã NV gộp 1 lệnh ghi (trước 3 nút, lỗi giữa chừng là lệch nửa vời). Giáo viên bị chuyển lớp đi
  được đặt lại "Trường được xem" theo lớp còn lại ngay.

Firebase (đo bằng Firebase giả cỡ thật, 121 tài khoản / 150 lớp / 3.000 học sinh):
| Thao tác | Trước | Sau |
|---|---|---|
| Lưu lớp cho 1 giáo viên (chuyển 1 lớp) | 396 đọc (đọc lại users, classes, teaching_teachers) | 20 đọc (1 lớp + 19 học sinh của lớp đó) |
| Đổi vai trò / trường / Mã NV | 0 đọc, mỗi mục 1 lệnh ghi | 0 đọc, 1 lệnh ghi |
| Nút "Cập nhật" mới / sau Nhập GV từ Excel | đọc lại 121 tài khoản | 2 lượt (chỉ tài khoản mới tạo / vừa sửa) |
| Tìm, lọc, mở bảng sửa | — | 0 |
| Phần tử trong bảng | ~38.800 (31.097 `<option>`) | ~1.000 |
Mở trang lần đầu / mở lại không đổi (3.172 / 0). Apps Script: không đổi (mỗi mục đổi vẫn 1 dòng nhật ký như trước).
Bộ Firebase giả (scripts/measure-firestore/fake-firebase.js): doc trả về từ truy vấn nay có `ref` ghi được (batch.set(d.ref)).

## 10/11/2026 (5) — Sảnh gọn kiểu macOS: tiêu đề 1 hàng, bỏ robot, bỏ khoảng trống

Học sinh thấy (index.html — vẫn nền trời xanh, 3 màu 3 bước):
- Tiêu đề thành 1 hàng thấp như thanh công cụ: "EduQuiz IC3" + khẩu hiệu bên trái; bên phải 3 mảng kỹ năng (chấm màu +
  tên: Máy tính căn bản · Ứng dụng chính · Cuộc sống số, 3 chấm chồng nhau thay sơ đồ 3 vòng tròn to) và "Dành cho thầy cô".
  Bỏ chữ in hoa cỡ lớn.
- Màn rộng: nội dung bám lên trên thay vì canh giữa theo chiều dọc → hết dải trống trên tiêu đề; khung 3 bước lên cao ~50px.
- Thanh trái: bỏ robot hoạt hình; "Kết quả của em" thành nhóm thứ 2 ngay dưới menu (tiêu đề nhóm chữ nhỏ màu xám, không
  đóng khung) thay vì bị đẩy xuống đáy.
- Điện thoại: tiêu đề + nút Dành cho thầy cô, ẩn hàng 3 mảng kỹ năng để nhường chỗ cho các bước.
Bản trước nằm ở commit ef6824c (css/lobby-skin.css, index.html) nếu cần quay lại sơ đồ 3 vòng tròn.

## 10/11/2026 (4) — Lịch chọn ngày tiếng Việt; ô chọn đẹp ở Đấu trường, Góc học tập, Thi đua

Học sinh thấy:
- **Đặt ngày thi** (sảnh): bấm bút chì không còn hiện ô "mm/dd/yyyy" lơ lửng và lịch tiếng Anh bật ra góc màn hình. Nay là lịch
  tiếng Việt (`js/ui-date.js`) mở ngay dưới nút: tuần bắt đầu Thứ Hai, T7/CN màu cam, ngày đã qua bị gạch, hôm nay có vòng
  tròn, dòng dưới "Thứ Sáu, 20/11/2026 · còn 11 ngày", nút **Xoá ngày thi**; điện thoại là tấm trượt; dùng được phím mũi tên.
- Ô chọn có tìm kiếm (như sảnh) ở: **Đấu trường** (Chương trình, Cấp độ, Bài/chủ đề), **Góc học tập** (chọn học sinh, cấp độ
  lộ trình — có ảnh chữ cái), **Thi đua** (lớp, loại lớp, số tổ, trường/lớp có sẵn, học sinh đổi quà). Các trang này giữ nguyên
  màu/viền của trang (chế độ `ss-keep`: nút mang class của `<select>` gốc), chỉ thay bảng chọn; ô nhỏ trong bảng học sinh
  của Thi đua giữ kiểu cũ cho gọn.
Kỹ thuật: trang bật bằng `<script src="js/ui-select.js" data-auto="select.ar-input">`; ô vẽ thêm sau (Góc học tập, Thi đua)
tự được bọc. Chế độ tối: màu nhấn sáng hơn cho đủ tương phản trên nền tối.
Đã thử trên Chrome (1366px và 390px, tối): đổi Chương trình ở Đấu trường → Cấp độ đổi theo; Thi đua đổi Loại lớp → giá trị
đúng; đặt/đổi/xoá ngày thi; không lỗi JS, không cuộn ngang. Test: `ui-date.test.js` (9 ca), `ui-select.test.js` thêm ca chữ cái.
Chưa làm: ô ngày ở trang giáo viên (Sổ đầu bài, Lịch giảng dạy) vẫn dùng lịch của trình duyệt; ô chọn trang quản lý giữ nguyên.

## 10/11/2026 (3) — Sảnh học sinh: ô chọn Trường / Lớp / Họ và tên đẹp hơn, có tìm kiếm

Học sinh thấy (index.html, giữ nguyên giao diện sảnh xanh da trời):
- 6 ô chọn (Trường, Lớp, Họ và tên, Chương trình, Cấp độ, Bài luyện tập) không còn danh sách xám của hệ điều hành: bảng chọn
  theo màu của bước (xanh dương · xanh lá · cam), mục đang chọn có ✓, nhóm bài có tiêu đề, có chế độ tối.
- **Tìm tên không dấu**: gõ "khoa", "nguyen van an" hoặc chữ đầu "nva"; chữ khớp được tô; chân bảng "2/36 học sinh".
  Tên học sinh có ảnh chữ cái đầu (họ + tên). Ô chưa chọn hiện số mục ("36 học sinh", "18 lớp").
- **Tự sang bước sau**: chọn Trường xong tự mở danh sách Lớp, chọn Lớp xong tự mở Họ và tên.
- Bàn phím: ↑ ↓ Enter Esc Home End, gõ chữ trên ô để tìm ngay. Điện thoại: bảng chọn thành tấm trượt từ dưới lên, chữ to.
  Chữ to (kid-mode) và giảm chuyển động được tôn trọng.
Kỹ thuật: `js/ui-select.js` + `css/ui-select.css` bọc ngoài `<select>` gốc — `<select>` vẫn giữ giá trị, code cũ (lobby-roster,
quiz-engine, main, Mã lớp gán `.value`) không đổi; bảng tự cập nhật khi option/khoá/ô cần chọn đổi. 0 Firebase, 0 Apps Script.
Đã thử trên Chrome (sáng/tối, 1530px và 390px): chọn Trường → Lớp tự mở → Họ và tên tự mở → bước 1 ✓; gõ "khoa" ra 2/36;
gán `.value` bằng code vẫn hiện đúng. Test: `node js/services/__tests__/ui-select.test.js` (18 ca).

## 10/11/2026 (2) — Điều phối / Quản trị trường chỉ đọc lớp của trường mình

Đo: mỗi nhân sự trường mở Quản lý lớp (và Dashboard điều phối) đọc **cả 150 lớp mọi trường** mỗi ngày, trong khi chỉ dùng
~4 lớp của trường mình; Quản lý lớp còn hiện lớp trường khác kèm nút Sửa/Xoá.
- `EduRepositories.class.listForSchools(schools)`: nhân sự trường → `where school in [trường được gán]` (≤ 10/truy vấn, không
  orderBy → không cần index, sắp tên ở máy); Admin → mọi lớp như cũ; chưa gán trường → 0 lớp. Dùng ở Quản lý lớp + Dashboard điều phối.
- Đo lại (điều phối 1 trường): lớp **150 → 4 lượt** mỗi lần tải; Quản lý lớp lần đầu 333 → 187, hôm sau 267 → 121.
  Giao diện: bảng Lớp chỉ còn lớp Trường 9. Admin không đổi (150 lớp).
- Test thêm 4 ca trong `js/repositories/__tests__/admin-delta.test.js`.
Còn lại: rules `classes` vẫn cho Điều phối/Quản trị trường GHI lớp của mọi trường (giao diện đã không còn hiện) — nên siết theo
`schoolId` khi cập nhật rules (docs/architecture/AUDIT-2.0.md §4); danh sách 106 giáo viên đã duyệt vẫn đọc 1 lần/ngày/người
(thu hẹp cần composite index).

## 10/11/2026 — Admin: Quản lý tài khoản + Danh mục trường chỉ đọc phần thay đổi

Đo (Firebase giả cỡ thật, 121 tài khoản, 40 trường; mở lại nhiều mốc trên cùng 1 máy):

| Admin mở lại | Trước | Sau |
|---|---|---|
| Quản lý tài khoản, tab mới / sau 15 phút | 122 lượt (đọc lại cả `users`) | **3 lượt** |
| Quản lý tài khoản, bản tra cứu trường/lớp hết hạn 12 giờ | 366 (đọc lại cả `users` kèm tra cứu) | 247 (chỉ tra cứu; `users` vẫn phần thay đổi) |
| Danh mục trường, sau 5 phút / tab mới | 41 | **1** (bản đệm 6 giờ dùng chung) |
| Danh mục trường ngay sau Quản lý tài khoản | 41 | **1** |

- `users`: bản đệm bền IndexedDB (mọi tab), đọc đủ 24 giờ/lần (bắt tài khoản bị xoá, người dùng tự đổi tên/email — rules
  không cho họ ghi `updatedAt`); giữa các lần chỉ hỏi `createdAt >` (tự đăng ký) + `updatedAt >` (Admin vừa sửa) = 2 lượt.
  Mọi lệnh ghi qua `EduRepositories.user` và 2 lô tự đồng bộ trường trên trang đóng dấu `updatedAt`.
  Đã thử: tài khoản tự đăng ký + Admin máy khác đổi vai trò → mở lại sau 2 giờ thấy cả hai, 3 lượt đọc.
  Đường phần thay đổi vẫn mồi bản đệm "giáo viên đã duyệt" (`UserRepository.primeApproved`) như khi đọc đủ: mở Quản lý lớp
  ngay sau đó không đọc lại ~106 tài khoản (đo bằng flow.py: admin-users → +2h → admin-users → roster-manager).
- `schools`: `listAll()` qua bản đệm dùng chung 6 giờ (BaseRepository cacheMs); sửa/ngừng/tạo trường trên máy này bỏ bản đệm
  ngay (`ensureFromNames` nay cũng bỏ); trường do máy Admin khác tạo hiện sau ≤ 6 giờ.
- Test: `node js/repositories/__tests__/admin-delta.test.js` (9 ca); `user-repository.test.js` cập nhật theo `updatedAt`.
Không đổi rules/index (Admin được ghi mọi field `users`/`schools`/`teaching_teachers`; truy vấn 1 trường dùng index tự động).

## 09/11/2026 (8) — Dò hạn mức Firestore toàn dự án; Lịch giảng dạy: danh sách giáo viên chỉ đọc phần thay đổi

Đo bằng Firebase giả cỡ thật (`scripts/measure-firestore/fake-firebase.js`: 3.000 HS, 120 tài khoản GV, 60 GV lịch dạy),
mở 28 trang theo vai admin / giáo viên / điều phối, mỗi trang mở lần đầu rồi mở lại sau 30 phút, 2 giờ, 1 ngày:
- Phần lớn trang: 0–2 lượt/lần mở. Trang học sinh (index, arena, trò chơi…): 0.
- Trang admin (admin-users, roster-manager, admin-schools) máy mới đọc ~3.000 HS 1 lần rồi chỉ hỏi phần thay đổi — đúng thiết kế.
- **Rò lớn nhất: Lịch giảng dạy (giáo viên mở nhiều nhất)** — bản đệm danh sách giáo viên hết hạn 1 giờ nên mở lại sau 1 giờ
  hoặc hôm sau đọc lại đủ 60 doc: **63 lượt/lần mở**. 50 GV × 3 lần/ngày ≈ 9.000 lượt/ngày (~30% ngân sách 60%).

Sửa:
- `EduScheduleReadCache.teachers()` (js/services/schedule-read-cache.js): đọc đủ 7 ngày/lần (bắt GV bị xoá), giữa các lần
  quá 1 giờ chỉ hỏi `teaching_teachers where updatedAt > mốc` (không ai sửa = 1 lượt). Dùng chung Lịch tuần, TKB, Xăng xe.
- Mọi lệnh ghi giáo viên đóng dấu `updatedAt` (EduRepositories.teachingTeacher create/update/upsert + nhập lịch từ Excel).
  Ghi ở máy này → bỏ bản đệm, đọc đủ ngay (thấy liền GV vừa thêm/sửa).
- Kết quả đo giáo viên: mở lại sau 2 giờ **63 → 4 lượt**, hôm sau **63 → 4 lượt**; mở lần đầu không đổi (253).
  Ước tính tiết kiệm ~8.000 lượt đọc/ngày. Thêm/sửa GV ở máy khác thấy sau ≤ 1 giờ; GV bị xoá hẳn có thể còn hiện ≤ 7 ngày
  ở máy khác (máy admin thấy ngay).
- Công cụ đo: Firebase giả có thêm `DocumentReference`/`CollectionReference` như SDK thật, nên đo được cả việc xoá bản đệm khi ghi.
- Test: `node js/services/__tests__/schedule-teachers-delta.test.js` (10 ca: đọc đủ, 0 lượt trong 1 giờ, phần thay đổi,
  mốc, 7 ngày, doc chưa có dấu, mất mạng, ghi ở máy này).

Còn lại (chưa sửa, chi phí thấp): admin-users mở lại sau 2 giờ đọc lại 121 tài khoản (chỉ admin); admin-schools đọc 40 trường
mỗi 5 phút (chỉ admin); điều phối mở Quản lý lớp lần đầu đọc cả 150 lớp mọi trường.
Không đổi rules/index — triển khai chỉ cần đẩy web.

## 09/11/2026 (7) — Sổ đầu bài: In/PDF có ngay tiết của bảng tuần (không cần bấm Sao chép)

Sửa: trước đây tiết chỉ vào sổ khi bấm "Sao chép để dán vào Sheet", nên mở In & xuất file thấy "Không có tiết dạy" và tên ký cũ.
- Đọc bảng tuần là lưu luôn các tiết đã qua (vắng + nhận xét) vào sổ; sửa ô vắng/nhận xét, Đổi câu cũng lưu ngay.
- In & xuất file: nút **Lấy từ bảng tuần** (dùng link đã dán ở Điền bảng tuần); tuần đang xem trống thì tự lấy 1 lần khi mở trang.
- Đầu bản in lấy theo tab tuần: dòng UBND (vd UBND XÃ BÌNH HƯNG) + tên trường đầy đủ (TRƯỜNG TIỂU HỌC PHONG PHÚ 2).
- "Từ ngày … đến ngày …" tính tới ngày dạy cuối theo Cài đặt (T2–T6 → thứ Sáu), như mẫu trường. Bản in không còn dòng
  chú thích "Bản in đúng mẫu…" và thông báo nổi.
Đã thử trên Chrome: sổ trống, tên GV Nguyễn Hoài Bảo → mở In → tự lấy 16 tiết tuần 10, ký Nguyễn Văn Hùng · Trần Văn Diện ·
Trần Hoàng Minh. 0 Firebase, 0 Apps Script.

## 09/11/2026 (6) — Sổ đầu bài: tên ký bản in lấy theo bảng tuần của trường

- Đọc tab tuần ở "Điền bảng tuần" → lấy 3 tên dưới dòng GVBM · TỔ TRƯỞNG · PHÓ HIỆU TRƯỞNG (vd Nguyễn Văn Hùng · Trần Văn Diện ·
  Trần Hoàng Minh) ghi vào Cài đặt của sổ (Giáo viên bộ môn, Tổ trưởng, Phó hiệu trưởng) → bản in PDF và Excel ký đúng 3 tên.
  Có thông báo khi tên đổi; vẫn sửa tay được ở Cài đặt (lần đọc bảng tuần sau sẽ lấy lại tên trên Sheet). 0 Firebase, 0 Apps Script.

## 09/11/2026 (5) — Điền bảng tuần: tự đọc sổ lớp của Điều phối, nhận xét theo Kiến thức cần đạt, tạo bảng tuần mới

Giáo viên thấy (so-dau-bai.html → Điền bảng tuần):
- Khung **Sổ lớp của Điều phối**: dùng luôn link sổ đã có ở trang Điểm danh (cùng trường), hoặc dán link các file
  FORM QUẢN LÝ LỚP 3/4/5 ngay tại đây (trình duyệt không đọc được thư mục Drive — chép link từng file). Bấm Đọc bảng tuần
  là đọc luôn mọi tab lớp + tab BÁO GIẢNG, không cần mở Điểm danh trước.
- **Vắng lấy thẳng từ sổ lớp** (ký hiệu V của buổi đó; bản nháp chưa ghi của Điểm danh được tính trước). Sổ lớp chưa ghi ô
  NGÀY thì khớp theo tiết PPCT.
- **Nhận xét theo "Kiến thức cần đạt"** của bài (tab BÁO GIẢNG): Ưu = 1 mục tiêu ("HS trình bày được …"), Hạn chế = mục tiêu
  khác ("Một số HS chưa phân biệt được …"); ôn tập / luyện thi / bài không có mục tiêu vẫn dùng bộ câu chung. Tab tuần ghi
  sai bài thì nhận xét theo bài sổ lớp ghi đã dạy.
- **Đối chiếu tab tuần với sổ lớp**: báo tiết ghi sai PPCT (vd 3.4 – 12/11: PPCT ghi 8, sổ lớp là tiết 12), sai bài
  (3.2 – 11/11: ghi Bài 10, sổ lớp là Bài 9), buổi sổ lớp không có; riêng 1 dòng các lớp sổ lớp chưa ghi ô NGÀY.
- **Tạo bảng tuần mới từ sổ lớp** (chọn tuần): mọi lớp có ngày dạy trong tuần → dòng A:J (ngày, lớp, tiết TKB theo tab tuần
  vừa đọc, PPCT, tên bài như BÁO GIẢNG, vắng + nhận xét nếu đã qua, GV). Sao chép → tạo bản sao tab tuần trước → bấm A9 →
  Ctrl+Shift+V; kèm dòng tiêu đề tuần + số tiết từng GV để dán. Lớp chưa có ngày dạy trong tuần được liệt kê để điền tay.

Chi phí: **0 Firestore, 0 Apps Script.** Mỗi lần đọc: tối đa 1 lượt `htmlview` mỗi sổ (nhớ 7 ngày), 1 lượt CSV mỗi tab lớp
(dùng lại bản Điểm danh nếu mới hơn 30 phút), 1 lượt tab BÁO GIẢNG mỗi sổ (nhớ 7 ngày) — đều là link công khai của Google.
Bảng lớp (có ngày sinh HS) chỉ giữ trong bộ nhớ trang, không lưu thêm; localStorage `sodaubai_solop` chỉ có danh sách tab
và Kiến thức cần đạt. Đã thử trên Chrome với 3 sổ thật của TiH Phong Phú 2: đọc 18 lớp, 13/16 tiết có vắng từ sổ lớp,
bảng tuần 11 có 16 dòng. Test: `node js/so-dau-bai/__tests__/sdb-weekly.test.js`.

## 09/11/2026 (4) — Sổ đầu bài: "Điền bảng tuần" của trường (vắng + nhận xét, sao chép dán vào Sheet)

Giáo viên thấy (so-dau-bai.html → mục mới **Điền bảng tuần**):
- Dán link tab tuần của trường ("BẢNG THEO DÕI, NHẬN XÉT…", vd tab Tuần 10) → **Đọc bảng tuần**. Trang tự chọn các tiết
  có tên mình ở cột GV (đổi được ở ô Giáo viên).
- Mỗi tiết đã qua tự có **vắng** (ưu tiên Điểm danh trên sổ lớp, rồi sổ đầu bài, rồi ô đã có trên Sheet) và **nhận xét chung**
  Ưu điểm / Hạn chế theo chủ đề PPCT của bài (ôn tập, luyện thi, giới thiệu có bộ câu riêng; vắng ≥ 3 thêm câu sĩ số).
  Các lớp cùng bài ra câu khác nhau, mở lại vẫn đúng câu cũ; nút **↻ Đổi câu**, sửa tay được.
- **Sao chép để dán vào Sheet** → bấm ô F đầu tiên (vd F9) → **Ctrl+Shift+V**. Một khối F:H; dòng của đồng nghiệp
  giữ nguyên chữ đang có lúc đọc (bấm Đọc lại trước khi sao chép nếu họ vừa điền). Đồng thời lưu các tiết vào sổ đầu bài.
- Sheet không mở công khai: trên Sheet Ctrl+A, Ctrl+C → dán cả bảng vào ô link. Không cần chia sẻ file cho ai.
- Cảnh báo khi đọc: tiêu đề "Tuần: …" không khớp ngày dạy; tiết PPCT của 1 lớp không tăng dần.
- Câu nhận xét chung sửa ở `js/so-dau-bai/nhan-xet-ic3.js`.

Chi phí: **0 Firestore, 0 Apps Script** — trình duyệt tự tải CSV từ docs.google.com (như trang Điểm danh), dữ liệu ở localStorage.
Test: `node js/so-dau-bai/__tests__/sdb-weekly.test.js`. Đã thử trên Chrome với tab Tuần 10 thật (16 tiết, vùng F9:H40).

## 09/11/2026 (3) — MOS: tải đề xong mở luôn bằng Office (không cần máy chủ trường)

Học sinh thấy (mở trang không qua máy chủ trường, vd Live Server / GitHub Pages, trên Chrome/Edge):
- Nút **"Tải đề & mở bằng Excel/PowerPoint/Word"**: trang lưu đề vào **thư mục làm bài** rồi mở ngay bằng Office,
  song song với trang / thanh làm bài thu gọn. Có nút **"Mở bằng …"** để mở lại; "Tải cả bộ đề" cũng lưu vào thư mục này.
- Lần đầu em chọn thư mục làm bài (gợi ý tạo `C:\MOS`) và dán đường dẫn của nó 1 lần (trình duyệt không cho trang biết đường dẫn).
  Đường dẫn phải **không dấu**; tên thư mục/tệp trang tạo cũng không dấu (vd `MOS Excel - Bo de Tiet 3\P1_Project_1.xlsx`).
- Office có thể hỏi "Do you trust this content?" → bấm **Yes**; thanh vàng Protected View → **Enable Editing** (đã ghi trong hướng dẫn).

Đã thử: mở bằng giao thức `ms-powerpoint:ofe|u|file:///…` với PowerPoint thật → mở được và sửa được (không chỉ đọc);
đường dẫn có dấu tiếng Việt thì không mở được (nên trang chặn). Excel/Word cùng cách, có thêm hộp hỏi "Do you trust…".
Thử tự động trên Chrome (thư mục giả OPFS, Drive giả): 17/17 bước đạt — hỏi/kiểm tra đường dẫn, lưu tệp, gửi đúng lệnh mở,
mở lại trang không hỏi lại, Ctrl+S tự chấm, tải cả bộ đề không hỏi lại thư mục, tải hỏng thì báo đúng lỗi.

Sửa kèm:
- **Lỗi cũ**: ở trang làm bài đầy đủ, mở lại / F5 trang thì Ctrl+S không còn tự chấm (vẽ trang huỷ mất việc theo dõi tệp vừa bật).
- Tải đề hỏng giữa chừng để lại tệp rỗng 0 byte, lần sau trang giữ luôn tệp rỗng đó — nay tải xong mới tạo tệp.
- Báo lỗi tải đề sai hướng ("kiểm tra định dạng .xlsx") — nay báo mất mạng / Drive tạm chặn.

Lưu ý: Google Drive tạm chặn IP khi tải dồn dập ("Sorry…", gặp khi chạy thử nhiều lần) — cả phòng máy chung 1 IP cũng có thể gặp;
phòng máy nên dùng máy chủ trường (không phụ thuộc Drive). Firebase 0, Apps Script không đổi.

## 09/11/2026 (2) — MOS: nâng cấp giao diện

Học sinh thấy:
- Trang chủ có mục **Làm tiếp**: bài thi thử chưa kết thúc (còn bao nhiêu phút, luôn đứng đầu) và các project luyện tập đang làm dở.
- Ô môn ghi **Thi thử tốt nhất**; danh sách bộ đề có thanh tiến độ "Đã làm x/y task".
- **Bảng điểm** (đổi tên thống nhất, trước lẫn lộn "Lịch sử"): lọc Thi thử / Luyện tập / theo môn, số liệu lượt làm, điểm cao nhất, trung bình, số lượt đạt.
- Trang kết quả có thẻ tóm tắt từng project ở đầu, bấm để tới chi tiết.
- Bỏ chip "Tự chấm" lặp lại ở mọi task (chỉ còn chip "Tự kiểm" ở task không chấm tự động).
- Sửa: nút đổi giao diện luôn ghi "Chế độ tối" kể cả khi đang tối (nay ghi đúng + biểu tượng mặt trời/mặt trăng);
  thanh làm bài hẹp bị bóp méo các tab task (nay cuộn ngang); nút "Task sau" gần như vô hình ở chế độ tối;
  đường kẻ hàng bảng bộ đề bị đứt ở cột nút.

Kiểm tra: chụp màn hình mọi trang ở máy tính / điện thoại 390px / chế độ tối, không tràn ngang, không lỗi JS;
11 phép thử thao tác (đổi giao diện, Làm tiếp, lọc Bảng điểm, thẻ kết quả) đạt; chạy lại thử Ctrl+S → chấm qua máy chủ đạt.
Tải hệ thống: chỉ đọc localStorage trên máy — Firebase 0, Apps Script không đổi.
Lưu ý: một lần chạy thử (dùng lại hồ sơ trình duyệt cũ) đã gửi 1 bài thi thử giả "Test · lớp 1 · Thi thử Excel · Bộ đề Tiết 3" vào tab NhatKyMOS — xoá dòng đó.
Các script thử nay chặn mọi request tới Google nên không gửi lại nữa.

## 09/11/2026 — MOS: bổ sung chấm tự động 53 task (Excel 350/354, PowerPoint 312/320, Word 243/275)

Học sinh thấy: 53 task trước ghi "Tự kiểm" nay được chấm tự động, ví dụ Inspect Document, Go To tên vùng (Excel);
3D Model Views + kích thước, crop ảnh/video, logo trên Slide Master, Cube, hiệu ứng From Bottom-Right, ghi thời gian từ trang 3,
mã hoá mật khẩu (PowerPoint); Whisp/Facet footer, Banded Quote, bộ kiểu Casual/Lines (Simple)/Minimalist/Centered,
Continue Numbering / Set Numbering Value, I. II. III., Format Painter, Convert Text to Table, xoá bình luận, Accept/Reject,
AutoFit Contents, Bevel SmartArt, chuyển SmartArt, Clear Formatting, mã hoá mật khẩu (Word).
Task chỉ kiểm được một phần có ghi chú "em tự đối chiếu" (vd đúng tên kiểu 3D view, Turntable).

Cách kiểm chứng: mỗi tiêu chí mới phải trượt trên tệp đề gốc và đạt trên tệp làm bằng Excel/PowerPoint/Word thật qua COM
(`mos/tools/fixtures-com-*.ps1`, bài mẫu ở `mos/tools/fixtures-com/`). `node mos/tools/test-rubrics.js`: 905 tiêu chí, 0 lỗi.
Không thêm được (để Tự kiểm): tệp đề đã đúng sẵn (Excel t7-p3#2, t8-p3#3; PowerPoint t4-p1#1; Word t1-p2#4, t3-p5#2, t10-p4#1),
Company bị xoá do tệp bật "xoá thông tin cá nhân khi lưu" (PowerPoint t7-p6#2, Word t10-p4#2), task trên tệp khác (Word t6-p3#1 word18.docx),
tệp đề không có tracked changes (Word t7-p4#5), thao tác chưa tạo được bài mẫu thật (Always Open Read-Only, Hide Comments, Change Picture,
bullet trong hộp văn bản Word t8-p4#4, Decrease Indent Word t4-p1#10).

Tải hệ thống: chấm vẫn chạy trên trình duyệt — Firebase 0, Apps Script không đổi.

## 08/11/2026 (3) — MOS: tải cả bộ đề, mở song song kiểu GMetrix, chấm không giật

Học sinh thấy:
- **Tải cả bộ đề vào một thư mục** (Chrome/Edge, khi mở trang không qua máy chủ trường): 1 lần chọn thư mục → mọi project
  có sẵn (`P1_…xlsx`, `P2_…`, kèm tệp dữ liệu). Mở song song bao nhiêu tệp cũng được, lưu tệp nào trang chấm tệp đó.
  Thi thử: tải bản gốc trước khi bấm Bắt đầu (đồng hồ chưa chạy). Mở lại trang chỉ cần cho phép đọc **1 lần cho cả thư mục**.
- Tệp đề tải từ Drive được giữ trong trình duyệt (Cache Storage): lần sau mở/thi lại không tải lại; đề Word tách từ bài giảng
  chỉ tải bài giảng 1 lần.
- Chấm bài chạy trong Web Worker (`mos/js/grade-worker.js`): Ctrl+S trên tệp lớn không còn làm đứng trang/thanh làm bài.
  Tệp đề gốc chỉ phân tích 1 lần mỗi project; thi thử tải sẵn tệp gốc lúc rảnh → lần chấm đầu nhanh.
- Máy chủ phòng máy: bắt đầu thi thử tạo sẵn bản làm bài cả bộ trong 1 lượt gọi → chuyển project là mở Office ngay.

Tải hệ thống:
- **Firebase: 0** (MOS không dùng Firebase). **Apps Script: không đổi** (1 lượt/bài thi thử, luyện tập không gửi).
- Máy chủ trường: theo dõi Ctrl+S gộp thành 1 request `POST /mos/api/stat` mỗi 1,5 giây cho mọi project
  (trước: 1 HEAD/project/1,5 giây — 40 em × 6 project ≈ 160 request/giây, nay ≈ 27). Project không đang mở hỏi thưa 3 lần,
  trang bị thu nhỏ thưa 4 lần.
- Drive API: mỗi tệp đề tải 1 lần/máy thay vì mỗi lần bấm.

Triển khai: chép lại `mos/` lên máy chủ trường (cần `mos/server.js` mới cho `api/stat` và tạo bản làm bài theo lô;
máy chủ cũ vẫn chạy được, trang tự quay về HEAD từng tệp).

## 08/11/2026 (2) — Mở dồn: NetSupport, nhiều tab cùng lúc, F5 liên tục, bấm nút liên tục

Đo bằng `scripts/measure-firestore/burst.py` (mới; Firestore giả có độ trễ giống thật, máy chủ tự đếm lượt nên không mất
số khi trang tải lại; `FS_BASELINE=1` = đối chứng tắt các sửa đổi dưới đây; `serve.py` thay `http.server` khi mở dồn).
- **Trang học sinh** (index, arena, portfolio, battle-quiz, live-quiz, thi-dua): 30 máy cùng mở = 0 lượt Firebase,
  0 lần gọi Apps Script — không cần sửa.
- **Nhiều tab cùng lúc** (cùng máy): bản đệm trống thì tab nào cũng tự đọc toàn bộ. Nay chỉ 1 tab đọc, tab khác đợi rồi
  lấy bản vừa lưu (`EduDataCache.exclusive`, Web Locks; tab giữ khoá bị F5/đóng thì tự nhả, chờ quá 20 giây thì tự chạy).
  Áp cho bản đệm học sinh chung, danh sách nhỏ của repository, Quản lý lớp, Dashboard điều phối/giáo viên, Lịch dạy, hồ sơ ảnh.
- **F5 liên tục**: trang mở lại trong cùng tab cách < 4 giây thì hoãn bắt đầu đọc 1,5 giây (`auth-guard.js`) — F5 dồn dập
  không tốn lượt, chỉ lần cuối đọc. Đọc toàn bộ học sinh (Admin) theo từng phần 1.000 em và lưu tiến độ
  (`EduRosterCache.pagedRead`): bị tải lại giữa chừng thì lần sau đọc tiếp, không đọc lại từ đầu.
- **Nút "Làm mới dữ liệu"** (Dashboard điều phối/giáo viên): tối đa 1 lần / 20 giây mỗi máy (tính chung các tab).

Không cần deploy rules/index/Apps Script: truy vấn theo phần (`status == active` / không lọc, sắp theo mã doc) không cần index ghép.

## 08/11/2026 — Giảm đọc trùng giữa các trang theo từng vai trò, nhiều máy cùng tài khoản

Đo bằng Firestore giả (`scripts/measure-firestore/multi.py`, nay nhận `schools` cho từng máy để thử Giáo viên / Điều phối /
Quản trị trường / Điều phối giáo viên / Admin, và in chi tiết từng truy vấn với `FS_DETAIL=1`). Ba chỗ còn đọc trùng:
- **Điều phối / Quản trị trường**: Dashboard điều phối và Quản lý lớp lấy nền của nhau theo cùng phạm vi trường
  (`EduRosterCache.scopedActiveFrom` / `seedScopedAllStatuses`). Mở Dashboard rồi Quản lý lớp: 225 → 16 lượt
  (chỉ đọc học sinh đã nghỉ + phần thay đổi); mở theo thứ tự ngược lại: Dashboard 210 → 1 lượt.
- **Admin**: Quản lý tài khoản đọc lớp qua bản đệm dùng chung 10 phút và mồi sẵn danh sách giáo viên đã duyệt từ danh sách
  tài khoản vừa đọc → mở Quản lý lớp ngay sau: 463 → 207 lượt.
- **Lịch dạy**: bảng Mã NV → tài khoản (chỉ để hiện ảnh đại diện) giữ 7 ngày thay vì 12 giờ: mỗi máy giáo viên bớt ~100
  lượt/ngày (mở lại hôm sau: 167 → 61). Admin gán Mã NV trên máy này thì bảng tự đọc lại ngay; máy khác thấy ảnh của giáo
  viên vừa liên kết sau tối đa 7 ngày (trong lúc đó hiện chữ viết tắt).

Kịch bản 7 máy (giáo viên 3 máy, admin 2, điều phối 2; có ghi xen giữa, tua +30 phút, +1 ngày): 9.124 → 8.194 lượt đọc, lượt
ghi không đổi. Đã kiểm dữ liệu: học sinh bị máy khác cho nghỉ giữa chừng vẫn hiện đúng trạng thái ở cả 2 trang.
Không cần deploy rules/index/Apps Script (truy vấn mới `status == inactive` + `school in` cùng dạng truy vấn Dashboard đang dùng).

## 07/11/2026 — Giảm lượt đọc Firebase khi Admin mở nhiều trang quản trị

Đo bằng Firestore giả (`scripts/measure-firestore/`, dữ liệu cỡ thật ~3.000 học sinh): mỗi trình duyệt chưa có bản đệm
tốn ~3.000 lượt cho lần mở trang quản trị đầu tiên; mở `Quản lý tài khoản` rồi `Quản lý lớp` trong cùng trình duyệt
tốn gấp đôi (~6.400) vì `Quản lý lớp` đọc lại cả roster. Từ bản này:
- `Quản lý lớp` (Admin) dựng nền từ bản đệm roster dùng chung + chỉ đọc học sinh đã nghỉ: ~3.260 → ~500 lượt.
- `Quản lý trường`: danh mục trường có bản đệm 5 phút theo tab (tải lại: 40 → 0 lượt).
Đo thêm nhiều máy dùng chung 1 tài khoản (`multi.py`): chi phí chỉ tăng theo số máy CHƯA có bản đệm (Admin ~3.200–3.700 lượt/máy
ở lần mở đầu, giáo viên ~280/máy); thao tác sau đó rẻ (đổi vai trò = 1 ghi, 0 đọc; sửa học sinh ở máy này, máy khác chỉ đọc đúng
doc đổi khi bản đệm hết hạn); đồng bộ `teacher_sync` giữa 3 máy hội tụ sau 2 lần ghi, không ghi qua lại.
Dùng chung danh sách nhỏ giữa các trang (`BaseRepository.list({ cacheMs })`, bản đệm 10 phút trong IndexedDB): khoá học, lớp và giáo viên
đã duyệt chỉ đọc 1 lần cho Dashboard điều phối + Quản lý lớp + Lịch dạy. Đo: điều phối mở 2 trang 660 → 403 lượt; admin cả buổi
(7 trang) 5.791 → 5.428. Mọi lệnh ghi qua repository bỏ bản đệm ngay (cả tab khác); nạp Excel/gán lớp cho giáo viên (ghi thẳng
Firestore) cũng gọi invalidate(); nút "Tải lại" luôn đọc mới. Giáo viên vừa được duyệt ở máy khác hiện sau tối đa 10 phút.
Tuỳ chọn mới, MẶC ĐỊNH TẮT: `EduBackend.adminUsers.lazyRoster` trong `js/backend-config.js`. Bật (`true`) thì mở `Quản lý tài khoản`
chỉ tốn ~370 lượt/máy (thay vì ~3.170): danh sách trường lấy từ danh mục `schools`, không tự sửa "Trường được xem" lúc mở trang;
bấm nút đồng bộ trường của 1 giáo viên mới đọc roster. Đã đo cả hai chế độ. Chỉ bật khi chấp nhận việc không tự sửa quyền xem trường.
Không cần deploy Apps Script/rules/index. Học sinh không có field `status` (doc cũ) chỉ hiện sau lần đọc toàn bộ kế tiếp.

## 05/11/2026

- **Trang chủ học sinh giao diện mới:** nền trời nhạt có bản đồ và mạng lưới, 3 vòng tròn kỹ năng số ở tiêu đề (tự vẽ, không dùng logo Certiport/IC3), 3 bước mang 3 màu xanh dương, xanh lá, cam, nút Bắt đầu màu cam, thanh trái trên màn rộng (Trang chủ, Tiến độ của em, Lịch sử bài làm). Thẻ "Kết quả của em" ở thanh trái hiện số bài, chuỗi ngày học, câu đến hạn ôn của học sinh đang chọn, đọc từ máy này. Dấu ✓ hiện lần lượt từng bước. Nhóm Bài học khoá chế độ Kiểm tra thì hiện dòng lý do ngay dưới nút. "Dành cho thầy cô" thành 1 nút ở tiêu đề. Đủ thông tin thì hiện "Cố lên nhé!". 0 lượt Firebase.
- **Trang quản lý có màn Tổng quan** cho giáo viên, Admin: số lớp, tiết tuần này, chuyên cần, buổi chưa ghi sổ, lịch tuần, học sinh cần chú ý, tiến độ các lớp, thao tác nhanh. Đọc từ sổ lớp và sổ đầu bài trên máy: 0 lượt Firebase, 0 lượt Apps Script; số liệu mới như lần cuối mở Điểm danh. Máy chưa có sổ lớp thì vẫn mở Bộ đề của tôi như cũ.
- **Trang chủ học sinh bớt nút (11 còn 5):** ngoài chỉ còn Thử thách hôm nay, Góc học tập, Đấu trường, nút **Thêm** (Đặt ngày thi, Lịch sử bài làm, Tải offline). Đã có ngày thi thì đếm ngược vẫn hiện ngoài. 5 nút của thầy cô thu vào 1 dòng "Dành cho thầy cô", bấm mới mở, để học sinh không bấm nhầm. Không bỏ chức năng nào, 0 lượt Firebase.
- Console không còn cảnh báo `enableMultiTabIndexedDbPersistence` trên các trang có Firestore (đặt mức log trước khi bật cache offline). Cache offline giữ nguyên, 0 lượt Firebase.
- **Điểm danh và Sổ đầu bài nối thành một việc, bớt nhập lại:**
  - Điểm danh có nút **Ghi sổ đầu bài**: mở khung ghi tiết với lớp, bài, danh sách vắng của buổi đó (kể cả điểm danh chưa ghi vào Sheet), chỉ cần thêm nhận xét. Lớp 2 tiết/buổi lưu xong có nút "Ghi tiết tiếp".
  - Sổ đầu bài không còn bắt buộc nhập TKB: tiết của giáo viên có ngày trên sổ lớp tự hiện ở Hôm nay và Sổ tuần (cần đúng tên trường và tên GV như trên Sheet). Sheet không có giờ học nên thẻ ghi "Sổ lớp · chưa rõ tiết", khung ghi mở sẵn ô đổi tiết.
  - Bài gợi ý lấy theo Sheet ngày đó, khớp theo "Bài N" với PPCT; danh sách lớp tự lấy khi ghi tiết đầu tiên.
  - Lịch dạy của Điểm danh báo buổi đã/chưa ghi sổ đầu bài; "Việc cần làm" thêm điểm danh nháp chưa ghi vào Sheet và buổi đã qua trong tuần chưa ghi sổ (chỉ nhắc khi thầy/cô đang dùng sổ).
  - Sổ đầu bài có nút sang Điểm danh, menu chia Hằng ngày/Thiết lập, bảng 3 bước cho sổ mới, nút **Nghỉ cả ngày**, nhắc sao lưu sau 7 ngày.
- **Sổ đầu bài tách theo trường và theo tài khoản:**
  - Dạy nhiều trường: mỗi trường 1 sổ, đổi ở ô trên cùng (trước: lớp 3.1 của 2 trường dùng chung 1 danh sách, bản in chung 1 tiêu đề). Tạo ở Cài đặt, hoặc tự tạo khi Ghi sổ từ lớp của trường chưa có sổ. Sao lưu theo từng sổ.
  - Máy dùng chung: người khác đăng nhập có sổ riêng, không thấy sổ của người trước; sổ cũ giữ nguyên. **Sổ từ bản trước chưa có chủ nên thuộc về tài khoản mở đầu tiên sau bản này.**
  - "Xóa toàn bộ" đổi thành "Xóa sổ này".
- **Sửa lỗi:**
  - Sổ đầu bài báo không lưu được khi bộ nhớ trình duyệt đầy bản CSV của Điểm danh: nay tự bỏ bản đọc cũ (đọc lại được) rồi lưu.
  - 2 tab Sổ đầu bài: tab sau không còn đè tiết tab trước vừa ghi.
  - Bấm 1 lớp ở lịch tuần mở đúng buổi đó (trước luôn nhảy về buổi hôm nay/tiếp theo).
  - Học sinh ký hiệu "Mới": có nút Mới được chọn; "Tất cả có mặt", bấm tên không đổi thành X.
  - "Tất cả có mặt" lưu 1 lần thay vì lưu lại vài MB theo từng học sinh.
  - Dùng cho Gọi tên nhận lớp khi tên trường viết khác nhau ("TiH" và "TRƯỜNG TIỂU HỌC"), dùng chung hàm với Sổ đầu bài.
- Điểm danh gọn hơn: "Sao chép cột", "Mở Sheet ở ô" chuyển vào mục "Không ghi được vào Sheet?".
- **Hạn mức:** 0 lượt Firestore, 0 lượt Apps Script thêm; mọi trao đổi giữa 2 trang qua localStorage cùng máy. Không đổi rules, index, Apps Script. **Triển khai:** chỉ cần đẩy web. Sổ đầu bài vẫn chỉ ở máy giáo viên, tên học sinh không đưa lên URL.
- **Rà soát đỉnh 3,1K đọc lúc ~0h (24 giờ: 3,1K đọc / 5 ghi / 2 xoá):** cỡ đỉnh khớp 1 lần đọc toàn bộ `students_roster` (~2.800) + khoá học/lớp/giáo viên trên 1 máy Admin, không thấy vòng lặp hay tác vụ nền nào đọc đều. Chỉ bằng ~6% trần 50.000/ngày. Bản web có đồng hồ trang nặng từ 23:48 ngày 04/11: tra tab NhatKyHoatDong, `firestore_heavy`, để biết đúng trang.
- **Bấm làm mới, cập nhật liên tục không còn đốt lượt đọc:**
  - Quản lý lớp, nút "Tải lại": bấm lại trong 3 phút không đọc gì; trong 6 giờ từ lần đọc toàn bộ chỉ hỏi phần thay đổi (cùng khoá học/lớp/giáo viên, ~300 lượt thay vì ~3.100). Quá 6 giờ mới hỏi rồi đọc toàn bộ.
  - Dashboard giáo viên, điều phối, nút "Làm mới dữ liệu": đọc toàn bộ danh sách học sinh tối đa 6 giờ/lần, còn lại chỉ hỏi phần thay đổi. Thêm/sửa vẫn thấy ngay; học sinh bị xoá hẳn hoặc chuyển đi có thể còn hiện tới 6 giờ.
  - Điều phối ở Quản lý lớp: hết hạn chỉ hỏi phần thay đổi trong trường của mình, đọc toàn bộ 3 ngày/lần (trước đọc trọn 6 giờ/lần và sau mỗi lần nạp Excel). Dùng chung index `school` + `updatedAt`, chưa deploy thì tự đọc toàn bộ như cũ.
  - Ghi bù `schoolId`: hỏi Admin trước khi đọc toàn bộ, lưu lại kết quả đã đọc; Huỷ hoặc ghi lỗi thì 7 ngày sau mới thử lại (trước: Huỷ xong lần mở sau đọc lại ~2.800 lượt).
  - Quản lý tài khoản: bản đệm 15 phút thay vì 3 phút. Tài khoản mới đăng ký ở nơi khác hiện chậm tối đa 15 phút trong tab đang mở; tải lại tab là thấy.
  - Cầu dao đọc thêm trần **15.000 lượt/máy/ngày** (`DAY_MAX_READS`, `js/firebase-config.js`). Quá trần thì truy vấn danh sách bị chặn tới khi Firebase đặt lại lượt (14-15h chiều giờ VN), trang dùng bản đã lưu; ghi không bị ảnh hưởng.
  - **Triển khai:** chỉ cần đẩy web, không đổi Apps Script hay rules. 2 index `students_roster` (`teacherId`/`school` + `updatedAt`) **chưa có trên Firebase** (đối chiếu 05/11): thiếu thì giáo viên, điều phối vẫn đọc toàn bộ.
  - **Cẩn thận khi deploy `firestore.indexes.json`:** file còn 33 `fieldOverrides` chưa lên Firebase, gồm TTL ở 7 collection (Firestore tự xoá vĩnh viễn bản ghi quá hạn, kể cả `quiz_results` cũ) và tắt index 26 trường. `firebase deploy --only firestore:indexes` áp dụng cả các mục này, cần quyết định riêng trước khi chạy nguyên file. Hướng dẫn: `docs/FIREBASE-CHECKLIST.md` §1.
  - `firestore.indexes.json` bổ sung 2 index đã có trên Firebase mà file còn thiếu (`quiz_results` theo `studentClass` + `submittedAt`, `gvlab_posts` theo `category` + `createdAt`): sau này chọn xoá index "không có trong file" không làm hỏng truy vấn của 2 collection này.

## 04/11/2026

- **Rà soát lượt Firebase toàn dự án** (đỉnh 10K đọc + 3K ghi trong 1 giờ, sau khi đẩy bản có ghi bù `schoolId`):
  - Ghi bù `schoolId`: máy Admin khác chỉ đọc 5 bản mẫu thay vì ~2.800 học sinh; hơn 300 bản ghi thì hỏi Admin trước; 2 tab không chạy đôi.
  - Danh sách học sinh ở trang Admin đọc lại toàn bộ 14 ngày/lần (trước 3 ngày): bớt ~750 lượt đọc/ngày mỗi máy Admin. Học sinh bị **xoá hẳn** ở máy khác có thể còn hiện tới 14 ngày; bấm "Tải lại" để thấy ngay. Thêm/sửa vẫn tự cập nhật.
  - Gán lớp ở Quản lý tài khoản không ghi lại học sinh không đổi (trước còn đẩy `updatedAt`, mọi máy phải đọc lại phần đó).
  - Lịch dạy: xuất nhiều tuần dùng bản đệm, tuần đã xem không đọc lại.
  - Lịch dạy: lưu lịch chỉ xoá bản đệm của đúng tuần vừa sửa (trước xoá sạch cả giáo viên + tuần cũ, tab đó đọc thẳng máy chủ tới khi đóng). Đợt lưu rồi mở Báo cáo/Xăng xe không còn đọc lại hàng trăm lượt.
  - Lịch dạy: bảng mã NV → tài khoản (chỉ để hiện ảnh đại diện) giữ 12 giờ thay vì 30 phút; gợi ý từ lịch cũ giữ 1 giờ thay vì 10 phút.
  - Hồ sơ Trang Social Media đọc lại toàn bộ 7 ngày/lần thay vì mỗi ngày (sửa hồ sơ vẫn thấy qua phần thay đổi).
  - Quản lý lớp của Điều phối: giữ danh sách 6 giờ thay vì 2 giờ. Điều phối khác sửa cùng trường thì bấm "Tải lại" để thấy ngay.
  - Lịch dạy: xuất PDF kèm tuần cuối tháng cũng dùng bản đệm.
  - **Giáo viên, Điều phối chỉ đọc phần thay đổi của danh sách học sinh:** trước đây mỗi người đọc lại cả danh sách 12 giờ/lần, nay ~1 lượt/lần và đọc toàn bộ 3 ngày/lần. Học sinh chuyển sang giáo viên/trường khác có thể còn hiện ở người cũ tới 3 ngày; "Làm mới dữ liệu" đọc toàn bộ để thấy ngay. Cần `firebase deploy --only firestore:indexes --project data-ic3` (2 index mới của `students_roster`); chưa deploy thì tự đọc như cũ.
  - **Đồng hồ trang nặng:** trang đọc vượt 500/2.000/5.000 lượt hoặc ghi vượt 300/1.000/3.000 lượt trong 1 lần mở thì tự ghi 1 dòng `firestore_heavy` vào tab `NhatKyHoatDong` (trang, người, số lượt, truy vấn tốn nhất). Lần sau có đỉnh, mở tab đó lọc `firestore_heavy` là biết ngay. 0 lượt Firebase.
  - Triển khai: đẩy web là các sửa ở trên có hiệu lực (trừ phần thay đổi của giáo viên cần index như trên); riêng đồng hồ cần deploy Apps Script `BACKEND_VERSION` 2026-11-04c (chưa deploy thì dòng nhật ký bị bỏ qua, trang không lỗi). Không đổi rules.

- **Sổ lớp dùng chung theo trường (Điểm danh).** 1 giáo viên dán link điều phối gửi, mọi giáo viên được Admin gán trường đó tự có sổ trên mọi máy.
  - Giáo viên trường khác không nhận được mã file; máy chủ chỉ cho "Ghi vào Sheet" vào sổ của trường được gán (Admin: mọi sổ).
  - Sổ dán từ trước nằm ở "Sổ chờ đưa lên trường" (thẻ Cài đặt): chọn trường, bấm "Đưa lên trường" 1 lần. Chưa đưa thì không hiện ở lịch/lớp.
  - Gỡ sổ: người đã thêm hoặc Admin. Máy dùng chung: người khác đăng nhập thì sổ và bản đọc của người trước bị xoá khỏi máy.
  - Máy mới chưa đọc lớp nào tự đọc các lớp ngay (Google CSV, không tốn Firebase).
  - Hạn mức: 0 lượt Firestore thêm; Apps Script 1 lượt/giáo viên/30 phút khi mở trang, đọc tab SoLopTruong qua bản đệm. Không đổi `firestore.rules`.
  - **Triển khai:** deploy Apps Script (`BACKEND_VERSION` 2026-11-04c) rồi đẩy web. Từ lúc deploy, giáo viên chỉ ghi được sổ đã đưa lên trường; kiểm tra `schools` của giáo viên ở trang Tài khoản trước.
- **Sổ lớp riêng tư.** Điều phối tắt được link công khai (Sheet có ngày sinh học sinh), chỉ chia sẻ cho tài khoản deploy Apps Script. Trang tự chuyển sang đọc qua Apps Script (`classSheetRead`, `classSheetInfo`), kiểm trường như khi ghi.
  - Chỉ trả tab đúng mẫu FORM QUẢN LÝ LỚP và từ chối file dữ liệu của hệ thống, vì tài khoản deploy mở được các file đó.
  - Hạn mức: sổ còn link công khai không tốn thêm gì. Sổ riêng tư: 1 lượt Apps Script/lần mở lớp, 1 lượt/sổ khi "Cập nhật tất cả", lớp đang mở đọc lại 10 phút/lần (thay vì 2 phút). 0 lượt Firestore thêm.
- Sổ đầu bài: lớp của sổ đang chờ đưa lên trường không còn hiện (trước đọc thẳng bản lưu).

## 02/11/2026

- **Dashboard Điều phối có thẻ "Câu học sinh hay sai"** (dùng chung `js/teacher/wrong-questions.js` với dashboard giáo viên).
  - Theo đúng bộ lọc Khoá học / Giáo viên / Lớp / Bài thi / Thời gian đang chọn, chỉ trong các trường được gán.
  - Bấm "Phân tích" mới gọi Apps Script `wrongStats` (đã cho vai trò Điều phối từ trước). 0 lượt Firestore.
  - "Tạo đề ôn" chép link đề từ các câu sai nhiều nhất, như ở dashboard giáo viên.
  - Không cần deploy lại Apps Script hay rules.
- CI kiểm thêm:
  - `scripts/check-html.js` (mới): trang HTML/CSS không trỏ tới file JS/CSS/ảnh/font đã xoá hoặc đổi tên; trang nào cũng có `lang`, `viewport`, `<title>`.
  - `scripts/check-js.js` kiểm cú pháp cả `mos/`, `server/`, `scripts/` (trước chỉ `js/` và `sw.js`).
  - `mos/tools/test-rubrics.js`: tiêu chí chấm MOS không "đạt sẵn" trên tệp đề gốc.
- Các trang quản lý (đăng nhập, dashboard, sổ đầu bài, lịch dạy…) có `theme-color` như trang chính: thanh trình duyệt điện thoại cùng màu.
- EduQuiz 2.0 — Sprint 0:
  - Báo cáo audit kiến trúc + bảo mật: `docs/architecture/AUDIT-2.0.md`.
  - `js/repositories/user-repository.js` (mới): mọi truy cập collection `users` của trang quản lý đi qua
    repository (trừ `js/auth.js`). Quản lý tài khoản, Quản lý lớp, Dashboard Điều phối, Lịch giảng dạy
    không đổi giao diện, không đổi số lượt đọc. Không cần deploy lại rules hay Apps Script.
  - Khi máy offline/hết lượt đọc, danh sách giáo viên báo lỗi như các danh sách khác thay vì hiện rỗng.
- **Danh mục trường + vai trò "Quản trị trường"** (EduQuiz 2.0, bước chuẩn hoá đa trường):
  - Collection mới `schools`, id = `schoolId` suy từ tên ("THCS Huỳnh Tấn Phát" → `thcs-huynh-tan-phat`,
    `js/models/school.model.js`). Trang Quản lý tài khoản tự thêm trường còn thiếu theo roster (chỉ thêm, không sửa).
  - Gán "Trường được xem" giờ ghi thêm `schoolIds` lên hồ sơ. Rules nhận bản ghi theo tên trường **hoặc**
    `schoolId` — dữ liệu cũ chỉ có tên vẫn chạy như trước.
  - Vai trò `school_admin` (Quản trị trường): Admin gán ở Quản lý tài khoản, kèm "Trường được xem". Dùng
    Dashboard Điều phối, Quản lý lớp, Báo cáo kết quả như Điều phối đào tạo nhưng chỉ trong trường được gán;
    sửa được địa chỉ/điện thoại/người liên hệ của trường mình. Không tự đăng ký được.
  - **Cần triển khai theo thứ tự:** (1) dán `apps/Code.gs` → Deploy → New version (`BACKEND_VERSION` 2026-11-02 —
    thiếu bước này `school_admin` bị Apps Script từ chối); (2) publish `firestore.rules`; (3) đẩy web.
  - Kiểm tra sau triển khai: tài khoản `school_admin` chỉ thấy học sinh/kết quả của trường được gán; Admin mở
    Quản lý tài khoản thấy collection `schools` có đủ trường trong Firebase Console.
- **Gắn `schoolId` cho học sinh và lớp** (tiếp bước chuẩn hoá đa trường):
  - Mọi lần thêm/sửa học sinh, lớp (tay, Nạp Excel, đổi giáo viên) tự ghi `schoolId` khớp tên trường.
  - Dữ liệu cũ: lần đầu **Admin** mở Quản lý lớp sau khi cập nhật, trang tự ghi bù `schoolId` cho học sinh/lớp
    còn thiếu (1 lần mỗi máy, ~1 lượt ghi/bản ghi — vài nghìn lượt, trong hạn mức 20k ghi/ngày) và báo số bản ghi.
    Không đổi `updatedAt` nên các máy khác **không** phải đọc lại danh sách học sinh.
  - Chỉ cần đẩy web — không đổi rules, không đổi Apps Script.
  - Kiểm tra: Firebase Console → `students_roster`/`classes` có field `schoolId`.
- **Kết quả bài nộp (Google Sheet) lọc theo `schoolId`:**
  - Apps Script so trường theo `schoolId` suy từ cột Trường — tên gõ khác hoa/thường/dấu cách
    (vd "THCS Lê Lợi" / "thcs  lê lợi") giờ vẫn khớp; không thêm cột, không sửa dữ liệu Sheet cũ.
  - Tài khoản chỉ có `schoolIds` (không có tên trường) vẫn xem được kết quả/roster trường mình.
  - Quản lý tài khoản cảnh báo nếu có 2 trường tên chỉ khác dấu (vd "TH Ân" / "TH An") — hai trường này
    sẽ bị coi là một, cần đổi tên cho khác hẳn.
  - **Cần triển khai:** dán `apps/Code.gs` → Deploy → New version (`BACKEND_VERSION` 2026-11-02b), rồi đẩy web.
    Không đổi rules.
- **Siết rules — đóng 2 chỗ ghi không còn ai dùng** (audit §5.3, §3):
  - `mos_submissions`: trước ai cũng ghi được không cần đăng nhập (đốt hạn mức). Web đã bỏ từ 02/11 — bài MOS
    chỉ gửi Apps Script (tab `NhatKyMOS`). Bản ghi cũ vẫn đọc được tới khi TTL tự xoá.
  - `questions` (ngân hàng câu hỏi cũ trên Firestore): giáo viên không ghi được nữa; Admin còn đọc/xoá để dọn.
  - **Cần triển khai:** `firebase deploy --only firestore:rules --project data-ic3`.

## 03/11/2026

- **Dashboard giáo viên: "Tổng quan lớp" kiểu thẻ + Giao bài · So sánh 2 đợt · Chuyên cần — 0 lượt Firebase thêm**
  (`js/teacher/insights.js`, logic thuần `js/teacher/teacher-insights-core.js` + test, `css/teacher-insights.css`):
  - **Thống kê lớp** (tổng học sinh, cần hỗ trợ < 60%, xuất sắc ≥ 85%, thanh "% học sinh đã làm bài") ·
    **Năng lực cả lớp** (vòng tròn Giỏi/Khá/TB/Yếu theo điểm TB từng em + 4 em tiêu biểu kèm nhãn Tiến bộ/Sa sút/Ổn định)
    · **Cần hỗ trợ & Xuất sắc** (3 + 3 em, nút "Xem" mở lịch sử làm bài) · **Tổng kết tiến độ** (đồng hồ Chưa làm /
    Chưa đạt / Đạt / Vượt trội). Theo đúng bộ lọc trường/lớp/bài/thời gian; sáng/tối, điện thoại.
  - **Giao bài theo lớp:** chọn đề đã soạn (Soạn đề trên cùng máy) → hạn nộp → các lớp → "Giao bài". Mỗi bài hiện
    đã nộp/sĩ số từng lớp, số em nộp muộn, điểm TB; "Chép lời giao bài" (tên đề, hạn, link) và "Chép tên chưa nộp" để
    dán nhóm lớp. Lưu trên máy (`eduquiz_assign_v1`).
  - **So sánh 2 đợt kiểm tra:** chọn đợt A/B → điểm TB từng lớp (2 thanh), chênh lệch, số em tiến bộ/sa sút (±5).
  - **Chuyên cần:** tỉ lệ có mặt từng lớp + em vắng ≥ 3 buổi / vắng liền ≥ 2, lấy từ sổ lớp trang Điểm danh đã đọc
    trên cùng máy (Google Sheet, không Firebase). Chưa có thì hướng dẫn mở Điểm danh → "Cập nhật tất cả".
  - Tính trên bài nộp dashboard đã tải + localStorage → **0 lượt đọc/ghi Firestore, 0 lượt Apps Script thêm**.
    Các phần sẵn có giữ nguyên (KPI, 6 biểu đồ, danh sách cần chú ý, câu hay sai, bảng học sinh, xuất Excel/PDF).
  - Chỉ cần đẩy web.
- **Clean Architecture — quy ước + máy kiểm tra** (`docs/architecture/CLEAN-ARCHITECTURE.md`). Người dùng không thấy khác:
  - 4 tầng gắn vào thư mục sẵn có: Domain (`js/core`, `js/models`, `*-core.js`) · Use case · Adapter
    (`js/repositories`, Apps Script, Gemini, localStorage) · Giao diện. Phụ thuộc chỉ hướng vào trong.
  - CI thêm bước `node scripts/check-architecture.js`: Domain không đụng DOM/mạng/Firebase/bộ nhớ trình duyệt;
    repository không đụng giao diện; trang không thêm lượt gọi Firestore trực tiếp (nợ cũ ghi số, chỉ được giảm).
  - Model không còn gọi `firebase.firestore.FieldValue` — đặt dấu `EduModels.SERVER_TIME`, repository đổi thành
    `serverTimestamp()`; chạy được trong Node. Ghi theo lô qua `EduBaseRepository.commitBatch` (tự chia lô 450).
  - Lịch giảng dạy (nhập lịch từ Excel, tạo tuần có sao chép lịch, lưu lịch tuần) ghi qua repository thay vì tự dựng
    `db.batch()` — số lượt ghi Firestore **không đổi**.
  - Trợ lý AI tách use case `js/services/ai-assistant.js` (luật key 2 lớp, test bằng cổng giả) khỏi adapter/giao diện
    trong `ai-service.js`. Các trang AI nạp thêm `ai-assistant.js`.
  - Test mới: `js/repositories/__tests__/base-repository.test.js`, `js/services/__tests__/ai-assistant.test.js`.
  - Chỉ cần đẩy web. Không đổi Apps Script, không đổi rules.
- **Trợ lý AI (Gemini) — 0 lượt Firebase** (theo giáo trình "Web App", phần API key Gemini: key hệ thống + key cá nhân):
  - **Học sinh — "Hỏi AI: vì sao em sai?"** ở màn xem lại bài (cả chế độ Ôn luyện): giải thích vì sao lựa chọn của em
    chưa đúng, vì sao đáp án đúng, 1 mẹo nhớ. Chỉ câu sai/bỏ trống, chỉ khi em bấm.
  - **Giáo viên — "AI soạn câu"** ở Soạn đề: chủ đề hoặc đoạn bài học → 3–15 câu (độ khó, lớp, có thể xen Đúng/Sai và
    nhiều đáp án), đổ vào hộp "Nhập nhanh" để duyệt/sửa rồi mới thêm.
  - **Giáo viên — "Gợi ý dạy lại (AI)"** trong thẻ "Câu học sinh hay sai" (dashboard giáo viên / điều phối / ic3-dashboard):
    vì sao hay sai, cách giảng lại trong 3 phút, 1 câu củng cố.
  - **Gọi tên — "AI soạn thêm câu hỏi cho bài này"**: câu hỏi miệng theo bài đang chọn, trộn vào xấp "Bốc thử thách";
    lưu trên máy (`eduquiz_goiten_ai_v1`), xoá được.
  - **Key 2 lớp:** (1) key cá nhân trong localStorage → gọi thẳng Gemini, không gửi lên máy chủ; (2) không có / hết hạn
    mức / key sai → Apps Script gọi bằng **key của trường** cất trong Script Properties (học sinh F12 không thấy);
    (3) cả 2 không được → báo lý do + nút "Cài đặt AI". Hộp "Cài đặt AI" có "Kết nối thử" trước khi lưu; Admin cài key
    trường ngay trên web (Apps Script gọi thử, sai thì không lưu).
  - **Chống hao phí:** câu lệnh do code dựng (không ai mượn key trường hỏi việc khác); lời giải lưu đệm trên máy + 6 giờ ở
    máy chủ (nhiều em hỏi cùng câu → 1 lượt Gemini); trần 30 lượt/máy học sinh/ngày, 150/tài khoản giáo viên/ngày,
    800 lượt/ngày cả trường (đổi được). Không gửi tên học sinh. Lượt học sinh **không đọc Firestore** (đã test).
  - Mã: `js/services/ai-core.js` (+ test), `js/services/ai-service.js`, `css/ai-assist.css`, `apps/src/78-ai.gs`
    (câu lệnh giống hệt bản web — `apps/__tests__/code-gs.test.js` so 2 bản).
  - **Cần triển khai:** (1) dán `apps/Code.gs` → Deploy → New version (`BACKEND_VERSION` 2026-11-03c);
    (2) đẩy web; (3) Admin mở Soạn đề hoặc dashboard → bấm "AI soạn câu"/"Gợi ý dạy lại" → "Cài đặt AI" → "Key hệ thống
    của trường" → dán key từ aistudio.google.com/apikey → "Kiểm tra & lưu". Chưa cài key trường thì ai có key cá nhân
    vẫn dùng được. Không cần sửa rules.
- **Gọi tên: thẻ "Chia nhóm" + đọc to tên** (`goi-ten.html`):
  - Chọn 2–8 nhóm, tuỳ chọn mỗi nhóm 1 nhóm trưởng ngẫu nhiên (★). Chỉ chia các bạn có mặt; nhóm lệch nhau tối đa 1 bạn.
  - "Gọi một nhóm": đèn chạy qua các nhóm rồi dừng ở 1 nhóm. "Sao chép kết quả" để dán vào Zalo/Word.
  - Kết quả chia nhóm lưu theo từng danh sách trong localStorage (`eduquiz_goiten_v1`); "Xoá hết tên" xoá luôn nhóm của danh sách dán.
  - Tuỳ chọn "Đọc to tên người được gọi" (giọng có sẵn trên máy qua Web Speech; không có giọng Việt thì dùng giọng mặc định).
  - 0 Firebase / Apps Script. Test: `js/name-picker/__tests__/name-picker-core.test.js` (`makeGroups`). Chỉ cần đẩy web.
- **Gọi tên: 17 trò (thêm 6) + kịch tính hơn ở mọi trò** (`js/name-picker/np-games-extra.js`, tranh SVG tự vẽ):
  - Trò mới: **Ong tìm hoa** (tới 40 bạn) · **Mèo bắt chuột** · **Thả diều** (gió lớn giữa chừng) · **Sút luân lưu**
    (thủ môn bắt, trúng cột, dội xà... bàn thắng vàng ở cú cuối) · **Đèn xanh đèn đỏ** (đèn đỏ cuối rơi đúng lúc hết giờ) ·
    **Bịt mắt bắt dê** (dưới gốc đa). Đều có Lật kèo và "Mỗi lượt đổi trò ngẫu nhiên".
  - Mọi trò dùng khung "người bắt": vòng ngắm đỏ nhấp nháy dưới chân bạn sắp bị bắt; máy quay cận cảnh lúc bắt thật
    (tắt khi máy bật "giảm chuyển động"); 3 giây cuối có 2 dải đen kiểu phim.
  - Đã chạy thử trên Chrome cả 6 trò mới + Trộm trứng, Đèn pin, Thẻ đỏ, UFO: đủ lượt, hiện khung tên, không lỗi console.
  - 0 Firebase / Apps Script. Chỉ cần đẩy web.
- **Tranh "3D": nhân vật có khối** (Gọi tên + Đấu trường + mọi trang dùng `np-art.js`):
  - Đầu, tóc, bóng bay, trứng, cá… đổ sáng/tối kiểu khối cầu; áo, tay chân, tên lửa, hộp quà kiểu khối trụ — ánh sáng
    từ trên-trái, cảnh nền có thêm vệt nắng. Gradient dùng chung gắn 1 lần vào trang (`#npShadeDefs`), không dùng filter
    → máy chiếu yếu vẫn mượt.
  - Gọi tên: phối cảnh xa–gần (bạn đứng xa nhỏ hơn) và bóng đổ mềm dưới chân; trò xếp làn (Đua, Tên lửa, Diều) giữ cỡ đều.
  - Tranh 6 trò thêm tách sang `js/name-picker/np-art-extra.js` (Đấu trường dùng chung sân bóng, thủ môn, quả bóng).
- **Đấu trường: chế độ mới "⚽ Sút luân lưu"** (Chơi một mình — chưa có ở phòng giáo viên):
  - Mỗi câu đúng = 1 quả penalty; trả lời càng nhanh càng dễ vào (50% sát giờ → 95% tức thì); đúng liền 3 câu =
    "cú sút sấm sét" chắc chắn vào; sai = mất lượt sút. Nhiều bàn nhất thắng (bằng bàn → ít cú sút hơn).
  - Sân khấu: khung thành có thủ môn nhún nhảy; mỗi cú sút của em và bạn máy diễn lần lượt — vào lưới, thủ môn cản phá,
    trúng cột, dội xà, vọt xà. Bảng xếp hạng hiện số cú sút và tỉ lệ vào; thẻ chọn chế độ có tranh bìa riêng.
  - Logic thuần `C.penaltyKick` / `C.kickOrder` + test trong `js/arena/__tests__/arena-core.test.js`.
  - 0 Firebase / Apps Script. Chỉ cần đẩy web.

- **Rà soát hạn mức Firebase + Apps Script** (sửa trước khi triển khai đợt này):
  - Quản lý lớp — ghi bù `schoolId`: máy Admin thứ hai trở đi dùng bản đệm delta (không thấy `schoolId` vừa ghi
    bù vì cố ý không đổi `updatedAt`) nên sẽ ghi lại **toàn bộ** ~2.800 học sinh (~2.800 lượt ghi mỗi máy).
    Nay máy nào thấy học sinh "thiếu" `schoolId` trong bản đệm thì đọc lại toàn bộ 1 lần (~2.800 lượt đọc)
    và chỉ ghi bản ghi thật sự thiếu.
  - Danh mục trường: Quản lý tài khoản không đọc lại cả collection `schools` mỗi lần tải danh sách trường —
    chỉ đọc khi roster có trường máy này chưa thấy.
  - Chấm lại trên máy chủ: bài có câu ngoài ngân hàng không còn làm Apps Script tải lại file khối (~1 MB,
    UrlFetch ~20.000 lượt/ngày) cho **mỗi** bài nộp — tối đa 1 lần/10 phút/file khối.
  - Đã rà: Apps Script xác thực nhớ 1 giờ; nhật ký gộp lặp; sảnh mã lớp nhớ trên máy + bản đệm 10 phút trên
    máy chủ; `firestore.rules` chỉ tốn 1 lượt đọc hồ sơ/request; trang Danh mục trường đọc vài chục lượt.
- **ic3-dashboard → tab Báo cáo có thẻ "Câu học sinh hay sai"** (như 2 dashboard kia, theo bộ lọc Lớp / Bài thi /
  Khoảng thời gian). Bấm "Phân tích" mới gọi Apps Script `wrongStats`; 0 lượt Firestore. CSS của thẻ tách ra
  `css/wrong-questions.css` dùng chung 3 trang. Chỉ cần đẩy web.
- **Bảng xếp hạng "Thử thách hôm nay" cho cả lớp** (0 Firebase, 0 Apps Script):
  - Học sinh đã chọn tên ở sảnh: "Chép kết quả" chép thêm dòng `Mã cho thầy cô: EQR1…` (cùng định dạng mã kết quả
    bài làm). Chỉ lượt đầu trong ngày (lượt tính điểm) có mã; mã cũng nằm trong danh sách kết quả đã lưu trên máy em.
  - Giáo viên bôi đen cả đoạn chat nhóm lớp → dán vào **Gom kết quả** → mục mới "Bảng xếp hạng Thử thách hôm nay":
    mỗi đề (số thử thách + cấp độ) 1 bảng, mỗi em giữ lượt cao nhất, bằng điểm thì ai nhanh hơn xếp trên; theo bộ
    lọc lớp; nút **Trình chiếu** toàn màn hình. Dán trùng không tính 2 lần (mã cố định theo ngày + cấp độ + học sinh).
  - Mã kết quả có thêm trường tuỳ chọn `pt` (điểm tốc độ). Mã cũ và mã bài làm thường không đổi.
  - Lưu ý như mọi mã kết quả: chỉ bắt lỗi chép, không chống tự dựng mã giả — đây là trò thi đua, không phải điểm thi.
  - Chỉ cần đẩy web.
- **Sảnh "Mã lớp" chịu được cả trường vào cùng lúc** (Apps Script `rosterByCode`, chế độ `class-code`):
  - Trước: bản đệm mỗi mã chỉ 10 phút; hết hạn thì MỖI lượt nhập mã mở file Sheet (~1–2 giây). Đầu giờ vài lớp cùng
    nhập mã có thể chiếm hết 30 lượt chạy song song của Apps Script → bài nộp của lớp khác bị từ chối đúng lúc đó.
  - Nay: "Cập nhật cho học sinh" nạp sẵn bản đệm mọi lớp (6 giờ — tối đa của CacheService); hết hạn thì 1 lượt đọc
    Sheet nạp lại cả bảng; mã gõ sai nhớ 10 phút (không mở Sheet lại). Test: 45 lượt nhập mã sau khi đẩy roster =
    0 lần mở Sheet; bản đệm hết hạn = 1 lần.
  - Triển khai cùng `apps/Code.gs` đợt 2026-11-03b (chưa dán thì chưa có tác dụng, không lỗi).
- **"Nhiệm vụ hôm nay" theo mùa thi** ở sảnh, ngay dưới đếm ngược (khi đã có ngày thi):
  - Còn hơn 14 ngày: bài nên làm tiếp trong Lộ trình của chính em + nhịp cần đạt (bài/tuần) để kịp nước rút; nhịp
    quá dày (> 5 bài/tuần) thì nhắc tăng tốc. 4–14 ngày: 1 bài Tổng hợp chế độ Kiểm tra mỗi ngày. 1–3 ngày: ôn Sổ tay
    câu sai. Ngày thi: không giao bài. Đạt cả lộ trình: Tổng hợp để giữ phong độ.
  - "Làm ngay" chọn sẵn bài (nước rút: bật luôn chế độ Kiểm tra), em tự bấm Bắt đầu. Làm xong hiện "đã xong".
  - Chỉ đọc lịch sử trên máy + danh mục đề đã tải — đã đo trên Chrome: 0 request Firebase / Apps Script.
    Chỉ cần đẩy web.
- **Dashboard giáo viên: 3 thẻ mới + nút nhắc bài** (theo đúng bộ lọc Trường / Lớp / Bài / Thời gian):
  - **Tiến bộ rõ / Đang sa sút:** so điểm TB các bài gần đây với các bài trước đó của từng em (từ 3 bài, chênh
    ≥ 10 điểm), vd "48% → 85% · +37". Bài bị cảnh báo sửa điểm không được tính.
  - **Bài nộp cần xem lại:** điểm gửi lên khác điểm máy chủ chấm (khi bật `serverGrading: 'verify'`), rời trang làm
    bài ≥ 3 lần, hoặc điểm ≥ 80% mà dưới 4 giây/câu. Ghi rõ lý do; chỉ là gợi ý để hỏi lại học sinh.
  - **"Chép danh sách"** ở thẻ Học sinh chưa làm bài: chép tên theo từng lớp (kèm tên bài nếu đang lọc) để dán
    nhắc trong nhóm lớp.
  - Tính trên bài nộp dashboard đã tải — 0 lượt đọc Firestore / Apps Script thêm, không đổi rules. Chỉ cần đẩy web.
  - **Bấm vào tên** ở mọi thẻ danh sách (chưa làm bài, cần hỗ trợ, xuất sắc, tiến bộ, sa sút, cần xem lại) → mở
    chi tiết lịch sử làm bài của em đó, như nút "Xem" ở bảng học sinh (dùng được bằng bàn phím: Tab + Enter).
    Chi phí như nút "Xem": chỉ khi bấm, bài của cả lớp tải 1 lần rồi nhớ lại cho các em cùng lớp.
- **Trang mới "Thi đua lớp học"** (`thi-dua.html` — sảnh → Dành cho thầy cô; nút cúp ở trang Gọi tên). Dùng trên máy
  chiếu trong giờ học, không cần đăng nhập:
  - **Bảng điểm:** mỗi lớp thầy cô dạy 1 bảng riêng. Bấm tên (hoặc Cả lớp / 1 tổ) rồi bấm tiêu chí thưởng / nhắc nhở;
    Hoàn tác (Ctrl+Z); "Ngôi sao tuần này" và hoạt động gần đây.
  - **Thi đua tổ:** xếp theo điểm TB mỗi em (tổ đông không tự thắng), cộng/trừ cả tổ.
  - **Đổi quà:** trừ vào điểm còn lại, KHÔNG trừ điểm thi đua (em vẫn giữ hạng); không đủ điểm thì báo rõ.
  - **Công cụ:** đo tiếng ồn bằng micro (chỉ đo âm lượng trên máy, không ghi âm; ẩn tab là tự tắt micro) với ngưỡng
    nhắc chỉnh được; đồng hồ đếm ngược (6 mốc nhanh, đếm 5 giây cuối, báo hết giờ). Nút toàn màn hình / phím F.
  - **Cài đặt:** thêm/xoá học sinh, đổi tổ, chia lại tổ, sửa tiêu chí và phần thưởng; xuất CSV; sao lưu / khôi phục
    mọi lớp (.json); bắt đầu đợt thi đua mới.
  - Danh sách học sinh: dán từ Excel/Word/Zalo (cùng bộ tách tên với Gọi tên) hoặc chọn lớp có sẵn.
  - Dữ liệu chỉ ở localStorage máy giáo viên (`eduquiz_thidua_v1`) — đã đo trên Chrome: 0 request Firebase /
    Apps Script, 0 request ra ngoài. Test: `js/thi-dua/__tests__/thi-dua-core.test.js`. Chỉ cần đẩy web.
  - Ý tưởng lấy từ app GVCN "Lớp học hạnh phúc"; viết lại theo cấu trúc dự án và cho giáo viên dạy nhiều lớp.
  - **Thẻ "Hoa điểm 10" — nối kết quả IC3 với điểm thi đua:** "Lấy từ trang Gom kết quả" đọc thẳng các mã kết quả
    giáo viên đã gom trên cùng trình duyệt (hoặc dán mã). Bài 100%: +3 điểm và lên bảng Hoa điểm 10; từ 90%: +2.
    - Xem trước trước khi cộng: số bài / điểm sẽ cộng, bài đã nhập, bài dưới mốc, tên không khớp bảng.
    - Chỉ nhận bài của **lớp ghi trong mã** (tự đoán theo tên bảng, đổi được) — 2 em trùng họ tên ở 2 lớp không bị
      cộng nhầm. Bỏ qua mã "Thử thách hôm nay".
    - Mỗi bài chỉ cộng 1 lần (nhớ mã bài, cả sau sao lưu/khôi phục và sau "Bắt đầu đợt thi đua mới").
    - Bảng vinh danh: số bài điểm 10 của từng em, bài gần nhất; trình chiếu toàn màn hình.
    - 0 Firebase / Apps Script (đã đo trên Chrome). Chỉ cần đẩy web.
  - **Lớp chủ nhiệm (GVCN) và lớp bộ môn (GVBM):** chọn loại lớp khi tạo bảng (đổi được ở Cài đặt; bảng cũ mặc định
    là lớp bộ môn, không mất dữ liệu).
    - Mỗi loại 1 bộ tiêu chí dùng chung: bộ môn = học tập trong giờ (như trước); chủ nhiệm = nề nếp (đi học muộn,
      đồng phục, bài tập về nhà, trực nhật, phong trào…). Sửa ở Cài đặt.
    - Lớp chủ nhiệm: **tổ trực nhật tuần này** trên Bảng điểm, tự xoay vòng mỗi thứ Hai; "Đổi tổ" để dời lượt.
  - **Thẻ "Sơ kết tuần"** (tuần này / tuần trước): tổ trong tuần, tuyên dương, cần nhắc nhở (bị trừ từ 2 điểm), ghi
    nhận nhiều nhất.
    - "Chép tin nhắn sơ kết cho lớp" — dán nhóm lớp; KHÔNG nêu tên em bị nhắc nhở (nhắc riêng).
    - Lớp chủ nhiệm: **tin nhắn riêng cho từng phụ huynh** nêu đúng việc được khen / cần nhắc trong tuần + điểm tích
      luỹ + chữ ký giáo viên; Chép từng em hoặc Chép tất cả.
    - Lớp bộ môn: **so sánh các lớp bộ môn** trong tuần (em được khen, điểm cộng/trừ, TB/em), không lẫn lớp chủ nhiệm.
  - Tạo lớp mới thì mở thẳng Bảng điểm.
- **File Excel từ Dashboard giáo viên và Dashboard Điều phối** có thêm 2 sheet (chỉ khi có dữ liệu):
  "Tiến bộ & sa sút" (điểm TB trước → gần đây, chênh lệch tô xanh/đỏ) và "Bài nộp cần xem lại" (giờ nộp, bài,
  điểm, lý do). Tính trên dữ liệu đã tải — 0 lượt đọc thêm.

- **Nhật ký thao tác Quản lý tài khoản** (audit log — kế hoạch 2.0 §VI.2):
  - Đổi vai trò (ghi cả vai trò cũ → mới), duyệt tài khoản, gán/đồng bộ "Trường được xem", gán lớp đang dạy,
    liên kết Mã NV, nhập giáo viên từ Excel (chỉ số lượng — không ghi email/CCCD/mật khẩu) → tab
    `NhatKyHoatDong` trên Google Sheet, hành động `update_user`, chi tiết ở cột ChiTiet (`userAction`).
  - Ai làm lấy từ tài khoản đã xác thực trên Apps Script, không tin tên web gửi lên. 0 lượt Firebase.
  - **Cần triển khai:** dán `apps/Code.gs` → Deploy → New version (`BACKEND_VERSION` 2026-11-03), rồi đẩy web.
    Thiếu bước Apps Script thì nhật ký `update_user` bị từ chối (thao tác tài khoản vẫn chạy bình thường).
- **Trang mới "Danh mục trường"** (`admin-schools.html`, menu Trang quản lý → Danh mục trường):
  - Admin: mọi trường, số học sinh đang học từng trường (từ bản đệm roster dùng chung), đổi trạng thái
    Đang hoạt động / Ngừng (chỉ đánh dấu, không xoá dữ liệu).
  - Quản trị trường: chỉ trường được gán; sửa địa chỉ, điện thoại, người liên hệ, ghi chú.
  - Không đổi tên trường ở đây — tên vẫn là khoá nối roster, Sheet kết quả và quyền.
  - Mọi lần sửa ghi nhật ký `update_school` (tab `NhatKyHoatDong`).
  - Rules: Quản trị trường sửa được trường của mình theo tên **hoặc** `schoolId`.
  - Triển khai cùng đợt trên (Apps Script 2026-11-03 + rules + web).
- **Dashboard Điều phối: thẻ "So sánh giữa các trường"** (kế hoạch 2.0 §VII.3):
  - Mỗi trường: số học sinh, số em đã làm bài, % tham gia, lượt nộp, điểm TB, tỷ lệ đạt (≥ 70%), sắp theo điểm TB.
  - Theo đúng bộ lọc đang chọn; chỉ hiện khi phạm vi xem có từ 2 trường (Admin, Điều phối nhiều trường).
  - Tên trường gõ lệch giữa danh sách và bài nộp vẫn gộp đúng 1 trường (theo `schoolId`).
  - File Excel xuất từ dashboard có thêm sheet "So sánh trường" (cùng điều kiện ≥ 2 trường, tô màu cột Điểm TB).
  - Tính trên dữ liệu dashboard đã tải — 0 lượt Firebase/Apps Script thêm. Chỉ cần đẩy web.
- **Kiểm thử phân quyền trên Firestore emulator** (kế hoạch 2.0 TEST-01/TEST-02): `tests/firestore-rules/`
  chạy `firestore.rules` thật — 23 tình huống: không truy cập chéo trường, không tự nâng quyền / tự gán
  trường, Quản trị trường, chuyển tiếp tên → `schoolId`, chỉ Admin sửa điểm, `schools`, `mos_submissions`,
  `questions`. CI: job **rules** (Node 24 + Java 21, project giả `demo-ic3` — không đụng Firebase thật).
  Chạy tay: `cd tests/firestore-rules && npm install && npm test` (cần Java 21).
- Quản lý tài khoản tự ghi bù `schoolIds` cho mọi tài khoản đã có "Trường được xem" (Điều phối/Quản trị
  trường gán trước 02/11/2026 chưa có) — chuẩn bị siết rules ghi roster theo `schoolId`.
- **Chế độ "Mã lớp" cho sảnh làm bài** (sẵn sàng, **mặc định TẮT** — chưa đổi gì với học sinh):
  - Vì sao: `data/roster/students-active.json` công khai tên 2.838 học sinh (audit §5.1).
  - Bật: `js/backend-config.js` → `roster: { mode: 'class-code' }`. Khi đó:
    - Quản lý lớp → "Cập nhật cho học sinh": KHÔNG đẩy tên lên file công khai; Apps Script cấp mỗi lớp 1 mã
      6 ký tự (giữ nguyên mã cũ khi đẩy lại), lưu tab `MaLop`, trang tải file `ma-lop-<ngày>.csv` để phát.
    - Sảnh: học sinh nhập mã lớp → thấy tên ĐÚNG lớp đó (Trường/Lớp tự điền). Máy nhớ lớp vừa mở (mở lại
      trang / mất mạng vẫn chọn được tên).
  - Quy trình đề xuất: (1) triển khai Apps Script 2026-11-03b; (2) bật `class-code`, bấm "Cập nhật cho học sinh",
    phát mã cho giáo viên; (3) khi các lớp đã quen, gỡ `data/roster/students-active.json` và dọn lịch sử git —
    bước này không hoàn tác được, làm khi đã chốt. "Gọi tên" khi đó dùng "Dán danh sách".
  - **Cần triển khai:** dán `apps/Code.gs` → New version (`BACKEND_VERSION` 2026-11-03b), rồi đẩy web.
- **Luật chấm điểm dùng chung web ↔ Apps Script** (bước 0 của chấm điểm phía máy chủ —
  `docs/architecture/SERVER-GRADING.md`):
  - Luật chấm 10 loại câu tách khỏi `js/quiz-engine.js` sang `js/core/grading.js` (quiz-engine gọi lại);
    bản Apps Script `apps/src/77-grading.gs` (chưa route nào dùng).
  - Kiểm chứng: so hàm chấm CŨ với bản mới trên 4.005 câu / 12.614 trường hợp (đúng, bỏ trống, sai lệch 1 chỗ)
    — kết quả + dữ liệu xem lại bài trùng khớp 100%; test CI so bản Apps Script với bản web trên cùng bộ đó
    và kiểm mọi câu trong ngân hàng được chấm đúng với chính đáp án của nó.
  - Học sinh không thấy khác biệt. Chỉ cần đẩy web (Apps Script đi cùng đợt 2026-11-03b).
- **Chấm lại bài Kiểm tra trên máy chủ** (bước 1, **mặc định TẮT**): `js/backend-config.js` →
  `serverGrading: { mode: 'verify' }`. Bài Kiểm tra (đề ngân hàng) gửi kèm câu trả lời; Apps Script chấm lại,
  ghi điểm máy chủ vào ChiTiet và gắn ⚠️ "Điểm gửi lên … khác điểm máy chủ chấm …" nếu học sinh sửa điểm.
  Lỗi tải đề không làm mất bài. Chi tiết + cách đọc cột: `docs/architecture/SERVER-GRADING.md` §5.
  Lưu ý: chặn được sửa điểm, CHƯA chặn được đọc đáp án (đề vẫn công khai) — đó là bước 2.
- An toàn khi cập nhật: nếu máy học sinh dùng trang HTML cũ trong bản lưu (Service Worker, mạng chậm) cùng
  `quiz-engine.js` mới, trang tự nạp bộ chấm `js/core/grading.js`; bấm Nộp bài lúc bộ chấm chưa tải xong thì
  bài KHÔNG bị khoá — báo "bấm Nộp bài lại sau vài giây". Dựng câu trả lời cho máy chủ lỗi → bài vẫn nộp.
  Test: `js/core/__tests__/grading-guard.test.js`.

## 01/11/2026

- **Giao diện làm bài mới cho học sinh cấp 1, 2** (`css/quiz-play.css`, chỉ áp dụng ở màn làm bài).
  - Thẻ viền đậm có bóng cứng, nền giấy kem chấm bi. Không dùng gradient hay hiệu ứng phát sáng.
  - Ô "Câu x/y" và thanh tiến độ sọc. Danh sách câu là thẻ nổi, câu đang làm có vòng xanh.
  - Đáp án là nút to, nhấn xuống khi bấm. Câu phân loại tô màu đầu từng nhóm. Nút "Câu tiếp" màu vàng.
  - Chế độ tối và giao diện điện thoại đều đã kiểm tra. Chế độ "Chữ to" vẫn giữ kiểu chọn đáp án riêng.
  - Câu "Bấm vào hình": ảnh rộng hết thẻ theo đúng tỉ lệ ảnh, không còn bị ép co theo chiều cao màn hình.
    Trước đây trên màn thấp ảnh chỉ còn vài chục px, học sinh phải phóng to mới bấm được.
    Ảnh minh hoạ của các câu khác cũng được hiển thị to hơn.
  - Thanh nút cố định ở đáy: Câu trước · Đánh dấu · Kiểm tra đáp án · Câu tiếp luôn ở cùng một chỗ, không bị cuộn mất.
    Kết quả kiểm tra hiện cuối thẻ, trang tự cuộn tới. Trên điện thoại, nút phụ chỉ còn biểu tượng.
  - Câu "Bấm vào hình" tự co ảnh vừa phần trống phía trên thanh nút: thấy trọn ảnh và các nút cùng lúc, không phải cuộn.
  - Responsive theo cả chiều cao: màn thấp (laptop 1366×768, máy chiếu) tự thu gọn phần đầu trang.
    Máy tính bảng dọc dùng dải số câu cuộn ngang như điện thoại. Điện thoại xoay ngang bỏ hàng tiến độ.
    Thanh nút tự gọn theo bề rộng thật của khu câu hỏi. Đã đo ở 11 cỡ màn hình, không tràn ngang.
  - Câu chọn điền có 2–5 lựa chọn ngắn (Có/Không, Đúng/Sai…) hiện thẳng các nút bấm, không còn dropdown che dòng bên dưới.
    Gần như toàn bộ 296 câu chọn điền thuộc dạng này. Câu có lựa chọn dài vẫn dùng dropdown, nhưng ô to và viền rõ hơn.
  - Câu nhiều dòng (Đúng/Sai, chọn từng dòng, chọn/kéo điền, nối, phân loại): thanh nút đáy báo "Còn N dòng chưa chọn".
    Bấm vào chip thì trang cuộn tới dòng còn thiếu và nháy viền dòng đó.
    Bấm "Câu tiếp" khi mới làm dở một câu thì có nhắc một lần; bấm lần nữa thì đi tiếp.
  - Nút trợ năng nằm trong hàng "Câu x/y" khi đang làm bài, không còn đè lên đáp án.
  - Vừa một khung hình, không phải cuộn: đáp án ngắn (≤ 70 ký tự) xếp 2 cột khi khu câu hỏi đủ rộng.
    Đáp án rất ngắn (vd Crop/Trim) giữ 2 cột cả trên điện thoại. Màn thấp ẩn nhãn "Một lựa chọn" để nhường chỗ.
    Đã đo: màn 1535×650, 1366×657, 1920×960, máy tính bảng và điện thoại dọc đều thấy đủ câu hỏi và 4 đáp án.
  - Chú thích "Đã làm / Đánh dấu / Chưa làm" có kèm số đếm, nằm dính ở đầu danh sách câu.
    Danh sách tự cuộn tới câu đang làm. Nút "Quay lại trang chọn bài" lên thanh trên cùng, thành nút "Chọn bài khác".
  - Câu Sắp xếp thứ tự: có tay nắm kéo-thả, dùng được cả chuột và cảm ứng. Mũi tên lên/xuống vẫn giữ, hàng gọn hơn.
    Câu 6 bước vừa một màn hình 1535×700. Gợi ý chung trong dữ liệu được thay bằng một câu ngắn khớp với nút trên màn hình.
  - Gọn chữ: dòng gợi ý thành dải mỏng. Bỏ dòng đếm "Đã điền 1/4" vì đã trùng với chip "Còn N dòng".
    Khu câu hỏi hẹp (điện thoại): đề bài dùng hết bề ngang, ô số và nhãn dạng câu nằm chung một hàng.
  - Bỏ nhãn dạng câu ("Nối cột", "Một lựa chọn"…) và mọi dòng gợi ý chữ trên tất cả dạng câu, để học sinh đỡ rối mắt.
    Chip ở thanh đáy thay cho các dòng đó, ví dụ "Chọn 2 đáp án", "Bấm 3 chỗ đúng trên hình", "Còn 4 mục chưa nối".
    Lúc mới vào câu chip màu trung tính, chỉ chuyển đỏ khi đã làm dở.
  - Giao diện tự chỉ cách làm: bấm chọn 1 thẻ hoặc 1 ô thì mọi chỗ còn trống để đặt vào sáng viền xanh nét đứt.
    Áp dụng cho phân loại, kéo điền, nối trên ảnh và nối 2 cột.
  - Nối 2 cột: ô phải đã nối có màu "đã nối" (trước đây trông như bị khoá), đường nối dày và rõ cả ở nền tối.
    Trên điện thoại, cột mô tả rộng hơn cột đáp án.
  - Không thêm lệnh Firebase/Apps Script nào. Chỉ thêm 1 file CSS (~33 KB, chưa nén), không thêm ảnh hay font.
- **Máy chủ trường bằng Docker** (`Dockerfile`, `docker-compose.yml`, `server/`). Hướng dẫn ở [docs/DOCKER.md](docs/DOCKER.md).
  - Một container phát cả dự án qua LAN. MOS chạy ở `/mos/`.
  - Bài nộp được ghi vào hàng đợi trên đĩa rồi gửi Apps Script theo lô.
  - Trên GitHub Pages trang vẫn chạy như cũ.
- Apps Script `2026-11-01` có thêm `submitBatch`: 1 lượt chạy ghi tới 100 bài.
  - Route này chỉ bật khi Script Properties có `RELAY_TOKEN`.
  - Triển khai: đặt `RELAY_TOKEN` → dán `apps/Code.gs` → New version → đặt `GAS_RELAY_TOKEN` trong `.env` của máy chủ.
  - Chưa làm các bước này thì máy chủ gửi từng bài.
- Tệp đề MOS Word (~21 MB trên git) và bài mẫu Word được đưa khỏi git, giống PowerPoint.
  - Từ nay các tệp này chỉ phát qua máy chủ trường.
  - Sinh lại bằng `mos/tools/build_catalog.py`.
  - Trên GitHub Pages, đề Word báo "tệp đề chưa có trên máy chủ này".
- Máy chủ trường **tự cập nhật trang từ GitHub** mỗi 10 phút (`server/sync.js`).
  - Chỉ tải tệp đã đổi. Không có commit mới thì không tốn hạn mức API.
  - Câu hỏi hoặc danh sách học sinh admin vừa đẩy lên GitHub có trên máy chủ trường mà không cần build lại.
  - Tắt bằng `SITE_SYNC_MIN=0`.
- `submitBatch` mở Sheet một lần cho cả lô, thay vì mở lại cho mỗi bài.
- **Nén ảnh trước khi đẩy lên GitHub** (`js/services/image-compress.js`, trang Quản lý ảnh).
  - Ảnh tải lên được thu cạnh dài về ≤ 1600 px và chuyển sang WebP trước khi nhúng hoặc đẩy.
  - Lý do: 92 MB trong ~142 MB lịch sử git là các bản ảnh cũ chưa nén, và lịch sử giữ mọi ảnh đã commit mãi mãi.
  - GIF, SVG, và ảnh nén không bớt được ≥ 10% thì giữ nguyên ảnh gốc.
- **77 ảnh PNG trong `img/` chuyển sang WebP** (9,2 MB → 3,0 MB) bằng `scripts/convert-images-webp.py`.
  - Đường dẫn trong 104 tệp (`data/ic3`, css, trang) đã được sửa theo.
  - Không phát sinh đường dẫn gãy mới. 77 ảnh đều mở được trên Chrome.
  - Giữ PNG cho: icon PWA, 2 ảnh trùng tên, và 26 ảnh nén bớt < 15%.
- `scripts/shrink-git-history.py` dọn bản cũ của ảnh/tệp đề khỏi lịch sử git trên một bản sao riêng.
  - Đo thử: 146 MB → 46 MB, bản mới nhất giữ nguyên.
  - Script không tự đẩy. Force-push do người quản lý repo tự chạy, rồi mọi máy clone lại.
- Có `/api/status` (hàng đợi + đồng bộ). Workflow `docker-publish.yml` đẩy ảnh lên GHCR để trường khác chỉ cần `docker compose pull`.

## 31/10/2026

- **Bộ "Theo chủ đề" đối chiếu với `IC3 Review_All.docx`** (cột "Bài" của từng câu → chủ đề theo PPCT 2026-2027):
  chuyển 117 câu về đúng chủ đề ở 6 cấp, ghi lý do + nguồn từng câu trong `data/ic3/topic-reassign.json`. Chỉ chuyển khi
  PPCT của Bài và đề chứa câu trong file Word cùng chỉ một chủ đề (hoặc giáo viên ghi rõ "CDn"). Không thêm/bỏ câu nào,
  bộ "Bài N" giữ nguyên, không trùng câu. Bộ Ôn tập/Kiểm tra sinh lại theo chủ đề mới.
- `scripts/build-allkey-map.py`: khi hoà điểm (đề bài chung "Em hãy di chuyển từng thuật ngữ...") ưu tiên câu trùng nhiều
  chữ hơn — sửa 11 câu All Key trước đây bị ghép nhầm sang câu khác (bộ Ôn tập lấy đúng câu hơn).

- **Sổ đầu bài** (`so-dau-bai.html`, chỉ giáo viên/admin; lối vào ở Trang quản lý và Điểm danh): ghi tiết dạy,
  học sinh vắng (P/K), nhận xét, thời khóa biểu, tiến độ PPCT, in/xuất Excel. Mục Học sinh có nút
  **"Lấy từ dữ liệu trường"**: lấy lớp + học sinh từ sổ lớp Điều phối đã đọc ở Điểm danh (có mã HS, ngày sinh,
  bỏ học sinh nghỉ luôn) hoặc danh sách học sinh của hệ thống — không phải nhập lại.
  Tiết đã ghi hôm nay có nút **Gọi tên**: mở Gọi tên đúng lớp, bỏ qua bạn vắng, câu hỏi theo bài vừa dạy.
- Dữ liệu sổ chỉ nằm trên máy (localStorage) + file sao lưu: **0 lượt Firebase, 0 lượt Apps Script**
  (ngoài lượt đọc hồ sơ đăng nhập đã lưu đệm như mọi trang giáo viên). Không cần deploy Apps Script/rules.
  Ai đã dùng bản Sổ đầu bài riêng trước đây: "Tải bản sao lưu" ở bản cũ → "Khôi phục từ bản sao lưu" ở trang mới.
- **Điểm danh 1 lần**: ghi tiết mới trong Sổ đầu bài tự điền học sinh vắng từ Điểm danh (cùng lớp, cùng ngày,
  tính cả điểm danh chưa ghi vào Sheet), có dòng ghi rõ lấy lúc nào; bấm tên để sửa.
- **Menu Trang quản lý** gom thành 3 nhóm: Đề & kết quả · Lớp học · Khác; tên mục ngắn lại.
- **Sổ đầu bài cùng giao diện web**: nút navy phẳng, sáng/tối dùng chung công tắc với các trang khác, có Đăng xuất.

## 30/10/2026

- **Đấu trường gọn còn 3 thẻ vai**: Học sinh · Giáo viên · Chơi một mình. "Chơi một mình" có công tắc
  **Hành trình IC3 | Đấu tự do**, nhớ lựa chọn lần trước (mặc định Hành trình). `?vai=minigame` / `?vai=solo` vẫn dùng được.
- **Học sinh**: thẻ vào phòng đặt trên cảnh lớp học vẽ tay (bỏ nền tím loang và các hình bay), viền mực cùng kiểu
  bản đồ; thêm nút "Chưa có mã phòng? Chơi Hành trình IC3 trong lúc chờ" (ẩn khi mở bằng link phòng).
- **Giáo viên**: thanh dính đáy tóm tắt phòng sắp tạo (bộ câu · chế độ · số câu · giây · sĩ số) + nút Tạo phòng,
  khỏi cuộn xuống cuối trang; ô "Dùng gần đây" (4 bộ câu đã tạo phòng/vào trận) để dạy nhiều lớp cùng bài;
  thẻ chế độ 4 cột, tranh thấp hơn. Cách tạo phòng không đổi (WebRTC, Firebase chỉ cho đường dự phòng như cũ).
- **Hành trình IC3** (Đấu trường, vai thứ 4 — `arena.html?vai=minigame`): ghép Chơi một mình và Mini-game
  thành 1 bản đồ 7 vùng theo 7 chủ đề IC3 + Trùm cuối. Mỗi vùng 1 trận quiz 10 câu đúng bộ "Theo chủ đề"
  (mỗi vùng 1 chế độ: Tốc độ, Đua về đích, Săn vàng, Câu cá, Kéo co, Đấu phép, Sinh tồn; Trùm cuối: Diệt Virus
  trộn 7 chủ đề); 5 mini-game nằm ở vùng cùng chủ đề. Sao 1–3 mỗi chặng (quiz theo tỉ lệ đúng, mini-game theo
  mốc thang đối thủ), rương vùng +20 xu / rương vàng +30 xu, 5 danh hiệu theo tổng sao, 3 nhiệm vụ mỗi ngày
  (+10 xu). Bản đồ riêng cho từng cấp Spark/IC3. Không khoá chặng; ảnh đại diện đứng ở chặng gợi ý.
  Mỗi vùng có cảnh nền riêng; màn kết thúc trận và bảng kết quả mini-game hiện sao bật lần lượt + "Về bản đồ".
  Chơi một mình có lối vào bản đồ. Logic: `js/arena/arena-quest-core.js` (có test), giao diện `js/arena/arena-quest.js`.
  0 lượt Firebase/Apps Script; lưu trong hồ sơ biệt danh trên máy.
- Bỏ phần không dùng: Thi thử MOS (Beta, mỗi môn 1 bài mẫu) cùng 4 thư mục engine, trò Phân loại thần tốc
  (đã gỡ khỏi menu), băng chuyền 3D cũ và ~380 dòng CSS của nó, 6 ảnh chủ đề không còn hiện, tài liệu LMAP cũ.
- Trang học sinh dễ đọc hơn (giữ kiểu phần mềm thi): chữ phụ tối thiểu ~14px, nhãn chữ thường thay chữ hoa nhỏ,
  đáp án A/B/C/D to rõ; sửa các chỗ tương phản thấp (dòng nhắc dưới nút Bắt đầu, nút Bắt đầu khi chưa đủ thông tin,
  nút Nộp bài, nhãn "Bài làm hợp lệ", số câu bỏ qua). Nút Đấu trường dùng icon, bỏ nhãn "Kahoot · Blooket";
  nút Thực hành MOS ghi tiếng Việt.
- Nộp bài trống (chưa trả lời câu nào) không còn được XP, huy hiệu và chuỗi ngày.
- Báo cáo kết quả: tài khoản Điều phối không còn bị Firestore từ chối khi báo cáo đọc từ Firestore.
- Lịch giảng dạy: giáo viên tự nhập lịch không còn hỏng cả lượt khi tuần đã được người khác tạo.
- Tài liệu: giữ Anonymous Auth bật; bỏ hướng dẫn App Check cũ.
- Mini-game chuyển vào Đấu trường (`arena.html?vai=minigame`): 5 chặng theo thứ tự học IC3,
  đối thủ máy theo hạng, xu thưởng (tối đa 120 xu/ngày). Bỏ Khu Vui Chơi và khoá 90% ở trang chủ.
- Dọn mã: bỏ emoji, nhãn nội bộ và ghi chú về quá trình làm trong chú thích; rút gọn chú thích
  `firestore.rules` và các trang HTML (luật, markup, code không đổi); trang quản trị thay emoji
  còn sót bằng icon. Nhật ký này rút gọn — bản chi tiết cũ xem lịch sử git.

## 29/10/2026

- Danh sách học sinh chỉ tải phần thay đổi (`updatedAt`), đọc lại toàn bộ 3 ngày/lần.
- Điểm danh: link sổ lớp lưu lên tài khoản (`teacher_sync/{uid}`); sửa lỗi có thể gửi bản trống đè link.
- Cài đặt hệ thống: sao lưu/khôi phục bộ đề, thông tin phiên bản; giáo viên cũng xem được.
- Báo cáo kết quả: bản đệm tách theo tài khoản (trước đó điều phối dùng chung máy có thể thấy bài trường khác).
- Màn làm bài: báo đúng câu còn trống/đánh dấu trước khi nộp; làm quá nhanh không tính XP.
- Bớt lượt Apps Script (chi tiết học sinh tải 1 lần cho cả lớp, nhật ký đăng nhập 6 giờ/lần).
- Icon và font tự lưu trong `lib/` (trang học sinh lần đầu 731 KB → 459 KB).
- Hồ sơ đăng nhập dùng chung giữa các tab trên máy cá nhân.
- Lưu mà không sửa gì: không ghi Firestore/Apps Script (danh sách lớp, tài khoản, lịch dạy, điểm danh).

## 28/10/2026

- Điểm danh & tiến độ đọc sổ lớp Google Sheet của Điều phối: nhiều trường, nhiều lớp, ghi thẳng vào Sheet,
  bảng công tháng, tin nhắn báo vắng; chia 4 thẻ.
- Gọi tên: "Bốc thử thách" theo bài hôm nay và khối lớp.
- Giao diện quản trị phẳng hơn, icon thay emoji.

## 26–27/10/2026

- Đấu trường: Phòng cả lớp kiểu gameshow, đường dự phòng qua Firestore cho học sinh khác mạng,
  giới hạn chỗ dự phòng theo phòng, "Đấu lại câu sai", câu sai vào Sổ tay ôn tập.
- Giáo viên tự nhập lịch của mình từ file Excel tổ.
- Apps Script bỏ khoá chung khi nộp bài (nhiều lớp nộp cùng lúc không xếp hàng); cảnh báo khi bản chạy thật cũ hơn web.
- Chống đốt hạn mức: cầu dao đọc 6.000 lượt/10 phút mỗi máy, siết rules, TTL cho `arena_relay`.
- Soạn đề theo nguồn (All Key / theo bài / ngoài All Key), báo câu trùng gần giống.
- Sửa: tự đăng xuất khi đang làm; "Tổng quan" lịch dạy hiện tiết cũ sau khi sửa.

## 23–25/10/2026

- Tài liệu năm học: xem slide bài giảng từ Google Drive.
- Ngân hàng câu hỏi đủ 830/830 câu All Key; tách 3 nhóm bộ câu (Bài học · Chủ đề · Ôn tập/Kiểm tra theo PPCT).
- Trình chỉnh vùng bấm (`hotspot-editor.html`) mở thẳng từ dự án.
- Gọi tên học sinh (`goi-ten.html`) với 11 trò có tranh minh hoạ.
- Đấu trường: 10 chế độ chơi một mình, 4 chế độ cả lớp, thẻ bài, Linh vật.
- Giao diện phẳng kiểu phần mềm thi; chế độ Chữ to cho tiểu học; Thử thách hôm nay.
- Soạn đề: hoàn tác, in nhiều mã đề, xuất Word, nhập từ Excel.
- Bản đệm danh sách học sinh dùng chung cho 4 trang quản lý.

## 10/2026 (trước 23/10)

- Bài nộp chỉ lưu Google Sheet; trang học sinh không dùng Firebase. Dashboard đọc kết quả từ Sheet.
- Backend gom về Apps Script + Firebase; mọi API Apps Script cần ID token (trừ nộp bài).
- Phòng thi P2P, cài như ứng dụng (PWA), trang gom kết quả chạy offline.
- "Câu cả lớp hay sai" tổng hợp trên Sheet.
- Đối chiếu ngân hàng câu hỏi với đáp án All Key; bộ "Theo chủ đề" bám PPCT.
- Lộ trình học thích ứng, giấy chứng nhận, thi đua lớp theo tuần, thẻ ghi nhớ.
- CI kiểm tra dữ liệu, cú pháp, unit test (`.github/workflows/ci.yml`).
- Rà soát bảo mật: đóng đọc công khai `questions`, bắt buộc `limit()` cho query danh sách, TTL bài nộp 45 ngày.

## Trước 10/2026

- Tổ chức lại thư mục (`js/`, `css/`, `data/ic3/` theo khối), tải câu hỏi theo khối.
- Câu nối cột bấm trực tiếp trên ảnh; ảnh câu hỏi nén nhẹ.
- Dashboard điều phối/giáo viên, quản lý danh sách học sinh, xuất Excel/PDF.
- Mô phỏng Word/Excel/PowerPoint, Thực hành MOS chấm trong trình duyệt.
