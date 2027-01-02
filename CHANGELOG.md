# Nhật ký thay đổi — EduQuiz IC3

Ghi những thay đổi người dùng thấy được và việc cần làm khi triển khai.
Chi tiết kỹ thuật từng đợt: xem lịch sử git của file này và commit tương ứng.

## Khi triển khai bản mới

Thứ tự: Apps Script → `firebase/firestore.rules`/index → đẩy web.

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


## 02/01/2027: Toà nhà 4 tầng buổi tối, sân trước có chiều sâu

- Buổi tối, các phòng sáng đèn vàng nhìn từ ngoài vào; tường, sân gạch và cây ngả xanh đêm. Trước đây cả toà nhà sáng xám như trời âm u.
- Dây đèn lồng từ mái sảnh ra hai hàng cây và dọc lối vào, có vệt đèn trên gạch. Đèn không che lá cờ.
- Đứng ở sân trước nhìn ra cổng thấy dãy lớp một tầng, bụi cây và hàng cây. Trước đây chỉ có bãi cỏ trống tới chân trời. Có cả ban ngày.
- Cột mái sảnh, bồn hoa, bệ cột cờ và cột đèn nay chặn người, không đi xuyên qua được.
- Không thêm lượt gọi Firebase hay Apps Script.

## 01/01/2027 (lần 4): mở sân 3D buổi tối nhanh hơn

- Lần mở đầu buổi tối trên máy thử: khoảng 17 giây còn khoảng 12,5 giây (đo khi máy chưa nhớ gì). Ban ngày gần như không đổi.
- Đèn hiên, đèn cổng trường và Đèn sân em xây vẫn sáng như trước, nhưng máy không phải chuẩn bị nhân vật hai lần nữa.

## 01/01/2027 (lần 3): sân trường buổi tối sáng đẹp, có dây đèn lồng

- Buổi tối, trời xanh lam và ánh trăng sáng hơn: nhìn rõ mặt, tóc, quần áo của em và các bạn. Trước đây mọi thứ chìm trong nền đen.
- Dây đèn lồng giấy căng ngang sân và hai bên cổng trường, có vệt đèn vàng trên gạch. Bản 3D và bản Tranh vẽ đều có; đèn không che lá cờ.
- Bản đồ buổi tối, sân bóng rổ, sút phạt đền, nhảy dây, chạy vượt rào và ảnh nền trận Trung thu, Giáng sinh, đêm trăng dùng chung ánh sáng mới.
- Sân 3D: đứng gần một người hay một chỗ thì chỉ hiện lời nhắc của chỗ đó, nhãn khác không đè lên mặt em.
- Không thêm đèn thật vào cảnh, tốc độ khung hình không đổi. Không thêm lượt gọi Firebase hay Apps Script.

## 01/01/2027 (lần 2): mở sân 3D nhanh hơn, bụi lá không che em

- Sân trường 3D mở lần đầu nhanh hơn: các tệp tải song song, chất liệu được chuẩn bị ngay trong lúc dựng cảnh, riêng nét mặt nhân vật chuẩn bị nhanh gấp khoảng ba. Hình nhân vật không đổi.
- Tranh vẽ: em đi ra sau bụi lá ở mép sân thì bụi đó mờ đi để thấy em và tên em.

## 01/01/2027: dáng đi như người thật

- Nhân vật 3D đi, chạy theo nhịp bước của người thật: gót chạm trước, bàn chân đứng yên trên sàn, nhấc gót rồi đẩy mũi; hông và vai xoay ngược nhau, tay đánh chậm sau chân. Bàn chân đang chống gần như không trượt nữa.
- Học sinh 3D đứng chạm đất, trước đây hở khoảng 2,6 cm. Váy, áo dài, áo giao lĩnh đi theo chân: đầu gối và ống quần không còn xuyên qua vải khi bước; ngồi thì tà áo gập ở gối và rủ xuống.
- Tranh vẽ: chân đưa tới thì co gối nhấc lên; thầy cô đi cũng bước từng chân.

## 31/12/2026 (lần 3): Sân trường ở chế độ Tranh vẽ có chiều sâu

- Người trong sân to nhỏ theo đúng điểm tụ của nền gạch: đứng gần thì to, đứng xa thì nhỏ.
- Phía sau có hai khối nhà nhiều tầng thấy cả mặt bên, buổi tối có phòng sáng đèn. Mái dãy phòng học có mặt trên và cục nóng máy lạnh.
- Lối đi lát đá giữa sân chụm về cổng; gạch xa nhạt, gạch gần đậm.
- Bụi lá sát mắt ở mép dưới tranh. Em đi thì bốn lớp trôi nhanh chậm khác nhau.
- Trời nắng: bóng người nằm dài trên sân, sáng ngả phải, chiều ngả trái. Buổi tối: ánh đèn các phòng hắt thành vệt trên sân.
- Đi lại trong Tranh vẽ mượt hơn nhiều: trên máy đang bận, mỗi khung hình từ khoảng 175 ms còn khoảng 20 ms.
- Em đứng sát mép dưới thì thẻ tên không còn bị cắt.
- Mở phòng cho cả lớp: màn của thầy cô không còn đứng hình khoảng 8 giây lúc dựng hình các em; mỗi đoạn chờ còn khoảng 2 giây, hình hiện đủ sớm hơn khoảng 10 giây.

