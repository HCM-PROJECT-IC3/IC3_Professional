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

  const api = { canh, tuUrl, loiChao, muaOf, buoiOf, troiOf, dipOf, MUA, BUOI, TROI, DIP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.EduSeason = api;
})(typeof window !== 'undefined' ? window : globalThis);
