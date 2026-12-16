/* ============================================================
   js/season-core.js — mùa, buổi, thời tiết, ngày lễ của trường (THUẦN: không DOM, không mạng).
   Dùng chung cho tranh Sân trường (js/arena/arena-mua-art.js) và trang chủ (js/arena/arena-entry.js).

     EduSeason.canh(date?)      → { mua, buoi, troi, dip, ten }   cảnh của lúc này
       mua : 'xuan' | 'he' | 'thu' | 'dong'          theo tháng dương lịch (khí hậu miền Bắc, quen với sách giáo khoa)
       buoi: 'sang' | 'trua' | 'chieu' | 'toi'       theo giờ máy
       troi: 'nang' | 'may' | 'mua' | 'phun' | 'gio'  thời tiết THEO MÙA: mỗi ngày một kiểu, cả lớp cùng thấy giống nhau.
             KHÔNG gọi dịch vụ thời tiết (không tốn quota, chạy khi mất mạng, không lấy vị trí học sinh).
       dip : 'tet' | 'khaigiang' | 'trungthu' | 'nhagiao' | 'he' | ''   dịp của trường đang tới gần
       ten : chữ ngắn để hiện ("Mùa thu · Buổi chiều · Nắng nhẹ")
     EduSeason.tuUrl(search, date?)  đọc ?canh=thu,toi,mua (xem trước / kiểm thử), thiếu phần nào thì lấy theo ngày giờ
   ============================================================ */
