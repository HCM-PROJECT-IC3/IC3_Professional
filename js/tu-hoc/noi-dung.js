/* ============================================================
   js/tu-hoc/noi-dung.js — nội dung trang Tự học Tin (tu-hoc.html): 6 lớp, chủ đề của từng lớp, hoạt động "Thử" của từng bài.
   Tên bài, câu hỏi, 3 ý chính KHÔNG nằm ở đây: lấy từ data/ic3 (minitests-manifest.json, minitests/, huong-dan/).
   Hoạt động có 3 kiểu:
     n(hỏi, [nhóm], [[món, số nhóm, vì sao], …])  bấm món vào đúng nhóm
     t(hỏi, [bước, …])                              bấm các bước theo thứ tự đúng
     { kieu: 'may' | 'url' | … }                    đồ thật thu nhỏ, vẽ ở js/tu-hoc/thu.js
   LOP[lớp].thu: 35 mã hoạt động, thứ tự = số bài. Test: js/tu-hoc/__tests__/tu-hoc.test.js
   ============================================================ */
(function (global) {
  'use strict';
  const n = (hoi, nhom, mon) => ({ kieu: 'nhom', hoi, nhom, mon });
  const t = (hoi, buoc) => ({ kieu: 'thuTu', hoi, buoc });

  const THU = {
    // ── Đồ thật thu nhỏ ──
    may: { kieu: 'may', hoi: 'Bấm vào từng bộ phận để xem nó làm việc gì.' },
    url: { kieu: 'url', hoi: 'Địa chỉ trang web có nhiều phần. Bấm từng phần để xem.' },
    matKhau: { kieu: 'matKhau', hoi: 'Gõ thử một mật khẩu tự nghĩ ra và xem nó còn thiếu gì. Đừng gõ mật khẩu thật của em.' },
    dinhDang: { kieu: 'dinhDang', hoi: 'Bấm các nút để đổi kiểu chữ. Em xem chữ thay đổi thế nào.' },
    bangTinh: { kieu: 'bangTinh', hoi: 'Sửa số trong các ô. Em xem tổng ở ô B5.' },
    timKiem: { kieu: 'timKiem', hoi: 'Bấm AND, OR, NOT và xem trang nào còn lại.' },
    timThay: { kieu: 'timThay', hoi: 'Gõ từ cần tìm và từ thay vào. Em xem đoạn văn đổi ra sao.' },
    khoangCach: { kieu: 'khoangCach', hoi: 'Kéo thanh để đổi khoảng cách từ mắt đến màn hình.' },
    mang: { kieu: 'mang', hoi: 'Bấm vào dây để cắm hoặc rút. Em xem máy nào còn vào được Internet.' },
    cc: { kieu: 'cc', hoi: 'Bấm các ký hiệu Creative Commons để xem người khác được làm gì với tranh của em.' },

    // ── Máy tính, phần mềm, tập tin ──
    vaoRa: n('Thiết bị này đưa thông tin vào máy, hay đưa kết quả ra?', ['Nhập vào', 'Xuất ra'], [
      ['Bàn phím', 0, 'Em gõ chữ để đưa chữ vào máy.'], ['Màn hình', 1, 'Màn hình cho em thấy kết quả.'], ['Chuột', 0, 'Chuột báo cho máy biết em bấm vào đâu.'],
      ['Loa', 1, 'Loa phát âm thanh ra ngoài.'], ['Micro', 0, 'Micro thu giọng nói vào máy.'], ['Máy in', 1, 'Máy in đưa bài ra giấy.']]),
    vaoRaTin: n('Đây là đầu vào hay đầu ra?', ['Đầu vào', 'Đầu ra'], [
      ['Em gõ 2 + 3', 0, 'Em đang đưa dữ liệu cho máy.'], ['Màn hình hiện số 5', 1, 'Đó là kết quả máy trả lại.'], ['Em nói vào micro', 0, 'Giọng nói đi vào máy.'],
      ['Loa phát bài hát', 1, 'Âm thanh đi ra từ máy.'], ['Em quét một bức tranh', 0, 'Tranh được đưa vào máy.'], ['Bài được in ra giấy', 1, 'Bản in là kết quả máy trả lại.']]),
    nhapGi: n('Muốn đưa thứ này vào máy thì dùng thiết bị nào?', ['Bàn phím', 'Micro', 'Webcam hoặc máy quét'], [
      ['Một câu chuyện em gõ', 0, 'Bàn phím dùng để gõ chữ.'], ['Tiếng em hát', 1, 'Micro thu âm thanh.'], ['Bức tranh vẽ trên giấy', 2, 'Máy quét chụp lại tờ giấy.'],
      ['Khuôn mặt em khi học trực tuyến', 2, 'Webcam ghi hình.'], ['Lời em đọc bài', 1, 'Micro thu giọng nói.'], ['Mật khẩu', 0, 'Mật khẩu được gõ bằng bàn phím.']]),
    cungMem: n('Cái nào chạm được, cái nào là chương trình?', ['Phần cứng', 'Phần mềm'], [
      ['Chuột', 0, 'Em cầm được chuột.'], ['Trò chơi vẽ tranh', 1, 'Trò chơi là chương trình chạy trên máy.'], ['Thân máy', 0, 'Em chạm được thân máy.'],
      ['Microsoft Word', 1, 'Word là chương trình để gõ văn bản.'], ['Trình duyệt web', 1, 'Trình duyệt là chương trình để mở trang web.'], ['Tai nghe', 0, 'Em đeo được tai nghe.']]),
    heUngDung: n('Đây là hệ điều hành hay ứng dụng?', ['Hệ điều hành', 'Ứng dụng'], [
      ['Windows', 0, 'Windows điều khiển cả máy tính.'], ['PowerPoint', 1, 'PowerPoint chỉ làm một việc: tạo bài trình chiếu.'], ['Android', 0, 'Android điều khiển cả điện thoại.'],
      ['Máy tính bỏ túi (Calculator)', 1, 'Đây là ứng dụng để tính toán.'], ['macOS', 0, 'macOS điều khiển máy Mac.'], ['Trình duyệt Chrome', 1, 'Chrome là ứng dụng để xem trang web.']]),
    heMay: n('Hệ điều hành này thường có ở đâu?', ['Máy tính', 'Điện thoại'], [
      ['Windows', 0, 'Windows chạy trên máy tính.'], ['Android', 1, 'Nhiều hãng điện thoại dùng Android.'], ['macOS', 0, 'macOS chạy trên máy Mac.'],
      ['iOS', 1, 'iOS chạy trên iPhone.'], ['Linux', 0, 'Linux được cài trên máy tính và máy chủ.']]),
    loaiMay: n('Việc này hợp với máy nào hơn?', ['Máy để bàn', 'Máy xách tay'], [
      ['Dựng phim ở phòng làm việc, cần máy mạnh', 0, 'Máy để bàn thường mạnh hơn khi cùng giá.'], ['Mang đến lớp mỗi ngày', 1, 'Máy xách tay nhẹ, có pin.'],
      ['Muốn sau này tự thay linh kiện', 0, 'Máy để bàn dễ mở và nâng cấp.'], ['Làm bài trên xe hoặc ở thư viện', 1, 'Máy xách tay chạy bằng pin.'],
      ['Phòng máy của trường, đặt một chỗ', 0, 'Máy đặt cố định thì không cần pin.']]),
    diDong: n('Thiết bị này có phải thiết bị di động không?', ['Di động', 'Không di động'], [
      ['Điện thoại thông minh', 0, 'Bỏ túi mang đi được.'], ['Máy tính để bàn', 1, 'Máy phải cắm điện, đặt một chỗ.'], ['Máy tính bảng', 0, 'Nhẹ và có pin.'],
      ['Đồng hồ thông minh', 0, 'Em đeo trên tay được.'], ['Máy chiếu gắn trên trần', 1, 'Máy chiếu này được gắn cố định.'], ['Máy đọc sách', 0, 'Nhẹ và có pin.']]),
    linhKien: n('Việc này do bộ phận nào làm?', ['CPU', 'RAM', 'Ổ lưu trữ'], [
      ['Tính toán và chạy các lệnh', 0, 'CPU xử lý lệnh.'], ['Giữ tạm những việc đang mở', 1, 'RAM giữ dữ liệu khi máy đang chạy.'], ['Giữ ảnh và bài làm khi tắt máy', 2, 'Ổ lưu trữ không mất dữ liệu khi tắt máy.'],
      ['Càng nhiều thì mở được càng nhiều việc cùng lúc', 1, 'RAM nhiều thì máy đỡ bị đứng.'], ['Chứa Windows và các chương trình đã cài', 2, 'Chương trình được cài vào ổ lưu trữ.'], ['Thường được gọi là bộ não của máy', 0, 'CPU điều khiển việc xử lý.']]),
    thietLap: n('Muốn làm việc này thì chỉnh ở đâu?', ['Màn hình', 'Thông báo', 'Trợ năng'], [
      ['Màn hình chói quá', 0, 'Giảm độ sáng ở phần màn hình.'], ['Tin nhắn hiện lên khi đang học', 1, 'Tạm tắt thông báo để tập trung.'], ['Cần kính lúp phóng to màn hình', 2, 'Kính lúp nằm trong phần trợ năng.'],
      ['Pin sắp hết, muốn đỡ tốn', 0, 'Giảm độ sáng thì pin dùng được lâu hơn.'], ['Bạn không nhìn rõ, cần máy đọc chữ', 2, 'Trình đọc màn hình nằm trong phần trợ năng.']]),
    mayIn: n('Đây là máy in phun hay máy in laser?', ['Máy in phun', 'Máy in laser'], [
      ['Dùng mực lỏng', 0, 'Máy phun mực lỏng lên giấy.'], ['Dùng bột mực', 1, 'Máy laser dùng bột mực.'], ['Bột mực được làm nóng để bám vào giấy', 1, 'Vì vậy giấy vừa in ra còn ấm.'],
      ['Phun những giọt mực rất nhỏ', 0, 'Tên gọi nói đúng cách máy làm việc.'], ['Hợp để in rất nhiều trang chữ', 1, 'Máy laser in chữ nhanh.']]),
    tenTep: n('Tên tập tin này đặt được không?', ['Đặt được, dễ hiểu', 'Nên đổi tên'], [
      ['bai-ve-ngoi-nha.png', 0, 'Đọc tên là biết bên trong có gì.'], ['bai?1.docx', 1, 'Dấu ? không được dùng trong tên tập tin.'], ['toan-tuan-5.docx', 0, 'Tên ngắn và rõ.'],
      ['aaaaaa.docx', 1, 'Máy cho đặt, nhưng sau này em không nhớ đây là bài gì.'], ['anh/lop/3.jpg', 1, 'Dấu / không được dùng trong tên tập tin.'], ['bai-hat-mua-xuan.mp3', 0, 'Tên rõ, đuôi .mp3 cho biết đây là âm thanh.']]),
    cayThuMuc: n('Em cất tập tin này vào thư mục nào?', ['Hình ảnh', 'Bài tập', 'Âm nhạc'], [
      ['anh-da-ngoai.jpg', 0, '.jpg là ảnh.'], ['bai-tap-toan.docx', 1, '.docx là văn bản Word.'], ['quoc-ca.mp3', 2, '.mp3 là âm thanh.'],
      ['con-meo.png', 0, '.png là ảnh.'], ['thuyet-trinh-khoa-hoc.pptx', 1, '.pptx là bài trình chiếu.'], ['tieng-chim.wav', 2, '.wav là âm thanh.']]),
    duoiTep: n('Nhìn phần đuôi, em đoán đây là loại nào?', ['Văn bản', 'Hình ảnh', 'Âm thanh', 'Video'], [
      ['truyen.docx', 0, '.docx là văn bản Word.'], ['hoa-sen.jpg', 1, '.jpg là ảnh.'], ['trong-truong.mp3', 2, '.mp3 là âm thanh.'],
      ['ngay-hoi.mp4', 3, '.mp4 là video.'], ['bieu-tuong.png', 1, '.png là ảnh.'], ['ghi-chu.txt', 0, '.txt là văn bản chỉ có chữ.']]),
    luuTru: n('Cách lưu này nằm trong máy em hay trên đám mây?', ['Tại chỗ', 'Đám mây'], [
      ['Ổ cứng của máy', 0, 'Dữ liệu nằm ngay trong máy.'], ['OneDrive', 1, 'OneDrive lưu trên Internet.'], ['USB', 0, 'USB là đồ em cầm được, cắm vào máy.'],
      ['Google Drive', 1, 'Google Drive lưu trên Internet.'], ['Mở được ở máy khác khi có mạng', 1, 'Đó là điểm tiện của đám mây.'], ['Mở được khi mất mạng, trên chính máy đó', 0, 'Dữ liệu trong máy không cần mạng.']]),
    suCo: n('Trục trặc này nên xem phần nào trước?', ['Phần cứng', 'Phần mềm', 'Kết nối mạng'], [
      ['Chuột không sáng đèn', 0, 'Xem dây hoặc pin của chuột.'], ['Word bị đứng, phần khác vẫn chạy', 1, 'Đóng Word rồi mở lại.'], ['Trang web nào cũng không mở được', 2, 'Xem Wi-Fi hoặc dây mạng.'],
      ['Màn hình tối, dây nguồn bị lỏng', 0, 'Cắm lại dây.'], ['Trò chơi báo cần cập nhật', 1, 'Cập nhật chương trình.'], ['Wi-Fi hiện dấu chấm than', 2, 'Máy chưa ra được Internet.']]),
    phanMem: n('Đây là loại phần mềm nào?', ['Miễn phí', 'Dùng thử', 'Trả tiền định kỳ'], [
      ['Tải về dùng mãi, không mất tiền', 0, 'Loại này gọi là freeware.'], ['Dùng được 30 ngày rồi phải mua', 1, 'Loại này gọi là shareware hoặc bản dùng thử.'],
      ['Mỗi tháng trả một lần', 2, 'Loại này gọi là subscription.'], ['Bản thử bị khoá vài tính năng', 1, 'Muốn đủ tính năng thì phải mua.'], ['Hết năm phải gia hạn', 2, 'Ngừng trả tiền thì ngừng dùng được.']]),
    loaiPhanMem: n('Đây là loại phần mềm nào?', ['Miễn phí', 'Phải mua', 'Mã nguồn mở'], [
      ['Tải về dùng, không mất tiền, không xem được mã', 0, 'Miễn phí nhưng không cho sửa mã.'], ['Trả tiền rồi mới được cài', 1, 'Em cần mua giấy phép.'],
      ['Ai cũng xem và sửa được mã', 2, 'Vì vậy gọi là mã nguồn mở.'], ['Hộp phần mềm có mã kích hoạt bán ở cửa hàng', 1, 'Mã kích hoạt cho biết em đã mua.'], ['LibreOffice, ai cũng góp mã được', 2, 'LibreOffice là phần mềm mã nguồn mở.']]),
    quyenApp: n('Ứng dụng xin quyền này. Có hợp lý không?', ['Hợp lý', 'Cần hỏi lại'], [
      ['Bản đồ xin biết vị trí', 0, 'Bản đồ cần vị trí để chỉ đường.'], ['Đèn pin xin xem danh bạ', 1, 'Đèn pin không cần biết bạn bè của em.'], ['Ứng dụng chụp ảnh xin dùng camera', 0, 'Không có camera thì không chụp được.'],
      ['Trò chơi xếp hình xin nghe micro', 1, 'Xếp hình không cần nghe em nói.'], ['Ứng dụng gọi video xin dùng micro', 0, 'Có micro thì người kia mới nghe được.'], ['Máy tính bỏ túi xin xem tin nhắn', 1, 'Tính toán không cần đọc tin nhắn.']]),
    thongMinh: n('Thiết bị này có thông minh không (kết nối được, tự làm theo dữ liệu)?', ['Thông minh', 'Thông thường'], [
      ['Đồng hồ đếm bước chân, gửi về điện thoại', 0, 'Nó đo và kết nối với điện thoại.'], ['Quạt chỉ có nút bật và tắt', 1, 'Quạt chỉ làm theo tay em.'], ['Đèn tự sáng khi trời tối, chỉnh bằng điện thoại', 0, 'Đèn tự làm theo ánh sáng đo được.'],
      ['Loa nghe lời nói rồi trả lời', 0, 'Loa hiểu câu lệnh và lấy tin từ mạng.'], ['Đồng hồ treo tường chạy pin', 1, 'Đồng hồ chỉ chạy kim.']]),
    linhVuc: n('Công nghệ này giúp việc gì nhiều nhất?', ['Học tập', 'Sức khỏe', 'Đi lại'], [
      ['Bản đồ số chỉ đường tránh kẹt xe', 2, 'Bản đồ dùng dữ liệu cập nhật liên tục.'], ['Đồng hồ đo nhịp tim', 1, 'Em biết cơ thể đang thế nào.'], ['Lớp học trực tuyến', 0, 'Em học được từ xa.'],
      ['Bác sĩ khám qua video', 1, 'Người ở xa cũng được khám.'], ['Từ điển trên máy', 0, 'Tra từ rất nhanh.'], ['Bảng báo giờ xe buýt sắp tới', 2, 'Em biết lúc nào nên ra trạm.']]),
    mayHoc: t('Máy học nhận ra con mèo như thế nào? Bấm các bước theo thứ tự.', ['Xác định việc cần làm: nhận ra con mèo', 'Gom thật nhiều ảnh có mèo và không có mèo', 'Cho máy học từ các ảnh đó', 'Thử với ảnh máy chưa từng thấy', 'Sửa chỗ máy đoán sai rồi thử lại']),
    suCoBuoc: t('Máy gặp trục trặc. Em làm gì trước, làm gì sau?', ['Bình tĩnh, đọc dòng báo lỗi', 'Kiểm tra nguồn và dây cắm', 'Khởi động lại máy', 'Thử từng cách, mỗi lần đổi một thứ', 'Vẫn không được thì nhờ người biết']),
    datLai: t('Trước khi đặt lại máy, cần làm theo thứ tự nào?', ['Sao lưu ảnh và bài làm sang nơi khác', 'Mở thử bản sao lưu xem có đủ không', 'Đăng xuất các tài khoản trên máy', 'Chọn giữ tệp hoặc xoá hết', 'Bấm đặt lại và chờ máy làm xong']),
    macDinh: n('Tình huống này nên làm gì?', ['Đổi một thiết lập', 'Đặt lại như ban đầu'], [
      ['Gõ tiếng Việt mà chữ nào cũng bị gạch đỏ', 0, 'Chỉ cần tắt kiểm tra chính tả tiếng Anh.'], ['Đã chỉnh lung tung, không nhớ đổi những gì', 1, 'Đặt lại sẽ đưa mọi thứ về lúc đầu.'],
      ['Chữ trên màn hình hơi nhỏ', 0, 'Chỉ cần tăng cỡ chữ.'], ['Trình duyệt bị đổi trang chủ và hiện nhiều thứ lạ', 1, 'Reset settings đưa trình duyệt về ban đầu.'], ['Muốn tệp tải về nằm ở thư mục khác', 0, 'Chỉ cần đổi nơi lưu.']]),

    // ── Mạng, web, tìm và đánh giá thông tin ──
    ketNoi: n('Kết nối này có dây hay không dây?', ['Có dây', 'Không dây'], [
      ['Dây mạng cắm vào máy', 0, 'Dữ liệu đi qua dây.'], ['Wi-Fi', 1, 'Wi-Fi dùng sóng.'], ['Tai nghe Bluetooth', 1, 'Bluetooth dùng sóng, ở khoảng cách gần.'],
      ['Cáp HDMI nối màn hình', 0, 'HDMI truyền hình và tiếng qua dây.'], ['Mạng 4G trên điện thoại', 1, '4G dùng sóng di động.'], ['Cáp USB nối máy in', 0, 'Dữ liệu đi qua cáp.']]),
    trinhDuyetMay: n('Đây là trình duyệt web hay công cụ tìm kiếm?', ['Trình duyệt', 'Công cụ tìm kiếm'], [
      ['Microsoft Edge', 0, 'Edge là chương trình để mở trang web.'], ['Google Tìm kiếm', 1, 'Đây là trang giúp tìm trang khác.'], ['Firefox', 0, 'Firefox là chương trình cài trên máy.'],
      ['Bing', 1, 'Bing là trang tìm kiếm.'], ['Safari', 0, 'Safari có sẵn trên máy Mac và iPhone.'], ['Google Chrome', 0, 'Chrome mở trang web. Google Tìm kiếm là một trang mở trong đó.']]),
    moThe: t('Em cần xem hai trang học cùng lúc. Bấm các bước theo thứ tự.', ['Mở trình duyệt', 'Vào trang học thứ nhất', 'Bấm dấu + để mở thẻ mới', 'Vào trang học thứ hai trong thẻ mới', 'Bấm qua lại giữa hai thẻ', 'Học xong thì đóng thẻ không cần nữa']),
    dauTrang: n('Lúc này nên dùng dấu trang hay lịch sử duyệt web?', ['Dấu trang', 'Lịch sử'], [
      ['Trang học này tuần nào em cũng mở', 0, 'Lưu dấu trang để mở lại bằng một lần bấm.'], ['Hôm qua xem một trang hay mà quên tên', 1, 'Lịch sử ghi lại những trang đã mở.'], ['Muốn gom các trang về môn Khoa học', 0, 'Dấu trang xếp được vào thư mục.'],
      ['Lỡ tay đóng trang vừa đọc', 1, 'Mở lịch sử là thấy lại.'], ['Muốn xoá dấu vết trên máy dùng chung', 1, 'Xoá lịch sử duyệt web trước khi rời máy.']]),
    muaHocVui: n('Người đăng muốn mình làm gì?', ['Học thêm', 'Mua hàng', 'Giải trí'], [
      ['Bài viết về vòng đời con bướm', 0, 'Bài này muốn em hiểu thêm.'], ['Giảm giá hôm nay, đặt ngay!', 1, 'Quảng cáo muốn người xem mua.'], ['Phim hoạt hình hài', 2, 'Phim này để xem cho vui.'],
      ['Video hướng dẫn gấp giấy', 0, 'Em học được cách gấp.'], ['Người nổi tiếng khen một loại sữa, có ghi "được tài trợ"', 1, 'Được trả tiền để khen cũng là quảng cáo.'], ['Trò chơi xếp hình trên mạng', 2, 'Trò chơi để giải trí.']]),
    tinCay: n('Dấu hiệu này làm em tin hơn hay cần xem lại?', ['Tin hơn', 'Cần xem lại'], [
      ['Có tên người viết và nơi làm việc', 0, 'Em biết ai chịu trách nhiệm.'], ['Chữ hoa khắp nơi, nhiều dấu chấm than', 1, 'Bài đang muốn gây sốc.'], ['Ghi rõ ngày đăng, vừa cập nhật', 0, 'Em biết tin còn mới.'],
      ['Không ghi nguồn số liệu', 1, 'Em không kiểm tra lại được.'], ['Nhiều trang tin cậy cùng nói như vậy', 0, 'Nhiều nguồn giống nhau thì chắc hơn.'], ['Bạn em gửi, bảo chuyển tiếp ngay', 1, 'Đọc và kiểm tra trước khi chuyển tiếp.']]),
    kiemChung: t('Thấy một tin lạ trên mạng, em kiểm tra thế nào?', ['Dừng lại, chưa chia sẻ', 'Xem ai viết và trang nào đăng', 'Xem ngày đăng và nguồn được dẫn', 'Tìm xem trang tin cậy khác nói gì', 'Quyết định tin hay không, rồi mới chia sẻ']),
    tenMien: n('Nhìn đuôi địa chỉ, trang này thường của ai?', ['Cơ quan nhà nước', 'Trường học', 'Công ty, cửa hàng'], [
      ['.gov.vn', 0, 'gov viết tắt của government, nghĩa là chính phủ.'], ['.edu.vn', 1, 'edu viết tắt của education, nghĩa là giáo dục.'], ['.com', 2, 'com là đuôi phổ biến của công ty, nhưng ai cũng đăng ký được.'],
      ['moet.gov.vn', 0, 'Đây là trang của Bộ Giáo dục và Đào tạo.'], ['.com.vn', 2, 'Đuôi này thường của công ty ở Việt Nam.']]),
    suThat: n('Câu này là sự thật hay ý kiến?', ['Sự thật', 'Ý kiến'], [
      ['Nước sôi ở 100 độ C ở mực nước biển', 0, 'Đo và kiểm tra được.'], ['Mùa hè là mùa vui nhất', 1, 'Mỗi người thích một mùa.'], ['Hà Nội là thủ đô của Việt Nam', 0, 'Ai tra cũng ra như vậy.'],
      ['Bộ phim đó dở lắm', 1, 'Bạn khác có thể thấy hay.'], ['Một ngày có 24 giờ', 0, 'Kiểm tra được.'], ['Ai cũng nên nuôi chó thay vì mèo', 1, 'Đây là điều người nói thích.']]),
    duLieu: n('Đây là dữ liệu hay thông tin?', ['Dữ liệu', 'Thông tin'], [
      ['31, 33, 35', 0, 'Chỉ có số, chưa biết nói về điều gì.'], ['Nhiệt độ 3 ngày qua tăng từ 31 lên 35 độ', 1, 'Số đã được xếp lại và có ý nghĩa.'], ['Điểm từng bài, chưa sắp xếp', 0, 'Đây là số liệu thô.'],
      ['Điểm trung bình cả lớp là 8', 1, 'Từ dữ liệu, em rút ra được một điều.'], ['Danh sách tên và ngày sinh', 0, 'Dữ liệu chưa trả lời câu hỏi nào.'], ['Tháng 5 có nhiều bạn sinh nhật nhất', 1, 'Đã sắp xếp dữ liệu để biết điều này.']]),
    prompt: n('Câu nhắc cho AI này đã rõ chưa?', ['Rõ', 'Còn mơ hồ'], [
      ['Viết gì đó về nước', 1, 'AI không biết em cần gì, dài bao nhiêu.'], ['Nêu 3 cách tiết kiệm nước ở trường cho học sinh lớp 8, mỗi cách 1 câu', 0, 'Có việc cần làm, người đọc và độ dài.'], ['Làm cho hay hơn', 1, 'Hay hơn ở điểm nào?'],
      ['Tóm tắt đoạn này thành 5 gạch đầu dòng, giữ nguyên số liệu', 0, 'Có nhiệm vụ và định dạng.'], ['Giúp em bài này', 1, 'Chưa nói bài gì, vướng ở đâu.'], ['Giải thích quang hợp bằng ví dụ gần gũi, dưới 100 chữ', 0, 'Có yêu cầu về cách nói và độ dài.']]),
    aiDung: n('Dùng AI như thế này có nên không?', ['Nên', 'Không nên'], [
      ['Nhờ AI giải thích lại chỗ chưa hiểu', 0, 'Em vẫn là người học.'], ['Chép nguyên câu trả lời của AI rồi nộp', 1, 'Đó không phải bài của em.'], ['Kiểm tra lại điều AI nói bằng nguồn khác', 0, 'AI có thể nói sai.'],
      ['Gõ địa chỉ nhà và mật khẩu cho AI', 1, 'Không đưa thông tin riêng cho AI.'], ['Đọc điều khoản trước khi dùng công cụ mới', 0, 'Em biết công cụ lấy dữ liệu gì và cho mấy tuổi.']]),
    muaHang: n('Dấu hiệu này làm em yên tâm hay cần cẩn thận?', ['Yên tâm hơn', 'Cẩn thận'], [
      ['Có chính sách đổi trả rõ ràng', 0, 'Hàng lỗi thì đổi được.'], ['Giá rẻ bằng một phần mười chỗ khác', 1, 'Rẻ quá thường là hàng giả hoặc lừa đảo.'], ['Nhận xét có ảnh thật, kể cụ thể', 0, 'Người mua thật thường viết cụ thể.'],
      ['Hàng chục nhận xét giống hệt nhau', 1, 'Có thể là nhận xét giả.'], ['Bắt chuyển tiền trước, không cho xem hàng', 1, 'Dừng lại và hỏi người lớn.']]),

    // ── Word, PowerPoint, Excel ──
    luuTep: t('Em gõ một bài mới trong Word. Bấm các bước theo thứ tự.', ['Mở Word', 'Chọn Blank document (tài liệu trống)', 'Gõ bài', 'Bấm File rồi Save As', 'Đặt tên rõ ràng, chọn nơi lưu', 'Bấm Save']),
    giaoDienWord: n('Thứ này nằm ở đâu trong Word?', ['Thẻ File', 'Thẻ Home', 'Thẻ Insert'], [
      ['Chữ đậm (Bold)', 1, 'Các nút đổi kiểu chữ nằm ở Home.'], ['Chèn hình ảnh', 2, 'Muốn thêm thứ gì vào bài thì tìm ở Insert.'], ['Lưu với tên khác', 0, 'Save As nằm trong File.'],
      ['In bài', 0, 'Lệnh Print nằm trong File.'], ['Chèn bảng', 2, 'Insert nghĩa là chèn vào.'], ['Đổi cỡ chữ', 1, 'Cỡ chữ nằm ở Home.']]),
    phimTat: n('Phím tắt này làm việc gì?', ['Chép', 'Dán', 'Cắt', 'Hoàn tác'], [
      ['Ctrl + C', 0, 'C là chữ đầu của Copy.'], ['Ctrl + V', 1, 'V nằm ngay cạnh C trên bàn phím.'], ['Ctrl + X', 2, 'Chữ X giống cái kéo.'], ['Ctrl + Z', 3, 'Lỡ tay thì bấm Ctrl + Z để quay lại.']]),
    tienIch: n('Tính năng nào giúp em lúc này?', ['Autocorrect', 'Autocomplete', 'Undo (Ctrl + Z)'], [
      ['Gõ "teh", máy tự đổi thành "the"', 0, 'Autocorrect tự sửa lỗi gõ.'], ['Gõ nửa từ, máy gợi ý phần còn lại', 1, 'Autocomplete gợi ý để em gõ nhanh.'], ['Lỡ tay xoá mất một đoạn', 2, 'Undo lấy lại việc vừa làm.'],
      ['Máy sửa nhầm tên riêng, muốn trả lại', 2, 'Bấm Ctrl + Z ngay sau khi máy sửa.'], ['Ô tìm kiếm hiện sẵn vài câu gợi ý', 1, 'Đó cũng là gợi ý khi đang gõ.']]),
    baoVeTep: n('Muốn làm việc này thì dùng gì?', ['Mật khẩu cho tệp', 'AutoRecover', 'Lịch sử phiên bản'], [
      ['Chỉ người biết mật khẩu mới mở được', 0, 'Vào File, Info, Protect.'], ['Máy tắt đột ngột khi chưa lưu', 1, 'AutoRecover giữ bản nháp gần nhất.'], ['Muốn xem lại bài của ngày hôm qua', 2, 'Mỗi phiên bản cũ đều được giữ lại.'],
      ['Bạn sửa hỏng bài, muốn quay về bản trước', 2, 'Chọn phiên bản cũ rồi khôi phục.'], ['Gửi tệp điểm số, sợ người khác mở', 0, 'Đặt mật khẩu trước khi gửi.']]),
    thanhPhan: n('Phần này nằm ở đâu trong tài liệu?', ['Mở đầu', 'Thân bài', 'Kết luận'], [
      ['Tiêu đề của bài', 0, 'Người đọc nhìn tiêu đề trước tiên.'], ['Các đề mục và đoạn văn chính', 1, 'Nội dung chính nằm ở thân bài.'], ['Tóm lại điều quan trọng', 2, 'Kết luận nhắc lại ý chính.'],
      ['Giới thiệu bài nói về điều gì', 0, 'Phần mở đầu cho biết chủ đề.'], ['Hình minh hoạ cho từng ý', 1, 'Hình đặt gần đoạn nói về nó.']]),
    dauChanTrang: n('Thứ này thường đặt ở đâu trên trang giấy?', ['Header (đầu trang)', 'Phần thân', 'Footer (cuối trang)'], [
      ['Số trang', 2, 'Số trang thường ở cuối trang, cũng đặt ở đầu trang được.'], ['Tên trường lặp lại ở mọi trang, phía trên', 0, 'Header lặp lại ở đầu mỗi trang.'], ['Đoạn văn em viết', 1, 'Nội dung nằm ở thân trang.'],
      ['Bảng số liệu của bài', 1, 'Bảng là một phần của nội dung.'], ['Dòng ghi chú lặp lại ở mọi trang, phía dưới', 2, 'Footer lặp lại ở cuối mỗi trang.']]),
    trangGiay: n('Trang này nên để dọc hay ngang?', ['Dọc (Portrait)', 'Ngang (Landscape)'], [
      ['Lá thư', 0, 'Thư đọc từ trên xuống.'], ['Bảng có 12 cột', 1, 'Trang ngang đủ chỗ cho nhiều cột.'], ['Bài văn', 0, 'Dòng ngắn dễ đọc hơn.'],
      ['Giấy khen treo tường', 1, 'Giấy khen thường nằm ngang.'], ['Đơn xin nghỉ học', 0, 'Đơn thường viết trên trang dọc.']]),
    danhSach: n('Dùng dấu chấm đầu dòng hay đánh số?', ['Dấu chấm (Bullets)', 'Đánh số (Numbering)'], [
      ['Các món cần mua', 0, 'Mua món nào trước cũng được.'], ['Các bước nấu mì', 1, 'Làm sai thứ tự là hỏng.'], ['Những con vật em thích', 0, 'Không cần thứ tự.'],
      ['Xếp hạng ba bạn chạy nhanh nhất', 1, 'Cần biết ai thứ nhất, thứ hai.'], ['Đồ dùng trong cặp', 0, 'Không cần thứ tự.'], ['Hướng dẫn tạo tài khoản', 1, 'Phải làm lần lượt từng bước.']]),
    chenAnh: n('Muốn sửa hình như vậy thì dùng lệnh nào?', ['Đổi cỡ', 'Cắt (Crop)', 'Xoay'], [
      ['Hình to quá, tràn trang', 0, 'Kéo nút ở góc để hình không bị méo.'], ['Bỏ phần thừa ở mép ảnh', 1, 'Crop bỏ phần em không cần.'], ['Ảnh chụp bị nằm ngang', 2, 'Xoay ảnh cho đứng lại.'],
      ['Chỉ muốn giữ khuôn mặt trong ảnh', 1, 'Cắt bớt phần xung quanh.'], ['Hình nhỏ quá, khó nhìn', 0, 'Kéo to ra, nhưng to quá sẽ bị mờ.']]),
    chuThich: t('Thêm chú thích cho hình trong Word. Bấm các bước theo thứ tự.', ['Bấm chọn hình', 'Mở thẻ References', 'Bấm Insert Caption', 'Gõ lời chú thích', 'Bấm OK']),
    style: t('Dùng Style cho các đề mục. Bấm các bước theo thứ tự.', ['Chọn dòng đề mục', 'Mở thẻ Home, tìm nhóm Styles', 'Bấm Heading 1', 'Làm tương tự với các đề mục khác', 'Muốn đổi màu: sửa Heading 1, mọi đề mục đổi theo']),
    theoDoi: t('Góp ý bài của bạn bằng Track Changes. Bấm các bước theo thứ tự.', ['Mở thẻ Review', 'Bật Track Changes', 'Sửa và thêm nhận xét', 'Gửi lại cho bạn', 'Bạn đọc từng chỗ, chọn Accept hoặc Reject']),
    taiLieuChieu: n('Việc này nên dùng Word hay PowerPoint?', ['Word', 'PowerPoint'], [
      ['Viết một lá thư dài', 0, 'Word hợp với bài nhiều chữ.'], ['Thuyết trình trước lớp', 1, 'Cả lớp cùng nhìn lên màn chiếu.'], ['Làm truyện ngắn 5 trang', 0, 'Người đọc đọc từng trang chữ.'],
      ['Giới thiệu ảnh chuyến đi, mỗi trang một ảnh', 1, 'Mỗi trang chiếu một ảnh lớn.'], ['Viết đơn xin nghỉ học', 0, 'Đơn là văn bản in ra giấy.'], ['Giới thiệu sản phẩm, có hiệu ứng', 1, 'PowerPoint có hiệu ứng chuyển động.']]),
    taoBaiChieu: t('Bắt đầu một bài trình chiếu mới. Bấm các bước theo thứ tự.', ['Mở PowerPoint', 'Chọn Blank Presentation hoặc một mẫu có sẵn', 'Gõ tên bài vào trang đầu', 'Bấm New Slide để thêm trang', 'Lưu bài', 'Bấm F5 để chiếu thử']),
    thePpt: n('Muốn làm việc này trong PowerPoint thì mở thẻ nào?', ['Insert', 'Transitions', 'Slide Show'], [
      ['Thêm hình vào trang', 0, 'Insert nghĩa là chèn vào.'], ['Chọn cách chuyển từ trang này sang trang kia', 1, 'Transitions nghĩa là chuyển tiếp.'], ['Bắt đầu chiếu cho cả lớp xem', 2, 'Slide Show nghĩa là trình chiếu.'],
      ['Thêm video', 0, 'Thêm thứ gì cũng tìm ở Insert.'], ['Chiếu từ trang đang mở', 2, 'Chọn From Current Slide.']]),
    sapChieu: t('Xếp các trang chiếu cho đúng thứ tự.', ['Trang tên bài và tên nhóm', 'Trang nói bài có những phần nào', 'Các trang nội dung', 'Trang tóm lại ý chính', 'Trang cảm ơn và mời đặt câu hỏi']),
    chuTrenTrang: n('Trang chiếu như thế này đã ổn chưa?', ['Ổn', 'Nên sửa'], [
      ['Một ý, một hình lớn', 0, 'Người xem hiểu ngay.'], ['Mười lăm dòng chữ nhỏ', 1, 'Bạn ngồi cuối lớp không đọc được.'], ['Chữ đen trên nền trắng, cỡ to', 0, 'Màu tương phản nên dễ đọc.'],
      ['Chữ vàng trên nền trắng', 1, 'Hai màu quá gần nhau.'], ['Tiêu đề ngắn ở đầu trang', 0, 'Nhìn vào là biết trang nói gì.'], ['Mỗi chữ một màu, một kiểu', 1, 'Người xem bị rối.']]),
    inChieu: n('Nên chọn kiểu in nào?', ['Full Page Slides', 'Handouts', 'Notes Pages'], [
      ['Dán một trang chiếu thật to lên tường', 0, 'Mỗi tờ giấy một trang chiếu.'], ['Phát cho lớp, mỗi tờ 6 trang chiếu', 1, 'Handouts in nhiều trang chiếu trên một tờ, tiết kiệm giấy.'], ['Em cầm khi nói, có ghi chú riêng', 2, 'Notes Pages in cả ghi chú dưới trang chiếu.'],
      ['Phát tài liệu có chỗ trống để bạn ghi', 1, 'Kiểu Handouts 3 trang có dòng kẻ bên cạnh.']]),
    hieuUng: n('Đây là nhóm hiệu ứng nào?', ['Entrance', 'Emphasis', 'Exit'], [
      ['Tên bài bay vào trang', 0, 'Entrance là xuất hiện.'], ['Chữ đang có sẵn phóng to lên', 1, 'Emphasis là nhấn mạnh.'], ['Hình mờ dần rồi mất', 2, 'Exit là biến mất.'],
      ['Từ khoá đổi màu', 1, 'Từ đã có sẵn, chỉ được nhấn mạnh.'], ['Mũi tên hiện ra khi bấm', 0, 'Trước đó chưa có mũi tên.']]),
    hieuUngHop: n('Dùng hiệu ứng như thế này có hợp không?', ['Hợp', 'Nên bớt'], [
      ['Từng ý hiện ra khi em nói tới', 0, 'Người nghe theo kịp lời em nói.'], ['Chữ nào cũng xoay và nhảy', 1, 'Người xem mỏi mắt, quên nội dung.'], ['Mũi tên chỉ vào chỗ quan trọng', 0, 'Hiệu ứng giúp người xem nhìn đúng chỗ.'],
      ['Hiệu ứng chạy 10 giây mới xong', 1, 'Cả lớp phải ngồi chờ.'], ['Xem thử cả bài trước khi trình bày', 0, 'Em kịp sửa chỗ chưa ổn.']]),
    batDau: n('Hiệu ứng này nên chọn kiểu bắt đầu nào?', ['On Click', 'With Previous', 'After Previous'], [
      ['Chờ em bấm chuột mới chạy', 0, 'On Click nghĩa là khi bấm.'], ['Hình và chữ hiện cùng một lúc', 1, 'With nghĩa là cùng với.'], ['Hình thứ hai tự hiện sau khi hình thứ nhất xong', 2, 'After nghĩa là sau.'],
      ['Em muốn vừa nói vừa cho từng ý hiện ra', 0, 'Em tự quyết định lúc nào bấm.']]),
    tuyChinh: n('Muốn chỉnh như thế này thì dùng mục nào?', ['Effect Options', 'Trigger', 'Animation Pane'], [
      ['Đổi hướng bay vào từ trái sang phải', 0, 'Hướng nằm trong Effect Options.'], ['Bấm vào hình con mèo thì tiếng kêu mới phát', 1, 'Trigger chạy khi bấm đúng một đối tượng.'], ['Đổi thứ tự các hiệu ứng', 2, 'Animation Pane liệt kê mọi hiệu ứng trên trang.'],
      ['Cho chữ hiện từng đoạn', 0, 'Effect Options có mục hiện theo đoạn.'], ['Xem trang này có bao nhiêu hiệu ứng', 2, 'Mở Animation Pane là thấy hết.']]),
    anhVideo: n('Việc này dùng lệnh nào?', ['Crop', 'Trim Video', 'Alt Text'], [
      ['Bỏ phần thừa quanh tấm ảnh', 0, 'Crop cắt mép ảnh.'], ['Bỏ 5 giây đầu của đoạn phim', 1, 'Trim cắt đầu và cuối video.'], ['Tả hình cho bạn không nhìn thấy', 2, 'Máy đọc màn hình sẽ đọc Alt Text.'],
      ['Chỉ giữ đoạn hay nhất ở giữa phim', 1, 'Cắt bớt đầu và cuối.'], ['Viết một câu ngắn nói ảnh có gì', 2, 'Đó là Alt Text.']]),
    chuyenTrang: n('Đây là Transition hay Animation?', ['Transition', 'Animation'], [
      ['Trang cũ trượt đi, trang mới hiện ra', 0, 'Transition là lúc chuyển từ trang này sang trang kia.'], ['Một hình trên trang bay vào', 1, 'Animation gắn với từng đối tượng.'], ['Chữ trên trang phóng to', 1, 'Chỉ chữ thay đổi, vẫn ở trang đó.'],
      ['Trang mới mở ra như lật sách', 0, 'Cả trang thay đổi.'], ['Áp dụng một kiểu cho mọi trang bằng Apply To All', 0, 'Nút này nằm ở thẻ Transitions.']]),
    excelKieu: n('Em gõ vào ô như thế này. Excel hiểu là gì?', ['Chữ (Text)', 'Số (Value)', 'Công thức (Formula)'], [
      ['Tên học sinh', 0, 'Đây là chữ.'], ['25', 1, 'Đây là số, tính toán được.'], ['=A1+B1', 2, 'Công thức luôn bắt đầu bằng dấu =.'], ['A1+B1', 0, 'Thiếu dấu = nên Excel chỉ coi là chữ.'], ['=SUM(B2:B4)', 2, 'SUM cộng các ô từ B2 đến B4.']]),
    macro: n('Tình huống này nên làm hay không?', ['Nên', 'Không nên'], [
      ['Ghi macro cho việc lặp lại mỗi tuần', 0, 'Macro làm lại các bước thay em.'], ['Mở tệp có macro từ người lạ', 1, 'Macro có thể chứa mã độc.'], ['Đặt tên macro nói rõ việc nó làm', 0, 'Sau này em tìm lại dễ hơn.'],
      ['Bấm Enable Content khi chưa biết tệp của ai', 1, 'Hỏi người gửi trước.'], ['Chạy thử macro trên bản sao', 0, 'Hỏng thì bài gốc vẫn còn.']]),
    bieuDo: n('Nên dùng biểu đồ nào?', ['Cột', 'Đường', 'Tròn'], [
      ['So số sách của 5 lớp', 0, 'Cột cao thấp giúp so sánh nhanh.'], ['Nhiệt độ thay đổi trong 12 tháng', 1, 'Đường cho thấy tăng giảm theo thời gian.'], ['Mỗi môn chiếm bao nhiêu phần trong thời gian học', 2, 'Hình tròn cho thấy từng phần của tổng.'],
      ['Chiều cao của em qua các năm', 1, 'Có thời gian thì nghĩ tới biểu đồ đường.'], ['So số điểm 10 của 4 tổ', 0, 'So sánh vài nhóm thì dùng cột.']]),
    quyTrinh: n('Trong sơ đồ quy trình, việc này vẽ bằng hình gì?', ['Hình bầu dục', 'Hình chữ nhật', 'Hình thoi'], [
      ['Bắt đầu', 0, 'Bắt đầu và kết thúc dùng hình bầu dục.'], ['Trời có mưa không?', 2, 'Câu hỏi có hai ngả dùng hình thoi.'], ['Lấy áo mưa', 1, 'Một việc cần làm dùng hình chữ nhật.'],
      ['Đi đến trường', 1, 'Đây là một việc cần làm.'], ['Kết thúc', 0, 'Giống hình của Bắt đầu.'], ['Đã đủ 10 điểm chưa?', 2, 'Có hai ngả: đủ và chưa đủ.']]),
    tiepCan: n('Làm như vậy có giúp mọi người cùng đọc được không?', ['Dễ đọc hơn', 'Khó đọc hơn'], [
      ['Viết Alt Text cho hình', 0, 'Bạn dùng máy đọc màn hình biết hình có gì.'], ['Chữ xám nhạt trên nền trắng', 1, 'Màu quá gần nhau.'], ['Phụ đề cho video', 0, 'Bạn không nghe được vẫn hiểu.'],
      ['Chỉ dùng màu đỏ, xanh để báo đúng sai', 1, 'Bạn khó phân biệt màu sẽ không biết. Nên thêm chữ.'], ['Dùng đề mục rõ ràng', 0, 'Máy đọc nhảy được tới từng phần.']]),

    // ── Bản quyền ──
    banQuyen: n('Em được dùng luôn hay phải xin phép?', ['Dùng được', 'Phải xin phép'], [
      ['Ảnh em tự chụp cây bàng', 0, 'Ảnh em chụp là của em.'], ['Tranh của bạn, muốn đăng lên mạng', 1, 'Bạn là tác giả, em cần hỏi bạn.'], ['Tác phẩm thuộc phạm vi công cộng', 0, 'Ai cũng được dùng, nên ghi tên tác giả.'],
      ['Bài hát mới của ca sĩ, đưa vào video đăng công khai', 1, 'Bài hát có bản quyền.'], ['Ảnh có giấy phép CC BY, em ghi tên tác giả', 0, 'Giấy phép cho dùng khi ghi tên.'], ['Ảnh tìm trên mạng, không ghi giấy phép', 1, 'Không ghi gì vẫn có bản quyền.']]),
    shtt: n('Thứ này được bảo vệ bằng cách nào?', ['Bản quyền', 'Bằng sáng chế', 'Nhãn hiệu'], [
      ['Một cuốn truyện', 0, 'Tác phẩm được bảo vệ bằng bản quyền.'], ['Một loại máy lọc nước mới', 1, 'Phát minh được bảo vệ bằng sáng chế.'], ['Logo của một hãng giày', 2, 'Logo giúp nhận ra hãng.'],
      ['Một bài hát', 0, 'Bài hát là tác phẩm.'], ['Tên của một hãng nước uống', 2, 'Tên hãng là nhãn hiệu.'], ['Cách mới để gập xe đạp', 1, 'Đây là giải pháp kỹ thuật mới.']]),
    trichDan: t('Em dùng một đoạn trong sách cho bài của mình. Bấm các bước theo thứ tự.', ['Ghi lại tên sách, tác giả, năm', 'Đặt đoạn lấy nguyên văn trong ngoặc kép', 'Ghi nguồn ngay sau đoạn đó', 'Cuối bài, lập danh sách nguồn đã dùng']),
    hopPhap: n('Việc này thế nào?', ['Nên làm', 'Không nên, dù chưa chắc phạm luật', 'Phạm luật'], [
      ['Ghi tên tác giả khi dùng ảnh', 0, 'Vừa đúng luật vừa tôn trọng tác giả.'], ['Lấy tài khoản của người khác để lấy tiền', 2, 'Đây là hành vi bị pháp luật xử lý.'], ['Không mời một bạn vào nhóm chat để trêu bạn', 1, 'Luật không cấm, nhưng làm bạn buồn.'],
      ['Bán phần mềm chép lậu', 2, 'Vi phạm bản quyền.'], ['Hỏi bạn trước khi đăng ảnh có bạn', 0, 'Bạn có quyền với hình ảnh của mình.'], ['Đọc tin nhắn trên máy bạn để quên', 1, 'Tin nhắn là chuyện riêng của bạn.']]),

    // ── Ứng xử, giao tiếp, cộng tác ──
    ungXu: n('Trên mạng, việc này nên hay không nên?', ['Nên', 'Không nên'], [
      ['Đọc lại tin trước khi gửi', 0, 'Em kịp sửa lời dễ gây hiểu lầm.'], ['Viết CẢ CÂU BẰNG CHỮ HOA', 1, 'Người đọc thấy như đang bị quát.'], ['Cảm ơn khi bạn giúp', 0, 'Trên mạng cũng cần lịch sự.'],
      ['Chế ảnh bạn để trêu', 1, 'Bạn sẽ buồn, ảnh lại khó xoá hết.'], ['Hỏi ý bạn trước khi đăng ảnh chung', 0, 'Ảnh có bạn thì bạn được quyết định.'], ['Gửi đi gửi lại một tin nhiều lần', 1, 'Như vậy là làm phiền người khác.']]),
    congDan: n('Một công dân số tốt có làm việc này không?', ['Có', 'Không'], [
      ['Tôn trọng ý kiến khác mình', 0, 'Khác ý kiến vẫn nói chuyện lịch sự được.'], ['Dùng tài khoản của bạn khi chưa hỏi', 1, 'Tài khoản là của riêng bạn.'], ['Báo người lớn khi thấy chuyện không ổn', 0, 'Em không phải tự xử lý một mình.'],
      ['Tải trò chơi chép lậu', 1, 'Vừa sai luật vừa dễ dính virus.'], ['Giúp bạn mới dùng máy', 0, 'Ai cũng cần cơ hội học công nghệ.']]),
    dang: n('Em có nên đăng điều này công khai không?', ['Đăng được', 'Đừng đăng'], [
      ['Bức tranh em vẽ', 0, 'Tranh không để lộ thông tin riêng.'], ['Ảnh thẻ học sinh', 1, 'Trên thẻ có tên, lớp, trường.'], ['Lời chúc mừng bạn', 0, 'Lời tử tế thì nên gửi.'],
      ['"Cả nhà em đi vắng tới Chủ nhật"', 1, 'Người lạ sẽ biết nhà không có ai.'], ['Chuyện bạn kể riêng cho em', 1, 'Bạn chỉ tin và kể cho em.'], ['Cảm nhận về cuốn sách hay', 0, 'Chia sẻ điều có ích.']]),
    rieng: n('Thông tin này nên giữ kín hay nói được?', ['Giữ kín', 'Nói được'], [
      ['Mật khẩu', 0, 'Chỉ em và bố mẹ biết.'], ['Địa chỉ nhà', 0, 'Người lạ có thể tìm đến.'], ['Môn học em thích', 1, 'Không ai tìm ra em nhờ điều này.'],
      ['Số điện thoại của bố mẹ', 0, 'Chỉ đưa khi bố mẹ đồng ý.'], ['Màu em thích', 1, 'Điều này không giúp ai tìm ra em.'], ['Tên trường và giờ tan học', 0, 'Người lạ sẽ biết em ở đâu, lúc nào.']]),
    dauChan: n('Dấu vết này do em chủ động để lại, hay bị ghi lại lúc em không để ý?', ['Em chủ động', 'Tự ghi lại'], [
      ['Bình luận dưới một video', 0, 'Em tự viết.'], ['Cookie nhớ trang em đã xem', 1, 'Trang web tự lưu.'], ['Ảnh em đăng', 0, 'Em tự chọn đăng.'],
      ['Địa chỉ IP khi vào trang', 1, 'Máy chủ tự ghi lại.'], ['Điền một mẫu đăng ký', 0, 'Em tự gõ thông tin.'], ['Lịch sử tìm kiếm', 1, 'Công cụ tìm kiếm tự lưu.']]),
    thuThap: n('Công nghệ này thu thập thông tin gì?', ['Vị trí', 'Thói quen xem', 'Cơ thể'], [
      ['GPS trên điện thoại', 0, 'GPS cho biết em đang ở đâu.'], ['Cookie của trang web', 1, 'Cookie nhớ em đã xem gì.'], ['Mở khoá bằng vân tay', 2, 'Vân tay là dữ liệu sinh trắc học.'],
      ['Danh sách video đã xem', 1, 'Từ đó ứng dụng gợi ý video khác.'], ['Đồng hồ đo nhịp tim', 2, 'Đây là dữ liệu về sức khỏe.'], ['Ảnh có gắn nơi chụp', 0, 'Người xem biết ảnh chụp ở đâu.']]),
    kenh: n('Việc này nên dùng cách nào?', ['Email', 'Nhắn tin hoặc gọi', 'Gọi video'], [
      ['Gửi bài tập có tệp đính kèm cho thầy cô', 0, 'Email lưu lại được và gửi được tệp.'], ['Báo mẹ đón muộn 10 phút', 1, 'Việc gấp thì gọi hoặc nhắn.'], ['Cả nhóm ở xa cùng xem một bản vẽ', 2, 'Mọi người nhìn thấy nhau và thấy bản vẽ.'],
      ['Thư mời dài gửi nhiều người', 0, 'Email hợp với nội dung dài.'], ['Hỏi bạn: "Mai mấy giờ học?"', 1, 'Câu ngắn thì nhắn tin.'], ['Nói chuyện với ông bà ở quê', 2, 'Ông bà thấy được mặt em.']]),
    diaChiThu: n('Địa chỉ email này viết đúng dạng chưa?', ['Đúng dạng', 'Sai dạng'], [
      ['an.lop3@example.com', 0, 'Có tên, dấu @ và tên miền.'], ['an.lop3.example.com', 1, 'Thiếu dấu @.'], ['mai@example.edu.vn', 0, 'Tên miền có thể có nhiều dấu chấm.'],
      ['mai nguyen@example.com', 1, 'Không được có dấu cách.'], ['@example.com', 1, 'Thiếu tên người dùng trước dấu @.']]),
    guiThu: t('Gửi một email cho thầy cô. Bấm các bước theo thứ tự.', ['Bấm Soạn thư', 'Gõ địa chỉ người nhận', 'Gõ tiêu đề ngắn, rõ', 'Viết lời chào và nội dung', 'Đính kèm tệp nếu có', 'Đọc lại rồi bấm Gửi']),
    traLoi: n('Em nên chọn nút nào?', ['Reply', 'Reply All', 'Forward'], [
      ['Trả lời riêng người vừa gửi', 0, 'Reply chỉ gửi cho người gửi.'], ['Báo cho cả nhóm trong thư cùng biết', 1, 'Reply All gửi cho mọi người trong thư.'], ['Chuyển thư cho một bạn chưa nhận được', 2, 'Forward gửi thư đó cho người mới.'],
      ['Nói lời cảm ơn riêng với cô', 0, 'Cả lớp không cần nhận thư này.']]),
    ccBcc: n('Người này nên đặt ở ô nào khi gửi email?', ['To', 'Cc', 'Bcc'], [
      ['Người cần trả lời thư', 0, 'To là người nhận chính.'], ['Người chỉ cần biết việc', 1, 'Cc là gửi thêm một bản, ai cũng thấy.'], ['Người nhận mà người khác không được thấy địa chỉ', 2, 'Bcc giấu địa chỉ.'],
      ['50 phụ huynh không quen nhau', 2, 'Bcc giúp không lộ email của nhau.']]),
    dienDan: n('Muốn hỏi trên diễn đàn, việc này nên làm không?', ['Nên', 'Không nên'], [
      ['Tìm xem đã có ai hỏi chưa', 0, 'Có khi câu trả lời đã có sẵn.'], ['Đăng một câu ở năm chuyên mục', 1, 'Như vậy là làm phiền mọi người.'], ['Viết tiêu đề nói rõ chỗ vướng', 0, 'Người biết sẽ dễ thấy và giúp.'],
      ['Ghi cả số điện thoại nhà', 1, 'Diễn đàn ai cũng đọc được.'], ['Cảm ơn người trả lời', 0, 'Người ta đã dành thời gian giúp em.']]),
    lich: t('Tạo lịch họp nhóm hằng tuần trên lịch số. Bấm các bước theo thứ tự.', ['Mở lịch, chọn ngày họp', 'Đặt tên việc: Họp nhóm Khoa học', 'Chọn giờ bắt đầu và kết thúc', 'Chọn lặp lại hằng tuần (Recurring)', 'Mời các bạn trong nhóm', 'Lưu lại']),
    moHo: n('Tin nhắn này rõ chưa?', ['Rõ', 'Dễ hiểu lầm'], [
      ['Mai gặp nhé', 1, 'Mấy giờ, ở đâu?'], ['7 giờ sáng thứ Hai gặp ở cổng trường nhé', 0, 'Có giờ, ngày và chỗ.'], ['Gửi cái đó cho mình', 1, '"Cái đó" là cái gì?'],
      ['Bạn gửi mình tệp bai-nhom.docx trước 8 giờ tối nay nhé', 0, 'Rõ tệp nào và hạn nào.'], ['Bài bạn làm lạ ghê', 1, 'Khen hay chê?'], ['Mình thích phần hình, phần chữ nên to hơn', 0, 'Nói rõ điều tốt và điều cần sửa.']]),
    thongDiep: t('Viết tin nhắn báo một vấn đề để người khác giúp được ngay.', ['Chào và nói em là ai', 'Nói vấn đề là gì, xảy ra khi nào', 'Kể những cách em đã thử', 'Nói rõ em cần giúp việc gì', 'Cảm ơn, đọc lại rồi gửi']),
    mxh: n('Nền tảng này mạnh nhất về gì?', ['Video', 'Bài viết nhiều người cùng soạn', 'Kết nối công việc'], [
      ['YouTube', 0, 'YouTube để xem và đăng video.'], ['Wikipedia', 1, 'Nhiều người cùng viết, nên cần kiểm tra lại.'], ['LinkedIn', 2, 'LinkedIn dùng để kết nối nghề nghiệp.'], ['TikTok', 0, 'TikTok là nền tảng video ngắn. Nhớ xem quy định độ tuổi.']]),
    aup: n('Quy định dùng mạng ở trường (AUP) thường cho phép việc này không?', ['Cho phép', 'Không cho phép'], [
      ['Tìm tài liệu cho bài học', 0, 'Mạng của trường để phục vụ việc học.'], ['Cài trò chơi vào máy của trường', 1, 'Máy dùng chung, không tự cài phần mềm.'], ['Dùng tài khoản được cấp cho em', 0, 'Mỗi người dùng đúng tài khoản của mình.'],
      ['Vào trang bị trường chặn bằng cách lách', 1, 'Đó là vi phạm quy định.'], ['Báo thầy cô khi thấy nội dung xấu', 0, 'Báo sớm giúp cả lớp an toàn.']]),
    congTac: n('Khi làm nhóm trên mạng, việc này có giúp nhóm không?', ['Giúp nhóm', 'Làm khó nhóm'], [
      ['Chia rõ ai làm phần nào', 0, 'Không ai làm trùng việc.'], ['Xoá phần của bạn mà không hỏi', 1, 'Nên để nhận xét rồi bàn với bạn.'], ['Báo sớm khi bị trễ', 0, 'Nhóm kịp sắp xếp lại.'],
      ['Mỗi người giữ một bản khác nhau', 1, 'Nên dùng chung một tệp trên đám mây.'], ['Ghi nhận xét vào đúng chỗ cần sửa', 0, 'Bạn biết phải sửa ở đâu.'], ['Im lặng khi không đồng ý', 1, 'Nói nhẹ nhàng thì nhóm mới biết.']]),
    phanHoi: n('Góp ý này có giúp bạn sửa bài được không?', ['Giúp được', 'Chưa giúp được'], [
      ['Phần mở đầu rõ. Hình 2 nên to hơn', 0, 'Nói rõ điều tốt và chỗ cần sửa.'], ['Dở', 1, 'Bạn không biết dở ở đâu.'], ['Đoạn 3 thiếu số liệu, bạn thêm nguồn nhé', 0, 'Chỉ đúng chỗ và nói cách sửa.'],
      ['Bạn lúc nào cũng làm ẩu', 1, 'Câu này chê người, không góp ý cho bài.'], ['Ổn', 1, 'Nên nói thêm ổn ở điểm nào.'], ['Mình chưa hiểu bước 2, bạn giải thích thêm được không?', 0, 'Câu hỏi giúp bạn thấy chỗ chưa rõ.']]),
    cuocHop: t('Tham gia một cuộc họp trực tuyến. Bấm các bước theo thứ tự.', ['Thử micro và camera trước giờ họp', 'Vào phòng đúng giờ, dùng tên thật', 'Tắt micro khi chưa nói', 'Giơ tay khi muốn phát biểu', 'Ghi lại việc mình cần làm', 'Chào mọi người rồi rời phòng']),
    giaiDoan: n('Việc này làm trước, trong hay sau khi làm sản phẩm?', ['Lập kế hoạch', 'Làm sản phẩm', 'Kết thúc'], [
      ['Xác định mục tiêu và người xem', 0, 'Biết làm cho ai trước khi làm.'], ['Vẽ phác thảo', 0, 'Phác thảo giúp thấy lỗi sớm.'], ['Viết nội dung, dựng hình', 1, 'Đây là lúc làm thật.'],
      ['Nộp bài và rút kinh nghiệm', 2, 'Lần sau làm tốt hơn.'], ['Chia thời gian cho từng việc', 0, 'Có lịch thì không bị dồn việc.']]),
    duAn: t('Một dự án đi qua 5 giai đoạn. Bấm theo thứ tự.', ['Khởi tạo: vì sao làm dự án này?', 'Lập kế hoạch: ai làm gì, khi nào xong', 'Thực hiện: mỗi người làm phần của mình', 'Theo dõi: kiểm tra tiến độ và sửa', 'Đóng dự án: nộp và rút kinh nghiệm']),

    // ── An toàn, sức khỏe ──
    batNat: t('Có người nhắn lời làm em buồn trên mạng. Em làm gì?', ['Dừng lại, không trả lời', 'Chụp màn hình để làm bằng chứng', 'Chặn người đó', 'Kể cho bố mẹ hoặc thầy cô']),
    baoCao: t('Viết báo cáo về một hành vi gây hại. Bấm các bước theo thứ tự.', ['Lưu bằng chứng: ảnh chụp, đường dẫn', 'Ghi ai, việc gì, khi nào, ở đâu', 'Viết đúng sự thật, không thêm cảm xúc', 'Đọc lại và sửa câu', 'Gửi cho người có trách nhiệm']),
    luaDao: n('Tin này bình thường hay có dấu hiệu lừa đảo?', ['Bình thường', 'Dấu hiệu lừa đảo'], [
      ['"Bạn trúng điện thoại! Bấm vào đây ngay"', 1, 'Em không dự thi thì sao lại trúng?'], ['Cô nhắn lịch kiểm tra trong nhóm lớp như mọi tuần', 0, 'Đúng người, đúng chỗ, nội dung quen.'], ['"Tài khoản sắp bị khoá, gửi mật khẩu để giữ lại"', 1, 'Nơi thật không bao giờ hỏi mật khẩu.'],
      ['Trang web ghi faceb00k.com', 1, 'Chữ o bị thay bằng số 0.'], ['Thư viện báo sách em mượn đến hạn trả', 0, 'Em có mượn sách, thư không đòi thông tin gì.'], ['Người lạ nhận là bạn cũ, hỏi vay tiền', 1, 'Gọi điện hỏi lại bạn thật.']]),
    taiVe: n('Việc này an toàn hay nguy hiểm cho máy?', ['An toàn', 'Nguy hiểm'], [
      ['Cập nhật Windows trong phần cài đặt', 0, 'Bản cập nhật vá lỗ hổng.'], ['Mở tệp .exe người lạ gửi', 1, 'Tệp này có thể là virus.'], ['Tải ứng dụng từ kho chính thức', 0, 'Kho có kiểm duyệt, nhưng vẫn nên xem kỹ.'],
      ['Cắm USB nhặt được', 1, 'USB lạ có thể chứa virus.'], ['Quét virus trước khi mở tệp', 0, 'Phần mềm sẽ báo nếu tệp có vấn đề.'], ['Tắt phần mềm chống virus để cài trò chơi', 1, 'Máy mất lớp bảo vệ.']]),
    quetVirus: t('Máy mới cài phần mềm chống virus. Bấm các bước theo thứ tự.', ['Bật phần mềm lên', 'Cập nhật danh sách virus mới nhất', 'Quét toàn bộ máy lần đầu', 'Xử lý tệp bị báo: cách ly hoặc xoá', 'Đặt lịch quét tự động']),
    noiDungHop: n('Gặp nội dung này em làm gì?', ['Xem được', 'Đóng lại, báo người lớn'], [
      ['Video dạy vẽ con vật', 0, 'Nội dung hợp với em.'], ['Cảnh đánh nhau đáng sợ', 1, 'Đóng lại và kể cho người lớn.'], ['Trang học có thầy cô giới thiệu', 0, 'Thầy cô đã xem trước.'],
      ['Người lạ rủ em nói chuyện riêng', 1, 'Không trả lời, báo người lớn ngay.'], ['Trò chơi ghi dành cho 18 tuổi trở lên', 1, 'Trò chơi này chưa hợp với tuổi em.'], ['Truyện cổ tích đọc trên trang của thư viện', 0, 'Nội dung hợp với em.']]),
    sucKhoe: n('Thói quen này tốt hay hại cho sức khỏe?', ['Tốt', 'Hại'], [
      ['Cứ 20 phút lại nhìn ra xa', 0, 'Mắt được nghỉ.'], ['Xem điện thoại trong phòng tối', 1, 'Mắt phải điều tiết nhiều, mau mỏi.'], ['Đứng dậy đi lại giữa giờ', 0, 'Lưng và chân đỡ mỏi.'],
      ['Chơi máy tới khuya', 1, 'Em sẽ khó ngủ và mệt vào hôm sau.'], ['Ngồi thẳng, chân chạm sàn', 0, 'Lưng không bị cong.'], ['Cúi gập cổ nhìn điện thoại', 1, 'Cổ và vai dễ đau.']]),
    tinhThan: n('Cách dùng mạng này làm em khoẻ hơn hay mệt hơn?', ['Khoẻ hơn', 'Mệt hơn'], [
      ['Đặt giờ tắt mạng buổi tối', 0, 'Em ngủ ngon hơn.'], ['Mở điện thoại liên tục vì sợ bỏ lỡ', 1, 'Cảm giác này gọi là FOMO.'], ['So mình với ảnh đẹp của người khác', 1, 'Ảnh trên mạng thường đã được chọn và chỉnh.'],
      ['Kể với người thân khi thấy buồn', 0, 'Nói ra thì có người giúp.'], ['Chơi thể thao với bạn', 0, 'Vận động giúp tinh thần thoải mái.']]),
    moiTruong: n('Việc này tốt hay hại cho môi trường?', ['Tốt', 'Hại'], [
      ['Vứt pin cũ vào thùng rác thường', 1, 'Pin có chất độc, cần bỏ đúng nơi thu gom.'], ['Tắt máy khi không dùng', 0, 'Tiết kiệm điện.'], ['Sửa máy cũ để dùng tiếp', 0, 'Bớt rác điện tử.'],
      ['Đổi điện thoại mới mỗi năm dù máy còn tốt', 1, 'Làm thêm máy là tốn thêm nguyên liệu.'], ['Gửi tài liệu qua mạng thay vì in', 0, 'Đỡ tốn giấy và mực.']]),
  };

  /* so = số lớp; ma = tên bộ dữ liệu trong data/ic3; chuDe = [tên, số bài cuối]. */
  const LOP = {
    3: { ma: 'Spark__LV1', chuDe: [['Máy tính và Internet', 8], ['An toàn khi dùng máy', 12], ['Xem thông tin trên mạng', 16], ['Tạo văn bản và bài trình chiếu', 27], ['Cư xử trên mạng', 31], ['Thư điện tử và cách liên lạc', 35]],
      thu: 'may vaoRa loaiPhanMem heUngDung tenTep cayThuMuc diDong mang batNat matKhau taiVe khoangCach tinCay url moThe dauTrang taiLieuChieu luuTep giaoDienWord dinhDang timThay thePpt taoBaiChieu sapChieu sapChieu chuTrenTrang taiLieuChieu congDan ungXu dang dauChan kenh diaChiThu guiThu kenh' },
    4: { ma: 'Spark__LV2', chuDe: [['Máy tính và mạng', 8], ['Tìm thông tin trên mạng', 14], ['Tạo tài liệu', 21], ['Cư xử và giao tiếp trên mạng', 27], ['Làm việc nhóm', 29], ['Sức khỏe và an toàn', 35]],
      thu: 'heUngDung heMay vaoRaTin quyenApp nhapGi vaoRa mang ketNoi trinhDuyetMay dauTrang muaHocVui url tinCay timKiem luuTep taiLieuChieu thanhPhan danhSach dinhDang chenAnh chuThich congDan ungXu dauChan moHo kenh dienDan congTac phanHoi khoangCach sucKhoe batNat thongMinh noiDungHop rieng' },
    5: { ma: 'Spark__LV3', chuDe: [['Công nghệ quanh em', 8], ['Đánh giá thông tin', 13], ['Bản quyền', 16], ['Rủi ro và quyền riêng tư', 20], ['Trình bày nội dung', 23], ['Giao tiếp', 26], ['Làm việc nhóm', 29], ['An toàn và sức khỏe', 35]],
      thu: 'linhVuc luuTru mayHoc mang url trinhDuyetMay dauTrang suCoBuoc duLieu tinCay suThat tenMien kiemChung banQuyen cc hopPhap luaDao taiVe rieng quyenApp trichDan tienIch bieuDo kenh guiThu moHo congTac phanHoi cuocHop batNat dauChan thuThap matKhau noiDungHop sucKhoe' },
    6: { ma: 'IC3__LV1', chuDe: [['Máy tính và phần mềm', 7], ['Mạng và trình duyệt', 12], ['Công dân số', 18], ['An toàn và sức khỏe', 23], ['Microsoft Word', 28], ['Microsoft PowerPoint', 33], ['Cộng tác', 35]],
      thu: 'may vaoRa loaiMay cungMem heUngDung matKhau cayThuMuc mang ketNoi url trinhDuyetMay timKiem cc rieng batNat mxh aup traLoi matKhau luaDao taiVe thuThap khoangCach luuTep timThay dinhDang trangGiay style thePpt chuTrenTrang sapChieu trichDan inChieu congTac phanHoi' },
    7: { ma: 'IC3__LV2', chuDe: [['Phần cứng và dữ liệu', 5], ['Trình duyệt, lịch và giao tiếp', 9], ['Ứng xử và tìm kiếm', 13], ['Office và Excel', 18], ['Microsoft Word', 21], ['Bản quyền', 23], ['Microsoft PowerPoint', 29], ['Cộng tác', 31], ['Sức khỏe và bảo mật', 35]],
      thu: 'linhKien mayIn thietLap duoiTep luuTru dauTrang lich ccBcc dienDan dauChan ungXu timKiem tenMien phimTat baoVeTep bangTinh excelKieu macro style dauChanTrang theoDoi banQuyen cc hieuUng hieuUngHop batDau tuyChinh anhVideo chuyenTrang congTac cuocHop khoangCach tinhThan matKhau taiVe' },
    8: { ma: 'IC3__LV3', chuDe: [['Chọn máy và sửa lỗi', 2], ['Tìm và kiểm chứng thông tin', 6], ['Hành vi gây hại', 9], ['Công cụ và phần mềm', 14], ['Trình bày dữ liệu', 18], ['Sở hữu trí tuệ', 21], ['Dự án và giao tiếp', 29], ['Bảo mật, sức khỏe, môi trường', 35]],
      thu: 'linhKien suCo timKiem prompt tinCay kiemChung luaDao baoCao hopPhap muaHang aiDung phanMem macDinh duoiTep bieuDo quyTrinh luuTru tiepCan banQuyen shtt trichDan giaiDoan moHo kenh thongDiep ungXu congTac duAn phanHoi matKhau taiVe quetVirus datLai sucKhoe moiTruong' },
  };
  Object.values(LOP).forEach((l) => { l.thu = l.thu.split(' '); });

  const API = { THU, LOP };
  global.TuHocNoiDung = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
