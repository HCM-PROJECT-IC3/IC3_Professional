/* ============================================================
   js/arena/arena-ban-core.js — nhân vật học sinh của em: đồ trong tủ, giá xu, luật mua và mặc, chuỗi gửi qua phòng.
   Hàm thuần, chạy được trong Node. Tranh ở arena-ban-art.js, giao diện ở arena-san.js. 0 mạng, 0 Firebase.
     KHO               6 ngăn đồ; mỗi món [mã, tên, giá xu], giá 0 là có sẵn
     norm(look)        nhận đối tượng hoặc chuỗi 'a.b.c.d.e.f', trả bộ đồ hợp lệ (món lạ thay bằng món đầu ngăn)
     pack(look)        chuỗi ngắn để gửi qua phòng
     ofName(tên)       bộ đồ mặc định cố định theo tên, chỉ gồm món có sẵn
     wear / buy        đổi đồ, mua đồ trên hồ sơ của em (p.ban = chuỗi bộ đồ, p.tu = mã các món đã mua)
   ============================================================ */
(function (global) {
  'use strict';
  const KHO = {
    toc: { name: 'Tóc', items: [['dinh', 'Đầu đinh', 0], ['ngan', 'Mái bằng', 0], ['re', 'Rẽ ngôi', 0], ['xoan', 'Tóc xoăn', 0], ['bob', 'Tóc ngắn', 0], ['bim', 'Hai bím', 0], ['duoi', 'Đuôi ngựa', 0], ['dai', 'Tóc dài', 0], ['kim', 'Tóc bạch kim', 40], ['khoi', 'Tóc xanh khói', 40]] },
    da: { name: 'Màu da', items: [['a', 'Sáng', 0], ['b', 'Vừa', 0], ['c', 'Bánh mật', 0], ['d', 'Nâu', 0]] },
    ao: { name: 'Quần áo', items: [['dongphuc', 'Đồng phục quần', 0], ['vay', 'Đồng phục váy', 0], ['theduc', 'Đồ thể dục', 0], ['daban', 'Áo đá bóng', 25], ['codo', 'Áo cờ đỏ sao vàng', 30], ['baba', 'Áo bà ba', 30], ['hoodie', 'Áo có mũ', 35], ['aodai', 'Áo dài trắng', 45], ['aodaido', 'Áo dài Tết', 60], ['thuythu', 'Đồng phục thủy thủ', 50], ['vest', 'Đồng phục vest', 50], ['yukata', 'Áo yukata lễ hội', 55], ['lan', 'Đồ múa lân Trung thu', 60], ['noel', 'Đồ Giáng sinh', 55], ['ninja', 'Đồ ninja', 65], ['phep', 'Áo choàng phép thuật', 70], ['congnghe', 'Đồ phố công nghệ', 75], ['truot', 'Đồ trượt ván', 55], ['khoac', 'Áo khoác bóng chày', 55], ['thamhiem', 'Đồ thám hiểm', 60]] }, /* 26/12/2026: thêm đồ lễ hội và đồ kiểu phim hoạt hình anime (tự vẽ, không dùng nhân vật có bản quyền) */
    dau: { name: 'Đội đầu', items: [['khong', 'Không đội', 0], ['bang', 'Băng đỏ', 15], ['luoi', 'Mũ lưỡi trai', 20], ['tai', 'Mũ tai bèo', 25], ['non', 'Nón lá', 25], ['hoa', 'Hoa cài tóc', 25], ['no', 'Nơ cài tóc', 20], ['bh', 'Mũ bảo hiểm', 30], ['len', 'Mũ len', 30], ['nghe', 'Tai nghe', 40], ['noel', 'Mũ Noel', 25], ['meo', 'Tai mèo', 30], ['vm', 'Vương miện', 35], ['phuthuy', 'Mũ phù thủy', 35], ['lencn', 'Mũ len công nghệ', 45]] },
    mat: { name: 'Kính', items: [['khong', 'Không đeo', 0], ['kinh', 'Kính cận', 0], ['ram', 'Kính râm', 30], ['tim', 'Kính trái tim', 35]] },
    tay: { name: 'Cầm tay', items: [['khong', 'Không cầm', 0], ['sach', 'Quyển sách', 0], ['bmi', 'Ổ bánh mì', 15], ['bong', 'Kẹo bông', 20], ['cc', 'Chong chóng', 20], ['co', 'Cờ Tổ quốc', 20], ['bohoa', 'Bó hoa', 25], ['banh', 'Quả bóng', 30], ['vot', 'Vợt cầu lông', 30], ['may', 'Máy tính', 50], ['quat', 'Quạt giấy', 20], ['longden', 'Đèn ông sao', 25], ['lixi', 'Bao lì xì', 15], ['hopqua', 'Hộp quà', 20], ['dua', 'Đũa phép', 30]] },
  };
  const NGAN = Object.keys(KHO);
  /**
   * Nét mặt riêng theo kiểu tóc, bản 3D và bản tranh cùng đọc bảng này nên một bạn ở đâu cũng là bạn đó.
   *   mo: độ mở mắt · xech: đuôi mắt (dương là xếch, âm là cụp) · may: độ đậm mày · mayN: đầu mày (dương là nhướn ngoài) · mieng: độ rộng miệng
   *   lech: cười lệch sang bên nào · ha: lúc thường miệng cười hé bao nhiêu · rang: 'khenh' răng khểnh, 'thua' răng cửa thưa
   *   dau: 'tan' tàn nhang, 'ruoi' nốt ruồi, 'lum' lúm đồng tiền, 'bang' băng cá nhân trên má · ma: má hồng
   */
  const NET = {
    dinh: { mo: 1, xech: .5, may: 1.25, mayN: 1, mieng: 1.22, lech: .55, ha: .62, rang: 'khenh', dau: 'bang', ma: .8 },
    ngan: { mo: 1.06, xech: -.7, may: .95, mayN: -.7, mieng: 1, lech: 0, ha: 0, rang: '', dau: 'lum', ma: 1.1 },
    re: { mo: .97, xech: .7, may: 1.12, mayN: .5, mieng: 1.12, lech: -.35, ha: 0, rang: '', dau: '', ma: .7 },
    xoan: { mo: 1.04, xech: -.3, may: 1.2, mayN: -.3, mieng: 1.30, lech: .1, ha: .8, rang: 'thua', dau: 'tan', ma: 1 },
    bob: { mo: 1.08, xech: .1, may: .9, mayN: 0, mieng: .92, lech: .2, ha: .45, rang: '', dau: 'ruoi', ma: 1.1 },
    bim: { mo: 1.05, xech: -.5, may: 1.1, mayN: -.5, mieng: 1.18, lech: 0, ha: .68, rang: 'thua', dau: 'tan', ma: 1.3 },
    duoi: { mo: 1, xech: .8, may: 1.25, mayN: .8, mieng: 1.15, lech: -.5, ha: .55, rang: 'khenh', dau: '', ma: .9 },
    dai: { mo: 1, xech: -.2, may: .9, mayN: -.2, mieng: 1, lech: 0, ha: 0, rang: '', dau: 'lum', ma: 1.1 },
    kim: { mo: .98, xech: 1, may: 1, mayN: .4, mieng: 1.04, lech: .5, ha: 0, rang: '', dau: 'ruoi', ma: 1 },
    khoi: { mo: .98, xech: -.6, may: 1, mayN: -.2, mieng: 1.1, lech: -.45, ha: .45, rang: 'khenh', dau: '', ma: .9 },
  };
  const find = (n, id) => KHO[n] && KHO[n].items.find((x) => x[0] === id);
  function norm(look) {
    const v = typeof look === 'string' ? look.slice(0, 80).split('.') : null, o = {};
    NGAN.forEach((n, i) => { const id = v ? v[i] : look && look[n]; o[n] = find(n, id) ? id : KHO[n].items[0][0]; });
    return o;
  }
  const pack = (look) => { const o = norm(look); return NGAN.map((n) => o[n]).join('.'); };
  const valid = (s) => typeof s === 'string' && s !== '' && pack(s) === s;
  function ofName(name) {
    let h = 11;
    for (const ch of String(name || '').trim().toLowerCase()) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
    const toc = KHO.toc.items[h % 8][0], nu = ['bob', 'bim', 'duoi', 'dai'].includes(toc);
    return norm({ toc, da: 'abc'[(h >>> 5) % 3], ao: nu ? 'vay' : 'dongphuc', dau: 'khong', mat: (h >>> 9) % 4 === 0 ? 'kinh' : 'khong', tay: 'khong' });
  }
  const lookOf = (p, name) => (p && p.ban ? norm(p.ban) : ofName(name));
  const owns = (p, n, id) => { const it = find(n, id); return !!it && (!it[2] || (p && Array.isArray(p.tu) && p.tu.includes(n + ':' + id))); };
  /** Mặc món đã có. */
  function wear(p, name, n, id) {
    if (!owns(p, n, id)) return false;
    p.ban = pack(Object.assign(lookOf(p, name), { [n]: id }));
    return true;
  }
  /** Mua rồi mặc luôn. Trả { ok } hoặc { ok: false, thieu: số xu còn thiếu }. */
  function buy(p, name, n, id) {
    const it = find(n, id);
    if (!it) return { ok: false, thieu: 0 };
    if (!owns(p, n, id)) {
      if ((p.coins || 0) < it[2]) return { ok: false, thieu: it[2] - (p.coins || 0) };
      p.coins -= it[2];
      p.tu = (Array.isArray(p.tu) ? p.tu : []).concat(n + ':' + id);
    }
    wear(p, name, n, id);
    return { ok: true };
  }

  // ── Bạn đố em: mỗi ngày DO_MAX câu có thưởng, trả lời đúng DO_XU xu ──
  const DO_MAX = 5, DO_XU = 2;
  const doLeft = (p, day) => DO_MAX - (p && p.doVui && p.doVui.d === day ? p.doVui.n : 0);
  function doDone(p, day, right) {
    const left = doLeft(p, day);
    if (left <= 0) return 0;
    p.doVui = { d: day, n: DO_MAX - left + 1 };
    if (!right) return 0;
    p.coins = (p.coins || 0) + DO_XU;
    return DO_XU;
  }
  /** Câu hợp để đố nhanh: chọn 1, đề và phương án ngắn, không cần xem hình. */
  const doHop = (q) => !!q && !q.img && Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 4 && q.text.length <= 150 && q.options.every((x) => String(x).length <= 70);

  // ── Sân trường: phòng chức năng mở dần theo số trận em đã luyện; nhiệm vụ dẫn em đi từng phòng ──
  // mo: số trận cần có để mở; muc: phòng này để làm gì (thầy cô nói khi em vào nhầm).
  const PHONG = {
    lop: { ten: 'Lớp học', mo: 0, muc: 'vào phòng cả lớp bằng mã thầy cô chiếu lên' },
    tin: { ten: 'Phòng Tin học', mo: 0, muc: 'luyện câu hỏi theo từng bài, đấu với các bạn máy' },
    tv: { ten: 'Thư viện', mo: 1, muc: 'ôn lại những câu em đã làm sai' },
    tt: { ten: 'Phòng Truyền thống', mo: 2, muc: 'đi Hành trình IC3 qua 7 vùng đất Việt Nam' },
    bt: { ten: 'Bảng tin', mo: 3, muc: 'xem lịch các ngày lễ và sổ tem' },
  };
  const daMo = (p, id) => !!PHONG[id] && ((p && p.games) || 0) >= PHONG[id].mo;
  /**
   * Việc em nên làm bây giờ: { id, phong, viec, ngan, tien?, thuong?, buoc? }. phong = null khi đã xong việc hôm nay.
   *   ngay = { correct, goal } (câu đúng trong ngày, mọi trận của Đấu trường).
   *   them (không bắt buộc) = { on: số câu Sổ tay đến hạn ôn, ht: số nhiệm vụ Hành trình hôm nay đã xong, htCan, homNay: 'YYYY-MM-DD' }.
   * Mỗi lúc chỉ MỘT việc, theo thứ tự: làm quen (mở dần từng phòng) → việc trong ngày: Luyện ở Phòng Tin học → Ôn câu sai ở Thư viện
   * (nếu có câu đến hạn, mỗi ngày một lần) → Nhiệm vụ Hành trình ở Phòng Truyền thống → xong. buoc = { i, n } = việc thứ mấy trong ngày.
   * tien = { co, can } để vẽ thanh tiến độ (chữ viec không nhắc lại số, khỏi trùng với thanh).
   */
  function nhiemVu(p, ngay, them) {
    const g = (p && p.games) || 0, di = (p && p.sanDi) || {}, t = them || {};
    if (g < 1) return { id: 'tin1', phong: 'tin', ngan: 'Luyện trận đầu tiên', viec: 'Vào Phòng Tin học, luyện một trận.', thuong: 'mở Thư viện' };
    if (!di.tv) return { id: 'tv', phong: 'tv', ngan: 'Ghé Thư viện', viec: 'Thư viện đã mở. Vào Thư viện xem lại những câu em làm sai.' };
    if (g < 2) return { id: 'tin2', phong: 'tin', ngan: 'Luyện thêm 1 trận', viec: 'Luyện thêm một trận ở Phòng Tin học để mở Phòng Truyền thống.', thuong: 'mở Phòng Truyền thống' };
    if (!di.tt) return { id: 'tt', phong: 'tt', ngan: 'Ghé Phòng Truyền thống', viec: 'Phòng Truyền thống đã mở. Vào đi Hành trình IC3.' };
    if (g < 3) return { id: 'tin3', phong: 'tin', ngan: 'Luyện thêm 1 trận', viec: 'Luyện thêm một trận ở Phòng Tin học để mở Bảng tin.', thuong: 'mở Bảng tin' };
    if (!di.bt) return { id: 'bt', phong: 'bt', ngan: 'Xem Bảng tin', viec: 'Bảng tin đã mở. Xem lịch các ngày lễ và sổ tem của em.' };
    // Việc trong ngày: chỉ tính những bước có ở hôm nay (không có câu đến hạn thì bỏ bước ôn, trừ khi em đã ôn rồi)
    const daOn = !!t.homNay && di.tvNgay === t.homNay, coOn = (t.on || 0) > 0 && !daOn;
    const htCan = t.htCan || 3, coHt = typeof t.ht === 'number';
    const ds = ['ngay'].concat(coOn || daOn ? ['on'] : [], coHt ? ['ht'] : []);
    const buoc = (id) => ({ i: id ? ds.indexOf(id) + 1 : ds.length, n: ds.length });
    if (ngay && ngay.correct < ngay.goal) return { id: 'ngay', phong: 'tin', ngan: `Đúng ${ngay.goal} câu hôm nay`, viec: `Trả lời đúng ${ngay.goal} câu trong các trận ở Phòng Tin học (trận quiz Hành trình cũng được tính).`, cung: ['tt'], tien: { co: Math.max(0, ngay.correct | 0), can: ngay.goal }, thuong: '1 vé mở hộp Linh vật', buoc: buoc('ngay') };
    if (coOn) return { id: 'on', phong: 'tv', ngan: `Ôn ${t.on} câu sai`, viec: `Vào Thư viện ôn ${t.on} câu đến hạn trong Sổ tay câu sai.`, thuong: 'nhớ lâu, lần sau làm đúng', buoc: buoc('on') };
    if (coHt && t.ht < htCan) return { id: 'ht', phong: 'tt', ngan: 'Nhiệm vụ Hành trình', viec: 'Vào Phòng Truyền thống làm nhiệm vụ Hành trình hôm nay.', tien: { co: Math.max(0, t.ht | 0), can: htCan }, thuong: '10 xu mỗi nhiệm vụ', buoc: buoc('ht') };
    return { id: 'xong', phong: null, ngan: 'Xong việc hôm nay', viec: 'Em đã xong việc hôm nay. Muốn chơi thêm thì vào phòng nào cũng được.', buoc: ngay ? buoc(null) : undefined };
  }
  /** Số nhiệm vụ Hành trình hôm nay em đã xong (đọc hồ sơ, không tạo thêm dữ liệu). */
  const htXong = (p, homNay) => { const d = p && p.quest && p.quest.day; return d && d.date === homNay && Array.isArray(d.done) ? d.done.length : 0; };
  /** Em bấm vào phòng id: 'vao' (vào luôn), 'khoa' (chưa mở) hoặc 'nham' (mở rồi nhưng việc của em ở phòng khác). */
  function vaoPhong(p, id, nv) {
    if (!daMo(p, id)) return 'khoa';
    if (id === 'lop' || !nv || !nv.phong || nv.phong === id || (nv.cung || []).includes(id)) return 'vao'; /* cung: phòng khác cũng làm được việc này */
    return 'nham';
  }

  /** Món hợp dịp lễ (mã sự kiện của season-core.js): Phòng thay đồ gắn nhãn "Hợp dịp" để em mặc theo lễ. */
  const DIP = {
    tetduong: ['dau:vm', 'tay:hopqua', 'mat:tim'], tet: ['ao:aodaido', 'tay:lixi', 'dau:hoa', 'ao:baba'], phunu: ['tay:bohoa', 'ao:aodai', 'dau:hoa'], doan: ['ao:codo', 'tay:co', 'dau:bang'],
    thongnhat: ['ao:codo', 'tay:co'], bacho: ['ao:codo', 'tay:co', 'tay:sach'], thieunhi: ['ao:phep', 'dau:phuthuy', 'tay:dua', 'dau:meo', 'ao:ninja', 'ao:yukata', 'tay:quat', 'tay:bong'],
    quockhanh: ['ao:codo', 'tay:co', 'tay:cc'], khaigiang: ['ao:thuythu', 'ao:vest', 'tay:sach'], trungthu: ['ao:lan', 'tay:longden', 'dau:meo'], phunuvn: ['tay:bohoa', 'ao:aodai'],
    nhagiao: ['tay:bohoa', 'ao:aodai', 'ao:vest'], giangsinh: ['ao:noel', 'dau:noel', 'tay:hopqua', 'dau:len'],
  };
  const hopDip = (sk, n, id) => !!sk && (DIP[sk] || []).includes(n + ':' + id);

  const API = { NET, PHONG, daMo, nhiemVu, htXong, vaoPhong, KHO, NGAN, norm, pack, valid, ofName, lookOf, owns, wear, buy, find, DO_MAX, DO_XU, doLeft, doDone, doHop, DIP, hopDip };
  global.EduArenaBanCore = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