## 31/12/2026 (lần 2): tóc và mặt nhân vật theo nét anime, tiên hiệp

- Tóc dựng lại toàn bộ: lọn bản rộng cong mềm, có độ bồng, mái và lọn ôm má riêng từng kiểu, ngọn tóc đổi sắc nhẹ, có vòng sáng. Tóc dài chảy liền từ đỉnh đầu xuống ngọn và bay theo bước chân.
- Hai kiểu tóc mới, miễn phí: Kiếm khách (đuôi ngựa cao, dải lụa đỏ) và Tiên nữ (búi đôi cài trâm hoa, tóc buông dài).
- Trang phục mới: Áo giao lĩnh (60 xu), tay thụng, đai lưng, ngọc bội, tà loang màu có thêu và viền chỉ vàng, đi hài vải; nam màu lam thêu lá trúc, nữ màu hồng thêu hoa mai. Áo dài cũng đi hài vải thay giày thể thao.
- Tóc chải ngược (đuôi ngựa, Kiếm khách, Tiên nữ) mượt, gom về chỗ buộc, không còn gồ thành múi; chân tóc gọn, nhọn giữa trán.
- Da phần khuất nắng ngả hồng, không còn cam đục. Mắt có đốm sáng to hơn, đáy tròng hứng sáng, mi trên đậm hơn; lông mày theo màu tóc. Vải có nếp gấp, áo trắng thấy khối.
- Điện thoại: khi nút trên đầu em đang hiện thì cất các nhãn khác quanh đó, nút Vào hàng rồng rắn nằm ở góc trên bên phải; nhãn không còn đè nhau che mất em.
- Áo dài trắng thêu sen hồng, áo dài Tết thêu mai vàng dọc tà; yukata có hoa anh đào và đai vàng rõ nét; áo trượt ván liền sọc ngực.
- Thầy cô, cô bác: cổ áo sơ mi sáng đều, không còn xám một mảng; tạp dề cô căn-tin có yếm, dây eo, túi, mép gọn; cô chủ nhiệm mặc áo dài thêu sen, các cô đi giày vải thay giày thể thao.
- Khăn quàng đỏ có đủ tam giác sau lưng, không còn lún vào áo. Trong toà nhà: khung giới thiệu phòng không đè lên hàng nút.
- Toà nhà: cô căn tin đứng sau quầy, cô thủ thư ở bàn mượn sách; em lại gần thì các cô vẫy tay chào. Bảng giá căn tin không còn bị rèm che.
- Bạn trong sân và khán giả các trò chơi có người để tóc mới: Thư mặc áo giao lĩnh, Khoa để tóc Kiếm khách, Thảo để tóc Tiên nữ.
- Mặt học sinh thon hơn, mắt và tròng mắt to, mày gọn, mũi và miệng nhỏ; da sáng hơn. Phần này thay cho mặt theo số đo người thật ở mục dưới. Thầy cô giữ nét người lớn, tóc mới.
- Bản tranh cho máy yếu, ảnh trang chủ và ảnh nền trận đổi theo.
- Tóc dài nhẹ hơn bản trước (ít hơn khoảng 40% số tam giác). Không thêm lượt gọi Firestore hay Apps Script.

## 31/12/2026: mỗi nhân vật một khuôn mặt, bóng theo từng cử động, trời và nước thật hơn

**Nhân vật (bản 3D và bản tranh)**
- Hàm, cằm, gò má, mũi, môi, mí mắt, lông mi, tai của từng người khác nhau. Hai bạn cùng kiểu tóc vẫn là hai khuôn mặt.
- Mắt có vân tròng và khoé mắt, mày và mi vẽ từng sợi, tóc thấy từng sợi, tai có vành. Chú bảo vệ có ria, ông ba có râu và nếp nhăn.
- Mặt dựng theo số đo người thật: khe mắt và tròng mắt đúng cỡ, có sống mũi, cánh mũi, hốc mắt, cổ; da bớt cam, sáng tối theo hướng nắng.
- Tóc chia thành lọn mảnh dài ngắn khác nhau, tơi như tóc thật. Bản tranh: mắt đúng tỉ lệ, nét viền mảnh và nhạt.
- Tỉ lệ gần người thật hơn: đầu, mắt và giày của học sinh nhỏ lại, bỏ viền đen quanh người và chỏm tóc vểnh.
- Bóng quả cầu trên sân nhìn rõ và chạy theo đường bay.
- Bản tranh cho máy yếu dùng chung bảng khuôn mặt với bản 3D.

**Bóng**
- Bóng của người vẽ lại từng khung hình: giơ tay, bước chân, nhảy là bóng làm theo ngay. Bóng nhà và bàn ghế giữ riêng nên không nặng thêm.
- Quả bóng, quả cầu, chim, robot cũng có bóng chạy theo. Bóng người rơi được lên mặt nhựa và kim loại, trước đây bị mất ở các mặt này.
- Chân tường, gầm bàn, khe ghế tối dần như thật.