(function (global) {
  'use strict';

  const MUA = { xuan: 'Mùa xuân', he: 'Mùa hè', thu: 'Mùa thu', dong: 'Mùa đông' };
  const BUOI = { sang: 'Buổi sáng', trua: 'Buổi trưa', chieu: 'Buổi chiều', toi: 'Buổi tối' };
  const TROI = { nang: 'Nắng nhẹ', may: 'Nhiều mây', mua: 'Mưa rào', phun: 'Mưa phùn', gio: 'Gió heo may' };
  const DIP = { tet: 'Tết Nguyên đán', khaigiang: 'Khai giảng', trungthu: 'Tết Trung thu', nhagiao: 'Ngày Nhà giáo 20/11', he: 'Nghỉ hè' };

  // Mùng 1 Tết và Rằm tháng Tám (dương lịch) — bảng tra, khỏi tính âm lịch.
  const TET = { 2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11] };
  const RAM8 = { 2025: [10, 6], 2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12], 2031: [10, 1], 2032: [9, 19] };

  const ngayOf = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;
  const soNgay = (dt) => ngayOf(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());

  function muaOf(dt) {
    const m = dt.getMonth() + 1;
    return m >= 2 && m <= 4 ? 'xuan' : m >= 5 && m <= 7 ? 'he' : m >= 8 && m <= 10 ? 'thu' : 'dong';
  }
  function buoiOf(dt) {
    const h = dt.getHours() + dt.getMinutes() / 60;
    return h >= 5 && h < 10.5 ? 'sang' : h >= 10.5 && h < 13.5 ? 'trua' : h >= 13.5 && h < 18 ? 'chieu' : 'toi';
  }
  /** Số giả ngẫu nhiên 0..1 theo ngày: cùng ngày thì mọi máy ra cùng kết quả. */
  function hat(n) { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; }
  const BANG = { // [kiểu, tỉ lệ] theo mùa: xuân hay mưa phùn, hè mưa rào, thu gió heo may, đông nhiều mây
    xuan: [['phun', .3], ['may', .25], ['nang', .45]],
    he: [['mua', .3], ['may', .15], ['nang', .55]],
    thu: [['gio', .3], ['mua', .1], ['nang', .6]],
    dong: [['may', .4], ['phun', .2], ['nang', .4]],
  };
  function troiOf(dt, mua) {
    let r = hat(soNgay(dt)), k = 0;
    for (const [kieu, ti] of BANG[mua]) { k += ti; if (r < k) return kieu; }
    return 'nang';
  }
  function dipOf(dt) {
    const y = dt.getFullYear(), n = soNgay(dt), gan = (md, truoc, sau) => md && n >= ngayOf(y, md[0], md[1]) - truoc && n <= ngayOf(y, md[0], md[1]) + sau;
    if (gan(TET[y], 14, 7) || gan(TET[y + 1], 14, 7)) return 'tet';
    if (gan(RAM8[y], 10, 2)) return 'trungthu';
    if (gan([9, 5], 7, 3)) return 'khaigiang';
    if (gan([11, 20], 7, 1)) return 'nhagiao';
    const m = dt.getMonth() + 1;
    if ((m === 6 && dt.getDate() >= 1) || m === 7) return 'he';
    return '';
  }
  function ghep(c) {
    const troi = c.buoi === 'toi' && c.troi === 'nang' ? 'Trời quang' : TROI[c.troi]; // tối thì không có nắng
    return Object.assign(c, { ten: [MUA[c.mua], BUOI[c.buoi], troi].join(' · ') + (c.dip ? ' · ' + DIP[c.dip] : '') });
  }
  function canh(date) {
    const dt = date instanceof Date && !isNaN(date) ? date : new Date();
    const mua = muaOf(dt);
    return ghep({ mua, buoi: buoiOf(dt), troi: troiOf(dt, mua), dip: dipOf(dt) });
  }
  /** ?canh=thu,toi,mua,trungthu — phần nào có thì đè, thứ tự tuỳ ý. */
  function tuUrl(search, date) {
    const c = canh(date), q = String(search || '').match(/[?&]canh=([^&#]*)/);
    if (!q) return c;
    decodeURIComponent(q[1]).split(',').map((s) => s.trim()).forEach((v) => {
      if (MUA[v]) c.mua = v; else if (BUOI[v]) c.buoi = v; else if (TROI[v]) c.troi = v; else if (DIP[v] || v === 'khong') c.dip = v === 'khong' ? '' : v;
      if (SU_KIEN_ID[v]) c.sk = v; // ?canh=giangsinh — xem trước trang trí của một sự kiện (lich() ở dưới)
    });
    return ghep(c);
  }
  /** Lời chào ngắn theo buổi + thời tiết (trang chủ, thầy cô trong sân). */
  function loiChao(c) {
    const chao = { sang: 'Chào buổi sáng', trua: 'Chào buổi trưa', chieu: 'Chào buổi chiều', toi: 'Chào buổi tối' }[c.buoi];
    const them = c.dip === 'tet' ? 'Sắp Tết rồi, ôn bài đều tay nhé.' : c.dip === 'trungthu' ? 'Trung thu tới, học xong rồi rước đèn nhé.'
      : c.dip === 'khaigiang' ? 'Năm học mới, mình bắt đầu từ bài dễ trước.' : c.dip === 'nhagiao' ? 'Tuần lễ tri ân thầy cô.'
        : c.troi === 'mua' ? 'Trời mưa, em nhớ mang áo mưa.' : c.troi === 'phun' ? 'Trời mưa phùn, đường trơn, em đi cẩn thận.'
          : c.troi === 'gio' ? 'Gió heo may về, trời mát dễ học.' : c.mua === 'dong' && c.buoi !== 'trua' ? 'Trời lạnh, em mặc thêm áo ấm.'
            : c.mua === 'he' && c.buoi === 'trua' ? 'Trưa nắng, em uống đủ nước.' : c.buoi === 'toi' ? 'Ôn một bài ngắn rồi nghỉ sớm nhé.' : 'Hôm nay mình ôn một bài nhé.';
    return chao + '. ' + them;
  }

  // ── Lịch sự kiện cả năm của trường (16/12/2026) — trang chủ hiện "đang diễn ra" / "sắp tới · còn N ngày",
  //    tranh Sân trường + nền trang đổi theo sự kiện. Ngày âm lịch tra bảng TET / RAM8 ở trên.
  //    truoc/sau: số ngày trước/sau ngày lễ vẫn tính là "đang vào dịp" (trang trí). viec: mục tiêu học nhỏ trước ngày lễ.
  const SU_KIEN = [
    { id: 'tetduong', ten: 'Năm mới', md: () => [1, 1], truoc: 6, sau: 2, loi: 'Năm mới, mục tiêu mới: mỗi ngày một bài nhé.' },
    { id: 'tet', ten: 'Tết Nguyên đán', md: (y) => TET[y], truoc: 21, sau: 6, loi: 'Ôn đều trước Tết, nghỉ Tết thật vui.' },
    { id: 'phunu', ten: 'Quốc tế Phụ nữ 8/3', md: () => [3, 8], truoc: 5, sau: 0, loi: 'Chuẩn bị một lời chúc thật hay tặng mẹ và cô.' },
    { id: 'doan', ten: 'Ngày thành lập Đoàn 26/3', md: () => [3, 26], truoc: 4, sau: 0, loi: 'Tháng Ba sôi nổi, mình ôn bài thật nhiệt.' },
    { id: 'thongnhat', ten: 'Ngày Thống nhất 30/4', md: () => [4, 30], truoc: 6, sau: 1, loi: 'Sắp nghỉ lễ dài: ôn trước cho nhẹ đầu.' },
    { id: 'bacho', ten: 'Sinh nhật Bác Hồ 19/5', md: () => [5, 19], truoc: 4, sau: 0, loi: 'Cuối năm học rồi, ôn lại các bài còn yếu.' },
    { id: 'thieunhi', ten: 'Quốc tế Thiếu nhi 1/6', md: () => [6, 1], truoc: 10, sau: 1, loi: 'Ngày của em sắp tới, làm thêm một bài lấy điểm cao nhé.' },
    { id: 'quockhanh', ten: 'Quốc khánh 2/9', md: () => [9, 2], truoc: 5, sau: 0, loi: 'Cờ đỏ sao vàng khắp sân, năm học mới sắp bắt đầu.' },
    { id: 'khaigiang', ten: 'Khai giảng năm học mới', md: () => [9, 5], truoc: 2, sau: 4, loi: 'Năm học mới, mình bắt đầu từ bài dễ trước.' },
    { id: 'trungthu', ten: 'Tết Trung thu', md: (y) => RAM8[y], truoc: 14, sau: 1, loi: 'Học xong rồi rước đèn nhé.' },
    { id: 'phunuvn', ten: 'Phụ nữ Việt Nam 20/10', md: () => [10, 20], truoc: 5, sau: 0, loi: 'Học thật chăm, làm quà tặng mẹ và cô.' },
    { id: 'nhagiao', ten: 'Ngày Nhà giáo 20/11', md: () => [11, 20], truoc: 10, sau: 0, loi: 'Điểm tốt là món quà đẹp nhất tặng thầy cô.' },
    { id: 'giangsinh', ten: 'Giáng sinh', md: () => [12, 25], truoc: 14, sau: 1, loi: 'Mỗi ngày một bài, tới Giáng sinh là đủ quà.' },
  ];
  const SU_KIEN_ID = SU_KIEN.reduce((o, s) => (o[s.id] = s, o), { he: { id: 'he', ten: 'Hè vui', loi: 'Hè rồi! Mỗi tuần ôn một bài cho khỏi quên.' } });

  /** Sự kiện quanh ngày dt:
   *   { nay: {id, ten, loi, con} | null   — đang vào dịp (con = số ngày tới ngày lễ; 0 = hôm nay, âm = vừa qua),
   *     toi: {id, ten, loi, con, ngay}     — sự kiện kế tiếp (ngày lễ từ hôm nay trở đi), luôn có }
   *  Hè (1/6 sau Thiếu nhi → hết tháng 8, chưa vào dịp nào): nay = Hè vui. */
  function lich(date) {
    const dt = date instanceof Date && !isNaN(date) ? date : new Date();
    const n = soNgay(dt), y = dt.getFullYear();
    const all = [];
    [y - 1, y, y + 1].forEach((yy) => SU_KIEN.forEach((s) => {
      const md = s.md(yy);
      if (md) all.push({ s, d: ngayOf(yy, md[0], md[1]), ngay: new Date(yy, md[0] - 1, md[1]) });
    }));
    const pick = (x) => ({ id: x.s.id, ten: x.s.ten, loi: x.s.loi, con: x.d - n, ngay: x.ngay });
    const dang = all.filter((x) => n >= x.d - x.s.truoc && n <= x.d + x.s.sau)
      .sort((a, b) => (a.d < n) - (b.d < n) || Math.abs(a.d - n) - Math.abs(b.d - n)); // ưu tiên dịp sắp tới/hôm nay, rồi gần nhất
    const toi = all.filter((x) => x.d >= n).sort((a, b) => a.d - b.d)[0];
    let nay = dang.length ? pick(dang[0]) : null;
    const m = dt.getMonth() + 1;
    if (!nay && (m === 6 || m === 7 || m === 8)) nay = Object.assign({ con: null, ngay: null }, SU_KIEN_ID.he, { id: 'he' });
    return { nay, toi: toi ? pick(toi) : null };
  }
  /** ?ngay=2027-02-01 — xem trước trang chủ vào một ngày khác (giáo viên, kiểm thử). Không có/sai → null. */
  function ngayTuUrl(search) {
    const q = String(search || '').match(/[?&]ngay=(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!q) return null;
    const dt = new Date(+q[1], +q[2] - 1, +q[3], 9);
    return isNaN(dt) || dt.getMonth() !== +q[2] - 1 ? null : dt;
  }

  const api = { canh, tuUrl, loiChao, muaOf, buoiOf, troiOf, dipOf, lich, ngayTuUrl, SU_KIEN: SU_KIEN_ID, MUA, BUOI, TROI, DIP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.EduSeason = api;
})(typeof window !== 'undefined' ? window : globalThis);
