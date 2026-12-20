/* ============================================================
   js/kham-pha/kp-core.js — "Khám phá máy tính": kể chuyện 3D theo cuộn trang về phần cứng và kiến trúc máy tính.
   Hàm thuần, chạy được trong Node (test: js/kham-pha/__tests__/kp-core.test.js). Cảnh và giao diện ở kp-app.js.
     EduKhamPha.CHUONG                 16 chặng: { id, ten, chu, cam: [x, y, z, quay, cui], g }
     EduKhamPha.lech(ten, f)           linh kiện ten đang được kéo ra bao nhiêu ở vị trí cuộn f: { v: [dx, dy, dz], u: 0..1 }
     EduKhamPha.hien(ten, f)           khối sơ đồ kiến trúc hiện bao nhiêu (0..1) ở vị trí cuộn f
     EduKhamPha.duong(f)               đường đi của một lần bấm phím A: { p: [x, y, z], ten, u, hien } (chặng 10 → 11)
     EduKhamPha.napHong(f) / coDien(f) nắp hông trượt rồi nhấc ra; máy đang bật hay tắt ở vị trí cuộn f
     EduKhamPha.thayRuot(ten, f)       ruột thân máy ('pc') hay laptop ('lt') có nhìn thấy ở vị trí cuộn f
     EduKhamPha.goChu(cu, phim)        chữ trong cửa sổ soạn thảo sau khi em gõ thêm một phím
     EduKhamPha.CAU / cham(i, chon)    câu tự kiểm tra cuối trang, chấm một câu: { dung, giai }
   Toạ độ cảnh: mặt bàn y = 0; màn hình, bàn phím ở bên trái; thân máy đứng ở x 80…520, mặt hông mở về phía người xem;
   sơ đồ kiến trúc treo ở bên phải (x quanh 1700). 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';

  const CHUONG = [
    { id: 'tong', ten: 'Một bộ máy tính', cam: [-235, 540, 1400, 0, 14],
      chu: 'Máy tính làm 4 việc: nhận dữ liệu vào, xử lý, lưu trữ và đưa kết quả ra. Cuộn xuống, mình sẽ mở thân máy ra xem từng bộ phận làm việc nào.' },
    { id: 'vaora', ten: 'Thiết bị vào và thiết bị ra', cam: [-500, 470, 860, 0, 18], g: 'vao ra',
      chu: 'Bàn phím, chuột đưa dữ liệu vào máy nên là thiết bị vào. Màn hình, loa đưa kết quả ra cho em xem và nghe nên là thiết bị ra.' },
    { id: 'mo', ten: 'Mở nắp thân máy', cam: [300, 330, 880, 0, 6], g: 'than',
      chu: 'Thân máy (case) chứa các bộ phận chính. Tắt máy, rút điện rồi mới tháo nắp hông. Bên trong có bo mạch chủ, CPU, RAM, ổ lưu trữ, card đồ họa và bộ nguồn.' },
    { id: 'bo', ten: 'Bo mạch chủ và bus', cam: [282, 290, 520, 0, 3], g: 'bo bus',
      chu: 'Bo mạch chủ nối mọi bộ phận với nhau. Các đường mạch vàng là bus, đường truyền dữ liệu, địa chỉ và lệnh điều khiển. Chip ROM giữ BIOS, chạy đầu tiên khi bật máy.' },
    { id: 'cpu', ten: 'CPU, bộ xử lý trung tâm', cam: [262, 446, 490, 0, 2], g: 'cpu',
      chu: 'Nhấc tản nhiệt và quạt lên là thấy CPU. CPU làm mọi phép tính và điều khiển cả máy. Tốc độ đo bằng GHz, 3 GHz là 3 tỉ nhịp mỗi giây. CPU nóng nên luôn cần quạt.' },
    { id: 'ram', ten: 'RAM, bộ nhớ trong', cam: [540, 420, 260, -30, 8], g: 'ram',
      chu: 'RAM giữ chương trình và dữ liệu đang dùng. RAM nhanh hơn ổ cứng rất nhiều nhưng tắt máy là mất hết. Máy nhiều RAM thì mở được nhiều chương trình cùng lúc.' },
    { id: 'luu', ten: 'Ổ lưu trữ: SSD và HDD', cam: [330, 300, 570, 0, 16], g: 'luu',
      chu: 'Ổ lưu trữ giữ tệp lâu dài, tắt máy vẫn còn. SSD dùng chip nhớ flash, không có bộ phận chuyển động nên nhanh. HDD dùng đĩa từ quay, chậm hơn nhưng rẻ cho dung lượng lớn.' },
    { id: 'gpu', ten: 'Card đồ họa và bộ nguồn', cam: [262, 130, 560, 0, 0], g: 'gpu nguon',
      chu: 'Card đồ họa (GPU) vẽ hình ảnh rồi gửi ra màn hình. Bộ nguồn (PSU) đổi điện xoay chiều 220 V ở ổ cắm thành điện một chiều 12 V, 5 V, 3,3 V cho các linh kiện.' },
    { id: 'kientruc', ten: 'Kiến trúc Von Neumann', cam: [1640, 300, 900, 0, 0], g: 'kt',
      chu: 'Năm 1945, John von Neumann mô tả máy tính gồm: thiết bị vào, bộ xử lý, bộ nhớ chứa cả chương trình lẫn dữ liệu, thiết bị ra, nối với nhau bằng bus. Máy tính ngày nay vẫn theo mô hình này.' },
    { id: 'chutrinh', ten: 'Bên trong CPU: chu trình lệnh', cam: [1700, 330, 470, 0, 0], g: 'kt cpu-trong',
      chu: 'Khối điều khiển (CU) lấy lệnh từ bộ nhớ và giải mã. Khối số học và logic (ALU) tính toán, so sánh. Thanh ghi là ô nhớ rất nhanh ngay trong CPU. Vòng Lấy lệnh, Giải mã, Thực hiện lặp lại hàng tỉ lần mỗi giây.' },
    { id: 'phim', ten: 'Em gõ phím A', cam: [-235, 540, 1400, 0, 14], g: 'duong',
      chu: 'Bấm nút Gõ phím A, hoặc cuộn chậm để theo khối cam. Bàn phím báo cho máy biết phím nào vừa được nhấn. CPU nhận tin, đổi thành mã của chữ a là 97 (01100001) và ghi vào RAM.' },
    { id: 'hien', ten: 'Chữ a hiện lên màn hình', cam: [-235, 540, 1400, 0, 14], g: 'duong',
      chu: 'CPU nhờ card đồ họa vẽ chữ a, card đồ họa gửi hình ra màn hình. Cả đường đi này chỉ mất vài phần nghìn giây.' },
    { id: 'pctang', ten: 'Cấu trúc phân tầng của PC', cam: [-260, 470, 760, 40, 12], g: 'tang',
      chu: 'Tách thân máy theo từng tầng: ngoài cùng là vỏ thân máy, bộ nguồn và ổ cứng. Tầng 2 là bo mạch chủ gắn vào vách. Tầng 3 là CPU, RAM, SSD, card đồ họa cắm lên bo mạch. Trên cùng là tản nhiệt. Lắp máy đi từ tầng trong ra tầng ngoài.' },
    { id: 'laptop', ten: 'Laptop: các tầng xếp chồng', cam: [-1680, 420, 880, 0, 15], g: 'lt',
      chu: 'Laptop gói cả bộ máy vào một thân mỏng vài centimet. Từ dưới lên: vỏ đáy; bo mạch chủ cùng pin, quạt, RAM, SSD; khung sườn; bàn phím và kê tay; màn hình gắn bản lề. CPU thường được hàn chết lên bo mạch.' },
    { id: 'thaolap', ten: 'Tháo lắp PC và laptop', cam: [-1700, 300, 980, 0, 8], g: '',
      chu: 'PC: tháo nắp hông là thay được gần hết linh kiện. Laptop: mở nắp đáy, rút cáp pin trước, thường chỉ thay được RAM, SSD, pin, quạt. Bấm nút dưới đây để xem từng bước bằng ảnh chụp thật.' },
    { id: 'kiemtra', ten: 'Tự kiểm tra', cam: [-235, 520, 1400, 0, 13], g: '',
      chu: 'Sáu câu ngắn để em nhớ bài. Chọn đáp án là biết đúng sai ngay.' },
  ];

  // Linh kiện được kéo ra theo cuộn: [a, b, c, d] = bắt đầu ra, ra hết, bắt đầu về, về chỗ; v = quãng kéo ra
  const DONG = {
    nap: { t: [1.3, 2.0, 99, 100], v: [0, 0, 560] },  // nắp hông tháo ra rồi để ngoài luôn
    tan: { t: [3.3, 4.0, 4.3, 5.0], v: [0, 125, 80] }, // tản nhiệt nhấc lên để thấy CPU
    ram: { t: [4.3, 5.0, 5.3, 6.0], v: [0, 0, 90] },
    m2: { t: [5.3, 6.0, 6.3, 7.0], v: [0, 0, 60] },
    hdd: { t: [5.3, 5.8, 6.4, 7.0], v: [0, 0, 170] },
    hddnap: { t: [5.6, 6.0, 6.2, 6.6], v: [130, -34, 8] }, // nắp ổ HDD nhấc sang bên để thấy đĩa từ (nằm trong nhóm hdd)
    gpu: { t: [6.3, 7.0, 7.3, 8.0], v: [0, 0, 120] },
    // Chặng 12 "Cấu trúc phân tầng của PC": mỗi tầng lồng trong tầng dưới nên quãng kéo cộng dồn
    tang1: { t: [11.4, 12.0, 12.3, 12.9], v: [0, 0, 130] },
    tang2: { t: [11.4, 12.0, 12.3, 12.9], v: [0, 0, 130] },
    tang3: { t: [11.4, 12.0, 12.3, 12.9], v: [0, 0, 150] },
    // Chặng 13, 14 laptop: các tầng nâng lên theo chiều đứng
    'lt-bo': { t: [12.5, 13.0, 14.3, 15.0], v: [0, 60, 0] },
    'lt-khung': { t: [12.5, 13.0, 14.3, 15.0], v: [0, 125, 0] },
    'lt-phim': { t: [12.5, 13.0, 14.3, 15.0], v: [0, 190, 0] },
    'lt-man': { t: [12.5, 13.0, 14.3, 15.0], v: [0, 250, -60] },
  };
  const keo = (a, lo, hi) => Math.min(hi, Math.max(lo, a));
  const em = (u) => u * u * (3 - 2 * u);
  function lech(ten, f) {
    const d = DONG[ten];
    if (!d) return { v: [0, 0, 0], u: 0 };
    const [a, b, c, e] = d.t, x = Number(f) || 0;
    const u = em(x <= a ? 0 : x < b ? (x - a) / (b - a) : x <= c ? 1 : x < e ? 1 - (x - c) / (e - c) : 0);
    return { v: d.v.map((k) => k * u), u };
  }
  // Khối sơ đồ kiến trúc lần lượt hiện khi cuộn tới (không hiện hết một lúc)
  const HIEN = { vao: 7.35, cpu: 7.45, nho: 7.55, ra: 7.65, bus: 7.75, cu: 8.35, alu: 8.45, tg: 8.55, vong: 8.65 };
  const hien = (ten, f) => (HIEN[ten] == null ? 1 : em(keo(((Number(f) || 0) - HIEN[ten]) / 0.3, 0, 1)));

  // Một lần bấm phím A: các chặng dừng (toạ độ cảnh) và tên chặng
  const DUONG = [
    { ten: 'Bàn phím', p: [-660, 40, 148] },
    { ten: 'Cáp USB', p: [-180, 24, 10] },
    { ten: 'Cổng USB', p: [66, 350, -40] },
    { ten: 'CPU', p: [240, 372, -40] },
    { ten: 'RAM', p: [338, 380, -40] },
    { ten: 'CPU', p: [240, 372, -40] },
    { ten: 'Card đồ họa', p: [270, 214, -10] },
    { ten: 'Cáp màn hình', p: [-60, 30, -150] },
    { ten: 'Màn hình', p: [-420, 300, -110] },
  ];
  const BAT = 9.6, DAU = 10, CUOI = 10.9; // chấm hiện từ 9.6, chạy từ chặng 10 tới gần chặng 11
  function duong(f) {
    const x = Number(f) || 0, u = keo((x - DAU) / (CUOI - DAU), 0, 1), n = DUONG.length - 1;
    const s = u * n, i = Math.min(n - 1, Math.floor(s)), t = em(s - i), a = DUONG[i].p, b = DUONG[i + 1].p;
    const p = a.map((v, k) => v + (b[k] - v) * t);
    return { p, u, ten: DUONG[t < 0.5 ? i : i + 1].ten, hien: x >= BAT && x <= 11.6 };
  }

  const CAU = [
    { hoi: 'Tắt máy thì dữ liệu ở đâu bị mất?', chon: ['RAM', 'Ổ SSD', 'Ổ HDD'], dung: 0,
      giai: 'RAM là bộ nhớ tạm, mất điện là mất. SSD và HDD giữ tệp cả khi tắt máy.' },
    { hoi: 'Trong CPU, khối nào tính toán và so sánh?', chon: ['Khối điều khiển (CU)', 'Khối số học và logic (ALU)', 'Thanh ghi'], dung: 1,
      giai: 'ALU làm phép tính và so sánh. CU lấy lệnh, giải mã và điều khiển. Thanh ghi là ô nhớ nhanh trong CPU.' },
    { hoi: 'Theo kiến trúc Von Neumann, chương trình đang chạy nằm ở đâu?', chon: ['Trong bộ nhớ, cùng với dữ liệu', 'Trong bàn phím', 'Trong màn hình'], dung: 0,
      giai: 'Chương trình và dữ liệu cùng nằm trong bộ nhớ, CPU lấy từng lệnh ra để chạy.' },
    { hoi: 'Thiết bị nào là thiết bị ra?', chon: ['Chuột', 'Loa', 'Bàn phím'], dung: 1,
      giai: 'Loa đưa âm thanh ra cho em nghe. Chuột và bàn phím đưa dữ liệu vào máy.' },
    { hoi: 'Mở nắp đáy laptop xong, việc đầu tiên cần làm là gì?', chon: ['Thổi bụi quạt', 'Rút cáp pin khỏi bo mạch', 'Tháo màn hình'], dung: 1,
      giai: 'Rút cáp pin trước để không còn điện chạy trên bo mạch khi thao tác. Lắp lại thì cắm cáp pin cuối cùng.' },
    { hoi: 'Trên laptop, linh kiện nào thường KHÔNG tự thay được?', chon: ['CPU', 'Ổ SSD M.2', 'RAM có khe cắm'], dung: 0,
      giai: 'CPU laptop thường được hàn chết lên bo mạch chủ. SSD M.2 và RAM có khe cắm thì tháo ra thay được.' },
  ];
  function cham(i, chon) {
    const c = CAU[i];
    if (!c) return null;
    return { dung: Number(chon) === c.dung, giai: c.giai, dapAn: c.chon[c.dung] };
  }

  // Nắp hông: trượt về phía sau cho rời ngàm, rồi nhấc ra và mờ đi. Trả { x, z, ry, mo } ở vị trí cuộn f
  function napHong(f) {
    const u = lech('nap', f).u, a = keo(u / 0.35, 0, 1), b = keo((u - 0.35) / 0.65, 0, 1);
    return { x: -70 * a, z: 420 * b, ry: -24 * b, mo: 1 - b };
  }
  // Máy đang bật ở đoạn nào: tắt trước khi mở nắp (an toàn điện), bật lại khi theo dõi phím A
  const coDien = (f) => { const x = Number(f) || 0; return x < 1.35 || x >= 9.4; };
  // Ruột máy có cần vẽ không: thân máy khi nắp đã hé, laptop khi các tầng đã tách; ở chặng xa thì thôi
  function thayRuot(ten, f) {
    const x = Number(f) || 0;
    if (ten === 'lt-dong') return !thayRuot('lt', x);
    return ten === 'lt' ? x > 12.45 && x < 15 : (x > 1.3 && x < 7.7) || (x > 9.3 && x < 12.75) || x > 14.3;
  }
  // Chữ em gõ vào cửa sổ soạn thảo: giữ tối đa 12 ký tự cuối; chỉ nhận ký tự in được
  function goChu(cu, phim) {
    const s = [...String(cu || '')];
    if (phim === 'Backspace') return s.slice(0, -1).join('');
    if ([...String(phim || '')].length !== 1) return s.join('');
    return s.concat(phim).slice(-12).join('');
  }

  const API = { CHUONG, DONG, DUONG, CAU, lech, hien, duong, cham, napHong, coDien, thayRuot, goChu };
  global.EduKhamPha = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