**Cảnh**
- Bầu trời là ảnh chụp thật (mây trắng, hoàng hôn, trời âm u), nắng đổi theo ảnh. Buổi chiều nắng chiếu tới sân, trước đây cả sân nằm trong bóng râm.
- Sảnh toà nhà có hòn non bộ: thác nước rơi, mặt nước soi bóng. Bấm vào để đọc về vòng tuần hoàn nước.
- Sân cầu bãi biển có sóng và soi bóng núi.
- Ảnh sân trường ở trang chủ, ảnh nền trận và thẻ chọn chế độ chụp lại theo cảnh mới.

Máy không giữ được 45 hình mỗi giây thì tự tắt khe tối và nước soi bóng trước, rồi mới giảm độ nét. Điện thoại không chạy hai phần này. Tải thêm khoảng 35 KB cho một ảnh trời. **Firebase, Apps Script: 0 lượt thêm.**

## 30/12/2026 (7): Đấu trường: một ngày ở trường nối các phòng với bài học, trò chơi; toà nhà vẽ thật hơn

**Các phần nối thành một chuỗi**
- Mỗi phòng có việc thật để làm, bấm "Làm gì ở phòng này" (phím F). Lớp học mở bài Tin, Toán tiếp theo; Phòng Tin học luyện một trận; Thư viện mở Sổ tay câu sai và kệ sách; các phòng khác mở Khám phá máy tính, Máy tính ảo, Trí nhớ thiết bị, Thám tử mạng, Thế giới khối. Phòng Âm nhạc chơi đàn, trống; Nhà thể thao chọn môn.
- "Một ngày ở trường": 4 đến 5 việc nối nhau, đổi theo ngày. Góc màn hình ghi việc kế tiếp, bấm "Đưa em tới" là đi. Xong một việc được 5 xu, đủ chuỗi thêm 10 xu.
- Sang trang khác vẫn còn nút "Về phòng ...". Làm xong thì nút đổi thành "Xong rồi", bấm vào là đứng lại đúng phòng cũ. Nút này không hiện khi em mở trang theo đường khác.
- Hỏi chuyện bạn và thầy cô trong hành lang, có câu đố thiết bị. Rửa tay ở bồn. Chưa có câu sai nào thì Thư viện báo tại chỗ.

**Hình trong toà nhà**
- Đồ đạc có bóng đổ, góc tường tối dần, nắng chiếu qua cửa sổ, sàn bóng soi lại căn phòng. Thêm rèm cuốn, cửa lùa gỗ, tường ốp chân, trần ô, đầu báo khói. Buổi tối ngoài cửa sổ tối thật.
- Máy quay không chui vào tủ khi em đứng sát tường.
- Mở toà nhà lần đầu nhanh hơn (đo trên một máy: 5,4 giây còn 3,3 giây), lên tầng đỡ khựng (0,33 giây còn 0,13 giây). Máy yếu tự bớt bóng và độ nét.

Chi phí: thêm 0 lượt đọc, ghi Firestore, 0 lần gọi Apps Script. Mọi thứ lưu trên máy của em.

## 30/12/2026 (6): Đấu trường: không đi xuyên tường, bấm đâu tự đi vòng tới đó

- Trong sân và bốn phòng dãy trước, Phòng Mạng, Phòng Điều tra: vai và cặp sách không còn lấn vào tường, tủ, bàn ghế.
- Bấm vào chỗ khuất sau tường hay bồn cây: em tự tìm đường qua cửa. Phòng còn khoá thì em dừng ngoài cửa. Bị kẹt thì tìm đường khác, không "nhảy" xuyên tường tới đích.
- Đang đi qua cổng mà bấm phím: tường vẫn chắn như thường.
- Vào, ra phòng: máy quay không bay xuyên tường, vách.
- Bốn phòng dãy trước có thêm mặt trong của tường cạnh cửa (trước đây nhìn xuyên ra sân). Xoay sát tường thì máy quay trượt theo tường, vẫn thấy em.
- Không thêm lượt đọc Firestore, không gọi Apps Script.

## 30/12/2026 (5) — Toà nhà học 4 tầng, xoay đủ vòng, luôn thấy lối ra

- Sau dãy phòng có **Toà nhà 4 tầng**: 37 phòng, gồm lớp học 3A tới 5C, phòng Tin học, STEM, Khoa học, Ngoại ngữ, thư viện, y tế, nhà ăn, căng tin, hội trường, nhà thể thao đa năng, vườn trên mái. Vào bằng cổng giữa sân, nút **Thêm**, hoặc Bản đồ.
- Lên xuống bằng thang bộ hoặc thang máy. Em tự đi, hoặc bấm tên phòng để máy đưa tới hay chỉ đường bằng vạch cam. Có chuyến đi một vòng 12 chặng.
- Mỗi lớp có sơ đồ chỗ ngồi: chọn chỗ của em, đổi 3 kiểu xếp bàn. Bấm vào thiết bị (màn hình tương tác, máy chiếu vật thể, tủ sạc máy tính bảng, máy in 3D, robot) để xem dùng làm gì.
- Xoay máy quay đủ vòng ở mọi nơi, cả trong các phòng ở Sân trường. Máy quay không xuyên tường.
- Không bị kẹt trong phòng: có biển **Lối ra** trên cửa, nút **Ra sân** ở Sân trường và **Ra khỏi phòng** trong toà nhà (phím R).
- Bốn phòng ở Sân trường có thêm đồ: màn hình tương tác, máy tính bảng, máy in 3D, máy tra sách, tủ kính, máy lạnh.
- Máy yếu (Tranh vẽ) xem toà nhà bằng sơ đồ phẳng, vẫn đủ phòng, chỗ ngồi, thiết bị.
- Thầy cô mở thẳng tới một phòng: `arena.html?vao=toanha&toi=3a`.
- Chi phí: 0 lượt Firestore, 0 lần gọi Apps Script. File của toà nhà chỉ tải khi em bấm vào. Chỗ ngồi, kiểu xếp bàn lưu trên máy.
- Chưa đo trên điện thoại thật.

