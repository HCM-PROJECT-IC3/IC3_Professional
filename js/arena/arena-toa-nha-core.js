/* ============================================================
   js/arena/arena-toa-nha-core.js — Toà nhà học 4 tầng của Đấu trường: mặt bằng, phòng, đồ đạc, va chạm, tìm đường qua thang bộ và thang máy.
   Không đụng DOM, không mạng; chạy được bằng node (js/arena/__tests__/arena-toa-nha-core.test.js). Người vẽ (san3d/s3-toa-nha.js) và sơ đồ phẳng cùng đọc dữ liệu ở đây.
   Đơn vị mét. x sang phải (đông), z về phía sân (nam), y lên cao. Góc q: hướng nhìn = (sin q, cos q).
   Trong phòng dùng toạ độ riêng: u đo từ tường bên trái, v đo từ tường hành lang vào sâu; phòng phía nam là phòng phía bắc xoay nửa vòng.
   ============================================================ */
(function (global) {
  'use strict';
  const PI = Math.PI, H = 3.6, TRAN = 3.2, HL = 1.8, SAU = 9.8, X0 = -24, X1 = 24, GYM = 46, R = .26, TANG = 4;
  /* lõi giữa nhà, phía bắc: thang bộ, thang máy, nhà vệ sinh */
  const THANG = { x0: -5, x1: -.6, giua: -2.8, chan: -3.3, chieu: -8 }, MAY = { x0: -.6, x1: 2.2, x: .8, z: -3.05, sau: -4.3, cua: .9 };

  // ── Phòng: [id, tầng, phía (B bắc, N nam), x0, x1, loại, tên, tên gọn, màu, giới thiệu, cửa (u)] ──
  const PHONG = [
    ['nhaan', 1, 'B', -24, -5, 'nhaan', 'Nhà ăn', 'Nhà ăn', '#e8b04a', 'Lấy khay, chọn món ở quầy, ăn xong mang khay về giá trả. 72 chỗ ngồi.', [3, 16]],
    ['thuvien', 1, 'B', 5, 24, 'thuvien', 'Thư viện', 'Thư viện', '#5f9ea8', 'Kệ sách mở, bàn đọc nhóm, góc sách điện tử và máy tự mượn trả.', [2.2, 16.5]],
    ['wc1', 1, 'B', 2.2, 5, 'wc', 'Nhà vệ sinh tầng 1', 'WC', '#9fb4bd', 'Vòi nước cảm ứng: đưa tay lại gần là nước chảy.', [1.4]],
    ['cantin', 1, 'N', -24, -14.5, 'cantin', 'Căn tin', 'Căn tin', '#e07b4a', 'Mua bánh, sữa, nước trong giờ ra chơi. Trả tiền bằng thẻ học sinh.', [7.6]],
    ['yte', 1, 'N', -14.5, -5, 'yte', 'Phòng Y tế', 'Y tế', '#6fb58c', 'Em mệt hay bị trầy xước thì tới đây. Có giường nghỉ và tủ thuốc.', [7.6]],
    ['sanh', 1, 'N', -5, 5, 'sanh', 'Sảnh chính', 'Sảnh', '#f1ede2', 'Cửa chính ra sân trường ở phía nam. Bảng chỉ dẫn điện tử cho biết phòng nào ở tầng nào.', []],
    ['doandoi', 1, 'N', 5, 14.5, 'doandoi', 'Phòng Đoàn Đội', 'Đoàn Đội', '#d0584a', 'Trống, cờ, tủ cúp của trường và bàn họp ban chỉ huy.', [1.9]],
    ['tuvan', 1, 'N', 14.5, 24, 'tuvan', 'Phòng Tư vấn học đường', 'Tư vấn', '#b99ac9', 'Có chuyện khó nói, em gõ cửa phòng này. Thầy cô nghe và giữ kín.', [1.9]],
    ['thethao', 1, 'D', 24, 46, 'thethao', 'Nhà thể thao đa năng', 'Nhà thể thao', '#e0912f', 'Một mặt sân cho bóng rổ, bóng chuyền, cầu lông. Có khán đài, tường leo núi, bàn bóng bàn.', []],

    ['3a', 2, 'B', -24, -14.5, 'lop', 'Lớp 3A', 'Lớp 3A', '#7fb3d9', 'Phòng học của lớp 3A.', [1.3]],
    ['3b', 2, 'B', -14.5, -5, 'lop', 'Lớp 3B', 'Lớp 3B', '#8cc29a', 'Phòng học của lớp 3B.', [1.3]],
    ['wc2', 2, 'B', 2.2, 5, 'wc', 'Nhà vệ sinh tầng 2', 'WC', '#9fb4bd', 'Vòi nước cảm ứng: đưa tay lại gần là nước chảy.', [1.4]],
    ['3c', 2, 'B', 5, 14.5, 'lop', 'Lớp 3C', 'Lớp 3C', '#e6bd6a', 'Phòng học của lớp 3C.', [1.3]],
    ['giaovien', 2, 'B', 14.5, 24, 'giaovien', 'Phòng Giáo viên', 'Giáo viên', '#c79a6a', 'Thầy cô soạn bài và chấm bài ở đây. Em gõ cửa trước khi vào.', [1.9]],
    ['4a', 2, 'N', -24, -14.5, 'lop', 'Lớp 4A', 'Lớp 4A', '#e39a86', 'Phòng học của lớp 4A.', [1.3]],
    ['4b', 2, 'N', -14.5, -5, 'lop', 'Lớp 4B', 'Lớp 4B', '#8fb7b3', 'Phòng học của lớp 4B.', [1.3]],
    ['sanh2', 2, 'N', -5, 5, 'sanhtang', 'Góc nghỉ tầng 2', 'Góc nghỉ', '#f1ede2', 'Ghế ngồi đọc và máy nước uống. Nhìn xuống được sân trường.', []],
    ['4c', 2, 'N', 5, 14.5, 'lop', 'Lớp 4C', 'Lớp 4C', '#a7a3d3', 'Phòng học của lớp 4C.', [1.3]],
    ['ngoaingu', 2, 'N', 14.5, 24, 'ngoaingu', 'Phòng Ngoại ngữ', 'Ngoại ngữ', '#69a6d6', 'Mỗi chỗ có tai nghe và micro để luyện nghe, luyện nói.', [1.3]],

    ['5a', 3, 'B', -24, -14.5, 'lop', 'Lớp 5A', 'Lớp 5A', '#d98a6c', 'Phòng học của lớp 5A.', [1.3]],
    ['5b', 3, 'B', -14.5, -5, 'lop', 'Lớp 5B', 'Lớp 5B', '#7fae7a', 'Phòng học của lớp 5B.', [1.3]],
    ['wc3', 3, 'B', 2.2, 5, 'wc', 'Nhà vệ sinh tầng 3', 'WC', '#9fb4bd', 'Vòi nước cảm ứng: đưa tay lại gần là nước chảy.', [1.4]],
    ['5c', 3, 'B', 5, 14.5, 'lop', 'Lớp 5C', 'Lớp 5C', '#7d9fce', 'Phòng học của lớp 5C.', [1.3]],
    ['stem', 3, 'B', 14.5, 24, 'stem', 'Phòng STEM', 'STEM', '#e3a03c', 'Lắp ráp, in 3D, thử nghiệm. Bàn lớn để làm theo nhóm.', [1.9]],
    ['tin1', 3, 'N', -24, -14.5, 'tin', 'Phòng Tin học 1', 'Tin học 1', '#4f8fc9', '24 máy tính, mỗi em một máy.', [1.3]],
    ['tin2', 3, 'N', -14.5, -5, 'tin', 'Phòng Tin học 2', 'Tin học 2', '#5aa3a0', '24 máy tính, dùng cho tiết thực hành và thi thử IC3.', [1.3]],
    ['sanh3', 3, 'N', -5, 5, 'sanhtang', 'Góc nghỉ tầng 3', 'Góc nghỉ', '#f1ede2', 'Ghế ngồi đọc và máy nước uống. Nhìn xuống được sân trường.', []],
    ['khoahoc', 3, 'N', 5, 14.5, 'khoahoc', 'Phòng Khoa học', 'Khoa học', '#5fae87', 'Bàn thí nghiệm có chậu rửa, kính hiển vi và tủ dụng cụ.', [1.3]],
    ['studio', 3, 'N', 14.5, 24, 'studio', 'Phòng Thu và Dựng phim', 'Phòng thu', '#9a86c4', 'Quay bản tin của trường trước phông xanh, rồi dựng phim trên máy.', [1.9]],

    ['amnhac', 4, 'B', -24, -14.5, 'amnhac', 'Phòng Âm nhạc', 'Âm nhạc', '#d77f9c', 'Đàn piano, đàn phím điện tử, trống và bục hát.', [1.3]],
    ['mithuat', 4, 'B', -14.5, -5, 'mithuat', 'Phòng Mĩ thuật', 'Mĩ thuật', '#e2a24f', 'Giá vẽ quanh mẫu tượng, bồn rửa cọ và tường treo tranh.', [1.3]],
    ['wc4', 4, 'B', 2.2, 5, 'wc', 'Nhà vệ sinh tầng 4', 'WC', '#9fb4bd', 'Vòi nước cảm ứng: đưa tay lại gần là nước chảy.', [1.4]],
    ['hoitruong', 4, 'B', 5, 24, 'hoitruong', 'Hội trường', 'Hội trường', '#b0554c', 'Sân khấu, màn hình lớn và 64 ghế. Nơi chào mừng, văn nghệ, trao giải.', [2, 13.2]],
    ['robot', 4, 'N', -24, -14.5, 'robot', 'Câu lạc bộ Robot', 'CLB Robot', '#4d9ab5', 'Sa bàn thi đấu ở giữa phòng, máy lập trình quanh tường.', [1.9]],
    ['mua', 4, 'N', -14.5, -5, 'mua', 'Phòng Múa', 'Phòng Múa', '#c98bb4', 'Tường gương, gióng tập và sàn gỗ.', [1.9]],
    ['sanh4', 4, 'N', -5, 5, 'sanhtang', 'Góc nghỉ tầng 4', 'Góc nghỉ', '#f1ede2', 'Ghế ngồi đọc và máy nước uống. Nhìn xuống được sân trường.', []],
    ['vuon', 4, 'N', 5, 24, 'vuon', 'Vườn trên mái', 'Vườn mái', '#7fae5a', 'Trồng rau, đo thời tiết, xem pin mặt trời làm ra điện.', [3, 16]],
  ].map(([id, tang, ben, x0, x1, loai, ten, gon, mau, chu, cua]) => ({ id, tang, ben, x0, x1, z0: ben === 'B' ? -SAU : ben === 'N' ? HL : -SAU, z1: ben === 'B' ? -HL : SAU, loai, ten, gon, mau, chu, cua, w: x1 - x0, d: ben === 'D' ? 19.6 : 8, ho: !cua.length }));
  const TIM = {}; PHONG.forEach((p) => { TIM[p.id] = p; });
  const SAN = { id: 'san', tang: 1, x0: -10, x1: 10, z0: SAU, z1: 19, ten: 'Sân trước toà nhà' };

  /** Toạ độ riêng của phòng → toạ độ thật. */
  const raNgoai = (p, u, v, q) => (p.ben === 'B' ? [p.x0 + u, -HL - v, q || 0] : p.ben === 'N' ? [p.x1 - u, HL + v, (q || 0) + PI] : [p.x0 + u, -v, q || 0]);

  // ── Thiết bị xem được: tên, nhóm (theo bài Thiết bị trong IC3), lời giải thích, thu: có nút Thử ──
  const TB = {
    bangTT: ['Bảng tương tác', 'Thiết bị vào và ra', 'Màn hình lớn chạm được. Em viết bằng tay hoặc bút, bài viết lưu lại thành tệp để mở vào hôm sau.', 'Sang trang khác'],
    camVat: ['Máy chiếu vật thể', 'Thiết bị vào', 'Máy quay nhỏ chĩa xuống bàn. Đặt trang vở hay chiếc lá vào là cả lớp thấy trên bảng.'],
    tuSac: ['Tủ sạc máy tính bảng', 'Nguồn điện', 'Giữ và sạc 30 máy cùng lúc. Tủ khoá lại sau giờ học, tự ngắt khi pin đầy.'],
    locKhi: ['Máy lọc không khí', 'Cảm biến', 'Đo bụi mịn trong phòng. Đèn xanh là không khí sạch, đèn đỏ thì quạt tự chạy mạnh.'],
    dieuHoa: ['Điều hoà âm trần', 'Thiết bị điện', 'Để 26 độ là đủ mát và đỡ tốn điện. Ra khỏi lớp thì tắt.'],
    camera: ['Camera lớp học', 'Thiết bị vào', 'Bạn nào nghỉ ốm vẫn học cùng lớp qua mạng. Khi camera chạy, đèn nhỏ cạnh ống kính sáng lên.'],
    loa: ['Loa và micro không dây', 'Loa: ra. Micro: vào', 'Micro thu tiếng thầy cô, loa phát ra. Bạn ngồi bàn cuối nghe rõ như bàn đầu.', 'Nghe thử'],
    tuDo: ['Tủ đồ cá nhân', 'Đồ dùng lớp', 'Mỗi em một ngăn có số. Để áo mưa, sách nặng ở đây cho nhẹ cặp.'],
    ke: ['Tủ sách lớp', 'Đồ dùng lớp', 'Mượn thì ghi tên vào sổ, đọc xong trả đúng ngăn.'],
    pc: ['Máy tính học sinh', 'Phần cứng', 'Bàn phím và chuột đưa dữ liệu vào, màn hình cho ra kết quả. Thân máy chứa CPU, RAM và ổ đĩa.'],
    pcTai: ['Máy tính có tai nghe', 'Tai nghe: ra. Micro: vào', 'Em nghe mẫu rồi đọc theo. Máy ghi giọng em để nghe lại.'],
    rack: ['Tủ mạng', 'Thiết bị mạng', 'Switch nối các máy trong phòng với nhau. Router đưa cả phòng ra Internet.'],
    mayIn: ['Máy in và quét', 'In: ra. Quét: vào', 'In là đưa tệp ra giấy. Quét là đưa giấy vào thành tệp.'],
    mayIn3D: ['Máy in 3D', 'Thiết bị ra', 'Đắp nhựa nóng thành từng lớp mỏng cho tới khi thành hình. Cái móc khoá mất khoảng 30 phút.', 'In thử'],
    robot: ['Robot lập trình', 'Cảm biến và động cơ', 'Cảm biến thấy vạch đen, chương trình quyết định rẽ, động cơ quay bánh.', 'Cho robot chạy'],
    kinhVR: ['Kính thực tế ảo', 'Thiết bị vào và ra', 'Hai màn hình nhỏ trước mắt, cảm biến biết em quay đầu hướng nào. Đeo 10 phút thì nghỉ.'],
    kinhHV: ['Kính hiển vi điện tử', 'Thiết bị vào', 'Phóng to 200 lần và chiếu lên màn hình. Xem được tế bào vỏ hành.'],
    xuong: ['Mô hình bộ xương', 'Đồ dùng dạy học', 'Người lớn có 206 chiếc xương. Trẻ sơ sinh có khoảng 300, lớn lên một số xương dính lại.'],
    tuTN: ['Tủ dụng cụ thí nghiệm', 'An toàn', 'Đeo kính trước khi mở tủ. Hỏi thầy cô rồi mới lấy hoá chất.'],
    dan: ['Đàn piano', 'Nhạc cụ', '88 phím, 52 phím trắng và 36 phím đen.', 'Bấm thử'],
    danDT: ['Đàn phím điện tử', 'Thiết bị vào và ra', 'Cắm tai nghe thì chỉ mình em nghe. Nối USB vào máy tính thì ghi được bản nhạc.'],
    trong: ['Bộ trống', 'Nhạc cụ', 'Chân giữ nhịp trống trầm, tay đánh trống nhỏ và chũm choẹ.', 'Đánh thử'],
    giaVe: ['Giá vẽ', 'Đồ dùng lớp', 'Chỉnh cao thấp cho vừa tầm mắt. Lùi ba bước để nhìn cả bức tranh.'],
    phong: ['Phông xanh', 'Quay phim', 'Phần mềm thay màu xanh bằng cảnh khác. Em đứng trong lớp mà như đang ở vịnh Hạ Long.'],
    mayQuay: ['Máy quay', 'Thiết bị vào', 'Đặt trên chân ba càng cho hình khỏi rung. Bấm nút đỏ là quay.'],
    man: ['Màn hình sân khấu', 'Thiết bị ra', 'Ghép từ nhiều tấm đèn LED nhỏ nên to và sáng.'],
    guong: ['Tường gương', 'Đồ dùng lớp', 'Nhìn gương để tự sửa tay, chân cho đúng.'],
    kiosk: ['Máy tự mượn trả sách', 'Thiết bị vào và ra', 'Quét thẻ, đặt sách lên khay. Máy đọc thẻ gắn trong sách nên khỏi ghi sổ.'],
    keSach: ['Kệ sách', 'Thư viện', 'Sách xếp theo số trên gáy. Lấy ra không nhớ chỗ thì để lên xe đẩy, đừng nhét bừa.'],
    docDT: ['Góc sách điện tử', 'Thiết bị vào và ra', 'Máy tính bảng có sẵn sách của thư viện. Chữ phóng to được.'],
    tuThuoc: ['Tủ thuốc', 'An toàn', 'Chỉ cô y tế được mở. Em không tự lấy thuốc uống.'],
    canDo: ['Cân và thước đo', 'Thiết bị vào', 'Đo chiều cao, cân nặng hai lần mỗi năm rồi lưu vào hồ sơ sức khoẻ.'],
    quayAn: ['Quầy lấy đồ ăn', 'Nhà ăn', 'Xếp một hàng, cầm khay hai tay. Khay có ngăn giữ nóng.'],
    traKhay: ['Giá trả khay', 'Nhà ăn', 'Gạt đồ thừa vào thùng rau quả, úp bát, đặt khay lên giá.'],
    quayCT: ['Quầy căn tin', 'Quét mã: vào', 'Cô bán hàng quét mã vạch, máy tự cộng tiền. Em chạm thẻ là xong.'],
    tuMat: ['Tủ mát', 'Thiết bị điện', 'Giữ sữa và nước ở 5 độ. Mở xong đóng cửa ngay.'],
    bangTin: ['Bảng chỉ dẫn điện tử', 'Thiết bị vào và ra', 'Chạm vào tên phòng để xem đường đi.', 'Mở sơ đồ'],
    diemDanh: ['Cổng điểm danh', 'Thiết bị vào', 'Chạm thẻ học sinh, máy ghi giờ em tới trường.'],
    mayNuoc: ['Máy nước uống', 'Thiết bị điện', 'Đặt bình vào là nước chảy, đầy thì tự dừng. Mang bình riêng để đỡ rác nhựa.'],
    honNonBo: ['Hòn non bộ', 'Vòng tuần hoàn nước', 'Máy bơm nhỏ dưới bể đẩy nước lên đỉnh, nước chảy xuống rồi quay lại. Trong tự nhiên, nắng làm việc đó: nước bốc hơi thành mây rồi thành mưa.'],
    bonRua: ['Vòi nước cảm ứng', 'Cảm biến', 'Rửa tay 20 giây với xà phòng. Rút tay ra là nước ngừng.', 'Rửa tay'],
    cup: ['Tủ cúp', 'Phòng truyền thống', 'Cúp và cờ thi đua các năm của trường.'],
    trongDoi: ['Trống đội', 'Đoàn Đội', 'Đánh lúc chào cờ sáng thứ Hai.', 'Đánh thử'],
    roBong: ['Cột bóng rổ', 'Nhà thể thao', 'Vành cao 2,6 mét cho học sinh tiểu học, người lớn chơi vành 3,05 mét.'],
    leo: ['Tường leo núi', 'Nhà thể thao', 'Đeo đai và có người giữ dây mới được leo. Nhìn chỗ đặt chân trước, tay sau.'],
    bangDiem: ['Bảng điểm điện tử', 'Thiết bị ra', 'Trọng tài bấm ở bàn thư kí, điểm hiện lên cho cả khán đài.'],
    bongBan: ['Bàn bóng bàn', 'Nhà thể thao', 'Bàn dài 2,74 mét. Ai tới 11 điểm trước và hơn 2 điểm thì thắng ván.'],
    thuyCanh: ['Giàn rau thuỷ canh', 'Vườn trường', 'Rau mọc trong nước có pha chất dinh dưỡng, không cần đất. Máy bơm chạy theo giờ hẹn.'],
    thoiTiet: ['Trạm đo thời tiết', 'Cảm biến', 'Đo nhiệt độ, gió, mưa mỗi 10 phút. Lớp Khoa học lấy số liệu này vẽ biểu đồ.'],
    pinMT: ['Pin mặt trời', 'Nguồn điện', 'Đổi ánh nắng thành điện. Trời nắng, dàn này đủ cho đèn cả tầng 4.'],
    saBan: ['Sa bàn thi robot', 'Câu lạc bộ', 'Robot đi theo vạch, gắp khối màu về đích trong 2 phút.', 'Cho robot chạy'],
  };

  // ── Đồ đạc từng loại phòng. Món: { loai, u, v, q, w (bề ngang), d (bề sâu), y, treo: không cản chân } ──
  const m = (loai, u, v, q, w, d, o) => Object.assign({ loai, u, v, q: q || 0, w, d }, o);
  const T = PI / 2, TT = -PI / 2; // quay mặt sang phải (+u), sang trái (-u)
  const treo = (loai, u, v, q, w, d, o) => m(loai, u, v, q, w, d, Object.assign({ treo: true }, o));
  const day = (n, f) => Array.from({ length: n }, (x, i) => f(i));
  const KIEU = { day: 'Theo dãy', nhom: 'Theo nhóm', u: 'Chữ U' };
  /** Bàn đôi của lớp học theo ba kiểu xếp. Mỗi bàn hai chỗ. */
  function banLop(kieu) {
    const b = [];
    if (kieu === 'nhom') [2.45, 5.75].forEach((v) => [3.75, 5.75, 7.75].forEach((u) => { b.push(m('ban2', u, v - .26, PI, 1.5, .5), m('ban2', u, v + .26, 0, 1.5, .5)); }));
    else if (kieu === 'u') { [3.3, 4.9, 6.5].forEach((u) => b.push(m('ban2', u, 1.75, PI, 1.5, .5))); [2.7, 4.3, 5.9].forEach((v) => b.push(m('ban2', 7.75, v, TT, 1.5, .5))); [6.5, 4.9, 3.3].forEach((u) => b.push(m('ban2', u, 6.85, 0, 1.5, .5))); [3.5, 5.1].forEach((v) => b.push(m('ban2', 5.4, v, TT, 1.5, .5))); }
    else [3.3, 4.7, 6.1, 7.5].forEach((u) => [2.15, 4.25, 6.35].forEach((v) => b.push(m('ban2', u, v, TT, 1.5, .5))));
    return b;
  }
  /* bàn quay mặt q: người ngồi phía sau bàn, nhìn theo q. Hướng q trong hệ phòng phía bắc: u = sin q, v = -cos q */
  const lui = (b, xa, ngang) => { const s = Math.sin(b.q), c = Math.cos(b.q); return [b.u - s * xa + c * ngang, b.v + c * xa + s * ngang]; };
  const choNgoi = (ban, doi) => { const r = []; ban.forEach((b, i) => (doi ? [.37, -.37] : [0]).forEach((n) => { const [u, v] = lui(b, doi ? .5 : .62, n); r.push({ u, v, q: b.q, ban: i }); })); return r; };
  const may = (hangU, hangV, o) => hangU.reduce((a, u) => a.concat(hangV.map((v) => m('banMay', u, v, TT, .9, .62, o))), []);
  const dauLop = () => [treo('bangTT', .1, 4.1, T, 2.3, .12, { y: .85 }), treo('bangT', .08, 6.15, T, 1.5, .06, { y: .85 }), treo('loa', .16, 2.6, T, .24, .2, { y: 2.1 }), treo('dongHo', .06, 4.1, T, .4, .05, { y: 2.55 }), m('banGV', 1.55, 6.35, T, 1.3, .6), treo('camVat', 1.55, 6.8, T, .2, .2, { y: .76 }), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN }), treo('camera', 9.32, 7.5, TT, .12, .2, { y: 2.6 })];
  const DO = {
    lop: () => dauLop().concat([m('tuSac', .42, 7.45, T, .75, .55), m('tuDo', 9.22, 3.3, TT, 3.2, .42), m('ke', 9.24, 6.1, TT, 1.7, .36), treo('tranh', 9.38, 3.3, TT, 3, .04, { y: 1.55 }), m('locKhi', 9.2, .45, TT, .36, .36), m('cay', 9.1, 7.5, 0, .44, .44), treo('thung', .4, .5, 0, .3, .3)]),
    tin: () => dauLop().concat(may([3.4, 4.9, 6.4, 7.9], [1.6, 2.55, 3.5, 5.1, 6.05, 7]), [m('rack', .4, 7.45, T, .7, .6), m('mayIn', 9.15, 4.3, TT, .7, .5), treo('tranh', 9.38, 4, TT, 3, .04, { y: 1.55, so: 1 })]),
    ngoaingu: () => dauLop().concat(may([3.4, 5, 6.6], [1.7, 2.7, 3.7, 5, 6, 7], { tai: 1 }), [m('ke', 9.24, 5.4, TT, 1.7, .36), m('tuSac', .42, 7.45, T, .75, .55), m('sofa', 8.9, 2.6, TT, 1.7, .75, { mau: '#69a6d6' })]),
    stem: () => [treo('bangTT', .1, 4.4, T, 2.3, .12, { y: .85 }), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN })].concat([3.2, 6.1].reduce((a, u) => a.concat([2.9, 5.6].map((v) => m('banNhom', u, v, 0, 1.9, 1))), []), [m('mayIn3D', 9.1, 1.3, TT, .7, .6), m('mayIn3D', 9.1, 2.2, TT, .7, .6), m('robot', 8.75, 4.5, TT, 1.1, 1.1), m('kinhVR', 9.1, 6.4, TT, .6, .5), m('ke', 4.8, 7.75, 0, 1.7, .36, { hop: 1 }), m('ke', 6.6, 7.75, 0, 1.7, .36, { hop: 1 }), m('tuSac', .42, 7.4, T, .75, .55), treo('loa', .16, 2.8, T, .24, .2, { y: 2.1 })]),
    khoahoc: () => dauLop().concat([3.9, 6.6].reduce((a, u) => a.concat([1.95, 4.2, 6.45].map((v) => m('banTN', u, v, TT, 1.7, .75))), []), [m('tuTN', 9.2, 5.2, TT, 2, .45), m('xuong', 9, 2, TT, .5, .5), m('kinhHV', 9.1, 3.4, TT, .8, .5), m('bonRua', 8.4, 7.65, 0, 1.2, .45)]),
    studio: () => [treo('phong', 8.9, 4.2, TT, 4.4, .1, { y: 0 }), m('mayQuay', 5.2, 4.2, T, .6, .6), m('den', 6.2, 2, T, .5, .5), m('den', 6.2, 6.4, T, .5, .5), m('banMay', .55, 3.1, TT, .9, .62), m('banMay', .55, 4.2, TT, .9, .62), m('banMay', .55, 5.3, TT, .9, .62), treo('camera', 9.3, .5, TT, .12, .2, { y: 2.6 }), treo('loa', .16, 6.4, T, .24, .2, { y: 2.1 }), m('sofa', 3.2, 7.4, 0, 1.7, .75, { mau: '#9a86c4' }), treo('dieuHoa', 4, 4, 0, .95, .95, { y: TRAN })],
    amnhac: () => [treo('bangTT', .1, 4.1, T, 2.3, .12, { y: .85 }), m('dan', 1.7, 6.6, T, 1.5, .75), m('trong', 8.3, 6.9, TT, 1.3, 1.1), treo('loa', .16, 2.6, T, .24, .2, { y: 2.1 }), m('danGhi', 9.2, 3.6, TT, 1.7, .4), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN })].concat([4.1, 5.9].reduce((a, u) => a.concat([2, 3.5, 5, 6.5].map((v) => m('danDT', u, v, TT, 1.1, .4))), [])),
    mithuat: () => [m('tuong', 4.9, 4.2, T, .7, .7), m('bonRua', 8.4, 7.65, 0, 1.2, .45), m('ke', 9.24, 3.2, TT, 1.7, .36, { hop: 1 }), treo('tranh', .1, 4.2, T, 4.4, .04, { y: 1.1, so: 2 }), treo('tranh', 9.38, 5.6, TT, 2.6, .04, { y: 1.3, so: 2 }), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN }), treo('camera', 9.32, 7.5, TT, .12, .2, { y: 2.6 })].concat(day(8, (i) => { const a = i * PI / 4 + PI / 8; return m('giaVe', 4.9 + Math.sin(a) * 2.35, 4.2 - Math.cos(a) * 2.35, a, .6, .5); })),
    thuvien: () => [m('quayTT', 1.2, 5.4, T, 2.2, .7), m('kiosk', 1, 2.6, T, .6, .5), m('docDT', 17.9, 4.4, TT, 2, .6), m('sofa', 14.6, 7.4, 0, 1.9, .75, { mau: '#5f9ea8' }), m('sofa', 17, 7.4, 0, 1.9, .75, { mau: '#e8b04a' }), m('banTron', 15.8, 5.6, 0, .8, .8, { thap: 1 }), m('cay', 18.6, 7.6, 0, .44, .44), treo('dieuHoa', 5, 4, 0, .95, .95, { y: TRAN }), treo('dieuHoa', 14, 4, 0, .95, .95, { y: TRAN }), treo('tranh', .1, 4.9, T, 2.6, .04, { y: 1.5, so: 3 })]
      .concat([3.6, 5.5, 7.4].reduce((a, u) => a.concat([m('keSach', u, 3.7, T, 2.6, .5), m('keSach', u, 6.6, T, 2.2, .5)]), []), [10.3, 13].reduce((a, u) => a.concat([m('banDoc', u, 2.8, 0, 1.8, .9), m('banDoc', u, 5.2, 0, 1.8, .9)]), [])),
    nhaan: () => [m('quayAn', 9.5, 7.2, 0, 9, .8), m('traKhay', 18.5, 5.6, TT, 1.6, .6), m('bonRua', .5, 5.4, T, 2.2, .5), m('mayNuoc', .4, 3.4, T, .5, .4), treo('tranh', 18.88, 3, TT, 2.6, .04, { y: 1.3, so: 4 }), treo('dieuHoa', 5, 4, 0, .95, .95, { y: TRAN }), treo('dieuHoa', 14, 4, 0, .95, .95, { y: TRAN })].concat([2.5, 5.3, 8.1, 10.9, 13.7, 16.5].reduce((a, u) => a.concat([m('banAn', u, 2.35, 0, 1.9, .75), m('banAn', u, 4.6, 0, 1.9, .75)]), [])),
    cantin: () => [m('quayCT', 3.4, 6.6, 0, 4.2, .7), m('tuMat', 8.9, 7.3, TT, .8, .7), m('tuMat', 8.9, 6.4, TT, .8, .7), treo('menu', 3.4, 7.66, 0, 4, .06, { y: 1.75 }), m('ke', .3, 6.1, T, 1.4, .36, { hop: 1 }), treo('dieuHoa', 4.8, 3, 0, .95, .95, { y: TRAN })].concat([[1.7, 1.7], [4.3, 1.7], [1.7, 4], [4.3, 4], [6.9, 3.8]].map(([u, v]) => m('banTron', u, v, 0, .9, .9, { ghe: 4 }))),
    yte: () => [m('giuong', 1.6, 6.7, 0, 1, 2), m('giuong', 3.6, 6.7, 0, 1, 2), treo('rem', 2.6, 6.7, T, 2, .06), m('banGV', 6.6, 6.2, 0, 1.3, .6), m('tuThuoc', 9.2, 5, TT, 1.6, .42), m('canDo', 9, 2.6, TT, .5, .5), m('sofa', .6, 2.4, T, 1.7, .75, { mau: '#6fb58c' }), treo('tranh', 9.38, 3.6, TT, 1.2, .04, { y: 1.4, so: 5 }), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN })],
    sanh: () => [m('honNonBo', 9.2, 2.2, TT, 2.2, 1.3), m('quayTT', 7.6, 5, TT, 2.4, .7), m('bangTin', 2.2, 2.6, T, 1.1, .4), m('diemDanh', 3.1, 6.6, 0, .3, .9), m('diemDanh', 6.9, 6.6, 0, .3, .9), m('sofa', .6, 5.2, T, 1.9, .75, { mau: '#2f7fb5' }), m('cay', .5, 7.4, 0, .5, .5), m('cay', 9.5, 7.4, 0, .5, .5), m('cay', .5, 3.4, 0, .5, .5)],
    sanhtang: () => [m('sofa', 2, 7.3, 0, 1.9, .75, { mau: '#2f7fb5' }), m('sofa', 8, 7.3, 0, 1.9, .75, { mau: '#e8b04a' }), m('banTron', 5, 5.4, 0, .9, .9, { ghe: 4 }), m('mayNuoc', .35, 3, T, .5, .4), m('cay', .5, 7.4, 0, .5, .5), m('cay', 9.5, 7.4, 0, .5, .5), m('ke', 9.74, 4.2, TT, 1.7, .36)],
    doandoi: () => [m('banDoc', 4.6, 4.4, 0, 1.8, .9), m('cup', 9.2, 4, TT, 3, .45), m('trongDoi', 1.1, 6.6, T, .9, .9), m('co', .5, 4.6, T, .4, .4), m('co', .5, 5.2, T, .4, .4), treo('tranh', .1, 3.4, T, 1.6, .04, { y: 1.3, so: 6 }), m('ke', 5.8, 7.75, 0, 1.7, .36), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN })],
    tuvan: () => [m('sofa', 3.4, 5.8, 0, 1.9, .75, { mau: '#b99ac9' }), m('sofa', 5.9, 4.2, TT, 1.7, .75, { mau: '#6fb58c' }), m('banTron', 3.6, 4.2, 0, .9, .9, { thap: 1 }), m('banGV', 8.2, 6.4, TT, 1.3, .6), m('ke', 9.24, 3.2, TT, 1.7, .36), m('cay', .6, 7.4, 0, .5, .5), m('cay', 9, 7.5, 0, .5, .5), treo('tranh', .1, 4.6, T, 2.4, .04, { y: 1.3, so: 5 }), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN })],
    giaovien: () => [3.2, 5.8].reduce((a, u) => a.concat([3.1, 4.4].map((v, i) => m('banGV', u, v, i ? 0 : PI, 1.5, .7))), []).concat([m('mayIn', 9.1, 2.2, TT, .7, .5), m('tuDo', 9.22, 5.2, TT, 3.2, .42), m('sofa', 2.2, 7.4, 0, 1.9, .75, { mau: '#c79a6a' }), m('mayNuoc', .35, 5.4, T, .5, .4), m('ke', 6, 7.75, 0, 1.7, .36), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN }), treo('tranh', .1, 3.6, T, 2.4, .04, { y: 1.3, so: 1 })]),
    hoitruong: () => [m('sanKhau', 17.5, 4, TT, 7.6, 2.9), treo('man', 18.9, 4, TT, 5.2, .1, { y: .95 }), treo('loa', 18.7, .7, TT, .4, .3, { y: 1.6 }), treo('loa', 18.7, 7.4, TT, .4, .3, { y: 1.6 }), m('buc', 15.4, 6.9, TT, .6, .45), treo('dieuHoa', 5, 4, 0, .95, .95, { y: TRAN }), treo('dieuHoa', 12, 4, 0, .95, .95, { y: TRAN }), treo('camera', .2, 4, T, .12, .2, { y: 2.6 })]
      .concat(day(8, (i) => [m('gheHang', 3.4 + i * 1.15, 2.75, T, 2.7, .5), m('gheHang', 3.4 + i * 1.15, 6.15, T, 2.7, .5)]).reduce((a, b) => a.concat(b), [])),
    robot: () => [m('saBan', 4.8, 4.2, 0, 2.6, 1.8), m('ke', 9.24, 3, TT, 1.7, .36, { hop: 1 }), m('mayIn3D', 9.1, 5, TT, .7, .6), m('cup', 5.4, 7.7, 0, 2.4, .45), treo('bangTT', .1, 6.4, T, 2.3, .12, { y: .85 }), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN }), m('banMay', .6, 2.3, TT, .9, .62), m('banMay', .6, 3.3, TT, .9, .62), m('banMay', .6, 4.3, TT, .9, .62)],
    mua: () => [treo('guong', .1, 4.2, T, 6.4, .06, { y: .2 }), treo('giong', .4, 4.2, T, 6, .1, { y: 0 }), m('loaDung', .5, .55, T, .4, .4), m('loaDung', .5, 7.5, T, .4, .4), m('tham', 8.9, 6.2, TT, 1.6, .7), m('ke', 9.24, 3.4, TT, 1.7, .36, { hop: 1 }), treo('dieuHoa', 4.8, 4, 0, .95, .95, { y: TRAN })],
    vuon: () => [2.6, 5.4, 8.2].map((u) => m('bonRau', u, 4.6, 0, 2, 1.1)).concat([m('thuyCanh', 11.4, 4.2, TT, 2.6, .8), m('thuyCanh', 13, 4.2, TT, 2.6, .8), m('thoiTiet', 17.6, 6.6, TT, .8, .8), m('pinMT', 5.4, 7.1, 0, 6, 1), m('pinMT', 12.4, 7.1, 0, 5, 1), m('gheDai', 16, 2.4, 0, 1.6, .5), m('gheDai', 8.4, 2.2, 0, 1.6, .5), m('cay', .7, 1, 0, .6, .6), m('cay', 18.3, 1, 0, .6, .6)]),
    wc: () => [m('bonRua', .3, 3.4, T, 1.8, .5), m('buong', .95, 7, 0, 1.1, 1.6), m('buong', 2.1, 7, 0, 1.1, 1.6)],
    /* nhà thể thao: v từ -9,8 (nam) tới 9,8 (bắc) */
    thethao: () => [m('roBong', 1.9, 0, T, .6, .8, { xaCua: 1 }), m('roBong', 20.1, 0, TT, .6, .8), m('khanDai', 11, 8.6, 0, 14, 2), m('leo', 21.5, 6.2, TT, 4.4, .7), treo('bangDiem', 11, 9.68, 0, 3.2, .1, { y: 4.3 }), m('bongBan', 6, -7.6, 0, 2.74, 1.5), m('bongBan', 11, -7.6, 0, 2.74, 1.5), m('tham', 16.5, -8.4, 0, 3, 1.6), m('giaBong', 20.4, -8.9, 0, 1.8, .6), treo('tranh', .14, -6, T, 3, .04, { y: 1.5, so: 7 })],
  };
  DO.thethao0 = DO.thethao;

  // ── Tường: { x0, z0, x1, z1, kieu }. kieu: kinh (tường hành lang có kính), dac, ngoai (có cửa sổ), lan (lan can), cua (khoảng trống có lanh tô) ──
  const D2 = .1, CUA = 1.5;
  function tuongTang(t) {
    const w = [], ngang = (x0, x1, z, kieu, ph) => { if (x1 - x0 > .02) w.push({ x0, z0: z - D2, x1, z1: z + D2, kieu, ngang: true, ph }); }, doc = (z0, z1, x, kieu, ph) => { w.push({ x0: x - D2, z0, x1: x + D2, z1, kieu, ph }); };
    ngang(X0, X1, -SAU, 'ngoai'); doc(-SAU, -HL, X0, 'hoi'); doc(-HL, HL, X0, 'ngoai'); doc(HL, SAU, X0, 'hoi'); /* đầu hồi xây kín để treo bảng, kê tủ */
    if (t === 1) { ngang(X0, -1.6, SAU, 'ngoai'); w.push({ x0: -1.6, x1: 1.6, z0: SAU - D2, z1: SAU + D2, kieu: 'cua', ngang: true, chinh: 1 }); ngang(1.6, X1, SAU, 'ngoai'); } else if (t === 4) { ngang(X0, 5, SAU, 'ngoai'); ngang(5, X1, SAU, 'lan'); } else ngang(X0, X1, SAU, 'ngoai');
    if (t === 1) { doc(-SAU, -1.2, X1, 'dac'); w.push({ x0: X1 - D2, x1: X1 + D2, z0: -1.2, z1: 1.2, kieu: 'cua', ph: 'thethao' }); doc(1.2, SAU, X1, 'dac'); ngang(X1, GYM, -SAU, 'gym'); ngang(X1, GYM, SAU, 'gym'); doc(-SAU, SAU, GYM, 'gym'); }
    else { doc(-SAU, -HL, X1, t === 2 ? 'dac' : 'hoi'); doc(-HL, HL, X1, 'ngoai'); doc(HL, SAU, X1, t === 4 ? 'lan' : t === 2 ? 'dac' : 'hoi'); }
    const ds = PHONG.filter((p) => p.tang === t && p.ben !== 'D');
    ds.forEach((p) => {
      const z = p.ben === 'B' ? -HL : HL;
      if (!p.ho) { let x = p.x0; p.cua.map((u) => (p.ben === 'B' ? p.x0 + u : p.x1 - u)).sort((a, b) => a - b).forEach((c) => { const n = p.loai === 'wc' ? 1 : CUA; ngang(x, c - n / 2, z, p.loai === 'wc' ? 'dac' : 'kinh', p.id); w.push({ x0: c - n / 2, x1: c + n / 2, z0: z - D2, z1: z + D2, kieu: 'cua', ngang: true, ph: p.id }); x = c + n / 2; }); ngang(x, p.x1, z, p.loai === 'wc' ? 'dac' : 'kinh', p.id); }
    });
    const vach = (ben) => { const s = new Set(); ds.filter((p) => p.ben === ben).forEach((p) => { if (p.x0 > X0) s.add(p.x0); if (p.x1 < X1) s.add(p.x1); }); return [...s]; };
    vach('B').forEach((x) => doc(-SAU, -HL, x, 'dac')); vach('N').forEach((x) => doc(HL, SAU, x, 'dac'));
    doc(-SAU, -HL, THANG.x0, 'dac'); doc(-SAU, -HL, THANG.x1, 'dac'); /* hai bên thang bộ */
    ngang(MAY.x0, MAY.x - MAY.cua, -HL, 'dac'); ngang(MAY.x + MAY.cua, MAY.x1, -HL, 'dac'); ngang(MAY.x0, MAY.x1, MAY.sau, 'dac');
    return w.filter((a, i) => w.findIndex((b) => b.x0 === a.x0 && b.x1 === a.x1 && b.z0 === a.z0 && b.z1 === a.z1) === i);
  }

  // ── Trạng thái đổi được: kiểu xếp bàn từng lớp (lưu trên máy em) ──
  const xep = {}, nho = {};
  const kieuXep = (id) => xep[id] || 'day';
  function datXep(id, k) { if (!TIM[id] || TIM[id].loai !== 'lop' || !KIEU[k]) return false; xep[id] = k; delete nho['do' + id]; delete nho['c' + TIM[id].tang]; delete nho['l' + TIM[id].tang]; return true; }
  /** Đồ trong phòng, toạ độ thật. Món nào cũng có r: [x0, z0, x1, z1] để tính va chạm. */
  function doDac(id) {
    if (nho['do' + id]) return nho['do' + id];
    const p = TIM[id], ds = (DO[p.loai] || (() => []))(); if (p.loai === 'lop') ds.push(...banLop(kieuXep(id)));
    return (nho['do' + id] = ds.map((a) => { const [x, z, q] = raNgoai(p, a.u, a.v, a.q), s = Math.abs(Math.sin(q)), c = Math.abs(Math.cos(q)), rx = (a.w * c + a.d * s) / 2, rz = (a.w * s + a.d * c) / 2; return Object.assign({}, a, { x, z, q, ph: id, r: [x - rx, z - rz, x + rx, z + rz] }); }));
  }
  /** Chỗ ngồi: lớp học (24 hoặc 22 chỗ) và phòng máy. Trả [{ so, x, z, q, u, v }]. */
  function ghe(id) {
    const p = TIM[id]; if (!p) return []; const ds = p.loai === 'lop' ? choNgoi(banLop(kieuXep(id)), true) : /^(tin|ngoaingu)$/.test(p.loai) ? choNgoi(DO[p.loai]().filter((a) => a.loai === 'banMay')) : [];
    return ds.map((g, i) => { const [x, z, q] = raNgoai(p, g.u, g.v, g.q); return { so: i + 1, x, z, q, u: g.u, v: g.v, ban: g.ban }; });
  }
  const TU_CAO = /^(tuDo|ke|keSach|tuTN|tuThuoc|cup|tuMat|rack|buong|bangTin|leo|khanDai|danGhi|mayNuoc|traKhay)$/; /* tủ cao: máy quay không chui vào */
  const TEN_TB = { banMay: (a) => (a.tai ? 'pcTai' : 'pc'), loaDung: () => 'loa' };
  /** Thiết bị xem được trong phòng: mỗi loại một món. */
  function thietBi(id) {
    const p = TIM[id], co = {}, r = []; if (!p) return r; doDac(id).forEach((a) => { const k = TEN_TB[a.loai] ? TEN_TB[a.loai](a) : a.loai; if (!TB[k] || co[k]) return; co[k] = 1; const n = a.loai === 'banMay' ? -.9 : a.d / 2 + (a.treo ? .75 : .55), dg = gan(p.tang, a.x + Math.sin(a.q) * n, a.z + Math.cos(a.q) * n, p); r.push({ id: `${id}.${k}`, k, ph: id, ten: TB[k][0], nhom: TB[k][1], chu: TB[k][2], thu: TB[k][3] || '', x: a.x, z: a.z, y: a.y === undefined ? 1 : Math.min(2.6, a.y + .4), dx: GX + dg[0] * O, dz: GZ + dg[1] * O, mon: a }); });
    return r;
  }

  // ── Va chạm và lưới tìm đường ──
  const O = .25, GX = X0 - 1, GZ = -SAU - 1, NX = Math.ceil((GYM + 1 - GX) / O), NZ = Math.ceil((SAN.z1 + 1 - GZ) / O);
  /* Đồ đứng trong sân trước: cột mái sảnh, bồn hoa, bệ cột cờ, hai cột đèn (khớp s3-toa-nha.js) */
  const VAT_SAN = [-3.1, 3.1].map((x) => [x - .1, SAU + 2.28, x + .1, SAU + 2.48]).concat([-7.5, 7.5].map((x) => [x - 1.7, 11.7, x + 1.7, 12.7]), [[5.5, 15.7, 6.9, 17.1]], [-3.4, 3.4].map((x) => [x - .1, SAU + 8.9, x + .1, SAU + 9.1]));
  function can(t) { // các ô cản của một tầng
    if (nho['c' + t]) return nho['c' + t];
    const r = tuongTang(t).filter((w) => w.kieu !== 'cua').map((w) => [w.x0, w.z0, w.x1, w.z1]);
    r.push([MAY.x0, MAY.sau, MAY.x1, -HL + D2]); /* buồng thang máy: chỉ vào bằng nút */
    r.push([MAY.x0, -SAU, MAY.x1, MAY.sau]); r.push([THANG.giua - .1, THANG.chieu, THANG.giua + .1, THANG.chan]);
    if (t === 1) { r.push([THANG.giua, THANG.chan - .2, THANG.x1, THANG.chan]); r.push([SAN.x0 - .5, SAU, SAN.x0, SAN.z1], [SAN.x1, SAU, SAN.x1 + .5, SAN.z1], [SAN.x0, SAN.z1, SAN.x1, SAN.z1 + .5]); VAT_SAN.forEach((v) => r.push(v)); }
    if (t === TANG) r.push([THANG.x0, THANG.chan - .2, THANG.giua, THANG.chan]);
    PHONG.filter((p) => p.tang === t).forEach((p) => doDac(p.id).forEach((a) => { if (!a.treo) r.push(a.r); }));
    return (nho['c' + t] = r);
  }
  function luoi(t) {
    if (nho['l' + t]) return nho['l' + t];
    const g = new Uint8Array(NX * NZ); /* 0: đi được */
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = GX + i * O, z = GZ + j * O, trong = x > X0 && x < X1 && z > -SAU && z < SAU, gym = t === 1 && x >= X1 && x < GYM && z > -SAU && z < SAU, san = t === 1 && x > SAN.x0 && x < SAN.x1 && z >= SAU && z < SAN.z1; if (!trong && !gym && !san) g[j * NX + i] = 1; }
    can(t).forEach(([a, b, c, d]) => { for (let j = Math.max(0, Math.ceil((b - R - GZ) / O)); j <= Math.min(NZ - 1, Math.floor((d + R - GZ) / O)); j++) for (let i = Math.max(0, Math.ceil((a - R - GX) / O)); i <= Math.min(NX - 1, Math.floor((c + R - GX) / O)); i++) g[j * NX + i] = 1; });
    /* cầu thang không thuộc lưới: chỉ đi bằng đoạn thang riêng */
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = GX + i * O, z = GZ + j * O; if (x > THANG.x0 && x < THANG.x1 && z < THANG.chan) g[j * NX + i] = 1; }
    return (nho['l' + t] = g);
  }
  const oCua = (x, z) => [Math.round((x - GX) / O), Math.round((z - GZ) / O)];
  /** Ô đi được gần (x, z) nhất; ph: chỉ tìm trong phòng này. */
  function gan(t, x, z, ph) {
    const g = luoi(t), [ci, cj] = oCua(x, z); let tot = null, bd = 1e9;
    for (let r = 0; r < 24 && !(tot && r * O > bd + O); r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= NX || j >= NZ || g[j * NX + i] || (ph && (GX + i * O < ph.x0 || GX + i * O > ph.x1 || GZ + j * O < ph.z0 || GZ + j * O > ph.z1))) continue; const d = Math.hypot(GX + i * O - x, GZ + j * O - z); if (d < bd) { bd = d; tot = [i, j]; } }
    return tot;
  }
  const thay = (g, a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .1); for (let k = 0; k <= n; k++) { const [i, j] = oCua(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (g[j * NX + i]) return false; } return true; };
  /** Đường đi trong một tầng: [[x, z], ...] hoặc null. */
  function trongTang(t, x0, z0, x1, z1) {
    const g = luoi(t), a = gan(t, x0, z0), b = gan(t, x1, z1); if (!a || !b) return null;
    const N = NX * NZ, dau = a[1] * NX + a[0], cuoi = b[1] * NX + b[0], f = new Float32Array(N).fill(1e9), cha = new Int32Array(N).fill(-1), dong = new Uint8Array(N), q = [];
    const day2 = (p, i) => { let k = q.length; q.push([p, i]); while (k) { const c = (k - 1) >> 1; if (q[c][0] <= p) break; q[k] = q[c]; k = c; } q[k] = [p, i]; };
    const lay = () => { const r = q[0], e = q.pop(); if (q.length) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][0] < q[c][0]) c++; if (q[c][0] >= e[0]) break; q[k] = q[c]; k = c; } q[k] = e; } return r; };
    const h = (i) => Math.hypot(i % NX - b[0], ((i / NX) | 0) - b[1]); f[dau] = 0; day2(h(dau), dau);
    while (q.length) {
      const [, i] = lay(); if (dong[i]) continue; dong[i] = 1; if (i === cuoi) break; const x = i % NX, y = (i / NX) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const k = (y + dy) * NX + x + dx; if (x + dx < 0 || x + dx >= NX || y + dy < 0 || y + dy >= NZ || g[k] || dong[k] || (dx && dy && (g[y * NX + x + dx] || g[(y + dy) * NX + x]))) continue; const c = f[i] + (dx && dy ? 1.414 : 1); if (c < f[k] - 1e-4) { f[k] = c; cha[k] = i; day2(c + h(k), k); } }
    }
    if (!dong[cuoi]) return null; const r = []; for (let i = cuoi; i >= 0; i = cha[i]) r.push([GX + (i % NX) * O, GZ + ((i / NX) | 0) * O]); r.reverse();
    const s = [r[0]]; for (let i = 0; i < r.length - 1;) { let k = r.length - 1; while (k > i + 1 && !thay(g, r[i], r[k])) k = k - i > 24 ? i + ((k - i) >> 1) : k - 1; s.push(r[k]); i = k; }
    return s;
  }
  const CHO_THANG = [-3.95, -2.55], CHO_XUONG = [-1.7, -2.55], CHO_MAY = [MAY.x, -1.05];
  /** Đường tới chỗ khác, có thể khác tầng. cach: 'bo' | 'may' (mặc định: một tầng thì đi bộ, xa hơn thì thang máy).
      Trả { doan: [{ tang, ds: [[x, z]], roi: 'len' | 'xuong' | 'may' | '', den }], dai, cach } hoặc null. */
  function duong(tu, den, cach) {
    const k = den.tang - tu.tang; cach = k ? cach || (Math.abs(k) > 1 ? 'may' : 'bo') : 'bo'; const doan = []; let x = tu.x, z = tu.z, t = tu.tang;
    const them = (cho, roi, toi) => { const ds = trongTang(t, x, z, cho[0], cho[1]); if (!ds) return false; doan.push({ tang: t, ds, roi, den: toi }); return true; };
    if (k && cach === 'may') { if (!them(CHO_MAY, 'may', den.tang)) return null; t = den.tang; [x, z] = CHO_MAY; }
    else while (t !== den.tang) { const len = den.tang > t; if (!them(len ? CHO_THANG : CHO_XUONG, len ? 'len' : 'xuong', t + (len ? 1 : -1))) return null; t += len ? 1 : -1; [x, z] = len ? CHO_XUONG : CHO_THANG; }
    if (!them([den.x, den.z], '', t)) return null;
    const dai = doan.reduce((s, d) => s + d.ds.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - d.ds[i - 1][0], p[1] - d.ds[i - 1][1]) : 0), 0) + (d.roi === 'len' || d.roi === 'xuong' ? 14 : 0), 0);
    return { doan, dai, cach };
  }
  /** Các điểm đi trên thang bộ từ tầng t lên hoặc xuống một tầng. */
  const buocThang = (len) => { const l = -3.95, r = -1.7, z = -8.9; return len ? [[l, -3.2], [l, z], [r, z], [r, -2.55]] : [[r, -3.2], [r, z], [l, z], [l, -2.55]]; };
  /** Cao độ mặt sàn tại (x, z), gần với cao độ đang đứng y nhất (thang bộ chồng nhiều tầng). */
  function cao(x, z, y) {
    if (x < THANG.x0 || x > THANG.x1 || z > THANG.chan || z < -SAU) return Math.round(y / H) * H;
    const f = Math.max(0, Math.min(1, (THANG.chan - z) / (THANG.chan - THANG.chieu))), nen = x < THANG.giua ? f * H / 2 : H - f * H / 2;
    return nen + Math.round((y - nen) / H) * H;
  }
  const tangCua = (y) => Math.max(1, Math.min(TANG, 1 + Math.floor(y / H + .5)));
  /** Đi một bước có trượt theo tường. p: { x, z, y }; sửa ngay trên p, trả quãng đã đi. */
  function di(p, dx, dz) {
    const t = tangCua(p.y), c = can(t), x0 = p.x, z0 = p.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12));
    for (let s = 0; s < n; s++) {
      p.x += dx / n; p.z += dz / n;
      for (let lan = 0; lan < 2; lan++) for (let i = 0; i < c.length; i++) {
        const r = c[i]; if (p.x < r[0] - R || p.x > r[2] + R || p.z < r[1] - R || p.z > r[3] + R) continue;
        const nx = Math.max(r[0], Math.min(r[2], p.x)), nz = Math.max(r[1], Math.min(r[3], p.z)), ex = p.x - nx, ez = p.z - nz, d = Math.hypot(ex, ez); if (d >= R) continue;
        if (d > 1e-5) { p.x = nx + ex / d * R; p.z = nz + ez / d * R; } else { const e = [p.x - r[0], r[2] - p.x, p.z - r[1], r[3] - p.z], k = e.indexOf(Math.min(...e)); if (k === 0) p.x = r[0] - R; else if (k === 1) p.x = r[2] + R; else if (k === 2) p.z = r[1] - R; else p.z = r[3] + R; }
      }
    }
    p.y = cao(p.x, p.z, p.y); return Math.hypot(p.x - x0, p.z - z0);
  }
  /** Tia từ (x, z) theo hướng (dx, dz): xa nhất được bao nhiêu trước khi chạm tường. Dùng cho máy quay. */
  function tia(t, x, z, dx, dz, xa) {
    let k = xa; const w = nho['w' + t] || (nho['w' + t] = tuongTang(t).filter((a) => a.kieu !== 'cua' && a.kieu !== 'lan').map((a) => [a.x0, a.z0, a.x1, a.z1]).concat([[MAY.x0, -SAU, MAY.x1, -HL]], PHONG.filter((p) => p.tang === t).reduce((a, p) => a.concat(doDac(p.id).filter((b) => TU_CAO.test(b.loai)).map((b) => b.r)), [])));
    for (let i = 0; i < w.length; i++) { const r = w[i], ax = Math.abs(dx) < 1e-6 ? 1e-6 : dx, az = Math.abs(dz) < 1e-6 ? 1e-6 : dz; let a = (r[0] - .12 - x) / ax, b = (r[2] + .12 - x) / ax, c = (r[1] - .12 - z) / az, d = (r[3] + .12 - z) / az; if (a > b) [a, b] = [b, a]; if (c > d) [c, d] = [d, c]; const v = Math.max(a, c), e = Math.min(b, d); if (v <= e && v > 0 && v < k) k = v; }
    return k;
  }
  /** Đang ở phòng nào: phòng, sân, hành lang (id 'hl'), thang bộ ('thang'). */
  function oDau(x, z, y) {
    const t = tangCua(y); if (t === 1 && z > SAU) return SAN;
    if (z < -HL && x > THANG.x0 && x < THANG.x1) return { id: 'thang', tang: t, ten: 'Thang bộ' };
    return PHONG.find((p) => p.tang === t && x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) || { id: 'hl', tang: t, ten: `Hành lang tầng ${t}` };
  }
  /** Chỗ đứng khi tới phòng: ngay trong cửa. */
  function truocCua(id, ngoai) {
    if (id === 'san') return { x: 0, z: 13, tang: 1 }; const p = TIM[id]; if (!p) return null; if (p.ben === 'D') return { x: X1 + (ngoai ? -1 : 1.2), z: 0, tang: 1 }; if (p.ho) return { x: 0, z: ngoai ? 0 : 4.4, tang: p.tang };
    const [x, z] = raNgoai(p, p.cua[0], ngoai ? -.9 : 1); return { x, z, tang: p.tang };
  }
  const tim = (chu) => { const s = String(chu || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim(); return s ? PHONG.filter((p) => (p.ten + ' ' + p.gon).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().includes(s)) : PHONG; };

  // ── Sơ đồ phẳng một tầng ──
  const e1 = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** o: { em: { x, z, q }, chon: id phòng, duong: kết quả duong(), nho: bỏ chữ } */
  function svg(t, o) {
    o = o || {}; const gym = t === 1, x1 = gym ? GYM : X1, vb = [X0 - 1, -SAU - 1, x1 - X0 + 2, SAU * 2 + (gym ? 5 : 2)], n = (v) => +v.toFixed(2), ds = PHONG.filter((p) => p.tang === t);
    const ph = ds.map((p) => `<g class="tn-ph${p.id === o.chon ? ' is-chon' : ''}"${o.nho ? '' : ` data-ph="${p.id}"`}><rect x="${p.x0}" y="${n(p.z0)}" width="${n(p.w)}" height="${n(p.z1 - p.z0)}" fill="${p.mau}"/>${o.nho ? '' : `<text x="${n((p.x0 + p.x1) / 2)}" y="${n((p.z0 + p.z1) / 2 + .55)}">${e1(p.gon)}</text>`}</g>`).join('');
    const th = `<rect class="tn-loi" x="${THANG.x0}" y="${-SAU}" width="${n(THANG.x1 - THANG.x0)}" height="8"/>${Array.from({ length: 7 }, (x, i) => `<path class="tn-bac" d="M${THANG.x0 + .3} ${n(-8 + i * .75)}h${n(THANG.x1 - THANG.x0 - .6)}"/>`).join('')}<rect class="tn-loi is-may" x="${MAY.x0}" y="${-SAU}" width="${n(MAY.x1 - MAY.x0)}" height="8"/>${o.nho ? '' : `<text class="tn-nho" x="-2.8" y="-2.3">Bộ</text><text class="tn-nho" x=".8" y="-2.3">Máy</text>`}`;
    const cua = tuongTang(t).filter((w) => w.kieu === 'cua').map((w) => `<rect class="tn-cua" x="${n(w.x0)}" y="${n(w.z0 - .1)}" width="${n(w.x1 - w.x0)}" height="${n(w.z1 - w.z0 + .2)}"/>`).join('');
    const dd = o.duong ? o.duong.doan.filter((d) => d.tang === t).map((d) => `<polyline class="tn-dd" points="${d.ds.map((p) => p.map(n).join(',')).join(' ')}"/>`).join('') : '';
    const em = o.em ? `<g class="tn-em" transform="translate(${n(o.em.x)} ${n(o.em.z)}) rotate(${n(180 - o.em.q * 180 / PI)})"><circle r="1.15"/><path d="M0-1.9 1 .2h-2z"/></g>` : '';
    return `<svg class="tn-sd" viewBox="${vb.map(n).join(' ')}" role="img" aria-label="Sơ đồ tầng ${t}"><rect class="tn-hl" x="${X0}" y="${-SAU}" width="${X1 - X0}" height="${SAU * 2}"/>${ph}${th}${cua}${gym && !o.nho ? `<text class="tn-ra" x="0" y="${SAU + 2.4}">Cửa chính, ra sân trường</text>` : ''}${dd}${em}</svg>`;
  }
  /** Sơ đồ chỗ ngồi của một phòng, nhìn từ trên, bảng ở trên cùng. ngoi: số ghế của em. */
  function svgLop(id, ngoi) {
    const p = TIM[id], g = ghe(id), n = (v) => +v.toFixed(2); if (!g.length) return ''; /* xoay: trục u thành trục dọc */
    const ban = p.loai === 'lop' ? banLop(kieuXep(id)) : DO[p.loai]().filter((a) => a.loai === 'banMay'), hcn = (a) => { const s = Math.abs(Math.sin(a.q)), rv = (a.w * s + a.d * (1 - s)) / 2, ru = (a.w * (1 - s) + a.d * s) / 2; return `<rect class="tn-ban" x="${n(a.v - rv)}" y="${n(a.u - ru)}" width="${n(rv * 2)}" height="${n(ru * 2)}" rx=".08"/>`; };
    return `<svg class="tn-lop" viewBox="-.3 -.5 8.6 10.3" role="group" aria-label="Sơ đồ chỗ ngồi ${e1(p.ten)}"><rect class="tn-nen" x="0" y="0" width="8" height="9.5"/><rect class="tn-bt" x="2.95" y=".05" width="2.3" height=".22"/><text x="4.1" y=".78">Bảng tương tác</text><rect class="tn-ban is-gv" x="5.7" y="1.25" width="1.3" height=".6" rx=".08"/><text class="is-be" x="6.35" y="1.66">Thầy cô</text><rect class="tn-cua" x="-.14" y=".55" width=".28" height="1.5"/><text x=".3" y="2.5" class="is-trai">Cửa</text><path class="tn-so" d="M8 1v7.6"/>${ban.map(hcn).join('')}${g.map((c) => `<g class="tn-ghe${c.so === ngoi ? ' is-em' : ''}" data-ghe="${c.so}" role="button" tabindex="0" aria-label="Chỗ số ${c.so}${c.so === ngoi ? ', chỗ của em' : ''}"><circle cx="${n(c.v)}" cy="${n(c.u)}" r=".31"/><text x="${n(c.v)}" y="${n(c.u + .125)}">${c.so}</text></g>`).join('')}</svg>`;
  }

  const API = { H, TRAN, HL, SAU, X0, X1, GYM, TANG, R, THANG, MAY, PHONG, SAN, TB, KIEU, CHO_MAY, phong: (id) => TIM[id] || null, cuaTang: (t) => PHONG.filter((p) => p.tang === t), tuongTang, doDac, ghe, thietBi, kieuXep, datXep, can, gan: (t, x, z) => { const g = gan(t, x, z); return g ? [GX + g[0] * O, GZ + g[1] * O] : null; }, trongTang, duong, buocThang, cao, tangCua, di, tia, oDau, truocCua, tim, svg, svgLop, raNgoai };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else global.EduToaNha = API;
})(typeof window !== 'undefined' ? window : globalThis);
