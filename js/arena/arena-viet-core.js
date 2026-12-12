/* ============================================================
   js/arena/arena-viet-core.js — chủ đề Việt Nam của Đấu trường: lễ, hội, lịch sử. Dữ liệu + lịch âm, hàm thuần (chạy được
   trong Node để kiểm thử). Tranh ở arena-viet-art.js, giao diện ở arena-viet.js. Không mạng, 0 Firebase.
     THEMES            danh sách chủ đề; `from`/`to`/`main` là dương lịch 'MM-DD', `days` là nhiều đợt trong năm,
                       `lunar` là [[tháng,ngày] từ, đến, chính ngày]; `quiz` là [câu hỏi, 3 phương án, vị trí đúng], trả lời được nhờ đọc `fact`
     lunarOf(date)     dương → âm lịch Việt Nam { d, m, y, leap } (thuật toán Hồ Ngọc Đức, múi giờ 7)
     themeOn(date)     chủ đề của ngày đó, không trúng dịp nào → 'lang' (Làng quê)
     pick(pref, date)  pref: 'auto' hoặc id chủ đề em/thầy cô tự chọn
     eventOn(date)     dịp đang diễn ra { id, key, main, left } hoặc null (key riêng từng năm, dùng cho sổ tem)
     upcoming(date)    các dịp sẽ tới trong 12 tháng, theo thứ tự ngày
     addStamp / answerQuiz   luật sổ tem và câu đố trên hồ sơ của em (arena.js lưu ở localStorage)
   Nội dung lịch sử trong `fact` hiện cho học sinh đọc: sửa thì phải tra lại nguồn.
   ============================================================ */