## 30/12/2026 (4) — Sân trường mượt hơn khi đi, ảnh đại diện được lọc, Góc giáo viên tải ít hơn

- Sân trường 3D: em đi thì hình mượt hơn. Làm hai bước, mỗi bước đo xen kẽ bản trước và bản sau 4 lượt khi giả máy chậm 4 lần. Bước 1: máy tính từ 34 lên 40 khung hình mỗi giây, khung hình cỡ điện thoại không đổi. Bước 2: máy tính từ 41 lên 46, cỡ điện thoại từ 54 lên 59. Chưa đo trên điện thoại thật. Hình vẽ giữ nguyên. Máy yếu: tay chân người đứng xa cử động thưa hơn.
- Bảo mật: ảnh đại diện, ảnh bài đăng được lọc trước khi hiện. Trước đây một tài khoản giáo viên có thể cài mã vào ảnh, chạy trên máy người xem.
- Bảo mật: tên bộ đề (đồng nghiệp chia sẻ, file sao lưu) và tên học sinh trong Bộ đề, bảng Bài đã làm chỉ hiện thành chữ. Trước đây tên có mã HTML thì mã chạy được trên máy người xem.
- Góc giáo viên: bài đã đăng chỉ sửa được chú thích và lượt thích. Không ai đổi được tên tác giả, ảnh, số thích tuỳ ý.
- Góc giáo viên: khối nào cuộn tới mới tải. Mở trang mà chưa cuộn thì bớt tới 24 lượt đọc Firestore và phần ảnh đi kèm. Đóng khung bình luận, ẩn tab lâu là ngừng đọc hẳn.
- Trang của học sinh: không thêm lượt Firestore hay lần gọi Apps Script nào.
- **Triển khai:** đẩy web trước, rồi publish `firebase/firestore.rules`.

## 30/12/2026 (3) — Tự học: ôn lại bài cũ để nhớ lâu

- Học xong một bài, hôm sau trang của lớp hiện nút **Ôn lại**: nhiều nhất 5 câu lấy từ các bài đã học. Có ở cả Tin và Toán.
- Nhớ thì máy hỏi thưa dần: sau 3, 7, 14 rồi 30 ngày. Quên thì được làm lại ngay, có link xem lại bài, mai máy hỏi lại.
- Em đã học từ trước thì ôn được ngay. Nghỉ giữa chừng thì phần đã ôn vẫn được tính.
- Lịch ôn lưu trên máy, xoá cùng tiến độ ở trang Bố mẹ, thầy cô.
- Chi phí: 0 lượt Firestore, 0 lần gọi Apps Script. Mỗi lượt ôn môn Tin tải nhiều nhất 5 file câu hỏi tĩnh, môn Toán không tải gì.
- Người sửa code: `check-all.mjs` chạy được unit test trên máy không có bash; thiếu git thì báo lỗi, không còn báo PASS nhầm ở bước tìm đường dẫn máy.

## 30/12/2026 (2) — Xoá nhiều một lần, tìm học sinh trùng, bỏ logo đơn vị

- Danh sách học sinh, Lớp học, Khoá học: tích nhiều dòng hoặc bấm "Chọn hết" theo bộ lọc rồi xoá một lần. Phải gõ lại đúng số lượng mới xoá; máy tải file Excel sao lưu trước. Đổi bộ lọc thì bỏ chọn những dòng không còn thấy.
- Nút "Tìm học sinh trùng": gom các em trùng tên, lớp, MSSV. Bản dư giống hệt được tích sẵn, các trường hợp khác để thầy cô xem. Thêm hoặc sửa một em trùng tên trong lớp thì hỏi lại trước khi lưu.
- Xoá học sinh không xoá kết quả làm bài của em đó.
- Kết quả: nút "Chọn hết … lượt đang lọc", ô tích không bị khuất khi cuộn ngang. Sửa lỗi chọn hơn 500 lượt thì chỉ 500 lượt được xoá mà bảng vẫn báo hết. Giáo viên không còn thấy nút xoá (vốn không có quyền).
- Bỏ logo đơn vị ở trang đăng nhập, trang quản lý và mọi file PDF; thay bằng dấu tích riêng của EduQuiz.
- Chi phí: xoá N em = N lượt ghi Firestore, 1 lượt ghi dấu, 1 lần gọi nhật ký; không đọc lại danh sách. Xoá kết quả: khoảng 4 lần gọi Apps Script cho 1.100 lượt. Trang của học sinh không thêm lượt gọi nào.
- **Việc phải làm:** dán lại `apps/Code.gs` (bản 2026-12-30), Deploy → New version. Chưa dán thì vẫn xoá được nhưng chậm.
- Sân trường trên điện thoại: vùng bấm "Ô ăn quan" cao hơn, dễ chạm trúng.

## 30/12/2026 — Đấu trường trên điện thoại: phím ảo, hết nháy, nhìn rộng, nhẹ hơn

- Phím ảo trên điện thoại, máy tính bảng: nút tròn bên trái để đi (kéo hết cỡ thì chạy), nút bên phải làm việc ở gần: Hỏi, Vào, Chơi, Đố; không có gì gần thì vẫy tay. Vừa đi vừa kéo ngón kia để quay máy. Chạm xuống sân để đi vẫn dùng được. Tắt hoặc bật trong nút Thêm.
- Đi bằng phím mà vướng bồn cây, rào thì em lách sang bên đi tiếp, không đứng kẹt.
- Sân 3D có chiều sâu hơn: người có bóng đổ theo hướng nắng, nhà ở xa nhạt dần, em chạy thì máy quay lùi ra.
- Điện thoại xoay ngang: khung sân vừa trọn màn, không phải cuộn.
- Chạm vào sân không còn loé xanh cả khung (màu trình duyệt tự tô khi chạm). Qua cổng, mở Bản đồ buổi tối cũng không loé sáng.
- Sân 3D trên màn hẹp: máy quay lùi xa và lên cao, em thấy khoảng 9 m bề ngang sân quanh mình (trước 4,5 m). Khung sân cao hơn, vẫn chừa đủ chỗ cho Việc của em và nút Bản đồ.
- Bản đồ trên điện thoại nhìn từ trên xuống, thấy trọn trường; nhãn các chỗ không đè nhau, không bị cắt ở mép.
- Tranh vẽ trên điện thoại cũng thấy sân rộng hơn khoảng 40%; chữ trên nhãn vẫn từ 14px.
- Nhẹ máy: khung nhỏ vẽ ít tam giác hơn khoảng một phần ba, bóng người là vệt tròn dưới chân, người ở xa bỏ viền mực. Màn hình máy tính giữ nguyên hình như cũ.
- Lời mời "Cài lên màn hình chính" không hiện ở Sân trường trên điện thoại nữa vì che nút Bản đồ; trang chủ vẫn mời.
- Không thêm lượt gọi Firebase hay Apps Script nào.
## 29/12/2026 — Chữ rõ hơn ở mọi trang sau đăng nhập

- Đo từng màn sau đăng nhập (tài khoản, trường, học sinh, kết quả, điều phối, Lịch giảng dạy, Sổ đầu bài, KPI Hub, Soạn đề, câu hỏi và hình ảnh, Gọi tên), nền sáng và tối, máy tính và điện thoại. Chữ đỏ, xanh, vàng, cam trước đây nhạt nay đủ đậm để đọc. Các ô chọn có tên cho máy đọc màn hình.
- Lịch giảng dạy: thẻ lịch của giáo viên có nền đậm hơn, chữ trắng dễ đọc trên điện thoại.
- Danh sách học sinh: tab Lớp học có ô tìm, lọc theo trường, lọc lớp chưa có giáo viên hoặc chưa có học sinh. Tab Học sinh có **Xuất Excel** cho danh sách đang lọc. Trang không còn kéo ngang trên điện thoại.
- Soạn đề: câu đã có ảnh, bấm Enter ở nút "Bỏ ảnh" thì bỏ ảnh, không mở hộp chọn ảnh nữa.
- Không thêm lượt đọc Firestore hay lần gọi Apps Script.

## 29/12/2026 — Trang quản trị và giáo viên: tìm nhanh hơn, tên biểu đồ đúng

- Kết quả lớp của tôi: sửa tên bốn biểu đồ không khớp với hình (vd ghi "Tỷ lệ Đạt / Chưa đạt" nhưng hình là phân bố điểm).
- Kết quả lớp của tôi, Tổng quan điều phối: thêm hàng nút đi tới từng phần. Trên điện thoại, thanh trên cùng cuộn theo trang, không che màn hình.
- Tổng quan của Admin: thẻ **Việc cần xử lý** đếm tài khoản chờ duyệt, tài khoản thiếu trường hoặc mã NV, trường thiếu liên hệ. Bấm vào là tới đúng danh sách. Số liệu lấy từ lần mở Quản lý tài khoản gần nhất trên máy đó.
- Quản lý tài khoản: nút **Xuất Excel** cho danh sách đang lọc. Email tạo từ số CCCD để trống trong file.
- Danh mục trường: ô tìm, nút lọc Thiếu liên hệ, Chưa có học sinh, Đã ngừng. Dòng sửa chưa lưu được tô màu; đổi trạng thái trường khác không còn làm mất chữ đang gõ.
- Không thêm lượt đọc Firestore hay lần gọi Apps Script.