(function (global) {
  'use strict';

  const GROUPS = { le: 'Lễ, Tết', nam: 'Trong năm học', hoi: 'Hội làng, hội vùng', su: 'Lịch sử Việt Nam' };
  const THEMES = [
    { id: 'lang', group: 'hoi', name: 'Làng quê', when: 'Quanh năm',
      fact: 'Đình làng là nơi dân làng bàn việc chung và mở hội mỗi năm.',
      quiz: ['Đình làng dùng để làm gì?', ['Bàn việc chung và mở hội', 'Cất thóc của làng', 'Dạy võ cho trai làng'], 0] },
    { id: 'tet', group: 'le', name: 'Tết Nguyên đán', when: '23 tháng Chạp đến mùng 10 tháng Giêng', lunar: [[12, 23], [1, 10], [1, 1]],
      fact: 'Chuyện kể Lang Liêu gói bánh chưng, bánh giầy dâng vua Hùng. Từ đó ngày Tết nhà nào cũng có bánh chưng.',
      quiz: ['Trong chuyện kể, ai gói bánh chưng, bánh giầy dâng vua Hùng?', ['Thạch Sanh', 'Lang Liêu', 'Mai An Tiêm'], 1] },
    { id: 'trungthu', group: 'le', name: 'Tết Trung thu', when: 'Rằm tháng Tám âm lịch', lunar: [[8, 5], [8, 16], [8, 15]],
      fact: 'Đêm rằm tháng Tám, trẻ em rước đèn ông sao, xem múa lân và phá cỗ trông trăng.',
      quiz: ['Tết Trung thu vào ngày nào theo âm lịch?', ['Rằm tháng Giêng', 'Rằm tháng Bảy', 'Rằm tháng Tám'], 2] },
    { id: 'quockhanh', group: 'le', name: 'Quốc khánh', when: 'Ngày 2 tháng 9', from: '08-28', to: '09-04', main: '09-02',
      fact: 'Ngày 2/9/1945, tại Quảng trường Ba Đình, Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập.',
      quiz: ['Bác Hồ đọc Tuyên ngôn Độc lập ở đâu?', ['Quảng trường Ba Đình', 'Bến Nhà Rồng', 'Văn Miếu'], 0] },
    { id: 'nhagiao', group: 'le', name: 'Ngày Nhà giáo Việt Nam', when: 'Ngày 20 tháng 11', from: '11-10', to: '11-21', main: '11-20',
      fact: 'Quốc Tử Giám lập năm 1076, nằm trong khu Văn Miếu ở Hà Nội, được coi là trường đại học đầu tiên của nước ta.',
      quiz: ['Quốc Tử Giám lập năm nào?', ['Năm 938', 'Năm 1076', 'Năm 1789'], 1] },
    { id: 'hungvuong', group: 'le', name: 'Giỗ Tổ Hùng Vương', when: 'Mùng 10 tháng 3 âm lịch', lunar: [[3, 5], [3, 11], [3, 10]],
      fact: 'Tín ngưỡng thờ cúng Hùng Vương ở Phú Thọ được UNESCO ghi danh năm 2012.',
      quiz: ['Giỗ Tổ Hùng Vương vào ngày nào theo âm lịch?', ['Mùng 10 tháng 3', 'Mùng 5 tháng 5', 'Mùng 9 tháng 4'], 0] },
    { id: 'giong', group: 'hoi', name: 'Hội Gióng', when: 'Mùng 9 tháng 4 âm lịch', lunar: [[4, 6], [4, 10], [4, 9]],
      fact: 'Thánh Gióng cưỡi ngựa sắt, nhổ tre đánh giặc Ân. Hội Gióng được UNESCO ghi danh năm 2010.',
      quiz: ['Thánh Gióng nhổ cây gì để đánh giặc?', ['Cây đa', 'Cây cau', 'Cây tre'], 2] },
    { id: 'ghengo', group: 'hoi', name: 'Hội đua ghe ngo', when: 'Rằm tháng Mười âm lịch', lunar: [[10, 12], [10, 16], [10, 15]],
      fact: 'Đua ghe ngo có trong lễ Ok Om Bok của đồng bào Khmer Nam Bộ, lễ cúng trăng cảm ơn mùa màng.',
      quiz: ['Đua ghe ngo là nét văn hoá của đồng bào nào?', ['Khmer Nam Bộ', 'Tày ở Cao Bằng', 'Thái ở Điện Biên'], 0] },
    { id: 'haibatrung', group: 'su', name: 'Khởi nghĩa Hai Bà Trưng', when: 'Mùa xuân năm 40', lunar: [[2, 3], [2, 7], [2, 6]],
      fact: 'Mùa xuân năm 40, Hai Bà Trưng dựng cờ khởi nghĩa ở Hát Môn, đánh đuổi quân Đông Hán.',
      quiz: ['Hai Bà Trưng dựng cờ khởi nghĩa ở đâu?', ['Đống Đa', 'Hát Môn', 'Điện Biên'], 1] },
    { id: 'bachdang', group: 'su', name: 'Chiến thắng Bạch Đằng', when: 'Năm 938',
      fact: 'Năm 938, Ngô Quyền cho đóng cọc gỗ dưới lòng sông Bạch Đằng, chờ nước rút thì phản công.',
      quiz: ['Ngô Quyền cho đóng gì dưới lòng sông Bạch Đằng?', ['Cọc gỗ', 'Lưới sắt', 'Đá tảng'], 0] },
    { id: 'dongda', group: 'su', name: 'Ngọc Hồi, Đống Đa', when: 'Mùng 5 Tết Kỷ Dậu 1789', lunar: [[1, 4], [1, 5], [1, 5]],
      fact: 'Mùng 5 Tết Kỷ Dậu 1789, vua Quang Trung chỉ huy trận Ngọc Hồi, Đống Đa, đánh tan quân Thanh.',
      quiz: ['Ai chỉ huy trận Ngọc Hồi, Đống Đa?', ['Ngô Quyền', 'Lê Lợi', 'Vua Quang Trung'], 2] },
    { id: 'dienbien', group: 'su', name: 'Điện Biên Phủ', when: 'Ngày 7 tháng 5 năm 1954', from: '05-04', to: '05-09', main: '05-07',
      fact: 'Dân công dùng xe đạp thồ chở gạo ra mặt trận. Chiều 7/5/1954, chiến dịch Điện Biên Phủ toàn thắng.',
      quiz: ['Dân công chở gạo ra mặt trận Điện Biên bằng gì?', ['Xe đạp thồ', 'Tàu hoả', 'Voi'], 0] },
    { id: 'thongnhat', group: 'su', name: 'Ngày Thống nhất', when: 'Ngày 30 tháng 4 năm 1975', from: '04-26', to: '05-02', main: '04-30',
      fact: 'Trưa 30/4/1975, cờ giải phóng bay trên nóc Dinh Độc Lập. Hai miền Nam Bắc sum họp một nhà.',
      quiz: ['Trưa 30/4/1975, cờ giải phóng bay trên nóc toà nhà nào?', ['Cột cờ Hà Nội', 'Dinh Độc Lập', 'Ngọ Môn'], 1] },
    { id: 'quandoi', group: 'su', name: 'Ngày Quân đội Nhân dân', when: 'Ngày 22 tháng 12', from: '12-16', to: '12-23', main: '12-22',
      fact: 'Ngày 22/12/1944, Đội Việt Nam Tuyên truyền Giải phóng quân thành lập, có 34 chiến sĩ.',
      quiz: ['Đội Việt Nam Tuyên truyền Giải phóng quân lúc thành lập có bao nhiêu chiến sĩ?', ['12', '34', '100'], 1] },
    { id: 'biendao', group: 'su', name: 'Biển đảo quê hương', when: 'Đầu tháng 6', from: '06-01', to: '06-08', main: '06-08',
      fact: 'Hoàng Sa và Trường Sa là của Việt Nam. Hoàng Sa thuộc Đà Nẵng, Trường Sa thuộc Khánh Hoà.',
      quiz: ['Quần đảo Trường Sa thuộc tỉnh nào?', ['Khánh Hoà', 'Quảng Ninh', 'Cà Mau'], 0] },
    { id: 'nammoi', group: 'nam', name: 'Năm mới dương lịch', when: 'Ngày 1 tháng 1', from: '12-30', to: '01-03', main: '01-01',
      fact: 'Tháp Rùa đứng giữa Hồ Gươm ở Hà Nội. Đêm giao thừa, nhiều người ra hồ đón năm mới.',
      quiz: ['Tháp Rùa đứng giữa hồ nào?', ['Hồ Tây', 'Hồ Gươm', 'Hồ Ba Bể'], 1] },
    { id: 'phunu', group: 'nam', name: 'Ngày của bà, của mẹ', when: 'Ngày 8 tháng 3 và 20 tháng 10', days: [['03-05', '03-09', '03-08'], ['10-16', '10-21', '10-20']],
      fact: 'Ngày 20/10/1930, Hội Phụ nữ phản đế Việt Nam thành lập. Từ đó 20/10 là Ngày Phụ nữ Việt Nam.',
      quiz: ['Ngày Phụ nữ Việt Nam là ngày nào?', ['8 tháng 3', '1 tháng 6', '20 tháng 10'], 2] },
    { id: 'doan', group: 'nam', name: 'Ngày thành lập Đoàn', when: 'Ngày 26 tháng 3', from: '03-22', to: '03-28', main: '03-26',
      fact: 'Đoàn Thanh niên Cộng sản Hồ Chí Minh thành lập ngày 26/3/1931. Dịp này nhiều trường tổ chức hội trại.',
      quiz: ['Đoàn Thanh niên thành lập năm nào?', ['1931', '1945', '1954'], 0] },
    { id: 'sach', group: 'nam', name: 'Ngày Sách và Văn hoá đọc', when: 'Ngày 21 tháng 4', from: '04-17', to: '04-23', main: '04-21',
      fact: 'Từ năm 2022, ngày 21 tháng 4 hằng năm là Ngày Sách và Văn hoá đọc Việt Nam.',
      quiz: ['Ngày Sách và Văn hoá đọc Việt Nam là ngày nào?', ['21 tháng 4', '5 tháng 9', '20 tháng 11'], 0] },
    { id: 'doi', group: 'nam', name: 'Ngày thành lập Đội', when: 'Ngày 15 tháng 5', from: '05-12', to: '05-16', main: '05-15',
      fact: 'Đội Thiếu niên Tiền phong thành lập ngày 15/5/1941 ở Cao Bằng. Anh Kim Đồng là đội trưởng đầu tiên.',
      quiz: ['Ai là đội trưởng đầu tiên của Đội?', ['Võ Thị Sáu', 'Kim Đồng', 'Lê Văn Tám'], 1] },
    { id: 'sinhnhatbac', group: 'nam', name: 'Sinh nhật Bác Hồ', when: 'Ngày 19 tháng 5', from: '05-17', to: '05-21', main: '05-19',
      fact: 'Bác Hồ sinh ngày 19/5/1890 ở Nghệ An. Tại Hà Nội, Bác từng ở và làm việc trong ngôi nhà sàn gỗ bên ao cá.',
      quiz: ['Ở Hà Nội, ngôi nhà gỗ bên ao cá của Bác là nhà gì?', ['Nhà tranh', 'Nhà sàn', 'Nhà bè'], 1] },
    { id: 'thieunhi', group: 'nam', name: 'Quốc tế Thiếu nhi', when: 'Ngày 1 tháng 6', from: '05-30', to: '06-04', main: '06-01',
      fact: 'Năm 1990, Việt Nam là nước đầu tiên ở châu Á phê chuẩn Công ước của Liên Hợp Quốc về Quyền trẻ em.',
      quiz: ['Việt Nam phê chuẩn Công ước về Quyền trẻ em năm nào?', ['1975', '1990', '2010'], 1] },
    { id: 'he', group: 'nam', name: 'Nghỉ hè', when: 'Từ giữa tháng 6 đến cuối tháng 8', from: '06-12', to: '08-25',
      fact: 'Bờ biển nước ta dài hơn 3.260 km, từ Móng Cái tới Hà Tiên.',
      quiz: ['Bờ biển nước ta dài khoảng bao nhiêu?', ['326 km', '1.000 km', '3.260 km'], 2] },
    { id: 'khaigiang', group: 'nam', name: 'Khai giảng', when: 'Ngày 5 tháng 9', from: '09-03', to: '09-09', main: '09-05',
      fact: 'Tháng 9 năm 1945, Bác Hồ gửi thư cho học sinh cả nước nhân ngày khai trường đầu tiên của nước Việt Nam mới.',
      quiz: ['Bác Hồ gửi thư cho học sinh nhân ngày khai trường năm nào?', ['1930', '1945', '1975'], 1] },
    { id: 'chuyendoiso', group: 'nam', name: 'Ngày Chuyển đổi số', when: 'Ngày 10 tháng 10', from: '10-07', to: '10-13', main: '10-10',
      fact: 'Từ năm 2022, ngày 10 tháng 10 là Ngày Chuyển đổi số quốc gia. Học IC3 cũng là góp một phần.',
      quiz: ['Ngày Chuyển đổi số quốc gia là ngày nào?', ['10 tháng 10', '2 tháng 9', '22 tháng 12'], 0] },
    { id: 'giangsinh', group: 'nam', name: 'Giáng sinh', when: 'Ngày 24 và 25 tháng 12', from: '12-24', to: '12-27', main: '12-25',
      fact: 'Nhà thờ Đức Bà ở Thành phố Hồ Chí Minh khánh thành năm 1880, tường xây bằng gạch đỏ để trần.',
      quiz: ['Tường nhà thờ Đức Bà xây bằng gì?', ['Gạch đỏ', 'Đá ong', 'Gỗ lim'], 0] },
  ];
  const byId = (id) => THEMES.find((t) => t.id === id) || null;

  // ── Lịch âm (Hồ Ngọc Đức) ──
  const INT = Math.floor, PI = Math.PI, TZ = 7;
  function jdn(dd, mm, yy) {
    const a = INT((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3;
    return dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  }
  function newMoonDay(k) {
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
    let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return INT(Jd1 + C1 - dt + 0.5 + TZ / 24);
  }
  function sunSector(dayNumber) {
    const T = (dayNumber - 0.5 - TZ / 24 - 2451545.0) / 36525, T2 = T * T, dr = PI / 180;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    let L = (L0 + DL) * dr;
    L -= PI * 2 * INT(L / (PI * 2));
    return INT((L / PI) * 6);
  }
  function month11(yy) {
    const off = jdn(31, 12, yy) - 2415021, k = INT(off / 29.530588853);
    const nm = newMoonDay(k);
    return sunSector(nm) >= 9 ? newMoonDay(k - 1) : nm;
  }
  function leapOffset(a11) {
    const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last = 0, i = 1, arc = sunSector(newMoonDay(k + i));
    do { last = arc; i++; arc = sunSector(newMoonDay(k + i)); } while (arc !== last && i < 14);
    return i - 1;
  }
  function lunarOf(date) {
    const dd = date.getDate(), mm = date.getMonth() + 1, yy = date.getFullYear();
    const day = jdn(dd, mm, yy), k = INT((day - 2415021.076998695) / 29.530588853);
    let start = newMoonDay(k + 1);
    if (start > day) start = newMoonDay(k);
    let a11 = month11(yy), b11 = a11, y;
    if (a11 >= start) { y = yy; a11 = month11(yy - 1); } else { y = yy + 1; b11 = month11(yy + 1); }
    const diff = INT((start - a11) / 29);
    let leap = false, m = diff + 11;
    if (b11 - a11 > 365) {
      const lp = leapOffset(a11);
      if (diff >= lp) { m = diff + 10; if (diff === lp) leap = true; }
    }
    if (m > 12) m -= 12;
    if (m >= 11 && diff < 4) y -= 1;
    return { d: day - start + 1, m, y, leap };
  }

  // ── Chủ đề theo ngày ──
  const md = (d) => String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const num = (p) => p[0] * 100 + p[1];
  const between = (x, a, b) => (a <= b ? x >= a && x <= b : x >= a || x <= b);
  function active(t, date, lu) {
    if (t.from) return between(md(date), t.from, t.to);
    if (t.days) return t.days.some((x) => between(md(date), x[0], x[1]));
    if (!t.lunar || lu.leap) return false;
    return between(lu.m * 100 + lu.d, num(t.lunar[0]), num(t.lunar[1]));
  }
  const isMain = (t, date, lu) => (t.main ? md(date) === t.main : t.days ? t.days.some((x) => md(date) === x[2]) : !!t.lunar && !lu.leap && lu.m === t.lunar[2][0] && lu.d === t.lunar[2][1]);
  const shift = (date, k) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + k);
  /** Chính ngày gần `date` nhất (trong 20 ngày trước/sau) { date, off }; dịp dài không có chính ngày (Nghỉ hè) → null. */
  function mainNear(t, date) {
    if (!t.main && !t.days && !t.lunar) return null;
    for (let k = 0; k <= 20; k++) for (const s of k ? [k, -k] : [0]) {
      const d = shift(date, s);
      if (isMain(t, d, t.lunar ? lunarOf(d) : null)) return { date: d, off: s };
    }
    return null;
  }
  /** Hai dịp chồng ngày (Giỗ Tổ và 30/4, Tết và Đống Đa): lấy dịp có chính ngày gần hôm nay nhất. */
  function themeOn(date) {
    const now = date || new Date(), lu = lunarOf(now);
    const on = THEMES.filter((t) => active(t, now, lu));
    if (!on.length) return byId('lang');
    const far = (t) => { const m = mainNear(t, now); return m ? Math.abs(m.off) : 99; };
    return on.map((t) => [far(t), t]).sort((a, b) => a[0] - b[0])[0][1];
  }
  const pick = (pref, date) => (pref && pref !== 'auto' && byId(pref)) || themeOn(date);

  // ── Lịch sự kiện ──
  const iso = (d) => d.getFullYear() + '-' + md(d);
  const isEvent = (t) => !!(t.from || t.days || t.lunar);
  function eventOf(t, date) {
    const m = mainNear(t, date);
    return { id: t.id, key: t.id + '|' + (m ? iso(m.date) : date.getFullYear()), main: m ? m.date : null };
  }
  function eventOn(date) {
    const now = date || new Date(), t = themeOn(now);
    if (!isEvent(t)) return null;
    const e = eventOf(t, now);
    e.left = 0; // còn mấy ngày nữa thì hết dịp (0: hôm nay là ngày cuối)
    while (e.left < 100 && themeOn(shift(now, e.left + 1)).id === t.id) e.left++;
    return e;
  }
  /** Các dịp sắp tới { id, key, main, start, days }. days: còn mấy ngày tới ngày đầu. n: lấy tối đa n dịp. */
  function upcoming(date, n) {
    const now = date || new Date(), cur = eventOn(now), seen = new Set(cur ? [cur.key] : []), out = [];
    for (let k = 1; k <= 366 && out.length < (n || 99); k++) {
      const d = shift(now, k), t = themeOn(d);
      if (!isEvent(t)) continue;
      const e = eventOf(t, d);
      if (seen.has(e.key)) continue;
      seen.add(e.key);
      out.push(Object.assign(e, { start: d, days: k }));
    }
    return out;
  }

  // ── Sổ tem: mỗi dịp mỗi năm 1 tem, trả lời đúng đủ số câu trong dịp đó thì nhận ──
  const STAMP_GOAL = 20, STAMP_XU = 20, QUIZ_XU = 5;
  const stampOf = (profile, key) => { const v = profile && profile.tem && profile.tem[key]; return v && typeof v === 'object' ? { c: Number(v.c) || 0, d: v.d || '' } : { c: 0, d: '' }; };
  /** Cộng câu đúng vào tem của dịp đang diễn ra. Trả { e, c, done, fresh } hoặc null khi không có dịp nào. */
  function addStamp(profile, correct, date) {
    const now = date || new Date(), e = eventOn(now);
    if (!e) return null;
    const s = stampOf(profile, e.key), was = !!s.d;
    if (!was) {
      s.c = Math.min(STAMP_GOAL, s.c + Math.max(0, Math.floor(correct) || 0));
      if (s.c >= STAMP_GOAL) { s.d = iso(now); profile.coins = (profile.coins || 0) + STAMP_XU; }
      if (!profile.tem || typeof profile.tem !== 'object') profile.tem = {};
      profile.tem[e.key] = s;
    }
    return { e, c: s.c, done: !!s.d, fresh: !was && !!s.d };
  }
  /** Tem đã có của 1 chủ đề, mới nhất trước: ['2026-09-25', ...]. */
  const stampsFor = (profile, id) => Object.keys((profile && profile.tem) || {}).filter((k) => k.split('|')[0] === id && stampOf(profile, k).d).map((k) => stampOf(profile, k).d).sort().reverse();
  /** Câu đố của cảnh: mỗi cảnh được xu 1 lần; sai thì hôm sau thử lại. state: '' | 'ok' | 'wait'. */
  function quizState(profile, id, day) { const v = ((profile && profile.doVui) || {})[id]; return v === 1 ? 'ok' : v && v === day ? 'wait' : ''; }
  function answerQuiz(profile, id, k, day) {
    const t = byId(id);
    if (!t || !t.quiz || quizState(profile, id, day)) return null;
    const ok = k === t.quiz[2];
    if (!profile.doVui || typeof profile.doVui !== 'object') profile.doVui = {};
    profile.doVui[id] = ok ? 1 : day;
    if (ok) profile.coins = (profile.coins || 0) + QUIZ_XU;
    return { ok };
  }

  const api = { STAMP_GOAL, STAMP_XU, QUIZ_XU, isEvent, eventOn, upcoming, stampOf, addStamp, stampsFor, quizState, answerQuiz, iso, GROUPS, THEMES, byId, lunarOf, themeOn, pick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.EduArenaVietCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