## 29/12/2026 — Lịch giảng dạy: hết tuần trùng, bảng gọn, tìm người dạy thay

- Tuần bắc qua hai năm (28.12 - 2.1.2027) chỉ còn hiện một dòng trong ô chọn tuần. Lịch của hai bản được gộp, không mất dữ liệu.
- Ô chọn tuần ghi rõ tuần trước, tuần này, tuần sau.
- Tổng quan có **Bảng gọn**: mỗi giáo viên hai dòng Sáng, Chiều. Bỏ dấu tích để về bảng cũ, máy nhớ lựa chọn.
- Nút **Dạy thay**: chọn giáo viên nghỉ, buổi và tiết. Web liệt kê người trống tiết đó, ưu tiên người đang ở cùng trường. Chép sẵn tin nhắn, người có quyền thì bấm Xếp để mở Sửa lịch đã điền sẵn.
- Báo **trùng lớp** khi hai giáo viên cùng một lớp, cùng tiết. Giáo viên chỉ thấy chỗ trùng của mình.
- "Chỉ hiện GV chưa có lịch" dùng được cả ở Tổng quan.
- Tất cả tính trên lịch đã tải: không thêm lượt đọc Firestore hay lần gọi Apps Script.

## 29/12/2026 — Đấu trường mượt hơn, bớt lượt đọc Firestore, báo cáo tuần trong Sheet

- Đấu trường 3D: người ở xa dùng lưới thưa hơn, người ngoài khung hình không vẽ. Số tam giác còn khoảng một nửa. Máy yếu đã phải hạ mức hình thì 3 ngày sau vẫn bắt đầu ở mức đó.
- Chuỗi đúng, rút thẻ, Gọi tên: viền sáng nhấp nháy vài lần rồi đứng yên, không chạy mãi.
- Quản lý (Admin): mở trên máy mới hoặc trình duyệt khác không đọc lại cả danh sách học sinh nữa. Máy đọc trước cất một bản chụp, máy sau lấy bản đó và chỉ hỏi phần thay đổi. Đo thử với 2.800 em: từ 2.773 lượt còn 3 lượt.
- Học sinh do Điều phối xoá hẳn có thể còn hiện ở máy Admin khác tới 14 ngày, như trước. Bấm Tải lại để thấy ngay.
- Sheet: menu Công cụ IC3 → **Làm báo cáo tuần** tạo tab `BaoCaoTuan`: từng lớp so với tuần trước, em cần giúp, bài điểm thấp nhất. Không tốn lượt Firestore, web không gọi thêm.
- Trang Tự học: sửa biểu tượng hiện thành emoji màu trên một số máy.
- **Triển khai:** đẩy web, rồi publish `firebase/firestore.rules` (có thêm `roster_snapshots`). Chưa publish thì web đọc danh sách như cũ. Dán lại `apps/Code.gs` (bản 2026-12-29.3), Deploy → New version. Muốn báo cáo tự chạy mỗi tuần: Apps Script → Trình kích hoạt → Thêm, chọn hàm `baoCaoTuan`.

## 29/12/2026 — Danh sách học sinh: không ghi đè chéo trường

- Lớp học: Điều phối, Quản trị trường chỉ thêm, sửa, xoá lớp của trường mình.
- Khoá học dùng chung mọi trường: chỉ Admin sửa, xoá. Nạp Excel vẫn tự tạo khoá học còn thiếu.
- Điều phối, Quản trị trường chỉ sửa được học sinh đang thuộc trường mình.
- Chuyển học sinh từ trường ngoài phạm vi về: nhờ Admin.
- Nạp Excel dạng danh sách: hai trường trùng MSSV không còn ghi đè lên nhau. Học sinh đã nạp trước đây giữ nguyên.
- **Triển khai:** đẩy web trước, rồi publish `firebase/firestore.rules`.

## 29/12/2026 — Chữ rõ hơn, dùng được bằng bàn phím và máy đọc màn hình

- Chữ nhạt màu được làm đậm hơn: nút Hỏi, thẻ bài đang chọn, link thầy cô ở sảnh, nút Nộp bài, Sổ đầu bài, trang quản lý, Gọi tên, Trang giáo viên.
- Nút chỉ có hình (về trang chủ ở Đấu trường, Thế giới khối; xem trang học sinh ở trang quản lý) có tên cho máy đọc màn hình.
- Bảng rộng và dải ảnh cuộn được bằng phím mũi tên.
- Kiểm thử mới `tiep-can`: axe-core đo chuẩn WCAG 2.2 AA trên mọi trang, máy tính và điện thoại.

## 29/12/2026 — Trang mới: Tự học Toán lớp 1 đến lớp 9

- Trang `tu-hoc-toan.html`: mỗi lớp 8 bài trọng tâm, 72 bài, cùng 5 bước như trang Tin. Chưa phải toàn bộ sách giáo khoa.
- Bước Thử cho em kéo hình: chấm tròn, đồng hồ, phân số, góc, hình hộp, đồ thị. Học lại một bài thì gặp câu mới.
- Sảnh có nút **Tự học**: trong nhóm "Luyện thêm" (hiện khi em đã chọn tên). Nút hình ngôi nhà đưa em về sảnh.
- Nút góc trái trên cùng đổi qua lại giữa Toán và Tin. Tiến độ hai môn lưu riêng trên máy, không gọi Firestore.

## 29/12/2026 — Trang mới: Tự học Tin lớp 3 đến lớp 8

- Trang `tu-hoc.html`: bấm ô lớp, chọn bài, học. Đủ 210 bài (mỗi lớp 35 bài), chữ to, không cần đăng nhập.
- Mỗi bài có 5 bước: Đoán, Thử, Ghi nhớ, Tìm lỗi, Luyện. Câu sai có lời giải thích và được hỏi lại ở cuối.
- Bước Thử cho em tự làm: rút dây mạng, sửa bảng tính, thử mật khẩu, xếp thứ tự gửi email, phân nhóm thiết bị...
- Máy có giọng đọc tiếng Việt thì hiện nút Nghe. Có trang riêng cho bố mẹ, thầy cô.
- Tiến độ chỉ lưu trên máy, xoá được.
- Chi phí: 0 lượt Firestore, 0 lần gọi Apps Script.

## 29/12/2026 — Web tự kiểm tra file Excel lịch giảng dạy

- Admin mở trang Lịch giảng dạy, web tự hỏi SharePoint xem file Excel có bản mới không. Có thì báo số buổi khác, bấm **Xem và cập nhật** để chọn mục cần lấy. Không bao giờ tự ghi.
- Buổi chỉ sửa trên web được giữ nguyên. Buổi hai bên cùng sửa thì có báo, không chọn sẵn.
- Cần đăng nhập Microsoft một lần. Máy cá nhân (có tích Ghi nhớ đăng nhập) nhớ phiên này, đăng xuất web là xoá. Máy dùng chung chỉ nhớ trong tab đang mở.
- 0 lượt Firestore để kiểm tra. File chưa đổi thì chỉ 1 lượt hỏi Microsoft, không tải file. Mỗi lịch cập nhật vẫn ghi 1 bản dự phòng sang Firestore như khi sửa tay.

## 29/12/2026 — Lịch giảng dạy chuyển sang Google Sheet

- Đã bật `teachingStore: 'sheet'`: tuần, Lịch tuần, TKB lớp, Giờ tiết đọc và ghi ở tab `LichGiangDay`, 0 lượt Firestore.
- Sau khi web lên bản này, Admin bấm Nhập lịch → Chép lịch sang Google Sheet thêm một lần, để lấy phần sửa ở máy còn mở trang cũ.
- Sheet có tab `LichTuan`: lịch cả đội theo tuần, chọn tuần ở ô C2, tự đổi khi thầy cô lưu trên web. Chỉ để xem.
- Firebase thành bản dự phòng: mỗi lần lưu ghi thêm 1 lượt, không đọc. Apps Script lỗi thì trang đọc tạm từ đó.
- Đổi lại `teachingStore: 'firestore'` vẫn thấy lịch mới. Không cần bản dự phòng thì đặt `teachingBackup: false`.
- **Việc phải làm:** dán lại `apps/Code.gs` (bản 2026-12-29.2), Deploy → New version, rồi trong Sheet bấm Công cụ IC3 → Sắp xếp lại file.

## 29/12/2026 — Lịch giảng dạy có thể lưu trên Google Sheet

- Tuần, Lịch tuần, TKB lớp, Giờ tiết lưu được ở tab `LichGiangDay` qua Apps Script, không đọc hay ghi Firestore.
  Hồ sơ giáo viên và khoảng cách xăng xe vẫn ở Firebase. **Mặc định chưa bật**: `teachingStore: 'firestore'`.
- Admin: menu Nhập lịch có thêm "Chép lịch sang Google Sheet". Chép xong tự đối chiếu từng bản ghi. Dữ liệu ở Firebase giữ nguyên.
- Quyền như cũ: giáo viên chỉ sửa lịch của mình, điều phối giáo viên chỉ xem.
- Sửa lỗi: có lúc báo nhầm "lịch vừa được sửa ở máy khác" dù không ai sửa.
- **Thứ tự bật:**
  1. Dán `apps/Code.gs` (bản 2026-12-29) vào Apps Script, Deploy → New version.
  2. Lịch giảng dạy → Nhập lịch → Chép lịch sang Google Sheet, chờ báo khớp hết.
  3. Xem thử `teaching-schedule.html?lich=sheet` (chỉ xem).
  4. Đổi `teachingStore` thành `'sheet'` trong `js/backend-config.js`, đẩy web, rồi bấm Chép thêm một lần.
## 29/12/2026 — Lịch giảng dạy: tuần 28.12 - 2.1.2027 không còn hiện hai lần

- Tuần này được lưu bằng hai mã: bản nhập Excel trước 26/12 ghi nhầm năm 2027, bản nhập sau ghi đúng 2026.
  Nay hai bản gộp thành một dòng, lịch ở cả hai bản đều hiện. Mỗi giáo viên lấy bản có lịch; cả hai có lịch thì lấy bản sửa sau.
- Áp dụng cho Lịch tuần, TKB lớp, Báo cáo, Công tác phí và Điểm danh. Không xoá bản ghi nào.
- Firestore: các tuần khác không đọc thêm. Riêng tuần vắt năm đọc thêm phần đang nằm ở mã cũ.
- Máy đang mở sẵn trang có thể còn thấy hai dòng tối đa 30 phút (bản đệm danh sách tuần).

## 29/12/2026 — Gốc repo gọn, trang tải nhẹ hơn

- Người dùng: mọi địa chỉ trang giữ nguyên. JS và CSS được rút gọn trước khi phát nên học sinh tải ít hơn.
- Các trang HTML vào `trang/`, tệp Docker vào `docker/`, luật Firestore vào `firebase/`. Xem tại máy: `node scripts/xem-thu.mjs`.
- **Phải làm một lần, trước khi đẩy:** Settings → Pages → Source → **GitHub Actions**.
- Máy chủ trường (Docker) đang chạy: phải dựng lại một lần, xem đầu `docs/DOCKER.md`. Chưa dựng lại thì máy chủ phát trang cũ.
- 0 lượt Firestore, 0 lượt gọi Apps Script thêm. Không phải dán lại Apps Script.

## 29/12/2026 — Trang chủ hết giật, trang nhân sự chặn mã lạ

- **Trang chủ, máy yếu:** hạt rơi theo mùa không còn làm máy chạy hết công suất. Đo trên máy giả chậm 6 lần: CPU lúc để yên từ khoảng 80–100% còn 3–6%.
- **Em đã có tên trên máy:** trang bài hiện một lần, không hiện mẫu 3 bước rồi nhảy chỗ nữa.
- **Cổng mã trường:** để yên 30 giây thì hồng tâm và chuột đứng nghỉ, chạm hoặc gõ phím là chạy tiếp. Máy chậm tự dùng bản nhẹ.
- **Đấu trường, lúc mở:** cảnh 3D dựng từng phần trong lúc em vẫn dùng được sân dạng tranh. Khựng dài nhất trên máy giả chậm từ 4,5 giây còn dưới 1 giây.
- **Trang nhân sự:** chỉ chạy mã của trang và Firebase, tệp Firebase bị đổi thì trình duyệt không chạy. Thư viện đọc Excel lên bản đã vá lỗ hổng;
  thư viện Excel, SharePoint, zip, biểu đồ nằm sẵn trong web nên mạng trường chặn CDN vẫn dùng được.
- 0 lượt Firestore, 0 lượt gọi Apps Script thêm.

## 29/12/2026 — Trang quản lý bớt lượt đọc Firebase

- Quản lý lớp, Quản lý tài khoản (Admin): lần cập nhật đầu tiên sau khi tải toàn bộ danh sách không còn đọc lại những học sinh đã tải.
  Nạp 87 em từng tốn khoảng 1.450 lượt đọc, nay chỉ đọc các em vừa đổi. Không thêm lượt đọc hay ghi nào.

## 29/12/2026 — File Google Sheet dữ liệu gọn, dễ theo dõi

- Menu **Công cụ IC3 → Sắp xếp lại file** dựng tab **TongQuan** (số trường, lớp, học sinh, bài nộp 7 ngày, bảng theo trường và theo lớp)
  và tab **HuongDan** (mỗi tab dùng làm gì, ai ghi). Bảng thống kê cũ hỏng `#REF!` khi có nhiều lớp đã được thay.
- Tab kỹ thuật và tab trống được ẩn. Các tab còn lại cùng một kiểu, ẩn cột mã, màu chỉ dùng cho điểm và bài cần xem lại.
- Sửa tay vào tab do web ghi thì Sheet hỏi lại. Tên tab, cột, dữ liệu không đổi. 0 lượt Firestore, 0 lượt gọi Apps Script thêm cho học sinh.
- **Khi triển khai:** dán `apps/Code.gs` → Save → tải lại Sheet → chạy menu. Không cần Deploy bản mới.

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

## 28/12/2026 — Thư viện nhân vật: 3 người mẫu để duyệt

- Trang mới `nhan-vat.html`: An, Mai và Cô Lan. Xoay mô hình, xem gần mặt, đổi 9 biểu cảm, 9 động tác, 2 bộ trang phục
  và phụ kiện (cặp, khăn quàng, kính, sách, đồng hồ, thẻ). Máy không có card hình thì xem bằng ảnh 2D.
- Mỗi người có khuôn mặt, kiểu tóc, vóc dáng riêng. Bài kiểm tra tự động báo lỗi nếu hai người gần trùng mặt.
- Tải được file `.glb` và `.blend` ngay trên trang. Mỗi người có 3 mức chi tiết và bộ ảnh 2D nền trong ở `mo-hinh/`.
- Sảnh và Đấu trường chưa đổi. Trang này chưa có link từ sảnh.
- Chi phí: 0 lượt Firestore, 0 lần gọi Apps Script.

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

---

Các đợt từ 18/12/2026 trở về trước: [docs/luu-tru/CHANGELOG-LUU-TRU.md](docs/CHANGELOG-LUU-TRU.md).
